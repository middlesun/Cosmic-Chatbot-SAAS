/**
 * Acceptance Verification Suite for Phase P2 (Batch A.2 / DEV10 + Contract Prep):
 * Analytical Toolkit Gateway (82 Interfaces), R0–R3, C1–C4, Lazy V2 Bridge & Frozen Contracts
 *
 * Pure offline verification against real Chris 4 fixture charts.
 * ZERO paid API calls, ZERO LLM calls, ZERO database writes.
 */

import fs from 'node:fs';
import path from 'node:path';
import {
  ANALYTICAL_TOOLKIT_CAPABILITY_LIST,
  createAnalyticalToolkitGateway,
  createInMemoryToolkitRepository,
  EXPECTED_ANALYTICAL_TOOL_COUNT,
  FROZEN_ENTITY_REF_CONTRACT_VERSION,
  FROZEN_T01_CONTRACT_VERSION,
  invalidateToolkitProfileCache,
  parseEntityRefUri,
  type AuthorizedProfileRecord,
  type SnapshotBundle,
} from '../server/services/analyticalToolkit';
import type { SavedProfileBridgeInput } from '../server/services/chartIntelligence/profileBridge';

function assert(cond: unknown, msg: string): asserts cond {
  if (!cond) {
    throw new Error(`P2 TOOLKIT ACCEPTANCE ASSERTION FAILED: ${msg}`);
  }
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
    name: 'Chris 4 (Legacy Bridged Profile)',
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

async function run() {
  const startedAt = Date.now();

  // 1. Verify exact 82-tool registry count, family distribution & zero duplicates
  assert(
    ANALYTICAL_TOOLKIT_CAPABILITY_LIST.length === EXPECTED_ANALYTICAL_TOOL_COUNT,
    `Expected 82 tools, got ${ANALYTICAL_TOOLKIT_CAPABILITY_LIST.length}`
  );
  const uniqueIds = new Set(ANALYTICAL_TOOLKIT_CAPABILITY_LIST.map((s) => s.toolId));
  assert(uniqueIds.size === 82, `Duplicate tool IDs found: ${uniqueIds.size} != 82`);

  // Build authorized legacy profile fixture from real Chris 4 FreeAstroAPI export
  const chris4FaRaw = JSON.parse(
    fs.readFileSync(
      path.resolve(process.cwd(), 'scripts/fixtures/charts/chris-4-birth-chart_8e64429a.json'),
      'utf8'
    )
  );
  const legacyProfile = buildLegacyProfileFromFreeAstroRaw(chris4FaRaw, 'prof_chris4_legacy');
  const originalChartJsonSnapshot = JSON.stringify(legacyProfile.chart_json);
  const originalBirthDate = legacyProfile.birth_date;
  const originalBirthTime = legacyProfile.birth_time;

  const savedSnapshots: SnapshotBundle[] = [];
  const records: AuthorizedProfileRecord[] = [
    {
      userId: 'user_owner_1',
      profile: legacyProfile,
      hasExistingSnapshot: false,
      creditsRemainingSnapshot: 25,
    },
  ];
  const repo = createInMemoryToolkitRepository(records, (snap) => {
    savedSnapshots.push(snap);
  });
  const gateway = createAnalyticalToolkitGateway(repo);

  const stats = gateway.getInventoryStats();
  assert(stats.countsByFamily.AT01 === 10, 'AT01 count must be 10');
  assert(stats.countsByFamily.AT02 === 10, 'AT02 count must be 10');
  assert(stats.countsByFamily.AT03 === 10, 'AT03 count must be 10');
  assert(stats.countsByFamily.AT04 === 10, 'AT04 count must be 10');
  assert(stats.countsByFamily.AT05 === 9, 'AT05 count must be 9');
  assert(stats.countsByFamily.AT06 === 14, 'AT06 count must be 14');
  assert(stats.countsByFamily.AT07 === 9, 'AT07 count must be 9');
  assert(stats.countsByFamily.AT08 === 10, 'AT08 count must be 10');
  assert(stats.countsByStatus.implemented === 82, `Expected 82 implemented, got ${stats.countsByStatus.implemented}`);
  assert(stats.countsByStatus.partial === 0, `Expected 0 partial, got ${stats.countsByStatus.partial}`);
  assert(stats.countsByStatus.unavailable === 0, `Expected 0 unavailable, got ${stats.countsByStatus.unavailable}`);

  // 2. Verify Cloudflare Workers purity (`0 node:*` imports)
  const toolkitDir = path.resolve(process.cwd(), 'server/services/analyticalToolkit');
  const nodeBuiltinViolations = scanDirectoryForNodeBuiltins(toolkitDir);
  assert(
    nodeBuiltinViolations.length === 0,
    `node:* imports forbidden in analyticalToolkit: ${nodeBuiltinViolations.join(', ')}`
  );

  // 3. Verify Lazy V2 Bridge triggers cleanly with 0 credits and 0 birth/chart mutation
  invalidateToolkitProfileCache('prof_chris4_legacy');
  const firstOverview = await gateway.executeTool({
    actorUserId: 'user_owner_1',
    profileId: 'prof_chris4_legacy',
    toolId: 'getChartOverview',
    retrievalDepth: 'R1',
    referenceDateIso: '2026-12-05',
  });
  assert(firstOverview.ok && firstOverview.status === 'complete', 'getChartOverview failed');
  assert(firstOverview.trace.lazyV2BridgeInvoked === true, 'Expected lazyV2BridgeInvoked=true on first cold call');
  assert(firstOverview.trace.creditsMutated === 0, 'Lazy bridge must never mutate credits');
  assert(firstOverview.trace.llmCallsExecuted === 0, 'Retrieval must execute 0 LLM calls');
  assert(savedSnapshots.length === 1, 'Expected non-destructive snapshot save callback once');
  assert(JSON.stringify(legacyProfile.chart_json) === originalChartJsonSnapshot, 'Original chart_json mutated!');
  assert(legacyProfile.birth_date === originalBirthDate && legacyProfile.birth_time === originalBirthTime, 'Original birth data mutated!');

  // 4. Verify C4 Cache Hit on identical repeated query
  const cachedOverview = await gateway.executeTool({
    actorUserId: 'user_owner_1',
    profileId: 'prof_chris4_legacy',
    toolId: 'getChartOverview',
    retrievalDepth: 'R1',
    referenceDateIso: '2026-12-05',
  });
  assert(cachedOverview.trace.cacheHit === true, 'Expected C4 cache hit on repeated call');
  assert(cachedOverview.trace.cacheTier === 'c4_memory_hit', 'Expected cacheTier=c4_memory_hit');

  // 5. Verify Server-Side Ownership Authorization & Stale chartVersion Rejection
  const unauthRes = await gateway.executeTool({
    actorUserId: 'user_attacker_2',
    profileId: 'prof_chris4_legacy',
    toolId: 'getChartOverview',
    retrievalDepth: 'R0',
  });
  assert(!unauthRes.ok && unauthRes.error?.code === 'UNAUTHORIZED_PROFILE_ACCESS', 'Cross-user access must fail');

  const notFoundRes = await gateway.executeTool({
    actorUserId: 'user_owner_1',
    profileId: 'prof_nonexistent',
    toolId: 'getChartOverview',
    retrievalDepth: 'R0',
  });
  assert(!notFoundRes.ok && notFoundRes.error?.code === 'PROFILE_NOT_FOUND', 'Missing profile must fail');

  const staleRes = await gateway.executeTool({
    actorUserId: 'user_owner_1',
    profileId: 'prof_chris4_legacy',
    expectedChartVersion: 'stale-version-000',
    toolId: 'getChartOverview',
    retrievalDepth: 'R0',
  });
  assert(!staleRes.ok && staleRes.error?.code === 'CHART_VERSION_MISMATCH', 'Stale expectedChartVersion must reject');

  // 6. Verify rankPlanets explicit dimension guard + classical-7 node exclusion
  const missingDimRes = await gateway.executeTool({
    actorUserId: 'user_owner_1',
    profileId: 'prof_chris4_legacy',
    toolId: 'rankPlanets',
    retrievalDepth: 'R1',
  });
  assert(!missingDimRes.ok && missingDimRes.error?.code === 'MISSING_REQUIRED_DIMENSION', 'rankPlanets without dimension must reject');

  const badDimRes = await gateway.executeTool({
    actorUserId: 'user_owner_1',
    profileId: 'prof_chris4_legacy',
    toolId: 'rankPlanets',
    dimension: 'overall_strongest_planet',
    retrievalDepth: 'R1',
  });
  assert(!badDimRes.ok && badDimRes.error?.code === 'MISSING_REQUIRED_DIMENSION', 'Generic rankPlanets dimension must reject');

  const validRankRes = await gateway.executeTool({
    actorUserId: 'user_owner_1',
    profileId: 'prof_chris4_legacy',
    toolId: 'rankPlanets',
    dimension: 'bav_natal_bindus',
    retrievalDepth: 'R2',
  });
  assert(validRankRes.ok && validRankRes.status === 'complete', 'rankPlanets with explicit bav_natal_bindus must succeed');
  assert(
    Array.isArray(validRankRes.data?.excludedSubjects) &&
      (validRankRes.data?.excludedSubjects as string[]).includes('Rahu') &&
      (validRankRes.data?.excludedSubjects as string[]).includes('Ketu'),
    'rankPlanets must explicitly disclose excluded nodes'
  );

  // 7. Verify Progressive Retrieval R0 <= R1 <= R2 <= R3 across AT02 & AT08
  const depths = ['R0', 'R1', 'R2', 'R3'] as const;
  const phiBytes: number[] = [];
  for (const depth of depths) {
    const res = await gateway.executeTool({
      actorUserId: 'user_owner_1',
      profileId: 'prof_chris4_legacy',
      toolId: 'getPlanetaryHealth',
      subject: 'Jupiter',
      retrievalDepth: depth,
    });
    assert(res.ok && res.verification.canonicalCompositesAuthorized === false, 'canonicalCompositesAuthorized must remain false');
    assert(res.verification.empiricalStatus === 'not_validated', 'empiricalStatus must remain not_validated');
    assert(res.trace.llmCallsExecuted === 0, 'LLM calls must remain 0');
    assert(res.entityRefs.length > 0 && res.entityRefs[0].contractVersion === FROZEN_ENTITY_REF_CONTRACT_VERSION, 'Frozen EntityRef contract mismatch');
    assert(parseEntityRefUri(res.entityRefs[0].canonicalUri)?.kind === 'planet', 'EntityRef URI must parse cleanly');
    phiBytes.push(JSON.stringify(res.data).length);
  }
  assert(
    phiBytes[0] <= phiBytes[1] && phiBytes[1] <= phiBytes[2] && phiBytes[2] <= phiBytes[3],
    `Progressive R0->R3 size invariant failed: ${phiBytes.join(' <= ')}`
  );

  // 8. Verify P5 T01-T04 upgraded AT06 periods + remaining Partial & Unavailable Tools (AT06, AT08)
  const currentPeriodRes = await gateway.executeTool({
    actorUserId: 'user_owner_1',
    profileId: 'prof_chris4_legacy',
    toolId: 'getCurrentPeriods',
    retrievalDepth: 'R1',
    referenceDateIso: '2026-12-05',
  });
  assert(currentPeriodRes.ok && currentPeriodRes.status === 'complete', 'getCurrentPeriods must be complete in P5');
  const stub = currentPeriodRes.data?.t01TemporalStub as Record<string, unknown> | undefined;
  assert(stub?.contractVersion === FROZEN_T01_CONTRACT_VERSION, 'Frozen T01 boundary stub missing on AT06 getCurrentPeriods');
  assert(stub?.temporalScope === 't01_full_temporal_series', 'Expected temporalScope=t01_full_temporal_series in P5');

  const robustnessRes = await gateway.executeTool({
    actorUserId: 'user_owner_1',
    profileId: 'prof_chris4_legacy',
    toolId: 'getTemporalRobustness',
    retrievalDepth: 'R1',
    referenceDateIso: '2026-12-05',
  });
  assert(robustnessRes.ok && robustnessRes.status === 'complete', 'getTemporalRobustness must be complete in P6');

  const candWindowRes = await gateway.executeTool({
    actorUserId: 'user_owner_1',
    profileId: 'prof_chris4_legacy',
    toolId: 'findCandidateWindows',
    domainId: 'career',
    retrievalDepth: 'R1',
    referenceDateIso: '2026-12-05',
  });
  assert(candWindowRes.ok && (candWindowRes.status === 'complete' || candWindowRes.status === 'partial'), 'findCandidateWindows must execute in P6');
  assert(candWindowRes.data?.canonicalEventProbability === null, 'findCandidateWindows must forbid arbitrary probability %');

  const histStateRes = await gateway.executeTool({
    actorUserId: 'user_owner_1',
    profileId: 'prof_chris4_legacy',
    toolId: 'reconstructHistoricalState',
    retrievalDepth: 'R1',
    referenceDateIso: '2026-12-05',
  });
  assert(
    histStateRes.ok && (histStateRes.status === 'complete' || histStateRes.status === 'partial'),
    'P7 AT08 reconstructHistoricalState must return ok complete/partial'
  );
  assert(
    histStateRes.data?.zeroAnchorLeakageVerified === true &&
      histStateRes.data?.canonicalEventProbability === null,
    'AT08 reconstructHistoricalState must enforce blind masking & null probability'
  );

  // 9. Exhaustive smoke verification of EVERY SINGLE ONE of the 82 registered tools
  let executedCount = 0;
  for (const spec of ANALYTICAL_TOOLKIT_CAPABILITY_LIST) {
    const res = await gateway.executeTool({
      actorUserId: 'user_owner_1',
      profileId: 'prof_chris4_legacy',
      toolId: spec.toolId,
      retrievalDepth: 'R1',
      dimension: spec.requiresExplicitDimension ? 'bav_natal_bindus' : undefined,
      subject: 'Jupiter',
      targetHouse: 10,
      domainId: 'career',
      referenceDateIso: '2026-12-05',
    });
    executedCount += 1;

    if (spec.status === 'unavailable') {
      assert(!res.ok && res.status === 'unavailable' && res.data === null, `${spec.toolId} must degrade cleanly as unavailable`);
    } else if (spec.status === 'partial') {
      assert(res.ok && res.status === 'partial', `${spec.toolId} must return status=partial`);
    } else {
      assert(res.ok && (res.status === 'complete' || res.status === 'partial'), `${spec.toolId} failed: ${res.error?.message}`);
    }
    assert(res.trace.llmCallsExecuted === 0 && res.trace.creditsMutated === 0, `${spec.toolId} violated 0-LLM / 0-credit invariant`);
    assert(res.verification.canonicalCompositesAuthorized === false, `${spec.toolId} authorized composite illegally`);
  }

  assert(executedCount === 82, `Expected 82 executed tools, got ${executedCount}`);

  console.log(
    JSON.stringify(
      {
        status: 'PASSED',
        phase: 'P2 (DEV10 + Frozen EntityRef & T01 Boundary Contracts)',
        totalToolsVerified: executedCount,
        countsByFamily: stats.countsByFamily,
        countsByStatus: stats.countsByStatus,
        progressivePhiBytesR0ToR3: phiBytes,
        workerPureNodeBuiltinViolations: nodeBuiltinViolations.length,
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
