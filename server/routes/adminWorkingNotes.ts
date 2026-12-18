/**
 * CosmicCouncil — Admin Working Notes REST APIs (Phase 2)
 *
 * Mounted at `/api/admin/working-notes` inside `server/routes/admin.ts`.
 * Strictly zero OpenRouter / paid API calls, zero queue enqueues, and zero
 * `node:*` built-in imports (Cloudflare Worker safe).
 */

import { Router } from 'express';
import {
  DEFAULT_OPENROUTER_MODEL,
  RETIRED_OPENROUTER_MODEL_IDS,
} from '../../lib/modelDefaults';
import {
  DIGEST_SOURCE_CATALOG,
  deriveScopeClassification,
  type WorkingNoteChartSourceKind,
  type WorkingNoteHouseFrame,
  type WorkingNoteRunKind,
  type WorkingNoteRunStatus,
  type WorkingNoteScopeClassification,
} from '../../lib/workingNotesTypes';
import { logger } from '../lib/logger';
import type { AuthenticatedRequest } from '../middleware/auth';
import {
  assembleChartDigests,
  buildDigestInspectionTree,
  DigestAssemblyError,
  extractDigestModuleSlice,
  type DigestAssemblyMode,
} from '../services/workingNotes/digestAssembler';
import {
  executeCollectionTest,
  executeSingleLensRun,
  WorkingNoteExecutionError,
  type LensExecutionOverride,
} from '../services/workingNotes/executionEngine';
import { listBenchmarkFixtures } from '../services/workingNotes/fixtureRegistry';
import {
  createAnalyticalLens,
  deleteAnalyticalLens,
  exportAnalyticalLensesLibrary,
  getAnalyticalLensById,
  getWorkingNoteRunById,
  listAnalyticalLenses,
  listChartProfilesForWorkingNotes,
  listWorkingNoteRuns,
  listWorkingNoteRunsByCollection,
  previewOrCommitAnalyticalLensImport,
  rollbackAnalyticalLens,
  updateAnalyticalLens,
  validateAndNormalizeSourceSpec,
  WorkingNotesRepoError,
} from '../services/workingNotes/repository';
import { assembleDigestSourcePayload } from '../services/workingNotes/sourceSlicer';

const router = Router();

const VALID_CHART_SOURCE_KINDS = new Set<WorkingNoteChartSourceKind>([
  'db_profile',
  'fixture',
  'uploaded_digest',
]);
const VALID_RUN_STATUSES = new Set<WorkingNoteRunStatus>([
  'running',
  'completed',
  'failed',
  'aborted',
]);
const VALID_RUN_KINDS = new Set<WorkingNoteRunKind>(['experimental', 'production']);

// Defense-in-depth admin guard + private no-store cache headers
router.use((req: AuthenticatedRequest, res, next) => {
  res.setHeader('Cache-Control', 'private, no-store');
  if (!req.appUser?.is_admin) {
    res.status(403).json({ error: 'Admin access required.', code: 'ADMIN_LAB_FORBIDDEN' });
    return;
  }
  next();
});

function handleRouteError(res: Parameters<Parameters<Router['get']>[1]>[1], err: unknown, label: string) {
  if (err instanceof WorkingNoteExecutionError) {
    res.status(err.statusCode).json({
      error: err.message,
      code: err.code,
      ...(err.run ? { run: err.run } : {}),
    });
    return;
  }
  if (err instanceof DigestAssemblyError || err instanceof WorkingNotesRepoError) {
    res.status(err.statusCode).json({
      error: err.message,
      code: err.code,
      ...(err instanceof WorkingNotesRepoError && err.details ? err.details : {}),
    });
    return;
  }
  logger.error(`[admin/working-notes] ${label}`, { error: err });
  res.status(500).json({
    error: 'Internal Working Notes server error.',
    code: 'WORKING_NOTES_INTERNAL_ERROR',
  });
}

