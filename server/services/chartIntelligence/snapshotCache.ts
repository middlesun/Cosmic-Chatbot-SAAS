/**
 * Chart Intelligence (DEV08-B) — Two-Tier Memory + Snapshot Cache Manager
 *
 * Manages bounded short-TTL in-memory LRU caches for:
 *  1. Natal Bundles (Bridged V2 + K01–K07 + Q01–Q08 + K08)
 *  2. Pre-projected Snapshot Records (Summary + Natal Slices + Lineage Index)
 *  3. Temporal Engine Results (K09 Chronology + Transits + Convergence for `targetDateIso`)
 *
 * Pure TypeScript / Web-standard module (zero Node built-ins; Cloudflare Workers safe).
 */

import type { ChartIntelligenceEngineResult, ChartIntelligenceNatalBundle } from './pipelineRunner';
import type { ChartIntelligenceSnapshotRecord } from './types';

interface TimedCacheEntry<T> {
  value: T;
  expiresAt: number;
  profileId: string;
}

const NATAL_BUNDLE_TTL_MS = 10 * 60 * 1000;
const SNAPSHOT_RECORD_TTL_MS = 10 * 60 * 1000;
const TEMPORAL_RESULT_TTL_MS = 5 * 60 * 1000;

const MAX_NATAL_BUNDLES = 32;
const MAX_SNAPSHOT_RECORDS = 48;
const MAX_TEMPORAL_RESULTS = 96;

const natalBundleCache = new Map<string, TimedCacheEntry<ChartIntelligenceNatalBundle>>();
const snapshotRecordCache = new Map<string, TimedCacheEntry<ChartIntelligenceSnapshotRecord>>();
const temporalResultCache = new Map<string, TimedCacheEntry<ChartIntelligenceEngineResult>>();

function readFromLru<T>(cache: Map<string, TimedCacheEntry<T>>, key: string): T | null {
  const entry = cache.get(key);
  if (!entry) return null;
  if (Date.now() > entry.expiresAt) {
    cache.delete(key);
    return null;
  }
  // Refresh LRU order
  cache.delete(key);
  cache.set(key, entry);
  return entry.value;
}

function writeToLru<T>(
  cache: Map<string, TimedCacheEntry<T>>,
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
    const oldestKey = cache.keys().next().value;
    if (oldestKey === undefined) break;
    cache.delete(oldestKey);
  }
  cache.set(key, {
    value,
    profileId,
    expiresAt: Date.now() + ttlMs,
  });
}

export function buildNatalMemoryKey(
  profileId: string,
  profileUpdatedAt: string,
  engineBundleVersion: string
): string {
  return `${profileId}::${profileUpdatedAt || '0'}::${engineBundleVersion}`;
}

export function buildTemporalMemoryKey(
  natalCacheIdentityHash: string,
  targetDateIso: string,
  temporalVariantKey = 'default'
): string {
  return `${natalCacheIdentityHash}::${targetDateIso}::${temporalVariantKey}`;
}

export function getCachedNatalBundle(
  profileId: string,
  profileUpdatedAt: string,
  engineBundleVersion: string
): ChartIntelligenceNatalBundle | null {
  return readFromLru(
    natalBundleCache,
    buildNatalMemoryKey(profileId, profileUpdatedAt, engineBundleVersion)
  );
}

export function setCachedNatalBundle(bundle: ChartIntelligenceNatalBundle): void {
  const key = buildNatalMemoryKey(
    bundle.profileId,
    bundle.profileUpdatedAt,
    bundle.engineBundleVersion
  );
  writeToLru(
    natalBundleCache,
    key,
    bundle,
    bundle.profileId,
    NATAL_BUNDLE_TTL_MS,
    MAX_NATAL_BUNDLES
  );
}

export function getCachedSnapshotRecord(
  profileId: string,
  profileUpdatedAt: string,
  engineBundleVersion: string
): ChartIntelligenceSnapshotRecord | null {
  return readFromLru(
    snapshotRecordCache,
    buildNatalMemoryKey(profileId, profileUpdatedAt, engineBundleVersion)
  );
}

export function setCachedSnapshotRecord(
  profileUpdatedAt: string,
  record: ChartIntelligenceSnapshotRecord
): void {
  const key = buildNatalMemoryKey(
    record.profileId,
    profileUpdatedAt,
    record.engineBundleVersion
  );
  writeToLru(
    snapshotRecordCache,
    key,
    record,
    record.profileId,
    SNAPSHOT_RECORD_TTL_MS,
    MAX_SNAPSHOT_RECORDS
  );
}

export function getCachedTemporalResult(
  natalCacheIdentityHash: string,
  targetDateIso: string,
  temporalVariantKey = 'default'
): ChartIntelligenceEngineResult | null {
  return readFromLru(
    temporalResultCache,
    buildTemporalMemoryKey(natalCacheIdentityHash, targetDateIso, temporalVariantKey)
  );
}

export function setCachedTemporalResult(
  result: ChartIntelligenceEngineResult,
  temporalVariantKey = 'default'
): void {
  const key = buildTemporalMemoryKey(
    result.natalCacheIdentityHash,
    result.targetDateIso,
    temporalVariantKey
  );
  writeToLru(
    temporalResultCache,
    key,
    result,
    result.profileId,
    TEMPORAL_RESULT_TTL_MS,
    MAX_TEMPORAL_RESULTS
  );
}

export function invalidateProfileChartIntelligenceCache(profileId: string): void {
  for (const [key, entry] of natalBundleCache.entries()) {
    if (entry.profileId === profileId) natalBundleCache.delete(key);
  }
  for (const [key, entry] of snapshotRecordCache.entries()) {
    if (entry.profileId === profileId) snapshotRecordCache.delete(key);
  }
  for (const [key, entry] of temporalResultCache.entries()) {
    if (entry.profileId === profileId) temporalResultCache.delete(key);
  }
}
