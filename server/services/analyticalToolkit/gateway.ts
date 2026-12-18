/**
 * CosmicCouncil Analytical Toolkit Gateway (DEV10 / Phase P2) — Unified Gateway
 *
 * Single deterministic execution boundary over all 82 logical interfaces (`AT01–AT08`):
 *  - Server-side profile ownership & role authorization
 *  - Strict `expectedChartVersion` guard
 *  - Mandatory explicit dimension validation (`rankPlanets`) prior to computation
 *  - Honest capability degradation (`unavailable` / `partial`) without fabricated claims
 *  - Lazy, credit-free, non-destructive V2 profile bridging
 *  - Deterministic C1–C4 caching (excluding private C5 memory)
 *  - Structured VerificationMetadata + DiagnosticTrace (`llmCallsExecuted: 0`, `creditsMutated: 0`)
 *
 * Pure TypeScript / Web-standard module (ZERO `node:*` imports; Cloudflare Workers safe).
 */

import { sha256Hex } from '../analyticalKernel/lineage';
import { classifyChartIntelligenceOutput } from '../analyticalKernel/dev08aGovernanceRegistry';
import {
  buildDeterministicToolkitCacheKey,
  getCachedToolkitResponse,
  resolveCacheScopeForTool,
  setCachedToolkitResponse,
} from './cacheManager';
import {
  ANALYTICAL_TOOLKIT_CAPABILITY_LIST,
  getCapabilitySpec,
  getCapabilitySummaryByFamily,
  listCapabilities,
  resolveCapabilityInventoryStats,
} from './capabilityRegistry';
import {
  executeAnalyticalToolAdapter,
  EXPLICIT_RANKING_DIMENSIONS,
  isValidExplicitRankingDimension,
  normalizeHouseFrame,
  normalizeRetrievalDepth,
} from './retrievalAdapters';
import { adaptDedupToToolResult } from './dedupToolkitAdapter';
import {
  adaptPersistedLineageToToolResult,
  adaptPersistedSliceToToolResult,
  scrubCoreStubAdapterOutput,
} from './snapshotSliceFallback';
import {
  computeProfileAnalyticalRevisions,
  resolveProfileAnalyticalUpdatedAt,
} from '../chartIntelligence/profileBridge';
import {
  ANALYTICAL_TOOLKIT_SCHEMA_VERSION,
  ANALYTICAL_TOOLKIT_VERSION,
  type AnalyticalToolCapabilitySpec,
  type AnalyticalToolError,
  type AnalyticalToolFamilyId,
  type AnalyticalToolRequest,
  type AnalyticalToolResponse,
  type AuthorizedProfileRecord,
  type DiagnosticTrace,
  type RetrievalDepth,
  type SnapshotBundle,
  type ToolkitProfileRepository,
  type VerificationMetadata,
} from './types';
import { isSnapshotPendingError, resolveOrBridgeSnapshotBundle } from './v2UpgradeBridge';

function nowMs(): number {
  return typeof performance !== 'undefined' && typeof performance.now === 'function'
    ? performance.now()
    : Date.now();
}

function generateExecutionId(toolId: string, profileId: string): string {
  const rand =
    typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
      ? crypto.randomUUID()
      : sha256Hex(`${toolId}|${profileId}|${Date.now()}|${Math.random()}`).slice(0, 16);
  return `atk_${rand}`;
}

function buildErrorVerification(
  bridgeStatus: SnapshotBundle['bridgeStatus'] = 'insufficient_inputs',
  notices: string[] = []
): VerificationMetadata {
  const classified = classifyChartIntelligenceOutput({
    measurementState: 'unavailable',
    trustCeiling: 'unavailable',
  });
  return {
    outputCategory: classified.category,
    outputCategoryLabel: classified.spec.displayLabel,
    consumerAllowed: classified.spec.consumerAllowed,
    trustCeiling: 'unavailable',
    provisional: false,
    provisionalTags: [],
    canonicalCompositesAuthorized: false,
    empiricalStatus: 'not_validated',
    bridgeStatus,
    evidenceIds: [],
    ruleRefs: [],
    epistemicNotices: [
      'Canonical scalar composites remain unauthorized (compositeAuthorized: false; empiricalStatus: not_validated).',
      ...notices,
    ],
  };
}

