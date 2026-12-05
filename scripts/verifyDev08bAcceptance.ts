/**
 * Acceptance Verification Suite for Phase P4 (Batch B.2 / DEV08-B Closure):
 * Embedded Chart Explorer in Chat, Authorized EntityRef Resolution, Bidirectional Navigation,
 * Saved Custom Workspaces (026), Numeric/Snapshot Parity with AT01–AT05, & Mobile/CI Hygiene.
 *
 * Pure offline verification against real Chris 4 fixture chart + deterministic CI/Toolkit pipelines.
 * ZERO paid API calls, ZERO LLM calls, ZERO database writes.
 */

import fs from 'node:fs';
import path from 'node:path';
import {
  createAnalyticalToolkitGateway,
  createInMemoryToolkitRepository,
  type AuthorizedProfileRecord,
} from '../server/services/analyticalToolkit';
import {
  buildAllNatalSlicesMap,
  CHART_INTELLIGENCE_SLICE_KEYS,
  deriveIntelligenceChartVersion,
  ENTITY_REF_CONTRACT_VERSION,
  projectChartIntelligenceSlice,
  resolveChartIntelligenceAccess,
  resolveDeterministicEntityRefBundle,
  runChartIntelligenceNatalPipeline,
  runChartIntelligenceTemporalStage,
  type SavedProfileBridgeInput,
} from '../server/services/chartIntelligence';
import {
  DEFAULT_WORKSTATION_STATE,
  fromSavedWorkspaceConfig,
  INVESTIGATIVE_PRESETS,
  MAX_SAVED_WORKSPACES,
  toSavedWorkspaceConfig,
} from '../components/app/intelligence/workstationPresets';

