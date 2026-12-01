export type ChartIntelligenceHouseFrame = 'whole_sign' | 'sripati' | 'placidus';

export type ChartIntelligenceSliceKey =
  | 'overview'
  | 'planets'
  | 'ascendant'
  | 'houses'
  | 'vargas'
  | 'dispositors'
  | 'structural'
  | 'yogas_doshas'
  | 'modifications'
  | 'conflicts'
  | 'deliverability'
  | 'domains'
  | 'temporal'
  | 'dependability'
  | 'lab_models'
  | 'lab_refinements';

export type ChartIntelligencePillarId =
  | 'overview'
  | 'entities'
  | 'structural'
  | 'configurations'
  | 'deliverability'
  | 'temporal'
  | 'laboratory';

export type ChartIntelligenceViewId =
  | 'synthesis'
  | 'dependability'
  | 'planets'
  | 'ascendant'
  | 'houses'
  | 'vargas'
  | 'dispositors'
  | 'criticality'
  | 'yogas-doshas'
  | 'modifications'
  | 'conflicts'
  | 'pathways'
  | 'domains'
  | 'clocks'
  | 'windows'
  | 'verification'
  | 'sandbox'
  | 'refinements';

export interface IntelligenceViewDef {
  id: ChartIntelligenceViewId;
  pillarId: ChartIntelligencePillarId;
  label: string;
  title: string;
  plainEnglish: string;
  sliceKey: ChartIntelligenceSliceKey;
  adminOnly?: boolean;
}

export interface IntelligencePillarDef {
  id: ChartIntelligencePillarId;
  label: string;
  subtitle: string;
  adminOnly?: boolean;
  views: IntelligenceViewDef[];
}

