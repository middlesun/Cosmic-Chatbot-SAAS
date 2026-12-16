/**
 * CosmicCouncil — Deterministic Natal & Timing Analytical Digest Contracts (Checkpoint 1)
 *
 * Implements the authoritative intermediate layer in:
 *   Complete Computational Intelligence -> Deterministic Analytical Digests
 *     -> AI Astrological Working Notes -> Consultation Intelligence
 *
 * Strict Non-Negotiable Constraints:
 *  - Pure TypeScript / Web-standard contracts (ZERO `node:*` imports; Cloudflare Workers safe).
 *  - ZERO LLM calls, ZERO live/paid API calls, ZERO DB writes, ZERO mutation of upstream bundles.
 *  - ZERO fabricated composite scores (`compositeAuthorized: false`) or event probabilities
 *    (`canonicalEventProbability: null`, `empiricalStatus: 'not_validated'`).
 *  - Dual-channel non-subtraction preserved (`S` vs `C`, `T_S(t)` vs `T_C(t)`).
 *  - Rahu/Ketu Shadbala and Ashtakavarga remain strictly `null` (never coerced to `0`).
 *  - I05 targeted cancellation vs I06 independent compensation kept distinct, preserving
 *    ORIGINAL -> MODIFIED -> RESIDUAL condition lineage.
 *  - Explicit provenance & omission tracking (`full_canonical` vs `partial_bridged` vs
 *    `persisted_slice_projection` vs `unavailable`).
 */

import type { EmpiricalValidationStatus, PlanetaryStateSubjectName, PropagatedTrustLevel } from '../analyticalKernel/types';
import type { K08DomainId } from '../analyticalKernel/k08Types';
import type { K10AdjudicatedVerdict } from '../analyticalKernel/k10Types';
import type { ChartIntelligenceNatalBundle, ChartIntelligenceEngineResult } from './pipelineRunner';

export const ANALYTICAL_DIGEST_SCHEMA_VERSION = 'analytical_digest.1.0' as const;

export type DigestEvidenceOrigin =
  | 'full_canonical'
  | 'partial_bridged'
  | 'persisted_slice_projection'
  | 'unavailable';

export type DigestFieldAvailability =
  | 'available'
  | 'provisional'
  | 'unavailable'
  | 'truncated_in_slice_projection';

export interface DigestOmissionEntry {
  fieldOrBlock: string;
  status:
    | 'unavailable'
    | 'provisional'
    | 'truncated_in_slice_projection'
    | 'omitted_from_slice_contract';
  reason: string;
  sourceModule?: string;
}

export interface PersistedSliceBundleInput {
  metadata?: {
    profileId?: string;
    profileName?: string;
    birthDate?: string;
    birthTime?: string;
    targetDateIso?: string;
    generatedAtUtc?: string;
    bridgeStatus?: string;
    canonicalStrengthStatus?: string;
    natalCacheIdentityHash?: string;
    temporalCacheIdentityHash?: string;
    ayanamsa?: string;
    nodeConvention?: string;
    [key: string]: unknown;
  };
  slices?: Record<string, { epistemic?: unknown; data?: Record<string, unknown> } | undefined>;
}

// ============================================================================
// Natal Analytical Digest — Input & Output Contracts
// ============================================================================

export interface NatalDigestExtractionInput {
  /** Authoritative unpruned or lean Natal Bundle (or full ChartIntelligenceEngineResult). */
  natalBundle?: ChartIntelligenceNatalBundle | null;
  /** Optional pre-evaluated Natal K10 Adjudication Bundle (if omitted, computed on-the-fly). */
  natalK10?: unknown;
  /** Mode B fallback: pre-projected 16-slice export (e.g. uncondensed_cl.json). */
  persistedSlicesExport?: PersistedSliceBundleInput | null;
  /** Optional human-readable profile metadata when not embedded in slice metadata. */
  profileMeta?: {
    profileId?: string;
    profileName?: string;
    birthDate?: string;
    birthTime?: string;
    ianaTimezone?: string | null;
    latitude?: number | null;
    longitude?: number | null;
    locationLabel?: string | null;
  };
}

