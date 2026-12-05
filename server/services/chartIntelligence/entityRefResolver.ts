/**
 * Chart Intelligence (DEV08-B / Phase P4) — Authorized Deterministic EntityRef Resolver
 *
 * Pure TypeScript / Web-standard module (zero Node built-ins; Cloudflare Workers safe).
 * Zero LLM calls. Resolves frozen `EntityRef` (`entity_ref.frozen.1.0`) references into
 * deterministic slice projections, lineage payloads, and deep-link metadata under strict
 * ownership, chartVersion, and admin-laboratory authorization.
 */

import { isAdminOnlySlice, type PolicyUserShape } from './accessPolicy';
import { buildLineageIndex, resolveLineageEntity } from './lineageResolver';
import type { ChartIntelligenceEngineResult } from './pipelineRunner';
import { projectChartIntelligenceSlice } from './sliceProjector';
import {
  CHART_INTELLIGENCE_SLICE_KEYS,
  type BridgeProvenanceReport,
  type ChartIntelligenceCacheMeta,
  type ChartIntelligenceHouseFrame,
  type ChartIntelligenceSliceKey,
  type EpistemicEnvelope,
  type LineageInspectionPayload,
} from './types';

export const ENTITY_REF_CONTRACT_VERSION = 'entity_ref.frozen.1.0' as const;

const DOMAIN_VIEW_BY_ID: Readonly<Record<string, { viewId: string; presetLens: string }>> = {
  wealth: { viewId: 'wealth-matrix', presetLens: 'wealth' },
  finance: { viewId: 'wealth-matrix', presetLens: 'wealth' },
  career: { viewId: 'career-matrix', presetLens: 'career' },
  relationship: { viewId: 'relationship-matrix', presetLens: 'relationship' },
  relationships: { viewId: 'relationship-matrix', presetLens: 'relationship' },
  partnership: { viewId: 'relationship-matrix', presetLens: 'relationship' },
  marriage: { viewId: 'relationship-matrix', presetLens: 'relationship' },
  family: { viewId: 'family-children', presetLens: 'family' },
  education: { viewId: 'education-knowledge', presetLens: 'education' },
  creativity: { viewId: 'creativity-expression', presetLens: 'creativity' },
  children: { viewId: 'creativity-expression', presetLens: 'creativity' },
  property: { viewId: 'property-assets', presetLens: 'property' },
  relocation: { viewId: 'property-assets', presetLens: 'property' },
  social_influence: { viewId: 'social-influence', presetLens: 'social_influence' },
  social: { viewId: 'social-influence', presetLens: 'social_influence' },
  spirituality: { viewId: 'spirituality-transformation', presetLens: 'spirituality' },
  spiritual: { viewId: 'spirituality-transformation', presetLens: 'spirituality' },
  health: { viewId: 'health-vitality', presetLens: 'health' },
  vitality: { viewId: 'health-vitality', presetLens: 'health' },
};

export interface EntityRefNavigationTarget {
  canonicalUri: string;
  kind: string;
  entityId: string;
  sliceKey: ChartIntelligenceSliceKey;
  pillarId: string;
  viewId: string;
  presetLens?: string;
}

export interface EntityRefAuthorizationResult {
  authorized: boolean;
  statusCode: 200 | 400 | 403 | 409;
  code?: string;
  error?: string;
}

export interface ResolvedEntityRefBundle {
  contractVersion: typeof ENTITY_REF_CONTRACT_VERSION;
  profileId: string;
  chartVersion: string;
  natalCacheIdentityHash: string;
  engineBundleVersion: string;
  houseFrame: ChartIntelligenceHouseFrame;
  targetDateIso: string;
  laboratoryActive: boolean;
  entityRef: string;
  resolved: EntityRefNavigationTarget;
  epistemic: EpistemicEnvelope;
  bridge: BridgeProvenanceReport;
  cache: ChartIntelligenceCacheMeta;
  sliceData: Record<string, unknown>;
  lineage: LineageInspectionPayload | null;
  deepLinkUrl: string;
  llmCalls: 0;
}

