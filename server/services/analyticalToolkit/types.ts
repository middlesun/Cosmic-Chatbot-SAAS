/**
 * CosmicCouncil Analytical Toolkit Gateway (DEV10 / Phase P2) — Core Contracts
 *
 * Implements unified gateway contracts, progressive retrieval depths (R0–R3),
 * C1–C4 deterministic caching metadata, verification envelopes, and FROZEN
 * cross-phase boundary contracts:
 *   1. Frozen `EntityRef` contract (consumed by P4/P8 Embedded Chart Explorer & Chat Links)
 *   2. Frozen `T01` temporal input/projection boundary stubs (consumed by P5–P7 T01–T08)
 *
 * Authoritative References:
 *   - /docs/specs/CosmicCouncil_Final_Foundational_Development_Master_v1.0_7643de8c.md
 *   - /docs/specs/CosmicCouncil_Implementation_Approval_Directive_2026-12-05.md
 *
 * Pure TypeScript / Web-standard contracts (ZERO `node:*` imports; Cloudflare Workers safe).
 * ZERO LLM calls, ZERO database mutations, ZERO credit deductions.
 */

import type { ChartIntelligenceOutputCategory } from '../analyticalKernel/dev08aGovernanceRegistry';
import type { K08DomainId } from '../analyticalKernel/k08Types';
import type {
  DashaYearConventionId,
  EphemerisProvenanceKind,
} from '../analyticalKernel/t01Types';
import type { K10InvestigationFinding } from '../analyticalKernel/k10Types';
import type {
  HistoricalLifeAnchor,
  T08BitemporalEvaluationMode,
  TemporalAnalyticalMemoryEntry,
} from '../analyticalKernel/t08TemporalAdjudication';
import type {
  CanonicalEvidenceFrame,
  EmpiricalValidationStatus,
  PlanetaryStateSubjectName,
  PropagatedTrustLevel,
} from '../analyticalKernel/types';
import type {
  BridgeProvenanceReport,
  BridgeStatus,
  ChartIntelligenceHouseFrame,
  ChartIntelligenceSliceKey,
  LineageInspectionPayload,
} from '../chartIntelligence/types';
import type { NatalDedupDocument, TemporalDedupDocument } from '../chartIntelligence/dedupTypes';
import type {
  ChartIntelligenceEngineResult,
  ChartIntelligenceNatalBundle,
} from '../chartIntelligence/pipelineRunner';
import type { SavedProfileBridgeInput } from '../chartIntelligence/profileBridge';
import type { RegisteredAnalyticalToolId } from './toolIds';

export type { RegisteredAnalyticalToolId } from './toolIds';

export const ANALYTICAL_TOOLKIT_VERSION = 'analytical_toolkit.dev10.1.0' as const;
export const ANALYTICAL_TOOLKIT_SCHEMA_VERSION = 'analytical_toolkit.gateway.1.0' as const;
export const FROZEN_ENTITY_REF_CONTRACT_VERSION = 'entity_ref.frozen.1.0' as const;
export const FROZEN_T01_CONTRACT_VERSION = 't01_boundary.frozen.1.0' as const;

// ============================================================================
// 1. Frozen Contract #1: `EntityRef` (P2 Freeze -> Consumed by P4 & P8 Explorer)
// ============================================================================

export type EntityRefKind =
  | 'planet'
  | 'ascendant'
  | 'house'
  | 'varga'
  | 'config'
  | 'yoga'
  | 'dosha'
  | 'domain'
  | 'pathway'
  | 'conflict'
  | 'modification'
  | 'cluster'
  | 'bottleneck'
  | 'scc'
  | 'him'
  | 'integrity'
  | 'period'
  | 'transit'
  | 'window';

export type ExplorerPillarId =
  | 'overview'
  | 'evidence'
  | 'planets'
  | 'ascendant'
  | 'houses'
  | 'divisional'
  | 'relational'
  | 'structural'
  | 'yogas'
  | 'doshas'
  | 'domains'
  | 'timing'
  | 'laboratory';