export interface NatalDigestExtractionOptions {
  /** Whether to execute Natal K10 Adjudication across all 9 domains + CDRs when K01-K08 present (default: true). */
  evaluateNatalK10?: boolean;
  /** Maximum CDR propositions to include in Natal K10 (default: 12). */
  maxK10ConfigPropositions?: number;
  /** Maximum follow-up gap requests per K10 proposition (default: 4). */
  maxFollowUpGapsPerProposition?: number;
}

export interface NatalEpistemicFoundationBlock {
  identity: {
    profileId: string | null;
    profileName: string | null;
    birthDate: string | null;
    birthTime: string | null;
    utcIso: string | null;
    julianDayUt: number | null;
    ianaTimezone: string | null;
    historicalUtcOffsetHours: number | null;
    coordinates: { latitude: number | null; longitude: number | null };
    locationLabel: string | null;
    birthTimePrecision: string | null;
    birthTimeUncertaintyMinutes: number | null;
  };
  traditionAndConventions: {
    tradition: 'vedic_sidereal';
    ayanamsa: string | null;
    ayanamsaDegrees: number | null;
    nodeConvention: 'mean' | 'true' | string | null;
    primaryHouseSystem: string | null;
    supportedHouseFrames: string[];
    frameSeparationEnforced: true;
    calculationConventions: unknown;
  };
  provenance: {
    evidenceOrigin: DigestEvidenceOrigin;
    bridgeStatus: string | null;
    canonicalStrengthStatus: string | null;
    prunedForProductionLean: boolean | null;
    datasetCompletenessSummary: unknown;
    externalValidationBlockers: string[];
  };
  birthTimeAndBoundarySensitivity: {
    birthDataIntegrityProfile: unknown;
    dependabilitySummary: unknown;
    boundarySensitivityMap: {
      countsByClassification: Record<string, number>;
      exposedSubjects: unknown[];
      unboundedSubjects: unknown[];
      entries: unknown[];
    } | null;
    q08SensitivityScenarios: unknown[];
    k06SensitivityScenarios: unknown[];
    sandhiBoundaryEntities: string[];
    robustNatalCoreSummary: {
      countsByBucket: Record<string, number>;
      bucketA_robust_core: unknown[];
      bucketB_stable_and_conditional: unknown[];
      bucketC_sensitive: unknown[];
      bucketD_indeterminate: unknown[];
    } | null;
    methodologicalVsComputationalRecords: unknown[];
    q03AscendantCondition: unknown;
  };
  omissionsAndLimitations: {
    structuredOmissions: DigestOmissionEntry[];
    limitations: string[];
    bridgeCaveats: string[];
  };
  epistemicLocks: {
    compositeAuthorized: false;
    canonicalEventProbability: null;
    empiricalStatus: EmpiricalValidationStatus;
    rahuKetuShadbalaBavStrictlyNull: true;
    nonSubtractionEnforced: true;
    zeroNodeBuiltins: true;
    zeroLlmCalls: true;
  };
}

