/**
 * Time Tracker — Shared Pure-TypeScript Contracts (Checkpoint 1 + Checkpoint 2)
 *
 * Strictly zero `node:*` imports. Enforces CosmicCouncil analytical & epistemic
 * invariants (`compositeAuthorized: false`, `canonicalEventProbability: null`,
 * I01 non-subtraction of Support and Constraint, explicit provenance).
 */

export type TimeTrackerHorizonId = 'intraday' | 'week' | 'month' | 'year' | 'lifetime';

export type IntradayProvenance = 'local_astronomical_ephemeris' | 'provider_series_exact';

export type K08KernelDomainId =
  | 'wealth'
  | 'career'
  | 'relationships'
  | 'education'
  | 'family'
  | 'creativity'
  | 'residence'
  | 'social_influence'
  | 'spirituality';

export interface IntradayLocationPreset {
  id: string;
  label: string;
  city: string;
  country: string;
  latitude: number;
  longitude: number;
  ianaTimezone: string;
}

export interface TimeTrackerLocationContext {
  id: string;
  label: string;
  city: string;
  state?: string | null;
  country: string;
  latitude: number;
  longitude: number;
  ianaTimezone: string;
  source: 'query_override' | 'profile_current' | 'profile_birth' | 'preset_default';
}

export interface SunriseSunsetResult {
  dateLocalIso: string;
  ianaTimezone: string;
  utcOffsetHours: number;
  isDstActive: boolean;
  sunriseUtcIso: string | null;
  sunsetUtcIso: string | null;
  nextSunriseUtcIso: string | null;
  prevSunsetUtcIso: string | null;
  sunriseLocalTime: string | null;
  sunsetLocalTime: string | null;
  solarNoonLocalTime: string | null;
  dayLengthMinutes: number | null;
  nightLengthMinutes: number | null;
  polarCondition: 'normal' | 'midnight_sun' | 'polar_night';
  civilWeekdayIndex: number; // 0 = Sun .. 6 = Sat
  civilWeekdayName: string;
}

export interface VedicSolarDayContext {
  targetUtcIso: string;
  targetLocalDateIso: string;
  targetLocalTime: string;
  isPreSunrise: boolean;
  vedicWeekdayIndex: number; // 0 = Sun .. 6 = Sat
  vedicWeekdayName: string;
  sanskritVara: string;
  dayRuler: string;
  preDawnNote: string | null;
}

export interface PlanetaryHoraBlock {
  horaIndex1To24: number;
  periodSegment1To12: number;
  isDayHora: boolean;
  lord: string;
  startUtcIso: string;
  endUtcIso: string;
  startLocalTime: string;
  endLocalTime: string;
  durationMinutes: number;
  isActive: boolean;
  plainTheme: string;
}

export interface IntradayKalaWindow {
  kind: 'rahu_kaal' | 'yamaganda' | 'gulika_kalam' | 'abhijit_muhurta';
  label: string;
  category: 'caution' | 'auspicious';
  eighthPartIndex: number | null;
  startUtcIso: string;
  endUtcIso: string;
  startLocalTime: string;
  endLocalTime: string;
  isActive: boolean;
  isWednesdayException: boolean;
  note: string;
}

export interface IntradayPanchangSnapshot {
  tithiIndex1To30: number;
  tithiName: string;
  paksha: 'Shukla' | 'Krishna';
  lunarElongationDeg: number;
  moonLonDeg: number;
  sunLonDeg: number;
  moonSignIndex: number;
  moonSign: string;
  moonNakshatraIndex: number;
  moonNakshatra: string;
  moonNakshatraLord: string;
  moonPada: number;
  lagnaSignIndex: number;
  lagnaSign: string;
  lagnaDegreeInSign: number;
  yogaIndex1To27: number;
  yogaName: string;
  karanaName: string;
}

export interface IntradayTransitionEvent {
  id: string;
  kind:
    | 'sunrise'
    | 'sunset'
    | 'moon_nakshatra'
    | 'moon_pada'
    | 'tithi'
    | 'lagna_shift'
    | 'rahu_kaal'
    | 'abhijit_muhurta';
  label: string;
  detail: string;
  utcIso: string;
  localTime: string;
  positionPct: number; // 0..100 across the Vedic solar day (Sunrise -> Next Sunrise)
  category: 'solar' | 'lunar' | 'caution' | 'auspicious' | 'lagna';
}