function buildErrorResponse(params: {
  request: AnalyticalToolRequest;
  spec: AnalyticalToolCapabilitySpec | null;
  status: AnalyticalToolResponse['status'];
  error: AnalyticalToolError;
  chartVersion?: string;
  natalHash?: string;
  temporalHash?: string;
  cacheKey?: string;
  bridgeStatus?: SnapshotBundle['bridgeStatus'];
  lazyV2BridgeInvoked?: boolean;
  fallbackUsed?: boolean;
  limitations?: string[];
  startedMs: number;
}): AnalyticalToolResponse {
  const depth: RetrievalDepth = normalizeRetrievalDepth(params.request.retrievalDepth);
  const houseFrame = normalizeHouseFrame(params.request.houseFrame);
  const family: AnalyticalToolFamilyId = params.spec?.family ?? 'AT01';

  const trace: DiagnosticTrace = {
    schemaVersion: ANALYTICAL_TOOLKIT_SCHEMA_VERSION,
    toolkitVersion: ANALYTICAL_TOOLKIT_VERSION,
    executionId: generateExecutionId(params.request.toolId, params.request.profileId),
    toolId: params.request.toolId,
    family,
    toolClass: params.spec?.toolClass ?? 'retrieval',
    capabilityStatus: params.spec?.status ?? 'unavailable',
    retrievalDepth: depth,
    chartVersion: params.chartVersion ?? params.request.expectedChartVersion ?? 'unresolved',
    natalCacheIdentityHash: params.natalHash ?? 'unresolved',
    temporalCacheIdentityHash: params.temporalHash ?? 'unresolved',
    cacheScope: resolveCacheScopeForTool(family),
    cacheTier: 'bypassed',
    cacheHit: false,
    cacheKey: params.cacheKey ?? 'bypassed',
    latencyMs: Math.max(0, Number((nowMs() - params.startedMs).toFixed(3))),
    evidenceRefsCount: 0,
    ruleRefsCount: 0,
    llmCallsExecuted: 0,
    creditsMutated: 0,
    lazyV2BridgeInvoked: Boolean(params.lazyV2BridgeInvoked),
    fallbackUsed: Boolean(params.fallbackUsed),
  };

  return {
    ok: false,
    status: params.status,
    toolId: params.request.toolId,
    family,
    toolClass: params.spec?.toolClass ?? 'retrieval',
    capabilityStatus: params.spec?.status ?? 'unavailable',
    retrievalDepth: depth,
    profileId: params.request.profileId,
    chartVersion: trace.chartVersion,
    referenceDateIso: params.request.referenceDateIso || new Date().toISOString().slice(0, 10),
    houseFrame,
    data: null,
    findings: [],
    entityRefs: [],
    availableFollowUps: [],
    limitations: params.limitations ?? [params.error.message],
    verification: buildErrorVerification(params.bridgeStatus, params.limitations),
    trace,
    error: params.error,
  };
}

export class AnalyticalToolkitGateway {
  private readonly repository: ToolkitProfileRepository;

  constructor(repository: ToolkitProfileRepository) {
    this.repository = repository;
  }

  getCapabilityCatalog() {
    return ANALYTICAL_TOOLKIT_CAPABILITY_LIST;
  }

  getCapabilitySummary() {
    return getCapabilitySummaryByFamily();
  }

  getInventoryStats() {
    return resolveCapabilityInventoryStats();
  }

  listTools(filter?: Parameters<typeof listCapabilities>[0]) {
    return listCapabilities(filter);
  }

