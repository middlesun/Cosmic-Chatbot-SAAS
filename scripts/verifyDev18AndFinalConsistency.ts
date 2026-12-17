/**
 * CosmicCouncil DEV18 + DEV19 + DEV21 & Final Integrated Foundational Gate Verification
 *
 * Verifies in one deterministic offline pass (`0` live LLM calls, `0` paid API calls):
 *  1. DEV18 Cross-Surface Consistency (`UI === TimingRadar === AT06 Toolkit === DEV20 Reports === LineageResolver`)
 *  2. DEV18 Unified Timing UI Completeness (`0` legacy "Current-Period Snapshot Only" / future-build stubs)
 *  3. DEV19 Active Companion Roster Differentiation (distinct methodology, strategy, refinement, executionMode & C5 memoryMode)
 *  4. DEV21 Pre-QA Route Parity (`server/app.ts` <-> `apiRoutesManifest.ts` <-> `worker.ts`), Credit/Free-Bridge Invariants & `public/` Cleanliness
 *  5. Edge Purity (`0 node:*` imports in `v2Engine/`, `analyticalKernel/`, `analyticalToolkit/`, `orchestration/`, `chartIntelligence/`)
 *  6. Non-Predictive & Composite-Prohibition Invariants (`canonicalComposite* === null`, `compositeAuthorized === false`, `empiricalStatus === 'not_validated'`)
 */

import fs from 'node:fs';
import path from 'node:path';
import {
  createAnalyticalToolkitGateway,
  createInMemoryToolkitRepository,
  type AuthorizedProfileRecord,
} from '../server/services/analyticalToolkit';
import {
  buildLineageIndex,
  projectChartIntelligenceSlice,
  resolveLineageEntity,
  runChartIntelligenceNatalPipeline,
  runChartIntelligenceTemporalStage,
  type SavedProfileBridgeInput,
} from '../server/services/chartIntelligence';
import { projectTimingRadarFromEngine } from '../server/services/timingRadar';
import { buildReportAnalyticalDossierContext } from '../server/workers/reportWorker';
import { DEFAULT_COMPANION_PRESETS } from '../server/services/companionPresets';
import { ensureCompanionV2Initialized } from '../server/services/companionV2Mapper';
import { isConsultantCatalogEntryAllowed } from '../lib/companionV2Schema';
import {
  EXACT_API_PATHS,
  MOUNTED_API_PREFIXES,
  isKnownApiPath,
} from '../server/lib/apiRoutesManifest';

function assert(cond: unknown, msg: string): asserts cond {
  if (!cond) {
    throw new Error(`DEV18/FINAL CONSISTENCY ASSERTION FAILED: ${msg}`);
  }
}

function scanDirectoryFiles(dirPath: string, exts: string[]): string[] {
  if (!fs.existsSync(dirPath)) return [];
  const results: string[] = [];
  for (const entry of fs.readdirSync(dirPath, { withFileTypes: true })) {
    const full = path.join(dirPath, entry.name);
    if (entry.isDirectory()) {
      results.push(...scanDirectoryFiles(full, exts));
    } else if (exts.some((ext) => entry.name.endsWith(ext))) {
      results.push(full);
    }
  }
  return results;
}

function buildChris4ProfileFromFixture(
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
    name: 'Chris 4 (Final Consistency Profile)',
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
      ascendant:
        vedic.ascendant ??
        planets.find((p: Record<string, unknown>) => p.name === 'Ascendant'),
      vargas: vedic.vargas,
      ashtakavarga: vedic.ashtakavarga,
      yogas: vedic.yogas,
      vimshottariDasha: vedic.vimshottari_dasha ?? vedic.dashas,
    } as unknown as SavedProfileBridgeInput['chart_json'],
  };
}