export interface IntradayDayBundle {
  provenance: IntradayProvenance;
  provenanceDisclosure: string;
  location: {
    label: string;
    latitude: number;
    longitude: number;
    ianaTimezone: string;
  };
  solar: SunriseSunsetResult;
  vedicDay: VedicSolarDayContext;
  horas: PlanetaryHoraBlock[];
  activeHora: PlanetaryHoraBlock | null;
  kalas: IntradayKalaWindow[];
  panchang: IntradayPanchangSnapshot;
  transitions: IntradayTransitionEvent[];
}

export type TimeTrackerDomainId =
  | 'career'
  | 'wealth'
  | 'relationships'
  | 'wellbeing'
  | 'learning'
  | 'home'
  | 'creativity'
  | 'service'
  | 'spiritual';

export type DomainStructuralState =
  | 'Core Activated'
  | 'Conditional'
  | 'Contested'
  | 'Dormant';

export type SignalBandLabel = 'Quiet' | 'Moderate' | 'Elevated' | 'Strong';
export type ConstraintBandLabel = 'Minimal' | 'Watchful' | 'Elevated' | 'Heavy';
export type ConfidenceTier = 'High' | 'Moderate' | 'Exploratory';

export interface DomainTimingEvaluation {
  domainId: TimeTrackerDomainId;
  k08DomainId?: K08KernelDomainId;
  label: string;
  shortLabel: string;
  isPrimary: boolean;
  governedHouses: number[];
  /** I01 Non-Subtraction: Support and Constraint remain strictly separate channels */
  supportBand: SignalBandLabel;
  constraintBand: ConstraintBandLabel;
  /** Visual band proportions (0..100) derived qualitatively from mechanisms, never raw rule counts */
  supportBandPct: number;
  constraintBandPct: number;
  state: DomainStructuralState;
  confidence: ConfidenceTier;
  plainSummary: string;
  astroSummary: string;
  activeDrivers: string[];
}

export interface TimelineCatalystSpike {
  id: string;
  kind:
    | 'exact_contact'
    | 'station'
    | 'dasha_lord_self_transit'
    | 'period_handover'
    | 'sign_ingress'
    | 'kala_window'
    | 'lunar_shift';
  planet: string;
  label: string;
  detail: string;
  polarity: 'support' | 'constraint' | 'neutral';
  orbDeg?: number | null;
  positionPct: number; // 0..100
  utcIso: string;
  localLabel: string;
  verifiedDeterministic: boolean;
}

export interface ConvergenceBracket {
  id: string;
  label: string;
  wCoreBand: 'Low' | 'Moderate' | 'High';
  startPct: number;
  endPct: number;
  activeMechanisms: string[];
  domainIds: TimeTrackerDomainId[];
}

export interface DashaSpanBand {
  id: string;
  level: 'MD' | 'AD' | 'PD' | 'SD' | 'PR';
  lord: string;
  startPct: number;
  endPct: number;
  dateRangeLabel: string;
  isCurrentAtToday: boolean;
}

export interface TransitRibbonTrack {
  planet: string;
  speedClass: 'slow' | 'fast';
  segments: Array<{
    id: string;
    sign: string;
    houseFromLagna: number;
    houseFromMoon: number;
    isRetrograde: boolean;
    isSelfTransit: boolean; // TNI11: transiting over natal placement
    savBindus: number | null;
    startPct: number;
    endPct: number;
    label: string;
  }>;
}

export interface TimelineMomentSlice {
  index: number;
  positionPct: number;
  utcIso: string;
  localDateIso: string;
  localTimeLabel: string;
  axisLabel: string;
  dashaStack: {
    md: string;
    ad: string;
    pd: string;
    sd: string | null;
    pr: string | null;
  };
  activeHora: string | null;
  activeKalaWarning: string | null;
  moonSign: string;
  moonHouseFromLagna: number;
  moonNakshatra: string;
  moonPada: number;
  tithiLabel: string;
  lagnaSign: string | null;
  supportBand: SignalBandLabel;
  constraintBand: ConstraintBandLabel;
  supportBandPct: number;
  constraintBandPct: number;
  structuralState: DomainStructuralState;
  confidence: ConfidenceTier;
  convergenceLabel: string | null;
  plainHeadline: string;
  plainGuidance: string;
  exactContacts: string[];
  domainSnapshots: Record<TimeTrackerDomainId, DomainTimingEvaluation>;
}

export interface WeekStripDaySummary {
  dateLocalIso: string;
  dayShort: string; // Mon, Tue...
  dayNum: string; // 14, 15...
  vedicVara: string;
  moonSign: string;
  moonNakshatra: string;
  supportBand: SignalBandLabel;
  constraintBand: ConstraintBandLabel;
  supportBandPct: number;
  constraintBandPct: number;
  hasCatalyst: boolean;
  catalystHint: string | null;
  isToday: boolean;
}