  async executeTool(request: AnalyticalToolRequest): Promise<AnalyticalToolResponse> {
    const startedMs = nowMs();

    // 1. Validate tool registration in the 82-tool registry
    const spec = getCapabilitySpec(request.toolId);
    if (!spec) {
      return buildErrorResponse({
        request,
        spec: null,
        status: 'failed',
        error: {
          code: 'UNKNOWN_TOOL',
          message: `Unknown Analytical Toolkit interface "${request.toolId}". Must be one of the 82 registered AT01–AT08 tools.`,
        },
        startedMs,
      });
    }

    // 2. Reject invalid / missing explicit dimension BEFORE expensive computation
    if (spec.requiresExplicitDimension && !isValidExplicitRankingDimension(request.dimension)) {
      return buildErrorResponse({
        request,
        spec,
        status: 'failed',
        error: {
          code: 'MISSING_REQUIRED_DIMENSION',
          message: `Tool "${spec.toolId}" requires an explicit compatible ranking dimension. Generic "strongest planet" requests are forbidden.`,
          details: {
            receivedDimension: request.dimension ?? null,
            allowedDimensions: EXPLICIT_RANKING_DIMENSIONS,
          },
        },
        startedMs,
      });
    }

    // 2b. Reject synthetic_test ephemeris provenance on production endpoints unless test harness authorized
    const reqSeries = request.temporalInput?.ephemerisSeries;
    if (
      reqSeries &&
      (reqSeries.provenance === 'synthetic_test' ||
        String(reqSeries.providerSource || '').toLowerCase().includes('synthetic')) &&
      request.allowSyntheticTestHarness !== true
    ) {
      return buildErrorResponse({
        request,
        spec,
        status: 'failed',
        error: {
          code: 'INVALID_PARAMETERS',
          message:
            'Synthetic test ephemeris series (provenance=synthetic_test) is rejected in production toolkit calls.',
        },
        startedMs,
      });
    }

    // 3. Enforce server-side caller identity & profile ownership check
    const actorUserId = String(request.actorUserId || '').trim();
    if (!actorUserId || !String(request.profileId || '').trim()) {
      return buildErrorResponse({
        request,
        spec,
        status: 'failed',
        error: {
          code: 'UNAUTHORIZED_PROFILE_ACCESS',
          message: 'Authenticated actorUserId and profileId are required.',
        },
        startedMs,
      });
    }

    const authResult = await this.repository.resolveAuthorizedProfile({
      profileId: request.profileId,
      actorUserId,
      actorIsAdmin: Boolean(request.actorIsAdmin),
    });

    if (!('record' in authResult)) {
      const errCode =
        authResult.reason === 'not_found' ? 'PROFILE_NOT_FOUND' : 'UNAUTHORIZED_PROFILE_ACCESS';
      return buildErrorResponse({
        request,
        spec,
        status: 'failed',
        error: {
          code: errCode,
          message: authResult.message,
        },
        startedMs,
      });
    }

    // 3b. Phase 3 Dedup Form A fast path (0 natal/temporal pipeline recomputations!)
    if (spec.status !== 'unavailable' && this.repository.loadPersistedNatalDedup) {
      try {
        const profile = authResult.record.profile;
        const profileUpdatedAt = resolveProfileAnalyticalUpdatedAt(profile);
        const analyticalUpdatedAt = profile.analytical_updated_at ?? null;
        const revisions = computeProfileAnalyticalRevisions(profile);
        const dedupNatalRes = await this.repository.loadPersistedNatalDedup({
          profileId: profile.id,
          userId: authResult.record.userId,
          profileUpdatedAt,
          analyticalUpdatedAt,
          birthInputRevision: revisions.birthInputRevision,
          chartInputRevision: revisions.chartInputRevision,
        });
        if (dedupNatalRes?.dedup) {
          const depth = normalizeRetrievalDepth(request.retrievalDepth);
          const houseFrame = normalizeHouseFrame(request.houseFrame);
          const referenceDateIso =
            request.referenceDateIso?.slice(0, 10) || new Date().toISOString().slice(0, 10);
          const natalHash = dedupNatalRes.header.natalCacheIdentityHash;
          const chartVersion = `${dedupNatalRes.header.engineBundleVersion}:${natalHash.slice(0, 16)}:${dedupNatalRes.header.profileUpdatedAt || 'v0'}`;

          if (request.expectedChartVersion && request.expectedChartVersion !== chartVersion) {
            return buildErrorResponse({
              request,
              spec,
              status: 'failed',
              chartVersion,
              natalHash,
              bridgeStatus: dedupNatalRes.header.bridgeStatus === 'full_canonical' ? 'full_canonical' : 'partial_bridged',
              lazyV2BridgeInvoked: false,
              fallbackUsed: false,
              error: {
                code: 'CHART_VERSION_MISMATCH',
                message: `Client expected chartVersion "${request.expectedChartVersion}", but server resolved "${chartVersion}". Refresh snapshot before retrying.`,
                details: {
                  expectedChartVersion: request.expectedChartVersion,
                  actualChartVersion: chartVersion,
                },
              },
              startedMs,
            });
          }

          const needsTemporalDedup =
            spec.family === 'AT06' ||
            spec.targetSliceKey === 'domains' ||
            spec.toolId === 'refineInvestigation';
          const temporalRes =
            needsTemporalDedup && this.repository.loadPersistedTemporalDedup
              ? await this.repository
                  .loadPersistedTemporalDedup({
                    profileId: profile.id,
                    userId: authResult.record.userId,
                    profileUpdatedAt,
                    analyticalUpdatedAt,
                    natalCacheIdentityHash: natalHash,
                    referenceDateIso,
                    houseFrame,
                    birthInputRevision: revisions.birthInputRevision,
                    chartInputRevision: revisions.chartInputRevision,
                  })
                  .catch(() => null)
              : null;

          const temporalHash =
            temporalRes?.dedup?.epistemicAndNatalReference?.temporalCacheIdentityHash ||
            `natal_only:${referenceDateIso}`;

          const dedupCacheKey = buildDeterministicToolkitCacheKey({
            profileId: profile.id,
            chartVersion,
            natalCacheIdentityHash: natalHash,
            temporalCacheIdentityHash: temporalHash,
            toolId: spec.toolId,
            retrievalDepth: depth,
            houseFrame,
            referenceDateIso,
            request,
            conventions: {
              ayanamsa:
                typeof dedupNatalRes.dedup.epistemicAndConventions?.conventions?.ayanamsa ===
                'string'
                  ? dedupNatalRes.dedup.epistemicAndConventions.conventions.ayanamsa
                  : 'lahiri',
              nodeConvention:
                typeof dedupNatalRes.dedup.epistemicAndConventions?.conventions?.nodeConvention ===
                'string'
                  ? dedupNatalRes.dedup.epistemicAndConventions.conventions.nodeConvention
                  : 'mean',
              canonicalStrengthStatus: `dedup_form_a:${temporalRes?.dedup ? 'temporal' : 'natal'}:${dedupNatalRes.header.bridgeStatus}`,
            },
            ruleVersions: ANALYTICAL_TOOLKIT_VERSION,
          });

          const cachedDedup = getCachedToolkitResponse(dedupCacheKey);
          if (cachedDedup) {
            return {
              ...cachedDedup,
              trace: {
                ...cachedDedup.trace,
                executionId: generateExecutionId(spec.toolId, profile.id),
                cacheHit: true,
                cacheTier: 'c4_memory_hit',
                lazyV2BridgeInvoked: false,
                latencyMs: Math.max(0, Number((nowMs() - startedMs).toFixed(3))),
              },
            };
          }

          const adapted = adaptDedupToToolResult({
            spec,
            request,
            natalDedup: dedupNatalRes.dedup,
            temporalDedup: temporalRes?.dedup ?? null,
            depth,
            houseFrame,
            profileId: profile.id,
            chartVersion,
            referenceDateIso,
            bridgeStatusRaw: dedupNatalRes.header.bridgeStatus,
          });

          const outputClass = classifyChartIntelligenceOutput({
            trustCeiling: adapted.isProvisional ? 'provisional' : 'usable',
            isClassicalCalculation: true,
            hasMethodologicalCaveat: adapted.isProvisional,
          });
          const verification: VerificationMetadata = {
            outputCategory: outputClass.category,
            outputCategoryLabel: outputClass.spec.displayLabel,
            consumerAllowed: outputClass.spec.consumerAllowed,
            trustCeiling: adapted.isProvisional ? 'provisional' : 'usable',
            provisional: adapted.isProvisional,
            provisionalTags: adapted.provisionalTags,
            canonicalCompositesAuthorized: false,
            empiricalStatus: 'not_validated',
            bridgeStatus: adapted.bridgeStatus,
            evidenceIds: adapted.findings.flatMap((f) => f.evidenceRefs).slice(0, 24),
            ruleRefs: adapted.findings.flatMap((f) => f.ruleRefs).slice(0, 24),
            epistemicNotices: [
              'Persisted Dedup Form A hit (0 natal/temporal pipeline recomputations).',
              'canonicalEventProbability=null; empiricalStatus=not_validated.',
            ],
          };

          const trace: DiagnosticTrace = {
            schemaVersion: ANALYTICAL_TOOLKIT_SCHEMA_VERSION,
            toolkitVersion: ANALYTICAL_TOOLKIT_VERSION,
            executionId: generateExecutionId(spec.toolId, profile.id),
            toolId: spec.toolId,
            family: spec.family,
            toolClass: spec.toolClass,
            capabilityStatus: spec.status,
            retrievalDepth: depth,
            chartVersion,
            natalCacheIdentityHash: natalHash,
            temporalCacheIdentityHash: temporalHash,
            cacheScope: resolveCacheScopeForTool(spec.family),
            cacheTier: 'persisted_dedup_hit',
            cacheHit: true,
            cacheKey: dedupCacheKey,
            latencyMs: Math.max(0, Number((nowMs() - startedMs).toFixed(3))),
            evidenceRefsCount: adapted.evidenceRefsCount,
            ruleRefsCount: adapted.ruleRefsCount,
            llmCallsExecuted: 0,
            creditsMutated: 0,
            lazyV2BridgeInvoked: false,
            fallbackUsed: false,
          };

          const isOk = adapted.status === 'complete' || adapted.status === 'partial';
          const response: AnalyticalToolResponse = {
            ok: isOk,
            status: adapted.status,
            toolId: spec.toolId,
            family: spec.family,
            toolClass: spec.toolClass,
            capabilityStatus: spec.status,
            retrievalDepth: depth,
            profileId: profile.id,
            chartVersion,
            referenceDateIso,
            houseFrame,
            data: adapted.data,
            findings: adapted.findings,
            entityRefs: adapted.entityRefs,
            availableFollowUps: adapted.availableFollowUps,
            limitations: adapted.limitations,
            verification,
            trace,
            error: isOk
              ? null
              : {
                  code: 'CAPABILITY_UNAVAILABLE',
                  message:
                    adapted.limitations[adapted.limitations.length - 1] ??
                    `Tool "${spec.toolId}" returned status=${adapted.status}.`,
                },
          };

          if (isOk) {
            setCachedToolkitResponse(dedupCacheKey, profile.id, response);
          }
          return response;
        }
      } catch {
        // Non-fatal Dedup Form A lookup failure; fall through to standard bridge path
      }
    }

    // 4. Resolve or lazily bridge V2 + K01-K09 + Q01-Q08 SnapshotBundle (credit-free, non-destructive)
    let bridgeOutcome: Awaited<ReturnType<typeof resolveOrBridgeSnapshotBundle>>;
    try {
      bridgeOutcome = await resolveOrBridgeSnapshotBundle({
        authorized: authResult.record,
        referenceDateIso: request.referenceDateIso,
        allowLazyV2Bridge: request.allowLazyV2Bridge,
        repository: this.repository,
      });
    } catch (err) {
      if (isSnapshotPendingError(err)) {
        return buildErrorResponse({
          request,
          spec,
          status: 'unavailable',
          bridgeStatus: 'snapshot_pending',
          lazyV2BridgeInvoked: false,
          fallbackUsed: false,
          limitations: [
            'Analytical snapshot is still being prepared in the background; multi-system K/Q/T/AT evidence is temporarily pending.',
          ],
          error: {
            code: 'CAPABILITY_UNAVAILABLE',
            message: err.message,
            details: {
              code: 'SNAPSHOT_PENDING',
              snapshotPending: true,
              enqueued: err.enqueued,
              retryAfterMs: 2000,
            },
          },
          startedMs,
        });
      }
      throw err;
    }
    const snapshot = bridgeOutcome.snapshot;

    // 5. Enforce strict expectedChartVersion check
    if (
      request.expectedChartVersion &&
      request.expectedChartVersion !== snapshot.chartVersion
    ) {
      return buildErrorResponse({
        request,
        spec,
        status: 'failed',
        chartVersion: snapshot.chartVersion,
        natalHash: snapshot.natalBundle.natalCacheIdentityHash,
        temporalHash: snapshot.engineResult.temporalCacheIdentityHash,
        bridgeStatus: snapshot.bridgeStatus,
        lazyV2BridgeInvoked: snapshot.lazyV2BridgeInvoked,
        fallbackUsed: snapshot.fallbackUsed,
        error: {
          code: 'CHART_VERSION_MISMATCH',
          message: `Client expected chartVersion "${request.expectedChartVersion}", but server resolved "${snapshot.chartVersion}". Refresh snapshot before retrying.`,
          details: {
            expectedChartVersion: request.expectedChartVersion,
            actualChartVersion: snapshot.chartVersion,
          },
        },
        startedMs,
      });
    }

    // 6. Return honest structured unavailability for P3–P7 deferred capabilities
    if (spec.status === 'unavailable') {
      const limitations = [
        spec.limitationNote ??
          `Capability "${spec.toolId}" is deferred until ${spec.targetPhase}.`,
        ...snapshot.bridgeDisclosures,
      ];
      return buildErrorResponse({
        request,
        spec,
        status: 'unavailable',
        chartVersion: snapshot.chartVersion,
        natalHash: snapshot.natalBundle.natalCacheIdentityHash,
        temporalHash: snapshot.engineResult.temporalCacheIdentityHash,
        bridgeStatus: snapshot.bridgeStatus,
        lazyV2BridgeInvoked: snapshot.lazyV2BridgeInvoked,
        fallbackUsed: snapshot.fallbackUsed,
        limitations,
        error: {
          code: 'CAPABILITY_UNAVAILABLE',
          message:
            spec.limitationNote ??
            `Capability "${spec.toolId}" is unavailable in Phase P2 (scheduled for ${spec.targetPhase}).`,
          details: {
            targetPhase: spec.targetPhase,
            underlyingSource: spec.underlyingSource,
          },
        },
        startedMs,
      });
    }

    // 7. Compute deterministic C4 cache key and serve hit when available
    const depth = normalizeRetrievalDepth(request.retrievalDepth);
    const houseFrame = normalizeHouseFrame(request.houseFrame);
    const conventions = {
      ayanamsa: snapshot.bridgeReport.ayanamsa,
      nodeConvention:
        snapshot.engineResult.compiledChart?.layerBMaster.calculationConventions?.nodeConvention
          ?.requested ?? 'mean',
      canonicalStrengthStatus: snapshot.bridgeReport.canonicalStrengthStatus,
    };

    const cacheKey = buildDeterministicToolkitCacheKey({
      profileId: snapshot.profileId,
      chartVersion: snapshot.chartVersion,
      natalCacheIdentityHash: snapshot.natalBundle.natalCacheIdentityHash,
      temporalCacheIdentityHash: snapshot.engineResult.temporalCacheIdentityHash,
      toolId: spec.toolId,
      retrievalDepth: depth,
      houseFrame,
      referenceDateIso: snapshot.referenceDateIso,
      request,
      conventions,
      ruleVersions: ANALYTICAL_TOOLKIT_VERSION,
    });

    const cached = getCachedToolkitResponse(cacheKey);
    if (cached) {
      return {
        ...cached,
        trace: {
          ...cached.trace,
          executionId: generateExecutionId(spec.toolId, snapshot.profileId),
          cacheHit: true,
          cacheTier: 'c4_memory_hit',
          lazyV2BridgeInvoked: snapshot.lazyV2BridgeInvoked,
          latencyMs: Math.max(0, Number((nowMs() - startedMs).toFixed(3))),
        },
      };
    }

    // 8. Execute deterministic family adapter (with OPS-008 persisted snapshot-slice fallback on cold isolates!)
    try {
      const isCoreRehydrated = Boolean(snapshot.natalBundle.isCoreRehydrated);
      const needsNatalSliceFallback =
        isCoreRehydrated && spec.targetSliceKey !== 'temporal' && spec.family !== 'AT06';
      const analyticalUpdatedAt = authResult.record.profile.analytical_updated_at ?? null;
      const resolvedProfileUpdatedAt = String(
        snapshot.natalBundle.profileUpdatedAt ||
          analyticalUpdatedAt ||
          authResult.record.profile.updated_at ||
          ''
      );

      let usedPersistedSlice = false;
      let adapted: ReturnType<typeof executeAnalyticalToolAdapter> | null = null;

      if (needsNatalSliceFallback && spec.toolId === 'getEvidenceLineage' && this.repository.loadPersistedLineageEntry) {
        try {
          const defaultRef = request.subject
            ? request.subject === 'Ascendant'
              ? 'ascendant:Ascendant'
              : `planet:${request.subject}`
            : request.targetHouse
            ? `house:${request.targetHouse}`
            : request.domainId
            ? `domain:${request.domainId}`
            : request.configurationId
            ? `config:${request.configurationId}`
            : 'planet:Jupiter';
          const requestedUri =
            typeof request.params?.entityRef === 'string' && request.params.entityRef.trim()
              ? request.params.entityRef.trim()
              : defaultRef;

          const lineageRes = await this.repository.loadPersistedLineageEntry({
            profileId: snapshot.profileId,
            userId: snapshot.ownerUserId,
            profileUpdatedAt: resolvedProfileUpdatedAt,
            analyticalUpdatedAt,
            entityRef: requestedUri,
            birthInputRevision: snapshot.natalBundle.birthInputRevision ?? null,
            chartInputRevision: snapshot.natalBundle.chartInputRevision ?? null,
          });
          adapted = adaptPersistedLineageToToolResult({
            spec,
            request,
            snapshot,
            depth,
            houseFrame,
            requestedUri,
            lineageRes,
          });
          usedPersistedSlice = Boolean(lineageRes);
        } catch {
          adapted = null;
        }
      } else if (
        needsNatalSliceFallback &&
        spec.targetSliceKey === 'domains' &&
        this.repository.loadPersistedTemporalSnapshot
      ) {
        try {
          const persistedDomains = await this.repository.loadPersistedTemporalSnapshot({
            profileId: snapshot.profileId,
            userId: snapshot.ownerUserId,
            profileUpdatedAt: resolvedProfileUpdatedAt,
            analyticalUpdatedAt,
            natalCacheIdentityHash: snapshot.natalBundle.natalCacheIdentityHash,
            referenceDateIso: snapshot.referenceDateIso,
            houseFrame,
            sliceKey: 'domains',
            birthInputRevision: snapshot.natalBundle.birthInputRevision ?? null,
            chartInputRevision: snapshot.natalBundle.chartInputRevision ?? null,
          });
          if (persistedDomains) {
            adapted = adaptPersistedSliceToToolResult({
              spec,
              request,
              snapshot,
              depth,
              houseFrame,
              slice: persistedDomains,
            });
            usedPersistedSlice = true;
          }
        } catch {
          adapted = null;
        }
      } else if (needsNatalSliceFallback && this.repository.loadPersistedNatalSlice) {
        try {
          const persistedSlice = await this.repository.loadPersistedNatalSlice({
            profileId: snapshot.profileId,
            userId: snapshot.ownerUserId,
            profileUpdatedAt: resolvedProfileUpdatedAt,
            analyticalUpdatedAt,
            sliceKey: spec.targetSliceKey,
            houseFrame,
            birthInputRevision: snapshot.natalBundle.birthInputRevision ?? null,
            chartInputRevision: snapshot.natalBundle.chartInputRevision ?? null,
          });
          if (persistedSlice) {
            adapted = adaptPersistedSliceToToolResult({
              spec,
              request,
              snapshot,
              depth,
              houseFrame,
              slice: persistedSlice,
            });
            usedPersistedSlice = true;
          }
        } catch {
          adapted = null;
        }
      }

      if (!adapted) {
        const rawAdapted = executeAnalyticalToolAdapter({
          spec,
          request,
          snapshot,
          depth,
          houseFrame,
        });
        adapted = needsNatalSliceFallback
          ? scrubCoreStubAdapterOutput(rawAdapted, spec.toolId)
          : rawAdapted;
      }

      const trace: DiagnosticTrace = {
        schemaVersion: ANALYTICAL_TOOLKIT_SCHEMA_VERSION,
        toolkitVersion: ANALYTICAL_TOOLKIT_VERSION,
        executionId: generateExecutionId(spec.toolId, snapshot.profileId),
        toolId: spec.toolId,
        family: spec.family,
        toolClass: spec.toolClass,
        capabilityStatus: spec.status,
        retrievalDepth: depth,
        chartVersion: snapshot.chartVersion,
        natalCacheIdentityHash: snapshot.natalBundle.natalCacheIdentityHash,
        temporalCacheIdentityHash: snapshot.engineResult.temporalCacheIdentityHash,
        cacheScope: resolveCacheScopeForTool(spec.family),
        cacheTier: usedPersistedSlice
          ? 'persisted_slice_hit'
          : snapshot.engineResult.natalReusedFromCache
          ? 'natal_bundle_hit'
          : 'computed_fresh',
        cacheHit: usedPersistedSlice,
        cacheKey,
        latencyMs: Math.max(0, Number((nowMs() - startedMs).toFixed(3))),
        evidenceRefsCount: adapted.evidenceRefsCount,
        ruleRefsCount: adapted.ruleRefsCount,
        llmCallsExecuted: 0,
        creditsMutated: 0,
        lazyV2BridgeInvoked: snapshot.lazyV2BridgeInvoked,
        fallbackUsed: snapshot.fallbackUsed,
      };

      const isOk = adapted.status === 'complete' || adapted.status === 'partial';
      const response: AnalyticalToolResponse = {
        ok: isOk,
        status: adapted.status,
        toolId: spec.toolId,
        family: spec.family,
        toolClass: spec.toolClass,
        capabilityStatus: spec.status,
        retrievalDepth: depth,
        profileId: snapshot.profileId,
        chartVersion: snapshot.chartVersion,
        referenceDateIso: snapshot.referenceDateIso,
        houseFrame,
        data: adapted.data,
        findings: adapted.findings,
        entityRefs: adapted.entityRefs,
        availableFollowUps: adapted.availableFollowUps,
        limitations: adapted.limitations,
        verification: adapted.verification,
        trace,
        error: isOk
          ? null
          : {
              code: 'CAPABILITY_UNAVAILABLE',
              message:
                adapted.limitations[adapted.limitations.length - 1] ??
                `Tool "${spec.toolId}" returned status=${adapted.status}.`,
            },
      };

      if (isOk) {
        setCachedToolkitResponse(cacheKey, snapshot.profileId, response);
      }
      return response;
    } catch (err) {
      return buildErrorResponse({
        request,
        spec,
        status: 'failed',
        chartVersion: snapshot.chartVersion,
        natalHash: snapshot.natalBundle.natalCacheIdentityHash,
        temporalHash: snapshot.engineResult.temporalCacheIdentityHash,
        bridgeStatus: snapshot.bridgeStatus,
        lazyV2BridgeInvoked: snapshot.lazyV2BridgeInvoked,
        fallbackUsed: snapshot.fallbackUsed,
        cacheKey,
        error: {
          code: 'INTERNAL_EXECUTION_ERROR',
          message: err instanceof Error ? err.message : 'Unexpected Analytical Toolkit error.',
        },
        startedMs,
      });
    }
  }
}