/**
 * Frozen contextual chart reference contract for P4/P8 Embedded Chart Explorer &
 * Bidirectional Contextual Referencing inside Chat, Reports, and Chart Intelligence.
 *
 * Notice: `profileId` & `chartVersion` are server-bound — clients must never trust
 * raw model-supplied IDs without server-side ownership & version verification.
 */
export interface EntityRef {
  contractVersion: typeof FROZEN_ENTITY_REF_CONTRACT_VERSION;
  kind: EntityRefKind;
  entityId: string;
  profileId: string;
  chartVersion: string;
  pillarId: ExplorerPillarId;
  viewId: string;
  sliceKey: ChartIntelligenceSliceKey;
  presetLens?: string;
  referenceDateIso?: string;
  /** Canonical stable URI token, e.g. `planet:Jupiter` or `house:10` */
  canonicalUri: string;
  displayLabel?: string;
}

export function formatEntityRefUri(kind: EntityRefKind, entityId: string): string {
  return `${kind}:${entityId}`;
}

export function parseEntityRefUri(uri: string): { kind: EntityRefKind; entityId: string } | null {
  const trimmed = String(uri || '').trim();
  const idx = trimmed.indexOf(':');
  if (idx <= 0 || idx === trimmed.length - 1) return null;
  const kind = trimmed.slice(0, idx) as EntityRefKind;
  const entityId = trimmed.slice(idx + 1);
  return { kind, entityId };
}

export function buildFrozenEntityRef(params: {
  kind: EntityRefKind;
  entityId: string;
  profileId: string;
  chartVersion: string;
  pillarId: ExplorerPillarId;
  viewId: string;
  sliceKey: ChartIntelligenceSliceKey;
  presetLens?: string;
  referenceDateIso?: string;
  displayLabel?: string;
}): EntityRef {
  return {
    contractVersion: FROZEN_ENTITY_REF_CONTRACT_VERSION,
    kind: params.kind,
    entityId: params.entityId,
    profileId: params.profileId,
    chartVersion: params.chartVersion,
    pillarId: params.pillarId,
    viewId: params.viewId,
    sliceKey: params.sliceKey,
    ...(params.presetLens ? { presetLens: params.presetLens } : {}),
    ...(params.referenceDateIso ? { referenceDateIso: params.referenceDateIso } : {}),
    canonicalUri: formatEntityRefUri(params.kind, params.entityId),
    ...(params.displayLabel ? { displayLabel: params.displayLabel } : {}),
  };
}

// ============================================================================
// 2. Frozen Contract #2: `T01` Temporal Input & Projection Stubs (P5–P7 Ready)
// ============================================================================

export type T01EphemerisPrecisionClass =
  | 'provider_series_exact'
  | 'daily_sampled_interpolated'
  | 'simplified_local_fallback'
  | 'unavailable';

export interface T01TemporalIntervalContract {
  contractVersion: typeof FROZEN_T01_CONTRACT_VERSION;
  startUtcIso: string;
  endUtcExclusiveIso: string;
  halfOpenBoundary: true;
  yearLengthBasisDays: number;
}

export interface T01EphemerisBodySample {
  longitudeDeg: number;
  speedDegPerDay?: number | null;
  isRetrograde?: boolean | null;
  ayanamsa: 'lahiri' | 'kp' | 'tropical' | string;
  nodeConvention: 'mean' | 'true' | 'unspecified';
  precisionClass: T01EphemerisPrecisionClass;
}

/**
 * Provider-independent `TransitEphemerisSeries` contract stub frozen in P2 so
 * `AT06` temporal interfaces & `P5/T01–T04` consume the exact boundary shape.
 */