export interface HorizonTimelineDataset {
  horizon: TimeTrackerHorizonId;
  title: string;
  subtitle: string;
  dataOriginLabel: string;
  isPreviewSimulation: boolean;
  rangeStartIso: string;
  rangeEndIso: string;
  todayMarkerPct: number | null;
  axisTicks: Array<{ pct: number; label: string; sublabel?: string }>;
  dashaLanes: DashaSpanBand[];
  transitRibbons: TransitRibbonTrack[];
  domainTracks: Array<{
    domainId: TimeTrackerDomainId;
    label: string;
    isPrimary: boolean;
    segments: Array<{
      startPct: number;
      endPct: number;
      supportBandPct: number;
      constraintBandPct: number;
      state: DomainStructuralState;
    }>;
  }>;
  catalysts: TimelineCatalystSpike[];
  convergenceBrackets: ConvergenceBracket[];
  moments: TimelineMomentSlice[];
  /** Strict epistemic guards */
  compositeAuthorized: false;
  canonicalEventProbability: null;
  empiricalStatus: 'not_validated';
}

export type IntentLensId =
  | 'all'
  | 'job'
  | 'business'
  | 'marriage'
  | 'money'
  | 'conversations'
  | 'legal'
  | 'travel'
  | 'difficult_phase';

export interface IntentLensDefinition {
  id: IntentLensId;
  label: string;
  relevantDomains: TimeTrackerDomainId[];
  relevantHouses: number[];
  plainFocus: string;
}

export interface IntentLensCatalogItem extends IntentLensDefinition {
  shortLabel: string;
  k08DomainIds: K08KernelDomainId[];
  primaryK08DomainId: K08KernelDomainId;
  significators: string[];
  t07PrimaryMode: 'event_reception_EPR' | 'deliberate_action_APR' | 'dual';
  practicalGuardrails: {
    urgent_action_takes_precedence: boolean;
    medicalOrLegalWarning: string | null;
    note: string;
  };
}

export interface TimeTrackerSnapshotMeta {
  profileId: string;
  profileName: string;
  shortName: string | null;
  birthSummary: string;
  lagnaSign: string | null;
  moonSign: string | null;
  moonNakshatra: string | null;
  natalCacheIdentityHash: string | null;
  engineBundleVersion: string | null;
  snapshotPending: boolean;
  snapshotPendingMessage: string | null;
  cacheTier: 'memory_hit' | 'supabase_hit' | 'computed_fallback' | 'input_limited';
  provenance: IntradayProvenance | 'daily_transits' | 'input_limited';
  epistemicMeta: {
    compositeAuthorized: false;
    canonicalEventProbability: null;
    empiricalStatus: 'not_validated';
    dataOriginLabel: string;
  };
}

export interface TimeTrackerDashboardResponse {
  meta: TimeTrackerSnapshotMeta;
  location: TimeTrackerLocationContext;
  focusedDateIso: string;
  todayLocalIso: string;
  intradayBundle: IntradayDayBundle;
  weekStrip: WeekStripDaySummary[];
  activeDasha: {
    md: string;
    ad: string;
    pd: string;
    sd: string | null;
    pr: string | null;
    mdRange: string;
    adRange: string;
    pdRange: string;
    sdRange: string | null;
    prRange: string | null;
    conventionLabel: string;
  };
  domainEvaluations: Record<TimeTrackerDomainId, DomainTimingEvaluation>;
  k08DomainSummary: Partial<
    Record<
      K08KernelDomainId,
      {
        domainId: K08KernelDomainId;
        natalStatus: string;
        supportCount: number;
        constraintCount: number;
        salienceBand: string;
        resilienceClass: string;
      }
    >
  >;
  intentLenses: IntentLensCatalogItem[];
  timingMs: { wallMs: number };
}

export interface TimeTrackerHorizonResponse {
  meta: TimeTrackerSnapshotMeta;
  location: TimeTrackerLocationContext;
  dataset: HorizonTimelineDataset;
  timingMs: { wallMs: number };
}