function assert(cond: unknown, msg: string): asserts cond {
  if (!cond) {
    throw new Error(`DEV08B P4 ACCEPTANCE ASSERTION FAILED: ${msg}`);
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
      if (
        /\bfrom\s+['"]node:/.test(content) ||
        /\bimport\s*\(\s*['"]node:/.test(content) ||
        /\brequire\(\s*['"]node:/.test(content)
      ) {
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

  // ── 0. Pure Cloudflare Workers Compatibility & Zero LLM Imports in CI ───────
  const ciDir = path.resolve(process.cwd(), 'server/services/chartIntelligence');
  const nodeViolations = scanDirectoryForNodeBuiltins(ciDir);
  assert(
    nodeViolations.length === 0,
    `Workers safety violated in chartIntelligence: ${nodeViolations.join(', ')}`
  );

  const ciSourceFiles = [
    'server/routes/intelligence.ts',
    'server/services/chartIntelligence/entityRefResolver.ts',
    'server/services/chartIntelligence/sliceProjector.ts',
    'server/services/chartIntelligence/lineageResolver.ts',
    'components/app/intelligence/EmbeddedChartExplorer.tsx',
  ];
  for (const rel of ciSourceFiles) {
    const src = fs.readFileSync(path.resolve(process.cwd(), rel), 'utf8');
    assert(
      !/@google\/genai|openrouter|geminiOrchestrator|chatCompletions/i.test(src),
      `Zero-LLM guarantee violated: ${rel} references an LLM client/orchestrator`
    );
  }

  // ── 1. Compile Chris 4 Chart Intelligence Engine & Toolkit Gateway ─────────
  const chris4Raw = JSON.parse(
    fs.readFileSync(
      path.resolve(process.cwd(), 'scripts/fixtures/charts/chris-4-birth-chart_8e64429a.json'),
      'utf8'
    )
  );
  const profileId = 'prof_chris4_dev08b';
  const targetDateIso = '2026-12-05';
  const profile = buildLegacyProfileFromFreeAstroRaw(chris4Raw, profileId);

  const natalBundle = runChartIntelligenceNatalPipeline(profile);
  const engine = runChartIntelligenceTemporalStage(natalBundle, { targetDateIso });
  const cacheMeta = {
    engineBundleVersion: engine.engineBundleVersion,
    natalCacheIdentityHash: engine.natalCacheIdentityHash,
    temporalCacheIdentityHash: engine.temporalCacheIdentityHash,
    cacheTier: 'computed_fresh' as const,
    natalReusedFromCache: engine.natalReusedFromCache,
    computedAtUtc: engine.computedAtUtc,
  };
  const chartVersion = deriveIntelligenceChartVersion({
    natalCacheIdentityHash: engine.natalCacheIdentityHash,
    engineBundleVersion: engine.engineBundleVersion,
    profileUpdatedAt: profile.updated_at,
  });

  const ownerUser = { id: 'user_owner_1', tier: 'pro', is_admin: false, account_status: 'active' };
  const adminOwner = { id: 'user_owner_1', tier: 'guru', is_admin: true, account_status: 'active' };
  const otherNonOwner = { id: 'user_other_2', tier: 'pro', is_admin: false, account_status: 'active' };
  const otherAdmin = { id: 'user_other_admin', tier: 'guru', is_admin: true, account_status: 'active' };
  const suspendedOwner = { id: 'user_owner_1', tier: 'pro', is_admin: false, account_status: 'suspended' };

  // ── 2. Authorized EntityRef Resolution & Fail-Closed Auth (0 LLM Calls) ────
  const ownerRefsToResolve = [
    { entityRef: 'planet:Jupiter', expectedSlice: 'planets', expectedPillar: 'planets' },
    { entityRef: 'house:10', expectedSlice: 'houses', expectedPillar: 'houses' },
    { entityRef: 'ascendant:Ascendant', expectedSlice: 'ascendant', expectedPillar: 'ascendant' },
    { entityRef: 'domain:career', expectedSlice: 'domains', expectedPillar: 'domains' },
    { entityRef: 'period:active', expectedSlice: 'temporal', expectedPillar: 'timing' },
    { entityRef: 'conflict:all', expectedSlice: 'conflicts', expectedPillar: 'evidence' },
  ];

  for (const probe of ownerRefsToResolve) {
    const res = resolveDeterministicEntityRefBundle({
      requester: ownerUser,
      profileOwnerUserId: ownerUser.id,
      profileId,
      profileUpdatedAt: profile.updated_at,
      engine,
      cache: cacheMeta,
      houseFrame: 'whole_sign',
      targetDateIso,
      entityRef: probe.entityRef,
      expectedChartVersion: chartVersion,
    });
    assert(res.authorized === true, `Owner should resolve ${probe.entityRef}`);
    assert(
      res.bundle.contractVersion === ENTITY_REF_CONTRACT_VERSION,
      `Unexpected EntityRef contract version: ${res.bundle.contractVersion}`
    );
    assert(res.bundle.llmCalls === 0, `EntityRef resolution must execute 0 LLM calls`);
    assert(
      res.bundle.resolved.sliceKey === probe.expectedSlice &&
        res.bundle.resolved.pillarId === probe.expectedPillar,
      `EntityRef ${probe.entityRef} routed to unexpected slice/pillar: ${res.bundle.resolved.sliceKey}/${res.bundle.resolved.pillarId}`
    );
    assert(
      res.bundle.deepLinkUrl.includes(`profileId=${profileId}`) &&
        res.bundle.deepLinkUrl.includes('entityRef=') &&
        res.bundle.deepLinkUrl.includes(`targetDateIso=${targetDateIso}`) &&
        res.bundle.deepLinkUrl.includes('houseFrame=whole_sign'),
      `EntityRef deepLinkUrl missing required context params: ${res.bundle.deepLinkUrl}`
    );
  }

  // Cross-user fail-closed (403)
  const crossUserProbe = resolveDeterministicEntityRefBundle({
    requester: otherNonOwner,
    profileOwnerUserId: ownerUser.id,
    profileId,
    profileUpdatedAt: profile.updated_at,
    engine,
    cache: cacheMeta,
    houseFrame: 'whole_sign',
    targetDateIso,
    entityRef: 'planet:Jupiter',
  });
  assert(
    crossUserProbe.authorized === false &&
      crossUserProbe.statusCode === 403 &&
      crossUserProbe.code === 'PROFILE_FORBIDDEN',
    `Cross-user EntityRef access must fail closed with 403 PROFILE_FORBIDDEN`
  );

  // Cross-user admin also blocked from inspecting another user's private EntityRef
  const crossAdminProbe = resolveDeterministicEntityRefBundle({
    requester: otherAdmin,
    profileOwnerUserId: ownerUser.id,
    profileId,
    profileUpdatedAt: profile.updated_at,
    engine,
    cache: cacheMeta,
    houseFrame: 'whole_sign',
    targetDateIso,
    entityRef: 'planet:Jupiter',
  });
  assert(
    crossAdminProbe.authorized === false &&
      crossAdminProbe.statusCode === 403 &&
      crossAdminProbe.code === 'PROFILE_FORBIDDEN',
    `Cross-user admin EntityRef access must fail closed with 403 PROFILE_FORBIDDEN`
  );

  // Suspended owner blocked
  const suspendedProbe = resolveDeterministicEntityRefBundle({
    requester: suspendedOwner,
    profileOwnerUserId: ownerUser.id,
    profileId,
    profileUpdatedAt: profile.updated_at,
    engine,
    cache: cacheMeta,
    houseFrame: 'whole_sign',
    targetDateIso,
    entityRef: 'planet:Jupiter',
  });
  assert(
    suspendedProbe.authorized === false &&
      suspendedProbe.statusCode === 403 &&
      suspendedProbe.code === 'ACCOUNT_SUSPENDED',
    'Suspended user must fail closed with 403 ACCOUNT_SUSPENDED'
  );

  // Non-admin user probing lab/OAR entityRef or requestedLabMode -> 403 ADMIN_LAB_FORBIDDEN
  const nonAdminOar = resolveDeterministicEntityRefBundle({
    requester: ownerUser,
    profileOwnerUserId: ownerUser.id,
    profileId,
    profileUpdatedAt: profile.updated_at,
    engine,
    cache: cacheMeta,
    houseFrame: 'whole_sign',
    targetDateIso,
    entityRef: 'oar:OAR-01',
  });
  assert(
    nonAdminOar.authorized === false &&
      nonAdminOar.statusCode === 403 &&
      nonAdminOar.code === 'ADMIN_LAB_FORBIDDEN',
    'Non-admin user probing oar: EntityRef must fail closed with 403 ADMIN_LAB_FORBIDDEN'
  );

  const nonAdminLabSlice = resolveDeterministicEntityRefBundle({
    requester: ownerUser,
    profileOwnerUserId: ownerUser.id,
    profileId,
    profileUpdatedAt: profile.updated_at,
    engine,
    cache: cacheMeta,
    houseFrame: 'whole_sign',
    targetDateIso,
    entityRef: 'planet:Jupiter',
    sliceKey: 'lab_models',
    requestedLabMode: true,
  });
  assert(
    nonAdminLabSlice.authorized === false &&
      nonAdminLabSlice.statusCode === 403 &&
      nonAdminLabSlice.code === 'ADMIN_LAB_FORBIDDEN',
    'Non-admin user requesting lab_models slice must fail closed with 403 ADMIN_LAB_FORBIDDEN'
  );

  // Admin owner probing OAR with requestedLabMode -> authorized
  const adminOarProbe = resolveDeterministicEntityRefBundle({
    requester: adminOwner,
    profileOwnerUserId: ownerUser.id,
    profileId,
    profileUpdatedAt: profile.updated_at,
    engine,
    cache: cacheMeta,
    houseFrame: 'whole_sign',
    targetDateIso,
    entityRef: 'oar:OAR-01',
    requestedLabMode: true,
  });
  assert(
    adminOarProbe.authorized === true &&
      adminOarProbe.bundle.laboratoryActive === true &&
      adminOarProbe.bundle.llmCalls === 0,
    'Admin owner requesting oar:OAR-01 in Lab Mode should resolve with 0 LLM calls'
  );

  // Stale chartVersion -> 409 CHART_VERSION_MISMATCH
  const staleVersionProbe = resolveDeterministicEntityRefBundle({
    requester: ownerUser,
    profileOwnerUserId: ownerUser.id,
    profileId,
    profileUpdatedAt: profile.updated_at,
    engine,
    cache: cacheMeta,
    houseFrame: 'whole_sign',
    targetDateIso,
    entityRef: 'planet:Jupiter',
    expectedChartVersion: 'chart_intelligence.dev08b.0.0:stale_hash:v0',
  });
  assert(
    staleVersionProbe.authorized === false &&
      staleVersionProbe.statusCode === 409 &&
      staleVersionProbe.code === 'CHART_VERSION_MISMATCH',
    'Mismatched expectedChartVersion must return 409 CHART_VERSION_MISMATCH'
  );

  // Check Express route wiring in server/routes/intelligence.ts
  const routeSrc = fs.readFileSync(
    path.resolve(process.cwd(), 'server/routes/intelligence.ts'),
    'utf8'
  );
  assert(
    routeSrc.includes("router.get('/profiles/:profileId/entity-ref', requireAuth") &&
      routeSrc.includes("router.post('/entity-ref/resolve', requireAuth") &&
      routeSrc.includes('fetchProfileAccessOutcome') &&
      routeSrc.includes("code: 'PROFILE_FORBIDDEN'"),
    'server/routes/intelligence.ts missing authorized EntityRef routes or 403 PROFILE_FORBIDDEN guard'
  );

  // ── 3. Snapshot & Numeric Parity: CI / EmbeddedChartExplorer vs AT01–AT05 ──
  const authorizedRecords: AuthorizedProfileRecord[] = [
    {
      userId: ownerUser.id,
      profile,
      hasExistingSnapshot: false,
      creditsRemainingSnapshot: 20,
    },
  ];
  const repo = createInMemoryToolkitRepository(authorizedRecords);
  const gateway = createAnalyticalToolkitGateway(repo);

  const [tkJupiterHealth, tkHouse10, tkCareerDomain, tkOverview] = await Promise.all([
    gateway.executeTool({
      toolId: 'getPlanetaryHealth',
      profileId,
      actorUserId: ownerUser.id,
      subject: 'Jupiter',
      retrievalDepth: 'R2',
      referenceDateIso: targetDateIso,
    }),
    gateway.executeTool({
      toolId: 'getHouseIntelligence',
      profileId,
      actorUserId: ownerUser.id,
      targetHouse: 10,
      retrievalDepth: 'R3',
      houseFrame: 'whole_sign',
      referenceDateIso: targetDateIso,
    }),
    gateway.executeTool({
      toolId: 'getDomainIntelligence',
      profileId,
      actorUserId: ownerUser.id,
      domainId: 'career',
      retrievalDepth: 'R2',
      referenceDateIso: targetDateIso,
    }),
    gateway.executeTool({
      toolId: 'getChartOverview',
      profileId,
      actorUserId: ownerUser.id,
      retrievalDepth: 'R1',
      referenceDateIso: targetDateIso,
    }),
  ]);

  assert(
    tkJupiterHealth.status === 'complete' &&
      tkHouse10.status === 'complete' &&
      tkCareerDomain.status === 'complete' &&
      tkOverview.status === 'complete',
    'AT01–AT05 toolkit calls failed on Chris 4 profile'
  );
  assert(
    tkJupiterHealth.trace.llmCallsExecuted === 0 &&
      tkHouse10.trace.llmCallsExecuted === 0 &&
      tkCareerDomain.trace.llmCallsExecuted === 0 &&
      tkOverview.trace.llmCallsExecuted === 0 &&
      tkJupiterHealth.trace.creditsMutated === 0,
    'AT01–AT05 toolkit calls must execute 0 LLM calls and mutate 0 credits'
  );
  assert(
    tkOverview.chartVersion === chartVersion,
    `ChartVersion parity mismatch: toolkit=${tkOverview.chartVersion} vs CI=${chartVersion}`
  );

  // Compare Jupiter numerical metrics between CI EntityRef bundle (Explorer) & AT02 getPlanetaryHealth
  const ciPlanetsBundle = resolveDeterministicEntityRefBundle({
    requester: ownerUser,
    profileOwnerUserId: ownerUser.id,
    profileId,
    profileUpdatedAt: profile.updated_at,
    engine,
    cache: cacheMeta,
    houseFrame: 'whole_sign',
    targetDateIso,
    entityRef: 'planet:Jupiter',
    expectedChartVersion: tkOverview.chartVersion,
  });
  assert(ciPlanetsBundle.authorized === true, 'Jupiter EntityRef bundle failed');

  const ciPlanetsList = (ciPlanetsBundle.bundle.sliceData.classicalPlanets || []) as Array<
    Record<string, unknown>
  >;
  const ciJupiter = ciPlanetsList.find((p) => p.planet === 'Jupiter');
  assert(ciJupiter, 'Jupiter missing from CI planets slice');
  const ciJupShadbala = (ciJupiter.shadbala || {}) as Record<string, unknown>;
  const ciJupBav = (ciJupiter.ashtakavargaAndVimshopaka || {}) as Record<string, unknown>;
  const ciJupPos = (ciJupiter.positions || {}) as Record<string, unknown>;
  const tkJupProfiles = (tkJupiterHealth.data?.planetaryHealthProfiles || []) as Array<
    Record<string, unknown>
  >;
  const tkJupProfile = tkJupProfiles[0] || {};
  const tkJupKeyMetrics = (tkJupProfile.keyMetrics || {}) as Record<string, unknown>;
  assert(
    ciJupShadbala.bphsUncappedRatio === tkJupKeyMetrics.bphsUncappedRatio &&
      ciJupBav.bavNatalSignBindus === tkJupKeyMetrics.bavBindus &&
      ciJupBav.vimshopakaRatio === tkJupKeyMetrics.vimshopakaRatio &&
      ciJupPos.sign === tkJupKeyMetrics.d1Sign &&
      ciJupPos.d1Dignity === tkJupKeyMetrics.d1Dignity &&
      tkJupProfile.canonicalCompositePhi === null &&
      tkJupProfile.compositeAuthorized === false,
    `Jupiter numeric parity mismatch between CI Explorer and AT02 Toolkit: CI(${ciJupShadbala.bphsUncappedRatio}, ${ciJupBav.bavNatalSignBindus}, ${ciJupPos.sign}) vs TK(${tkJupKeyMetrics.bphsUncappedRatio}, ${tkJupKeyMetrics.bavBindus}, ${tkJupKeyMetrics.d1Sign})`
  );

  // Compare House 10 metrics between CI EntityRef bundle (Explorer) & AT03 getHouseIntelligence
  const ciHouseBundle = resolveDeterministicEntityRefBundle({
    requester: ownerUser,
    profileOwnerUserId: ownerUser.id,
    profileId,
    profileUpdatedAt: profile.updated_at,
    engine,
    cache: cacheMeta,
    houseFrame: 'whole_sign',
    targetDateIso,
    entityRef: 'house:10',
  });
  assert(ciHouseBundle.authorized === true, 'House 10 EntityRef bundle failed');
  const ciH10 = ((ciHouseBundle.bundle.sliceData.houses || []) as Array<Record<string, unknown>>).find(
    (h) => h.houseNumber === 10
  );
  const tkH10Slice = ((tkHouse10.data?.housesSlice as Record<string, unknown> | undefined)?.houses ||
    []) as Array<Record<string, unknown>>;
  const tkH10 = tkH10Slice.find((h) => h.houseNumber === 10);
  assert(ciH10 && tkH10, 'House 10 missing in CI or Toolkit');
  assert(
    ciH10.savBindus === tkH10.savBindus &&
      ciH10.wholeSignName === tkH10.wholeSignName &&
      ciH10.bhaveshaSubject === tkH10.bhaveshaSubject &&
      ciH10.deliverabilityStatus === tkH10.deliverabilityStatus &&
      ciH10.bhavabalaVirupas === tkH10.bhavabalaVirupas,
    'House 10 numeric/deliverability parity mismatch between CI Explorer and AT03 Toolkit'
  );

  // Compare Career domain deliverability between CI EntityRef bundle & AT05 getDomainIntelligence
  const ciDomainBundle = resolveDeterministicEntityRefBundle({
    requester: ownerUser,
    profileOwnerUserId: ownerUser.id,
    profileId,
    profileUpdatedAt: profile.updated_at,
    engine,
    cache: cacheMeta,
    houseFrame: 'whole_sign',
    targetDateIso,
    entityRef: 'domain:career',
  });
  assert(ciDomainBundle.authorized === true, 'Domain career EntityRef bundle failed');
  const ciCareer = ((ciDomainBundle.bundle.sliceData.domains || []) as Array<Record<string, unknown>>).find(
    (d) => d.domainId === 'career'
  );
  const tkCareerSummary = ((tkCareerDomain.data?.domainSummaries || []) as Array<
    Record<string, unknown>
  >).find((d) => d.domain === 'career');
  assert(
    ciCareer &&
      tkCareerSummary &&
      ciCareer.natalDeliverabilityStatus === tkCareerSummary.deliverabilityStatus &&
      (ciCareer.subfunctions as unknown[]).length === tkCareerSummary.subfunctionsCount,
    'Career domain parity mismatch between CI Explorer and AT05 Toolkit'
  );

  // ── 4. DEV08-A Separation, Experimental Quarantine & 16-Slice Integrity ────
  assert(CHART_INTELLIGENCE_SLICE_KEYS.length === 16, 'Expected 16 CI slice keys');
  const nonAdminAccess = resolveChartIntelligenceAccess(ownerUser);
  assert(
    nonAdminAccess.allowed === true && nonAdminAccess.allowLaboratory === false,
    'Non-admin user must never gain Laboratory access'
  );

  const natalSlices = buildAllNatalSlicesMap(engine);
  assert(
    !('lab_models' in natalSlices) && !('lab_refinements' in natalSlices),
    'Consumer natal slice bundle must exclude admin-only lab slices'
  );
  for (const pl of ciPlanetsList) {
    assert(
      pl.canonicalCompositePhi === null &&
        pl.canonicalCompositePai === null &&
        pl.compositeAuthorized === false,
      `Canonical composite must stay null/unauthorized on ${String(pl.planet)}`
    );
  }
  const ascSlice = projectChartIntelligenceSlice(engine, 'ascendant', {
    houseFrame: 'whole_sign',
    laboratoryActive: false,
  });
  assert(
    Array.isArray(ascSlice.data.experimentalEvaluations) &&
      ascSlice.data.experimentalEvaluations.length === 0 &&
      !('labOverlay' in ascSlice.data),
    'Experimental evaluations and labOverlay must remain quarantined when laboratoryActive=false'
  );

  // ── 5. Saved Custom Workspaces (026) Invariants ────────────────────────────
  assert(MAX_SAVED_WORKSPACES === 20, `Expected MAX_SAVED_WORKSPACES=20, got ${MAX_SAVED_WORKSPACES}`);
  assert(INVESTIGATIVE_PRESETS.length >= 6, 'Expected 6 investigative presets');
  const serialized = toSavedWorkspaceConfig({
    ...DEFAULT_WORKSTATION_STATE,
    compareConfig: { entities: ['planet:Sun', 'planet:Moon'], mode: 'planets' },
  });
  const roundTripped = fromSavedWorkspaceConfig(serialized);
  assert(
    roundTripped.columns.length === DEFAULT_WORKSTATION_STATE.columns.length &&
      Object.keys(roundTripped.panelsById).length ===
        Object.keys(DEFAULT_WORKSTATION_STATE.panelsById).length &&
      !('chart_json' in (serialized as unknown as Record<string, unknown>)) &&
      !('profileId' in (serialized as unknown as Record<string, unknown>)),
    'Saved Custom Workspace config round-trip failed or leaked chart data'
  );

  const mig026 = fs.readFileSync(
    path.resolve(process.cwd(), 'supabase/migrations/026_intelligence_saved_workspaces.sql'),
    'utf8'
  );
  assert(
    mig026.includes('ENABLE ROW LEVEL SECURITY') &&
      mig026.includes('v_existing_count >= 20') &&
      mig026.includes("ERRCODE = 'P0001'"),
    'Migration 026 missing RLS or atomic 20-workspace cap trigger'
  );
  assert(
    routeSrc.includes("router.get('/workspaces', requireAuth") &&
      routeSrc.includes("router.post('/workspaces', requireAuth") &&
      routeSrc.includes("router.patch('/workspaces/:workspaceId', requireAuth") &&
      routeSrc.includes("router.delete('/workspaces/:workspaceId', requireAuth") &&
      routeSrc.includes("code: 'WORKSPACE_LIMIT_REACHED'"),
    'server/routes/intelligence.ts missing Saved Workspaces CRUD or 409 limit guard'
  );

  // ── 6. UI, Bidirectional Referencing & Mobile Hygiene Audit ────────────────
  const uiFiles = [
    'components/app/intelligence/EmbeddedChartExplorer.tsx',
    'components/app/ChatWorkspace.tsx',
    'components/app/MessageThread.tsx',
    'components/app/intelligence/ChartIntelligenceWorkspace.tsx',
    'components/app/intelligence/ContextualAnalyticalInspector.tsx',
  ];
  const uiSources: Record<string, string> = {};
  for (const rel of uiFiles) {
    const src = fs.readFileSync(path.resolve(process.cwd(), rel), 'utf8');
    uiSources[rel] = src;
    assert(
      !/<select\b/i.test(src),
      `Raw <select> forbidden by AGENTS.md found in ${rel}`
    );
    assert(
      !/<input[^>]*type=["']date["']/i.test(src),
      `Raw <input type="date"> forbidden by AGENTS.md found in ${rel}`
    );
  }

  const explorerSrc = uiSources['components/app/intelligence/EmbeddedChartExplorer.tsx'];
  assert(
    explorerSrc.includes('h-[100dvh]') &&
      explorerSrc.includes('overflow-x-hidden') &&
      explorerSrc.includes('Unified T01–T08 Timing Intelligence') &&
      explorerSrc.includes('Full Workspace') &&
      explorerSrc.includes('IntelligenceProvider') &&
      explorerSrc.includes('ContextualAnalyticalInspector') &&
      explorerSrc.includes('CHART_VERSION_MISMATCH'),
    'EmbeddedChartExplorer.tsx missing required mobile layout, honesty banner, provider wrapping, or version check'
  );

  const chatWorkspaceSrc = uiSources['components/app/ChatWorkspace.tsx'];
  assert(
    chatWorkspaceSrc.includes('<EmbeddedChartExplorer') &&
      chatWorkspaceSrc.includes('Explore Chart') &&
      chatWorkspaceSrc.includes("evt.type === 'orchestration_meta'") &&
      chatWorkspaceSrc.includes('entity_citations') &&
      chatWorkspaceSrc.includes('Focused from Chart Intelligence'),
    'ChatWorkspace.tsx missing EmbeddedChartExplorer mount, SSE orchestration_meta capture, or Ask-in-Chat hydration'
  );

  const msgThreadSrc = uiSources['components/app/MessageThread.tsx'];
  assert(
    msgThreadSrc.includes('onInspectEntityCitation') &&
      msgThreadSrc.includes('entity_citations') &&
      msgThreadSrc.includes('Chart References'),
    'MessageThread.tsx missing clickable entity_citations rendering'
  );

  const ciWorkspaceSrc = uiSources['components/app/intelligence/ChartIntelligenceWorkspace.tsx'];
  assert(
    ciWorkspaceSrc.includes("searchParams.get('entityRef')") &&
      ciWorkspaceSrc.includes("searchParams.get('targetDateIso')") &&
      ciWorkspaceSrc.includes("searchParams.get('houseFrame')") &&
      ciWorkspaceSrc.includes('Ask in Chat') &&
      ciWorkspaceSrc.includes('openInspector(deepLinkedEntityRef)'),
    'ChartIntelligenceWorkspace.tsx missing deep-link EntityRef/date/frame hydration or Ask in Chat'
  );

  const inspectorSrc = uiSources['components/app/intelligence/ContextualAnalyticalInspector.tsx'];
  assert(
    inspectorSrc.includes('onAskInChat') &&
      inspectorSrc.includes('Ask in Chat') &&
      inspectorSrc.includes('entityRef'),
    'ContextualAnalyticalInspector.tsx missing Ask in Chat / entityRef handoff'
  );

  const elapsedMs = Date.now() - startedAt;
  console.log(
    JSON.stringify(
      {
        status: 'PASS',
        suite: 'verifyDev08bAcceptance',
        elapsedMs,
        llmCalls: 0,
        paidApiCalls: 0,
        chartVersion,
        checks: {
          workersSafeChartIntelligence: true,
          zeroLlmInCiAndExplorer: true,
          entityRefOwnerResolutionAndDeepLinks: ownerRefsToResolve.length,
          failClosedCrossUser403: true,
          failClosedAdminLab403: true,
          chartVersionMismatch409: true,
          numericParityJupiterHouse10CareerVsAT01ToAT05: true,
          dev08aCompositesNullAndLabQuarantined: true,
          savedWorkspaces026RoundTripAndCap20: true,
          uiBidirectionalLinksAndMobileHygiene: true,
        },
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
