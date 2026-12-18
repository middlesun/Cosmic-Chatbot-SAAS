/**
 * Chart Intelligence (DEV08-B) — Core Contracts & Epistemic Types
 *
 * Pure TypeScript / Web-standard module (zero Node built-ins; Cloudflare Workers safe).
 */

import type {
  ChartIntelligenceOutputCategory,
  Dev08aExperimentalModelSpecEntry,
  Dev08aRefinementIssueEntry,
} from '../analyticalKernel/dev08aGovernanceRegistry';
import type { Q01MeasurementState } from '../analyticalKernel/q01Types';
import type { PropagatedTrustLevel } from '../analyticalKernel/types';
import type { NatalDedupDocument } from './dedupTypes';

export const CHART_INTELLIGENCE_SLICE_KEYS = [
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
  'temporal',
  'lab_models',
  'lab_refinements',
] as const;

export type ChartIntelligenceSliceKey = (typeof CHART_INTELLIGENCE_SLICE_KEYS)[number];

export const ADMIN_ONLY_SLICE_KEYS: ReadonlySet<ChartIntelligenceSliceKey> = new Set([
  'lab_models',
  'lab_refinements',
]);

export const CHART_INTELLIGENCE_HOUSE_FRAMES = ['whole_sign', 'sripati', 'placidus'] as const;
export type ChartIntelligenceHouseFrame = (typeof CHART_INTELLIGENCE_HOUSE_FRAMES)[number];

export type BridgeStatus =
  | 'full_canonical'
  | 'partial_bridged'
  | 'snapshot_pending'
  | 'insufficient_inputs';

export interface EpistemicEnvelope {
  category: ChartIntelligenceOutputCategory;
  displayLabel: string;
  consumerAllowed: boolean;
  requiresDisclosure: boolean;
  epistemicReasons: string[];
  conventionTags: string[];
  caveats: string[];
}

export interface BridgeProvenanceReport {
  bridgeStatus: BridgeStatus;
  provenanceSource: string;
  canonicalLayerAUsed?: boolean;
  canonicalEndpointsUsed?: string[];
  upgradedStrengthLocally: boolean;
  canonicalStrengthStatus: 'verified_local' | 'provisional_local' | 'provider_verified' | 'blocked_missing_inputs';
  nodeConvention: 'mean' | 'true' | 'unspecified';
  ayanamsa: string;
  houseFrameSupport: {
    wholeSign: boolean;
    sripati: boolean;
    placidusKp: boolean;
  };
  missingInputs: string[];
  caveats: string[];
  datasetReadiness: {
    minimumChartReady: boolean;
    comprehensiveFoundationalReady: boolean;
    completenessRatio: number;
  };
}

export interface ChartIntelligenceAccessPolicy {
  allowed: boolean;
  mode: 'full' | 'restricted';
  allowLaboratory: boolean;
  reason: string | null;
}

export interface ChartIntelligenceProfileMeta {
  id: string;
  name: string;
  short_name: string | null;
  is_default: boolean;
  birth_date: string;
  birth_time: string;
  birth_city: string;
  birth_state: string | null;
  birth_country: string;
  latitude: number;
  longitude: number;
  timezone_offset: number;
  is_activated: boolean;
  updated_at: string;
  analytical_updated_at?: string | null;
}

export interface ChartIntelligenceCacheMeta {
  engineBundleVersion: string;
  natalCacheIdentityHash: string;
  temporalCacheIdentityHash: string;
  cacheTier: 'memory_hit' | 'supabase_hit' | 'computed_fresh';
  natalReusedFromCache: boolean;
  computedAtUtc: string;
}

export interface ChartIntelligenceSummaryResponse {
  profile: ChartIntelligenceProfileMeta;
  access: ChartIntelligenceAccessPolicy;
  laboratoryActive: boolean;
  bridge: BridgeProvenanceReport;
  cache: ChartIntelligenceCacheMeta;
  canonicalComposites: {
    canonicalCompositePhi: null;
    canonicalCompositeNci: null;
    canonicalCompositeAhi: null;
    canonicalCompositePai: null;
    canonicalCompositeYsi: null;
    canonicalCompositeDsi: null;
    canonicalCompositeHouse: null;
    canonicalUniversalDeliverabilityScore: null;
    canonicalUniversalActivationScore: null;
    compositeAuthorized: false;
  };
  overview: Record<string, unknown>;
}

