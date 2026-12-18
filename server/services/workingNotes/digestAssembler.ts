/**
 * CosmicCouncil — Working Notes Digest Assembler & Bounded LRU Cache (Phase 2)
 *
 * Resolves `NatalAnalyticalDigest` and/or `TimingAnalyticalDigest` on demand across:
 *   1. `db_profile` — saved `profiles` row via `SavedProfileBridgeInput` -> full V2/K01–K10/T01–T08
 *      pipeline, or Mode B `persisted_slice_projection` fallback via `chartIntelligenceSnapshotStore`.
 *   2. `fixture` — curated sanitized benchmark fixtures (`fixtureRegistry.ts`).
 *   3. `uploaded_digest` — strictly schema-validated caller-supplied digest JSON.
 *
 * Strict Guarantees:
 *   - Pure TypeScript / Web-standard module (`0 node:*` imports; Cloudflare Workers safe).
 *   - ZERO OpenRouter / paid API calls, ZERO queue enqueues, ZERO writes to
 *     `profile_analytical_snapshots` or `profile_preparation_queue`.
 *   - Timing extraction is skipped unless `needTiming === true`.
 *   - Bounded in-memory LRU cache (max 8 entries, 15-minute TTL).
 */

import {
  DIGEST_SOURCE_CATALOG,
  isValidDigestSourcePath,
  parseDigestSelectionNode,
  type WorkingNoteChartSourceKind,
  type WorkingNoteHouseFrame,
} from '../../../lib/workingNotesTypes';
import { getSupabaseAdmin } from '../../lib/supabaseAdmin';
import {
  buildAnalyticalKernelK03K04Bundle,
  evaluateDev07K08K09Pipeline,
  evaluateK05ToK07FromK04Bundle,
  evaluateQ01FromK07Bundle,
  evaluateQ02FromQ01AndK07,
  evaluateQ03Q04CombinedPackage,
  evaluateQ05Q06CombinedPackage,
  evaluateQ07Q08CombinedPackage,
} from '../analyticalKernel';
import { sha256Hex } from '../analyticalKernel/lineage';
import type { CompiledChartData } from '../chartCompiler';
import {
  ANALYTICAL_DIGEST_SCHEMA_VERSION,
  CHART_INTELLIGENCE_BUNDLE_VERSION,
  extractNatalAnalyticalDigest,
  extractTimingAnalyticalDigest,
  normalizeTargetDateIso,
  runChartIntelligenceNatalPipeline,
  runChartIntelligenceTemporalStage,
  type ChartIntelligenceNatalBundle,
  type DigestEvidenceOrigin,
  type DigestOmissionEntry,
  type NatalAnalyticalDigest,
  type NatalDedupDocument,
  type PersistedSliceBundleInput,
  type SavedProfileBridgeInput,
  type TemporalDedupDocument,
  type TimingAnalyticalDigest,
} from '../chartIntelligence';
import {
  loadNatalDedupSelectively,
  loadNatalSliceSelectively,
  loadSnapshotMetaHeader,
  loadTemporalSnapshotColumns,
} from '../chartIntelligenceSnapshotStore';
import {
  compileV2FoundationalChart,
  prepareLayerCAnalyticalInput,
  resolveCanonicalBirthInstant,
} from '../v2Engine';
import { getBenchmarkFixtureEntry } from './fixtureRegistry';

export type DigestAssemblyMode = 'auto' | 'mode_b_persisted_slices';

export interface AssembleChartDigestsRequest {
  chartSourceKind: WorkingNoteChartSourceKind;
  profileId?: string | null;
  fixtureKey?: string | null;
  uploadedDigest?: unknown;
  targetDateIso?: string | null;
  houseFrame?: WorkingNoteHouseFrame | null;
  mode?: DigestAssemblyMode | null;
  needTiming?: boolean;
  bypassCache?: boolean;
}

export interface AssembledChartDigestsResult {
  chartSourceKind: WorkingNoteChartSourceKind;
  chartLabel: string;
  profileId: string | null;
  fixtureKey: string | null;
  targetDateIso: string;
  houseFrame: WorkingNoteHouseFrame;
  mode: DigestAssemblyMode;
  engineBundleVersion: string | null;
  digestSchemaVersion: string | null;
  natalCacheIdentityHash: string | null;
  temporalCacheIdentityHash: string | null;
  evidenceOrigin: {
    natal: DigestEvidenceOrigin | null;
    timing: DigestEvidenceOrigin | null;
  };
  natalDigest: NatalAnalyticalDigest | null;
  timingDigest: TimingAnalyticalDigest | null;
  cacheHit: boolean;
  natalReusedFromCache: boolean;
  cacheKey: string;
}

export interface DigestSubModuleTreeStats {
  key: string;
  path: string;
  label: string;
  description: string;
  present: boolean;
  bytes: number;
  estimatedTokens: number;
}

export interface DigestBlockTreeStats {
  digestKind: 'natal' | 'timing';
  key: string;
  path: string;
  label: string;
  description: string;
  present: boolean;
  availability: string | null;
  bytes: number;
  estimatedTokens: number;
  subModules: DigestSubModuleTreeStats[];
}

export interface DigestInspectionTreeSummary {
  chartSourceKind: WorkingNoteChartSourceKind;
  chartLabel: string;
  profileId: string | null;
  fixtureKey: string | null;
  targetDateIso: string;
  houseFrame: WorkingNoteHouseFrame;
  mode: DigestAssemblyMode;
  cacheHit: boolean;
  cacheKey: string;
  digestSchemaVersions: {
    natal: string | null;
    timing: string | null;
  };
  evidenceOrigin: {
    natal: DigestEvidenceOrigin | null;
    timing: DigestEvidenceOrigin | null;
  };
  identitySummary: {
    profileId: string | null;
    profileName: string | null;
    birthDate: string | null;
    birthTimePrecision: string | null;
    ianaTimezone: string | null;
    locationLabel: string | null;
    tradition: 'vedic_sidereal';
    ayanamsa: string | null;
    nodeConvention: string | null;
  };
  omissionCount: number;
  omissions: Array<DigestOmissionEntry & { digestKind: 'natal' | 'timing' }>;
  groups: Array<{
    digestKind: 'natal' | 'timing';
    path: 'natal' | 'timing';
    label: string;
    available: boolean;
    totalBytes: number;
    estimatedTokens: number;
    blocks: DigestBlockTreeStats[];
  }>;
}

export class DigestAssemblyError extends Error {
  readonly statusCode: number;
  readonly code: string;

  constructor(statusCode: number, code: string, message: string) {
    super(message);
    this.name = 'DigestAssemblyError';
    this.statusCode = statusCode;
    this.code = code;
  }
}

const LRU_MAX_ENTRIES = 8;
const LRU_TTL_MS = 15 * 60 * 1000;
const MAX_UPLOADED_DIGEST_BYTES = 10 * 1024 * 1024;
const VALID_HOUSE_FRAMES = new Set<WorkingNoteHouseFrame>(['whole_sign', 'sripati', 'placidus']);
const FORBIDDEN_OBJECT_KEYS = new Set(['__proto__', 'constructor', 'prototype']);

const NATAL_SLICE_KEYS_FOR_MODE_B = [
  'overview',
  'dependability',
  'planets',
  'ascendant',
  'houses',
  'vargas',
  'dispositors',
  'structural',
  'yogas_doshas',
  'modifications',
  'conflicts',
  'deliverability',
  'domains',
] as const;

const PROFILE_BRIDGE_COLS_FULL =
  'id, user_id, name, short_name, is_default, birth_date, birth_time, birth_city, birth_state, birth_country, latitude, longitude, timezone_offset, is_activated, updated_at, analytical_updated_at, chart_json, canonical_layer_a_json';
const PROFILE_BRIDGE_COLS_NO_CANON =
  'id, user_id, name, short_name, is_default, birth_date, birth_time, birth_city, birth_state, birth_country, latitude, longitude, timezone_offset, is_activated, updated_at, analytical_updated_at, chart_json';
const PROFILE_BRIDGE_COLS_NO_ANALYTICAL_TS =
  'id, user_id, name, short_name, is_default, birth_date, birth_time, birth_city, birth_state, birth_country, latitude, longitude, timezone_offset, is_activated, updated_at, chart_json, canonical_layer_a_json';
