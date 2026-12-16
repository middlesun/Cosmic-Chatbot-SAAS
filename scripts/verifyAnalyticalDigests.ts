/**
 * Offline Acceptance Verification & Coverage Benchmark Suite for Checkpoint 1:
 * Deterministic Natal & Timing Analytical Digest Extractors
 *
 * Pure offline verification against AstroWay Chris 4 + FreeAstroAPI charts + uncondensed_cl.json.
 * ZERO paid API calls, ZERO LLM calls, ZERO database writes, ZERO mutation of upstream bundles.
 */

import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import {
  buildAnalyticalKernelK03K04Bundle,
  evaluateDev07K08K09Pipeline,
  evaluateK05ToK07FromK04Bundle,
  evaluateQ01FromK07Bundle,
  evaluateQ02FromQ01AndK07,
  evaluateQ03Q04CombinedPackage,
  evaluateQ05Q06CombinedPackage,
  evaluateQ07Q08CombinedPackage,
  K08_DOMAIN_IDS,
  type PlanetaryStateSubjectName,
} from '../server/services/analyticalKernel';
import { sha256Hex } from '../server/services/analyticalKernel/lineage';
import {
  CHART_INTELLIGENCE_BUNDLE_VERSION,
  CHART_INTELLIGENCE_SLICE_KEYS,
  extractNatalAnalyticalDigest,
  extractTimingAnalyticalDigest,
  projectChartIntelligenceSlice,
  runChartIntelligenceNatalPipeline,
  runChartIntelligenceTemporalStage,
  type ChartIntelligenceNatalBundle,
  type NatalAnalyticalDigest,
  type PersistedSliceBundleInput,
  type SavedProfileBridgeInput,
  type TimingAnalyticalDigest,
} from '../server/services/chartIntelligence';
import {
  compileV2FoundationalChart,
  prepareLayerCAnalyticalInput,
  resolveCanonicalBirthInstant,
} from '../server/services/v2Engine';

