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

export type BridgeStatus = 'full_canonical' | 'partial_bridged' | 'insufficient_inputs';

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

export interface ChartIntelligenceSnapshotRecord {
  profileId: string;
  userId: string;
  natalCacheIdentityHash: string;
  engineBundleVersion: string;
  bridgeStatus: BridgeStatus;
  bridgeReport: BridgeProvenanceReport;
  summaryProjection: Record<string, unknown>;
  natalSlices: Record<string, Record<string, unknown>>;
  lineageIndex: Record<string, LineageInspectionPayload>;
  updatedAtUtc: string;
}