function parseLensOverrideBody(raw: unknown): LensExecutionOverride | null {
  if (raw === undefined || raw === null) return null;
  if (typeof raw !== 'object' || Array.isArray(raw)) {
    throw new WorkingNotesRepoError(400, 'INVALID_LENS_OVERRIDE', 'lensOverride must be a JSON object.');
  }
  const obj = raw as Record<string, unknown>;
  const normalizedSpec = validateAndNormalizeSourceSpec(obj.sourceSpec);
  return {
    name: typeof obj.name === 'string' ? obj.name : undefined,
    slug: typeof obj.slug === 'string' ? obj.slug : undefined,
    sourceSpec: normalizedSpec,
    systemPrompt: typeof obj.systemPrompt === 'string' ? obj.systemPrompt : undefined,
    userPromptTemplate:
      typeof obj.userPromptTemplate === 'string' ? obj.userPromptTemplate : undefined,
    modelId:
      obj.modelId === null
        ? null
        : typeof obj.modelId === 'string'
          ? obj.modelId
          : undefined,
    modelParams:
      obj.modelParams && typeof obj.modelParams === 'object' && !Array.isArray(obj.modelParams)
        ? (obj.modelParams as LensExecutionOverride['modelParams'])
        : undefined,
  };
}

function setupSseTransport(res: Parameters<Parameters<Router['post']>[1]>[1]) {
  res.setHeader('Content-Type', 'text/event-stream; charset=utf-8');
  res.setHeader('Cache-Control', 'private, no-store, no-transform');
  res.setHeader('Connection', 'keep-alive');
  res.flushHeaders?.();

  const abortController = new AbortController();
  const onClose = () => {
    if (!res.writableEnded) {
      abortController.abort();
    }
  };
  res.on('close', onClose);

  const heartbeatTimer = setInterval(() => {
    if (!res.writableEnded) {
      res.write(': ping\n\n');
    }
  }, 15_000);

  const sendEvent = (payload: Record<string, unknown>) => {
    if (!res.writableEnded) {
      res.write(`data: ${JSON.stringify(payload)}\n\n`);
    }
  };

  const cleanup = () => {
    clearInterval(heartbeatTimer);
    res.off('close', onClose);
    if (!res.writableEnded) {
      res.end();
    }
  };

  return { abortController, sendEvent, cleanup };
}

function parseChartSourceBody(body: unknown): {
  chartSourceKind: WorkingNoteChartSourceKind;
  profileId: string | null;
  fixtureKey: string | null;
  uploadedDigest: unknown;
  targetDateIso: string | null;
  houseFrame: WorkingNoteHouseFrame | null;
  mode: DigestAssemblyMode | null;
  bypassCache: boolean;
} {
  const b = (body && typeof body === 'object' && !Array.isArray(body)
    ? body
    : {}) as Record<string, unknown>;

  const rawKind = typeof b.chartSourceKind === 'string' ? b.chartSourceKind.trim() : '';
  if (!VALID_CHART_SOURCE_KINDS.has(rawKind as WorkingNoteChartSourceKind)) {
    throw new DigestAssemblyError(
      400,
      'INVALID_CHART_SOURCE_KIND',
      'chartSourceKind must be one of "db_profile", "fixture", or "uploaded_digest".'
    );
  }

  return {
    chartSourceKind: rawKind as WorkingNoteChartSourceKind,
    profileId: typeof b.profileId === 'string' ? b.profileId.trim() || null : null,
    fixtureKey: typeof b.fixtureKey === 'string' ? b.fixtureKey.trim() || null : null,
    uploadedDigest: b.uploadedDigest,
    targetDateIso: typeof b.targetDateIso === 'string' ? b.targetDateIso.trim() || null : null,
    houseFrame: typeof b.houseFrame === 'string' ? (b.houseFrame.trim() as WorkingNoteHouseFrame) : null,
    mode:
      b.mode === 'mode_b_persisted_slices' || b.mode === 'auto'
        ? (b.mode as DigestAssemblyMode)
        : null,
    bypassCache: Boolean(b.bypassCache),
  };
}

/**
 * GET /api/admin/working-notes/catalog
 */