const PROFILE_BRIDGE_COLS_LEGACY =
  'id, user_id, name, short_name, is_default, birth_date, birth_time, birth_city, birth_state, birth_country, latitude, longitude, timezone_offset, is_activated, updated_at, chart_json';

interface RawProfileRow extends SavedProfileBridgeInput {
  user_id: string;
}

interface DigestLruEntry {
  cacheKey: string;
  createdAtMs: number;
  lastAccessMs: number;
  chartSourceKind: WorkingNoteChartSourceKind;
  chartLabel: string;
  profileId: string | null;
  fixtureKey: string | null;
  targetDateIso: string;
  houseFrame: WorkingNoteHouseFrame;
  mode: DigestAssemblyMode;
  engineBundleVersion: string | null;
  natalBundle: ChartIntelligenceNatalBundle | null;
  persistedSlicesForModeB: PersistedSliceBundleInput | null;
  profileMetaForExtract: {
    profileId?: string;
    profileName?: string;
    birthDate?: string;
    birthTime?: string;
    ianaTimezone?: string | null;
    latitude?: number | null;
    longitude?: number | null;
    locationLabel?: string | null;
  } | null;
  natalDigest: NatalAnalyticalDigest | null;
  timingDigest: TimingAnalyticalDigest | null;
}

const digestLruCache = new Map<string, DigestLruEntry>();
let testSupabaseOverride: ReturnType<typeof getSupabaseAdmin> | null = null;

export function setDigestAssemblerSupabaseOverrideForTest(
  client: ReturnType<typeof getSupabaseAdmin> | null
): void {
  testSupabaseOverride = client;
}

export function clearDigestAssemblerCacheForTest(): void {
  digestLruCache.clear();
}

export function getDigestAssemblerCacheStatsForTest(): {
  size: number;
  keys: string[];
} {
  return {
    size: digestLruCache.size,
    keys: Array.from(digestLruCache.keys()),
  };
}

function resolveSupabase(): ReturnType<typeof getSupabaseAdmin> {
  return testSupabaseOverride ?? getSupabaseAdmin();
}

const textEncoder = new TextEncoder();

function utf8Bytes(val: unknown): number {
  return textEncoder.encode(JSON.stringify(val)).length;
}

function estimateTokens(bytes: number): number {
  return bytes > 0 ? Math.ceil(bytes / 4) : 0;
}

function asRec(val: unknown): Record<string, unknown> | null {
  return val !== null && typeof val === 'object' && !Array.isArray(val)
    ? (val as Record<string, unknown>)
    : null;
}

function normalizeHouseFrame(raw: unknown): WorkingNoteHouseFrame {
  const val = typeof raw === 'string' ? raw.trim() : '';
  return VALID_HOUSE_FRAMES.has(val as WorkingNoteHouseFrame)
    ? (val as WorkingNoteHouseFrame)
    : 'whole_sign';
}

function normalizeAssemblyMode(raw: unknown): DigestAssemblyMode {
  return raw === 'mode_b_persisted_slices' ? 'mode_b_persisted_slices' : 'auto';
}

function isMissingColumnErr(err: { code?: string; message?: string } | null | undefined): boolean {
  if (!err) return false;
  const code = String(err.code || '').toUpperCase();
  const msg = String(err.message || '');
  return (
    code === '42703' ||
    code === 'PGRST204' ||
    (/column/i.test(msg) && /(does not exist|schema cache)/i.test(msg))
  );
}

function pruneExpiredCacheEntries(nowMs: number): void {
  for (const [k, entry] of digestLruCache.entries()) {
    if (nowMs - entry.createdAtMs > LRU_TTL_MS) {
      digestLruCache.delete(k);
    }
  }
}

function getLruEntry(cacheKey: string, nowMs = Date.now()): DigestLruEntry | null {
  pruneExpiredCacheEntries(nowMs);
  const existing = digestLruCache.get(cacheKey);
  if (!existing) return null;
  if (nowMs - existing.createdAtMs > LRU_TTL_MS) {
    digestLruCache.delete(cacheKey);
    return null;
  }
  existing.lastAccessMs = nowMs;
  // Refresh Map insertion order for LRU eviction
  digestLruCache.delete(cacheKey);
  digestLruCache.set(cacheKey, existing);
  return existing;
}

function setLruEntry(entry: DigestLruEntry, nowMs = Date.now()): void {
  pruneExpiredCacheEntries(nowMs);
  if (digestLruCache.has(entry.cacheKey)) {
    digestLruCache.delete(entry.cacheKey);
  }
  while (digestLruCache.size >= LRU_MAX_ENTRIES) {
    const oldestKey = digestLruCache.keys().next().value;
    if (!oldestKey) break;
    digestLruCache.delete(oldestKey);
  }
  digestLruCache.set(entry.cacheKey, entry);
}

function buildResultFromEntry(
  entry: DigestLruEntry,
  options: {
    needTiming: boolean;
    cacheHit: boolean;
    natalReusedFromCache: boolean;
  }
): AssembledChartDigestsResult {
  const natalOrigin = entry.natalDigest?.epistemicFoundation?.provenance?.evidenceOrigin ?? null;
  const timingOrigin = options.needTiming
    ? entry.timingDigest?.epistemicFoundation?.evidenceOrigin ?? null
    : null;

  return {
    chartSourceKind: entry.chartSourceKind,
    chartLabel: entry.chartLabel,
    profileId: entry.profileId,
    fixtureKey: entry.fixtureKey,
    targetDateIso: entry.targetDateIso,
    houseFrame: entry.houseFrame,
    mode: entry.mode,
    engineBundleVersion: entry.engineBundleVersion,
    digestSchemaVersion:
      entry.natalDigest?.schemaVersion ??
      entry.timingDigest?.schemaVersion ??
      ANALYTICAL_DIGEST_SCHEMA_VERSION,
    natalCacheIdentityHash:
      entry.natalDigest?.natalCacheIdentityHash ??
      entry.timingDigest?.natalCacheIdentityHash ??
      null,
    temporalCacheIdentityHash: options.needTiming
      ? entry.timingDigest?.temporalCacheIdentityHash ?? null
      : null,
    evidenceOrigin: {
      natal: natalOrigin,
      timing: timingOrigin,
    },
    natalDigest: entry.natalDigest,
    timingDigest: options.needTiming ? entry.timingDigest : null,
    cacheHit: options.cacheHit,
    natalReusedFromCache: options.natalReusedFromCache,
    cacheKey: entry.cacheKey,
  };
}

// ============================================================================
// Uploaded Digest Strict Schema Validation (Zero code execution, Zero PII leak)
// ============================================================================

function assertNoPrototypePollutionKeys(value: unknown, depth = 0): void {
  if (depth > 32) {
    throw new DigestAssemblyError(
      400,
      'UPLOADED_DIGEST_TOO_DEEP',
      'Uploaded digest JSON exceeds maximum nesting depth.'
    );
  }
  if (value === null || typeof value !== 'object') return;
  if (Array.isArray(value)) {
    for (let i = 0; i < value.length; i++) {
      assertNoPrototypePollutionKeys(value[i], depth + 1);
    }
    return;
  }
  const obj = value as Record<string, unknown>;
  for (const key of Object.keys(obj)) {
    if (FORBIDDEN_OBJECT_KEYS.has(key)) {
      throw new DigestAssemblyError(
        400,
        'UPLOADED_DIGEST_FORBIDDEN_KEY',
        `Uploaded digest JSON contains forbidden key "${key}".`
      );
    }
    assertNoPrototypePollutionKeys(obj[key], depth + 1);
  }
}

const NATAL_REQUIRED_BLOCKS = DIGEST_SOURCE_CATALOG[0].blocks.map((b) => b.key);
const TIMING_REQUIRED_BLOCKS = DIGEST_SOURCE_CATALOG[1].blocks.map((b) => b.key);

