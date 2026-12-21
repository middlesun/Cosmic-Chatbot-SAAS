/**
 * Pure Web-Standard TypeScript contracts for Canonical Dedup Form A JSON
 * (`full_natal_intelligence.v1` + `full_temporal_intelligence.v1`) and
 * Deterministic Hybrid Markdown Consultation Sheet Rendering.
 *
 * Strictly zero `node:*` imports (Cloudflare Workers safe).
 */

export const HYBRID_MD_K08_DOMAINS = [
  'wealth',
  'career',
  'relationships',
  'education',
  'family',
  'creativity',
  'residence',
  'social_influence',
  'spirituality',
] as const;

export type HybridMdDomainId = (typeof HYBRID_MD_K08_DOMAINS)[number];

export type MarkdownRenderMode = 'full' | 'micro' | 'domain';

export type EpistemicReliabilityTag = '[S]' | '[D]' | '[U]';

export interface MarkdownRenderOptions {
  mode: MarkdownRenderMode;
  /** Required when `mode === 'domain'`. Ignored otherwise. */
  domain?: HybridMdDomainId;
  /** Decimal places for coordinate/strength display rounding (default: 4 for coords, 2 for bala). */
  coordDecimals?: number;
  /** Optional label override for chart header (defaults to profileId / city). */
  profileLabel?: string;
}

export interface MarkdownRenderStats {
  bytes: number;
  lines: number;
  words: number;
  /** Rough ceiling estimate `ceil(bytes / 4)` (no local BPE tokenizer). */
  estimatedTokensDiv4: number;
  /** Rough ceiling estimate `ceil(words * 1.35)` (no local BPE tokenizer). */
  estimatedTokensWords: number;
  natalBytes: number;
  temporalBytes: number;
  internedRefs: {
    limitations: number;
    rulesAndNotes: number;
    conceptsAndProse: number;
    temporalNotes: number;
    temporalProse: number;
  };
}

export interface MarkdownRenderResult {
  markdown: string;
  mode: MarkdownRenderMode;
  domain: HybridMdDomainId | null;
  includesTemporal: boolean;
  stats: MarkdownRenderStats;
}

export type DedupRecord = Record<string, unknown>;

export interface NatalDedupBirthInstant {
  birthDate: string;
  birthTime: string;
  birthTimePrecision: string;
  birthTimeUncertaintyMinutes: number | null;
  city: string;
  state: string | null;
  country: string;
  latitude: number;
  longitude: number;
  ianaTimezone: string;
  historicalUtcOffsetHours: number;
  isDst: boolean;
  utcIso: string;
  julianDayUt: number | null;
}

export interface NatalDedupDocument {
  epistemicAndConventions: {
    schemaVersion: string;
    profileId: string;
    natalCacheIdentityHash: string;
    engineBundleVersion: string;
    birthInstant: NatalDedupBirthInstant;
    conventions: DedupRecord;
    epistemicLocksOnce: DedupRecord;
    datasetManifestSummary: DedupRecord;
    q08DependabilityOverview: DedupRecord;
  };
  chartFoundation: {
    panchang: DedupRecord | null;
    sadeSatiNatal: DedupRecord | null;
    ascendantsByFrame: DedupRecord;
    lagnaProfileQ03: DedupRecord | null;
    planets: Record<string, DedupRecord>;
    houses: DedupRecord[];
    derivedHouseReference?: DedupRecord[];
    ashtakavarga: DedupRecord;
    vargas: {
      divisionsCount: number;
      placementSchema?: string;
      byDivision: Record<string, DedupRecord>;
    };
    kpSignificatorsAndRulingPlanets: DedupRecord | null;
    vimshottariFullTimeline: DedupRecord | null;
    westernTropicalTelemetry: DedupRecord | null;
    extendedProviderDatasets: DedupRecord | null;
  };
  relationalAndStructural: {
    dispositorArchitecture: DedupRecord;
    panchadhaMaitri: DedupRecord;
    grahaDrishtiAndConjunctions: DedupRecord;
    k06StructuralArchitecture: DedupRecord;
    q08BirthTimeSensitivity: DedupRecord;
  };
  configurationsAndModifications: {
    coverageSummary: DedupRecord;
    yogas: DedupRecord[];
    doshas: DedupRecord[];
    clusters?: unknown;
    coexistenceInteractions?: unknown;
    k05PmlEntriesCount: number;
    k05PmlEntries: DedupRecord[];
    k05NeechaBhangaAudit?: unknown;
    k05ConfigurationIntegrityRecordsRestored: DedupRecord[];
    k05MechanismsCatalogRestored: DedupRecord;
  };
  conflictsAndReconciliation: {
    totalCirs: number;
    fourAxisStatusDistribution: DedupRecord;
    activeNcsFingerprints: DedupRecord[];
    cirRecords: DedupRecord[];
    reconciliationRecords: DedupRecord[];
    conflictResolutionMatrixRestored: DedupRecord[];
    conflictClusters?: unknown;
    unreconcilableDiscrepancies?: unknown;
    residualCandidateProbes?: unknown;
  };
  deliverabilityAndDomains: {
    activeFingerprints: DedupRecord[];
    prerequisiteLedger: unknown;
    bottlenecks?: unknown;
    responsibilitiesCount: number;
    planetaryResponsibilities: DedupRecord[];
    pathwaysCount: number;
    allFunctionalExpressionPathwaysUntruncated: DedupRecord[];
    domainDeliverabilityAll9: Record<string, DedupRecord>;
    domainPlanetMatrix?: unknown;
    potentialDeliverabilityMatrix?: unknown;
    pathwayOverlaps?: unknown;
    dependencyConcentrations?: unknown;
    stressTestScenarios?: unknown;
    competingAxesPreserved?: unknown;
    residualLimitations?: string[];
  };
  natalK10Complete: {
    k10Hash: string;
    summaryCounts: DedupRecord;
    propositionsCount: number;
    propositions: DedupRecord[];
    k10FindingCatalog: Record<string, DedupRecord>;
  };
  sharedCatalogs: {
    limitationsAndCaveats?: Record<string, string>;
    notesAndConstraints?: Record<string, string>;
    repeatedProse?: Record<string, string>;
  };
}

export interface TemporalDedupDocument {
  epistemicAndNatalReference: {
    schemaVersion: string;
    targetDateIso: string;
    targetUtcIso: string;
    natalReference: DedupRecord;
    temporalCacheIdentityHash: string;
    provenanceAndEphemeris: DedupRecord;
    deferredMechanismsT03?: DedupRecord[];
    epistemicLocksOnce: DedupRecord;
  };
  chronologyAndPeriodsT01T02K09: DedupRecord;
  transitsT03K09: DedupRecord;
  activationT04K09: DedupRecord;
  dynamicDomainsT05K09: DedupRecord;
  multiClockConvergenceAndAdjudicationAll9DomainsT06ToT08: {
    t06MethodCatalogOnce: Record<string, DedupRecord>;
    crossDomainSummaryTable: DedupRecord[];
    byDomain: Record<string, DedupRecord>;
  };
  sharedCatalogs: {
    limitationsNotesAndNotices?: Record<string, string>;
    repeatedProse?: Record<string, string>;
  };
}