export interface T01TransitEphemerisSeriesStub {
  contractVersion: typeof FROZEN_T01_CONTRACT_VERSION;
  seriesId: string;
  providerSource: string;
  provenance?: EphemerisProvenanceKind;
  ayanamsa: 'lahiri' | 'kp' | 'tropical' | string;
  nodeConvention: 'mean' | 'true' | 'unspecified';
  precisionClass: T01EphemerisPrecisionClass;
  cadence: 'single_instant' | 'daily' | 'hourly' | 'arbitrary_series';
  rangeStartUtcIso: string;
  rangeEndUtcExclusiveIso: string;
  instants: Array<{
    instantUtcIso: string;
    julianDayUt?: number | null;
    bodies: Partial<Record<PlanetaryStateSubjectName | string, T01EphemerisBodySample>>;
  }>;
  limitations: string[];
}

export interface T01TemporalInputStub {
  contractVersion: typeof FROZEN_T01_CONTRACT_VERSION;
  profileId: string;
  chartVersion: string;
  targetDateIso: string;
  targetUtcIso: string;
  ianaTimezone?: string;
  dashaYearConventionId?: DashaYearConventionId;
  horizon?: T01TemporalIntervalContract | null;
  dashaYearConventionDays?: number;
  ephemerisSeries?: T01TransitEphemerisSeriesStub | null;
}

export interface T01TemporalProjectionStub {
  contractVersion: typeof FROZEN_T01_CONTRACT_VERSION;
  targetDateIso: string;
  targetUtcIso: string;
  temporalScope: 'snapshot_k09_only' | 't01_full_temporal_series';
  interval: T01TemporalIntervalContract;
  activeDashaStack: {
    mahadasha: PlanetaryStateSubjectName | null;
    antardasha: PlanetaryStateSubjectName | null;
    pratyantardasha: PlanetaryStateSubjectName | null;
    sookshma?: PlanetaryStateSubjectName | null;
    prana?: PlanetaryStateSubjectName | null;
  } | null;
  ephemerisSeriesStatus: T01EphemerisPrecisionClass;
  natalImmutabilityVerified: true;
  limitations: string[];
}

// ============================================================================
// 3. Analytical Toolkit Taxonomy, Progressive Depth, Expansion & Cache Scopes
// ============================================================================

export type AnalyticalToolFamilyId =
  | 'AT01'
  | 'AT02'
  | 'AT03'
  | 'AT04'
  | 'AT05'
  | 'AT06'
  | 'AT07'
  | 'AT08';

export type ToolClass = 'retrieval' | 'analytical' | 'investigative';

export type CapabilityStatus =
  | 'implemented'
  | 'partial'
  | 'provisional'
  | 'deferred'
  | 'unavailable'
  | 'incompatible';

export type AnalyticalToolResponseStatus =
  | 'complete'
  | 'partial'
  | 'unavailable'
  | 'incompatible'
  | 'failed';

export type RetrievalDepth = 'R0' | 'R1' | 'R2' | 'R3';

export type ExpansionAxis =
  | 'vertical'
  | 'relational'
  | 'functional'
  | 'comparative'
  | 'temporal';

export type CacheScopeLevel = 'C1' | 'C2' | 'C3' | 'C4';

export type CacheTierResult =
  | 'c4_memory_hit'
  | 'natal_bundle_hit'
  | 'persisted_dedup_hit'
  | 'persisted_slice_hit'
  | 'computed_fresh'
  | 'bypassed';

export type ToolkitMethodologyScope =
  | 'vedic_parashari'
  | 'divisional'
  | 'nakshatra'
  | 'kp'
  | 'jaimini'
  | 'ashtakavarga'
  | 'classical_rules'
  | 'structural'
  | 'cross_tradition';

export type ExplicitRankingDimension =
  | 'shadbala_bphs_ratio'
  | 'shadbala_total_rupas'
  | 'bav_natal_bindus'
  | 'vimshopaka_ratio'
  | 'pai_direct_influence_count'
  | 'pai_indirect_reach_count'
  | 'q02_ph_d01_intrinsic_capacity'
  | 'q02_ph_d02_positional_integrity'
  | 'q02_ph_d03_operating_condition'
  | 'q02_ph_d04_dependency_integrity'
  | 'q02_ph_d05_divisional_condition';