export interface ClassicalPlanetDossierRow {
  planet: PlanetaryStateSubjectName;
  entityRef: string;
  isClassicalPlanet: boolean;
  isLunarNode: boolean;
  d1Placement: {
    longitudeDeg: number | null;
    sign: string | null;
    signIndex: number | null;
    degreeInSign: number | null;
    dms: string | null;
    houseWholeSign: number | null;
    nakshatra: string | null;
    pada: number | null;
    nakshatraLord: string | null;
    signLord: string | null;
    dignity: string | null;
    isPushkaraNavamsha: boolean | null;
    isPushkaraBhaga: boolean | null;
    isMrityuBhaga: boolean | null;
    mrityuBhagaDegree: number | null;
    isGandanta: boolean | null;
  };
  multiFramePositions: {
    bhavaChalitHouse: number | null;
    shiftedInBhavaChalit: boolean | null;
    kpPlacidusHouse: number | null;
    shiftedInKpPlacidus: boolean | null;
    kpStarLord: string | null;
    kpSubLord: string | null;
    kpSubSubLord: string | null;
    westernTropicalSign: string | null;
    westernTropicalHouse: number | null;
    westernTropicalDegreeInSign: number | null;
    westernDignity: string | null;
  };
  navamsaD9: {
    sign: string | null;
    dignity: string | null;
    isVargottama: boolean | null;
    divisionalClassification: string | null;
  };
  operatingAndMotion: {
    motionState: string | null;
    dailySpeedDegPerDay: number | null;
    isRetrograde: boolean | null;
    isCombust: boolean | null;
    combustionStatus: string | null;
    sunSeparationDeg: number | null;
    inGrahaYuddha: boolean | null;
    grahaYuddhaRole: string | null;
    avasthas: {
      baladi: string | null;
      baladiStrengthPercent: number | null;
      jagradadi: string | null;
      deeptadi: string | null;
    };
  };
  /** Strictly null for Rahu and Ketu (never 0). */
  shadbala: {
    applicable: boolean;
    status: string;
    totalRupas: number | null;
    totalVirupas: number | null;
    bphsMinRupas: number | null;
    bphsUncappedRatio: number | null;
    bphsThresholdMet: boolean | null;
    modernMinRupas: number | null;
    modernUncappedRatio: number | null;
    sixFoldFamilies: {
      sthanaBala: number | null;
      digBala: number | null;
      kalaBala: number | null;
      cheshtaBala: number | null;
      naisargikaBala: number | null;
      drikBala: number | null;
    } | null;
    subcomponents: Record<string, unknown> | null;
    ishtaPhala: number | null;
    kashtaPhala: number | null;
  } | null;
  /** Strictly null for Rahu and Ketu. */
  ashtakavargaNatalSignBavBindus: number | null;
  vimshopaka: {
    shodashvargaScore: number | null;
    normalizedRatio: number | null;
    tier: string | null;
    allSchemes: Record<string, unknown> | null;
  } | null;
}

export interface ClassicalHouseDossierRow {
  houseNumber: number;
  entityRef: string;
  wholeSign: {
    sign: string | null;
    lord: string | null;
    lordPlacedInHouse: number | null;
    lordDignity: string | null;
    occupants: string[];
  };
  sripatiBhavaChalit: {
    available: boolean;
    bhavaMadhyaDeg: number | null;
    bhavaSandhiStartDeg: number | null;
    bhavaSandhiEndDeg: number | null;
    occupants: string[];
    shiftedFromWholeSign: string[];
  };
  kpPlacidus: {
    available: boolean;
    cuspLongitudeDeg: number | null;
    sign: string | null;
    signLord: string | null;
    starLord: string | null;
    subLord: string | null;
    subSubLord: string | null;
    occupants: string[];
    shiftedFromWholeSign: string[];
    kpVerdict: string | null;
  };
  bhavabala: {
    available: boolean;
    source: string | null;
    verificationStatus: string | null;
    totalVirupas: number | null;
    totalRupas: number | null;
    rank: number | null;
    components: {
      bhavadhipatiVirupas: number | null;
      bhavaDigVirupas: number | null;
      bhavaDrishtiVirupas: number | null;
    };
    direction: string | null;
    signClass: string | null;
    astrowayComparisonVirupas: number | null;
    missingOrBlockedComponents: string[];
  };
  savBindus: number | null;
  aspectsReceived: string[];
  tags: {
    isLagna: boolean;
    isKendra: boolean;
    isTrikona: boolean;
    isDusthana: boolean;
    isUpachaya: boolean;
    isMaraka: boolean;
  };
}