router.get('/catalog', (_req: AuthenticatedRequest, res) => {
  res.json({
    catalog: DIGEST_SOURCE_CATALOG,
    fixtures: listBenchmarkFixtures(),
    defaultModel: DEFAULT_OPENROUTER_MODEL,
    retiredModels: RETIRED_OPENROUTER_MODEL_IDS,
    defaultModelParamsSchema: {
      temperature: { min: 0, max: 2, default: 0.3 },
      maxTokens: { min: 128, max: 65536, default: 4096 },
      disableReasoning: { type: 'boolean', default: false },
      reasoningEffort: { type: 'string', enum: ['low', 'medium', 'high'], nullable: true, default: null },
    },
  });
});

/**
 * GET /api/admin/working-notes/lenses
 */
router.get('/lenses', async (req: AuthenticatedRequest, res) => {
  try {
    const rawActive = typeof req.query.isActive === 'string' ? req.query.isActive.trim() : '';
    let isActive: boolean | undefined;
    if (rawActive === 'true') isActive = true;
    else if (rawActive === 'false') isActive = false;

    const rawScope =
      typeof req.query.scopeClassification === 'string'
        ? req.query.scopeClassification.trim()
        : '';
    let scopeClassification: WorkingNoteScopeClassification | undefined;
    if (rawScope === 'natal_only' || rawScope === 'timing_dependent') {
      scopeClassification = rawScope;
    } else if (rawScope.length > 0) {
      res.status(400).json({
        error: 'scopeClassification must be "natal_only" or "timing_dependent".',
        code: 'INVALID_SCOPE_FILTER',
      });
      return;
    }

    const lenses = await listAnalyticalLenses({ isActive, scopeClassification });
    res.json({ lenses });
  } catch (err) {
    handleRouteError(res, err, 'GET /lenses');
  }
});

/**
 * GET /api/admin/working-notes/lenses/export
 * Exports all active and inactive Analytical Lenses as a portable re-importable JSON library.
 */
router.get('/lenses/export', async (_req: AuthenticatedRequest, res) => {
  try {
    const payload = await exportAnalyticalLensesLibrary();
    res.json(payload);
  } catch (err) {
    handleRouteError(res, err, 'GET /lenses/export');
  }
});

/**
 * POST /api/admin/working-notes/lenses/import
 * Dry-run preview (default) or atomic all-or-nothing upsert of a bulk lens library.
 */
router.post('/lenses/import', async (req: AuthenticatedRequest, res) => {
  try {
    const rawBody =
      req.body && typeof req.body === 'object' && !Array.isArray(req.body)
        ? (req.body as Record<string, unknown>)
        : {};
    const dryRun = rawBody.dryRun !== false;
    const conc =
      rawBody.concurrencyToken &&
      typeof rawBody.concurrencyToken === 'object' &&
      !Array.isArray(rawBody.concurrencyToken)
        ? (rawBody.concurrencyToken as Record<string, unknown>)
        : null;
    const expectedVersionsRaw = rawBody.expectedVersions ?? conc?.expectedVersions;
    const expectedAbsentRaw = rawBody.expectedAbsentSlugs ?? conc?.expectedAbsentSlugs;

    const expectedVersions =
      expectedVersionsRaw &&
      typeof expectedVersionsRaw === 'object' &&
      !Array.isArray(expectedVersionsRaw)
        ? Object.fromEntries(
            Object.entries(expectedVersionsRaw as Record<string, unknown>)
              .filter(([, v]) => v !== null && v !== undefined && Number.isFinite(Number(v)))
              .map(([k, v]) => [k, Math.round(Number(v))])
          )
        : undefined;

    const expectedAbsentSlugs = Array.isArray(expectedAbsentRaw)
      ? expectedAbsentRaw.filter(
          (s): s is string => typeof s === 'string' && s.trim().length > 0
        )
      : undefined;

    const result = await previewOrCommitAnalyticalLensImport({
      body: req.body,
      dryRun,
      actorUserId: req.appUser?.id ?? null,
      expectedVersions,
      expectedAbsentSlugs,
    });
    res.json(result);
  } catch (err) {
    handleRouteError(res, err, 'POST /lenses/import');
  }
});