export interface AnalyticalToolCapabilitySpec {
  toolId: RegisteredAnalyticalToolId;
  family: AnalyticalToolFamilyId;
  familyTitle: string;
  toolClass: ToolClass;
  status: CapabilityStatus;
  underlyingSource: string;
  inputDataDependency: 'none' | 'provisional' | 'ephemeris' | 'evaluation';
  requiresExplicitDimension?: boolean;
  supportedDepths: readonly RetrievalDepth[];
  defaultExpansionAxes: readonly ExpansionAxis[];
  targetSliceKey: ChartIntelligenceSliceKey;
  targetPhase: string;
  description: string;
  limitationNote: string | null;
}

// ============================================================================
// 4. Unified Request, Finding, Verification, Diagnostic Trace & Response
// ============================================================================

export interface AnalyticalToolRequest {
  /** Authoritative authenticated caller identity (server-side verified) */
  actorUserId: string;
  actorIsAdmin?: boolean;
  /** Profile identifier requested */
  profileId: string;
  /** Optional strict chart-version guard; rejects stale client versions cleanly */
  expectedChartVersion?: string;
  /** Logical interface name from the 82-tool registry (`AT01–AT08`) */
  toolId: RegisteredAnalyticalToolId;
  /** Progressive retrieval depth (`R0` orientation -> `R3` raw forensic lineage) */
  retrievalDepth?: RetrievalDepth;
  /** Explicit house frame isolation */
  houseFrame?: ChartIntelligenceHouseFrame;
  /** Target reference date ISO (`YYYY-MM-DD`) */
  referenceDateIso?: string;
  /** Optional methodology focus */
  methodology?: ToolkitMethodologyScope | string;
  /** Mandatory explicit dimension when calling `rankPlanets` (and optional on compare) */
  dimension?: ExplicitRankingDimension | string;
  /** Subject targeting (e.g. `Jupiter`, `Sun`, `Ascendant`) */
  subject?: PlanetaryStateSubjectName | string;
  subjects?: string[];
  targetHouse?: number;
  targetHouses?: number[];
  division?: string;
  configurationId?: string;
  domainId?: K08DomainId | string;
  /** Optional custom propositions / findings / claim for AT08 investigative tools */
  propositionRef?: string;
  hypothesisClaim?: string;
  externalFindings?: readonly K10InvestigationFinding[];
  /** Optional T01 temporal boundary stub passed by callers */
  temporalInput?: Partial<T01TemporalInputStub>;
  /** Optional T08 bitemporal evaluation inputs (anchors, cutoff, mode, scoped memory) */
  temporalEvaluationInput?: {
    asOfEvaluationDateIso?: string;
    evaluationMode?: T08BitemporalEvaluationMode;
    historicalAnchors?: readonly HistoricalLifeAnchor[];
    holdoutTargetAnchorIds?: readonly string[];
    priorMemoryEntries?: readonly TemporalAnalyticalMemoryEntry[];
  };
  /** Strictly false in production; only verification harnesses may enable synthetic_test series */
  allowSyntheticTestHarness?: boolean;
  /** Optional astrologer context key (allowed on C4 interpretive cache ONLY when explicitly supplied) */
  astrologerRef?: string;
  contextVersion?: string;
  /** Optional lazy V2 upgrade trigger when snapshot is missing (default true, strictly 0 credits) */
  allowLazyV2Bridge?: boolean;
  /** Optional extra typed tool parameters */
  params?: Readonly<Record<string, unknown>>;
}

/**
 * Toolkit Finding aligned cleanly with `K10InvestigationFinding` and Toolkit §35.
 */
