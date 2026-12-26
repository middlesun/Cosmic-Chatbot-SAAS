/**
 * Shared TypeScript contracts for the dedicated Transit Tracker module.
 * Pure types — zero Node/browser runtime dependencies.
 */

export type TransitPlanetName =
  | 'Sun'
  | 'Moon'
  | 'Mars'
  | 'Mercury'
  | 'Jupiter'
  | 'Venus'
  | 'Saturn'
  | 'Rahu'
  | 'Ketu';

export type TransitTrackerMode = 'personal' | 'universal';

export type TransitMotionState = 'direct' | 'retrograde' | 'stationary';

export type TransitDrishtiType =
  | '7th_universal'
  | '4th_mars_special'
  | '8th_mars_special'
  | '5th_jupiter_special'
  | '9th_jupiter_special'
  | '3rd_saturn_special'
  | '10th_saturn_special';

export interface TransitIngressBoundary {
  utcIso: string;
  signIndex: number;
  signName: string;
  /** Sign motion direction when crossing this boundary. */
  direction: 'direct' | 'retrograde';
  /** True when the planet is crossing back into a sign it recently occupied (retrograde re-entry). */
  isRetrogradeReentry: boolean;
  /** Hours from reference instant (negative for past ingress, positive for upcoming). */
  hoursFromReference: number;
  /** Whole calendar/solar days from reference instant (0+ for upcoming, negative for past). */
  daysFromReference: number;
  precision: 'exact_bisection' | 'scan_limit_exceeded';
}

export interface TransitStationEvent {
  utcIso: string;
  kind: 'station_retrograde' | 'station_direct';
  longitudeDeg: number;
  degreeInSign: number;
  daysFromReference: number;
}

export interface TransitPlanetSnapshot {
  name: TransitPlanetName;
  longitude: number; // 0..360 sidereal Lahiri
  signIndex: number; // 0..11
  signName: string;
  degreeInSign: number; // 0..30
  dms: string;
  nakshatra: string;
  nakshatraIndex: number;
  nakshatraLord: string;
  pada: number;
  subLord: string;
  subSubLord: string;
  speedDegPerDay: number;
  isRetrograde: boolean;
  isStationary: boolean;
  motionState: TransitMotionState;
  /** Classical sign dignity (`Exalted`, `Debilitated`, `Own Sign`, or `None`). */
  signDignity: 'Exalted' | 'Debilitated' | 'Moolatrikona' | 'Own Sign' | 'None';
  /** Naisargika Maitri (strictly null for Rahu/Ketu). */
  naturalMaitri: 'Friend' | 'Neutral' | 'Enemy' | null;
  signLord: TransitPlanetName;
  dignityFramework: 'sign_dignity' | 'naisargika_maitri' | 'node_excluded';
  dignityLabel: string;
  /** Previous ingress into current sign (null if outside scan window). */
  prevIngress: TransitIngressBoundary | null;
  /** Upcoming ingress out of current sign (null if outside scan window). */
  nextIngress: TransitIngressBoundary | null;
  /** Next station event occurring before leaving the current sign, if any. */
  upcomingStationInSign: TransitStationEvent | null;
  /** Elapsed percentage of the current sign stay [0..100], null if either boundary unavailable. */
  stayProgressPct: number | null;
}

export interface TransitProviderComparisonPlanet {
  name: TransitPlanetName;
  providerLongitude: number;
  deterministicLongitude: number;
  deltaDeg: number;
  signMismatch: boolean;
}

export interface TransitProviderConsistency {
  status: 'not_requested' | 'not_available' | 'matched' | 'diverged';
  providerSource: 'provider_api' | 'deterministic_fallback' | null;
  providerId: string | null;
  providerReferenceUtcIso: string | null;
  maxDeltaDeg: number | null;
  toleranceDeg: number;
  signMismatches: TransitPlanetName[];
  planets: TransitProviderComparisonPlanet[];
  note: string;
}

export interface TransitSnapshotResponse {
  referenceUtcIso: string;
  timezone: string;
  isTodayUtc: boolean;
  ephemerisSource: 'deterministic_lahiri_canonical';
  ayanamsaConvention: 'lahiri';
  nodeConvention: 'mean_node';
  aspectConvention: 'parashari_whole_sign_k04_k09';
  aspectDisclosure: string;
  methodologyNote: string;
  planets: TransitPlanetSnapshot[];
  providerConsistency: TransitProviderConsistency;
  cacheHit: boolean;
}

export interface TransitDisplayPrefs {
  mode: TransitTrackerMode;
  universalLagnaIndex: number;
  showAspects: boolean;
  showDegrees: boolean;
  showDaysLeft: boolean;
  isRealTime: boolean;
  selectedAspectPlanets: TransitPlanetName[];
  showDashaHighlights: boolean;
  manualMahadasha: TransitPlanetName | null;
  manualAntardasha: TransitPlanetName | null;
  manualPratyantardasha: TransitPlanetName | null;
  tableView: 'planets' | 'houses';
}
