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
import type {
  BridgeProvenanceReport,
  ChartIntelligenceHouseFrame,
  ChartIntelligenceSnapshotRecord,
  LineageInspectionPayload,
  NatalTemporalCore,
  ProjectedSliceSerialized,
} from './types';

export interface SnapshotCacheRevisionHints {
  birthInputRevision?: string | null;
  chartInputRevision?: string | null;
  analyticalUpdatedAt?: string | null;
}

interface TimedCacheEntry<T> {
  value: T;
  expiresAt: number;
  profileId: string;
  birthInputRevision?: string | null;
  chartInputRevision?: string | null;
  analyticalUpdatedAt?: string | null;
}

export interface CachedSelectiveSliceRecord {
  natalCacheIdentityHash: string;
  engineBundleVersion: string;
  profileUpdatedAt?: string | null;
  birthInputRevision?: string | null;
  chartInputRevision?: string | null;
  analyticalUpdatedAt?: string | null;
  bridgeReport: BridgeProvenanceReport;
  updatedAtUtc: string;
  slice: ProjectedSliceSerialized;
}

const NATAL_BUNDLE_TTL_MS = 10 * 60 * 1000;
const SNAPSHOT_RECORD_TTL_MS = 10 * 60 * 1000;
const TEMPORAL_RESULT_TTL_MS = 5 * 60 * 1000;
const SELECTIVE_SLICE_TTL_MS = 10 * 60 * 1000;
const NATAL_TEMPORAL_CORE_TTL_MS = 10 * 60 * 1000;
const LINEAGE_ENTRY_TTL_MS = 10 * 60 * 1000;

const MAX_NATAL_BUNDLES = 32;
const MAX_SNAPSHOT_RECORDS = 48;
const MAX_TEMPORAL_RESULTS = 96;
const MAX_SELECTIVE_SLICES = 256;
const MAX_NATAL_TEMPORAL_CORES = 64;
const MAX_LINEAGE_ENTRIES = 256;

const natalBundleCache = new Map<string, TimedCacheEntry<ChartIntelligenceNatalBundle>>();
const snapshotRecordCache = new Map<string, TimedCacheEntry<ChartIntelligenceSnapshotRecord>>();
const temporalResultCache = new Map<string, TimedCacheEntry<ChartIntelligenceEngineResult>>();
const selectiveSliceCache = new Map<string, TimedCacheEntry<CachedSelectiveSliceRecord>>();
const natalTemporalCoreCache = new Map<string, TimedCacheEntry<NatalTemporalCore>>();
const lineageEntryCache = new Map<string, TimedCacheEntry<LineageInspectionPayload>>();

function areCacheTimestampsEquivalent(a: string, b: string): boolean {
  if (a === b) return true;
  if (!a || !b) return false;
  const msA = Date.parse(a);
  const msB = Date.parse(b);
  return Number.isFinite(msA) && Number.isFinite(msB) && msA === msB;
}

function revisionsMatch(
  entry: {
    birthInputRevision?: string | null;
    chartInputRevision?: string | null;
    analyticalUpdatedAt?: string | null;
  },
  hints?: SnapshotCacheRevisionHints | null
): boolean {
  if (!hints) return true;
  const expectedAnalytical =
    typeof hints.analyticalUpdatedAt === 'string' ? hints.analyticalUpdatedAt.trim() : '';
  if (expectedAnalytical) {
    const entryAnalytical =
      typeof entry.analyticalUpdatedAt === 'string' ? entry.analyticalUpdatedAt.trim() : '';
    if (!entryAnalytical) return false;
    const msEntry = Date.parse(entryAnalytical);
    const msExpected = Date.parse(expectedAnalytical);
    if (Number.isFinite(msEntry) && Number.isFinite(msExpected)) {
      if (msEntry < msExpected) return false;
    } else if (!areCacheTimestampsEquivalent(entryAnalytical, expectedAnalytical)) {
      return false;
    }
  }
  if (
    hints.birthInputRevision &&
    entry.birthInputRevision &&
    hints.birthInputRevision !== entry.birthInputRevision
  ) {
    return false;
  }
  if (
    hints.chartInputRevision &&
    entry.chartInputRevision &&
    hints.chartInputRevision !== entry.chartInputRevision
  ) {
    return false;
  }
  return true;
}