export interface ClassicalDossierParityBlock {
  availability: DigestFieldAvailability;
  ascendant: {
    vedicD1: unknown;
    d9Navamsa: unknown;
    bhavaChalit: unknown;
    kpCusp1: unknown;
    westernAscendant: unknown;
    specialConditionFlags: unknown;
  } | null;
  planetsAll9: ClassicalPlanetDossierRow[];
  housesAll12: ClassicalHouseDossierRow[];
  ashtakavarga: {
    savBySignIndex: number[];
    savTotal: number | null;
    /** Strictly 7 classical planets only (Sun..Saturn), zero Rahu/Ketu. */
    bavByClassicalPlanet: Record<string, number[]>;
    reductionsAndPinda: {
      available: boolean;
      savAfterTrikonaShodhana: number[] | null;
      savAfterTrikonaTotal: number | null;
      perPlanet: Record<string, unknown> | null;
    };
  } | null;
  vargas: {
    availableDivisions: string[];
    chartsByDivision: Record<string, unknown>;
    crossVargaConsistencyMatrix: unknown[];
    vimshopakaSummary: unknown;
    pushkaraNavamshaAudit: unknown[];
  } | null;
  kpSystem: {
    available: boolean;
    cusps12: unknown[];
    planetSignificators: unknown[];
    houseSignificators: unknown[];
    rulingPlanets: unknown;
    ascendantSub: unknown;
    fortuna: unknown;
    planetCuspalPositions: unknown;
  };
  jaimini: {
    available: boolean;
    charaKarakas: unknown;
    arudhaPadas: unknown;
    upapada: unknown;
    atmakarakaNavamsa: unknown;
    argalaAnalysis: unknown;
    rasiDrishti: unknown;
    grahaDrishti: unknown;
    jaiminiYogas: unknown;
    unavailableReason?: string;
  };
  vimshottariTimeline: {
    available: boolean;
    birthBalance: unknown;
    levelsObserved: string[];
    maxDepthObserved: number | null;
    mahadashas: unknown[];
    antardashaWindowCount: number | null;
    natalTimelineSummary: unknown;
  };
  structuralSummaries: {
    elementalModalityDistribution: unknown;
    westernChartTelemetry: unknown;
    specialPoints: unknown;
  } | null;
}

export interface PlanetaryIntelligenceEntry {
  planet: PlanetaryStateSubjectName;
  entityRef: string;
  isClassicalPlanet: boolean;
  shadbalaApplicable: boolean;
  ashtakavargaApplicable: boolean;
  authorityK03AndQ04: {
    k03FunctionalOrientation: unknown;
    k03HighestAuthority: string | null;
    k03LowestAuthority: string | null;
    cearCount: number | null;
    q04AuthorityVector: unknown;
    q04ActiveFingerprints: unknown[];
  };
  operatingHealthQ02AndQ07: {
    trustCeiling: PropagatedTrustLevel | string | null;
    q02Dimensions: unknown[];
    q02ActiveFingerprints: unknown[];
    q02CompetingChannelBalance: unknown;
    q02StrictVsComprehensiveDelta: unknown;
    q07MixedConditionProfile: unknown;
  };
  modificationsK05: {
    stateTransition: unknown;
    pmlEntries: unknown[];
    residualConstraints: string[];
    neechaBhangaAudit: unknown | null;
  };
  deliverabilityK08: {
    overallStatuses: string[];
    perResponsibilityProfiles: unknown[];
    truncatedInSource: boolean;
  };
}

export interface NatalAnalyticalDigest {
  schemaVersion: typeof ANALYTICAL_DIGEST_SCHEMA_VERSION;
  digestKind: 'natal_analytical_digest';
  generatedAtUtc: string;
  sourceInputFingerprint: string | null;
  natalCacheIdentityHash: string | null;

  /** Block 1: Epistemic foundation, conventions, provenance, sensitivity & omissions. */
  epistemicFoundation: NatalEpistemicFoundationBlock;

  /** Classical Astrological Dossier Parity (D1..D60, Shadbala, Bhavabala, AV, KP, Jaimini, Dashas). */
  classicalDossier: ClassicalDossierParityBlock;