/**
 * POST /api/admin/working-notes/lenses
 */
router.post('/lenses', async (req: AuthenticatedRequest, res) => {
  try {
    const lens = await createAnalyticalLens(req.body, req.appUser?.id ?? null);
    res.status(201).json({ lens });
  } catch (err) {
    handleRouteError(res, err, 'POST /lenses');
  }
});

/**
 * PUT /api/admin/working-notes/lenses/:id
 */
router.put('/lenses/:id', async (req: AuthenticatedRequest, res) => {
  const id = String(req.params.id || '').trim();
  if (!id) {
    res.status(400).json({ error: 'Lens ID is required.', code: 'MISSING_LENS_ID' });
    return;
  }
  try {
    const lens = await updateAnalyticalLens(id, req.body, req.appUser?.id ?? null);
    res.json({ lens });
  } catch (err) {
    handleRouteError(res, err, 'PUT /lenses/:id');
  }
});

/**
 * DELETE /api/admin/working-notes/lenses/:id
 */
router.delete('/lenses/:id', async (req: AuthenticatedRequest, res) => {
  const id = String(req.params.id || '').trim();
  if (!id) {
    res.status(400).json({ error: 'Lens ID is required.', code: 'MISSING_LENS_ID' });
    return;
  }
  try {
    const result = await deleteAnalyticalLens(id);
    res.json({ ok: true, id: result.id });
  } catch (err) {
    handleRouteError(res, err, 'DELETE /lenses/:id');
  }
});

/**
 * POST /api/admin/working-notes/lenses/:id/rollback
 */
router.post('/lenses/:id/rollback', async (req: AuthenticatedRequest, res) => {
  const id = String(req.params.id || '').trim();
  if (!id) {
    res.status(400).json({ error: 'Lens ID is required.', code: 'MISSING_LENS_ID' });
    return;
  }
  try {
    const version = Number(req.body?.version);
    const lens = await rollbackAnalyticalLens(id, version, req.appUser?.id ?? null);
    res.json({ lens });
  } catch (err) {
    handleRouteError(res, err, 'POST /lenses/:id/rollback');
  }
});

/**
 * GET /api/admin/working-notes/charts
 */
router.get('/charts', async (req: AuthenticatedRequest, res) => {
  try {
    const q = typeof req.query.q === 'string' ? req.query.q : '';
    const limit = req.query.limit !== undefined ? Number(req.query.limit) : undefined;
    const profiles = await listChartProfilesForWorkingNotes({ q, limit });
    res.json({
      profiles,
      fixtures: listBenchmarkFixtures(),
    });
  } catch (err) {
    handleRouteError(res, err, 'GET /charts');
  }
});

/**
 * POST /api/admin/working-notes/inspect-digest
 * Zero-cost deterministic digest tree & module slice inspector.
 */
router.post('/inspect-digest', async (req: AuthenticatedRequest, res) => {
  try {
    const source = parseChartSourceBody(req.body);
    const modulePath =
      typeof req.body?.modulePath === 'string' && req.body.modulePath.trim()
        ? req.body.modulePath.trim()
        : null;

    const needTiming = modulePath
      ? modulePath === 'timing' || modulePath.startsWith('timing.')
      : req.body?.includeTiming !== false;

    const assembled = await assembleChartDigests({
      ...source,
      needTiming,
    });

    if (modulePath) {
      const slice = extractDigestModuleSlice({ assembled, modulePath });
      const omissions =
        slice.digestKind === 'natal'
          ? assembled.natalDigest?.epistemicFoundation?.omissionsAndLimitations
              ?.structuredOmissions ?? []
          : assembled.timingDigest?.epistemicFoundation?.omissionsAndLimitations
              ?.structuredOmissions ?? [];

      res.json({
        inspectionKind: 'slice',
        chartSourceKind: assembled.chartSourceKind,
        chartLabel: assembled.chartLabel,
        profileId: assembled.profileId,
        fixtureKey: assembled.fixtureKey,
        targetDateIso: assembled.targetDateIso,
        houseFrame: assembled.houseFrame,
        assemblyMode: assembled.mode,
        cacheHit: assembled.cacheHit,
        omissionCount: omissions.length,
        omissions,
        ...slice,
      });
      return;
    }

    const tree = buildDigestInspectionTree(assembled);
    res.json({
      inspectionKind: 'tree',
      assemblyMode: tree.mode,
      ...tree,
    });
  } catch (err) {
    handleRouteError(res, err, 'POST /inspect-digest');
  }
});