export function deriveIntelligenceChartVersion(params: {
  natalCacheIdentityHash: string;
  engineBundleVersion: string;
  profileUpdatedAt?: string | null;
}): string {
  const hashPrefix = String(params.natalCacheIdentityHash || '').slice(0, 16);
  const rev = String(params.profileUpdatedAt || 'v0').trim() || 'v0';
  return `${params.engineBundleVersion}:${hashPrefix}:${rev}`;
}

export function doesChartVersionMatch(params: {
  expectedChartVersion?: string | null;
  actualChartVersion: string;
  natalCacheIdentityHash: string;
  engineBundleVersion: string;
}): boolean {
  const expected = String(params.expectedChartVersion || '').trim();
  if (!expected) return true;
  if (expected === params.actualChartVersion) return true;

  const shortHash = String(params.natalCacheIdentityHash || '').slice(0, 16);
  if (expected === params.natalCacheIdentityHash || (shortHash && expected === shortHash)) {
    return true;
  }
  const bundlePrefix = `${params.engineBundleVersion}:${shortHash}`;
  if (expected === bundlePrefix || expected === params.engineBundleVersion) {
    return true;
  }
  return false;
}

function isValidSliceKey(val: string | undefined | null): val is ChartIntelligenceSliceKey {
  if (!val) return false;
  return (CHART_INTELLIGENCE_SLICE_KEYS as readonly string[]).includes(val);
}

export function resolveEntityRefNavigation(params: {
  entityRef: string;
  sliceKey?: string | null;
  pillarId?: string | null;
  viewId?: string | null;
  presetLens?: string | null;
}): EntityRefNavigationTarget | null {
  const rawRef = String(params.entityRef || '').trim();
  if (!rawRef) return null;

  const colonIdx = rawRef.indexOf(':');
  const kind = colonIdx > 0 ? rawRef.slice(0, colonIdx).trim().toLowerCase() : 'overview';
  const entityId = colonIdx > 0 ? rawRef.slice(colonIdx + 1).trim() : rawRef;
  if (!entityId) return null;

  let sliceKey: ChartIntelligenceSliceKey = 'overview';
  let pillarId = 'overview';
  let viewId = 'chart-intelligence-overview';
  let presetLens: string | undefined;

  switch (kind) {
    case 'planet':
      sliceKey = 'planets';
      pillarId = 'planets';
      viewId = 'planet-by-planet-explorer';
      presetLens = 'explorer';
      break;
    case 'ascendant':
      sliceKey = 'ascendant';
      pillarId = 'ascendant';
      viewId = 'ascendant-profile';
      break;
    case 'house':
      sliceKey = 'houses';
      pillarId = 'houses';
      viewId = 'house-overview';
      break;
    case 'varga':
      sliceKey = 'vargas';
      pillarId = 'divisional';
      viewId = 'cross-divisional-comparison';
      presetLens = 'd1_d9';
      break;
    case 'domain': {
      sliceKey = 'domains';
      pillarId = 'domains';
      const domainMatch = DOMAIN_VIEW_BY_ID[entityId.toLowerCase()];
      viewId = domainMatch ? domainMatch.viewId : 'life-domain-overview';
      if (domainMatch) presetLens = domainMatch.presetLens;
      break;
    }
    case 'yoga':
    case 'config':
      sliceKey = 'yogas_doshas';
      pillarId = entityId.toLowerCase().includes('dosha') ? 'doshas' : 'yogas';
      viewId =
        pillarId === 'doshas' ? 'dosha-inventory' : 'qualified-yoga-inventory';
      presetLens = pillarId === 'doshas' ? 'doshas' : 'yogas';
      break;
    case 'dosha':
      sliceKey = 'yogas_doshas';
      pillarId = 'doshas';
      viewId = 'dosha-inventory';
      presetLens = 'doshas';
      break;
    case 'modification':
      sliceKey = 'modifications';
      pillarId = 'doshas';
      viewId = 'cancellation-mitigation';
      presetLens = 'cancellation';
      break;
    case 'conflict':
      sliceKey = 'conflicts';
      pillarId = 'evidence';
      viewId = 'conflict-reconciliation';
      break;
    case 'pathway':
      sliceKey = 'deliverability';
      pillarId = 'functional';
      viewId = 'functional-expression-pathways';
      break;
    case 'cluster':
    case 'bottleneck':
    case 'scc':
    case 'him':
      sliceKey = 'structural';
      pillarId = 'structural';
      viewId = 'criticality-bottlenecks';
      break;
    case 'integrity':
      sliceKey = 'dependability';
      pillarId = 'evidence';
      viewId = 'birth-data-dependability';
      break;
    case 'period':
    case 'transit':
      sliceKey = 'temporal';
      pillarId = 'timing';
      viewId = 'current-period-overview';
      break;
    case 'phase':
      sliceKey = 'temporal';
      pillarId = 'timing';
      viewId = 'period-lord-deliverability';
      break;
    case 'window':
      sliceKey = 'temporal';
      pillarId = 'timing';
      viewId = 'convergence-and-windows';
      break;
    case 'oar':
      sliceKey = 'lab_refinements';
      pillarId = 'laboratory';
      viewId = 'refinements';
      break;
    default:
      sliceKey = 'overview';
      pillarId = 'overview';
      viewId = 'chart-intelligence-overview';
      break;
  }

  // Respect explicit overrides if provided and valid
  const overrideSlice = typeof params.sliceKey === 'string' ? params.sliceKey.trim() : '';
  if (overrideSlice && isValidSliceKey(overrideSlice)) {
    sliceKey = overrideSlice;
  }
  const overridePillar = typeof params.pillarId === 'string' ? params.pillarId.trim() : '';
  if (overridePillar) {
    pillarId = overridePillar;
  }
  const overrideView = typeof params.viewId === 'string' ? params.viewId.trim() : '';
  if (overrideView) {
    viewId = overrideView;
  }
  const overrideLens = typeof params.presetLens === 'string' ? params.presetLens.trim() : '';
  if (overrideLens) {
    presetLens = overrideLens;
  }

  return {
    canonicalUri: colonIdx > 0 ? `${kind}:${entityId}` : rawRef,
    kind,
    entityId,
    sliceKey,
    pillarId,
    viewId,
    ...(presetLens ? { presetLens } : {}),
  };
}

