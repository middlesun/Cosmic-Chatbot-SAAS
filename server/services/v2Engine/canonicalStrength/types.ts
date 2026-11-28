/**
 * Canonical Strength Calculation Engine — Phase 1 Contracts & Types
 *
 * Pure TypeScript / Web-standard contracts (zero Node built-ins; Cloudflare Workers safe).
 * Strictly separated from proprietary Layer C indices (PHI, YSI, DSI, etc.) and
 * preserves empiricalStatus: 'not_validated' until external JHora/PyJHora/SwissEph validation.
 */

export const CANONICAL_STRENGTH_SCHEMA_VERSION = 'v2.canonical_strength.1.0' as const;

export const CLASSICAL_STRENGTH_PLANETS = [
  'Sun',
  'Moon',
  'Mars',
  'Mercury',
  'Jupiter',
  'Venus',
  'Saturn',
] as const;

export type ClassicalStrengthPlanet = (typeof CLASSICAL_STRENGTH_PLANETS)[number];

export const CLASSICAL_STRENGTH_HOUSES = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12] as const;
export type ClassicalStrengthHouse = (typeof CLASSICAL_STRENGTH_HOUSES)[number];

export type StrengthCalculationFamily =
  | 'temporal_foundation'
  | 'house_geometry_foundation'
  | 'shadbala_sthana'
  | 'shadbala_dig'
  | 'shadbala_kala'
  | 'shadbala_cheshta'
  | 'shadbala_naisargika'
  | 'shadbala_drik'
  | 'shadbala_total'
  | 'bhavabala'
  | 'ishta_kashta'
  | 'minimum_strength';

export type StrengthApplicabilityStatus =
  | 'COMPLETE'
  | 'PARTIALLY_CALCULATED'
  | 'NOT_APPLICABLE'
  | 'BLOCKED_MISSING_INPUT'
  | 'BLOCKED_INCOMPATIBLE_CONVENTION'
  | 'PROVISIONAL'
  | 'UNRESOLVED';

export type MethodologyClassification =
  | 'mathematical_invariant'
  | 'canonical_convention'
  | 'alternative_convention'
  | 'provisional_calculation'
  | 'unresolved_calculation';

export type StrengthUncertaintySource =
  | 'input_uncertainty'
  | 'boundary_sensitivity'
  | 'computational_uncertainty'
  | 'methodological_variation'
  | 'dependency_uncertainty'
  | 'source_disagreement';

export type StrengthSelectionSourceRole =
  | 'provider_observation'
  | 'canonical_calculated'
  | 'alternative_convention'
  | 'provisional_observation'
  | 'selected_analytical_input';

export type StrengthComputationalVerificationStatus =
  | 'verified_internal'
  | 'provider_reported'
  | 'provisional'
  | 'unverified'
  | 'incompatible'
  | 'blocked';

export type StrengthMethodologicalVerificationStatus =
  | 'mathematical_invariant'
  | 'classical_standard'
  | 'alternative_classical_convention'
  | 'provisional_unverified_passage'
  | 'contested_unresolved'
  | 'provider_convention';

export type StrengthEmpiricalStatus = 'not_validated';

export type StrengthRepresentationTier =
  | 'normalized_canonical'
  | 'expanded_diagnostic'
  | 'focused_consumption';

export interface StrengthSubjectRef {
  entityType: 'planet' | 'house' | 'chart';
  entityId: string;
  label: string;
}

export interface StrengthSensitivityMetadata {
  birthTimeSensitive: boolean;
  sandhiOrBoundaryRisk: boolean;
  conventionSensitive: boolean;
  uncertaintySources: StrengthUncertaintySource[];
  notes: string[];
}

export interface StrengthCalculationRecord<
  TResult = number | string | boolean | Record<string, unknown> | null,