export interface ChartIntelligenceSliceResponse<T = Record<string, unknown>> {
  profileId: string;
  sliceKey: ChartIntelligenceSliceKey;
  targetDateIso: string;
  houseFrame: ChartIntelligenceHouseFrame;
  laboratoryActive: boolean;
  epistemic: EpistemicEnvelope;
  cache: ChartIntelligenceCacheMeta;
  data: T;
}

export interface LineageCrossLink {
  label: string;
  pillar: string;
  view: string;
  entityRef?: string;
}

export interface LineageInspectionPayload {
  entityRef: string;
  target: {
    id: string;
    label: string;
    entityType: string;
    subtitle: string;
  };
  epistemic: EpistemicEnvelope;
  metricDefinition: {
    summary: string;
    measurementState: Q01MeasurementState | 'blocked' | 'unavailable';
    trustCeiling: PropagatedTrustLevel | 'unavailable';
    conventionBindings: string[];
  };
  evidenceObservations: Array<{
    evidenceId?: string;
    code: string;
    label: string;
    valueSummary: string;
    sourceDataset: string;
    trust: string;
  }>;
  supportingVsConstraining: {
    supporting: Array<{ label: string; detail: string; weightOrScore?: number | null }>;
    constraining: Array<{ label: string; detail: string; weightOrScore?: number | null }>;
  };
  modificationTrail: Array<{
    mechanismId: string;
    ruleType: 'I05_cancellation' | 'I06_independent_compensation' | 'attenuation' | 'none';
    description: string;
    preState: string;
    postState: string;
  }>;
  mathematicalScaleRules: {
    scaleRange: string;
    compositeAuthorized: false;
    compositeNote: string;
    guardRules: string[];
  };
  dependabilityAndCaveats: {
    issuesTriggered: string[];
    sensitivityNotes: string[];
    oarRefs: string[];
  };
  crossLinks: LineageCrossLink[];
}

export interface ChartIntelligenceLabPayload {
  registerVersion: string;
  models: Dev08aExperimentalModelSpecEntry[];
  refinementRegister: readonly Dev08aRefinementIssueEntry[];
}

export const FRAME_DEPENDENT_SLICE_KEYS = [
  'overview',
  'planets',
  'ascendant',
  'houses',
  'structural',
] as const;

export type PreProjectedFrameKey = 'sripati' | 'placidus';

export interface ProjectedSliceSerialized {
  epistemic: EpistemicEnvelope;
  data: Record<string, unknown>;
}

export type PreProjectedFrameSlices = Partial<
  Record<PreProjectedFrameKey, Record<string, ProjectedSliceSerialized>>
>;

export interface OverviewTimingOverlay {
  temporalFingerprints: Array<{ id: string; summary: string }>;
  activeDashaStack: Record<string, unknown> | null;
  activeIntervals: Array<{
    intervalId: string;
    level: string;
    lord: string;
    startUtc: string;
    endUtcExclusive: string;
    progressFraction: number;
  }>;
  domainPulse: Array<{
    domainId: string;
    entityRef: string;
    label: string;
    natalDeliverabilityStatus: string;
    dynamicTemporalQualification: string;
  }>;
}