export interface AnalyticalFinding {
  id: string;
  propositionRef: string;
  methodologyRef: string;
  chartFrame: CanonicalEvidenceFrame | string;
  observation: string;
  analyticalClaim: string;
  direction: 'supporting' | 'constraining' | 'modifying' | 'neutral' | 'unresolved';
  qualificationStatus:
    | 'qualified'
    | 'qualified_with_caveats'
    | 'conditional'
    | 'failed'
    | 'provisional_only'
    | 'indeterminate'
    | 'excluded';
  evidenceRefs: string[];
  ruleRefs: string[];
  prerequisiteRefs: string[];
  contradictionRefs: string[];
  limitations: string[];
  followUpQuestions: string[];
  trustCeiling: PropagatedTrustLevel;
  outputCategory: ChartIntelligenceOutputCategory;
  isProvisional: boolean;
}

export interface VerificationMetadata {
  outputCategory: ChartIntelligenceOutputCategory;
  outputCategoryLabel: string;
  consumerAllowed: boolean;
  trustCeiling: PropagatedTrustLevel | 'unavailable';
  provisional: boolean;
  provisionalTags: string[];
  canonicalCompositesAuthorized: false;
  empiricalStatus: EmpiricalValidationStatus;
  bridgeStatus: BridgeStatus;
  evidenceIds: string[];
  ruleRefs: string[];
  epistemicNotices: string[];
}

export interface AvailableFollowUpHint {
  axis: ExpansionAxis;
  recommendedToolId: RegisteredAnalyticalToolId;
  recommendedDepth: RetrievalDepth;
  reason: string;
  params?: Record<string, unknown>;
}

export interface DiagnosticTrace {
  schemaVersion: typeof ANALYTICAL_TOOLKIT_SCHEMA_VERSION;
  toolkitVersion: typeof ANALYTICAL_TOOLKIT_VERSION;
  executionId: string;
  toolId: RegisteredAnalyticalToolId;
  family: AnalyticalToolFamilyId;
  toolClass: ToolClass;
  capabilityStatus: CapabilityStatus;
  retrievalDepth: RetrievalDepth;
  chartVersion: string;
  natalCacheIdentityHash: string;
  temporalCacheIdentityHash: string;
  cacheScope: CacheScopeLevel;
  cacheTier: CacheTierResult;
  cacheHit: boolean;
  cacheKey: string;
  latencyMs: number;
  evidenceRefsCount: number;
  ruleRefsCount: number;
  llmCallsExecuted: 0;
  creditsMutated: 0;
  lazyV2BridgeInvoked: boolean;
  fallbackUsed: boolean;
}

export interface AnalyticalToolError {
  code:
    | 'UNKNOWN_TOOL'
    | 'UNAUTHORIZED_PROFILE_ACCESS'
    | 'PROFILE_NOT_FOUND'
    | 'CHART_VERSION_MISMATCH'
    | 'MISSING_REQUIRED_DIMENSION'
    | 'INVALID_PARAMETERS'
    | 'CAPABILITY_UNAVAILABLE'
    | 'INTERNAL_EXECUTION_ERROR';
  message: string;
  details?: Record<string, unknown>;
}

export interface AnalyticalToolResponse<TData = Record<string, unknown>> {
  ok: boolean;
  status: AnalyticalToolResponseStatus;
  toolId: RegisteredAnalyticalToolId;
  family: AnalyticalToolFamilyId;
  toolClass: ToolClass;
  capabilityStatus: CapabilityStatus;
  retrievalDepth: RetrievalDepth;
  profileId: string;
  chartVersion: string;
  referenceDateIso: string;
  houseFrame: ChartIntelligenceHouseFrame;
  data: TData | null;
  findings: AnalyticalFinding[];
  entityRefs: EntityRef[];
  availableFollowUps: AvailableFollowUpHint[];
  limitations: string[];
  verification: VerificationMetadata;
  trace: DiagnosticTrace;
  error: AnalyticalToolError | null;
}