function assert(cond: unknown, msg: string): asserts cond {
  if (!cond) {
    throw new Error(`ANALYTICAL DIGEST VERIFICATION FAILED: ${msg}`);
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

function hashObjectDeterministic(val: unknown): string {
  return crypto.createHash('sha256').update(JSON.stringify(val)).digest('hex');
}

function maskRuntimeFieldsNatal(digest: NatalAnalyticalDigest): unknown {
  return {
    ...digest,
    generatedAtUtc: '__MASKED__',
    extractionMetrics: {
      ...digest.extractionMetrics,
      executionTimeMs: 0,
      k10AdjudicationTimeMs: 0,
    },
  };
}

function maskRuntimeFieldsTiming(digest: TimingAnalyticalDigest): unknown {
  return {
    ...digest,
    generatedAtUtc: '__MASKED__',
    extractionMetrics: {
      ...digest.extractionMetrics,
      executionTimeMs: 0,
      t06ToT08All9DomainsTimeMs: 0,
      t06ToT08SingleDomainCareerTimeMs: null,
    },
  };
}

function buildSavedProfileFromChartExport(
  rawChart: Record<string, unknown>,
  profileId: string
): SavedProfileBridgeInput {
  const meta = (rawChart.meta ?? {}) as Record<string, unknown>;
  const loc = (meta.location ?? {}) as Record<string, unknown>;
  const birthDate = String(meta.birthDate || '').trim();
  const birthTime = String(meta.birthTime || '').trim();
  const lat = Number(loc.latitude);
  const lon = Number(loc.longitude);
  const tz = Number(loc.timezoneOffset);
  const label = String(loc.locationLabel || '').trim();
  const parts = label.split(',').map((s) => s.trim()).filter(Boolean);

  assert(/^\d{4}-\d{2}-\d{2}$/.test(birthDate), `Expected YYYY-MM-DD meta.birthDate on ${profileId}, got "${birthDate}"`);
  assert(birthDate !== '1986-04-15', `Unexpected fallback date 1986-04-15 on ${profileId}`);
  assert(Number.isFinite(lat) && Number.isFinite(lon), `Missing valid coordinates on ${profileId}`);
  assert(Number.isFinite(tz), `Missing valid timezoneOffset on ${profileId}`);

  return {
    id: profileId,
    name: String(meta.name || profileId),
    short_name: String(meta.name || profileId),
    is_default: profileId === 'chris-4-profile',
    birth_date: birthDate,
    birth_time: birthTime,
    birth_city: parts[0] || 'Bardhaman',
    birth_state: parts.length >= 3 ? parts[1] : null,
    birth_country: parts[parts.length - 1] || 'India',
    latitude: lat,
    longitude: lon,
    timezone_offset: tz,
    is_activated: true,
    updated_at: String(meta.generatedAt || '2026-11-27T07:42:40.005Z'),
    analytical_updated_at: String(meta.generatedAt || '2026-11-27T07:42:40.005Z'),
    chart_json: rawChart,
  };
}

function assertCommonNatalInvariants(digest: NatalAnalyticalDigest, label: string): void {
  assert(digest.digestKind === 'natal_analytical_digest', `${label}: wrong digestKind`);
  assert(digest.epistemicFoundation.epistemicLocks.compositeAuthorized === false, `${label}: compositeAuthorized must be false`);
  assert(digest.epistemicFoundation.epistemicLocks.canonicalEventProbability === null, `${label}: event probability must be null`);
  assert(digest.epistemicFoundation.epistemicLocks.empiricalStatus === 'not_validated', `${label}: empiricalStatus must be not_validated`);
  assert(digest.epistemicFoundation.epistemicLocks.rahuKetuShadbalaBavStrictlyNull === true, `${label}: Rahu/Ketu lock must be true`);
  assert(digest.epistemicFoundation.epistemicLocks.nonSubtractionEnforced === true, `${label}: nonSubtractionEnforced must be true`);
  assert(digest.classicalDossier.planetsAll9.length === 9, `${label}: expected 9 grahas, got ${digest.classicalDossier.planetsAll9.length}`);
  assert(digest.classicalDossier.housesAll12.length === 12, `${label}: expected 12 houses, got ${digest.classicalDossier.housesAll12.length}`);

  for (const nodeName of ['Rahu', 'Ketu'] as const) {
    const row = digest.classicalDossier.planetsAll9.find((p) => p.planet === nodeName);
    assert(row, `${label}: missing node row ${nodeName}`);
    assert(row.shadbala === null, `${label}: ${nodeName} shadbala must be null`);
    assert(row.ashtakavargaNatalSignBavBindus === null, `${label}: ${nodeName} BAV must be null`);
    const intel = digest.planetaryIntelligence.byPlanet[nodeName];
    assert(intel && intel.shadbalaApplicable === false && intel.ashtakavargaApplicable === false, `${label}: ${nodeName} applicability flags invalid`);
  }

  if (digest.classicalDossier.ashtakavarga) {
    const bavKeys = Object.keys(digest.classicalDossier.ashtakavarga.bavByClassicalPlanet);
    assert(!bavKeys.includes('Rahu') && !bavKeys.includes('Ketu'), `${label}: BAV map must not contain Rahu/Ketu`);
    assert(bavKeys.length <= 7, `${label}: BAV map cannot exceed 7 classical planets`);
  }

  for (const dom of K08_DOMAIN_IDS) {
    assert(dom in digest.houseAndLifeDomainIntelligence.domainsAll9, `${label}: missing domain ${dom}`);
  }

  // Refinement assertions: dispositor deductions, K10 domain matching, and zero bookkeeping clutter
  const dispArch = digest.structuralAndRelational.dispositorArchitecture as Record<string, unknown> | null;
  assert(dispArch && Array.isArray(dispArch.structuralDeductions) && dispArch.structuralDeductions.length > 0, `${label}: missing dispositorArchitecture.structuralDeductions`);

  if (digest.natalK10Adjudication.source === 'evaluated_live_on_natal_bundle') {
    let domainsWithUnits = 0;
    let nonUnsupportedDomains = 0;
    for (const dom of K08_DOMAIN_IDS) {
      const dv = digest.natalK10Adjudication.domainVerdictsAll9[dom] as Record<string, unknown> | null;
      assert(dv, `${label}: missing natal K10 domain verdict for ${dom}`);
      const tHouses = Array.isArray(dv.targetHouses) ? dv.targetHouses : [];
      const tSubs = Array.isArray(dv.targetSubjects) ? dv.targetSubjects : [];
      assert(tHouses.length > 0, `${label}: K10 domain ${dom} targetHouses must be populated`);
      assert(tSubs.length > 0, `${label}: K10 domain ${dom} targetSubjects must be populated`);
      const units = dv.independentUnits as { supporting?: number; constraining?: number } | undefined;
      if (units && (Number(units.supporting ?? 0) + Number(units.constraining ?? 0)) > 0) {
        domainsWithUnits++;
      }
      if (dv.adjudicatedVerdict !== 'unsupported') {
        nonUnsupportedDomains++;
      }
    }
    assert(domainsWithUnits >= 6, `${label}: expected >=6 K10 domains with grounded independent units, got ${domainsWithUnits}`);
    assert(nonUnsupportedDomains >= 6, `${label}: expected >=6 K10 domains NOT falsely overturned to unsupported, got ${nonUnsupportedDomains}`);

    const cfgAndLagna = digest.natalK10Adjudication.configurationAndLagnaVerdicts as Array<Record<string, unknown>>;
    const lagnaVerdict = cfgAndLagna.find((v) => v.propositionId === 'prop_lagna_foundation');
    assert(lagnaVerdict, `${label}: missing prop_lagna_foundation K10 verdict`);
    assert(
      lagnaVerdict.adjudicatedVerdict !== 'unsupported',
      `${label}: prop_lagna_foundation falsely overturned to unsupported`
    );
  }

  const fullNatalStr = JSON.stringify(digest);
  for (const forbiddenKey of ['"supportingEvidenceIds"', '"sourceEvidenceIds"', '"evidenceIds"', '"evidenceRefs"', '"envelope"']) {
    assert(!fullNatalStr.includes(forbiddenKey), `${label}: Natal digest still leaks ${forbiddenKey}`);
  }
}

function assertCommonTimingInvariants(digest: TimingAnalyticalDigest, label: string): void {
  assert(digest.digestKind === 'timing_analytical_digest', `${label}: wrong digestKind`);
  assert(digest.epistemicFoundation.epistemicLocks.compositeAuthorized === false, `${label}: compositeAuthorized must be false`);
  assert(digest.epistemicFoundation.epistemicLocks.canonicalEventProbability === null, `${label}: event probability must be null`);
  assert(digest.epistemicFoundation.epistemicLocks.empiricalStatus === 'not_validated', `${label}: empiricalStatus must be not_validated`);
  assert(digest.epistemicFoundation.epistemicLocks.scalarPdaProductBlocked === true, `${label}: scalarPdaProductBlocked must be true`);
  assert(digest.epistemicFoundation.epistemicLocks.dualChannelNonSubtractionEnforced === true, `${label}: dualChannelNonSubtractionEnforced must be true`);
  assert(digest.convergenceAndAdjudicationAll9Domains.crossDomainSummaryTable.length === 9, `${label}: crossDomainSummaryTable must always list all 9 K08 domains`);

  for (const dom of K08_DOMAIN_IDS) {
    const p = digest.dynamicLifeDomainIntelligence.all9DomainProfiles[dom] as Record<string, unknown> | null;
    if (p) {
      assert(p.scalarNetScoreAuthorized === false, `${label}: T05 domain ${dom} scalarNetScoreAuthorized must be false`);
      assert(p.canonicalUniversalDomainScore === null, `${label}: T05 domain ${dom} canonicalUniversalDomainScore must be null`);
      assert(p.pdaProductCollapseAuthorized === false, `${label}: T05 domain ${dom} pdaProductCollapseAuthorized must be false`);
    }
  }

  // Timing activeIntervals completeness & 5-level Vimshottari verification
  const expectedLevels = ['mahadasha', 'antardasha', 'pratyantardasha', 'sookshma', 'prana'];
  const intervals = digest.chronologicalIntelligence.activeIntervals as Array<Record<string, unknown>>;
  assert(intervals.length === 5, `${label}: expected 5 activeIntervals, got ${intervals.length}`);
  for (const lvl of expectedLevels) {
    const iv = intervals.find((x) => x.level === lvl);
    assert(iv, `${label}: missing activeInterval for level "${lvl}"`);
    assert(typeof iv.lord === 'string' && iv.lord.length > 0, `${label}: activeInterval ${lvl} missing lord`);
    assert(
      typeof iv.startUtcIso === 'string' && !Number.isNaN(Date.parse(iv.startUtcIso)),
      `${label}: activeInterval ${lvl} invalid startUtcIso: ${String(iv.startUtcIso)}`
    );
    assert(
      typeof iv.endUtcExclusiveIso === 'string' && !Number.isNaN(Date.parse(iv.endUtcExclusiveIso)),
      `${label}: activeInterval ${lvl} invalid endUtcExclusiveIso: ${String(iv.endUtcExclusiveIso)}`
    );
    assert(
      Date.parse(iv.startUtcIso) < Date.parse(iv.endUtcExclusiveIso),
      `${label}: activeInterval ${lvl} startUtcIso must precede endUtcExclusiveIso`
    );
    assert(
      typeof iv.durationDays === 'number' && iv.durationDays > 0,
      `${label}: activeInterval ${lvl} invalid durationDays: ${String(iv.durationDays)}`
    );
    assert(
      typeof iv.remainingDays === 'number' && iv.remainingDays >= 0,
      `${label}: activeInterval ${lvl} invalid remainingDays: ${String(iv.remainingDays)}`
    );
    assert(
      typeof iv.percentElapsed === 'number' && iv.percentElapsed >= 0 && iv.percentElapsed <= 100,
      `${label}: activeInterval ${lvl} invalid percentElapsed: ${String(iv.percentElapsed)}`
    );
  }

  // Co-period interactions rationale completeness
  const cpis = digest.coPeriodIntelligence.coPeriodInteractions as Array<Record<string, unknown>>;
  assert(cpis.length > 0, `${label}: expected non-empty coPeriodInteractions`);
  for (const cpi of cpis) {
    assert(
      typeof cpi.rationale === 'string' && cpi.rationale.trim().length > 0,
      `${label}: coPeriodInteraction ${String(cpi.higherLevel)}/${String(cpi.lowerLevel)} missing rationale`
    );
    assert(
      Array.isArray(cpi.rationales) && cpi.rationales.length > 0,
      `${label}: coPeriodInteraction ${String(cpi.higherLevel)}/${String(cpi.lowerLevel)} missing rationales[]`
    );
  }

  const fullTimingStr = JSON.stringify(digest);
  assert(!fullTimingStr.includes('"qualificationExpression"'), `${label}: Timing digest still leaks raw qualificationExpression AST`);
  assert(!fullTimingStr.includes('"operands"'), `${label}: Timing digest still leaks AST operands`);
  for (const forbiddenKey of ['"supportingEvidenceIds"', '"sourceEvidenceIds"', '"evidenceIds"', '"evidenceRefs"', '"envelope"']) {
    assert(!fullTimingStr.includes(forbiddenKey), `${label}: Timing digest still leaks ${forbiddenKey}`);
  }
}

async function run() {
  const suiteStart = Date.now();
  const root = process.cwd();

  // --------------------------------------------------------------------------
  // 0. Cloudflare Workers Web-Purity Check (0 node:* imports in chartIntelligence)
  // --------------------------------------------------------------------------
  const ciDir = path.resolve(root, 'server/services/chartIntelligence');
  const nodeViolations = scanDirectoryForNodeBuiltins(ciDir);
  assert(nodeViolations.length === 0, `Found prohibited node:* imports in chartIntelligence: ${nodeViolations.join(', ')}`);
  console.log('[1/6] Web-purity check passed: 0 node:* imports across server/services/chartIntelligence/');

  // --------------------------------------------------------------------------
  // 1. Dataset A: AstroWay Chris 4 Real Multi-Endpoint Capture
  // --------------------------------------------------------------------------
  const awRaw = JSON.parse(
    fs.readFileSync(path.resolve(root, 'scripts/fixtures/astroway-chris4-sanitized.json'), 'utf8')
  );
  const targetDatePrimary = '2026-12-15';
  const targetDateSecondary = '2026-12-05';

  const awInstant = resolveCanonicalBirthInstant(awRaw.canonicalInput);
  const awCompiled = compileV2FoundationalChart({
    instant: awInstant,
    astroWayRaw: awRaw.layerA,
    options: {
      targetDateIso: targetDatePrimary,
      includeLocalModules: true,
      preferLocalAshtakavarga: true,
    },
  });
  const awLayerC = prepareLayerCAnalyticalInput(awCompiled);
  const awK01ToK04 = buildAnalyticalKernelK03K04Bundle(awLayerC, {
    productionLean: false,
    laboratoryActive: true,
  });
  const awK01ToK07 = evaluateK05ToK07FromK04Bundle(awK01ToK04, {
    productionLean: false,
    laboratoryActive: true,
  });
  const awQ01 = evaluateQ01FromK07Bundle(awK01ToK07, {
    productionLean: false,
    laboratoryActive: true,
  });
  const awQ02 = evaluateQ02FromQ01AndK07({
    k01ToK07Bundle: awK01ToK07,
    q01Output: awQ01,
    productionLean: false,
    laboratoryActive: true,
  });
  const awQ03Q04 = evaluateQ03Q04CombinedPackage(awK01ToK07, awQ02, {
    q03Options: { angularUncertaintyEnvelopeDeg: 0.1, productionLean: false, laboratoryActive: true },
    q04Options: { productionLean: false, laboratoryActive: true },
  });
  const awQ05Q06 = evaluateQ05Q06CombinedPackage(
    awK01ToK07,
    awQ02,
    awQ03Q04.q03.diagnostic,
    awQ03Q04.q04.diagnostic,
    { productionLean: false, laboratoryActive: true }
  );
  const awQ07Q08 = evaluateQ07Q08CombinedPackage({
    k01ToK07Bundle: awK01ToK07,
    q01Output: awQ01,
    q02Output: awQ02,
    q03Output: awQ03Q04.q03.diagnostic,
    q04Output: awQ03Q04.q04.diagnostic,
    q05q06Output: awQ05Q06,
    options: {
      birthInstant: awInstant,
      scenarios: { budget: { maxScenarios: 20 } },
      productionLean: false,
      laboratoryActive: true,
    },
  });
  const awBaselineK08K09 = evaluateDev07K08K09Pipeline({
    k01ToK07Bundle: awK01ToK07,
    q07q08Output: awQ07Q08,
    options: {
      referenceDateIso: targetDatePrimary,
      productionLean: false,
      laboratoryActive: true,
    },
  });

  const awNatalBundle: ChartIntelligenceNatalBundle = {
    engineBundleVersion: CHART_INTELLIGENCE_BUNDLE_VERSION,
    profileId: 'chris-4-astroway-sanitized',
    profileUpdatedAt: String(awRaw.sourceStats?.capturedAtUtc || '2026-11-27T11:18:46.958Z'),
    birthInputRevision: awInstant.inputFingerprint,
    chartInputRevision: awCompiled.layerBMaster.canonicalStrength?.chartFingerprint ?? null,
    natalCacheIdentityHash: sha256Hex(
      JSON.stringify({
        version: CHART_INTELLIGENCE_BUNDLE_VERSION,
        k08: awBaselineK08K09.natalCacheIdentityHash,
        q07q08: awQ07Q08.cacheIdentityHash,
      })
    ),
    bridge: {
      instant: awInstant,
      compiledFoundationalChart: awCompiled,
      bridgeReport: {
        bridgeStatus: 'full_canonical',
        provenanceSource: 'AstroWay V1 Capture (68/72 endpoints)',
        canonicalLayerAUsed: true,
        canonicalEndpointsUsed: ['astroway_capture'],
        upgradedStrengthLocally: true,
        canonicalStrengthStatus: 'verified_local',
        nodeConvention: 'mean',
        ayanamsa: 'Lahiri',
        houseFrameSupport: { wholeSign: true, sripati: true, placidusKp: true },
        missingInputs: [],
        caveats: [],
        datasetReadiness: {
          minimumChartReady: awCompiled.manifest.minimumChartReadiness.ready,
          comprehensiveFoundationalReady: awCompiled.manifest.comprehensiveFoundationalCompleteness.ready,
          completenessRatio: awCompiled.manifest.comprehensiveFoundationalCompleteness.completenessRatio,
        },
      },
    },
    compiledChart: awCompiled,
    layerCInput: awLayerC,
    k01ToK07: awK01ToK07,
    q01: awQ01,
    q02: awQ02,
    q03: awQ03Q04.q03.diagnostic,
    q04: awQ03Q04.q04.diagnostic,
    q05q06: awQ05Q06,
    q07q08: awQ07Q08,
    k08: awBaselineK08K09.k08Deliverability,
    computedAtUtc: '2026-12-15T00:00:00.000Z',
    prunedForProductionLean: false,
  };

  const awEnginePrimary = runChartIntelligenceTemporalStage(awNatalBundle, {
    targetDateIso: targetDatePrimary,
    targetUtcIso: `${targetDatePrimary}T12:00:00.000Z`,
    ianaTimezone: 'Asia/Kolkata',
    productionLean: false,
    laboratoryActive: true,
  });

  const awEngineSecondary = runChartIntelligenceTemporalStage(awNatalBundle, {
    targetDateIso: targetDateSecondary,
    targetUtcIso: `${targetDateSecondary}T12:00:00.000Z`,
    ianaTimezone: 'Asia/Kolkata',
    productionLean: false,
    laboratoryActive: true,
  });

  // Upstream immutability pre-hashes
  const preNatalHash = hashObjectDeterministic(awNatalBundle);
  const preEngineHash = hashObjectDeterministic(awEnginePrimary);

  const heapBeforeNatal = process.memoryUsage().heapUsed;
  const awNatalDigest1 = extractNatalAnalyticalDigest({
    natalBundle: awNatalBundle,
    profileMeta: {
      profileId: awRaw.canonicalInput.profileId,
      profileName: awRaw.canonicalInput.name,
      birthDate: awRaw.canonicalInput.birthDate,
      birthTime: awRaw.canonicalInput.birthTime,
      ianaTimezone: awRaw.canonicalInput.ianaTimezone,
      latitude: awRaw.canonicalInput.latitude,
      longitude: awRaw.canonicalInput.longitude,
      locationLabel: 'Bardhaman, West Bengal, India',
    },
  });
  const heapAfterNatal = process.memoryUsage().heapUsed;
  const awNatalDigest2 = extractNatalAnalyticalDigest({
    natalBundle: awNatalBundle,
    profileMeta: {
      profileId: awRaw.canonicalInput.profileId,
      profileName: awRaw.canonicalInput.name,
      birthDate: awRaw.canonicalInput.birthDate,
      birthTime: awRaw.canonicalInput.birthTime,
      ianaTimezone: awRaw.canonicalInput.ianaTimezone,
      latitude: awRaw.canonicalInput.latitude,
      longitude: awRaw.canonicalInput.longitude,
      locationLabel: 'Bardhaman, West Bengal, India',
    },
  });
  const awNatalFromSecondary = extractNatalAnalyticalDigest({
    natalBundle: awEngineSecondary,
    profileMeta: {
      profileId: awRaw.canonicalInput.profileId,
      profileName: awRaw.canonicalInput.name,
      birthDate: awRaw.canonicalInput.birthDate,
      birthTime: awRaw.canonicalInput.birthTime,
      ianaTimezone: awRaw.canonicalInput.ianaTimezone,
      latitude: awRaw.canonicalInput.latitude,
      longitude: awRaw.canonicalInput.longitude,
      locationLabel: 'Bardhaman, West Bengal, India',
    },
  });

  const heapBeforeTiming = process.memoryUsage().heapUsed;
  const awTimingDigest1 = extractTimingAnalyticalDigest(
    { engineResult: awEnginePrimary },
    { measureCareerBaselineTiming: true }
  );
  const heapAfterTiming = process.memoryUsage().heapUsed;
  const awTimingDigest2 = extractTimingAnalyticalDigest({ engineResult: awEnginePrimary });
  const awTimingDigestSecondary = extractTimingAnalyticalDigest({ engineResult: awEngineSecondary });

  // Upstream immutability post-hashes
  assert(hashObjectDeterministic(awNatalBundle) === preNatalHash, 'Natal extractor mutated upstream natalBundle');
  assert(hashObjectDeterministic(awEnginePrimary) === preEngineHash, 'Timing extractor mutated upstream engineResult');

  // Determinism assertions
  assert(
    hashObjectDeterministic(maskRuntimeFieldsNatal(awNatalDigest1)) ===
      hashObjectDeterministic(maskRuntimeFieldsNatal(awNatalDigest2)),
    'Natal digest extractor is not byte-for-byte deterministic'
  );
  assert(
    hashObjectDeterministic(maskRuntimeFieldsNatal(awNatalDigest1)) ===
      hashObjectDeterministic(maskRuntimeFieldsNatal(awNatalFromSecondary)),
    'Natal digest changed across temporal target dates (natal immutability violated)'
  );
  assert(
    hashObjectDeterministic(maskRuntimeFieldsTiming(awTimingDigest1)) ===
      hashObjectDeterministic(maskRuntimeFieldsTiming(awTimingDigest2)),
    'Timing digest extractor is not byte-for-byte deterministic'
  );
  assert(
    awTimingDigest1.epistemicFoundation.referenceDateIso === targetDatePrimary &&
      awTimingDigestSecondary.epistemicFoundation.referenceDateIso === targetDateSecondary,
    'Timing digest failed to track distinct referenceDateIso values'
  );

  // AstroWay richness checks
  assertCommonNatalInvariants(awNatalDigest1, 'AstroWay Chris 4');
  assertCommonTimingInvariants(awTimingDigest1, 'AstroWay Chris 4');
  assert(awNatalDigest1.epistemicFoundation.identity.birthDate === '1985-12-25', 'AstroWay birthDate mismatch');
  assert(awNatalDigest1.classicalDossier.jaimini.available === true, 'AstroWay Jaimini should be available');
  assert(awNatalDigest1.classicalDossier.kpSystem.available === true, 'AstroWay KP should be available');
  assert(awNatalDigest1.classicalDossier.vargas && awNatalDigest1.classicalDossier.vargas.availableDivisions.length >= 16, 'AstroWay vargas should have >=16 divisions');
  assert(awNatalDigest1.classicalDossier.vimshottariTimeline.available && awNatalDigest1.classicalDossier.vimshottariTimeline.mahadashas.length === 9, 'AstroWay Vimshottari should have 9 Mahadashas');
  assert(awNatalDigest1.natalK10Adjudication.source === 'evaluated_live_on_natal_bundle', 'Natal K10 should execute live');
  assert(awNatalDigest1.extractionMetrics.countsSummary.k10DomainsCovered === 9, 'Natal K10 must cover all 9 domains');
  assert(awTimingDigest1.convergenceAndAdjudicationAll9Domains.coverageMode === 'all_9_domains_evaluated', 'Timing T06-T08 must cover all 9 domains');
  assert(awTimingDigest1.convergenceAndAdjudicationAll9Domains.evaluatedDomainIds.length === 9, 'Timing T06-T08 evaluatedDomainIds must be 9');
  assert(awTimingDigest1.convergenceAndAdjudicationAll9Domains.omittedDomainIds.length === 0, 'Timing T06-T08 omittedDomainIds must be 0');
  for (const pl of ['Sun', 'Moon', 'Mars', 'Mercury', 'Jupiter', 'Venus', 'Saturn'] as const) {
    const row = awNatalDigest1.classicalDossier.planetsAll9.find((r) => r.planet === pl);
    assert(row?.shadbala?.subcomponents && Object.keys(row.shadbala.subcomponents).length > 0, `AstroWay ${pl} should include full Shadbala subcomponents`);
  }
  const awCfgVerdicts = awNatalDigest1.natalK10Adjudication.configurationAndLagnaVerdicts as Array<Record<string, unknown>>;
  for (const qYogaId of ['prop_config:configuration:Yoga_adhi_yoga', 'prop_config:configuration:Yoga_dhana_yoga', 'prop_config:configuration:Yoga_raja_yoga']) {
    const yv = awCfgVerdicts.find((v) => v.propositionId === qYogaId);
    assert(yv && yv.adjudicatedVerdict !== 'unsupported', `AstroWay qualified yoga ${qYogaId} should not be falsely overturned to unsupported`);
  }

  // Project AstroWay all-16 slices for coverage comparison
  const awSlicesMap: Record<string, { epistemic: unknown; data: Record<string, unknown> }> = {};
  for (const key of CHART_INTELLIGENCE_SLICE_KEYS) {
    awSlicesMap[key] = projectChartIntelligenceSlice(awEnginePrimary, key, {
      houseFrame: 'whole_sign',
      laboratoryActive: true,
    });
  }
  const awSliceBytes = Buffer.byteLength(JSON.stringify(awSlicesMap), 'utf8');

  console.log('[2/6] AstroWay Chris 4 full canonical Natal + Timing Digests verified (all 9 domains K10 & T06-T08)');

  // --------------------------------------------------------------------------
  // 2. Dataset B: FreeAstroAPI Chris 4 (raw.meta resolved, unpruned vs productionLean)
  // --------------------------------------------------------------------------
  const chris4Raw = JSON.parse(
    fs.readFileSync(path.resolve(root, 'scripts/fixtures/charts/chris-4-birth-chart_8e64429a.json'), 'utf8')
  );
  const chris4Profile = buildSavedProfileFromChartExport(chris4Raw, 'chris-4-profile');

  const fa4UnprunedNatalBundle = runChartIntelligenceNatalPipeline(chris4Profile, {
    productionLean: false,
    laboratoryActive: true,
  });
  const fa4UnprunedEngine = runChartIntelligenceTemporalStage(fa4UnprunedNatalBundle, {
    targetDateIso: targetDatePrimary,
    targetUtcIso: `${targetDatePrimary}T12:00:00.000Z`,
    productionLean: false,
    laboratoryActive: true,
  });
  const fa4UnprunedNatalDigest = extractNatalAnalyticalDigest({ natalBundle: fa4UnprunedNatalBundle });
  const fa4UnprunedTimingDigest = extractTimingAnalyticalDigest(
    { engineResult: fa4UnprunedEngine },
    { measureCareerBaselineTiming: true }
  );

  const fa4LeanNatalBundle = runChartIntelligenceNatalPipeline(chris4Profile, {
    productionLean: true,
    laboratoryActive: false,
  });
  const fa4LeanEngine = runChartIntelligenceTemporalStage(fa4LeanNatalBundle, {
    targetDateIso: targetDatePrimary,
    targetUtcIso: `${targetDatePrimary}T12:00:00.000Z`,
    productionLean: true,
    laboratoryActive: false,
  });
  const fa4LeanNatalDigest = extractNatalAnalyticalDigest({ natalBundle: fa4LeanNatalBundle });
  const fa4LeanTimingDigest = extractTimingAnalyticalDigest({ engineResult: fa4LeanEngine });

  assertCommonNatalInvariants(fa4UnprunedNatalDigest, 'Chris 4 FA Unpruned');
  assertCommonTimingInvariants(fa4UnprunedTimingDigest, 'Chris 4 FA Unpruned');
  assertCommonNatalInvariants(fa4LeanNatalDigest, 'Chris 4 FA ProductionLean');
  assertCommonTimingInvariants(fa4LeanTimingDigest, 'Chris 4 FA ProductionLean');

  assert(fa4UnprunedNatalDigest.epistemicFoundation.identity.birthDate === '1985-12-25', 'Chris 4 meta birthDate check failed');
  assert(fa4UnprunedTimingDigest.convergenceAndAdjudicationAll9Domains.evaluatedDomainIds.length === 9, 'Chris 4 unpruned T06-T08 should cover 9 domains');
  assert(fa4LeanTimingDigest.convergenceAndAdjudicationAll9Domains.evaluatedDomainIds.length === 9, 'Chris 4 productionLean T06-T08 should cover 9 domains');

  // Compare projected slices for Chris 4 too
  const fa4Slices: Record<string, { epistemic: unknown; data: Record<string, unknown> }> = {};
  for (const key of CHART_INTELLIGENCE_SLICE_KEYS) {
    fa4Slices[key] = projectChartIntelligenceSlice(fa4UnprunedEngine, key, {
      houseFrame: 'whole_sign',
      laboratoryActive: true,
    });
  }
  const fa4SliceModeBNatal = extractNatalAnalyticalDigest({
    persistedSlicesExport: {
      metadata: {
        profileId: chris4Profile.id,
        profileName: chris4Profile.name,
        birthDate: chris4Profile.birth_date,
        birthTime: chris4Profile.birth_time,
        targetDateIso: targetDatePrimary,
        bridgeStatus: fa4UnprunedEngine.bridge.bridgeReport.bridgeStatus,
        ayanamsa: fa4UnprunedEngine.bridge.bridgeReport.ayanamsa,
        nodeConvention: fa4UnprunedEngine.bridge.bridgeReport.nodeConvention,
      },
      slices: fa4Slices,
    },
  });
  assertCommonNatalInvariants(fa4SliceModeBNatal, 'Chris 4 FA Mode B Slices');

  console.log('[3/6] FreeAstroAPI Chris 4 verified under unpruned (productionLean:false), lean (productionLean:true), and Mode B slice fallback');

  // --------------------------------------------------------------------------
  // 3. Dataset C: FreeAstroAPI Chris 3 & Chris New
  // --------------------------------------------------------------------------
  const chris3Raw = JSON.parse(
    fs.readFileSync(path.resolve(root, 'scripts/fixtures/charts/chris-3-birth-chart_0f73e755.json'), 'utf8')
  );
  const chrisNewRaw = JSON.parse(
    fs.readFileSync(path.resolve(root, 'scripts/fixtures/charts/chris-new-birth-chart_c00320ea.json'), 'utf8')
  );
  const chris3Profile = buildSavedProfileFromChartExport(chris3Raw, 'chris-3-profile');
  const chrisNewProfile = buildSavedProfileFromChartExport(chrisNewRaw, 'chris-new-profile');

  const c3NatalBundle = runChartIntelligenceNatalPipeline(chris3Profile, {
    productionLean: false,
    laboratoryActive: true,
  });
  const c3Engine = runChartIntelligenceTemporalStage(c3NatalBundle, {
    targetDateIso: targetDatePrimary,
    productionLean: false,
    laboratoryActive: true,
  });
  const c3NatalDigest = extractNatalAnalyticalDigest({ natalBundle: c3NatalBundle });
  const c3TimingDigest = extractTimingAnalyticalDigest({ engineResult: c3Engine });
  assertCommonNatalInvariants(c3NatalDigest, 'Chris 3 FA');
  assertCommonTimingInvariants(c3TimingDigest, 'Chris 3 FA');

  const cNewNatalBundle = runChartIntelligenceNatalPipeline(chrisNewProfile, {
    productionLean: false,
    laboratoryActive: true,
  });
  const cNewEngine = runChartIntelligenceTemporalStage(cNewNatalBundle, {
    targetDateIso: targetDatePrimary,
    productionLean: false,
    laboratoryActive: true,
  });
  const cNewNatalDigest = extractNatalAnalyticalDigest({ natalBundle: cNewNatalBundle });
  const cNewTimingDigest = extractTimingAnalyticalDigest({ engineResult: cNewEngine });
  assertCommonNatalInvariants(cNewNatalDigest, 'Chris New FA');
  assertCommonTimingInvariants(cNewTimingDigest, 'Chris New FA');

  console.log('[4/6] FreeAstroAPI Chris 3 & Chris New Natal + Timing Digests verified');

  // --------------------------------------------------------------------------
  // 4. Dataset D: uncondensed_cl.json (Mode B Persisted 16-Slice Export Fallback)
  // --------------------------------------------------------------------------
  const uncondensedBundle = JSON.parse(
    fs.readFileSync(path.resolve(root, 'uncondensed_cl.json'), 'utf8')
  ) as PersistedSliceBundleInput;

  const modeBNatalDigest = extractNatalAnalyticalDigest({
    persistedSlicesExport: uncondensedBundle,
  });
  const modeBTimingDigest = extractTimingAnalyticalDigest({
    persistedSlicesExport: uncondensedBundle,
  });

  assertCommonNatalInvariants(modeBNatalDigest, 'uncondensed_cl.json Mode B');
  assertCommonTimingInvariants(modeBTimingDigest, 'uncondensed_cl.json Mode B');
  assert(modeBNatalDigest.epistemicFoundation.provenance.evidenceOrigin === 'persisted_slice_projection', 'Mode B natal origin mismatch');
  assert(modeBNatalDigest.natalK10Adjudication.source === 'unavailable', 'Mode B natal K10 should honestly report unavailable');
  assert(modeBNatalDigest.epistemicFoundation.omissionsAndLimitations.structuredOmissions.length > 0, 'Mode B natal must disclose structured omissions');
  assert(modeBTimingDigest.epistemicFoundation.evidenceOrigin === 'persisted_slice_projection', 'Mode B timing origin mismatch');
  assert(modeBTimingDigest.convergenceAndAdjudicationAll9Domains.coverageMode === 'persisted_slice_single_domain_only', 'Mode B timing should report persisted_slice_single_domain_only');
  assert(modeBTimingDigest.convergenceAndAdjudicationAll9Domains.evaluatedDomainIds.length === 1 && modeBTimingDigest.convergenceAndAdjudicationAll9Domains.evaluatedDomainIds[0] === 'career', 'Mode B timing should only have career evaluated');
  assert(modeBTimingDigest.convergenceAndAdjudicationAll9Domains.omittedDomainIds.length === 8, 'Mode B timing should disclose 8 omitted T06-T08 domains');
  const modeBClocks = modeBTimingDigest.chronologicalIntelligence.clockRegistry as Array<Record<string, unknown>>;
  const altClock = modeBClocks.find((c) => c.clockId === 'alternative_dasha');
  assert(altClock && altClock.active === false && typeof altClock.label === 'string', 'Mode B clockRegistry must reflect available:false as active:false with methodologyName');

  console.log('[5/6] uncondensed_cl.json (Mode B persisted 16-slice fallback) verified with honest omission disclosure');

  // --------------------------------------------------------------------------
  // 5. Coverage Comparison & Computational Overhead Metrics
  // --------------------------------------------------------------------------
  const awNatalJsonCompact = JSON.stringify(awNatalDigest1);
  const awNatalJsonPretty = JSON.stringify(awNatalDigest1, null, 2);
  const awTimingJsonCompact = JSON.stringify(awTimingDigest1);
  const awTimingJsonPretty = JSON.stringify(awTimingDigest1, null, 2);

  const fa4NatalJsonCompact = JSON.stringify(fa4UnprunedNatalDigest);
  const fa4TimingJsonCompact = JSON.stringify(fa4UnprunedTimingDigest);
  const uncondensedBytes = Buffer.byteLength(JSON.stringify(uncondensedBundle), 'utf8');
  const modeBNatalBytes = Buffer.byteLength(JSON.stringify(modeBNatalDigest), 'utf8');
  const modeBTimingBytes = Buffer.byteLength(JSON.stringify(modeBTimingDigest), 'utf8');

  const fa4LeanNatalJsonCompact = JSON.stringify(fa4LeanNatalDigest);
  const fa4LeanNatalJsonPretty = JSON.stringify(fa4LeanNatalDigest, null, 2);
  const fa4LeanTimingJsonCompact = JSON.stringify(fa4LeanTimingDigest);
  const fa4LeanTimingJsonPretty = JSON.stringify(fa4LeanTimingDigest, null, 2);

  const benchmarkSummary = {
    astroWayChris4: {
      natalDigestCompactBytes: Buffer.byteLength(awNatalJsonCompact, 'utf8'),
      natalDigestPrettyBytes: Buffer.byteLength(awNatalJsonPretty, 'utf8'),
      timingDigestCompactBytes: Buffer.byteLength(awTimingJsonCompact, 'utf8'),
      timingDigestPrettyBytes: Buffer.byteLength(awTimingJsonPretty, 'utf8'),
      projected16SlicesCompactBytes: awSliceBytes,
      natalExtractionTimeMs: awNatalDigest1.extractionMetrics.executionTimeMs,
      natalK10AdjudicationTimeMs: awNatalDigest1.extractionMetrics.k10AdjudicationTimeMs,
      timingExtractionTimeMs: awTimingDigest1.extractionMetrics.executionTimeMs,
      t06ToT08All9DomainsTimeMs: awTimingDigest1.extractionMetrics.t06ToT08All9DomainsTimeMs,
      t06ToT08SingleDomainCareerTimeMs: awTimingDigest1.extractionMetrics.t06ToT08SingleDomainCareerTimeMs,
      heapDeltaNatalMB: Number(((heapAfterNatal - heapBeforeNatal) / (1024 * 1024)).toFixed(2)),
      heapDeltaTimingMB: Number(((heapAfterTiming - heapBeforeTiming) / (1024 * 1024)).toFixed(2)),
      countsNatal: awNatalDigest1.extractionMetrics.countsSummary,
      countsTiming: awTimingDigest1.extractionMetrics.countsSummary,
      k10DomainVerdictsSummary: K08_DOMAIN_IDS.map((dom) => {
        const dv = awNatalDigest1.natalK10Adjudication.domainVerdictsAll9[dom] as Record<string, unknown>;
        return {
          domain: dom,
          targetHouses: dv.targetHouses,
          targetSubjects: dv.targetSubjects,
          independentUnits: dv.independentUnits,
          highestSupportingAuthority: dv.highestSupportingAuthority,
          robustCoreBucket: dv.robustCoreBucket,
          dependabilityCeiling: dv.dependabilityCeiling,
          challengesCount: Array.isArray(dv.counterAnalysisChallenges) ? dv.counterAnalysisChallenges.length : 0,
        };
      }),
    },
    freeAstroChris4ProductionLean: {
      natalDigestCompactBytes: Buffer.byteLength(fa4LeanNatalJsonCompact, 'utf8'),
      natalDigestPrettyBytes: Buffer.byteLength(fa4LeanNatalJsonPretty, 'utf8'),
      timingDigestCompactBytes: Buffer.byteLength(fa4LeanTimingJsonCompact, 'utf8'),
      timingDigestPrettyBytes: Buffer.byteLength(fa4LeanTimingJsonPretty, 'utf8'),
      natalExtractionTimeMs: fa4LeanNatalDigest.extractionMetrics.executionTimeMs,
      natalK10AdjudicationTimeMs: fa4LeanNatalDigest.extractionMetrics.k10AdjudicationTimeMs,
      timingExtractionTimeMs: fa4LeanTimingDigest.extractionMetrics.executionTimeMs,
      t06ToT08All9DomainsTimeMs: fa4LeanTimingDigest.extractionMetrics.t06ToT08All9DomainsTimeMs,
      k10DomainVerdictsSummary: K08_DOMAIN_IDS.map((dom) => {
        const dv = fa4LeanNatalDigest.natalK10Adjudication.domainVerdictsAll9[dom] as Record<string, unknown>;
        return {
          domain: dom,
          targetHouses: dv.targetHouses,
          targetSubjects: dv.targetSubjects,
          independentUnits: dv.independentUnits,
          highestSupportingAuthority: dv.highestSupportingAuthority,
          robustCoreBucket: dv.robustCoreBucket,
          dependabilityCeiling: dv.dependabilityCeiling,
        };
      }),
    },
    freeAstroChris4Unpruned: {
      natalDigestCompactBytes: Buffer.byteLength(fa4NatalJsonCompact, 'utf8'),
      timingDigestCompactBytes: Buffer.byteLength(fa4TimingJsonCompact, 'utf8'),
      projected16SlicesCompactBytes: Buffer.byteLength(JSON.stringify(fa4Slices), 'utf8'),
      natalExtractionTimeMs: fa4UnprunedNatalDigest.extractionMetrics.executionTimeMs,
      natalK10AdjudicationTimeMs: fa4UnprunedNatalDigest.extractionMetrics.k10AdjudicationTimeMs,
      timingExtractionTimeMs: fa4UnprunedTimingDigest.extractionMetrics.executionTimeMs,
      t06ToT08All9DomainsTimeMs: fa4UnprunedTimingDigest.extractionMetrics.t06ToT08All9DomainsTimeMs,
      t06ToT08SingleDomainCareerTimeMs: fa4UnprunedTimingDigest.extractionMetrics.t06ToT08SingleDomainCareerTimeMs,
      countsNatal: fa4UnprunedNatalDigest.extractionMetrics.countsSummary,
      countsTiming: fa4UnprunedTimingDigest.extractionMetrics.countsSummary,
    },
    freeAstroChris4LeanVsUnprunedDelta: {
      unprunedK08Pathways: fa4UnprunedNatalDigest.extractionMetrics.countsSummary.k08PathwaysCount,
      leanK08Pathways: fa4LeanNatalDigest.extractionMetrics.countsSummary.k08PathwaysCount,
      unprunedK10Propositions: fa4UnprunedNatalDigest.extractionMetrics.countsSummary.k10PropositionsAdjudicated,
      leanK10Propositions: fa4LeanNatalDigest.extractionMetrics.countsSummary.k10PropositionsAdjudicated,
      unprunedNigEdgeCount: (fa4UnprunedNatalDigest.structuralAndRelational.grahaDrishtiAndConjunctions.nigSummary as { edgeCount: number | null }).edgeCount,
      leanNigEdgeCount: (fa4LeanNatalDigest.structuralAndRelational.grahaDrishtiAndConjunctions.nigSummary as { edgeCount: number | null }).edgeCount,
    },
    uncondensedClModeB: {
      sourceSlicesBytes: uncondensedBytes,
      natalDigestCompactBytes: modeBNatalBytes,
      timingDigestCompactBytes: modeBTimingBytes,
      natalOmissionsCount: modeBNatalDigest.epistemicFoundation.omissionsAndLimitations.structuredOmissions.length,
      timingOmissionsCount: modeBTimingDigest.epistemicFoundation.omissionsAndLimitations.structuredOmissions.length,
      countsNatal: modeBNatalDigest.extractionMetrics.countsSummary,
      countsTiming: modeBTimingDigest.extractionMetrics.countsSummary,
    },
  };

  if (process.env.WRITE_DIGEST_ARTIFACTS === '1') {
    const outDir = '/tmp/analytical-digest-verify';
    fs.mkdirSync(outDir, { recursive: true });
    fs.writeFileSync(path.join(outDir, 'natal_digest_astroway_chris4.json'), awNatalJsonPretty, 'utf8');
    fs.writeFileSync(path.join(outDir, 'timing_digest_astroway_chris4.json'), awTimingJsonPretty, 'utf8');
    fs.writeFileSync(path.join(outDir, 'natal_digest_freeastroapi_chris4.json'), fa4LeanNatalJsonPretty, 'utf8');
    fs.writeFileSync(path.join(outDir, 'timing_digest_freeastroapi_chris4.json'), fa4LeanTimingJsonPretty, 'utf8');
    fs.writeFileSync(
      path.join(outDir, 'benchmark_and_coverage.json'),
      JSON.stringify(benchmarkSummary, null, 2),
      'utf8'
    );
    console.log(`[Artifacts written to ${outDir}]`);
  }

  console.log('[6/6] Verification benchmark summary:');
  console.log(JSON.stringify(benchmarkSummary, null, 2));
  console.log(`ALL ANALYTICAL DIGEST VERIFICATION CHECKS PASSED in ${Date.now() - suiteStart}ms`);
}

run().catch((err) => {
  console.error(err);
  process.exit(1);
});