  /** Block 2: Complete 9-graha planetary intelligence (nodes isolated with null Shadbala/BAV). */
  planetaryIntelligence: {
    byPlanet: Record<PlanetaryStateSubjectName, PlanetaryIntelligenceEntry>;
    summaryNotes: string[];
  };

  /** Block 3: Structural & relational intelligence (K04 + K06). */
  structuralAndRelational: {
    availability: DigestFieldAvailability;
    dispositorArchitecture: {
      architectureType?: string;
      structuralDeductions?: string[];
      chainsBySubject: unknown;
      terminalBasins: unknown;
      parivartanaExchanges: unknown[];
      tarjanCollectiveCores: unknown[];
      d1DciSummary: unknown;
    };
    authorityConcentrationS02: unknown[];
    panchadhaMaitri: unknown[];
    grahaDrishtiAndConjunctions: {
      aspectEdges: unknown[];
      tightConjunctions: unknown[];
      nigSummary: {
        nodeCount: number | null;
        edgeCount: number | null;
        projectionsCount: number | null;
      };
      p08PlanetaryFootprints: unknown[];
    };
    criticalDependenciesS03: unknown[];
    bottlenecksS04: unknown[];
    resilienceAndRedundancyS05S06: {
      domainResilience: unknown[];
      redundancyPathways: unknown[];
    };
    foundationalIntegrityS07: unknown;
    houseArchitectureS08: {
      houseStructuralRecords: unknown[];
      houseInterconnectionMatrixSummary: unknown;
    };
    reinforcementsAndConstraintsS10S11: {
      reinforcements: unknown[];
      constraints: unknown[];
    };
    balanceAndPolarisationS12: unknown[];
    crossVargaArchitectureS13: unknown;
    lifeDomainInterdependenceS14: unknown;
    emergentPatternsS16: unknown[];
    structuralFindings: unknown[];
  };

  /** Block 4: Modification intelligence (K05 + Q05/Q06, I05 cancellation vs I06 compensation). */
  modificationIntelligence: {
    availability: DigestFieldAvailability;
    i01QualificationSummary: {
      trueCount: number;
      falseCount: number;
      indeterminateCount: number;
      evaluations: unknown[];
    };
    yogas: {
      qualifiedOrConditional: unknown[];
      suppressedOrFailed: unknown[];
      providerReportedUnverified: unknown[];
      coverageSummary: unknown;
    };
    doshas: {
      /** Preserves originalCondition -> I05 mitigation/cancellation -> I06 independent compensation -> residualCondition */
      evaluatedDoshas: unknown[];
      doshaHighlights: unknown[];
    };
    neechaBhangaAudits: unknown[];
    interactionMechanismsK05: {
      pmlEntriesCount: number;
      stateTransitions: unknown;
      degreeSensitivity: unknown;
      independentContributionsI02: unknown[];
      reinforcementsI03: unknown[];
      attenuationsI04: unknown[];
      cancellationVsCompensationI05I06: unknown[];
      transformationsI07: unknown[];
      limitationsI08: unknown[];
      conditionalActivationsI09: unknown[];
      dependencyTransmissionsI10: unknown[];
      synergiesI11: unknown[];
      saturationsI12: unknown[];
      competitionProfilesI13: unknown[];
      emergentConfigurationsI14: unknown[];
      unresolvedRequirements: unknown[];
    };
    yogaDoshaCoexistence: unknown;
  };

  /** Block 5: Conflict & reconciliation intelligence (K07 CF01-CF14, CR01-CR09, RM01-RM08). */
  conflictAndReconciliation: {
    availability: DigestFieldAvailability;
    summaryCounts: Record<string, number> | null;
    conflictsCIRs: unknown[];
    reconciliationsRERs: unknown[];
    conflictDependencyLinks: unknown[];
    unreconcilableComputationalDiscrepancies: unknown[];
    issueRegisterFindingsSummary: unknown[];
    conflictResolutionMatrix: unknown[];
    competingMathProfiles: unknown[];
    nonCollapseNotice: string;
  };