export interface NatalTemporalCore {
  schemaVersion: 'natal_temporal_core.1.0';
  engineBundleVersion: string;
  profileId: string;
  profileUpdatedAt: string;
  birthInputRevision?: string | null;
  chartInputRevision?: string | null;
  natalCacheIdentityHash: string;
  computedAtUtc: string;
  bridgeReport: BridgeProvenanceReport;
  ascendantSign: string;
  moonSign: string;
  counts: {
    natalEvidenceLength: number;
    k03CearLength: number;
    k05PmlLength: number;
    k06FindingsLength: number;
    k07CirLength: number;
    q08ScenariosLength: number;
    k08ResponsibilitiesLength: number;
  };
  k01: {
    sourceInputFingerprint: string;
    minimumChartReady: boolean;
    canonicalBirthInstant: Record<string, unknown>;
    temporalEvidence: Array<Record<string, unknown>>;
    natalEvidenceCore: Array<Record<string, unknown>>;
    lineageByRoot: Array<[string, string[]]>;
    partialOverlapEvidenceIds: string[];
  };
  k02: {
    ascendantSignD1: string | null;
    subjectTrust: Record<string, PropagatedTrustLevel | null>;
    phiSlim: Array<Record<string, unknown>>;
  };
  k03: {
    functionalOrientationProfiles: Record<string, Record<string, unknown>>;
  };
  k04: {
    chartIdHash: string;
    nonEvidenceNodeTuples: Array<[string, string, string, string]>;
    vedicEvidenceNodeCount: number;
    edgeTuples: Array<[string, string, string, string, string]>;
    configurationParticipants: Array<Record<string, unknown>>;
  };
  k05: {
    targetProfilesList: Array<Record<string, unknown>>;
    qualificationEvaluations: Array<Record<string, unknown>>;
  };
  k06: {
    collectivePlanetaryCores: Array<Record<string, unknown>>;
  };
  k08: {
    schemaVersion: string;
    engineVersion: string;
    registryVersion: string;
    chartVersion: string;
    sourceInputFingerprint: string;
    baselineChartHash: string;
    k08CoreHash: string;
    k08CompleteHash: string;
    independentFromTemporalDasha: true;
    usagePolicyTier: string;
    empiricalStatus: string;
    compositeAuthorized: false;
    responsibilityIdOrder: string[];
    responsibilityProfilesByPlanet: Record<string, Array<Record<string, unknown>>>;
    configurationDeliverabilityRecords: Array<Record<string, unknown>>;
    houseDeliverabilityProfiles: Record<string, Record<string, unknown>>;
    prerequisiteLedger: Record<string, unknown>;
    bottlenecks: Array<Record<string, unknown>>;
    dependencyConcentrations: Array<Record<string, unknown>>;
    periodLordNatalDossiers: Record<string, Record<string, unknown>>;
    domainDeliverability: Record<string, Record<string, unknown>>;
    domainPlanetMatrix: Array<Record<string, unknown>>;
    functionalExpressionPathways: Array<Record<string, unknown>>;
    natalDeliverabilitySignature: {
      fingerprints: Array<{ fingerprintId: string; active: boolean }>;
      competingAxesPreserved: Array<{ simultaneousCompetingForces: boolean }>;
    };
    threeTierOutputs: {
      tier1_focused: Record<string, unknown>;
      byteSizes: {
        tier1Bytes: number;
        tier2Bytes: number;
        tier3Bytes: number;
        invariantPassed: boolean;
      };
    };
    lawsEnforced: string[];
    r05RulesExecuted: string[];
  };
  q07q08: {
    cacheIdentityHash: string;
    chartVersion: string;
    usagePolicyTier: string;
    q08RunId: string;
    bdiProfileId: string;
    plausibleTimeKnown: boolean;
    boundaryExposedEntries: Array<Record<string, unknown>>;
    robustCoreProps: Array<{
      subjectEntityId: string;
      dependabilityClass: string;
      bucket: string;
    }>;
  };
}

export interface ChartIntelligenceSnapshotRecord {
  profileId: string;
  userId: string;
  natalCacheIdentityHash: string;
  engineBundleVersion: string;
  birthInputRevision?: string | null;
  chartInputRevision?: string | null;
  bridgeStatus: BridgeStatus;
  bridgeReport: BridgeProvenanceReport;
  summaryProjection: Record<string, unknown>;
  natalSlices: Record<string, Record<string, unknown>>;
  frameSlices?: PreProjectedFrameSlices;
  natalTemporalCore?: NatalTemporalCore | null;
  natalDedup?: NatalDedupDocument | null;
  natalMdFull?: string | null;
  natalMdMicro?: string | null;
  lineageIndex: Record<string, LineageInspectionPayload>;
  updatedAtUtc: string;
}