function validateSingleNatalDigest(raw: unknown): NatalAnalyticalDigest {
  const rec = asRec(raw);
  if (!rec) {
    throw new DigestAssemblyError(
      400,
      'INVALID_NATAL_DIGEST',
      'Natal digest must be a JSON object.'
    );
  }
  if (rec.digestKind !== 'natal_analytical_digest') {
    throw new DigestAssemblyError(
      400,
      'INVALID_NATAL_DIGEST_KIND',
      'Natal digest must declare digestKind: "natal_analytical_digest".'
    );
  }
  if (typeof rec.schemaVersion !== 'string' || !rec.schemaVersion.trim()) {
    throw new DigestAssemblyError(
      400,
      'INVALID_NATAL_DIGEST_SCHEMA',
      'Natal digest is missing schemaVersion.'
    );
  }
  for (const blockKey of NATAL_REQUIRED_BLOCKS) {
    if (!asRec(rec[blockKey])) {
      throw new DigestAssemblyError(
        400,
        'MISSING_NATAL_DIGEST_BLOCK',
        `Natal digest is missing required block "${blockKey}".`
      );
    }
  }
  const ep = asRec(rec.epistemicFoundation);
  const locks = asRec(ep?.epistemicLocks);
  if (locks) {
    if (locks.compositeAuthorized !== false || locks.canonicalEventProbability !== null) {
      throw new DigestAssemblyError(
        400,
        'EPISTEMIC_LOCK_VIOLATION',
        'Uploaded natal digest violates epistemic locks (compositeAuthorized must be false and canonicalEventProbability must be null).'
      );
    }
  }
  return rec as unknown as NatalAnalyticalDigest;
}

function validateSingleTimingDigest(raw: unknown): TimingAnalyticalDigest {
  const rec = asRec(raw);
  if (!rec) {
    throw new DigestAssemblyError(
      400,
      'INVALID_TIMING_DIGEST',
      'Timing digest must be a JSON object.'
    );
  }
  if (rec.digestKind !== 'timing_analytical_digest') {
    throw new DigestAssemblyError(
      400,
      'INVALID_TIMING_DIGEST_KIND',
      'Timing digest must declare digestKind: "timing_analytical_digest".'
    );
  }
  if (typeof rec.schemaVersion !== 'string' || !rec.schemaVersion.trim()) {
    throw new DigestAssemblyError(
      400,
      'INVALID_TIMING_DIGEST_SCHEMA',
      'Timing digest is missing schemaVersion.'
    );
  }
  for (const blockKey of TIMING_REQUIRED_BLOCKS) {
    if (!asRec(rec[blockKey])) {
      throw new DigestAssemblyError(
        400,
        'MISSING_TIMING_DIGEST_BLOCK',
        `Timing digest is missing required block "${blockKey}".`
      );
    }
  }
  const ep = asRec(rec.epistemicFoundation);
  const locks = asRec(ep?.epistemicLocks);
  if (locks) {
    if (locks.compositeAuthorized !== false || locks.canonicalEventProbability !== null) {
      throw new DigestAssemblyError(
        400,
        'EPISTEMIC_LOCK_VIOLATION',
        'Uploaded timing digest violates epistemic locks (compositeAuthorized must be false and canonicalEventProbability must be null).'
      );
    }
  }
  return rec as unknown as TimingAnalyticalDigest;
}

export function validateUploadedDigestPayload(rawInput: unknown): {
  natalDigest: NatalAnalyticalDigest | null;
  timingDigest: TimingAnalyticalDigest | null;
  contentHash: string;
  label: string;
} {
  let parsed: unknown = rawInput;
  if (typeof rawInput === 'string') {
    const trimmed = rawInput.trim();
    if (!trimmed) {
      throw new DigestAssemblyError(
        400,
        'EMPTY_UPLOADED_DIGEST',
        'Uploaded digest JSON cannot be empty.'
      );
    }
    if (textEncoder.encode(trimmed).length > MAX_UPLOADED_DIGEST_BYTES) {
      throw new DigestAssemblyError(
        400,
        'UPLOADED_DIGEST_TOO_LARGE',
        'Uploaded digest JSON exceeds 10 MB limit.'
      );
    }
    try {
      parsed = JSON.parse(trimmed);
    } catch {
      throw new DigestAssemblyError(
        400,
        'INVALID_UPLOADED_JSON',
        'Uploaded digest is not valid JSON.'
      );
    }
  }

  const rootRec = asRec(parsed);
  if (!rootRec) {
    throw new DigestAssemblyError(
      400,
      'INVALID_UPLOADED_DIGEST',
      'Uploaded digest must be a JSON object.'
    );
  }

  const serialized = JSON.stringify(rootRec);
  if (textEncoder.encode(serialized).length > MAX_UPLOADED_DIGEST_BYTES) {
    throw new DigestAssemblyError(
      400,
      'UPLOADED_DIGEST_TOO_LARGE',
      'Uploaded digest JSON exceeds 10 MB limit.'
    );
  }
  assertNoPrototypePollutionKeys(rootRec);

  let natalDigest: NatalAnalyticalDigest | null = null;
  let timingDigest: TimingAnalyticalDigest | null = null;

  if (rootRec.digestKind === 'natal_analytical_digest') {
    natalDigest = validateSingleNatalDigest(rootRec);
  } else if (rootRec.digestKind === 'timing_analytical_digest') {
    timingDigest = validateSingleTimingDigest(rootRec);
  } else if ('natalDigest' in rootRec || 'timingDigest' in rootRec) {
    if (rootRec.natalDigest !== undefined && rootRec.natalDigest !== null) {
      natalDigest = validateSingleNatalDigest(rootRec.natalDigest);
    }
    if (rootRec.timingDigest !== undefined && rootRec.timingDigest !== null) {
      timingDigest = validateSingleTimingDigest(rootRec.timingDigest);
    }
  } else {
    throw new DigestAssemblyError(
      400,
      'UNRECOGNIZED_UPLOADED_DIGEST',
      'Uploaded JSON must be a NatalAnalyticalDigest, TimingAnalyticalDigest, or bundle { natalDigest, timingDigest }.'
    );
  }

  if (!natalDigest && !timingDigest) {
    throw new DigestAssemblyError(
      400,
      'EMPTY_UPLOADED_DIGEST_BUNDLE',
      'Uploaded digest bundle must contain at least one valid natalDigest or timingDigest.'
    );
  }

  const profileName =
    natalDigest?.epistemicFoundation?.identity?.profileName ??
    timingDigest?.epistemicFoundation?.profileName ??
    'Uploaded Digest';

  return {
    natalDigest,
    timingDigest,
    contentHash: sha256Hex(serialized),
    label: `${profileName} (Uploaded JSON)`,
  };
}

// ============================================================================
// Benchmark Fixture & Saved Profile Pipeline Helpers
// ============================================================================