  /** Block 6: House & life-domain intelligence (K06, Q07, K08 — ALL 9 domains & 34 subfunctions). */
  houseAndLifeDomainIntelligence: {
    availability: DigestFieldAvailability;
    housesFunctionalDeliverability: Record<number, unknown>;
    domainsAll9: Record<K08DomainId, unknown>;
    domainPlanetMatrix: unknown[];
    potentialDeliverabilityMatrix: unknown[];
    causalPathwaysAndPrerequisites: {
      expressionPathways: unknown[];
      expressionPathwaysTruncated: boolean;
      prerequisiteLedgerRecords: unknown[];
      bottlenecks: unknown[];
      pathwayOverlaps: unknown[];
      dependencyConcentrations: unknown[];
      stressTestScenarios: unknown[];
    };
    natalDeliverabilitySignature: unknown;
  };

  /** Block 7: Natal K10 adjudication across all 9 domains + top CDRs + Lagna. */
  natalK10Adjudication: {
    source: 'evaluated_live_on_natal_bundle' | 'caller_supplied' | 'unavailable';
    engineVersion: string | null;
    k10Hash: string | null;
    r09RulesExecutedCount: number | null;
    summaryCounts: Record<string, number> | null;
    domainVerdictsAll9: Record<
      K08DomainId,
      {
        propositionId: string;
        title: string;
        targetSubjects: string[];
        targetHouses: number[];
        initialProposedVerdict: K10AdjudicatedVerdict;
        adjudicatedVerdict: K10AdjudicatedVerdict;
        verdictChangedFromInitial: boolean;
        verdictChangeDirection: string;
        highestSupportingAuthority: string;
        highestConstrainingAuthority: string;
        independentUnits: {
          supporting: number;
          constraining: number;
          collapsedDuplicates: number;
        };
        dependabilityCeiling: string;
        robustCoreBucket: string;
        qualifyingConditions: string[];
        constraintsAndBottlenecks: string[];
        limitations: string[];
        unresolvedTensions: string[];
        adjudicationSummary: string;
        lineageDedupAudit: unknown;
        contradictions: unknown[];
        counterAnalysisChallenges: unknown[];
        sufficiencyLedger: unknown;
        followUpGapRequests: unknown[];
      } | null
    >;
    configurationAndLagnaVerdicts: unknown[];
    unavailableReason?: string;
  };

  extractionMetrics: {
    executionTimeMs: number;
    k10AdjudicationTimeMs: number;
    countsSummary: {
      planetsExtracted: number;
      housesExtracted: number;
      vargaDivisionsExtracted: number;
      k05PmlCount: number;
      k07CirsCount: number;
      k07RersCount: number;
      k08PathwaysCount: number;
      k08PrerequisitesCount: number;
      k10PropositionsAdjudicated: number;
      k10DomainsCovered: number;
    };
  };
}

// ============================================================================
// Timing Analytical Digest — Input & Output Contracts
// ============================================================================

export interface TimingDigestExtractionInput {
  /** Authoritative ChartIntelligenceEngineResult (contains k01ToK07, q07q08, k08, k09, t01..t08). */
  engineResult?: ChartIntelligenceEngineResult | null;
  /** Mode B fallback: pre-projected 16-slice export (e.g. uncondensed_cl.json). */
  persistedSlicesExport?: PersistedSliceBundleInput | null;
  /** Optional natal digest metadata for cross-linking profile identity. */
  profileMeta?: NatalDigestExtractionInput['profileMeta'];
}