export const INTELLIGENCE_PILLARS: readonly IntelligencePillarDef[] = [
  {
    id: 'overview',
    label: 'Overview',
    subtitle: 'Chart synthesis & data trust',
    views: [
      {
        id: 'synthesis',
        pillarId: 'overview',
        label: 'Executive Synthesis',
        title: 'Executive Chart Synthesis',
        plainEnglish: 'Foundational chart anchors, active Dasha ladder & domain pulse',
        sliceKey: 'overview',
      },
      {
        id: 'dependability',
        pillarId: 'overview',
        label: 'Data Dependability',
        title: 'Birth-Data Integrity & Dependability',
        plainEnglish: 'Dataset provenance, strength readiness & birth-time stability',
        sliceKey: 'dependability',
      },
    ],
  },
  {
    id: 'entities',
    label: 'Entities & Frames',
    subtitle: 'Planets, Lagna, houses & Vargas',
    views: [
      {
        id: 'planets',
        pillarId: 'entities',
        label: 'Planetary Matrix',
        title: 'Planetary Matrix',
        plainEnglish: 'Classical Grahas (5D/10D) and Lunar Nodes (7D) unaveraged',
        sliceKey: 'planets',
      },
      {
        id: 'ascendant',
        pillarId: 'entities',
        label: 'Ascendant Triad',
        title: 'Ascendant & Foundational Triad',
        plainEnglish: 'Lagna 8D structural anchor, Lagnesh, Kendras & Trikonas',
        sliceKey: 'ascendant',
      },
      {
        id: 'houses',
        pillarId: 'entities',
        label: 'Houses & Topology',
        title: 'Houses & Structural Topology',
        plainEnglish: '12 Bhavas across Whole-Sign, Sripati & KP Placidus frames',
        sliceKey: 'houses',
      },
      {
        id: 'vargas',
        pillarId: 'entities',
        label: 'Vargas & Nakshatras',
        title: 'Signs, Nakshatras & Divisional Congruence',
        plainEnglish: 'D1/D9 resonance, Vargottama checks & Vimshopaka alignment',
        sliceKey: 'vargas',
      },
    ],
  },
  {
    id: 'structural',
    label: 'Structural Graph',
    subtitle: 'Dispositor flows & bottlenecks',
    views: [
      {
        id: 'dispositors',
        pillarId: 'structural',
        label: 'Dispositor Chains',
        title: 'Dispositor Chains, Cores & Concentration',
        plainEnglish: 'Sign-lord dependency flows, Parivartana & Tarjan cycle basins',
        sliceKey: 'dispositors',
      },
      {
        id: 'criticality',
        pillarId: 'structural',
        label: 'Criticality & Backups',
        title: 'Criticality, Bottlenecks & Alternative Pathways',
        plainEnglish: 'Authority concentration, planetary cores & single-point bottlenecks',
        sliceKey: 'structural',
      },
    ],
  },
  {
    id: 'configurations',
    label: 'Yogas & Tensions',
    subtitle: 'Formations, cancellations & conflicts',
    views: [
      {
        id: 'yogas-doshas',
        pillarId: 'configurations',
        label: 'Yoga & Dosha Registry',
        title: 'Yoga & Dosha Registry',
        plainEnglish: 'Three-valued formations evaluated independently without subtraction',
        sliceKey: 'yogas_doshas',
      },
      {
        id: 'modifications',
        pillarId: 'configurations',
        label: 'Modification Ledger',
        title: 'Modification & Residual Ledger',
        plainEnglish: 'Neecha Bhanga, I05 cancellations & I06 independent compensations',
        sliceKey: 'modifications',
      },
      {
        id: 'conflicts',
        pillarId: 'configurations',
        label: 'Conflict Explorer',
        title: 'Conflict & Reconciliation Explorer',
        plainEnglish: 'Competing planetary signals preserved as side-by-side poles',
        sliceKey: 'conflicts',
      },
    ],
  },
  {
    id: 'deliverability',
    label: 'Deliverability',
    subtitle: 'Natal capacity & life domains',
    views: [
      {
        id: 'pathways',
        pillarId: 'deliverability',
        label: 'Expression Pathways',
        title: 'Per-Responsibility & Expression Pathways',
        plainEnglish: 'Natal pathway prerequisites and bottlenecks independent of Dasha',
        sliceKey: 'deliverability',
      },
      {
        id: 'domains',
        pillarId: 'deliverability',
        label: 'Life Domain Matrix',
        title: 'Life Domain & Potential-vs-Delivery Matrix',
        plainEnglish: 'Nine life domains separating Supporting (D_S) & Constraining (D_C)',
        sliceKey: 'domains',
      },
    ],
  },
  {
    id: 'temporal',
    label: 'Timing & Clocks',
    subtitle: 'Dashas, Gochar & corridors',
    views: [
      {
        id: 'clocks',
        pillarId: 'temporal',
        label: 'Multi-Clock Clocks',
        title: 'Multi-Clock & Lineage-Adjusted Convergence',
        plainEnglish: 'Synchronized Vimshottari, Chara, KP & Gochar timing tracks',
        sliceKey: 'temporal',
      },
      {
        id: 'windows',
        pillarId: 'temporal',
        label: 'Temporal Windows',
        title: 'Analytical Temporal Windows & Domain Overlay',
        plainEnglish: 'Core vs envelope activation windows with natal immutability',
        sliceKey: 'temporal',
      },
      {
        id: 'verification',
        pillarId: 'temporal',
        label: 'Timing Ledger',
        title: 'Timing Verification Ledger',
        plainEnglish: 'Ephemeris precision, step transitions & sensitivity notes',
        sliceKey: 'temporal',
      },
    ],
  },
  {
    id: 'laboratory',
    label: 'Laboratory',
    subtitle: 'Admin-only specs & OARs',
    adminOnly: true,
    views: [
      {
        id: 'sandbox',
        pillarId: 'laboratory',
        label: 'Experimental Sandbox',
        title: 'Experimental Model Sandbox',
        plainEnglish: 'Unapproved experimental scalar models (strictly quarantined)',
        sliceKey: 'lab_models',
        adminOnly: true,
      },
      {
        id: 'refinements',
        pillarId: 'laboratory',
        label: 'Refinements OAR-01..10',
        title: 'Refinement Workbench OAR-01..10',
        plainEnglish: 'Open analytical refinement register & canonical strength notes',
        sliceKey: 'lab_refinements',
        adminOnly: true,
      },
    ],
  },
];