function compileAstroWayFixtureNatalBundle(params: {
  fixtureKey: string;
  canonicalInput: Parameters<typeof resolveCanonicalBirthInstant>[0];
  layerA: Parameters<typeof compileV2FoundationalChart>[0]['astroWayRaw'];
  capturedAtUtc: string;
  baselineTargetDateIso: string;
}): ChartIntelligenceNatalBundle {
  const instant = resolveCanonicalBirthInstant(params.canonicalInput);
  const compiled = compileV2FoundationalChart({
    instant,
    astroWayRaw: params.layerA,
    options: {
      targetDateIso: params.baselineTargetDateIso,
      includeLocalModules: true,
      preferLocalAshtakavarga: true,
    },
  });
  const layerC = prepareLayerCAnalyticalInput(compiled);
  const k01ToK04 = buildAnalyticalKernelK03K04Bundle(layerC, {
    productionLean: false,
    laboratoryActive: true,
  });
  const k01ToK07 = evaluateK05ToK07FromK04Bundle(k01ToK04, {
    productionLean: false,
    laboratoryActive: true,
  });
  const q01 = evaluateQ01FromK07Bundle(k01ToK07, {
    productionLean: false,
    laboratoryActive: true,
  });
  const q02 = evaluateQ02FromQ01AndK07({
    k01ToK07Bundle: k01ToK07,
    q01Output: q01,
    productionLean: false,
    laboratoryActive: true,
  });
  const q03Q04 = evaluateQ03Q04CombinedPackage(k01ToK07, q02, {
    q03Options: {
      angularUncertaintyEnvelopeDeg: 0.1,
      productionLean: false,
      laboratoryActive: true,
    },
    q04Options: { productionLean: false, laboratoryActive: true },
  });
  const q05Q06 = evaluateQ05Q06CombinedPackage(
    k01ToK07,
    q02,
    q03Q04.q03.diagnostic,
    q03Q04.q04.diagnostic,
    { productionLean: false, laboratoryActive: true }
  );
  const q07Q08 = evaluateQ07Q08CombinedPackage({
    k01ToK07Bundle: k01ToK07,
    q01Output: q01,
    q02Output: q02,
    q03Output: q03Q04.q03.diagnostic,
    q04Output: q03Q04.q04.diagnostic,
    q05q06Output: q05Q06,
    options: {
      birthInstant: instant,
      scenarios: { budget: { maxScenarios: 20 } },
      productionLean: false,
      laboratoryActive: true,
    },
  });
  const baselineK08K09 = evaluateDev07K08K09Pipeline({
    k01ToK07Bundle: k01ToK07,
    q07q08Output: q07Q08,
    options: {
      referenceDateIso: params.baselineTargetDateIso,
      productionLean: false,
      laboratoryActive: true,
    },
  });

  const natalCacheIdentityHash = sha256Hex(
    JSON.stringify({
      version: CHART_INTELLIGENCE_BUNDLE_VERSION,
      k08: baselineK08K09.natalCacheIdentityHash,
      q07q08: q07Q08.cacheIdentityHash,
    })
  );

  return {
    engineBundleVersion: CHART_INTELLIGENCE_BUNDLE_VERSION,
    profileId: params.canonicalInput.profileId || params.fixtureKey,
    profileUpdatedAt: params.capturedAtUtc,
    birthInputRevision: instant.inputFingerprint,
    chartInputRevision: compiled.layerBMaster.canonicalStrength?.chartFingerprint ?? null,
    natalCacheIdentityHash,
    bridge: {
      instant,
      compiledFoundationalChart: compiled,
      bridgeReport: {
        bridgeStatus: 'full_canonical',
        provenanceSource: 'AstroWay V1 Capture (Sanitized Fixture)',
        canonicalLayerAUsed: true,
        canonicalEndpointsUsed: ['astroway_capture'],
        upgradedStrengthLocally: true,
        canonicalStrengthStatus: 'verified_local',
        nodeConvention: params.canonicalInput.nodeConvention ?? 'mean',
        ayanamsa: 'Lahiri',
        houseFrameSupport: { wholeSign: true, sripati: true, placidusKp: true },
        missingInputs: [],
        caveats: [],
        datasetReadiness: {
          minimumChartReady: compiled.manifest.minimumChartReadiness.ready,
          comprehensiveFoundationalReady:
            compiled.manifest.comprehensiveFoundationalCompleteness.ready,
          completenessRatio:
            compiled.manifest.comprehensiveFoundationalCompleteness.completenessRatio,
        },
      },
    },
    compiledChart: compiled,
    layerCInput: layerC,
    k01ToK07,
    q01,
    q02,
    q03: q03Q04.q03.diagnostic,
    q04: q03Q04.q04.diagnostic,
    q05q06: q05Q06,
    q07q08: q07Q08,
    k08: baselineK08K09.k08Deliverability,
    computedAtUtc: new Date().toISOString(),
    prunedForProductionLean: false,
  };
}

async function fetchProfileRowForWorkingNotes(profileId: string): Promise<RawProfileRow | null> {
  const supabase = resolveSupabase();
  if (!supabase) {
    throw new DigestAssemblyError(
      503,
      'SUPABASE_UNAVAILABLE',
      'Supabase admin client is unavailable.'
    );
  }

  let res = await supabase
    .from('profiles')
    .select(PROFILE_BRIDGE_COLS_FULL)
    .eq('id', profileId)
    .maybeSingle();

  if (res.error && isMissingColumnErr(res.error)) {
    res = await supabase
      .from('profiles')
      .select(PROFILE_BRIDGE_COLS_NO_CANON)
      .eq('id', profileId)
      .maybeSingle();
  }
  if (res.error && isMissingColumnErr(res.error)) {
    res = await supabase
      .from('profiles')
      .select(PROFILE_BRIDGE_COLS_NO_ANALYTICAL_TS)
      .eq('id', profileId)
      .maybeSingle();
  }
  if (res.error && isMissingColumnErr(res.error)) {
    res = await supabase
      .from('profiles')
      .select(PROFILE_BRIDGE_COLS_LEGACY)
      .eq('id', profileId)
      .maybeSingle();
  }

  if (res.error) {
    throw new DigestAssemblyError(
      500,
      'PROFILE_FETCH_FAILED',
      `Failed loading profile: ${res.error.message}`
    );
  }
  if (!res.data) return null;
  return res.data as unknown as RawProfileRow;
}

function toSavedProfileBridgeInput(row: RawProfileRow): SavedProfileBridgeInput {
  return {
    id: row.id,
    name: row.name,
    short_name: row.short_name ?? null,
    is_default: Boolean(row.is_default),
    birth_date: row.birth_date,
    birth_time: row.birth_time,
    birth_city: row.birth_city,
    birth_state: row.birth_state ?? null,
    birth_country: row.birth_country,
    latitude: Number(row.latitude),
    longitude: Number(row.longitude),
    timezone_offset: Number(row.timezone_offset),
    is_activated: Boolean(row.is_activated),
    updated_at: String(row.updated_at || ''),
    analytical_updated_at: row.analytical_updated_at ?? null,
    chart_json: (row.chart_json as CompiledChartData | null) ?? null,
    canonical_layer_a_json: row.canonical_layer_a_json ?? null,
  };
}

function buildProfileMetaForExtract(row: RawProfileRow) {
  const locParts = [row.birth_city, row.birth_state, row.birth_country]
    .map((s) => (typeof s === 'string' ? s.trim() : ''))
    .filter(Boolean);
  return {
    profileId: row.id,
    profileName: row.name,
    birthDate: row.birth_date,
    birthTime: row.birth_time,
    latitude: Number.isFinite(Number(row.latitude)) ? Number(row.latitude) : null,
    longitude: Number.isFinite(Number(row.longitude)) ? Number(row.longitude) : null,
    locationLabel: locParts.length > 0 ? locParts.join(', ') : null,
  };
}

async function loadModeBPersistedSlicesForProfile(params: {
  row: RawProfileRow;
  targetDateIso: string;
  houseFrame: WorkingNoteHouseFrame;
  needTiming: boolean;
}): Promise<PersistedSliceBundleInput | null> {
  const { row, targetDateIso, houseFrame, needTiming } = params;
  const freshness = {
    profileUpdatedAt: String(row.analytical_updated_at || row.updated_at || ''),
    analyticalUpdatedAt: row.analytical_updated_at ?? null,
  };

  const header = await loadSnapshotMetaHeader(row.id, row.user_id, freshness);
  if (!header) return null;

  const natalSliceEntries = await Promise.all(
    NATAL_SLICE_KEYS_FOR_MODE_B.map(async (sliceKey) => {
      const res = await loadNatalSliceSelectively(
        row.id,
        row.user_id,
        freshness,
        sliceKey,
        houseFrame
      );
      return [sliceKey, res?.record.slice] as const;
    })
  );

  const slices: NonNullable<PersistedSliceBundleInput['slices']> = {};
  for (const [key, sliceVal] of natalSliceEntries) {
    if (sliceVal) {
      slices[key] = sliceVal as unknown as {
        epistemic?: unknown;
        data?: Record<string, unknown>;
      };
    }
  }

  let temporalIdentityHash: string | null = null;
  if (needTiming) {
    const temporalCols = await loadTemporalSnapshotColumns({
      profileId: row.id,
      userId: row.user_id,
      profileUpdatedAt: freshness,
      natalCacheIdentityHash: header.natalCacheIdentityHash,
      targetDateIso,
      houseFrame,
      selectOverviewTiming: true,
      selectTemporalSlice: true,
      selectDomainsSlice: true,
    });

    if (temporalCols?.temporalSlice) {
      slices.temporal = temporalCols.temporalSlice as unknown as {
        epistemic?: unknown;
        data?: Record<string, unknown>;
      };
    } else {
      const natalTemporalFallback = await loadNatalSliceSelectively(
        row.id,
        row.user_id,
        freshness,
        'temporal',
        houseFrame
      );
      if (natalTemporalFallback?.record.slice) {
        slices.temporal = natalTemporalFallback.record.slice as unknown as {
          epistemic?: unknown;
          data?: Record<string, unknown>;
        };
      }
    }

    if (temporalCols?.domainsSlice) {
      slices.domains = temporalCols.domainsSlice as unknown as {
        epistemic?: unknown;
        data?: Record<string, unknown>;
      };
    }
    if (temporalCols?.overviewTiming && slices.overview?.data) {
      slices.overview = {
        ...slices.overview,
        data: {
          ...slices.overview.data,
          activeIntervals:
            (temporalCols.overviewTiming as unknown as Record<string, unknown>)
              .activeIntervals ?? slices.overview.data.activeIntervals,
        },
      };
    }
    if (temporalCols) {
      temporalIdentityHash = `${header.natalCacheIdentityHash}:${targetDateIso}:${houseFrame}:${temporalCols.transitVariantKey}`;
    }
  }

  if (Object.keys(slices).length === 0) {
    return null;
  }

  return {
    metadata: {
      profileId: row.id,
      profileName: row.name,
      birthDate: row.birth_date,
      birthTime: row.birth_time,
      targetDateIso,
      generatedAtUtc: header.updatedAtUtc,
      bridgeStatus: header.bridgeStatus,
      canonicalStrengthStatus: header.bridgeReport?.canonicalStrengthStatus,
      natalCacheIdentityHash: header.natalCacheIdentityHash,
      temporalCacheIdentityHash: temporalIdentityHash ?? undefined,
      ayanamsa: header.bridgeReport?.ayanamsa,
      nodeConvention: header.bridgeReport?.nodeConvention,
    },
    slices,
  };
}