export interface TimingDigestExtractionOptions {
  /** Whether to evaluate T06–T08 across all 9 K08 domains when full kernel outputs are available (default: true). */
  expandAll9DomainsT06ToT08?: boolean;
  /** Reuse pre-computed T06/T07/T08 on `engineResult` when its domain matches `'career'` (default: true). */
  reusePrecomputedCareerT06ToT08?: boolean;
  /** Optional bitemporal evaluation mode for T08 multi-domain expansion (default: `'blind_predictive'`). */
  t08EvaluationMode?: 'blind_predictive' | 'explanatory_retrospective' | 'prospective_frozen';
  /** Also compute isolated `'career'` T06–T08 timing benchmark inside metrics (default: false). */
  measureCareerBaselineTiming?: boolean;
}

export interface TimingDomainConvergenceAndAdjudicationRecord {
  domain: K08DomainId;
  source: 'precomputed_on_engine' | 'evaluated_in_timing_digest' | 'persisted_slice_projection';
  t06Convergence: {
    multiClockDossierMCCD: unknown;
    evaluatedWindows: unknown[];
    pairwiseAssessments: unknown[];
    divergences: unknown[];
    leaveOneMethodOutLOMO: unknown[];
    leaveOneClockOrClusterOutLOCO: unknown[];
    methodRegistry: unknown[];
  } | null;
  t07Windows: {
    eventPropositionEPR: unknown;
    actionPropositionAPR: unknown;
    candidateWindows: unknown[];
    blockedPathways: unknown[];
    windowComparisons: unknown[];
    pursuitAlignmentPAIT: unknown;
    muhurtaAssessment: unknown;
  } | null;
  t08Adjudication: {
    t08Hash: string | null;
    evaluationMode: string | null;
    asOfEvaluationDateIso: string | null;
    conclusionClass: string | null;
    primaryVerdict: K10AdjudicatedVerdict | string | null;
    precisionCeiling: string | null;
    uncertainty8D: unknown;
    threeRobustCores: unknown;
    sensitivityFamilies: unknown[];
    tmr16OperationsCount: number | null;
    nonEventAssessment: unknown;
    prospectiveRegistrationPayload: unknown;
    epistemicNotices: string[];
    k10DomainAdjudicationSummary: unknown;
  } | null;
}

export interface TimingAnalyticalDigest {
  schemaVersion: typeof ANALYTICAL_DIGEST_SCHEMA_VERSION;
  digestKind: 'timing_analytical_digest';
  generatedAtUtc: string;
  sourceInputFingerprint: string | null;
  natalCacheIdentityHash: string | null;
  temporalCacheIdentityHash: string | null;

  /** Epistemic foundation & ephemeris provenance. */
  epistemicFoundation: {
    profileId: string | null;
    profileName: string | null;
    referenceDateIso: string | null;
    targetUtcIso: string | null;
    ianaTimezone: string | null;
    evidenceOrigin: DigestEvidenceOrigin;
    ephemerisProvenance: string | null;
    precisionClass: string | null;
    providerSource: string | null;
    cadence: string | null;
    outerPlanetsSupported: boolean | null;
    velocitiesAvailableForOuterPlanets: boolean | null;
    t01ToT08Provenance: unknown;
    t03DeferredMechanisms: unknown[];
    omissionsAndLimitations: {
      structuredOmissions: DigestOmissionEntry[];
      limitations: string[];
      epistemicNotices: string[];
    };
    epistemicLocks: {
      compositeAuthorized: false;
      canonicalEventProbability: null;
      empiricalStatus: EmpiricalValidationStatus;
      scalarPdaProductBlocked: true;
      dualChannelNonSubtractionEnforced: true;
      natalImmutabilityVerified: true;
    };
  };

  /** Block 1: Chronological intelligence (T01, T02, K09). */
  chronologicalIntelligence: {
    availability: DigestFieldAvailability;
    timebase: unknown;
    conventionCatalog: unknown[];
    activeStack: unknown;
    activeIntervals: unknown[];
    upcomingTransitions: unknown[];
    boundaryEvents: unknown[];
    periodLordProfiles: {
      tpapProfiles: unknown[];
      periodLordDossiers: unknown[];
    };
    atigSummary: unknown;
    clockRegistry: unknown[];
  };