> {
  calculationId: string;
  chartVersion: string;
  subjectRef: StrengthSubjectRef;
  calculationFamily: StrengthCalculationFamily;
  componentId: string;
  conventionId: string;
  conventionVersion: string;
  applicabilityStatus: StrengthApplicabilityStatus;
  methodologyClassification: MethodologyClassification;
  requiredInputs: string[];
  resolvedInputRefs: string[];
  missingInputs: string[];
  sourceEvidenceRefs: string[];
  mathematicalModelRef: string;
  ruleRefs: string[];
  intermediateValues: Record<string, unknown>;
  rawResult: TResult;
  resultUnit: string;
  displayPrecision: number;
  computationalVerification: StrengthComputationalVerificationStatus;
  methodologicalVerification: StrengthMethodologicalVerificationStatus;
  empiricalStatus: StrengthEmpiricalStatus;
  sensitivity: StrengthSensitivityMetadata;
  limitations: string[];
  dependencyRefs: string[];
  alternativeConventionRefs: string[];
}

export type StrengthReferenceFrame =
  | 'canonical_instant'
  | 'vedic_lahiri'
  | 'sripati_bhava_chalit'
  | 'kp_placidus'
  | 'astronomical_ephemeris'
  | 'cross_frame';

export interface StrengthConventionDefinition {
  conventionId: string;
  calculationFamily: StrengthCalculationFamily;
  componentName: string;
  methodologyClassification: MethodologyClassification;
  classicalSource: string;
  sourceEditionAndPassage: string;
  mathematicalExpression: string;
  requiredInputs: readonly string[];
  applicableEntities: readonly string[];
  referenceFrame: StrengthReferenceFrame;
  units: string;
  boundaryConditions: readonly string[];
  roundingPolicy: string;
  alternativeConventions: readonly string[];
  knownDiscrepancies: readonly string[];
  implementationVersion: string;
  verificationStatus: StrengthMethodologicalVerificationStatus;
}

export type WeekdayName =
  | 'Sunday'
  | 'Monday'
  | 'Tuesday'
  | 'Wednesday'
  | 'Thursday'
  | 'Friday'
  | 'Saturday';

export type SanskritVaraName =
  | 'Ravivara'
  | 'Somavara'
  | 'Mangalavara'
  | 'Budhavara'
  | 'Guruvara'
  | 'Shukravara'
  | 'Shanivara';

export interface WeekdayInfo {
  weekdayIndex0Sun6Sat: number;
  weekdayName: WeekdayName;
  sanskritVara: SanskritVaraName;
  rulerPlanet: ClassicalStrengthPlanet;
}

export interface TemporalStrengthContext {
  utcBirthInstant: {
    iso: string;
    timestampMs: number;
    julianDayUt: number;
    year: number;
    month: number;
    day: number;
    hour: number;
    minute: number;
    second: number;
  };
  localCivilBirthTime: {
    birthDate: string;
    birthTime: string;
    year: number;
    month: number;
    day: number;
    hour: number;
    minute: number;
    second: number;
    ianaTimezone: string | null;
    historicalUtcOffsetSeconds: number;
    historicalUtcOffsetHours: number;
    isDst: boolean;
  };
  localAstronomicalDay: {
    localMeanSolarHour: number;
    localMeanSolarDate: string;
    sunriseSource: string | null;
    sunsetSource: string | null;
    sunriseUtcIso: string | null;
    sunsetUtcIso: string | null;
    sunriseLocalClock: string | null;
    sunsetLocalClock: string | null;
    dayLengthSeconds: number | null;
    nightLengthSeconds: number | null;
    isPolarOrInvalidSolarCycle: boolean;
    isPreSunriseBirth: boolean | null;
    missingSolarInputs: string[];
  };
  civilCalendarWeekday: WeekdayInfo;
  sunriseBasedAstrologicalWeekday: {
    status: 'COMPLETE' | 'BLOCKED_MISSING_INPUT';
    weekday: WeekdayInfo | null;
    rolledBackFromCivilDay: boolean | null;
    providerReportedVara: string | null;
    providerVaraMatchesSunriseRollover: boolean | null;
    missingInputs: string[];
    notes: string[];
  };
  dayNightClassification: {
    status: 'COMPLETE' | 'BLOCKED_MISSING_INPUT';
    classification: 'day' | 'night' | null;
    fractionElapsedInSegment: number | null;
    missingInputs: string[];
    notes: string[];
  };
  planetaryHourIndex: {
    status: 'COMPLETE' | 'BLOCKED_MISSING_INPUT';
    horaIndex1To24: number | null;
    segmentHoraIndex1To12: number | null;
    isDayHora: boolean | null;
    horaDurationMinutes: number | null;
    horaLord: ClassicalStrengthPlanet | null;
    missingInputs: string[];
    notes: string[];
  };
}