export const ALL_INTELLIGENCE_VIEWS: readonly IntelligenceViewDef[] =
  INTELLIGENCE_PILLARS.flatMap((p) => p.views);

export function resolvePillarAndView(
  pillarParam?: string,
  viewParam?: string,
  allowLab = false
): { pillar: IntelligencePillarDef; view: IntelligenceViewDef } {
  const availablePillars = INTELLIGENCE_PILLARS.filter((p) => !p.adminOnly || allowLab);
  const matchedPillar =
    availablePillars.find((p) => p.id === pillarParam) || availablePillars[0];
  const matchedView =
    matchedPillar.views.find((v) => v.id === viewParam) || matchedPillar.views[0];
  return { pillar: matchedPillar, view: matchedView };
}

export type EpistemicCategoryCode =
  | 'verified'
  | 'classical'
  | 'a08_vector'
  | 'experimental'
  | 'approved'
  | 'blocked'
  | 'provisional';

export interface EpistemicEnvelopeClient {
  epistemicCategory: string;
  epistemicLabel: string;
  measurementState: 'measured' | 'provisional' | 'missing' | 'not_applicable';
  trustCeiling: string;
  empiricalStatus: 'not_validated';
  compositeAuthorized: false;
  conventionTags: string[];
  caveats: string[];
}

export function normalizeEpistemicCategory(
  envelope?: Partial<EpistemicEnvelopeClient> | null,
  explicit?: EpistemicCategoryCode
): EpistemicCategoryCode {
  if (explicit) return explicit;
  if (!envelope) return 'classical';
  const rawRecord = envelope as Record<string, unknown>;
  const cat = String(envelope.epistemicCategory || rawRecord.category || '').toLowerCase();
  const state = String(envelope.measurementState || '').toLowerCase();
  const trust = String(envelope.trustCeiling || '').toLowerCase();

  if (state === 'missing' || state === 'not_applicable' || trust === 'blocked') return 'blocked';
  if (cat.includes('experimental') || cat.includes('sandbox')) return 'experimental';
  if (cat.includes('approved') || cat.includes('model')) return 'approved';
  if (cat.includes('vector') || cat.includes('multidimensional')) return 'a08_vector';
  if (state === 'provisional' || trust === 'provisional' || cat.includes('provisional')) return 'provisional';
  if (cat.includes('verified') || trust === 'usable' || trust === 'verified') return 'verified';
  return 'classical';
}