export function authorizeEntityRefAccess(params: {
  requester: PolicyUserShape | null | undefined;
  profileOwnerUserId: string;
  target: EntityRefNavigationTarget | null;
  requestedLabMode?: boolean;
}): EntityRefAuthorizationResult {
  if (!params.requester?.id) {
    return {
      authorized: false,
      statusCode: 403,
      code: 'AUTH_REQUIRED',
      error: 'Authentication is required to inspect chart entities.',
    };
  }

  if (params.requester.account_status === 'suspended') {
    return {
      authorized: false,
      statusCode: 403,
      code: 'ACCOUNT_SUSPENDED',
      error: 'Account is suspended.',
    };
  }

  if (params.profileOwnerUserId !== params.requester.id) {
    return {
      authorized: false,
      statusCode: 403,
      code: 'PROFILE_FORBIDDEN',
      error: 'Access denied: you do not have permission to inspect another user’s chart.',
    };
  }

  if (!params.target) {
    return {
      authorized: false,
      statusCode: 400,
      code: 'INVALID_ENTITY_REF',
      error: 'Missing or invalid entityRef parameter.',
    };
  }

  const targetsLab =
    params.target.canonicalUri.startsWith('oar:') ||
    params.target.kind === 'oar' ||
    params.target.pillarId === 'laboratory' ||
    isAdminOnlySlice(params.target.sliceKey) ||
    params.requestedLabMode === true;

  if (targetsLab && !params.requester.is_admin) {
    return {
      authorized: false,
      statusCode: 403,
      code: 'ADMIN_LAB_FORBIDDEN',
      error: 'Laboratory diagnostics and OAR refinement entities are restricted to administrators.',
    };
  }

  return { authorized: true, statusCode: 200 };
}