const CLASSICAL_7_DEDUP_PLANETS = new Set([
  'Sun',
  'Moon',
  'Mars',
  'Mercury',
  'Jupiter',
  'Venus',
  'Saturn',
]);

function projectDedupToPersistedSlices(params: {
  row: RawProfileRow;
  targetDateIso: string;
  houseFrame: WorkingNoteHouseFrame;
  natalDedup: NatalDedupDocument;
  temporalDedup: TemporalDedupDocument | null;
  header: {
    natalCacheIdentityHash: string;
    bridgeStatus: string;
    updatedAtUtc: string;
    bridgeReport?: {
      canonicalStrengthStatus?: string;
      ayanamsa?: string;
      nodeConvention?: string;
    } | null;
  };
  temporalVariantKey?: string | null;
}): PersistedSliceBundleInput {
  const { row, targetDateIso, houseFrame, natalDedup, temporalDedup, header, temporalVariantKey } =
    params;
  const epi = natalDedup.epistemicAndConventions;
  const conv = asRec(epi.conventions) ?? {};
  const planetsMap = natalDedup.chartFoundation.planets ?? {};
  const classicalPlanets: Record<string, unknown>[] = [];
  const lunarNodes: Record<string, unknown>[] = [];

  for (const [planetName, rawPlanet] of Object.entries(planetsMap)) {
    const pRec = asRec(rawPlanet) ?? {};
    const isClassical = CLASSICAL_7_DEDUP_PLANETS.has(planetName);
    const coords = asRec(pRec.coords);
    const operatingAndSpecialVedic = asRec(pRec.operatingAndSpecialVedic);
    const functionalAuthorityK03AndQ04 = asRec(pRec.functionalAuthorityK03AndQ04);
    const shadbala = isClassical ? (asRec(pRec.shadbala) ?? null) : null;
    const ashtakavargaBav = isClassical ? (asRec(pRec.ashtakavargaBav) ?? null) : null;
    const vimshopaka = isClassical ? (asRec(pRec.vimshopaka) ?? null) : null;
    const entry: Record<string, unknown> = {
      planet: planetName,
      kind: typeof pRec.kind === 'string' ? pRec.kind : isClassical ? 'classical_planet' : 'lunar_node',
      coords: coords ?? null,
      operatingAndSpecialVedic: operatingAndSpecialVedic ?? null,
      functionalAuthorityK03AndQ04: functionalAuthorityK03AndQ04 ?? null,
      analyticalHealthQ02: asRec(pRec.analyticalHealthQ02) ?? null,
      dispositorSummary: asRec(pRec.dispositorSummary) ?? null,
      influenceFootprintP08: asRec(pRec.influenceFootprintP08) ?? null,
      // Backward-compatible keys populated from actual Dedup Form A structures
      positions: coords ?? null,
      operating: operatingAndSpecialVedic ?? null,
      functionalRole: functionalAuthorityK03AndQ04 ?? null,
      shadbala,
      shadbalaSixFold: shadbala,
      ashtakavargaBav,
      vimshopaka,
      ashtakavargaAndVimshopaka:
        isClassical && (ashtakavargaBav || vimshopaka)
          ? { bav: ashtakavargaBav, vimshopaka }
          : null,
    };
    if (isClassical) {
      classicalPlanets.push(entry);
    } else {
      lunarNodes.push(entry);
    }
  }

  const slices: NonNullable<PersistedSliceBundleInput['slices']> = {
    overview: {
      data: {
        profileId: row.id,
        profileName: row.name,
        sourceAuthority: 'persisted_dedup_form_a',
        epistemicLocks: epi.epistemicLocksOnce,
        k10SummaryCounts: natalDedup.natalK10Complete.summaryCounts,
        ...(temporalDedup
          ? {
              activeIntervals:
                asRec(temporalDedup.chronologyAndPeriodsT01T02K09)?.activeIntervals ?? undefined,
            }
          : {}),
      },
    },
    core: {
      data: {
        profileId: row.id,
        profileName: row.name,
        birthInstant: epi.birthInstant,
        conventions: epi.conventions,
        sourceAuthority: 'persisted_dedup_form_a',
      },
    },
    dependability: {
      data: {
        ...epi.q08DependabilityOverview,
        sourceAuthority: 'persisted_dedup_form_a',
      },
    },
    ascendant: {
      data: {
        ascendantsByFrame: natalDedup.chartFoundation.ascendantsByFrame,
        lagnaProfileQ03: natalDedup.chartFoundation.lagnaProfileQ03,
      },
    },
    planets: {
      data: {
        classicalPlanets,
        lunarNodes,
        ashtakavarga: natalDedup.chartFoundation.ashtakavarga,
      },
    },
    houses: {
      data: {
        houses: natalDedup.chartFoundation.houses,
      },
    },
    vargas: {
      data: {
        ...natalDedup.chartFoundation.vargas,
      },
    },
    dispositors: {
      data: {
        ...natalDedup.relationalAndStructural.dispositorArchitecture,
      },
    },
    structural: {
      data: {
        ...natalDedup.relationalAndStructural.k06StructuralArchitecture,
        panchadhaMaitri: natalDedup.relationalAndStructural.panchadhaMaitri,
        grahaDrishtiAndConjunctions:
          natalDedup.relationalAndStructural.grahaDrishtiAndConjunctions,
        q08BirthTimeSensitivity: natalDedup.relationalAndStructural.q08BirthTimeSensitivity,
      },
    },
    yogas_doshas: {
      data: {
        coverageSummary: natalDedup.configurationsAndModifications.coverageSummary,
        yogas: natalDedup.configurationsAndModifications.yogas,
        doshas: natalDedup.configurationsAndModifications.doshas,
      },
    },
    modifications: {
      data: {
        k05PmlEntriesCount: natalDedup.configurationsAndModifications.k05PmlEntriesCount,
        k05PmlEntries: natalDedup.configurationsAndModifications.k05PmlEntries,
        k05ConfigurationIntegrityRecordsRestored:
          natalDedup.configurationsAndModifications.k05ConfigurationIntegrityRecordsRestored,
      },
    },
    conflicts: {
      data: {
        totalCirs: natalDedup.conflictsAndReconciliation.totalCirs,
        fourAxisStatusDistribution:
          natalDedup.conflictsAndReconciliation.fourAxisStatusDistribution,
        cirRecords: natalDedup.conflictsAndReconciliation.cirRecords,
        reconciliationRecords: natalDedup.conflictsAndReconciliation.reconciliationRecords,
      },
    },
    deliverability: {
      data: {
        responsibilitiesCount: natalDedup.deliverabilityAndDomains.responsibilitiesCount,
        planetaryResponsibilities: natalDedup.deliverabilityAndDomains.planetaryResponsibilities,
        pathwaysCount: natalDedup.deliverabilityAndDomains.pathwaysCount,
        allFunctionalExpressionPathwaysUntruncated:
          natalDedup.deliverabilityAndDomains.allFunctionalExpressionPathwaysUntruncated,
      },
    },
    domains: {
      data: {
        domains: natalDedup.deliverabilityAndDomains.domainDeliverabilityAll9,
        ...(temporalDedup
          ? {
              temporalConvergenceByDomain:
                temporalDedup.multiClockConvergenceAndAdjudicationAll9DomainsT06ToT08.byDomain,
              temporalCrossDomainSummary:
                temporalDedup.multiClockConvergenceAndAdjudicationAll9DomainsT06ToT08
                  .crossDomainSummaryTable,
            }
          : {}),
      },
    },
  };

  if (temporalDedup) {
    const tEpi = temporalDedup.epistemicAndNatalReference;
    slices.temporal = {
      data: {
        referenceDateIso: tEpi.targetDateIso,
        targetUtcIso: tEpi.targetUtcIso,
        sourceAuthority: 'persisted_dedup_form_a',
        t01ToT08Provenance: tEpi.provenanceAndEphemeris,
        t03Transits: {
          ...temporalDedup.transitsT03K09,
          deferredMechanisms: tEpi.deferredMechanismsT03 ?? [],
        },
        chronology: temporalDedup.chronologyAndPeriodsT01T02K09,
        activation: temporalDedup.activationT04K09,
        dynamicDomains: temporalDedup.dynamicDomainsT05K09,
        multiClockByDomain:
          temporalDedup.multiClockConvergenceAndAdjudicationAll9DomainsT06ToT08.byDomain,
      },
    };
  }

  const temporalCacheIdentityHash = temporalDedup
    ? temporalDedup.epistemicAndNatalReference.temporalCacheIdentityHash ||
      `${header.natalCacheIdentityHash}:${targetDateIso}:${houseFrame}:${temporalVariantKey || 'default'}`
    : undefined;

  const ayaRec = asRec(conv.ayanamsa);
  const resolvedAyanamsa =
    (typeof conv.ayanamsa === 'string' && conv.ayanamsa.trim() ? conv.ayanamsa.trim() : undefined) ??
    (typeof ayaRec?.vedic === 'string' && ayaRec.vedic.trim() ? ayaRec.vedic.trim() : undefined) ??
    (typeof ayaRec?.name === 'string' && ayaRec.name.trim() ? ayaRec.name.trim() : undefined) ??
    (typeof ayaRec?.label === 'string' && ayaRec.label.trim() ? ayaRec.label.trim() : undefined) ??
    header.bridgeReport?.ayanamsa;

  const nodeRec = asRec(conv.nodeConvention);
  const resolvedNodeConvention =
    (typeof conv.nodeConvention === 'string' && conv.nodeConvention.trim()
      ? conv.nodeConvention.trim()
      : undefined) ??
    (typeof nodeRec?.vedicObserved === 'string' && nodeRec.vedicObserved.trim()
      ? nodeRec.vedicObserved.trim()
      : undefined) ??
    (typeof nodeRec?.requested === 'string' && nodeRec.requested.trim()
      ? nodeRec.requested.trim()
      : undefined) ??
    (typeof nodeRec?.ephemerisObserved === 'string' && nodeRec.ephemerisObserved.trim()
      ? nodeRec.ephemerisObserved.trim()
      : undefined) ??
    header.bridgeReport?.nodeConvention;

  return {
    metadata: {
      profileId: row.id,
      profileName: row.name,
      birthDate: epi.birthInstant.birthDate || row.birth_date,
      birthTime: epi.birthInstant.birthTime || row.birth_time,
      targetDateIso,
      generatedAtUtc: header.updatedAtUtc,
      bridgeStatus: header.bridgeStatus,
      canonicalStrengthStatus: header.bridgeReport?.canonicalStrengthStatus,
      natalCacheIdentityHash: header.natalCacheIdentityHash,
      temporalCacheIdentityHash,
      ayanamsa: resolvedAyanamsa,
      nodeConvention: resolvedNodeConvention,
      sourceAuthority: 'persisted_dedup_form_a',
    },
    slices,
  };
}