// ============================================================================
// 5. Lazy V2 Bridge & Profile Authorization Adapter Contracts
// ============================================================================

export interface AuthorizedProfileRecord {
  userId: string;
  profile: SavedProfileBridgeInput;
  /** Present when caller supplies legacy/existing metadata without inline chart_json */
  hasExistingSnapshot?: boolean;
  creditsRemainingSnapshot?: number | null;
}

export interface SnapshotBundle {
  profileId: string;
  ownerUserId: string;
  chartVersion: string;
  referenceDateIso: string;
  natalBundle: ChartIntelligenceNatalBundle;
  engineResult: ChartIntelligenceEngineResult;
  bridgeStatus: BridgeStatus;
  bridgeReport: BridgeProvenanceReport;
  lazyV2BridgeInvoked: boolean;
  fallbackUsed: boolean;
  bridgeDisclosures: string[];
  /** True when natal data was loaded from persistent Supabase snapshot storage without running the natal pipeline. */
  persistedSnapshotUsed?: boolean;
}

export interface PersistedNatalBundleLoadResult {
  natalBundle: ChartIntelligenceNatalBundle;
  isPartialCoreRehydration: boolean;
  cacheTier: 'supabase_core_rehydrated' | 'supabase_full_snapshot';
}

export interface V2BridgeExecutionResult {
  snapshot: SnapshotBundle;
  persistedSnapshotRequested: boolean;
  creditsMutated: 0;
  originalBirthDataPreserved: true;
}

export interface PersistedNatalSliceLoadResult {
  sliceKey: ChartIntelligenceSliceKey | string;
  houseFrame: ChartIntelligenceHouseFrame;
  epistemic: Record<string, unknown>;
  data: Record<string, unknown>;
  cacheTier: 'memory_hit' | 'supabase_selective_rpc' | 'supabase_hit' | 'persisted_fixture';
}

export interface PersistedLineageEntryLoadResult {
  entityRef: string;
  lineage: LineageInspectionPayload;
  cacheTier: 'memory_hit' | 'supabase_selective_rpc' | 'supabase_hit' | 'persisted_fixture';
}

