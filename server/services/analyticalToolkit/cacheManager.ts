/**
 * CosmicCouncil Analytical Toolkit Gateway (DEV10 / Phase P2) — C1–C4 Cache Manager
 *
 * Implements deterministic shared caching across C1–C4 scopes:
 *  - C1: Foundational Chart & Evidence Cache (wrapped via chartIntelligence/snapshotCache)
 *  - C2: Structural, Quantitative & Natal Deliverability Cache (natalCacheIdentityHash)
 *  - C3: Shared Temporal Chronology & Transit Snapshot Cache (temporalCacheIdentityHash)
 *  - C4: Deterministic Tool Execution Cache (chartVersion + ruleVersions + methodology
 *        + normalized params + retrievalDepth + houseFrame + temporalHorizon + conventions,
 *        plus astrologerRef/contextVersion ONLY when provided for interpretive scoping).
 *
 * Private user/astrologer conversation memory (C5) is strictly excluded from C1–C4.
 *
 * Pure TypeScript / Web-standard module (ZERO `node:*` imports; Cloudflare Workers safe).
 */

import type { K10AdjudicationBundle } from '../analyticalKernel';
import type {
  T01TemporalFoundationResult,
  T02PeriodIntelligenceResult,
  T03TransitEngineResult,
  T04ActivationEngineResult,
} from '../analyticalKernel/t01Types';
import { sha256Hex } from '../analyticalKernel/lineage';
import {
  getCachedNatalBundle,
  getCachedSnapshotRecord,
  getCachedTemporalResult,
  invalidateProfileChartIntelligenceCache,
  setCachedNatalBundle,
  setCachedSnapshotRecord,
  setCachedTemporalResult,
} from '../chartIntelligence/snapshotCache';
import { ANALYTICAL_TOOLKIT_VERSION } from './types';
import type {
  AnalyticalToolFamilyId,
  AnalyticalToolRequest,
  AnalyticalToolResponse,
  CacheScopeLevel,
  RetrievalDepth,
} from './types';

interface TimedToolkitEntry<T> {
  value: T;
  profileId: string;
  expiresAt: number;
}

const TOOL_RESPONSE_TTL_MS = 5 * 60 * 1000;
const K10_BUNDLE_TTL_MS = 10 * 60 * 1000;
const T01_T04_BUNDLE_TTL_MS = 5 * 60 * 1000;
const MAX_TOOL_RESPONSE_ENTRIES = 256;
const MAX_K10_ENTRIES = 64;
const MAX_T01_T04_ENTRIES = 96;

import type {
  T05DynamicDomainsAndPhasesResult,
  T06ConvergenceEngineResult,
  T07WindowsAndPursuitResult,
  T08TemporalAdjudicationResult,
} from '../analyticalKernel';

export interface CachedT01ToT04DynamicBundle {
  cacheKey: string;
  t01: T01TemporalFoundationResult;
  t02: T02PeriodIntelligenceResult;
  t03: T03TransitEngineResult;
  t04: T04ActivationEngineResult;
  t05?: T05DynamicDomainsAndPhasesResult;
  t06ByScope?: Map<string, T06ConvergenceEngineResult>;
  t07ByScope?: Map<string, T07WindowsAndPursuitResult>;
  t08ByScope?: Map<string, T08TemporalAdjudicationResult>;
}

const c4ResponseCache = new Map<string, TimedToolkitEntry<AnalyticalToolResponse>>();
const k10BundleCache = new Map<string, TimedToolkitEntry<K10AdjudicationBundle>>();
const c3DynamicTemporalCache = new Map<string, TimedToolkitEntry<CachedT01ToT04DynamicBundle>>();

function readTimedLru<T>(cache: Map<string, TimedToolkitEntry<T>>, key: string): T | null {
  const entry = cache.get(key);
  if (!entry) return null;
  if (Date.now() > entry.expiresAt) {
    cache.delete(key);
    return null;
  }
  cache.delete(key);
  cache.set(key, entry);
  return entry.value;
}

function writeTimedLru<T>(
  cache: Map<string, TimedToolkitEntry<T>>,
  key: string,
  value: T,
  profileId: string,
  ttlMs: number,
  maxSize: number
): void {
  if (cache.has(key)) {
    cache.delete(key);
  }
  while (cache.size >= maxSize) {
    const oldest = cache.keys().next().value;
    if (oldest === undefined) break;
    cache.delete(oldest);
  }
  cache.set(key, {
    value,
    profileId,
    expiresAt: Date.now() + ttlMs,
  });
}

function stableNormalize(val: unknown): unknown {
  if (val === null || val === undefined) return null;
  if (Array.isArray(val)) return val.map(stableNormalize);
  if (typeof val === 'object') {
    const src = val as Record<string, unknown>;
    const sorted: Record<string, unknown> = {};
    for (const k of Object.keys(src).sort()) {
      const v = src[k];
      if (v !== undefined) sorted[k] = stableNormalize(v);
    }
    return sorted;
  }
  return val;
}

export function resolveCacheScopeForTool(family: AnalyticalToolFamilyId): CacheScopeLevel {
  if (family === 'AT01') return 'C1';
  if (family === 'AT06') return 'C3';
  if (family === 'AT07' || family === 'AT08') return 'C4';
  return 'C2';
}

export interface BuildC4CacheKeyInput {
  profileId: string;
  chartVersion: string;
  natalCacheIdentityHash: string;
  temporalCacheIdentityHash: string;
  toolId: string;
  retrievalDepth: RetrievalDepth;
  houseFrame: string;
  referenceDateIso: string;
  request: AnalyticalToolRequest;
  conventions: {
    ayanamsa: string;
    nodeConvention: string;
    canonicalStrengthStatus: string;
  };
  ruleVersions: string;
}