async function loadDedupFormAAsPersistedSlices(params: {
  row: RawProfileRow;
  targetDateIso: string;
  houseFrame: WorkingNoteHouseFrame;
  needTiming: boolean;
}): Promise<PersistedSliceBundleInput | null> {
  const { row, targetDateIso, houseFrame, needTiming } = params;
  const freshness = {
    profileUpdatedAt: String(row.analytical_updated_at || row.updated_at || ''),
    analyticalUpdatedAt: row.analytical_updated_at ?? null,
  };
  const dedupRes = await loadNatalDedupSelectively(row.id, row.user_id, freshness);
  if (!dedupRes) return null;

  let temporalDedup: TemporalDedupDocument | null = null;
  let temporalVariantKey: string | null = null;
  if (needTiming) {
    const temporalCols = await loadTemporalSnapshotColumns({
      profileId: row.id,
      userId: row.user_id,
      profileUpdatedAt: freshness,
      natalCacheIdentityHash: dedupRes.header.natalCacheIdentityHash,
      targetDateIso,
      houseFrame,
      selectTemporalDedup: true,
    });
    if (temporalCols?.temporalDedup) {
      temporalDedup = temporalCols.temporalDedup;
      temporalVariantKey = temporalCols.transitVariantKey;
    }
  }

  return projectDedupToPersistedSlices({
    row,
    targetDateIso,
    houseFrame,
    natalDedup: dedupRes.dedup,
    temporalDedup,
    header: dedupRes.header,
    temporalVariantKey,
  });
}

function runTimingStageAndExtract(params: {
  natalBundle: ChartIntelligenceNatalBundle;
  targetDateIso: string;
  profileMeta?: {
    profileId?: string;
    profileName?: string;
    birthDate?: string;
    birthTime?: string;
    ianaTimezone?: string | null;
    latitude?: number | null;
    longitude?: number | null;
    locationLabel?: string | null;
  } | null;
}): TimingAnalyticalDigest {
  const { natalBundle, targetDateIso, profileMeta } = params;
  const engine = runChartIntelligenceTemporalStage(natalBundle, {
    targetDateIso,
    targetUtcIso: `${targetDateIso}T12:00:00.000Z`,
    ianaTimezone:
      profileMeta?.ianaTimezone ??
      natalBundle.bridge.instant?.timezone?.ianaTimezone ??
      undefined,
    productionLean: false,
    laboratoryActive: true,
  });

  return extractTimingAnalyticalDigest({
    engineResult: engine,
    profileMeta: profileMeta ?? undefined,
  });
}

// ============================================================================
// Main Public Digest Assembly Function
// ============================================================================