export interface ToolkitProfileRepository {
  /**
   * Server-side authorization lookup: must verify actor owns `profileId` (or is admin).
   * Returns `'not_found'`, `'forbidden'`, or authorized `AuthorizedProfileRecord`.
   */
  resolveAuthorizedProfile(params: {
    profileId: string;
    actorUserId: string;
    actorIsAdmin?: boolean;
  }): Promise<
    | { ok: true; record: AuthorizedProfileRecord }
    | { ok: false; reason: 'not_found' | 'forbidden'; message: string }
  >;
  /**
   * Optional read-first persistent snapshot lookup invoked on cold isolates before
   * falling back to `runChartIntelligenceNatalPipeline` (OPS-008).
   */
  loadPersistedNatalBundle?(params: {
    profileId: string;
    userId: string;
    profileUpdatedAt: string;
    analyticalUpdatedAt?: string | null;
    bundleVersion: string;
    birthInputRevision?: string | null;
    chartInputRevision?: string | null;
  }): Promise<PersistedNatalBundleLoadResult | null>;
  /**
   * Optional selective pre-computed natal slice loader reused from
   * `chartIntelligenceSnapshotStore.loadNatalSliceSelectively` so cold isolates
   * serve real pre-computed V2/K01–K08/Q01–Q08 findings without synchronous natal
   * recomputation or exposing `__core_stub__` arrays (OPS-008).
   */
  loadPersistedNatalSlice?(params: {
    profileId: string;
    userId: string;
    profileUpdatedAt: string;
    analyticalUpdatedAt?: string | null;
    sliceKey: ChartIntelligenceSliceKey | string;
    houseFrame: ChartIntelligenceHouseFrame;
    birthInputRevision?: string | null;
    chartInputRevision?: string | null;
  }): Promise<PersistedNatalSliceLoadResult | null>;
  /**
   * Optional selective lineage entry loader backed by `lineage_index_json`
   * (`get_natal_snapshot_lineage_entry` RPC) so `getEvidenceLineage` resolves
   * from persisted snapshots without synchronous natal recomputation.
   */
  loadPersistedLineageEntry?(params: {
    profileId: string;
    userId: string;
    profileUpdatedAt: string;
    analyticalUpdatedAt?: string | null;
    entityRef: string;
    birthInputRevision?: string | null;
    chartInputRevision?: string | null;
  }): Promise<PersistedLineageEntryLoadResult | null>;
  /**
   * Optional persisted temporal slice loader backed by `profile_temporal_snapshots`
   * (`domains_slice_json` / `temporal_slice_json`) so `AT05`/`AT06` can read cached
   * gzipped temporal/domains slices without recomputing natal snapshots.
   */
  loadPersistedTemporalSnapshot?(params: {
    profileId: string;
    userId: string;
    profileUpdatedAt: string;
    analyticalUpdatedAt?: string | null;
    natalCacheIdentityHash?: string;
    referenceDateIso: string;
    houseFrame: ChartIntelligenceHouseFrame;
    transitVariantKey?: string;
    sliceKey: 'temporal' | 'domains';
    birthInputRevision?: string | null;
    chartInputRevision?: string | null;
  }): Promise<PersistedNatalSliceLoadResult | null>;
  /**
   * Optional best-effort queue enqueue invoked when a cold Cloudflare Worker isolate
   * has no persisted snapshot ready.
   */
  enqueuePreparationIfMissing?(params: {
    profileId: string;
    userId: string;
    profileUpdatedAt: string;
    bundleVersion: string;
  }): Promise<boolean>;
  /**
   * Optional persisted Dedup Form A natal document loader (`profile_analytical_snapshots.natal_dedup_gz`).
   * Enables AT01–AT08 deep lookups with ZERO natal pipeline recomputations.
   */
  loadPersistedNatalDedup?(params: {
    profileId: string;
    userId: string;
    profileUpdatedAt: string;
    analyticalUpdatedAt?: string | null;
    birthInputRevision?: string | null;
    chartInputRevision?: string | null;
  }): Promise<PersistedNatalDedupLoadResult | null>;
  /**
   * Optional persisted Dedup Form A temporal document loader (`profile_temporal_snapshots.temporal_dedup_gz`).
   * Enables AT06 / domain temporal lookups with ZERO temporal recomputations.
   */
  loadPersistedTemporalDedup?(params: {
    profileId: string;
    userId: string;
    profileUpdatedAt: string;
    analyticalUpdatedAt?: string | null;
    natalCacheIdentityHash?: string;
    referenceDateIso: string;
    houseFrame: ChartIntelligenceHouseFrame;
    transitVariantKey?: string;
    birthInputRevision?: string | null;
    chartInputRevision?: string | null;
  }): Promise<PersistedTemporalDedupLoadResult | null>;
  /**
   * Optional persistence hook invoked asynchronously / non-destructively when
   * lazy V2 bridge generates a new snapshot. Must NEVER touch `profiles.chart_json`
   * or deduct credits.
   */
  saveGeneratedSnapshotNonDestructive?(snapshot: SnapshotBundle): Promise<void>;
}

export interface PersistedNatalDedupLoadResult {
  dedup: NatalDedupDocument;
  header: {
    natalCacheIdentityHash: string;
    engineBundleVersion: string;
    bridgeStatus: string;
    profileUpdatedAt: string;
  };
  cacheTier: 'memory_hit' | 'supabase_hit' | 'persisted_fixture';
}

export interface PersistedTemporalDedupLoadResult {
  dedup: TemporalDedupDocument;
  houseFrame: ChartIntelligenceHouseFrame;
  targetDateIso: string;
  cacheTier: 'memory_hit' | 'supabase_hit' | 'persisted_fixture';
}