/**
 * POST /api/admin/working-notes/preview-source
 * Zero-cost dry-run source assembly & token estimation (no OpenRouter call).
 */
router.post('/preview-source', async (req: AuthenticatedRequest, res) => {
  try {
    const source = parseChartSourceBody(req.body);

    let resolvedLensId: string | null = null;
    let candidateSourceSpec: unknown;

    if (req.body?.sourceSpec !== undefined) {
      candidateSourceSpec = req.body.sourceSpec;
      if (typeof req.body?.lensId === 'string' && req.body.lensId.trim()) {
        resolvedLensId = req.body.lensId.trim();
      }
    } else if (typeof req.body?.lensId === 'string' && req.body.lensId.trim()) {
      const lens = await getAnalyticalLensById(req.body.lensId.trim());
      if (!lens) {
        res.status(404).json({ error: 'Analytical lens not found.', code: 'LENS_NOT_FOUND' });
        return;
      }
      resolvedLensId = lens.id;
      candidateSourceSpec = lens.source_spec_json;
    } else {
      res.status(400).json({
        error: 'Provide either sourceSpec or lensId to preview assembled source.',
        code: 'MISSING_SOURCE_SPEC_OR_LENS',
      });
      return;
    }

    const normalizedSourceSpec = validateAndNormalizeSourceSpec(candidateSourceSpec);
    const scopeClassification = deriveScopeClassification(normalizedSourceSpec);
    const needTiming = scopeClassification === 'timing_dependent';

    const assembled = await assembleChartDigests({
      ...source,
      needTiming,
    });

    const sliced = assembleDigestSourcePayload({
      natalDigest: assembled.natalDigest,
      timingDigest: needTiming ? assembled.timingDigest : null,
      sourceSpec: normalizedSourceSpec,
    });

    res.json({
      lensId: resolvedLensId,
      chartSourceKind: assembled.chartSourceKind,
      chartLabel: assembled.chartLabel,
      profileId: assembled.profileId,
      fixtureKey: assembled.fixtureKey,
      targetDateIso: assembled.targetDateIso,
      houseFrame: assembled.houseFrame,
      mode: assembled.mode,
      engineBundleVersion: assembled.engineBundleVersion,
      digestSchemaVersion: assembled.digestSchemaVersion,
      natalCacheIdentityHash: assembled.natalCacheIdentityHash,
      temporalCacheIdentityHash: assembled.temporalCacheIdentityHash,
      evidenceOrigin: assembled.evidenceOrigin,
      cacheHit: assembled.cacheHit,
      natalReusedFromCache: assembled.natalReusedFromCache,
      scopeClassification: sliced.scopeClassification,
      normalizedSourceSpec: sliced.normalizedSourceSpec,
      ignoredInvalidPaths: sliced.ignoredInvalidPaths,
      missingRequestedPaths: sliced.missingRequestedPaths,
      assembledSourceBytes: sliced.assembledSourceBytes,
      estimatedInputTokens: sliced.estimatedInputTokens,
      perSectionStats: sliced.perSectionStats,
      sourceSpecHash: sliced.sourceSpecHash,
      assembledSourceHash: sliced.assembledSourceHash,
      mandatoryEpistemicHeader: sliced.mandatoryEpistemicHeader,
      compactJson: sliced.compactJson,
    });
  } catch (err) {
    handleRouteError(res, err, 'POST /preview-source');
  }
});

/**
 * GET /api/admin/working-notes/runs
 */