export async function assembleChartDigests(
  request: AssembleChartDigestsRequest
): Promise<AssembledChartDigestsResult> {
  const chartSourceKind = request.chartSourceKind;
  const houseFrame = normalizeHouseFrame(request.houseFrame);
  const mode = normalizeAssemblyMode(request.mode);
  const needTiming = Boolean(request.needTiming);

  let defaultFixtureTargetDate: string | null = null;
  let sourceKey = '';
  if (chartSourceKind === 'fixture') {
    const fixtureKey = String(request.fixtureKey || '').trim();
    const entry = getBenchmarkFixtureEntry(fixtureKey);
    if (!entry) {
      throw new DigestAssemblyError(
        400,
        'UNKNOWN_FIXTURE_KEY',
        `Unknown benchmark fixture "${fixtureKey || '(empty)'}".`
      );
    }
    defaultFixtureTargetDate = entry.metadata.defaultTargetDateIso;
    sourceKey = `fixture:${fixtureKey}`;
  } else if (chartSourceKind === 'db_profile') {
    const profileId = String(request.profileId || '').trim();
    if (!profileId) {
      throw new DigestAssemblyError(
        400,
        'MISSING_PROFILE_ID',
        'profileId is required when chartSourceKind is "db_profile".'
      );
    }
    sourceKey = `db_profile:${profileId}`;
  } else if (chartSourceKind === 'uploaded_digest') {
    const validated = validateUploadedDigestPayload(request.uploadedDigest);
    sourceKey = `uploaded:${validated.contentHash}`;
    const targetDateIso = normalizeTargetDateIso(
      request.targetDateIso ||
        validated.timingDigest?.epistemicFoundation?.referenceDateIso ||
        undefined
    );
    const cacheKey = `${sourceKey}::${targetDateIso}::${houseFrame}::${mode}`;
    if (!request.bypassCache) {
      const hit = getLruEntry(cacheKey);
      if (hit) {
        return buildResultFromEntry(hit, {
          needTiming,
          cacheHit: true,
          natalReusedFromCache: true,
        });
      }
    }

    const entry: DigestLruEntry = {
      cacheKey,
      createdAtMs: Date.now(),
      lastAccessMs: Date.now(),
      chartSourceKind: 'uploaded_digest',
      chartLabel: validated.label,
      profileId:
        validated.natalDigest?.epistemicFoundation?.identity?.profileId ??
        validated.timingDigest?.epistemicFoundation?.profileId ??
        null,
      fixtureKey: null,
      targetDateIso,
      houseFrame,
      mode,
      engineBundleVersion: null,
      natalBundle: null,
      persistedSlicesForModeB: null,
      profileMetaForExtract: null,
      natalDigest: validated.natalDigest,
      timingDigest: validated.timingDigest,
    };
    setLruEntry(entry);
    return buildResultFromEntry(entry, {
      needTiming,
      cacheHit: false,
      natalReusedFromCache: false,
    });
  } else {
    throw new DigestAssemblyError(
      400,
      'INVALID_CHART_SOURCE_KIND',
      `Unsupported chartSourceKind "${String(chartSourceKind)}".`
    );
  }

  const targetDateIso = normalizeTargetDateIso(
    request.targetDateIso || defaultFixtureTargetDate
  );
  const cacheKey = `${sourceKey}::${targetDateIso}::${houseFrame}::${mode}`;

  if (!request.bypassCache) {
    const hit = getLruEntry(cacheKey);
    if (hit) {
      if (!needTiming || hit.timingDigest) {
        return buildResultFromEntry(hit, {
          needTiming,
          cacheHit: true,
          natalReusedFromCache: true,
        });
      }

      // Upgrade cached natal-only entry with timing on demand without recomputing Natal K01-K08
      if (hit.natalBundle) {
        hit.timingDigest = runTimingStageAndExtract({
          natalBundle: hit.natalBundle,
          targetDateIso,
          profileMeta: hit.profileMetaForExtract,
        });
        setLruEntry(hit);
        return buildResultFromEntry(hit, {
          needTiming: true,
          cacheHit: false,
          natalReusedFromCache: true,
        });
      }
    }
  }

  if (chartSourceKind === 'fixture') {
    const fixtureKey = String(request.fixtureKey || '').trim();
    const fixtureEntry = getBenchmarkFixtureEntry(fixtureKey)!;
    let natalBundle: ChartIntelligenceNatalBundle;
    let profileMeta: DigestLruEntry['profileMetaForExtract'] = null;

    if (fixtureEntry.executionKind === 'astroway_layer_a') {
      natalBundle = compileAstroWayFixtureNatalBundle({
        fixtureKey,
        canonicalInput: fixtureEntry.canonicalInput,
        layerA: fixtureEntry.layerA,
        capturedAtUtc: fixtureEntry.capturedAtUtc,
        baselineTargetDateIso: fixtureEntry.metadata.defaultTargetDateIso,
      });
      profileMeta = {
        profileId: fixtureEntry.canonicalInput.profileId ?? fixtureKey,
        profileName: fixtureEntry.canonicalInput.name,
        birthDate: fixtureEntry.canonicalInput.birthDate,
        birthTime: fixtureEntry.canonicalInput.birthTime,
        ianaTimezone: fixtureEntry.canonicalInput.ianaTimezone ?? null,
        latitude: fixtureEntry.canonicalInput.latitude,
        longitude: fixtureEntry.canonicalInput.longitude,
        locationLabel: [
          fixtureEntry.canonicalInput.city,
          fixtureEntry.canonicalInput.state,
          fixtureEntry.canonicalInput.country,
        ]
          .filter(Boolean)
          .join(', '),
      };
    } else {
      natalBundle = runChartIntelligenceNatalPipeline(fixtureEntry.bridgeInput, {
        productionLean: false,
        laboratoryActive: true,
      });
      const b = fixtureEntry.bridgeInput;
      profileMeta = {
        profileId: b.id,
        profileName: b.name,
        birthDate: b.birth_date,
        birthTime: b.birth_time,
        ianaTimezone: natalBundle.bridge.instant?.timezone?.ianaTimezone ?? null,
        latitude: Number.isFinite(Number(b.latitude)) ? Number(b.latitude) : null,
        longitude: Number.isFinite(Number(b.longitude)) ? Number(b.longitude) : null,
        locationLabel: [b.birth_city, b.birth_state, b.birth_country].filter(Boolean).join(', '),
      };
    }

    const natalDigest = extractNatalAnalyticalDigest({
      natalBundle,
      profileMeta: profileMeta ?? undefined,
    });
    const timingDigest = needTiming
      ? runTimingStageAndExtract({
          natalBundle,
          targetDateIso,
          profileMeta,
        })
      : null;

    const entry: DigestLruEntry = {
      cacheKey,
      createdAtMs: Date.now(),
      lastAccessMs: Date.now(),
      chartSourceKind: 'fixture',
      chartLabel: fixtureEntry.metadata.label,
      profileId: natalBundle.profileId,
      fixtureKey,
      targetDateIso,
      houseFrame,
      mode,
      engineBundleVersion: natalBundle.engineBundleVersion,
      natalBundle,
      persistedSlicesForModeB: null,
      profileMetaForExtract: profileMeta,
      natalDigest,
      timingDigest,
    };
    setLruEntry(entry);
    return buildResultFromEntry(entry, {
      needTiming,
      cacheHit: false,
      natalReusedFromCache: false,
    });
  }

  // db_profile
  const profileId = String(request.profileId || '').trim();
  const row = await fetchProfileRowForWorkingNotes(profileId);
  if (!row) {
    throw new DigestAssemblyError(404, 'PROFILE_NOT_FOUND', 'Profile not found.');
  }

  const profileMeta = buildProfileMetaForExtract(row);

  // Phase 3: Prefer persisted Dedup Form A (`natal_dedup_gz` + optional `temporal_dedup_gz`)
  // before invoking heavy natal pipelines or legacy slice projection fallbacks.
  const dedupProjectedSlices = await loadDedupFormAAsPersistedSlices({
    row,
    targetDateIso,
    houseFrame,
    needTiming,
  });
  if (dedupProjectedSlices) {
    const natalDigest = extractNatalAnalyticalDigest({
      persistedSlicesExport: dedupProjectedSlices,
      profileMeta,
    });
    const timingDigest = needTiming
      ? extractTimingAnalyticalDigest({
          persistedSlicesExport: dedupProjectedSlices,
          profileMeta,
        })
      : null;

    const entry: DigestLruEntry = {
      cacheKey,
      createdAtMs: Date.now(),
      lastAccessMs: Date.now(),
      chartSourceKind: 'db_profile',
      chartLabel: row.short_name || row.name || profileId,
      profileId: row.id,
      fixtureKey: null,
      targetDateIso,
      houseFrame,
      mode,
      engineBundleVersion: CHART_INTELLIGENCE_BUNDLE_VERSION,
      natalBundle: null,
      persistedSlicesForModeB: dedupProjectedSlices,
      profileMetaForExtract: profileMeta,
      natalDigest,
      timingDigest,
    };
    setLruEntry(entry);
    return buildResultFromEntry(entry, {
      needTiming,
      cacheHit: false,
      natalReusedFromCache: false,
    });
  }

  let natalBundle: ChartIntelligenceNatalBundle | null = null;

  if (mode !== 'mode_b_persisted_slices') {
    const candidateBundle = runChartIntelligenceNatalPipeline(toSavedProfileBridgeInput(row), {
      productionLean: false,
      laboratoryActive: true,
    });
    if (candidateBundle.compiledChart && candidateBundle.k01ToK07 && candidateBundle.k08) {
      natalBundle = candidateBundle;
    }
  }

  if (natalBundle) {
    const natalDigest = extractNatalAnalyticalDigest({
      natalBundle,
      profileMeta,
    });
    const timingDigest = needTiming
      ? runTimingStageAndExtract({
          natalBundle,
          targetDateIso,
          profileMeta,
        })
      : null;

    const entry: DigestLruEntry = {
      cacheKey,
      createdAtMs: Date.now(),
      lastAccessMs: Date.now(),
      chartSourceKind: 'db_profile',
      chartLabel: row.short_name || row.name || profileId,
      profileId: row.id,
      fixtureKey: null,
      targetDateIso,
      houseFrame,
      mode,
      engineBundleVersion: natalBundle.engineBundleVersion,
      natalBundle,
      persistedSlicesForModeB: null,
      profileMetaForExtract: profileMeta,
      natalDigest,
      timingDigest,
    };
    setLruEntry(entry);
    return buildResultFromEntry(entry, {
      needTiming,
      cacheHit: false,
      natalReusedFromCache: false,
    });
  }

  // Mode B persisted slice projection fallback
  const persistedSlices = await loadModeBPersistedSlicesForProfile({
    row,
    targetDateIso,
    houseFrame,
    needTiming,
  });

  if (!persistedSlices) {
    throw new DigestAssemblyError(
      422,
      'PROFILE_CHART_UNAVAILABLE',
      mode === 'mode_b_persisted_slices'
        ? 'No fresh persisted analytical snapshots found for this profile in Mode B.'
        : 'Profile lacks compiled chart data or persisted analytical snapshots required for digest extraction.'
    );
  }

  const natalDigest = extractNatalAnalyticalDigest({
    persistedSlicesExport: persistedSlices,
    profileMeta,
  });
  const timingDigest = needTiming
    ? extractTimingAnalyticalDigest({
        persistedSlicesExport: persistedSlices,
        profileMeta,
      })
    : null;

  const entry: DigestLruEntry = {
    cacheKey,
    createdAtMs: Date.now(),
    lastAccessMs: Date.now(),
    chartSourceKind: 'db_profile',
    chartLabel: row.short_name || row.name || profileId,
    profileId: row.id,
    fixtureKey: null,
    targetDateIso,
    houseFrame,
    mode,
    engineBundleVersion: CHART_INTELLIGENCE_BUNDLE_VERSION,
    natalBundle: null,
    persistedSlicesForModeB: persistedSlices,
    profileMetaForExtract: profileMeta,
    natalDigest,
    timingDigest,
  };
  setLruEntry(entry);
  return buildResultFromEntry(entry, {
    needTiming,
    cacheHit: false,
    natalReusedFromCache: false,
  });
}