export function buildEntityRefDeepLinkUrl(params: {
  profileId: string;
  target: EntityRefNavigationTarget;
  targetDateIso: string;
  houseFrame: ChartIntelligenceHouseFrame;
}): string {
  const q = new URLSearchParams({
    profileId: params.profileId,
    entityRef: params.target.canonicalUri,
    targetDateIso: params.targetDateIso,
    houseFrame: params.houseFrame,
  });
  return `/app/intelligence/${encodeURIComponent(params.target.pillarId)}/${encodeURIComponent(
    params.target.viewId
  )}?${q.toString()}`;
}

export function resolveDeterministicEntityRefBundle(params: {
  requester: PolicyUserShape | null | undefined;
  profileOwnerUserId: string;
  profileId: string;
  profileUpdatedAt?: string | null;
  engine: ChartIntelligenceEngineResult;
  cache: ChartIntelligenceCacheMeta;
  houseFrame: ChartIntelligenceHouseFrame;
  targetDateIso: string;
  entityRef: string;
  sliceKey?: string | null;
  pillarId?: string | null;
  viewId?: string | null;
  presetLens?: string | null;
  expectedChartVersion?: string | null;
  requestedLabMode?: boolean;
}):
  | { authorized: true; bundle: ResolvedEntityRefBundle }
  | { authorized: false; statusCode: 400 | 403 | 409; code: string; error: string } {
  const target = resolveEntityRefNavigation({
    entityRef: params.entityRef,
    sliceKey: params.sliceKey,
    pillarId: params.pillarId,
    viewId: params.viewId,
    presetLens: params.presetLens,
  });

  const authCheck = authorizeEntityRefAccess({
    requester: params.requester,
    profileOwnerUserId: params.profileOwnerUserId,
    target,
    requestedLabMode: params.requestedLabMode,
  });

  if (!authCheck.authorized || !target) {
    return {
      authorized: false,
      statusCode: (authCheck.statusCode === 400 ? 400 : 403) as 400 | 403,
      code: authCheck.code || 'FORBIDDEN',
      error: authCheck.error || 'Access denied.',
    };
  }

  const actualChartVersion = deriveIntelligenceChartVersion({
    natalCacheIdentityHash: params.engine.natalCacheIdentityHash,
    engineBundleVersion: params.cache.engineBundleVersion,
    profileUpdatedAt: params.profileUpdatedAt,
  });

  if (
    !doesChartVersionMatch({
      expectedChartVersion: params.expectedChartVersion,
      actualChartVersion,
      natalCacheIdentityHash: params.engine.natalCacheIdentityHash,
      engineBundleVersion: params.cache.engineBundleVersion,
    })
  ) {
    return {
      authorized: false,
      statusCode: 409,
      code: 'CHART_VERSION_MISMATCH',
      error: `Expected chartVersion "${params.expectedChartVersion}", but current server chartVersion is "${actualChartVersion}".`,
    };
  }

  const laboratoryActive = Boolean(params.requester?.is_admin) && params.requestedLabMode === true;

  const projectedSlice = projectChartIntelligenceSlice(params.engine, target.sliceKey, {
    houseFrame: params.houseFrame,
    laboratoryActive,
  });

  const lineageIndex = buildLineageIndex(params.engine, { laboratoryActive });
  const lineage = resolveLineageEntity(lineageIndex, target.canonicalUri, {
    laboratoryActive,
  });

  const deepLinkUrl = buildEntityRefDeepLinkUrl({
    profileId: params.profileId,
    target,
    targetDateIso: params.targetDateIso,
    houseFrame: params.houseFrame,
  });

  return {
    authorized: true,
    bundle: {
      contractVersion: ENTITY_REF_CONTRACT_VERSION,
      profileId: params.profileId,
      chartVersion: actualChartVersion,
      natalCacheIdentityHash: params.engine.natalCacheIdentityHash,
      engineBundleVersion: params.cache.engineBundleVersion,
      houseFrame: params.houseFrame,
      targetDateIso: params.targetDateIso,
      laboratoryActive,
      entityRef: target.canonicalUri,
      resolved: target,
      epistemic: projectedSlice.epistemic,
      bridge: params.engine.bridge.bridgeReport,
      cache: params.cache,
      sliceData: projectedSlice.data,
      lineage,
      deepLinkUrl,
      llmCalls: 0,
    },
  };
}