function readFromLru<T>(
  cache: Map<string, TimedCacheEntry<T>>,
  key: string,
  hints?: SnapshotCacheRevisionHints | null
): T | null {
  const entry = cache.get(key);
  if (!entry) return null;
  if (Date.now() > entry.expiresAt) {
    cache.delete(key);
    return null;
  }
  if (!revisionsMatch(entry, hints)) {
    return null;
  }
  // Refresh LRU order
  cache.delete(key);
  cache.set(key, entry);
  return entry.value;
}

function readWithRevisionFallback<T>(
  cache: Map<string, TimedCacheEntry<T>>,
  primaryKey: string,
  revisionKeys: string[],
  hints?: SnapshotCacheRevisionHints | null
): T | null {
  const direct = readFromLru(cache, primaryKey, hints);
  if (direct) return direct;
  for (const revKey of revisionKeys) {
    const byRev = readFromLru(cache, revKey, hints);
    if (byRev) return byRev;
  }
  return null;
}

function writeToLru<T>(
  cache: Map<string, TimedCacheEntry<T>>,
  key: string,
  value: T,
  profileId: string,
  ttlMs: number,
  maxSize: number,
  revisions?: SnapshotCacheRevisionHints | null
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
    birthInputRevision: revisions?.birthInputRevision ?? null,
    chartInputRevision: revisions?.chartInputRevision ?? null,
    analyticalUpdatedAt: revisions?.analyticalUpdatedAt ?? null,
  });
}

function collectRevisionKeys(
  prefix: string,
  suffix: string,
  revisions?: SnapshotCacheRevisionHints | null
): string[] {
  const keys: string[] = [];
  if (revisions?.chartInputRevision) {
    keys.push(`${prefix}::rev:${revisions.chartInputRevision}::${suffix}`);
  } else if (revisions?.birthInputRevision) {
    keys.push(`${prefix}::rev:${revisions.birthInputRevision}::${suffix}`);
  }
  return keys;
}