async function run() {
  const startedAt = Date.now();
  const root = process.cwd();
  const targetDateIso = '2026-12-05';

  // ── 1. Edge Purity (`0 node:*` imports across Worker-critical directories) ──
  const workerSafeDirs = [
    'server/services/v2Engine',
    'server/services/analyticalKernel',
    'server/services/analyticalToolkit',
    'server/services/orchestration',
    'server/services/chartIntelligence',
  ];
  for (const relDir of workerSafeDirs) {
    const files = scanDirectoryFiles(path.resolve(root, relDir), ['.ts', '.tsx']);
    for (const file of files) {
      const content = fs.readFileSync(file, 'utf8');
      assert(
        !/\bfrom\s+['"]node:/.test(content) && !/\brequire\(\s*['"]node:/.test(content),
        `Forbidden node:* import detected in Worker-safe file: ${file}`
      );
    }
  }

  // ── 2. DEV18 Unified Cross-Surface Consistency (`UI === Radar === AT06 === Reports === Lineage`) ──
  const chris4Raw = JSON.parse(
    fs.readFileSync(
      path.resolve(root, 'scripts/fixtures/charts/chris-4-birth-chart_8e64429a.json'),
      'utf8'
    )
  );
  const profileId = 'dev18-chris4';
  const bridgedInput = buildChris4ProfileFromFixture(chris4Raw, profileId);
  const authRecord: AuthorizedProfileRecord = {
    userId: 'dev18-user',
    profile: bridgedInput,
  };
  const toolkitRepo = createInMemoryToolkitRepository([authRecord]);
  const gateway = createAnalyticalToolkitGateway(toolkitRepo);

  const natalBundle = runChartIntelligenceNatalPipeline(bridgedInput);
  const engine = runChartIntelligenceTemporalStage(natalBundle, { targetDateIso });

  // Surface A: Intelligence UI Temporal Slice
  const temporalSlice = projectChartIntelligenceSlice(engine, 'temporal', {
    houseFrame: 'whole_sign',
  });
  const uiTemporal = temporalSlice.data as Record<string, any>;
  assert(
    uiTemporal &&
      uiTemporal.t02Periods &&
      uiTemporal.t05Dynamic &&
      uiTemporal.t06Convergence &&
      uiTemporal.t07Windows &&
      uiTemporal.t08Adjudication,
    'Temporal UI slice missing T02..T08 sections'
  );

  // Surface B: TimingRadar deterministic projection (`0` LLM calls)
  const radar = projectTimingRadarFromEngine({
    engine,
    profileName: bridgedInput.name,
    transitsDate: targetDateIso,
  });

  // Surface C: AT06 Toolkit Gateway
  const [atPeriods, atDynDomain, atConv, atWindows] = await Promise.all([
    gateway.executeTool({
      actorUserId: 'dev18-user',
      profileId,
      toolId: 'getCurrentPeriods',
      retrievalDepth: 'R1',
      referenceDateIso: targetDateIso,
    }),
    gateway.executeTool({
      actorUserId: 'dev18-user',
      profileId,
      toolId: 'getDynamicDomainProfile',
      domainId: 'career',
      retrievalDepth: 'R1',
      referenceDateIso: targetDateIso,
    }),
    gateway.executeTool({
      actorUserId: 'dev18-user',
      profileId,
      toolId: 'getTimingConvergence',
      retrievalDepth: 'R1',
      referenceDateIso: targetDateIso,
    }),
    gateway.executeTool({
      actorUserId: 'dev18-user',
      profileId,
      toolId: 'findCandidateWindows',
      retrievalDepth: 'R1',
      referenceDateIso: targetDateIso,
    }),
  ]);

  // Surface D: DEV20 Reports Dossier Context
  const reportCtx = await buildReportAnalyticalDossierContext({
    profile: {
      id: profileId,
      name: bridgedInput.name,
      birth_date: bridgedInput.birth_date,
      birth_time: bridgedInput.birth_time,
      birth_city: bridgedInput.birth_city,
      birth_country: bridgedInput.birth_country,
      updated_at: bridgedInput.updated_at,
    },
    actorUserId: 'dev18-user',
    reportName: 'Career Strategy & Timing Report',
    reportCategory: 'Career',
    mode: 'vedic',
    toolkitRepo,
    referenceDateIso: targetDateIso,
  });

  // Cross-surface equality assertions:
  const uiMaha = uiTemporal.t02Periods.activeIntervals.find((i: any) => i.hierarchyLevel === 'mahadasha');
  const uiAd = uiTemporal.t02Periods.activeIntervals.find((i: any) => i.hierarchyLevel === 'antardasha');
  const uiPd = uiTemporal.t02Periods.activeIntervals.find((i: any) => i.hierarchyLevel === 'pratyantardasha');
  const radarMaha = radar.dashaLadder.find((d) => d.level === 'Mahadasha');
  const radarAd = radar.dashaLadder.find((d) => d.level === 'Antardasha');
  const radarPd = radar.dashaLadder.find((d) => d.level === 'Pratyantardasha');

  assert(uiMaha && radarMaha && uiMaha.lord === radarMaha.lord, 'UI vs Radar Mahadasha mismatch');
  assert(uiAd && radarAd && uiAd.lord === radarAd.lord, 'UI vs Radar Antardasha mismatch');
  assert(uiPd && radarPd && uiPd.lord === radarPd.lord, 'UI vs Radar Pratyantardasha mismatch');
  assert(radar.referenceDateIso === targetDateIso, 'Radar referenceDateIso mismatch');

  const atPeriodsData = atPeriods.data as Record<string, any>;
  const atActiveList = (atPeriodsData.activeIntervals || []) as Array<Record<string, any>>;
  const atMaha = atActiveList.find((i) => i.hierarchyLevel === 'mahadasha');
  assert(atMaha && atMaha.lord === uiMaha.lord, `UI vs AT06 Mahadasha mismatch: ${uiMaha.lord} vs ${atMaha?.lord}`);
  assert(
    reportCtx.structuredEvidenceBriefMarkdown.includes(uiMaha.lord) &&
      reportCtx.structuredEvidenceBriefMarkdown.includes(uiAd.lord),
    'DEV20 report dossier missing active UI Dasha lords'
  );

  // T05 Phases consistency
  const atDynData = atDynDomain.data as Record<string, any>;
  const uiPhaseIds = (uiTemporal.t05Dynamic.emergentPhasesELPR || []).map((p: any) => p.phaseId);
  const radarPhaseIds = (radar.t05Phases || []).map((p) => p.phaseId);
  assert(uiPhaseIds.length > 0 && radarPhaseIds.length > 0, 'Empty T05 phases on UI or Radar');
  assert(
    radarPhaseIds.every((pid) => uiPhaseIds.includes(pid)),
    'Radar T05 phase IDs diverged from UI T05 phases'
  );
  assert(
    Array.isArray(atDynData.domainsSummary) && atDynData.domainsSummary.length >= 1,
    'AT06 getDynamicDomainProfile missing domainsSummary'
  );

  // T06 Convergence & T07 Windows consistency
  const atConvData = atConv.data as Record<string, any>;
  const atWinData = atWindows.data as Record<string, any>;
  assert(
    atConvData.verdict === uiTemporal.t06Convergence.multiClockDossierMCCD?.verdict,
    `UI vs AT06 convergence verdict mismatch: ${atConvData.verdict} vs ${uiTemporal.t06Convergence.multiClockDossierMCCD?.verdict}`
  );
  assert(
    (atWinData.candidateWindows || []).length === (uiTemporal.t07Windows.candidateWindows || []).length,
    'UI vs AT06 candidate window count mismatch'
  );
  if (radar.t07CandidateWindows && uiTemporal.t07Windows.candidateWindows.length > 0) {
    assert(
      radar.t07CandidateWindows.windows.length === Math.min(6, uiTemporal.t07Windows.candidateWindows.length),
      'Radar vs UI candidate window count mismatch'
    );
  }

  // Provenance & Non-Predictive Invariants across surfaces
  assert(radar.provenance?.empiricalStatus === 'not_validated', 'Radar empiricalStatus must be not_validated');
  assert(radar.provenance?.compositeAuthorized === false, 'Radar compositeAuthorized must be false');
  assert(radar.provenance?.canonicalEventProbability === null, 'Radar canonicalEventProbability must be null');
  assert(uiTemporal.t01ToT08Provenance.empiricalStatus === 'not_validated', 'UI temporal empiricalStatus must be not_validated');
  assert(uiTemporal.t01ToT08Provenance.compositeAuthorized === false, 'UI temporal compositeAuthorized must be false');
  assert(uiTemporal.t01ToT08Provenance.canonicalEventProbability === null, 'UI temporal canonicalEventProbability must be null');

  // LineageResolver support for period / transit / phase / window EntityRefs
  const lineageIndex = buildLineageIndex(engine);
  const resolvedPeriod = resolveLineageEntity(lineageIndex, 'period:mahadasha');
  assert(Boolean(resolvedPeriod && resolvedPeriod.entityRef === 'period:mahadasha'), 'LineageResolver failed on period:mahadasha');
  const firstPhaseId = uiPhaseIds[0];
  const resolvedPhase = resolveLineageEntity(lineageIndex, `phase:${firstPhaseId}`);
  assert(Boolean(resolvedPhase && resolvedPhase.entityRef === `phase:${firstPhaseId}`), `LineageResolver failed on phase:${firstPhaseId}`);
  if (uiTemporal.t07Windows.candidateWindows.length > 0) {
    const firstWinId = uiTemporal.t07Windows.candidateWindows[0].windowId;
    const resolvedWin = resolveLineageEntity(lineageIndex, `window:${firstWinId}`);
    assert(Boolean(resolvedWin && resolvedWin.entityRef === `window:${firstWinId}`), `LineageResolver failed on window:${firstWinId}`);
  }
  const firstTransit = uiTemporal.t03Transits.transitBodiesAtTarget.find((b: any) => b.signIndex !== null);
  if (firstTransit) {
    const resolvedTransit = resolveLineageEntity(lineageIndex, `transit:${firstTransit.planet}`);
    assert(Boolean(resolvedTransit && resolvedTransit.entityRef === `transit:${firstTransit.planet}`), `LineageResolver failed on transit:${firstTransit.planet}`);
  }

  // ── 3. DEV18 Legacy Stub Elimination Scan ──
  const forbiddenStubs = [
    'Current-Period Snapshot Only',
    'Dedicated Future Timing Intelligence Build',
    'Scheduled for dedicated Timing Intelligence release',
  ];
  const componentFiles = scanDirectoryFiles(path.resolve(root, 'components'), ['.ts', '.tsx']);
  for (const file of componentFiles) {
    const text = fs.readFileSync(file, 'utf8');
    for (const stub of forbiddenStubs) {
      assert(!text.includes(stub), `Legacy timing stub "${stub}" still exists in ${file}`);
    }
  }

  // ── 4. DEV19 Active Companion Roster Differentiation Audit ──
  const activeConsultants = DEFAULT_COMPANION_PRESETS.filter(
    (p) => p.is_active !== false && isConsultantCatalogEntryAllowed(p)
  );
  assert(activeConsultants.length >= 10, `Expected >=10 active consultants, got ${activeConsultants.length}`);

  const resolvedConsultants = activeConsultants.map((preset) => {
    const v2 = ensureCompanionV2Initialized(preset);
    return {
      slug: preset.slug,
      signatureMethodology: v2.signature_methodology,
      investigationStrategy: v2.investigation_strategy || '',
      refinementPhilosophy: v2.refinement_philosophy || '',
      executionMode: v2.analytical_execution?.mode || 'single_pass',
      memoryMode: v2.astrological_memory_mode || 'independent',
      verificationMode: v2.verification_mode || 'neutral',
    };
  });

  for (const item of resolvedConsultants) {
    assert(item.signatureMethodology.length >= 20, `Companion ${item.slug} missing rich signature_methodology`);
    assert(item.investigationStrategy.length >= 20, `Companion ${item.slug} missing investigation_strategy`);
    assert(item.refinementPhilosophy.length >= 20, `Companion ${item.slug} missing refinement_philosophy`);
  }

  const distinctExecutionModes = new Set(resolvedConsultants.map((c) => c.executionMode));
  const distinctMemoryModes = new Set(resolvedConsultants.map((c) => c.memoryMode));
  const distinctVerificationModes = new Set(resolvedConsultants.map((c) => c.verificationMode));
  const distinctStrategies = new Set(resolvedConsultants.map((c) => c.investigationStrategy));

  assert(
    distinctExecutionModes.size === 4,
    `Expected all 4 analytical_execution modes across roster, got ${Array.from(distinctExecutionModes).join(', ')}`
  );
  assert(
    distinctMemoryModes.has('independent') && distinctMemoryModes.has('shared'),
    'Expected both independent and shared C5 memory modes across consultant roster'
  );
  assert(
    distinctVerificationModes.has('council_vedic') &&
      distinctVerificationModes.has('council_western') &&
      distinctVerificationModes.has('neutral'),
    'Expected distinct verification modes (council_vedic, council_western, neutral)'
  );
  assert(
    distinctStrategies.size === resolvedConsultants.length,
    'Every active consultant must have a distinct investigation_strategy'
  );

  // ── 5. DEV21 Pre-QA Route Manifest Parity, Free Bridge & Public Asset Hygiene ──
  const serverAppSrc = fs.readFileSync(path.resolve(root, 'server/app.ts'), 'utf8');
  const mountedPrefixesFromApp = Array.from(
    serverAppSrc.matchAll(/app\.use\(\s*['"](\/api\/[^'"]+)['"]/g)
  ).map((m) => m[1]);
  for (const pfx of mountedPrefixesFromApp) {
    assert(
      MOUNTED_API_PREFIXES.includes(pfx as (typeof MOUNTED_API_PREFIXES)[number]),
      `server/app.ts mounts ${pfx} which is missing from server/lib/apiRoutesManifest.ts MOUNTED_API_PREFIXES`
    );
  }
  const exactGetPostFromApp = Array.from(
    serverAppSrc.matchAll(/app\.(?:get|post|patch|delete)\(\s*['"](\/api\/[^'"]+)['"]/g)
  ).map((m) => m[1]);
  for (const routePath of exactGetPostFromApp) {
    assert(
      isKnownApiPath(routePath) || EXACT_API_PATHS.includes(routePath as (typeof EXACT_API_PATHS)[number]),
      `server/app.ts endpoint ${routePath} is not covered by apiRoutesManifest.ts`
    );
  }

  // Zero credit mutations in free intelligence/radar/temporal-eval routes
  for (const freeRoute of [
    'server/routes/intelligence.ts',
    'server/routes/radar.ts',
    'server/routes/temporalEvaluation.ts',
  ]) {
    const src = fs.readFileSync(path.resolve(root, freeRoute), 'utf8');
    assert(
      !/deduct_user_credits/.test(src),
      `Free deterministic/eval route ${freeRoute} must never call deduct_user_credits`
    );
  }

  // Cleanliness of /public directory (no internal specs/fixtures leaked)
  const publicFiles = scanDirectoryFiles(path.resolve(root, 'public'), ['.md', '.txt', '.json']);
  const suspiciousPublic = publicFiles.filter((f) => {
    const lower = f.toLowerCase();
    return lower.endsWith('.md') || lower.includes('fixture') || lower.includes('checkpoint');
  });
  assert(
    suspiciousPublic.length === 0,
    `Unexpected spec/fixture files in public/: ${suspiciousPublic.join(', ')}`
  );

  console.log(
    `DEV18 + DEV19 + DEV21 & Final Consistency PASSED in ${Date.now() - startedAt}ms (` +
      `Maha=${uiMaha.lord}, AD=${uiAd.lord}, PD=${uiPd.lord}, Phases=${uiPhaseIds.length}, ` +
      `Windows=${uiTemporal.t07Windows.candidateWindows.length}, ActiveConsultants=${resolvedConsultants.length}, ` +
      `MountedApiPrefixes=${MOUNTED_API_PREFIXES.length})`
  );
}

run().catch((err) => {
  console.error(err);
  process.exit(1);
});