router.get('/runs', async (req: AuthenticatedRequest, res) => {
  try {
    const rawStatus = typeof req.query.status === 'string' ? req.query.status.trim() : '';
    let status: WorkingNoteRunStatus | null = null;
    if (rawStatus) {
      if (!VALID_RUN_STATUSES.has(rawStatus as WorkingNoteRunStatus)) {
        res.status(400).json({ error: 'Invalid status filter.', code: 'INVALID_STATUS_FILTER' });
        return;
      }
      status = rawStatus as WorkingNoteRunStatus;
    }

    const rawRunKind = typeof req.query.runKind === 'string' ? req.query.runKind.trim() : '';
    let runKind: WorkingNoteRunKind | null = null;
    if (rawRunKind) {
      if (!VALID_RUN_KINDS.has(rawRunKind as WorkingNoteRunKind)) {
        res.status(400).json({ error: 'Invalid runKind filter.', code: 'INVALID_RUN_KIND_FILTER' });
        return;
      }
      runKind = rawRunKind as WorkingNoteRunKind;
    }

    const result = await listWorkingNoteRuns({
      lensId: typeof req.query.lensId === 'string' ? req.query.lensId : null,
      collectionRunId:
        typeof req.query.collectionRunId === 'string' ? req.query.collectionRunId : null,
      profileId: typeof req.query.profileId === 'string' ? req.query.profileId : null,
      status,
      runKind,
      limit: req.query.limit !== undefined ? Number(req.query.limit) : undefined,
      offset: req.query.offset !== undefined ? Number(req.query.offset) : undefined,
    });

    res.json(result);
  } catch (err) {
    handleRouteError(res, err, 'GET /runs');
  }
});

/**
 * GET /api/admin/working-notes/runs/:id
 */
router.get('/runs/:id', async (req: AuthenticatedRequest, res) => {
  const id = String(req.params.id || '').trim();
  if (!id) {
    res.status(400).json({ error: 'Run ID is required.', code: 'MISSING_RUN_ID' });
    return;
  }
  try {
    const run = await getWorkingNoteRunById(id);
    if (!run) {
      res.status(404).json({ error: 'Working note run not found.', code: 'RUN_NOT_FOUND' });
      return;
    }
    res.json({ run });
  } catch (err) {
    handleRouteError(res, err, 'GET /runs/:id');
  }
});

/**
 * GET /api/admin/working-notes/collections/:collectionRunId
 */
router.get('/collections/:collectionRunId', async (req: AuthenticatedRequest, res) => {
  const collectionRunId = String(req.params.collectionRunId || '').trim();
  if (!collectionRunId) {
    res.status(400).json({ error: 'collectionRunId is required.', code: 'MISSING_COLLECTION_RUN_ID' });
    return;
  }
  try {
    const result = await listWorkingNoteRunsByCollection(collectionRunId);
    res.json(result);
  } catch (err) {
    handleRouteError(res, err, 'GET /collections/:collectionRunId');
  }
});

/**
 * POST /api/admin/working-notes/run
 * Execute 1 chart x 1 Lens (saved or draft override) via OpenRouter.
 * Streams SSE by default when Accept includes text/event-stream or stream !== false,
 * with JSON response fallback when stream === false.
 */