export interface BridgeProvenanceClient {
  bridgeStatus: 'full_canonical' | 'partial_bridged' | 'insufficient_inputs';
  provenanceSource: string;
  upgradedStrengthLocally: boolean;
  canonicalStrengthStatus: 'verified_local' | 'provisional_local' | 'blocked_missing_inputs';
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

export interface IntelligenceProfileMeta {
  id: string;
  name: string;
  short_name?: string | null;
  is_default: boolean;
  birth_date: string;
  birth_time: string;
  birth_city: string;
  birth_state?: string | null;
  birth_country: string;
  latitude: number;
  longitude: number;
  timezone_offset: number;
  is_activated: boolean;
  updated_at: string;
}

export interface IntelligenceCacheMeta {
  engineBundleVersion: string;
  natalCacheIdentityHash: string;
  temporalCacheIdentityHash: string;
  cacheTier: 'memory_hit' | 'supabase_hit' | 'computed_fresh';
  natalReusedFromCache: boolean;
  computedAtUtc: string;
}

export interface IntelligenceSummaryResponse {
  profile: IntelligenceProfileMeta;
  access: {
    tier: 'personal' | 'pro' | 'guru';
    isAdmin: boolean;
    canViewStandardIntelligence: boolean;
    canToggleLaboratoryMode: boolean;
  };
  laboratoryActive: boolean;
  bridge: BridgeProvenanceClient;
  cache: IntelligenceCacheMeta;
  canonicalComposites: {
    compositeAuthorized: false;
    [key: string]: null | false;
  };
  overview: Record<string, unknown>;
}

export interface IntelligenceSliceResponse {
  profileId: string;
  sliceKey: ChartIntelligenceSliceKey;
  targetDateIso: string;
  houseFrame: ChartIntelligenceHouseFrame;
  laboratoryActive: boolean;
  epistemic: EpistemicEnvelopeClient;
  cache: IntelligenceCacheMeta;
  data: Record<string, unknown>;
}

export interface LineageInspectionPayloadClient {
  entityRef: string;
  target: {
    id: string;
    label: string;
    entityType: string;
    subtitle: string;
  };
  epistemic: EpistemicEnvelopeClient;
  metricDefinition: {
    summary: string;
    measurementState: string;
    trustCeiling: string;
    conventionBindings: string[];
  };
  evidenceObservations: Array<{
    evidenceId: string;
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
  crossLinks: Array<{
    label: string;
    pillar: ChartIntelligencePillarId | string;
    view: ChartIntelligenceViewId | ChartIntelligenceSliceKey;
    entityRef?: string;
  }>;
}

export const JYOTISH_TERM_GLOSSARY: Readonly<Record<string, string>> = {
  Lagna: 'Rising sign at birth — foundational structural anchor',
  Lagnesh: 'Ruler of the Ascendant sign',
  Mahadasha: 'Major planetary life-chapter cycle',
  Antardasha: 'Secondary sub-period inside a Mahadasha',
  Pratyantardasha: 'Fine-grained timing phase inside an Antardasha',
  Gochar: 'Current planetary transit movement in the sky',
  Navamsa: 'D9 divisional chart showing inner resilience & partnership alignment',
  Shadbala: 'Classical six-fold planetary strength measured in Rupas',
  Bhavabala: 'Classical house strength measured in Virupas & Rupas',
  Sarvashtakavarga: 'Combined 12-house point tally (SAV bindus) measuring house support',
  'Neecha Bhanga': 'Classical cancellation/redemption of a planet’s debilitation',
  'KP Sub-Lord': 'Micro-division ruler determining house delivery in KP astrology',
  Dispositor: 'Sign ruler receiving and channeling a planet’s energy',
  Parivartana: 'Mutual sign exchange linking two planets across houses',
};

export function formatShortSign(sign: unknown): string {
  return typeof sign === 'string' && sign.trim() ? sign.trim() : '—';
}

export function formatNumber(val: unknown, decimals = 2): string {
  if (typeof val === 'number' && Number.isFinite(val)) {
    return val.toFixed(decimals);
  }
  return '—';
}

export function sliceKeyToRoute(
  key: ChartIntelligenceSliceKey
): { pillar: ChartIntelligencePillarId; view: ChartIntelligenceViewId } {
  const found = ALL_INTELLIGENCE_VIEWS.find((v) => v.sliceKey === key);
  if (found) return { pillar: found.pillarId, view: found.id };
  return { pillar: 'overview', view: 'synthesis' };
}

// ─── Phase 6 Admin Laboratory Client Interfaces ──────────────────────────────
export interface LabPhiPlanetEvaluationClient {
  planet: string;
  entityRef: string;
  dimensions: {
    'PH-D01': number | null;
    'PH-D02': number | null;
    'PH-D03': number | null;
    'PH-D04': number | null;
    'PH-D05': number | null;
  };
  phiC3Hyb50: number | null;
  phiC3W25Sensitivity: number | null;
  phiC5FlrHyb: number | null;
  floorDelta: number | null;
  a01: number | null;
  a02: number | null;
  partialDiagnosticWithoutShadbala: number | null;
  sunIssue5Delta: number | null;
  blockedReason: string | null;
}

export interface LabAhiEvaluationClient {
  entityRef: 'ascendant:Ascendant';
  lagneshPlanet: string | null;
  canonicalCompositeAhi: null;
  corePresetAWeights: readonly number[];
  corePresetBWeights: readonly number[];
  coreInputs: {
    ahD01SafetyMargin: number | null;
    ahD02LagneshPhiA01: number | null;
    ahD03H1NonOverlap: number | null;
    ahD04AlignPathways: number | null;
    ahD05KendraTrikona: number | null;
    ahD06DciConcentration: number | null;
    ahD08Resilience: number | null;
  };
  ahiPresetA: number | null;
  ahiPresetB: number | null;
  oar09Delta: number | null;
  partialProxyWithoutLagneshShadbala: number | null;
  flat6BaselineNoLagnesh: number | null;
  blockedReason: string | null;
}

export interface LabPaiSubjectEvaluationClient {
  subject: string;
  entityRef: string;
  isNode: boolean;
  authInputs: Record<string, number | null>;
  infInputs: Record<string, number | null>;
  paiAuthA01: number | null;
  paiAuthGovSensitivity: number | null;
  paiInfA02: number | null;
}

export interface LabYsiConfigEvaluationClient {
  entityRef: string;
  configurationId: string;
  name: string;
  qualificationState: string;
  conditionCoverageRatio: number;
  isClusterPrimary: boolean;
  dimensions: {
    ysD02Normalized: number | null;
    ysD02RawRatio: number | null;
    ysD03Normalized: number | null;
    ysD04Normalized: number | null;
    ysD07Distinct: number | null;
  };
  ysiGatedHyb50: number | null;
  blockedReason: string | null;
}

export interface LabDsiConfigEvaluationClient {
  entityRef: string;
  configurationId: string;
  name: string;
  qualificationState: string;
  residualStatus: string;
  rawDsD02: number | null;
  origNorm: number | null;
  residualNormM0: number | null;
  residualNormPartialProbeM40: number | null;
  hasI05Cancellation: boolean;
  hasI06Compensation: boolean;
  blockedReason: string | null;
}

export interface LabHouseEvaluationClient {
  houseNumber: number;
  entityRef: string;
  lordPlanet: string | null;
  lordCapacityNorm: number | null;
  digPlusDrishtiVirupas: number | null;
  digDrishtiNorm: number | null;
  bhavabalaVirupas: number | null;
  savBindus: number | null;
  savNorm: number | null;
  hsNonOverlap352540: number | null;
  hsComb6040: number | null;
  delta6040MinusNonOverlap: number | null;
  constrainingChannelsCount: number;
  residualConstraintsCount: number;
  blockedReason: string | null;
}

export interface LabExperimentalModelsEvaluationClient {
  registerVersion: string;
  canonicalComposites: Record<string, null | false>;
  empiricalStatus: 'not_validated';
  phiByPlanet: Record<string, LabPhiPlanetEvaluationClient>;
  nciNodes: Array<{
    node: 'Rahu' | 'Ketu';
    entityRef: string;
    canonicalCompositeNci: null;
    shadbalaAndBavFabricated: false;
    nodeConvention: string;
    dimensionCount: number;
  }>;
  ahi: LabAhiEvaluationClient;
  paiBySubject: Record<string, LabPaiSubjectEvaluationClient>;
  ysiByConfig: LabYsiConfigEvaluationClient[];
  dsiByConfig: LabDsiConfigEvaluationClient[];
  houses: LabHouseEvaluationClient[];
  houseParetoGroupIds: string[][];
}

export interface OarDiagnosticProbeClient {
  issueId: string;
  title: string;
  affectedFamilies: string[];
  status: string;
  triggered: boolean;
  severity: 'active_on_chart' | 'informational' | 'blocked_missing_inputs';
  summary: string;
  liveChartFinding: string;
  affectedEntityRefs: string[];
  metrics: Record<string, string | number | boolean | null>;
  beforeAfterDelta: {
    baselineLabel: string;
    baselineValue: number | null;
    alternativeLabel: string;
    alternativeValue: number | null;
    delta: number | null;
  } | null;
}

export interface ZeroVsNullAuditClient {
  auditId: string;
  family: string;
  title: string;
  subjectRef: string;
  zeroBehaviorExpected: string;
  nullBehaviorExpected: string;
  observedZeroValue: number | null;
  observedNullValue: number | null;
  distinctionVerified: boolean;
  notes: string;
}

export interface LabPlanetOverlayEntryClient {
  entityRef: string;
  phiC3Hyb50: number | null;
  phiC5FlrHyb: number | null;
  paiAuthA01: number | null;
  paiInfA02: number | null;
  oarPins: string[];
  blockedReason: string | null;
}

export interface LabHouseOverlayEntryClient {
  entityRef: string;
  hsNonOverlap352540: number | null;
  hsComb6040: number | null;
  delta: number | null;
  oarPins: string[];
  blockedReason: string | null;
}

export interface LabConfigOverlayEntryClient {
  entityRef: string;
  polarClass: 'yoga' | 'dosha';
  experimentalScore: number | null;
  secondaryLabel: string | null;
  oarPins: string[];
  blockedReason: string | null;
}

export interface LabProviderDiffReportClient {
  profileId: string;
  generatedAtUtc: string;
  zeroLiveApiCalls: true;
  empiricalStatus: 'not_validated';
  canonicalCompositesAuthorized: false;
  availableSnapshots: {
    localV2Canonical: boolean;
    savedLegacyChartJson: boolean;
    cachedAstroWaySession: {
      sessionId: string;
      status: string;
      successfulCount: number;
      totalPlannedCount: number;
    } | null;
    cachedFreeAstroApiSummary: boolean;
  };
  canonicalStrengthSummary: {
    chartFingerprint: string;
    empiricalStatus: string;
    empiricalBadgeText: string;
    houseGeometrySummary: {
      canonicalHouseSystem: string;
      sripatiVsAstroWayHouse1Swing: {
        sripatiSign: string | null;
        sripatiLord: string | null;
        sripatiMadhyaDeg: number | null;
        astroWayPlacidusMidpointSign: string | null;
        astroWayPlacidusMidpointLord: string | null;
        astroWayPlacidusMidpointMadhyaDeg: number | null;
        bhavadhipatiSwingVirupas: number | null;
      };
    };
    providerVsCanonicalComparison: {
      discrepancyCountsByCategory?: Record<string, number>;
      alignmentChecklist?: Array<{
        itemId: string;
        label: string;
        status: string;
        notes: string;
      }>;
      deltaRows?: Array<{
        entityType: string;
        entityId: string;
        component: string;
        referenceProvider: string;
        canonicalValue: number | string | null;
        referenceValue: number | string | null;
        deltaVirupas: number | null;
      }>;
    };
    issueRegisterDispositions: Array<{
      issueNumber: number;
      title: string;
      disposition: string;
      verifiedObservations: string;
      openExternalBoundary: string;
    }>;
  } | null;
  shadbalaReconciliation: {
    authoritativeDesignation: string;
    sunThresholdInvestigation?: {
      providerSunRupas: number | null;
      ratioAt5_0Threshold: number | null;
      ratioAt6_5Threshold: number | null;
      flipsPassFailStatus: boolean;
    };
    perPlanet?: Array<{
      planet: string;
      provider: {
        totalVirupas: number;
        rupas: number;
        ratio: number;
        cheshtaBala: number | null;
      } | null;
      legacyLocal: {
        totalVirupas: number;
        rupas: number;
        ratio: number;
        chestaBala: number;
      } | null;
      deltas?: {
        totalVirupasProviderMinusLocal: number | null;
        ratioProviderMinusLocal: number | null;
      };
    }>;
    methodologicalInvestigation?: {
      cheshtaBalaZeroLuminaries?: {
        detectedOnProvider: boolean;
        sunProviderCheshta: number | null;
        moonProviderCheshta: number | null;
        ishtaKashtaImpactNote: string;
      };
    };
  } | null;
  limitations: string[];
}
