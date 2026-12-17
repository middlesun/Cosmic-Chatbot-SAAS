/**
 * Offline Acceptance Verification Suite — Working Notes Generator Phase 1
 *
 * Verifies:
 *  1. Zero `node:*` built-in imports in `lib/workingNotesTypes.ts` & `server/services/workingNotes/`
 *  2. SQL migration `043_working_notes_generator.sql` schema & strict RLS locks
 *  3. Exact runtime parity between `DIGEST_SOURCE_CATALOG` and live `NatalAnalyticalDigest` /
 *     `TimingAnalyticalDigest` extracted from `scripts/fixtures/astroway-chris4-sanitized.json`
 *  4. Hierarchical selection, sub-module token savings, parent+child deduplication,
 *     upward collapse, order-independent canonical hashing, `scope_classification` derivation,
 *     `mandatoryEpistemicHeader` injection, and upstream immutability.
 *
 * ZERO live DB calls, ZERO OpenRouter/LLM calls, ZERO deployments.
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
} from '../server/services/analyticalKernel';
import { sha256Hex } from '../server/services/analyticalKernel/lineage';
import {
  CHART_INTELLIGENCE_BUNDLE_VERSION,
  extractNatalAnalyticalDigest,
  extractTimingAnalyticalDigest,
  runChartIntelligenceTemporalStage,
  type ChartIntelligenceNatalBundle,
} from '../server/services/chartIntelligence';
import {
  compileV2FoundationalChart,
  prepareLayerCAnalyticalInput,
  resolveCanonicalBirthInstant,
} from '../server/services/v2Engine';
import {
  DIGEST_SOURCE_CATALOG,
  deriveScopeClassification,
  normalizeSourceSpec,
} from '../lib/workingNotesTypes';
import { assembleDigestSourcePayload } from '../server/services/workingNotes/sourceSlicer';

function assert(cond: unknown, msg: string): asserts cond {
  if (!cond) {
    throw new Error(`PHASE 1 VERIFICATION FAILED: ${msg}`);
  }
}

function scanFilesForNodeBuiltins(pathsToCheck: string[]): string[] {
  const violations: string[] = [];
  for (const target of pathsToCheck) {
    const stat = fs.statSync(target);
    if (stat.isDirectory()) {
      for (const entry of fs.readdirSync(target, { withFileTypes: true })) {
        violations.push(...scanFilesForNodeBuiltins([path.join(target, entry.name)]));
      }
    } else if (target.endsWith('.ts') || target.endsWith('.tsx')) {
      const content = fs.readFileSync(target, 'utf8');
      if (/\bfrom\s+['"]node:/.test(content) || /\brequire\(['"]node:/.test(content)) {
        violations.push(target);
      }
    }
  }
  return violations;
}

function hashDeterministic(val: unknown): string {
  return crypto.createHash('sha256').update(JSON.stringify(val)).digest('hex');
}

async function run() {
  const startedAt = Date.now();
  const root = process.cwd();

  // 1. Web-purity check (0 node:* imports)
  const webPureTargets = [
    path.resolve(root, 'lib/workingNotesTypes.ts'),
    path.resolve(root, 'server/services/workingNotes'),
  ];
  const nodeViolations = scanFilesForNodeBuiltins(webPureTargets);
  assert(
    nodeViolations.length === 0,
    `Found forbidden node:* imports: ${nodeViolations.join(', ')}`
  );
  console.log('[1/6] Web-purity check passed (0 node:* imports).');

  // 2. Migration 043 static sanity check
  const sqlPath = path.resolve(root, 'supabase/migrations/043_working_notes_generator.sql');
  assert(fs.existsSync(sqlPath), 'Missing supabase/migrations/043_working_notes_generator.sql');
  const sql = fs.readFileSync(sqlPath, 'utf8');
  assert(sql.includes('CREATE TABLE IF NOT EXISTS public.analytical_lenses'), 'Missing analytical_lenses DDL');
  assert(sql.includes('CREATE TABLE IF NOT EXISTS public.working_note_generation_runs'), 'Missing working_note_generation_runs DDL');
  assert(sql.includes('ENABLE ROW LEVEL SECURITY'), 'Missing RLS enablement');
  assert(sql.includes('REVOKE ALL ON TABLE public.analytical_lenses FROM PUBLIC, anon, authenticated'), 'Missing strict revoke on analytical_lenses');
  assert(sql.includes('REVOKE ALL ON TABLE public.working_note_generation_runs FROM PUBLIC, anon, authenticated'), 'Missing strict revoke on working_note_generation_runs');
  assert(!sql.includes('CREATE TABLE IF NOT EXISTS public.profile_working_notes'), 'profile_working_notes must remain deferred from Phase 1');
  console.log('[2/6] Migration 043 structural & security guards verified.');

  // 3. Build real Natal & Timing Digests from AstroWay Chris 4
  const awRaw = JSON.parse(
    fs.readFileSync(path.resolve(root, 'scripts/fixtures/astroway-chris4-sanitized.json'), 'utf8')
  );
  const targetDate = '2026-12-15';
  const awInstant = resolveCanonicalBirthInstant(awRaw.canonicalInput);
  const awCompiled = compileV2FoundationalChart({
    instant: awInstant,
    astroWayRaw: awRaw.layerA,
    options: {
      targetDateIso: targetDate,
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
  const awK08K09 = evaluateDev07K08K09Pipeline({
    k01ToK07Bundle: awK01ToK07,
    q07q08Output: awQ07Q08,
    options: {
      referenceDateIso: targetDate,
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
        k08: awK08K09.natalCacheIdentityHash,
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
    k08: awK08K09.k08Deliverability,
    computedAtUtc: '2026-12-15T00:00:00.000Z',
    prunedForProductionLean: false,
  };

  const awEngine = runChartIntelligenceTemporalStage(awNatalBundle, {
    targetDateIso: targetDate,
    targetUtcIso: `${targetDate}T12:00:00.000Z`,
    ianaTimezone: 'Asia/Kolkata',
    productionLean: false,
    laboratoryActive: true,
  });

  const natalDigest = extractNatalAnalyticalDigest({
    natalBundle: awNatalBundle,
    profileMeta: {
      profileId: awRaw.canonicalInput.profileId,
      profileName: awRaw.canonicalInput.name,
      birthDate: awRaw.canonicalInput.birthDate,
      birthTime: awRaw.canonicalInput.birthTime,
      ianaTimezone: awRaw.canonicalInput.ianaTimezone,
    },
  });

  const timingDigest = extractTimingAnalyticalDigest({
    engineResult: awEngine,
    profileMeta: {
      profileId: awRaw.canonicalInput.profileId,
      profileName: awRaw.canonicalInput.name,
    },
  });

  const preNatalDigestHash = hashDeterministic(natalDigest);
  const preTimingDigestHash = hashDeterministic(timingDigest);

  // 4. Verify Catalog Parity against live extracted Digest objects
  const natalCatalog = DIGEST_SOURCE_CATALOG.find((g) => g.digestKind === 'natal')!;
  const timingCatalog = DIGEST_SOURCE_CATALOG.find((g) => g.digestKind === 'timing')!;
  assert(natalCatalog.blocks.length === 8, `Expected 8 natal blocks, got ${natalCatalog.blocks.length}`);
  assert(timingCatalog.blocks.length === 7, `Expected 7 timing blocks, got ${timingCatalog.blocks.length}`);

  for (const block of natalCatalog.blocks) {
    const blockVal = (natalDigest as unknown as Record<string, unknown>)[block.key];
    assert(blockVal && typeof blockVal === 'object', `Missing natal block "${block.key}" in runtime digest`);
    const rec = blockVal as Record<string, unknown>;
    for (const sub of block.subModules) {
      assert(sub.key in rec, `Missing natal sub-module "${block.key}.${sub.key}" in runtime digest`);
    }
  }
  for (const block of timingCatalog.blocks) {
    const blockVal = (timingDigest as unknown as Record<string, unknown>)[block.key];
    assert(blockVal && typeof blockVal === 'object', `Missing timing block "${block.key}" in runtime digest`);
    const rec = blockVal as Record<string, unknown>;
    for (const sub of block.subModules) {
      assert(sub.key in rec, `Missing timing sub-module "${block.key}.${sub.key}" in runtime digest`);
    }
  }
  console.log('[3/6] Hierarchical Digest Source Catalog verified against live AstroWay Chris 4 Natal (8 blocks) & Timing (7 blocks) schemas.');

  // 5. Verify normalization, deduplication, upward collapse & scope derivation
  const dedupParentChild = normalizeSourceSpec({
    selectedPaths: [
      'natal.classicalDossier.planetsAll9',
      'natal',
      'natal.natalK10Adjudication',
      'bogus.invalid.path',
    ],
  });
  assert(
    JSON.stringify(dedupParentChild.spec.selectedPaths) === JSON.stringify(['natal']),
    `Parent 'natal' must supersede children; got ${JSON.stringify(dedupParentChild.spec.selectedPaths)}`
  );
  assert(
    dedupParentChild.invalidPaths.length === 1 && dedupParentChild.invalidPaths[0] === 'bogus.invalid.path',
    'Expected invalid path capture'
  );

  const upwardCollapseBlock = normalizeSourceSpec({
    selectedPaths: [
      'natal.planetaryIntelligence.summaryNotes',
      'natal.planetaryIntelligence.byPlanet',
    ],
  });
  assert(
    JSON.stringify(upwardCollapseBlock.spec.selectedPaths) === JSON.stringify(['natal.planetaryIntelligence']),
    `All sub-modules selected should collapse to block path; got ${JSON.stringify(upwardCollapseBlock.spec.selectedPaths)}`
  );

  assert(
    deriveScopeClassification({ selectedPaths: ['natal.classicalDossier.planetsAll9'] }) === 'natal_only',
    'Expected natal_only scope classification'
  );
  assert(
    deriveScopeClassification({
      selectedPaths: ['natal.natalK10Adjudication', 'timing.chronologicalIntelligence.activeIntervals'],
    }) === 'timing_dependent',
    'Expected timing_dependent scope classification'
  );
  console.log('[4/6] Deduplication, upward collapse, invalid path handling & scope derivation verified.');

  // 6. Verify slicing, token reduction, mandatory epistemic header, order-independence & immutability
  const wholeNatal = assembleDigestSourcePayload({
    natalDigest,
    timingDigest: null,
    sourceSpec: { selectedPaths: ['natal'] },
  });
  const granularNatal = assembleDigestSourcePayload({
    natalDigest,
    timingDigest: null,
    sourceSpec: {
      selectedPaths: [
        'natal.classicalDossier.planetsAll9',
        'natal.classicalDossier.vargas',
      ],
    },
  });
  const granularNatalReordered = assembleDigestSourcePayload({
    natalDigest,
    timingDigest: null,
    sourceSpec: {
      selectedPaths: [
        'natal.classicalDossier.vargas',
        'natal.classicalDossier.planetsAll9',
      ],
    },
  });

  assert(
    granularNatal.assembledSourceBytes < wholeNatal.assembledSourceBytes * 0.35,
    `Expected granular slice (${granularNatal.assembledSourceBytes} B) to be much smaller than whole natal (${wholeNatal.assembledSourceBytes} B)`
  );
  assert(
    granularNatal.sourceSpecHash === granularNatalReordered.sourceSpecHash &&
      granularNatal.assembledSourceHash === granularNatalReordered.assembledSourceHash,
    'Canonical assembly hash must be independent of selection order'
  );
  assert(granularNatal.ignoredInvalidPaths.length === 0, 'Expected 0 invalid paths');
  assert(granularNatal.missingRequestedPaths.length === 0, 'Expected 0 missing paths');

  // Mandatory epistemic header must be present & accurate even when epistemicFoundation was NOT selected
  const parsedGranular = JSON.parse(granularNatal.compactJson) as Record<string, unknown>;
  assert(!('epistemicFoundation' in ((parsedGranular.natal as Record<string, unknown>) ?? {})), 'epistemicFoundation block should not be present when unselected');
  const hdr = granularNatal.mandatoryEpistemicHeader;
  assert(hdr.epistemicLocks.compositeAuthorized === false, 'compositeAuthorized lock must be false');
  assert(hdr.epistemicLocks.canonicalEventProbability === null, 'canonicalEventProbability lock must be null');
  assert(hdr.epistemicLocks.empiricalStatus === 'not_validated', 'empiricalStatus must be not_validated');
  assert(hdr.epistemicLocks.rahuKetuShadbalaBavStrictlyNull === true, 'rahuKetuShadbalaBavStrictlyNull must be true');
  assert(hdr.epistemicLocks.nonSubtractionEnforced === true, 'nonSubtractionEnforced must be true');
  assert(hdr.epistemicLocks.scalarPdaProductBlocked === true, 'scalarPdaProductBlocked must be true');
  assert(hdr.provenance.natalEvidenceOrigin === 'full_canonical', `Expected full_canonical, got ${String(hdr.provenance.natalEvidenceOrigin)}`);
  assert(typeof hdr.identity.profileName === 'string' && hdr.identity.profileName.includes('Chris 4'), `Expected profileName containing Chris 4, got ${String(hdr.identity.profileName)}`);

  // Compact JSON only (no indentation formatting)
  assert(!granularNatal.compactJson.includes('\n  '), 'Compact JSON must not contain pretty-print indentation');

  // Combined cross-digest test + missing timing test
  const combinedSlice = assembleDigestSourcePayload({
    natalDigest,
    timingDigest,
    sourceSpec: {
      selectedPaths: [
        'natal.natalK10Adjudication.domainVerdictsAll9',
        'timing.chronologicalIntelligence.activeIntervals',
        'timing.convergenceAndAdjudicationAll9Domains.crossDomainSummaryTable',
      ],
    },
  });
  assert(combinedSlice.scopeClassification === 'timing_dependent', 'Combined selection must be timing_dependent');
  assert(combinedSlice.mandatoryEpistemicHeader.temporalTarget?.referenceDateIso === targetDate, 'Expected target date in header');
  const parsedCombined = JSON.parse(combinedSlice.compactJson) as Record<string, any>;
  assert(Array.isArray(parsedCombined.timing?.chronologicalIntelligence?.activeIntervals), 'Expected timing activeIntervals in combined slice');
  assert(Array.isArray(parsedCombined.timing?.convergenceAndAdjudicationAll9Domains?.crossDomainSummaryTable), 'Expected crossDomainSummaryTable in combined slice');
  assert(!('byDomain' in (parsedCombined.timing?.convergenceAndAdjudicationAll9Domains ?? {})), 'Unselected sub-module byDomain must be omitted');

  const missingTiming = assembleDigestSourcePayload({
    natalDigest,
    timingDigest: null,
    sourceSpec: { selectedPaths: ['timing.chronologicalIntelligence.activeIntervals'] },
  });
  assert(
    missingTiming.missingRequestedPaths.includes('timing.chronologicalIntelligence.activeIntervals'),
    'Missing timing digest must be recorded in missingRequestedPaths'
  );

  // Upstream immutability check
  assert(hashDeterministic(natalDigest) === preNatalDigestHash, 'NatalAnalyticalDigest was mutated!');
  assert(hashDeterministic(timingDigest) === preTimingDigestHash, 'TimingAnalyticalDigest was mutated!');

  console.log(
    `[5/6] Granular slicing & token budget verified: wholeNatal=${wholeNatal.assembledSourceBytes} B (~${wholeNatal.estimatedInputTokens} tokens) vs planets+vargas=${granularNatal.assembledSourceBytes} B (~${granularNatal.estimatedInputTokens} tokens), combined=${combinedSlice.assembledSourceBytes} B (~${combinedSlice.estimatedInputTokens} tokens).`
  );
  console.log(`[6/6] ALL Phase 1 checks passed in ${Date.now() - startedAt} ms.`);
}

run().catch((err) => {
  console.error(err);
  process.exit(1);
});