function writeAllKeysToLru<T>(
  cache: Map<string, TimedCacheEntry<T>>,
  primaryKey: string,
  prefix: string,
  suffix: string,
  value: T,
  profileId: string,
  ttlMs: number,
  maxSize: number,
  revisions?: SnapshotCacheRevisionHints | null
): void {
  writeToLru(cache, primaryKey, value, profileId, ttlMs, maxSize, revisions);
  if (revisions?.chartInputRevision) {
    writeToLru(
      cache,
      `${prefix}::rev:${revisions.chartInputRevision}::${suffix}`,
      value,
      profileId,
      ttlMs,
      maxSize,
      revisions
    );
  }
  if (revisions?.birthInputRevision) {
    writeToLru(
      cache,
      `${prefix}::rev:${revisions.birthInputRevision}::${suffix}`,
      value,
      profileId,
      ttlMs,
      maxSize,
      revisions
    );
  }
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

export function buildSelectiveSliceMemoryKey(
  profileId: string,
  profileUpdatedAt: string,
  engineBundleVersion: string,
  sliceKey: string,
  houseFrame: ChartIntelligenceHouseFrame
): string {
  return `${profileId}::${profileUpdatedAt || '0'}::${engineBundleVersion}::${houseFrame}::${sliceKey}`;
}

export function buildLineageEntryMemoryKey(
  profileId: string,
  profileUpdatedAt: string,
  engineBundleVersion: string,
  entityRef: string
): string {
  return `${profileId}::${profileUpdatedAt || '0'}::${engineBundleVersion}::${entityRef}`;
}

export function getCachedNatalBundle(
  profileId: string,
  profileUpdatedAt: string,
  engineBundleVersion: string,
  revisions?: SnapshotCacheRevisionHints | null
): ChartIntelligenceNatalBundle | null {
  return readWithRevisionFallback(
    natalBundleCache,
    buildNatalMemoryKey(profileId, profileUpdatedAt, engineBundleVersion),
    collectRevisionKeys(profileId, engineBundleVersion, revisions),
    revisions
  );
}

export function setCachedNatalBundle(bundle: ChartIntelligenceNatalBundle): void {
  const revisions: SnapshotCacheRevisionHints = {
    birthInputRevision: bundle.birthInputRevision ?? null,
    chartInputRevision: bundle.chartInputRevision ?? null,
    analyticalUpdatedAt: bundle.profileUpdatedAt || null,
  };
  const key = buildNatalMemoryKey(
    bundle.profileId,
    bundle.profileUpdatedAt,
    bundle.engineBundleVersion
  );
  writeAllKeysToLru(
    natalBundleCache,
    key,
    bundle.profileId,
    bundle.engineBundleVersion,
    bundle,
    bundle.profileId,
    NATAL_BUNDLE_TTL_MS,
    MAX_NATAL_BUNDLES,
    revisions
  );
}

export function getCachedSnapshotRecord(
  profileId: string,
  profileUpdatedAt: string,
  engineBundleVersion: string,
  revisions?: SnapshotCacheRevisionHints | null
): ChartIntelligenceSnapshotRecord | null {
  return readWithRevisionFallback(
    snapshotRecordCache,
    buildNatalMemoryKey(profileId, profileUpdatedAt, engineBundleVersion),
    collectRevisionKeys(profileId, engineBundleVersion, revisions),
    revisions
  );
}

export function setCachedSnapshotRecord(
  profileUpdatedAt: string,
  record: ChartIntelligenceSnapshotRecord
): void {
  const revisions: SnapshotCacheRevisionHints = {
    birthInputRevision:
      record.birthInputRevision ?? record.natalTemporalCore?.birthInputRevision ?? null,
    chartInputRevision:
      record.chartInputRevision ?? record.natalTemporalCore?.chartInputRevision ?? null,
    analyticalUpdatedAt: record.natalTemporalCore?.profileUpdatedAt || profileUpdatedAt || null,
  };
  const key = buildNatalMemoryKey(
    record.profileId,
    profileUpdatedAt,
    record.engineBundleVersion
  );
  writeAllKeysToLru(
    snapshotRecordCache,
    key,
    record.profileId,
    record.engineBundleVersion,
    record,
    record.profileId,
    SNAPSHOT_RECORD_TTL_MS,
    MAX_SNAPSHOT_RECORDS,
    revisions
  );
  if (record.natalTemporalCore) {
    setCachedNatalTemporalCore(record.natalTemporalCore);
  }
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
    MAX_TEMPORAL_RESULTS,
    {
      birthInputRevision: result.birthInputRevision ?? null,
      chartInputRevision: result.chartInputRevision ?? null,
    }
  );
}

export function getCachedSelectiveSlice(
  profileId: string,
  profileUpdatedAt: string,
  engineBundleVersion: string,
  sliceKey: string,
  houseFrame: ChartIntelligenceHouseFrame,
  revisions?: SnapshotCacheRevisionHints | null
): CachedSelectiveSliceRecord | null {
  return readWithRevisionFallback(
    selectiveSliceCache,
    buildSelectiveSliceMemoryKey(profileId, profileUpdatedAt, engineBundleVersion, sliceKey, houseFrame),
    collectRevisionKeys(profileId, `${engineBundleVersion}::${houseFrame}::${sliceKey}`, revisions),
    revisions
  );
}