export function createAnalyticalToolkitGateway(
  repository: ToolkitProfileRepository
): AnalyticalToolkitGateway {
  return new AnalyticalToolkitGateway(repository);
}

/**
 * Pure Web-standard in-memory repository for unit tests, offline harnesses,
 * and non-DB preview environments with strict ownership enforcement.
 */
export function createInMemoryToolkitRepository(
  records: readonly AuthorizedProfileRecord[],
  onSaveSnapshot?: (snapshot: SnapshotBundle) => Promise<void> | void
): ToolkitProfileRepository {
  const byProfileId = new Map<string, AuthorizedProfileRecord>();
  for (const rec of records) {
    byProfileId.set(rec.profile.id, rec);
  }

  return {
    async resolveAuthorizedProfile({ profileId, actorUserId, actorIsAdmin }) {
      const rec = byProfileId.get(profileId);
      if (!rec) {
        return {
          ok: false,
          reason: 'not_found',
          message: `Profile "${profileId}" was not found.`,
        };
      }
      if (!actorIsAdmin && rec.userId !== actorUserId) {
        return {
          ok: false,
          reason: 'forbidden',
          message: `Access denied: actor "${actorUserId}" does not own profile "${profileId}".`,
        };
      }
      return { ok: true, record: rec };
    },
    async saveGeneratedSnapshotNonDestructive(snapshot) {
      const existing = byProfileId.get(snapshot.profileId);
      if (existing) {
        existing.hasExistingSnapshot = true;
      }
      if (onSaveSnapshot) {
        await onSaveSnapshot(snapshot);
      }
    },
  };
}