router.post('/run', async (req: AuthenticatedRequest, res) => {
  let source;
  let lensId: string | null = null;
  let lensOverride: LensExecutionOverride | null = null;

  try {
    source = parseChartSourceBody(req.body);
    lensId =
      typeof req.body?.lensId === 'string' && req.body.lensId.trim()
        ? req.body.lensId.trim()
        : null;
    lensOverride = parseLensOverrideBody(req.body?.lensOverride);
    if (!lensId && !lensOverride) {
      res.status(400).json({
        error: 'Provide either lensId or lensOverride to run a Working Note.',
        code: 'MISSING_LENS_OR_OVERRIDE',
      });
      return;
    }
  } catch (err) {
    handleRouteError(res, err, 'POST /run validation');
    return;
  }

  const wantsStream = req.body?.stream !== false;

  if (!wantsStream) {
    try {
      const result = await executeSingleLensRun({
        ...source,
        lensId,
        lensOverride,
        stream: false,
        actorUserId: req.appUser?.id ?? null,
      });
      res.json(result);
    } catch (err) {
      handleRouteError(res, err, 'POST /run non-stream');
    }
    return;
  }

  const { abortController, sendEvent, cleanup } = setupSseTransport(res);
  try {
    await executeSingleLensRun({
      ...source,
      lensId,
      lensOverride,
      stream: true,
      actorUserId: req.appUser?.id ?? null,
      abortSignal: abortController.signal,
      onEvent: (event) => {
        sendEvent(event as unknown as Record<string, unknown>);
      },
    });
  } catch (err) {
    const statusCode =
      err instanceof WorkingNoteExecutionError ||
      err instanceof DigestAssemblyError ||
      err instanceof WorkingNotesRepoError
        ? err.statusCode
        : 500;
    const code =
      err instanceof WorkingNoteExecutionError ||
      err instanceof DigestAssemblyError ||
      err instanceof WorkingNotesRepoError
        ? err.code
        : 'WORKING_NOTES_EXECUTION_ERROR';
    const message = err instanceof Error ? err.message : 'Working note execution failed.';
    if (statusCode >= 500) {
      logger.error('[admin/working-notes] POST /run stream failed', { error: err });
    }
    sendEvent({
      type: 'error',
      statusCode,
      code,
      error: message,
      ...(err instanceof WorkingNoteExecutionError && err.run ? { run: err.run } : {}),
    });
  } finally {
    cleanup();
  }
});

/**
 * POST /api/admin/working-notes/run-collection
 * Execute 1 chart x N saved Lenses sequentially, sharing resolved digests once
 * and streaming per-Lens progress + combined summary via SSE.
 */
router.post('/run-collection', async (req: AuthenticatedRequest, res) => {
  let source;
  let lensIds: string[] = [];

  try {
    source = parseChartSourceBody(req.body);
    if (!Array.isArray(req.body?.lensIds)) {
      res.status(400).json({
        error: 'lensIds must be an array of analytical lens IDs.',
        code: 'INVALID_COLLECTION_LENS_IDS',
      });
      return;
    }
    lensIds = Array.from(
      new Set(
        req.body.lensIds
          .map((id: unknown) => (typeof id === 'string' ? id.trim() : ''))
          .filter(Boolean)
      )
    );
    if (lensIds.length === 0) {
      res.status(400).json({
        error: 'lensIds must contain at least one analytical lens ID.',
        code: 'EMPTY_COLLECTION_LENSES',
      });
      return;
    }
  } catch (err) {
    handleRouteError(res, err, 'POST /run-collection validation');
    return;
  }

  const wantsStream = req.body?.stream !== false;

  if (!wantsStream) {
    try {
      const result = await executeCollectionTest({
        ...source,
        lensIds,
        actorUserId: req.appUser?.id ?? null,
      });
      res.json(result);
    } catch (err) {
      handleRouteError(res, err, 'POST /run-collection non-stream');
    }
    return;
  }

  const { abortController, sendEvent, cleanup } = setupSseTransport(res);
  try {
    await executeCollectionTest({
      ...source,
      lensIds,
      actorUserId: req.appUser?.id ?? null,
      abortSignal: abortController.signal,
      onEvent: (event) => {
        sendEvent(event as unknown as Record<string, unknown>);
      },
    });
  } catch (err) {
    const statusCode =
      err instanceof WorkingNoteExecutionError ||
      err instanceof DigestAssemblyError ||
      err instanceof WorkingNotesRepoError
        ? err.statusCode
        : 500;
    const code =
      err instanceof WorkingNoteExecutionError ||
      err instanceof DigestAssemblyError ||
      err instanceof WorkingNotesRepoError
        ? err.code
        : 'WORKING_NOTES_COLLECTION_ERROR';
    const message = err instanceof Error ? err.message : 'Collection execution failed.';
    if (statusCode >= 500) {
      logger.error('[admin/working-notes] POST /run-collection stream failed', { error: err });
    }
    sendEvent({
      type: 'error',
      statusCode,
      code,
      error: message,
    });
  } finally {
    cleanup();
  }
});

export default router;