export function setCachedSelectiveSlice(
  profileId: string,
  profileUpdatedAt: string,
  sliceKey: string,
  houseFrame: ChartIntelligenceHouseFrame,
  record: CachedSelectiveSliceRecord
): void {
  const revisions: SnapshotCacheRevisionHints = {
    birthInputRevision: record.birthInputRevision ?? null,
    chartInputRevision: record.chartInputRevision ?? null,
    analyticalUpdatedAt: record.analyticalUpdatedAt ?? record.profileUpdatedAt ?? (profileUpdatedAt || null),
  };
  const key = buildSelectiveSliceMemoryKey(
    profileId,
    profileUpdatedAt,
    record.engineBundleVersion,
    sliceKey,
    houseFrame
  );
  writeAllKeysToLru(
    selectiveSliceCache,
    key,
    profileId,
    `${record.engineBundleVersion}::${houseFrame}::${sliceKey}`,
    record,
    profileId,
    SELECTIVE_SLICE_TTL_MS,
    MAX_SELECTIVE_SLICES,
    revisions
  );
}

export function getCachedNatalTemporalCore(
  profileId: string,
  profileUpdatedAt: string,
  engineBundleVersion: string,
  revisions?: SnapshotCacheRevisionHints | null
): NatalTemporalCore | null {
  return readWithRevisionFallback(
    natalTemporalCoreCache,
    buildNatalMemoryKey(profileId, profileUpdatedAt, engineBundleVersion),
    collectRevisionKeys(profileId, engineBundleVersion, revisions),
    revisions
  );
}

export function setCachedNatalTemporalCore(core: NatalTemporalCore): void {
  const revisions: SnapshotCacheRevisionHints = {
    birthInputRevision: core.birthInputRevision ?? null,
    chartInputRevision: core.chartInputRevision ?? null,
    analyticalUpdatedAt: core.profileUpdatedAt || null,
  };
  const key = buildNatalMemoryKey(
    core.profileId,
    core.profileUpdatedAt,
    core.engineBundleVersion
  );
  writeAllKeysToLru(
    natalTemporalCoreCache,
    key,
    core.profileId,
    core.engineBundleVersion,
    core,
    core.profileId,
    NATAL_TEMPORAL_CORE_TTL_MS,
    MAX_NATAL_TEMPORAL_CORES,
    revisions
  );
}

export function getCachedLineageEntry(
  profileId: string,
  profileUpdatedAt: string,
  engineBundleVersion: string,
  entityRef: string,
  revisions?: SnapshotCacheRevisionHints | null
): LineageInspectionPayload | null {
  return readWithRevisionFallback(
    lineageEntryCache,
    buildLineageEntryMemoryKey(profileId, profileUpdatedAt, engineBundleVersion, entityRef),
    collectRevisionKeys(profileId, `${engineBundleVersion}::${entityRef}`, revisions),
    revisions
  );
}

export function setCachedLineageEntry(
  profileId: string,
  profileUpdatedAt: string,
  engineBundleVersion: string,
  entityRef: string,
  entry: LineageInspectionPayload,
  revisions?: SnapshotCacheRevisionHints | null
): void {
  const key = buildLineageEntryMemoryKey(
    profileId,
    profileUpdatedAt,
    engineBundleVersion,
    entityRef
  );
  writeAllKeysToLru(
    lineageEntryCache,
    key,
    profileId,
    `${engineBundleVersion}::${entityRef}`,
    entry,
    profileId,
    LINEAGE_ENTRY_TTL_MS,
    MAX_LINEAGE_ENTRIES,
    revisions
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
  for (const [key, entry] of selectiveSliceCache.entries()) {
    if (entry.profileId === profileId) selectiveSliceCache.delete(key);
  }
  for (const [key, entry] of natalTemporalCoreCache.entries()) {
    if (entry.profileId === profileId) natalTemporalCoreCache.delete(key);
  }
  for (const [key, entry] of lineageEntryCache.entries()) {
    if (entry.profileId === profileId) lineageEntryCache.delete(key);
  }
}