export interface TimeTrackerDeepInspectResponse {
  meta: TimeTrackerSnapshotMeta;
  targetDateIso: string;
  domainId: K08KernelDomainId;
  intentLensId: IntentLensId;
  propositionRef: string;
  practicalGuardrail: {
    urgentActionTakesPrecedence: boolean;
    applied: boolean;
    note: string;
  };
  t05Domain: {
    natalBaselineStatus: string;
    salienceBand: string;
    activationDensityClass: string;
    trajectoryDirectionTag: string;
    resilienceClass: string;
    supportSummary: string;
    constraintSummary: string;
    residualConstraints: string[];
    blockedPrerequisites: string[];
    alternativeRoutes: string[];
  };
  t06Convergence: {
    verdict: string;
    independentConfirmationAchieved: boolean;
    inflatedSharedLineageDetected: boolean;
    rawSupportingMethodCount: number;
    uniqueSupportingClockCount: number;
    uniqueSupportingLineageCount: number;
    supportingWCoreInterval: {
      startUtcIso: string;
      endUtcExclusiveIso: string;
      durationHours: number;
    } | null;
    supportingWEnvelopeSpan: {
      startUtcIso: string;
      endUtcExclusiveIso: string;
      disjointSegmentCount: number;
    } | null;
    lomoSummary: string;
    locoSummary: string;
    contradictionsCount: number;
    divergences: Array<{
      familyCode: string;
      description: string;
      mandatoryExclusionBlocksConsensus: boolean;
    }>;
  };
  t07Windows: {
    eprLadderLevel: string;
    eprMandatoryGatesCleared: boolean;
    eprValidWindowsCount: number;
    eprBlockedCount: number;
    aprActionMode: string;
    aprAstrologicalReadiness: string;
    aprRecommendedFocus: string;
    nonDeterminismNote: string;
    muhurtaStatus: string;
    muhurtaDisclosure: string;
    practicalSafetyOverrideApplied: boolean;
    practicalConstraintPrecedenceNote: string;
    candidateWindows: Array<{
      windowId: string;
      windowKind: string;
      pathwayLabel: string;
      startUtcIso: string;
      endUtcExclusiveIso: string;
      durationDays: number;
      qualificationStatus: string;
      activationLadder: string;
      supportingMechanismRefs: string[];
      residualConstraintRefs: string[];
    }>;
    blockedPathways: Array<{
      pathwayLabel: string;
      blockingReason: string;
      missingOrFailedMandatoryRefs: string[];
      note: string;
    }>;
  };
  t08Adjudication: {
    conclusionClass: string;
    precisionCeiling: string;
    nonPredictiveDisclosure: string;
    limitations: string[];
    entityRefs: string[];
  };
  timingMs: { wallMs: number };
}

// =============================================================================
// Checkpoint 3 — Personalised AI Astrological Almanac & Digest Contracts
// =============================================================================

export type TimeTrackerAlmanacHorizon = 'daily' | 'weekly' | 'monthly';

export type TimeTrackerDigestStatus =
  | 'available'
  | 'digest_unavailable_using_deterministic_context';

export interface TimeTrackerDigestWorkingNoteExcerpt {
  id: string;
  title: string;
  summary: string;
  entityRefs: string[];
  updatedAt: string | null;
}

export interface TimeTrackerDigestSlice {
  status: TimeTrackerDigestStatus;
  digestVersion: string | null;
  digestUpdatedAt: string | null;
  digestHash: string;
  natalHighlights: string[];
  timingHighlights: string[];
  workingNotesExcerpts: TimeTrackerDigestWorkingNoteExcerpt[];
}

export interface TimeTrackerAlmanacWindowHighlight {
  label: string;
  timingWindow: string;
  polarity: 'support' | 'constraint';
  guidance: string;
  citedRefs: string[];
}

export interface TimeTrackerAlmanacReading {
  horizonKind: TimeTrackerAlmanacHorizon;
  periodKey: string;
  periodLabel: string;
  intentLensId: IntentLensId;
  intentLensLabel: string;
  headline: string;
  overview: string;
  activeLensGuidance: string;
  practicalGuidance: string[];
  supportiveWindows: TimeTrackerAlmanacWindowHighlight[];
  watchfulWindows: TimeTrackerAlmanacWindowHighlight[];
  citedRefs: string[];
  practicalPrecedenceNote: string;
  aiDisclosure: string;
  digestStatus: TimeTrackerDigestStatus;
  sourceAttribution: string[];
  lifeContextApplied: boolean;
  modelUsed: string;
  generatedAtIso: string;
  cacheKey: string;
  cacheHit: boolean;
  creditCharged: number;
  epistemicMeta: {
    compositeAuthorized: false;
    canonicalEventProbability: null;
    empiricalStatus: 'not_validated';
    noFearMongeringApplied: true;
  };
}

export interface TimeTrackerAlmanacResponse {
  meta: TimeTrackerSnapshotMeta;
  location: TimeTrackerLocationContext;
  reading: TimeTrackerAlmanacReading;
  timingMs: { wallMs: number };
}