export function buildDeterministicToolkitCacheKey(input: BuildC4CacheKeyInput): string {
  const { request } = input;
  const payload = stableNormalize({
    toolkitVersion: ANALYTICAL_TOOLKIT_VERSION,
    ruleVersions: input.ruleVersions,
    profileId: input.profileId,
    chartVersion: input.chartVersion,
    natalHash: input.natalCacheIdentityHash,
    temporalHash: input.temporalCacheIdentityHash,
    toolId: input.toolId,
    retrievalDepth: input.retrievalDepth,
    houseFrame: input.houseFrame,
    referenceDateIso: input.referenceDateIso,
    methodology: request.methodology ?? null,
    dimension: request.dimension ?? null,
    subject: request.subject ?? null,
    subjects: request.subjects ?? null,
    targetHouse: request.targetHouse ?? null,
    targetHouses: request.targetHouses ?? null,
    division: request.division ?? null,
    configurationId: request.configurationId ?? null,
    domainId: request.domainId ?? null,
    propositionRef: request.propositionRef ?? null,
    hypothesisClaim: request.hypothesisClaim ?? null,
    hasExternalFindings: Boolean(request.externalFindings && request.externalFindings.length > 0),
    temporalHorizon: request.temporalInput?.horizon ?? null,
    targetUtcIso: request.temporalInput?.targetUtcIso ?? null,
    ianaTimezone: request.temporalInput?.ianaTimezone ?? null,
    dashaYearBasis:
      request.temporalInput?.dashaYearConventionId ??
      request.temporalInput?.dashaYearConventionDays ??
      null,
    ephemerisSeriesSignature: request.temporalInput?.ephemerisSeries
      ? {
          seriesId: request.temporalInput.ephemerisSeries.seriesId,
          providerSource: request.temporalInput.ephemerisSeries.providerSource,
          provenance: request.temporalInput.ephemerisSeries.provenance ?? null,
          precisionClass: request.temporalInput.ephemerisSeries.precisionClass,
          instantsCount: request.temporalInput.ephemerisSeries.instants.length,
          rangeStartUtcIso: request.temporalInput.ephemerisSeries.rangeStartUtcIso,
          rangeEndUtcExclusiveIso: request.temporalInput.ephemerisSeries.rangeEndUtcExclusiveIso,
        }
      : null,
    conventions: input.conventions,
    temporalEvaluationInput: request.temporalEvaluationInput ?? null,
    params: request.params ?? null,
    // C4 astrologer isolation: ONLY included when caller specifies astrologerRef/contextVersion
    astrologerRef: request.astrologerRef ?? null,
    contextVersion: request.contextVersion ?? null,
  });

  return `c4_${sha256Hex(JSON.stringify(payload)).slice(0, 32)}`;
}

export function getCachedToolkitResponse(cacheKey: string): AnalyticalToolResponse | null {
  return readTimedLru(c4ResponseCache, cacheKey);
}

export function setCachedToolkitResponse(
  cacheKey: string,
  profileId: string,
  response: AnalyticalToolResponse
): void {
  writeTimedLru(
    c4ResponseCache,
    cacheKey,
    response,
    profileId,
    TOOL_RESPONSE_TTL_MS,
    MAX_TOOL_RESPONSE_ENTRIES
  );
}

export function getCachedK10Adjudication(key: string): K10AdjudicationBundle | null {
  return readTimedLru(k10BundleCache, key);
}

export function setCachedK10Adjudication(
  key: string,
  profileId: string,
  bundle: K10AdjudicationBundle
): void {
  writeTimedLru(k10BundleCache, key, bundle, profileId, K10_BUNDLE_TTL_MS, MAX_K10_ENTRIES);
}

export function getCachedT01ToT04Bundle(key: string): CachedT01ToT04DynamicBundle | null {
  return readTimedLru(c3DynamicTemporalCache, key);
}

export function setCachedT01ToT04Bundle(
  key: string,
  profileId: string,
  bundle: CachedT01ToT04DynamicBundle
): void {
  writeTimedLru(
    c3DynamicTemporalCache,
    key,
    bundle,
    profileId,
    T01_T04_BUNDLE_TTL_MS,
    MAX_T01_T04_ENTRIES
  );
}

export function invalidateToolkitProfileCache(profileId: string): void {
  invalidateProfileChartIntelligenceCache(profileId);
  for (const [key, entry] of c4ResponseCache.entries()) {
    if (entry.profileId === profileId) c4ResponseCache.delete(key);
  }
  for (const [key, entry] of k10BundleCache.entries()) {
    if (entry.profileId === profileId) k10BundleCache.delete(key);
  }
  for (const [key, entry] of c3DynamicTemporalCache.entries()) {
    if (entry.profileId === profileId) c3DynamicTemporalCache.delete(key);
  }
}

export function getToolkitCacheStats(): {
  c4EntriesCount: number;
  k10EntriesCount: number;
  c3T01T04EntriesCount: number;
} {
  return {
    c4EntriesCount: c4ResponseCache.size,
    k10EntriesCount: k10BundleCache.size,
    c3T01T04EntriesCount: c3DynamicTemporalCache.size,
  };
}

export {
  getCachedNatalBundle,
  setCachedNatalBundle,
  getCachedSnapshotRecord,
  setCachedSnapshotRecord,
  getCachedTemporalResult,
  setCachedTemporalResult,
};