  /** Block 2: Co-period intelligence (T02, K09). */
  coPeriodIntelligence: {
    availability: DigestFieldAvailability;
    coPeriodInteractions: unknown[];
    deduplicationAudit: unknown;
    periodAuthorityConcentrationPac: number | null;
    structuralSignatures: unknown[];
    structuralTurnover: unknown;
    preservedResidualConstraints: string[];
    dossierCollectionIndexPP01ToPP20: unknown[];
  };

  /** Block 3: Transit intelligence (T03, K09). */
  transitIntelligence: {
    availability: DigestFieldAvailability;
    transitBodiesAtTarget: unknown[];
    retrogradeStationEpisodes: unknown[];
    transitNatalContacts: unknown[];
    ashtakavargaTransitBindings: unknown[];
    natalSusceptibilities: unknown[];
    periodLordTransitAlignments: unknown[];
  };

  /** Block 4: Activation intelligence (T04, K09). */
  activationIntelligence: {
    availability: DigestFieldAvailability;
    activationDependencyGraph: unknown;
    activationRecords: unknown[];
    orderedInteractionsAndModifications: unknown[];
    yogaTemporalProfilesYTAP: unknown[];
    doshaTemporalProfilesDTAP: unknown[];
    temporalFunctionalPathwaysTFEP: unknown[];
    emergentStructuresES: unknown[];
    residualRecordsTR: unknown[];
    configurationActivationsK09: unknown[];
    dependencyActivationsK09: unknown[];
  };

  /** Block 5: Dynamic life-domain intelligence & emergent phases (T05, K09 — ALL 9 domains). */
  dynamicLifeDomainIntelligence: {
    availability: DigestFieldAvailability;
    horizonStartUtcIso: string | null;
    horizonEndUtcExclusiveIso: string | null;
    phasesEqualRawDashaBoundaries: boolean | null;
    spansAcrossDashaBoundariesCount: number | null;
    splitsWithinSingleDashaCount: number | null;
    /** All 9 domains with separated T_S(t) vs T_C(t) architectures, emphasis, intensity, momentum, resilience, and all 34 subfunctions. */
    all9DomainProfiles: Record<K08DomainId, unknown>;
    crossDomainInteractions: unknown[];
    emergentLifePhasesELPR: unknown[];
    phaseTransitions: unknown[];
    dynamicStructuralSignatureDTSS: unknown;
    activeTemporalFingerprints: unknown[];
    k09ConflictReconciliationLedger: unknown;
  };

  /** Block 6: Multi-clock convergence & temporal adjudication across ALL 9 domains (T06–T08). */
  convergenceAndAdjudicationAll9Domains: {
    coverageMode: 'all_9_domains_evaluated' | 'persisted_slice_single_domain_only' | 'unavailable';
    evaluatedDomainIds: K08DomainId[];
    omittedDomainIds: K08DomainId[];
    byDomain: Record<K08DomainId, TimingDomainConvergenceAndAdjudicationRecord | null>;
    crossDomainSummaryTable: Array<{
      domain: K08DomainId;
      evaluated: boolean;
      natalDeliverability: string | null;
      mccdVerdict: string | null;
      eprLadderLevel: string | null;
      aprActionMode: string | null;
      candidateWindowsCount: number | null;
      blockedPathwaysCount: number | null;
      t08ConclusionClass: string | null;
      t08PrimaryVerdict: string | null;
      precisionCeiling: string | null;
      wCoreInterval: { startUtcIso: string; endUtcExclusiveIso: string; durationHours?: number } | null;
    }>;
  };

  extractionMetrics: {
    executionTimeMs: number;
    t06ToT08All9DomainsTimeMs: number;
    t06ToT08SingleDomainCareerTimeMs: number | null;
    countsSummary: {
      activeIntervalsCount: number;
      coPeriodCellsCount: number;
      transitContactsCount: number;
      activationRecordsCount: number;
      emergentPhasesCount: number;
      t05DomainsCovered: number;
      t06ToT08DomainsCovered: number;
    };
  };
}