export interface ResolvedPlanetInput {
  planet: string;
  isClassical7: boolean;
  isNode: boolean;
  siderealLonDeg: number | null;
  tropicalLonDeg: number | null;
  signIndex: number | null;
  degreeInSignDeg: number | null;
  wholeSignHouse: number | null;
  sripatiHouse: number | null;
  placidusHouse: number | null;
  eclipticLatitudeDeg: number | null;
  declinationDeg: number | null;
  speedDegPerDay: number | null;
  isRetrograde: boolean | null;
  meanMotionStatus: 'direct' | 'retrograde' | 'stationary' | 'mean_retrograde_node' | 'unknown';
  divisionalSigns: Partial<Record<'D1' | 'D2' | 'D3' | 'D7' | 'D9' | 'D12' | 'D30', number>>;
  missingFields: string[];
}

export interface ResolvedHouseGeometryInput {
  wholeSignAscSignIndex: number | null;
  wholeSignCuspsDeg: number[] | null;
  sripatiBhavaMadhyasDeg: number[] | null;
  sripatiSandhisDeg: Array<{ house: number; start: number; end: number; midpoint: number }> | null;
  placidusSiderealCuspsDeg: number[] | null;
  placidusSiderealMcDeg: number | null;
  placidusPolarCircleFallbackApplied: boolean;
  providerBhavaChalitCompatibleWithSripati: boolean | null;
  missingFields: string[];
}

export type InputAvailabilityStatus = 'AVAILABLE' | 'PARTIAL' | 'MISSING';

export interface ComponentInputAvailability {
  componentId: string;
  calculationFamily: StrengthCalculationFamily;
  status: InputAvailabilityStatus;
  requiredInputs: string[];
  resolvedInputs: string[];
  missingInputs: string[];
  applicableEntities: string[];
  notes: string[];
}

export interface NormalizedStrengthInputBundle {
  schemaVersion: typeof CANONICAL_STRENGTH_SCHEMA_VERSION;
  chartFingerprint: string;
  recalculationVersion: string | null;
  sourceLayerSchemaVersion: string;
  ayanamsha: {
    vedicLabel: string | null;
    vedicValueDeg: number | null;
    kpLabel: string | null;
    kpValueDeg: number | null;
  };
  nodeConvention: {
    requested: 'mean' | 'true';
    vedicObserved: string | null;
    isExplicitOnProvider: boolean;
  };
  temporal: TemporalStrengthContext;
  ascendant: {
    siderealLonDeg: number | null;
    tropicalLonDeg: number | null;
    signIndex: number | null;
    degreeInSignDeg: number | null;
  };
  planets: Record<string, ResolvedPlanetInput>;
  houseGeometry: ResolvedHouseGeometryInput;
  panchadhaMaitriAvailable: boolean;
  panchadhaMaitriSource: string | null;
  panchadhaMaitriMatrix: Record<string, Record<string, { compoundScore: number; compoundRelation: string }>> | null;
  lunarSolarPhase: {
    available: boolean;
    sunSiderealLonDeg: number | null;
    moonSiderealLonDeg: number | null;
    lunarElongationDeg: number | null;
    paksha: 'shukla' | 'krishna' | null;
  };
  availabilityByComponent: Record<string, ComponentInputAvailability>;
  limitations: string[];
}
