/**
 * Isolated V2 Foundational Calculation Engine — Verification & Regression CLI
 *
 * Usage:
 *   npx tsx scripts/verifyV2Engine.ts
 *   npx tsx scripts/verifyV2Engine.ts --require-live
 *
 * Reads FREE_ASTRO_API_KEY from process.env or .env.local / .env (gitignored).
 * Zero production mutations, zero DB writes, zero credential leakage.
 */

import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import dotenv from 'dotenv';
import {
  acquireAstroWayFoundationalBundle,
  acquireFreeAstroApiSupplementaryVedicCalculate,
  acquireV2NatalBundle,
  adoptPreferredLocalAshtakavarga,
  assessChartJsonDefects,
  assertLayerCPrerequisites,
  ASTROWAY_PRUNED_REDUNDANT_ENDPOINTS,
  auditLegacyJyotishMathAshtakavarga,
  auditVargasMethodology,
  BirthInstantTimezoneError,
  buildAndValidateV2Requests,
  buildAstroWayChris4EvaluationPlan,
  buildAstroWayFoundationalPlan,
  buildFreeAstroApiSupplementaryRequest,
  buildLayerBMasterChartRecord,
  buildLayerCAnalyticalShell,
  buildLegacyVsV2ComparisonReport,
  buildAstroWayProbeSpecs,
  buildCanonicalStrengthDiagnosticSummary,
  buildCanonicalStrengthExpandedBundle,
  buildCanonicalStrengthStandaloneAuditSnapshot,
  buildChris4ReconciliationReport,
  buildShadbalaReconciliationReport,
  buildStrengthReferenceComparisonReport,
  CANONICAL_COMPONENT_TOLERANCE_RULES,
  CANONICAL_STRENGTH_MATH_MODEL_IDS,
  CanonicalStrengthMathError,
  CLASSICAL_STRENGTH_HOUSES,
  CLASSICAL_STRENGTH_PLANETS,
  classifySignNatureForBhavaDigBala,
  compileCanonicalBhavabala,
  compileCanonicalShadbala,
  compileCanonicalStrengthEngine,
  compileV2FoundationalChart,
  compareAstroWayModeAVsModeBResponses,
  compareAshtakavargaMatrices,
  compareModeAVsModeBResponses,
  computeAdvancedAvasthas,
  computeAshtakavargaReductions,
  computeCheshtaBala,
  computeCompletedAgeYears,
  computeDigBala,
  computeDispositorRelationships,
  computeDrekkanaBalaVirupas,
  computeDrikBala,
  computeGeometricIshtaKashta,
  computeIndependentAstronomicalReference,
  computeIshtaKashtaPhala,
  computeKalaBala,
  computeLocalAshtakavarga,
  computeLocalSripatiBhavaChalit,
  computeLocalVedicConditions,
  computeNaisargikaBala,
  computeOjayugmaBalaVirupas,
  computePanchadhaMaitri,
  computeParashariBaseDrishtiVirupas,
  computeParashariSpecialAspectAdditionVirupas,
  computeSingleAspectDrishti,
  computeSingleHouseBhavaDigBala,
  computeSthanaBala,
  computeUchchaBalaVirupas,
  computeValidatedLocalAshtakavarga,
  computeVimshopakaBala,
  deleteAstroWayBatchSession,
  directedCircularArcDeg,
  enrichMasterWithPhase4LocalCalculations,
  evaluateAshtakavargaCompatibility,
  evaluateAshtakavargaSignBoundaryCase,
  evaluateAstroWayJulianDayCheck,
  evaluateBhavaChalitCompatibility,
  evaluateCanonicalMinimumStrength,
  evaluateCanonicalStrengthSelectionPolicy,
  evaluateD5DivisionalCompatibility,
  evaluateSinglePlanetMinimumStrength,
  executeAstroWayBatchedBundle,
  executeAstroWayEvaluationBundle,
  extractCanonicalAshtakavargaSignInput,
  getAstroWayApiKey,
  getAstroWayApiSecretStatus,
  getFreeAstroApiKey,
  getFreeAstroApiSecretStatus,
  getStrengthConvention,
  hasStrengthConvention,
  inspectDigBalaNonCircularDefect,
  integrateFreeAstroApiSupplementaryIntoMaster,
  isBlockedForLayerC,
  isUsableForLayerC,
  ISSUE_REGISTER_DISPOSITIONS,
  listResumableAstroWaySessions,
  listStrengthConventions,
  loadAstroWayBatchSession,
  NAISARGIKA_BALA_VIRUPAS,
  normalizeAngle360,
  normalizeAstroWayAlternativeDasha,
  normalizeAstroWayAshtakavargaShodhana,
  normalizeAstroWayVimshottari5Level,
  normalizeAstroWayYogas,
  normalizePositiveHeapBytes,
  orderAstroWaySpecsForPriorityVerification,
  parseAstroWayRateLimitHeaders,
  prepareLayerCAnalyticalInput,
  READ_ONLY_SUPABASE_DIAGNOSTIC_SQL,
  reconstructAstroWayLayerAFromSession,
  redactSecretsDeep,
  resetAstroWayIsolateRateStateForTests,
  resetAstroWayIsolateSessionsForTests,
  resolveAllHouseGeometrySystems,
  resolveCanonicalBirthInstant,
  resolveCanonicalStrengthInputs,
  runCanonicalStrengthSyntheticVerificationSuite,
  rupaToVirupa,
  saveAstroWayBatchSession,
  shortestCircularArcDeg,
  STRENGTH_CONVENTION_REGISTRY,
  summarizeObservedQuotaHeaders,
  summarizeRuntimeHeapTelemetry,
  UnregisteredStrengthConventionError,
  validateSupplementaryAshtakavarga,
  validateSupplementaryBhavaChalit,
  validateSupplementaryDivisionalChart,
  verify12CuspSequence,
  verifyClassicalAshtakavargaRulesTable,
  verifyKpFrameDetailed,
  verifyMasterChartRecord,
  verifyWesternFrameDetailed,
  virupaToRupa,
  type CanonicalBirthInput,
  type ExternalReferenceInput,
  type KpPlacidusFrame,
  type LayerARawProviderRecord,
  type SanitizedProviderCallRecord,
  type VedicLahiriFrame,
  type WesternTropicalFrame,
} from '../server/services/v2Engine';
import {
  acquireV2DiagnosticRunLock,
  releaseV2DiagnosticRunLock,
  renewV2DiagnosticRunLock,
  resetV2DiagnosticLockForTests,
  setV2DiagnosticLockClockOffsetForTests,
} from '../server/services/astrologyProviders/freeAstroApiRateLimiter';
import { getNakshatraAndSubs, getVargaSignIndex, normalizeDeg, SIGNS } from '../server/services/jyotishMath';
import {
  ANALYTICAL_OBJECTIVE_IDS,
  analyzeBundleRepresentationEfficiency,
  analyzeK04DispositorAndDependencies,
  assertRegisteredR04Rule,
  assertRegisteredRule,
  BPHS_SHADBALA_MIN_RUPAS,
  buildAnalyticalEvidenceRepository,
  buildAnalyticalKernelK02Bundle,
  buildAnalyticalKernelK03K04Bundle,
  buildFocusedK03K04ConsumptionView,
  buildK03RelationalContextFromDispositorAnalysis,
  buildK04InfluenceFootprintEnrichment,
  buildNatalIntelligenceGraph,
  CANONICAL_EVIDENCE_FRAMES,
  CanonicalEvidenceRegistry,
  CircularLineageError,
  countUniqueReachableEntities,
  DEFAULT_UNIVERSAL_INTEGRITY_POLICY,
  detectSharedDependencies,
  evaluateK02FromRepository,
  evaluateK03ContextualAuthority,
  evaluateK04RelationalIntelligence,
  evaluateRuleMathModel,
  EVIDENCE_FAMILIES,
  exportR07MathModelRegistrySnapshot,
  exportRuleRegistrySnapshot,
  findAlternativeStructuralPaths,
  findTypedPaths,
  formatPlanetEvidenceSummary,
  formatPlanetK02StateSummary,
  getCycleMembership,
  getDependencyChain,
  getDirectRelationships,
  getIncomingRelationships,
  getOutgoingRelationships,
  getTerminalBasinMembership,
  isR07MathModelRegistered,
  K01_TO_K04_STAGE_ORDER,
  NIG_ENTITY_TYPES,
  NIG_RELATIONSHIP_FAMILIES,
  PHI_READY_PLANETS,
  PLANETARY_STATE_DIMENSIONS,
  PLANETARY_STATE_SUBJECTS,
  UnregisteredMathModelError,
  UnregisteredRuleError,
  buildPackage05RecordId,
  getR01RegistrySnapshot,
  getR03RegistrySnapshot,
  getR08RegistrySnapshot,
  getVerificationRecord,
  evaluateSelectiveUncertainty,
  validateR03TargetPropertyBoundary,
  kleeneAnd,
  kleeneOr,
  evaluateKleeneAndAll,
  evaluateKleeneMandatoryAndAlternative,
  evaluateK05Core,
  buildOriginalAnalyticalStates,
  planAndAuditInteractionOrder,
  executeOrderedPmlTransitions,
  INTERACTION_TARGET_PROPERTIES,
  K05_MECHANISM_IDS,
  K05_TARGET_FAMILY_IDS,
  K05_TARGET_FAMILY_MAP,
  evaluateK05InteractionIntelligence,
  K06_DIMENSION_IDS,
  K06_DIMENSION_CATALOG,
  K06_DIMENSION_EXECUTION_METADATA,
  K06_PROJECTION_IDS,
  K06_HOUSE_FACETS,
  K06_LIFE_DOMAINS,
  K06_EMERGENT_PATTERN_IDS,
  evaluateK06StructuralIntelligence,
  K07_CONFLICT_FAMILY_IDS,
  K07_CONFLICT_FAMILY_CATALOG,
  K07_RELATIONSHIP_CLASS_IDS,
  K07_RELATIONSHIP_CLASS_CATALOG,
  K07_ALIGNMENT_AXES,
  evaluatePropositionAlignment,
  evaluateCompetingInfluenceMath,
  detectAndClassifyK07Conflicts,
  K07_RECONCILIATION_MECHANISM_IDS,
  K07_RECONCILIATION_MECHANISM_CATALOG,
  K07_NCS_FINGERPRINT_IDS,
  K07_SENSITIVITY_CLASS_IDS,
  UnregisteredReconciliationRuleError,
  getK07ReconciliationMechanismRule,
  getK07ReconciliationRegistrySnapshot,
  validateReconciliationAttempt,
  computeResidualConflictMath,
  evaluateK07ConflictIntelligence,
  K01_TO_K07_STAGE_ORDER,
  buildAnalyticalKernelK01ToK07Bundle,
  evaluateK05ToK07FromK04Bundle,
  buildNormalizedK01ToK07CanonicalBundle,
  buildFocusedK01ToK07ConsumptionView,
  analyzeK01ToK07RepresentationEfficiency,
  Q01_STAGE_ORDER,
  Q01_MEASUREMENT_PROPERTIES,
  Q01_MEASUREMENT_STATES,
  Q01_RANKING_MODE_KEYS,
  Q01_EXPERIMENT_MODE_KEYS,
  Q01_REAL_CHART_NON_COMPOSITE_PROOF_IMD,
  Q01_R07_MATH_MODEL_SPECS,
  Q01PropertyIsolationError,
  Q01AuthorityMultiplierError,
  Q01ScaleCompatibilityError,
  Q01NonFabricationError,
  Q01IndependenceViolationError,
  Q01UsagePolicyBlockedError,
  getQ01RegistrySnapshot,
  checkQ01UsagePolicy,
  evaluateQ01EligibilityGates,
  evaluateQ01EvidenceIndependence,
  normalizeQ01Indicator,
  buildQuantitativeIndicatorRecord,
  resolveQ01ExplicitWeights,
  aggregateQ01Dimension,
  evaluateQ01CompetingChannels,
  evaluateQ01Completeness,
  evaluateQ01Dependability,
  runQ01SensitivitySuite,
  evaluateQ01Ranking,
  traceQ01Contribution,
  runQ01ControlledExperiment,
  evaluateQ01FromK07Bundle,
  buildNormalizedQ01Bundle,
  buildFocusedQ01ConsumptionView,
  analyzeQ01RepresentationEfficiency,
  type AnalyticalKernelK02StateResult,
  type AnalyticalKernelK03AuthorityResult,
  type AnalyticalKernelK03K04Bundle,
  type CanonicalEvidenceDraft,
  type InteractionCandidateOperation,
  type NatalIntelligenceGraph,
  type NigRelationshipEdge,
  type QuantitativeIndicatorRecord,
} from '../server/services/analyticalKernel';
import { adaptRealFreeAstroApiExport } from './fixtures/freeastroapiExportAdapter';

function loadLocalEnvFilesForCli(): { loadedFiles: string[] } {
  const cwd = process.cwd();
  const loadedFiles: string[] = [];
  for (const name of ['.env.local', '.env']) {
    const abs = path.resolve(cwd, name);
    if (fs.existsSync(abs)) {
      dotenv.config({ path: abs, override: false });
      loadedFiles.push(name);
    }
  }
  return { loadedFiles };
}

interface RegressionFixture {
  id: string;
  input: CanonicalBirthInput;
  expectedUtcIso: string;
  expectedOffsetHours: number;
  expectedIsDst: boolean;
}

const FIXTURES: RegressionFixture[] = [
  {
    id: 'bardhaman_1985_reference',
    input: {
      name: 'Chris 3 (Bardhaman Reference)',
      birthDate: '1985-12-25',
      birthTime: '04:33:00',
      latitude: 23.25572,
      longitude: 87.85691,
      city: 'Bardhaman',
      state: 'West Bengal',
      country: 'India',
      ianaTimezone: 'Asia/Kolkata',
      birthTimePrecision: 'exact',
      nodeConvention: 'mean',
    },
    expectedUtcIso: '1985-12-24T23:03:00.000Z',
    expectedOffsetHours: 5.5,
    expectedIsDst: false,
  },
  {
    id: 'new_delhi_1988_benchmark',
    input: {
      name: 'Sample Chart 2 (New Delhi)',
      birthDate: '1988-11-24',
      birthTime: '18:45:00',
      latitude: 28.6139,
      longitude: 77.209,
      city: 'New Delhi',
      state: 'Delhi',
      country: 'India',
      ianaTimezone: 'Asia/Kolkata',
      birthTimePrecision: 'exact',
      nodeConvention: 'mean',
    },
    expectedUtcIso: '1988-11-24T13:15:00.000Z',
    expectedOffsetHours: 5.5,
    expectedIsDst: false,
  },
  {
    id: 'utc_rollover_nonzero_seconds',
    input: {
      name: 'Rollover + Non-Zero Seconds (Mumbai)',
      birthDate: '1992-01-01',
      birthTime: '00:15:47',
      latitude: 19.076,
      longitude: 72.8777,
      city: 'Mumbai',
      country: 'India',
      ianaTimezone: 'Asia/Kolkata',
      birthTimePrecision: 'exact',
      nodeConvention: 'mean',
    },
    expectedUtcIso: '1991-12-31T18:45:47.000Z',
    expectedOffsetHours: 5.5,
    expectedIsDst: false,
  },
  {
    id: 'historical_dst_us_1995',
    input: {
      name: 'Historical DST 1995 (New York EDT)',
      birthDate: '1995-06-10',
      birthTime: '14:15:37',
      latitude: 40.7128,
      longitude: -74.006,
      city: 'New York',
      country: 'United States',
      ianaTimezone: 'America/New_York',
      birthTimePrecision: 'exact',
      nodeConvention: 'mean',
    },
    expectedUtcIso: '1995-06-10T18:15:37.000Z',
    expectedOffsetHours: -4.0,
    expectedIsDst: true,
  },
  {
    id: 'historical_dst_uk_1985',
    input: {
      name: 'Historical DST 1985 (London BST)',
      birthDate: '1985-07-15',
      birthTime: '00:15:45',
      latitude: 51.5074,
      longitude: -0.1278,
      city: 'London',
      country: 'United Kingdom',
      ianaTimezone: 'Europe/London',
      birthTimePrecision: 'exact',
      nodeConvention: 'mean',
    },
    expectedUtcIso: '1985-07-14T23:15:45.000Z',
    expectedOffsetHours: 1.0,
    expectedIsDst: true,
  },
  {
    id: 'high_latitude_reykjavik_1990',
    input: {
      name: 'High Latitude (Reykjavik 64.15N)',
      birthDate: '1990-06-21',
      birthTime: '03:30:15',
      latitude: 64.1466,
      longitude: -21.9426,
      city: 'Reykjavik',
      country: 'Iceland',
      ianaTimezone: 'Atlantic/Reykjavik',
      birthTimePrecision: 'exact',
      nodeConvention: 'mean',
    },
    expectedUtcIso: '1990-06-21T03:30:15.000Z',
    expectedOffsetHours: 0,
    expectedIsDst: false,
  },
];

function assert(cond: boolean, msg: string): void {
  if (!cond) throw new Error(`ASSERTION FAILED: ${msg}`);
}

function readCliFlagValue(flag: string): string | null {
  const eqPrefix = `${flag}=`;
  for (let i = 2; i < process.argv.length; i++) {
    const arg = process.argv[i];
    if (arg === flag && i + 1 < process.argv.length) {
      return process.argv[i + 1];
    }
    if (arg.startsWith(eqPrefix)) {
      return arg.slice(eqPrefix.length);
    }
  }
  return null;
}

function parseCachedAstroWayPayload(
  rawJson: unknown,
  instant: ReturnType<typeof resolveCanonicalBirthInstant>
): LayerARawProviderRecord | null {
  if (!rawJson || typeof rawJson !== 'object') return null;
  const obj = rawJson as Record<string, unknown>;
  if (obj.schemaVersion === 'v2.raw.1.0' && obj.calls && typeof obj.calls === 'object') {
    return obj as unknown as LayerARawProviderRecord;
  }
  if (obj.layerA && typeof obj.layerA === 'object') {
    const la = obj.layerA as Record<string, unknown>;
    if (la.calls && typeof la.calls === 'object') {
      return la as unknown as LayerARawProviderRecord;
    }
  }
  if (obj.calls && typeof obj.calls === 'object') {
    return {
      schemaVersion: 'v2.raw.1.0',
      capturedAtUtc: String(obj.capturedAtUtc || new Date().toISOString()),
      providerId: 'astroway',
      providerLabel: 'AstroWay V1 API (Cached)',
      providerBaseUrl: 'https://api.astroway.info/v1',
      inputFingerprint: instant.inputFingerprint,
      canonicalUtcIso: instant.utc.iso,
      canonicalJulianDayUt: instant.utc.julianDayUt,
      acquisitionStatus: 'partial',
      missingDatasets: [],
      validationFailures: [],
      calls: obj.calls as Record<string, SanitizedProviderCallRecord>,
      timezoneEquivalenceCheck: null,
      ephemerisTimestampCheck: null,
      quotaAndPerformanceSummary: {
        plannedRequestsCount: Object.keys(obj.calls as Record<string, unknown>).length,
        totalCalls: Object.keys(obj.calls as Record<string, unknown>).length,
        actualHttpRequestsSent: Object.keys(obj.calls as Record<string, unknown>).length,
        retryCount: 0,
        successfulCalls: Object.values(obj.calls as Record<string, SanitizedProviderCallRecord>).filter((c) => c.ok).length,
        failedCalls: Object.values(obj.calls as Record<string, SanitizedProviderCallRecord>).filter((c) => !c.ok).length,
        totalLatencyMs: 0,
        totalRateWaitMs: 0,
        totalPayloadBytes: 0,
        coordinationModesObserved: ['isolate_memory_only'],
        quotaHeadersObserved: {
          status: 'not_provided_by_provider',
          observedHeadersByEndpoint: {},
          remainingQuotaObserved: null,
          rateLimitObserved: null,
          note: 'Reconstructed from local --astroway-cache artifact',
        },
      },
    };
  }
  return null;
}

async function runCompileChris4Cli(): Promise<void> {
  loadLocalEnvFilesForCli();
  const astroCachePath = readCliFlagValue('--astroway-cache');
  const freeAstroCachePath = readCliFlagValue('--freeastro-cache');
  const sessionIdArg = readCliFlagValue('--session-id');
  const externalRefPath = readCliFlagValue('--external-ref');
  const targetDateIso = readCliFlagValue('--target-date') || new Date().toISOString().slice(0, 10);
  const fetchMissing = process.argv.includes('--fetch-missing');
  const outArg = readCliFlagValue('--out');
  const outDir = path.join(os.tmpdir(), 'v2-engine-verification');
  fs.mkdirSync(outDir, { recursive: true });
  const outPath = outArg
    ? path.resolve(process.cwd(), outArg)
    : path.join(outDir, 'chris4-consolidated-foundational-chart.json');

  const chris4Instant = resolveCanonicalBirthInstant({
    ...FIXTURES[0].input,
    name: 'Chris 4',
  });

  const blockers: string[] = [];
  let astroWayRaw: LayerARawProviderRecord | null = null;
  let astroWaySourceMode = 'unavailable';

  // 1. Reuse AstroWay cached JSON if supplied
  if (astroCachePath) {
    const absCache = path.resolve(process.cwd(), astroCachePath);
    if (!fs.existsSync(absCache)) {
      blockers.push(`--astroway-cache file not found: ${astroCachePath}`);
    } else {
      const parsed = JSON.parse(fs.readFileSync(absCache, 'utf8'));
      astroWayRaw = parseCachedAstroWayPayload(parsed, chris4Instant);
      if (astroWayRaw) {
        astroWaySourceMode = `cache:${astroCachePath}`;
      } else {
        blockers.push(`--astroway-cache file did not contain recognized AstroWay LayerA or calls map: ${astroCachePath}`);
      }
    }
  }

  // 2. Reuse persisted AstroWay session if available
  if (!astroWayRaw) {
    if (sessionIdArg) {
      const loaded = await loadAstroWayBatchSession(sessionIdArg);
      if (loaded) {
        const rec = await reconstructAstroWayLayerAFromSession({
          instant: chris4Instant,
          session: loaded,
          skipGlobalCooldownRead: true,
        });
        astroWayRaw = rec.layerA;
        astroWaySourceMode = `session:${loaded.sessionId}`;
      } else {
        blockers.push(`--session-id "${sessionIdArg}" could not be loaded.`);
      }
    } else {
      const resumable = await listResumableAstroWaySessions({
        inputFingerprint: chris4Instant.inputFingerprint,
      });
      if (resumable.length > 0) {
        const loaded = await loadAstroWayBatchSession(resumable[0].sessionId);
        if (loaded) {
          const rec = await reconstructAstroWayLayerAFromSession({
            instant: chris4Instant,
            session: loaded,
            skipGlobalCooldownRead: true,
          });
          astroWayRaw = rec.layerA;
          astroWaySourceMode = `session:${loaded.sessionId}`;
        }
      }
    }
  }

  // 3. Optionally fetch pruned foundational AstroWay if --fetch-missing & ASTROWAY_API_KEY present
  const awKey = getAstroWayApiKey();
  const autoCacheAstroPath = path.join(outDir, 'chris4-astroway-cache.json');
  const autoCacheFreeAstroPath = path.join(outDir, 'chris4-freeastro-supp-cache.json');
  if (!astroWayRaw && !astroCachePath && fs.existsSync(autoCacheAstroPath)) {
    try {
      const parsed = JSON.parse(fs.readFileSync(autoCacheAstroPath, 'utf8'));
      const cached = parseCachedAstroWayPayload(parsed, chris4Instant);
      if (cached && cached.quotaAndPerformanceSummary.successfulCalls > 0) {
        const hasPending = Object.values(cached.calls).some(
          (c) => c.acquisitionClassification === 'not_yet_tested' || c.acquisitionClassification === 'rate_limited'
        );
        if (!hasPending || !fetchMissing) {
          astroWayRaw = cached;
          astroWaySourceMode = `cache:${autoCacheAstroPath}`;
        }
      }
    } catch {
      // ignore invalid cache
    }
  }
  if (!astroWayRaw && fetchMissing) {
    if (!awKey) {
      blockers.push('ASTROWAY_API_KEY is unset; cannot execute live pruned foundational AstroWay bundle (--fetch-missing).');
    } else {
      console.log('>>> Acquiring pruned foundational AstroWay bundle (64 endpoints) for Chris 4...');
      let existingCalls: Record<string, SanitizedProviderCallRecord> | undefined;
      if (fs.existsSync(autoCacheAstroPath)) {
        try {
          const parsed = JSON.parse(fs.readFileSync(autoCacheAstroPath, 'utf8'));
          const cached = parseCachedAstroWayPayload(parsed, chris4Instant);
          if (cached?.calls) {
            existingCalls = cached.calls;
            console.log(`>>> Resuming from ${autoCacheAstroPath}`);
          }
        } catch {
          // ignore
        }
      }
      let batchIndex = 0;
      const runSessionId = sessionIdArg || `cli-chris4-${Date.now()}`;
      for (let loop = 0; loop < 40; loop++) {
        const step = await acquireAstroWayFoundationalBundle(chris4Instant, {
          apiKey: awKey,
          sessionId: runSessionId,
          targetDateIso,
          includeTimezoneEquivalenceProbe: false,
          existingCalls,
          batchIndex,
          batchSize: 9,
        });
        existingCalls = step.updatedCalls;
        batchIndex = step.batchState.batchIndex;
        astroWayRaw = step.layerA;
        fs.writeFileSync(
          autoCacheAstroPath,
          JSON.stringify(redactSecretsDeep(astroWayRaw), null, 2),
          'utf8'
        );
        console.log(
          `    [AstroWay batch ${step.batchState.batchIndex}] status=${step.batchState.status}, ok=${step.layerA.quotaAndPerformanceSummary.successfulCalls}/${step.batchState.totalPlannedCount}, remaining=${step.batchState.remainingEligibleCount}`
        );
        if (step.batchState.remainingEligibleCount === 0) break;
        if (step.batchState.status === 'waiting_rate_limit') {
          const waitMs = Math.max(1000, Math.min(185_000, (step.batchState.retryAfterMs || 50_000) + 1000));
          console.log(`    [AstroWay rate-limit] Waiting ${Math.ceil(waitMs / 1000)}s before resuming batch...`);
          await new Promise((r) => setTimeout(r, waitMs));
        }
      }
      astroWaySourceMode = `live_foundational_session:${runSessionId}`;
    }
  } else if (!astroWayRaw) {
    blockers.push(
      awKey
        ? 'AstroWay live fetch not triggered (pass --fetch-missing or --astroway-cache / --session-id to reuse captured data).'
        : 'ASTROWAY_API_KEY is unset and no --astroway-cache or persisted --session-id matching Chris 4 was provided.'
    );
  }

  // 4. Resolve FreeAstroAPI 1-call supplementary (/api/v2/vedic/calculate)
  let freeAstroSupp: SanitizedProviderCallRecord | null = null;
  let freeAstroSourceMode = 'unavailable';
  if (freeAstroCachePath) {
    const absFa = path.resolve(process.cwd(), freeAstroCachePath);
    if (fs.existsSync(absFa)) {
      const parsed = JSON.parse(fs.readFileSync(absFa, 'utf8')) as Record<string, unknown>;
      freeAstroSupp = (parsed.call || parsed.calls?.['vedic_calculate'] || parsed) as SanitizedProviderCallRecord;
      freeAstroSourceMode = `cache:${freeAstroCachePath}`;
    } else {
      blockers.push(`--freeastro-cache file not found: ${freeAstroCachePath}`);
    }
  } else if (!fetchMissing && fs.existsSync(autoCacheFreeAstroPath)) {
    const parsed = JSON.parse(fs.readFileSync(autoCacheFreeAstroPath, 'utf8')) as Record<string, unknown>;
    freeAstroSupp = (parsed.call || parsed.calls?.['vedic_calculate'] || parsed) as SanitizedProviderCallRecord;
    freeAstroSourceMode = `cache:${autoCacheFreeAstroPath}`;
  } else if (fetchMissing) {
    const faKey = getFreeAstroApiKey();
    if (!faKey) {
      blockers.push('FREE_ASTRO_API_KEY is unset; cannot execute single targeted FreeAstroAPI supplementary /api/v2/vedic/calculate call.');
    } else {
      console.log('>>> Acquiring single targeted FreeAstroAPI supplementary /api/v2/vedic/calculate call...');
      const faRes = await acquireFreeAstroApiSupplementaryVedicCalculate(chris4Instant, {
        apiKey: faKey,
      });
      freeAstroSupp = faRes.call;
      freeAstroSourceMode = `live_single_call:${faRes.status}`;
      if (freeAstroSupp) {
        fs.writeFileSync(
          autoCacheFreeAstroPath,
          JSON.stringify(redactSecretsDeep(freeAstroSupp), null, 2),
          'utf8'
        );
      }
      if (!faRes.call?.ok) {
        blockers.push(`FreeAstroAPI supplementary call returned status=${faRes.status}: ${faRes.call?.errorMessage || 'request failed'}`);
      }
    }
  } else {
    const faKey = getFreeAstroApiKey();
    blockers.push(
      faKey
        ? 'FreeAstroAPI 1-call supplementary fetch not triggered (pass --fetch-missing or --freeastro-cache).'
        : 'FREE_ASTRO_API_KEY is unset; FreeAstroAPI supplementary /api/v2/vedic/calculate skipped.'
    );
  }

  // 5. Optional external JHora / PyJHora / SwissEph reference fixture
  let externalReferenceData: ExternalReferenceInput | null = null;
  if (externalRefPath) {
    const absExt = path.resolve(process.cwd(), externalRefPath);
    if (fs.existsSync(absExt)) {
      externalReferenceData = JSON.parse(fs.readFileSync(absExt, 'utf8')) as ExternalReferenceInput;
    } else {
      blockers.push(`--external-ref file not found: ${externalRefPath}`);
    }
  }

  // 6. Compile unified Phase 5 Chris 4 Foundational Birth Chart
  const compiled = compileV2FoundationalChart({
    instant: chris4Instant,
    astroWayRaw,
    freeAstroApiSupplementary: freeAstroSupp,
    externalReferenceData,
    options: {
      targetDateIso,
      includeLocalModules: true,
    },
  });

  // 7. Read-only comparison against Chris 4 legacy fixture
  const chris4LegacyPath = path.resolve(process.cwd(), 'scripts/fixtures/charts/chris-4-birth-chart_8e64429a.json');
  const legacyChartJson = fs.existsSync(chris4LegacyPath)
    ? JSON.parse(fs.readFileSync(chris4LegacyPath, 'utf8'))
    : null;
  const legacyComparison = buildLegacyVsV2ComparisonReport({
    profileId: 'chris-4-bardhaman',
    profileName: 'Chris 4',
    legacyChartJson,
    instant: chris4Instant,
    layerB: compiled.layerBMaster,
  });

  const allBlockers = Array.from(new Set([...blockers, ...compiled.externalValidationBlockers]));

  const outputPayload = redactSecretsDeep({
    compiledAtUtc: compiled.compiledAtUtc,
    profile: 'Chris 4 (Bardhaman 1985-12-25 04:33:00 Asia/Kolkata)',
    acquisitionSources: {
      astroWay: astroWaySourceMode,
      freeAstroApiSupplementary: freeAstroSourceMode,
      externalReference: externalReferenceData?.referenceSourceLabel ?? null,
    },
    blockers: allBlockers,
    compiledChart: compiled,
    layerCInputContract: prepareLayerCAnalyticalInput(compiled),
    legacyComparison,
  });

  fs.mkdirSync(path.dirname(outPath), { recursive: true });
  fs.writeFileSync(outPath, JSON.stringify(outputPayload, null, 2), 'utf8');

  const summaryReport = redactSecretsDeep({
    profile: 'Chris 4',
    canonicalUtc: chris4Instant.utc.iso,
    julianDayUt: chris4Instant.utc.julianDayUt,
    outputArtifactPath: outPath,
    acquisitionSources: {
      astroWay: astroWaySourceMode,
      freeAstroApiSupplementary: freeAstroSourceMode,
      externalReference: externalReferenceData?.referenceSourceLabel ?? null,
    },
    endpointAndCreditSummary: compiled.endpointAndCreditSummary,
    compatibilityGates: compiled.compatibilityGates
      ? {
          singleCallOnly: compiled.compatibilityGates.singleCallOnly,
          ashtakavarga: compiled.compatibilityGates.ashtakavarga.outcome,
          bhavaChalit: compiled.compatibilityGates.bhavaChalit.outcome,
          d5: {
            outcome: compiled.compatibilityGates.d5.outcome,
            detectedFormula: compiled.compatibilityGates.d5.detectedFormula,
            recommendedState: compiled.compatibilityGates.d5.recommendedState,
          },
        }
      : 'NOT_RUN (no FreeAstroAPI supplementary payload provided)',
    localAshtakavargaValidation: compiled.localAshtakavargaAudit ?? {
      available: false,
      note: 'Local Ashtakavarga requires canonical D1 positions from AstroWay/FreeAstroAPI.',
    },
    mathematicalVerificationResults: {
      mode: compiled.verification.mode,
      passedCount: compiled.verification.passedCount,
      failedCount: compiled.verification.failedCount,
      verificationTierSummary: compiled.verification.verificationTierSummary,
      externalReferenceStatus: compiled.verification.externalReferenceAudit?.status,
    },
    completenessTable: compiled.completenessTable,
    datasetInventorySummary: compiled.datasetInventory.map((d) => ({
      key: d.key,
      canonicalStatus: d.canonicalStatus,
      temporalScope: d.temporalScope,
      sources: d.sourceAttribution,
    })),
    layerCStatus: compiled.layerCShell.status,
    exactBlockers: allBlockers,
  });

  console.log('====================================================================');
  console.log('CosmicCouncil V2 — Consolidated Chris 4 Foundational Birth Chart');
  console.log('====================================================================');
  console.log(JSON.stringify(summaryReport, null, 2));
}

async function main() {
  if (process.argv.includes('--compile-chris4')) {
    await runCompileChris4Cli();
    return;
  }

  const requireLive = process.argv.includes('--require-live');
  const evalAstroWay = process.argv.includes('--eval-astroway');
  const envLoad = loadLocalEnvFilesForCli();
  const secretStatus = getFreeAstroApiSecretStatus();
  const astroWaySecretStatus = getAstroWayApiSecretStatus();

  console.log('====================================================================');
  console.log('CosmicCouncil — Foundational Calculation Engine V2 Verification CLI');
  console.log('====================================================================');
  console.log(
    'Secret Status:',
    JSON.stringify({
      freeAstroApi: secretStatus,
      astroWay: astroWaySecretStatus,
      loadedEnvFiles: envLoad.loadedFiles,
    })
  );

  const outDir = path.join(os.tmpdir(), 'v2-engine-verification');
  fs.mkdirSync(outDir, { recursive: true });

  const regressionResults: Array<Record<string, unknown>> = [];

  // 1. Offline Canonical Birth Instant + Astronomical Reference + OpenAPI Preflight Tests
  for (const fx of FIXTURES) {
    const instant = resolveCanonicalBirthInstant(fx.input);
    assert(
      instant.utc.iso === fx.expectedUtcIso,
      `${fx.id}: UTC expected ${fx.expectedUtcIso}, got ${instant.utc.iso}`
    );
    assert(
      instant.timezone.historicalUtcOffsetHours === fx.expectedOffsetHours,
      `${fx.id}: offset expected ${fx.expectedOffsetHours}, got ${instant.timezone.historicalUtcOffsetHours}`
    );
    assert(
      instant.timezone.isDst === fx.expectedIsDst,
      `${fx.id}: isDst expected ${fx.expectedIsDst}, got ${instant.timezone.isDst}`
    );

    const ref = computeIndependentAstronomicalReference(instant);
    const kpSeq = verify12CuspSequence(ref.kpPlacidusCuspsDeg);
    const tropSeq = verify12CuspSequence(ref.tropicalPlacidusCusps);
    assert(kpSeq.monotonicSequential, `${fx.id}: reference KP Placidus cusps must be monotonic`);
    assert(tropSeq.monotonicSequential, `${fx.id}: reference Tropical Placidus cusps must be monotonic`);

    if (fx.id === 'bardhaman_1985_reference') {
      assert(
        Math.abs(ref.lahiriAscendantDeg - 225.1875) < 0.02,
        `Bardhaman Lahiri Asc expected ~225.1875°, got ${ref.lahiriAscendantDeg}°`
      );
      assert(
        Math.abs(ref.lahiriMoonLonDeg - 43.42) < 0.25,
        `Bardhaman Lahiri Moon expected ~43.42°, got ${ref.lahiriMoonLonDeg}°`
      );
    }

    const builtReqs = buildAndValidateV2Requests(instant);
    assert(
      builtReqs.validationErrors.length === 0,
      `${fx.id}: OpenAPI preflight failed: ${builtReqs.validationErrors.join('; ')}`
    );
    assert(
      builtReqs.request1VedicCalculate.body.second === instant.input.second,
      `${fx.id}: Request 1 must preserve seconds=${instant.input.second}`
    );
    assert(
      builtReqs.request2VedicKp.body.ayanamsha === 'kp',
      `${fx.id}: Request 2 must use ayanamsha="kp"`
    );

    // Offline Layer B + Layer C no-fallback check
    const offlineMaster = buildLayerBMasterChartRecord({ instant, rawLayerA: null });
    assert(
      offlineMaster.frames.vedicLahiri.verificationStatus === 'unavailable',
      `${fx.id}: offline master must mark missing provider data 'unavailable' (no silent fallback)`
    );
    const shell = buildLayerCAnalyticalShell(offlineMaster);
    assert(shell.status === 'deferred_by_scope', `${fx.id}: Layer C must stay deferred`);

    regressionResults.push({
      id: fx.id,
      status: 'PASSED',
      utcIso: instant.utc.iso,
      julianDayUt: instant.utc.julianDayUt,
      offsetHours: instant.timezone.historicalUtcOffsetHours,
      isDst: instant.timezone.isDst,
      refLahiriAscDeg: ref.lahiriAscendantDeg,
      refLahiriMoonDeg: ref.lahiriMoonLonDeg,
      placidusSpanDeg: kpSeq.totalSpanDeg,
      openApiPreflightWarnings: builtReqs.validationWarnings,
    });
  }

  // 2. Nakshatra & Gandanta Boundary Checks
  const nakTests = [
    { lon: 119.9999, expectedNak: 'Ashlesha', expectedPada: 4 },
    { lon: 120.0001, expectedNak: 'Magha', expectedPada: 1 },
    { lon: 239.9999, expectedNak: 'Jyeshtha', expectedPada: 4 },
    { lon: 240.0001, expectedNak: 'Mula', expectedPada: 1 },
    { lon: 359.9999, expectedNak: 'Revati', expectedPada: 4 },
    { lon: 0.0001, expectedNak: 'Ashwini', expectedPada: 1 },
  ];
  for (const nt of nakTests) {
    const res = getNakshatraAndSubs(nt.lon);
    assert(
      res.nakshatra === nt.expectedNak && res.pada === nt.expectedPada,
      `Boundary ${nt.lon}° expected ${nt.expectedNak} p${nt.expectedPada}, got ${res.nakshatra} p${res.pada}`
    );
  }
  regressionResults.push({ id: 'nakshatra_gandanta_boundaries', status: 'PASSED', cases: nakTests.length });

  // 3. Negative Guardrail: Never silently default missing timezone to UTC
  let threwTzError = false;
  try {
    resolveCanonicalBirthInstant({
      name: 'Missing TZ Test',
      birthDate: '1990-01-01',
      birthTime: '12:00:00',
      latitude: 28.6139,
      longitude: 77.209,
    });
  } catch (err) {
    threwTzError = err instanceof BirthInstantTimezoneError;
  }
  assert(threwTzError, 'Expected BirthInstantTimezoneError when timezone is omitted.');
  regressionResults.push({ id: 'no_silent_utc_default_guardrail', status: 'PASSED' });

  // 3b. DST Spring-Forward Nonexistent Time & Fall-Back Ambiguous Fold Tests
  let threwNonexistent = false;
  try {
    resolveCanonicalBirthInstant({
      name: 'DST Gap (America/New_York)',
      birthDate: '2024-03-10',
      birthTime: '02:30:00',
      latitude: 40.7128,
      longitude: -74.006,
      ianaTimezone: 'America/New_York',
    });
  } catch (err) {
    threwNonexistent =
      err instanceof BirthInstantTimezoneError && err.code === 'NONEXISTENT_LOCAL_TIME';
  }
  assert(threwNonexistent, 'Expected NONEXISTENT_LOCAL_TIME for 2024-03-10 02:30 America/New_York');

  let threwAmbiguousWithCandidates = false;
  try {
    resolveCanonicalBirthInstant({
      name: 'DST Fold (America/New_York)',
      birthDate: '2024-11-03',
      birthTime: '01:30:00',
      latitude: 40.7128,
      longitude: -74.006,
      ianaTimezone: 'America/New_York',
    });
  } catch (err) {
    threwAmbiguousWithCandidates =
      err instanceof BirthInstantTimezoneError &&
      err.code === 'AMBIGUOUS_LOCAL_TIME' &&
      Array.isArray(err.candidates) &&
      err.candidates.length === 2;
  }
  assert(
    threwAmbiguousWithCandidates,
    'Expected AMBIGUOUS_LOCAL_TIME with 2 candidates for 2024-11-03 01:30 America/New_York'
  );

  const foldEarlier = resolveCanonicalBirthInstant({
    name: 'DST Fold Earlier',
    birthDate: '2024-11-03',
    birthTime: '01:30:00',
    latitude: 40.7128,
    longitude: -74.006,
    ianaTimezone: 'America/New_York',
    dstFoldDisambiguation: 'earlier_occurrence',
  });
  const foldLater = resolveCanonicalBirthInstant({
    name: 'DST Fold Later',
    birthDate: '2024-11-03',
    birthTime: '01:30:00',
    latitude: 40.7128,
    longitude: -74.006,
    ianaTimezone: 'America/New_York',
    dstFoldDisambiguation: 'later_occurrence',
  });
  assert(
    foldEarlier.utc.iso === '2024-11-03T05:30:00.000Z' &&
      foldLater.utc.iso === '2024-11-03T06:30:00.000Z',
    `Expected DST fold UTCs 05:30Z / 06:30Z, got ${foldEarlier.utc.iso} / ${foldLater.utc.iso}`
  );
  regressionResults.push({
    id: 'dst_gap_and_fold_disambiguation',
    status: 'PASSED',
    earlierUtc: foldEarlier.utc.iso,
    laterUtc: foldLater.utc.iso,
  });

  // 3c. Partial Acquisition Preservation + 5-Bucket Epistemic Verification + Shadbala Guard
  const sampleInstant = resolveCanonicalBirthInstant(FIXTURES[0].input);
  const sampleRef = computeIndependentAstronomicalReference(sampleInstant);
  const syntheticPartialLayerA: LayerARawProviderRecord = {
    schemaVersion: 'v2.raw.1.0',
    capturedAtUtc: new Date().toISOString(),
    providerId: 'freeastroapi',
    providerBaseUrl: 'https://api.freeastroapi.com',
    inputFingerprint: sampleInstant.inputFingerprint,
    canonicalUtcIso: sampleInstant.utc.iso,
    canonicalJulianDayUt: sampleInstant.utc.julianDayUt,
    acquisitionStatus: 'partial',
    missingDatasets: ['vedic_kp (/api/v2/vedic/kp): Simulated HTTP 500 failure'],
    validationFailures: [],
    calls: {
      vedic_calculate: {
        id: 'vedic_calculate',
        endpoint: '/api/v2/vedic/calculate',
        method: 'POST',
        timestampUtc: new Date().toISOString(),
        sanitizedRequest: { city: 'Bardhaman' },
        httpStatus: 200,
        ok: true,
        attempts: 1,
        rateWaitMs: 0,
        coordinationMode: 'isolate_memory_only',
        latencyMs: 120,
        payloadBytes: 512,
        quotaAndMetaHeaders: {},
        errorMessage: null,
        rawResponse: {
          ayanamsha: 'lahiri',
          timezone_used: 'Asia/Kolkata',
          chart: {
            ascendant: { degree: sampleRef.lahiriAscendantDeg, sign: 'Scorpio' },
            planets: [
              { name: 'Sun', absolute_degree: sampleRef.lahiriSunLonDeg, house: 2 },
              { name: 'Moon', absolute_degree: sampleRef.lahiriMoonLonDeg, house: 7 },
            ],
            houses: [],
          },
        },
      },
      vedic_kp: {
        id: 'vedic_kp',
        endpoint: '/api/v2/vedic/kp',
        method: 'POST',
        timestampUtc: new Date().toISOString(),
        sanitizedRequest: { city: 'Bardhaman' },
        httpStatus: 500,
        ok: false,
        attempts: 1,
        rateWaitMs: 1150,
        coordinationMode: 'isolate_memory_only',
        latencyMs: 90,
        payloadBytes: 42,
        quotaAndMetaHeaders: {},
        errorMessage: 'HTTP 500',
        rawResponse: { detail: 'Simulated error' },
      },
    },
    timezoneEquivalenceCheck: null,
    ephemerisTimestampCheck: null,
    quotaAndPerformanceSummary: {
      plannedRequestsCount: 4,
      totalCalls: 2,
      actualHttpRequestsSent: 2,
      retryCount: 0,
      successfulCalls: 1,
      failedCalls: 1,
      totalLatencyMs: 210,
      totalRateWaitMs: 1150,
      totalPayloadBytes: 554,
      coordinationModesObserved: ['isolate_memory_only'],
      quotaHeadersObserved: {
        status: 'not_provided_by_provider',
        observedHeadersByEndpoint: {},
        remainingQuotaObserved: null,
        rateLimitObserved: null,
        note: 'Simulated test payload.',
      },
    },
  };
  const partialMaster = buildLayerBMasterChartRecord({
    instant: sampleInstant,
    rawLayerA: syntheticPartialLayerA,
  });
  const partialVerification = verifyMasterChartRecord(partialMaster, syntheticPartialLayerA);
  assert(
    Boolean(partialMaster.frames.vedicLahiri.data) &&
      partialMaster.frames.kpPlacidus.verificationStatus === 'unavailable' &&
      partialVerification.mode === 'partial_live_and_offline' &&
      partialMaster.shadbalaReconciliation.data?.authoritativeDesignation ===
        'unassigned_pending_reconciliation' &&
      partialVerification.epistemicClassification.providerDataAcquired.length >= 1 &&
      partialVerification.epistemicClassification.independentlyValidatedAgainstExternalReference.length === 0 &&
      partialVerification.epistemicClassification.methodologyUnresolved.some(
        (i) => i.key === 'pending_external_jhora_pyjhora_validation'
      ) &&
      partialVerification.epistemicClassification.datasetUnavailable.length >= 1,
    'Partial acquisition & 5-bucket epistemic classification check failed.'
  );
  regressionResults.push({
    id: 'partial_acquisition_and_epistemic_classification',
    status: 'PASSED',
    verificationMode: partialVerification.mode,
    externalBucketCount:
      partialVerification.epistemicClassification.independentlyValidatedAgainstExternalReference.length,
    shadbalaDesignation: partialMaster.shadbalaReconciliation.data?.authoritativeDesignation,
  });

  // 3d. Chris 4 Mode A vs Mode B Shadbala Kala Bala failure & Panchang clock-offset audit
  const makeProbeCall = (
    id: 'timezone_probe_mode_a' | 'timezone_probe_mode_b',
    rawResponse: unknown
  ): SanitizedProviderCallRecord => ({
    id,
    endpoint: '/api/v2/vedic/calculate',
    method: 'POST',
    timestampUtc: new Date().toISOString(),
    sanitizedRequest: { tz_str: id === 'timezone_probe_mode_a' ? 'Asia/Kolkata' : 'UTC' },
    httpStatus: 200,
    ok: true,
    attempts: 1,
    rateWaitMs: 0,
    coordinationMode: 'isolate_memory_only',
    latencyMs: 100,
    payloadBytes: 1024,
    quotaAndMetaHeaders: {},
    rawResponse,
  });
  const chris4ModeBCall = makeProbeCall('timezone_probe_mode_b', {
    chart: {
      ascendant: { degree: sampleRef.lahiriAscendantDeg },
      planets: [
        { name: 'Sun', absolute_degree: sampleRef.lahiriSunLonDeg },
        { name: 'Moon', absolute_degree: sampleRef.lahiriMoonLonDeg },
      ],
    },
    shadbala: {
      Sun: { sthana_bala: 222.31, dig_bala: 24.27, kala_bala: 118.12, cheshta_bala: 1.03, naisargika_bala: 60, drik_bala: 8.39, total: 434.12, ratio: 1.45 },
      Moon: { sthana_bala: 214.03, dig_bala: 32.94, kala_bala: 110.05, cheshta_bala: 51.33, naisargika_bala: 51.42, drik_bala: -29.76, total: 430.01, ratio: 1.2 },
      Mars: { sthana_bala: 189.87, dig_bala: 43.21, kala_bala: 92.41, cheshta_bala: 23.31, naisargika_bala: 17.16, drik_bala: 12.77, total: 378.73, ratio: 1.26 },
      Mercury: { sthana_bala: 256.02, dig_bala: 58.58, kala_bala: 127.19, cheshta_bala: 27.01, naisargika_bala: 25.74, drik_bala: 13.85, total: 508.39, ratio: 1.21 },
      Jupiter: { sthana_bala: 126.04, dig_bala: 37.35, kala_bala: 155.21, cheshta_bala: 16.77, naisargika_bala: 34.26, drik_bala: -29.39, total: 340.24, ratio: 0.87 },
      Venus: { sthana_bala: 151.48, dig_bala: 33.68, kala_bala: 145.56, cheshta_bala: 2.97, naisargika_bala: 42.84, drik_bala: 9.93, total: 386.46, ratio: 1.17 },
      Saturn: { sthana_bala: 214.33, dig_bala: 1.48, kala_bala: 91.37, cheshta_bala: 10.94, naisargika_bala: 8.58, drik_bala: 15.21, total: 341.91, ratio: 1.14 },
    },
    panchang: {
      tithi: { name: 'Shukla Chaturdashi' },
      nakshatra: { name: 'Rohini' },
      sunrise: '06:17:00',
      sunset: '16:56:00',
    },
  });
  const chris4ModeACall = makeProbeCall('timezone_probe_mode_a', {
    chart: {
      ascendant: { degree: sampleRef.lahiriAscendantDeg },
      planets: [
        { name: 'Sun', absolute_degree: sampleRef.lahiriSunLonDeg },
        { name: 'Moon', absolute_degree: sampleRef.lahiriMoonLonDeg },
      ],
    },
    shadbala: {
      Sun: { sthana_bala: 222.31, dig_bala: 24.27, kala_bala: 105.14, cheshta_bala: 1.03, naisargika_bala: 60, drik_bala: 8.39, total: 421.14, ratio: 1.4 },
      Moon: { sthana_bala: 214.03, dig_bala: 32.94, kala_bala: 123.03, cheshta_bala: 51.33, naisargika_bala: 51.42, drik_bala: -29.76, total: 442.99, ratio: 1.23 },
      Mars: { sthana_bala: 189.87, dig_bala: 43.21, kala_bala: 165.39, cheshta_bala: 23.31, naisargika_bala: 17.16, drik_bala: 12.77, total: 451.71, ratio: 1.51 },
      Mercury: { sthana_bala: 256.02, dig_bala: 58.58, kala_bala: 127.19, cheshta_bala: 27.01, naisargika_bala: 25.74, drik_bala: 13.85, total: 508.39, ratio: 1.21 },
      Jupiter: { sthana_bala: 126.04, dig_bala: 37.35, kala_bala: 142.23, cheshta_bala: 16.77, naisargika_bala: 34.26, drik_bala: -29.39, total: 327.26, ratio: 0.84 },
      Venus: { sthana_bala: 151.48, dig_bala: 33.68, kala_bala: 72.58, cheshta_bala: 2.97, naisargika_bala: 42.84, drik_bala: 9.93, total: 313.48, ratio: 0.95 },
      Saturn: { sthana_bala: 214.33, dig_bala: 1.48, kala_bala: 104.35, cheshta_bala: 10.94, naisargika_bala: 8.58, drik_bala: 15.21, total: 354.89, ratio: 1.18 },
    },
    panchang: {
      tithi: { name: 'Shukla Chaturdashi' },
      nakshatra: { name: 'Rohini' },
      sunrise: '11:47:00',
      sunset: '22:26:00',
    },
  });
  const modeCompare = compareModeAVsModeBResponses(chris4ModeACall, chris4ModeBCall, sampleInstant);
  assert(
    modeCompare.coordinatesEquivalent === true &&
      modeCompare.shadbalaComparison?.available === true &&
      modeCompare.shadbalaComparison.equivalent === false &&
      modeCompare.equivalent === false &&
      Math.abs((modeCompare.shadbalaComparison.maxTotalDeltaVirupas ?? 0) - 72.98) < 0.02 &&
      modeCompare.panchangAudit?.equivalent === true &&
      (modeCompare.panchangAudit?.legitimateDisplayTimeDifferences.length ?? 0) === 2,
    'Chris 4 Mode A vs Mode B Shadbala Kala Bala failure + Panchang offset test failed.'
  );
  regressionResults.push({
    id: 'shadbala_timezone_invariance_detector',
    status: 'PASSED',
    maxTotalDeltaVirupas: modeCompare.shadbalaComparison?.maxTotalDeltaVirupas,
    legitimatePanchangTimeDiffs: modeCompare.panchangAudit?.legitimateDisplayTimeDifferences.length,
  });

  // 3e. D4 alternate longitudes & D5 calibrated:false audit
  const syntheticVedicForVargas: VedicLahiriFrame = {
    ayanamshaLabel: 'lahiri',
    houseSystem: 'whole_sign',
    nodeType: 'mean',
    timezoneUsed: 'Asia/Kolkata',
    ascendant: { degree: sampleRef.lahiriAscendantDeg },
    planets: [
      { name: 'Sun', absolute_degree: sampleRef.lahiriSunLonDeg },
      { name: 'Moon', absolute_degree: sampleRef.lahiriMoonLonDeg },
    ],
    houses: [],
    sadeSati: null,
    vargas: {
      supportedCount: 2,
      divisionsReturned: ['D4', 'D5'],
      chartsByDivision: {
        D4: {
          profile: 'auto',
          alternate_source_longitudes: true,
          ascendant: { sign: SIGNS[getVargaSignIndex(sampleRef.lahiriAscendantDeg, 4)] },
          planets: [
            { name: 'Sun', sign: SIGNS[getVargaSignIndex(sampleRef.lahiriSunLonDeg, 4)] },
            { name: 'Moon', sign: SIGNS[getVargaSignIndex(sampleRef.lahiriMoonLonDeg, 4)] },
          ],
        },
        D5: {
          calibrated: false,
          ascendant: { sign: 'Scorpio' },
          planets: [{ name: 'Sun', sign: 'Sagittarius' }],
        },
      },
    },
    ashtakavarga: null,
    yogas: null,
    panchang: null,
    vimshottariDasha: null,
    providerMetadata: null,
  };
  const vargaAuditRes = auditVargasMethodology(syntheticVedicForVargas);
  assert(
    vargaAuditRes.d4Audit.matchesBphsQuadrantJumpCount === 3 &&
      vargaAuditRes.d4Audit.hasAlternateSourceLongitudes === true &&
      vargaAuditRes.d5Audit.calibrated === false &&
      vargaAuditRes.uncalibratedDivisions.some((u) => u.division === 'D5'),
    'D4/D5 varga audit test failed.'
  );
  regressionResults.push({
    id: 'vargas_d4_d5_methodology_audit',
    status: 'PASSED',
    d4Matches: vargaAuditRes.d4Audit.matchesBphsQuadrantJumpCount,
    d5Calibrated: vargaAuditRes.d5Audit.calibrated,
  });

  // 3f. KP cusps, occupancy & 4-level significators verification
  const kpAyRef = normalizeDeg(sampleRef.tropicalAscendantDeg - sampleRef.kpAscendantDeg);
  const kpSunLon = normalizeDeg(sampleRef.tropicalSunLonDeg - kpAyRef);
  const kpMoonLon = normalizeDeg(sampleRef.tropicalMoonLonDeg - kpAyRef);
  const findKpHouse = (lon: number): number => {
    for (let i = 0; i < 12; i++) {
      const s = sampleRef.kpPlacidusCuspsDeg[i];
      const e = sampleRef.kpPlacidusCuspsDeg[(i + 1) % 12];
      if (s < e ? lon >= s && lon < e : lon >= s || lon < e) return i + 1;
    }
    return 1;
  };
  const kpSunH = findKpHouse(kpSunLon);
  const kpMoonH = findKpHouse(kpMoonLon);
  const kpCuspsArr = sampleRef.kpPlacidusCuspsDeg.map((deg, idx) => {
    const nak = getNakshatraAndSubs(deg);
    return { house: idx + 1, cusp_degree: deg, star_lord: nak.nakshatraLord, sub_lord: nak.subLord };
  });
  const SIGN_LORDS = ['Mars', 'Venus', 'Mercury', 'Moon', 'Sun', 'Mercury', 'Venus', 'Mars', 'Jupiter', 'Saturn', 'Saturn', 'Jupiter'];
  const sunOwned = kpCuspsArr.filter((c) => SIGN_LORDS[Math.floor(c.cusp_degree / 30) % 12] === 'Sun').map((c) => c.house);
  const moonOwned = kpCuspsArr.filter((c) => SIGN_LORDS[Math.floor(c.cusp_degree / 30) % 12] === 'Moon').map((c) => c.house);
  const kpFrameGood: KpPlacidusFrame = {
    ayanamsha: { id: 'kp', name: 'KP', valueDegrees: kpAyRef },
    angles: { ascendant: { degree: sampleRef.kpAscendantDeg }, mc: { degree: sampleRef.kpMcDeg } },
    ascendant: { degree: sampleRef.kpAscendantDeg },
    planets: [
      { name: 'Sun', absolute_degree: kpSunLon, kp_house: kpSunH },
      { name: 'Moon', absolute_degree: kpMoonLon, kp_house: kpMoonH },
    ],
    cusps: kpCuspsArr,
    cuspalSubLordTable: [],
    planetSignificators: [
      { planet: 'Sun', level_2: [kpSunH], level_4: sunOwned },
      { planet: 'Moon', level_2: [kpMoonH], level_4: moonOwned },
    ],
    houseSignificators: Array.from({ length: 12 }, (_, i) => ({ house: i + 1 })),
    rulingPlanets: null,
    dasha: null,
    metadata: null,
  };
  const kpGoodCheck = verifyKpFrameDetailed(kpFrameGood, sampleRef);
  const kpBadCheck = verifyKpFrameDetailed(
    {
      ...kpFrameGood,
      planets: [
        { name: 'Sun', absolute_degree: kpSunLon, kp_house: (kpSunH % 12) + 1 },
        { name: 'Moon', absolute_degree: kpMoonLon, kp_house: kpMoonH },
      ],
    },
    sampleRef
  );
  assert(
    kpGoodCheck.passed === true &&
      kpGoodCheck.occupancyMatches === 2 &&
      kpBadCheck.passed === false &&
      kpBadCheck.occupancyMismatches.length === 1,
    'KP occupancy & significators verification check failed.'
  );
  regressionResults.push({
    id: 'kp_occupancy_and_significators',
    status: 'PASSED',
    goodOccupancyMatches: kpGoodCheck.occupancyMatches,
    corruptedMismatchesDetected: kpBadCheck.occupancyMismatches.length,
  });

  // 3g. Western Placidus occupancy & aspect geometry verification
  const findTropHouse = (lon: number): number => {
    for (let i = 0; i < 12; i++) {
      const s = sampleRef.tropicalPlacidusCusps[i];
      const e = sampleRef.tropicalPlacidusCusps[(i + 1) % 12];
      if (s < e ? lon >= s && lon < e : lon >= s || lon < e) return i + 1;
    }
    return 1;
  };
  const westGood: WesternTropicalFrame = {
    zodiacType: 'tropical',
    houseSystem: 'placidus',
    timeKnown: true,
    secondPrecisionDroppedByV1Endpoint: false,
    subject: null,
    resolvedTime: null,
    angles: { ascendant: { abs_pos: sampleRef.tropicalAscendantDeg }, mc: { abs_pos: sampleRef.tropicalMcDeg } },
    anglesDetails: null,
    planets: [
      { name: 'Sun', abs_pos: sampleRef.tropicalSunLonDeg, house: findTropHouse(sampleRef.tropicalSunLonDeg) },
      { name: 'Moon', abs_pos: sampleRef.tropicalMoonLonDeg, house: findTropHouse(sampleRef.tropicalMoonLonDeg) },
      {
        name: 'Mercury',
        abs_pos: normalizeDeg(sampleRef.tropicalSunLonDeg + 120),
        house: findTropHouse(normalizeDeg(sampleRef.tropicalSunLonDeg + 120)),
      },
    ],
    houses: sampleRef.tropicalPlacidusCusps.map((deg, idx) => ({ house: idx + 1, abs_pos: deg })),
    aspects: [{ p1_name: 'Sun', p2_name: 'Mercury', aspect: 'Trine', orb: 0.0 }],
    aspectsSummary: null,
    declinationAspects: [],
    declinationAspectsSummary: null,
    configurations: null,
    stelliums: null,
    dominants: null,
    dominantsProfile: null,
    tables: null,
  };
  const westGoodCheck = verifyWesternFrameDetailed(westGood, sampleRef, false);
  const westBadCheck = verifyWesternFrameDetailed(
    { ...westGood, aspects: [{ p1_name: 'Sun', p2_name: 'Mercury', aspect: 'Square', orb: 0.0 }] },
    sampleRef,
    false
  );
  assert(
    westGoodCheck.passed === true &&
      westGoodCheck.aspectsMatched === 1 &&
      westBadCheck.passed === false &&
      westBadCheck.aspectMismatches.length === 1,
    'Western occupancy & aspect verification check failed.'
  );
  regressionResults.push({
    id: 'western_occupancy_and_aspects',
    status: 'PASSED',
    aspectsVerified: westGoodCheck.aspectsMatched,
    badAspectDetected: westBadCheck.aspectMismatches.length,
  });

  // 3h. Quota header summary non-conflation & post-run remaining value
  const quotaCalls: SanitizedProviderCallRecord[] = [
    {
      ...chris4ModeACall,
      id: 'vedic_calculate',
      quotaAndMetaHeaders: { 'x-ratelimit-limit': '60', 'x-ratelimit-remaining': '100' },
    },
    {
      ...chris4ModeBCall,
      id: 'ephemeris',
      quotaAndMetaHeaders: { 'x-ratelimit-limit': '60', 'x-ratelimit-remaining': '96' },
    },
  ];
  const quotaSummary = summarizeObservedQuotaHeaders(quotaCalls);
  assert(
    quotaSummary.remainingQuotaObserved === 'x-ratelimit-remaining: 96' &&
      quotaSummary.initialRemainingQuotaObserved === 'x-ratelimit-remaining: 100' &&
      quotaSummary.rateLimitObserved === 'x-ratelimit-limit: 60',
    `Quota summary mismatch: ${JSON.stringify(quotaSummary)}`
  );
  regressionResults.push({
    id: 'quota_header_summary_accuracy',
    status: 'PASSED',
    initialRemaining: quotaSummary.initialRemainingQuotaObserved,
    finalRemaining: quotaSummary.remainingQuotaObserved,
    rateLimit: quotaSummary.rateLimitObserved,
  });

  // 3i. Panchang request_time_panchang vs daily sunrise calendar Panchang + Vimshottari rollover vs 0.0027y balance artifact
  const panchangDashaModeB = makeProbeCall('timezone_probe_mode_b', {
    chart: {
      ascendant: { degree: sampleRef.lahiriAscendantDeg },
      planets: [
        { name: 'Sun', absolute_degree: sampleRef.lahiriSunLonDeg },
        { name: 'Moon', absolute_degree: sampleRef.lahiriMoonLonDeg },
      ],
    },
    panchang: {
      tithi: { name: 'Shukla Chaturdashi' },
      nakshatra: { name: 'Rohini' },
      vara: 'Tuesday',
      sunrise: '06:17:00',
      sunset: '16:56:00',
      request_time_panchang: {
        tithi: { name: 'Shukla Chaturdashi', paksha: 'Shukla' },
        nakshatra: { name: 'Rohini', pada: 2 },
        yoga: { name: 'Shubha' },
        karana: { name: 'Vanija' },
        sun_longitude: sampleRef.lahiriSunLonDeg,
        moon_longitude: sampleRef.lahiriMoonLonDeg,
      },
    },
    vimshottari_dasha: {
      birth_balance: { lord: 'Moon', remaining_years: 7.4329, full_duration_years: 10 },
      mahadashas: [
        { lord: 'Moon', start_date: '1985-12-24', end_date: '1993-05-31' },
        { lord: 'Mars', start_date: '1993-05-31', end_date: '2000-05-31' },
        { lord: 'Rahu', start_date: '2000-05-31', end_date: '2018-05-31' },
      ],
    },
  });
  const panchangDashaModeA = makeProbeCall('timezone_probe_mode_a', {
    chart: {
      ascendant: { degree: sampleRef.lahiriAscendantDeg },
      planets: [
        { name: 'Sun', absolute_degree: sampleRef.lahiriSunLonDeg },
        { name: 'Moon', absolute_degree: sampleRef.lahiriMoonLonDeg },
      ],
    },
    panchang: {
      tithi: { name: 'Purnima' },
      nakshatra: { name: 'Mrigashira' },
      vara: 'Wednesday',
      sunrise: '11:47:30',
      sunset: '22:26:30',
      request_time_panchang: {
        tithi: { name: 'Shukla Chaturdashi', paksha: 'Shukla' },
        nakshatra: { name: 'Rohini', pada: 2 },
        yoga: { name: 'Shubha' },
        karana: { name: 'Vanija' },
        sun_longitude: sampleRef.lahiriSunLonDeg,
        moon_longitude: sampleRef.lahiriMoonLonDeg,
      },
    },
    vimshottari_dasha: {
      birth_balance: { lord: 'Moon', remaining_years: 7.4356, full_duration_years: 10 },
      mahadashas: [
        { lord: 'Moon', start_date: '1985-12-25', end_date: '1993-06-01' },
        { lord: 'Mars', start_date: '1993-06-01', end_date: '2000-06-01' },
        { lord: 'Rahu', start_date: '2000-06-01', end_date: '2018-06-01' },
      ],
    },
  });
  const panDashaCmp = compareModeAVsModeBResponses(
    panchangDashaModeA,
    panchangDashaModeB,
    sampleInstant
  );
  assert(
    panDashaCmp.panchangAudit?.birthInstantSource === 'request_time_panchang' &&
      panDashaCmp.panchangAudit?.requestTimePanchangEquivalent === true &&
      panDashaCmp.panchangAudit?.equivalent === true &&
      panDashaCmp.panchangAudit?.dailyCalendarDifferences.length === 3 &&
      panDashaCmp.dashaAudit?.isSingleCalendarDayRolloverBalanceArtifact === true &&
      panDashaCmp.dashaAudit?.durationMismatches.length === 0 &&
      panDashaCmp.dashaAudit?.calendarDateRolloverShifts.length === 3 &&
      panDashaCmp.dashaEquivalent === false,
    `Panchang request_time_panchang / Vimshottari rollover test failed: ${JSON.stringify(panDashaCmp)}`
  );
  const partialWithPanProbe: LayerARawProviderRecord = {
    ...syntheticPartialLayerA,
    timezoneEquivalenceCheck: panDashaCmp,
  };
  const panVerificationReport = verifyMasterChartRecord(partialMaster, partialWithPanProbe);
  assert(
    panVerificationReport.epistemicClassification.internalMathConsistencyVerified.some(
      (i) => i.key === 'panchang_request_time_equivalence' && i.status === 'verified'
    ) &&
      panVerificationReport.epistemicClassification.methodologyUnresolved.some(
        (i) => i.key === 'vimshottari_birth_balance_rollover_artifact'
      ),
    'Epistemic classification for request_time_panchang and Vimshottari 0.0027y rollover artifact failed.'
  );
  regressionResults.push({
    id: 'panchang_request_time_and_vimshottari_rollover_audit',
    status: 'PASSED',
    requestTimePanchangEquivalent: panDashaCmp.panchangAudit?.requestTimePanchangEquivalent,
    dailyCalendarDifferencesSeparated: panDashaCmp.panchangAudit?.dailyCalendarDifferences.length,
    dashaRolloverShiftsSeparated: panDashaCmp.dashaAudit?.calendarDateRolloverShifts.length,
    dashaRemainingYearsDelta: panDashaCmp.dashaAudit?.birthBalanceRemainingYearsDelta,
  });

  // 3j. Zero-byte Worker isolate heap rejection test
  assert(normalizePositiveHeapBytes(0) === null, '0 heap bytes must normalize to null');
  assert(normalizePositiveHeapBytes(-5) === null, 'Negative heap bytes must normalize to null');
  const zeroHeapTelemetry = summarizeRuntimeHeapTelemetry(0, 0);
  const validHeapTelemetry = summarizeRuntimeHeapTelemetry(10_000_000, 12_500_000);
  assert(
    zeroHeapTelemetry.heapMemoryStatus === 'unavailable_in_worker_isolate' &&
      zeroHeapTelemetry.heapBeforeBytes === null &&
      zeroHeapTelemetry.heapAfterBytes === null &&
      zeroHeapTelemetry.heapDeltaBytes === null &&
      validHeapTelemetry.heapMemoryStatus === 'measured' &&
      validHeapTelemetry.heapDeltaBytes === 2_500_000,
    `Heap telemetry guard failed: zero=${JSON.stringify(zeroHeapTelemetry)} valid=${JSON.stringify(validHeapTelemetry)}`
  );
  regressionResults.push({
    id: 'worker_zero_byte_heap_rejection',
    status: 'PASSED',
    zeroBytesStatus: zeroHeapTelemetry.heapMemoryStatus,
    positiveBytesStatus: validHeapTelemetry.heapMemoryStatus,
  });

  // 3k. Isolated AstroWay Chris 4 evaluation preflight & secret redaction test
  const astroWayPlan = buildAstroWayChris4EvaluationPlan(sampleInstant);
  const blockedAstroWayBundle = await executeAstroWayEvaluationBundle(sampleInstant, { apiKey: '' });
  const fakeAwKey = 'aw_live_secret_preflight_token';
  const redactedCheck = redactSecretsDeep(
    { headers: { 'x-api-key': fakeAwKey }, text: `Bearer ${fakeAwKey}` },
    [fakeAwKey]
  );
  assert(
    astroWayPlan.validationErrors.length === 0 &&
      astroWayPlan.requests.length === 67 &&
      astroWayPlan.requests.some((r) => r.path === '/vedic/shadbala/kala') &&
      astroWayPlan.requests.some((r) => r.path === '/vedic/bhavabala' && r.declaredQuality === 'yellow') &&
      astroWayPlan.requests.some((r) => r.path === '/vedic/ashtakavarga/shodhana' && r.declaredQuality === 'yellow') &&
      astroWayPlan.requests.some((r) => r.path === '/vedic/varga/D60') &&
      astroWayPlan.requests.some((r) => r.path === '/hellenistic/brennan/lots-15') &&
      blockedAstroWayBundle.status === 'blocked_missing_api_key' &&
      redactedCheck.headers['x-api-key'] === '[REDACTED]' &&
      !JSON.stringify(redactedCheck).includes(fakeAwKey),
    'AstroWay Chris 4 evaluation preflight or redaction test failed.'
  );
  regressionResults.push({
    id: 'astroway_chris4_evaluation_preflight',
    status: 'PASSED',
    plannedEndpoints: astroWayPlan.requests.length,
    freeTierCredits: astroWayPlan.accessRequirements.freeTierCreditsPerMonth,
    blockedStatusWithoutKey: blockedAstroWayBundle.status,
  });

  // 3l. AstroWay Layer A -> Layer B normalization, partial 402 preservation, Kala Mode A/B & epistemic audit
  const makeAwCall = (
    id: string,
    endpoint: string,
    category: string,
    rawData: unknown,
    opts?: { ok?: boolean; httpStatus?: number; accessRestricted?: boolean; declaredQuality?: 'green' | 'yellow' }
  ): SanitizedProviderCallRecord => ({
    id,
    endpoint,
    method: 'POST',
    timestampUtc: new Date().toISOString(),
    sanitizedRequest: { latitude: sampleInstant.input.latitude, longitude: sampleInstant.input.longitude },
    httpStatus: opts?.httpStatus ?? 200,
    ok: opts?.ok ?? true,
    attempts: 1,
    rateWaitMs: 0,
    coordinationMode: 'isolate_memory_only',
    latencyMs: 55,
    payloadBytes: 800,
    category,
    declaredQuality: opts?.declaredQuality ?? 'green',
    accessRestricted: opts?.accessRestricted ?? false,
    creditsUsed: opts?.ok === false ? 0 : 1,
    quotaAndMetaHeaders: { 'x-credits-used': '1', 'x-credits-remaining': '9950' },
    errorMessage: opts?.ok === false ? `HTTP ${opts.httpStatus ?? 402}` : null,
    rawResponse: opts?.ok === false ? { error: 'tier_restricted' } : { ok: true, data: rawData },
  });

  const awTropCusps = sampleRef.tropicalPlacidusCusps;
  const awKpCusps = sampleRef.kpPlacidusCuspsDeg.map((deg, idx) => {
    const nak = getNakshatraAndSubs(deg);
    return {
      house: idx + 1,
      longitude: deg,
      signName: SIGNS[Math.floor(deg / 30) % 12],
      starLordName: nak.nakshatraLord,
      subName: nak.subLord,
      subSubName: nak.subSubLord,
    };
  });
  const awSunKp = normalizeDeg(sampleRef.tropicalSunLonDeg - kpAyRef);
  const awMoonKp = normalizeDeg(sampleRef.tropicalMoonLonDeg - kpAyRef);
  const awSunKpH = findKpHouse(awSunKp);
  const awMoonKpH = findKpHouse(awMoonKp);

  const mockAwLayerA: LayerARawProviderRecord = {
    schemaVersion: 'v2.raw.1.0',
    capturedAtUtc: new Date().toISOString(),
    providerId: 'astroway',
    providerLabel: 'AstroWay V1 API',
    providerBaseUrl: 'https://api.astroway.info/v1',
    inputFingerprint: sampleInstant.inputFingerprint,
    canonicalUtcIso: sampleInstant.utc.iso,
    canonicalJulianDayUt: sampleInstant.utc.julianDayUt,
    acquisitionStatus: 'partial',
    missingDatasets: ['jaimini_yogas (/vedic/jaimini/yogas): [TIER_RESTRICTED] HTTP 402'],
    validationFailures: [],
    calls: {
      chart_sidereal: makeAwCall('chart_sidereal', '/chart', 'natal_core', {
        julianDay: sampleInstant.utc.julianDayUt,
        siderealTime: 5.5,
        houses: { system: 'W', ascendant: sampleRef.lahiriAscendantDeg, mc: sampleRef.lahiriMcDeg, cusps: Array.from({ length: 12 }, (_, i) => normalizeDeg(Math.floor(sampleRef.lahiriAscendantDeg / 30) * 30 + i * 30)) },
        planets: [
          { name: 'Sun', longitude: sampleRef.lahiriSunLonDeg, latitude: 0, distance: 0.983, speedLong: 1.01, isRetrograde: false, declination: -23.4, rightAscension: 270 },
          { name: 'Moon', longitude: sampleRef.lahiriMoonLonDeg, latitude: 1.2, distance: 0.0025, speedLong: 13.1, isRetrograde: false, declination: 21.1, rightAscension: 68 },
          { name: 'Mars', longitude: 185, isRetrograde: false },
          { name: 'Mercury', longitude: 230, isRetrograde: false },
          { name: 'Jupiter', longitude: 295, isRetrograde: false },
          { name: 'Venus', longitude: 245, isRetrograde: false },
          { name: 'Saturn', longitude: 221, isRetrograde: false },
          { name: 'Mean Node', longitude: 12.5352, isRetrograde: true },
          { name: 'South Node', longitude: 192.5352, isRetrograde: true },
        ],
      }),
      chart_tropical: makeAwCall('chart_tropical', '/chart', 'natal_core', {
        julianDay: sampleInstant.utc.julianDayUt,
        houses: { system: 'P', ascendant: sampleRef.tropicalAscendantDeg, mc: sampleRef.tropicalMcDeg, cusps: awTropCusps },
        planets: [
          { name: 'Sun', longitude: sampleRef.tropicalSunLonDeg },
          { name: 'Moon', longitude: sampleRef.tropicalMoonLonDeg },
          { name: 'Mars', longitude: 209 },
          { name: 'Mercury', longitude: 254 },
          { name: 'Jupiter', longitude: 319 },
          { name: 'Venus', longitude: 269 },
          { name: 'Saturn', longitude: 245 },
          { name: 'Uranus', longitude: 259 },
          { name: 'Neptune', longitude: 273 },
          { name: 'Pluto', longitude: 216 },
        ],
        aspects: [
          {
            planet1: { name: 'Sun' },
            planet2: { name: 'Venus' },
            type: { name: 'Conjunction', angle: 0 },
            orb: Number(
              (() => {
                let d = Math.abs(sampleRef.tropicalSunLonDeg - 269);
                if (d > 180) d = 360 - d;
                return d;
              })().toFixed(2)
            ),
          },
        ],
        parallelAspects: [{ planet1: 'Sun', planet2: 'Venus', type: 'Parallel', orb: 0.4 }],
        houseAspects: [{ planet: 'Sun', house: 10, aspect: 'Conjunction' }],
        antiscia: [{ planet: 'Sun', antiscionLongitude: 86.9 }],
        antisciaAspects: [],
      }),
      vedic_kundli: makeAwCall('vedic_kundli', '/vedic/kundli', 'natal_core', {
        ayanamsa: 'lahiri',
        lagna: { longitude: sampleRef.lahiriAscendantDeg, signName: SIGNS[Math.floor(sampleRef.lahiriAscendantDeg / 30) % 12] },
        nakshatra: { name: 'Rohini', pada: 2 },
        dasha: { current: { maha: 'Saturn', antar: 'Mercury' } },
        yogas: { present: ['Raja Yoga', 'Hamsa Mahapurusha Yoga'], dhana: { present: true, contributingPlanets: ['Jupiter', 'Venus'] } },
        doshas: { present: [] },
        grahas: [
          { name: 'Sun', longitude: sampleRef.lahiriSunLonDeg },
          { name: 'Moon', longitude: sampleRef.lahiriMoonLonDeg },
          { name: 'Mars', longitude: 185 },
          { name: 'Mercury', longitude: 230 },
          { name: 'Jupiter', longitude: 295 },
          { name: 'Venus', longitude: 245 },
          { name: 'Saturn', longitude: 221 },
          { name: 'Rahu', longitude: 12.5352, isRetrograde: true },
          { name: 'Ketu', longitude: 192.5352, isRetrograde: true },
        ],
      }),
      vedic_panchang_full: makeAwCall('vedic_panchang_full', '/vedic/panchang/full', 'natal_core', {
        sunrise: '06:17:00',
        sunset: '16:56:00',
        tithi: { name: 'Shukla Chaturdashi' },
        nakshatra: { name: 'Rohini', pada: 2 },
      }),
      ...Object.fromEntries(
        [1, 2, 3, 4, 7, 9, 10, 12, 16, 20, 24, 27, 30, 40, 45, 60].map((div) => [
          `varga_D${div}`,
          makeAwCall(`varga_D${div}`, `/vedic/varga/D${div}`, 'varga', {
            varga: `D${div}`,
            ayanamsa: 23.66,
            lagna: { signName: SIGNS[getVargaSignIndex(sampleRef.lahiriAscendantDeg, div)] },
            planets: [
              { name: 'Sun', signName: SIGNS[getVargaSignIndex(sampleRef.lahiriSunLonDeg, div)], longitude: sampleRef.lahiriSunLonDeg },
              { name: 'Moon', signName: SIGNS[getVargaSignIndex(sampleRef.lahiriMoonLonDeg, div)], longitude: sampleRef.lahiriMoonLonDeg },
            ],
          }),
        ])
      ),
      shadbala_full: makeAwCall('shadbala_full', '/vedic/shadbala/full', 'shadbala', {
        items: [
          { planetName: 'Sun', sthana: 220, dig: 24, kala: 105, cheshta: 1, naisargika: 60, drik: 8, totalVirupa: 418, totalRupa: 6.97 },
          { planetName: 'Moon', sthana: 210, dig: 33, kala: 123, cheshta: 51, naisargika: 51.43, drik: -30, totalVirupa: 438.43, totalRupa: 7.31 },
          { planetName: 'Mars', sthana: 190, dig: 43, kala: 165, cheshta: 23, naisargika: 17.14, drik: 12, totalVirupa: 450.14, totalRupa: 7.5 },
          { planetName: 'Mercury', sthana: 256, dig: 58, kala: 127, cheshta: 27, naisargika: 25.71, drik: 14, totalVirupa: 507.71, totalRupa: 8.46 },
          { planetName: 'Jupiter', sthana: 126, dig: 37, kala: 142, cheshta: 17, naisargika: 34.29, drik: -29, totalVirupa: 327.29, totalRupa: 5.45 },
          { planetName: 'Venus', sthana: 151, dig: 34, kala: 72, cheshta: 3, naisargika: 42.86, drik: 10, totalVirupa: 312.86, totalRupa: 5.21 },
          { planetName: 'Saturn', sthana: 214, dig: 2, kala: 104, cheshta: 11, naisargika: 8.57, drik: 15, totalVirupa: 354.57, totalRupa: 5.91 },
        ],
      }),
      shadbala_sthana: makeAwCall('shadbala_sthana', '/vedic/shadbala/sthana', 'shadbala', { items: [] }),
      shadbala_kala: makeAwCall('shadbala_kala', '/vedic/shadbala/kala', 'shadbala', {
        items: [
          { planetName: 'Sun', nathonnatha: 20, paksha: 30, tribhaga: 10, abdaMasaVaraHora: 15, ayana: 30, yuddha: 0, total: 105 },
          { planetName: 'Moon', nathonnatha: 40, paksha: 45, tribhaga: 8, abdaMasaVaraHora: 15, ayana: 15, yuddha: 0, total: 123 },
          { planetName: 'Mars', nathonnatha: 50, paksha: 30, tribhaga: 20, abdaMasaVaraHora: 45, ayana: 20, yuddha: 0, total: 165 },
          { planetName: 'Mercury', nathonnatha: 60, paksha: 20, tribhaga: 10, abdaMasaVaraHora: 20, ayana: 17, yuddha: 0, total: 127 },
          { planetName: 'Jupiter', nathonnatha: 50, paksha: 40, tribhaga: 15, abdaMasaVaraHora: 15, ayana: 22, yuddha: 0, total: 142 },
          { planetName: 'Venus', nathonnatha: 20, paksha: 20, tribhaga: 10, abdaMasaVaraHora: 12, ayana: 10, yuddha: 0, total: 72 },
          { planetName: 'Saturn', nathonnatha: 40, paksha: 30, tribhaga: 10, abdaMasaVaraHora: 12, ayana: 12, yuddha: 0, total: 104 },
        ],
      }),
      shadbala_ishta_kashta: makeAwCall('shadbala_ishta_kashta', '/vedic/shadbala/ishta-kashta', 'shadbala', { items: [{ planetName: 'Sun', ishta: 32, kashta: 28 }] }, { declaredQuality: 'yellow' }),
      bhavabala: makeAwCall('bhavabala', '/vedic/bhavabala', 'bhavabala', { houses: [] }, { declaredQuality: 'yellow' }),
      yogas_parashara_full: makeAwCall('yogas_parashara_full', '/vedic/yogas/parashara/full', 'yoga_dosha', {
        raja: { present: true, strength: 'strong', contributingPlanets: ['Jupiter', 'Venus'], details: ['9L + 10L link'] },
        dhana: { present: true, strength: 'moderate', contributingPlanets: ['Jupiter', 'Mercury'], details: ['2L + 11L link'] },
        dharmaKarmadhipati: { present: false, contributingPlanets: [] },
        gajakesari: { present: false, details: [] },
        adhi: { present: false, contributingPlanets: [] },
        panchaMahapurusha: {
          presentCount: 1,
          yogas: [
            { yogaName: 'Hamsa Mahapurusha Yoga', planetName: 'Jupiter', present: false },
            { yogaName: 'Ruchaka Mahapurusha Yoga', planetName: 'Mars', present: true, sign: 'Capricorn', house: 10 },
          ],
        },
      }),
      yogas_jaimini_full: makeAwCall('yogas_jaimini_full', '/vedic/yogas/jaimini/full', 'yoga_dosha', {
        raja: { present: true, description: 'AK + AmK mutual aspect' },
        dhana: { present: false },
        daridra: { present: false },
        viparita: { present: false },
      }),
      doshas_parashara_full: makeAwCall('doshas_parashara_full', '/vedic/doshas/parashara/full', 'yoga_dosha', {
        mangal: { present: false },
        kaalSarp: { present: false },
      }),
      kp_sub_lords: makeAwCall('kp_sub_lords', '/vedic/kp/sub-lords', 'kp', {
        cusps: awKpCusps,
        planets: [
          { grahaName: 'Sun', longitude: awSunKp },
          { grahaName: 'Moon', longitude: awMoonKp },
          { grahaName: 'Mean Node', longitude: 12.5352 },
        ],
      }),
      kp_cusps: makeAwCall('kp_cusps', '/vedic/kp/cusps', 'kp', { ayanamsa: 23.56, method: 'placidus', cusps: awKpCusps }),
      kp_planet_cuspal_position: makeAwCall('kp_planet_cuspal_position', '/vedic/kp/planet-cuspal-position', 'kp', {
        planets: [
          { grahaName: 'Sun', house: awSunKpH },
          { grahaName: 'Moon', house: awMoonKpH },
        ],
      }),
      kp_significators: makeAwCall('kp_significators', '/vedic/kp/significators', 'kp', {
        significators: [
          { grahaName: 'Sun', levels: { l1: [], l2: [awSunKpH], l3: [], l4: sunOwned } },
          { grahaName: 'Moon', levels: { l1: [], l2: [awMoonKpH], l3: [], l4: moonOwned } },
        ],
      }),
      jaimini_yogas: makeAwCall('jaimini_yogas', '/vedic/jaimini/yogas', 'jaimini', null, { ok: false, httpStatus: 402, accessRestricted: true }),
      dashas_vimshottari_prana: makeAwCall('dashas_vimshottari_prana', '/vedic/dashas/vimshottari/prana', 'dasha', {
        initial: { initialPlanetName: 'Moon', balanceYears: 7.435, elapsedYears: 2.565 },
        periods: [{ planetName: 'Moon', startDate: '1985-12-25', endDate: '1993-06-01', durationYears: 7.435 }],
      }),
    },
    timezoneEquivalenceCheck: null,
    ephemerisTimestampCheck: null,
    quotaAndPerformanceSummary: {
      plannedRequestsCount: 33,
      totalCalls: 33,
      actualHttpRequestsSent: 33,
      retryCount: 0,
      successfulCalls: 32,
      failedCalls: 1,
      tierRestrictedCalls: 1,
      totalLatencyMs: 660,
      totalRateWaitMs: 0,
      totalPayloadBytes: 9600,
      coordinationModesObserved: ['isolate_memory_only'],
      quotaHeadersObserved: {
        status: 'measured_from_headers',
        observedHeadersByEndpoint: {},
        remainingQuotaObserved: 'x-credits-remaining: 9950',
        rateLimitObserved: null,
        creditsUsedTotal: 32,
        creditsRemainingFinal: '9950',
        tierRestrictedEndpoints: ['jaimini_yogas (/vedic/jaimini/yogas: HTTP 402)'],
        note: 'Mocked AstroWay test',
      },
    },
  };

  const awMaster = buildLayerBMasterChartRecord({ instant: sampleInstant, rawLayerA: mockAwLayerA });
  const awVerif = verifyMasterChartRecord(awMaster, mockAwLayerA);
  const awCmp = buildLegacyVsV2ComparisonReport({
    profileId: 'chris-4-aw',
    profileName: 'Chris 4 AstroWay',
    legacyChartJson: null,
    instant: sampleInstant,
    layerB: awMaster,
  });

  // Kala subcomponent Mode A vs Mode B delta detection test
  const awKalaProbe = compareAstroWayModeAVsModeBResponses({
    instant: sampleInstant,
    chartA: { id: 'a', path: '/chart', category: 'natal_core', declaredQuality: 'green', qualityCaveat: null, httpStatus: 200, ok: true, attempts: 1, accessRestricted: false, creditsUsed: 1, latencyMs: 10, payloadBytes: 10, creditAndMetaHeaders: {}, sanitizedRequest: {}, errorMessage: null, rawResponse: mockAwLayerA.calls.chart_sidereal.rawResponse },
    chartB: { id: 'b', path: '/chart', category: 'timezone_probe', declaredQuality: 'green', qualityCaveat: null, httpStatus: 200, ok: true, attempts: 1, accessRestricted: false, creditsUsed: 1, latencyMs: 10, payloadBytes: 10, creditAndMetaHeaders: {}, sanitizedRequest: {}, errorMessage: null, rawResponse: mockAwLayerA.calls.chart_sidereal.rawResponse },
    shadbalaFullA: { id: 'sfa', path: '/vedic/shadbala/full', category: 'shadbala', declaredQuality: 'green', qualityCaveat: null, httpStatus: 200, ok: true, attempts: 1, accessRestricted: false, creditsUsed: 1, latencyMs: 10, payloadBytes: 10, creditAndMetaHeaders: {}, sanitizedRequest: {}, errorMessage: null, rawResponse: mockAwLayerA.calls.shadbala_full.rawResponse },
    shadbalaFullB: {
      id: 'sfb', path: '/vedic/shadbala/full', category: 'timezone_probe', declaredQuality: 'green', qualityCaveat: null, httpStatus: 200, ok: true, attempts: 1, accessRestricted: false, creditsUsed: 1, latencyMs: 10, payloadBytes: 10, creditAndMetaHeaders: {}, sanitizedRequest: {}, errorMessage: null,
      rawResponse: {
        ok: true,
        data: {
          items: [
            { planetName: 'Sun', sthana: 220, dig: 24, kala: 120, cheshta: 1, naisargika: 60, drik: 8, totalVirupa: 433, totalRupa: 7.22 },
          ],
        },
      },
    },
    shadbalaKalaA: { id: 'ska', path: '/vedic/shadbala/kala', category: 'shadbala', declaredQuality: 'green', qualityCaveat: null, httpStatus: 200, ok: true, attempts: 1, accessRestricted: false, creditsUsed: 1, latencyMs: 10, payloadBytes: 10, creditAndMetaHeaders: {}, sanitizedRequest: {}, errorMessage: null, rawResponse: mockAwLayerA.calls.shadbala_kala.rawResponse },
    shadbalaKalaB: {
      id: 'skb', path: '/vedic/shadbala/kala', category: 'timezone_probe', declaredQuality: 'green', qualityCaveat: null, httpStatus: 200, ok: true, attempts: 1, accessRestricted: false, creditsUsed: 1, latencyMs: 10, payloadBytes: 10, creditAndMetaHeaders: {}, sanitizedRequest: {}, errorMessage: null,
      rawResponse: {
        ok: true,
        data: {
          items: [
            { planetName: 'Sun', nathonnatha: 20, paksha: 30, tribhaga: 10, abdaMasaVaraHora: 30, ayana: 30, yuddha: 0, total: 120 },
          ],
        },
      },
    },
  });

  const awFailedChecks = awVerif.checks.filter((c) => !c.passed).map((c) => `${c.id}: ${c.observed}`);
  assert(
    awMaster.providerId === 'astroway' &&
      awMaster.frames.vedicLahiri.data?.planets.some((p) => p.name === 'Rahu') &&
      awMaster.frames.vedicLahiri.data?.yogas?.items.length === 4 &&
      awMaster.frames.kpPlacidus.data?.cusps.length === 12 &&
      awMaster.frames.westernTropical.data?.houses.length === 12 &&
      awMaster.frames.astronomicalTelemetry.data?.bodies.Sun !== undefined &&
      awMaster.shadbalaReconciliation.data?.authoritativeDesignation === 'unassigned_pending_reconciliation' &&
      awVerif.mode === 'live_and_offline' &&
      awVerif.failedCount === 0 &&
      awVerif.epistemicClassification.independentlyValidatedAgainstExternalReference.length === 0 &&
      awVerif.epistemicClassification.methodologyUnresolved.some((i) => i.key === 'astroway_yellow_bhavabala') &&
      awVerif.epistemicClassification.datasetUnavailable.some((i) => i.key === 'astroway_failed_jaimini_yogas') &&
      awCmp.primaryCoordinatesComparison.ascendant.v2ProviderDeg !== null &&
      awKalaProbe.shadbalaComparison?.perPlanet[0]?.subcomponentDeltas?.abdaMasaVaraHora === -15,
    `AstroWay normalization, epistemic audit, and Kala Mode A/B probe test failed. failedChecks=${JSON.stringify(awFailedChecks)}`
  );
  regressionResults.push({
    id: 'astroway_normalization_epistemic_and_kala_probe',
    status: 'PASSED',
    verificationMode: awVerif.mode,
    failedCount: awVerif.failedCount,
    normalizedActiveYogas: awMaster.frames.vedicLahiri.data?.yogas?.items.length ?? 0,
    externalBucketCount: awVerif.epistemicClassification.independentlyValidatedAgainstExternalReference.length,
    detectedSunAbdaMasaVaraHoraDelta: awKalaProbe.shadbalaComparison?.perPlanet[0]?.subcomponentDeltas?.abdaMasaVaraHora,
  });

  // 3m. AstroWay Rate-Limit Header Parsing (Retry-After + x-ratelimit-reset + remaining=0)
  const fixedNow = Date.UTC(2026, 10, 27, 10, 0, 0);
  const parsedSec = parseAstroWayRateLimitHeaders(
    {
      'retry-after': '47',
      'x-ratelimit-remaining': '0',
      'x-ratelimit-limit': '10',
    },
    fixedNow
  );
  const parsedEpochReset = parseAstroWayRateLimitHeaders(
    {
      'x-ratelimit-reset': String(Math.floor(fixedNow / 1000) + 52),
      'x-ratelimit-remaining': '0',
    },
    fixedNow
  );
  assert(
    parsedSec.retryAfterMs === 47_000 &&
      parsedSec.remaining === 0 &&
      parsedSec.limit === 10 &&
      parsedEpochReset.retryAfterMs !== null &&
      parsedEpochReset.retryAfterMs >= 51_000 &&
      parsedEpochReset.retryAfterMs <= 52_500,
    'AstroWay rate-limit header parser failed.'
  );
  regressionResults.push({ id: 'astroway_rate_limit_header_parsing', status: 'PASSED' });

  // 3n. Priority Tier 1 Order + Cooldown Halt & Resumable Batch without Re-Calling Settled Endpoints
  const awPlanSpecs = buildAstroWayChris4EvaluationPlan(sampleInstant, { timeMode: 'local_iana' });
  const awProbeSpecs = buildAstroWayProbeSpecs(sampleInstant, true);
  const orderedSpecs = orderAstroWaySpecsForPriorityVerification(awPlanSpecs.requests, awProbeSpecs);
  assert(
    orderedSpecs[0].id === 'chart_sidereal' &&
      orderedSpecs[1].id === 'timezone_probe_mode_b_chart' &&
      orderedSpecs[2].id === 'shadbala_full' &&
      orderedSpecs[3].id === 'timezone_probe_mode_b_shadbala_full' &&
      orderedSpecs[4].id === 'shadbala_kala' &&
      orderedSpecs[5].id === 'timezone_probe_mode_b_shadbala_kala' &&
      orderedSpecs[8].id === 'bhavabala',
    'Priority Tier 1 ordering for AstroWay failed.'
  );

  await resetAstroWayIsolateRateStateForTests();
  const calledPathsBatch1: string[] = [];
  const mockFetchBatch1 = async (url: string, _init?: RequestInit): Promise<Response> => {
    const pathname = new URL(url).pathname;
    calledPathsBatch1.push(pathname);
    if (calledPathsBatch1.length === 1) {
      return new Response(
        JSON.stringify({ ok: true, data: mockAwLayerA.calls.chart_sidereal.rawResponse }),
        { status: 200, headers: { 'x-ratelimit-remaining': '8', 'x-ratelimit-limit': '10' } }
      );
    }
    if (calledPathsBatch1.length === 2) {
      return new Response(JSON.stringify({ ok: false, message: 'Upgrade required' }), {
        status: 402,
        headers: { 'x-ratelimit-remaining': '7', 'x-ratelimit-limit': '10' },
      });
    }
    return new Response(JSON.stringify({ ok: false, message: 'Rate limit exceeded' }), {
      status: 429,
      headers: {
        'retry-after': '48',
        'x-ratelimit-remaining': '0',
        'x-ratelimit-limit': '10',
      },
    });
  };

  const batch1 = await executeAstroWayBatchedBundle(sampleInstant, {
    apiKey: 'test-key-redacted',
    includeTimezoneEquivalenceProbe: true,
    sessionId: 'sess-test-1',
    batchSize: 8,
    fetchFn: mockFetchBatch1,
  });
  assert(
    calledPathsBatch1.length === 3 &&
      batch1.batchState.status === 'waiting_rate_limit' &&
      batch1.batchState.retryAfterMs > 40_000 &&
      batch1.layerA.quotaAndPerformanceSummary.actualHttpRequestsSent === 3 &&
      batch1.layerA.calls.shadbala_kala.attempts === 0 &&
      batch1.layerA.calls.shadbala_kala.acquisitionClassification === 'not_yet_tested' &&
      batch1.layerA.calls.shadbala_full.acquisitionClassification === 'rate_limited' &&
      batch1.layerA.calls.timezone_probe_mode_b_chart.acquisitionClassification === 'tier_restricted',
    'Batched AstroWay cooldown halt & 7-state classification failed.'
  );

  // Attempting resume inside active cooldown must NOT send any HTTP request
  let calledDuringCooldown = 0;
  const blockedDuringCooldown = await executeAstroWayBatchedBundle(sampleInstant, {
    apiKey: 'test-key-redacted',
    includeTimezoneEquivalenceProbe: true,
    sessionId: 'sess-test-1',
    existingCalls: batch1.updatedCalls,
    batchSize: 8,
    batchIndex: 2,
    fetchFn: async () => {
      calledDuringCooldown++;
      return new Response('{}', { status: 200 });
    },
  });
  assert(
    calledDuringCooldown === 0 &&
      blockedDuringCooldown.batchState.executedThisBatch === 0 &&
      blockedDuringCooldown.batchState.status === 'waiting_rate_limit',
    'Cooldown guard failed to block early request.'
  );

  // After reset window expires, resume must skip settled 200 & 402 and retry 429 shadbala_full first
  await resetAstroWayIsolateRateStateForTests();
  const calledPathsBatch2: string[] = [];
  const batch2 = await executeAstroWayBatchedBundle(sampleInstant, {
    apiKey: 'test-key-redacted',
    includeTimezoneEquivalenceProbe: true,
    sessionId: 'sess-test-1',
    existingCalls: batch1.updatedCalls,
    batchSize: 3,
    batchIndex: 2,
    resumedFromSession: true,
    fetchFn: async (url: string) => {
      calledPathsBatch2.push(new URL(url).pathname);
      return new Response(JSON.stringify({ ok: true, data: { items: [] } }), {
        status: 200,
        headers: { 'x-ratelimit-remaining': '7', 'x-ratelimit-limit': '10' },
      });
    },
  });
  assert(
    calledPathsBatch2.length === 3 &&
      calledPathsBatch2[0].endsWith('/vedic/shadbala/full') &&
      batch2.updatedCalls.chart_sidereal.ok &&
      batch2.updatedCalls.timezone_probe_mode_b_chart.acquisitionClassification === 'tier_restricted',
    `Batched resume failed to preserve settled 200/402 calls and retry 429 (paths=${JSON.stringify(calledPathsBatch2)}).`
  );
  await resetAstroWayIsolateRateStateForTests();
  regressionResults.push({ id: 'astroway_batched_cooldown_halt_and_resume', status: 'PASSED' });

  // 3s. Session-Aware Diagnostic Lock Contention, Release, Renewal & Stale-Lock Recovery
  resetV2DiagnosticLockForTests();
  const lockA = await acquireV2DiagnosticRunLock({
    adminUserId: 'admin-1',
    profileId: 'chris-4',
    sessionId: 'sess-lock-A',
    provider: 'astroway',
  });
  assert(lockA.acquired && Boolean(lockA.lockId), 'Session A should acquire diagnostic lock.');

  // Unrelated session B and FreeAstroAPI non-session run must be rejected with conflict
  const lockBBlocked = await acquireV2DiagnosticRunLock({
    adminUserId: 'admin-1',
    profileId: 'chris-4',
    sessionId: 'sess-lock-B',
    provider: 'astroway',
  });
  const lockFreeBlocked = await acquireV2DiagnosticRunLock({
    adminUserId: 'admin-1',
    profileId: 'chris-4',
    sessionId: null,
    provider: 'freeastroapi',
  });
  assert(
    !lockBBlocked.acquired &&
      lockBBlocked.code === 'DIAGNOSTIC_RUN_IN_PROGRESS' &&
      !lockFreeBlocked.acquired &&
      lockFreeBlocked.code === 'DIAGNOSTIC_RUN_IN_PROGRESS',
    'Active Session A lock failed to block unrelated concurrent runs.'
  );

  // Lock renewal succeeds for valid lockId and fails for invalid lockId
  const renewedValid = await renewV2DiagnosticRunLock({ lockId: lockA.lockId, sessionId: 'sess-lock-A' });
  const renewedInvalid = await renewV2DiagnosticRunLock({ lockId: 'wrong-lock-id', sessionId: 'sess-lock-A' });
  assert(renewedValid && !renewedInvalid, 'Diagnostic lock renewal validation failed.');

  // Pre-response release frees Session A to immediately resume Batch 2
  await releaseV2DiagnosticRunLock({
    adminUserId: 'admin-1',
    profileId: 'chris-4',
    lockId: lockA.lockId,
    sessionId: 'sess-lock-A',
  });
  const lockABatch2 = await acquireV2DiagnosticRunLock({
    adminUserId: 'admin-1',
    profileId: 'chris-4',
    sessionId: 'sess-lock-A',
    provider: 'astroway',
  });
  assert(lockABatch2.acquired && Boolean(lockABatch2.lockId), 'Same session Batch 2 failed after release.');

  // Same-session manual resume takeover after stalled worker (>3s without heartbeat)
  setV2DiagnosticLockClockOffsetForTests(4_500);
  const lockASameSessionResume = await acquireV2DiagnosticRunLock({
    adminUserId: 'admin-1',
    profileId: 'chris-4',
    sessionId: 'sess-lock-A',
    provider: 'astroway',
    allowSameSessionResume: true,
  });
  assert(
    lockASameSessionResume.acquired && lockASameSessionResume.recoveredStaleLock === true,
    'Same-session manual resume should reclaim stalled lock of same session.'
  );

  // Stale heartbeat expiry (>20s) allows unrelated session B to recover abandoned lock
  setV2DiagnosticLockClockOffsetForTests(30_000);
  const lockBRecovered = await acquireV2DiagnosticRunLock({
    adminUserId: 'admin-1',
    profileId: 'chris-4',
    sessionId: 'sess-lock-B',
    provider: 'astroway',
  });
  assert(
    lockBRecovered.acquired && lockBRecovered.recoveredStaleLock === true,
    'Stale abandoned lock was not recovered after heartbeat expiry.'
  );
  resetV2DiagnosticLockForTests();
  regressionResults.push({ id: 'session_aware_lock_contention_renewal_and_recovery', status: 'PASSED' });

  // 3t. Queued vs Failed Aggregate Counter Accuracy (8 acquired + 64 queued => 0 failed)
  await resetAstroWayIsolateRateStateForTests();
  const batch8Queued64 = await executeAstroWayBatchedBundle(sampleInstant, {
    apiKey: 'test-key-redacted',
    includeTimezoneEquivalenceProbe: true,
    sessionId: 'sess-queued-counter',
    batchSize: 8,
    skipGlobalCooldown: true,
    fetchFn: async () =>
      new Response(JSON.stringify({ ok: true, data: { items: [] } }), {
        status: 200,
        headers: { 'x-ratelimit-remaining': '9', 'x-ratelimit-limit': '10' },
      }),
  });
  assert(
    batch8Queued64.layerA.quotaAndPerformanceSummary.successfulCalls === 8 &&
      batch8Queued64.layerA.quotaAndPerformanceSummary.unexecutedCalls === 64 &&
      batch8Queued64.layerA.quotaAndPerformanceSummary.failedCalls === 0 &&
      batch8Queued64.batchState.status === 'in_progress' &&
      batch8Queued64.batchState.remainingEligibleCount === 64,
    `Queued requests miscounted as failed (ok=${batch8Queued64.layerA.quotaAndPerformanceSummary.successfulCalls}, failed=${batch8Queued64.layerA.quotaAndPerformanceSummary.failedCalls}, queued=${batch8Queued64.layerA.quotaAndPerformanceSummary.unexecutedCalls}).`
  );
  regressionResults.push({ id: 'queued_not_counted_as_failed_aggregate_counter', status: 'PASSED' });

  // 3u. Full Multi-Batch Continuation (0 -> Terminal State) Across 429 Cooldowns & Persistent Failures
  await resetAstroWayIsolateRateStateForTests();
  const multiBatchCallCounts = new Map<string, number>();
  let totalHttpSentSimulated = 0;
  let existingCallsAcc: Record<string, SanitizedProviderCallRecord> | undefined;
  let mbBatchIndex = 0;
  let priorWaitAcc = 0;
  let finalBatchResult: Awaited<ReturnType<typeof executeAstroWayBatchedBundle>> | null = null;
  let loops = 0;
  const multiBatchSessionId = 'sess-full-multibatch';

  while (loops < 20) {
    loops++;
    const step = await executeAstroWayBatchedBundle(sampleInstant, {
      apiKey: 'test-key-redacted',
      includeTimezoneEquivalenceProbe: true,
      sessionId: multiBatchSessionId,
      existingCalls: existingCallsAcc,
      batchSize: 8,
      batchIndex: mbBatchIndex,
      priorRateLimitWindowWaitMs: priorWaitAcc,
      resumedFromSession: mbBatchIndex > 0,
      fetchFn: async (url: string) => {
        totalHttpSentSimulated++;
        const p = new URL(url).pathname;
        const count = (multiBatchCallCounts.get(p) || 0) + 1;
        multiBatchCallCounts.set(p, count);

        // Trigger a 429 cooldown once on request #12, then recover cleanly on retry
        if (totalHttpSentSimulated === 12) {
          return new Response(JSON.stringify({ ok: false, message: 'Rate limited' }), {
            status: 429,
            headers: { 'retry-after': '1', 'x-ratelimit-remaining': '0', 'x-ratelimit-limit': '10' },
          });
        }
        // Tier-restricted endpoint (402) must settle immediately without retry
        if (p.endsWith('/vedic/jaimini/yogas')) {
          return new Response(JSON.stringify({ ok: false, message: 'Tier restricted' }), { status: 402 });
        }
        // Persistent HTTP 500 must retry at most once (2 total attempts) and settle to reach terminal state
        if (p.endsWith('/vedic/kp/fortuna')) {
          return new Response(JSON.stringify({ ok: false, message: 'Server error' }), { status: 500 });
        }
        return new Response(JSON.stringify({ ok: true, data: { items: [] } }), {
          status: 200,
          headers: { 'x-ratelimit-remaining': '8', 'x-ratelimit-limit': '10' },
        });
      },
    });

    existingCallsAcc = step.updatedCalls;
    mbBatchIndex = step.batchState.batchIndex;
    priorWaitAcc = step.batchState.totalRateLimitWindowWaitMs;
    finalBatchResult = step;

    // Every intermediate queued state must report failedCalls only for actual non-200 attempts, never queued items
    assert(
      step.layerA.quotaAndPerformanceSummary.unexecutedCalls ===
        step.batchState.classificationCounts.not_yet_tested,
      'Unexecuted count mismatch during multi-batch loop.'
    );

    if (step.batchState.status === 'waiting_rate_limit') {
      // Simulate cooldown expiry without waiting full wall clock
      await resetAstroWayIsolateRateStateForTests();
      continue;
    }
    if (
      step.batchState.status === 'completed' ||
      step.batchState.status === 'completed_with_restrictions' ||
      step.batchState.remainingEligibleCount === 0
    ) {
      break;
    }
  }

  assert(
    finalBatchResult !== null &&
      loops < 20 &&
      finalBatchResult.batchState.status === 'completed_with_restrictions' &&
      finalBatchResult.batchState.remainingEligibleCount === 0 &&
      finalBatchResult.layerA.quotaAndPerformanceSummary.totalCalls === 72 &&
      finalBatchResult.layerA.quotaAndPerformanceSummary.unexecutedCalls === 0 &&
      finalBatchResult.layerA.quotaAndPerformanceSummary.successfulCalls === 70 &&
      finalBatchResult.layerA.quotaAndPerformanceSummary.tierRestrictedCalls === 1 &&
      finalBatchResult.layerA.quotaAndPerformanceSummary.runtimeBlockedCalls === 1 &&
      finalBatchResult.layerA.quotaAndPerformanceSummary.actualHttpRequestsSent === 74 &&
      finalBatchResult.layerA.quotaAndPerformanceSummary.retryCount === 2,
    `Full 72-endpoint multi-batch loop failed (status=${finalBatchResult?.batchState.status}, loops=${loops}, ok=${finalBatchResult?.layerA.quotaAndPerformanceSummary.successfulCalls}, sent=${finalBatchResult?.layerA.quotaAndPerformanceSummary.actualHttpRequestsSent}, retries=${finalBatchResult?.layerA.quotaAndPerformanceSummary.retryCount}).`
  );
  regressionResults.push({
    id: 'astroway_full_multibatch_continuation_to_terminal_state',
    status: 'PASSED',
    batchesExecuted: loops,
    totalHttpRequestsSent: finalBatchResult!.layerA.quotaAndPerformanceSummary.actualHttpRequestsSent,
    retryCount: finalBatchResult!.layerA.quotaAndPerformanceSummary.retryCount,
    terminalStatus: finalBatchResult!.batchState.status,
  });

  // 3v. Interrupted 8/72 Session Persistence, Discovery & Recovery Without Repeating Settled Calls
  resetAstroWayIsolateSessionsForTests();
  await resetAstroWayIsolateRateStateForTests();
  const interruptedSessionId = 'sess-interrupted-8-of-72';
  await saveAstroWayBatchSession({
    sessionId: interruptedSessionId,
    providerId: 'astroway',
    // Intentionally omit profileId to match legacy pre-fix Batch 1 stored row shape
    inputFingerprint: sampleInstant.inputFingerprint,
    includeTimezoneEquivalenceProbe: true,
    batchIndex: 1,
    totalRateLimitWindowWaitMs: 0,
    createdAtMs: Date.now() - 10_000,
    updatedAtMs: Date.now() - 5_000,
    calls: batch8Queued64.updatedCalls,
  });

  const discovered = await listResumableAstroWaySessions({
    profileId: 'chris-4-profile',
    inputFingerprint: sampleInstant.inputFingerprint,
  });
  assert(
    discovered.length === 1 &&
      discovered[0].sessionId === interruptedSessionId &&
      discovered[0].matchesFingerprint === true &&
      discovered[0].successfulCount === 8 &&
      discovered[0].queuedCount === 64 &&
      discovered[0].failedCount === 0 &&
      discovered[0].remainingEligibleCount === 64,
    'Interrupted 8/72 session discovery failed.'
  );

  const loadedInterrupted = await loadAstroWayBatchSession(discovered[0].sessionId);
  assert(loadedInterrupted !== null, 'Failed to load interrupted session from coordinator.');
  const hydratedZeroHttp = await reconstructAstroWayLayerAFromSession({
    instant: sampleInstant,
    session: loadedInterrupted!,
    skipGlobalCooldownRead: true,
  });
  assert(
    hydratedZeroHttp.layerA.quotaAndPerformanceSummary.successfulCalls === 8 &&
      hydratedZeroHttp.layerA.quotaAndPerformanceSummary.failedCalls === 0 &&
      hydratedZeroHttp.layerA.quotaAndPerformanceSummary.unexecutedCalls === 64 &&
      hydratedZeroHttp.batchState.status === 'paused_partial',
    'Zero-HTTP session bundle reconstruction failed.'
  );

  // Resume from interrupted 8/72 session and ensure the 8 already-succeeded endpoints are NEVER called again
  const alreadyAcquiredIds = new Set(
    Object.values(loadedInterrupted!.calls)
      .filter((c) => c.ok)
      .map((c) => c.id)
  );
  const resumedPaths: string[] = [];
  const resumedBatch2 = await executeAstroWayBatchedBundle(sampleInstant, {
    apiKey: 'test-key-redacted',
    includeTimezoneEquivalenceProbe: loadedInterrupted!.includeTimezoneEquivalenceProbe,
    existingCalls: loadedInterrupted!.calls,
    sessionId: loadedInterrupted!.sessionId,
    batchSize: 8,
    batchIndex: loadedInterrupted!.batchIndex,
    resumedFromSession: true,
    skipGlobalCooldown: true,
    fetchFn: async (url: string) => {
      const p = new URL(url).pathname;
      resumedPaths.push(p);
      return new Response(JSON.stringify({ ok: true, data: { items: [] } }), { status: 200 });
    },
  });
  // Verify Batch 2 ran 8 NEW endpoints, accumulated 16 total OK, and did not repeat any Batch 1 succeeded spec IDs
  const batch1SucceededSpecIds = Object.values(loadedInterrupted!.calls)
    .filter((c) => c.ok)
    .map((c) => c.id);
  const batch2CallAttemptsUnchanged = batch1SucceededSpecIds.every(
    (id) => resumedBatch2.updatedCalls[id]?.attempts === loadedInterrupted!.calls[id]?.attempts
  );
  assert(
    alreadyAcquiredIds.size === 8 &&
      resumedPaths.length === 8 &&
      batch2CallAttemptsUnchanged &&
      resumedBatch2.layerA.quotaAndPerformanceSummary.successfulCalls === 16 &&
      resumedBatch2.layerA.quotaAndPerformanceSummary.failedCalls === 0 &&
      resumedBatch2.layerA.quotaAndPerformanceSummary.unexecutedCalls === 56,
    'Resuming interrupted 8/72 session repeated settled calls or failed to accumulate responses.'
  );
  await deleteAstroWayBatchSession(interruptedSessionId);
  resetAstroWayIsolateSessionsForTests();
  regressionResults.push({ id: 'astroway_interrupted_8_of_72_session_recovery', status: 'PASSED' });

  // 3o. Rate-Limited / Unexecuted Timezone Probe MUST NOT be Marked a Mathematical Failure
  const rateLimitedTzCheck = compareAstroWayModeAVsModeBResponses({
    instant: sampleInstant,
    chartA: { id: 'chart_sidereal', path: '/chart', category: 'natal_core', declaredQuality: 'green', qualityCaveat: null, httpStatus: 200, ok: true, attempts: 1, accessRestricted: false, acquisitionClassification: 'successfully_acquired', creditsUsed: 1, latencyMs: 10, payloadBytes: 10, creditAndMetaHeaders: {}, sanitizedRequest: {}, errorMessage: null, rawResponse: mockAwLayerA.calls.chart_sidereal.rawResponse },
    chartB: { id: 'timezone_probe_mode_b_chart', path: '/chart', category: 'timezone_probe', declaredQuality: 'green', qualityCaveat: null, httpStatus: 429, ok: false, attempts: 1, accessRestricted: false, acquisitionClassification: 'rate_limited', creditsUsed: 0, latencyMs: 10, payloadBytes: 10, creditAndMetaHeaders: {}, sanitizedRequest: {}, errorMessage: 'HTTP 429', rawResponse: null },
  });
  const rlMaster = buildLayerBMasterChartRecord({
    instant: sampleInstant,
    rawLayerA: { ...mockAwLayerA, timezoneEquivalenceCheck: rateLimitedTzCheck },
  });
  const rlVerif = verifyMasterChartRecord(rlMaster, {
    ...mockAwLayerA,
    timezoneEquivalenceCheck: rateLimitedTzCheck,
  });
  assert(
    rateLimitedTzCheck.status === 'incomplete_due_to_rate_limit' &&
      rateLimitedTzCheck.executed === false &&
      !rlVerif.checks.some((c) => c.id === 'timezone_mode_a_vs_b' && !c.passed) &&
      !rlVerif.epistemicClassification.methodologyUnresolved.some((i) => i.key === 'timezone_mode_a_vs_b') &&
      rlVerif.epistemicClassification.datasetUnavailable.some((i) => i.key === 'timezone_mode_a_vs_b_incomplete'),
    'Rate-limited TZ probe was falsely flagged as mathematical failure.'
  );
  regressionResults.push({ id: 'astroway_incomplete_tz_probe_not_math_failure', status: 'PASSED' });

  // 3p. 0/0 Occupancy Must Fail Both KP and Western Verification
  const zeroOccKp = verifyKpFrameDetailed(
    {
      ...kpFrameGood,
      planets: kpFrameGood.planets.map(({ kp_house: _kh, house: _h, ...rest }) => rest),
    },
    sampleRef
  );
  const zeroOccWest = verifyWesternFrameDetailed(
    {
      ...westGood,
      planets: westGood.planets.map(({ house: _h, ...rest }) => rest),
    },
    sampleRef,
    false
  );
  assert(
    zeroOccKp.occupancyChecked === 0 &&
      zeroOccKp.passed === false &&
      zeroOccWest.occupancyChecked === 0 &&
      zeroOccWest.passed === false,
    '0/0 occupancy check falsely passed on KP or Western.'
  );
  regressionResults.push({ id: 'zero_of_zero_occupancy_fails_kp_and_western', status: 'PASSED' });

  // 3q. Absent UTC Timestamp Fails Strict Ephemeris Timestamp Verification While Crediting julianDayMatch
  const jdOnlyCheck = evaluateAstroWayJulianDayCheck(sampleInstant, {
    ok: true,
    sanitizedRequest: { date: '1985-12-25', time: '04:33:00', timezone: 'Asia/Kolkata' },
    rawResponse: { ok: true, data: { julianDay: sampleInstant.utc.julianDayUt } },
  });
  const jdOnlyVerif = verifyMasterChartRecord(
    buildLayerBMasterChartRecord({
      instant: sampleInstant,
      rawLayerA: { ...mockAwLayerA, ephemerisTimestampCheck: jdOnlyCheck },
    }),
    { ...mockAwLayerA, ephemerisTimestampCheck: jdOnlyCheck }
  );
  const tsCheckRow = jdOnlyVerif.checks.find((c) => c.id === 'ephemeris_timestamp_verification');
  const jdCheckRow = jdOnlyVerif.checks.find((c) => c.id === 'ephemeris_julian_day_verification');
  assert(
    jdOnlyCheck?.utcTimestampPresent === false &&
      jdOnlyCheck?.julianDayMatch === true &&
      jdOnlyCheck?.exactTimestampMatch === false &&
      tsCheckRow?.passed === false &&
      jdCheckRow?.passed === true,
    'Absent UTC timestamp ephemeris check did not separate exact timestamp vs Julian Day.'
  );
  regressionResults.push({ id: 'absent_utc_timestamp_ephemeris_check', status: 'PASSED' });

  // 3r. Shadbala Methodological Investigation (Kendradi shift, Zero Luminary Cheshta, Kala 6-field rollup, Thresholds)
  const makeTestPlanet = (name: string, lon: number, isRetrograde: boolean, dignity: string) => {
    const signIndex = Math.floor(normalizeDeg(lon) / 30) % 12;
    const ascIdx = Math.floor(normalizeDeg(sampleRef.lahiriAscendantDeg) / 30) % 12;
    const nak = getNakshatraAndSubs(lon);
    return {
      name,
      longitude: normalizeDeg(lon),
      isRetrograde,
      sign: SIGNS[signIndex],
      signIndex,
      degreeInSign: Number((normalizeDeg(lon) % 30).toFixed(4)),
      dms: `${Math.floor(normalizeDeg(lon) % 30)}°00'`,
      house: ((signIndex - ascIdx + 12) % 12) + 1,
      nakshatra: nak.nakshatra,
      nakshatraIndex: nak.nakshatraIndex,
      nakshatraLord: nak.nakshatraLord,
      pada: nak.pada,
      subLord: nak.subLord,
      subSubLord: nak.subSubLord,
      dignity,
    };
  };
  const sbReportZeroLum = buildShadbalaReconciliationReport({
    instant: sampleInstant,
    providerShadbalaRaw: {
      Sun: { sthana_bala: 220, dig_bala: 24, kala_bala: 105, cheshta_bala: 0, naisargika_bala: 60, drik_bala: 8, total: 417, shadbala_in_rupas: 6.95, minimum_requirements: 6.5, ratio: 1.0692 },
      Moon: { sthana_bala: 210, dig_bala: 33, kala_bala: 123, cheshta_bala: 0, naisargika_bala: 51.43, drik_bala: -30, total: 387.43, shadbala_in_rupas: 6.46, minimum_requirements: 6.0, ratio: 1.0767 },
    },
    providerStrengthMetadata: { provider: 'astroway' },
    canonicalLahiriPlanets: [
      makeTestPlanet('Sun', sampleRef.lahiriSunLonDeg, false, 'Neutral'),
      makeTestPlanet('Moon', sampleRef.lahiriMoonLonDeg, false, 'Exalted'),
      makeTestPlanet('Mars', 185, false, 'Neutral'),
      makeTestPlanet('Mercury', 230, false, 'Neutral'),
      makeTestPlanet('Jupiter', 295, false, 'Debilitated'),
      makeTestPlanet('Venus', 245, false, 'Neutral'),
      makeTestPlanet('Saturn', 221, false, 'Neutral'),
      makeTestPlanet('Rahu', 11.5, true, 'Neutral'),
      makeTestPlanet('Ketu', 191.5, true, 'Neutral'),
    ],
    lahiriAscDeg: sampleRef.lahiriAscendantDeg,
    lahiriMcDeg: sampleRef.lahiriMcDeg,
    providerKalaRaw: mockAwLayerA.calls.shadbala_kala.rawResponse as Record<string, unknown>,
  });
  assert(
    sbReportZeroLum.authoritativeDesignation === 'unassigned_pending_reconciliation' &&
      sbReportZeroLum.methodologicalInvestigation?.cheshtaBalaZeroLuminaries.detectedOnProvider === true &&
      sbReportZeroLum.methodologicalInvestigation?.kalaBalaRollupAudit.abdaMasaVaraHoraCombined === true &&
      sbReportZeroLum.methodologicalInvestigation?.sthanaDeltaDrivers.length === 7 &&
      sbReportZeroLum.methodologicalInvestigation?.thresholdReversals.length === 7,
    'Shadbala methodological investigation audit failed.'
  );
  regressionResults.push({ id: 'shadbala_methodological_investigation_checks', status: 'PASSED' });

  // 3w. AstroWay Nested Parashara/Jaimini/Kundli Yoga Extraction & Non-Zero Reporting Regression Test
  const yogasResNested = normalizeAstroWayYogas({
    yogasParashara: {
      raja: { present: true, contributingPlanets: ['Sun', 'Jupiter'], details: ['10L + 5L'] },
      dhana: { present: false, contributingPlanets: [] },
      dharmaKarmadhipati: { present: true, contributingPlanets: ['Sun', 'Mercury'] },
      gajakesari: { present: true, details: ['Jupiter 9th from Moon'] },
      adhi: { present: false, contributingPlanets: [] },
      panchaMahapurusha: {
        presentCount: 1,
        yogas: [
          { yogaName: 'Sasa Mahapurusha Yoga', planetName: 'Saturn', present: true, sign: 'Scorpio' },
          { yogaName: 'Malavya Mahapurusha Yoga', planetName: 'Venus', present: false },
        ],
      },
    },
    yogasJaimini: {
      raja: { present: true },
      dhana: { present: false },
      daridra: { present: false },
      viparita: { present: false },
    },
    jaiminiYogas: {
      yogas: [
        { name: 'AK in Kendra', present: true },
        { name: 'DK in Trikona', present: false },
      ],
    },
    kundli: null,
  });
  const yogasResKundliFallback = normalizeAstroWayYogas({
    yogasParashara: null,
    yogasJaimini: null,
    jaiminiYogas: null,
    kundli: {
      yogas: {
        present: ['Budhaditya Yoga', 'Gajakesari Yoga'],
        dhana: { present: true, contributingPlanets: ['Jupiter', 'Venus'] },
      },
    },
  });
  const nestedCounts = (yogasResNested?.summary?.counts ?? {}) as Record<string, number>;
  assert(
    yogasResNested !== null &&
      yogasResNested.items.length === 6 &&
      nestedCounts.totalEvaluatedDetectors === 13 &&
      nestedCounts.totalActiveYogas === 6 &&
      yogasResKundliFallback !== null &&
      yogasResKundliFallback.items.length === 3,
    `Nested AstroWay Yoga normalization regression failed (nested=${yogasResNested?.items.length}, kundliFallback=${yogasResKundliFallback?.items.length}).`
  );
  regressionResults.push({
    id: 'astroway_nested_yogas_extraction_and_preservation',
    status: 'PASSED',
    nestedActiveYogas: yogasResNested?.items.length ?? 0,
    nestedEvaluatedDetectors: nestedCounts.totalEvaluatedDetectors ?? 0,
    kundliFallbackActiveYogas: yogasResKundliFallback?.items.length ?? 0,
  });

  // 3x. Hellenistic Profections targetAge Calculation & Preflight Validation Test
  const ageBeforeBday = computeCompletedAgeYears(sampleInstant.input, '2026-12-24');
  const ageExactBday = computeCompletedAgeYears(sampleInstant.input, '2026-12-25');
  const ageDayAfterBday = computeCompletedAgeYears(sampleInstant.input, '2026-12-26');
  const profPlan = buildAstroWayChris4EvaluationPlan(sampleInstant, {
    timeMode: 'local_iana',
    targetDateIso: '2026-11-27',
  });
  const profDetailReq = profPlan.requests.find((r) => r.id === 'hellenistic_brennan_profections_detail');
  const profBasicReq = profPlan.requests.find((r) => r.id === 'western_profections');
  assert(
    ageBeforeBday === 40 &&
      ageExactBday === 41 &&
      ageDayAfterBday === 41 &&
      profPlan.validationErrors.length === 0 &&
      profDetailReq?.body.targetAge === 40 &&
      profDetailReq?.body.targetDate === undefined &&
      profBasicReq?.body.targetDate === '2026-11-27',
    `Hellenistic profections targetAge test failed (ages=${ageBeforeBday}/${ageExactBday}/${ageDayAfterBday}, body=${JSON.stringify(profDetailReq?.body)}).`
  );
  regressionResults.push({
    id: 'astroway_hellenistic_profections_target_age',
    status: 'PASSED',
    targetAgeOn20261127: profDetailReq?.body.targetAge,
    ageOnExactBirthday: ageExactBday,
  });

  // 3y. Full Dataset Preservation Across LayerBMasterChartRecord
  const ext = (awMaster.providerExtendedDatasets ?? {}) as Record<string, unknown>;
  assert(
    Boolean(ext.vedicKundli) &&
      Boolean(ext.siderealChartExtras) &&
      Boolean(ext.shadbalaFull) &&
      Boolean(ext.shadbalaSubcomponents) &&
      Boolean(ext.ishtaKashtaPhala) &&
      'bhavabala' in ext &&
      ext.bhavabala === null &&
      Boolean(ext.kpExtended) &&
      Boolean(ext.jaimini) &&
      Boolean(ext.yogasAndDoshas) &&
      Boolean(ext.advancedDashas) &&
      Boolean(ext.westernAndHellenistic) &&
      (awMaster.frames.westernTropical.data?.declinationAspects?.length ?? 0) === 1 &&
      Boolean(awMaster.frames.westernTropical.data?.tables) &&
      awMaster.frames.westernTropical.data?.planets.every((p) => Number.isInteger(p.house)) &&
      (awMaster.frames.kpPlacidus.data?.houseSignificators?.length ?? 0) === 12,
    'AstroWay full dataset preservation in LayerBMasterChartRecord failed.'
  );
  regressionResults.push({
    id: 'astroway_full_dataset_preservation',
    status: 'PASSED',
    extendedBucketsCount: Object.keys(ext).length,
    kpHouseSignificators: awMaster.frames.kpPlacidus.data?.houseSignificators?.length ?? 0,
    westernTablesPreserved: Boolean(awMaster.frames.westernTropical.data?.tables),
  });

  // 3z. Phase 1 — Canonical Dataset Contract, Definitive Manifest, Zero-Coercion Guards & Temporal Separation
  const zeroCoercionLayerA: LayerARawProviderRecord = {
    ...syntheticPartialLayerA,
    calls: {
      vedic_calculate: {
        ...syntheticPartialLayerA.calls.vedic_calculate,
        rawResponse: {
          ayanamsha: 'lahiri',
          timezone_used: 'Asia/Kolkata',
          chart: {
            ascendant: null,
            planets: [],
            houses: [],
          },
          ashtakavarga: {
            sarvashtakavarga: [],
            bhinnashtakavarga: {},
            prastharashtakavarga: {},
            total_points: 0,
          },
          vimshottari_dasha: {
            birth_balance: { lord: '', remaining_years: null },
            mahadashas: [],
          },
        },
      },
    },
  };
  const zeroCoercionMaster = buildLayerBMasterChartRecord({
    instant: sampleInstant,
    rawLayerA: zeroCoercionLayerA,
  });
  const zcManifest = zeroCoercionMaster.datasetManifest!;
  const zcEntry = (key: string) => zcManifest.entries.find((e) => e.key === key);

  assert(
    zeroCoercionMaster.frames.vedicLahiri.canonicalStatus === 'unavailable' &&
      zcEntry('vedic_d1_positions')?.canonicalStatus === 'unavailable' &&
      zcEntry('ashtakavarga_bav_sav_prastara')?.canonicalStatus === 'unavailable' &&
      zcEntry('vimshottari_natal_timeline')?.canonicalStatus === 'unavailable' &&
      zcEntry('vedic_d9_navamsa')?.canonicalStatus === 'unavailable' &&
      zcManifest.minimumChartReadiness.ready === false &&
      zcManifest.minimumChartReadiness.missingKeys.includes('vedic_d1_positions') &&
      zcManifest.downstreamGuardSummary.phi_planetary_health?.ready === false &&
      zcManifest.downstreamGuardSummary.phi_planetary_health?.missingPrerequisites.includes('vedic_d1_positions'),
    'Zero-coercion empty-success guardrail failed to mark empty D1/Ashtakavarga/Dasha payloads as unavailable.'
  );

  // Check offlineMaster & partialMaster downstream guards + conventions preservation
  const offlineManifest = buildLayerBMasterChartRecord({
    instant: sampleInstant,
    rawLayerA: null,
  }).datasetManifest!;
  assert(
    offlineManifest.minimumChartReadiness.ready === false &&
      offlineManifest.minimumChartReadiness.satisfiedCount === 1 &&
      offlineManifest.downstreamGuardSummary.phi_planetary_health.ready === false &&
      partialMaster.datasetManifest?.downstreamGuardSummary.phi_planetary_health.ready === false,
    'Offline/partial downstream prerequisite guard failed.'
  );

  // Check AstroWay master manifest, empty subcomponents/bhavabala rejection, conventions & temporal scope
  const awManifest = awMaster.datasetManifest!;
  const awEntry = (key: string) => awManifest.entries.find((e) => e.key === key);
  const refTimedAwMaster = buildLayerBMasterChartRecord({
    instant: sampleInstant,
    rawLayerA: {
      ...mockAwLayerA,
      calls: {
        ...mockAwLayerA.calls,
        western_profections: {
          ...mockAwLayerA.calls.chart_tropical,
          id: 'western_profections',
          endpoint: '/western/profections',
          sanitizedRequest: { targetDate: '2026-11-27' },
          rawResponse: { ok: true, data: { lordOfYear: 'Jupiter', profectedHouse: 5 } },
        },
        hellenistic_brennan_profections_detail: {
          ...mockAwLayerA.calls.chart_tropical,
          id: 'hellenistic_brennan_profections_detail',
          endpoint: '/hellenistic/profections',
          sanitizedRequest: { targetAge: 40 },
          rawResponse: { ok: true, data: { annualProfection: { house: 5 } } },
        },
      },
    },
  });

  const manifestTotalByStatus = Object.values(awManifest.countsByStatus).reduce((a, b) => a + b, 0);
  const emptySubcomponentsMaster = buildLayerBMasterChartRecord({
    instant: sampleInstant,
    rawLayerA: {
      ...mockAwLayerA,
      calls: {
        ...mockAwLayerA.calls,
        shadbala_kala: {
          ...mockAwLayerA.calls.shadbala_kala,
          rawResponse: { ok: true, data: { items: [] } },
        },
      },
    },
  });
  assert(
    awMaster.recalculationVersion !== undefined &&
      awMaster.calculationConventions?.supportsFutureUserConventionOverrides === true &&
      awMaster.frames.vedicLahiri.temporalScope === 'natal_invariant' &&
      awManifest.entries.length === manifestTotalByStatus &&
      awEntry('canonical_birth_instant')?.canonicalStatus === 'internally_verified' &&
      awEntry('vedic_d1_positions')?.canonicalStatus === 'available' &&
      awEntry('shadbala_subcomponents')?.canonicalStatus === 'provisional' &&
      emptySubcomponentsMaster.datasetManifest?.entries.find((e) => e.key === 'shadbala_subcomponents')
        ?.canonicalStatus === 'unavailable' &&
      awEntry('bhavabala')?.canonicalStatus === 'unavailable' &&
      awEntry('reference_date_dasha_snapshot')?.temporalScope === 'reference_date_dependent' &&
      refTimedAwMaster.referenceDateTiming?.temporalScope === 'reference_date_dependent' &&
      refTimedAwMaster.referenceDateTiming?.referenceDateIso === '2026-11-27' &&
      refTimedAwMaster.referenceDateTiming?.targetAgeYears === 40 &&
      refTimedAwMaster.datasetManifest?.entries.find((e) => e.key === 'western_profections_snapshot')?.canonicalStatus ===
        'available',
    'Phase 1 manifest, empty subcomponent rejection, conventions, or reference-date temporal isolation check failed.'
  );
  regressionResults.push({
    id: 'phase1_canonical_manifest_zero_coercion_and_temporal_scope',
    status: 'PASSED',
    manifestEntriesCount: awManifest.entries.length,
    awTier1Ready: awManifest.minimumChartReadiness.ready,
    awTier2Ratio: awManifest.comprehensiveFoundationalCompleteness.completenessRatio,
    referenceDateIsoExtracted: refTimedAwMaster.referenceDateTiming?.referenceDateIso,
    targetAgeExtracted: refTimedAwMaster.referenceDateTiming?.targetAgeYears,
  });

  // 3aa. Phase 2 — AstroWay Foundational Pruning (67 -> 64) & Deep Mathematical Dataset Normalization
  const foundationalPlan = buildAstroWayFoundationalPlan(sampleInstant, {
    timeMode: 'local_iana',
    targetDateIso: '2026-11-27',
  });
  const prunedPlanIds = new Set(foundationalPlan.requests.map((r) => r.id));
  assert(
    foundationalPlan.planMode === 'foundational_pruned' &&
      ASTROWAY_PRUNED_REDUNDANT_ENDPOINTS.length === 3 &&
      foundationalPlan.requests.length === 64 &&
      !prunedPlanIds.has('ashtakavarga_basic') &&
      !prunedPlanIds.has('kp_cusps') &&
      !prunedPlanIds.has('varga_D1') &&
      prunedPlanIds.has('ashtakavarga_prastara') &&
      prunedPlanIds.has('kp_sub_lords') &&
      prunedPlanIds.has('varga_D2') &&
      prunedPlanIds.has('varga_D60') &&
      prunedPlanIds.has('jaimini_karakas') &&
      prunedPlanIds.has('jaimini_chara_karakas') &&
      prunedPlanIds.has('western_essential_dignities'),
    `Phase 2 AstroWay foundational plan pruning check failed (count=${foundationalPlan.requests.length}).`
  );

  await resetAstroWayIsolateRateStateForTests();
  const foundationalCalledPaths: string[] = [];
  let foundationalExistingCalls: Record<string, SanitizedProviderCallRecord> | undefined;
  let foundationalBatchIndex = 0;
  let foundationalExec: Awaited<ReturnType<typeof acquireAstroWayFoundationalBundle>> | null = null;
  for (let loop = 0; loop < 15; loop++) {
    const step = await acquireAstroWayFoundationalBundle(sampleInstant, {
      apiKey: 'test-key-redacted',
      sessionId: 'sess-phase2-foundational-test',
      includeTimezoneEquivalenceProbe: false,
      existingCalls: foundationalExistingCalls,
      batchIndex: foundationalBatchIndex,
      batchSize: 9,
      skipGlobalCooldown: true,
      fetchFn: async (url: string) => {
        foundationalCalledPaths.push(new URL(url).pathname);
        return new Response(JSON.stringify({ ok: true, data: { items: [] } }), {
          status: 200,
          headers: { 'x-ratelimit-remaining': '9', 'x-ratelimit-limit': '10' },
        });
      },
    });
    foundationalExistingCalls = step.updatedCalls;
    foundationalBatchIndex = step.batchState.batchIndex;
    foundationalExec = step;
    if (step.batchState.remainingEligibleCount === 0) break;
  }
  assert(
    foundationalExec !== null &&
      foundationalExec.layerA.quotaAndPerformanceSummary.totalCalls === 64 &&
      foundationalExec.layerA.quotaAndPerformanceSummary.successfulCalls === 64 &&
      foundationalCalledPaths.length === 64 &&
      !foundationalCalledPaths.includes('/v1/ashtakavarga') &&
      !foundationalCalledPaths.includes('/v1/vedic/kp/cusps') &&
      !foundationalCalledPaths.includes('/v1/vedic/varga/D1'),
    `Phase 2 acquireAstroWayFoundationalBundle executed unexpected/pruned paths (${foundationalCalledPaths.length}).`
  );

  // Build deep 5-level Vimshottari, alternative dashas (1 valid + 1 empty), enriched telemetry/dignity,
  // Ashtakavarga Shodhana (empty vs populated), and pruned KP/Varga_D1/AV_basic bundle
  const prunedCalls = { ...mockAwLayerA.calls };
  delete prunedCalls.ashtakavarga_basic;
  delete prunedCalls.kp_cusps;
  delete prunedCalls.varga_D1;

  const prunedAwLayerA: LayerARawProviderRecord = {
    ...mockAwLayerA,
    calls: {
      ...prunedCalls,
      chart_sidereal: makeAwCall('chart_sidereal', '/chart', 'natal_core', {
        ...(unwrapAstroWayDataCheck(mockAwLayerA.calls.chart_sidereal.rawResponse)),
        planets: [
          {
            name: 'Sun',
            longitude: sampleRef.lahiriSunLonDeg,
            latitude: 0.0001,
            distance: 0.983,
            speedLong: 1.01,
            speedLat: 0.00002,
            speedDist: -0.00004,
            isRetrograde: false,
            declination: -23.4,
            rightAscension: 270,
          },
          {
            name: 'Moon',
            longitude: sampleRef.lahiriMoonLonDeg,
            latitude: 1.2,
            distance: 0.0025,
            speedLong: 13.1,
            speedLat: -0.11,
            speedDist: 0.00001,
            isRetrograde: false,
            declination: 21.1,
            rightAscension: 68,
          },
          { name: 'Mars', longitude: 185, isRetrograde: false },
          { name: 'Mercury', longitude: 230, isRetrograde: false },
          { name: 'Jupiter', longitude: 295, isRetrograde: false },
          { name: 'Venus', longitude: 245, isRetrograde: false },
          { name: 'Saturn', longitude: 221, isRetrograde: false },
          { name: 'Mean Node', longitude: 12.5352, isRetrograde: true },
          { name: 'South Node', longitude: 192.5352, isRetrograde: true },
        ],
      }),
      vedic_kundli: makeAwCall('vedic_kundli', '/vedic/kundli', 'natal_core', {
        ayanamsa: 'lahiri',
        lagna: {
          longitude: sampleRef.lahiriAscendantDeg,
          signName: SIGNS[Math.floor(sampleRef.lahiriAscendantDeg / 30) % 12],
        },
        nakshatra: { name: 'Rohini', pada: 2 },
        dasha: { current: { maha: 'Saturn', antar: 'Mercury' } },
        yogas: { present: ['Raja Yoga'] },
        doshas: { present: [] },
        grahas: [
          {
            name: 'Sun',
            longitude: sampleRef.lahiriSunLonDeg,
            dignity: 'Friendly',
            avastha: 'Kumara',
            isCombust: false,
            nakshatraName: 'Mula',
            nakshatraLord: 'Ketu',
            pada: 1,
          },
          {
            name: 'Moon',
            longitude: sampleRef.lahiriMoonLonDeg,
            dignity: 'Exalted',
            avastha: 'Yuva',
            isCombust: false,
            nakshatraName: 'Rohini',
            nakshatraLord: 'Moon',
            pada: 2,
          },
          { name: 'Mars', longitude: 185, dignity: 'Neutral', isCombust: false },
          { name: 'Mercury', longitude: 230, dignity: 'Friendly', isCombust: false },
          { name: 'Jupiter', longitude: 295, dignity: 'Debilitated', isCombust: false },
          { name: 'Venus', longitude: 245, dignity: 'Neutral', isCombust: true },
          { name: 'Saturn', longitude: 221, dignity: 'Neutral', isCombust: false },
          { name: 'Rahu', longitude: 12.5352, isRetrograde: true },
          { name: 'Ketu', longitude: 192.5352, isRetrograde: true },
        ],
      }),
      ashtakavarga_prastara: (() => {
        // Classical per-planet bindu totals: Sun=48, Moon=49, Mars=39, Mercury=54, Jupiter=56, Venus=52, Saturn=39 -> 337
        const bavRows: Array<{ planetName: string; bindus: number[] }> = [
          { planetName: 'Sun', bindus: [4, 4, 4, 4, 4, 4, 4, 4, 4, 4, 4, 4] }, // 48
          { planetName: 'Moon', bindus: [5, 4, 4, 4, 4, 4, 4, 4, 4, 4, 4, 4] }, // 49
          { planetName: 'Mars', bindus: [3, 3, 3, 3, 3, 3, 3, 3, 3, 4, 4, 4] }, // 39
          { planetName: 'Mercury', bindus: [5, 5, 5, 5, 5, 5, 4, 4, 4, 4, 4, 4] }, // 54
          { planetName: 'Jupiter', bindus: [5, 5, 5, 5, 5, 5, 5, 5, 4, 4, 4, 4] }, // 56
          { planetName: 'Venus', bindus: [5, 5, 5, 5, 4, 4, 4, 4, 4, 4, 4, 4] }, // 52
          { planetName: 'Saturn', bindus: [3, 3, 3, 3, 3, 3, 3, 3, 3, 4, 4, 4] }, // 39
        ];
        const sarva = Array.from({ length: 12 }, (_, idx) =>
          bavRows.reduce((s, r) => s + r.bindus[idx], 0)
        );
        const contributorsList = ['Sun', 'Moon', 'Mars', 'Mercury', 'Jupiter', 'Venus', 'Saturn', 'Ascendant'];
        return makeAwCall('ashtakavarga_prastara', '/vedic/ashtakavarga/prastara', 'ashtakavarga', {
          sarva,
          sarvaTotal: sarva.reduce((a, b) => a + b, 0),
          planets: bavRows.map((row) => ({
            planetName: row.planetName,
            bindus: row.bindus,
            contributors: contributorsList.map((src, cIdx) => ({
              source: src,
              signs: row.bindus.map((targetCount) => (cIdx < targetCount ? 1 : 0)),
            })),
          })),
        });
      })(),
      ashtakavarga_shodhana: makeAwCall('ashtakavarga_shodhana', '/vedic/ashtakavarga/shodhana', 'ashtakavarga', {
        planets: [{ planetName: 'Sun', shodhyaPinda: 112 }],
      }, { declaredQuality: 'yellow' }),
      ...(() => {
        const kpBodies = [
          { rawName: 'Sun', canon: 'Sun', lon: awSunKp },
          { rawName: 'Moon', canon: 'Moon', lon: awMoonKp },
          { rawName: 'Mars', canon: 'Mars', lon: 185 },
          { rawName: 'Mercury', canon: 'Mercury', lon: 230 },
          { rawName: 'Jupiter', canon: 'Jupiter', lon: 295 },
          { rawName: 'Venus', canon: 'Venus', lon: 245 },
          { rawName: 'Saturn', canon: 'Saturn', lon: 221 },
          { rawName: 'Mean Node', canon: 'Rahu', lon: 12.5352 },
          { rawName: 'South Node', canon: 'Ketu', lon: 192.5352 },
        ];
        const kpOccMap = new Map<string, number>();
        for (const b of kpBodies) {
          kpOccMap.set(b.canon, findKpHouse(b.lon));
        }
        const ownedByPlanet = (canon: string) => {
          const signLords = ['Mars', 'Venus', 'Mercury', 'Moon', 'Sun', 'Mercury', 'Venus', 'Mars', 'Jupiter', 'Saturn', 'Saturn', 'Jupiter'];
          return awKpCusps
            .filter((c) => signLords[Math.floor(c.longitude / 30) % 12] === canon)
            .map((c) => c.house);
        };
        return {
          kp_sub_lords: makeAwCall('kp_sub_lords', '/vedic/kp/sub-lords', 'kp', {
            ayanamsa: 23.56,
            method: 'placidus',
            cusps: [
              ...awKpCusps,
              // Non-finite cusp longitude must be dropped rather than coerced to 0°
              { house: 99, longitude: undefined, signName: 'Aries' },
            ],
            planets: kpBodies.map((b) => ({ grahaName: b.rawName, longitude: b.lon })),
          }),
          kp_planet_cuspal_position: makeAwCall('kp_planet_cuspal_position', '/vedic/kp/planet-cuspal-position', 'kp', {
            planets: kpBodies.map((b) => ({ grahaName: b.rawName, house: kpOccMap.get(b.canon)! })),
          }),
          kp_significators: makeAwCall('kp_significators', '/vedic/kp/significators', 'kp', {
            significators: kpBodies.map((b) => {
              const starLord = getNakshatraAndSubs(b.lon).nakshatraLord;
              const starOcc = kpOccMap.get(starLord);
              const ownH = kpOccMap.get(b.canon)!;
              return {
                grahaName: b.rawName,
                levels: {
                  l1: starOcc ? [starOcc] : [],
                  l2: [ownH],
                  l3: ownedByPlanet(starLord),
                  l4: ownedByPlanet(b.canon),
                },
              };
            }),
          }),
        };
      })(),
      dashas_vimshottari_prana: makeAwCall('dashas_vimshottari_prana', '/vedic/dashas/vimshottari/prana', 'dasha', {
        initial: { initialPlanetName: 'Moon', balanceYears: 7.435, elapsedYears: 2.565 },
        current: { maha: 'Saturn', antar: 'Mercury', pratyantar: 'Venus', targetDate: '2026-11-27' },
        periods: [
          {
            planetName: 'Moon',
            startDate: '1985-12-25',
            endDate: '1993-06-01',
            durationYears: 7.435,
            subPeriods: [
              {
                planetName: 'Moon',
                startDate: '1985-12-25',
                endDate: '1986-10-25',
                pratyantardashas: [
                  {
                    planetName: 'Mars',
                    startDate: '1985-12-25',
                    endDate: '1986-01-15',
                    sookshmadashas: [
                      {
                        planetName: 'Rahu',
                        startDate: '1985-12-25',
                        endDate: '1985-12-29',
                        pranadashas: [
                          {
                            planetName: 'Jupiter',
                            startDate: '1985-12-25',
                            endDate: '1985-12-26',
                          },
                        ],
                      },
                    ],
                  },
                ],
              },
            ],
          },
        ],
      }),
      dashas_chara_maha: makeAwCall('dashas_chara_maha', '/vedic/dashas/chara/maha', 'dasha', {
        initial: { signName: 'Sagittarius' },
        current: { signName: 'Virgo', targetDate: '2026-11-27' },
        periods: [
          { signName: 'Sagittarius', startDate: '1985-12-25', endDate: '1994-12-25', durationYears: 9 },
        ],
      }),
      dashas_yogini_maha: makeAwCall('dashas_yogini_maha', '/vedic/dashas/yogini/maha', 'dasha', {
        periods: [],
      }),
      western_essential_dignities: makeAwCall('western_essential_dignities', '/western/essential-dignities', 'hellenistic_traditional', {
        planets: [{ name: 'Sun', domicile: false, triplicity: 'Fire' }],
      }),
      bhavabala: makeAwCall('bhavabala', '/vedic/bhavabala', 'bhavabala', {
        houses: Array.from({ length: 12 }, (_, idx) => ({
          house: idx + 1,
          totalVirupa: 420 + idx * 5,
        })),
      }, { declaredQuality: 'yellow' }),
    },
  };

  function unwrapAstroWayDataCheck(rawResponse: unknown): Record<string, unknown> {
    const r = rawResponse as Record<string, unknown>;
    return (r?.data && typeof r.data === 'object' ? r.data : r) as Record<string, unknown>;
  }

  const prunedMaster = buildLayerBMasterChartRecord({
    instant: sampleInstant,
    rawLayerA: prunedAwLayerA,
    referenceDateIso: '2026-11-27',
  });
  const prunedVerif = verifyMasterChartRecord(prunedMaster, prunedAwLayerA);
  const prunedManifest = prunedMaster.datasetManifest!;
  const pEntry = (key: string) => prunedManifest.entries.find((e) => e.key === key);

  const vim5 = prunedMaster.frames.vedicLahiri.data?.vimshottariDasha as Record<string, unknown>;
  const level1 = (vim5?.mahadashas as Array<Record<string, unknown>>)?.[0];
  const level2 = (level1?.subPeriods as Array<Record<string, unknown>>)?.[0];
  const level3 = (level2?.subPeriods as Array<Record<string, unknown>>)?.[0];
  const level4 = (level3?.subPeriods as Array<Record<string, unknown>>)?.[0];
  const level5 = (level4?.subPeriods as Array<Record<string, unknown>>)?.[0];
  const sunPlanet = prunedMaster.frames.vedicLahiri.data?.planets.find((p) => p.name === 'Sun');
  const venusPlanet = prunedMaster.frames.vedicLahiri.data?.planets.find((p) => p.name === 'Venus');
  const advExt = (prunedMaster.providerExtendedDatasets?.advancedDashas ?? {}) as Record<string, unknown>;
  const charaNorm = advExt.charaMaha as Record<string, unknown>;
  const bhavaNorm = prunedMaster.providerExtendedDatasets?.bhavabala as Record<string, unknown> | null;
  const bhavaHouses = (bhavaNorm?.houses ?? []) as Array<Record<string, unknown>>;

  // Zero-coercion checks on empty Shodhana & all-empty alternative Dashas
  const emptyShodhanaNorm = normalizeAstroWayAshtakavargaShodhana({ items: [] });
  const emptyAltDashasMaster = buildLayerBMasterChartRecord({
    instant: sampleInstant,
    rawLayerA: {
      ...prunedAwLayerA,
      calls: {
        ...prunedAwLayerA.calls,
        dashas_chara_maha: makeAwCall('dashas_chara_maha', '/vedic/dashas/chara/maha', 'dasha', { periods: [] }),
        dashas_yogini_maha: makeAwCall('dashas_yogini_maha', '/vedic/dashas/yogini/maha', 'dasha', { periods: [] }),
        ashtakavarga_shodhana: makeAwCall('ashtakavarga_shodhana', '/vedic/ashtakavarga/shodhana', 'ashtakavarga', { items: [] }),
      },
    },
  });
  const emptyAltDashasNoLocalMaster = buildLayerBMasterChartRecord({
    instant: sampleInstant,
    includeLocalModules: false,
    rawLayerA: {
      ...prunedAwLayerA,
      calls: {
        ...prunedAwLayerA.calls,
        dashas_chara_maha: makeAwCall('dashas_chara_maha', '/vedic/dashas/chara/maha', 'dasha', { periods: [] }),
        dashas_yogini_maha: makeAwCall('dashas_yogini_maha', '/vedic/dashas/yogini/maha', 'dasha', { periods: [] }),
        ashtakavarga_shodhana: makeAwCall('ashtakavarga_shodhana', '/vedic/ashtakavarga/shodhana', 'ashtakavarga', { items: [] }),
      },
    },
  });

  assert(
    prunedMaster.frames.vedicLahiri.data?.vargas?.supportedCount === 16 &&
      prunedMaster.frames.vedicLahiri.data?.vargas?.chartsByDivision?.D1?.source === 'canonical_d1_mirror' &&
      prunedMaster.frames.kpPlacidus.data?.cusps.length === 12 &&
      !prunedMaster.frames.kpPlacidus.source.includes('/vedic/kp/cusps') &&
      vim5?.maxDepthObserved === 5 &&
      level5?.levelName === 'prana' &&
      level5?.lord === 'Jupiter' &&
      sunPlanet?.speed_lat_deg_per_day === 0.00002 &&
      sunPlanet?.dignity === 'Friendly' &&
      sunPlanet?.avastha === 'Kumara' &&
      sunPlanet?.nakshatra === 'Mula' &&
      sunPlanet?.nakshatra_lord === 'Ketu' &&
      sunPlanet?.pada === 1 &&
      venusPlanet?.is_combust === true &&
      bhavaHouses.length === 12 &&
      bhavaHouses[0]?.totalRupa === 7 &&
      Boolean((prunedMaster.frames.westernTropical.data?.tables as Record<string, unknown>)?.essentialDignities) &&
      Boolean(prunedMaster.referenceDateTiming?.activeVimshottari) &&
      Boolean((prunedMaster.referenceDateTiming?.activeAlternativeDashas as Record<string, unknown>)?.chara) &&
      (charaNorm?.natalTimeline as Record<string, unknown>)?.maxDepthObserved === 1 &&
      pEntry('vedic_shodashavarga_16')?.canonicalStatus === 'available' &&
      pEntry('kp_placidus_cusps_sublords')?.canonicalStatus === 'available' &&
      pEntry('planetary_dignity_conditions')?.canonicalStatus === 'available' &&
      pEntry('ashtakavarga_shodhana_pinda')?.canonicalStatus === 'available' &&
      pEntry('bhavabala')?.canonicalStatus === 'provisional' &&
      pEntry('alternative_dashas_natal')?.canonicalStatus === 'provisional' &&
      emptyShodhanaNorm === null &&
      emptyAltDashasMaster.datasetManifest?.entries.find((e) => e.key === 'alternative_dashas_natal')
        ?.canonicalStatus === 'unavailable' &&
      emptyAltDashasMaster.datasetManifest?.entries.find((e) => e.key === 'ashtakavarga_shodhana_pinda')
        ?.canonicalStatus === 'internally_verified' &&
      emptyAltDashasMaster.datasetManifest?.entries.find((e) => e.key === 'ashtakavarga_shodhana_pinda')
        ?.source === 'local:ashtakavargaReductions' &&
      emptyAltDashasNoLocalMaster.datasetManifest?.entries.find((e) => e.key === 'ashtakavarga_shodhana_pinda')
        ?.canonicalStatus === 'unavailable' &&
      prunedVerif.checks.every((c) => c.passed),
    `Phase 2 deep normalization/pruning verification failed (checksFailed=${prunedVerif.failedCount}, failed=[${prunedVerif.checks.filter((c) => !c.passed).map((c) => `${c.id}:${c.observed}`).join('; ')}]).`
  );
  // Silence unused helper import warning if needed while verifying direct exports
  assert(
    normalizeAstroWayVimshottari5Level(null) === null &&
      normalizeAstroWayAlternativeDasha('chara', null) === null,
    'Null dasha normalizer guard failed.'
  );

  regressionResults.push({
    id: 'phase2_astroway_foundational_pruning_and_deep_normalization',
    status: 'PASSED',
    foundationalPlanEndpoints: foundationalPlan.requests.length,
    prunedEndpointsCount: ASTROWAY_PRUNED_REDUNDANT_ENDPOINTS.length,
    shodashavargaCountWithD1Mirror: prunedMaster.frames.vedicLahiri.data?.vargas?.supportedCount,
    vimshottariMaxDepth: vim5?.maxDepthObserved,
    prunedMasterChecksFailed: prunedVerif.failedCount,
  });

  // 3ab. Phase 3 — FreeAstroAPI 1-Call Supplementary Acquisition & Mandatory Compatibility Gates
  const suppReq = buildFreeAstroApiSupplementaryRequest(sampleInstant);
  assert(
    suppReq.endpoint === '/api/v2/vedic/calculate' &&
      Array.isArray(suppReq.body.vargas) &&
      (suppReq.body.vargas as number[]).join(',') === '1,5' &&
      suppReq.body.include_bhava_chalit === true &&
      suppReq.body.include_ashtakavarga === true &&
      suppReq.body.include_avastha === true &&
      suppReq.body.include_yogas === false &&
      suppReq.body.include_panchang === false &&
      suppReq.body.include_shadbala === false,
    'Phase 3 supplementary request builder did not target strictly required supplementary datasets.'
  );

  // Classical D5 helper for synthetic validation cases
  const parashariD5Sign = (lon: number): string => {
    const nLon = normalizeDeg(lon);
    const sIdx = Math.floor(nLon / 30) % 12;
    const part = Math.min(4, Math.floor((nLon % 30) / 6));
    const odd = [0, 10, 8, 2, 6];
    const even = [1, 5, 11, 9, 7];
    return SIGNS[sIdx % 2 === 0 ? odd[part] : even[part]];
  };

  // Build canonical FreeAstroAPI D1 + AV + Bhava Chalit + D5 payload matching sampleRef
  // Intentionally shift Rahu/Ketu (Mean vs True Node) to prove 7-planet AV passes while D5 catches node sensitivity
  const faSuppClassicalBodies = [
    { name: 'Sun', absolute_degree: sampleRef.lahiriSunLonDeg, avastha: 'Deepta' },
    { name: 'Moon', absolute_degree: sampleRef.lahiriMoonLonDeg, avastha: 'Mudita' },
    { name: 'Mars', absolute_degree: 185, avastha: 'Shanta' },
    { name: 'Mercury', absolute_degree: 230, avastha: 'Svastha' },
    { name: 'Jupiter', absolute_degree: 295, avastha: 'Deena' },
    { name: 'Venus', absolute_degree: 245, avastha: 'Mudita' },
    { name: 'Saturn', absolute_degree: 221, avastha: 'Shanta' },
  ];
  const faSuppNodesTrue = [
    { name: 'Rahu', absolute_degree: 29.8 }, // Aries (Mean was 12.53 Aries; differs > 0.2 deg)
    { name: 'Ketu', absolute_degree: 209.8 },
  ];
  const faSuppAllPlanets = [...faSuppClassicalBodies, ...faSuppNodesTrue].map((p) => ({
    ...p,
    sign: SIGNS[Math.floor(normalizeDeg(p.absolute_degree) / 30) % 12],
  }));

  const faBavRows: Record<string, number[]> = {
    Sun: [4, 4, 4, 4, 4, 4, 4, 4, 4, 4, 4, 4],
    Moon: [5, 4, 4, 4, 4, 4, 4, 4, 4, 4, 4, 4],
    Mars: [3, 3, 3, 3, 3, 3, 3, 3, 3, 4, 4, 4],
    Mercury: [5, 5, 5, 5, 5, 5, 4, 4, 4, 4, 4, 4],
    Jupiter: [5, 5, 5, 5, 5, 5, 5, 5, 4, 4, 4, 4],
    Venus: [5, 5, 5, 5, 4, 4, 4, 4, 4, 4, 4, 4],
    Saturn: [3, 3, 3, 3, 3, 3, 3, 3, 3, 4, 4, 4],
  };
  const faSavRow = Array.from({ length: 12 }, (_, idx) =>
    Object.values(faBavRows).reduce((s, r) => s + r[idx], 0)
  );
  const faContributors = ['Sun', 'Moon', 'Mars', 'Mercury', 'Jupiter', 'Venus', 'Saturn', 'Ascendant'];
  const faPrastara: Record<string, Record<string, number[]>> = {};
  for (const [pl, row] of Object.entries(faBavRows)) {
    faPrastara[pl] = {};
    faContributors.forEach((cName, cIdx) => {
      faPrastara[pl][cName] = row.map((cnt) => (cIdx < cnt ? 1 : 0));
    });
  }

  const faValidBhavaChalit = {
    chart_type: 'bhava_chalit',
    name: 'Sripati Bhava Chalit',
    calibrated: true,
    house_basis: 'sripati_midpoint_chalit',
    ascendant: { degree: sampleRef.lahiriAscendantDeg, sign: SIGNS[Math.floor(sampleRef.lahiriAscendantDeg / 30) % 12] },
    houses: sampleRef.sripatiLahiriSandhisDeg.map((s) => ({
      house: s.house,
      degree_cusp: s.midpoint,
      boundary_start: s.start,
      boundary_end: s.end,
    })),
    planets: faSuppAllPlanets.map((p) => {
      const hObj = sampleRef.sripatiLahiriSandhisDeg.find((s) => {
        const st = normalizeDeg(s.start);
        const en = normalizeDeg(s.end);
        const t = normalizeDeg(p.absolute_degree);
        return st < en ? t >= st && t < en : t >= st || t < en;
      });
      return {
        name: p.name,
        absolute_degree: p.absolute_degree,
        chalit_house: hObj?.house ?? 1,
      };
    }),
  };

  const faUncalibratedD5 = {
    calibrated: false,
    ascendant: { sign: parashariD5Sign(sampleRef.lahiriAscendantDeg) },
    planets: faSuppAllPlanets.map((p) => ({
      name: p.name,
      sign: parashariD5Sign(p.absolute_degree),
    })),
  };

  const validSupplPayload = {
    ayanamsha: 'lahiri',
    timezone_used: 'Asia/Kolkata',
    chart: {
      metadata: { house_system: 'whole_sign', node_type: sampleInstant.input.nodeConvention },
      ascendant: {
        degree: sampleRef.lahiriAscendantDeg,
        sign: SIGNS[Math.floor(sampleRef.lahiriAscendantDeg / 30) % 12],
      },
      planets: faSuppAllPlanets,
    },
    vargas: {
      vargas: {
        D1: { ascendant: { sign: SIGNS[Math.floor(sampleRef.lahiriAscendantDeg / 30) % 12] }, planets: faSuppAllPlanets },
        D5: faUncalibratedD5,
      },
    },
    ashtakavarga: {
      sarvashtakavarga: faSavRow,
      bhinnashtakavarga: faBavRows,
      prastharashtakavarga: faPrastara,
      total_points: 337,
    },
    bhava_chalit: faValidBhavaChalit,
  };

  let singleCallFetchCount = 0;
  const singleCallRes = await acquireFreeAstroApiSupplementaryVedicCalculate(sampleInstant, {
    apiKey: 'test-key-redacted',
    rateWaitMs: 0,
    fetchFn: async (url: string) => {
      singleCallFetchCount++;
      assert(
        new URL(url).pathname === '/api/v2/vedic/calculate',
        `Expected single call to /api/v2/vedic/calculate, got ${url}`
      );
      return new Response(JSON.stringify(validSupplPayload), {
        status: 200,
        headers: { 'content-type': 'application/json' },
      });
    },
  });
  assert(
    singleCallFetchCount === 1 &&
      singleCallRes.status === 'acquired' &&
      singleCallRes.plannedRequestsCount === 1 &&
      singleCallRes.actualHttpRequestsSent === 1 &&
      singleCallRes.call !== null,
    'Single-call FreeAstroAPI supplementary acquisition helper failed.'
  );

  // Build an AstroWay primary master WITHOUT Ashtakavarga, Bhava Chalit, or D5
  const awWithoutAvOrBcCalls = { ...prunedAwLayerA.calls };
  delete awWithoutAvOrBcCalls.ashtakavarga_prastara;
  const awBaseForSupp = buildLayerBMasterChartRecord({
    instant: sampleInstant,
    rawLayerA: {
      ...prunedAwLayerA,
      calls: awWithoutAvOrBcCalls,
    },
  });
  assert(
    awBaseForSupp.frames.vedicLahiri.data?.ashtakavarga === null &&
      awBaseForSupp.frames.bhavaChalit.data === null &&
      !awBaseForSupp.frames.vedicLahiri.data?.vargas?.chartsByDivision?.D5,
    'Precondition for Phase 3 base AstroWay chart failed.'
  );

  const hybridMaster = buildLayerBMasterChartRecord({
    instant: sampleInstant,
    rawLayerA: {
      ...prunedAwLayerA,
      calls: awWithoutAvOrBcCalls,
    },
    supplementaryFreeAstroApiVedicCall: singleCallRes.call,
  });

  const hManifest = hybridMaster.datasetManifest!;
  const hEntry = (key: string) => hManifest.entries.find((e) => e.key === key);
  const hSun = hybridMaster.frames.vedicLahiri.data?.planets.find((p) => p.name === 'Sun');
  const hMars = hybridMaster.frames.vedicLahiri.data?.planets.find((p) => p.name === 'Mars');

  assert(
    hybridMaster.supplementaryIntegration?.singleCallOnly === true &&
      hybridMaster.supplementaryIntegration?.primaryPreservationGuarantee.primaryPlanetsOverwritten === false &&
      hybridMaster.supplementaryIntegration?.ashtakavarga.outcome === 'accepted' &&
      hybridMaster.supplementaryIntegration?.ashtakavarga.recommendedState === 'internally_verified' &&
      hybridMaster.supplementaryIntegration?.ashtakavarga.nodeSignOrLongitudeDiffs.some(
        (d) => (d.deltaDeg ?? 0) > 10
      ) &&
      hybridMaster.frames.vedicLahiri.data?.ashtakavarga?.totalPoints === 337 &&
      hybridMaster.supplementaryIntegration?.bhavaChalit.outcome === 'accepted' &&
      hybridMaster.frames.bhavaChalit.canonicalStatus === 'internally_verified' &&
      hEntry('bhava_chalit')?.canonicalStatus === 'internally_verified' &&
      hEntry('ashtakavarga_bav_sav_prastara')?.canonicalStatus === 'internally_verified' &&
      !hManifest.downstreamGuardSummary.dsi_dosha_strength?.missingPrerequisites.includes('bhava_chalit') &&
      !hManifest.downstreamGuardSummary.house_intelligence?.missingPrerequisites.includes('bhava_chalit') &&
      !hManifest.downstreamGuardSummary.house_intelligence?.missingPrerequisites.includes(
        'ashtakavarga_bav_sav_prastara'
      ) &&
      // Uncalibrated D5 must NOT pollute primary BPHS Shodashavarga; remains provisional
      hybridMaster.supplementaryIntegration?.d5.outcome === 'provisional' &&
      hybridMaster.supplementaryIntegration?.d5.detectedFormula === 'parashari_odd_even' &&
      !hybridMaster.frames.vedicLahiri.data?.vargas?.chartsByDivision?.D5 &&
      Boolean(hybridMaster.supplementaryIntegration?.provisionalCandidates?.d5) &&
      hEntry('vedic_d5_panchamsha')?.canonicalStatus === 'provisional' &&
      // Primary Sun avastha ('Kumara') preserved while missing Mars avastha ('Shanta') filled cleanly
      hSun?.avastha === 'Kumara' &&
      hMars?.avastha === 'Shanta' &&
      // AstroWay primary Shadbala, KP, and Dashas remained intact
      hybridMaster.shadbalaReconciliation.source.includes('astroway_v1') &&
      (hybridMaster.frames.vedicLahiri.data?.vimshottariDasha as Record<string, unknown>)?.maxDepthObserved === 5,
    `Phase 3 hybrid supplementary integration failed: notes=${JSON.stringify(hybridMaster.supplementaryIntegration?.summaryNotes)}, dsiMissing=${JSON.stringify(hManifest.downstreamGuardSummary.dsi_dosha_strength?.missingPrerequisites)}, houseMissing=${JSON.stringify(hManifest.downstreamGuardSummary.house_intelligence?.missingPrerequisites)}, sunAvastha=${String(hSun?.avastha)}, marsAvastha=${String(hMars?.avastha)}`
  );

  // Test established & calibrated D5 acceptance (calibrated=true, matching node convention, no boundary flip)
  const calibratedD5SupplCall: SanitizedProviderCallRecord = {
    ...singleCallRes.call!,
    rawResponse: {
      ...validSupplPayload,
      chart: {
        ...validSupplPayload.chart,
        planets: [...faSuppClassicalBodies, { name: 'Rahu', absolute_degree: 12.5352 }, { name: 'Ketu', absolute_degree: 192.5352 }].map(
          (p) => ({ ...p, sign: SIGNS[Math.floor(normalizeDeg(p.absolute_degree) / 30) % 12] })
        ),
      },
      vargas: {
        vargas: {
          D5: {
            calibrated: true,
            ascendant: { sign: parashariD5Sign(sampleRef.lahiriAscendantDeg) },
            planets: [...faSuppClassicalBodies, { name: 'Rahu', absolute_degree: 12.5352 }, { name: 'Ketu', absolute_degree: 192.5352 }].map(
              (p) => ({ name: p.name, sign: parashariD5Sign(p.absolute_degree) })
            ),
          },
        },
      },
    },
  };
  const d5AcceptedHybrid = integrateFreeAstroApiSupplementaryIntoMaster(awBaseForSupp, calibratedD5SupplCall);
  assert(
    d5AcceptedHybrid.supplementaryIntegration?.d5.outcome === 'accepted' &&
      d5AcceptedHybrid.supplementaryIntegration?.d5.recommendedState === 'available' &&
      d5AcceptedHybrid.frames.vedicLahiri.data?.vargas?.supportedCount === 17 &&
      Boolean(d5AcceptedHybrid.frames.vedicLahiri.data?.vargas?.chartsByDivision?.D5) &&
      d5AcceptedHybrid.datasetManifest?.entries.find((e) => e.key === 'vedic_d5_panchamsha')?.canonicalStatus ===
        'available',
    'Established & calibrated FreeAstroAPI D5 should be cleanly accepted into master Vargas.'
  );

  // Test Non-Overwrite Guarantee when AstroWay already owns valid Ashtakavarga
  const customAwSavCheck = prunedMaster.frames.vedicLahiri.data?.ashtakavarga?.sarvashtakavarga;
  const crossVerifiedAw = integrateFreeAstroApiSupplementaryIntoMaster(prunedMaster, singleCallRes.call);
  assert(
    crossVerifiedAw.supplementaryIntegration?.ashtakavarga.outcome === 'preserved_primary_cross_verified' &&
      JSON.stringify(crossVerifiedAw.frames.vedicLahiri.data?.ashtakavarga?.sarvashtakavarga) ===
        JSON.stringify(customAwSavCheck),
    'Existing valid primary AstroWay Ashtakavarga must never be overwritten by supplementary data.'
  );

  // Adversarial Rejection 1: Matching 337 SAV total alone with mismatched planet sign MUST fail!
  const signMismatchAvEval = evaluateAshtakavargaCompatibility(awBaseForSupp, {
    ...validSupplPayload,
    chart: {
      ...validSupplPayload.chart,
      planets: validSupplPayload.chart.planets.map((p) =>
        p.name === 'Saturn' ? { ...p, sign: 'Aries' } : p
      ),
    },
  });
  assert(
    signMismatchAvEval.audit.savTotalEquals337 === true &&
      signMismatchAvEval.audit.sevenClassicalPlanetSignsMatch === false &&
      signMismatchAvEval.audit.totalsAloneRejectedNotice === true &&
      signMismatchAvEval.audit.recommendedState === 'incompatible' &&
      signMismatchAvEval.normalizedSupplementaryAv === null,
    'Ashtakavarga matching 337 total with mismatched classical planet sign was not rejected!'
  );

  // Adversarial Rejection 2: BAV-to-SAV & Prastara mismatch (even with SAV=337) MUST fail!
  const corruptedPrastara = structuredClone(faPrastara);
  corruptedPrastara.Sun.Sun[0] = corruptedPrastara.Sun.Sun[0] === 1 ? 0 : 1;
  const prastaraMismatchAvEval = evaluateAshtakavargaCompatibility(awBaseForSupp, {
    ...validSupplPayload,
    ashtakavarga: {
      ...validSupplPayload.ashtakavarga,
      prastharashtakavarga: corruptedPrastara,
    },
  });
  assert(
    prastaraMismatchAvEval.audit.savTotalEquals337 === true &&
      prastaraMismatchAvEval.audit.prastaraReconciliationPassed === false &&
      prastaraMismatchAvEval.audit.recommendedState === 'incompatible',
    'Prastara contributor mismatch was not rejected!'
  );

  // Adversarial Rejection 3: KP Placidus cusp starts passed as Bhava Chalit MUST be rejected cleanly
  const kpCuspAsBhavaChalitCall: SanitizedProviderCallRecord = {
    ...singleCallRes.call!,
    rawResponse: {
      ...validSupplPayload,
      bhava_chalit: {
        house_basis: 'placidus',
        houses: sampleRef.kpPlacidusCuspsDeg.map((cusp, idx) => ({
          house: idx + 1,
          degree_cusp: cusp,
          boundary_start: cusp,
          boundary_end: sampleRef.kpPlacidusCuspsDeg[(idx + 1) % 12],
        })),
        planets: faSuppAllPlanets.map((p) => ({
          name: p.name,
          absolute_degree: p.absolute_degree,
          chalit_house: 1,
        })),
      },
    },
  };
  const rejectedBcMaster = integrateFreeAstroApiSupplementaryIntoMaster(
    awBaseForSupp,
    kpCuspAsBhavaChalitCall
  );
  assert(
    rejectedBcMaster.supplementaryIntegration?.bhavaChalit.kpPlacidusConfusionDetected === true &&
      rejectedBcMaster.supplementaryIntegration?.bhavaChalit.recommendedState === 'incompatible' &&
      rejectedBcMaster.frames.bhavaChalit.canonicalStatus === 'incompatible' &&
      rejectedBcMaster.datasetManifest?.entries.find((e) => e.key === 'bhava_chalit')?.canonicalStatus ===
        'incompatible' &&
      rejectedBcMaster.datasetManifest?.downstreamGuardSummary.dsi_dosha_strength?.ready === false &&
      rejectedBcMaster.datasetManifest?.downstreamGuardSummary.house_intelligence?.ready === false,
    'KP Placidus cusp starts masquerading as Sripati Bhava Chalit failed to reject cleanly.'
  );

  // Adversarial Rejection 4: Mismatched coords / longitudes for Bhava Chalit & D5
  const badCoordsCall: SanitizedProviderCallRecord = {
    ...singleCallRes.call!,
    sanitizedRequest: {
      ...singleCallRes.call!.sanitizedRequest,
      lat: 51.5074, // Wrong latitude (London vs Bardhaman)
    },
  };
  const badBcEval = evaluateBhavaChalitCompatibility(
    awBaseForSupp,
    validSupplPayload,
    badCoordsCall,
    sampleRef
  );
  const badD5Eval = evaluateD5DivisionalCompatibility(awBaseForSupp, validSupplPayload, badCoordsCall);
  assert(
    badBcEval.audit.coordinatesCompatible === false &&
      badBcEval.audit.recommendedState === 'incompatible' &&
      badD5Eval.audit.recommendedState === 'incompatible',
    'Coordinate mismatch failed to trigger incompatible rejection on Bhava Chalit / D5.'
  );

  // Boundary Sensitivity Check: D5 body right across 6° boundary (e.g., primary Mars=185° vs supp=186.05° -> 5° vs 6.05°; or 215.95°)
  const boundaryFlipD5Eval = evaluateD5DivisionalCompatibility(awBaseForSupp, {
    ...validSupplPayload,
    chart: {
      ...validSupplPayload.chart,
      planets: validSupplPayload.chart.planets.map((p) =>
        p.name === 'Saturn' ? { ...p, absolute_degree: 215.95 } : p
      ), // Primary Saturn is 221° vs 215.95° -> crosses 6° boundary -> flipped D5 sign
    },
    vargas: {
      vargas: {
        D5: {
          ...faUncalibratedD5,
          calibrated: true,
        },
      },
    },
  });
  assert(
    boundaryFlipD5Eval.audit.longitudesCompatible === false &&
      boundaryFlipD5Eval.audit.boundarySensitiveBodies.some((b) => b.body === 'Saturn'),
    `D5 boundary sensitivity check failed: ${JSON.stringify(boundaryFlipD5Eval.audit)}`
  );

  regressionResults.push({
    id: 'phase3_freeastroapi_supplementary_compatibility_gates',
    status: 'PASSED',
    singleCallHttpRequests: singleCallRes.actualHttpRequestsSent,
    hybridAvOutcome: hybridMaster.supplementaryIntegration?.ashtakavarga.outcome,
    hybridBcStatus: hybridMaster.frames.bhavaChalit.canonicalStatus,
    hybridD5UncalibratedStatus: hybridMaster.datasetManifest?.entries.find((e) => e.key === 'vedic_d5_panchamsha')?.canonicalStatus,
    calibratedD5Status: d5AcceptedHybrid.datasetManifest?.entries.find((e) => e.key === 'vedic_d5_panchamsha')?.canonicalStatus,
    totalsOnlyRejectionVerified: signMismatchAvEval.audit.totalsAloneRejectedNotice,
    kpPlacidusConfusionRejected: rejectedBcMaster.supplementaryIntegration?.bhavaChalit.kpPlacidusConfusionDetected,
  });

  // 3ac. Phase 4 — Local Mathematical Calculations & Independent Ashtakavarga Validation
  // A. Classical BPHS Rules Table Verification
  const avRulesAudit = verifyClassicalAshtakavargaRulesTable();
  assert(
    avRulesAudit.valid === true &&
      avRulesAudit.totalTargets === 7 &&
      avRulesAudit.totalContributorsPerTarget === 8 &&
      avRulesAudit.ascendantContributionSum === 45 &&
      avRulesAudit.grandTotal === 337 &&
      avRulesAudit.perPlanetSums.Sun === 48 &&
      avRulesAudit.perPlanetSums.Moon === 49 &&
      avRulesAudit.perPlanetSums.Mars === 39 &&
      avRulesAudit.perPlanetSums.Mercury === 54 &&
      avRulesAudit.perPlanetSums.Jupiter === 56 &&
      avRulesAudit.perPlanetSums.Venus === 52 &&
      avRulesAudit.perPlanetSums.Saturn === 39,
    `Phase 4 classical BPHS rules table validation failed: ${JSON.stringify(avRulesAudit)}`
  );

  // B. Independent Local Ashtakavarga + Legacy jyotishMath Audit across Multiple Charts & Boundary Cases
  const chart1AvInput = extractCanonicalAshtakavargaSignInput(prunedMaster.frames.vedicLahiri.data);
  assert(chart1AvInput !== null, 'Failed to extract canonical Ashtakavarga input from prunedMaster.');
  const chart1LocalAv = computeLocalAshtakavarga(chart1AvInput!);
  const chart1LegacyAudit = auditLegacyJyotishMathAshtakavarga(chart1AvInput!);

  // Second independent chart (mixed signs across hemisphere & dual signs)
  const chart2AvInput = {
    ascendantSignIndex: 3, // Cancer
    planetSignIndices: {
      Sun: 11,     // Pisces
      Moon: 1,     // Taurus
      Mars: 9,     // Capricorn
      Mercury: 0,  // Aries
      Jupiter: 6,  // Libra
      Venus: 10,   // Aquarius
      Saturn: 7,   // Scorpio
    },
  };
  const chart2LocalAv = computeLocalAshtakavarga(chart2AvInput);
  const chart2LegacyAudit = auditLegacyJyotishMathAshtakavarga(chart2AvInput);

  // Third chart: crowded conjunction boundary test
  const chart3AvInput = {
    ascendantSignIndex: 11, // Pisces
    planetSignIndices: {
      Sun: 0,
      Moon: 0,
      Mars: 0,
      Mercury: 0,
      Jupiter: 5,
      Venus: 11,
      Saturn: 6,
    },
  };
  const chart3LocalAv = computeLocalAshtakavarga(chart3AvInput);
  const chart3LegacyAudit = auditLegacyJyotishMathAshtakavarga(chart3AvInput);

  assert(
    chart1LocalAv !== null &&
      chart1LocalAv.selfConsistencyPassed === true &&
      chart1LocalAv.totalPoints === 337 &&
      chart1LegacyAudit !== null &&
      chart1LegacyAudit.withAscendantMatchedAll84BavCells === true &&
      chart1LegacyAudit.withAscendantMatchedAll12SavCells === true &&
      chart1LegacyAudit.withAscendantTotalBindus === 337 &&
      chart1LegacyAudit.withoutAscendantTotalBindus === 292 &&
      chart1LegacyAudit.withoutAscendantDroppedBindus === 45 &&
      chart1LegacyAudit.legacyEmitsPrastara === false &&
      chart2LocalAv?.selfConsistencyPassed === true &&
      chart2LegacyAudit?.withAscendantMatchedAll84BavCells === true &&
      chart2LegacyAudit?.withAscendantMatchedAll12SavCells === true &&
      chart3LocalAv?.selfConsistencyPassed === true &&
      chart3LegacyAudit?.withAscendantMatchedAll84BavCells === true &&
      chart3LegacyAudit?.withAscendantMatchedAll12SavCells === true,
    'Phase 4 multi-chart Ashtakavarga & legacy jyotishMath audit failed.'
  );

  // Verify Mean vs True Node invariance for local Ashtakavarga & single-cell Prastara sensitivity
  const nodeVariantFrame: VedicLahiriFrame = {
    ...prunedMaster.frames.vedicLahiri.data!,
    planets: prunedMaster.frames.vedicLahiri.data!.planets.map((p) =>
      p.name === 'Rahu'
        ? { ...p, degree: 29.8, absolute_degree: 29.8, sign: 'Aries', signIndex: 0 }
        : p.name === 'Ketu'
        ? { ...p, degree: 209.8, absolute_degree: 209.8, sign: 'Libra', signIndex: 6 }
        : p
    ),
  };
  const nodeVariantAv = computeLocalAshtakavarga(
    extractCanonicalAshtakavargaSignInput(nodeVariantFrame)!
  )!;
  const nodeInvarianceCmp = compareAshtakavargaMatrices(
    chart1LocalAv!,
    nodeVariantAv,
    'node_variant_chart'
  );
  assert(
    nodeInvarianceCmp.exactAllCellsMatch === true &&
      nodeInvarianceCmp.prastaraCompared === true &&
      nodeInvarianceCmp.prastaraMatched === true,
    'Mean vs True Node shifts must not alter 7-planet Ashtakavarga.'
  );

  // Corrupt 1 Prastara cell while preserving exact 337 SAV & BAV rows? -> catches Prastara cell drift!
  const corruptedLocalPrastara = structuredClone(chart1LocalAv!.prastharashtakavarga);
  corruptedLocalPrastara.Sun.Sun[0] = corruptedLocalPrastara.Sun.Sun[0] === 1 ? 0 : 1;
  const singlePrastaraCorruptionCmp = compareAshtakavargaMatrices(
    chart1LocalAv!,
    {
      sarvashtakavarga: chart1LocalAv!.sarvashtakavarga,
      bhinnashtakavarga: chart1LocalAv!.bhinnashtakavarga,
      prastharashtakavarga: corruptedLocalPrastara,
    },
    'corrupted_1_prastara_cell'
  );
  assert(
    singlePrastaraCorruptionCmp.savMatched === true &&
      singlePrastaraCorruptionCmp.bavMatched === true &&
      singlePrastaraCorruptionCmp.prastaraMatched === false &&
      singlePrastaraCorruptionCmp.exactAllCellsMatch === false &&
      singlePrastaraCorruptionCmp.prastaraDiffs.length === 1,
    'compareAshtakavargaMatrices must catch a single corrupted Prastara contributor cell even when BAV/SAV match.'
  );

  // Sign boundary test: 29.99° -> 0.01° across Aries/Taurus for Saturn & Pisces/Aries for Ascendant
  const saturnBoundary = evaluateAshtakavargaSignBoundaryCase(chart2AvInput, 'Saturn', 29.99, 30.01);
  const ascBoundary = evaluateAshtakavargaSignBoundaryCase(chart2AvInput, 'Ascendant', 359.99, 0.01);
  assert(
    saturnBoundary.beforeSign === 'Aries' &&
      saturnBoundary.afterSign === 'Taurus' &&
      saturnBoundary.invariant337Preserved === true &&
      saturnBoundary.savShiftedSignCount > 0 &&
      saturnBoundary.bavShiftedCellCount > 0 &&
      saturnBoundary.prastaraShiftedCellCount > 0 &&
      ascBoundary.beforeSign === 'Pisces' &&
      ascBoundary.afterSign === 'Aries' &&
      ascBoundary.invariant337Preserved === true &&
      ascBoundary.prastaraShiftedCellCount > 0,
    'Ashtakavarga 29.99° -> 0.01° boundary shift check failed.'
  );

  // C. Promoting Validated Local Ashtakavarga as Preferred Implementation (and preserving backups)
  const preferredOnMissingAv = adoptPreferredLocalAshtakavarga(awBaseForSupp);
  const preferredOnHybrid = adoptPreferredLocalAshtakavarga(hybridMaster);
  const directPreferredMaster = buildLayerBMasterChartRecord({
    instant: sampleInstant,
    rawLayerA: prunedAwLayerA,
    referenceDateIso: '2026-11-27',
    preferLocalAshtakavarga: true,
  });
  assert(
    preferredOnMissingAv.frames.vedicLahiri.data?.ashtakavarga?.totalPoints === 337 &&
      Object.keys(
        preferredOnMissingAv.frames.vedicLahiri.data?.ashtakavarga?.prastharashtakavarga ?? {}
      ).length === 7 &&
      preferredOnMissingAv.providerExtendedDatasets?.localAshtakavargaPreferred === true &&
      preferredOnMissingAv.datasetManifest?.entries.find(
        (e) => e.key === 'ashtakavarga_bav_sav_prastara'
      )?.canonicalStatus === 'internally_verified' &&
      Boolean(preferredOnHybrid.providerExtendedDatasets?.providerOriginalAshtakavargaBackup) &&
      preferredOnHybrid.datasetManifest?.entries.find(
        (e) => e.key === 'ashtakavarga_bav_sav_prastara'
      )?.canonicalStatus === 'internally_verified' &&
      directPreferredMaster.providerExtendedDatasets?.localAshtakavargaPreferred === true &&
      directPreferredMaster.datasetManifest?.entries.find(
        (e) => e.key === 'ashtakavarga_bav_sav_prastara'
      )?.canonicalStatus === 'internally_verified',
    'Local Ashtakavarga preferred adoption / backup preservation failed.'
  );

  // D. Zero-Coercion on Partial Vargas (prunedMaster has only 2 planets per varga -> must NOT fabricate Vimshopaka)
  const pmManifest = prunedMaster.datasetManifest!;
  const pmExt = prunedMaster.providerExtendedDatasets as Record<string, unknown>;
  const pmPanchadha = pmExt.panchadhaMaitri as ReturnType<typeof computePanchadhaMaitri>;
  const pmVimshopakaPartial = pmExt.vimshopakaBala as ReturnType<typeof computeVimshopakaBala>;
  const pmDispositorPartial = pmExt.dispositorRelationships as ReturnType<
    typeof computeDispositorRelationships
  >;

  assert(
    pmPanchadha?.valid === true &&
      pmVimshopakaPartial !== null &&
      pmVimshopakaPartial.completeSchemesCount === 0 &&
      pmVimshopakaPartial.schemes.shodashavarga.scoresByPlanet === null &&
      pmManifest.entries.find((e) => e.key === 'panchadha_maitri')?.canonicalStatus ===
        'internally_verified' &&
      pmManifest.entries.find((e) => e.key === 'vimshopaka_bala')?.canonicalStatus ===
        'unavailable' &&
      pmDispositorPartial?.valid === true &&
      pmDispositorPartial.d9.available === false,
    'Zero-coercion guard failed on partial 2-planet Varga mock chart.'
  );

  // Build Full 9-planet Shodashavarga (16-Varga) AstroWay Master Record & verify Vimshopaka + Dispositors + PHI Unlock
  const all9VargaBodies = [
    { name: 'Sun', longitude: sampleRef.lahiriSunLonDeg },
    { name: 'Moon', longitude: sampleRef.lahiriMoonLonDeg },
    { name: 'Mars', longitude: 185 },
    { name: 'Mercury', longitude: 230 },
    { name: 'Jupiter', longitude: 295 },
    { name: 'Venus', longitude: 245 },
    { name: 'Saturn', longitude: 221 },
    { name: 'Rahu', longitude: 12.5352 },
    { name: 'Ketu', longitude: 192.5352 },
  ];
  const full16VargaAwLayerA: LayerARawProviderRecord = {
    ...prunedAwLayerA,
    calls: {
      ...prunedAwLayerA.calls,
      ...Object.fromEntries(
        [1, 2, 3, 4, 7, 9, 10, 12, 16, 20, 24, 27, 30, 40, 45, 60]
          .filter((div) => div !== 1) // verify D1 mirror still supplies D1!
          .map((div) => [
            `varga_D${div}`,
            makeAwCall(`varga_D${div}`, `/vedic/varga/D${div}`, 'varga', {
              varga: `D${div}`,
              ayanamsa: 23.66,
              lagna: { signName: SIGNS[getVargaSignIndex(sampleRef.lahiriAscendantDeg, div)] },
              planets: all9VargaBodies.map((b) => ({
                name: b.name,
                signName: SIGNS[getVargaSignIndex(b.longitude, div)],
                longitude: b.longitude,
              })),
            }),
          ])
      ),
    },
  };
  const full16VargaMasterRaw = buildLayerBMasterChartRecord({
    instant: sampleInstant,
    rawLayerA: full16VargaAwLayerA,
    referenceDateIso: '2026-11-27',
  });
  const full16VargaMaster = enrichMasterWithPhase4LocalCalculations({
    ...full16VargaMasterRaw,
    shadbalaReconciliation: {
      ...full16VargaMasterRaw.shadbalaReconciliation,
      canonicalStatus: 'internally_verified',
      verificationStatus: 'internally_verified',
    },
  });

  const f16Manifest = full16VargaMaster.datasetManifest!;
  const f16Ext = full16VargaMaster.providerExtendedDatasets as Record<string, unknown>;
  const f16Panchadha = f16Ext.panchadhaMaitri as ReturnType<typeof computePanchadhaMaitri>;
  const f16Vimshopaka = f16Ext.vimshopakaBala as ReturnType<typeof computeVimshopakaBala>;
  const f16Dispositor = f16Ext.dispositorRelationships as ReturnType<
    typeof computeDispositorRelationships
  >;

  assert(
    f16Panchadha?.valid === true &&
      f16Vimshopaka?.valid === true &&
      f16Vimshopaka.shodashavargaComplete === true &&
      f16Vimshopaka.completeSchemesCount === 4 &&
      f16Vimshopaka.schemes.shadvarga.complete === true &&
      f16Vimshopaka.schemes.saptavarga.complete === true &&
      f16Vimshopaka.schemes.dashavarga.complete === true &&
      f16Vimshopaka.schemes.shodashavarga.complete === true &&
      Object.values(f16Vimshopaka.schemes.shodashavarga.scoresByPlanet ?? {}).every(
        (s) => s.scoreOutOf20 > 0 && s.scoreOutOf20 <= 20
      ) &&
      f16Dispositor?.valid === true &&
      f16Dispositor.d9.available === true &&
      f16Manifest.entries.find((e) => e.key === 'panchadha_maitri')?.canonicalStatus ===
        'internally_verified' &&
      f16Manifest.entries.find((e) => e.key === 'vimshopaka_bala')?.canonicalStatus ===
        'internally_verified' &&
      f16Manifest.entries.find((e) => e.key === 'dispositor_relationships')?.canonicalStatus ===
        'internally_verified' &&
      f16Manifest.downstreamGuardSummary.phi_planetary_health?.ready === true,
    `Phase 4 local Vedic enrichment / PHI readiness check failed: missing=${JSON.stringify(f16Manifest.downstreamGuardSummary.phi_planetary_health?.missingPrerequisites)}`
  );

  // E. Zero-Coercion Vimshopaka Guard (omitting D60 keeps Shadvarga/Saptavarga complete, marks Dashavarga/Shodashavarga incomplete & manifest 'provisional')
  const vargaWithoutD60 = { ...full16VargaMaster.frames.vedicLahiri.data!.vargas! };
  const clonedDivsNoD60 = { ...(vargaWithoutD60.chartsByDivision ?? {}) };
  delete clonedDivsNoD60.D60;
  const masterNoD60 = enrichMasterWithPhase4LocalCalculations({
    ...full16VargaMaster,
    frames: {
      ...full16VargaMaster.frames,
      vedicLahiri: {
        ...full16VargaMaster.frames.vedicLahiri,
        data: {
          ...full16VargaMaster.frames.vedicLahiri.data!,
          vargas: {
            ...vargaWithoutD60,
            chartsByDivision: clonedDivsNoD60,
          },
        },
      },
    },
  });
  const noD60Vim = (masterNoD60.providerExtendedDatasets as Record<string, unknown>)
    .vimshopakaBala as ReturnType<typeof computeVimshopakaBala>;
  assert(
    noD60Vim !== null &&
      noD60Vim.schemes.shadvarga.complete === true &&
      noD60Vim.schemes.saptavarga.complete === true &&
      noD60Vim.schemes.dashavarga.complete === false &&
      noD60Vim.schemes.dashavarga.scoresByPlanet === null &&
      noD60Vim.schemes.dashavarga.missingDivisions.includes('D60') &&
      noD60Vim.schemes.shodashavarga.complete === false &&
      noD60Vim.schemes.shodashavarga.scoresByPlanet === null &&
      masterNoD60.datasetManifest?.entries.find((e) => e.key === 'vimshopaka_bala')
        ?.canonicalStatus === 'provisional',
    'Zero-coercion Vimshopaka guard failed when D60 is absent.'
  );

  // F. Dispositor Cycle Termination (2-planet Maha Parivartana + 3-planet loop) & Local Vedic Conditions fallback (Dignity, Combustion, Vargottama, Gandanta, Graha Yuddha)
  const cycleAndCondFrame: VedicLahiriFrame = {
    ayanamshaLabel: 'lahiri',
    houseSystem: 'whole_sign',
    nodeType: 'mean',
    timezoneUsed: 'Asia/Kolkata',
    ascendant: { degree: 10, sign: 'Aries', signIndex: 0 },
    planets: [
      { name: 'Sun', degree: 185, absolute_degree: 185, sign: 'Libra', signIndex: 6, is_retrograde: false },       // Libra -> Venus (H7)
      { name: 'Venus', degree: 125, absolute_degree: 125, sign: 'Leo', signIndex: 4, is_retrograde: false },     // Leo -> Sun (H5) => Maha Parivartana (5/7)
      { name: 'Moon', degree: 32, absolute_degree: 32, sign: 'Taurus', signIndex: 1, is_retrograde: false },     // Taurus 2° => Exalted
      { name: 'Mercury', degree: 173.5, absolute_degree: 173.5, sign: 'Virgo', signIndex: 5, is_retrograde: true }, // Virgo 23.5° retro => Own Sign + Combust (11.5° <= 12° retro orb)
      { name: 'Mars', degree: 358.8, absolute_degree: 358.8, sign: 'Pisces', signIndex: 11, is_retrograde: false }, // Pisces 28.8° => Gandanta (1.2° <= 3°20') -> Jupiter
      { name: 'Jupiter', degree: 285.0, absolute_degree: 285.0, sign: 'Capricorn', signIndex: 9, is_retrograde: false }, // Cap -> Saturn
      { name: 'Saturn', degree: 15.0, absolute_degree: 15.0, sign: 'Aries', signIndex: 0, is_retrograde: false }, // Aries -> Mars (closes 3-node loop Mars->Jupiter->Saturn->Mars)
      { name: 'Rahu', degree: 50, absolute_degree: 50, sign: 'Taurus', signIndex: 1, is_retrograde: true },
      { name: 'Ketu', degree: 230, absolute_degree: 230, sign: 'Scorpio', signIndex: 7, is_retrograde: true },
    ],
    houses: [],
    sadeSati: null,
    vargas: {
      supportedCount: 1,
      divisionsReturned: ['D9'],
      chartsByDivision: {
        D9: {
          ascendant: { sign: 'Aries' },
          planets: [
            { name: 'Sun', sign: 'Libra' }, // Vargottama!
            { name: 'Moon', sign: 'Aries' },
            { name: 'Mars', sign: 'Pisces' }, // Vargottama!
            { name: 'Mercury', sign: 'Leo' },
            { name: 'Jupiter', sign: 'Taurus' },
            { name: 'Venus', sign: 'Taurus' },
            { name: 'Saturn', sign: 'Leo' },
          ],
        },
      },
    },
    ashtakavarga: null,
    yogas: null,
    panchang: null,
    vimshottariDasha: null,
    providerMetadata: null,
  };

  const customPanchadha = computePanchadhaMaitri(cycleAndCondFrame);
  const customDispositor = computeDispositorRelationships(cycleAndCondFrame);
  const customLocalCond = computeLocalVedicConditions(cycleAndCondFrame, customPanchadha);

  // Also check Graha Yuddha within 1.0° (Mars 40.2° vs Jupiter 40.65°):
  // both missing-latitude undetermined mode AND northern-latitude brighter winner resolution.
  const yuddhaFrame: VedicLahiriFrame = {
    ...cycleAndCondFrame,
    planets: cycleAndCondFrame.planets.map((p) =>
      p.name === 'Mars'
        ? { ...p, degree: 40.2, absolute_degree: 40.2, sign: 'Taurus', signIndex: 1 }
        : p.name === 'Jupiter'
        ? { ...p, degree: 40.65, absolute_degree: 40.65, sign: 'Taurus', signIndex: 1 }
        : p
    ),
  };
  const yuddhaCond = computeLocalVedicConditions(yuddhaFrame, computePanchadhaMaitri(yuddhaFrame));

  const yuddhaLatFrame: VedicLahiriFrame = {
    ...yuddhaFrame,
    planets: yuddhaFrame.planets.map((p) =>
      p.name === 'Mars'
        ? { ...p, latitude_deg: 1.42 }
        : p.name === 'Jupiter'
        ? { ...p, latitude_deg: 0.35 }
        : p
    ),
  };
  const yuddhaLatCond = computeLocalVedicConditions(
    yuddhaLatFrame,
    computePanchadhaMaitri(yuddhaLatFrame)
  );

  // Verify planetary_dignity_conditions unlocks on FreeAstroAPI chart when provider dignity/combustion flags absent
  const faWithoutDignityTags = buildLayerBMasterChartRecord({
    instant: sampleInstant,
    rawLayerA: {
      ...syntheticPartialLayerA,
      calls: {
        ...syntheticPartialLayerA.calls,
        vedic_calculate: {
          ...syntheticPartialLayerA.calls.vedic_calculate,
          rawResponse: {
            ayanamsha: 'lahiri',
            timezone_used: 'Asia/Kolkata',
            chart: {
              ascendant: validSupplPayload.chart.ascendant,
              planets: faSuppAllPlanets.map((p) => ({
                name: p.name,
                absolute_degree: p.absolute_degree,
                sign: p.sign,
              })),
            },
          },
        },
      },
    },
  });

  const faDigStatus = faWithoutDignityTags.datasetManifest?.entries.find(
    (e) => e.key === 'planetary_dignity_conditions'
  )?.canonicalStatus;

  assert(
    customDispositor !== null &&
      customDispositor.d1.mutualExchanges.length === 1 &&
      customDispositor.d1.mutualExchanges[0].planetA === 'Sun' &&
      customDispositor.d1.mutualExchanges[0].planetB === 'Venus' &&
      customDispositor.d1.mutualExchanges[0].parivartanaType === 'Maha' &&
      customDispositor.d1.planets.Sun.terminationType === 'mutual_exchange_loop' &&
      customDispositor.d1.planets.Mars.terminationType === 'multi_node_cycle' &&
      customDispositor.d1.planets.Mars.cycleNodes.length === 3 &&
      customLocalCond !== null &&
      customLocalCond.byPlanet.Sun.dignity === 'Debilitated' &&
      customLocalCond.byPlanet.Sun.isVargottama === true &&
      customLocalCond.byPlanet.Moon.dignity === 'Exalted' &&
      customLocalCond.byPlanet.Mercury.dignity === 'Own Sign' &&
      customLocalCond.byPlanet.Mercury.isCombust === true &&
      customLocalCond.byPlanet.Mars.isGandanta === true &&
      customLocalCond.byPlanet.Mars.isVargottama === true &&
      yuddhaCond !== null &&
      yuddhaCond.grahaYuddhaPairs.length === 1 &&
      yuddhaCond.grahaYuddhaPairs[0].planetA === 'Mars' &&
      yuddhaCond.grahaYuddhaPairs[0].planetB === 'Jupiter' &&
      yuddhaCond.grahaYuddhaPairs[0].winner === null &&
      yuddhaCond.grahaYuddhaPairs[0].loser === null &&
      yuddhaCond.grahaYuddhaPairs[0].determinationBasis === 'undetermined_missing_latitude' &&
      yuddhaCond.byPlanet.Mars.inGrahaYuddha === true &&
      yuddhaCond.byPlanet.Mars.grahaYuddhaRole === 'undetermined' &&
      yuddhaLatCond !== null &&
      yuddhaLatCond.grahaYuddhaPairs.length === 1 &&
      yuddhaLatCond.grahaYuddhaPairs[0].winner === 'Mars' &&
      yuddhaLatCond.grahaYuddhaPairs[0].loser === 'Jupiter' &&
      yuddhaLatCond.grahaYuddhaPairs[0].determinationBasis === 'northern_latitude_brighter' &&
      yuddhaLatCond.byPlanet.Mars.grahaYuddhaRole === 'winner' &&
      yuddhaLatCond.byPlanet.Jupiter.grahaYuddhaRole === 'loser' &&
      faDigStatus === 'internally_verified',
    `Phase 4 Dispositor/Conditions/Fallback check failed: parivartana=${JSON.stringify(customDispositor?.d1.mutualExchanges)}, sunTerm=${customDispositor?.d1.planets.Sun.terminationType}, marsCycle=${JSON.stringify(customDispositor?.d1.planets.Mars.cycleNodes)}, sunDignity=${customLocalCond?.byPlanet.Sun.dignity}, sunVarg=${customLocalCond?.byPlanet.Sun.isVargottama}, moon=${customLocalCond?.byPlanet.Moon.dignity}, merc=${customLocalCond?.byPlanet.Mercury.dignity}/combust=${customLocalCond?.byPlanet.Mercury.isCombust}, marsGandanta=${customLocalCond?.byPlanet.Mars.isGandanta}/varg=${customLocalCond?.byPlanet.Mars.isVargottama}, yuddha=${JSON.stringify(yuddhaCond?.grahaYuddhaPairs)}, yuddhaLat=${JSON.stringify(yuddhaLatCond?.grahaYuddhaPairs)}, faDigStatus=${faDigStatus}`
  );

  regressionResults.push({
    id: 'phase4_local_mathematical_calculations',
    status: 'PASSED',
    bphsRulesTableValid: avRulesAudit.valid,
    multiChartLegacyAshtakavargaMatched: true,
    legacyDroppedAscendantBindus: chart1LegacyAudit!.withoutAscendantDroppedBindus,
    boundaryShift337Preserved:
      saturnBoundary.invariant337Preserved && ascBoundary.invariant337Preserved,
    preferredLocalAshtakavargaStatus:
      preferredOnMissingAv.datasetManifest?.entries.find(
        (e) => e.key === 'ashtakavarga_bav_sav_prastara'
      )?.canonicalStatus,
    partialVargaZeroCoercionBlocked: pmVimshopakaPartial?.completeSchemesCount === 0,
    shodashavargaVimshopakaReady: f16Vimshopaka?.shodashavargaComplete,
    phiDownstreamUnlockedOnFullChart:
      f16Manifest.downstreamGuardSummary.phi_planetary_health?.ready,
    zeroCoercionNoD60Status:
      masterNoD60.datasetManifest?.entries.find((e) => e.key === 'vimshopaka_bala')?.canonicalStatus,
  });

  // 3ad. Phase 5 — Consolidated Foundational Chart Compiler, Upgraded Verification, Reductions, Advanced Avasthas, Sripati Fallback & External Ref Audit
  const compiledHybrid = compileV2FoundationalChart({
    instant: sampleInstant,
    astroWayRaw: {
      ...prunedAwLayerA,
      calls: awWithoutAvOrBcCalls,
    },
    freeAstroApiSupplementary: singleCallRes.call,
    options: {
      targetDateIso: '2026-11-27',
      includeLocalModules: true,
    },
  });

  const redRes = compiledHybrid.localModules.ashtakavargaReductions.data;
  const advAv = compiledHybrid.localModules.advancedAvasthas.data;
  const compilerFallbackOnly = compileV2FoundationalChart({
    instant: sampleInstant,
    astroWayRaw: {
      ...prunedAwLayerA,
      calls: awWithoutAvOrBcCalls,
    },
    freeAstroApiSupplementary: null,
    options: { targetDateIso: '2026-11-27' },
  });

  // Verify standalone computeAshtakavargaReductions, computeAdvancedAvasthas & computeLocalSripatiBhavaChalit invariants
  const localRedDirect = computeAshtakavargaReductions(
    computeLocalAshtakavarga(extractCanonicalAshtakavargaSignInput(compiledHybrid.layerBMaster.frames.vedicLahiri.data!)!)
  );
  const localSripatiDirect = computeLocalSripatiBhavaChalit(
    compiledHybrid.layerBMaster.frames.vedicLahiri.data,
    sampleRef
  );
  const redNullGuard = computeAshtakavargaReductions(null);
  const advNullGuard = computeAdvancedAvasthas(null, null, null);

  // Verify mutated D9 sign triggers varga_d1_d60_bphs_formulas check failure cleanly
  const badD9Master = buildLayerBMasterChartRecord({
    instant: sampleInstant,
    rawLayerA: {
      ...prunedAwLayerA,
      calls: {
        ...prunedAwLayerA.calls,
        varga_D9: makeAwCall('varga_D9', '/vedic/varga/D9', 'varga', {
          varga: 'D9',
          lagna: { signName: 'Aries' },
          planets: [{ name: 'Sun', signName: 'Taurus' }], // wrong D9 sign intentionally
        }),
      },
    },
  });
  const badD9Verif = verifyMasterChartRecord(badD9Master, prunedAwLayerA);
  const d9CheckFailed = badD9Verif.checks.find((c) => c.id === 'varga_d1_d60_bphs_formulas')?.passed === false;

  // Verify externalReferenceData cleanly reconciles & populates Bucket 3 ONLY when explicitly supplied
  const extRefMatchInput: ExternalReferenceInput = {
    referenceSourceLabel: 'PyJHora_Test_Reference',
    d1AscendantDeg: sampleRef.lahiriAscendantDeg,
    d1PlanetLongitudesDeg: {
      Sun: sampleRef.lahiriSunLonDeg,
      Moon: sampleRef.lahiriMoonLonDeg,
    },
    bhavabalaTotalRupas: Object.fromEntries(Array.from({ length: 12 }, (_, i) => [i + 1, (420 + i * 5) / 60])),
    kpCuspsDeg: sampleRef.kpPlacidusCuspsDeg,
  };
  const compiledWithExtRef = compileV2FoundationalChart({
    instant: sampleInstant,
    astroWayRaw: {
      ...prunedAwLayerA,
      calls: awWithoutAvOrBcCalls,
    },
    freeAstroApiSupplementary: singleCallRes.call,
    externalReferenceData: extRefMatchInput,
    options: { targetDateIso: '2026-11-27' },
  });

  assert(
    compiledHybrid.schemaVersion === 'v2.compiled_foundational_chart.1.0' &&
      compiledHybrid.layerCShell.status === 'deferred_by_scope' &&
      compiledHybrid.layerCShell.touchedIndices.length === 0 &&
      compiledHybrid.verification.failedCount === 0 &&
      compiledHybrid.verification.externalReferenceAudit?.status === 'blocked_no_external_reference' &&
      compiledHybrid.externalValidationBlockers.length >= 2 &&
      compiledHybrid.verification.epistemicClassification.independentlyValidatedAgainstExternalReference.length === 0 &&
      Boolean(compiledHybrid.verification.verificationTierSummary?.internal_math_consistency.total) &&
      compiledHybrid.completenessTable.length === 6 &&
      compiledHybrid.completenessTable.reduce((s, r) => s + r.count, 0) === compiledHybrid.manifest.entries.length &&
      compiledHybrid.endpointAndCreditSummary.astroWay.acquired === true &&
      compiledHybrid.endpointAndCreditSummary.freeAstroApi.acquired === true &&
      compiledHybrid.endpointAndCreditSummary.localModulesComputedCount === 8 &&
      redRes !== null &&
      redRes.valid === true &&
      Object.values(redRes.perPlanet).every((p) => p.rasiPinda + p.grahaPinda === p.shodhyaPinda) &&
      localRedDirect !== null &&
      redNullGuard === null &&
      advNullGuard === null &&
      advAv !== null &&
      advAv.valid === true &&
      Object.keys(advAv.byPlanet).length === 9 &&
      localSripatiDirect !== null &&
      localSripatiDirect.methodologyAudit.compatibleWithIntendedClassicalMethodology === true &&
      // When FreeAstroAPI supplementary accepted Bhava Chalit, compiler keeps FreeAstroAPI Bhava Chalit
      compiledHybrid.layerBMaster.frames.bhavaChalit.source.includes('freeastroapi') &&
      // When supplementary Bhava Chalit is absent, compiler promotes local Sripati fallback without conflating with KP
      compilerFallbackOnly.layerBMaster.frames.bhavaChalit.source.includes('local:sripatiBhavaChalit') &&
      compilerFallbackOnly.layerBMaster.datasetManifest?.entries.find((e) => e.key === 'bhava_chalit')?.canonicalStatus === 'internally_verified' &&
      compilerFallbackOnly.verification.checks.some((c) => c.id === 'bhava_chalit_non_conflation_with_kp' && c.passed) &&
      d9CheckFailed === true &&
      compiledWithExtRef.verification.externalReferenceAudit?.status === 'reconciled' &&
      compiledWithExtRef.verification.externalReferenceAudit?.matchedDomainsCount === 3 &&
      compiledWithExtRef.verification.epistemicClassification.independentlyValidatedAgainstExternalReference.length === 3 &&
      (compiledWithExtRef.verification.verificationTierSummary?.independent_classical_validation.passed ?? 0) === 3,
    `Phase 5 consolidated compiler / verification test failed: hybridFailed=${JSON.stringify(compiledHybrid.verification.checks.filter((c) => !c.passed))}, d9CheckFailed=${d9CheckFailed}, extMatched=${compiledWithExtRef.verification.externalReferenceAudit?.matchedDomainsCount}`
  );

  regressionResults.push({
    id: 'phase5_consolidated_compiler_verification_and_local_modules',
    status: 'PASSED',
    compiledHybridPassedChecks: compiledHybrid.verification.passedCount,
    compiledHybridFailedChecks: compiledHybrid.verification.failedCount,
    localModulesComputed: compiledHybrid.endpointAndCreditSummary.localModulesComputedCount,
    completenessStatesCount: compiledHybrid.completenessTable.length,
    sunShodhyaPinda: redRes?.perPlanet.Sun?.shodhyaPinda,
    fallbackSripatiSource: compilerFallbackOnly.layerBMaster.frames.bhavaChalit.source,
    d9MismatchCaught: d9CheckFailed,
    externalRefReconciledCount: compiledWithExtRef.verification.externalReferenceAudit?.matchedDomainsCount,
  });

  // 3ae. Stage 1 Offline Hardening: Zero-Coercion, includeLocalModules=false, Provisional Avasthas & Aliases
  const compiledNoLocal = compileV2FoundationalChart({
    instant: sampleInstant,
    astroWayRaw: {
      ...prunedAwLayerA,
      calls: awWithoutAvOrBcCalls,
    },
    freeAstroApiSupplementary: null,
    options: {
      targetDateIso: '2026-11-27',
      includeLocalModules: false,
      fallbackToLocalSripatiBhavaChalit: true,
    },
  });

  const offlineEmptyMaster = buildLayerBMasterChartRecord({
    instant: sampleInstant,
    rawLayerA: null,
  });

  const tropCallData = ((prunedAwLayerA.calls.chart_tropical?.rawResponse as Record<string, unknown>)
    ?.data ?? {}) as Record<string, unknown>;
  const tropPlanetsOrig = Array.isArray(tropCallData.planets)
    ? (tropCallData.planets as Array<Record<string, unknown>>)
    : [];
  const shadbalaCallData = ((prunedAwLayerA.calls.shadbala_full?.rawResponse as Record<string, unknown>)
    ?.data ?? {}) as Record<string, unknown>;
  const shadbalaItemsOrig = Array.isArray(shadbalaCallData.items)
    ? (shadbalaCallData.items as Array<Record<string, unknown>>)
    : [];

  const zeroCoercionProbeMaster = buildLayerBMasterChartRecord({
    instant: sampleInstant,
    rawLayerA: {
      ...prunedAwLayerA,
      calls: {
        ...prunedAwLayerA.calls,
        chart_tropical: makeAwCall('chart_tropical', '/chart', 'western', {
          ...tropCallData,
          planets: [
            ...tropPlanetsOrig,
            { name: 'Chiron', longitude: undefined, house: 4 },
            { name: 'Lilith', longitude: null, house: 8 },
          ],
        }),
        shadbala_full: makeAwCall('shadbala_full', '/vedic/shadbala', 'shadbala', {
          items: shadbalaItemsOrig.map((it) =>
            String(it.planetName || '').toLowerCase() === 'sun'
              ? { planetName: 'Sun', totalVirupa: 380, sthana: undefined, dig: null }
              : it
          ),
        }),
      },
    },
  });
  const tropProbePlanets = zeroCoercionProbeMaster.frames.westernTropical.data?.planets ?? [];
  const sbSunProbe = zeroCoercionProbeMaster.shadbalaReconciliation.data?.perPlanet.find(
    (p) => p.planet === 'Sun'
  );

  assert(
    compiledNoLocal.endpointAndCreditSummary.localModulesComputedCount === 0 &&
      Object.values(compiledNoLocal.localModules).every(
        (env) => env.canonicalStatus === 'unavailable' && env.data === null
      ) &&
      compiledNoLocal.layerBMaster.localModules === undefined &&
      compiledNoLocal.layerBMaster.frames.bhavaChalit.canonicalStatus === 'unavailable' &&
      compiledHybrid.localModules.advancedAvasthas.canonicalStatus === 'provisional' &&
      compiledHybrid.manifest.entries.find((e) => e.key === 'advanced_avasthas')?.canonicalStatus ===
        'provisional' &&
      compiledHybrid.verification.checks.every((c) => Boolean(c.verificationTier)) &&
      offlineEmptyMaster.frames.bhavaChalit.source === 'unavailable' &&
      !tropProbePlanets.some((p) => p.name === 'Chiron' || p.name === 'Lilith') &&
      tropProbePlanets.length === tropPlanetsOrig.length &&
      sbSunProbe?.provider !== null &&
      sbSunProbe?.provider?.totalVirupas === 380 &&
      sbSunProbe?.provider?.sthanaBala === null &&
      sbSunProbe?.provider?.digBala === null &&
      sbSunProbe?.provider?.componentSumCheckDelta === null &&
      validateSupplementaryAshtakavarga === evaluateAshtakavargaCompatibility &&
      validateSupplementaryBhavaChalit === evaluateBhavaChalitCompatibility &&
      validateSupplementaryDivisionalChart === evaluateD5DivisionalCompatibility &&
      computeValidatedLocalAshtakavarga === computeLocalAshtakavarga,
    `Stage 1 offline hardening check failed: noLocalCount=${compiledNoLocal.endpointAndCreditSummary.localModulesComputedCount}, offlineBcSource=${offlineEmptyMaster.frames.bhavaChalit.source}, sbSun=${JSON.stringify(sbSunProbe?.provider)}`
  );

  regressionResults.push({
    id: 'stage1_hardening_zero_coercion_and_local_module_isolation',
    status: 'PASSED',
    noLocalModulesComputedCount: compiledNoLocal.endpointAndCreditSummary.localModulesComputedCount,
    offlineEmptyBhavaChalitSource: offlineEmptyMaster.frames.bhavaChalit.source,
    advancedAvasthasStatus: compiledHybrid.localModules.advancedAvasthas.canonicalStatus,
    droppedInvalidTropicalPlanets: 2,
    partialShadbalaSthanaPreservedNull: sbSunProbe?.provider?.sthanaBala === null,
  });

  // 3af. Stage 2 Targeted Corrections:
  //  (a) Numeric Lahiri ayanamsha ("23.66126484739226") vs canonical identifier + divergent numeric rejection
  //  (b) Supplementary Ashtakavarga & Bhava Chalit passing with primary numeric Lahiri + Mean-vs-True Node separation
  //  (c) Vimshottari fractional birth balance (Y+M+D) & 5-level hierarchy (prana) + natal vs reference-date separation
  //  (d) Chris 4 coordinate consistency against stored profile asset (23.25572, 87.85691)
  //  (e) Layer C Input Contract readiness & epistemic trust boundary
  const numericLahiriDeg = Number(sampleInstant.astronomy.lahiriAyanamsaApproxDeg.toFixed(12));
  const awNumericAyKundli = {
    ...(((awWithoutAvOrBcCalls.vedic_kundli?.rawResponse as Record<string, unknown>)?.data ??
      {}) as Record<string, unknown>),
    ayanamsa: 23.66126484739226,
  };
  const awNumericAyLayerA = {
    ...prunedAwLayerA,
    calls: {
      ...awWithoutAvOrBcCalls,
      vedic_kundli: makeAwCall('vedic_kundli', '/vedic/kundli', 'vedic', awNumericAyKundli),
    },
  };
  const numericLahiriSuppCompiled = compileV2FoundationalChart({
    instant: sampleInstant,
    astroWayRaw: awNumericAyLayerA,
    freeAstroApiSupplementary: singleCallRes.call,
    options: { targetDateIso: '2026-11-27' },
  });
  const numericVedicFrame = numericLahiriSuppCompiled.layerBMaster.frames.vedicLahiri.data;
  const numericSuppGate = numericLahiriSuppCompiled.compatibilityGates;

  // Divergent numeric ayanamsha (e.g. Raman ~22.2°) MUST be rejected even if requested 'lahiri'
  const awDivergentAyLayerA = {
    ...prunedAwLayerA,
    calls: {
      ...awWithoutAvOrBcCalls,
      vedic_kundli: makeAwCall('vedic_kundli', '/vedic/kundli', 'vedic', {
        ...awNumericAyKundli,
        ayanamsa: 22.2,
      }),
    },
  };
  const divergentAyCompiled = compileV2FoundationalChart({
    instant: sampleInstant,
    astroWayRaw: awDivergentAyLayerA,
    freeAstroApiSupplementary: singleCallRes.call,
    options: { targetDateIso: '2026-11-27' },
  });

  assert(
    numericVedicFrame?.ayanamshaLabel === 'lahiri' &&
      numericVedicFrame?.ayanamshaValueDegrees === 23.66126484739226 &&
      numericLahiriSuppCompiled.layerBMaster.calculationConventions?.ayanamsa.vedic === 'lahiri' &&
      numericLahiriSuppCompiled.layerBMaster.calculationConventions?.ayanamsa.vedicValueDegrees ===
        23.66126484739226 &&
      numericSuppGate?.ashtakavarga.outcome === 'accepted' &&
      numericSuppGate?.ashtakavarga.recommendedState === 'internally_verified' &&
      numericSuppGate?.bhavaChalit.outcome === 'accepted' &&
      numericSuppGate?.bhavaChalit.recommendedState === 'internally_verified' &&
      Boolean(numericSuppGate?.bhavaChalit.nodeDependentPlacementsAudit) &&
      numericSuppGate?.bhavaChalit.nodeDependentPlacementsAudit?.placements.length === 2 &&
      numericLahiriSuppCompiled.manifest.entries.find((e) => e.key === 'ashtakavarga_bav_sav_prastara')
        ?.canonicalStatus === 'internally_verified' &&
      numericLahiriSuppCompiled.manifest.entries.find((e) => e.key === 'bhava_chalit')
        ?.canonicalStatus === 'internally_verified' &&
      numericLahiriSuppCompiled.manifest.countsByStatus.independently_validated === 0 &&
      divergentAyCompiled.layerBMaster.frames.vedicLahiri.data?.ayanamshaLabel !== 'lahiri' &&
      divergentAyCompiled.compatibilityGates?.ashtakavarga.outcome === 'rejected_incompatible' &&
      divergentAyCompiled.compatibilityGates?.bhavaChalit.outcome === 'rejected_incompatible' &&
      Number.isFinite(numericLahiriDeg),
    `Numeric Lahiri / Supplementary re-verification failed: label=${numericVedicFrame?.ayanamshaLabel}, avGate=${numericSuppGate?.ashtakavarga.outcome}, bcGate=${numericSuppGate?.bhavaChalit.outcome}, divAv=${divergentAyCompiled.compatibilityGates?.ashtakavarga.outcome}`
  );

  // Vimshottari fractional balance (7y 5m 7d -> ~7.4358y) & 5-level prana hierarchy
  const vim5LevelRaw = {
    initial: {
      initialPlanetName: 'Moon',
      balanceYears: 7,
      balanceMonths: 5,
      balanceDays: 7,
    },
    periods: [
      {
        planetName: 'Moon',
        startDate: '1985-12-25',
        endDate: '1993-06-01',
        durationYears: 7.4358,
        subDashas: [
          {
            planetName: 'Mars',
            startDate: '1985-12-25',
            endDate: '1986-07-25',
            durationYears: 0.5833,
            pratyantardashas: [
              {
                planetName: 'Rahu',
                startDate: '1985-12-25',
                endDate: '1986-01-25',
                durationYears: 0.0875,
                sookshmas: [
                  {
                    planetName: 'Jupiter',
                    startDate: '1985-12-25',
                    endDate: '1985-12-30',
                    durationYears: 0.0117,
                    pranas: [
                      {
                        planetName: 'Saturn',
                        startDate: '1985-12-25',
                        endDate: '1985-12-26',
                        durationYears: 0.0019,
                      },
                    ],
                  },
                ],
              },
            ],
          },
        ],
      },
    ],
    current: {
      mahadasha: 'Mercury',
      antardasha: 'Saturn',
    },
  };
  const normVim5 = normalizeAstroWayVimshottari5Level(vim5LevelRaw);
  const bbNorm5 = normVim5?.birth_balance as Record<string, unknown> | undefined;
  const vim5Master = compileV2FoundationalChart({
    instant: sampleInstant,
    astroWayRaw: {
      ...prunedAwLayerA,
      calls: {
        ...awWithoutAvOrBcCalls,
        dashas_vimshottari_prana: makeAwCall(
          'dashas_vimshottari_prana',
          '/vedic/dashas/vimshottari/prana',
          'dasha',
          vim5LevelRaw
        ),
      },
    },
    freeAstroApiSupplementary: singleCallRes.call,
    options: { targetDateIso: '2026-11-27' },
  });
  const vimCheck5 = vim5Master.verification.checks.find(
    (c) => c.id === 'vimshottari_nakshatra_arc_and_5level_sums'
  );
  assert(
    normVim5 !== null &&
      typeof bbNorm5?.remaining_years === 'number' &&
      Math.abs(bbNorm5.remaining_years - 7.4358) < 0.005 &&
      typeof bbNorm5?.elapsed_years === 'number' &&
      Math.abs(bbNorm5.elapsed_years - 2.5642) < 0.005 &&
      normVim5.maxDepthObserved === 5 &&
      Array.isArray(normVim5.levelsObserved) &&
      (normVim5.levelsObserved as string[]).join(',') ===
        'mahadasha,antardasha,pratyantardasha,sookshma,prana' &&
      Boolean((normVim5.natalTimeline as Record<string, unknown>)?.mahadashas) &&
      Boolean((normVim5.referenceDateSnapshot as Record<string, unknown>)?.mahadasha === 'Mercury') &&
      vimCheck5?.passed === true &&
      vimCheck5.observed.includes('maxDepth=5'),
    `Vimshottari 5-level / fractional balance verification failed: norm=${JSON.stringify(bbNorm5)}, check=${JSON.stringify(vimCheck5)}`
  );

  // Chris 4 stored profile coordinates consistency check (23.25572, 87.85691 vs Bardhaman centroid drift)
  const chris4JsonPath = path.resolve(
    process.cwd(),
    'scripts/fixtures/charts/chris-4-birth-chart_8e64429a.json'
  );
  if (fs.existsSync(chris4JsonPath)) {
    const chris4Json = JSON.parse(fs.readFileSync(chris4JsonPath, 'utf8'));
    assert(
      FIXTURES[0].input.latitude === Number(chris4Json?.meta?.location?.latitude) &&
        FIXTURES[0].input.longitude === Number(chris4Json?.meta?.location?.longitude) &&
        FIXTURES[0].input.latitude === 23.25572 &&
        FIXTURES[0].input.longitude === 87.85691,
      `Chris 4 fixture coords (${FIXTURES[0].input.latitude}, ${FIXTURES[0].input.longitude}) diverge from stored profile (${chris4Json?.meta?.location?.latitude}, ${chris4Json?.meta?.location?.longitude}).`
    );
  }

  // Layer C Read-Only Input Contract check
  const layerCInputFull = prepareLayerCAnalyticalInput(full16VargaMaster);
  const layerCInputPartial = prepareLayerCAnalyticalInput(compiledNoLocal);
  const phiReadyFull = assertLayerCPrerequisites(layerCInputFull, 'phi_planetary_health');
  const phiReadyPartial = assertLayerCPrerequisites(layerCInputPartial, 'phi_planetary_health');
  assert(
    layerCInputFull.layerCShell.status === 'deferred_by_scope' &&
      layerCInputFull.natalInvariant.temporalScope === 'natal_invariant' &&
      layerCInputFull.referenceDateTiming?.temporalScope === 'reference_date_dependent' &&
      layerCInputFull.calculationConventions?.ayanamsa.vedic === 'lahiri' &&
      isUsableForLayerC('internally_verified') === true &&
      isBlockedForLayerC('incompatible') === true &&
      isBlockedForLayerC('unavailable') === true &&
      phiReadyFull.ok === true &&
      phiReadyPartial.ok === false &&
      phiReadyPartial.reasons.length > 0,
    `Layer C contract verification failed: phiFull=${JSON.stringify(phiReadyFull)}, phiPartial=${JSON.stringify(phiReadyPartial)}`
  );

  regressionResults.push({
    id: 'stage2_targeted_corrections_and_layer_c_contract',
    status: 'PASSED',
    numericLahiriNormalizedLabel: numericVedicFrame?.ayanamshaLabel,
    numericLahiriPreservedDeg: numericVedicFrame?.ayanamshaValueDegrees,
    supplementaryAshtakavargaOutcome: numericSuppGate?.ashtakavarga.outcome,
    supplementaryBhavaChalitOutcome: numericSuppGate?.bhavaChalit.outcome,
    vimshottariFractionalRemainingYears: bbNorm5?.remaining_years,
    vimshottariMaxDepth: normVim5.maxDepthObserved,
    chris4StoredCoordsVerified: '23.25572, 87.85691',
    layerCPhiReadyOnFullChart: phiReadyFull.ok,
    layerCPhiBlockedOnPartialChart: !phiReadyPartial.ok,
  });

  // 3af. Real AstroWay Payload Shapes: Nested Ishta/Kashta, Plural Bhavabala, Prana Dasha Separation, Nested Western Dignities & Varga Ketu
  const realShapeCheckLayerA: LayerARawProviderRecord = {
    ...mockAwLayerA,
    calls: {
      ...mockAwLayerA.calls,
      shadbala_ishta_kashta: makeAwCall('shadbala_ishta_kashta', '/vedic/shadbala/ishta-kashta', 'shadbala', {
        items: [
          { planetName: 'Sun', parashara: { ishta: 39.39, kashta: 20.61 }, geometric: { ishta: 34.18, kashta: 6.44 } },
          { planetName: 'Moon', parashara: { ishta: 31.2, kashta: 28.8 } },
        ],
      }),
      bhavabala: makeAwCall('bhavabala', '/vedic/bhavabala', 'bhavabala', {
        houses: Array.from({ length: 12 }, (_, idx) => ({
          house: idx + 1,
          totalVirupas: 420 + idx * 5,
          totalRupas: Number(((420 + idx * 5) / 60).toFixed(2)),
          bhavaDigBala: 30,
        })),
      }),
      varga_D9: makeAwCall('varga_D9', '/vedic/varga/D9', 'varga', {
        varga: 'D9',
        ayanamsa: 'lahiri',
        lagna: { signName: 'Leo' },
        planets: [
          { name: 'Sun', signName: 'Gemini', longitude: 249.44 },
          { name: 'true Node', signName: 'Leo', longitude: 14.28 },
        ],
        grahas: [
          { name: 'Sun', signName: 'Gemini', longitude: 249.44 },
          { name: 'Rahu', signName: 'Leo', longitude: 14.28 },
          { name: 'Ketu', signName: 'Aquarius', longitude: 194.28 },
        ],
      }),
      western_essential_dignities: makeAwCall('western_essential_dignities', '/western/essential-dignities', 'hellenistic_traditional', {
        items: [
          { planetName: 'Sun', dignity: { score: 0, peregrine: true, term: 'Saturn', decan: 'Jupiter', rulership: false } },
          { planetName: 'Mercury', dignity: { score: 2, peregrine: false, term: 'Mercury', decan: 'Jupiter', rulership: false } },
          { planetName: 'Saturn', dignity: { score: 5, peregrine: false, rulership: true } },
        ],
      }),
      dashas_vimshottari_prana: {
        ...makeAwCall('dashas_vimshottari_prana', '/vedic/dashas/vimshottari/prana', 'dasha', {
          level: 'prana',
          initial: { initialPlanetName: 'Moon', balanceYears: 7.4358 },
          currentMaha: { planetName: 'Jupiter', startDate: '2020-06-01', endDate: '2036-06-01' },
          currentAntar: { planetName: 'Venus', startDate: '2024-08-01', endDate: '2027-04-01' },
          currentPratyantar: { planetName: 'Moon', startDate: '2026-10-01', endDate: '2026-12-20' },
          currentSookshma: { planetName: 'Rahu', startDate: '2026-11-22', endDate: '2026-11-29' },
          periods: [
            { planetName: 'Saturn', startDate: '2026-11-26', endDate: '2026-11-28', durationYears: 0.0049 },
          ],
        }),
        sanitizedRequest: { latitude: sampleInstant.input.latitude, longitude: sampleInstant.input.longitude, targetDate: '2026-11-27' },
      },
    },
  };
  const realShapeMaster = buildLayerBMasterChartRecord({
    instant: sampleInstant,
    rawLayerA: realShapeCheckLayerA,
  });
  const realShapeK01 = buildAnalyticalEvidenceRepository(prepareLayerCAnalyticalInput(realShapeMaster));
  const realShapeIkSun = realShapeK01.natalEvidence.find(
    (e) => e.subject.id === 'Sun' && e.observation.code === 'ISHTA_KASHTA_PHALA'
  );
  const realShapeWestSun = realShapeK01.natalEvidence.find(
    (e) => e.subject.id === 'Sun' && e.observation.code === 'WESTERN_ESSENTIAL_DIGNITY'
  );
  const realShapeWestMerc = realShapeK01.natalEvidence.find(
    (e) => e.subject.id === 'Mercury' && e.observation.code === 'WESTERN_ESSENTIAL_DIGNITY'
  );
  const realShapeKetuD9 = realShapeK01.natalEvidence.find(
    (e) => e.subject.id === 'Ketu' && e.observation.code === 'VEDIC_VARGA_PLACEMENT' && e.measurements.some((m) => m.metric === 'division' && m.value === 'D9')
  );
  const realShapeMdCount = realShapeK01.natalEvidence.filter((e) => e.observation.code === 'VIMSHOTTARI_NATAL_MAHADASHA').length;
  const realShapeRefDasha = realShapeK01.temporalEvidence.find((e) => e.observation.code === 'REFERENCE_DATE_VIMSHOTTARI_ACTIVE');
  const realShapeRefMaha = realShapeRefDasha?.measurements.find((m) => m.metric === 'mahadasha_lord')?.value;
  const realShapeRefPrana = realShapeRefDasha?.measurements.find((m) => m.metric === 'prana_lord')?.value;

  const nullBhavaLayerA: LayerARawProviderRecord = {
    ...realShapeCheckLayerA,
    calls: {
      ...realShapeCheckLayerA.calls,
      bhavabala: makeAwCall('bhavabala', '/vedic/bhavabala', 'bhavabala', {
        houses: Array.from({ length: 12 }, (_, idx) => ({ house: idx + 1, totalVirupas: null, totalRupas: null })),
      }),
    },
  };
  const nullBhavaMaster = buildLayerBMasterChartRecord({
    instant: sampleInstant,
    rawLayerA: nullBhavaLayerA,
  });
  const nullBhavaVerif = verifyMasterChartRecord(nullBhavaMaster, nullBhavaLayerA);
  const bhavaObsCount = realShapeK01.natalEvidence.filter((e) => e.observation.code === 'BHAVABALA_HOUSE_STRENGTH').length;
  const nullBhavaStatus = nullBhavaMaster.datasetManifest?.entries.find((e) => e.key === 'bhavabala')?.canonicalStatus;
  const nullBhavaVerifPassed = nullBhavaVerif.checks.find((c) => c.id === 'bhavabala_external_verification_status')?.passed;
  assert(
    realShapeIkSun?.measurements.find((m) => m.metric === 'ishta_phala')?.value === 39.39 &&
      bhavaObsCount === 12 &&
      Boolean(realShapeKetuD9) &&
      realShapeWestSun?.measurements.find((m) => m.metric === 'dignity_status')?.value === 'Peregrine' &&
      realShapeWestMerc?.measurements.find((m) => m.metric === 'dignity_status')?.value === 'Term' &&
      realShapeMdCount === 9 &&
      realShapeRefMaha === 'Jupiter' &&
      realShapeRefPrana === 'Saturn' &&
      nullBhavaStatus === 'unavailable' &&
      nullBhavaVerifPassed === false,
    `3af Real AstroWay payload shape regression check failed: ${JSON.stringify({
      ikSun: realShapeIkSun?.measurements.find((m) => m.metric === 'ishta_phala')?.value,
      bhavaObsCount,
      ketuD9: Boolean(realShapeKetuD9),
      westSun: realShapeWestSun?.measurements.find((m) => m.metric === 'dignity_status')?.value,
      westMerc: realShapeWestMerc?.measurements.find((m) => m.metric === 'dignity_status')?.value,
      mdCount: realShapeMdCount,
      refMaha: realShapeRefMaha,
      refPrana: realShapeRefPrana,
      nullBhavaStatus,
      nullBhavaVerifPassed,
    })}`
  );
  regressionResults.push({
    id: 'real_astroway_payload_shapes_regression',
    status: 'PASSED',
    ishtaSunParashara: realShapeIkSun?.measurements.find((m) => m.metric === 'ishta_phala')?.value,
    ketuD9Preserved: Boolean(realShapeKetuD9),
    natalMahadashasDerived: realShapeMdCount,
    refPranaMatched: realShapeRefPrana,
  });

  // 4. Read-Only Existing Profile Defect Audit + Legacy vs V2 Comparison on Local Fixtures
  const profileAudits: unknown[] = [];
  for (const [id, filePath] of [
    ['chris-3-bardhaman', 'scripts/fixtures/charts/chris-3-birth-chart_0f73e755.json'],
    ['chris-4-bardhaman', 'scripts/fixtures/charts/chris-4-birth-chart_8e64429a.json'],
    ['chris-new-kolkata', 'scripts/fixtures/charts/chris-new-birth-chart_c00320ea.json'],
  ]) {
    const abs = path.resolve(process.cwd(), filePath);
    if (fs.existsSync(abs)) {
      const json = JSON.parse(fs.readFileSync(abs, 'utf8'));
      const assessment = assessChartJsonDefects(id, String(json?.meta?.name || id), json);
      profileAudits.push(assessment);
      if (id === 'chris-4-bardhaman') {
        const startedAt = Date.now();
        const cmp = buildLegacyVsV2ComparisonReport({
          profileId: id,
          profileName: String(json?.meta?.name || id),
          legacyChartJson: json,
          instant: sampleInstant,
          layerB: partialMaster,
        });
        const cmpBytes = Buffer.byteLength(JSON.stringify(cmp), 'utf8');
        regressionResults.push({
          id: 'chris_4_legacy_comparison_check',
          status: 'PASSED',
          legacyProviderRecorded: cmp.legacyMeta.providerRecorded,
          legacyAscDeg: cmp.primaryCoordinatesComparison.ascendant.legacyDeg,
          independentRefAscDeg: cmp.primaryCoordinatesComparison.ascendant.independentRefDeg,
          kpSignFlipsCount: cmp.kpCuspsComparison.filter((c) => c.signFlipBetweenLegacyAndRef).length,
          comparisonDurationMs: Date.now() - startedAt,
          comparisonBytes: cmpBytes,
        });
      }
    }
  }

  console.log('\n--- Offline Regression & Read-Only Profile Audits ---');
  console.log(JSON.stringify({ regressionResults, profileAudits }, null, 2));

  // 4b. K01 Analytical Intelligence Kernel — Offline Regression Suite & Chris 4 Repository Generation
  console.log('\n--- K01 Analytical Intelligence Kernel Verification Suite ---');
  const repoFullA = buildAnalyticalEvidenceRepository(layerCInputFull);
  const repoFullB = buildAnalyticalEvidenceRepository(layerCInputFull);
  const allFullA = [...repoFullA.natalEvidence, ...repoFullA.temporalEvidence];
  const allFullB = [...repoFullB.natalEvidence, ...repoFullB.temporalEvidence];

  // (a) Reproducible Identity
  assert(
    allFullA.length > 0 &&
      allFullA.length === allFullB.length &&
      repoFullA.natalEvidence.every(
        (ev, idx) =>
          ev.evidenceId === repoFullB.natalEvidence[idx]?.evidenceId &&
          ev.naturalKey === repoFullB.natalEvidence[idx]?.naturalKey
      ) &&
      repoFullA.temporalEvidence.every(
        (ev, idx) =>
          ev.evidenceId === repoFullB.temporalEvidence[idx]?.evidenceId &&
          ev.naturalKey === repoFullB.temporalEvidence[idx]?.naturalKey
      ),
    'K01 (a) Reproducible Identity failed: evidenceId or naturalKey differed across two deterministic builds.'
  );

  // (b) Exact Duplication & Overlap
  const dupRegistry = new CanonicalEvidenceRegistry();
  const baseDupDraft: CanonicalEvidenceDraft = {
    naturalKeyParts: {
      chartFingerprint: layerCInputFull.inputFingerprint,
      frame: 'vedic_lahiri',
      family: 'positional',
      observationCode: 'TEST_DUP_CHECK',
      subjectType: 'planet',
      subjectId: 'Jupiter',
      ruleCode: 'BPHS_RASHI_PLACEMENT',
      temporalScope: 'natal_invariant',
      referenceDateIso: null,
      qualifier: 'copy_1',
    },
    subject: { type: 'planet', id: 'Jupiter', name: 'Jupiter' },
    family: 'positional',
    observation: {
      code: 'TEST_DUP_CHECK',
      label: 'Jupiter Test Duplicate',
      summary: 'Duplicate observation test',
      classification: 'test_duplicate',
    },
    measurements: [{ metric: 'sign', value: 'Capricorn', unit: null }],
    frame: 'vedic_lahiri',
    methodology: allFullA[0].methodology,
    ruleReference: {
      sourceType: 'classical',
      referenceCode: 'BPHS_RASHI_PLACEMENT',
      citation: 'BPHS Rashi Placement',
    },
    sourceDatasets: [],
    temporalScope: 'natal_invariant',
    referenceDateIso: null,
    verification: allFullA[0].verification,
    sensitivity: allFullA[0].sensitivity,
    versions: allFullA[0].versions,
  };
  const dupItem1 = dupRegistry.register(baseDupDraft);
  const dupItem2 = dupRegistry.register({
    ...baseDupDraft,
    naturalKeyParts: { ...baseDupDraft.naturalKeyParts, qualifier: 'copy_2' },
  });
  const dupGraph = dupRegistry.validateAndBuildLineageGraph();
  const exactDupRel = dupGraph.overlapRelations.find(
    (r) =>
      r.overlapType === 'exact_duplicate' &&
      ((r.evidenceIdA === dupItem1.evidenceId && r.evidenceIdB === dupItem2.evidenceId) ||
        (r.evidenceIdA === dupItem2.evidenceId && r.evidenceIdB === dupItem1.evidenceId))
  );
  const hasPartialOverlap = repoFullA.lineageGraph.overlapRelations.some(
    (r) => r.overlapType === 'partial_mathematical_overlap' && r.collapseRecommended === false
  );
  const hasDistinctSignificance = repoFullA.lineageGraph.overlapRelations.some(
    (r) => r.overlapType === 'distinct_analytical_significance' && r.collapseRecommended === false
  );
  assert(
    Boolean(exactDupRel) &&
      exactDupRel!.collapseRecommended === true &&
      hasPartialOverlap &&
      hasDistinctSignificance,
    `K01 (b) Overlap classification failed: exactDup=${Boolean(exactDupRel)}, partial=${hasPartialOverlap}, distinct=${hasDistinctSignificance}`
  );

  // (c) Circular Lineage Prevention (A -> B -> A must throw CircularLineageError)
  const cycleRegistry = new CanonicalEvidenceRegistry();
  const cycNodeA = cycleRegistry.register({
    ...baseDupDraft,
    naturalKeyParts: { ...baseDupDraft.naturalKeyParts, observationCode: 'CYCLE_NODE_A', qualifier: null },
    observation: { ...baseDupDraft.observation, code: 'CYCLE_NODE_A', label: 'Cycle A' },
  });
  const cycNodeB = cycleRegistry.register({
    ...baseDupDraft,
    naturalKeyParts: { ...baseDupDraft.naturalKeyParts, observationCode: 'CYCLE_NODE_B', qualifier: null },
    observation: { ...baseDupDraft.observation, code: 'CYCLE_NODE_B', label: 'Cycle B' },
    parentEvidenceIds: [cycNodeA.evidenceId],
  });
  let caughtCycleError = false;
  try {
    cycleRegistry.linkParent(cycNodeA.evidenceId, cycNodeB.evidenceId);
  } catch (err) {
    if (err instanceof CircularLineageError) {
      caughtCycleError = true;
    } else {
      throw err;
    }
  }
  assert(caughtCycleError, 'K01 (c) Circular Lineage Prevention failed: CircularLineageError was not thrown on A -> B -> A.');

  // (d) Missing Value / Zero-Coercion Guard
  const repoNoLocal = buildAnalyticalEvidenceRepository(compiledNoLocal);
  const noLocalAll = [...repoNoLocal.natalEvidence, ...repoNoLocal.temporalEvidence];
  const hasUnavailableVimshopaka = noLocalAll.some((e) => e.observation.code === 'VIMSHOPAKA_BALA_SCHEME');
  const blockedVimshopaka = repoNoLocal.rejectedOrBlockedFrames.some(
    (b) => b.datasetKey === 'vimshopaka_bala'
  );
  const repoEmpty = buildAnalyticalEvidenceRepository(offlineEmptyMaster);
  const emptyAll = [...repoEmpty.natalEvidence, ...repoEmpty.temporalEvidence];
  const repoZeroProbe = buildAnalyticalEvidenceRepository(prepareLayerCAnalyticalInput(zeroCoercionProbeMaster));
  const sunShadbalaProbe = repoZeroProbe.natalEvidence.find(
    (e) => e.observation.code === 'SHADBALA_MAJOR_SIX_BALA' && e.subject.id === 'Sun'
  );
  const sunSthanaMetric = sunShadbalaProbe?.measurements.find((m) => m.metric === 'sthana_bala');
  const sunDigMetric = sunShadbalaProbe?.measurements.find((m) => m.metric === 'dig_bala');
  assert(
    !hasUnavailableVimshopaka &&
      blockedVimshopaka &&
      !emptyAll.some(
        (e) =>
          e.observation.code === 'BHAVABALA_HOUSE_STRENGTH' ||
          e.observation.code === 'VIMSHOPAKA_BALA_SCHEME' ||
          e.observation.code === 'SHADBALA_SUBCOMPONENT_BUCKET'
      ) &&
      repoEmpty.rejectedOrBlockedFrames.some((b) => b.datasetKey === 'bhavabala') &&
      repoEmpty.rejectedOrBlockedFrames.some((b) => b.datasetKey === 'shadbala_major_6') &&
      repoEmpty.rejectedOrBlockedFrames.some((b) => b.datasetKey === 'shadbala_subcomponents') &&
      Boolean(sunShadbalaProbe) &&
      sunSthanaMetric?.value === null &&
      sunDigMetric?.value === null,
    `K01 (d) Missing Value / Zero-Coercion Guard failed: hasUnavailableVim=${hasUnavailableVimshopaka}, blockedVim=${blockedVimshopaka}, emptyBlocked=${JSON.stringify(
      repoEmpty.rejectedOrBlockedFrames.map((b) => b.datasetKey)
    )}, sunSb=${Boolean(sunShadbalaProbe)}, sunSthana=${String(sunSthanaMetric?.value)}, sunDig=${String(sunDigMetric?.value)}`
  );

  // (e) Incompatible Frame Rejection (bhavaChalit canonicalStatus = 'incompatible')
  const layerCIncompatChalit = prepareLayerCAnalyticalInput(full16VargaMaster);
  layerCIncompatChalit.natalInvariant.frames.bhavaChalit = {
    ...layerCIncompatChalit.natalInvariant.frames.bhavaChalit,
    canonicalStatus: 'incompatible',
    verificationStatus: 'incompatible',
    limitations: ['Simulated incompatible Chalit ayanamsha mismatch for K01 regression test.'],
  };
  layerCIncompatChalit.datasetManifest = {
    ...layerCIncompatChalit.datasetManifest,
    entries: layerCIncompatChalit.datasetManifest.entries.map((entry) =>
      entry.key === 'bhava_chalit' ? { ...entry, canonicalStatus: 'incompatible' } : entry
    ),
  };
  const repoIncompatChalit = buildAnalyticalEvidenceRepository(layerCIncompatChalit);
  const hasChalitEvidence = repoIncompatChalit.natalEvidence.some(
    (e) => e.frame === 'bhava_chalit'
  );
  const hasBlockedChalitNotice = repoIncompatChalit.rejectedOrBlockedFrames.some(
    (b) => b.frame === 'bhava_chalit' && b.canonicalStatus === 'incompatible'
  );
  const hasKpPlacidusEvidence = repoIncompatChalit.natalEvidence.some(
    (e) => e.frame === 'kp_placidus'
  );
  assert(
    !hasChalitEvidence && hasBlockedChalitNotice && hasKpPlacidusEvidence,
    `K01 (e) Incompatible Frame Rejection failed: hasChalitEvidence=${hasChalitEvidence}, blockedChalit=${hasBlockedChalitNotice}, hasKp=${hasKpPlacidusEvidence}`
  );

  // (f) Provisional Non-Promotion Propagation (D5 calibrated:false, advancedAvasthas, unassigned Shadbala)
  const layerCProvisionalInput = prepareLayerCAnalyticalInput(compiledHybrid);
  if (layerCProvisionalInput.natalInvariant.shadbalaReconciliation?.data) {
    layerCProvisionalInput.natalInvariant.shadbalaReconciliation = {
      ...layerCProvisionalInput.natalInvariant.shadbalaReconciliation,
      canonicalStatus: 'provisional',
      data: {
        ...layerCProvisionalInput.natalInvariant.shadbalaReconciliation.data,
        authoritativeDesignation: 'unassigned_pending_reconciliation',
      },
    };
  }
  const provExt = (layerCProvisionalInput.natalInvariant.providerExtendedDatasets ?? {}) as Record<
    string,
    unknown
  >;
  layerCProvisionalInput.natalInvariant.providerExtendedDatasets = {
    ...provExt,
    supplementaryIntegration: {
      ...((provExt.supplementaryIntegration as Record<string, unknown>) ?? {}),
      provisionalCandidates: {
        ...(((provExt.supplementaryIntegration as Record<string, unknown>)
          ?.provisionalCandidates as Record<string, unknown>) ?? {}),
        d5: {
          calibrated: false,
          placements: [{ name: 'Jupiter', sign: 'Capricorn' }],
        },
      },
    },
  };
  const repoProvisional = buildAnalyticalEvidenceRepository(layerCProvisionalInput);
  const d5ProvItems = repoProvisional.natalEvidence.filter(
    (e) => e.observation.code === 'VEDIC_VARGA_D5_PROVISIONAL'
  );
  const avasthaProvItems = repoProvisional.natalEvidence.filter(
    (e) => e.observation.code === 'VEDIC_ADVANCED_AVASTHAS'
  );
  const shadbalaProvItems = repoProvisional.natalEvidence.filter(
    (e) => e.observation.code === 'SHADBALA_MAJOR_SIX_BALA'
  );
  const allProvItems = [...d5ProvItems, ...avasthaProvItems, ...shadbalaProvItems];
  assert(
    d5ProvItems.length > 0 &&
      avasthaProvItems.length > 0 &&
      shadbalaProvItems.length > 0 &&
      allProvItems.every(
        (e) =>
          e.verification.propagatedTrust === 'provisional' &&
          e.verification.computational === 'provisional' &&
          e.verification.empirical === 'not_validated'
      ),
    `K01 (f) Provisional Non-Promotion failed: d5=${d5ProvItems.length}, avastha=${avasthaProvItems.length}, shadbala=${shadbalaProvItems.length}`
  );

  // (g) Natal vs Reference-Date Separation
  assert(
    repoFullA.natalEvidence.every(
      (e) => e.temporalScope === 'natal_invariant' && e.referenceDateIso === null
    ) &&
      repoFullA.temporalEvidence.every(
        (e) => e.temporalScope === 'reference_date_dependent' && Boolean(e.referenceDateIso)
      ),
    'K01 (g) Natal vs Reference-Date Separation failed.'
  );

  // (h) Planetary State Unevaluated Guard
  const stateValues = Object.values(repoFullA.planetaryStates);
  assert(
    stateValues.length === 10 &&
      stateValues.every(
        (st) =>
          st.dimensions.resilience.status === 'unevaluated' &&
          Boolean(st.dimensions.resilience.unevaluatedReason) &&
          st.dimensions.deliverability.status === 'unevaluated' &&
          Boolean(st.dimensions.deliverability.unevaluatedReason) &&
          st.dimensions.authority.status === 'unevaluated' &&
          Boolean(st.dimensions.authority.unevaluatedReason) &&
          st.dimensions.functionalOrientation.status === 'unevaluated' &&
          Boolean(st.dimensions.functionalOrientation.unevaluatedReason)
      ) &&
      repoFullA.impactContracts.length === 0,
    'K01 (h) Planetary State Unevaluated Guard failed: un-ruled dimensions or impactContracts violated.'
  );

  console.log('K01 Offline Regression Suite: ALL 8 TESTS PASSED (a through h).');

  // Chris 4 Foundational Chart Cache Check (ZERO silent fallback)
  const fixturesDir = path.resolve(process.cwd(), 'scripts', 'fixtures');
  const cliArgsMain = process.argv.slice(2);
  const cliCacheIdx = cliArgsMain.indexOf('--astroway-cache');
  const cliAstroWayCachePath =
    cliCacheIdx >= 0 && cliArgsMain[cliCacheIdx + 1]
      ? path.resolve(process.cwd(), cliArgsMain[cliCacheIdx + 1])
      : null;

  const chris4CandidatePaths = [
    ...(cliAstroWayCachePath ? [cliAstroWayCachePath] : []),
    path.join(fixturesDir, 'chris4-consolidated-foundational-chart.json'),
    path.join(fixturesDir, 'chris4-astroway-cache.json'),
    path.join(outDir, 'chris4-consolidated-foundational-chart.json'),
    path.join(outDir, 'chris4-astroway-cache.json'),
  ];
  let chris4RepoSource: Parameters<typeof buildAnalyticalEvidenceRepository>[0] = compiledHybrid;
  let chris4SourceOrigin = 'offline_compiled_hybrid_fallback';
  let chris4AstroWayCacheStatus: 'ASTROWAY_POPULATED' | '[CHRIS4_ASTROWAY_CACHE_UNAVAILABLE]' =
    '[CHRIS4_ASTROWAY_CACHE_UNAVAILABLE]';
  let chris4AstroWayCacheNote =
    '[CHRIS4_ASTROWAY_CACHE_UNAVAILABLE] Neither durable scripts/fixtures/ nor /tmp/v2-engine-verification/ contained a populated AstroWay + vedicLahiri dataset on disk; running K01/K02 on offline compiledHybrid fixture explicitly (NOT pretending it is the 62-endpoint AstroWay dataset).';

  const inspectCachedChris4Candidate = (
    candidate: Record<string, unknown>,
    filePath: string
  ): {
    validSource: Parameters<typeof buildAnalyticalEvidenceRepository>[0] | null;
    astroWayPopulated: boolean;
    endpointCount: number;
  } => {
    const layerCCand = candidate.layerCInputContract as
      | {
          natalInvariant?: { frames?: { vedicLahiri?: { data?: unknown } } };
          calculationConventions?: unknown;
        }
      | undefined;
    const compiledCand = (candidate.compiledChart ?? candidate.compiledFoundationalChart) as
      | {
          layerBMaster?: { frames?: { vedicLahiri?: { data?: unknown } } };
          endpointAndCreditSummary?: {
            astroWay?: { acquired?: boolean; endpointCount?: number; successfulCalls?: number };
          };
        }
      | undefined;
    const bundleLayerB = candidate.layerB as
      | {
          schemaVersion?: string;
          providerId?: string;
          frames?: { vedicLahiri?: { data?: unknown } };
        }
      | undefined;
    const directCand = candidate as {
      contractVersion?: string;
      schemaVersion?: string;
      providerId?: string;
      natalInvariant?: { frames?: { vedicLahiri?: { data?: unknown } } };
      layerBMaster?: { frames?: { vedicLahiri?: { data?: unknown } } };
      frames?: { vedicLahiri?: { data?: unknown } };
      acquisitionSources?: {
        astroWay?: { acquired?: boolean; callsCount?: number; calls?: Record<string, unknown> } | string;
      };
      endpointAndCreditSummary?: {
        astroWay?: { acquired?: boolean; endpointCount?: number; successfulCalls?: number };
      };
      calls?: Record<string, unknown>;
      layerA?: { providerId?: string; calls?: Record<string, unknown> };
    };

    const callsObj =
      directCand.calls ??
      directCand.layerA?.calls ??
      (typeof directCand.acquisitionSources?.astroWay === 'object'
        ? directCand.acquisitionSources.astroWay?.calls
        : undefined) ??
      {};
    const awCallsCount =
      Object.keys(callsObj).length ||
      Number(
        directCand.endpointAndCreditSummary?.astroWay?.successfulCalls ??
          directCand.endpointAndCreditSummary?.astroWay?.endpointCount ??
          compiledCand?.endpointAndCreditSummary?.astroWay?.successfulCalls ??
          compiledCand?.endpointAndCreditSummary?.astroWay?.endpointCount ??
          (typeof directCand.acquisitionSources?.astroWay === 'object'
            ? directCand.acquisitionSources?.astroWay?.callsCount
            : 0) ??
          0
      );
    const awAcquired =
      Boolean(
        typeof directCand.acquisitionSources?.astroWay === 'object'
          ? directCand.acquisitionSources.astroWay?.acquired
          : typeof directCand.acquisitionSources?.astroWay === 'string' &&
              directCand.acquisitionSources.astroWay !== 'unavailable'
      ) ||
      Boolean(directCand.endpointAndCreditSummary?.astroWay?.acquired) ||
      Boolean(compiledCand?.endpointAndCreditSummary?.astroWay?.acquired) ||
      (directCand.providerId === 'astroway' && awCallsCount >= 10) ||
      (bundleLayerB?.providerId === 'astroway' && awCallsCount >= 10) ||
      awCallsCount >= 10;

    if (layerCCand?.natalInvariant?.frames?.vedicLahiri?.data) {
      return {
        validSource: layerCCand as unknown as Parameters<typeof buildAnalyticalEvidenceRepository>[0],
        astroWayPopulated: awAcquired,
        endpointCount: awCallsCount,
      };
    }
    if (compiledCand?.layerBMaster?.frames?.vedicLahiri?.data) {
      return {
        validSource: compiledCand as unknown as Parameters<typeof buildAnalyticalEvidenceRepository>[0],
        astroWayPopulated: awAcquired,
        endpointCount: awCallsCount,
      };
    }
    if (bundleLayerB?.frames?.vedicLahiri?.data) {
      return {
        validSource: bundleLayerB as unknown as Parameters<typeof buildAnalyticalEvidenceRepository>[0],
        astroWayPopulated: awAcquired,
        endpointCount: awCallsCount,
      };
    }
    if (
      (directCand.contractVersion === 'v2.layer_c_input.1.0' &&
        directCand.natalInvariant?.frames?.vedicLahiri?.data) ||
      (directCand.schemaVersion === 'v2.compiled_foundational_chart.1.0' &&
        directCand.layerBMaster?.frames?.vedicLahiri?.data) ||
      ((directCand.schemaVersion === 'v2.master.1.0' ||
        directCand.schemaVersion === 'v2.master_chart.1.0') &&
        directCand.frames?.vedicLahiri?.data)
    ) {
      return {
        validSource: candidate as unknown as Parameters<typeof buildAnalyticalEvidenceRepository>[0],
        astroWayPopulated: awAcquired,
        endpointCount: awCallsCount,
      };
    }
    if (directCand.providerId === 'astroway' && directCand.calls && Object.keys(directCand.calls).length > 0) {
      const compiledFromRaw = compileV2FoundationalChart({
        instant: resolveCanonicalBirthInstant({ ...FIXTURES[0].input, name: 'Chris 4' }),
        astroWayRaw: candidate as unknown as LayerARawProviderRecord,
        options: { targetDateIso: '2026-11-27', includeLocalModules: true },
      });
      if (compiledFromRaw.layerBMaster.frames.vedicLahiri.data) {
        return {
          validSource: compiledFromRaw,
          astroWayPopulated: awAcquired,
          endpointCount: awCallsCount,
        };
      }
    }
    void filePath;
    return { validSource: null, astroWayPopulated: false, endpointCount: 0 };
  };

  for (const candidatePath of chris4CandidatePaths) {
    if (!fs.existsSync(candidatePath)) continue;
    try {
      const parsed = JSON.parse(fs.readFileSync(candidatePath, 'utf8')) as Record<string, unknown>;
      const inspected = inspectCachedChris4Candidate(parsed, candidatePath);
      if (inspected.validSource) {
        chris4RepoSource = inspected.validSource;
        chris4SourceOrigin = candidatePath;
        if (inspected.astroWayPopulated) {
          chris4AstroWayCacheStatus = 'ASTROWAY_POPULATED';
          chris4AstroWayCacheNote = `Loaded populated AstroWay-consolidated Chris 4 chart from ${candidatePath} (endpoints=${inspected.endpointCount}).`;
        } else {
          chris4AstroWayCacheStatus = '[CHRIS4_ASTROWAY_CACHE_UNAVAILABLE]';
          chris4AstroWayCacheNote = `[CHRIS4_ASTROWAY_CACHE_UNAVAILABLE] Cached file ${candidatePath} lacked populated AstroWay acquisitionSources/endpoints (count=${inspected.endpointCount}).`;
        }
        break;
      }
    } catch {
      // Keep explicit [CHRIS4_ASTROWAY_CACHE_UNAVAILABLE] warning on unreadable cache
    }
  }

  console.log(`\nChris 4 AstroWay Cache Status: ${chris4AstroWayCacheStatus}`);
  console.log(`  ${chris4AstroWayCacheNote}`);

  const chris4Bundle = buildAnalyticalKernelK02Bundle(chris4RepoSource);
  const chris4K01Repo = redactSecretsDeep(chris4Bundle.k01Repository);
  const chris4K02State = redactSecretsDeep(chris4Bundle.k02State);
  const chris4K01OutPath = path.join(outDir, 'chris4-analytical-evidence-repository.json');
  const chris4K01Json = JSON.stringify(chris4K01Repo, null, 2);
  fs.writeFileSync(chris4K01OutPath, chris4K01Json, 'utf8');

  // K01 Completeness & Overlap Audit
  const overlapTypeCounts: Record<string, number> = {
    exact_duplicate: 0,
    partial_mathematical_overlap: 0,
    shared_upstream_dependency: 0,
    distinct_analytical_significance: 0,
  };
  for (const rel of chris4K01Repo.lineageGraph.overlapRelations) {
    overlapTypeCounts[rel.overlapType] = (overlapTypeCounts[rel.overlapType] ?? 0) + 1;
  }
  const chris4RepoBytes = Buffer.byteLength(chris4K01Json, 'utf8');
  console.log('\n--- K01 Completeness & Overlap Audit ---');
  console.log(`Chris 4 K01 Repository Generated (${chris4SourceOrigin}) -> ${chris4K01OutPath}`);
  console.log(`  Chris 4 AstroWay status: ${chris4AstroWayCacheStatus}`);
  console.log(`  Serialized K01 Repo Size: ${(chris4RepoBytes / (1024 * 1024)).toFixed(2)} MB (${chris4RepoBytes} bytes)`);
  console.log('  Evidence Inventory by Family (12 families):');
  for (const fam of EVIDENCE_FAMILIES) {
    console.log(`    - ${fam.padEnd(22, ' ')}: ${chris4K01Repo.familyInventory[fam]}`);
  }
  console.log('  Evidence Inventory by Chart Frame (7 frames):');
  for (const fr of CANONICAL_EVIDENCE_FRAMES) {
    console.log(`    - ${fr.padEnd(22, ' ')}: ${chris4K01Repo.frameInventory[fr]}`);
  }
  console.log(
    `  Totals: natal=${chris4K01Repo.natalEvidence.length}, temporal=${chris4K01Repo.temporalEvidence.length}, blockedFrames=${chris4K01Repo.rejectedOrBlockedFrames.length}, overlaps=${chris4K01Repo.lineageGraph.overlapRelations.length}`
  );
  console.log(`  Overlap Breakdown: ${JSON.stringify(overlapTypeCounts)}`);
  if (chris4K01Repo.rejectedOrBlockedFrames.length > 0) {
    console.log(
      `  Dataset Gaps / Blocked Frames (${chris4K01Repo.rejectedOrBlockedFrames.length}): ${chris4K01Repo.rejectedOrBlockedFrames
        .map((b) => `${b.datasetKey}(${b.canonicalStatus})`)
        .join(', ')}`
    );
  }
  console.log('\n' + formatPlanetEvidenceSummary(chris4K01Repo, 'Jupiter'));

  // 4c. K02 Planetary State Intelligence — Multi-Chart Verification & 16-Test Regression Suite
  console.log('\n--- K02 Multi-Chart Verification & 16-Test Regression Suite ---');
  const k02FullBundleA = buildAnalyticalKernelK02Bundle(layerCInputFull);
  const k02FullBundleB = buildAnalyticalKernelK02Bundle(layerCInputFull);
  const k02Full = k02FullBundleA.k02State;
  const k02Hybrid = buildAnalyticalKernelK02Bundle(compiledHybrid).k02State;
  const k02IncompatChalit = evaluateK02FromRepository(repoIncompatChalit);
  const k02ProvDefault = evaluateK02FromRepository(repoProvisional);
  const k02ProvStrict = evaluateK02FromRepository(repoProvisional, { strictNonProvisional: true });
  const k02Empty = evaluateK02FromRepository(repoEmpty);
  const k02ZeroProbe = evaluateK02FromRepository(repoZeroProbe);

  const k02TestsPassed: string[] = [];

  // Test 1: Unregistered Rule Block
  let caughtUnregRule = false;
  try {
    assertRegisteredRule('K02_UNREGISTERED_SYNTHETIC_RULE');
  } catch (err) {
    if (err instanceof UnregisteredRuleError) {
      caughtUnregRule = true;
    } else {
      throw err;
    }
  }
  assert(caughtUnregRule, 'K02 Test 1 (Unregistered Rule Block) failed: expected UnregisteredRuleError.');
  k02TestsPassed.push('1_unregistered_rule_block');

  // Test 2: Registry Snapshot Completeness
  const registrySnapshot = exportRuleRegistrySnapshot();
  const registeredRuleIds = new Set(registrySnapshot.rules.map((r) => r.ruleId));
  const allExecRulesKnown = k02Full.ruleExecutionSummary.records.every((r) =>
    registeredRuleIds.has(r.ruleId)
  );
  const allImpactRulesKnown = k02Full.impactContracts.every((imp) => {
    const ruleCond = imp.applicabilityConditions.find((c) => c.startsWith('rule:'));
    const ruleId = ruleCond ? ruleCond.slice(5).split('@')[0] : '';
    const magRefOk =
      imp.magnitude.kind !== 'justified_rule_value' ||
      registeredRuleIds.has(imp.magnitude.ruleReference.split('@')[0]);
    return registeredRuleIds.has(ruleId) && magRefOk;
  });
  assert(
    registrySnapshot.totalRules >= 19 &&
      k02Full.ruleRegistrySnapshot.totalRules === registrySnapshot.totalRules &&
      allExecRulesKnown &&
      allImpactRulesKnown,
    'K02 Test 2 (Registry Snapshot Completeness) failed.'
  );
  k02TestsPassed.push('2_registry_snapshot_completeness');

  // Test 3: Rule Outcome States Coverage (all 6 deterministic statuses)
  const observedStatuses = new Set([
    ...k02Full.ruleExecutionSummary.records.map((r) => r.status),
    ...k02Empty.ruleExecutionSummary.records.map((r) => r.status),
    ...k02IncompatChalit.ruleExecutionSummary.records.map((r) => r.status),
    ...k02ProvStrict.ruleExecutionSummary.records.map((r) => r.status),
  ]);
  for (const expectedStatus of [
    'applied',
    'partially_applied',
    'not_applicable',
    'blocked_missing_inputs',
    'blocked_incompatible_frame',
    'excluded_by_provisional_gate',
  ] as const) {
    assert(
      observedStatuses.has(expectedStatus),
      `K02 Test 3 (Rule Outcome States Coverage) failed: missing "${expectedStatus}" across test suite.`
    );
  }
  k02TestsPassed.push('3_rule_outcome_states_coverage');

  // Test 4: Shadbala Minimum Rupa Boundary (7 classical vs Rahu/Ketu/Ascendant)
  for (const planet of PHI_READY_PLANETS) {
    const proj = k02Full.phiReadyProjection.classicalPlanets[planet];
    const sbExec = k02Full.subjectStates[planet].ruleExecutions.find(
      (r) => r.ruleId === 'K02_CAPACITY_SHADBALA_RUPA_RATIO'
    );
    assert(
      proj.shadbalaRupaRatio.bphsMinRupas === BPHS_SHADBALA_MIN_RUPAS[planet] &&
        Boolean(sbExec) &&
        sbExec!.status !== 'not_applicable',
      `K02 Test 4 failed on classical planet ${planet}.`
    );
  }
  for (const nonClassical of ['Rahu', 'Ketu', 'Ascendant'] as const) {
    const sbExec = k02Full.subjectStates[nonClassical].ruleExecutions.find(
      (r) => r.ruleId === 'K02_CAPACITY_SHADBALA_RUPA_RATIO'
    );
    assert(
      sbExec?.status === 'not_applicable' &&
        k02Full.subjectStates[nonClassical].dimensions.capacity.signals.every(
          (s) => s.signalKey !== 'shadbala_bphs_rupa_ratio'
        ),
      `K02 Test 4 failed: fabricated Shadbala found or not_applicable missing on ${nonClassical}.`
    );
  }
  k02TestsPassed.push('4_shadbala_min_rupa_boundary');

  // Test 5: Combustion (Asta) Applicability Boundary
  for (const nonCombustible of ['Sun', 'Rahu', 'Ketu', 'Ascendant'] as const) {
    const astaExec = k02Full.subjectStates[nonCombustible].ruleExecutions.find(
      (r) => r.ruleId === 'K02_VULNERABILITY_COMBUSTION_ASTA'
    );
    assert(
      astaExec?.status === 'not_applicable',
      `K02 Test 5 failed: combustion must be not_applicable on ${nonCombustible}.`
    );
  }
  for (const combustible of ['Moon', 'Mars', 'Mercury', 'Jupiter', 'Venus', 'Saturn'] as const) {
    const astaExec = k02Full.subjectStates[combustible].ruleExecutions.find(
      (r) => r.ruleId === 'K02_VULNERABILITY_COMBUSTION_ASTA'
    );
    assert(
      astaExec?.status === 'applied' || astaExec?.status === 'partially_applied',
      `K02 Test 5 failed: expected combustion evaluation on ${combustible}, got ${astaExec?.status}.`
    );
  }
  k02TestsPassed.push('5_combustion_applicability_boundary');

  // Test 6: Planetary War (Graha Yuddha) Applicability Boundary
  for (const excluded of ['Sun', 'Moon', 'Rahu', 'Ketu', 'Ascendant'] as const) {
    const warExec = k02Full.subjectStates[excluded].ruleExecutions.find(
      (r) => r.ruleId === 'K02_VULNERABILITY_GRAHA_YUDDHA'
    );
    assert(
      warExec?.status === 'not_applicable',
      `K02 Test 6 failed: Graha Yuddha must be not_applicable on ${excluded}.`
    );
  }
  for (const tara of ['Mars', 'Mercury', 'Jupiter', 'Venus', 'Saturn'] as const) {
    const warExec = k02Full.subjectStates[tara].ruleExecutions.find(
      (r) => r.ruleId === 'K02_VULNERABILITY_GRAHA_YUDDHA'
    );
    assert(
      warExec?.status === 'applied' || warExec?.status === 'partially_applied',
      `K02 Test 6 failed: expected Graha Yuddha evaluation on ${tara}, got ${warExec?.status}.`
    );
  }
  k02TestsPassed.push('6_graha_yuddha_applicability_boundary');

  // Test 7: Retrogression & Conjunction Non-Universal Scoring
  for (const subj of PLANETARY_STATE_SUBJECTS) {
    const stabExec = k02Full.subjectStates[subj].ruleExecutions.find(
      (r) => r.ruleId === 'K02_STABILITY_MOTION_AND_RETROGRESSION'
    );
    const stabSig = k02Full.subjectStates[subj].dimensions.stability.signals.find(
      (s) => s.signalKey === 'kinematic_motion_state'
    );
    if (stabSig) {
      assert(
        stabSig.normalizedValue === null && stabExec?.numericalResult === null,
        `K02 Test 7 failed: scalar bonus/penalty emitted on ${subj} retrogression/motion.`
      );
    }
    for (const imp of k02Full.impactContracts.filter(
      (i) => i.analyticalTarget.id === subj && i.affectedDimension === 'stability'
    )) {
      assert(
        imp.magnitude.kind === 'unassigned_no_arbitrary_weight',
        `K02 Test 7 failed: arbitrary numerical weight attached to stability impact on ${subj}.`
      );
    }
  }
  k02TestsPassed.push('7_retrogression_conjunction_non_universal_scoring');

  // Test 8: D1 vs D9 Contradiction Preservation (No Auto-Cancellation)
  const d1D9DivergenceInput = JSON.parse(JSON.stringify(layerCInputFull)) as ReturnType<
    typeof prepareLayerCAnalyticalInput
  >;
  const vedicTest8 = d1D9DivergenceInput.natalInvariant.frames.vedicLahiri
    .data as unknown as Record<string, unknown>;
  const planetsTest8 = (vedicTest8.planets as Array<Record<string, unknown>>) ?? [];
  vedicTest8.planets = planetsTest8.map((p) =>
    String(p.name || p.planet || '').toLowerCase() === 'jupiter'
      ? { ...p, sign: 'Capricorn', dignity: 'Debilitated', house: 3 }
      : p
  );
  const vargasTest8 = (vedicTest8.vargas as Record<string, unknown>) ?? {};
  const chartsByDivTest8 = (vargasTest8.chartsByDivision as Record<string, unknown>) ?? {};
  chartsByDivTest8.D9 = {
    division: 'D9',
    ascendantSign: 'Scorpio',
    planets: [{ name: 'Jupiter', sign: 'Cancer', house: 9, dignity: 'Exalted' }],
  };
  vargasTest8.chartsByDivision = chartsByDivTest8;
  vedicTest8.vargas = vargasTest8;
  const k02D1D9Divergence = buildAnalyticalKernelK02Bundle(d1D9DivergenceInput).k02State;
  const jupD1D9Conflict = k02D1D9Divergence.subjectStates.Jupiter.overlays.conflict.conflicts.find(
    (c) => c.conflictType === 'd1_d9_dignity_divergence'
  );
  assert(
    Boolean(jupD1D9Conflict) &&
      jupD1D9Conflict!.resolutionStatus === 'unresolved_preserved_for_k05_k07' &&
      k02D1D9Divergence.subjectStates.Jupiter.dimensions.resilience.status !== 'evaluated',
    `K02 Test 8 (D1 vs D9 Contradiction Preservation) failed: conflict=${JSON.stringify(jupD1D9Conflict)}`
  );
  k02TestsPassed.push('8_d1_d9_contradiction_preservation');

  // Test 9: Bhava Chalit Shift & Sandhi Boundary Detection
  const chalitSandhiInput = JSON.parse(
    JSON.stringify(prepareLayerCAnalyticalInput(compiledHybrid))
  ) as ReturnType<typeof prepareLayerCAnalyticalInput>;
  const vedicTest9 = chalitSandhiInput.natalInvariant.frames.vedicLahiri
    .data as unknown as Record<string, unknown>;
  vedicTest9.planets = ((vedicTest9.planets as Array<Record<string, unknown>>) ?? []).map((p) =>
    String(p.name || p.planet || '').toLowerCase() === 'mars'
      ? {
          ...p,
          sign: 'Scorpio',
          house: 1,
          degree_in_sign: 0.45,
          longitude: 210.45,
          absolute_degree: 210.45,
        }
      : p
  );
  const chalitData9 = (chalitSandhiInput.natalInvariant.frames.bhavaChalit
    .data ?? {}) as unknown as Record<string, unknown>;
  if (Array.isArray(chalitData9.planets)) {
    chalitData9.planets = (chalitData9.planets as Array<Record<string, unknown>>).map((p) =>
      String(p.name || p.planet || '').toLowerCase() === 'mars'
        ? { ...p, rashi_house: 1, chalit_house: 12, house: 12, shifted: true }
        : p
    );
  }
  const k02ChalitSandhi = buildAnalyticalKernelK02Bundle(chalitSandhiInput).k02State;
  const marsConflicts9 = k02ChalitSandhi.subjectStates.Mars.overlays.conflict.conflicts;
  const marsModifiers9 = k02ChalitSandhi.subjectStates.Mars.overlays.modification.modifiers;
  assert(
    marsConflicts9.some((c) => c.conflictType === 'frame_house_divergence') &&
      marsModifiers9.some((m) => m.modifierType === 'chalit_shift') &&
      marsModifiers9.some((m) => m.modifierType === 'sandhi_boundary') &&
      k02ChalitSandhi.subjectStates.Mars.overlays.reliability.sandhiOrBoundaryRisk === true,
    `K02 Test 9 (Bhava Chalit Shift & Sandhi) failed: conflicts=${JSON.stringify(
      marsConflicts9.map((c) => c.conflictType)
    )}, mods=${JSON.stringify(marsModifiers9.map((m) => m.modifierType))}`
  );
  k02TestsPassed.push('9_bhava_chalit_shift_and_sandhi_detection');

  // Test 10: Incompatible Bhava Chalit Rejection
  const incompatChalitExecs = k02IncompatChalit.ruleExecutionSummary.records.filter(
    (r) => r.status === 'blocked_incompatible_frame' && r.missingInputs.includes('bhava_chalit')
  );
  assert(
    incompatChalitExecs.length === PLANETARY_STATE_SUBJECTS.length &&
      PHI_READY_PLANETS.every(
        (p) =>
          k02IncompatChalit.phiReadyProjection.classicalPlanets[p].crossFramePresence
            .bhavaChalitHouse === null &&
          k02IncompatChalit.phiReadyProjection.classicalPlanets[p].crossFramePresence.kpHouse !==
            null
      ),
    `K02 Test 10 (Incompatible Bhava Chalit Rejection) failed: blockedCount=${incompatChalitExecs.length}`
  );
  k02TestsPassed.push('10_incompatible_bhava_chalit_rejection');

  // Test 11: Provisional Non-Promotion & Strict Gate
  const jupProvDefault = k02ProvDefault.subjectStates.Jupiter;
  const jupProvStrict = k02ProvStrict.subjectStates.Jupiter;
  assert(
    jupProvDefault.overlays.reliability.confidenceCeiling === 'capped_provisional' &&
      jupProvDefault.overlays.reliability.overallTrust !== 'usable' &&
      jupProvDefault.ruleExecutions.some((r) => r.status === 'partially_applied') &&
      k02ProvStrict.ruleExecutionSummary.countsByStatus.excluded_by_provisional_gate > 0 &&
      jupProvStrict.ruleExecutions.some(
        (r) =>
          r.ruleId === 'K02_CAPACITY_SHADBALA_RUPA_RATIO' &&
          r.status === 'excluded_by_provisional_gate'
      ),
    `K02 Test 11 (Provisional Non-Promotion & Strict Gate) failed: ceiling=${jupProvDefault.overlays.reliability.confidenceCeiling}, strictGated=${k02ProvStrict.ruleExecutionSummary.countsByStatus.excluded_by_provisional_gate}`
  );
  k02TestsPassed.push('11_provisional_non_promotion_and_strict_gate');

  // Test 12: Zero-Coercion Guard (Missing Bhavabala / Vimshopaka / Shadbala subcomponents)
  const sunEmptyCapacity = k02Empty.subjectStates.Sun.ruleExecutions.filter(
    (r) => r.targetDimension === 'capacity' && r.status === 'blocked_missing_inputs'
  );
  const sunZeroProbeSb = k02ZeroProbe.subjectStates.Sun.dimensions.capacity.signals.find(
    (s) => s.signalKey === 'shadbala_bphs_rupa_ratio'
  );
  const sunZeroProbeSt = k02ZeroProbe.subjectStates.Sun.dimensions.capacity.directObservations.find(
    (o) => o.key === 'shadbala_sthana_bala'
  );
  assert(
    sunEmptyCapacity.length === 4 &&
      sunEmptyCapacity.every((r) => r.missingInputs.length > 0 && r.numericalResult === null) &&
      Boolean(sunZeroProbeSb) &&
      sunZeroProbeSt === undefined,
    `K02 Test 12 (Zero-Coercion Guard) failed: emptyCap=${sunEmptyCapacity.length}, zeroSt=${String(sunZeroProbeSt?.value)}`
  );
  k02TestsPassed.push('12_zero_coercion_guard');

  // Test 13: Evidence Impact Anti-Double-Counting
  const sunPhi = k02Full.phiReadyProjection.classicalPlanets.Sun;
  const sunImpacts = k02Full.impactContracts.filter((i) => i.analyticalTarget.id === 'Sun');
  assert(
    sunPhi.partialOverlapGroups.length >= 1 &&
      sunPhi.partialOverlapGroups.every(
        (g) =>
          Boolean(g.primaryEvidenceId) &&
          g.secondaryEvidenceIds.length >= 1 &&
          g.secondaryEvidenceIds.every((sid) => !sunPhi.deduplicatedEvidenceIds.includes(sid))
      ) &&
      sunPhi.preservedDistinctLensIds.length > 0 &&
      sunImpacts.some((i) => i.overlapMetadata.overlapGroupId !== null) &&
      k02Full.impactContracts.every(
        (i) => i.residualImpact.status === 'unevaluated_pending_k05_k07'
      ) &&
      new Set(k02Full.impactContracts.map((i) => i.impactId)).size ===
        k02Full.impactContracts.length &&
      new Set(chris4K02State.impactContracts.map((i) => i.impactId)).size ===
        chris4K02State.impactContracts.length,
    `K02 Test 13 (Anti-Double-Counting) failed: partialGroups=${sunPhi.partialOverlapGroups.length}, distinct=${sunPhi.preservedDistinctLensIds.length}`
  );
  k02TestsPassed.push('13_evidence_impact_anti_double_counting');

  // Test 14: Downstream Scope Guard (P05 authority, P09 functionalOrientation, P10 deliverability)
  for (const subj of PLANETARY_STATE_SUBJECTS) {
    const dims = k02Full.subjectStates[subj].dimensions;
    assert(
      dims.authority.status === 'deferred_to_downstream' &&
        dims.authority.deferredCapability === 'K03' &&
        dims.authority.signals.length === 0 &&
        dims.functionalOrientation.status === 'deferred_to_downstream' &&
        dims.functionalOrientation.deferredCapability === 'K03' &&
        dims.functionalOrientation.signals.length === 0 &&
        dims.deliverability.status === 'deferred_to_downstream' &&
        dims.deliverability.deferredCapability === 'K08' &&
        dims.deliverability.signals.length === 0,
      `K02 Test 14 (Downstream Scope Guard) failed on ${subj}.`
    );
  }
  k02TestsPassed.push('14_downstream_scope_guard');

  // Test 15: PHI-Ready Exclusion Boundaries + Separate Nodal/Ascendant Profiles
  const fullTemporalIds = new Set(k02FullBundleA.k01Repository.temporalEvidence.map((e) => e.evidenceId));
  const fullNatalById = new Map(
    k02FullBundleA.k01Repository.natalEvidence.map((e) => [e.evidenceId, e])
  );
  assert(
    k02Full.phiReadyProjections.length === 7 &&
      k02Full.phiReadyProjection.excludedSubjects.join(',') === 'Rahu,Ketu,Ascendant' &&
      k02Full.phiReadyProjections.every(
        (p) =>
          (PHI_READY_PLANETS as readonly string[]).includes(p.planet) &&
          p.excludedBoundaries.excludedK03StructuralAuthority === true &&
          p.excludedBoundaries.excludedDomainImportance === true &&
          p.excludedBoundaries.excludedTemporalDashaGochar === true &&
          p.excludedBoundaries.excludedHistoricalOutcomes === true &&
          p.excludedBoundaries.excludedHouseOwnershipNoise === true &&
          p.deduplicatedEvidenceIds.every((id) => {
            if (fullTemporalIds.has(id)) return false;
            const ev = fullNatalById.get(id);
            return Boolean(
              ev &&
                ev.observation.code !== 'VEDIC_D1_HOUSE_LORD_PLACEMENT' &&
                ev.observation.code !== 'KP_FOUR_LEVEL_SIGNIFICATORS' &&
                ev.observation.code !== 'JAIMINI_CHARA_KARAKA'
            );
          })
      ) &&
      k02Full.nodalConditionProfiles.Rahu.shadbalaStatus === 'not_applicable_lunar_node' &&
      k02Full.nodalConditionProfiles.Ketu.shadbalaStatus === 'not_applicable_lunar_node' &&
      k02Full.ascendantConditionProfile.shadbalaStatus === 'not_applicable_ascendant',
    'K02 Test 15 (PHI Exclusion Boundaries & Nodal/Ascendant Separation) failed.'
  );
  k02TestsPassed.push('15_phi_exclusion_and_nodal_ascendant_profiles');

  // Test 16: Deterministic Reproducibility (excluding generatedAtUtc timestamp)
  const stripTimestamps = (res: AnalyticalKernelK02StateResult) => ({
    ...res,
    generatedAtUtc: 'FIXED',
  });
  assert(
    JSON.stringify(stripTimestamps(k02FullBundleA.k02State)) ===
      JSON.stringify(stripTimestamps(k02FullBundleB.k02State)),
    'K02 Test 16 (Deterministic Reproducibility) failed: two consecutive K02 evaluations differed.'
  );
  k02TestsPassed.push('16_deterministic_reproducibility');

  console.log(`K02 Offline Regression Suite: ALL ${k02TestsPassed.length}/16 TESTS PASSED.`);
  console.log('Multi-Chart K02 Execution Counts:');
  console.log(
    `  - full16VargaMaster: total=${k02Full.ruleExecutionSummary.totalEvaluations}, counts=${JSON.stringify(
      k02Full.ruleExecutionSummary.countsByStatus
    )}, impacts=${k02Full.impactContracts.length}`
  );
  console.log(
    `  - compiledHybrid   : total=${k02Hybrid.ruleExecutionSummary.totalEvaluations}, counts=${JSON.stringify(
      k02Hybrid.ruleExecutionSummary.countsByStatus
    )}, impacts=${k02Hybrid.impactContracts.length}`
  );
  console.log(
    `  - chris4 (${chris4SourceOrigin}): total=${chris4K02State.ruleExecutionSummary.totalEvaluations}, counts=${JSON.stringify(
      chris4K02State.ruleExecutionSummary.countsByStatus
    )}, impacts=${chris4K02State.impactContracts.length}`
  );

  // Write sanitized K02 & Registry artifacts
  const k02RegistryOutPath = path.join(outDir, 'chris4-analytical-rule-registry.json');
  const k02StateOutPath = path.join(outDir, 'chris4-k02-planetary-state-intelligence.json');
  fs.writeFileSync(
    k02RegistryOutPath,
    JSON.stringify(redactSecretsDeep(exportRuleRegistrySnapshot()), null, 2),
    'utf8'
  );
  fs.writeFileSync(k02StateOutPath, JSON.stringify(chris4K02State, null, 2), 'utf8');
  console.log(`K02 Registry Artifact -> ${k02RegistryOutPath}`);
  console.log(`K02 State Artifact    -> ${k02StateOutPath}`);

  console.log('\n' + formatPlanetK02StateSummary(chris4K02State, 'Jupiter'));

  // 4d. K03 Contextual Evidence Authority Intelligence — Deterministic Verification Suite
  console.log('\n--- K03 Contextual Evidence Authority Intelligence Verification Suite ---');
  const k01FullJsonBefore = JSON.stringify(k02FullBundleA.k01Repository);
  const k02FullJsonBefore = JSON.stringify(k02Full);
  const k03FullA = evaluateK03ContextualAuthority(k02FullBundleA.k01Repository, k02Full);
  const k03FullB = evaluateK03ContextualAuthority(k02FullBundleA.k01Repository, k02Full);
  const k03Chris4 = evaluateK03ContextualAuthority(chris4Bundle.k01Repository, chris4Bundle.k02State);
  const k03ProvDefault = evaluateK03ContextualAuthority(repoProvisional, k02ProvDefault);
  const k03ProvStrict = evaluateK03ContextualAuthority(repoProvisional, k02ProvStrict, {
    strictNonProvisional: true,
  });
  const k03IncompatChalit = evaluateK03ContextualAuthority(repoIncompatChalit, k02IncompatChalit);
  const k03Empty = evaluateK03ContextualAuthority(repoEmpty, k02Empty);

  const k03TestsPassed: string[] = [];

  // K03 Test 1: Non-mutation of K01/K02 + Determinism
  assert(
    JSON.stringify(k02FullBundleA.k01Repository) === k01FullJsonBefore &&
      JSON.stringify(k02Full) === k02FullJsonBefore,
    'K03 Test 1 failed: K03 mutated K01 repository or K02 state.'
  );
  const stripK03Ts = (res: AnalyticalKernelK03AuthorityResult) => ({
    ...res,
    generatedAtUtc: 'FIXED',
  });
  assert(
    JSON.stringify(stripK03Ts(k03FullA)) === JSON.stringify(stripK03Ts(k03FullB)),
    'K03 Test 1 failed: K03 output is non-deterministic across consecutive runs.'
  );
  k03TestsPassed.push('1_non_mutation_and_determinism');

  // K03 Test 2: All 10 objectives + Same evidenceId receives multiple distinct CEARs across objectives
  for (const objId of ANALYTICAL_OBJECTIVE_IDS) {
    assert(
      Boolean(k03FullA.classificationsByObjective[objId]),
      `K03 Test 2 failed: missing objective summary for ${objId}.`
    );
  }
  const cearsByEvidence = new Map<string, typeof k03FullA.cearRecords>();
  for (const cear of k03FullA.cearRecords) {
    const arr = cearsByEvidence.get(cear.evidenceId) ?? [];
    arr.push(cear);
    cearsByEvidence.set(cear.evidenceId, arr);
  }
  const multiObjHouseLord = Array.from(cearsByEvidence.values()).find(
    (arr) =>
      arr.some((c) => c.objectiveId === 'house_governance' && c.authorityClassification === 'AC2') &&
      arr.some((c) => c.objectiveId === 'planetary_health_evidence' && c.authorityClassification === 'AC6')
  );
  const multiObjD1Dignity = Array.from(cearsByEvidence.values()).find(
    (arr) =>
      arr.some(
        (c) =>
          c.objectiveId === 'planetary_dignity_and_positional_condition' &&
          c.authorityClassification === 'AC1'
      ) &&
      arr.some((c) => c.objectiveId === 'planetary_health_evidence' && c.authorityClassification === 'AC2')
  );
  assert(
    Boolean(multiObjHouseLord) && Boolean(multiObjD1Dignity),
    'K03 Test 2 failed: expected same evidenceId to receive distinct CEAR classifications across different objectives.'
  );
  k03TestsPassed.push('2_same_evidence_multiple_distinct_cears');

  // K03 Test 3: Methodological separation without fixed global hierarchy + Layer 1 immutability
  const kpCusp1InGov = k03FullA.cearRecords.find(
    (c) =>
      c.objectiveId === 'house_governance' &&
      c.applicableChartFrame === 'kp_placidus' &&
      c.subject.id === 'KP_Cusp_1' &&
      c.authorityClassification === 'AC2'
  );
  const kpCusp1InVarga = k03FullA.cearRecords.find(
    (c) =>
      c.objectiveId === 'divisional_condition' &&
      c.applicableChartFrame === 'kp_placidus' &&
      c.subject.id === 'KP_Cusp_1' &&
      c.authorityClassification === 'AC6'
  );
  const westIsolated = k03FullA.cearRecords.some(
    (c) =>
      c.applicableChartFrame === 'western_tropical' &&
      c.applicableMethodology === 'western_tropical' &&
      c.authorityClassification === 'AC2'
  );
  let layer1TamperRejected = false;
  try {
    evaluateK03ContextualAuthority(k02FullBundleA.k01Repository, k02Full, {
      universalIntegrityPolicy: {
        ...DEFAULT_UNIVERSAL_INTEGRITY_POLICY,
        forbidProvisionalDecisivePromotion: false as unknown as true,
      },
    });
  } catch {
    layer1TamperRejected = true;
  }
  assert(
    Boolean(kpCusp1InGov) &&
      Boolean(kpCusp1InVarga) &&
      westIsolated &&
      k03FullA.policyConfiguration.methodologicalAuthority.forbidFixedGlobalCrossSystemHierarchy ===
        true &&
      layer1TamperRejected,
    'K03 Test 3 (Methodological Separation & Layer 1 Non-Override) failed.'
  );
  k03TestsPassed.push('3_methodological_separation_no_global_hierarchy');

  // K03 Test 4: UnregisteredRuleError rejection on R04
  let r04RejectedDirect = false;
  try {
    assertRegisteredR04Rule('R04_UNREGISTERED_SYNTHETIC_RULE');
  } catch (err) {
    if (err instanceof UnregisteredRuleError) r04RejectedDirect = true;
    else throw err;
  }
  let r04RejectedEngineHook = false;
  try {
    evaluateK03ContextualAuthority(k02FullBundleA.k01Repository, k02Full, {
      verifyRegisteredRuleIds: ['R04_UNKNOWN_ENGINE_HOOK'],
    });
  } catch (err) {
    if (err instanceof UnregisteredRuleError) r04RejectedEngineHook = true;
    else throw err;
  }
  const registeredR04Ids = new Set(k03FullA.r04RegistrySnapshot.rules.map((r) => r.ruleId));
  const allCearRulesValid = k03FullA.cearRecords.every((c) =>
    c.applicableRuleReferences.every((ref) => registeredR04Ids.has(ref.ruleId))
  );
  assert(
    r04RejectedDirect && r04RejectedEngineHook && allCearRulesValid,
    'K03 Test 4 (UnregisteredRuleError R04 Rejection) failed.'
  );
  k03TestsPassed.push('4_r04_unregistered_rule_rejection');

  // K03 Test 5: Shadbala / Bhavabala / D5 / Advanced Avasthas provisional restriction (never AC1, AC6 under strict)
  const provisionalObsCodes = new Set([
    'SHADBALA_MAJOR_SIX_BALA',
    'SHADBALA_SUBCOMPONENT_BUCKET',
    'BHAVABALA_HOUSE_STRENGTH',
    'VEDIC_VARGA_D5_PROVISIONAL',
    'VEDIC_ADVANCED_AVASTHAS',
  ]);
  const natalByIdFull = new Map(
    k02FullBundleA.k01Repository.natalEvidence.map((e) => [e.evidenceId, e])
  );
  const provCearsFull = k03FullA.cearRecords.filter((c) => {
    const ev = natalByIdFull.get(c.evidenceId);
    return (
      ev &&
      (provisionalObsCodes.has(ev.observation.code) ||
        ev.verification.propagatedTrust === 'provisional')
    );
  });
  const provByIdRepoProv = new Map(
    repoProvisional.natalEvidence.map((e) => [e.evidenceId, e])
  );
  const defaultProvCears = k03ProvDefault.cearRecords.filter((c) => {
    const ev = provByIdRepoProv.get(c.evidenceId);
    return (
      ev &&
      (provisionalObsCodes.has(ev.observation.code) ||
        ev.verification.propagatedTrust === 'provisional')
    );
  });
  const strictProvCears = k03ProvStrict.cearRecords.filter((c) => {
    const ev = provByIdRepoProv.get(c.evidenceId);
    return (
      ev &&
      (provisionalObsCodes.has(ev.observation.code) ||
        ev.verification.propagatedTrust === 'provisional')
    );
  });
  assert(
    provCearsFull.length > 0 &&
      provCearsFull.every(
        (c) =>
          c.authorityClassification === 'AC4' ||
          c.authorityClassification === 'AC5' ||
          c.authorityClassification === 'AC6'
      ) &&
      defaultProvCears.length > 0 &&
      defaultProvCears.every(
        (c) =>
          c.authorityClassification === 'AC4' ||
          c.authorityClassification === 'AC5' ||
          c.authorityClassification === 'AC6'
      ) &&
      strictProvCears.length > 0 &&
      strictProvCears.every((c) => c.authorityClassification === 'AC6'),
    'K03 Test 5 (Provisional Ceiling & Strict Exclusion) failed.'
  );
  k03TestsPassed.push('5_shadbala_bhavabala_provisional_restriction');

  // K03 Test 6: Temporal quarantine, incompatible frame & missing/empty unevaluated handling
  const temporalIdsFull = new Set(
    k02FullBundleA.k01Repository.temporalEvidence.map((e) => e.evidenceId)
  );
  const temporalCears = k03FullA.cearRecords.filter((c) => temporalIdsFull.has(c.evidenceId));
  assert(
    temporalCears.length === k02FullBundleA.k01Repository.temporalEvidence.length &&
      temporalCears.every((c) => c.authorityClassification === 'AC6') &&
      k03IncompatChalit.cearRecords.some(
        (c) =>
          c.applicableChartFrame === 'bhava_chalit' && c.authorityClassification === 'AC6'
      ) &&
      k03Empty.unresolvedRequirements.some(
        (u) =>
          u.objectiveId === 'functional_orientation_by_lagna' &&
          u.classification === 'unevaluated'
      ) &&
      k03Empty.functionalOrientationProfiles.Jupiter.status === 'unevaluated' &&
      k03Empty.functionalOrientationProfiles.Jupiter.functionalBenefic === null,
    'K03 Test 6 (Temporal Quarantine, Incompatible Frame & Missing Unevaluated) failed.'
  );
  k03TestsPassed.push('6_temporal_quarantine_and_missing_unevaluated');

  // K03 Test 7: Overlap deduplication without erasing distinct analytical lenses
  assert(
    k03FullA.independenceSummaries.doubleCountingGuardsApplied > 0 &&
      k03FullA.independenceSummaries.distinctLensesPreserved > 0 &&
      k03FullA.cearRecords.some(
        (c) =>
          c.evidenceIndependenceInfo.independenceStatus === 'partial_mathematical_overlap' &&
          c.evidenceIndependenceInfo.doubleCountingGuardApplied === true &&
          c.authorityClassification === 'AC5'
      ) &&
      k03FullA.cearRecords.some(
        (c) =>
          c.objectiveId === 'divisional_condition' &&
          c.evidenceIndependenceInfo.independenceStatus === 'distinct_analytical_significance' &&
          c.authorityClassification === 'AC2'
      ),
    'K03 Test 7 (Overlap Deduplication Preserving Distinct Lenses) failed.'
  );
  k03TestsPassed.push('7_overlap_dedup_preserving_distinct_lenses');

  // K03 Test 8: P09 Functional Orientation vs Natural Signification separation (Chris 4 Scorpio + Taurus Lagna)
  const chris4P09 = k03Chris4.functionalOrientationProfiles;
  const chris4AscSign = chris4P09.Jupiter.lagnaSign;
  assert(
    chris4AscSign === 'Scorpio' &&
      chris4P09.Jupiter.functionalBenefic === true &&
      chris4P09.Jupiter.yogakaraka === false &&
      chris4P09.Jupiter.naturalSignifications.naturalPolarity === 'natural_benefic' &&
      chris4P09.Jupiter.directHouseLordships.ruledHouses.join(',') === '2,5' &&
      chris4P09.Venus.functionalMalefic === true &&
      chris4P09.Venus.maraka === true &&
      chris4P09.Venus.functionalBenefic === false &&
      chris4P09.Venus.naturalSignifications.naturalPolarity === 'natural_benefic' &&
      chris4P09.Sun.functionalBenefic === true &&
      chris4P09.Sun.naturalSignifications.naturalPolarity === 'natural_malefic' &&
      chris4P09.Mars.lagnesha === true &&
      chris4P09.Rahu.role === 'contingent_nodal_agent' &&
      chris4P09.Rahu.functionalBenefic === null &&
      chris4P09.Ascendant.role === 'non_planetary_lagna_reference',
    `K03 Test 8a (Chris 4 Scorpio Lagna P09 Separation) failed: lagna=${String(chris4AscSign)}`
  );

  // Switch Lagna to Taurus and confirm Saturn becomes Yogakaraka (natural malefic -> yogakaraka) and Jupiter becomes functional malefic
  const taurusInput = JSON.parse(JSON.stringify(layerCInputFull)) as ReturnType<
    typeof prepareLayerCAnalyticalInput
  >;
  const taurusVedic = taurusInput.natalInvariant.frames.vedicLahiri
    .data as unknown as Record<string, unknown>;
  taurusVedic.ascendant = {
    ...((taurusVedic.ascendant as Record<string, unknown> | undefined) ?? {}),
    sign: 'Taurus',
    degree_in_sign: 12.5,
    longitude: 42.5,
  };
  const taurusBundle = buildAnalyticalKernelK02Bundle(taurusInput);
  const k03Taurus = evaluateK03ContextualAuthority(
    taurusBundle.k01Repository,
    taurusBundle.k02State
  );
  const taurusP09 = k03Taurus.functionalOrientationProfiles;
  assert(
    taurusP09.Saturn.lagnaSign === 'Taurus' &&
      taurusP09.Saturn.yogakaraka === true &&
      taurusP09.Saturn.functionalBenefic === true &&
      taurusP09.Saturn.naturalSignifications.naturalPolarity === 'natural_malefic' &&
      taurusP09.Saturn.directHouseLordships.ruledHouses.join(',') === '9,10' &&
      taurusP09.Jupiter.functionalMalefic === true &&
      taurusP09.Jupiter.naturalSignifications.naturalPolarity === 'natural_benefic',
    'K03 Test 8b (Taurus Lagna Yogakaraka/Natural Separation) failed.'
  );
  k03TestsPassed.push('8_p09_functional_vs_natural_across_lagnas');

  // K03 Test 9: Staged optional K04 relationalContext readiness (Pass 2 hook)
  const k03Pass2Hook = evaluateK03ContextualAuthority(
    k02FullBundleA.k01Repository,
    k02Full,
    {
      relationalContext: {
        k04EngineVersion: 'k04.1.0',
        frame: 'vedic_lahiri',
        dependencyConcentrationIndex: 1.0,
        dispositorBasinCount: 1,
        qualifiedRelationalEvidenceIds: [],
        bySubject: {
          Jupiter: {
            subject: 'Jupiter',
            signLord: 'Saturn',
            terminalBasinId: 'basin_cycle_1',
            terminalKind: 'cycle',
            isInSccCycle: true,
            sccMembers: ['Jupiter', 'Saturn', 'Mars', 'Venus'],
            dependencyDepth: 1,
            inboundDependentCount: 2,
            parivartanaPartners: [],
            evidenceIds: [],
          },
        },
      },
    }
  );
  const jupDispPass2 = k03Pass2Hook.cearRecords.find(
    (c) =>
      c.objectiveId === 'dispositor_dependency' &&
      c.subject.id === 'Jupiter' &&
      c.dimensionAssessments.structuralCriticality.qualitativeRating ===
        'k04_relational_topology_linked'
  );
  assert(
    k03Pass2Hook.relationalContextApplied === true && Boolean(jupDispPass2),
    'K03 Test 9 (Optional K04 Relational Context Pass 2 Hook) failed.'
  );
  k03TestsPassed.push('9_staged_relational_context_hook');

  console.log(`K03 Offline Verification Suite: ALL ${k03TestsPassed.length}/9 TESTS PASSED.`);

  const k03AuthorityOutPath = path.join(outDir, 'chris4-k03-contextual-authority.json');
  fs.writeFileSync(k03AuthorityOutPath, JSON.stringify(redactSecretsDeep(k03Chris4), null, 2), 'utf8');
  console.log(`K03 Authority Artifact -> ${k03AuthorityOutPath}`);

  // 4e. K04 Relational Intelligence (Phase 4: Natal Intelligence Graph) — Deterministic Verification Suite
  console.log('\n--- K04 Natal Intelligence Graph (NIG) Verification Suite ---');
  const k04FullA = buildNatalIntelligenceGraph(k02FullBundleA.k01Repository, { k03Result: k03FullA });
  const k04FullB = buildNatalIntelligenceGraph(k02FullBundleA.k01Repository, { k03Result: k03FullA });
  const k04Chris4 = buildNatalIntelligenceGraph(chris4Bundle.k01Repository, { k03Result: k03Chris4 });
  const k04IncompatChalit = buildNatalIntelligenceGraph(repoIncompatChalit, {
    k03Result: k03IncompatChalit,
  });
  const k04Empty = buildNatalIntelligenceGraph(repoEmpty);
  const k04TestsPassed: string[] = [];

  // K04 Test 1: Deterministic equality, zero duplicate relationship IDs, zero unresolved evidence refs, zero dangling endpoints
  const stripK04Ts = (g: NatalIntelligenceGraph) => ({ ...g, generatedAtUtc: 'STRIPPED' });
  assert(
    JSON.stringify(stripK04Ts(k04FullA)) === JSON.stringify(stripK04Ts(k04FullB)),
    'K04 Test 1 failed: NIG construction is non-deterministic across consecutive runs.'
  );
  assert(
    k04FullA.verificationStats.duplicateIdCount === 0 &&
      k04FullA.verificationStats.unresolvedEvidenceRefCount === 0 &&
      k04FullA.verificationStats.danglingEndpointCount === 0 &&
      k04FullA.edges.every((e) => /^rel_[0-9a-f]{32}$/.test(e.relationshipId) && e.direction === 'directed'),
    `K04 Test 1 failed: integrity stats invalid (dup=${k04FullA.verificationStats.duplicateIdCount}, unres=${k04FullA.verificationStats.unresolvedEvidenceRefCount}, dang=${k04FullA.verificationStats.danglingEndpointCount}).`
  );
  k04TestsPassed.push('1_determinism_sha256_ids_zero_duplicates_and_refs');

  // K04 Test 2: Coverage of entity types & all 11 implemented natal families + explicit temporal deferral
  const presentEntityTypes = new Set(k04FullA.nodes.map((n) => n.entityType));
  assert(
    NIG_ENTITY_TYPES.every((t) => presentEntityTypes.has(t)) &&
      NIG_RELATIONSHIP_FAMILIES.length === 12 &&
      k04FullA.verificationStats.countsByFamily.occupancy > 0 &&
      k04FullA.verificationStats.countsByFamily.governance > 0 &&
      k04FullA.verificationStats.countsByFamily.dependency > 0 &&
      k04FullA.verificationStats.countsByFamily.association > 0 &&
      k04FullA.verificationStats.countsByFamily.aspect > 0 &&
      k04FullA.verificationStats.countsByFamily.compatibility > 0 &&
      k04FullA.verificationStats.countsByFamily.configuration_participation > 0 &&
      k04FullA.verificationStats.countsByFamily.modification > 0 &&
      k04FullA.verificationStats.countsByFamily.cross_frame_relationship > 0 &&
      k04FullA.verificationStats.countsByFamily.functional_relationship > 0 &&
      k04FullA.verificationStats.countsByFamily.evidence_lineage > 0 &&
      k04FullA.verificationStats.countsByFamily.temporal_relationship === 0,
    'K04 Test 2 failed: missing expected NIG entity types or relationship families.'
  );
  k04TestsPassed.push('2_entity_types_and_12_relationship_families');

  // K04 Test 3: Strict Chart Frame Isolation (D1 vs D9 vs KP Placidus vs Western Tropical)
  const d1DispEdges = k04FullA.edges.filter(
    (e) => e.chartFrame === 'vedic_lahiri' && e.relationshipType === 'disposited_by_sign_lord'
  );
  const d9DispEdges = k04FullA.edges.filter(
    (e) => e.chartFrame === 'vedic_lahiri:D9' && e.relationshipType === 'divisional_sign_dispositor'
  );
  const kpEdges = k04FullA.edges.filter((e) => e.chartFrame === 'kp_placidus');
  const westEdges = k04FullA.edges.filter((e) => e.chartFrame === 'western_tropical');
  const d1DispIdSet = new Set(d1DispEdges.map((e) => e.relationshipId));
  assert(
    d1DispEdges.length >= 7 &&
      d9DispEdges.length >= 7 &&
      d9DispEdges.every((e) => !d1DispIdSet.has(e.relationshipId)) &&
      kpEdges.length > 0 &&
      westEdges.length > 0 &&
      k04FullA.projectionsByFrame['vedic_lahiri:D9']?.edgeCount > 0 &&
      k04FullA.projectionsByFrame['vedic_lahiri']?.edgeCount > 0,
    'K04 Test 3 failed: D1 vs D9 dispositors or multi-frame isolation check failed.'
  );
  k04TestsPassed.push('3_strict_chart_frame_isolation_d1_d9_kp_western');

  // K04 Test 4: Explicit Configuration Entities & Participant Structures (deferred K05/K07 adjudication)
  assert(
    k04FullA.configurationParticipants.length > 0 &&
      k04FullA.configurationParticipants.every(
        (cfg) =>
          cfg.configurationEntityId.startsWith('configuration:') &&
          cfg.adjudicationStatus === 'participants_mapped_interaction_deferred_to_k05_k07'
      ) &&
      k04FullA.edges
        .filter((e) => e.family === 'configuration_participation')
        .every((e) => e.targetEntityId.startsWith('configuration:')),
    'K04 Test 4 failed: configuration entities / deferred K05-K07 participant contracts invalid.'
  );
  k04TestsPassed.push('4_configuration_participants_deferred_k05_k07');

  // K04 Test 5: Blocked Bhava Chalit omits Chalit edges & suppresses KP fallback
  const blockedChalitEdges = k04IncompatChalit.edges.filter(
    (e) =>
      e.chartFrame === 'bhava_chalit' ||
      e.relationshipType === 'chalit_house_shift_from_d1_rashi'
  );
  assert(
    blockedChalitEdges.length === 0 &&
      k04IncompatChalit.blockedFrameNotices.some(
        (n) => n.frame === 'bhava_chalit' && n.fallbackSuppressed === true
      ) &&
      k04IncompatChalit.projections.natal.blockedFramesOmitted.includes('bhava_chalit'),
    'K04 Test 5 failed: incompatible Bhava Chalit emitted Chalit edges or missed blockedFrameNotice.'
  );
  k04TestsPassed.push('5_blocked_bhava_chalit_no_kp_fallback');

  // K04 Test 6: 4 Logical Projections & Strict Temporal/Private Exclusion + Empty Repository Safety
  const k04StrictZero = buildNatalIntelligenceGraph({
    ...repoEmpty,
    natalEvidence: [],
    temporalEvidence: [],
    lineageGraph: {
      ...repoEmpty.lineageGraph,
      edges: [],
      overlapRelations: [],
      rootEvidenceIds: [],
    },
  });
  assert(
    k04FullA.projections.natal.status === 'implemented' &&
      k04FullA.projections.natal.temporalEvidenceExcludedCount ===
        k02FullBundleA.k01Repository.temporalEvidence.length &&
      k04FullA.projections.functional_domain.status === 'partial_functional_roles_only' &&
      k04FullA.projections.functional_domain.domainScoringDeferredTo === 'K08' &&
      k04FullA.projections.temporal.status === 'deferred_to_k09' &&
      k04FullA.projections.temporal.edgeIds.length === 0 &&
      k04FullA.projections.private_investigative_contextual.status === 'deferred_and_isolated' &&
      k04FullA.projections.private_investigative_contextual.edgeIds.length === 0 &&
      k04FullA.verificationStats.temporalRelationshipEdgeCount === 0 &&
      k04FullA.verificationStats.privateContextEdgeCount === 0 &&
      k04Empty.edges.every((e) => e.family === 'evidence_lineage') &&
      k04Empty.verificationStats.duplicateIdCount === 0 &&
      k04Empty.verificationStats.unresolvedEvidenceRefCount === 0 &&
      k04StrictZero.verificationStats.totalEdges === 0 &&
      k04StrictZero.verificationStats.duplicateIdCount === 0,
    'K04 Test 6 failed: 4 logical projections or temporal/private isolation invalid.'
  );
  k04TestsPassed.push('6_four_logical_projections_and_empty_repo_safety');

  // K04 Test 7: Sanitized real Chris4 AstroWay fixture (`scripts/fixtures/astroway-chris4-sanitized.json`) verification
  const sanitizedChris4Path = path.join(fixturesDir, 'astroway-chris4-sanitized.json');
  assert(
    fs.existsSync(sanitizedChris4Path),
    `K04 Test 7 failed: missing private fixture ${sanitizedChris4Path}.`
  );
  const sanitizedChris4Bundle = JSON.parse(
    fs.readFileSync(sanitizedChris4Path, 'utf8')
  ) as {
    canonicalInput: CanonicalBirthInput;
    targetDateIso?: string;
    layerA: LayerARawProviderRecord;
  };
  const sanitizedChris4Compiled = compileV2FoundationalChart({
    instant: resolveCanonicalBirthInstant(sanitizedChris4Bundle.canonicalInput),
    astroWayRaw: sanitizedChris4Bundle.layerA,
    options: {
      targetDateIso: sanitizedChris4Bundle.targetDateIso ?? '2026-11-27',
      includeLocalModules: true,
    },
  });
  const sanitizedChris4Repo = buildAnalyticalEvidenceRepository(sanitizedChris4Compiled);
  const k04SanitizedChris4 = buildNatalIntelligenceGraph(sanitizedChris4Repo);
  assert(
    k04SanitizedChris4.verificationStats.totalEdges > 100 &&
      k04SanitizedChris4.verificationStats.duplicateIdCount === 0 &&
      k04SanitizedChris4.verificationStats.unresolvedEvidenceRefCount === 0 &&
      k04SanitizedChris4.verificationStats.danglingEndpointCount === 0 &&
      (k04SanitizedChris4.verificationStats.countsByFrame['vedic_lahiri'] ?? 0) > 0 &&
      (k04SanitizedChris4.verificationStats.countsByFrame['vedic_lahiri:D9'] ?? 0) > 0 &&
      k04Chris4.verificationStats.duplicateIdCount === 0 &&
      k04Chris4.verificationStats.unresolvedEvidenceRefCount === 0,
    `K04 Test 7 failed: real sanitized Chris4 AstroWay NIG validation failed (edges=${k04SanitizedChris4.verificationStats.totalEdges}, frames=${JSON.stringify(k04SanitizedChris4.verificationStats.countsByFrame)}).`
  );
  k04TestsPassed.push('7_real_sanitized_chris4_astroway_nig_verified');

  console.log(`K04 Offline Verification Suite: ALL ${k04TestsPassed.length}/7 TESTS PASSED.`);

  const k04NigOutPath = path.join(outDir, 'chris4-k04-natal-intelligence-graph.json');
  fs.writeFileSync(k04NigOutPath, JSON.stringify(redactSecretsDeep(k04Chris4), null, 2), 'utf8');
  console.log(`K04 NIG Artifact -> ${k04NigOutPath}`);

  // 4f. K04 Relational Intelligence (Phase 5: Dispositor SCC, DCI, R07 Math Models, Graph Traversal & P08 Enrichment)
  console.log('\n--- K04 Phase 5 Dispositor, Dependency, DCI, R07, Traversal & P08 Suite ---');
  const k04Phase5Passed: string[] = [];

  // Phase 5 Test 1: R07 Math Model Registry & Unregistered/Forbidden Weighting Rejection
  const r07Snap = exportR07MathModelRegistrySnapshot();
  const requiredR07Ids = [
    'unique_entity_counting',
    'graph_reachability',
    'dependency_path_length',
    'scc_detection',
    'terminal_basin_assignment',
    'dependency_concentration_dci',
    'set_intersection',
    'set_union',
    'jaccard_overlap',
  ];
  let rejectedUnknownMath = false;
  try {
    evaluateRuleMathModel('unregistered_synthetic_math_model', 1);
  } catch (err) {
    if (err instanceof UnregisteredMathModelError) rejectedUnknownMath = true;
    else throw err;
  }
  let rejectedWeightMath = false;
  try {
    evaluateRuleMathModel('composite_authority_universal_relationship_strength_weight', 1);
  } catch (err) {
    if (err instanceof UnregisteredMathModelError) rejectedWeightMath = true;
    else throw err;
  }
  assert(
    requiredR07Ids.every((id) => isR07MathModelRegistered(id) && r07Snap.modelIds.includes(id)) &&
      rejectedUnknownMath &&
      rejectedWeightMath,
    'K04 Phase 5 Test 1 failed: R07 math models registration or forbidden weighting model rejection invalid.'
  );
  k04Phase5Passed.push('1_r07_math_registry_and_weight_model_rejection');

  // Phase 5 Test 2: Organic Chris 4 D1 Dispositor Topology & DCI = 1.0 (FreeAstroAPI Export + Sanitized AstroWay)
  const sanitizedChris4K02 = evaluateK02FromRepository(sanitizedChris4Repo);
  const k04DispChris4Export = analyzeK04DispositorAndDependencies(k04Chris4, chris4K02State);
  const k04DispChris4AstroWay = analyzeK04DispositorAndDependencies(
    k04SanitizedChris4,
    sanitizedChris4K02
  );

  const expectedChris4D1Map: Record<string, string> = {
    'planet:Sun': 'planet:Jupiter',
    'planet:Moon': 'planet:Venus',
    'planet:Mars': 'planet:Venus',
    'planet:Mercury': 'planet:Mars',
    'planet:Jupiter': 'planet:Saturn',
    'planet:Venus': 'planet:Jupiter',
    'planet:Saturn': 'planet:Mars',
    'planet:Rahu': 'planet:Mars',
    'planet:Ketu': 'planet:Venus',
  };
  const expectedCycleMembers = ['planet:Jupiter', 'planet:Mars', 'planet:Saturn', 'planet:Venus'];
  const expectedUpstream = ['planet:Ketu', 'planet:Mercury', 'planet:Moon', 'planet:Rahu', 'planet:Sun'];

  for (const [label, res] of [
    ['real_freeastroapi_export_chris4', k04DispChris4Export],
    ['astroway-chris4-sanitized', k04DispChris4AstroWay],
  ] as const) {
    const d1 = res.primaryD1Frame;
    assert(d1 !== null, `Chris 4 (${label}) missing primaryD1Frame analysis.`);
    for (const [src, tgt] of Object.entries(expectedChris4D1Map)) {
      assert(
        d1.directDispositorByEntity[src] === tgt,
        `Chris 4 (${label}) expected ${src} -> ${tgt}, got ${String(d1.directDispositorByEntity[src])}`
      );
    }
    assert(
      d1.selfDispositedEntities.length === 0 &&
        d1.terminalBasins.length === 1 &&
        d1.terminalBasins[0].terminalKind === 'cycle' &&
        JSON.stringify(d1.terminalBasins[0].sinkMembers) === JSON.stringify(expectedCycleMembers) &&
        JSON.stringify(d1.upstreamDependentEntities) === JSON.stringify(expectedUpstream) &&
        d1.hasSingleFinalDispositor === false &&
        d1.singleFinalDispositorEntityId === null &&
        d1.dci.dci === 1.0 &&
        d1.dci.isComplete === true &&
        d1.dci.renormalized === false &&
        d1.dci.expectedPopulationCount === 9 &&
        d1.dci.assignedPopulationCount === 9 &&
        d1.dci.interpretationLimitations ===
          'Measures dependency concentration only; does not imply favorability, vulnerability, or predictive outcome',
      `Chris 4 (${label}) D1 cycle/upstream/DCI assertion failed: dci=${JSON.stringify(d1.dci)}`
    );
  }
  assert(
    k04DispChris4Export.analyzedFrames.includes('vedic_lahiri') &&
      k04DispChris4Export.analyzedFrames.includes('vedic_lahiri:D9') &&
      k04DispChris4Export.frames['vedic_lahiri:D9'].dci.expectedPopulationCount === 9,
    'Chris 4 frame isolation across D1 and D9 failed.'
  );
  k04Phase5Passed.push('2_chris4_organic_4_cycle_5_upstream_dci_1_0_both_fixtures');

  // Phase 5 Test 3: 6 Dependency Properties across all 10 subjects & K03 Relational Context Bridge
  const d1ProfilesChris4 = k04DispChris4Export.primaryD1Frame!.subjectProfiles;
  for (const subj of PLANETARY_STATE_SUBJECTS) {
    const prof = d1ProfilesChris4[subj];
    assert(Boolean(prof), `Missing K04 dependency profile for ${subj}`);
    assert(
      prof!.properties.quality.strictlyNoScalarPropagation === true &&
        prof!.properties.criticality.synthesisStatus === 'partial' &&
        prof!.properties.criticality.deferralStatus === 'deferred_pending_k05_k06_k08' &&
        prof!.properties.concentration.frameDci === 1.0 &&
        prof!.epistemicTag.epistemicStatus === 'structural_graph_reachability_only',
      `Dependency properties contract invalid for ${subj}`
    );
  }
  assert(
    d1ProfilesChris4.Jupiter?.properties.depth.hopsToTerminalBasin === 0 &&
      d1ProfilesChris4.Sun?.properties.depth.hopsToTerminalBasin === 1 &&
      d1ProfilesChris4.Ascendant?.directDispositorSubject === 'Mars' &&
      d1ProfilesChris4.Ascendant?.properties.depth.hopsToTerminalBasin === 1,
    'Chris 4 D1 dependency depths for Jupiter/Sun/Ascendant mismatch.'
  );
  const k03BridgeCtx = buildK03RelationalContextFromDispositorAnalysis(
    k04DispChris4Export,
    'vedic_lahiri'
  );
  assert(
    k03BridgeCtx.dependencyConcentrationIndex === 1.0 &&
      k03BridgeCtx.dispositorBasinCount === 1 &&
      k03BridgeCtx.bySubject.Jupiter?.isInSccCycle === true &&
      k03BridgeCtx.bySubject.Jupiter?.sccMembers.length === 4,
    'K03 relational context bridge failed.'
  );
  k04Phase5Passed.push('3_six_dependency_properties_and_k03_bridge');

  // Phase 5 Test 4: Synthetic Edge Cases (Self-Dispositor, Mutual Exchange + Multi-Basin DCI < 1.0, Incomplete Non-Renormalized DCI)
  const cloneNigWithD1DispositorMap = (
    base: NatalIntelligenceGraph,
    overrideMap: Partial<Record<string, string | null>>
  ): NatalIntelligenceGraph => {
    const cloned = JSON.parse(JSON.stringify(base)) as NatalIntelligenceGraph;
    for (const edge of cloned.edges) {
      if (
        edge.chartFrame === 'vedic_lahiri' &&
        edge.relationshipType === 'disposited_by_sign_lord'
      ) {
        const nextTarget = overrideMap[edge.sourceEntityId];
        if (nextTarget === null) {
          edge.qualificationStatus = 'blocked';
        } else if (typeof nextTarget === 'string') {
          edge.targetEntityId = nextTarget;
        }
        cloned.edgesById[edge.relationshipId] = edge;
      }
    }
    return cloned;
  };

  // 4a. Self-dispositor single final dispositor (Sun -> Sun, all others -> Sun)
  const nigSelf = cloneNigWithD1DispositorMap(k04Chris4, {
    'planet:Sun': 'planet:Sun',
    'planet:Moon': 'planet:Sun',
    'planet:Mars': 'planet:Sun',
    'planet:Mercury': 'planet:Sun',
    'planet:Jupiter': 'planet:Sun',
    'planet:Venus': 'planet:Sun',
    'planet:Saturn': 'planet:Sun',
    'planet:Rahu': 'planet:Sun',
    'planet:Ketu': 'planet:Sun',
  });
  const dispSelf = analyzeK04DispositorAndDependencies(nigSelf, chris4K02State, {
    targetFrames: ['vedic_lahiri'],
  }).primaryD1Frame!;
  assert(
    dispSelf.hasSingleFinalDispositor === true &&
      dispSelf.singleFinalDispositorEntityId === 'planet:Sun' &&
      JSON.stringify(dispSelf.selfDispositedEntities) === JSON.stringify(['planet:Sun']) &&
      dispSelf.dci.dci === 1.0 &&
      dispSelf.dci.isComplete === true,
    'Synthetic self-dispositor single final dispositor test failed.'
  );

  // 4b. Mutual exchange (Sun <-> Moon, plus Mars -> Moon = 3) + Self-loop basin (Jupiter -> Jupiter, plus 5 others -> Jupiter = 6)
  const nigMultiBasin = cloneNigWithD1DispositorMap(k04Chris4, {
    'planet:Sun': 'planet:Moon',
    'planet:Moon': 'planet:Sun',
    'planet:Mars': 'planet:Moon',
    'planet:Jupiter': 'planet:Jupiter',
    'planet:Saturn': 'planet:Jupiter',
    'planet:Venus': 'planet:Jupiter',
    'planet:Mercury': 'planet:Jupiter',
    'planet:Rahu': 'planet:Jupiter',
    'planet:Ketu': 'planet:Jupiter',
  });
  const dispMulti = analyzeK04DispositorAndDependencies(nigMultiBasin, chris4K02State, {
    targetFrames: ['vedic_lahiri'],
  }).primaryD1Frame!;
  const expectedMultiDci = Math.round(((3 / 9) ** 2 + (6 / 9) ** 2) * 1000000) / 1000000;
  assert(
    dispMulti.mutualDispositorPairs.length === 1 &&
      dispMulti.multipleTerminalBasinsDetected === true &&
      dispMulti.terminalBasins.length === 2 &&
      dispMulti.hasSingleFinalDispositor === false &&
      dispMulti.dci.isComplete === true &&
      dispMulti.dci.dci === expectedMultiDci &&
      dispMulti.dci.dci < 1.0,
    `Synthetic multi-basin DCI test failed: got ${String(dispMulti.dci.dci)}, expected ${expectedMultiDci}`
  );

  // 4c. Incomplete dependency assignment (Mercury & Ketu blocked/missing => 7/9 assigned, DCI NOT silently renormalized to 1.0)
  const nigIncomplete = cloneNigWithD1DispositorMap(k04Chris4, {
    'planet:Mercury': null,
    'planet:Ketu': null,
  });
  const dispIncomplete = analyzeK04DispositorAndDependencies(nigIncomplete, chris4K02State, {
    targetFrames: ['vedic_lahiri'],
  }).primaryD1Frame!;
  const expectedIncompleteDci = Math.round(((7 / 9) ** 2) * 1000000) / 1000000;
  assert(
    dispIncomplete.dci.isComplete === false &&
      dispIncomplete.dci.renormalized === false &&
      dispIncomplete.dci.assignedPopulationCount === 7 &&
      dispIncomplete.dci.missingPopulationCount === 2 &&
      dispIncomplete.dci.dci === expectedIncompleteDci &&
      dispIncomplete.dci.dci < 0.7 &&
      dispIncomplete.unassignedOrMissingEntities.includes('planet:Mercury') &&
      dispIncomplete.unassignedOrMissingEntities.includes('planet:Ketu'),
    `Incomplete non-renormalized DCI test failed: got ${JSON.stringify(dispIncomplete.dci)}`
  );
  k04Phase5Passed.push('4_synthetic_self_mutual_multibasin_and_incomplete_non_renormalized_dci');

  // Phase 5 Test 5: Bounded Cycle-Safe Graph Traversal Utilities (all 10 helpers)
  const sunDirect = getDirectRelationships(k04Chris4, 'planet:Sun', { chartFrame: 'vedic_lahiri' });
  const sunOut = getOutgoingRelationships(k04Chris4, 'planet:Sun', { chartFrame: 'vedic_lahiri' });
  const jupIn = getIncomingRelationships(k04Chris4, 'planet:Jupiter', { chartFrame: 'vedic_lahiri' });
  const jupChain = getDependencyChain(k04Chris4, 'planet:Jupiter', { chartFrame: 'vedic_lahiri' });
  const jupCycle = getCycleMembership(k04Chris4, 'planet:Jupiter', { chartFrame: 'vedic_lahiri' });
  const sunBasin = getTerminalBasinMembership(k04Chris4, 'planet:Sun', { chartFrame: 'vedic_lahiri' });
  const typedPaths = findTypedPaths(k04Chris4, 'planet:Sun', 'planet:Mars', {
    chartFrame: 'vedic_lahiri',
    families: ['dependency'],
    relationshipTypes: ['disposited_by_sign_lord'],
    maxDepth: 6,
  });
  const altPaths = findAlternativeStructuralPaths(k04Chris4, 'planet:Sun', 'planet:Venus', {
    chartFrame: 'vedic_lahiri',
    families: ['dependency'],
    relationshipTypes: ['disposited_by_sign_lord', 'disposited_by_nakshatra_lord'],
    maxDepth: 6,
  });
  const sharedSunVenus = detectSharedDependencies(k04Chris4, 'planet:Sun', 'planet:Venus', {
    chartFrame: 'vedic_lahiri',
  });
  const truncatedDepth = findTypedPaths(k04Chris4, 'planet:Sun', 'planet:Mars', {
    chartFrame: 'vedic_lahiri',
    families: ['dependency'],
    relationshipTypes: ['disposited_by_sign_lord'],
    maxDepth: 1,
  });
  const truncatedSteps = countUniqueReachableEntities(k04Chris4, 'planet:Sun', {
    chartFrame: 'vedic_lahiri',
    maxDepth: 4,
    maxSteps: 1,
  });
  assert(
    sunDirect.all.length > 0 &&
      sunOut.length > 0 &&
      jupIn.length > 0 &&
      jupChain.cycleDetected === true &&
      jupChain.cycleMembers.length === 4 &&
      jupCycle.isInCycle === true &&
      jupCycle.isTrueTerminalSink === true &&
      sunBasin.basinStatus === 'single_basin' &&
      typedPaths.paths.length >= 1 &&
      typedPaths.shortestHopLength === 3 &&
      altPaths.paths.length >= 1 &&
      sharedSunVenus.sharedDependencyEntityIds.length === 4 &&
      sharedSunVenus.jaccardOverlap === 1 &&
      truncatedDepth.bounds.truncatedByDepth === true &&
      truncatedDepth.paths.length === 0 &&
      truncatedSteps.bounds.visitedLimitReached === true &&
      truncatedSteps.uniqueCount <= 1 &&
      typedPaths.epistemicTag.epistemicStatus === 'structural_graph_reachability_only' &&
      typedPaths.epistemicTag.functionalDeliverabilityDeferredTo === 'K08',
    'K04 Phase 5 Test 5 (Bounded Cycle-Safe Graph Traversal Utilities) failed.'
  );
  k04Phase5Passed.push('5_bounded_cycle_safe_graph_traversal_10_utilities');

  // Phase 5 Test 6: Non-Mutating P08 Influence Footprint Enrichment
  const k02BeforeSnapshot = JSON.stringify(chris4K02State);
  const p08Enrichment = buildK04InfluenceFootprintEnrichment(
    k04Chris4,
    chris4K02State,
    k04DispChris4Export
  );
  const k02AfterSnapshot = JSON.stringify(chris4K02State);
  const jupP08 = p08Enrichment.subjectFootprints.Jupiter;
  const ascP08 = p08Enrichment.subjectFootprints.Ascendant;
  assert(
    k02BeforeSnapshot === k02AfterSnapshot &&
      p08Enrichment.epistemicBoundaries.mutatedK02State === false &&
      jupP08.directOccupancy.length > 0 &&
      jupP08.governance.length > 0 &&
      jupP08.aspects.length > 0 &&
      jupP08.dispositorDependencies.edges.length > 0 &&
      Boolean(jupP08.dispositorDependencies.profilesByFrame.vedic_lahiri) &&
      jupP08.crossDivisionalRelationships.length > 0 &&
      jupP08.qualifiedIndirectRelationships.epistemicTag.epistemicStatus ===
        'structural_graph_reachability_only' &&
      jupP08.epistemicSeparation.functionalDeliverabilityStatus === 'deferred_to_k08' &&
      ascP08.directOccupancy.length > 0 &&
      ascP08.dispositorDependencies.edges.length > 0,
    'K04 Phase 5 Test 6 (P08 Influence Footprint Enrichment & Non-Mutation) failed.'
  );
  k04Phase5Passed.push('6_p08_influence_footprint_enrichment_non_mutating');

  console.log(`K04 Phase 5 Verification Suite: ALL ${k04Phase5Passed.length}/6 TESTS PASSED.`);

  const k04Phase5OutPath = path.join(outDir, 'chris4-k04-dispositor-and-p08.json');
  fs.writeFileSync(
    k04Phase5OutPath,
    JSON.stringify(
      redactSecretsDeep({
        dispositorAnalysis: k04DispChris4Export,
        p08Enrichment,
      }),
      null,
      2
    ),
    'utf8'
  );
  console.log(`K04 Phase 5 Artifact -> ${k04Phase5OutPath}`);

  // 4g. Phase 6 — Full 25-Point Staged K01–K04 Regression, Telemetry & Worker-Safety Suite
  console.log('\n--- Phase 6 Full 25-Point Staged K01–K04 Regression & Telemetry Suite ---');
  const heapBeforePhase6 = process.memoryUsage().heapUsed;
  const k03K04Phase6Tests25Passed: string[] = [];

  // Load distinct real fixtures cleanly (Chris 4 raw & hybrid AstroWay kept separate + Chris 4/New/3 FreeAstroAPI exports)
  const sanitizedAwRawOnlyCompiled = compileV2FoundationalChart({
    instant: resolveCanonicalBirthInstant(sanitizedChris4Bundle.canonicalInput),
    astroWayRaw: sanitizedChris4Bundle.layerA,
    options: {
      targetDateIso: sanitizedChris4Bundle.targetDateIso ?? '2026-11-27',
      includeLocalModules: true,
      preferLocalAshtakavarga: false,
    },
  });
  const sanitizedAwHybridCompiled = compileV2FoundationalChart({
    instant: resolveCanonicalBirthInstant(sanitizedChris4Bundle.canonicalInput),
    astroWayRaw: sanitizedChris4Bundle.layerA,
    options: {
      targetDateIso: sanitizedChris4Bundle.targetDateIso ?? '2026-11-27',
      includeLocalModules: true,
      preferLocalAshtakavarga: true,
    },
  });

  const realChartFixtures: Array<{
    id: string;
    origin: string;
    source: Parameters<typeof buildAnalyticalKernelK03K04Bundle>[0];
  }> = [
    {
      id: 'real_astroway_chris4_raw_only',
      origin: 'astroway-chris4-sanitized.json (preferLocalAshtakavarga=false)',
      source: prepareLayerCAnalyticalInput(sanitizedAwRawOnlyCompiled),
    },
    {
      id: 'real_astroway_chris4_hybrid_local_av',
      origin: 'astroway-chris4-sanitized.json (preferLocalAshtakavarga=true)',
      source: prepareLayerCAnalyticalInput(sanitizedAwHybridCompiled),
    },
  ];

  const chartFixtureSpecs = [
    {
      fixtureId: 'real_freeastroapi_export_chris4',
      file: 'scripts/fixtures/charts/chris-4-birth-chart_8e64429a.json',
    },
    {
      fixtureId: 'real_freeastroapi_export_chrisnew',
      file: 'scripts/fixtures/charts/chris-new-birth-chart_c00320ea.json',
    },
    {
      fixtureId: 'real_freeastroapi_export_chris3_legacy_tz_defect',
      file: 'scripts/fixtures/charts/chris-3-birth-chart_0f73e755.json',
    },
  ];
  for (const spec of chartFixtureSpecs) {
    const abs = path.resolve(process.cwd(), spec.file);
    assert(fs.existsSync(abs), `Missing real export fixture: ${abs}`);
    const adapted = adaptRealFreeAstroApiExport({
      fixtureId: spec.fixtureId,
      sourceAssetFile: spec.file,
      rawExportJson: JSON.parse(fs.readFileSync(abs, 'utf8')),
    });
    realChartFixtures.push({
      id: spec.fixtureId,
      origin: spec.file,
      source: adapted.layerCInput,
    });
  }
  realChartFixtures.push({
    id: 'synthetic_full_16varga_master',
    origin: 'synthetic_offline_16_varga_master',
    source: layerCInputFull,
  });

  const fixtureTelemetry: Array<{
    fixtureId: string;
    origin: string;
    executionDurationMs: number;
    stageDurationsMs: Record<string, number>;
    natalEvidenceCount: number;
    temporalEvidenceCount: number;
    k02RuleEvaluations: number;
    k03Pass1CearCount: number;
    k03Pass2CearCount: number;
    cearsByObjective: Record<string, number>;
    nigNodeCount: number;
    nigEdgeCount: number;
    relationshipsByFamily: Record<string, number>;
    d1Dci: number | null;
    d1BasinCount: number;
    duplicateIdCount: number;
    unresolvedEvidenceRefCount: number;
    danglingEndpointCount: number;
    serializedBytes: {
      k01RepositoryBytes: number;
      k02StateBytes: number;
      k03AuthorityBytes: number;
      k04NigBytes: number;
      k04DispositorAndP08Bytes: number;
      bundleTotalBytes: number;
    };
  }> = [];

  const stripPipelineTimestamps = (bundle: AnalyticalKernelK03K04Bundle): string =>
    JSON.stringify(bundle, (key, val) => {
      if (key === 'generatedAtUtc' || key === 'preparedAtUtc') return 'FIXED_TS';
      if (key === 'durationMs' || key === 'totalDurationMs') return 0;
      return val;
    });

  let primaryFullPipelineA: AnalyticalKernelK03K04Bundle | null = null;
  let primaryFreeAstroChris4Pipeline: AnalyticalKernelK03K04Bundle | null = null;
  let primaryAwRawPipeline: AnalyticalKernelK03K04Bundle | null = null;
  let primaryAwHybridPipeline: AnalyticalKernelK03K04Bundle | null = null;

  for (const fx of realChartFixtures) {
    const t0 = Date.now();
    const bundleA = buildAnalyticalKernelK03K04Bundle(fx.source);
    const t1 = Date.now();
    const bundleB = buildAnalyticalKernelK03K04Bundle(fx.source);

    assert(
      stripPipelineTimestamps(bundleA) === stripPipelineTimestamps(bundleB),
      `Phase 6 determinism check failed on fixture ${fx.id}`
    );

    const k01Standalone = buildAnalyticalEvidenceRepository(fx.source);
    const k02Standalone = evaluateK02FromRepository(k01Standalone);
    const normStrip = (x: unknown) =>
      JSON.stringify(x, (k, v) => (k === 'generatedAtUtc' || k === 'preparedAtUtc' ? 'FIXED' : v));
    assert(
      normStrip(bundleA.k01Repository) === normStrip(k01Standalone) &&
        normStrip(bundleA.k02State) === normStrip(k02Standalone),
      `Phase 6 K01/K02 backward-compatibility parity failed on ${fx.id}`
    );

    const cearsByObjective: Record<string, number> = {};
    for (const objId of ANALYTICAL_OBJECTIVE_IDS) {
      cearsByObjective[objId] = bundleA.k03Authority.cearRecords.filter(
        (c) => c.objectiveId === objId
      ).length;
    }

    const stageDurationsMs: Record<string, number> = {};
    for (const st of bundleA.manifest.stages) {
      stageDurationsMs[st.stageId] = st.durationMs;
    }

    const k01Bytes = Buffer.byteLength(JSON.stringify(bundleA.k01Repository), 'utf8');
    const k02Bytes = Buffer.byteLength(JSON.stringify(bundleA.k02State), 'utf8');
    const k03Bytes = Buffer.byteLength(JSON.stringify(bundleA.k03Authority), 'utf8');
    const k04NigBytes = Buffer.byteLength(JSON.stringify(bundleA.k04Relational.nig), 'utf8');
    const k04DispBytes = Buffer.byteLength(
      JSON.stringify({
        dispositorAnalysis: bundleA.k04Relational.dispositorAnalysis,
        p08InfluenceFootprint: bundleA.k04Relational.p08InfluenceFootprint,
      }),
      'utf8'
    );
    const bundleTotalBytes = Buffer.byteLength(JSON.stringify(bundleA), 'utf8');

    assert(
      bundleA.k04Relational.nig.verificationStats.duplicateIdCount === 0 &&
        bundleA.k04Relational.nig.verificationStats.unresolvedEvidenceRefCount === 0 &&
        bundleA.k04Relational.nig.verificationStats.danglingEndpointCount === 0,
      `Phase 6 graph integrity violation on ${fx.id}`
    );

    fixtureTelemetry.push({
      fixtureId: fx.id,
      origin: fx.origin,
      executionDurationMs: Math.max(0, t1 - t0),
      stageDurationsMs,
      natalEvidenceCount: bundleA.k01Repository.natalEvidence.length,
      temporalEvidenceCount: bundleA.k01Repository.temporalEvidence.length,
      k02RuleEvaluations: bundleA.k02State.ruleExecutionSummary.totalEvaluations,
      k03Pass1CearCount: bundleA.k03Pass1Authority.cearRecords.length,
      k03Pass2CearCount: bundleA.k03Authority.cearRecords.length,
      cearsByObjective,
      nigNodeCount: bundleA.k04Relational.nig.verificationStats.totalNodes,
      nigEdgeCount: bundleA.k04Relational.nig.verificationStats.totalEdges,
      relationshipsByFamily: { ...bundleA.k04Relational.nig.verificationStats.countsByFamily },
      d1Dci: bundleA.k04Relational.dispositorAnalysis.primaryD1Frame?.dci.dci ?? null,
      d1BasinCount: bundleA.k04Relational.dispositorAnalysis.primaryD1Frame?.terminalBasins.length ?? 0,
      duplicateIdCount: bundleA.k04Relational.nig.verificationStats.duplicateIdCount,
      unresolvedEvidenceRefCount: bundleA.k04Relational.nig.verificationStats.unresolvedEvidenceRefCount,
      danglingEndpointCount: bundleA.k04Relational.nig.verificationStats.danglingEndpointCount,
      serializedBytes: {
        k01RepositoryBytes: k01Bytes,
        k02StateBytes: k02Bytes,
        k03AuthorityBytes: k03Bytes,
        k04NigBytes,
        k04DispositorAndP08Bytes: k04DispBytes,
        bundleTotalBytes,
      },
    });

    if (fx.id === 'synthetic_full_16varga_master') primaryFullPipelineA = bundleA;
    if (fx.id === 'real_freeastroapi_export_chris4') primaryFreeAstroChris4Pipeline = bundleA;
    if (fx.id === 'real_astroway_chris4_raw_only') primaryAwRawPipeline = bundleA;
    if (fx.id === 'real_astroway_chris4_hybrid_local_av') primaryAwHybridPipeline = bundleA;
  }

  assert(
    Boolean(primaryFullPipelineA) &&
      Boolean(primaryFreeAstroChris4Pipeline) &&
      Boolean(primaryAwRawPipeline) &&
      Boolean(primaryAwHybridPipeline),
    'Missing expected primary fixture pipeline bundles.'
  );

  const pFull = primaryFullPipelineA!;
  const pChris4 = primaryFreeAstroChris4Pipeline!;
  const pAwRaw = primaryAwRawPipeline!;
  const pAwHybrid = primaryAwHybridPipeline!;

  // Explicitly verify all 25 numbered requirements
  // Check 1: Objective-specific authority differences (same evidenceId across objectives)
  assert(Boolean(multiObjHouseLord) && Boolean(multiObjD1Dignity), 'Check 1 failed');
  k03K04Phase6Tests25Passed.push('1_objective_specific_authority_differences');

  // Check 2: Methodological authority separation & Layer 1 immutability
  assert(Boolean(kpCusp1InGov) && Boolean(kpCusp1InVarga) && westIsolated && layer1TamperRejected, 'Check 2 failed');
  k03K04Phase6Tests25Passed.push('2_methodological_authority_separation_layer1_immutable');

  // Check 3: Unregistered rule & math model rejection
  assert(r04RejectedDirect && r04RejectedEngineHook && rejectedUnknownMath && rejectedWeightMath, 'Check 3 failed');
  k03K04Phase6Tests25Passed.push('3_unregistered_rule_and_math_model_rejection');

  // Check 4: Missing evidence handling (unevaluated, zero coercion)
  assert(
    k03Empty.unresolvedRequirements.some(
      (u) => u.objectiveId === 'functional_orientation_by_lagna' && u.classification === 'unevaluated'
    ) && k03Empty.functionalOrientationProfiles.Jupiter.status === 'unevaluated',
    'Check 4 failed'
  );
  k03K04Phase6Tests25Passed.push('4_missing_evidence_unevaluated_zero_coercion');

  // Check 5: Provisional evidence restrictions (never AC1-AC3; AC6 under strictNonProvisional)
  const pAwRawStrict = buildAnalyticalKernelK03K04Bundle(
    prepareLayerCAnalyticalInput(sanitizedAwRawOnlyCompiled),
    { k02Options: { strictNonProvisional: true }, k03Pass1Options: { strictNonProvisional: true }, k03Pass2Options: { strictNonProvisional: true } }
  );
  const awStrictSbCears = pAwRawStrict.k03Authority.cearRecords.filter((c) => {
    const ev = pAwRawStrict.k01Repository.natalEvidence.find((e) => e.evidenceId === c.evidenceId);
    return ev && (ev.observation.code === 'SHADBALA_MAJOR_SIX_BALA' || ev.observation.code === 'BHAVABALA_HOUSE_STRENGTH');
  });
  assert(
    strictProvCears.length > 0 &&
      strictProvCears.every((c) => c.authorityClassification === 'AC6') &&
      awStrictSbCears.length > 0 &&
      awStrictSbCears.every((c) => c.authorityClassification === 'AC6'),
    'Check 5 failed'
  );
  k03K04Phase6Tests25Passed.push('5_provisional_evidence_restrictions');

  // Check 6: Authority independence & overlap handling
  assert(
    pFull.k03Authority.independenceSummaries.doubleCountingGuardsApplied > 0 &&
      pFull.k03Authority.independenceSummaries.distinctLensesPreserved > 0,
    'Check 6 failed'
  );
  k03K04Phase6Tests25Passed.push('6_authority_independence_and_overlap_handling');

  // Check 7: Functional orientation vs natural signification across Lagnas (Scorpio + Taurus)
  assert(
    chris4P09.Venus.functionalMalefic === true &&
      chris4P09.Venus.naturalSignifications.naturalPolarity === 'natural_benefic' &&
      taurusP09.Saturn.yogakaraka === true &&
      taurusP09.Saturn.naturalSignifications.naturalPolarity === 'natural_malefic',
    'Check 7 failed'
  );
  k03K04Phase6Tests25Passed.push('7_functional_orientation_vs_natural_signification');

  // Check 8: Stable authority IDs (`cear_<32-hex>`) with 0 duplicates
  const cearIdsChris4 = pChris4.k03Authority.cearRecords.map((c) => c.authorityRecordId);
  assert(
    cearIdsChris4.length > 0 &&
      cearIdsChris4.every((id) => /^cear_[0-9a-f]{32}$/.test(id)) &&
      new Set(cearIdsChris4).size === cearIdsChris4.length,
    'Check 8 failed'
  );
  k03K04Phase6Tests25Passed.push('8_stable_authority_ids');

  // Check 9: Stable relationship IDs (`rel_<32-hex>`) with 0 duplicates
  const relIdsChris4 = pChris4.k04Relational.nig.edges.map((e) => e.relationshipId);
  assert(
    relIdsChris4.length > 0 &&
      relIdsChris4.every((id) => /^rel_[0-9a-f]{32}$/.test(id)) &&
      new Set(relIdsChris4).size === relIdsChris4.length,
    'Check 9 failed'
  );
  k03K04Phase6Tests25Passed.push('9_stable_relationship_ids');

  // Check 10: Graph direction (`directed`) & typed relationships (all 12 families)
  assert(
    NIG_RELATIONSHIP_FAMILIES.length === 12 &&
      pFull.k04Relational.nig.edges.every((e) => e.direction === 'directed') &&
      pFull.k04Relational.nig.verificationStats.countsByFamily.temporal_relationship === 0,
    'Check 10 failed'
  );
  k03K04Phase6Tests25Passed.push('10_graph_direction_and_all_12_typed_families');

  // Check 11: Frame isolation (`vedic_lahiri`, `vedic_lahiri:D9`, `bhava_chalit`, `kp_placidus`, `western_tropical`)
  assert(
    pAwRaw.k04Relational.dispositorAnalysis.analyzedFrames.includes('vedic_lahiri') &&
      pAwRaw.k04Relational.dispositorAnalysis.analyzedFrames.includes('vedic_lahiri:D9') &&
      pAwRaw.k04Relational.dispositorAnalysis.analyzedFrames.includes('vedic_lahiri:D10') &&
      blockedChalitEdges.length === 0,
    'Check 11 failed'
  );
  k03K04Phase6Tests25Passed.push('11_frame_isolation_multi_frame');

  // Check 12: Self-dispositor detection
  assert(
    dispSelf.hasSingleFinalDispositor === true && dispSelf.singleFinalDispositorEntityId === 'planet:Sun',
    'Check 12 failed'
  );
  k03K04Phase6Tests25Passed.push('12_self_dispositor_detection');

  // Check 13: Mutual dispositorship (2-cycle)
  assert(dispMulti.mutualDispositorPairs.length === 1, 'Check 13 failed');
  k03K04Phase6Tests25Passed.push('13_mutual_dispositorship_2_cycle');

  // Check 14: Multi-planet cycles (Chris 4 4-cycle Jupiter -> Saturn -> Mars -> Venus -> Jupiter)
  for (const b of [pChris4, pAwRaw, pAwHybrid]) {
    const d1 = b.k04Relational.dispositorAnalysis.primaryD1Frame!;
    assert(
      d1.terminalBasins.length === 1 &&
        d1.terminalBasins[0].terminalKind === 'cycle' &&
        JSON.stringify(d1.terminalBasins[0].sinkMembers) === JSON.stringify(expectedCycleMembers) &&
        d1.dci.dci === 1.0,
      'Check 14 failed'
    );
  }
  k03K04Phase6Tests25Passed.push('14_multi_planet_cycle_chris4_organic');

  // Check 15: Multiple terminal basins (DCI < 1.0)
  assert(dispMulti.multipleTerminalBasinsDetected && dispMulti.dci.dci! < 1.0, 'Check 15 failed');
  k03K04Phase6Tests25Passed.push('15_multiple_terminal_basins_dci_lt_1');

  // Check 16: Incomplete dependency assignments (non-renormalized DCI)
  assert(
    dispIncomplete.dci.isComplete === false &&
      dispIncomplete.dci.renormalized === false &&
      dispIncomplete.dci.dci === expectedIncompleteDci,
    'Check 16 failed'
  );
  k03K04Phase6Tests25Passed.push('16_incomplete_dependency_non_renormalized_dci');

  // Check 17: DCI mathematical exactness
  assert(
    dispSelf.dci.dci === 1.0 &&
      dispMulti.dci.dci === expectedMultiDci &&
      dispIncomplete.dci.dci === expectedIncompleteDci,
    'Check 17 failed'
  );
  k03K04Phase6Tests25Passed.push('17_dci_mathematical_exactness');

  // Check 18: Shared dependency detection
  assert(
    sharedSunVenus.sharedDependencyEntityIds.length === 4 && sharedSunVenus.jaccardOverlap === 1,
    'Check 18 failed'
  );
  k03K04Phase6Tests25Passed.push('18_shared_dependency_detection');

  // Check 19: Cycle-safe bounded traversal (depth & step limits + epistemic tagging)
  assert(
    truncatedDepth.bounds.truncatedByDepth === true &&
      truncatedSteps.bounds.visitedLimitReached === true &&
      jupChain.cycleDetected === true &&
      typedPaths.epistemicTag.epistemicStatus === 'structural_graph_reachability_only',
    'Check 19 failed'
  );
  k03K04Phase6Tests25Passed.push('19_cycle_safe_bounded_traversal');

  // Check 20: Configuration participant integrity
  assert(
    pFull.k04Relational.nig.configurationParticipants.length > 0 &&
      [...pFull.k04Relational.nig.configurationParticipants, ...pChris4.k04Relational.nig.configurationParticipants].every(
        (cfg) =>
          cfg.configurationEntityId.startsWith('configuration:') &&
          cfg.adjudicationStatus === 'participants_mapped_interaction_deferred_to_k05_k07'
      ),
    'Check 20 failed'
  );
  k03K04Phase6Tests25Passed.push('20_configuration_participant_integrity');

  // Check 21: Evidence reference integrity across all fixtures
  assert(
    fixtureTelemetry.every(
      (f) => f.duplicateIdCount === 0 && f.unresolvedEvidenceRefCount === 0 && f.danglingEndpointCount === 0
    ),
    'Check 21 failed'
  );
  k03K04Phase6Tests25Passed.push('21_evidence_reference_integrity');

  // Check 22: Deterministic 5-stage pipeline reproducibility & non-circular stage order
  assert(
    JSON.stringify(pChris4.manifest.stageOrder) === JSON.stringify(K01_TO_K04_STAGE_ORDER) &&
      pChris4.k03Pass1Authority.relationalContextApplied === false &&
      pChris4.k03Authority.relationalContextApplied === true &&
      pChris4.enrichmentProjection.epistemicGuarantees.circularDependencyDetected === false &&
      pChris4.enrichmentProjection.epistemicGuarantees.mutatedK01Repository === false &&
      pChris4.enrichmentProjection.epistemicGuarantees.mutatedK02State === false &&
      Boolean(pChris4.enrichmentProjection.p05AuthorityBySubject.Jupiter) &&
      Boolean(pChris4.enrichmentProjection.p08InfluenceFootprint.subjectFootprints.Jupiter) &&
      Boolean(pChris4.enrichmentProjection.p09FunctionalOrientationBySubject.Jupiter),
    'Check 22 failed'
  );
  k03K04Phase6Tests25Passed.push('22_deterministic_5_stage_pipeline_reproducibility');

  // Check 23: K01 & K02 backward compatibility & R07 registry snapshot inclusion (9 K04 + 5 Canonical Strength + 6 K05 Phase 1/2 + 3 K05 Phase 3 degree-response + 7 K06 + 1 K07 safe_competing_ratio + 22 Q01 N01-N08/W01-W06/A01-A08 = 53)
  const regWithR07 = exportRuleRegistrySnapshot();
  const r07ModelIdsInSnap = new Set((regWithR07.r07Models ?? []).map((m) => m.modelId));
  const k06RequiredR07Ids = [
    'herfindahl_concentration_index',
    'graph_dominator_analysis',
    'betweenness_centrality',
    'eigenvector_centrality',
    'counterfactual_structural_delta',
    'independent_path_counting',
    'distribution_statistics',
    'safe_competing_ratio',
  ] as const;
  assert(
    regWithR07.totalRules === 19 &&
      (regWithR07.r04TotalRules ?? 0) === 27 &&
      (regWithR07.r07TotalModels ?? 0) === 55 &&
      Array.isArray(regWithR07.r07Models) &&
      regWithR07.r07Models.length === 55 &&
      requiredR07Ids.every((id) => r07ModelIdsInSnap.has(id)) &&
      Object.values(CANONICAL_STRENGTH_MATH_MODEL_IDS).every((id) => r07ModelIdsInSnap.has(id)) &&
      r07ModelIdsInSnap.has('degree_response_candidate_linear') &&
      r07ModelIdsInSnap.has('degree_response_candidate_quadratic') &&
      r07ModelIdsInSnap.has('degree_response_candidate_binary') &&
      k06RequiredR07Ids.every((id) => r07ModelIdsInSnap.has(id)),
    `Check 23 failed: K02=${regWithR07.totalRules}, R04=${regWithR07.r04TotalRules}, R07=${regWithR07.r07TotalModels}`
  );
  k03K04Phase6Tests25Passed.push('23_k01_k02_backward_compatibility_and_r07_snapshot');

  // Check 24: Zero LLM, zero live API dependency & zero node:* imports in kernel + v2Engine
  const walkTsFiles = (dir: string): string[] => {
    const out: string[] = [];
    for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
      const full = path.join(dir, entry.name);
      if (entry.isDirectory()) out.push(...walkTsFiles(full));
      else if (entry.isFile() && entry.name.endsWith('.ts')) out.push(full);
    }
    return out;
  };
  const workerScopeDirs = [
    path.resolve(process.cwd(), 'server/services/analyticalKernel'),
    path.resolve(process.cwd(), 'server/services/v2Engine'),
  ];
  const nodeBuiltinViolations: string[] = [];
  for (const dir of workerScopeDirs) {
    for (const file of walkTsFiles(dir)) {
      const content = fs.readFileSync(file, 'utf8');
      if (/from\s+['"]node:|require\(['"]node:|from\s+['"](fs|path|os|crypto|child_process)['"]/.test(content)) {
        nodeBuiltinViolations.push(path.relative(process.cwd(), file));
      }
    }
  }
  assert(
    nodeBuiltinViolations.length === 0 &&
      pChris4.manifest.compatibilityGuarantees.zeroNodeBuiltins === true &&
      pChris4.manifest.compatibilityGuarantees.zeroLlmCalls === true &&
      pChris4.manifest.compatibilityGuarantees.zeroLiveApiCalls === true,
    `Check 24 failed: node:* violations=${nodeBuiltinViolations.join(', ')}`
  );
  k03K04Phase6Tests25Passed.push('24_zero_llm_live_api_and_node_builtins');

  // Check 25: Production isolation & raw vs hybrid AstroWay fixture separation
  assert(
    pAwRaw.k01Repository.natalEvidence.filter((e) => e.observation.code === 'ASHTAKAVARGA_BHINNA_BAV')
      .length === 0 &&
      pAwHybrid.k01Repository.natalEvidence.filter((e) => e.observation.code === 'ASHTAKAVARGA_BHINNA_BAV')
        .length === 7 &&
      pAwRaw.k01Repository.sourceChart.externalValidationAchieved === false &&
      pChris4.k01Repository.sourceChart.externalValidationAchieved === false &&
      pChris4.manifest.compatibilityGuarantees.zeroDatabaseWrites === true,
    'Check 25 failed'
  );
  k03K04Phase6Tests25Passed.push('25_production_isolation_raw_vs_hybrid_distinct');

  const heapAfterPhase6 = process.memoryUsage().heapUsed;
  const phase6TelemetrySummary = {
    testsPassedCount: k03K04Phase6Tests25Passed.length,
    testsPassed: k03K04Phase6Tests25Passed,
    zeroNodeBuiltinViolations: nodeBuiltinViolations.length,
    heapDeltaBytes: heapAfterPhase6 - heapBeforePhase6,
    rssBytes: process.memoryUsage().rss,
    fixtureTelemetry,
  };

  console.log(`Phase 6 25-Point Staged Regression Suite: ALL ${k03K04Phase6Tests25Passed.length}/25 TESTS PASSED.`);
  for (const ft of fixtureTelemetry) {
    console.log(
      `  - ${ft.fixtureId}: ${ft.executionDurationMs}ms | natal=${ft.natalEvidenceCount} | k03Pass1=${ft.k03Pass1CearCount} -> pass2=${ft.k03Pass2CearCount} | NIG=${ft.nigNodeCount}n/${ft.nigEdgeCount}e | D1_DCI=${ft.d1Dci} | bundle=${(ft.serializedBytes.bundleTotalBytes / 1024).toFixed(1)}KB`
    );
  }

  const alignmentCheckpointTestsPassed: string[] = [];

  // Alignment Check 1: Representation tiers, exact byte audit & compact focused_consumption view
  const effAwRaw = analyzeBundleRepresentationEfficiency(pAwRaw, { normalizeVolatileFields: true });
  const focusedAwRaw = buildFocusedK03K04ConsumptionView(pAwRaw);
  assert(
    pAwRaw.manifest.representationTier === 'expanded_diagnostic' &&
      pAwRaw.manifest.representationArchitecture.distinguishedTiers.normalizedCanonical.tier ===
        'normalized_canonical' &&
      pAwRaw.manifest.representationArchitecture.distinguishedTiers.focusedConsumption.tier ===
        'focused_consumption' &&
      focusedAwRaw.representationTier === 'focused_consumption' &&
      effAwRaw.expandedDiagnosticTotalBytes > 0 &&
      effAwRaw.focusedConsumptionBytes > 0 &&
      effAwRaw.focusedConsumptionBytes < effAwRaw.expandedDiagnosticTotalBytes &&
      effAwRaw.focusedToExpandedPercent < 15 &&
      effAwRaw.duplicationAndExpansionContributorsBytes.k03Pass1AuthorityDuplicateBytes > 0 &&
      effAwRaw.duplicationAndExpansionContributorsBytes.k03Pass2CearDimensionAssessmentsBytes > 0 &&
      effAwRaw.duplicationAndExpansionContributorsBytes.nigDuplicateLookupMapsBytes > 0,
    `Alignment Check 1 failed: expanded=${effAwRaw.expandedDiagnosticTotalBytes}, focused=${effAwRaw.focusedConsumptionBytes}`
  );
  alignmentCheckpointTestsPassed.push('1_representation_tiers_and_efficiency_audit');

  // Alignment Check 2: overallHighestClassification diagnostic-only guards + indeterminate/unevaluated != AC5
  const jupP05 = k03Chris4.planetaryAuthorityEnrichment.Jupiter;
  const unverifiedCloneRepo = JSON.parse(
    JSON.stringify(k02FullBundleA.k01Repository)
  ) as typeof k02FullBundleA.k01Repository;
  const jupDignityEv = unverifiedCloneRepo.natalEvidence.find(
    (e) => e.subject.id === 'Jupiter' && e.observation.code === 'VEDIC_D1_DIGNITY'
  );
  assert(Boolean(jupDignityEv), 'Missing Jupiter VEDIC_D1_DIGNITY in full repository');
  jupDignityEv!.verification.computational = 'unverified';
  const k03UnverifiedTest = evaluateK03ContextualAuthority(unverifiedCloneRepo, k02Full);
  const indeterminateJupDignityCear = k03UnverifiedTest.cearRecords.find(
    (c) =>
      c.evidenceId === jupDignityEv!.evidenceId &&
      c.objectiveId === 'planetary_dignity_and_positional_condition'
  );
  assert(
    k03Chris4.authorityScopeGuarantees.objectiveAndPropositionScoped === true &&
      k03Chris4.authorityScopeGuarantees.crossObjectiveSummariesDiagnosticOnly === true &&
      k03Chris4.authorityScopeGuarantees.overallHighestNotScoringInput === true &&
      k03Chris4.authorityScopeGuarantees.ac5NeverSubstitutesForUnevaluatedOrIndeterminate === true &&
      jupP05.overallHighestClassificationDiagnosticMeta.diagnosticMetadataOnly === true &&
      jupP05.overallHighestClassificationDiagnosticMeta.notUniversalPlanetaryAuthority === true &&
      jupP05.overallHighestClassificationDiagnosticMeta.forbiddenAsScoringOrPrioritizationInput === true &&
      jupP05.overallHighestClassificationDiagnosticMeta.authorityRemainsObjectiveAndPropositionScoped === true &&
      indeterminateJupDignityCear?.authorityClassification === 'indeterminate' &&
      k03Empty.planetaryAuthorityEnrichment.Jupiter.overallHighestClassification === 'unevaluated',
    `Alignment Check 2 failed: indeterminate=${String(indeterminateJupDignityCear?.authorityClassification)}`
  );
  alignmentCheckpointTestsPassed.push('2_contextual_authority_integrity_and_non_ac5_substitution');

  // Alignment Check 3: Functional orientation coexisting roles & Scorpio Jupiter H2/H5 conditional Maraka + all 12 Lagnas
  const scorpioJupP09 = chris4P09.Jupiter;
  const scorpioMoonP09 = chris4P09.Moon;
  assert(
    scorpioJupP09.lagnaSign === 'Scorpio' &&
      scorpioJupP09.functionalBenefic === true &&
      scorpioJupP09.conditionalMaraka === true &&
      JSON.stringify(scorpioJupP09.conditionalMarakaHouses) === JSON.stringify([2]) &&
      scorpioJupP09.coexistingResponsibilities.some(
        (r) => r.category === 'supportive' && r.houses.includes(5)
      ) &&
      scorpioJupP09.coexistingResponsibilities.some(
        (r) =>
          r.category === 'conditional' &&
          r.label === 'conditional_maraka_responsibility' &&
          r.houses.includes(2)
      ) &&
      scorpioJupP09.methodologicalQualifications.functionalBeneficDoesNotExcludeConditionalMaraka ===
        true &&
      scorpioJupP09.methodologicalQualifications.differsAcrossClassicalConventions === true &&
      scorpioJupP09.methodologicalQualifications.conventionNotes.length > 0 &&
      scorpioMoonP09.coexistingResponsibilities.some(
        (r) => r.label === 'badhaka_house_qualification' && r.houses.includes(9)
      ),
    `Alignment Check 3 failed: Scorpio Jupiter conditionalMaraka=${String(scorpioJupP09.conditionalMaraka)}`
  );
  alignmentCheckpointTestsPassed.push('3_functional_orientation_coexisting_and_scorpio_jupiter_h2_h5');

  // Alignment Check 4: Dependency criticality & redundancy topological limits (deferred to K06 & K08)
  const jupCrit = d1ProfilesChris4.Jupiter!.properties.criticality;
  const jupRedund = d1ProfilesChris4.Jupiter!.properties.redundancy;
  assert(
    !('isCycleBottleneck' in (jupCrit as unknown as Record<string, unknown>)) &&
      jupCrit.isTopologicalSinkWithInboundFeed === true &&
      jupCrit.functionalBottleneckEstablished === false &&
      jupCrit.epistemicCriticalityScope === 'topological_dependency_observation_only' &&
      JSON.stringify(jupCrit.strongerCriticalityDeferredTo) === JSON.stringify(['K06', 'K08']) &&
      jupRedund.redundancyClassification === 'topological_cyclic_co_membership' &&
      jupRedund.redundancyEpistemicStatus === 'topological_path_observation_only' &&
      jupRedund.functionalRedundancyEstablished === false &&
      JSON.stringify(jupRedund.strongerRedundancyDeferredTo) === JSON.stringify(['K06', 'K08']),
    'Alignment Check 4 failed: topological criticality/redundancy limits or K06/K08 deferral invalid.'
  );
  alignmentCheckpointTestsPassed.push('4_dependency_criticality_redundancy_topological_only');

  // Alignment Check 5: P08 Influence Footprint semanticCountBreakdown non-conflation
  const jupSem = jupP08.semanticCountBreakdown;
  assert(
    jupSem.totalTypedRelationshipRecords > jupSem.d1Lahiri.totalRelationshipRecords &&
      jupSem.d1Lahiri.uniqueGovernedHouseCount === 2 &&
      jupSem.byFrameRecordCounts['vedic_lahiri'] === jupSem.d1Lahiri.totalRelationshipRecords &&
      jupSem.distinctMechanismFamiliesPresent.length >= 4 &&
      jupSem.distinctIndependentContributionCountEstablished === false &&
      jupSem.nonConflationGuarantees.crossFrameRecordCountNotEqualToD1HouseInfluences === true &&
      jupSem.nonConflationGuarantees.typedRelationshipRecordCountNotEqualToIndependentContributions ===
        true &&
      jupSem.nonConflationGuarantees.structuralReachabilityNotEqualToActiveInfluence === true &&
      jupSem.nonConflationGuarantees.aggregateInfluenceScoreComputed === false,
    `Alignment Check 5 failed: semanticCountBreakdown=${JSON.stringify(jupSem)}`
  );
  alignmentCheckpointTestsPassed.push('5_p08_influence_footprint_semantic_count_separation');

  // Alignment Check 6: Governing K01-K10 terminology & verification status separation
  const expectedDeferredCapabilities = [
    'K05 — Interaction Intelligence',
    'K06 — Structural Intelligence',
    'K07 — Conflict Intelligence',
    'K08 — Deliverability Intelligence',
    'K09 — Temporal Intelligence',
    'K10 — Adjudication Intelligence',
  ];
  assert(
    expectedDeferredCapabilities.every((cap) => pChris4.manifest.deferredCapabilities.includes(cap)) &&
      pChris4.k02State.subjectStates.Jupiter.overlays.reliability.empiricalStatus === 'not_validated' &&
      pChris4.k02State.subjectStates.Jupiter.overlays.reliability.externalValidationAchieved === false,
    `Alignment Check 6 failed: deferred=${JSON.stringify(pChris4.manifest.deferredCapabilities)}`
  );
  alignmentCheckpointTestsPassed.push('6_governing_k01_k10_names_and_empirical_separation');

  console.log(
    `Final Alignment Checkpoint Suite: ALL ${alignmentCheckpointTestsPassed.length}/6 CHECKS PASSED.`
  );
  console.log(
    `  Representation Efficiency (astroway-chris4 raw): expanded=${(effAwRaw.expandedDiagnosticTotalBytes / 1024 / 1024).toFixed(2)} MiB (${effAwRaw.expandedDiagnosticTotalBytes} B) -> focused=${(effAwRaw.focusedConsumptionBytes / 1024).toFixed(1)} KiB (${effAwRaw.focusedConsumptionBytes} B, ${effAwRaw.focusedToExpandedPercent}%)`
  );

  // 4h. Canonical Strength Calculation Engine — Phase 1 (S01–S03) V1 Synthetic & Fixture Verification Suite
  console.log('\n--- Canonical Strength Phase 1 (S01–S03) Foundations Verification Suite ---');
  const canonicalStrengthPhase1TestsPassed: string[] = [];

  // CS-P1 Test 1: Angular normalization & 0°/360° wraparound
  assert(
    normalizeAngle360(-30) === 330 &&
      normalizeAngle360(360) === 0 &&
      normalizeAngle360(725.5) === 5.5 &&
      normalizeAngle360(-0) === 0 &&
      !Object.is(normalizeAngle360(-0), -0) &&
      shortestCircularArcDeg(359, 1) === 2 &&
      shortestCircularArcDeg(1, 359) === 2 &&
      shortestCircularArcDeg(0, 180) === 180 &&
      shortestCircularArcDeg(359.75, 0.25) === 0.5,
    'CS-P1 Test 1 failed: angular normalization or 0°/360° wraparound defect'
  );
  canonicalStrengthPhase1TestsPassed.push('1_angular_normalization_and_wraparound');

  // CS-P1 Test 2: Shortest undirected vs directed forward circular arc separation
  assert(
    directedCircularArcDeg(350, 10) === 20 &&
      directedCircularArcDeg(10, 350) === 340 &&
      shortestCircularArcDeg(350, 10) === 20 &&
      shortestCircularArcDeg(10, 350) === 20 &&
      directedCircularArcDeg(10, 350) !== shortestCircularArcDeg(10, 350),
    'CS-P1 Test 2 failed: shortest vs directed circular arc separation invalid'
  );
  canonicalStrengthPhase1TestsPassed.push('2_shortest_vs_directed_circular_arc_separation');

  // CS-P1 Test 3: Virupa <-> Rupa exact precision & negative value preservation (no clamping/premature rounding)
  const fractionalVirupa = 60 / 7;
  assert(
    virupaToRupa(60) === 1 &&
      virupaToRupa(390) === 6.5 &&
      rupaToVirupa(6.5) === 390 &&
      virupaToRupa(-15) === -0.25 &&
      rupaToVirupa(-0.25) === -15 &&
      virupaToRupa(fractionalVirupa) === fractionalVirupa / 60 &&
      Math.abs(rupaToVirupa(virupaToRupa(fractionalVirupa)) - fractionalVirupa) < 1e-12,
    'CS-P1 Test 3 failed: Virupa/Rupa unit precision or negative sign preservation invalid'
  );
  canonicalStrengthPhase1TestsPassed.push('3_virupa_rupa_exact_precision_and_no_negative_clamping');

  // CS-P1 Test 4: Explicit NaN, ±Infinity, and non-finite rejection
  const invalidMathInputs: unknown[] = [Number.NaN, Number.POSITIVE_INFINITY, Number.NEGATIVE_INFINITY, '30', null, undefined];
  for (const bad of invalidMathInputs) {
    let threwNorm = false;
    try {
      normalizeAngle360(bad as number);
    } catch (err) {
      if (err instanceof CanonicalStrengthMathError && err.code === 'NON_FINITE_INPUT') threwNorm = true;
      else throw err;
    }
    let threwVirupa = false;
    try {
      virupaToRupa(bad as number);
    } catch (err) {
      if (err instanceof CanonicalStrengthMathError && err.code === 'NON_FINITE_INPUT') threwVirupa = true;
      else throw err;
    }
    const r07Rejected = evaluateRuleMathModel(CANONICAL_STRENGTH_MATH_MODEL_IDS.normalizeAngle360, bad as number);
    assert(
      threwNorm && threwVirupa && r07Rejected.valid === false,
      `CS-P1 Test 4 failed: did not reject non-finite input ${String(bad)}`
    );
  }
  canonicalStrengthPhase1TestsPassed.push('4_explicit_non_finite_rejection');

  // CS-P1 Test 5: R07 math registry registration & evaluateRuleMathModel parity for all 5 primitives
  const r07Norm = evaluateRuleMathModel(CANONICAL_STRENGTH_MATH_MODEL_IDS.normalizeAngle360, -45);
  const r07Short = evaluateRuleMathModel(CANONICAL_STRENGTH_MATH_MODEL_IDS.shortestCircularArcDeg, 0, {
    angleA: 359,
    angleB: 1,
  });
  const r07Dir = evaluateRuleMathModel(CANONICAL_STRENGTH_MATH_MODEL_IDS.directedCircularArcDeg, 0, {
    fromDeg: 10,
    toDeg: 350,
  });
  const r07V2R = evaluateRuleMathModel(CANONICAL_STRENGTH_MATH_MODEL_IDS.virupaToRupa, -30);
  const r07R2V = evaluateRuleMathModel(CANONICAL_STRENGTH_MATH_MODEL_IDS.rupaToVirupa, 6.5);
  assert(
    Object.values(CANONICAL_STRENGTH_MATH_MODEL_IDS).every((id) => isR07MathModelRegistered(id)) &&
      r07Norm.valid && r07Norm.normalizedValue === 315 &&
      r07Short.valid && r07Short.normalizedValue === 2 &&
      r07Dir.valid && r07Dir.normalizedValue === 340 &&
      r07V2R.valid && r07V2R.normalizedValue === -0.5 &&
      r07R2V.valid && r07R2V.normalizedValue === 390,
    'CS-P1 Test 5 failed: R07 math primitive registration or evaluateRuleMathModel parity failed'
  );
  canonicalStrengthPhase1TestsPassed.push('5_r07_math_primitive_registration_and_execution');

  // CS-P1 Test 6: Convention Registry completeness, frozen immutability, zero silent fallbacks, no invented citations
  const allConventions = listStrengthConventions();
  let rejectedUnknownConv = false;
  try {
    getStrengthConvention('NON_EXISTENT_CONVENTION_ID');
  } catch (err) {
    if (err instanceof UnregisteredStrengthConventionError) rejectedUnknownConv = true;
    else throw err;
  }
  const requiredConventionsPresent = [
    'TEMPORAL_SUNRISE_VARA_VEDIC',
    'TEMPORAL_MIDNIGHT_CIVIL_WEEKDAY',
    'HOUSE_GEOMETRY_WHOLE_SIGN',
    'HOUSE_GEOMETRY_SRIPATI_BHAVA',
    'HOUSE_GEOMETRY_PLACIDUS_CUSP',
    'STHANA_UCHCHA_BPHS',
    'STHANA_SAPTAVARGAJA_PANCHADHA',
    'STHANA_SAPTAVARGAJA_NATURAL',
    'STHANA_OJAYUGMA_BPHS',
    'STHANA_KENDRADI_SRIPATI',
    'STHANA_KENDRADI_WHOLE_SIGN',
    'STHANA_KENDRADI_PLACIDUS',
    'STHANA_DREKKANA_BPHS',
    'DIG_BALA_PLACIDUS_ANGLES',
    'DIG_BALA_EQUAL_90_ANGLES',
    'KALA_NATONNATA_SOLAR_NOON_MIDNIGHT',
    'KALA_PAKSHA_ELONGATION_POLARITY',
    'KALA_TRIBHAGA_DAY_NIGHT_THIRDS',
    'KALA_VARSHA_MASA_DINA_HORA_SUNRISE',
    'KALA_AYANA_DECLINATION_OBLIQUITY',
    'KALA_YUDDHA_PLANETARY_WAR',
    'CHESHTA_TARA_GRAHA_CHESTA_KENDRA',
    'CHESHTA_LUMINARY_AYANA_PAKSHA',
    'CHESHTA_LUMINARY_ZERO_STRICT',
    'CHESHTA_LUMINARY_BPHS_28_4_KENDRA',
    'NAISARGIKA_BPHS_FIXED_RATIOS',
    'DRIK_BALA_PARASHARI_SPECIAL_ASPECTS',
    'BHAVABALA_SRIPATI_MADHYA',
    'BHAVABALA_PLACIDUS_MIDPOINT_ASTROWAY',
    'ISHTA_KASHTA_GEOMETRIC_SQRT',
    'MIN_STRENGTH_BPHS_6_5_SUN',
    'MIN_STRENGTH_MODERN_5_0_SUN',
  ].every((id) => hasStrengthConvention(id));
  assert(
    Object.isFrozen(STRENGTH_CONVENTION_REGISTRY) &&
      Object.isFrozen(allConventions) &&
      allConventions.length >= 32 &&
      requiredConventionsPresent &&
      rejectedUnknownConv &&
      allConventions.every(
        (c) =>
          Boolean(c.classicalSource) &&
          Boolean(c.sourceEditionAndPassage) &&
          Boolean(c.mathematicalExpression) &&
          Array.isArray(c.requiredInputs) &&
          Array.isArray(c.applicableEntities) &&
          Boolean(c.implementationVersion)
      ),
    'CS-P1 Test 6 failed: Strength Convention Registry completeness or unregistered rejection invalid'
  );
  canonicalStrengthPhase1TestsPassed.push('6_strength_convention_registry_and_strict_lookup');

  // CS-P1 Test 7: Chris 4 Pre-Sunrise Astrological Weekday Rollover & Night Hora Resolution
  const chris4MasterSnapshot = JSON.stringify(sanitizedAwRawOnlyCompiled.layerBMaster);
  const chris4LayerBStrengthInputs = resolveCanonicalStrengthInputs(sanitizedAwRawOnlyCompiled.layerBMaster);
  const chris4LayerCStrengthInputs = resolveCanonicalStrengthInputs(
    prepareLayerCAnalyticalInput(sanitizedAwRawOnlyCompiled)
  );
  assert(
    JSON.stringify(sanitizedAwRawOnlyCompiled.layerBMaster) === chris4MasterSnapshot &&
      chris4LayerBStrengthInputs.temporal.civilCalendarWeekday.weekdayName === 'Wednesday' &&
      chris4LayerBStrengthInputs.temporal.civilCalendarWeekday.sanskritVara === 'Budhavara' &&
      chris4LayerBStrengthInputs.temporal.sunriseBasedAstrologicalWeekday.status === 'COMPLETE' &&
      chris4LayerBStrengthInputs.temporal.sunriseBasedAstrologicalWeekday.weekday?.weekdayName === 'Tuesday' &&
      chris4LayerBStrengthInputs.temporal.sunriseBasedAstrologicalWeekday.weekday?.sanskritVara === 'Mangalavara' &&
      chris4LayerBStrengthInputs.temporal.sunriseBasedAstrologicalWeekday.weekday?.rulerPlanet === 'Mars' &&
      chris4LayerBStrengthInputs.temporal.sunriseBasedAstrologicalWeekday.rolledBackFromCivilDay === true &&
      chris4LayerBStrengthInputs.temporal.sunriseBasedAstrologicalWeekday.providerReportedVara === 'Budhavara' &&
      chris4LayerBStrengthInputs.temporal.sunriseBasedAstrologicalWeekday.providerVaraMatchesSunriseRollover === false &&
      chris4LayerBStrengthInputs.temporal.dayNightClassification.classification === 'night' &&
      chris4LayerBStrengthInputs.temporal.planetaryHourIndex.status === 'COMPLETE' &&
      chris4LayerBStrengthInputs.temporal.planetaryHourIndex.isDayHora === false &&
      (chris4LayerBStrengthInputs.temporal.planetaryHourIndex.horaIndex1To24 ?? 0) >= 22 &&
      JSON.stringify(chris4LayerBStrengthInputs.temporal) === JSON.stringify(chris4LayerCStrengthInputs.temporal),
    `CS-P1 Test 7 failed: Chris 4 pre-sunrise rollover=${JSON.stringify(chris4LayerBStrengthInputs.temporal.sunriseBasedAstrologicalWeekday)}`
  );
  canonicalStrengthPhase1TestsPassed.push('7_chris4_pre_sunrise_weekday_rollover_and_non_mutation');

  // CS-P1 Test 8: Equivalent UTC vs Local Birth Instant Invariance (Sunrise/Sunset ISO Anchor)
  const localChris4WithIsoSolar = JSON.parse(
    JSON.stringify(sanitizedAwRawOnlyCompiled.layerBMaster)
  ) as typeof sanitizedAwRawOnlyCompiled.layerBMaster;
  if (localChris4WithIsoSolar.frames.vedicLahiri?.data) {
    localChris4WithIsoSolar.frames.vedicLahiri.data.panchang = {
      ...(localChris4WithIsoSolar.frames.vedicLahiri.data.panchang ?? {}),
      sunrise: '1985-12-25T06:17:18+05:30',
      sunset: '1985-12-25T16:59:49+05:30',
    };
  }
  const utcEquivalentInput: CanonicalBirthInput = {
    name: localChris4WithIsoSolar.canonicalBirthInstant.input.name,
    birthDate: '1985-12-24',
    birthTime: '23:03:00',
    latitude: localChris4WithIsoSolar.canonicalBirthInstant.input.latitude,
    longitude: localChris4WithIsoSolar.canonicalBirthInstant.input.longitude,
    ianaTimezone: 'Etc/UTC',
    explicitHistoricalUtcOffsetHours: 0,
    nodeConvention: 'mean',
  };
  const utcEquivalentMaster = JSON.parse(
    JSON.stringify(localChris4WithIsoSolar)
  ) as typeof localChris4WithIsoSolar;
  utcEquivalentMaster.canonicalBirthInstant = resolveCanonicalBirthInstant(utcEquivalentInput);
  if (utcEquivalentMaster.frames.vedicLahiri?.data) {
    utcEquivalentMaster.frames.vedicLahiri.data.panchang = {
      ...(utcEquivalentMaster.frames.vedicLahiri.data.panchang ?? {}),
      sunrise: '1985-12-25T00:47:18.000Z',
      sunset: '1985-12-25T11:29:49.000Z',
    };
  }
  const resolvedFromLocalIso = resolveCanonicalStrengthInputs(localChris4WithIsoSolar);
  const resolvedFromUtcIso = resolveCanonicalStrengthInputs(utcEquivalentMaster);
  assert(
    resolvedFromLocalIso.temporal.utcBirthInstant.iso === resolvedFromUtcIso.temporal.utcBirthInstant.iso &&
      Math.abs(
        resolvedFromLocalIso.temporal.localAstronomicalDay.localMeanSolarHour -
          resolvedFromUtcIso.temporal.localAstronomicalDay.localMeanSolarHour
      ) < 1e-12 &&
      resolvedFromLocalIso.temporal.sunriseBasedAstrologicalWeekday.weekday?.sanskritVara ===
        resolvedFromUtcIso.temporal.sunriseBasedAstrologicalWeekday.weekday?.sanskritVara &&
      resolvedFromLocalIso.temporal.dayNightClassification.classification ===
        resolvedFromUtcIso.temporal.dayNightClassification.classification &&
      resolvedFromLocalIso.temporal.planetaryHourIndex.horaIndex1To24 ===
        resolvedFromUtcIso.temporal.planetaryHourIndex.horaIndex1To24 &&
      resolvedFromLocalIso.temporal.planetaryHourIndex.horaLord ===
        resolvedFromUtcIso.temporal.planetaryHourIndex.horaLord,
    'CS-P1 Test 8 failed: equivalent UTC vs local birth instant invariance violated'
  );
  canonicalStrengthPhase1TestsPassed.push('8_utc_vs_local_birth_instant_invariance');

  // CS-P1 Test 9: Polar & Missing Sunrise Explicit Blocking (zero synthetic 06:00/18:00 fallback)
  const missingSolarMaster = JSON.parse(
    JSON.stringify(sanitizedAwRawOnlyCompiled.layerBMaster)
  ) as typeof sanitizedAwRawOnlyCompiled.layerBMaster;
  if (missingSolarMaster.frames.vedicLahiri?.data) {
    missingSolarMaster.frames.vedicLahiri.data.panchang = {
      ...(missingSolarMaster.frames.vedicLahiri.data.panchang ?? {}),
      sunrise: null,
      sunset: null,
    };
  }
  const polarSolarMaster = JSON.parse(
    JSON.stringify(sanitizedAwRawOnlyCompiled.layerBMaster)
  ) as typeof sanitizedAwRawOnlyCompiled.layerBMaster;
  if (polarSolarMaster.frames.vedicLahiri?.data) {
    polarSolarMaster.frames.vedicLahiri.data.panchang = {
      ...(polarSolarMaster.frames.vedicLahiri.data.panchang ?? {}),
      sunrise: '1985-12-25T00:00:00Z',
      sunset: '1985-12-25T00:00:30Z', // degenerate polar solar cycle (< 60s day)
    };
  }
  const missingSolarResolved = resolveCanonicalStrengthInputs(missingSolarMaster);
  const polarSolarResolved = resolveCanonicalStrengthInputs(polarSolarMaster);
  assert(
    missingSolarResolved.temporal.sunriseBasedAstrologicalWeekday.status === 'BLOCKED_MISSING_INPUT' &&
      missingSolarResolved.temporal.dayNightClassification.status === 'BLOCKED_MISSING_INPUT' &&
      missingSolarResolved.temporal.planetaryHourIndex.status === 'BLOCKED_MISSING_INPUT' &&
      missingSolarResolved.temporal.sunriseBasedAstrologicalWeekday.weekday === null &&
      missingSolarResolved.availabilityByComponent.kala_natonnata_tribhaga_vara_hora?.status === 'PARTIAL' &&
      polarSolarResolved.temporal.localAstronomicalDay.isPolarOrInvalidSolarCycle === true &&
      polarSolarResolved.temporal.sunriseBasedAstrologicalWeekday.status === 'BLOCKED_MISSING_INPUT' &&
      polarSolarResolved.temporal.dayNightClassification.status === 'BLOCKED_MISSING_INPUT' &&
      polarSolarResolved.temporal.planetaryHourIndex.status === 'BLOCKED_MISSING_INPUT',
    'CS-P1 Test 9 failed: missing or polar solar conditions were not blocked explicitly'
  );
  canonicalStrengthPhase1TestsPassed.push('9_polar_and_missing_sunrise_explicit_blocking');

  // CS-P1 Test 10: Component Availability Audit & FreeAstroAPI Export LayerC Compatibility
  const freeAstroChris4Fixture = realChartFixtures.find((f) => f.id === 'real_freeastroapi_export_chris4');
  assert(Boolean(freeAstroChris4Fixture), 'Missing real_freeastroapi_export_chris4 fixture');
  const freeAstroChris4Inputs = resolveCanonicalStrengthInputs(freeAstroChris4Fixture!.source);
  assert(
    freeAstroChris4Inputs.panchadhaMaitriAvailable === true &&
      freeAstroChris4Inputs.lunarSolarPhase.available === true &&
      freeAstroChris4Inputs.planets.Sun?.isClassical7 === true &&
      freeAstroChris4Inputs.planets.Rahu?.isNode === true &&
      freeAstroChris4Inputs.availabilityByComponent.sthana_uchcha_bala?.status === 'AVAILABLE' &&
      freeAstroChris4Inputs.availabilityByComponent.sthana_kendradi_bala?.status === 'AVAILABLE' &&
      freeAstroChris4Inputs.availabilityByComponent.naisargika_bala?.status === 'AVAILABLE' &&
      freeAstroChris4Inputs.availabilityByComponent.drik_bala?.status === 'AVAILABLE' &&
      freeAstroChris4Inputs.houseGeometry.sripatiBhavaMadhyasDeg?.length === 12 &&
      freeAstroChris4Inputs.houseGeometry.placidusSiderealCuspsDeg?.length === 12,
    'CS-P1 Test 10 failed: FreeAstroAPI export Layer C input resolution or availability audit incomplete'
  );
  canonicalStrengthPhase1TestsPassed.push('10_input_availability_audit_and_layer_c_compatibility');

  console.log(
    `Canonical Strength Phase 1 Verification Suite: ALL ${canonicalStrengthPhase1TestsPassed.length}/10 TESTS PASSED.`
  );

  // 4i. Canonical Strength Calculation Engine — Phase 2 (S04) Complete Classical Shadbala Suite
  console.log('\n--- Canonical Strength Phase 2 (S04) Shadbala Verification Suite ---');
  const canonicalStrengthPhase2TestsPassed: string[] = [];

  // CS-P2 Test 1: Sthana — Uchcha exact exaltation/debilitation & 357°/0° modular wraparound
  const sunExaltUchcha = computeUchchaBalaVirupas('Sun', 10);
  const sunDebilUchcha = computeUchchaBalaVirupas('Sun', 190);
  const venusExaltUchcha = computeUchchaBalaVirupas('Venus', 357);
  const venusZeroWrapUchcha = computeUchchaBalaVirupas('Venus', 0);
  const venusDebilUchcha = computeUchchaBalaVirupas('Venus', 177);
  assert(
    sunExaltUchcha.virupas === 60 &&
      sunDebilUchcha.virupas === 0 &&
      venusExaltUchcha.virupas === 60 &&
      venusDebilUchcha.virupas === 0 &&
      Math.abs(venusZeroWrapUchcha.virupas - 59) < 1e-12,
    'CS-P2 Test 1 failed: Uchcha Bala exact points or 357°/0° wraparound defect'
  );
  canonicalStrengthPhase2TestsPassed.push('1_sthana_uchcha_exact_and_357_0_wraparound');

  // CS-P2 Test 2: Sthana — Saptavargaja (7 Vargas individual, Panchadha vs Natural), Ojayugma, Kendradi & Drekkana
  const chris4SthanaSripati = computeSthanaBala(chris4LayerBStrengthInputs, {
    saptavargajaConventionId: 'STHANA_SAPTAVARGAJA_PANCHADHA',
    kendradiConventionId: 'STHANA_KENDRADI_SRIPATI',
    drekkanaConventionId: 'STHANA_DREKKANA_BPHS',
  });
  const chris4SthanaPlacidus = computeSthanaBala(chris4LayerBStrengthInputs, {
    saptavargajaConventionId: 'STHANA_SAPTAVARGAJA_NATURAL',
    kendradiConventionId: 'STHANA_KENDRADI_PLACIDUS',
    drekkanaConventionId: 'STHANA_DREKKANA_REVERSED_FEMALE_3RD',
  });
  // Chris 4 Kendradi: Issue #1 Sripati (Sun=30, Moon=60, Mars=15) vs Placidus (Sun=60, Moon=15, Mars=30)
  // Chris 4 Drekkana: Sun 9.44° -> 15V; Moon 13.42° -> 15V (BPHS) vs 0V (reversed); Saturn 10.75° -> 0V (BPHS) vs 15V (reversed)
  // Ojayugma test: Moon in Taurus (even index 1) + Aries D9 (even index 0 -> odd sign) => 15V
  const ojMoonEvenOdd = computeOjayugmaBalaVirupas('Moon', 1, 0);
  const ojSunOddOdd = computeOjayugmaBalaVirupas('Sun', 0, 2);
  const drSun1st = computeDrekkanaBalaVirupas('Sun', 5, 'STHANA_DREKKANA_BPHS');
  const drMoon2nd = computeDrekkanaBalaVirupas('Moon', 15, 'STHANA_DREKKANA_BPHS');
  const drSat3rd = computeDrekkanaBalaVirupas('Saturn', 25, 'STHANA_DREKKANA_BPHS');
  assert(
    chris4SthanaSripati.byPlanet.Sun.kendradi.rawResult === 30 &&
      chris4SthanaSripati.byPlanet.Moon.kendradi.rawResult === 60 &&
      chris4SthanaSripati.byPlanet.Mars.kendradi.rawResult === 15 &&
      chris4SthanaPlacidus.byPlanet.Sun.kendradi.rawResult === 60 &&
      chris4SthanaPlacidus.byPlanet.Moon.kendradi.rawResult === 15 &&
      chris4SthanaPlacidus.byPlanet.Mars.kendradi.rawResult === 30 &&
      chris4SthanaSripati.byPlanet.Sun.drekkana.rawResult === 15 &&
      chris4SthanaSripati.byPlanet.Moon.drekkana.rawResult === 15 &&
      chris4SthanaSripati.byPlanet.Saturn.drekkana.rawResult === 0 &&
      chris4SthanaPlacidus.byPlanet.Moon.drekkana.rawResult === 0 &&
      chris4SthanaPlacidus.byPlanet.Saturn.drekkana.rawResult === 15 &&
      Array.isArray(chris4SthanaSripati.byPlanet.Sun.saptavargaja.intermediateValues.perVargaBreakdown) &&
      (chris4SthanaSripati.byPlanet.Sun.saptavargaja.intermediateValues.perVargaBreakdown as unknown[]).length === 7 &&
      chris4SthanaSripati.byPlanet.Sun.variantComparisons.saptavargajaPanchadhaVirupas !==
        chris4SthanaSripati.byPlanet.Sun.variantComparisons.saptavargajaNaturalVirupas &&
      ojMoonEvenOdd.virupas === 15 &&
      ojSunOddOdd.virupas === 30 &&
      drSun1st.virupas === 15 &&
      drMoon2nd.virupas === 15 &&
      drSat3rd.virupas === 15 &&
      chris4SthanaSripati.excludedEntities.Rahu.applicabilityStatus === 'NOT_APPLICABLE' &&
      chris4SthanaSripati.excludedEntities.Ketu.applicabilityStatus === 'NOT_APPLICABLE' &&
      chris4SthanaSripati.excludedEntities.Ascendant.applicabilityStatus === 'NOT_APPLICABLE',
    'CS-P2 Test 2 failed: Sthana subcomponents or Issue #1 Kendradi/Drekkana separation invalid'
  );
  canonicalStrengthPhase2TestsPassed.push('2_sthana_subcomponents_panchadha_kendradi_drekkana');

  // CS-P2 Test 3: Dig Bala — Chris 4 Placidus vs Equal-90° delta & Issue #2 wraparound defect probe
  const chris4DigPlacidus = computeDigBala(chris4LayerBStrengthInputs, {
    conventionId: 'DIG_BALA_PLACIDUS_ANGLES',
  });
  const wrapProbeMercury = inspectDigBalaNonCircularDefect('Mercury', 359, 2); // powerless H7 at 2°, planet at 359° -> arc 3° (1V), naive |359-2|/3 = 119V (>60V violation!)
  assert(
    Math.abs((chris4DigPlacidus.byPlanet.Sun.rawResult ?? 0) - 24.2670586) < 0.05 &&
      Math.abs((chris4DigPlacidus.byPlanet.Moon.rawResult ?? 0) - 32.9398903) < 0.05 &&
      Math.abs((chris4DigPlacidus.byPlanet.Saturn.rawResult ?? 0) - 1.4798339) < 0.05 &&
      Math.abs((chris4DigPlacidus.variantComparisons.Sun.placidusMinusEqual90Virupas ?? 0) - 2.35) < 0.15 &&
      wrapProbeMercury.canonicalDigBalaVirupas === 1 &&
      wrapProbeMercury.rangeViolationDetected === true &&
      wrapProbeMercury.naiveNonCircularVirupas === 119 &&
      chris4DigPlacidus.excludedEntities.Rahu.applicabilityStatus === 'NOT_APPLICABLE',
    'CS-P2 Test 3 failed: Dig Bala Chris 4 match or Issue #2 non-circular defect check failed'
  );
  canonicalStrengthPhase2TestsPassed.push('3_dig_bala_chris4_equal90_and_wraparound_defect_probe');

  // CS-P2 Test 4: Kala Bala — Chris 4 subcomponents + variants + Yuddha transfer + missing solar/declination blocking
  const chris4Kala = computeKalaBala(chris4LayerBStrengthInputs);
  const chris4KalaMidnightAlt = computeKalaBala(chris4LayerBStrengthInputs, {
    pakshaConventionId: 'KALA_PAKSHA_MERCURY_ALWAYS_BENEFIC',
    tribhagaConventionId: 'KALA_TRIBHAGA_NO_JUPITER_CONSTANT',
    abdaMasaVaraHoraConventionId: 'KALA_VARSHA_MASA_DINA_HORA_MIDNIGHT',
    ayanaConventionId: 'KALA_AYANA_TRUE_OBLIQUITY',
    natonnataConventionId: 'KALA_NATONNATA_LOCAL_MEAN_CLOCK',
  });
  const chris4KalaKaliAlt = computeKalaBala(chris4LayerBStrengthInputs, {
    abdaMasaVaraHoraConventionId: 'KALA_VARSHA_MASA_AHARGANA_KALI',
  });
  const blockedSolarKala = computeKalaBala(missingSolarResolved);
  // Synthetic Graha Yuddha test: Mars (lat +1.5°, lon 120.2°) vs Saturn (lat -0.4°, lon 120.6°) within 0.4° (< 1.0°)
  const warBundle = JSON.parse(JSON.stringify(chris4LayerBStrengthInputs)) as typeof chris4LayerBStrengthInputs;
  warBundle.planets.Mars.siderealLonDeg = 120.2;
  warBundle.planets.Mars.eclipticLatitudeDeg = 1.5;
  warBundle.planets.Saturn.siderealLonDeg = 120.6;
  warBundle.planets.Saturn.eclipticLatitudeDeg = -0.4;
  const warCompiled = compileCanonicalShadbala(warBundle);
  // Same war pair missing latitude MUST block instead of guessing
  const warMissingLatBundle = JSON.parse(JSON.stringify(warBundle)) as typeof chris4LayerBStrengthInputs;
  warMissingLatBundle.planets.Saturn.eclipticLatitudeDeg = null;
  const warMissingLatCompiled = compileCanonicalShadbala(warMissingLatBundle);
  assert(
    Math.abs((chris4Kala.byPlanet.Sun.natonnata.rawResult ?? 0) - 24.5368) < 0.05 &&
      chris4Kala.byPlanet.Mercury.natonnata.rawResult === 60 &&
      Math.abs((chris4Kala.byPlanet.Moon.paksha.rawResult ?? 0) - 102.654337) < 0.01 &&
      Math.abs((chris4Kala.byPlanet.Mercury.paksha.rawResult ?? 0) - 8.672832) < 0.01 &&
      Math.abs((chris4KalaMidnightAlt.byPlanet.Mercury.paksha.rawResult ?? 0) - 51.327168) < 0.01 &&
      chris4Kala.byPlanet.Mars.tribhaga.rawResult === 60 &&
      chris4Kala.byPlanet.Jupiter.tribhaga.rawResult === 60 &&
      chris4KalaMidnightAlt.byPlanet.Jupiter.tribhaga.rawResult === 0 &&
      chris4Kala.byPlanet.Saturn.abda.rawResult === 15 &&
      chris4Kala.byPlanet.Sun.masa.rawResult === 30 &&
      chris4Kala.byPlanet.Mars.vara.rawResult === 45 &&
      chris4Kala.byPlanet.Sun.hora.rawResult === 60 &&
      chris4Kala.byPlanet.Sun.abdaMasaVaraHora.rawResult === 90 &&
      chris4KalaMidnightAlt.byPlanet.Mercury.vara.rawResult === 45 &&
      chris4KalaKaliAlt.byPlanet.Moon.abda.rawResult === 15 &&
      chris4KalaKaliAlt.byPlanet.Mars.masa.rawResult === 30 &&
      Math.abs((chris4Kala.byPlanet.Sun.ayana.rawResult ?? 0) - 1.483304) < 0.02 &&
      blockedSolarKala.byPlanet.Sun.natonnata.applicabilityStatus === 'BLOCKED_MISSING_INPUT' &&
      blockedSolarKala.byPlanet.Sun.tribhaga.applicabilityStatus === 'BLOCKED_MISSING_INPUT' &&
      blockedSolarKala.byPlanet.Sun.vara.applicabilityStatus === 'BLOCKED_MISSING_INPUT' &&
      blockedSolarKala.byPlanet.Sun.hora.applicabilityStatus === 'BLOCKED_MISSING_INPUT' &&
      blockedSolarKala.byPlanet.Sun.total.applicabilityStatus === 'PARTIALLY_CALCULATED' &&
      blockedSolarKala.byPlanet.Sun.total.rawResult === null &&
      warCompiled.families.kala.planetaryWarsDetected.length === 1 &&
      warCompiled.families.kala.planetaryWarsDetected[0].winner === 'Mars' &&
      warCompiled.families.kala.planetaryWarsDetected[0].loser === 'Saturn' &&
      (warCompiled.families.kala.byPlanet.Mars.yuddha.rawResult ?? 0) > 0 &&
      (warCompiled.families.kala.byPlanet.Saturn.yuddha.rawResult ?? 0) < 0 &&
      Math.abs(
        (warCompiled.families.kala.byPlanet.Mars.yuddha.rawResult ?? 0) +
          (warCompiled.families.kala.byPlanet.Saturn.yuddha.rawResult ?? 0)
      ) < 1e-9 &&
      warMissingLatCompiled.families.kala.byPlanet.Mars.yuddha.applicabilityStatus === 'BLOCKED_MISSING_INPUT' &&
      warMissingLatCompiled.byPlanet.Mars.applicabilityStatus === 'PARTIALLY_CALCULATED' &&
      warMissingLatCompiled.byPlanet.Mars.totalVirupas === null,
    `CS-P2 Test 4 failed: Kala Bala Chris 4, missing solar blocking, or Yuddha war resolution check failed`
  );
  canonicalStrengthPhase2TestsPassed.push('4_kala_subcomponents_sankranti_yuddha_and_missing_input_blocks');

  // CS-P2 Test 5: Cheshta Bala — Tara Graha Meeus Cheshta Kendra (not isRetrograde boolean) & Issue #3 luminary separation
  const chris4Cheshta = computeCheshtaBala(chris4LayerBStrengthInputs);
  const missingTropBundle = JSON.parse(JSON.stringify(chris4LayerBStrengthInputs)) as typeof chris4LayerBStrengthInputs;
  missingTropBundle.planets.Mars.tropicalLonDeg = null;
  missingTropBundle.planets.Mars.siderealLonDeg = null;
  const missingTropCheshta = computeCheshtaBala(missingTropBundle);
  assert(
    Math.abs((chris4Cheshta.byPlanetShadbala.Mercury.rawResult ?? 0) - 28.66566) < 0.02 &&
      Math.abs((chris4Cheshta.byPlanetShadbala.Venus.rawResult ?? 0) - 3.99249) < 0.02 &&
      Math.abs((chris4Cheshta.byPlanetShadbala.Mars.rawResult ?? 0) - 23.07926) < 0.02 &&
      Math.abs((chris4Cheshta.byPlanetShadbala.Jupiter.rawResult ?? 0) - 16.47100) < 0.02 &&
      Math.abs((chris4Cheshta.byPlanetShadbala.Saturn.rawResult ?? 0) - 10.61417) < 0.02 &&
      chris4Cheshta.byPlanetShadbala.Mars.intermediateValues.isRetrogradeBooleanNotSubstituted === true &&
      Math.abs((chris4Cheshta.byPlanetShadbala.Moon.rawResult ?? 0) - 51.32717) < 0.01 &&
      Math.abs((chris4Cheshta.byPlanetIshtaKashta.Sun.rawResult ?? 0) - 58.96763) < 0.05 &&
      chris4Cheshta.luminaryVariantComparisons.Sun.zeroStrictVirupas === 0 &&
      chris4Cheshta.luminaryVariantComparisons.Moon.zeroStrictVirupas === 0 &&
      missingTropCheshta.byPlanetShadbala.Mars.applicabilityStatus === 'BLOCKED_MISSING_INPUT' &&
      chris4Cheshta.excludedEntities.Rahu.applicabilityStatus === 'NOT_APPLICABLE',
    'CS-P2 Test 5 failed: Tara Graha Cheshta Kendra or Issue #3 luminary separation check failed'
  );
  canonicalStrengthPhase2TestsPassed.push('5_cheshta_tara_graha_and_issue3_luminary_separation');

  // CS-P2 Test 6: Naisargika Bala exact rational 60 * k / 7 & chart-time invariance
  const nais1 = computeNaisargikaBala(chris4LayerBStrengthInputs);
  const nais2 = computeNaisargikaBala(resolvedFromUtcIso);
  assert(
    nais1.byPlanet.Sun.rawResult === 60 &&
      nais1.byPlanet.Moon.rawResult === (60 * 6) / 7 &&
      nais1.byPlanet.Venus.rawResult === (60 * 5) / 7 &&
      nais1.byPlanet.Jupiter.rawResult === (60 * 4) / 7 &&
      nais1.byPlanet.Mercury.rawResult === (60 * 3) / 7 &&
      nais1.byPlanet.Mars.rawResult === (60 * 2) / 7 &&
      nais1.byPlanet.Saturn.rawResult === (60 * 1) / 7 &&
      nais1.byPlanet.Moon.rawResult === nais2.byPlanet.Moon.rawResult &&
      nais1.byPlanet.Saturn.rawResult === NAISARGIKA_BALA_VIRUPAS.Saturn &&
      nais1.excludedEntities.Ketu.applicabilityStatus === 'NOT_APPLICABLE',
    'CS-P2 Test 6 failed: Naisargika exact 60*k/7 constants or chart invariance failed'
  );
  canonicalStrengthPhase2TestsPassed.push('6_naisargika_exact_rational_and_chart_invariance');

  // CS-P2 Test 7: Drik Bala — BPHS continuous aspect curve, 3/10, 4/8, 5/9, unclamped negatives, & Chris 4 parity
  const drik7thFull = computeParashariBaseDrishtiVirupas(180);
  const drikQuarter = computeParashariBaseDrishtiVirupas(60); // 15V
  const drikThreeQuarter = computeParashariBaseDrishtiVirupas(120); // 30V
  const drikMars4th = computeSingleAspectDrishti('Mars', 0, 90, 'DRIK_BALA_PARASHARI_SPECIAL_ASPECTS');
  const drikJup5th = computeSingleAspectDrishti('Jupiter', 0, 120, 'DRIK_BALA_PARASHARI_SPECIAL_ASPECTS');
  const drikSat3rd = computeSingleAspectDrishti('Saturn', 0, 60, 'DRIK_BALA_PARASHARI_SPECIAL_ASPECTS');
  const drikSat10th = computeSingleAspectDrishti('Saturn', 0, 270, 'DRIK_BALA_PARASHARI_SPECIAL_ASPECTS');
  const chris4DrikClamped = computeDrikBala(chris4LayerBStrengthInputs, {
    conventionId: 'DRIK_BALA_PARASHARI_SPECIAL_ASPECTS',
  });
  const chris4DrikUnclamped = computeDrikBala(chris4LayerBStrengthInputs, {
    conventionId: 'DRIK_BALA_UNCLAMPED_SPECIAL_ADDITION',
  });
  assert(
    drik7thFull === 60 &&
      drikQuarter === 15 &&
      drikThreeQuarter === 30 &&
      drikMars4th.rawDrishtiVirupas === 60 &&
      drikJup5th.rawDrishtiVirupas === 60 &&
      drikSat3rd.rawDrishtiVirupas === 60 &&
      drikSat10th.rawDrishtiVirupas === 60 &&
      Math.abs((chris4DrikClamped.byPlanet.Sun.rawResult ?? 0) - 8.393336) < 0.005 &&
      Math.abs((chris4DrikClamped.byPlanet.Moon.rawResult ?? 0) - (-29.761212)) < 0.005 &&
      (chris4DrikClamped.byPlanet.Moon.rawResult ?? 0) < 0 &&
      Math.abs((chris4DrikClamped.byPlanet.Mercury.rawResult ?? 0) - 13.849673) < 0.005 &&
      Math.abs((chris4DrikClamped.byPlanet.Venus.rawResult ?? 0) - 9.930281) < 0.005 &&
      Math.abs((chris4DrikClamped.byPlanet.Mars.rawResult ?? 0) - 12.769606) < 0.005 &&
      Math.abs((chris4DrikClamped.byPlanet.Jupiter.rawResult ?? 0) - (-26.2986)) < 0.02 &&
      Math.abs((chris4DrikUnclamped.byPlanet.Jupiter.rawResult ?? 0) - (-29.392932)) < 0.005 &&
      Math.abs((chris4DrikClamped.byPlanet.Saturn.rawResult ?? 0) - 15.212461) < 0.005 &&
      (chris4DrikClamped.byPlanet.Moon.intermediateValues.pairwiseContributions as unknown[]).length === 6 &&
      chris4DrikClamped.excludedEntities.Ascendant.applicabilityStatus === 'NOT_APPLICABLE',
    'CS-P2 Test 7 failed: Drik Bala Parashari curve, special aspects, unclamped negatives, or Chris 4 check failed'
  );
  canonicalStrengthPhase2TestsPassed.push('7_drik_bala_parashari_curve_specials_and_negative_preservation');

  // CS-P2 Test 8: Complete 6-Family Shadbala Compiler — Chris 4 completeness, partial subtotal non-promotion & node exclusion
  const chris4ShadbalaFull = compileCanonicalShadbala(chris4LayerBStrengthInputs);
  const partialSolarShadbala = compileCanonicalShadbala(missingSolarResolved);
  const all7CompleteChris4 = CLASSICAL_STRENGTH_PLANETS.every(
    (p) =>
      chris4ShadbalaFull.byPlanet[p].applicabilityStatus === 'COMPLETE' &&
      chris4ShadbalaFull.byPlanet[p].totalVirupas !== null &&
      chris4ShadbalaFull.byPlanet[p].totalRupas === virupaToRupa(chris4ShadbalaFull.byPlanet[p].totalVirupas!) &&
      chris4ShadbalaFull.byPlanet[p].totalVirupasRecord.empiricalStatus === 'not_validated'
  );
  assert(
    all7CompleteChris4 &&
      chris4ShadbalaFull.excludedEntities.Rahu.applicabilityStatus === 'NOT_APPLICABLE' &&
      chris4ShadbalaFull.excludedEntities.Rahu.rawResult === null &&
      chris4ShadbalaFull.excludedEntities.Ketu.applicabilityStatus === 'NOT_APPLICABLE' &&
      chris4ShadbalaFull.excludedEntities.Ketu.rawResult === null &&
      chris4ShadbalaFull.excludedEntities.Ascendant.applicabilityStatus === 'NOT_APPLICABLE' &&
      chris4ShadbalaFull.excludedEntities.Ascendant.rawResult === null &&
      partialSolarShadbala.byPlanet.Sun.applicabilityStatus === 'PARTIALLY_CALCULATED' &&
      partialSolarShadbala.byPlanet.Sun.totalVirupas === null &&
      partialSolarShadbala.byPlanet.Sun.totalRupas === null &&
      (partialSolarShadbala.byPlanet.Sun.knownComponentSubtotalVirupas ?? 0) > 0 &&
      partialSolarShadbala.byPlanet.Sun.missingOrBlockedFamilies.includes('kala'),
    'CS-P2 Test 8 failed: Shadbala compiler full Chris 4 aggregation, partial-total null safety, or Rahu/Ketu/Asc exclusion failed'
  );
  canonicalStrengthPhase2TestsPassed.push('8_shadbala_compiler_full_partial_safety_and_exclusions');

  console.log(
    `Canonical Strength Phase 2 (S04) Verification Suite: ALL ${canonicalStrengthPhase2TestsPassed.length}/8 TESTS PASSED.`
  );

  // 4j. Canonical Strength Calculation Engine — Phase 3 (S05–S07): Bhavabala, Ishta/Kashta, Thresholds, Traces & 3-Tier Projections
  console.log('\n--- Canonical Strength Phase 3 (S05–S07) Verification Suite ---');
  const canonicalStrengthPhase3TestsPassed: string[] = [];

  // CS-P3 Test 1: HouseGeometryContract & Issue #1/#6 Sripati vs AstroWay Placidus Midpoint Reconciliation
  const chris4Engine = compileCanonicalStrengthEngine(chris4LayerBStrengthInputs);
  const chris4AstroWayUnclampedEngine = compileCanonicalStrengthEngine(chris4LayerBStrengthInputs, {
    bhavabala: {
      houseSystem: 'placidus_midpoint_astroway',
      drishti: {
        conventionId: 'BHAVABALA_DRISHTI_UNCLAMPED_SPECIAL',
        mercuryAlwaysBenefic: true,
      },
    },
  });
  const geomRec = chris4Engine.bhavabala.houseGeometry.reconciliation;
  const h1Sri = chris4Engine.bhavabala.houseGeometry.bySystem.sripati_bhava.houses[1];
  const h1Aw = chris4Engine.bhavabala.houseGeometry.bySystem.placidus_midpoint_astroway.houses[1];
  const h1Swing = chris4Engine.bhavabala.sripatiVsAstroWayHouse1Swing;
  assert(
    hasStrengthConvention('HOUSE_GEOMETRY_PLACIDUS_MIDPOINT_ASTROWAY') &&
      hasStrengthConvention('BHAVABALA_BHAVADHIPATI_BPHS') &&
      hasStrengthConvention('BHAVABALA_DIG_BPHS_SIGN_NATURE') &&
      hasStrengthConvention('BHAVABALA_DRISHTI_BPHS') &&
      hasStrengthConvention('CANONICAL_STRENGTH_TRACE_V1') &&
      h1Sri.houseSign === 'Scorpio' &&
      h1Sri.houseLord === 'Mars' &&
      Math.abs((h1Sri.bhavaMadhya ?? 0) - 225.1875) < 0.05 &&
      h1Sri.ascendantMcRelationship.isH1MadhyaEqualAscendant === true &&
      h1Aw.houseSign === 'Sagittarius' &&
      h1Aw.houseLord === 'Jupiter' &&
      Math.abs((h1Aw.bhavaMadhya ?? 0) - 240.34) < 0.05 &&
      h1Aw.ascendantMcRelationship.isH1MadhyaEqualAscendant === false &&
      geomRec.house1Summary.signDiverges === true &&
      geomRec.house1Summary.lordDiverges === true &&
      (h1Swing?.bhavadhipatiSwingVirupas ?? 0) > 100,
    `CS-P3 Test 1 failed: Issue #1/#6 House 1 geometry reconciliation mismatch`
  );
  canonicalStrengthPhase3TestsPassed.push('1_house_geometry_reconciliation_issue1_and_issue6');

  // CS-P3 Test 2: Bhavabala (BAB + BDB + BDrB), Nara/Jalacara/Chatushpada/Keeta, Drishti parity & Partial Dependency Guard
  const digNaraSag1 = computeSingleHouseBhavaDigBala(1, 240.34); // Sagittarius 0.34° -> Nara -> H1=60V
  const digChatSag2 = computeSingleHouseBhavaDigBala(1, 258.0); // Sagittarius 18° -> Chatushpada -> powerless H4 -> H1=30V
  const digCap1 = classifySignNatureForBhavaDigBala(275.0); // Capricorn 5° -> Chatushpada
  const digCap2 = classifySignNatureForBhavaDigBala(290.0); // Capricorn 20° -> Jalacara
  const digKeetaH1 = computeSingleHouseBhavaDigBala(1, 225.19); // Scorpio -> Keeta -> powerless H1=0V
  const partialStrengthEngine = compileCanonicalStrengthEngine(missingSolarResolved);
  // Under missing solar inputs, Sun/Mercury etc. Kala is PARTIALLY_CALCULATED -> house ruled by Sun (H10 Leo) MUST be PARTIALLY_CALCULATED with totalVirupas=null
  const awBhavaH1 = chris4AstroWayUnclampedEngine.bhavabala.canonical.byHouse[1];
  const awBhavaH3 = chris4AstroWayUnclampedEngine.bhavabala.canonical.byHouse[3];
  const awBhavaH7 = chris4AstroWayUnclampedEngine.bhavabala.canonical.byHouse[7];
  const canBhavaH1 = chris4Engine.bhavabala.canonical.byHouse[1];
  assert(
    digNaraSag1.virupas === 60 &&
      digNaraSag1.classification.signClass === 'nara' &&
      digChatSag2.virupas === 30 &&
      digChatSag2.classification.signClass === 'chatushpada' &&
      digCap1.signClass === 'chatushpada' &&
      digCap2.signClass === 'jalacara' &&
      digKeetaH1.virupas === 0 &&
      digKeetaH1.classification.signClass === 'keeta' &&
      awBhavaH1.components.bhavaDigVirupas === 60 &&
      Math.abs((awBhavaH1.components.bhavaDrishtiVirupas ?? 0) - 10.67) < 0.05 &&
      Math.abs((awBhavaH3.components.bhavaDrishtiVirupas ?? 0) - 3.33) < 0.05 &&
      Math.abs((awBhavaH7.components.bhavaDrishtiVirupas ?? 0) - 85.07) < 0.05 &&
      canBhavaH1.isHouseHealthIndex === false &&
      canBhavaH1.classicalBoundaryDisclaimer.includes('NOT a House Health Index') &&
      CLASSICAL_STRENGTH_HOUSES.every((h) => chris4Engine.bhavabala.canonical.byHouse[h].applicabilityStatus === 'COMPLETE') &&
      partialStrengthEngine.bhavabala.canonical.byHouse[1].applicabilityStatus === 'PARTIALLY_CALCULATED' &&
      partialStrengthEngine.bhavabala.canonical.byHouse[1].totalVirupas === null &&
      partialStrengthEngine.bhavabala.canonical.byHouse[1].missingOrBlockedComponents.includes('bhavadhipati') &&
      partialStrengthEngine.bhavabala.canonical.byHouse[1].knownComponentSubtotalVirupas !== null,
    `CS-P3 Test 2 failed: Bhavabala sign-nature, Chris 4 Drishti parity, non-HHI marker, or partial dependency propagation failed`
  );
  canonicalStrengthPhase3TestsPassed.push('2_bhavabala_sign_nature_drishti_and_dependency_propagation');

  // CS-P3 Test 3: Ishta/Kashta Phala [0, 60] domain validation, Issue #3 separation, & I+K != 60
  let caughtOutOfRangeIshta = false;
  try {
    computeGeometricIshtaKashta(65, 30);
  } catch (err) {
    if (err instanceof CanonicalStrengthMathError && err.code === 'OUT_OF_RANGE') {
      caughtOutOfRangeIshta = true;
    }
  }
  const geoCheck = computeGeometricIshtaKashta(19.81195232427141, 58.96762605993115); // Sun Chris 4
  const zeroCheshtaCollapseEngine = compileCanonicalStrengthEngine(chris4LayerBStrengthInputs, {
    shadbala: {
      cheshta: {
        shadbalaLuminaryConventionId: 'CHESHTA_LUMINARY_ZERO_STRICT',
        ishtaKashtaLuminaryConventionId: 'CHESHTA_LUMINARY_BPHS_28_4_KENDRA',
      },
    },
  });
  const forcedShadbalaCheshtaCollapse = computeIshtaKashtaPhala(zeroCheshtaCollapseEngine.shadbala, {
    cheshtaSourceMode: 'shadbala_cheshta',
  });
  assert(
    caughtOutOfRangeIshta &&
      Math.abs(geoCheck.ishtaVirupas - 34.17987) < 0.001 &&
      Math.abs(geoCheck.kashtaVirupas - 6.44120) < 0.001 &&
      geoCheck.sumEquals60 === false &&
      (zeroCheshtaCollapseEngine.ishtaKashta.byPlanet.Sun.value?.ishtaVirupas ?? 0) > 30 &&
      zeroCheshtaCollapseEngine.ishtaKashta.byPlanet.Sun.shadbalaCheshtaCollapseRisk === true &&
      forcedShadbalaCheshtaCollapse.byPlanet.Sun.value?.ishtaVirupas === 0 &&
      zeroCheshtaCollapseEngine.ishtaKashta.excludedEntities.Rahu.applicabilityStatus === 'NOT_APPLICABLE' &&
      zeroCheshtaCollapseEngine.ishtaKashta.excludedEntities.Ascendant.applicabilityStatus === 'NOT_APPLICABLE',
    'CS-P3 Test 3 failed: Ishta/Kashta domain guard, geometric calculation, or Issue #3 separation check failed'
  );
  canonicalStrengthPhase3TestsPassed.push('3_ishta_kashta_domain_guard_and_issue3_separation');

  // CS-P3 Test 4: Minimum Strength Thresholds — BPHS 6.5R vs Modern 5.0R Sun pass/fail reversal (Issue #5)
  const syntheticSun58 = evaluateSinglePlanetMinimumStrength('Sun', 348, 'MIN_STRENGTH_BPHS_6_5_SUN'); // 5.8 Rupas
  const syntheticSun58Modern = evaluateSinglePlanetMinimumStrength('Sun', 348, 'MIN_STRENGTH_MODERN_5_0_SUN');
  assert(
    syntheticSun58.canonicalRupas === 5.8 &&
      syntheticSun58.requiredRupas === 6.5 &&
      syntheticSun58.meetsThreshold === false &&
      syntheticSun58.bphs6_5Comparison.meetsThreshold === false &&
      syntheticSun58.modern5_0Comparison.meetsThreshold === true &&
      syntheticSun58.flipsPassFailBetween5_0And6_5 === true &&
      syntheticSun58Modern.meetsThreshold === true &&
      syntheticSun58.isPlanetaryHealthIndex === false &&
      syntheticSun58.isProbabilityMetric === false &&
      Math.abs(syntheticSun58.ratio - 5.8 / 6.5) < 1e-9 &&
      partialStrengthEngine.minimumStrength.byPlanet.Sun.applicabilityStatus === 'PARTIALLY_CALCULATED' &&
      partialStrengthEngine.minimumStrength.byPlanet.Sun.evaluation === null &&
      chris4Engine.minimumStrength.excludedEntities.Ketu.applicabilityStatus === 'NOT_APPLICABLE',
    'CS-P3 Test 4 failed: Minimum threshold 5.0 vs 6.5 reversal or non-probability semantics check failed'
  );
  canonicalStrengthPhase3TestsPassed.push('4_minimum_strength_bphs_vs_modern_sun_reversal');

  // CS-P3 Test 5: Hierarchical Calculation Traces, Non-Averaged Variant Diffs & Selective Uncertainty
  const sunTrace = chris4Engine.diagnostics.shadbalaTracesByPlanet.Sun;
  const h1Trace = chris4Engine.diagnostics.bhavabalaTracesByHouse[1];
  const naisTracePartial = partialStrengthEngine.diagnostics.shadbalaTracesByPlanet.Sun.children.find((c) =>
    c.nodeId.endsWith(':naisargika')
  );
  const kalaTracePartial = partialStrengthEngine.diagnostics.shadbalaTracesByPlanet.Sun.children.find((c) =>
    c.nodeId.endsWith(':kala')
  );
  assert(
    sunTrace.children.length === 6 &&
      sunTrace.children[0].children.length === 5 && // Sthana 5 subcomponents
      sunTrace.children[2].children.length === 9 && // Kala 9 subcomponents
      h1Trace.children.length === 3 && // BAB + BDB + BDrB
      chris4Engine.diagnostics.variantDiffs.length >= 10 &&
      chris4Engine.diagnostics.variantDiffs.every((d) => d.averagedAcrossVariants === false) &&
      chris4Engine.diagnostics.uncertainty.blanketDowngradeApplied === false &&
      naisTracePartial?.applicabilityStatus === 'COMPLETE' &&
      kalaTracePartial?.applicabilityStatus === 'PARTIALLY_CALCULATED' &&
      partialStrengthEngine.diagnostics.uncertainty.byPlanet.Sun.unaffectedInvariantComponents.includes('naisargika_bala') &&
      partialStrengthEngine.diagnostics.uncertainty.byPlanet.Sun.affectedComponentsByMissingInput.includes('kala.natonnata'),
    'CS-P3 Test 5 failed: Calculation trace hierarchy, variant diffs, or selective uncertainty propagation failed'
  );
  canonicalStrengthPhase3TestsPassed.push('5_traces_variant_diffs_and_selective_uncertainty');

  // CS-P3 Test 6: 3-Tier Projections Discipline (`focused_consumption` < `normalized_canonical` < `expanded_diagnostic` & ID resolution)
  const focusedJson = JSON.stringify(chris4Engine.tiers.focused_consumption);
  const normalizedJson = JSON.stringify(chris4Engine.tiers.normalized_canonical);
  const expandedJson = JSON.stringify(chris4Engine.tiers.expanded_diagnostic);
  const sunRefId = chris4Engine.tiers.focused_consumption.planetStrengths.Sun.shadbalaRecordRef;
  const h1RefId = chris4Engine.tiers.focused_consumption.houseStrengths[1].bhavabalaRecordRef;
  assert(
    chris4Engine.tiers.focused_consumption.isPlanetaryHealthIndex === false &&
      chris4Engine.tiers.focused_consumption.isHouseHealthIndex === false &&
      chris4Engine.tiers.focused_consumption.excludedNonClassicalEntities.Rahu === 'NOT_APPLICABLE' &&
      Boolean(chris4Engine.tiers.normalized_canonical.recordsById[sunRefId]) &&
      Boolean(chris4Engine.tiers.normalized_canonical.recordsById[h1RefId]) &&
      focusedJson.length < normalizedJson.length &&
      normalizedJson.length < expandedJson.length &&
      !focusedJson.includes('"children"') &&
      !normalizedJson.includes('"variantDiffs"'),
    `CS-P3 Test 6 failed: 3-tier sizing or reference integrity failed (focused=${focusedJson.length}, norm=${normalizedJson.length}, exp=${expandedJson.length})`
  );
  canonicalStrengthPhase3TestsPassed.push('6_three_tier_projection_discipline_and_ref_integrity');

  console.log(
    `Canonical Strength Phase 3 (S05–S07) Verification Suite: ALL ${canonicalStrengthPhase3TestsPassed.length}/6 TESTS PASSED.`
  );

  // 4k. Canonical Strength Calculation Engine — Phase 4 (S08): V1/V2 Synthetic Verification (15 Edge Cases) & Chris 4 Multi-Reference Reconciliation
  console.log('\n--- Canonical Strength Phase 4 (S08) Verification & Reconciliation Suite ---');
  const canonicalStrengthPhase4TestsPassed: string[] = [];

  const syntheticSuite = runCanonicalStrengthSyntheticVerificationSuite();
  for (const c of syntheticSuite.cases) {
    assert(
      c.passed,
      `CS-P4 Synthetic Case ${c.caseId} FAILED: ${c.failureMessages.join(' | ')}`
    );
  }
  assert(
    syntheticSuite.totalCases === 15 &&
      syntheticSuite.passedCount === 15 &&
      syntheticSuite.failedCount === 0 &&
      syntheticSuite.allPassed === true &&
      syntheticSuite.empiricalStatus === 'not_validated',
    `CS-P4 Synthetic Suite expected 15/15 passing cases, got ${syntheticSuite.passedCount}/${syntheticSuite.totalCases}`
  );
  canonicalStrengthPhase4TestsPassed.push(
    `1_v1_v2_synthetic_15_edge_cases_suite_${syntheticSuite.passedCount}_of_${syntheticSuite.totalCases}`
  );

  const chris4ExportPathP4 = path.resolve(
    process.cwd(),
    'scripts/fixtures/charts/chris-4-birth-chart_8e64429a.json'
  );
  const chris4ExportJsonP4 = JSON.parse(fs.readFileSync(chris4ExportPathP4, 'utf8')) as {
    shadBalaSummary?: Record<string, Record<string, unknown>>;
    shadbala?: { planets?: Array<Record<string, unknown>> };
  };
  const chris4Reconciliation = buildChris4ReconciliationReport(chris4LayerBStrengthInputs, {
    astroWayRaw: sanitizedChris4Bundle.layerA,
    freeAstroApiSummary: chris4ExportJsonP4.shadBalaSummary ?? null,
    legacyShadbala: chris4ExportJsonP4.shadbala ?? null,
    pyJhoraReference: {
      status: 'absent_in_workspace',
      notes: [
        'AstroWay OpenAPI v2.383.19 notes Abda/Masa lords and Yuddha Bala remain open against PyJHora 62-chart reference; /vedic/bhavabala carries x-quality=yellow.',
      ],
    },
    swissEphReference: {
      status: 'astronomical_positions_only_in_workspace',
      notes: [
        'Swiss Ephemeris validates astronomical coordinates, obliquity, and sunrise/sunset ONLY — never classical Shadbala or Bhavabala rules.',
      ],
    },
  });

  const recMer = chris4Reconciliation.planetReconciliation.find((r) => r.planet === 'Mercury')!;
  const recJup = chris4Reconciliation.planetReconciliation.find((r) => r.planet === 'Jupiter')!;
  const recSun = chris4Reconciliation.planetReconciliation.find((r) => r.planet === 'Sun')!;
  const recMoon = chris4Reconciliation.planetReconciliation.find((r) => r.planet === 'Moon')!;
  const recH1 = chris4Reconciliation.houseBhavabalaReconciliation.find((h) => h.houseNumber === 1)!;

  assert(
    chris4Reconciliation.empiricalStatus === 'not_validated' &&
      chris4Reconciliation.planetReconciliation.length === 7 &&
      chris4Reconciliation.houseBhavabalaReconciliation.length === 12 &&
      chris4Reconciliation.referenceComparison.alignmentChecklist.length === 10 &&
      chris4Reconciliation.referenceComparison.toleranceRules.length === CANONICAL_COMPONENT_TOLERANCE_RULES.length &&
      chris4Reconciliation.pyJhoraWorkspaceStatus.executableFixtureAvailable === false &&
      chris4Reconciliation.swissEphWorkspaceStatus.validatesAstronomicalEphemerisOnly === true &&
      chris4Reconciliation.swissEphWorkspaceStatus.validatesClassicalShadbalaRules === false &&
      chris4Reconciliation.astroWayAmvhConservationCheck.canonicalSumVirupas === 150 &&
      chris4Reconciliation.astroWayAmvhConservationCheck.astroWaySumVirupas === 150 &&
      chris4Reconciliation.astroWayAmvhConservationCheck.conservationAnomalyDetected === false &&
      Math.abs(recMer.sthana.canonical - (recMer.sthana.astroWay ?? 0)) < 0.05 &&
      Math.abs(recJup.drik.canonicalUnclampedVariant - (recJup.drik.astroWay ?? 0)) < 0.05 &&
      Math.abs(recJup.drik.canonical - (recJup.drik.astroWay ?? 0)) > 3.0 &&
      Math.abs(recSun.ishtaKashta.canonicalGeometricIshta - (recSun.ishtaKashta.astroWayGeometricIshta ?? 0)) < 0.05 &&
      Math.abs(recMoon.ishtaKashta.canonicalGeometricIshta - (recMoon.ishtaKashta.astroWayGeometricIshta ?? 0)) < 0.05 &&
      recH1.canonicalSripati.sign === 'Scorpio' &&
      recH1.canonicalSripati.lord === 'Mars' &&
      recH1.astroWayReported.sign === 'Sagittarius' &&
      recH1.astroWayReported.lord === 'Jupiter',
    'CS-P4 Test 2 failed: Chris 4 multi-reference reconciliation invariants mismatch'
  );
  canonicalStrengthPhase4TestsPassed.push('2_v3_chris4_multi_reference_reconciliation_and_alignment');

  // Verify standalone buildStrengthReferenceComparisonReport also enforces alignment & non-ground-truth policy
  const refCmpStandalone = buildStrengthReferenceComparisonReport(chris4LayerBStrengthInputs, {
    astroWayRaw: sanitizedChris4Bundle.layerA,
  });
  assert(
    refCmpStandalone.alignmentChecklist.length === 10 &&
      refCmpStandalone.empiricalStatus === 'not_validated' &&
      refCmpStandalone.deltaRows.some((r) => r.referenceProvider === 'PyJHora_Status' && r.category === 'unresolved'),
    'CS-P4 Test 3 failed: standalone reference comparison report validation failed'
  );
  canonicalStrengthPhase4TestsPassed.push('3_v3_alignment_first_discrepancy_taxonomy_and_pyjhora_gate');

  const chris4ReconcileOutPath = path.join(outDir, 'chris4-strength-reconciliation-report.json');
  fs.writeFileSync(
    chris4ReconcileOutPath,
    JSON.stringify(redactSecretsDeep(chris4Reconciliation), null, 2),
    'utf8'
  );
  console.log(`Chris 4 Strength Reconciliation Report -> ${chris4ReconcileOutPath}`);
  console.log(
    `Canonical Strength Phase 4 (S08) Verification Suite: ALL ${canonicalStrengthPhase4TestsPassed.length}/3 GATE GROUPS (15/15 Synthetic + Chris 4 V3 Reconciliation) PASSED.`
  );

  // 4l. Canonical Strength Calculation Engine — Phase 5 (S09): K01–K04 Analytical Kernel Integration & Canonical Selection Policy
  console.log('\n--- Canonical Strength Phase 5 (S09) K01–K04 Integration & Selection Policy Suite ---');
  const canonicalStrengthPhase5TestsPassed: string[] = [];

  // CS-P5 Test 1: Selection Policy Source Roles, Fallback/Gating, Non-Averaging & Zero-Coercion
  const chris4Policy = evaluateCanonicalStrengthSelectionPolicy(
    chris4Engine,
    sanitizedAwRawOnlyCompiled.layerBMaster
  );
  const partialPolicy = evaluateCanonicalStrengthSelectionPolicy(partialStrengthEngine, null);
  assert(
    chris4Policy.empiricalStatus === 'not_validated' &&
      chris4Policy.nonAveragingGuarantee === true &&
      chris4Policy.zeroCoercionGuarantee === true &&
      chris4Policy.shadbalaByPlanet.Mars.selectedRole === 'selected_analytical_input' &&
      chris4Policy.shadbalaByPlanet.Mars.selectedSourceKind === 'canonical_calculated' &&
      chris4Policy.shadbalaByPlanet.Mars.eligibleForCanonicalPrimary === true &&
      chris4Policy.shadbalaByPlanet.Mars.isProvisional === false &&
      chris4Policy.shadbalaByPlanet.Jupiter.selectedRole === 'selected_analytical_input' &&
      chris4Policy.shadbalaByPlanet.Sun.applicabilityStatus === 'COMPLETE' &&
      chris4Policy.shadbalaByPlanet.Sun.selectedRole === 'provisional_observation' &&
      chris4Policy.shadbalaByPlanet.Sun.eligibleForCanonicalPrimary === false &&
      chris4Policy.shadbalaByPlanet.Sun.isProvisional === true &&
      chris4Policy.shadbalaByPlanet.Moon.applicabilityStatus === 'COMPLETE' &&
      chris4Policy.shadbalaByPlanet.Moon.selectedRole === 'provisional_observation' &&
      chris4Policy.shadbalaByPlanet.Moon.eligibleForCanonicalPrimary === false &&
      chris4Policy.shadbalaByPlanet.Moon.isProvisional === true &&
      chris4Policy.shadbalaByPlanet.Sun.availableSources.some((s) => s.role === 'provisional_observation') &&
      chris4Policy.shadbalaByPlanet.Sun.availableSources.some((s) => s.role === 'provider_observation') &&
      chris4Policy.bhavabalaByHouse[1].selectedRole === 'selected_analytical_input' &&
      chris4Policy.bhavabalaByHouse[1].eligibleForCanonicalPrimary === true &&
      chris4Policy.bhavabalaByHouse[9].applicabilityStatus === 'COMPLETE' &&
      chris4Policy.bhavabalaByHouse[9].selectedRole === 'provisional_observation' &&
      chris4Policy.bhavabalaByHouse[9].eligibleForCanonicalPrimary === false &&
      chris4Policy.bhavabalaByHouse[10].applicabilityStatus === 'COMPLETE' &&
      chris4Policy.bhavabalaByHouse[10].selectedRole === 'provisional_observation' &&
      chris4Policy.bhavabalaByHouse[10].eligibleForCanonicalPrimary === false &&
      chris4Policy.bhavabalaByHouse[1].availableSources.some((s) => s.role === 'alternative_convention') &&
      chris4Policy.bhavabalaByHouse[1].availableSources.some((s) => s.role === 'provider_observation') &&
      chris4Policy.minimumStrengthByPlanet.Sun.availableSources.some((s) => s.role === 'alternative_convention') &&
      chris4Policy.datasetSummaries.shadbala.eligibleCount === 5 &&
      chris4Policy.datasetSummaries.shadbala.provisionalCount === 2 &&
      chris4Policy.datasetSummaries.bhavabala.eligibleCount === 10 &&
      chris4Policy.datasetSummaries.bhavabala.provisionalCount === 2 &&
      chris4Policy.excludedEntities.Rahu === 'NOT_APPLICABLE' &&
      chris4Policy.excludedEntities.Ketu === 'NOT_APPLICABLE' &&
      chris4Policy.excludedEntities.Ascendant === 'NOT_APPLICABLE' &&
      partialPolicy.shadbalaByPlanet.Sun.selectedRole === 'provisional_observation' &&
      partialPolicy.shadbalaByPlanet.Sun.selectedSourceKind === 'provisional_observation' &&
      partialPolicy.shadbalaByPlanet.Sun.eligibleForCanonicalPrimary === false &&
      partialPolicy.shadbalaByPlanet.Sun.isProvisional === true &&
      partialPolicy.datasetSummaries.shadbala.recommendedManifestState === 'provisional',
    'CS-P5 Test 1 failed: Canonical selection policy roles, methodological provisional ceiling, non-averaging, or partial gating invalid'
  );
  canonicalStrengthPhase5TestsPassed.push('1_selection_policy_roles_non_averaging_and_zero_coercion');

  // CS-P5 Test 2: Layer B & Layer C Attachment, Compact Tiers (no expanded_diagnostic) & Dataset Manifest Gating
  const awLayerC = prepareLayerCAnalyticalInput(sanitizedAwRawOnlyCompiled);
  const awManifestByKey = new Map(
    sanitizedAwRawOnlyCompiled.layerBMaster.datasetManifest.entries.map((d) => [d.key, d])
  );
  const awCsBundle = sanitizedAwRawOnlyCompiled.layerBMaster.canonicalStrength;
  assert(
    Boolean(awCsBundle) &&
      !('expanded_diagnostic' in (awCsBundle as unknown as Record<string, unknown>)) &&
      Boolean(awCsBundle?.normalized_canonical) &&
      Boolean(awCsBundle?.focused_consumption) &&
      Boolean(awCsBundle?.selectionPolicy) &&
      Boolean(awLayerC.natalInvariant.canonicalStrength) &&
      Boolean(sanitizedAwRawOnlyCompiled.layerBMaster.shadbalaReconciliation) &&
      Boolean(sanitizedAwRawOnlyCompiled.layerBMaster.providerExtendedDatasets?.ishtaKashtaPhala) &&
      awManifestByKey.get('canonical_shadbala')?.canonicalStatus === 'provisional' &&
      awManifestByKey.get('canonical_bhavabala')?.canonicalStatus === 'provisional' &&
      awManifestByKey.get('canonical_ishta_kashta')?.canonicalStatus === 'provisional' &&
      awManifestByKey.get('canonical_minimum_strength')?.canonicalStatus === 'provisional',
    'CS-P5 Test 2 failed: Layer B/C canonicalStrength attachment, raw preservation, or datasetManifest gating invalid'
  );
  canonicalStrengthPhase5TestsPassed.push('2_layerb_layerc_attachment_and_dataset_manifest_gating');

  // CS-P5 Test 3: K01 Ingestion, Provider Preservation, Partial Null Non-Coercion & Explicit Overlap Links
  const awK01 = pAwRaw.k01Repository;
  const k01CanShad = awK01.natalEvidence.filter((e) => e.observation.code === 'CANONICAL_SHADBALA_STRENGTH');
  const k01CanFam = awK01.natalEvidence.filter((e) => e.observation.code === 'CANONICAL_SHADBALA_FAMILY');
  const k01CanIk = awK01.natalEvidence.filter((e) => e.observation.code === 'CANONICAL_ISHTA_KASHTA_PHALA');
  const k01CanBb = awK01.natalEvidence.filter((e) => e.observation.code === 'CANONICAL_BHAVABALA_STRENGTH');
  const k01CanBbComp = awK01.natalEvidence.filter((e) => e.observation.code === 'CANONICAL_BHAVABALA_COMPONENT');
  const k01ProvShad = awK01.natalEvidence.filter((e) => e.observation.code === 'SHADBALA_MAJOR_SIX_BALA');
  const getEvMetric = (ev: (typeof k01CanShad)[number] | undefined, metric: string) =>
    ev?.measurements.find((m) => m.metric === metric)?.value;
  const k01OverlapWithCan = awK01.lineageGraph.overlapRelations.filter(
    (rel) =>
      rel.overlapType === 'partial_mathematical_overlap' &&
      rel.collapseRecommended === false &&
      [rel.evidenceIdA, rel.evidenceIdB].some((id) => k01CanShad.some((c) => c.evidenceId === id)) &&
      [rel.evidenceIdA, rel.evidenceIdB].some((id) => k01ProvShad.some((p) => p.evidenceId === id))
  );
  // Test partial/null K01 ingestion
  const partialLayerCClone = JSON.parse(JSON.stringify(awLayerC)) as typeof awLayerC;
  if (partialLayerCClone.natalInvariant.canonicalStrength) {
    partialLayerCClone.natalInvariant.canonicalStrength = {
      schemaVersion: partialStrengthEngine.schemaVersion,
      chartFingerprint: partialStrengthEngine.chartFingerprint,
      empiricalStatus: 'not_validated',
      normalized_canonical: partialStrengthEngine.tiers.normalized_canonical,
      focused_consumption: partialStrengthEngine.tiers.focused_consumption,
      selectionPolicy: partialPolicy,
    };
  }
  const partialK01Repo = buildAnalyticalEvidenceRepository(partialLayerCClone);
  const partialSunCanShad = partialK01Repo.natalEvidence.find(
    (e) => e.observation.code === 'CANONICAL_SHADBALA_STRENGTH' && e.subject.id === 'Sun'
  );
  assert(
    k01CanShad.length === 7 &&
      k01CanFam.length === 42 &&
      k01CanIk.length === 7 &&
      k01CanBb.length === 12 &&
      k01CanBbComp.length === 36 &&
      k01ProvShad.length === 7 &&
      k01CanShad.every(
        (e) =>
          typeof getEvMetric(e, 'calculation_id') === 'string' &&
          typeof getEvMetric(e, 'convention_id') === 'string' &&
          e.verification.empirical === 'not_validated'
      ) &&
      k01OverlapWithCan.length === 7 &&
      partialSunCanShad?.verification.computational === 'provisional' &&
      getEvMetric(partialSunCanShad, 'total_virupas') === null &&
      getEvMetric(partialSunCanShad, 'selection_source_role') === 'provisional_observation',
    'CS-P5 Test 3 failed: K01 canonical ingestion, provider overlap deduplication, or null non-coercion check failed'
  );
  canonicalStrengthPhase5TestsPassed.push('3_k01_canonical_ingestion_provider_overlap_and_null_safety');

  // CS-P5 Test 4: K02 Provenance, PHI Boundary, Rahu/Ketu/Asc Exclusions & Chris 4 FreeAstroAPI Canonical Fallback
  const awK02Sun = pAwRaw.k02State.subjectStates.Sun;
  const awK02Rahu = pAwRaw.k02State.subjectStates.Rahu;
  const awK02Asc = pAwRaw.k02State.subjectStates.Ascendant;
  const awK02SunShadRule = awK02Sun.ruleExecutions.find(
    (r) => r.ruleId === 'K02_CAPACITY_SHADBALA_RUPA_RATIO'
  );
  const awK02SunIkRule = awK02Sun.ruleExecutions.find(
    (r) => r.ruleId === 'K02_CAPACITY_ISHTA_KASHTA_BALANCE'
  );
  const chris4K02SunShadRule = pChris4.k02State.subjectStates.Sun.ruleExecutions.find(
    (r) => r.ruleId === 'K02_CAPACITY_SHADBALA_RUPA_RATIO'
  );
  const awSunCanRatioSignal = awK02Sun.dimensions.capacity.signals.find(
    (s) => s.signalKey === 'canonical_shadbala_bphs_rupa_ratio'
  );
  const awSunIkSignal = awK02Sun.dimensions.capacity.signals.find(
    (s) => s.signalKey === 'ishta_kashta_balance'
  );
  assert(
    (awK02SunShadRule?.status === 'applied' || awK02SunShadRule?.status === 'partially_applied') &&
      typeof awSunCanRatioSignal?.normalizedValue === 'number' &&
      (awK02SunShadRule?.emittedImpactIds.length ?? 0) > 0 &&
      (awK02SunIkRule?.status === 'applied' || awK02SunIkRule?.status === 'partially_applied') &&
      Boolean(awSunIkSignal) &&
      awK02Sun.overlays.reliability.empiricalStatus === 'not_validated' &&
      awK02Rahu.ruleExecutions.find((r) => r.ruleId === 'K02_CAPACITY_SHADBALA_RUPA_RATIO')?.status ===
        'not_applicable' &&
      awK02Asc.ruleExecutions.find((r) => r.ruleId === 'K02_CAPACITY_SHADBALA_RUPA_RATIO')?.status ===
        'not_applicable' &&
      (chris4K02SunShadRule?.status === 'applied' || chris4K02SunShadRule?.status === 'partially_applied'),
    'CS-P5 Test 4 failed: K02 canonical provenance, PHI boundary, exclusion, or Chris 4 fallback invalid'
  );
  canonicalStrengthPhase5TestsPassed.push('4_k02_provenance_phi_boundary_and_chris4_canonical_fallback');

  // CS-P5 Test 5: K03 Objective-Specific Authority (Never Auto-AC1, Overlap Guard, Provisional Ceilings & Strict Gate)
  const awK03Cears = pAwRaw.k03Authority.cearRecords;
  const awK03Strict = evaluateK03ContextualAuthority(pAwRaw.k01Repository, pAwRaw.k02State, {
    strictNonProvisional: true,
  });
  const jupCanShadId = k01CanShad.find((e) => e.subject.id === 'Jupiter')!.evidenceId;
  const jupProvShadId = k01ProvShad.find((e) => e.subject.id === 'Jupiter')!.evidenceId;
  const sunCanShadId = k01CanShad.find((e) => e.subject.id === 'Sun')!.evidenceId;
  const sunProvShadId = k01ProvShad.find((e) => e.subject.id === 'Sun')!.evidenceId;
  const sunNaisargikaEv = k01CanFam.find(
    (e) => e.subject.id === 'Sun' && getEvMetric(e, 'family') === 'naisargika'
  )!;
  const h1CanBbId = k01CanBb.find((e) => e.subject.id === 'H1')!.evidenceId;
  const h9CanBbId = k01CanBb.find((e) => e.subject.id === 'H9')!.evidenceId;
  const h10CanBbId = k01CanBb.find((e) => e.subject.id === 'H10')!.evidenceId;
  const cearJupCanCap = awK03Cears.find(
    (c) => c.evidenceId === jupCanShadId && c.objectiveId === 'planetary_quantitative_capacity'
  );
  const cearJupProvCap = awK03Cears.find(
    (c) => c.evidenceId === jupProvShadId && c.objectiveId === 'planetary_quantitative_capacity'
  );
  const cearJupCanPhi = awK03Cears.find(
    (c) => c.evidenceId === jupCanShadId && c.objectiveId === 'planetary_health_evidence'
  );
  const cearSunCanCap = awK03Cears.find(
    (c) => c.evidenceId === sunCanShadId && c.objectiveId === 'planetary_quantitative_capacity'
  );
  const cearSunProvCap = awK03Cears.find(
    (c) => c.evidenceId === sunProvShadId && c.objectiveId === 'planetary_quantitative_capacity'
  );
  const cearSunCanCapStrict = awK03Strict.cearRecords.find(
    (c) => c.evidenceId === sunCanShadId && c.objectiveId === 'planetary_quantitative_capacity'
  );
  const cearJupCanCapStrict = awK03Strict.cearRecords.find(
    (c) => c.evidenceId === jupCanShadId && c.objectiveId === 'planetary_quantitative_capacity'
  );
  const cearSunNaisStrict = awK03Strict.cearRecords.find(
    (c) => c.evidenceId === sunNaisargikaEv.evidenceId && c.objectiveId === 'planetary_quantitative_capacity'
  );
  const cearH1CanGov = awK03Cears.find(
    (c) => c.evidenceId === h1CanBbId && c.objectiveId === 'house_governance'
  );
  const cearH9CanGov = awK03Cears.find(
    (c) => c.evidenceId === h9CanBbId && c.objectiveId === 'house_governance'
  );
  const cearH10CanGovStrict = awK03Strict.cearRecords.find(
    (c) => c.evidenceId === h10CanBbId && c.objectiveId === 'house_governance'
  );
  const cearSunCanPhi = awK03Cears.find(
    (c) => c.evidenceId === sunCanShadId && c.objectiveId === 'planetary_health_evidence'
  );
  const partialK02 = evaluateK02FromRepository(partialK01Repo);
  const partialK03Default = evaluateK03ContextualAuthority(partialK01Repo, partialK02);
  const partialK03Strict = evaluateK03ContextualAuthority(partialK01Repo, partialK02, {
    strictNonProvisional: true,
  });
  const cearPartialDefault = partialK03Default.cearRecords.find(
    (c) => c.evidenceId === partialSunCanShad!.evidenceId && c.objectiveId === 'planetary_quantitative_capacity'
  );
  const cearPartialStrict = partialK03Strict.cearRecords.find(
    (c) => c.evidenceId === partialSunCanShad!.evidenceId && c.objectiveId === 'planetary_quantitative_capacity'
  );

  // Finite-value provisional CANONICAL_SHADBALA_STRENGTH (without competing provider overlap) tests AC4 -> AC6 gate
  const provisionalLumEngine = compileCanonicalStrengthEngine(
    sanitizedAwRawOnlyCompiled.layerBMaster,
    { shadbala: { cheshta: { shadbalaLuminaryConventionId: 'CHESHTA_LUMINARY_BPHS_28_4_KENDRA' } } }
  );
  const provisionalLumPolicy = evaluateCanonicalStrengthSelectionPolicy(provisionalLumEngine, null);
  const provLumLayerCClone = JSON.parse(JSON.stringify(awLayerC)) as typeof awLayerC;
  provLumLayerCClone.natalInvariant.shadbalaReconciliation = null;
  if (provLumLayerCClone.natalInvariant.canonicalStrength) {
    provLumLayerCClone.natalInvariant.canonicalStrength = {
      schemaVersion: provisionalLumEngine.schemaVersion,
      chartFingerprint: provisionalLumEngine.chartFingerprint,
      empiricalStatus: 'not_validated',
      normalized_canonical: provisionalLumEngine.tiers.normalized_canonical,
      focused_consumption: provisionalLumEngine.tiers.focused_consumption,
      selectionPolicy: provisionalLumPolicy,
    };
  }
  const provLumK01 = buildAnalyticalEvidenceRepository(provLumLayerCClone);
  const provLumSunCanShad = provLumK01.natalEvidence.find(
    (e) => e.observation.code === 'CANONICAL_SHADBALA_STRENGTH' && e.subject.id === 'Sun'
  );
  const provLumK02 = evaluateK02FromRepository(provLumK01);
  const provLumK03Default = evaluateK03ContextualAuthority(provLumK01, provLumK02);
  const provLumK03Strict = evaluateK03ContextualAuthority(provLumK01, provLumK02, {
    strictNonProvisional: true,
  });
  const cearProvDefault = provLumK03Default.cearRecords.find(
    (c) => c.evidenceId === provLumSunCanShad!.evidenceId && c.objectiveId === 'planetary_quantitative_capacity'
  );
  const cearProvStrict = provLumK03Strict.cearRecords.find(
    (c) => c.evidenceId === provLumSunCanShad!.evidenceId && c.objectiveId === 'planetary_quantitative_capacity'
  );

  assert(
    cearJupCanCap?.authorityClassification === 'AC2' &&
      cearJupCanPhi?.authorityClassification === 'AC2' &&
      cearJupCanCapStrict?.authorityClassification === 'AC2' &&
      cearJupProvCap?.authorityClassification === 'AC5' &&
      cearJupProvCap?.evidenceIndependenceInfo.doubleCountingGuardApplied === true &&
      cearSunCanCap?.authorityClassification === 'AC4' &&
      cearSunCanPhi?.authorityClassification === 'AC4' &&
      cearSunCanCapStrict?.authorityClassification === 'AC6' &&
      cearSunProvCap?.authorityClassification === 'AC5' &&
      cearSunProvCap?.evidenceIndependenceInfo.doubleCountingGuardApplied === true &&
      sunNaisargikaEv.verification.propagatedTrust === 'usable' &&
      sunNaisargikaEv.verification.methodological === 'classical_standard' &&
      cearSunNaisStrict?.authorityClassification === 'AC5' &&
      !awK03Cears.some(
        (c) =>
          (c.evidenceId === sunCanShadId || c.evidenceId === jupCanShadId || c.evidenceId === h1CanBbId) &&
          c.authorityClassification === 'AC1'
      ) &&
      cearH1CanGov?.authorityClassification === 'AC2' &&
      cearH9CanGov?.authorityClassification === 'AC4' &&
      cearH10CanGovStrict?.authorityClassification === 'AC6' &&
      cearPartialDefault?.authorityClassification === 'AC6' &&
      cearPartialDefault?.unresolvedPrerequisites.includes('missing_finite_metric:CANONICAL_SHADBALA_STRENGTH') &&
      cearPartialStrict?.authorityClassification === 'AC6' &&
      provLumSunCanShad?.verification.computational === 'provisional' &&
      typeof getEvMetric(provLumSunCanShad, 'total_virupas') === 'number' &&
      cearProvDefault?.authorityClassification === 'AC4' &&
      cearProvStrict?.authorityClassification === 'AC6',
    'CS-P5 Test 5 failed: K03 objective authority, methodological provisional gate, non-auto-AC1, zero-coercion AC6, or overlap guard invalid'
  );
  canonicalStrengthPhase5TestsPassed.push('5_k03_objective_authority_non_auto_ac1_and_provisional_gate');

  // CS-P5 Test 6: K04 NIG Entity Linkage, Zero Recursive Propagation & Focused Payload Efficiency Preserved
  const chris4Nig = pChris4.k04Relational.nig;
  const chris4NigSun = chris4Nig.nodes.find((n) => n.entityId === 'planet:Sun');
  const chris4NigH1 = chris4Nig.nodes.find((n) => n.entityId === 'house:vedic_lahiri:H1');
  const chris4CanShadSunId = pChris4.k01Repository.natalEvidence.find(
    (e) => e.observation.code === 'CANONICAL_SHADBALA_STRENGTH' && e.subject.id === 'Sun'
  )!.evidenceId;
  const chris4CanBbH1Id = pChris4.k01Repository.natalEvidence.find(
    (e) => e.observation.code === 'CANONICAL_BHAVABALA_STRENGTH' && e.subject.id === 'H1'
  )!.evidenceId;
  const effChris4 = analyzeBundleRepresentationEfficiency(pChris4, { normalizeVolatileFields: true });
  assert(
    Boolean(chris4NigSun?.sourceEvidenceIds.includes(chris4CanShadSunId)) &&
      Boolean(chris4NigH1?.sourceEvidenceIds.includes(chris4CanBbH1Id)) &&
      chris4Nig.verificationStats.unresolvedEvidenceRefCount === 0 &&
      chris4Nig.verificationStats.danglingEndpointCount === 0 &&
      !chris4Nig.edges.some((e) => (e.relationshipType as string).includes('strength_propagation')) &&
      effChris4.focusedToExpandedPercent < 15 &&
      pChris4.enrichmentProjection.epistemicGuarantees.circularDependencyDetected === false &&
      pChris4.manifest.deferredCapabilities.length === 8,
    `CS-P5 Test 6 failed: K04 NIG linkage, non-recursion, or focused efficiency=${effChris4.focusedToExpandedPercent}% invalid`
  );
  canonicalStrengthPhase5TestsPassed.push('6_k04_nig_linkage_non_recursion_and_focused_efficiency');

  console.log(
    `Canonical Strength Phase 5 (S09) Integration Suite: ALL ${canonicalStrengthPhase5TestsPassed.length}/6 TESTS PASSED.`
  );

  // 4m. Canonical Strength Calculation Engine — Phase 6 (S10): CS01–CS22 Acceptance Audit, V4 Regression & Performance Benchmarks
  console.log('\n--- Canonical Strength Phase 6 (S10) CS01–CS22 Acceptance & Performance Suite ---');
  const cs01To22Passed: string[] = [];

  // Recursive file walker helper for static hygiene checks in CS01 & CS22
  const walkFilesRecursive = (dirAbs: string): string[] => {
    if (!fs.existsSync(dirAbs)) return [];
    const results: string[] = [];
    for (const entry of fs.readdirSync(dirAbs, { withFileTypes: true })) {
      const full = path.join(dirAbs, entry.name);
      if (entry.isDirectory()) {
        results.push(...walkFilesRecursive(full));
      } else if (entry.isFile()) {
        results.push(full);
      }
    }
    return results;
  };

  // Benchmark single-chart compilation + lab summary + expanded diagnostic + multi-chart V4 sweep
  const utf8Encoder = new TextEncoder();
  const heapBeforeCanonicalBench = process.memoryUsage().heapUsed;
  const compileStartMs = performance.now();
  const benchEngine = compileCanonicalStrengthEngine(chris4LayerBStrengthInputs);
  const compileDurationMs = Number((performance.now() - compileStartMs).toFixed(3));

  const labSummaryStartMs = performance.now();
  const chris4LabSummary = buildCanonicalStrengthDiagnosticSummary({
    layerB: sanitizedAwRawOnlyCompiled.layerBMaster,
    layerA: sanitizedChris4Bundle.layerA,
    legacyChartJson: chris4ExportJsonP4,
  });
  const labSummaryDurationMs = Number((performance.now() - labSummaryStartMs).toFixed(3));

  const labExpandedStartMs = performance.now();
  const chris4LabExpanded = buildCanonicalStrengthExpandedBundle({
    layerB: sanitizedAwRawOnlyCompiled.layerBMaster,
    layerA: sanitizedChris4Bundle.layerA,
    legacyChartJson: chris4ExportJsonP4,
  });
  const labExpandedDurationMs = Number((performance.now() - labExpandedStartMs).toFixed(3));
  const standaloneAuditSnapshot = buildCanonicalStrengthStandaloneAuditSnapshot();
  const heapAfterCanonicalBench = process.memoryUsage().heapUsed;
  const canonicalBenchHeapDeltaBytes = heapAfterCanonicalBench - heapBeforeCanonicalBench;

  const csFocusedBytes = utf8Encoder.encode(JSON.stringify(benchEngine.tiers.focused_consumption)).length;
  const csNormalizedBytes = utf8Encoder.encode(JSON.stringify(benchEngine.tiers.normalized_canonical)).length;
  const csExpandedBytes = utf8Encoder.encode(JSON.stringify(benchEngine.tiers.expanded_diagnostic)).length;
  const labSummaryBytes = utf8Encoder.encode(JSON.stringify(chris4LabSummary)).length;
  const labExpandedBundleBytes = utf8Encoder.encode(JSON.stringify(chris4LabExpanded)).length;

  // CS01: Zero node:* imports across v2Engine & analyticalKernel + empiricalStatus === 'not_validated'
  const v2EngineFiles = walkFilesRecursive(path.resolve(process.cwd(), 'server/services/v2Engine')).filter((f) =>
    f.endsWith('.ts')
  );
  const kernelFiles = walkFilesRecursive(path.resolve(process.cwd(), 'server/services/analyticalKernel')).filter((f) =>
    f.endsWith('.ts')
  );
  const nodeBuiltinHits = [...v2EngineFiles, ...kernelFiles].filter((f) => {
    const src = fs.readFileSync(f, 'utf8');
    return /['"]node:[^'"]+['"]|\bfrom\s+['"](fs|path|os|crypto|child_process|stream|buffer|util)['"]/.test(src);
  });
  assert(
    nodeBuiltinHits.length === 0 && benchEngine.empiricalStatus === 'not_validated',
    `CS01 failed: found node:* imports=${JSON.stringify(nodeBuiltinHits)} or empiricalStatus=${benchEngine.empiricalStatus}`
  );
  cs01To22Passed.push('CS01_pure_ts_web_standards_and_empirical_boundary');

  // CS02: Temporal resolution (UTC/local invariance, pre-sunrise Chris 4 Mangalavara, 24-Hora, polar/missing blocking)
  assert(
    canonicalStrengthPhase1TestsPassed.includes('7_chris4_pre_sunrise_weekday_rollover_and_non_mutation') &&
      canonicalStrengthPhase1TestsPassed.includes('8_utc_vs_local_birth_instant_invariance') &&
      canonicalStrengthPhase1TestsPassed.includes('9_polar_and_missing_sunrise_explicit_blocking'),
    'CS02 failed: temporal resolution invariants missing'
  );
  cs01To22Passed.push('CS02_temporal_resolution_pre_sunrise_hora_and_polar_blocking');

  // CS03: Mathematical primitives & R07 parity
  assert(
    canonicalStrengthPhase1TestsPassed.includes('1_angular_normalization_and_wraparound') &&
      canonicalStrengthPhase1TestsPassed.includes('2_shortest_vs_directed_circular_arc_separation') &&
      canonicalStrengthPhase1TestsPassed.includes('3_virupa_rupa_exact_precision_and_no_negative_clamping') &&
      canonicalStrengthPhase1TestsPassed.includes('4_explicit_non_finite_rejection') &&
      canonicalStrengthPhase1TestsPassed.includes('5_r07_math_primitive_registration_and_execution'),
    'CS03 failed: mathematical primitive or R07 parity invariants missing'
  );
  cs01To22Passed.push('CS03_mathematical_primitives_and_r07_registry_parity');

  // CS04: Frozen Convention Registry & strict rejection of unregistered IDs
  assert(
    canonicalStrengthPhase1TestsPassed.includes('6_strength_convention_registry_and_strict_lookup') &&
      Object.isFrozen(STRENGTH_CONVENTION_REGISTRY),
    'CS04 failed: Convention Registry freeze or strict lookup failed'
  );
  cs01To22Passed.push('CS04_frozen_convention_registry_zero_silent_fallback');

  // CS05: Non-mutating input resolver & component availability audit (incl. FreeAstroAPI Layer C)
  assert(
    canonicalStrengthPhase1TestsPassed.includes('10_input_availability_audit_and_layer_c_compatibility'),
    'CS05 failed: non-mutating input resolution or FreeAstroAPI Layer C compatibility failed'
  );
  cs01To22Passed.push('CS05_non_mutating_input_resolver_and_component_availability');

  // CS06: Sthana 5 subcomponents + Issue #1 Kendradi & Panchadha vs Natural separation
  assert(
    canonicalStrengthPhase2TestsPassed.includes('1_sthana_uchcha_exact_and_357_0_wraparound') &&
      canonicalStrengthPhase2TestsPassed.includes('2_sthana_subcomponents_panchadha_kendradi_drekkana'),
    'CS06 failed: Sthana Bala subcomponents or Issue #1 separation failed'
  );
  cs01To22Passed.push('CS06_sthana_5_subcomponents_and_issue1_separation');

  // CS07: Dig Bala Placidus vs Equal-90 & Issue #2 inspectDigBalaNonCircularDefect
  assert(
    canonicalStrengthPhase2TestsPassed.includes('3_dig_bala_chris4_equal90_and_wraparound_defect_probe'),
    'CS07 failed: Dig Bala Placidus vs Equal-90 or wraparound defect check failed'
  );
  cs01To22Passed.push('CS07_dig_bala_placidus_equal90_and_wraparound_probe');

  // CS08: Kala 9 subcomponents + 150V AMVH conservation + Graha Yuddha + missing solar blocking
  assert(
    canonicalStrengthPhase2TestsPassed.includes('4_kala_subcomponents_sankranti_yuddha_and_missing_input_blocks') &&
      chris4Reconciliation.astroWayAmvhConservationCheck.conservationAnomalyDetected === false,
    'CS08 failed: Kala 9 subcomponents, AMVH conservation, or Graha Yuddha failed'
  );
  cs01To22Passed.push('CS08_kala_9_subcomponents_amvh_yuddha_and_solar_blocking');

  // CS09: Cheshta Tara Graha Meeus Chesta Kendra + Issue #3 luminary separation
  assert(
    canonicalStrengthPhase2TestsPassed.includes('5_cheshta_tara_graha_and_issue3_luminary_separation'),
    'CS09 failed: Cheshta Tara Graha or Issue #3 luminary separation failed'
  );
  cs01To22Passed.push('CS09_cheshta_tara_graha_and_issue3_luminary_separation');

  // CS10: Naisargika exact 60*k/7 & Drik signed continuous curves / unclamped variant
  assert(
    canonicalStrengthPhase2TestsPassed.includes('6_naisargika_exact_rational_and_chart_invariance') &&
      canonicalStrengthPhase2TestsPassed.includes('7_drik_bala_parashari_curve_specials_and_negative_preservation'),
    'CS10 failed: Naisargika or Drik Bala checks failed'
  );
  cs01To22Passed.push('CS10_naisargika_exact_rational_and_drik_signed_curves');

  // CS11: 6-Family Shadbala compiler partial subtotal null-safety & Rahu/Ketu/Ascendant NOT_APPLICABLE
  assert(
    canonicalStrengthPhase2TestsPassed.includes('8_shadbala_compiler_full_partial_safety_and_exclusions'),
    'CS11 failed: Shadbala compiler partial-total null safety or exclusions failed'
  );
  cs01To22Passed.push('CS11_shadbala_compiler_null_safety_and_node_exclusions');

  // CS12: House Geometry 4-system reconciliation (Sripati vs Placidus midpoint AstroWay H1 swing)
  assert(
    canonicalStrengthPhase3TestsPassed.includes('1_house_geometry_reconciliation_issue1_and_issue6'),
    'CS12 failed: House geometry reconciliation failed'
  );
  cs01To22Passed.push('CS12_house_geometry_4_system_reconciliation');

  // CS13: Bhavabala (BAB + BDB + BDrB) strict canonical lord dependency & isHouseHealthIndex === false
  assert(
    canonicalStrengthPhase3TestsPassed.includes('2_bhavabala_sign_nature_drishti_and_dependency_propagation'),
    'CS13 failed: Bhavabala dependency propagation or non-HHI check failed'
  );
  cs01To22Passed.push('CS13_bhavabala_lord_dependency_and_non_hhi');

  // CS14: Ishta/Kashta [0,60] bounds, I+K != 60, collapse risk, non-PHI, non-probability
  assert(
    canonicalStrengthPhase3TestsPassed.includes('3_ishta_kashta_domain_guard_and_issue3_separation') &&
      benchEngine.ishtaKashta.byPlanet.Sun.value?.isPlanetaryHealthIndex === false &&
      benchEngine.ishtaKashta.byPlanet.Sun.value?.isProbabilityMetric === false,
    'CS14 failed: Ishta/Kashta bounds or non-PHI/non-probability check failed'
  );
  cs01To22Passed.push('CS14_ishta_kashta_bounds_collapse_risk_and_non_probability');

  // CS15: Minimum thresholds (6.5R vs 5.0R Sun reversal) & MINIMUM_STRENGTH_SEMANTIC_DISCLAIMER
  assert(
    canonicalStrengthPhase3TestsPassed.includes('4_minimum_strength_bphs_vs_modern_sun_reversal') &&
      Boolean(benchEngine.minimumStrength.byPlanet.Sun.evaluation?.semanticDisclaimer),
    'CS15 failed: Minimum threshold Sun reversal or semantic disclaimer missing'
  );
  cs01To22Passed.push('CS15_minimum_thresholds_sun_reversal_and_disclaimer');

  // CS16: Calculation traces, averagedAcrossVariants === false, blanketDowngradeApplied === false
  assert(
    canonicalStrengthPhase3TestsPassed.includes('5_traces_variant_diffs_and_selective_uncertainty'),
    'CS16 failed: Calculation traces or non-averaging uncertainty failed'
  );
  cs01To22Passed.push('CS16_traces_non_averaging_and_selective_uncertainty');

  // CS17: 3-tier byte containment (focused < normalized < expanded) & ID ref integrity
  assert(
    canonicalStrengthPhase3TestsPassed.includes('6_three_tier_projection_discipline_and_ref_integrity') &&
      csFocusedBytes < csNormalizedBytes &&
      csNormalizedBytes < csExpandedBytes &&
      labSummaryBytes < labExpandedBundleBytes &&
      !('expanded_diagnostic' in (chris4LabSummary as unknown as Record<string, unknown>)),
    'CS17 failed: 3-tier byte containment or diagnostic separation failed'
  );
  cs01To22Passed.push('CS17_three_tier_byte_containment_and_id_refs');

  // CS18: V1/V2 synthetic 15/15 + V3 Chris 4 reconciliation & PyJHora/SwissEph boundaries
  assert(
    canonicalStrengthPhase4TestsPassed.length === 3 &&
      standaloneAuditSnapshot.syntheticVerificationReport.passedCount === 15 &&
      standaloneAuditSnapshot.syntheticVerificationReport.totalCases === 15 &&
      standaloneAuditSnapshot.empiricalStatus === 'not_validated',
    'CS18 failed: V1/V2 synthetic 15/15 or V3 Chris 4 reconciliation failed'
  );
  cs01To22Passed.push('CS18_v1_v2_15_of_15_v3_chris4_and_external_boundaries');

  // CS19: Selection policy roles, K03 non-auto-AC1, zero-coercion AC6, overlap AC5, strict gate, K04 NIG
  assert(
    canonicalStrengthPhase5TestsPassed.includes('1_selection_policy_roles_non_averaging_and_zero_coercion') &&
      canonicalStrengthPhase5TestsPassed.includes('2_layerb_layerc_attachment_and_dataset_manifest_gating') &&
      canonicalStrengthPhase5TestsPassed.includes('3_k01_canonical_ingestion_provider_overlap_and_null_safety') &&
      canonicalStrengthPhase5TestsPassed.includes('5_k03_objective_authority_non_auto_ac1_and_provisional_gate') &&
      canonicalStrengthPhase5TestsPassed.includes('6_k04_nig_linkage_non_recursion_and_focused_efficiency'),
    'CS19 failed: Selection policy, K01-K04 authority/NIG checks missing'
  );
  cs01To22Passed.push('CS19_selection_policy_k01_k03_authority_and_k04_nig');

  // CS20: Backward compatibility (shadbala_bphs_rupa_ratio, ishta_kashta_balance, canonical_shadbala_bphs_rupa_ratio)
  assert(
    canonicalStrengthPhase5TestsPassed.includes('4_k02_provenance_phi_boundary_and_chris4_canonical_fallback'),
    'CS20 failed: K02 backward compatibility signals failed'
  );
  cs01To22Passed.push('CS20_k02_backward_compatibility_and_chris4_fallback');

  // CS21: Multi-chart V4 regression (all 6 real/synthetic fixtures) + Laboratory Summary/Expanded/Audit + all 8 Issue Register dispositions
  const v4MultiChartStartMs = performance.now();
  const v4MultiChartSummaries: Array<{
    fixtureId: string;
    shadbalaCompletePlanets: number;
    shadbalaPartialPlanets: number;
    bhavabalaCompleteHouses: number;
    bhavabalaPartialHouses: number;
    empiricalStatus: string;
  }> = [];
  for (const fx of realChartFixtures) {
    const resolvedFx = resolveCanonicalStrengthInputs(fx.source);
    const engineFxA = compileCanonicalStrengthEngine(resolvedFx);
    const engineFxB = compileCanonicalStrengthEngine(resolvedFx);
    // Strict determinism check across repeated invocations (strip timestamp-sensitive trace/run fields only if any, here deterministic strings!)
    assert(
      JSON.stringify(engineFxA.tiers.focused_consumption) ===
        JSON.stringify(engineFxB.tiers.focused_consumption) &&
        JSON.stringify(engineFxA.tiers.normalized_canonical) ===
          JSON.stringify(engineFxB.tiers.normalized_canonical) &&
        engineFxA.empiricalStatus === 'not_validated',
      `CS21 failed: non-deterministic output or invalid empiricalStatus on fixture ${fx.id}`
    );
    const shadComp = CLASSICAL_STRENGTH_PLANETS.filter(
      (p) => engineFxA.shadbala.byPlanet[p].applicabilityStatus === 'COMPLETE'
    ).length;
    const shadPart = CLASSICAL_STRENGTH_PLANETS.filter(
      (p) => engineFxA.shadbala.byPlanet[p].applicabilityStatus !== 'COMPLETE'
    ).length;
    const bhavaComp = CLASSICAL_STRENGTH_HOUSES.filter(
      (h) => engineFxA.bhavabala.canonical.byHouse[h].applicabilityStatus === 'COMPLETE'
    ).length;
    const bhavaPart = CLASSICAL_STRENGTH_HOUSES.filter(
      (h) => engineFxA.bhavabala.canonical.byHouse[h].applicabilityStatus !== 'COMPLETE'
    ).length;
    // FreeAstroAPI export fixtures & AstroWay raw/hybrid must compute canonical strength cleanly
    assert(
      shadComp + shadPart === 7 &&
        bhavaComp + bhavaPart === 12 &&
        engineFxA.tiers.focused_consumption.isPlanetaryHealthIndex === false &&
        engineFxA.tiers.focused_consumption.isHouseHealthIndex === false,
      `CS21 failed: fixture ${fx.id} invalid completeness totals`
    );
    v4MultiChartSummaries.push({
      fixtureId: fx.id,
      shadbalaCompletePlanets: shadComp,
      shadbalaPartialPlanets: shadPart,
      bhavabalaCompleteHouses: bhavaComp,
      bhavabalaPartialHouses: bhavaPart,
      empiricalStatus: engineFxA.empiricalStatus,
    });
  }
  const v4MultiChartDurationMs = Number((performance.now() - v4MultiChartStartMs).toFixed(3));
  assert(
    v4MultiChartSummaries.length === 6 &&
      ISSUE_REGISTER_DISPOSITIONS.length === 8 &&
      chris4LabSummary.issueRegisterDispositions.length === 8 &&
      chris4LabExpanded.expanded_diagnostic.shadbalaTracesByPlanet.Sun.children.length === 6 &&
      standaloneAuditSnapshot.issueRegisterDispositions.length === 8,
    'CS21 failed: 6-chart V4 sweep, 8 Issue Register dispositions, or Lab expanded/summary mismatch'
  );
  cs01To22Passed.push('CS21_multi_chart_v4_regression_and_admin_lab_builders');

  // CS22: Privacy & Epistemic Boundary (zero fixture leaks in public/ or dist/, empiricalStatus === 'not_validated' everywhere)
  const forbiddenFixturePatterns = [
    'astroway-chris4-sanitized.json',
    'v2-offline-verification-fixtures.json',
    'chris-4-birth-chart',
    'chris-new-birth-chart',
    'chris-3-birth-chart',
  ];
  const publicFiles = walkFilesRecursive(path.resolve(process.cwd(), 'public'));
  const distFiles = walkFilesRecursive(path.resolve(process.cwd(), 'dist'));
  const leakedPublicOrDist = [...publicFiles, ...distFiles].filter((f) =>
    forbiddenFixturePatterns.some((pat) => f.includes(pat))
  );
  assert(
    leakedPublicOrDist.length === 0 &&
      chris4LabSummary.empiricalStatus === 'not_validated' &&
      chris4LabExpanded.empiricalStatus === 'not_validated' &&
      standaloneAuditSnapshot.empiricalStatus === 'not_validated',
    `CS22 failed: fixture leak detected=${JSON.stringify(leakedPublicOrDist)}`
  );
  cs01To22Passed.push('CS22_privacy_fixture_boundary_and_not_validated_epistemic_lock');

  const canonicalStrengthPhase6Benchmarks = {
    environment: 'local_node_wall_clock_distinct_from_cloudflare_worker_cpu',
    compileSingleChartMs: compileDurationMs,
    buildLabSummaryMs: labSummaryDurationMs,
    buildLabExpandedBundleMs: labExpandedDurationMs,
    v4SixChartSweepMs: v4MultiChartDurationMs,
    nodeHeapDeltaBytes: canonicalBenchHeapDeltaBytes,
    serializedBytes: {
      focused_consumption: csFocusedBytes,
      normalized_canonical: csNormalizedBytes,
      expanded_diagnostic: csExpandedBytes,
      lab_summary_payload: labSummaryBytes,
      lab_expanded_bundle_payload: labExpandedBundleBytes,
    },
    v4MultiChartSummaries,
  };

  console.log(
    `Canonical Strength Phase 6 (S10) CS01–CS22 Acceptance Suite: ALL ${cs01To22Passed.length}/22 CRITERIA PASSED.`
  );
  console.log(
    `  Benchmarks (Local Node): compile=${compileDurationMs}ms, labSummary=${labSummaryDurationMs}ms, labExpanded=${labExpandedDurationMs}ms, V4(6 charts)=${v4MultiChartDurationMs}ms, heapDelta=${canonicalBenchHeapDeltaBytes} B`
  );
  console.log(
    `  Serialized Tiers (UTF-8 Bytes): focused=${csFocusedBytes} B < normalized=${csNormalizedBytes} B < expanded=${csExpandedBytes} B (labSummary=${labSummaryBytes} B, labExpandedBundle=${labExpandedBundleBytes} B)`
  );

  // Package 05 Phase 1 Verification Suite
  console.log('>>> Running Package 05 Phase 1 Verification Suite (R01, R03, R07, R08, Status Contracts & Uncertainty Bridge)...');
  const executionStatuses = [
    'applicable_and_executed',
    'applicable_categorical_only',
    'applicable_numerically_uncalibrated',
    'partially_executed',
    'not_applicable',
    'qualification_failed',
    'qualification_indeterminate',
    'blocked_missing_inputs',
    'blocked_incompatible_methodology',
    'excluded_by_provisional_policy',
    'unresolved',
    'deferred_to_subsequent_capability',
  ];
  assert(executionStatuses.length === 12, 'Package 05 Phase 1 failed: exact 12 execution statuses required');

  const multRes = evaluateRuleMathModel('candidate_reinforcement_multiplier', 10, { multiplier: 1.2 });
  assert(multRes.valid && multRes.normalizedValue === 12, 'Package 05 Phase 1 failed: candidate_reinforcement_multiplier math error');

  const attRes = evaluateRuleMathModel('candidate_attenuation_factor', 100, { attenuationM: 0.2 });
  assert(attRes.valid && attRes.normalizedValue === 80, 'Package 05 Phase 1 failed: candidate_attenuation_factor math error');

  const capRes = evaluateRuleMathModel('candidate_limitation_cap', 50, { capC: 40 });
  assert(capRes.valid && capRes.normalizedValue === 40, 'Package 05 Phase 1 failed: candidate_limitation_cap math error');

  const compRes = evaluateRuleMathModel('competing_influence_triple', 75, { challengeC: 25 });
  assert(compRes.valid && compRes.normalizedValue === 50 && compRes.r07Output?.combinedIntensity === 100, 'Package 05 Phase 1 failed: competing_influence_triple math error');

  const p05RecId = buildPackage05RecordId('K05', 'R03_INT_MODIFICATION_LEDGER_I02', 'Sun');
  assert(p05RecId.startsWith('rec_k05_'), 'Package 05 Phase 1 failed: buildPackage05RecordId format error');

  const r01Snap = getR01RegistrySnapshot();
  const r03Snap = getR03RegistrySnapshot();
  const r08Snap = getR08RegistrySnapshot();
  assert(r01Snap.totalRules > 0 && r03Snap.totalRules > 0, 'Package 05 Phase 1 failed: R01 or R03 registry empty');

  const uncertRes = evaluateSelectiveUncertainty([], awK01);
  assert(uncertRes.trustCeiling === 'usable', 'Package 05 Phase 1 failed: uncertainty bridge baseline check');

  console.log('>>> Package 05 Phase 1 Verification Suite: ALL CRITERIA PASSED.');

  // Package 05 Phase 2 Verification Suite (K05 Core: I01, PML, State Transitions, Target Isolation, Ordering)
  console.log('>>> Running Package 05 Phase 2 Verification Suite (K05 I01, Non-Destructive Transitions, PML, Ordering)...');

  // 1. Kleene 3-valued truth table & 14 target properties checks
  assert(
    INTERACTION_TARGET_PROPERTIES.length === 17 &&
      K05_TARGET_FAMILY_IDS.length === 12 &&
      kleeneAnd(true, 'indeterminate') === 'indeterminate' &&
      kleeneAnd(false, 'indeterminate') === false &&
      kleeneOr(true, 'indeterminate') === true &&
      kleeneOr(false, 'indeterminate') === 'indeterminate' &&
      evaluateKleeneAndAll([true, true, 'indeterminate']) === 'indeterminate' &&
      evaluateKleeneAndAll([true, false, 'indeterminate']) === false &&
      evaluateKleeneMandatoryAndAlternative([true], [true, 'indeterminate']) === true &&
      evaluateKleeneMandatoryAndAlternative(['indeterminate'], [true, true]) === 'indeterminate' &&
      evaluateKleeneMandatoryAndAlternative([false], [true, true]) === false,
    'Package 05 Phase 2 failed: Kleene 3-valued truth table mismatch'
  );

  // Snapshot K01 & K02 deeply BEFORE K05 execution to prove zero mutation
  const k01BeforeJson = JSON.stringify(pChris4.k01Repository);
  const k02BeforeJson = JSON.stringify(pChris4.k02State);
  const k03BeforeJson = JSON.stringify(pChris4.k03Authority);
  const k04BeforeJson = JSON.stringify(pChris4.k04Relational);

  // Synthetic I01 probes + non-commutative ordering + duplicate guard test
  const probeOps: InteractionCandidateOperation[] = [
    {
      candidateKey: 'probe_op_contrib_sun',
      ruleId: 'R03_PROBE_CONTRIBUTION_ADDITION',
      ruleVersion: '1.0.0',
      mechanism: 'I02',
      sourceEntity: { type: 'planet', id: 'planet:Jupiter', name: 'Jupiter' },
      targetEntity: { type: 'planet', id: 'planet:Sun', name: 'Sun' },
      targetEntityKind: 'planet',
      targetProperty: 'operating_condition',
      phaseRank: 3,
      dependencyDepth: 1,
      ruleOrder: 50,
      inputDependencyMode: 'requiresModifiedInput',
      operationClass: 'contribution_addition',
      sourceEvidenceIds: ['probe_ev_contrib_1'],
      qualifyingEvidenceIds: ['probe_ev_contrib_1'],
      mathModelRef: 'candidate_reinforcement_multiplier',
      mutuallyExclusiveWith: [],
      precedenceOver: [],
      chartFrame: 'vedic_lahiri',
      description: 'Synthetic reinforcement probe (R=1.2) on Sun operating_condition.',
      categoricalOutcome: 'probe_reinforced',
      independentSupportOrCompensation: ['synthetic_support_channel'],
      unresolvedPrerequisites: [],
      syntheticProbeConfig: { baselineNumericValue: 100, multiplier: 1.2 },
    },
    {
      candidateKey: 'probe_op_atten_sun',
      ruleId: 'R03_PROBE_ATTENUATION_SUPPRESSION',
      ruleVersion: '1.0.0',
      mechanism: 'I02',
      sourceEntity: { type: 'planet', id: 'planet:Saturn', name: 'Saturn' },
      targetEntity: { type: 'planet', id: 'planet:Sun', name: 'Sun' },
      targetEntityKind: 'planet',
      targetProperty: 'operating_condition',
      phaseRank: 3,
      dependencyDepth: 1,
      ruleOrder: 51,
      inputDependencyMode: 'requiresModifiedInput',
      operationClass: 'attenuation_suppression',
      sourceEvidenceIds: ['probe_ev_atten_1'],
      qualifyingEvidenceIds: ['probe_ev_atten_1'],
      mathModelRef: 'candidate_attenuation_factor',
      mutuallyExclusiveWith: [],
      precedenceOver: [],
      chartFrame: 'vedic_lahiri',
      description: 'Synthetic attenuation probe (m=0.2) on Sun operating_condition.',
      categoricalOutcome: 'probe_attenuated',
      independentSupportOrCompensation: [],
      unresolvedPrerequisites: [],
      syntheticProbeConfig: { baselineNumericValue: 100, attenuationM: 0.2 },
    },
    // Intentional duplicate with same ruleId + sourceEvidenceId + targetEntity + targetProperty (different candidateKey)
    {
      candidateKey: 'probe_op_atten_sun_dup',
      ruleId: 'R03_PROBE_ATTENUATION_SUPPRESSION',
      ruleVersion: '1.0.0',
      mechanism: 'I02',
      sourceEntity: { type: 'planet', id: 'planet:Saturn', name: 'Saturn' },
      targetEntity: { type: 'planet', id: 'planet:Sun', name: 'Sun' },
      targetEntityKind: 'planet',
      targetProperty: 'operating_condition',
      phaseRank: 3,
      dependencyDepth: 1,
      ruleOrder: 51,
      inputDependencyMode: 'requiresModifiedInput',
      operationClass: 'attenuation_suppression',
      sourceEvidenceIds: ['probe_ev_atten_1'],
      qualifyingEvidenceIds: ['probe_ev_atten_1'],
      mathModelRef: 'candidate_attenuation_factor',
      mutuallyExclusiveWith: [],
      precedenceOver: [],
      chartFrame: 'vedic_lahiri',
      description: 'Duplicate attenuation modifier attempt (must be rejected cleanly).',
      categoricalOutcome: 'probe_attenuated',
      independentSupportOrCompensation: [],
      unresolvedPrerequisites: [],
      syntheticProbeConfig: { baselineNumericValue: 100, attenuationM: 0.2 },
    },
    // Non-commutative cap probe (A' = min(A, 110)) vs reinforcement (100 * 1.2 = 120):
    // min(100 * 1.2, 110) = 110 vs min(100, 110) * 1.2 = 120!
    {
      candidateKey: 'probe_op_cap_sun',
      ruleId: 'R03_PROBE_LIMITATION_CAP',
      ruleVersion: '1.0.0',
      mechanism: 'I02',
      sourceEntity: { type: 'planet', id: 'planet:Mars', name: 'Mars' },
      targetEntity: { type: 'planet', id: 'planet:Sun', name: 'Sun' },
      targetEntityKind: 'planet',
      targetProperty: 'operating_condition',
      phaseRank: 3,
      dependencyDepth: 1,
      ruleOrder: 52,
      inputDependencyMode: 'requiresModifiedInput',
      operationClass: 'limitation_cap',
      sourceEvidenceIds: ['probe_ev_cap_1'],
      qualifyingEvidenceIds: ['probe_ev_cap_1'],
      mathModelRef: 'candidate_limitation_cap',
      mutuallyExclusiveWith: [],
      precedenceOver: [],
      chartFrame: 'vedic_lahiri',
      description: 'Synthetic limitation cap probe (C=110) on Sun operating_condition.',
      categoricalOutcome: 'probe_capped',
      independentSupportOrCompensation: [],
      unresolvedPrerequisites: [],
      syntheticProbeConfig: { baselineNumericValue: 100, capC: 110 },
    },
  ];

  const k05Chris4 = evaluateK05Core(
    pChris4.k01Repository,
    pChris4.k02State,
    pChris4.k03Authority,
    pChris4.k04Relational,
    {
      customQualificationProbes: [
        {
          probeId: 'probe_a_and_b_or_c_pass',
          ruleId: 'R01_QUAL_CONFIGURATION_YOGA_OR_DOSHA',
          targetEntity: { type: 'yoga', id: 'yoga:probe_pass', name: 'Probe Pass Yoga' },
          targetEntityKind: 'yoga',
          targetProperty: 'configuration_integrity',
          formulaKind: 'A_AND_B_OR_C',
          mandatoryPrerequisites: [{ prerequisiteId: 'A', label: 'A', result: true }],
          alternativePrerequisites: [
            { prerequisiteId: 'B', label: 'B', result: true },
            { prerequisiteId: 'C', label: 'C', result: 'indeterminate' },
          ],
        },
        {
          probeId: 'probe_a_indet_stay_indet',
          ruleId: 'R01_QUAL_CONFIGURATION_YOGA_OR_DOSHA',
          targetEntity: { type: 'yoga', id: 'yoga:probe_indet', name: 'Probe Indet Yoga' },
          targetEntityKind: 'yoga',
          targetProperty: 'configuration_integrity',
          formulaKind: 'A_AND_B_OR_C',
          mandatoryPrerequisites: [{ prerequisiteId: 'A', label: 'A', result: 'indeterminate' }],
          alternativePrerequisites: [
            { prerequisiteId: 'B', label: 'B', result: true },
            { prerequisiteId: 'C', label: 'C', result: true },
          ],
        },
        {
          probeId: 'probe_a_false_high_shadbala_blocked',
          ruleId: 'R01_QUAL_CONFIGURATION_YOGA_OR_DOSHA',
          targetEntity: { type: 'yoga', id: 'yoga:probe_fail_high_sb', name: 'Probe Fail High Shadbala Yoga' },
          targetEntityKind: 'yoga',
          targetProperty: 'configuration_integrity',
          formulaKind: 'A_AND_B_OR_C',
          mandatoryPrerequisites: [{ prerequisiteId: 'A', label: 'A', result: false }],
          alternativePrerequisites: [
            { prerequisiteId: 'B', label: 'B', result: true },
            { prerequisiteId: 'C', label: 'C', result: true },
          ],
          participantHighShadbalaSubjects: ['Jupiter', 'Sun'],
        },
      ],
      customCandidateOperations: probeOps,
    }
  );

  // Check Criterion 1: I01 probes & high-Shadbala non-override & node/Lagna Shadbala exclusion
  const qProbePass = k05Chris4.qualificationReport.byEntityId['yoga:probe_pass']?.[0];
  const qProbeIndet = k05Chris4.qualificationReport.byEntityId['yoga:probe_indet']?.[0];
  const qProbeFail = k05Chris4.qualificationReport.byEntityId['yoga:probe_fail_high_sb']?.[0];
  const qRahuShad = k05Chris4.qualificationReport.byEntityId['planet:Rahu']?.find(
    (q) => q.ruleId === 'R01_QUAL_SHADBALA_APPLICABILITY'
  );
  const qAscShad = k05Chris4.qualificationReport.byEntityId['ascendant:Ascendant']?.find(
    (q) => q.ruleId === 'R01_QUAL_SHADBALA_APPLICABILITY'
  );
  const qHouse1Bhava = k05Chris4.qualificationReport.byEntityId['house:vedic_lahiri:H1']?.find(
    (q) => q.ruleId === 'R01_QUAL_BHAVABALA_APPLICABILITY'
  );
  assert(
    qProbePass?.combinedResult === true &&
      qProbeIndet?.combinedResult === 'indeterminate' &&
      qProbeFail?.combinedResult === false &&
      qProbeFail?.highStrengthOverrideBlocked === true &&
      qRahuShad?.combinedResult === false &&
      qAscShad?.combinedResult === false &&
      qHouse1Bhava?.combinedResult === 'indeterminate' &&
      k05Chris4.empiricalStatus === 'not_validated',
    'Package 05 Phase 2 failed: I01 3-valued probe, high-Shadbala non-override, or node/Ascendant separation failed'
  );

  // Explicit AC6 exclusion check: AC6-excluded evidence (Chris 4 Moon strictNonProvisional) cannot qualify I01 as true
  const strictAwK02ForK05 = evaluateK02FromRepository(awK01, { strictNonProvisional: true });
  const k05StrictC4 = evaluateK05Core(
    awK01,
    strictAwK02ForK05,
    awK03Strict,
    pChris4.k04Relational,
    { strictNonProvisional: true }
  );
  const qMoonStrictShad = k05StrictC4.qualificationReport.byEntityId['planet:Moon']?.find(
    (q) => q.ruleId === 'R01_QUAL_SHADBALA_APPLICABILITY'
  );
  assert(
    qMoonStrictShad !== undefined &&
      qMoonStrictShad.combinedResult !== true &&
      qMoonStrictShad.excludedByAc6Ids.length > 0 &&
      qMoonStrictShad.qualifyingEvidenceIds.length === 0,
    'Package 05 Phase 2 failed: AC6-excluded evidence must not qualify I01 true'
  );

  // Check Criterion 2: Modifying positional_integrity leaves planetary_capacity untouched, and boundary guard rejects cross-property mutation
  let boundaryGuardThrew = false;
  try {
    validateR03TargetPropertyBoundary('R03_INT_POSITIONAL_INTEGRITY_OBSERVATION', 'planetary_capacity');
  } catch {
    boundaryGuardThrew = true;
  }
  const jupPosEntries = k05Chris4.pmlBundle.entries.filter(
    (e) =>
      e.targetEntity.id === 'planet:Jupiter' &&
      e.targetProperty === 'positional_integrity' &&
      e.ruleRef.ruleId === 'R03_INT_POSITIONAL_INTEGRITY_OBSERVATION'
  );
  const rahuLedger = k05Chris4.pmlBundle.ledgersByEntityId['planet:Rahu'];
  const rahuTransition = k05Chris4.transitionMap.byEntityId['planet:Rahu'];
  assert(
    boundaryGuardThrew &&
      jupPosEntries.length === 1 &&
      jupPosEntries[0].targetProperty === 'positional_integrity' &&
      rahuTransition.originalState.properties.planetary_capacity.applicability === 'not_applicable' &&
      rahuTransition.resultingState.planetary_capacity.applicability === 'not_applicable' &&
      rahuLedger.untouchedProperties.includes('planetary_capacity') &&
      k05Chris4.transitionMap.byEntityId['planet:Jupiter'].originalState.shadbalaApplicable === true,
    'Package 05 Phase 2 failed: Target property isolation or Rahu/Ascendant capacity boundary violated'
  );

  // Check isolated PML test: only positional_integrity modified -> planetary_capacity & other 13 properties untouched
  const isoBaseline = buildOriginalAnalyticalStates({
    k01Repo: pChris4.k01Repository,
    k02State: pChris4.k02State,
    k03Authority: pChris4.k03Authority,
    k04Relational: pChris4.k04Relational,
  });
  const isoOps: InteractionCandidateOperation[] = [
    {
      candidateKey: 'iso_pos_only',
      ruleId: 'R03_INT_POSITIONAL_INTEGRITY_OBSERVATION',
      ruleVersion: '1.0.0',
      mechanism: 'I02',
      sourceEntity: { type: 'planet', id: 'planet:Mars', name: 'Mars' },
      targetEntity: { type: 'planet', id: 'planet:Mars', name: 'Mars' },
      targetEntityKind: 'planet',
      targetProperty: 'positional_integrity',
      phaseRank: 2,
      dependencyDepth: 1,
      ruleOrder: 25,
      inputDependencyMode: 'requiresOriginalInput',
      operationClass: 'ledger_recording',
      sourceEvidenceIds: ['iso_pos_ev_1'],
      qualifyingEvidenceIds: ['iso_pos_ev_1'],
      mathModelRef: 'vedic_d1_dignity_category',
      mutuallyExclusiveWith: [],
      precedenceOver: [],
      chartFrame: 'vedic_lahiri',
      description: 'Isolated positional integrity modification test.',
      categoricalOutcome: 'isolated_pos_test',
      independentSupportOrCompensation: [],
      unresolvedPrerequisites: [],
    },
  ];
  const isoOrderPlan = planAndAuditInteractionOrder(isoOps, isoBaseline);
  const isolatedPosOnlyK05 = executeOrderedPmlTransitions({
    k01Repo: pChris4.k01Repository,
    k03Authority: pChris4.k03Authority,
    baselineStates: isoBaseline,
    qualificationReport: k05Chris4.qualificationReport,
    orderingPlan: isoOrderPlan,
  });
  const marsTrans = isolatedPosOnlyK05.transitionMap.byEntityId['planet:Mars'];
  const marsLedger = isolatedPosOnlyK05.pmlBundle.ledgersByEntityId['planet:Mars'];
  assert(
    JSON.stringify(marsLedger.touchedProperties) === JSON.stringify(['positional_integrity']) &&
      marsLedger.untouchedProperties.includes('planetary_capacity') &&
      JSON.stringify(marsTrans.originalState.properties.planetary_capacity) ===
        JSON.stringify(marsTrans.resultingState.planetary_capacity),
    'Package 05 Phase 2 failed: Modifying positional_integrity altered planetary_capacity'
  );

  // Check Criterion 3: Shuffled input arrays yield bit-identical PML execution order & deterministic modificationIds
  const shuffledProbeOps = [probeOps[3], probeOps[1], probeOps[0], probeOps[2]];
  const k05Shuffled = evaluateK05Core(
    pChris4.k01Repository,
    pChris4.k02State,
    pChris4.k03Authority,
    pChris4.k04Relational,
    {
      customCandidateOperations: shuffledProbeOps,
      shuffleInputOrderSeed: 42,
    }
  );
  assert(
    JSON.stringify(
      k05Chris4.pmlBundle.entries.map((e) => ({
        id: e.modificationId,
        order: e.executionOrder,
        rule: e.ruleRef.ruleId,
        target: e.targetEntity.id,
        prop: e.targetProperty,
      }))
    ) ===
      JSON.stringify(
        k05Shuffled.pmlBundle.entries.map((e) => ({
          id: e.modificationId,
          order: e.executionOrder,
          rule: e.ruleRef.ruleId,
          target: e.targetEntity.id,
          prop: e.targetProperty,
        }))
      ) &&
      JSON.stringify(k05Chris4.orderingAudit.nonCommutativePairs) ===
        JSON.stringify(k05Shuffled.orderingAudit.nonCommutativePairs),
    'Package 05 Phase 2 failed: Shuffled input order changed PML execution order or modificationIds'
  );

  // Check Criterion 4: Non-commutative pair retains unresolvedOrdering + competing candidates; duplicate rejected cleanly
  const sunCapContribPair = k05Chris4.orderingAudit.nonCommutativePairs.find(
    (p) =>
      p.targetEntityId === 'planet:Sun' &&
      p.targetProperty === 'operating_condition' &&
      ((p.ruleIdA === 'R03_PROBE_CONTRIBUTION_ADDITION' && p.ruleIdB === 'R03_PROBE_LIMITATION_CAP') ||
        (p.ruleIdB === 'R03_PROBE_CONTRIBUTION_ADDITION' && p.ruleIdA === 'R03_PROBE_LIMITATION_CAP'))
  );
  assert(
    sunCapContribPair !== undefined &&
      sunCapContribPair.orderingStatus === 'unresolvedOrdering' &&
      sunCapContribPair.orderABSignature !== sunCapContribPair.orderBASignature &&
      sunCapContribPair.competingCandidateIds.length === 2 &&
      k05Chris4.orderingAudit.duplicateRejections.length === 1 &&
      k05Chris4.orderingAudit.duplicateRejections[0].ruleId === 'R03_PROBE_ATTENUATION_SUPPRESSION',
    'Package 05 Phase 2 failed: Non-commutative pair competing candidates or duplicate modifier rejection failed'
  );

  // Check Criterion 5: K01, K02, K03, K04 objects remain deeply unchanged before/after execution
  assert(
    JSON.stringify(pChris4.k01Repository) === k01BeforeJson &&
      JSON.stringify(pChris4.k02State) === k02BeforeJson &&
      JSON.stringify(pChris4.k03Authority) === k03BeforeJson &&
      JSON.stringify(pChris4.k04Relational) === k04BeforeJson,
    'Package 05 Phase 2 failed: K01-K04 input objects were mutated during K05 execution'
  );

  // Check Hybrid chart (has Bhavabala) vs Chris 4 export (missing Bhavabala -> indeterminate)
  const k05AwHybrid = evaluateK05Core(
    pAwHybrid.k01Repository,
    pAwHybrid.k02State,
    pAwHybrid.k03Authority,
    pAwHybrid.k04Relational
  );
  const h1HybridQual = k05AwHybrid.qualificationReport.byEntityId['house:vedic_lahiri:H1']?.find(
    (q) => q.ruleId === 'R01_QUAL_BHAVABALA_APPLICABILITY'
  );
  const sunPmlEntries = k05Chris4.pmlBundle.ledgersByEntityId['planet:Sun']?.entries ?? [];
  assert(
    h1HybridQual?.combinedResult === true &&
      sunPmlEntries.length > 0 &&
      sunPmlEntries.every((e) => e.empiricalStatus === 'not_validated'),
    'Package 05 Phase 2 failed: Hybrid Bhavabala qualification or Chris 4 Sun PML audit failed'
  );

  console.log(
    `>>> Package 05 Phase 2 Verification Suite: ALL CRITERIA PASSED (Chris 4 PML entries=${k05Chris4.pmlBundle.entries.length}, I01 evals=${k05Chris4.qualificationReport.evaluations.length}, nonCommutativePairs=${k05Chris4.orderingAudit.nonCommutativePairs.length}, dupRejects=${k05Chris4.orderingAudit.duplicateRejections.length}).`
  );

  // Package 05 Phase 3 Verification Suite (K05 Complete: I02–I14, §17 Degree, §18 Subject Rules, §20 Config, §21 Cycles, §22 Collections)
  console.log('>>> Running Package 05 Phase 3 Verification Suite (K05 Complete Mechanisms, Degree, Subject Rules, Config Integrity & Cycle Safeguards)...');

  const k01P3Before = JSON.stringify(pChris4.k01Repository);
  const k02P3Before = JSON.stringify(pChris4.k02State);
  const k03P3Before = JSON.stringify(pChris4.k03Authority);
  const k04P3Before = JSON.stringify(pChris4.k04Relational);

  const k05FullChris4 = evaluateK05InteractionIntelligence(
    pChris4.k01Repository,
    pChris4.k02State,
    pChris4.k03Authority,
    pChris4.k04Relational,
    {
      syntheticDegreeProbeOrbsDeg: [
        { orbDeg: 0.4, orbLimitDeg: 15 },
        { orbDeg: 23.0, orbLimitDeg: 15 },
      ],
      syntheticCompetitionProbes: [
        {
          targetEntity: { type: 'planet', id: 'planet:Jupiter', name: 'Jupiter' },
          unit: 'synthetic_rupas',
          strengthSumS: 8.5,
          challengeSumC: 2.0,
        },
      ],
    }
  );

  const k05FullShuffled = evaluateK05InteractionIntelligence(
    pChris4.k01Repository,
    pChris4.k02State,
    pChris4.k03Authority,
    pChris4.k04Relational,
    {
      shuffleInputOrderSeed: 99,
      syntheticDegreeProbeOrbsDeg: [
        { orbDeg: 0.4, orbLimitDeg: 15 },
        { orbDeg: 23.0, orbLimitDeg: 15 },
      ],
      syntheticCompetitionProbes: [
        {
          targetEntity: { type: 'planet', id: 'planet:Jupiter', name: 'Jupiter' },
          unit: 'synthetic_rupas',
          strengthSumS: 8.5,
          challengeSumC: 2.0,
        },
      ],
    }
  );

  // Criterion 1: Determinism, empiricalStatus, specGateNotice & all 14 K05 mechanisms registered in R08/R03
  assert(
    K05_MECHANISM_IDS.length === 14 &&
      k05FullChris4.empiricalStatus === 'not_validated' &&
      k05FullChris4.focusedConsumption.empiricalStatus === 'not_validated' &&
      k05FullChris4.specGateNotice.companionDocxAvailable === true &&
      k05FullChris4.specGateNotice.authoritativeSpecAvailable === true &&
      k05FullChris4.registrySnapshot.r08TotalRecords >= 17 &&
      JSON.stringify(k05FullChris4.pml.entries.map((e) => e.modificationId)) ===
        JSON.stringify(k05FullShuffled.pml.entries.map((e) => e.modificationId)) &&
      JSON.stringify(k05FullChris4.dependencyTransmissionRecords) ===
        JSON.stringify(k05FullShuffled.dependencyTransmissionRecords),
    'Package 05 Phase 3 failed: Determinism, spec gate, or mechanism registry audit failed'
  );

  // Criterion 2: I02 explicitly blocks Shadbala + Sthana/Uchcha subcomponents from summing as 3 independent inputs
  const jupI02 = k05FullChris4.independentContributionRecords.find(
    (r) => r.targetEntity.id === 'planet:Jupiter'
  );
  assert(
    jupI02 !== undefined &&
      jupI02.acceptedIndependentEvidenceIds.length === 1 &&
      jupI02.shadbalaSubcomponentDoubleCountBlocked === true &&
      jupI02.rejectedOverlapEntries.some(
        (rej) =>
          rej.observationCode === 'SHADBALA_SUBCOMPONENT_BUCKET' ||
          rej.rejectionReason === 'partial_mathematical_overlap'
      ),
    'Package 05 Phase 3 failed: I02 must block Shadbala subcomponent double counting'
  );

  // Criterion 3: Degree sensitivity distinguishes 0.4° vs 23° & R07 degree curves synthetic-only
  const degProbeTight = k05FullChris4.degreeSensitivityRecords.syntheticCurveEvaluations.find(
    (d) => Math.abs(d.orbDeg - 0.4) < 1e-6
  );
  const degProbeWide = k05FullChris4.degreeSensitivityRecords.syntheticCurveEvaluations.find(
    (d) => Math.abs(d.orbDeg - 23.0) < 1e-6
  );
  const directLin = evaluateRuleMathModel('degree_response_candidate_linear', 3.0, {
    orbDeg: 3.0,
    orbLimitDeg: 15,
  });
  const directQuad = evaluateRuleMathModel('degree_response_candidate_quadratic', 3.0, {
    orbDeg: 3.0,
    orbLimitDeg: 15,
  });
  const directBin = evaluateRuleMathModel('degree_response_candidate_binary', 3.0, {
    orbDeg: 3.0,
    orbLimitDeg: 15,
  });
  const synRes = evaluateRuleMathModel('candidate_synergy_joint_term', 2.0, {
    termB: 3.0,
    jointJ: 1.5,
  });
  const satRes = evaluateRuleMathModel('candidate_saturation_exponential', 10, {
    limitL: 1.0,
    rateK: 0.2,
  });
  assert(
    degProbeTight !== undefined &&
      degProbeWide !== undefined &&
      (degProbeTight.linearValue ?? 0) > 0.95 &&
      degProbeWide.linearValue === 0 &&
      degProbeTight.binaryValue === 1 &&
      degProbeWide.binaryValue === 0 &&
      degProbeTight.calibrationStatus === 'uncalibrated_synthetic_only' &&
      directLin.valid &&
      directLin.normalizedValue === 0.8 &&
      directQuad.valid &&
      directQuad.normalizedValue === 0.96 &&
      directBin.valid &&
      directBin.normalizedValue === 1 &&
      synRes.valid &&
      synRes.normalizedValue === 6.5 &&
      satRes.valid &&
      satRes.normalizedValue !== null &&
      k05FullChris4.degreeSensitivityRecords.summary.canonicalCurveStatus ===
        'applicable_numerically_uncalibrated',
    'Package 05 Phase 3 failed: §17 Degree curves or R07 uncalibrated synthetic math probes failed'
  );

  // Verify real pair conjunction bands (0.4° vs 23° distinction on synthetic cloned D1 longitudes)
  const degRepoClone = JSON.parse(JSON.stringify(pChris4.k01Repository)) as typeof pChris4.k01Repository;
  const sunLonEv = degRepoClone.natalEvidence.find(
    (e) => e.subject.id === 'Sun' && e.observation.code === 'VEDIC_D1_PLANET_LONGITUDE'
  );
  const mercLonEv = degRepoClone.natalEvidence.find(
    (e) => e.subject.id === 'Mercury' && e.observation.code === 'VEDIC_D1_PLANET_LONGITUDE'
  );
  const venusLonEv = degRepoClone.natalEvidence.find(
    (e) => e.subject.id === 'Venus' && e.observation.code === 'VEDIC_D1_PLANET_LONGITUDE'
  );
  const sunSignEv = degRepoClone.natalEvidence.find(
    (e) => e.subject.id === 'Sun' && e.observation.code === 'VEDIC_D1_SIGN_HOUSE_PLACEMENT'
  );
  const mercSignEv = degRepoClone.natalEvidence.find(
    (e) => e.subject.id === 'Mercury' && e.observation.code === 'VEDIC_D1_SIGN_HOUSE_PLACEMENT'
  );
  const venusSignEv = degRepoClone.natalEvidence.find(
    (e) => e.subject.id === 'Venus' && e.observation.code === 'VEDIC_D1_SIGN_HOUSE_PLACEMENT'
  );
  if (sunLonEv && mercLonEv && venusLonEv && sunSignEv && mercSignEv && venusSignEv) {
    sunLonEv.measurements.find((m) => m.metric === 'longitude_deg')!.value = 122.0;
    mercLonEv.measurements.find((m) => m.metric === 'longitude_deg')!.value = 122.4;
    venusLonEv.measurements.find((m) => m.metric === 'longitude_deg')!.value = 145.0;
    sunSignEv.measurements.find((m) => m.metric === 'sign')!.value = 'Leo';
    mercSignEv.measurements.find((m) => m.metric === 'sign')!.value = 'Leo';
    venusSignEv.measurements.find((m) => m.metric === 'sign')!.value = 'Leo';
  }
  const k05DegTest = evaluateK05InteractionIntelligence(
    degRepoClone,
    pChris4.k02State,
    pChris4.k03Authority,
    pChris4.k04Relational
  );
  const tightPair = k05DegTest.degreeSensitivityRecords.pairInteractions.find(
    (p) =>
      ((p.entityA.id === 'planet:Sun' && p.entityB.id === 'planet:Mercury') ||
        (p.entityA.id === 'planet:Mercury' && p.entityB.id === 'planet:Sun')) &&
      p.interactionKind === 'd1_same_sign_conjunction'
  );
  const widePair = k05DegTest.degreeSensitivityRecords.pairInteractions.find(
    (p) =>
      ((p.entityA.id === 'planet:Sun' && p.entityB.id === 'planet:Venus') ||
        (p.entityA.id === 'planet:Venus' && p.entityB.id === 'planet:Sun')) &&
      p.interactionKind === 'd1_same_sign_conjunction'
  );
  assert(
    tightPair !== undefined &&
      widePair !== undefined &&
      Math.abs(tightPair.shortestCircularArcDeg - 0.4) < 0.01 &&
      tightPair.proximityBand === 'tight_exact_conjunction' &&
      Math.abs(widePair.shortestCircularArcDeg - 23.0) < 0.01 &&
      widePair.proximityBand === 'wide_sign_co_occupancy' &&
      tightPair.arbitraryScalingBlocked === true,
    'Package 05 Phase 3 failed: 0.4° tight conjunction vs 23° wide sign co-occupancy distinction failed'
  );

  // Criterion 4: Chris 4 closed 4-planet cycle triggers Tarjan SCC first-order safeguard
  const chris4Cycle = k05FullChris4.dependencyTransmissionRecords.cyclicDispositorSafeguards.find(
    (c) =>
      c.members.includes('planet:Jupiter') &&
      c.members.includes('planet:Mars') &&
      c.members.includes('planet:Saturn') &&
      c.members.includes('planet:Venus')
  );
  assert(
    chris4Cycle !== undefined &&
      chris4Cycle.members.length === 4 &&
      chris4Cycle.cycleSafeguardApplied === true &&
      chris4Cycle.zeroRecursiveAmplification === true &&
      chris4Cycle.firstOrderOnly === true &&
      chris4Cycle.forbidsPhiPropagation === true &&
      chris4Cycle.collectiveCyclicTransmissionStatus === 'unresolved' &&
      chris4Cycle.directCycleEdges.length === 4,
    'Package 05 Phase 3 failed: Chris 4 4-planet cycle Tarjan SCC first-order safeguard failed'
  );

  // Criterion 5: §18 Rahu/Ketu/Ascendant exclusions & I13 competing-influence triple
  const rahuProf = k05FullChris4.targetProfiles.byEntityId['planet:Rahu'];
  const ketuProf = k05FullChris4.targetProfiles.byEntityId['planet:Ketu'];
  const ascProf = k05FullChris4.targetProfiles.byEntityId['ascendant:Ascendant'];
  const jupSynthComp = k05FullChris4.competitionProfiles.find(
    (c) =>
      c.targetEntity.id === 'planet:Jupiter' &&
      c.tripleStatus === 'computed_compatible_units'
  );
  assert(
    rahuProf?.shadbalaApplicable === false &&
      rahuProf?.bavApplicable === false &&
      rahuProf?.combustionApplicable === false &&
      ketuProf?.shadbalaApplicable === false &&
      ascProf?.shadbalaApplicable === false &&
      ascProf?.bavApplicable === false &&
      jupSynthComp?.competingInfluenceTriple?.netBalance === 6.5 &&
      jupSynthComp?.competingInfluenceTriple?.combinedIntensity === 10.5 &&
      jupSynthComp?.competingInfluenceTriple?.sharedIntensity === 2.0,
    'Package 05 Phase 3 failed: Node/Ascendant exclusion or I13 competing_influence_triple failed'
  );

  // Criterion 6: §20 Configuration Integrity (no YSI/DSI; constituent compromise never auto-cancels qualified configuration)
  // Also test synthetic debilitated + Vargottama I06 Compensation vs I05 Dosha Cancellation separation
  const compTestRepo = JSON.parse(JSON.stringify(pChris4.k01Repository)) as typeof pChris4.k01Repository;
  const satDig = compTestRepo.natalEvidence.find(
    (e) => e.subject.id === 'Saturn' && e.observation.code === 'VEDIC_D1_DIGNITY'
  );
  if (satDig) {
    const digM = satDig.measurements.find((m) => m.metric === 'dignity');
    if (digM) digM.value = 'debilitated';
    compTestRepo.natalEvidence.push({
      ...satDig,
      evidenceId: 'synth_ev_vargottama_saturn',
      family: 'modification',
      observation: {
        code: 'MODIFIER_VARGOTTAMA',
        label: 'Saturn Vargottama',
        summary: 'Saturn occupies same sign in D1 & D9',
        classification: 'vargottama_modifier',
      },
      measurements: [{ metric: 'is_vargottama', value: true, unit: null }],
    });
  }
  const k05CompTest = evaluateK05InteractionIntelligence(
    compTestRepo,
    pChris4.k02State,
    pChris4.k03Authority,
    pChris4.k04Relational
  );
  const satI06 = k05CompTest.cancellationVsCompensationRecords.find(
    (r) => r.targetEntity.id === 'planet:Saturn' && r.mechanismClass === 'I06_compensation'
  );
  const satDignityAfter = k05CompTest.stateTransitions.byEntityId['planet:Saturn'].resultingState.positional_integrity;
  assert(
    satI06 !== undefined &&
      satI06.originalConditionIntact === true &&
      satI06.residualConstraints.length > 0 &&
      satDignityAfter.qualitativeClass !== 'erased' &&
      k05FullChris4.configurationIntegrityRecords.every(
        (cfg) =>
          cfg.ysiComputed === false &&
          cfg.dsiComputed === false &&
          cfg.integrity.constituentCancellationNeverAutoCancelsWhole === true &&
          cfg.futureDeliverability === 'deferred_to_k08' &&
          cfg.futureTemporalActivation === 'deferred_to_k09'
      ),
    'Package 05 Phase 3 failed: I06 compensation vs I05 cancellation or §20 configuration integrity failed'
  );

  // Criterion 7: Focused consumption containment & deep immutability of K01-K04
  const fullP3Bytes = utf8Encoder.encode(JSON.stringify(k05FullChris4)).length;
  const focusedP3Bytes = utf8Encoder.encode(JSON.stringify(k05FullChris4.focusedConsumption)).length;
  assert(
    focusedP3Bytes < fullP3Bytes &&
      JSON.stringify(pChris4.k01Repository) === k01P3Before &&
      JSON.stringify(pChris4.k02State) === k02P3Before &&
      JSON.stringify(pChris4.k03Authority) === k03P3Before &&
      JSON.stringify(pChris4.k04Relational) === k04P3Before,
    'Package 05 Phase 3 failed: Focused projection size or deep K01-K04 immutability violated'
  );

  console.log(
    `>>> Package 05 Phase 3 Verification Suite: ALL CRITERIA PASSED (Chris 4 PML=${k05FullChris4.pml.entries.length}, profiles=${k05FullChris4.targetProfiles.list.length}, degreePairs=${k05FullChris4.degreeSensitivityRecords.pairInteractions.length}, emergent=${k05FullChris4.emergentConfigurations.length}, cycleSafeguards=${k05FullChris4.dependencyTransmissionRecords.cyclicDispositorSafeguards.length}, focused=${focusedP3Bytes}B < full=${fullP3Bytes}B).`
  );

  // Package 05 Phase 3B Verification Suite (K05 v1.0 Authoritative Spec Alignment)
  console.log('>>> Running Package 05 Phase 3B Verification Suite (T01-T12, R03/R08 Metadata, NB1-NB4 vs Raja Yoga, §7 Telemetry, §19 Sensitivity, §20 5-Axis PHI Profile)...');

  // 3B-1: T01–T12 target family map & 17 target properties
  const phiIncludedFamilies = K05_TARGET_FAMILY_IDS.filter(
    (fid) => K05_TARGET_FAMILY_MAP[fid].includedInIntrinsicPhiProfile
  );
  assert(
    JSON.stringify(phiIncludedFamilies) === JSON.stringify(['T01', 'T02', 'T03', 'T04', 'T05']) &&
      INTERACTION_TARGET_PROPERTIES.includes('divisional_condition') &&
      INTERACTION_TARGET_PROPERTIES.includes('structural_authority') &&
      INTERACTION_TARGET_PROPERTIES.includes('domain_specific_influence') &&
      k05FullChris4.targetFamilyMap.T07.includedInIntrinsicPhiProfile === false &&
      k05FullChris4.targetFamilyMap.T09.includedInIntrinsicPhiProfile === false &&
      k05FullChris4.targetFamilyMap.T11.includedInIntrinsicPhiProfile === false,
    'Package 05 Phase 3B failed: T01-T12 target family partitioning mismatch'
  );

  // 3B-2: R03 §16/§11 metadata & R08 L1-L5 mathematical maturity (zero L5 claims)
  assert(
    r03Snap.rules.every(
      (r) =>
        r.registryClass !== undefined &&
        r.combinationPolicy !== undefined &&
        r.outputType !== undefined &&
        r.targetFamilyId !== undefined &&
        typeof r.parameterProvenance === 'string' &&
        r.parameterProvenance.length > 0
    ) &&
      r08Snap.records.every(
        (rec) =>
          ['L1', 'L2', 'L3', 'L4'].includes(rec.mathematicalMaturityLevel) &&
          rec.empiricalStatus === 'not_validated'
      ),
    'Package 05 Phase 3B failed: R03 §16/§11 metadata or R08 L1-L5 maturity contract failed'
  );

  // 3B-3: §7 Exaltation distance, Nakshatra boundary proximity, Kinematic speed & Moon Paksha
  const moonKin = k05FullChris4.degreeSensitivityRecords.kinematicSpeedProfiles.find(
    (k) => k.subject === 'Moon'
  );
  assert(
    k05FullChris4.degreeSensitivityRecords.exaltationDebilitationDistances.length === 7 &&
      k05FullChris4.degreeSensitivityRecords.nakshatraBoundaryProximities.length >= 9 &&
      moonKin !== undefined &&
      moonKin.moonPhaseInfo !== null &&
      (moonKin.moonPhaseInfo.paksha === 'Shukla' || moonKin.moonPhaseInfo.paksha === 'Krishna'),
    'Package 05 Phase 3B failed: §7 exaltation/nakshatra/kinematic/Paksha telemetry failed'
  );

  // 3B-4: Per-rule NB1-NB4 Neecha Bhanga vs Raja Yoga + alternative_qualification deduplication
  // Reuse compTestRepo (debilitated Saturn + Vargottama) AND ensure Mars (lord of Aries debilitation sign) is in H1 Kendra so NB1 + NB4 BOTH fire -> alternative_qualification deduplicates!
  const nbTestRepo = JSON.parse(JSON.stringify(compTestRepo)) as typeof compTestRepo;
  const satSignEvNb = nbTestRepo.natalEvidence.find(
    (e) => e.subject.id === 'Saturn' && e.observation.code === 'VEDIC_D1_SIGN_HOUSE_PLACEMENT'
  );
  const marsSignEvNb = nbTestRepo.natalEvidence.find(
    (e) => e.subject.id === 'Mars' && e.observation.code === 'VEDIC_D1_SIGN_HOUSE_PLACEMENT'
  );
  if (satSignEvNb && marsSignEvNb) {
    const sSignM = satSignEvNb.measurements.find((m) => m.metric === 'sign');
    const sHouseM = satSignEvNb.measurements.find((m) => m.metric === 'house');
    if (sSignM) sSignM.value = 'Aries';
    if (sHouseM) sHouseM.value = 1;
    const mHouseM = marsSignEvNb.measurements.find((m) => m.metric === 'house');
    if (mHouseM) mHouseM.value = 4;
  }
  const k05NbTest = evaluateK05InteractionIntelligence(
    nbTestRepo,
    pChris4.k02State,
    pChris4.k03Authority,
    pChris4.k04Relational
  );
  const satNbAudit = k05NbTest.neechaBhangaAudit.find((a) => a.subject === 'Saturn');
  const nbAltDedupRejects = k05NbTest.orderingAudit.duplicateRejections.filter(
    (d) => d.ruleId === 'R03_INT_NEECHA_BHANGA_RULE_EVAL' && d.targetEntityId === 'planet:Saturn'
  );
  assert(
    satNbAudit !== undefined &&
      satNbAudit.qualifyingRuleCount >= 2 &&
      satNbAudit.neechaBhangaQualifies === true &&
      satNbAudit.neechaBhangaRajaYogaQualifies === true &&
      satNbAudit.distinctFromRajaYoga === true &&
      satNbAudit.originalD1DebilitationPreserved === true &&
      satNbAudit.equivalentToExaltation === false &&
      satNbAudit.residualConstraintsPreserved === true &&
      nbAltDedupRejects.length >= 1,
    'Package 05 Phase 3B failed: Per-rule NB1-NB4, Raja Yoga separation, or alternative_qualification dedup failed'
  );

  // 3B-5: §19 Model sensitivity & §20 5-axis Planetary Health Profile
  assert(
    k05FullChris4.modelSensitivityRecords.length >= 1 &&
      k05FullChris4.modelSensitivityRecords.every(
        (m) => m.calibrationStatus === 'uncalibrated_synthetic_only' && m.approvedYsiOrPhiFormula === false
      ) &&
      k05FullChris4.planetaryHealthProfiles.length === 7 &&
      k05FullChris4.planetaryHealthProfiles.every(
        (p) =>
          p.excludesStructuralAuthority === true &&
          p.excludesDomainSpecificInfluence === true &&
          p.excludesTemporalActivation === true &&
          p.compositePhiComputed === false &&
          p.empiricalStatus === 'not_validated'
      ),
    'Package 05 Phase 3B failed: §19 sensitivity comparison or §20 5-axis Planetary Health Profile failed'
  );

  console.log(
    `>>> Package 05 Phase 3B Verification Suite: ALL CRITERIA PASSED (R03=${r03Snap.totalRules}, NB audits=${k05NbTest.neechaBhangaAudit.length}, NB alt-dedup=${nbAltDedupRejects.length}, sensitivity=${k05FullChris4.modelSensitivityRecords.length}, healthProfiles5Axis=${k05FullChris4.planetaryHealthProfiles.length}).`
  );

  // Package 05 Phase 4 & Phase 5 Verification Suite (K06 Structural Intelligence v1.0)
  console.log(
    '\n>>> Running Package 05 Phase 4 & 5 Verification Suite (K06 S01-S16, 5 Qualified Projections, Collective Cores, 12x12 Directional HIM, S12 Polarisation, S15 4-Layer Perturbation, NSS)...'
  );
  const k01K06Before = JSON.stringify(pChris4.k01Repository);
  const k02K06Before = JSON.stringify(pChris4.k02State);
  const k03K06Before = JSON.stringify(pChris4.k03Authority);
  const k04K06Before = JSON.stringify(pChris4.k04Relational);
  const k05K06Before = JSON.stringify(k05FullChris4);

  const k06Chris4 = evaluateK06StructuralIntelligence(
    pChris4.k01Repository,
    pChris4.k02State,
    pChris4.k03Authority,
    pChris4.k04Relational,
    k05FullChris4,
    {
      syntheticDistributionProbes: [
        {
          label: 'K06_S12_EqualMean_Uniform_ChartA',
          seriesLabels: Array.from({ length: 12 }, (_, i) => `H${i + 1}`),
          values: [65, 70, 60, 65, 70, 60, 65, 70, 60, 65, 70, 60],
        },
        {
          label: 'K06_S12_EqualMean_Polarised_ChartB',
          seriesLabels: Array.from({ length: 12 }, (_, i) => `H${i + 1}`),
          values: [95, 90, 35, 30, 95, 90, 35, 30, 95, 90, 65, 30],
        },
      ],
    }
  );
  const k06Chris4Repeat = evaluateK06StructuralIntelligence(
    pChris4.k01Repository,
    pChris4.k02State,
    pChris4.k03Authority,
    pChris4.k04Relational,
    k05FullChris4,
    {
      syntheticDistributionProbes: [
        {
          label: 'K06_S12_EqualMean_Uniform_ChartA',
          seriesLabels: Array.from({ length: 12 }, (_, i) => `H${i + 1}`),
          values: [65, 70, 60, 65, 70, 60, 65, 70, 60, 65, 70, 60],
        },
        {
          label: 'K06_S12_EqualMean_Polarised_ChartB',
          seriesLabels: Array.from({ length: 12 }, (_, i) => `H${i + 1}`),
          values: [95, 90, 35, 30, 95, 90, 35, 30, 95, 90, 65, 30],
        },
      ],
    }
  );

  // K06-1: S01-S16 catalog, execution metadata, R08 verification records, and 5 projections
  assert(
    K06_DIMENSION_IDS.length === 16 &&
      K06_DIMENSION_IDS.every(
        (id) =>
          Boolean(K06_DIMENSION_CATALOG[id]) &&
          Boolean(K06_DIMENSION_EXECUTION_METADATA[id]) &&
          K06_DIMENSION_EXECUTION_METADATA[id].verification.empirical === 'not_validated' &&
          getVerificationRecord(id)?.empiricalStatus === 'not_validated'
      ) &&
      K06_PROJECTION_IDS.every(
        (pid) =>
          k06Chris4.projections[pid] !== undefined &&
          k06Chris4.projections[pid].temporalEdgesExcluded === true &&
          k06Chris4.projections[pid].blockedFramesExcluded === true
      ) &&
      k06Chris4.projections.foundational_support.nodeIds.includes('house:vedic_lahiri:H10') &&
      k06Chris4.projections.house_governance.nodeIds.includes('house:vedic_lahiri:H1') &&
      k06Chris4.projections.domain_influence.edgeCount > 0,
    'Package 05 Phase 4/5 failed: S01-S16 metadata or 5 projections validation failed'
  );

  // K06-2: S01 separation & S02 Herfindahl C & effective hubs without renormalization
  const s01Jup = k06Chris4.natalStructuralSignature.dominanceProfile.find((p) => p.subject === 'Jupiter');
  const s02Disp = k06Chris4.natalStructuralSignature.authorityDistribution.find(
    (a) => a.scope === 'dispositional_authority'
  );
  const hCheck = evaluateRuleMathModel('herfindahl_concentration_index', null, {
    basinCounts: [55, 12, 8, 8, 7, 5, 5],
    totalExpectedPopulation: 100,
  });
  assert(
    s01Jup !== undefined &&
      s01Jup.axes.temporal.status === 'deferred_to_k09' &&
      s01Jup.strictlySeparatesHealthAuthorityDominanceCriticality === true &&
      s01Jup.compositeDominanceScoreComputed === false &&
      s02Disp !== undefined &&
      s02Disp.renormalized === false &&
      s02Disp.concentrationNeutralityPreserved === true &&
      s02Disp.herfindahlConcentrationC !== null &&
      Math.abs((hCheck.r07Output?.herfindahlOutput?.concentration ?? 0) - 0.34) < 0.002 &&
      Math.abs((hCheck.r07Output?.herfindahlOutput?.effectiveHubs ?? 0) - 2.94) < 0.02,
    'Package 05 Phase 4/5 failed: S01 separation or S02 Herfindahl calculation failed'
  );

  // K06-3: S03 Critical Dependency, §21 Collective Planetary Core (Chris 4 4-planet cycle), S04 cyclic bottleneck guard
  const c4Core = k06Chris4.natalStructuralSignature.dependencyArchitecture.collectivePlanetaryCores[0];
  const dispBtn = k06Chris4.natalStructuralSignature.vulnerabilityProfile.bottlenecks.find(
    (b) => b.bottleneckType === 'dispositional'
  );
  assert(
    k06Chris4.natalStructuralSignature.criticalityProfile.every(
      (cd) => cd.mutatedOriginalChart === false && cd.centralityEqualsCriticalityAssumed === false
    ) &&
      c4Core !== undefined &&
      c4Core.memberEntities.length === 4 &&
      c4Core.individualIdentitiesPreserved === true &&
      c4Core.recursiveStrengthAmplificationBlocked === true &&
      c4Core.collectiveCoreIsAdditionalAnalyticalEntity === true &&
      dispBtn !== undefined &&
      dispBtn.executionStatus === 'unresolved' &&
      !dispBtn.limitingFactor.includes('established_functional_bottleneck') &&
      k06Chris4.natalStructuralSignature.vulnerabilityProfile.bottlenecks.length === 6,
    'Package 05 Phase 4/5 failed: S03/§21 collective core or S04 cyclic SCC guard failed'
  );

  // K06-4: S05 Resilience, S06 Redundancy, S07 Foundational (Asc/Moon/Sun distinct), S09 Configuration Exclusion, S10/S11
  const foundProf = k06Chris4.natalStructuralSignature.foundationalProfile;
  assert(
    k06Chris4.natalStructuralSignature.resilienceProfile.domainResilience.length === 6 &&
      k06Chris4.natalStructuralSignature.resilienceProfile.domainResilience.every((d) => d.constraintsErased === false) &&
      k06Chris4.natalStructuralSignature.resilienceProfile.redundancyPathways.length > 0 &&
      foundProf.ascendantMoonSunKeptDistinct === true &&
      foundProf.ahiComputed === false &&
      foundProf.components.kendra_network.entities.includes('house:vedic_lahiri:H10') &&
      k06Chris4.natalStructuralSignature.configurationArchitecture.ysiComputed === false &&
      k06Chris4.natalStructuralSignature.configurationArchitecture.dsiComputed === false &&
      k06Chris4.natalStructuralSignature.robustnessProfile.reinforcementRecords.every(
        (r) => r.crossDomainAutoConflationBlocked === true
      ) &&
      k06Chris4.natalStructuralSignature.vulnerabilityProfile.constraints.every(
        (c) => c.autoCascadingBlocked === true
      ),
    'Package 05 Phase 4/5 failed: S05/S06/S07/S09/S10/S11 structural invariants failed'
  );

  // K06-5: S08 All 12 Houses (10 facets, BHSI/BVI uncomputed) + 12x12 Directional HIM (asymmetric edges preserved)
  const houseRecs = k06Chris4.natalStructuralSignature.houseArchitecture.houseRecords;
  const him = k06Chris4.natalStructuralSignature.houseArchitecture.houseInterconnectionMatrix;
  const houseInboundSeries = k06Chris4.natalStructuralSignature.robustnessProfile.structuralBalanceProfiles.find(
    (b) => b.metricLabel === 'D1_house_inbound_connection_distribution'
  );
  const asymmetricExists = him.cells.some((c) => {
    if (c.fromHouse === c.toHouse || (!c.hasAspect && !c.hasOccupationLink)) return false;
    const rev = him.cells.find((r) => r.fromHouse === c.toHouse && r.toHouse === c.fromHouse);
    return (
      rev !== undefined &&
      (c.hasAspect !== rev.hasAspect || c.hasOccupationLink !== rev.hasOccupationLink)
    );
  });
  assert(
    houseRecs.length === 12 &&
      houseRecs.every(
        (h) =>
          K06_HOUSE_FACETS.every((f) => Boolean(h.facets[f])) &&
          h.bhsiComputed === false &&
          h.bviComputed === false
      ) &&
      him.size === 12 &&
      him.directional === true &&
      him.cells.length === 144 &&
      him.nonZeroEdgeCount > 0 &&
      asymmetricExists &&
      houseInboundSeries !== undefined &&
      houseInboundSeries.values.some((v) => v > 0),
    'Package 05 Phase 4/5 failed: S08 12 HSRs, 12x12 directional HIM asymmetry, or S12 real house distribution failed'
  );

  // K06-6: S12 Equal-mean unequal-SD probe (mean 65.00; SD 4.08 vs 28.94) & S13 cross-Varga contrast (Jupiter D1 vs D9)
  const chartAProf = k06Chris4.natalStructuralSignature.robustnessProfile.structuralBalanceProfiles.find(
    (b) => b.metricLabel === 'K06_S12_EqualMean_Uniform_ChartA'
  );
  const chartBProf = k06Chris4.natalStructuralSignature.robustnessProfile.structuralBalanceProfiles.find(
    (b) => b.metricLabel === 'K06_S12_EqualMean_Polarised_ChartB'
  );
  const jupCrossVargaContrast = k06Chris4.natalStructuralSignature.divisionalArchitecture.divisionalContrasts.find(
    (c) => c.planet === 'Jupiter' && c.targetFrame === 'D9'
  );
  assert(
    chartAProf !== undefined &&
      chartBProf !== undefined &&
      Math.abs(chartAProf.mean - 65) < 0.01 &&
      Math.abs(chartBProf.mean - 65) < 0.01 &&
      Math.abs(chartAProf.populationSd - 4.08) < 0.05 &&
      Math.abs(chartBProf.populationSd - 28.94) < 0.05 &&
      chartAProf.polarisationClassification === 'relatively_uniform' &&
      chartBProf.polarisationClassification === 'high_polarisation' &&
      k06Chris4.natalStructuralSignature.divisionalArchitecture.equalVargaVotingForbidden === true &&
      jupCrossVargaContrast !== undefined,
    'Package 05 Phase 4/5 failed: S12 equal-mean unequal-SD or S13 D1-vs-D9 contrast failed'
  );

  // K06-7: S14 Life Domains (6 domains, 15 overlaps, non-causal) & S16 Emergent Patterns (12 patterns, non-predictive)
  const domainMap = k06Chris4.natalStructuralSignature.domainArchitecture;
  const emergent = k06Chris4.natalStructuralSignature.robustnessProfile.emergentPatterns;
  assert(
    K06_LIFE_DOMAINS.every((d) => Boolean(domainMap.domains[d])) &&
      domainMap.overlaps.length === 15 &&
      domainMap.causalClaimMade === false &&
      domainMap.overlaps.every((o) => o.isStructuralFindingNotCausalClaim === true) &&
      emergent.length === K06_EMERGENT_PATTERN_IDS.length &&
      emergent.every((e) => e.isDeterministicArchetypeOrPrediction === false) &&
      emergent.find((e) => e.patternId === 'Collective-core')?.active === true &&
      emergent.find((e) => e.patternId === 'Divisional-contrast')?.active === true,
    'Package 05 Phase 4/5 failed: S14 domain interdependence or S16 emergent patterns failed'
  );

  // K06-8: S15 Real 4-Layer Sensitivity Recomputation on boundary cusp probe (Ascendant 29.8° Aries + 5m -> Taurus!)
  const sensRepoClone = JSON.parse(JSON.stringify(pChris4.k01Repository)) as typeof pChris4.k01Repository;
  const ascLonEvSens = sensRepoClone.natalEvidence.find(
    (e) => e.frame === 'vedic_lahiri' && e.observation.code === 'VEDIC_D1_ASCENDANT_LONGITUDE'
  );
  if (ascLonEvSens) {
    ascLonEvSens.measurements.find((m) => m.metric === 'longitude_deg')!.value = 29.8;
    ascLonEvSens.measurements.find((m) => m.metric === 'degree_in_sign')!.value = 29.8;
    ascLonEvSens.measurements.find((m) => m.metric === 'sign')!.value = 'Aries';
  }
  const k06SensTest = evaluateK06StructuralIntelligence(
    sensRepoClone,
    pChris4.k02State,
    pChris4.k03Authority,
    pChris4.k04Relational,
    k05FullChris4,
    {
      perturbationScenarios: [
        { scenarioId: 'boundary_plus_5m', label: 'Ascendant Boundary +5m', timeDeltaMinutes: 5 },
      ],
    }
  );
  const bPlus5 = k06SensTest.natalStructuralSignature.robustnessProfile.sensitivity.scenarios[0];
  assert(
    bPlus5 !== undefined &&
      bPlus5.recomputedRealGraph === true &&
      bPlus5.isGenericVargaHeuristic === false &&
      k06SensTest.natalStructuralSignature.robustnessProfile.sensitivity.sandhiBoundaryEntities.includes(
        'ascendant:Ascendant'
      ) &&
      bPlus5.astronomicalChanges.some((a) => a.subject === 'Ascendant' && a.deltaDeg > 0.5) &&
      bPlus5.classificationChanges.some(
        (c) =>
          c.entity === 'ascendant:Ascendant' &&
          c.metric === 'D1_sign' &&
          c.baseValue === 'Aries' &&
          c.perturbedValue === 'Taurus'
      ) &&
      bPlus5.structuralChanges.some(
        (s) => s.metric === 'lagnesh' && s.baseValue === 'Mars' && s.perturbedValue === 'Venus' && s.changed === true
      ),
    'Package 05 Phase 4/5 failed: S15 4-layer boundary recomputation did not detect Aries->Taurus / Mars->Venus shift'
  );

  // K06-9: §27 StructuralFinding across S01-S16, §22 Competing Axes, Temporal Isolation (Dasha change = invariant NSS), Determinism, Focused size & Deep Immutability
  const dashaShiftRepo = JSON.parse(JSON.stringify(pChris4.k01Repository)) as typeof pChris4.k01Repository;
  dashaShiftRepo.temporalEvidence = dashaShiftRepo.temporalEvidence.map((t) => ({
    ...t,
    observation: { ...t.observation, summary: 'MUTATED_SYNTHETIC_DASHA_PERIOD_TEST' },
  }));
  const k06AfterDashaChange = evaluateK06StructuralIntelligence(
    dashaShiftRepo,
    pChris4.k02State,
    pChris4.k03Authority,
    pChris4.k04Relational,
    k05FullChris4
  );

  const dimsInFindings = new Set(k06Chris4.findings.map((f) => f.structuralDimension));
  const fullK06Bytes = utf8Encoder.encode(JSON.stringify(k06Chris4)).length;
  const focusedK06Bytes = utf8Encoder.encode(JSON.stringify(k06Chris4.focusedConsumption)).length;
  assert(
    K06_DIMENSION_IDS.every((d) => dimsInFindings.has(d)) &&
      k06Chris4.competingAxesForK07.readyForK07ConflictAnalysis === true &&
      k06Chris4.competingAxesForK07.entities.every((e) => e.collapsedToNetScore === false) &&
      JSON.stringify(k06Chris4.natalStructuralSignature) ===
        JSON.stringify(k06Chris4Repeat.natalStructuralSignature) &&
      JSON.stringify(k06Chris4.findings) === JSON.stringify(k06Chris4Repeat.findings) &&
      k06AfterDashaChange.natalStructuralSignature.independentFromTemporalDasha === true &&
      JSON.stringify(k06AfterDashaChange.natalStructuralSignature) ===
        JSON.stringify(
          evaluateK06StructuralIntelligence(
            pChris4.k01Repository,
            pChris4.k02State,
            pChris4.k03Authority,
            pChris4.k04Relational,
            k05FullChris4
          ).natalStructuralSignature
        ) &&
      focusedK06Bytes < fullK06Bytes &&
      JSON.stringify(pChris4.k01Repository) === k01K06Before &&
      JSON.stringify(pChris4.k02State) === k02K06Before &&
      JSON.stringify(pChris4.k03Authority) === k03K06Before &&
      JSON.stringify(pChris4.k04Relational) === k04K06Before &&
      JSON.stringify(k05FullChris4) === k05K06Before,
    'Package 05 Phase 4/5 failed: S01-S16 findings coverage, determinism, temporal isolation, focused size, or immutability violated'
  );

  console.log(
    `>>> Package 05 Phase 4 & 5 Verification Suite (K06): ALL CRITERIA PASSED (findings=${k06Chris4.findings.length}, dims=16/16, projections=5, cores=${k06Chris4.countsSummary.collectiveCores}, HIM_edges=${him.nonZeroEdgeCount}/144, patternsActive=${k06Chris4.countsSummary.activeEmergentPatterns}/12, focused=${focusedK06Bytes}B < full=${fullK06Bytes}B).`
  );

  // =========================================================================
  // 4m-bis. Package 05 Phase 6 Verification Suite (K07 Core: CF01–CF14, Alignment, CR01–CR09, Competing Math & CIR)
  // =========================================================================
  console.log('\n--- Package 05 Phase 6 Verification Suite (K07 Conflict Core) ---');
  assert(
    K07_CONFLICT_FAMILY_IDS.length === 14 &&
      K07_CONFLICT_FAMILY_CATALOG.CF01.name === 'Dimensional' &&
      K07_CONFLICT_FAMILY_CATALOG.CF14.name === 'Historical and Contextual' &&
      K07_RELATIONSHIP_CLASS_IDS.length === 9 &&
      K07_RELATIONSHIP_CLASS_CATALOG.CR07.label === 'Methodological disagreement' &&
      K07_RELATIONSHIP_CLASS_CATALOG.CR08.label === 'Direct contradiction' &&
      K07_ALIGNMENT_AXES.length === 10 &&
      getVerificationRecord('safe_competing_ratio')?.mathematicalMaturityLevel === 'L1' &&
      getVerificationRecord('K07_PROPOSITION_ALIGNMENT_TEST')?.empiricalStatus === 'not_validated',
    'Package 05 Phase 6 failed: Authoritative K07 taxonomy or R08 registration incomplete'
  );

  // K07-1: 10-Axis Proposition Alignment separating D1/D9 contrast from identical-input CF13 discrepancy
  const d1VsD9Align = evaluatePropositionAlignment({
    probeId: 'd1_d9_jupiter_probe',
    sideA: {
      label: 'Jupiter D1 Capricorn Debilitated',
      subject: 'planet:Jupiter',
      targetProperty: 'positional_integrity',
      proposition: 'jupiter_cross_divisional_condition',
      chartFrame: 'vedic_lahiri',
      methodology: 'vedic_parashari',
      temporalScope: 'natal_invariant',
      measurementMeaning: 'd1_rashi_dignity',
      units: 'categorical',
      requiredConditions: 'd1_chart',
      analyticalObjective: 'divisional_condition',
      polarity: 'constraining',
      claimSignature: 'Capricorn_debilitated',
    },
    sideB: {
      label: 'Jupiter D9 Cancer Exalted',
      subject: 'planet:Jupiter',
      targetProperty: 'divisional_condition',
      proposition: 'jupiter_cross_divisional_condition',
      chartFrame: 'vedic_lahiri:D9',
      methodology: 'vedic_parashari',
      temporalScope: 'natal_invariant',
      measurementMeaning: 'd9_navamsa_dignity',
      units: 'categorical',
      requiredConditions: 'd9_chart',
      analyticalObjective: 'divisional_condition',
      polarity: 'supporting',
      claimSignature: 'Cancer_exalted',
    },
    mutuallyExclusiveClaims: true,
  });

  const identicalInputDiscrepancyAlign = evaluatePropositionAlignment({
    probeId: 'cf13_ephemeris_discrepancy_probe',
    sideA: {
      label: 'Provider A D1 Jupiter Sidereal Longitude',
      subject: 'planet:Jupiter',
      targetProperty: 'sidereal_longitude',
      proposition: 'd1_sidereal_longitude_lahiri',
      chartFrame: 'vedic_lahiri',
      methodology: 'swiss_ephemeris_lahiri',
      temporalScope: 'natal_invariant',
      measurementMeaning: 'ecliptic_sidereal_longitude',
      units: 'degrees',
      requiredConditions: 'identical_birth_instant_and_lahiri',
      analyticalObjective: 'evidence_verification_and_compatibility',
      polarity: 'supporting',
      claimSignature: 'lon=275.42',
      conventionsKey: 'lahiri_true_utc',
      isComputationalFact: true,
    },
    sideB: {
      label: 'Provider B D1 Jupiter Sidereal Longitude (Divergent Under Identical Inputs)',
      subject: 'planet:Jupiter',
      targetProperty: 'sidereal_longitude',
      proposition: 'd1_sidereal_longitude_lahiri',
      chartFrame: 'vedic_lahiri',
      methodology: 'swiss_ephemeris_lahiri',
      temporalScope: 'natal_invariant',
      measurementMeaning: 'ecliptic_sidereal_longitude',
      units: 'degrees',
      requiredConditions: 'identical_birth_instant_and_lahiri',
      analyticalObjective: 'evidence_verification_and_compatibility',
      polarity: 'constraining',
      claimSignature: 'lon=281.10',
      conventionsKey: 'lahiri_true_utc',
      isComputationalFact: true,
    },
  });

  assert(
    d1VsD9Align.alignmentVerdict === 'different_frame' &&
      d1VsD9Align.directContradictionEligible === false &&
      d1VsD9Align.nonAstrologicallyReconcilable === false &&
      identicalInputDiscrepancyAlign.alignmentVerdict === 'computational_discrepancy_same_inputs' &&
      identicalInputDiscrepancyAlign.nonAstrologicallyReconcilable === true &&
      identicalInputDiscrepancyAlign.directContradictionEligible === false,
    'Package 05 Phase 6 failed: 10-axis Proposition Alignment Test failed to separate D1/D9 contrast from identical-input discrepancy'
  );

  // K07-2: Competing-Influence Dual-Channel Math (S=85,C=80 vs S=15,C=10 + S=0,C=0 zero denominator + incompatible scale rejection)
  const highCompeting = evaluateCompetingInfluenceMath({
    profileId: 'high_competing',
    label: 'High Competing Forces (85 vs 80)',
    strengthS: 85,
    challengeC: 80,
    unitS: 'normalized_synthetic_units',
    unitC: 'normalized_synthetic_units',
    scaleCompatible: true,
  });
  const lowCompeting = evaluateCompetingInfluenceMath({
    profileId: 'low_competing',
    label: 'Low Competing Forces (15 vs 10)',
    strengthS: 15,
    challengeC: 10,
    unitS: 'normalized_synthetic_units',
    unitC: 'normalized_synthetic_units',
    scaleCompatible: true,
  });
  const zeroDenomCompeting = evaluateCompetingInfluenceMath({
    profileId: 'zero_denom',
    label: 'Zero Forces (0 vs 0)',
    strengthS: 0,
    challengeC: 0,
    unitS: 'normalized_synthetic_units',
    unitC: 'normalized_synthetic_units',
    scaleCompatible: true,
  });
  const incompatibleScaleAttempt = evaluateCompetingInfluenceMath({
    profileId: 'mixed_units',
    label: 'Incompatible Units Rejection (Virupas vs BAV Bindus)',
    strengthS: 329.93,
    challengeC: 4,
    unitS: 'virupas',
    unitC: 'bindus',
  });

  assert(
    highCompeting.valid === true &&
      lowCompeting.valid === true &&
      highCompeting.netOrientation === 5 &&
      lowCompeting.netOrientation === 5 &&
      highCompeting.combinedIntensity === 165 &&
      lowCompeting.combinedIntensity === 25 &&
      highCompeting.coexistenceIntensity === 80 &&
      lowCompeting.coexistenceIntensity === 10 &&
      highCompeting.quadrant === 'strong_competing_forces' &&
      lowCompeting.quadrant === 'limited_influence' &&
      zeroDenomCompeting.valid === true &&
      zeroDenomCompeting.netOrientation === 0 &&
      zeroDenomCompeting.combinedIntensity === 0 &&
      zeroDenomCompeting.relativeOrientation === null &&
      zeroDenomCompeting.relativeBalance === null &&
      zeroDenomCompeting.denominatorZeroGuardApplied === true &&
      incompatibleScaleAttempt.valid === false &&
      incompatibleScaleAttempt.scaleCompatible === false &&
      incompatibleScaleAttempt.quadrant === 'blocked_incompatible_units' &&
      incompatibleScaleAttempt.netOrientation === null &&
      highCompeting.conflictSeverityIndexComputed === false,
    'Package 05 Phase 6 failed: Competing-influence dual-channel math, zero-denom safety, or incompatible-scale rejection failed'
  );

  // K07-3: Chris 4 Real Chart CIR Execution + Coverage Verification of All 14 CF* & All 9 CR* + Deep Immutability
  const k01K07Before = JSON.stringify(pChris4.k01Repository);
  const k02K07Before = JSON.stringify(pChris4.k02State);
  const k03K07Before = JSON.stringify(pChris4.k03Authority);
  const k04K07Before = JSON.stringify(pChris4.k04Relational);
  const k05K07Before = JSON.stringify(k05FullChris4);
  const k06K07Before = JSON.stringify(k06Chris4);

  const k07Chris4 = detectAndClassifyK07Conflicts(
    pChris4.k01Repository,
    pChris4.k02State,
    pChris4.k03Authority,
    pChris4.k04Relational,
    k05FullChris4,
    k06Chris4
  );
  const k07Chris4Repeat = detectAndClassifyK07Conflicts(
    pChris4.k01Repository,
    pChris4.k02State,
    pChris4.k03Authority,
    pChris4.k04Relational,
    k05FullChris4,
    k06Chris4
  );

  const issue1Summary = k07Chris4.issueRegisterFindingsSummary.find((x) => x.issueId === 'ISSUE_#1');
  const issue3Summary = k07Chris4.issueRegisterFindingsSummary.find((x) => x.issueId === 'ISSUE_#3');
  const issue4Summary = k07Chris4.issueRegisterFindingsSummary.find((x) => x.issueId === 'ISSUE_#4');
  const issue5Summary = k07Chris4.issueRegisterFindingsSummary.find((x) => x.issueId === 'ISSUE_#5');
  const issue7Summary = k07Chris4.issueRegisterFindingsSummary.find((x) => x.issueId === 'ISSUE_#7');

  assert(
    k07Chris4.countsSummary.familiesRepresented === 14 &&
      k07Chris4.cirRecords.every(
        (c) =>
          c.empiricalStatus === 'not_validated' &&
          c.reconciliationRefs.length === 0 &&
          c.intensityVsSignificance.conflictSeverityIndexComputed === false
      ) &&
      JSON.stringify(k07Chris4.cirRecords) === JSON.stringify(k07Chris4Repeat.cirRecords) &&
      issue1Summary !== undefined &&
      issue1Summary.relationshipClasses.includes('CR07') &&
      issue1Summary.autoResolved === false &&
      issue3Summary !== undefined &&
      issue3Summary.relationshipClasses.includes('CR07') &&
      issue4Summary !== undefined &&
      issue4Summary.relationshipClasses.includes('CR07') &&
      issue5Summary !== undefined &&
      issue5Summary.relationshipClasses.includes('CR07') &&
      issue7Summary !== undefined &&
      issue7Summary.relationshipClasses.includes('CR07') &&
      k07Chris4.cirRecords.some((c) => c.subjects.includes('planet:Jupiter') && c.primaryConflictFamily === 'CF05') &&
      k07Chris4.cirRecords.some((c) => c.subjects.includes('planet:Jupiter') && c.primaryConflictFamily === 'CF04') &&
      k07Chris4.cirRecords.some((c) => c.primaryConflictFamily === 'CF09') &&
      k07Chris4.countsSummary.dependencyLinksCount > 0,
    'Package 05 Phase 6 failed: Chris 4 CF01-CF14 coverage, Issue Register CR07 surfacing, Phase 7 deferral, or determinism failed'
  );

  // Probe run verifying all 9 CR01–CR09 classes + nonAstrologicallyReconcilable CF13 + CR08 aligned contradiction
  const k07FullMatrixProbe = detectAndClassifyK07Conflicts(
    pChris4.k01Repository,
    pChris4.k02State,
    pChris4.k03Authority,
    pChris4.k04Relational,
    k05FullChris4,
    k06Chris4,
    {
      syntheticConflictProbes: [
        {
          probeId: 'aligned_contradiction_cr08',
          conflictFamilies: ['CF11'],
          origin: 'primary',
          subjects: ['planet:Mars'],
          propositionRef: 'prop:identical_conditions_contradiction_probe',
          analyticalScope: 'aligned_contradiction_test',
          mutuallyExclusiveClaims: true,
          sideA: {
            label: 'Exact identical proposition held true',
            subject: 'planet:Mars',
            targetProperty: 'positional_integrity',
            proposition: 'mars_exact_condition',
            chartFrame: 'vedic_lahiri',
            methodology: 'vedic_parashari',
            temporalScope: 'natal_invariant',
            measurementMeaning: 'exact_sign_rulership',
            units: 'categorical',
            requiredConditions: 'exact_same_conditions',
            analyticalObjective: 'planetary_dignity_and_positional_condition',
            polarity: 'supporting',
            claimSignature: 'assert_true',
          },
          sideB: {
            label: 'Exact identical proposition held false',
            subject: 'planet:Mars',
            targetProperty: 'positional_integrity',
            proposition: 'mars_exact_condition',
            chartFrame: 'vedic_lahiri',
            methodology: 'vedic_parashari',
            temporalScope: 'natal_invariant',
            measurementMeaning: 'exact_sign_rulership',
            units: 'categorical',
            requiredConditions: 'exact_same_conditions',
            analyticalObjective: 'planetary_dignity_and_positional_condition',
            polarity: 'constraining',
            claimSignature: 'assert_false',
          },
        },
        {
          probeId: 'identical_input_cf13_discrepancy',
          conflictFamilies: ['CF13'],
          origin: 'primary',
          subjects: ['planet:Jupiter'],
          propositionRef: 'prop:identical_input_d1_longitude_discrepancy',
          analyticalScope: 'computational_integrity_check',
          sideA: {
            label: 'Engine A D1 Jupiter Longitude 275.42°',
            subject: 'planet:Jupiter',
            targetProperty: 'sidereal_longitude',
            proposition: 'd1_sidereal_longitude',
            chartFrame: 'vedic_lahiri',
            methodology: 'swiss_ephemeris_lahiri',
            temporalScope: 'natal_invariant',
            measurementMeaning: 'ecliptic_sidereal_longitude',
            units: 'degrees',
            requiredConditions: 'identical_utc_and_lahiri',
            analyticalObjective: 'evidence_verification_and_compatibility',
            polarity: 'supporting',
            claimSignature: 'lon=275.42',
            conventionsKey: 'lahiri_mean',
            isComputationalFact: true,
          },
          sideB: {
            label: 'Engine B D1 Jupiter Longitude 281.10°',
            subject: 'planet:Jupiter',
            targetProperty: 'sidereal_longitude',
            proposition: 'd1_sidereal_longitude',
            chartFrame: 'vedic_lahiri',
            methodology: 'swiss_ephemeris_lahiri',
            temporalScope: 'natal_invariant',
            measurementMeaning: 'ecliptic_sidereal_longitude',
            units: 'degrees',
            requiredConditions: 'identical_utc_and_lahiri',
            analyticalObjective: 'evidence_verification_and_compatibility',
            polarity: 'constraining',
            claimSignature: 'lon=281.10',
            conventionsKey: 'lahiri_mean',
            isComputationalFact: true,
          },
        },
      ],
    }
  );

  assert(
    k07FullMatrixProbe.countsSummary.relationshipClassesRepresented === 9 &&
      k07FullMatrixProbe.countsSummary.unreconcilableComputationalCount === 1 &&
      k07FullMatrixProbe.unreconcilableComputationalDiscrepancies[0].nonAstrologicallyReconcilable === true &&
      k07FullMatrixProbe.unreconcilableComputationalDiscrepancies[0].primaryConflictFamily === 'CF13' &&
      JSON.stringify(pChris4.k01Repository) === k01K07Before &&
      JSON.stringify(pChris4.k02State) === k02K07Before &&
      JSON.stringify(pChris4.k03Authority) === k03K07Before &&
      JSON.stringify(pChris4.k04Relational) === k04K07Before &&
      JSON.stringify(k05FullChris4) === k05K07Before &&
      JSON.stringify(k06Chris4) === k06K07Before,
    'Package 05 Phase 6 failed: All 9 CR01-CR09 classes, nonAstrologicallyReconcilable flag, or K01-K06 deep immutability failed'
  );

  console.log(
    `>>> Package 05 Phase 6 Verification Suite (K07 Core): ALL CRITERIA PASSED (Chris4_CIRs=${k07Chris4.countsSummary.totalCirs}, CF_coverage=14/14, CR_coverage_with_probe=${k07FullMatrixProbe.countsSummary.relationshipClassesRepresented}/9, IssueRegister_CIRs=${k07Chris4.countsSummary.issueRegisterCirsCount}, CDG_links=${k07Chris4.countsSummary.dependencyLinksCount}).`
  );

  // =========================================================================
  // 4m-ter. Package 05 Phase 7 Verification Suite (K07 Reconciliation, Unified Stage 6-8 Pipeline, 3-Tier Efficiency)
  // =========================================================================
  console.log('\n--- Package 05 Phase 7 Verification Suite (K07 Reconciliation & K01-K07 E2E) ---');
  assert(
    K07_RECONCILIATION_MECHANISM_IDS.length === 8 &&
      K07_RECONCILIATION_MECHANISM_CATALOG.RM01.name === 'Dimensional separation' &&
      K07_RECONCILIATION_MECHANISM_CATALOG.RM08.intentionalNonResolution === true &&
      K07_NCS_FINGERPRINT_IDS.length === 10 &&
      K07_SENSITIVITY_CLASS_IDS.length === 7 &&
      K01_TO_K07_STAGE_ORDER.length === 8 &&
      getVerificationRecord('RM01')?.empiricalStatus === 'not_validated' &&
      getVerificationRecord('RM08')?.empiricalStatus === 'not_validated' &&
      getVerificationRecord('K07_CONFLICT_RESOLUTION_MATRIX')?.empiricalStatus === 'not_validated' &&
      getVerificationRecord('K07_RESIDUAL_CONFLICT_INTELLIGENCE')?.empiricalStatus === 'not_validated' &&
      getVerificationRecord('K07_NATAL_CONFLICT_SIGNATURE')?.empiricalStatus === 'not_validated' &&
      getVerificationRecord('K07_CONFLICT_STABILITY_MATRIX')?.empiricalStatus === 'not_validated',
    'Package 05 Phase 7 failed: RM01-RM08, 10 NCS, 7 sensitivity classes, or R08 registration incomplete'
  );

  // K07-P7-1: Unregistered reconciliation rule throws UnregisteredReconciliationRuleError
  let threwUnregisteredRecon = false;
  try {
    getK07ReconciliationMechanismRule('RM99_FAKE_RULE');
  } catch (err) {
    threwUnregisteredRecon = err instanceof UnregisteredReconciliationRuleError;
  }
  assert(threwUnregisteredRecon, 'Package 05 Phase 7 failed: unregistered reconciliation rule did not throw UnregisteredReconciliationRuleError');

  // K07-P7-2: Residual Conflict Math (§26) separates mitigation from independent compensation
  const residualProbeMath = computeResidualConflictMath({
    probeId: 'p7_residual_probe',
    label: 'Synthetic Uncalibrated Mitigation vs Compensation Check',
    originalConstraint: 80,
    mitigationProportion: 0.25,
    compensatingSupport: 40,
    unit: 'normalized_synthetic_units',
  });
  assert(
    residualProbeMath.residualConstraint === 60 &&
      residualProbeMath.compensatingSupport === 40 &&
      residualProbeMath.separateCompensationPreserved === true &&
      residualProbeMath.calibrationStatus === 'uncalibrated_synthetic_only' &&
      residualProbeMath.empiricalStatus === 'not_validated',
    'Package 05 Phase 7 failed: Residual conflict math did not keep residual=60 and compensation=40 separate'
  );

  // K07-P7-3: Full K01-K07 8-Stage Pipeline on Chris 4 + Determinism + Immutability + 3-Tier Containment
  const chris4SourceForPhase7 = realChartFixtures.find(
    (f) => f.id === 'real_freeastroapi_export_chris4'
  )!.source;
  const chris4FullBundleA = buildAnalyticalKernelK01ToK07Bundle(chris4SourceForPhase7, {
    k07Options: {
      residualCandidateProbes: [
        {
          probeId: 'c4_residual_probe',
          label: 'Synthetic Residual Probe',
          originalConstraint: 80,
          mitigationProportion: 0.25,
          compensatingSupport: 40,
          unit: 'normalized_synthetic_units',
        },
      ],
    },
  });
  const chris4FullBundleB = buildAnalyticalKernelK01ToK07Bundle(chris4SourceForPhase7, {
    k07Options: {
      residualCandidateProbes: [
        {
          probeId: 'c4_residual_probe',
          label: 'Synthetic Residual Probe',
          originalConstraint: 80,
          mitigationProportion: 0.25,
          compensatingSupport: 40,
          unit: 'normalized_synthetic_units',
        },
      ],
    },
  });

  const normK07 = (x: unknown) =>
    JSON.stringify(x, (k, v) =>
      k === 'generatedAtUtc' || k === 'preparedAtUtc' || k === 'measuredAtUtc'
        ? 'FIXED'
        : k === 'durationMs' || k === 'totalDurationMs'
        ? 0
        : v
    );
  assert(
    normK07(chris4FullBundleA) === normK07(chris4FullBundleB),
    'Package 05 Phase 7 failed: Full 8-stage K01-K07 pipeline is non-deterministic'
  );

  assert(
    JSON.stringify(pChris4.k01Repository) === k01K07Before &&
      JSON.stringify(pChris4.k02State) === k02K07Before &&
      JSON.stringify(pChris4.k03Authority) === k03K07Before &&
      JSON.stringify(pChris4.k04Relational) === k04K07Before &&
      JSON.stringify(k05FullChris4) === k05K07Before &&
      JSON.stringify(k06Chris4) === k06K07Before,
    'Package 05 Phase 7 failed: K01-K06 state was mutated during K07 reconciliation'
  );

  // Verify deferredCapabilities boundary (K05-K07 active; K08-K10 / R05-R06 / composite indices deferred)
  assert(
    !chris4FullBundleA.manifest.deferredCapabilities.some(
      (d) => d.includes('K05') || d.includes('K06') || d.includes('K07')
    ) &&
      chris4FullBundleA.manifest.deferredCapabilities.some((d) => d.includes('K08')) &&
      chris4FullBundleA.manifest.deferredCapabilities.some((d) => d.includes('K09')) &&
      chris4FullBundleA.manifest.deferredCapabilities.some((d) => d.includes('K10')),
    'Package 05 Phase 7 failed: manifest deferredCapabilities mismatch'
  );

  // Qualitative real-chart conflicts strictly stay 'unquantified' (no undocumented numeric cutoffs)
  assert(
    chris4FullBundleA.k07Conflict.conflictResolutionMatrix.every(
      (m) =>
        m.forbidsMaxStrengthOrMaxRankAutoResolution === true &&
        (m.intensityBand === 'unquantified' || m.intensityBasis === 'uncalibrated_illustrative_numeric_probe')
    ),
    'Package 05 Phase 7 failed: Matrix introduced uncalibrated numeric intensity band on qualitative finding'
  );

  // Every CIR has RER, 6-stage ledger, and valid 4 independent status axes
  const chris4K07 = chris4FullBundleA.k07Conflict;
  assert(
    chris4K07.cirRecords.length === chris4K07.reconciliationExecutionRecords.length &&
      chris4K07.cirRecords.every(
        (c) =>
          c.reconciliationRefs.length === 1 &&
          c.reconciliationStatus !== 'pending_phase7_reconciliation' &&
          c.empiricalStatus === 'not_validated'
      ) &&
      chris4K07.reconciliationExecutionRecords.every(
        (r) => r.reconciliationLedgerStages.length === 6 && r.empiricalStatus === 'not_validated'
      ) &&
      chris4K07.natalConflictSignature.countsSummary.totalFingerprintsDefined === 10 &&
      chris4K07.conflictStabilityMatrix.rows.length === chris4K07.cirRecords.length,
    'Package 05 Phase 7 failed: CIR/RER 1-to-1 invariant, 6-stage ledger, NCS, or Stability Matrix broken'
  );

  // K07-P7-4: Naive auto-resolution & computational discrepancy hard blocks + full RM01-RM08 & edge-case coverage
  const cf13DiscrepancyCir = k07FullMatrixProbe.unreconcilableComputationalDiscrepancies[0];
  const naiveMaxStrAttempt = validateReconciliationAttempt({
    cir: chris4K07.cirRecords[0],
    mechanismIdOrRuleId: 'RM05',
    attemptStrategy: 'naive_max_strength',
  });
  const naiveMaxAcAttempt = validateReconciliationAttempt({
    cir: chris4K07.cirRecords[0],
    mechanismIdOrRuleId: 'RM06',
    attemptStrategy: 'naive_max_ac_rank',
  });
  const blockedAstroOnCf13 = validateReconciliationAttempt({
    cir: cf13DiscrepancyCir,
    mechanismIdOrRuleId: 'RM05',
  });
  const blockedRm07OnIdentical = validateReconciliationAttempt({
    cir: cf13DiscrepancyCir,
    mechanismIdOrRuleId: 'RM07',
  });
  assert(
    !naiveMaxStrAttempt.allowed &&
      !naiveMaxAcAttempt.allowed &&
      !blockedAstroOnCf13.allowed &&
      !blockedRm07OnIdentical.allowed,
    'Package 05 Phase 7 failed: Naive max(strength)/max(AC*) or computational discrepancy reconciliation blocks failed'
  );

  // Comprehensive probe exercising all RM01-RM08 + CR09 indeterminate + CF08 unqualified + strictNonProvisional
  const k07Phase7EdgeProbe = evaluateK07ConflictIntelligence(
    pChris4.k01Repository,
    pChris4.k02State,
    pChris4.k03Authority,
    pChris4.k04Relational,
    k05FullChris4,
    k06Chris4,
    {
      strictNonProvisional: true,
      syntheticConflictProbes: [
        {
          probeId: 'p7_rm05_qualified_modification',
          conflictFamilies: ['CF08'],
          origin: 'derived',
          subjects: ['planet:Jupiter'],
          propositionRef: 'prop:qualified_neecha_bhanga_probe',
          analyticalScope: 'modification_rule_check',
          sideA: {
            label: 'Qualified Neecha Bhanga compensation',
            subject: 'planet:Jupiter',
            targetProperty: 'positional_integrity',
            proposition: 'jupiter_debilitated_relief',
            chartFrame: 'vedic_lahiri',
            methodology: 'vedic_parashari',
            temporalScope: 'natal_invariant',
            measurementMeaning: 'qualifying_compensation',
            units: 'categorical',
            requiredConditions: 'i01_true_dispositor_kendra',
            analyticalObjective: 'planetary_dignity_and_positional_condition',
            polarity: 'supporting',
            claimSignature: 'compensated_by_moon_or_dispositor',
          },
          sideB: {
            label: 'Debilitation in Capricorn baseline',
            subject: 'planet:Jupiter',
            targetProperty: 'positional_integrity',
            proposition: 'jupiter_debilitated_relief',
            chartFrame: 'vedic_lahiri',
            methodology: 'vedic_parashari',
            temporalScope: 'natal_invariant',
            measurementMeaning: 'd1_sign_debilitation',
            units: 'categorical',
            requiredConditions: 'd1_capricorn',
            analyticalObjective: 'planetary_dignity_and_positional_condition',
            polarity: 'constraining',
            claimSignature: 'capricorn_debilitation_baseline',
          },
        },
        {
          probeId: 'p7_cf08_unqualified_modification',
          conflictFamilies: ['CF08'],
          origin: 'derived',
          subjects: ['planet:Saturn'],
          propositionRef: 'prop:unqualified_modification_probe',
          analyticalScope: 'unqualified_mod_test',
          sideA: {
            label: 'Candidate relief missing prerequisite',
            subject: 'planet:Saturn',
            targetProperty: 'operating_condition',
            proposition: 'saturn_relief_candidate',
            chartFrame: 'vedic_lahiri',
            methodology: 'vedic_parashari',
            temporalScope: 'natal_invariant',
            measurementMeaning: 'candidate_relief',
            units: 'categorical',
            requiredConditions: 'kendra_from_lagna_satisfied',
            analyticalObjective: 'planetary_dignity_and_positional_condition',
            polarity: 'supporting',
            claimSignature: 'unverified_relief',
          },
          sideB: {
            label: 'Unmitigated constraint',
            subject: 'planet:Saturn',
            targetProperty: 'operating_condition',
            proposition: 'saturn_relief_candidate',
            chartFrame: 'vedic_lahiri',
            methodology: 'vedic_parashari',
            temporalScope: 'natal_invariant',
            measurementMeaning: 'baseline_constraint',
            units: 'categorical',
            requiredConditions: 'missing_bhanga_condition',
            analyticalObjective: 'planetary_dignity_and_positional_condition',
            polarity: 'constraining',
            claimSignature: 'baseline_retained',
          },
        },
        {
          probeId: 'p7_cr09_indeterminate_never_cr08',
          conflictFamilies: ['CF11'],
          origin: 'primary',
          subjects: ['planet:Mercury'],
          propositionRef: 'prop:indeterminate_missing_data_probe',
          analyticalScope: 'indeterminate_test',
          mutuallyExclusiveClaims: true,
          sideA: {
            label: 'Missing input metric A',
            subject: 'planet:Mercury',
            targetProperty: 'divisional_condition',
            proposition: 'mercury_d60_condition',
            chartFrame: 'vedic_lahiri:D60',
            methodology: 'vedic_parashari',
            temporalScope: 'natal_invariant',
            measurementMeaning: 'd60_shashtiamsa',
            units: 'categorical',
            requiredConditions: 'birth_time_exact',
            analyticalObjective: 'divisional_condition',
            polarity: 'indeterminate',
            claimSignature: 'unknown_d60',
          },
          sideB: {
            label: 'D1 placement',
            subject: 'planet:Mercury',
            targetProperty: 'divisional_condition',
            proposition: 'mercury_d60_condition',
            chartFrame: 'vedic_lahiri:D60',
            methodology: 'vedic_parashari',
            temporalScope: 'natal_invariant',
            measurementMeaning: 'd60_shashtiamsa',
            units: 'categorical',
            requiredConditions: 'birth_time_exact',
            analyticalObjective: 'divisional_condition',
            polarity: 'constraining',
            claimSignature: 'd1_pressure',
          },
        },
        {
          probeId: 'p7_cf13_convention_divergence_rm07',
          conflictFamilies: ['CF13'],
          origin: 'primary',
          subjects: ['planet:Sun'],
          propositionRef: 'prop:convention_threshold_divergence_rm07',
          analyticalScope: 'convention_check',
          sideA: {
            label: 'BPHS 6.5 Rupa Threshold',
            subject: 'planet:Sun',
            targetProperty: 'planetary_capacity',
            proposition: 'sun_minimum_strength_threshold',
            chartFrame: 'vedic_lahiri',
            methodology: 'MIN_STRENGTH_BPHS_6_5_SUN',
            temporalScope: 'natal_invariant',
            measurementMeaning: 'bphs_minimum_rupas',
            units: 'rupas',
            requiredConditions: 'bphs_convention',
            analyticalObjective: 'planetary_quantitative_capacity',
            polarity: 'constraining',
            claimSignature: 'requires_6_5',
            conventionsKey: 'bphs_6_5',
          },
          sideB: {
            label: 'Modern 5.0 Rupa Threshold',
            subject: 'planet:Sun',
            targetProperty: 'planetary_capacity',
            proposition: 'sun_minimum_strength_threshold',
            chartFrame: 'vedic_lahiri',
            methodology: 'MIN_STRENGTH_MODERN_5_0_SUN',
            temporalScope: 'natal_invariant',
            measurementMeaning: 'modern_minimum_rupas',
            units: 'rupas',
            requiredConditions: 'modern_convention',
            analyticalObjective: 'planetary_quantitative_capacity',
            polarity: 'supporting',
            claimSignature: 'passes_5_0',
            conventionsKey: 'modern_5_0',
          },
        },
        {
          probeId: 'p7_rm05_qualified_cr05',
          conflictFamilies: ['CF08'],
          origin: 'derived',
          subjects: ['planet:Venus'],
          propositionRef: 'prop:qualified_modification_cr05_probe',
          analyticalScope: 'qualified_cr05_test',
          sideA: {
            label: 'Qualified K05 I05 cancellation active',
            subject: 'planet:Venus',
            targetProperty: 'operating_condition',
            proposition: 'venus_modified_condition',
            chartFrame: 'vedic_lahiri',
            methodology: 'vedic_parashari',
            temporalScope: 'natal_invariant',
            measurementMeaning: 'qualified_modification',
            units: 'categorical',
            requiredConditions: 'i01_true_active_k05',
            analyticalObjective: 'relational_and_modifier_impact',
            polarity: 'supporting',
            claimSignature: 'i05_qualified_relief',
          },
          sideB: {
            label: 'Baseline vulnerability present',
            subject: 'planet:Venus',
            targetProperty: 'operating_condition',
            proposition: 'venus_modified_condition',
            chartFrame: 'vedic_lahiri',
            methodology: 'vedic_parashari',
            temporalScope: 'natal_invariant',
            measurementMeaning: 'baseline_vulnerability',
            units: 'categorical',
            requiredConditions: 'd1_chart',
            analyticalObjective: 'relational_and_modifier_impact',
            polarity: 'constraining',
            claimSignature: 'baseline_vulnerability_retained',
          },
        },
        {
          probeId: 'p7_rm03_temporal_separation',
          conflictFamilies: ['CF12'],
          origin: 'primary',
          subjects: ['planet:Saturn'],
          propositionRef: 'prop:natal_potential_vs_active_dasha_probe',
          analyticalScope: 'temporal_isolation_test',
          sideA: {
            label: 'Permanent Natal Architectural Strength',
            subject: 'planet:Saturn',
            targetProperty: 'positional_integrity',
            proposition: 'saturn_expression',
            chartFrame: 'vedic_lahiri',
            methodology: 'vedic_parashari',
            temporalScope: 'natal_invariant',
            measurementMeaning: 'permanent_natal_promise',
            units: 'categorical',
            requiredConditions: 'natal_chart',
            analyticalObjective: 'planetary_dignity_and_positional_condition',
            polarity: 'supporting',
            claimSignature: 'natal_dignity_firm',
          },
          sideB: {
            label: 'Transient Dasha/Transit Pressure Scope',
            subject: 'planet:Saturn',
            targetProperty: 'positional_integrity',
            proposition: 'saturn_expression',
            chartFrame: 'vedic_lahiri',
            methodology: 'vedic_parashari',
            temporalScope: 'transient_dasha_transit_window',
            measurementMeaning: 'temporal_activation_window',
            units: 'categorical',
            requiredConditions: 'active_dasha_transit',
            analyticalObjective: 'planetary_dignity_and_positional_condition',
            polarity: 'constraining',
            claimSignature: 'transient_challenging_window',
          },
        },
        {
          probeId: 'p7_identical_cf13_blocked',
          conflictFamilies: ['CF13'],
          origin: 'primary',
          subjects: ['planet:Jupiter'],
          propositionRef: 'prop:identical_input_cf13_blocked_probe',
          analyticalScope: 'computational_integrity_check',
          sideA: {
            label: 'Engine A Jupiter D1 Lon',
            subject: 'planet:Jupiter',
            targetProperty: 'sidereal_longitude',
            proposition: 'd1_sidereal_longitude',
            chartFrame: 'vedic_lahiri',
            methodology: 'swiss_ephemeris_lahiri',
            temporalScope: 'natal_invariant',
            measurementMeaning: 'ecliptic_sidereal_longitude',
            units: 'degrees',
            requiredConditions: 'identical_utc_and_lahiri',
            analyticalObjective: 'evidence_verification_and_compatibility',
            polarity: 'supporting',
            claimSignature: 'lon=275.42',
            conventionsKey: 'lahiri_mean',
            isComputationalFact: true,
          },
          sideB: {
            label: 'Engine B Jupiter D1 Lon',
            subject: 'planet:Jupiter',
            targetProperty: 'sidereal_longitude',
            proposition: 'd1_sidereal_longitude',
            chartFrame: 'vedic_lahiri',
            methodology: 'swiss_ephemeris_lahiri',
            temporalScope: 'natal_invariant',
            measurementMeaning: 'ecliptic_sidereal_longitude',
            units: 'degrees',
            requiredConditions: 'identical_utc_and_lahiri',
            analyticalObjective: 'evidence_verification_and_compatibility',
            polarity: 'constraining',
            claimSignature: 'lon=281.10',
            conventionsKey: 'lahiri_mean',
            isComputationalFact: true,
          },
        },
      ],
    }
  );

  const cr09ProbeCir = k07Phase7EdgeProbe.cirRecords.find(
    (c) => c.propositionRef === 'prop:indeterminate_missing_data_probe'
  );
  const rm07ProbeRer = k07Phase7EdgeProbe.reconciliationExecutionRecords.find(
    (r) =>
      r.conflictRef ===
      k07Phase7EdgeProbe.cirRecords.find(
        (c) => c.propositionRef === 'prop:convention_threshold_divergence_rm07'
      )?.conflictId
  );
  const blockedIdenticalRer = k07Phase7EdgeProbe.reconciliationExecutionRecords.find(
    (r) =>
      r.conflictRef ===
      k07Phase7EdgeProbe.cirRecords.find(
        (c) => c.propositionRef === 'prop:identical_input_cf13_blocked_probe'
      )?.conflictId
  );
  const strictExcludedRers = k07Phase7EdgeProbe.reconciliationExecutionRecords.filter(
    (r) => r.executionStatus === 'excluded_by_provisional_policy'
  );

  // Verify 8/8 RM01-RM08 full mechanism coverage under default policy (adding CF12 temporal activation separation probe)
  const k07Phase7All8RmProbe = evaluateK07ConflictIntelligence(
    pChris4.k01Repository,
    pChris4.k02State,
    pChris4.k03Authority,
    pChris4.k04Relational,
    k05FullChris4,
    k06Chris4,
    {
      strictNonProvisional: false,
      syntheticConflictProbes: [
        {
          probeId: 'p7_rm03_temporal_separation_default',
          conflictFamilies: ['CF12'],
          origin: 'primary',
          subjects: ['planet:Saturn'],
          propositionRef: 'prop:natal_potential_vs_active_dasha_probe',
          analyticalScope: 'temporal_isolation_test',
          sideA: {
            label: 'Permanent Natal Architectural Strength',
            subject: 'planet:Saturn',
            targetProperty: 'positional_integrity',
            proposition: 'saturn_expression',
            chartFrame: 'vedic_lahiri',
            methodology: 'vedic_parashari',
            temporalScope: 'natal_invariant',
            measurementMeaning: 'permanent_natal_promise',
            units: 'categorical',
            requiredConditions: 'natal_chart',
            analyticalObjective: 'planetary_dignity_and_positional_condition',
            polarity: 'supporting',
            claimSignature: 'natal_dignity_firm',
          },
          sideB: {
            label: 'Transient Dasha/Transit Pressure Scope',
            subject: 'planet:Saturn',
            targetProperty: 'positional_integrity',
            proposition: 'saturn_expression',
            chartFrame: 'vedic_lahiri',
            methodology: 'vedic_parashari',
            temporalScope: 'transient_dasha_transit_window',
            measurementMeaning: 'temporal_activation_window',
            units: 'categorical',
            requiredConditions: 'active_dasha_transit',
            analyticalObjective: 'planetary_dignity_and_positional_condition',
            polarity: 'constraining',
            claimSignature: 'transient_challenging_window',
          },
        },
      ],
    }
  );

  // Verify 3-tier representation sizes: focusedBytes < normalizedBytes < expandedBytes
  const effProfile = analyzeK01ToK07RepresentationEfficiency(chris4FullBundleA, {
    normalizeVolatileFields: true,
  });
  const normBundleCheck = buildNormalizedK01ToK07CanonicalBundle(chris4FullBundleA);
  const focusedBundleCheck = buildFocusedK01ToK07ConsumptionView(chris4FullBundleA);

  assert(
    cr09ProbeCir !== undefined &&
      cr09ProbeCir.relationshipClass === 'CR09' &&
      cr09ProbeCir.detectionStatus === 'indeterminate' &&
      rm07ProbeRer?.mechanismId === 'RM07' &&
      blockedIdenticalRer?.mechanismId === 'RM08' &&
      blockedIdenticalRer?.blockedFromAstrologicalReconciliation === true &&
      blockedIdenticalRer?.executionStatus === 'blocked_incompatible_methodology' &&
      strictExcludedRers.length > 0 &&
      k07Phase7EdgeProbe.issueRegisterFindingsSummary.every((i) => i.autoResolved === false) &&
      chris4K07.countsSummary.mechanismsRepresented === 7 &&
      k07Phase7All8RmProbe.countsSummary.mechanismsRepresented === 8 &&
      normBundleCheck.representationTier === 'normalized_canonical' &&
      focusedBundleCheck.representationTier === 'focused_consumption' &&
      effProfile.orderedSizeInvariantHolds === true &&
      effProfile.focusedBytes < effProfile.normalizedBytes &&
      effProfile.normalizedBytes < effProfile.expandedBytes,
    'Package 05 Phase 7 failed: Edge-case reconciliation invariants, CR09 separation, strict non-provisional exclusion, or 3-tier containment failed'
  );

  console.log(
    `>>> Package 05 Phase 7 Verification Suite (K07 Reconciliation & K01-K07 E2E): ALL CRITERIA PASSED (Chris4_CIRs=${chris4K07.countsSummary.totalCirs}, RERs=${chris4K07.countsSummary.totalRers}, RM_Chris4=${chris4K07.countsSummary.mechanismsRepresented}/8, RM_with_temporal_probe=${k07Phase7All8RmProbe.countsSummary.mechanismsRepresented}/8, NCS_active=${chris4K07.natalConflictSignature.countsSummary.activeFingerprintsCount}/10, strictExcluded=${strictExcludedRers.length}, tiers: focused=${effProfile.focusedBytes}B < normalized=${effProfile.normalizedBytes}B < expanded=${effProfile.expandedBytes}B).`
  );

  // 4m-closure. Package 05 Final Closure Patch — Registry Alignment, Distinct RM01–RM08 Behaviors, Prerequisite & CDG Gate Verification
  const rmRegistrySnap = getK07ReconciliationRegistrySnapshot();
  assert(
    rmRegistrySnap.totalMechanisms === 8 &&
      rmRegistrySnap.mechanisms.every(
        (m) =>
          m.version === '1.0.0' &&
          m.ruleFamily === 'conflict_reconciliation' &&
          m.empiricalStatus === 'not_validated' &&
          m.applicabilityContract.eligibleRelationshipClasses.length > 0 &&
          Array.isArray(m.prerequisiteContract.requiredPreconditions)
      ) &&
      getK07ReconciliationMechanismRule('RM05', '1.0.0').mechanismId === 'RM05',
    'Closure Patch failed: RM01-RM08 registry snapshot or version match invalid'
  );
  let rmVersionMismatchThrew = false;
  try {
    getK07ReconciliationMechanismRule('RM05', '9.9.9');
  } catch (err) {
    if (err instanceof UnregisteredReconciliationRuleError) {
      rmVersionMismatchThrew = true;
    }
  }
  assert(
    rmVersionMismatchThrew,
    'Closure Patch failed: version mismatch did not throw UnregisteredReconciliationRuleError'
  );

  const closureProbes = evaluateK07ConflictIntelligence(
    pChris4.k01Repository,
    pChris4.k02State,
    pChris4.k03Authority,
    pChris4.k04Relational,
    k05FullChris4,
    k06Chris4,
    {
      strictNonProvisional: false,
      syntheticConflictProbes: [
        {
          probeId: 'p7_closure_rm01_dim',
          conflictFamilies: ['CF01'],
          origin: 'primary',
          subjects: ['planet:Jupiter'],
          propositionRef: 'prop:closure_rm01_capacity_vs_integrity',
          analyticalScope: 'closure_rm01',
          sideA: {
            label: 'High numerical capacity',
            subject: 'planet:Jupiter',
            targetProperty: 'planetary_capacity',
            proposition: 'jupiter_dimension_profile',
            chartFrame: 'vedic_lahiri',
            methodology: 'vedic_parashari',
            temporalScope: 'natal_invariant',
            measurementMeaning: 'quantitative_shadbala',
            units: 'rupas',
            requiredConditions: 'd1_chart',
            analyticalObjective: 'planetary_quantitative_capacity',
            polarity: 'supporting',
            claimSignature: 'high_rupas',
          },
          sideB: {
            label: 'Operating integrity constraint',
            subject: 'planet:Jupiter',
            targetProperty: 'operating_condition',
            proposition: 'jupiter_dimension_profile',
            chartFrame: 'vedic_lahiri',
            methodology: 'vedic_parashari',
            temporalScope: 'natal_invariant',
            measurementMeaning: 'operating_avastha',
            units: 'categorical',
            requiredConditions: 'd1_chart',
            analyticalObjective: 'relational_and_modifier_impact',
            polarity: 'constraining',
            claimSignature: 'afflicted_operating',
          },
        },
        {
          probeId: 'p7_closure_rm02_scope',
          conflictFamilies: ['CF05'],
          origin: 'primary',
          subjects: ['planet:Mars'],
          propositionRef: 'prop:closure_rm02_d1_vs_d9',
          analyticalScope: 'closure_rm02',
          sideA: {
            label: 'D1 debilitation/strain',
            subject: 'planet:Mars',
            targetProperty: 'positional_integrity',
            proposition: 'mars_dignity_frame',
            chartFrame: 'D1',
            methodology: 'vedic_parashari',
            temporalScope: 'natal_invariant',
            measurementMeaning: 'rashi_dignity',
            units: 'categorical',
            requiredConditions: 'd1_chart',
            analyticalObjective: 'planetary_dignity_and_positional_condition',
            polarity: 'constraining',
            claimSignature: 'd1_strained',
          },
          sideB: {
            label: 'D9 vargottama/exalted strength',
            subject: 'planet:Mars',
            targetProperty: 'positional_integrity',
            proposition: 'mars_dignity_frame',
            chartFrame: 'D9',
            methodology: 'vedic_parashari',
            temporalScope: 'natal_invariant',
            measurementMeaning: 'navamsa_dignity',
            units: 'categorical',
            requiredConditions: 'd9_chart',
            analyticalObjective: 'divisional_structural_consistency',
            polarity: 'supporting',
            claimSignature: 'd9_strong',
          },
        },
        {
          probeId: 'p7_closure_rm05_i05_cancel',
          conflictFamilies: ['CF08'],
          origin: 'derived',
          subjects: ['planet:Venus'],
          propositionRef: 'prop:closure_rm05_i05_cancellation',
          analyticalScope: 'closure_rm05_i05',
          k05InteractionMechanismId: 'I05',
          sideA: {
            label: 'I05 qualified cancellation active',
            subject: 'planet:Venus',
            targetProperty: 'positional_integrity',
            proposition: 'venus_i05_probe',
            chartFrame: 'vedic_lahiri',
            methodology: 'vedic_parashari',
            temporalScope: 'natal_invariant',
            measurementMeaning: 'i05_cancellation',
            units: 'categorical',
            requiredConditions: 'i01_true_k05',
            analyticalObjective: 'relational_and_modifier_impact',
            polarity: 'supporting',
            claimSignature: 'i05_qualified',
          },
          sideB: {
            label: 'Baseline positional constraint',
            subject: 'planet:Venus',
            targetProperty: 'positional_integrity',
            proposition: 'venus_i05_probe',
            chartFrame: 'vedic_lahiri',
            methodology: 'vedic_parashari',
            temporalScope: 'natal_invariant',
            measurementMeaning: 'baseline_constraint',
            units: 'categorical',
            requiredConditions: 'd1_chart',
            analyticalObjective: 'planetary_dignity_and_positional_condition',
            polarity: 'constraining',
            claimSignature: 'baseline_constrained',
          },
        },
        {
          probeId: 'p7_closure_rm05_i06_comp',
          conflictFamilies: ['CF08'],
          origin: 'derived',
          subjects: ['planet:Mercury'],
          propositionRef: 'prop:closure_rm05_i06_compensation',
          analyticalScope: 'closure_rm05_i06',
          k05InteractionMechanismId: 'I06',
          sideA: {
            label: 'I06 independent compensating support',
            subject: 'planet:Mercury',
            targetProperty: 'operating_condition',
            proposition: 'mercury_i06_probe',
            chartFrame: 'vedic_lahiri',
            methodology: 'vedic_parashari',
            temporalScope: 'natal_invariant',
            measurementMeaning: 'i06_compensation',
            units: 'categorical',
            requiredConditions: 'i01_true_k05',
            analyticalObjective: 'relational_and_modifier_impact',
            polarity: 'supporting',
            claimSignature: 'i06_compensation_active',
          },
          sideB: {
            label: 'Original operating constraint preserved',
            subject: 'planet:Mercury',
            targetProperty: 'operating_condition',
            proposition: 'mercury_i06_probe',
            chartFrame: 'vedic_lahiri',
            methodology: 'vedic_parashari',
            temporalScope: 'natal_invariant',
            measurementMeaning: 'baseline_constraint',
            units: 'categorical',
            requiredConditions: 'd1_chart',
            analyticalObjective: 'relational_and_modifier_impact',
            polarity: 'constraining',
            claimSignature: 'baseline_retained',
          },
        },
        {
          probeId: 'p7_closure_rm05_i04_mod',
          conflictFamilies: ['CF08'],
          origin: 'derived',
          subjects: ['planet:Saturn'],
          propositionRef: 'prop:closure_rm05_i04_modification',
          analyticalScope: 'closure_rm05_i04',
          k05InteractionMechanismId: 'I04',
          sideA: {
            label: 'I04 qualified rule modification',
            subject: 'planet:Saturn',
            targetProperty: 'operating_condition',
            proposition: 'saturn_i04_probe',
            chartFrame: 'vedic_lahiri',
            methodology: 'vedic_parashari',
            temporalScope: 'natal_invariant',
            measurementMeaning: 'i04_modification',
            units: 'categorical',
            requiredConditions: 'i01_true_k05',
            analyticalObjective: 'relational_and_modifier_impact',
            polarity: 'supporting',
            claimSignature: 'i04_modified',
          },
          sideB: {
            label: 'Original operational restriction',
            subject: 'planet:Saturn',
            targetProperty: 'operating_condition',
            proposition: 'saturn_i04_probe',
            chartFrame: 'vedic_lahiri',
            methodology: 'vedic_parashari',
            temporalScope: 'natal_invariant',
            measurementMeaning: 'baseline_restriction',
            units: 'categorical',
            requiredConditions: 'd1_chart',
            analyticalObjective: 'relational_and_modifier_impact',
            polarity: 'constraining',
            claimSignature: 'baseline_restricted',
          },
        },
        {
          probeId: 'p7_closure_rm08_failed_prereq',
          conflictFamilies: ['CF08'],
          origin: 'derived',
          subjects: ['planet:Moon'],
          propositionRef: 'prop:closure_rm08_failed_prereq',
          analyticalScope: 'closure_failed_prereq',
          prerequisiteHint: {
            status: 'failed',
            reason: 'classical_neecha_bhanga_preconditions_false',
          },
          sideA: {
            label: 'Candidate cancellation failed check',
            subject: 'planet:Moon',
            targetProperty: 'positional_integrity',
            proposition: 'moon_failed_nb',
            chartFrame: 'vedic_lahiri',
            methodology: 'vedic_parashari',
            temporalScope: 'natal_invariant',
            measurementMeaning: 'failed_prereq',
            units: 'categorical',
            requiredConditions: 'i01_false',
            analyticalObjective: 'relational_and_modifier_impact',
            polarity: 'supporting',
            claimSignature: 'nb_candidate_only',
          },
          sideB: {
            label: 'Unmitigated debilitation persists',
            subject: 'planet:Moon',
            targetProperty: 'positional_integrity',
            proposition: 'moon_failed_nb',
            chartFrame: 'vedic_lahiri',
            methodology: 'vedic_parashari',
            temporalScope: 'natal_invariant',
            measurementMeaning: 'baseline_strain',
            units: 'categorical',
            requiredConditions: 'd1_chart',
            analyticalObjective: 'planetary_dignity_and_positional_condition',
            polarity: 'constraining',
            claimSignature: 'strain_persists',
          },
        },
        {
          probeId: 'p7_closure_cdg_cycle_a',
          conflictFamilies: ['CF09'],
          origin: 'primary',
          subjects: ['planet:Sun'],
          propositionRef: 'prop:closure_cdg_cycle_a',
          analyticalScope: 'closure_cdg_cycle',
          rootKey: 'closure_cdg_a',
          dependsOnRootKey: 'closure_cdg_b',
          propagationMechanism: 'mutual_dispositor_cycle_probe',
          sideA: {
            label: 'Cycle Node A support',
            subject: 'planet:Sun',
            targetProperty: 'dependency_condition',
            proposition: 'cdg_cycle_a',
            chartFrame: 'vedic_lahiri',
            methodology: 'vedic_parashari',
            temporalScope: 'natal_invariant',
            measurementMeaning: 'dependency_channel',
            units: 'categorical',
            requiredConditions: 'd1_chart',
            analyticalObjective: 'relational_and_modifier_impact',
            polarity: 'supporting',
            claimSignature: 'a_supp',
          },
          sideB: {
            label: 'Cycle Node A constraint',
            subject: 'planet:Sun',
            targetProperty: 'dependency_condition',
            proposition: 'cdg_cycle_a',
            chartFrame: 'vedic_lahiri',
            methodology: 'vedic_parashari',
            temporalScope: 'natal_invariant',
            measurementMeaning: 'dependency_channel',
            units: 'categorical',
            requiredConditions: 'd1_chart',
            analyticalObjective: 'relational_and_modifier_impact',
            polarity: 'constraining',
            claimSignature: 'a_cons',
          },
        },
        {
          probeId: 'p7_closure_cdg_cycle_b',
          conflictFamilies: ['CF09'],
          origin: 'propagated',
          subjects: ['planet:Saturn'],
          propositionRef: 'prop:closure_cdg_cycle_b',
          analyticalScope: 'closure_cdg_cycle',
          rootKey: 'closure_cdg_b',
          dependsOnRootKey: 'closure_cdg_a',
          propagationMechanism: 'mutual_dispositor_cycle_probe',
          sideA: {
            label: 'Cycle Node B support',
            subject: 'planet:Saturn',
            targetProperty: 'dependency_condition',
            proposition: 'cdg_cycle_b',
            chartFrame: 'vedic_lahiri',
            methodology: 'vedic_parashari',
            temporalScope: 'natal_invariant',
            measurementMeaning: 'dependency_channel',
            units: 'categorical',
            requiredConditions: 'd1_chart',
            analyticalObjective: 'relational_and_modifier_impact',
            polarity: 'supporting',
            claimSignature: 'b_supp',
          },
          sideB: {
            label: 'Cycle Node B constraint',
            subject: 'planet:Saturn',
            targetProperty: 'dependency_condition',
            proposition: 'cdg_cycle_b',
            chartFrame: 'vedic_lahiri',
            methodology: 'vedic_parashari',
            temporalScope: 'natal_invariant',
            measurementMeaning: 'dependency_channel',
            units: 'categorical',
            requiredConditions: 'd1_chart',
            analyticalObjective: 'relational_and_modifier_impact',
            polarity: 'constraining',
            claimSignature: 'b_cons',
          },
        },
        {
          probeId: 'p7_closure_cdg_blocked_gate',
          conflictFamilies: ['CF09'],
          origin: 'propagated',
          subjects: ['planet:Mars'],
          propositionRef: 'prop:closure_cdg_blocked_gate',
          analyticalScope: 'closure_cdg_gate',
          dependsOnRootKey: 'closure_cdg_a',
          propagationGates: {
            hasValidK04Connectivity: false,
            targetApplicable: true,
            qualifiedK05Transmission: false,
            retainsLineage: true,
          },
          sideA: {
            label: 'Unconnected candidate channel',
            subject: 'planet:Mars',
            targetProperty: 'dependency_condition',
            proposition: 'cdg_blocked_gate',
            chartFrame: 'vedic_lahiri',
            methodology: 'vedic_parashari',
            temporalScope: 'natal_invariant',
            measurementMeaning: 'dependency_channel',
            units: 'categorical',
            requiredConditions: 'd1_chart',
            analyticalObjective: 'relational_and_modifier_impact',
            polarity: 'supporting',
            claimSignature: 'gate_supp',
          },
          sideB: {
            label: 'No valid K04 connectivity',
            subject: 'planet:Mars',
            targetProperty: 'dependency_condition',
            proposition: 'cdg_blocked_gate',
            chartFrame: 'vedic_lahiri',
            methodology: 'vedic_parashari',
            temporalScope: 'natal_invariant',
            measurementMeaning: 'dependency_channel',
            units: 'categorical',
            requiredConditions: 'd1_chart',
            analyticalObjective: 'relational_and_modifier_impact',
            polarity: 'constraining',
            claimSignature: 'gate_cons',
          },
        },
      ],
    }
  );

  const rerForProp = (propRef: string) => {
    const cir = closureProbes.cirRecords.find((c) => c.propositionRef === propRef);
    return {
      cir,
      rer: closureProbes.reconciliationExecutionRecords.find((r) => r.conflictRef === cir?.conflictId),
    };
  };

  const cRm01 = rerForProp('prop:closure_rm01_capacity_vs_integrity');
  const cRm02 = rerForProp('prop:closure_rm02_d1_vs_d9');
  const cI05 = rerForProp('prop:closure_rm05_i05_cancellation');
  const cI06 = rerForProp('prop:closure_rm05_i06_compensation');
  const cI04 = rerForProp('prop:closure_rm05_i04_modification');
  const cFail = rerForProp('prop:closure_rm08_failed_prereq');
  const cGateBlocked = rerForProp('prop:closure_cdg_blocked_gate');
  const cr09EdgeRer = k07Phase7EdgeProbe.reconciliationExecutionRecords.find(
    (r) => r.conflictRef === cr09ProbeCir?.conflictId
  );

  assert(
    cRm01.rer?.mechanismId === 'RM01' &&
      cRm01.rer?.mechanismOutcomeKind === 'dimensional_partition' &&
      cRm02.rer?.mechanismId === 'RM02' &&
      cRm02.rer?.mechanismOutcomeKind === 'frame_or_scope_partition' &&
      cI05.rer?.mechanismId === 'RM05' &&
      cI05.rer?.mechanismOutcomeKind === 'i05_qualified_cancellation_with_baseline_preserved' &&
      cI05.rer?.residualState !== null &&
      cI05.rer?.originalFindingRefs.length > 0 &&
      cI06.rer?.mechanismId === 'RM05' &&
      cI06.rer?.mechanismOutcomeKind === 'i06_independent_compensation_residual_separate' &&
      cI06.rer?.residualState?.compensatingSupport.separateFromCancellation === true &&
      cI04.rer?.mechanismId === 'RM05' &&
      cI04.rer?.mechanismOutcomeKind === 'i04_i07_rule_modification_with_residual' &&
      cFail.rer?.mechanismId === 'RM08' &&
      cFail.rer?.executionStatus === 'qualification_failed' &&
      cFail.rer?.prerequisiteEvaluation.outcome === 'failed' &&
      cFail.rer?.failedPrerequisites.length > 0 &&
      cr09EdgeRer?.executionStatus === 'qualification_indeterminate' &&
      cr09EdgeRer?.prerequisiteEvaluation.outcome === 'indeterminate' &&
      rm07ProbeRer?.mechanismOutcomeKind === 'computational_quarantine' &&
      blockedIdenticalRer?.mechanismOutcomeKind === 'intentional_non_resolution' &&
      closureProbes.conflictDependencyGraph.propagationGatesEnforced.length === 4 &&
      closureProbes.conflictDependencyGraph.blockedPropagationAttemptsCount >= 1 &&
      closureProbes.conflictDependencyGraph.cyclesDetectedAndBlockedCount >= 1 &&
      cGateBlocked.cir?.rootConflictIds.length === 0,
    'Closure Patch failed: distinct RM01-RM08 execution outcomes, failed-vs-indeterminate prerequisite separation, or CDG gate/cycle blocking failed'
  );

  console.log(
    `>>> Package 05 Final Closure Patch Verification Probes: ALL CRITERIA PASSED (Registry=8/8 v1.0.0, distinct I05/I06/I04 RM05 separation, failed vs indeterminate prereqs verified, CDG blockedGates=${closureProbes.conflictDependencyGraph.blockedPropagationAttemptsCount}, blockedCycles=${closureProbes.conflictDependencyGraph.cyclesDetectedAndBlockedCount}).`
  );


  // 4n. Canonical Strength Engine — Final Alignment Checkpoint Regression Suite (Requirements 5.1–5.7)
  console.log('\n--- Canonical Strength Final Alignment Checkpoint Regression Suite (5.1–5.7) ---');
  const canonicalStrengthFinalAlignmentTestsPassed: string[] = [];

  // FA-01 (5.1 & 5.2): Chris 4 Moon Cheshta ~51.33V numerically COMPLETE & verified_internal, yet held provisional everywhere (Selection -> K01 -> K02 -> K03)
  const c4MoonShadRec = chris4Engine.shadbala.byPlanet.Moon.totalVirupasRecord;
  const c4MoonCheshtaVal = chris4Engine.shadbala.families.cheshta.byPlanetShadbala.Moon.rawResult;
  const c4MoonCanEv = awK01.natalEvidence.find(
    (e) => e.observation.code === 'CANONICAL_SHADBALA_STRENGTH' && e.subject.id === 'Moon'
  )!;
  const c4AwStrictK02 = evaluateK02FromRepository(awK01, { strictNonProvisional: true });
  const c4MoonK02StrictRule = c4AwStrictK02.subjectStates.Moon.ruleExecutions.find(
    (r) => r.ruleId === 'K02_CAPACITY_SHADBALA_RUPA_RATIO'
  );
  const c4JupK02StrictRule = c4AwStrictK02.subjectStates.Jupiter.ruleExecutions.find(
    (r) => r.ruleId === 'K02_CAPACITY_SHADBALA_RUPA_RATIO'
  );
  const c4MoonCearDefault = awK03Cears.find(
    (c) => c.evidenceId === c4MoonCanEv.evidenceId && c.objectiveId === 'planetary_quantitative_capacity'
  );
  const c4MoonCearStrict = awK03Strict.cearRecords.find(
    (c) => c.evidenceId === c4MoonCanEv.evidenceId && c.objectiveId === 'planetary_quantitative_capacity'
  );
  assert(
    Math.abs((c4MoonCheshtaVal ?? 0) - 51.3272) < 0.05 &&
      c4MoonShadRec.applicabilityStatus === 'COMPLETE' &&
      c4MoonShadRec.computationalVerification === 'verified_internal' &&
      c4MoonShadRec.methodologicalVerification === 'alternative_classical_convention' &&
      chris4Policy.shadbalaByPlanet.Moon.eligibleForCanonicalPrimary === false &&
      chris4Policy.shadbalaByPlanet.Moon.selectedRole === 'provisional_observation' &&
      c4MoonCanEv.verification.computational === 'verified_internal' &&
      c4MoonCanEv.verification.methodological === 'contested_or_uncalibrated' &&
      c4MoonCanEv.verification.propagatedTrust === 'provisional' &&
      c4MoonK02StrictRule?.status === 'excluded_by_provisional_gate' &&
      c4JupK02StrictRule?.status === 'applied' &&
      c4MoonCearDefault?.authorityClassification === 'AC4' &&
      c4MoonCearStrict?.authorityClassification === 'AC6',
    'FA-01 failed: Chris 4 Moon ~51.33V Cheshta did not preserve computational completion while enforcing methodological provisional gate'
  );
  canonicalStrengthFinalAlignmentTestsPassed.push('FA01_5.1_chris4_moon_cheshta_numeric_complete_yet_methodologically_provisional');

  // FA-02 (5.1): Both zero-strict & BPHS 28.4 Kendra luminary conventions blocked from unprovisional primary
  const zeroLumEngFa = compileCanonicalStrengthEngine(chris4LayerBStrengthInputs, {
    shadbala: { cheshta: { shadbalaLuminaryConventionId: 'CHESHTA_LUMINARY_ZERO_STRICT' } },
  });
  const zeroLumPolFa = evaluateCanonicalStrengthSelectionPolicy(zeroLumEngFa, null);
  assert(
    zeroLumEngFa.shadbala.families.cheshta.byPlanetShadbala.Moon.rawResult === 0 &&
      zeroLumPolFa.shadbalaByPlanet.Sun.eligibleForCanonicalPrimary === false &&
      zeroLumPolFa.shadbalaByPlanet.Moon.eligibleForCanonicalPrimary === false &&
      provisionalLumPolicy.shadbalaByPlanet.Sun.eligibleForCanonicalPrimary === false &&
      provisionalLumPolicy.shadbalaByPlanet.Moon.eligibleForCanonicalPrimary === false,
    'FA-02 failed: CHESHTA_LUMINARY_ZERO_STRICT or BPHS_28_4_KENDRA promoted luminary as eligibleForCanonicalPrimary'
  );
  canonicalStrengthFinalAlignmentTestsPassed.push('FA02_5.1_disputed_luminary_cheshta_variants_never_unprovisional');

  // FA-03 (5.2): Active planetary war (KALA_YUDDHA_PLANETARY_WAR) propagates PROVISIONAL ONLY to war pair + ruled houses, leaving non-war Tara Grahas & their houses AC2
  const warInputsClone = JSON.parse(JSON.stringify(chris4LayerBStrengthInputs)) as typeof chris4LayerBStrengthInputs;
  const marsLonFa = warInputsClone.planets.Mars.siderealLonDeg ?? 192.603;
  warInputsClone.planets.Mars.eclipticLatitudeDeg = 1.5;
  warInputsClone.planets.Jupiter.siderealLonDeg = marsLonFa + 0.35;
  warInputsClone.planets.Jupiter.eclipticLatitudeDeg = -0.4;
  const warEngine = compileCanonicalStrengthEngine(warInputsClone);
  const warPolicy = evaluateCanonicalStrengthSelectionPolicy(warEngine, null);
  const warLayerCClone = JSON.parse(JSON.stringify(awLayerC)) as typeof awLayerC;
  warLayerCClone.natalInvariant.shadbalaReconciliation = null;
  warLayerCClone.natalInvariant.canonicalStrength = {
    schemaVersion: warEngine.schemaVersion,
    chartFingerprint: warEngine.chartFingerprint,
    empiricalStatus: 'not_validated',
    normalized_canonical: warEngine.tiers.normalized_canonical,
    focused_consumption: warEngine.tiers.focused_consumption,
    selectionPolicy: warPolicy,
  };
  const warK01 = buildAnalyticalEvidenceRepository(warLayerCClone);
  const warK02Default = evaluateK02FromRepository(warK01);
  const warK02Strict = evaluateK02FromRepository(warK01, { strictNonProvisional: true });
  const warK03Default = evaluateK03ContextualAuthority(warK01, warK02Default);
  const warK03Strict = evaluateK03ContextualAuthority(warK01, warK02Strict, {
    strictNonProvisional: true,
  });
  const warMarsEv = warK01.natalEvidence.find(
    (e) => e.observation.code === 'CANONICAL_SHADBALA_STRENGTH' && e.subject.id === 'Mars'
  )!;
  const warSatEv = warK01.natalEvidence.find(
    (e) => e.observation.code === 'CANONICAL_SHADBALA_STRENGTH' && e.subject.id === 'Saturn'
  )!;
  // In Chris 4 Sripati, H1 = Scorpio (Mars), H3 = Capricorn (Saturn)
  const warH1Ev = warK01.natalEvidence.find(
    (e) => e.observation.code === 'CANONICAL_BHAVABALA_STRENGTH' && e.subject.id === 'H1'
  )!;
  const warH3Ev = warK01.natalEvidence.find(
    (e) => e.observation.code === 'CANONICAL_BHAVABALA_STRENGTH' && e.subject.id === 'H3'
  )!;
  assert(
    warEngine.shadbala.byPlanet.Mars.applicabilityStatus === 'PROVISIONAL' &&
      warEngine.shadbala.byPlanet.Jupiter.applicabilityStatus === 'PROVISIONAL' &&
      warEngine.shadbala.byPlanet.Mars.totalVirupasRecord.methodologicalVerification === 'provisional_unverified_passage' &&
      warEngine.shadbala.byPlanet.Saturn.applicabilityStatus === 'COMPLETE' &&
      warEngine.shadbala.byPlanet.Saturn.totalVirupasRecord.methodologicalVerification === 'classical_standard' &&
      warPolicy.shadbalaByPlanet.Mars.eligibleForCanonicalPrimary === false &&
      warPolicy.shadbalaByPlanet.Saturn.eligibleForCanonicalPrimary === true &&
      warPolicy.bhavabalaByHouse[1].eligibleForCanonicalPrimary === false &&
      warPolicy.bhavabalaByHouse[3].eligibleForCanonicalPrimary === true &&
      warK02Strict.subjectStates.Mars.ruleExecutions.find((r) => r.ruleId === 'K02_CAPACITY_SHADBALA_RUPA_RATIO')?.status === 'excluded_by_provisional_gate' &&
      warK02Strict.subjectStates.Saturn.ruleExecutions.find((r) => r.ruleId === 'K02_CAPACITY_SHADBALA_RUPA_RATIO')?.status === 'applied' &&
      warK03Default.cearRecords.find((c) => c.evidenceId === warMarsEv.evidenceId && c.objectiveId === 'planetary_quantitative_capacity')?.authorityClassification === 'AC4' &&
      warK03Strict.cearRecords.find((c) => c.evidenceId === warMarsEv.evidenceId && c.objectiveId === 'planetary_quantitative_capacity')?.authorityClassification === 'AC6' &&
      warK03Strict.cearRecords.find((c) => c.evidenceId === warSatEv.evidenceId && c.objectiveId === 'planetary_quantitative_capacity')?.authorityClassification === 'AC2' &&
      warK03Strict.cearRecords.find((c) => c.evidenceId === warH1Ev.evidenceId && c.objectiveId === 'house_governance')?.authorityClassification === 'AC6' &&
      warK03Strict.cearRecords.find((c) => c.evidenceId === warH3Ev.evidenceId && c.objectiveId === 'house_governance')?.authorityClassification === 'AC2',
    'FA-03 failed: Planetary war uncertainty either failed to propagate to war pair/ruled houses or leaked to unaffected Tara Graha Saturn / H3'
  );
  canonicalStrengthFinalAlignmentTestsPassed.push('FA03_5.2_selective_planetary_war_propagation_preserving_unaffected_planets_and_houses');

  // FA-04 (5.1 & 5.2): Minimum strength 5.0R vs 6.5R threshold convention & flip propagation across K01->K02->K03
  const shadbala58SunClone = JSON.parse(JSON.stringify(chris4Engine.shadbala)) as typeof chris4Engine.shadbala;
  shadbala58SunClone.byPlanet.Sun.applicabilityStatus = 'COMPLETE';
  shadbala58SunClone.byPlanet.Sun.totalVirupas = 348; // 5.8 Rupas -> meets Modern 5.0R, fails BPHS 6.5R
  shadbala58SunClone.byPlanet.Sun.totalRupas = 5.8;
  shadbala58SunClone.byPlanet.Sun.totalVirupasRecord.methodologicalVerification = 'classical_standard';
  const msFlip58Compiled = evaluateCanonicalMinimumStrength(shadbala58SunClone, {
    conventionId: 'MIN_STRENGTH_BPHS_6_5_SUN',
  });
  const modern50SunEngine = compileCanonicalStrengthEngine(chris4LayerBStrengthInputs, {
    minimumStrengthConventionId: 'MIN_STRENGTH_MODERN_5_0_SUN',
  });
  const modern50SunPolicy = evaluateCanonicalStrengthSelectionPolicy(modern50SunEngine, null);
  const msFlipLayerCClone = JSON.parse(JSON.stringify(awLayerC)) as typeof awLayerC;
  msFlipLayerCClone.natalInvariant.shadbalaReconciliation = null;
  if (msFlipLayerCClone.natalInvariant.canonicalStrength) {
    const cs = msFlipLayerCClone.natalInvariant.canonicalStrength;
    // Patch Sun focused/normalized minimum flip & policy cleanly (synthetic probe without mutating global fixtures)
    const sunRefs = cs.normalized_canonical.planetRecordRefs.Sun;
    const msRecMut = cs.normalized_canonical.recordsById[sunRefs.minimumStrengthId];
    const sbRecMut = cs.normalized_canonical.recordsById[sunRefs.shadbalaTotalVirupasId];
    sbRecMut.methodologicalVerification = 'classical_standard';
    msRecMut.methodologicalVerification = 'contested_unresolved';
    (msRecMut.intermediateValues as Record<string, unknown>).flipsPassFailBetween5_0And6_5 = true;
    cs.selectionPolicy.shadbalaByPlanet.Sun.eligibleForCanonicalPrimary = true;
    cs.selectionPolicy.shadbalaByPlanet.Sun.selectedRole = 'selected_analytical_input';
    cs.selectionPolicy.shadbalaByPlanet.Sun.isProvisional = false;
    cs.selectionPolicy.minimumStrengthByPlanet.Sun.eligibleForCanonicalPrimary = false;
    cs.selectionPolicy.minimumStrengthByPlanet.Sun.selectedRole = 'provisional_observation';
    cs.selectionPolicy.minimumStrengthByPlanet.Sun.isProvisional = true;
  }
  const msFlipK01 = buildAnalyticalEvidenceRepository(msFlipLayerCClone);
  const msFlipSunEv = msFlipK01.natalEvidence.find(
    (e) => e.observation.code === 'CANONICAL_SHADBALA_STRENGTH' && e.subject.id === 'Sun'
  )!;
  const msFlipK02Default = evaluateK02FromRepository(msFlipK01);
  const msFlipK02Strict = evaluateK02FromRepository(msFlipK01, { strictNonProvisional: true });
  const msFlipK03Default = evaluateK03ContextualAuthority(msFlipK01, msFlipK02Default);
  const msFlipK03Strict = evaluateK03ContextualAuthority(msFlipK01, msFlipK02Strict, {
    strictNonProvisional: true,
  });
  assert(
    msFlip58Compiled.byPlanet.Sun.evaluation?.flipsPassFailBetween5_0And6_5 === true &&
      msFlip58Compiled.byPlanet.Sun.record.methodologicalVerification === 'contested_unresolved' &&
      getStrengthConvention('MIN_STRENGTH_MODERN_5_0_SUN').verificationStatus === 'contested_unresolved' &&
      modern50SunEngine.minimumStrength.byPlanet.Jupiter.record.methodologicalVerification === 'contested_unresolved' &&
      modern50SunPolicy.minimumStrengthByPlanet.Jupiter.eligibleForCanonicalPrimary === false &&
      msFlipSunEv.verification.propagatedTrust === 'provisional' &&
      msFlipK02Strict.subjectStates.Sun.ruleExecutions.find((r) => r.ruleId === 'K02_CAPACITY_SHADBALA_RUPA_RATIO')?.status === 'excluded_by_provisional_gate' &&
      msFlipK03Default.cearRecords.find((c) => c.evidenceId === msFlipSunEv.evidenceId && c.objectiveId === 'planetary_quantitative_capacity')?.authorityClassification === 'AC4' &&
      msFlipK03Strict.cearRecords.find((c) => c.evidenceId === msFlipSunEv.evidenceId && c.objectiveId === 'planetary_quantitative_capacity')?.authorityClassification === 'AC6',
    'FA-04 failed: Minimum strength 5.0R vs 6.5R flip or MIN_STRENGTH_MODERN_5_0_SUN did not enforce provisional ceiling downstream'
  );
  canonicalStrengthFinalAlignmentTestsPassed.push('FA04_5.2_minimum_strength_threshold_flip_downstream_provisional_propagation');

  // FA-05 (5.1): Bhavabala placidus_midpoint_astroway carries provider_convention and never gets promoted to AC2
  const awPlacidusBbEngine = compileCanonicalStrengthEngine(chris4LayerBStrengthInputs, {
    bhavabala: { houseSystem: 'placidus_midpoint_astroway' },
  });
  const awPlacidusBbPolicy = evaluateCanonicalStrengthSelectionPolicy(awPlacidusBbEngine, null);
  const placBbLayerCClone = JSON.parse(JSON.stringify(awLayerC)) as typeof awLayerC;
  placBbLayerCClone.natalInvariant.canonicalStrength = {
    schemaVersion: awPlacidusBbEngine.schemaVersion,
    chartFingerprint: awPlacidusBbEngine.chartFingerprint,
    empiricalStatus: 'not_validated',
    normalized_canonical: awPlacidusBbEngine.tiers.normalized_canonical,
    focused_consumption: awPlacidusBbEngine.tiers.focused_consumption,
    selectionPolicy: awPlacidusBbPolicy,
  };
  const placBbK01 = buildAnalyticalEvidenceRepository(placBbLayerCClone);
  const placBbH1 = placBbK01.natalEvidence.find(
    (e) => e.observation.code === 'CANONICAL_BHAVABALA_STRENGTH' && e.subject.id === 'H1'
  )!;
  const placBbK03Strict = evaluateK03ContextualAuthority(
    placBbK01,
    evaluateK02FromRepository(placBbK01, { strictNonProvisional: true }),
    { strictNonProvisional: true }
  );
  assert(
    awPlacidusBbEngine.bhavabala.canonical.byHouse[1].totalVirupasRecord.methodologicalVerification === 'provider_convention' &&
      awPlacidusBbPolicy.bhavabalaByHouse[1].eligibleForCanonicalPrimary === false &&
      placBbH1.verification.methodological === 'provider_convention' &&
      placBbH1.verification.propagatedTrust === 'provisional' &&
      placBbK03Strict.cearRecords.find((c) => c.evidenceId === placBbH1.evidenceId && c.objectiveId === 'house_governance')?.authorityClassification === 'AC6',
    'FA-05 failed: BHAVABALA_PLACIDUS_MIDPOINT_ASTROWAY was not kept under provider_convention provisional ceiling'
  );
  canonicalStrengthFinalAlignmentTestsPassed.push('FA05_5.1_bhavabala_placidus_midpoint_blocked_under_provider_convention');

  // FA-06 (5.2): Missing canonical components alongside provider Shadbala NEVER coerce provider values into canonical metrics
  const partialWithProvLayerC = JSON.parse(JSON.stringify(awLayerC)) as typeof awLayerC;
  partialWithProvLayerC.natalInvariant.canonicalStrength = {
    schemaVersion: partialStrengthEngine.schemaVersion,
    chartFingerprint: partialStrengthEngine.chartFingerprint,
    empiricalStatus: 'not_validated',
    normalized_canonical: partialStrengthEngine.tiers.normalized_canonical,
    focused_consumption: partialStrengthEngine.tiers.focused_consumption,
    selectionPolicy: evaluateCanonicalStrengthSelectionPolicy(
      partialStrengthEngine,
      sanitizedAwRawOnlyCompiled.layerBMaster
    ),
  };
  const partialWithProvK01 = buildAnalyticalEvidenceRepository(partialWithProvLayerC);
  const partialSunEv = partialWithProvK01.natalEvidence.find(
    (e) => e.observation.code === 'CANONICAL_SHADBALA_STRENGTH' && e.subject.id === 'Sun'
  )!;
  const partialProvSunEv = partialWithProvK01.natalEvidence.find(
    (e) => e.observation.code === 'SHADBALA_MAJOR_SIX_BALA' && e.subject.id === 'Sun'
  )!;
  const partialWithProvK03 = evaluateK03ContextualAuthority(
    partialWithProvK01,
    evaluateK02FromRepository(partialWithProvK01)
  );
  assert(
    getEvMetric(partialSunEv, 'total_virupas') === null &&
      typeof getEvMetric(partialProvSunEv, 'total_virupas') === 'number' &&
      partialWithProvK03.cearRecords.find((c) => c.evidenceId === partialSunEv.evidenceId && c.objectiveId === 'planetary_quantitative_capacity')?.authorityClassification === 'AC6' &&
      partialWithProvK03.cearRecords.find((c) => c.evidenceId === partialProvSunEv.evidenceId && c.objectiveId === 'planetary_quantitative_capacity')?.authorityClassification === 'AC4',
    'FA-06 failed: Missing canonical Shadbala with provider present suffered silent coercion or improper overlap ranking'
  );
  canonicalStrengthFinalAlignmentTestsPassed.push('FA06_5.2_missing_canonical_never_coerced_from_provider');

  // FA-07 (5.3): Evidence independence & double-counting guard when both provider and canonical exist
  const moonProvEvId = k01ProvShad.find((e) => e.subject.id === 'Moon')!.evidenceId;
  const cearMoonProv = awK03Cears.find(
    (c) => c.evidenceId === moonProvEvId && c.objectiveId === 'planetary_quantitative_capacity'
  );
  const bhavaOverlapPairs = awK01.lineageGraph.overlapRelations.filter(
    (rel) =>
      rel.overlapType === 'partial_mathematical_overlap' &&
      rel.collapseRecommended === false &&
      [rel.evidenceIdA, rel.evidenceIdB].some((id) => k01CanBb.some((c) => c.evidenceId === id))
  );
  assert(
    c4MoonCearDefault?.authorityClassification === 'AC4' &&
      cearMoonProv?.authorityClassification === 'AC5' &&
      cearMoonProv?.evidenceIndependenceInfo.doubleCountingGuardApplied === true &&
      bhavaOverlapPairs.length >= 12,
    'FA-07 failed: Provider vs Canonical double-counting guard or Bhavabala partial overlap broken'
  );
  canonicalStrengthFinalAlignmentTestsPassed.push('FA07_5.3_provider_canonical_non_reinforcement_and_ac5_guard');

  // FA-08 (5.4): Naisargika Bala reclassified from mathematical_invariant to canonical_convention / classical_standard
  const naisConv = getStrengthConvention('NAISARGIKA_BPHS_FIXED_RATIOS');
  assert(
    naisConv.methodologyClassification === 'canonical_convention' &&
      naisConv.verificationStatus === 'classical_standard' &&
      chris4Engine.shadbala.families.naisargika.byPlanet.Sun.methodologicalVerification === 'classical_standard' &&
      chris4Engine.shadbala.families.naisargika.byPlanet.Sun.rawResult === 60 &&
      Math.abs((chris4Engine.shadbala.families.naisargika.byPlanet.Mercury.rawResult ?? 0) - 180 / 7) < 1e-10 &&
      sunNaisargikaEv.verification.propagatedTrust === 'usable',
    'FA-08 failed: NAISARGIKA_BPHS_FIXED_RATIOS classification or invariance invalid'
  );
  canonicalStrengthFinalAlignmentTestsPassed.push('FA08_5.4_naisargika_classical_convention_and_invariant_usability');

  // FA-09 (5.5): Source attribution integrity — chapter-only attributions mark provisional_unverified_passage
  const ikConvAudit = getStrengthConvention('ISHTA_KASHTA_GEOMETRIC_SQRT');
  const msConvAudit = getStrengthConvention('MIN_STRENGTH_BPHS_6_5_SUN');
  assert(
    ikConvAudit.sourceEditionAndPassage.startsWith('provisional_unverified_passage') &&
      msConvAudit.sourceEditionAndPassage.startsWith('provisional_unverified_passage'),
    'FA-09 failed: Classical passage attribution still overclaims edition/verse verification'
  );
  canonicalStrengthFinalAlignmentTestsPassed.push('FA09_5.5_classical_source_passage_integrity');

  // FA-10 (5.6 & 5.7): All 8 Issue Register items remain open & 3-tier containment preserved
  assert(
    ISSUE_REGISTER_DISPOSITIONS.length === 8 &&
      ISSUE_REGISTER_DISPOSITIONS.every(
        (d) =>
          d.openExternalBoundary.length > 0 &&
          d.empiricalStatus === 'not_validated' &&
          (d.disposition === 'RESOLVED_WITH_DOCUMENTED_VARIANTS' ||
            d.disposition === 'PARTIALLY_RESOLVED' ||
            d.disposition === 'DEFERRED_WITH_JUSTIFICATION')
      ) &&
      csFocusedBytes < csNormalizedBytes &&
      csNormalizedBytes < csExpandedBytes,
    'FA-10 failed: Issue Register open obligations or 3-tier byte containment violated'
  );
  canonicalStrengthFinalAlignmentTestsPassed.push('FA10_5.6_5.7_issue_register_open_and_three_tier_efficiency');

  console.log(
    `Canonical Strength Final Alignment Checkpoint Suite: ALL ${canonicalStrengthFinalAlignmentTestsPassed.length}/10 GATES PASSED.`
  );

  // ============================================================================
  // Q01 (CQIF Spec v1.0) Consolidated Verification Suite: QA01–QA25
  // ============================================================================
  const q01TestsPassed: string[] = [];
  const k07Chris4Bundle = evaluateK05ToK07FromK04Bundle(pChris4);
  const k07Chris4SnapshotBefore = JSON.stringify({
    natalCount: k07Chris4Bundle.k01Repository.natalEvidence.length,
    pmlCount: k07Chris4Bundle.k05Interaction.pml.entries.length,
    cirCount: k07Chris4Bundle.k07Conflict.cirRecords.length,
    dci: k07Chris4Bundle.k04Relational.dispositorAnalysis.primaryD1Frame?.dci?.dci ?? null,
  });

  const q01Chris4 = evaluateQ01FromK07Bundle(k07Chris4Bundle);
  const q01Chris4Run2 = evaluateQ01FromK07Bundle(k07Chris4Bundle);
  const normQ01 = (x: unknown) =>
    JSON.stringify(x, (k, v) =>
      k === 'generatedAtUtc' || k === 'measuredAtUtc' ? 'FIXED' : k === 'durationMs' || k === 'totalDurationMs' ? 0 : v
    );

  // QA01: Non-circularity, 12-stage order & zero upstream K01–K07 mutation
  assert(
    q01Chris4.stageOrder.length === 12 &&
      Q01_STAGE_ORDER.every((s, idx) => q01Chris4.stageTelemetry[idx]?.stageId === s) &&
      q01Chris4.sourceChartImmutabilityVerified &&
      JSON.stringify({
        natalCount: k07Chris4Bundle.k01Repository.natalEvidence.length,
        pmlCount: k07Chris4Bundle.k05Interaction.pml.entries.length,
        cirCount: k07Chris4Bundle.k07Conflict.cirRecords.length,
        dci: k07Chris4Bundle.k04Relational.dispositorAnalysis.primaryD1Frame?.dci?.dci ?? null,
      }) === k07Chris4SnapshotBefore,
    'QA01 failed: 12-stage Q01 order or K01–K07 upstream immutability violated'
  );
  q01TestsPassed.push('QA01_non_circular_12_stage_and_upstream_immutable');

  // QA02: Deterministic repeat execution
  assert(
    normQ01(q01Chris4.expandedDiagnostic) === normQ01(q01Chris4Run2.expandedDiagnostic),
    'QA02 failed: Q01 pipeline execution non-deterministic'
  );
  q01TestsPassed.push('QA02_deterministic_repeat_execution');

  // QA03: Closed 12-property taxonomy + QI01 property isolation rejection
  let qa03Rejected = false;
  try {
    aggregateQ01Dimension({
      indexId: 'qa03',
      dimensionId: 'dim_mix',
      dimensionType: 'compensatory',
      entityId: 'Sun',
      property: 'capacity',
      aggregationMethodId: 'A01',
      weightingPolicyId: 'W01',
      explicitDeclarationRationale: 'QA03 mix probe',
      indicators: [
        q01Chris4.expandedDiagnostic.indicatorRecords.find((i) => i.property === 'capacity')!,
        q01Chris4.expandedDiagnostic.indicatorRecords.find((i) => i.property === 'stability')!,
      ],
    });
  } catch (err) {
    qa03Rejected = err instanceof Q01PropertyIsolationError;
  }
  assert(
    Q01_MEASUREMENT_PROPERTIES.length === 12 && qa03Rejected,
    'QA03 failed: QI01 closed 12-property isolation did not throw Q01PropertyIsolationError'
  );
  q01TestsPassed.push('QA03_property_isolation_QI01');

  // QA04: QI02 Non-numeric AC1–AC6 authority multiplier block
  let qa04Rejected = false;
  try {
    resolveQ01ExplicitWeights({
      weightingPolicyId: 'W02',
      itemKeys: ['a', 'b'],
      explicitWeights: { AC1: 0.6, b: 0.4 },
    });
  } catch (err) {
    qa04Rejected = err instanceof Q01AuthorityMultiplierError || err instanceof UnregisteredMathModelError;
  }
  assert(qa04Rejected, 'QA04 failed: AC1 weight multiplier was not blocked');
  q01TestsPassed.push('QA04_ac_authority_multiplier_blocked_QI02');

  // QA05: QI04 Implicit equal weights rejected
  let qa05Rejected = false;
  try {
    resolveQ01ExplicitWeights({ weightingPolicyId: null, itemKeys: ['a', 'b'] });
  } catch (err) {
    qa05Rejected = err instanceof Q01ScaleCompatibilityError;
  }
  assert(qa05Rejected, 'QA05 failed: Omitted weightingPolicyId silently defaulted instead of throwing');
  q01TestsPassed.push('QA05_implicit_equal_weights_blocked_QI04');

  // QA06: QI04 Ordinal scale non-cardinalization preserved
  const qa06OrdinalInds = q01Chris4.expandedDiagnostic.indicatorRecords.filter(
    (i) => i.normalizationMethodId === 'N04'
  );
  assert(
    qa06OrdinalInds.length > 0 &&
      qa06OrdinalInds.every(
        (i) => i.scale.scaleType === 'ordinal' && i.scale.isCardinalized === false && i.ordinalDetails?.isCardinalized === false
      ),
    'QA06 failed: N04 ordinal indicators did not preserve isCardinalized=false'
  );
  q01TestsPassed.push('QA06_ordinal_preservation_QI04');

  // QA07: QI05 Non-fabrication on missing raw values
  const qa07NormMissing = normalizeQ01Indicator({
    methodId: 'N01',
    scale: {
      scaleType: 'ratio',
      unit: 'bphs_minimum_ratio',
      polarity: 'benefic_supportive',
      orientation: 'higher_is_stronger',
      isCardinalized: false,
    },
    rawValue: null,
    threshold: 5.0,
  });
  assert(
    qa07NormMissing.normalizedValue === null && qa07NormMissing.measurementState === 'missing',
    'QA07 failed: Missing raw value was fabricated/coerced to zero'
  );
  q01TestsPassed.push('QA07_non_fabrication_QI05');

  // QA08: N01–N08 circular N03 wraparound + N08 piecewise knot checks
  const qa08N03Wrap = normalizeQ01Indicator({
    methodId: 'N03',
    scale: {
      scaleType: 'angular_arc',
      unit: 'degrees',
      polarity: 'neutral',
      orientation: 'closer_to_zero_is_stronger',
      isCardinalized: false,
    },
    rawValue: 358,
    angleB: 2,
    orbLimit: 10,
    directed: false,
  });
  assert(
    qa08N03Wrap.valid && qa08N03Wrap.normalizedValue === 0.6,
    `QA08 failed: Circular N03 wraparound 358 vs 2 with 10° orb expected 0.6, got ${qa08N03Wrap.normalizedValue}`
  );
  q01TestsPassed.push('QA08_circular_N03_wraparound_correct');

  // QA09: QI06 Evidence independence & overlap deduplication
  assert(
    q01Chris4.expandedDiagnostic.independenceAuditRecords.length >= 7 &&
      q01Chris4.focusedConsumption.realChartProofHighlight.doubleCountingBlockedTotal > 0,
    'QA09 failed: Overlapping Shadbala/BAV siblings were not deduplicated'
  );
  q01TestsPassed.push('QA09_overlap_dedup_QI06');

  // QA10: K05 Transition separation (I05 vs I06) & idempotency guard
  let qa10IdemBlocked = false;
  const qa10FirstTr = q01Chris4.expandedDiagnostic.transitionAuditRecords.find(
    (t) => t.alreadyAppliedK05OrderKeys.length > 0
  );
  assert(
    Boolean(qa10FirstTr),
    'QA10 failed: Chris 4 produced zero K05 transitionAuditRecords with alreadyAppliedK05OrderKeys'
  );
  try {
    aggregateQ01Dimension({
      indexId: 'qa10',
      dimensionId: 'dim_a06',
      dimensionType: 'complementary',
      entityId: qa10FirstTr!.entityId,
      property: 'capacity',
      indicators: [q01Chris4.expandedDiagnostic.indicatorRecords[0]],
      aggregationMethodId: 'A06',
      transitionAudit: qa10FirstTr!,
      transformationSteps: [
        {
          stepId: 'qa10_dup',
          order: 1,
          operation: 'multiply',
          value: 0.9,
          k05OrderKey: qa10FirstTr!.alreadyAppliedK05OrderKeys[0],
        },
      ],
    });
  } catch (err) {
    qa10IdemBlocked = err instanceof Q01IndependenceViolationError;
  }
  assert(qa10IdemBlocked, 'QA10 failed: K05 PML double-application in A06 was not blocked');
  q01TestsPassed.push('QA10_k05_transition_idempotency_QI06');

  // QA11: W01–W06 matrix, W05 experimental/diagnostic isolation, W06 fail-closed uncalibrated block, & 6-class consumer disclosure rules
  let qa11W06Blocked = false;
  try {
    resolveQ01ExplicitWeights({
      weightingPolicyId: 'W06',
      itemKeys: ['a', 'b'],
      explicitWeights: { a: 0.5, b: 0.5 },
      usagePolicyTier: 'experimental',
    });
  } catch (err) {
    qa11W06Blocked = err instanceof Q01UsagePolicyBlockedError;
  }
  let qa11W05BlockedOnAnalytical = false;
  try {
    resolveQ01ExplicitWeights({
      weightingPolicyId: 'W05',
      itemKeys: ['a', 'b'],
      explicitWeights: { a: 0.5, b: 0.5 },
      usagePolicyTier: 'analytical',
    });
  } catch (err) {
    qa11W05BlockedOnAnalytical = err instanceof Q01UsagePolicyBlockedError;
  }
  assert(
    Object.keys(q01Chris4.syntheticImdDemonstrations.weightingMatrixW01ToW06).length === 6 &&
      qa11W06Blocked &&
      qa11W05BlockedOnAnalytical &&
      !checkQ01UsagePolicy(Q01_REAL_CHART_NON_COMPOSITE_PROOF_IMD.indexId, 'consumer').eligible &&
      checkQ01UsagePolicy(Q01_REAL_CHART_NON_COMPOSITE_PROOF_IMD.indexId, 'consumer', {
        consumerDisclosureVerified: true,
      }).eligible &&
      !checkQ01UsagePolicy(Q01_REAL_CHART_NON_COMPOSITE_PROOF_IMD.indexId, 'empirically_supported', {
        consumerDisclosureVerified: true,
      }).eligible,
    'QA11 failed: W05/W06 isolation or 6-class consumer disclosure gate violated'
  );
  q01TestsPassed.push('QA11_w01_to_w06_and_usage_policy_gates_QI07');

  // QA12: Aligned A01–A08 behaviors + A02 negative rejection + A03 legitimate zero preservation + weighted_harmonic_mean <=0 rejection + A08 null scalar
  let qa12A02Neg = false;
  try {
    evaluateRuleMathModel('A02', null, { itemValues: { a: -0.2, b: 0.5 }, weights: { a: 0.5, b: 0.5 } });
  } catch {
    qa12A02Neg = true;
  }
  const qa12A02Res = evaluateRuleMathModel('A02', null, { itemValues: { a: -0.2, b: 0.5 }, weights: { a: 0.5, b: 0.5 } });
  const qa12A03ZeroRes = evaluateRuleMathModel('A03', null, { itemValues: { a: 0, b: 0.5 } });
  const qa12HarmZeroRes = evaluateRuleMathModel('weighted_harmonic_mean', null, { itemValues: { a: 0, b: 0.5 }, weights: { a: 0.5, b: 0.5 } });
  assert(
    (qa12A02Neg || !qa12A02Res.valid) &&
      qa12A03ZeroRes.valid &&
      qa12A03ZeroRes.normalizedValue === 0 &&
      !qa12HarmZeroRes.valid &&
      q01Chris4.syntheticImdDemonstrations.aggregationMatrixA01ToA08.A08 === null &&
      typeof q01Chris4.syntheticImdDemonstrations.aggregationMatrixA01ToA08.A01 === 'number',
    'QA12 failed: Aligned A01–A08 domain guards or A08 non-scalar preservation violated'
  );
  q01TestsPassed.push('QA12_a01_to_a08_domain_guards');

  // QA13: Competing channel isolation (S vs C via safe_competing_ratio, unit mismatch rejected)
  let qa13UnitMismatch = false;
  try {
    evaluateQ01CompetingChannels({
      indexId: 'qa13',
      entityId: 'Sun',
      property: 'orientation',
      unit: 'bindus',
      supportiveChannels: [{ key: 's1', value: 4, unit: 'bindus' }],
      constrainingChannels: [{ key: 'c1', value: 2, unit: 'rupas' }],
    });
  } catch (err) {
    qa13UnitMismatch = err instanceof Q01ScaleCompatibilityError;
  }
  assert(
    qa13UnitMismatch && q01Chris4.syntheticImdDemonstrations.channelBalanceHighTension.highCoexistenceTension === true,
    'QA13 failed: Competing channels unit mismatch guard or coexistence tension failed'
  );
  q01TestsPassed.push('QA13_competing_channels_safe_competing_ratio');

  // QA14: 8-state completeness profiler (mandatory block + optional-only redistribution)
  const qa14MandBlock = evaluateQ01Completeness({
    indexId: 'qa14',
    entityId: 'E1',
    items: [
      { id: 'm1', measurementState: 'missing', mandatory: true, optionalRedistributable: false, explicitWeight: 0.6 },
      { id: 'o1', measurementState: 'measured', mandatory: false, optionalRedistributable: true, explicitWeight: 0.4 },
    ],
    redistributionPolicy: 'proportional_optional_only',
  });
  assert(
    Q01_MEASUREMENT_STATES.length === 8 && qa14MandBlock.compositeRollupBlocked && qa14MandBlock.status === 'incomplete_mandatory_blocked',
    'QA14 failed: Mandatory prerequisite missing did not block rollup'
  );
  q01TestsPassed.push('QA14_8_state_completeness_mandatory_block');

  // QA15: 7-axis dependability propagation (mandatory vs alternative ceiling + Issue taints)
  assert(
    q01Chris4.expandedDiagnostic.dependabilityProfiles.length >= 7 &&
      q01Chris4.expandedDiagnostic.dependabilityProfiles.every((d) => d.empiricalStatus === 'not_validated'),
    'QA15 failed: Dependability profiles missing or violated empiricalStatus'
  );
  q01TestsPassed.push('QA15_7_axis_dependability_propagation');

  // QA16: QS01–QS06 Sensitivity & Issue #5 Sun 5.0R vs 6.5R pass/fail flip
  const qa16Issue5 = q01Chris4.realChartDemonstrations.sunIssue5ThresholdSensitivity;
  assert(
    qa16Issue5 !== null &&
      qa16Issue5.passFailFlipped === true &&
      qa16Issue5.baselineMutated === false &&
      q01Chris4.expandedDiagnostic.sensitivityScenarios.length >= 10,
    'QA16 failed: Sun 5.0R vs 6.5R Issue #5 threshold sensitivity flip missing'
  );
  q01TestsPassed.push('QA16_qs01_to_qs06_issue5_threshold_flip');

  // QA17: All 6 Ranking Modes + Cross-Category Isolation + Pareto Explicit Direction Guard
  let qa17ParetoGuard = false;
  try {
    evaluateQ01Ranking({
      indexId: 'qa17',
      mode: 'pareto_multi_objective',
      entities: [
        { entityId: 'A', scalarValue: 0.5, vectorDimensions: { x: 0.5 } },
        { entityId: 'B', scalarValue: 0.6, vectorDimensions: { x: 0.6 } },
      ],
      paretoDimensions: [{ dimensionId: 'x', direction: 'higher_better' }],
    });
  } catch (err) {
    qa17ParetoGuard = err instanceof Q01ScaleCompatibilityError;
  }
  assert(
    Q01_RANKING_MODE_KEYS.length === 6 &&
      Object.keys(q01Chris4.syntheticImdDemonstrations.rankingByMode).length === 6 &&
      q01Chris4.realChartDemonstrations.blockedCrossCategoryPairCount >= 5 &&
      qa17ParetoGuard,
    'QA17 failed: 6 ranking modes, cross-category block, or Pareto dimension guard failed'
  );
  q01TestsPassed.push('QA17_6_ranking_modes_and_cross_category_guard');

  // QA18: Partial order uncertainty band overlap incomparability
  const qa18Partial = q01Chris4.syntheticImdDemonstrations.rankingByMode.QM02_partial_order_with_uncertainty_bands;
  assert(
    qa18Partial.incomparablePairs.some((p) => p.reason === 'incomparable'),
    'QA18 failed: Overlapping uncertainty intervals were not flagged incomparable'
  );
  q01TestsPassed.push('QA18_partial_order_uncertainty_incomparable');

  // QA19: Reverse Contribution Trace (QX01 sum===1.0 for A01, explicit refusal + counterfactual for A02/A03/A04)
  const qa19A01 = q01Chris4.syntheticImdDemonstrations.linearTraceA01;
  const qa19A02 = q01Chris4.syntheticImdDemonstrations.nonlinearRefusalTraceA02;
  const qa19A03 = q01Chris4.syntheticImdDemonstrations.nonlinearRefusalTraceA03;
  const qa19A04 = q01Chris4.syntheticImdDemonstrations.nonlinearRefusalTraceA04;
  assert(
    qa19A01.linearAttributionSupported === true &&
      qa19A01.withinNumericalTolerance === true &&
      typeof qa19A01.shareSum === 'number' &&
      Math.abs(qa19A01.shareSum - 1.0) <= 1e-6 &&
      qa19A02.linearAttributionSupported === false &&
      qa19A02.linearShares === null &&
      typeof qa19A02.attributionUnavailableReason === 'string' &&
      (qa19A02.counterfactualAblationDeltas?.length ?? 0) > 0 &&
      qa19A03.linearAttributionSupported === false &&
      qa19A03.linearShares === null &&
      qa19A04.linearAttributionSupported === false &&
      qa19A04.linearShares === null,
    'QA19 failed: QX01 sum===1.0 or non-linear attribution refusal + counterfactuals failed'
  );
  q01TestsPassed.push('QA19_reverse_contribution_trace_and_nonlinear_refusal');

  // QA20: All 6 Controlled Experiment Modes with mutatedBaseline=false & zero input mutation
  assert(
    Q01_EXPERIMENT_MODE_KEYS.length === 6 &&
      q01Chris4.syntheticImdDemonstrations.controlledExperiments6Modes.length === 6 &&
      q01Chris4.syntheticImdDemonstrations.controlledExperiments6Modes.every(
        (ex) => ex.mutatedBaseline === false && ex.baselineMutated === false
      ),
    'QA20 failed: 6 controlled experiments or non-mutation invariant violated'
  );
  q01TestsPassed.push('QA20_6_controlled_experiments_non_mutating');

  // QA21: Strictly 16 top-level collections on QIP & compositeValue === null (+ real-chart N05/K05 gate non-null/unblocked)
  const qa21Keys = Object.keys(q01Chris4.expandedDiagnostic).sort();
  const qa21QualInd = q01Chris4.expandedDiagnostic.indicatorRecords.find(
    (i) => i.indicatorKey === 'k05_configuration_existence_qual'
  );
  assert(
    qa21Keys.length === 16 &&
      q01Chris4.expandedDiagnostic.metadata.compositeValue === null &&
      q01Chris4.expandedDiagnostic.metadata.compositeAuthorized === false &&
      q01Chris4.realChartDemonstrations.compositeValue === null &&
      typeof q01Chris4.focusedConsumption.realChartProofHighlight.d1DciNormalized === 'number' &&
      qa21QualInd !== undefined &&
      qa21QualInd.measurementState !== 'excluded',
    `QA21 failed: Expected 16 QIP collections, compositeValue=null, and valid real-chart N05/K05 indicators (got d1Dci=${q01Chris4.focusedConsumption.realChartProofHighlight.d1DciNormalized})`
  );
  q01TestsPassed.push('QA21_qip_16_collections_and_null_composite');

  // QA22: Synthetic IMD strict demarcation (isSyntheticFixture + notAstrologicallyValidated)
  assert(
    q01Chris4.syntheticImdDemonstrations.isSyntheticFixture === true &&
      q01Chris4.syntheticImdDemonstrations.notAstrologicallyValidated === true &&
      q01Chris4.syntheticImdDemonstrations.empiricalStatus === 'not_validated' &&
      Object.values(q01Chris4.syntheticImdDemonstrations.imds).every(
        (imd) => imd.isSyntheticFixture && imd.notAstrologicallyValidated && imd.empiricalStatus === 'not_validated'
      ),
    'QA22 failed: SYNTHETIC_ONLY IMD demarcation incomplete'
  );
  q01TestsPassed.push('QA22_synthetic_imd_strict_demarcation');

  // QA23: 3-tier representation size ordering (focused < normalized < expanded)
  const qa23Eff = q01Chris4.representationEfficiency;
  assert(
    qa23Eff.orderedSizeInvariantHolds &&
      qa23Eff.focusedBytes < qa23Eff.normalizedBytes &&
      qa23Eff.normalizedBytes < qa23Eff.expandedBytes,
    `QA23 failed: 3-tier QIP size invariant broken (${qa23Eff.focusedBytes} < ${qa23Eff.normalizedBytes} < ${qa23Eff.expandedBytes})`
  );
  q01TestsPassed.push('QA23_3_tier_qip_byte_ordering');

  // QA24: R07 & Q01 Registry Completeness
  const qa24Reg = getQ01RegistrySnapshot();
  assert(
    Q01_R07_MATH_MODEL_SPECS.length === 30 &&
      qa24Reg.normalizationCount === 8 &&
      qa24Reg.aggregationCount === 8 &&
      qa24Reg.weightingCount === 6 &&
      qa24Reg.sensitivityCount === 6 &&
      qa24Reg.rankingModeCount === 6 &&
      qa24Reg.experimentModeCount === 6 &&
      qa24Reg.explanationMethodCount === 4,
    'QA24 failed: Q01 registry catalog counts mismatch'
  );
  q01TestsPassed.push('QA24_q01_registry_completeness');

  // QA25: Empirical honesty + zero Node built-ins in server/services/analyticalKernel/q01*.ts
  const q01SourceFiles = fs
    .readdirSync(path.resolve(process.cwd(), 'server/services/analyticalKernel'))
    .filter((f) => f.startsWith('q01') && f.endsWith('.ts'));
  const nodeImportFound = q01SourceFiles.some((f) =>
    /from\s+['"]node:/.test(
      fs.readFileSync(path.resolve(process.cwd(), 'server/services/analyticalKernel', f), 'utf8')
    )
  );
  assert(
    !nodeImportFound &&
      q01Chris4.empiricalStatus === 'not_validated' &&
      q01Chris4.expandedDiagnostic.epistemicGuarantees.empiricalStatus === 'not_validated',
    'QA25 failed: node:* import detected in q01*.ts or empiricalStatus !== not_validated'
  );
  q01TestsPassed.push('QA25_empirical_honesty_and_zero_node_builtins');
  console.log(`Q01 (CQIF v1.0) Consolidated Suite: ALL ${q01TestsPassed.length}/25 GATES PASSED (QA01–QA25).`);

  const combinedBundleOutPath = path.join(outDir, 'chris4-k01-k04-pipeline-bundle.json');
  fs.writeFileSync(
    combinedBundleOutPath,
    JSON.stringify(redactSecretsDeep(pChris4), null, 2),
    'utf8'
  );
  console.log(`Combined K01–K04 Bundle -> ${combinedBundleOutPath}`);

  // 4b. Subphase 3.1: FreeAstroAPI Ephemeris Rahu/longitude_deg matching, dedicated vedic_kp normalization, & True/Mean node convention diagnostics
  const faFixturePath = path.resolve(
    process.cwd(),
    'scripts/fixtures/freeastroapi-v2-synthetic-layer-a-sanitized.json'
  );
  const faFixture = JSON.parse(fs.readFileSync(faFixturePath, 'utf8')) as {
    targetDateIso: string;
    canonicalInput: Parameters<typeof resolveCanonicalBirthInstant>[0];
    layerA: LayerARawProviderRecord;
  };
  const faInst = resolveCanonicalBirthInstant(faFixture.canonicalInput);
  const faCompiled = compileV2FoundationalChart({
    instant: faInst,
    primaryLayerA: faFixture.layerA,
    options: { targetDateIso: faFixture.targetDateIso, includeLocalModules: true },
  });
  const faCrossEphCheck = faCompiled.verification.checks.find(
    (c) => c.id === 'cross_endpoint_vedic_ephemeris_delta'
  );
  const faStrengthInputs = resolveCanonicalStrengthInputs(faCompiled);
  assert(
    Boolean(faCrossEphCheck?.passed) &&
      faCrossEphCheck?.observed.includes('matched=8') &&
      faStrengthInputs.planets.Rahu.siderealLonDeg !== null &&
      Math.abs((faStrengthInputs.planets.Rahu.siderealLonDeg ?? 0) - 174.4384) < 0.01 &&
      faCompiled.layerBMaster.frames.astronomicalTelemetry.conventions?.nodeConvention === 'mean',
    `Subphase 3.1 FreeAstroAPI ephemeris Rahu/longitude_deg matching failed: ${JSON.stringify(faCrossEphCheck)}`
  );

  // Wrapped FreeAstroAPI /api/v2/vedic/kp response normalization + sub_sub_lord + derived houseSignificators
  const faKpRef = computeIndependentAstronomicalReference(faInst);
  const faKpAy = normalizeDeg(faKpRef.tropicalAscendantDeg - faKpRef.kpAscendantDeg);
  const faSignLords = ['Mars', 'Venus', 'Mercury', 'Moon', 'Sun', 'Mercury', 'Venus', 'Mars', 'Jupiter', 'Saturn', 'Saturn', 'Jupiter'];
  const faKpCusps = faKpRef.kpPlacidusCuspsDeg.map((deg, idx) => {
    const nak = getNakshatraAndSubs(deg);
    const sIdx = Math.floor(deg / 30) % 12;
    return {
      house: idx + 1,
      longitude: Number(deg.toFixed(6)),
      sign: SIGNS[sIdx],
      sign_lord: faSignLords[sIdx],
      star_lord: nak.nakshatraLord,
      sub_lord: nak.subLord,
      sub_sub_lord: nak.subSubLord,
    };
  });
  const findFaKpHouse = (lon: number): number => {
    for (let i = 0; i < 12; i++) {
      const s = faKpRef.kpPlacidusCuspsDeg[i];
      const e = faKpRef.kpPlacidusCuspsDeg[(i + 1) % 12];
      if (s < e ? lon >= s && lon < e : lon >= s || lon < e) return i + 1;
    }
    return 1;
  };
  const faVedicPlanets = faCompiled.layerBMaster.frames.vedicLahiri.data!.planets;
  const faKpPlanets = [
    { name: 'Sun', lon: normalizeDeg(faKpRef.tropicalSunLonDeg - faKpAy) },
    { name: 'Moon', lon: normalizeDeg(faKpRef.tropicalMoonLonDeg - faKpAy) },
    ...faVedicPlanets
      .filter((p) => !['Sun', 'Moon', 'Ascendant'].includes(String(p.name)))
      .map((p) => ({
        name: String(p.name) === 'Rahu' ? 'North Node' : String(p.name),
        lon: normalizeDeg(Number(p.absolute_degree ?? p.degree ?? 0)),
      })),
  ].map((p) => {
    const nak = getNakshatraAndSubs(p.lon);
    const sIdx = Math.floor(p.lon / 30) % 12;
    const kpH = findFaKpHouse(p.lon);
    return {
      name: p.name,
      longitude: Number(p.lon.toFixed(6)),
      house: kpH,
      sign: SIGNS[sIdx],
      sign_lord: faSignLords[sIdx],
      star_lord: nak.nakshatraLord,
      sub_lord: nak.subLord,
      sub_sub_lord: nak.subSubLord,
    };
  });
  const faKpOccMap = new Map(
    faKpPlanets.map((p) => [p.name === 'North Node' ? 'Rahu' : p.name, p.house])
  );
  const faKpOwned = (pl: string) => faKpCusps.filter((c) => c.sign_lord === pl).map((c) => c.house);
  const faWithKpLayerA: LayerARawProviderRecord = {
    ...faFixture.layerA,
    calls: {
      ...faFixture.layerA.calls,
      vedic_kp: {
        id: 'vedic_kp',
        endpoint: '/api/v2/vedic/kp',
        method: 'POST',
        timestampUtc: new Date().toISOString(),
        sanitizedRequest: { ayanamsa: 'kp', house_system: 'placidus', node_type: 'mean' },
        httpStatus: 200,
        ok: true,
        attempts: 1,
        rateWaitMs: 0,
        coordinationMode: 'isolate_memory_only',
        latencyMs: 50,
        payloadBytes: 2200,
        quotaAndMetaHeaders: {},
        acquisitionClassification: 'successfully_acquired',
        rawResponse: {
          success: true,
          data: {
            ayanamsha: { id: 'kp', name: 'Krishnamurti (KP)', value_degrees: Number(faKpAy.toFixed(4)) },
            house_cusps: faKpCusps,
            planets: faKpPlanets,
            planet_significators: faKpPlanets.map((p) => {
              const canon = p.name === 'North Node' ? 'Rahu' : p.name;
              return {
                planet: p.name,
                occupies_house: p.house,
                owns_houses: faKpOwned(canon),
                level_1: faKpOccMap.get(p.star_lord) ? [faKpOccMap.get(p.star_lord)!] : [],
                level_3: faKpOwned(p.star_lord),
                all_signified_houses: Array.from(
                  new Set([
                    ...(faKpOccMap.get(p.star_lord) ? [faKpOccMap.get(p.star_lord)!] : []),
                    p.house,
                    ...faKpOwned(p.star_lord),
                    ...faKpOwned(canon),
                  ])
                ),
              };
            }),
            metadata: { node_type: 'mean' },
          },
        },
      },
    },
  };
  const faKpMaster = buildLayerBMasterChartRecord({ instant: faInst, rawLayerA: faWithKpLayerA });
  const faKpVerif = verifyMasterChartRecord(faKpMaster, faWithKpLayerA);
  const faKpSeqCheck = faKpVerif.checks.find((c) => c.id === 'kp_12_cusp_sequence');
  const faKpSigCheck = faKpVerif.checks.find((c) => c.id === 'kp_cusps_occupancy_significators');
  assert(
    faKpMaster.frames.kpPlacidus.data?.cusps.length === 12 &&
      faKpMaster.frames.kpPlacidus.data?.houseSignificators.length === 12 &&
      faKpMaster.frames.kpPlacidus.data?.planets.some((p) => p.name === 'Rahu') &&
      Boolean(faKpSeqCheck?.passed) &&
      Boolean(faKpSigCheck?.passed),
    `Subphase 3.1 FreeAstroAPI KP normalization & verification failed: seq=${JSON.stringify(faKpSeqCheck)}, sig=${JSON.stringify(faKpSigCheck)}`
  );

  // Explicit True vs Mean node convention mismatch detection (must NOT silently pass; must diagnose accurately)
  const mixedNodeAwLayerA: LayerARawProviderRecord = JSON.parse(JSON.stringify(mockAwLayerA));
  (mixedNodeAwLayerA.calls.vedic_kundli.rawResponse as { data: { grahas: Array<{ name: string; longitude: number; variant?: string }> } }).data.grahas.forEach((g) => {
    if (g.name === 'Rahu') {
      g.longitude = 11.5;
      g.variant = 'true';
    }
  });
  const mixedNodeMaster = buildLayerBMasterChartRecord({ instant: sampleInstant, rawLayerA: mixedNodeAwLayerA });
  const mixedNodeVerif = verifyMasterChartRecord(mixedNodeMaster, mixedNodeAwLayerA);
  const mixedCrossCheck = mixedNodeVerif.checks.find(
    (c) => c.id === 'cross_endpoint_vedic_ephemeris_delta'
  );
  assert(
    mixedCrossCheck?.passed === false &&
      Boolean(mixedCrossCheck?.observed.includes('nodeConventionMismatch')) &&
      Boolean(mixedCrossCheck?.notes?.includes('sameConventionMaxDelta=0.0000°')),
    `Subphase 3.1 True-vs-Mean node convention diagnostic check failed: ${JSON.stringify(mixedCrossCheck)}`
  );
  regressionResults.push({
    id: 'subphase_3_1_rahu_kp_normalization_and_node_conventions',
    status: 'PASSED',
    faMatchedBodies: 8,
    kpChecksPassed: Boolean(faKpSeqCheck?.passed && faKpSigCheck?.passed),
    mixedNodeDiagnosed: true,
  });

  // 5. Live Authenticated Verification (if FREE_ASTRO_API_KEY is configured)
  const apiKey = getFreeAstroApiKey();
  const liveSummaries: Array<Record<string, unknown>> = [];

  if (!apiKey) {
    console.log('\n[LIVE VERIFICATION BLOCKED] FREE_ASTRO_API_KEY is unset in runtime process.env.');
    console.log('To run live 4-request verification:');
    console.log('  - Configure FREE_ASTRO_API_KEY in environment secrets / .env.local (gitignored)');
    console.log('  - Re-run: npx tsx scripts/verifyV2Engine.ts');

    const offlineArtifact = redactSecretsDeep({
      generatedAtUtc: new Date().toISOString(),
      secretStatus,
      liveStatus: 'BLOCKED_MISSING_FREE_ASTRO_API_KEY',
      chris4AstroWayCacheStatus,
      chris4AstroWayCacheNote,
      chris4SourceOrigin,
      k01CompletenessAndOverlapAudit: {
        repoBytes: chris4RepoBytes,
        natalCount: chris4K01Repo.natalEvidence.length,
        temporalCount: chris4K01Repo.temporalEvidence.length,
        blockedFramesCount: chris4K01Repo.rejectedOrBlockedFrames.length,
        overlapRelationsCount: chris4K01Repo.lineageGraph.overlapRelations.length,
        overlapTypeCounts,
        familyInventory: chris4K01Repo.familyInventory,
        frameInventory: chris4K01Repo.frameInventory,
      },
      k02RegressionTestsPassed: k02TestsPassed,
      k03VerificationTestsPassed: k03TestsPassed,
      k04VerificationTestsPassed: k04TestsPassed,
      k04Phase5TestsPassed: k04Phase5Passed,
      phase6Regression25TestsPassed: k03K04Phase6Tests25Passed,
      canonicalStrengthPhase1TestsPassed,
      canonicalStrengthPhase2TestsPassed,
      canonicalStrengthPhase3TestsPassed,
      canonicalStrengthPhase4TestsPassed,
      canonicalStrengthPhase5TestsPassed,
      cs01To22Passed,
      canonicalStrengthFinalAlignmentTestsPassed,
      q01TestsPassed,
      canonicalStrengthPhase6Benchmarks,
      chris4StrengthReconciliationSummary: {
        syntheticCasesPassed: `${syntheticSuite.passedCount}/${syntheticSuite.totalCases}`,
        empiricalStatus: chris4Reconciliation.empiricalStatus,
        astroWayAmvhConservation: chris4Reconciliation.astroWayAmvhConservationCheck,
        discrepancyCountsByCategory: chris4Reconciliation.referenceComparison.discrepancyCountsByCategory,
        h1SripatiVsAstroWay: chris4Reconciliation.houseBhavabalaReconciliation[0],
      },
      phase6TelemetrySummary,
      k02MultiChartSummaries: {
        full16VargaMaster: k02Full.ruleExecutionSummary.countsByStatus,
        compiledHybrid: k02Hybrid.ruleExecutionSummary.countsByStatus,
        chris4: chris4K02State.ruleExecutionSummary.countsByStatus,
      },
      k03IndependenceSummary: k03Chris4.independenceSummaries,
      regressionResults,
      profileAudits,
      readOnlySupabaseDiagnosticSql: READ_ONLY_SUPABASE_DIAGNOSTIC_SQL,
    });
    fs.writeFileSync(
      path.join(outDir, 'offline-verification-report.json'),
      JSON.stringify(offlineArtifact, null, 2),
      'utf8'
    );
    if (requireLive) {
      process.exit(2);
    }
    return;
  }

  // Live execution on Bardhaman 1985 + New Delhi 1988
  for (const fx of FIXTURES.slice(0, 2)) {
    const instant = resolveCanonicalBirthInstant(fx.input);
    console.log(`\n>>> Running LIVE V2 Acquisition for ${fx.id} (${instant.utc.iso})...`);
    const layerA = await acquireV2NatalBundle(instant, {
      apiKey,
      timeMode: 'local_iana',
      includeTimezoneEquivalenceProbe: true,
      onProgress: (msg) => console.log(msg),
    });
    const layerB = buildLayerBMasterChartRecord({ instant, rawLayerA: layerA });
    const layerC = buildLayerCAnalyticalShell(layerB);
    const verification = verifyMasterChartRecord(layerB, layerA);

    fs.writeFileSync(
      path.join(outDir, `${fx.id}-layer-a-raw.json`),
      JSON.stringify(redactSecretsDeep(layerA), null, 2),
      'utf8'
    );
    fs.writeFileSync(
      path.join(outDir, `${fx.id}-layer-b-master.json`),
      JSON.stringify(redactSecretsDeep(layerB), null, 2),
      'utf8'
    );
    fs.writeFileSync(
      path.join(outDir, `${fx.id}-layer-c-shell.json`),
      JSON.stringify(redactSecretsDeep(layerC), null, 2),
      'utf8'
    );
    fs.writeFileSync(
      path.join(outDir, `${fx.id}-verification.json`),
      JSON.stringify(redactSecretsDeep(verification), null, 2),
      'utf8'
    );

    liveSummaries.push({
      id: fx.id,
      quotaAndPerformance: layerA.quotaAndPerformanceSummary,
      timezoneEquivalence: layerA.timezoneEquivalenceCheck,
      ephemerisTimestampCheck: layerA.ephemerisTimestampCheck,
      shadbalaAuthoritativeDesignation: layerB.shadbalaReconciliation.data?.authoritativeDesignation,
      verificationPassed: verification.passedCount,
      verificationFailed: verification.failedCount,
    });
  }

  console.log('\n--- LIVE VERIFICATION SUMMARY ---');
  console.log(JSON.stringify(liveSummaries, null, 2));
  console.log(`Sanitized live artifacts written to: ${outDir}`);

  if (evalAstroWay) {
    const astroKey = getAstroWayApiKey();
    if (!astroKey) {
      console.log(
        '\n[ASTROWAY LIVE EVAL BLOCKED] ASTROWAY_API_KEY is unset (Free tier: 10,000 credits/mo, no card required).'
      );
    } else {
      console.log('\n>>> Running LIVE Isolated AstroWay Chris 4 Evaluation...');
      const chris4Instant = resolveCanonicalBirthInstant(FIXTURES[0].input);
      const astroResult = await executeAstroWayEvaluationBundle(chris4Instant, { apiKey: astroKey });
      fs.writeFileSync(
        path.join(outDir, 'astroway-chris4-eval.json'),
        JSON.stringify(redactSecretsDeep(astroResult), null, 2),
        'utf8'
      );
      console.log(
        `AstroWay Evaluation finished: status=${astroResult.status}, ok=${astroResult.successfulCallsCount}/${astroResult.plannedRequestsCount}`
      );
    }
  }
}

main().catch((err) => {
  console.error('V2 Verification Error:', err);
  process.exit(1);
});