// ============================================================================
// Digest Inspection Tree & Module Slicing Helpers (Privacy-Safe Summaries)
// ============================================================================

export function buildDigestInspectionTree(
  assembled: AssembledChartDigestsResult
): DigestInspectionTreeSummary {
  const omissions: DigestInspectionTreeSummary['omissions'] = [];
  const natalOmissions =
    assembled.natalDigest?.epistemicFoundation?.omissionsAndLimitations?.structuredOmissions;
  if (Array.isArray(natalOmissions)) {
    for (const o of natalOmissions) {
      omissions.push({ ...o, digestKind: 'natal' });
    }
  }
  const timingOmissions =
    assembled.timingDigest?.epistemicFoundation?.omissionsAndLimitations?.structuredOmissions;
  if (Array.isArray(timingOmissions)) {
    for (const o of timingOmissions) {
      omissions.push({ ...o, digestKind: 'timing' });
    }
  }

  const groups: DigestInspectionTreeSummary['groups'] = [];
  for (const group of DIGEST_SOURCE_CATALOG) {
    const digestObj =
      group.digestKind === 'natal'
        ? (assembled.natalDigest as unknown as Record<string, unknown> | null)
        : (assembled.timingDigest as unknown as Record<string, unknown> | null);
    const available = Boolean(digestObj);
    let groupTotalBytes = 0;

    const blocks: DigestBlockTreeStats[] = group.blocks.map((blockDesc) => {
      const blockRec = digestObj ? asRec(digestObj[blockDesc.key]) : null;
      const blockBytes = blockRec ? utf8Bytes(blockRec) : 0;
      groupTotalBytes += blockBytes;

      const subModules: DigestSubModuleTreeStats[] = blockDesc.subModules.map((subDesc) => {
        const subPresent = Boolean(blockRec && subDesc.key in blockRec);
        const subVal = subPresent && blockRec ? blockRec[subDesc.key] : undefined;
        const subBytes = subPresent ? utf8Bytes(subVal) : 0;
        return {
          key: subDesc.key,
          path: subDesc.path,
          label: subDesc.label,
          description: subDesc.description,
          present: subPresent,
          bytes: subBytes,
          estimatedTokens: estimateTokens(subBytes),
        };
      });

      const availability =
        blockRec && typeof blockRec.availability === 'string' ? blockRec.availability : null;

      return {
        digestKind: group.digestKind,
        key: blockDesc.key,
        path: blockDesc.path,
        label: blockDesc.label,
        description: blockDesc.description,
        present: Boolean(blockRec),
        availability,
        bytes: blockBytes,
        estimatedTokens: estimateTokens(blockBytes),
        subModules,
      };
    });

    groups.push({
      digestKind: group.digestKind,
      path: group.path,
      label: group.label,
      available,
      totalBytes: groupTotalBytes,
      estimatedTokens: estimateTokens(groupTotalBytes),
      blocks,
    });
  }

  const natalEp = assembled.natalDigest?.epistemicFoundation;
  const timingEp = assembled.timingDigest?.epistemicFoundation;

  return {
    chartSourceKind: assembled.chartSourceKind,
    chartLabel: assembled.chartLabel,
    profileId: assembled.profileId,
    fixtureKey: assembled.fixtureKey,
    targetDateIso: assembled.targetDateIso,
    houseFrame: assembled.houseFrame,
    mode: assembled.mode,
    cacheHit: assembled.cacheHit,
    cacheKey: assembled.cacheKey,
    digestSchemaVersions: {
      natal: assembled.natalDigest?.schemaVersion ?? null,
      timing: assembled.timingDigest?.schemaVersion ?? null,
    },
    evidenceOrigin: assembled.evidenceOrigin,
    identitySummary: {
      profileId: natalEp?.identity?.profileId ?? timingEp?.profileId ?? assembled.profileId,
      profileName:
        natalEp?.identity?.profileName ?? timingEp?.profileName ?? assembled.chartLabel,
      birthDate: natalEp?.identity?.birthDate ?? null,
      birthTimePrecision: natalEp?.identity?.birthTimePrecision ?? null,
      ianaTimezone: natalEp?.identity?.ianaTimezone ?? timingEp?.ianaTimezone ?? null,
      locationLabel: natalEp?.identity?.locationLabel ?? null,
      tradition: 'vedic_sidereal',
      ayanamsa: natalEp?.traditionAndConventions?.ayanamsa ?? null,
      nodeConvention: natalEp?.traditionAndConventions?.nodeConvention ?? null,
    },
    omissionCount: omissions.length,
    omissions,
    groups,
  };
}

export function extractDigestModuleSlice(params: {
  assembled: AssembledChartDigestsResult;
  modulePath: string;
}): {
  modulePath: string;
  digestKind: 'natal' | 'timing';
  evidenceOrigin: DigestEvidenceOrigin | null;
  data: unknown;
  bytes: number;
  estimatedTokens: number;
} {
  const path = String(params.modulePath || '').trim();
  if (!isValidDigestSourcePath(path)) {
    throw new DigestAssemblyError(
      400,
      'INVALID_MODULE_PATH',
      `Unknown digest modulePath "${path}".`
    );
  }
  const node = parseDigestSelectionNode(path)!;
  const rawDigest =
    node.digestKind === 'natal' ? params.assembled.natalDigest : params.assembled.timingDigest;
  const origin =
    node.digestKind === 'natal'
      ? params.assembled.evidenceOrigin.natal
      : params.assembled.evidenceOrigin.timing;

  if (!rawDigest) {
    throw new DigestAssemblyError(
      404,
      'DIGEST_KIND_UNAVAILABLE',
      `${node.digestKind} digest is not available for this chart source.`
    );
  }

  const digestRec = rawDigest as unknown as Record<string, unknown>;
  let data: unknown = rawDigest;
  if (node.blockKey) {
    const blockVal = digestRec[node.blockKey];
    if (blockVal === undefined) {
      throw new DigestAssemblyError(
        404,
        'DIGEST_BLOCK_UNAVAILABLE',
        `Digest block "${node.blockKey}" is not present.`
      );
    }
    if (node.subModuleKey) {
      const blockRec = asRec(blockVal);
      if (!blockRec || !(node.subModuleKey in blockRec)) {
        throw new DigestAssemblyError(
          404,
          'DIGEST_SUBMODULE_UNAVAILABLE',
          `Digest sub-module "${path}" is not present.`
        );
      }
      data = blockRec[node.subModuleKey];
    } else {
      data = blockVal;
    }
  }

  const bytes = utf8Bytes(data);
  return {
    modulePath: path,
    digestKind: node.digestKind,
    evidenceOrigin: origin,
    data,
    bytes,
    estimatedTokens: estimateTokens(bytes),
  };
}
