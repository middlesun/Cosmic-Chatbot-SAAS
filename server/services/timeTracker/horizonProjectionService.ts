/**
 * Time Tracker — Deterministic Multi-Horizon Projection Service (Checkpoint 2)
 *
 * Pure TypeScript / Web-standard module (ZERO `node:*` imports; Cloudflare Workers safe).
 * Connects Time Tracker directly to CosmicCouncil's authoritative V2 Engine,
 * `NatalTemporalCore`, `K09` Chronology, `T01–T05` Dynamic Temporal Domains,
 * and `T06–T08` Convergence/Pursuit/Adjudication pipelines.
 *
 * ZERO LLM calls, ZERO paid APIs, ZERO mutation of K01–K08 or Q01–Q08.
 * Enforces `compositeAuthorized: false`, `canonicalEventProbability: null`,
 * `empiricalStatus: 'not_validated'`, and I01 Non-Subtraction of Support & Constraint.
 */

import type {
  ConfidenceTier,
  ConstraintBandLabel,
  ConvergenceBracket,
  DashaSpanBand,
  DomainStructuralState,
  DomainTimingEvaluation,
  HorizonTimelineDataset,
  IntentLensId,
  IntradayDayBundle,
  K08KernelDomainId,
  SignalBandLabel,
  TimeTrackerDashboardResponse,
  TimeTrackerDeepInspectResponse,
  TimeTrackerDomainId,
  TimeTrackerHorizonId,
  TimeTrackerHorizonResponse,
  TimeTrackerLocationContext,
  TimeTrackerSnapshotMeta,
  TimelineCatalystSpike,
  TimelineMomentSlice,
  TransitRibbonTrack,
  WeekStripDaySummary,
} from '../../../lib/timeTrackerTypes';
import type { ChartJsonLike } from '../../../lib/vimshottariHelpers';
import {
  evaluateDev07K08K09Pipeline,
  evaluateT01TemporalFoundation,
  evaluateT02PeriodIntelligence,
  evaluateT03TransitEngine,
  evaluateT04ActivationEngine,
  evaluateT05DynamicDomainsAndPhases,
  K08_DOMAIN_IDS,
  normalizeTransitEphemerisSeriesStub,
  type K08DomainId,
  type K09CompleteTemporalResult,
  type NormalizedTransitEphemerisSeries,
  type PlanetaryStateSubjectName,
  type T01TemporalFoundationResult,
  type T02PeriodIntelligenceResult,
  type T03TransitEngineResult,
  type T04ActivationEngineResult,
  type T05DynamicDomainProfile,
  type T05DynamicDomainsAndPhasesResult,
} from '../analyticalKernel';
import {
  FROZEN_T01_CONTRACT_VERSION,
  type T01TransitEphemerisSeriesStub,
} from '../analyticalToolkit/types';
import { getOrFetchDailyTransits, isAstrologyApiConfigured, searchBirthPlaces } from '../astrologyApi';
import { compileBirthChartLocalDeterministicFallback, type CompiledChartData } from '../chartCompiler';
import {
  buildDeterministicTransitSnapshotForDate,
  CHART_INTELLIGENCE_BUNDLE_VERSION,
  extractNatalTemporalCore,
  rehydrateNatalBundleFromCore,
  resolveProfileAnalyticalUpdatedAt,
  resolveT01ToT08Pipeline,
  runChartIntelligenceNatalPipeline,
  type ChartIntelligenceNatalBundle,
  type NatalTemporalCore,
  type SavedProfileBridgeInput,
} from '../chartIntelligence';
import {
  enqueueProfilePreparationJob,
  loadNatalTemporalCoreSelectively,
} from '../chartIntelligenceSnapshotStore';
import {
  getNakshatraAndSubs,
  normalizeDeg as normalizeJyotishDeg,
  type PlanetPosition,
} from '../jyotishMath';
import { getSupabaseAdmin } from '../../lib/supabaseAdmin';
import {
  circularDeltaDeg,
  computeIntradayDayBundle,
  computeSiderealPlanetsAtUtcMs,
  localDateTimeToUtcMs,
  resolveIanaDateTimeParts,
  shiftLocalDateIso,
  VEDIC_SIGNS,
} from './intradayAstronomy';
import {
  INTENT_LENSES_CATALOG,
  isValidIntentLensId,
  K08_TO_TIME_TRACKER_DOMAIN,
  resolveIntentLens,
  resolveTargetK08DomainForLens,
} from './intentLensesCatalog';

const MS_PER_DAY = 86_400_000;
const MS_PER_HOUR = 3_600_000;

const SLOW_PLANETS = ['Jupiter', 'Saturn', 'Rahu', 'Ketu'] as const;
const ALL_TRANSIT_PLANETS: readonly PlanetaryStateSubjectName[] = [
  'Sun',
  'Moon',
  'Mars',
  'Mercury',
  'Jupiter',
  'Venus',
  'Saturn',
  'Rahu',
  'Ketu',
];

const BENEFIC_SET = new Set<string>(['Jupiter', 'Venus', 'Mercury', 'Moon']);

const DEFAULT_LOCATION: TimeTrackerLocationContext = {
  id: 'london',
  label: 'London, United Kingdom',
  city: 'London',
  country: 'United Kingdom',
  latitude: 51.5074,
  longitude: -0.1278,
  ianaTimezone: 'Europe/London',
  source: 'preset_default',
};

const LOCATION_GEO_CACHE = new Map<
  string,
  { latitude: number; longitude: number; ianaTimezone: string; city: string; country: string; expiresAt: number }
>();

const DOMAIN_DISPLAY_META: Readonly<
  Record<
    TimeTrackerDomainId,
    { label: string; shortLabel: string; isPrimary: boolean; houses: number[] }
  >
> = Object.freeze({
  career: { label: 'Career & Purpose', shortLabel: 'Career', isPrimary: true, houses: [10, 6, 1, 11] },
  wealth: { label: 'Wealth & Finances', shortLabel: 'Finances', isPrimary: true, houses: [2, 11, 5, 9] },
  relationships: { label: 'Love & Relationships', shortLabel: 'Relationships', isPrimary: true, houses: [7, 5, 11, 2] },
  wellbeing: { label: 'Home, Roots & Wellbeing', shortLabel: 'Wellbeing', isPrimary: true, houses: [2, 4, 5, 6] },
  learning: { label: 'Study & Craft', shortLabel: 'Learning', isPrimary: false, houses: [4, 5, 9, 8] },
  home: { label: 'Residence & Relocation', shortLabel: 'Residence', isPrimary: false, houses: [4, 12, 9] },
  creativity: { label: 'Creativity & Initiative', shortLabel: 'Initiative', isPrimary: false, houses: [5, 3, 1] },
  service: { label: 'Public Standing & Logistics', shortLabel: 'Logistics', isPrimary: false, houses: [11, 10, 9, 1] },
  spiritual: { label: 'Perspective & Inner Quiet', shortLabel: 'Reflection', isPrimary: false, houses: [9, 12, 5, 8] },
});

export interface TimeTrackerProfileRowMeta extends SavedProfileBridgeInput {
  user_id: string;
  current_city?: string | null;
  current_state?: string | null;
  current_country?: string | null;
  current_timezone_offset?: number | null;
  created_at?: string | null;
}

export interface ProfileCoreResolutionResult {
  status: 'ok' | 'pending_snapshot' | 'not_found' | 'forbidden' | 'backend_unavailable';
  profileMeta: TimeTrackerProfileRowMeta | null;
  core: NatalTemporalCore | null;
  rehydratedBundle: ChartIntelligenceNatalBundle | null;
  chartJsonLike: ChartJsonLike | null;
  cacheTier: TimeTrackerSnapshotMeta['cacheTier'];
  snapshotPendingMessage: string | null;
}

export interface TimeTrackerLocationOverrideInput {
  lat?: number | null;
  lon?: number | null;
  tz?: string | null;
  city?: string | null;
}

const PROFILE_TIME_TRACKER_META_COLS =
  'id, user_id, name, short_name, is_default, birth_date, birth_time, birth_city, birth_state, birth_country, current_city, current_state, current_country, current_timezone_offset, latitude, longitude, timezone_offset, is_activated, created_at, updated_at, analytical_updated_at';

const PROFILE_TIME_TRACKER_META_COLS_LEGACY =
  'id, user_id, name, short_name, is_default, birth_date, birth_time, birth_city, birth_state, birth_country, latitude, longitude, timezone_offset, is_activated, created_at, updated_at';

const PROFILE_BRIDGE_SELECT_COLS = `${PROFILE_TIME_TRACKER_META_COLS}, chart_json, canonical_layer_a_json`;
const PROFILE_BRIDGE_SELECT_COLS_NO_CANON = `${PROFILE_TIME_TRACKER_META_COLS}, chart_json`;
const PROFILE_BRIDGE_SELECT_COLS_LEGACY = `${PROFILE_TIME_TRACKER_META_COLS_LEGACY}, chart_json`;

function isMissingColErr(err: { code?: string; message?: string } | null | undefined): boolean {
  if (!err) return false;
  const code = String(err.code || '').toUpperCase();
  const msg = String(err.message || '');
  return code === '42703' || code === 'PGRST204' || (/column/i.test(msg) && /(does not exist|schema cache)/i.test(msg));
}

export function isValidIanaTimezone(tz: string): boolean {
  const trimmed = tz.trim();
  if (!trimmed || trimmed.length > 64) return false;
  try {
    new Intl.DateTimeFormat('en-US', { timeZone: trimmed }).format(Date.now());
    return true;
  } catch {
    return false;
  }
}

function offsetHoursToApproxIana(offsetHours: number | null | undefined): string {
  if (typeof offsetHours !== 'number' || !Number.isFinite(offsetHours)) return 'UTC';
  const rounded = Math.round(offsetHours * 2) / 2;
  if (Math.abs(rounded - 5.5) < 0.01) return 'Asia/Kolkata';
  if (Math.abs(rounded - 0) < 0.01) return 'Europe/London';
  if (Math.abs(rounded + 5) < 0.01) return 'America/New_York';
  if (Math.abs(rounded + 8) < 0.01) return 'America/Los_Angeles';
  if (Math.abs(rounded - 1) < 0.01) return 'Europe/Berlin';
  if (Math.abs(rounded - 8) < 0.01) return 'Asia/Singapore';
  if (Math.abs(rounded - 9) < 0.01) return 'Asia/Tokyo';
  if (Math.abs(rounded - 10) < 0.01) return 'Australia/Sydney';
  if (Number.isInteger(rounded) && rounded >= -12 && rounded <= 14) {
    // POSIX sign inversion for Etc/GMT
    return rounded === 0 ? 'UTC' : `Etc/GMT${rounded > 0 ? '-' : '+'}${Math.abs(rounded)}`;
  }
  return 'UTC';
}

export async function resolveTimeTrackerLocation(
  profileMeta: Pick<
    TimeTrackerProfileRowMeta,
    | 'birth_city'
    | 'birth_state'
    | 'birth_country'
    | 'current_city'
    | 'current_state'
    | 'current_country'
    | 'current_timezone_offset'
    | 'latitude'
    | 'longitude'
    | 'timezone_offset'
  > | null,
  overrides?: TimeTrackerLocationOverrideInput
): Promise<TimeTrackerLocationContext> {
  const hasExplicitLatLon =
    typeof overrides?.lat === 'number' &&
    Number.isFinite(overrides.lat) &&
    overrides.lat >= -90 &&
    overrides.lat <= 90 &&
    typeof overrides?.lon === 'number' &&
    Number.isFinite(overrides.lon) &&
    overrides.lon >= -180 &&
    overrides.lon <= 180;

  if (hasExplicitLatLon) {
    const tz =
      overrides?.tz && isValidIanaTimezone(overrides.tz)
        ? overrides.tz.trim()
        : offsetHoursToApproxIana(Number(profileMeta?.current_timezone_offset ?? profileMeta?.timezone_offset));
    const cityLabel = (overrides?.city || '').trim() || 'Selected Location';
    return {
      id: `custom:${overrides!.lat!.toFixed(3)},${overrides!.lon!.toFixed(3)}`,
      label: cityLabel,
      city: cityLabel.split(',')[0].trim() || cityLabel,
      country: cityLabel.includes(',') ? cityLabel.split(',').slice(-1)[0].trim() : '',
      latitude: Number(overrides!.lat),
      longitude: Number(overrides!.lon),
      ianaTimezone: tz,
      source: 'query_override',
    };
  }

  if (profileMeta?.current_city && profileMeta.current_city.trim().length >= 2) {
    const query = [profileMeta.current_city, profileMeta.current_state, profileMeta.current_country]
      .filter((s) => typeof s === 'string' && s.trim())
      .join(', ');
    const cacheKey = query.toLowerCase();
    const cached = LOCATION_GEO_CACHE.get(cacheKey);
    if (cached && cached.expiresAt > Date.now()) {
      return {
        id: `current:${cacheKey}`,
        label: query,
        city: cached.city,
        state: profileMeta.current_state ?? null,
        country: cached.country,
        latitude: cached.latitude,
        longitude: cached.longitude,
        ianaTimezone:
          overrides?.tz && isValidIanaTimezone(overrides.tz) ? overrides.tz.trim() : cached.ianaTimezone,
        source: 'profile_current',
      };
    }

    try {
      const places = await Promise.race([
        searchBirthPlaces(query),
        new Promise<never[]>((resolve) => setTimeout(() => resolve([]), 1600)),
      ]);
      if (places.length > 0 && Number.isFinite(places[0].latitude) && Number.isFinite(places[0].longitude)) {
        const hit = places[0];
        const iana =
          hit.timezone && isValidIanaTimezone(hit.timezone)
            ? hit.timezone
            : offsetHoursToApproxIana(
                hit.timezoneOffset ?? Number(profileMeta.current_timezone_offset ?? profileMeta.timezone_offset)
              );
        LOCATION_GEO_CACHE.set(cacheKey, {
          latitude: hit.latitude,
          longitude: hit.longitude,
          ianaTimezone: iana,
          city: hit.city || profileMeta.current_city.trim(),
          country: hit.country || profileMeta.current_country || '',
          expiresAt: Date.now() + 24 * 60 * 60 * 1000,
        });
        return {
          id: `current:${cacheKey}`,
          label: hit.label || query,
          city: hit.city || profileMeta.current_city.trim(),
          state: hit.state ?? profileMeta.current_state ?? null,
          country: hit.country || profileMeta.current_country || '',
          latitude: hit.latitude,
          longitude: hit.longitude,
          ianaTimezone:
            overrides?.tz && isValidIanaTimezone(overrides.tz) ? overrides.tz.trim() : iana,
          source: 'profile_current',
        };
      }
    } catch {
      // Non-fatal fallback to birth coordinates
    }
  }

  const birthLat = Number(profileMeta?.latitude);
  const birthLon = Number(profileMeta?.longitude);
  if (Number.isFinite(birthLat) && Number.isFinite(birthLon) && (birthLat !== 0 || birthLon !== 0)) {
    const birthTz =
      overrides?.tz && isValidIanaTimezone(overrides.tz)
        ? overrides.tz.trim()
        : offsetHoursToApproxIana(
            Number(profileMeta?.current_timezone_offset ?? profileMeta?.timezone_offset)
          );
    const city = profileMeta?.birth_city?.trim() || 'Birth Coordinates';
    const country = profileMeta?.birth_country?.trim() || '';
    return {
      id: `birth:${birthLat.toFixed(3)},${birthLon.toFixed(3)}`,
      label: country ? `${city}, ${country}` : city,
      city,
      state: profileMeta?.birth_state ?? null,
      country,
      latitude: birthLat,
      longitude: birthLon,
      ianaTimezone: birthTz,
      source: 'profile_birth',
    };
  }

  return {
    ...DEFAULT_LOCATION,
    ianaTimezone:
      overrides?.tz && isValidIanaTimezone(overrides.tz)
        ? overrides.tz.trim()
        : DEFAULT_LOCATION.ianaTimezone,
  };
}

function buildFreshnessExpectationFromMeta(meta: TimeTrackerProfileRowMeta) {
  return {
    profileUpdatedAt: resolveProfileAnalyticalUpdatedAt(meta) || String(meta.updated_at || ''),
    analyticalUpdatedAt: meta.analytical_updated_at ?? null,
    birthInputRevision: null,
    chartInputRevision: null,
  };
}

/**
 * Loads owned profile metadata selectively (zero `select('*')`) and resolves
 * `NatalTemporalCore` from selective cache / Supabase snapshot, falling back to
 * in-memory V2 pipeline + non-blocking queue wakeup if snapshot wasn't prepared yet.
 */
export async function resolveProfileNatalCoreForTimeTracker(
  profileId: string,
  userId: string
): Promise<ProfileCoreResolutionResult> {
  const supabaseAdmin = getSupabaseAdmin();
  if (!supabaseAdmin) {
    return {
      status: 'backend_unavailable',
      profileMeta: null,
      core: null,
      rehydratedBundle: null,
      chartJsonLike: null,
      cacheTier: 'input_limited',
      snapshotPendingMessage: 'Backend unavailable.',
    };
  }

  let { data, error } = await supabaseAdmin
    .from('profiles')
    .select(PROFILE_TIME_TRACKER_META_COLS)
    .eq('id', profileId)
    .maybeSingle();

  if (error && isMissingColErr(error)) {
    const legacy = await supabaseAdmin
      .from('profiles')
      .select(PROFILE_TIME_TRACKER_META_COLS_LEGACY)
      .eq('id', profileId)
      .maybeSingle();
    data = legacy.data as typeof data;
    error = legacy.error;
  }

  if (error || !data) {
    return {
      status: 'not_found',
      profileMeta: null,
      core: null,
      rehydratedBundle: null,
      chartJsonLike: null,
      cacheTier: 'input_limited',
      snapshotPendingMessage: null,
    };
  }

  const meta = data as unknown as TimeTrackerProfileRowMeta;
  if (meta.user_id !== userId) {
    return {
      status: 'forbidden',
      profileMeta: null,
      core: null,
      rehydratedBundle: null,
      chartJsonLike: null,
      cacheTier: 'input_limited',
      snapshotPendingMessage: null,
    };
  }

  // Tier 1: Selective load of compact NatalTemporalCore (~<250KB) without heavy chart_json
  const freshness = buildFreshnessExpectationFromMeta(meta);
  const coreHit = await loadNatalTemporalCoreSelectively(profileId, userId, freshness);
  if (coreHit) {
    const rehydrated = rehydrateNatalBundleFromCore(coreHit.core);
    const chartJsonLike = extractChartJsonLikeFromCore(coreHit.core);
    return {
      status: 'ok',
      profileMeta: meta,
      core: coreHit.core,
      rehydratedBundle: rehydrated,
      chartJsonLike,
      cacheTier: coreHit.cacheTier === 'memory_hit' ? 'memory_hit' : 'supabase_hit',
      snapshotPendingMessage: null,
    };
  }

  // Tier 2: Selective fetch of chart_json for this single owned profile (only when snapshot missed)
  let bridgeRes = await supabaseAdmin
    .from('profiles')
    .select(PROFILE_BRIDGE_SELECT_COLS)
    .eq('id', profileId)
    .eq('user_id', userId)
    .maybeSingle();

  if (bridgeRes.error && isMissingColErr(bridgeRes.error)) {
    const noCanon = await supabaseAdmin
      .from('profiles')
      .select(PROFILE_BRIDGE_SELECT_COLS_NO_CANON)
      .eq('id', profileId)
      .eq('user_id', userId)
      .maybeSingle();
    bridgeRes = noCanon as typeof bridgeRes;
    if (bridgeRes.error && isMissingColErr(bridgeRes.error)) {
      const leg = await supabaseAdmin
        .from('profiles')
        .select(PROFILE_BRIDGE_SELECT_COLS_LEGACY)
        .eq('id', profileId)
        .eq('user_id', userId)
        .maybeSingle();
      bridgeRes = leg as typeof bridgeRes;
    }
  }

  const bridgeRow = (bridgeRes.data as unknown as TimeTrackerProfileRowMeta) ?? meta;
  let chartJson = bridgeRow.chart_json as CompiledChartData | null | undefined;

  if (!chartJson && bridgeRow.birth_date) {
    const lat = Number(bridgeRow.latitude);
    const lon = Number(bridgeRow.longitude);
    const tz = Number(bridgeRow.timezone_offset);
    if (Number.isFinite(lat) && Number.isFinite(lon) && Number.isFinite(tz)) {
      try {
        const localCompiled = compileBirthChartLocalDeterministicFallback({
          name: bridgeRow.name,
          birthDate: bridgeRow.birth_date,
          birthTime: bridgeRow.birth_time || '12:00:00',
          birthCity: bridgeRow.birth_city || '',
          birthState: bridgeRow.birth_state || null,
          birthCountry: bridgeRow.birth_country || '',
          latitude: lat,
          longitude: lon,
          timezoneOffset: tz,
          mode: 'vedic',
        });
        chartJson = localCompiled.chartJson;
      } catch {
        chartJson = null;
      }
    }
  }

  if (!chartJson) {
    return {
      status: 'pending_snapshot',
      profileMeta: meta,
      core: null,
      rehydratedBundle: null,
      chartJsonLike: null,
      cacheTier: 'input_limited',
      snapshotPendingMessage:
        'Birth chart geometry is incomplete or not yet compiled for this profile. Complete birth details to activate Time Tracker intelligence.',
    };
  }

  // Enqueue background preparation non-blockingly for next visits
  void enqueueProfilePreparationJob({
    profileId,
    userId,
    profileUpdatedAt: resolveProfileAnalyticalUpdatedAt(bridgeRow),
    reason: 'snapshot_pending_miss',
  });

  try {
    const natalBundle = runChartIntelligenceNatalPipeline(
      {
        ...bridgeRow,
        chart_json: chartJson,
      },
      { productionLean: true, laboratoryActive: false }
    );
    const core = extractNatalTemporalCore(natalBundle);
    if (!core) {
      return {
        status: 'pending_snapshot',
        profileMeta: meta,
        core: null,
        rehydratedBundle: null,
        chartJsonLike: chartJson as unknown as ChartJsonLike,
        cacheTier: 'input_limited',
        snapshotPendingMessage:
          'Chart snapshot is currently preparing. Please revisit in a moment.',
      };
    }
    const rehydrated = rehydrateNatalBundleFromCore(core);
    return {
      status: 'ok',
      profileMeta: meta,
      core,
      rehydratedBundle: rehydrated,
      chartJsonLike: chartJson as unknown as ChartJsonLike,
      cacheTier: 'computed_fallback',
      snapshotPendingMessage: null,
    };
  } catch {
    return {
      status: 'pending_snapshot',
      profileMeta: meta,
      core: null,
      rehydratedBundle: null,
      chartJsonLike: (chartJson as unknown as ChartJsonLike) ?? null,
      cacheTier: 'input_limited',
      snapshotPendingMessage:
        'Analytical snapshot is currently preparing for this profile.',
    };
  }
}

export function extractChartJsonLikeFromCore(core: NatalTemporalCore): ChartJsonLike {
  const planets: NonNullable<ChartJsonLike['planets']> = [];
  const rawPlacements = (core.k01.natalEvidenceCore || []).filter(
    (e: unknown) =>
      e &&
      typeof e === 'object' &&
      (e as { observation?: { code?: string } }).observation?.code === 'VEDIC_D1_PLANET_LONGITUDE'
  );
  for (const item of rawPlacements) {
    const rec = item as {
      subject?: { name?: string };
      measurements?: Array<{ metric?: string; value?: unknown }>;
    };
    const name = rec.subject?.name;
    const lonM = rec.measurements?.find((m) => m.metric === 'sidereal_longitude_deg');
    const signM = rec.measurements?.find((m) => m.metric === 'rashi_name');
    const houseM = rec.measurements?.find((m) => m.metric === 'whole_sign_house');
    if (name && typeof lonM?.value === 'number') {
      planets.push({
        name,
        longitude: lonM.value,
        sign: typeof signM?.value === 'string' ? signM.value : VEDIC_SIGNS[Math.floor(lonM.value / 30) % 12],
        house: typeof houseM?.value === 'number' ? houseM.value : undefined,
      });
    }
  }
  const ascEv = (core.k01.natalEvidenceCore || []).find(
    (e: unknown) =>
      e &&
      typeof e === 'object' &&
      (e as { observation?: { code?: string } }).observation?.code === 'VEDIC_D1_ASCENDANT_LONGITUDE'
  ) as { measurements?: Array<{ metric?: string; value?: unknown }> } | undefined;
  const ascLon = ascEv?.measurements?.find((m) => m.metric === 'sidereal_longitude_deg')?.value;
  const ascSign =
    typeof ascLon === 'number' ? VEDIC_SIGNS[Math.floor(((ascLon % 360) + 360) % 360 / 30) % 12] : undefined;

  if (typeof ascLon === 'number' && !planets.some((p) => p.name === 'Ascendant')) {
    planets.unshift({
      name: 'Ascendant',
      longitude: ascLon,
      sign: ascSign,
      house: 1,
    });
  }

  const birthInp = (
    core.k01.canonicalBirthInstant as { input?: { birthDate?: string; ayanamsa?: string } } | undefined
  )?.input;

  return {
    meta: {
      birthDate: birthInp?.birthDate,
      ayanamsha: birthInp?.ayanamsa || 'lahiri',
    },
    planets,
  };
}

/**
 * Builds a multi-instant deterministic sidereal ephemeris stub spanning [startMs, endMs]
 * with explicit centered finite-difference speeds (`speedDegPerDay`) and retrograde flags.
 * Optionally overlays `dailyTransitsPlanets` on `todayDateIso` if provided.
 */
export function buildMultiInstantEphemerisStub(params: {
  startMs: number;
  endMs: number;
  sampleCount: number;
  latitude: number;
  longitude: number;
  nodeConvention?: 'mean' | 'true';
  cadence?: T01TransitEphemerisSeriesStub['cadence'];
  suppliedDailyPlanets?: readonly PlanetPosition[] | null;
  suppliedDateIso?: string | null;
  suppliedProviderSource?: string | null;
}): T01TransitEphemerisSeriesStub {
  const count = Math.max(2, Math.min(64, Math.floor(params.sampleCount)));
  const span = Math.max(MS_PER_HOUR, params.endMs - params.startMs);
  const deltaSpeedHours = 6;
  const deltaSpeedMs = deltaSpeedHours * MS_PER_HOUR;
  const deltaDays = (deltaSpeedHours * 2) / 24;
  const instants: T01TransitEphemerisSeriesStub['instants'] = [];
  const nodeConv = params.nodeConvention ?? 'mean';
  const hasSupplied = Boolean(params.suppliedDailyPlanets && params.suppliedDailyPlanets.length > 0 && params.suppliedDateIso);

  for (let i = 0; i < count; i++) {
    const tMs = Math.round(params.startMs + (span * i) / (count - 1));
    const utcIso = new Date(tMs).toISOString();
    const cur = computeSiderealPlanetsAtUtcMs(tMs);
    const prev = computeSiderealPlanetsAtUtcMs(tMs - deltaSpeedMs);
    const next = computeSiderealPlanetsAtUtcMs(tMs + deltaSpeedMs);

    const isSuppliedDate = Boolean(hasSupplied && utcIso.slice(0, 10) === params.suppliedDateIso);
    const bodies: T01TransitEphemerisSeriesStub['instants'][number]['bodies'] = {};

    for (const pName of ALL_TRANSIT_PLANETS) {
      const cBody = cur.find((x) => x.name === pName);
      const pBody = prev.find((x) => x.name === pName);
      const nBody = next.find((x) => x.name === pName);
      if (!cBody) continue;

      let lon = cBody.longitude;
      let isRx = cBody.isRetrograde;
      let speed = cBody.dailySpeedDeg;
      let precisionClass: 'provider_series_exact' | 'simplified_local_fallback' = 'simplified_local_fallback';

      if (pBody && nBody) {
        let diff = nBody.longitude - pBody.longitude;
        if (diff > 180) diff -= 360;
        if (diff < -180) diff += 360;
        speed = Number((diff / deltaDays).toFixed(5));
        isRx = speed < 0;
      }

      if (isSuppliedDate && params.suppliedDailyPlanets) {
        const live = params.suppliedDailyPlanets.find((x) => x.name === pName);
        if (live && Number.isFinite(live.longitude)) {
          lon = live.longitude;
          isRx = Boolean(live.isRetrograde);
          precisionClass = 'provider_series_exact';
        }
      }

      bodies[pName] = {
        longitudeDeg: lon,
        speedDegPerDay: speed,
        isRetrograde: isRx,
        ayanamsa: 'lahiri',
        nodeConvention: nodeConv,
        precisionClass,
      };
    }

    instants.push({ instantUtcIso: utcIso, bodies });
  }

  return {
    contractVersion: FROZEN_T01_CONTRACT_VERSION,
    seriesId: `tt_series_${new Date(params.startMs).toISOString().slice(0, 10)}_${count}`,
    providerSource:
      hasSupplied && params.suppliedProviderSource
        ? `${params.suppliedProviderSource}+local_sidereal_series`
        : 'local_sidereal_ephemeris',
    ayanamsa: 'lahiri',
    nodeConvention: nodeConv,
    precisionClass: 'simplified_local_fallback',
    cadence: params.cadence ?? 'daily',
    rangeStartUtcIso: new Date(params.startMs).toISOString(),
    rangeEndUtcExclusiveIso: new Date(params.endMs + MS_PER_HOUR).toISOString(),
    instants,
    limitations: [
      'Deterministic local sidereal ephemeris (<0.25° vs FreeAstroAPI verified across all 9 Grahas) with finite-difference daily speeds; outer-planet exact-second astrological tables remain provider-scoped.',
    ],
  };
}

export interface KernelInstantEvalResult {
  k09: K09CompleteTemporalResult;
  t01: T01TemporalFoundationResult;
  t02: T02PeriodIntelligenceResult;
  t03: T03TransitEngineResult;
  t04: T04ActivationEngineResult;
  t05: T05DynamicDomainsAndPhasesResult;
}

/**
 * Evaluates authoritative K09 + T01–T05 for a single instant without touching K01–K08.
 * Reused directly by both projection builders and Checkpoint 2 parity test harnesses.
 */
export function evaluateNatalAndTemporalParitySlice(params: {
  rehydratedBundle: ChartIntelligenceNatalBundle;
  targetUtcIso: string;
  ianaTimezone?: string;
  horizonStartUtcIso?: string;
  horizonEndUtcExclusiveIso?: string;
  normalizedEphemerisSeries?: NormalizedTransitEphemerisSeries;
  suppliedDailyPlanets?: readonly PlanetPosition[] | null;
}): KernelInstantEvalResult {
  const { rehydratedBundle, targetUtcIso } = params;
  const referenceDateIso = targetUtcIso.slice(0, 10);
  if (!rehydratedBundle.k01ToK07 || !rehydratedBundle.q07q08 || !rehydratedBundle.k08) {
    throw new Error('Incomplete rehydrated natal bundle.');
  }

  const targetMs = Date.parse(targetUtcIso);
  const transitBodiesAtTarget = computeSiderealPlanetsAtUtcMs(
    Number.isFinite(targetMs) ? targetMs : Date.now()
  );
  const mergedPlanets: PlanetPosition[] = transitBodiesAtTarget.map((b) => {
    const live = params.suppliedDailyPlanets?.find((p) => p.name === b.name);
    const lon = normalizeJyotishDeg(
      live && Number.isFinite(live.longitude) ? live.longitude : b.longitude
    );
    const signIndex = Math.floor(lon / 30) % 12;
    const degInSign = lon % 30;
    const nak = getNakshatraAndSubs(lon);
    return {
      name: b.name,
      longitude: lon,
      signIndex,
      sign: VEDIC_SIGNS[signIndex] || 'Aries',
      degreeInSign: degInSign,
      dms: live?.dms || `${Math.floor(degInSign)}°`,
      nakshatra: nak.nakshatra,
      nakshatraIndex: nak.nakshatraIndex,
      nakshatraLord: nak.nakshatraLord,
      pada: nak.pada,
      subLord: nak.subLord,
      subSubLord: nak.subSubLord,
      isRetrograde: live ? Boolean(live.isRetrograde) : b.isRetrograde,
      house: live?.house ?? signIndex + 1,
      dignity: live?.dignity || 'Neutral',
    };
  });

  const transitSnapshot = buildDeterministicTransitSnapshotForDate(referenceDateIso, mergedPlanets);
  const k08k09 = evaluateDev07K08K09Pipeline({
    k01ToK07Bundle: rehydratedBundle.k01ToK07,
    q07q08Output: rehydratedBundle.q07q08,
    options: {
      referenceDateIso,
      targetUtcIso,
      transitSnapshot,
      cachedK08Result: rehydratedBundle.k08,
      productionLean: true,
      laboratoryActive: false,
    },
  });

  const birthInput = rehydratedBundle.k01ToK07.k01Repository.sourceChart.canonicalBirthInstant.input;
  const ephemSeries =
    params.normalizedEphemerisSeries ??
    normalizeTransitEphemerisSeriesStub(
      buildMultiInstantEphemerisStub({
        startMs: (Number.isFinite(targetMs) ? targetMs : Date.now()) - 3 * MS_PER_DAY,
        endMs: (Number.isFinite(targetMs) ? targetMs : Date.now()) + 3 * MS_PER_DAY,
        sampleCount: 5,
        latitude: birthInput.latitude,
        longitude: birthInput.longitude,
        nodeConvention: birthInput.nodeConvention === 'true' ? 'true' : 'mean',
        suppliedDailyPlanets: params.suppliedDailyPlanets,
        suppliedDateIso: params.suppliedDailyPlanets ? referenceDateIso : null,
      }),
      { provenance: 'fixture_verified', deriveAdjacentVelocitiesWhenMissing: false }
    );

  const t01 = evaluateT01TemporalFoundation({
    k01ToK07: rehydratedBundle.k01ToK07,
    k08Complete: k08k09.k08Deliverability,
    k09Chronology: k08k09.k09TemporalIntelligence,
    referenceDateIso,
    targetUtcIso,
    ianaTimezone: params.ianaTimezone || 'UTC',
    dashaYearConventionDays: k08k09.k09TemporalIntelligence.dashaYearConventionDays,
    horizonStartUtcIso: params.horizonStartUtcIso,
    horizonEndUtcExclusiveIso: params.horizonEndUtcExclusiveIso,
    ephemerisSeries: ephemSeries,
  });

  const t02 = evaluateT02PeriodIntelligence({
    k01ToK07: rehydratedBundle.k01ToK07,
    q07q08: rehydratedBundle.q07q08,
    k08Complete: k08k09.k08Deliverability,
    t01Foundation: t01,
    k09Chronology: k08k09.k09TemporalIntelligence,
  });

  const t03 = evaluateT03TransitEngine({
    k01ToK07: rehydratedBundle.k01ToK07,
    k08Complete: k08k09.k08Deliverability,
    t01Foundation: t01,
    t02Period: t02,
    ephemerisSeries: ephemSeries,
  });

  const t04 = evaluateT04ActivationEngine({
    k01ToK07: rehydratedBundle.k01ToK07,
    k08Complete: k08k09.k08Deliverability,
    t01Foundation: t01,
    t02Period: t02,
    t03Transit: t03,
  });

  const t05 = evaluateT05DynamicDomainsAndPhases({
    k01ToK07: rehydratedBundle.k01ToK07,
    q07q08: rehydratedBundle.q07q08,
    k08Complete: k08k09.k08Deliverability,
    t01Foundation: t01,
    t02Period: t02,
    t03Transit: t03,
    t04Activation: t04,
    horizonStartUtcIso: params.horizonStartUtcIso,
    horizonEndUtcExclusiveIso: params.horizonEndUtcExclusiveIso,
  });

  return {
    k09: k08k09.k09TemporalIntelligence,
    t01,
    t02,
    t03,
    t04,
    t05,
  };
}

function classifySupportBand(pct: number): SignalBandLabel {
  if (pct >= 74) return 'Strong';
  if (pct >= 52) return 'Elevated';
  if (pct >= 30) return 'Moderate';
  return 'Quiet';
}

function classifyConstraintBand(pct: number): ConstraintBandLabel {
  if (pct >= 72) return 'Heavy';
  if (pct >= 48) return 'Elevated';
  if (pct >= 26) return 'Watchful';
  return 'Minimal';
}

function formatShortDateSpan(startIso?: string, endIso?: string): string {
  if (!startIso || !endIso) return 'Active period';
  const fmt = (iso: string) => {
    const ms = Date.parse(iso);
    if (!Number.isFinite(ms)) return iso.slice(0, 10);
    return new Intl.DateTimeFormat('en-GB', {
      month: 'short',
      year: 'numeric',
      timeZone: 'UTC',
    }).format(ms);
  };
  return `${fmt(startIso)} – ${fmt(endIso)}`;
}

export function extractFiveLevelDashaFromK09(k09: K09CompleteTemporalResult): {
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
} {
  const byLevel = new Map<string, (typeof k09.activeIntervals)[number]>();
  for (const iv of k09.activeIntervals) {
    byLevel.set(iv.hierarchyLevel, iv);
  }
  const mdIv = byLevel.get('mahadasha');
  const adIv = byLevel.get('antardasha');
  const pdIv = byLevel.get('pratyantardasha');
  const sdIv = byLevel.get('sookshma');
  const prIv = byLevel.get('prana');

  return {
    md: mdIv?.lord || k09.activeStack.mahadasha || '—',
    ad: adIv?.lord || k09.activeStack.antardasha || '—',
    pd: pdIv?.lord || k09.activeStack.pratyantardasha || '—',
    sd: sdIv?.lord || k09.activeStack.sookshma || null,
    pr: prIv?.lord || k09.activeStack.prana || null,
    mdRange: formatShortDateSpan(mdIv?.startUtc, mdIv?.endUtcExclusive),
    adRange: formatShortDateSpan(adIv?.startUtc, adIv?.endUtcExclusive),
    pdRange: formatShortDateSpan(pdIv?.startUtc, pdIv?.endUtcExclusive),
    sdRange: sdIv ? formatShortDateSpan(sdIv.startUtc, sdIv.endUtcExclusive) : null,
    prRange: prIv ? formatShortDateSpan(prIv.startUtc, prIv.endUtcExclusive) : null,
    conventionLabel: `${k09.dashaYearConventionDays}d/yr`,
  };
}

/**
 * Translates authoritative T05 domain profiles (all 9 K08 domains) into Time Tracker
 * dual-channel evaluations while strictly honoring I01 Non-Subtraction.
 */
export function mapT05DomainsToEvaluations(
  t05: T05DynamicDomainsAndPhasesResult
): Record<TimeTrackerDomainId, DomainTimingEvaluation> {
  const result = {} as Record<TimeTrackerDomainId, DomainTimingEvaluation>;

  for (const k08Id of K08_DOMAIN_IDS) {
    const ttId = K08_TO_TIME_TRACKER_DOMAIN[k08Id];
    const displayMeta = DOMAIN_DISPLAY_META[ttId];
    const profile: T05DynamicDomainProfile | undefined = t05.domainProfiles[k08Id];
    if (!profile) continue;

    const ts = profile.temporalSupportArchitecture;
    const tc = profile.temporalConstraintArchitecture;
    const totalSub = Math.max(1, profile.dynamicFunctionalRecords.length);

    // Strictly separate Support channel (T_S) vs Constraint channel (T_C) — ZERO subtraction
    const supRaw =
      (ts.activelySupportedSubfunctionsCount / totalSub) * 52 +
      (ts.latentlySupportedSubfunctionsCount / totalSub) * 18 +
      Math.min(28, ts.deduplicatedSupportMechanismsCount * 4) +
      Math.min(14, ts.supportingTransitContactRefs.length * 6);
    const conRaw =
      (tc.constrainedOrBlockedSubfunctionsCount / totalSub) * 48 +
      Math.min(26, tc.deduplicatedConstraintMechanismsCount * 4) +
      Math.min(16, tc.hardBlockedPrerequisiteRefs.length * 7) +
      Math.min(12, tc.constrainingTransitContactRefs.length * 6);

    const supportBandPct = Math.round(Math.max(10, Math.min(95, supRaw)));
    const constraintBandPct = Math.round(Math.max(8, Math.min(94, conRaw)));

    const supportBand = classifySupportBand(supportBandPct);
    const constraintBand = classifyConstraintBand(constraintBandPct);

    const state: DomainStructuralState =
      tc.constrainedOrBlockedSubfunctionsCount > 0 && ts.activelySupportedSubfunctionsCount > 0
        ? 'Contested'
        : ts.activelySupportedSubfunctionsCount >= Math.ceil(totalSub / 2)
        ? 'Core Activated'
        : profile.emphasisProfile.activeSubfunctionRatio > 0 || ts.latentlySupportedSubfunctionsCount > 0
        ? 'Conditional'
        : 'Dormant';

    const confidence: ConfidenceTier =
      profile.resilienceProfile.resilienceClass === 'redundant_resilient'
        ? 'High'
        : profile.resilienceProfile.resilienceClass === 'conditionally_buffered' ||
          profile.intensityProfile.activeMechanismCount >= 2
        ? 'Moderate'
        : 'Exploratory';

    const activeDrivers = Array.from(
      new Set([
        ...ts.supportingTransitContactRefs.slice(0, 2),
        ...tc.constrainingTransitContactRefs.slice(0, 2),
        ...profile.dynamicFunctionalRecords
          .flatMap((r) => r.activePeriodLordsInvolved)
          .slice(0, 2)
          .map((l) => `${l} period link`),
      ])
    ).slice(0, 4);

    const plainSummary =
      state === 'Core Activated'
        ? `${displayMeta.label} shows clear structural backing with manageable guardrails.`
        : state === 'Contested'
        ? `${displayMeta.label} carries active openings alongside real checkpoints—pace major moves carefully.`
        : state === 'Conditional'
        ? `${displayMeta.label} is workable when practical groundwork and prerequisites stay clear.`
        : `${displayMeta.label} is in a quieter consolidation phase right now.`;

    result[ttId] = {
      domainId: ttId,
      k08DomainId: k08Id,
      label: displayMeta.label,
      shortLabel: displayMeta.shortLabel,
      isPrimary: displayMeta.isPrimary,
      governedHouses: displayMeta.houses,
      supportBand,
      constraintBand,
      supportBandPct,
      constraintBandPct,
      state,
      confidence,
      plainSummary,
      astroSummary: `${ts.summary} · ${tc.summary}`,
      activeDrivers,
    };
  }

  return result;
}

function overallBandsFromDomains(
  domains: Record<TimeTrackerDomainId, DomainTimingEvaluation>
): {
  supportBandPct: number;
  constraintBandPct: number;
  supportBand: SignalBandLabel;
  constraintBand: ConstraintBandLabel;
  state: DomainStructuralState;
} {
  const primaries = Object.values(domains).filter((d) => d.isPrimary);
  const list = primaries.length > 0 ? primaries : Object.values(domains);
  const maxSup = Math.max(...list.map((d) => d.supportBandPct));
  const avgSup = list.reduce((a, d) => a + d.supportBandPct, 0) / Math.max(1, list.length);
  const maxCon = Math.max(...list.map((d) => d.constraintBandPct));
  const avgCon = list.reduce((a, d) => a + d.constraintBandPct, 0) / Math.max(1, list.length);

  // Preserve independent Support & Constraint channels without subtracting one from the other
  const supportBandPct = Math.round(avgSup * 0.65 + maxSup * 0.35);
  const constraintBandPct = Math.round(avgCon * 0.65 + maxCon * 0.35);
  const contestedCount = list.filter((d) => d.state === 'Contested').length;
  const coreCount = list.filter((d) => d.state === 'Core Activated').length;

  const state: DomainStructuralState =
    contestedCount >= 2 || (supportBandPct >= 52 && constraintBandPct >= 52)
      ? 'Contested'
      : coreCount >= 2 || supportBandPct >= 62
      ? 'Core Activated'
      : supportBandPct >= 34
      ? 'Conditional'
      : 'Dormant';

  return {
    supportBandPct,
    constraintBandPct,
    supportBand: classifySupportBand(supportBandPct),
    constraintBand: classifyConstraintBand(constraintBandPct),
    state,
  };
}

function getNatalLongitudesFromCore(core: NatalTemporalCore): {
  lagnaSignIndex: number;
  moonSignIndex: number;
  moonNakshatra: string | null;
  natalPlanetLons: Partial<Record<PlanetaryStateSubjectName, number>>;
} {
  const chart = extractChartJsonLikeFromCore(core);
  const natalPlanetLons: Partial<Record<PlanetaryStateSubjectName, number>> = {};
  for (const p of chart.planets || []) {
    if (typeof p.longitude === 'number') {
      natalPlanetLons[p.name as PlanetaryStateSubjectName] = p.longitude;
    }
  }
  const ascLon = natalPlanetLons.Ascendant ?? 0;
  const lagnaSignIndex = Math.floor((((ascLon % 360) + 360) % 360) / 30) % 12;
  const moonLon = natalPlanetLons.Moon ?? 0;
  const moonSignIndex = Math.floor((((moonLon % 360) + 360) % 360) / 30) % 12;
  return {
    lagnaSignIndex,
    moonSignIndex,
    moonNakshatra: null,
    natalPlanetLons,
  };
}

function buildSnapshotMeta(params: {
  resolution: ProfileCoreResolutionResult;
  natalLagnaSign: string | null;
  natalMoonSign: string | null;
  provenance: TimeTrackerSnapshotMeta['provenance'];
  dataOriginLabel: string;
}): TimeTrackerSnapshotMeta {
  const { resolution } = params;
  const m = resolution.profileMeta;
  const birthSummary = m
    ? `${m.birth_date || '—'}${m.birth_time ? ` · ${m.birth_time.slice(0, 5)}` : ''}${
        m.birth_city ? ` · ${m.birth_city}` : ''
      }`
    : 'Birth profile';

  return {
    profileId: m?.id || '',
    profileName: m?.short_name || m?.name || 'Profile',
    shortName: m?.short_name ?? null,
    birthSummary,
    lagnaSign: params.natalLagnaSign,
    moonSign: params.natalMoonSign,
    moonNakshatra: null,
    natalCacheIdentityHash: resolution.core?.natalCacheIdentityHash ?? null,
    engineBundleVersion: resolution.core?.engineBundleVersion ?? CHART_INTELLIGENCE_BUNDLE_VERSION,
    snapshotPending: resolution.status === 'pending_snapshot',
    snapshotPendingMessage: resolution.snapshotPendingMessage,
    cacheTier: resolution.cacheTier,
    provenance: params.provenance,
    epistemicMeta: {
      compositeAuthorized: false,
      canonicalEventProbability: null,
      empiricalStatus: 'not_validated',
      dataOriginLabel: params.dataOriginLabel,
    },
  };
}

async function resolveOptionalDailyTransits(dateIso: string): Promise<{
  planets: PlanetPosition[] | null;
  source: string | null;
}> {
  const todayIso = new Date().toISOString().slice(0, 10);
  if (dateIso !== todayIso || !isAstrologyApiConfigured()) {
    return { planets: null, source: null };
  }
  let timerId: ReturnType<typeof setTimeout> | undefined;
  try {
    const daily = await Promise.race([
      getOrFetchDailyTransits(),
      new Promise<null>((resolve) => {
        timerId = setTimeout(() => resolve(null), 1500);
      }),
    ]);
    if (daily?.planets && daily.planets.length > 0) {
      return {
        planets: daily.planets,
        source: `daily_transits_${daily.transitDate || todayIso}`,
      };
    }
  } catch {
    // Non-fatal fallback to local sidereal ephemeris
  } finally {
    if (timerId !== undefined) clearTimeout(timerId);
  }
  return { planets: null, source: null };
}

/**
 * Builds the Today + Full Week + 5-Level Dasha + 9-Domain Dashboard payload.
 */
export async function buildTimeTrackerDashboardPayload(params: {
  resolution: ProfileCoreResolutionResult;
  location: TimeTrackerLocationContext;
  focusedDateIso?: string | null;
  referenceTimeLocal?: string;
}): Promise<TimeTrackerDashboardResponse> {
  const startWall = Date.now();
  const { resolution, location } = params;
  if (!resolution.core || !resolution.rehydratedBundle || !resolution.profileMeta) {
    throw new Error(resolution.snapshotPendingMessage || 'Natal core unavailable for Time Tracker.');
  }

  const nowParts = resolveIanaDateTimeParts(Date.now(), location.ianaTimezone);
  const todayLocalIso = nowParts.dateLocalIso;
  const focusedDateIso =
    params.focusedDateIso && /^\d{4}-\d{2}-\d{2}$/.test(params.focusedDateIso)
      ? params.focusedDateIso
      : todayLocalIso;
  const refTime = params.referenceTimeLocal || (focusedDateIso === todayLocalIso ? nowParts.timeLocalHHMMSS : '10:30:00');
  const targetUtcMs = localDateTimeToUtcMs(focusedDateIso, refTime, location.ianaTimezone);
  const targetUtcIso = new Date(targetUtcMs).toISOString();

  const dailyTransits = await resolveOptionalDailyTransits(focusedDateIso);

  const intradayBundle: IntradayDayBundle = computeIntradayDayBundle({
    targetUtcIso,
    latitude: location.latitude,
    longitude: location.longitude,
    ianaTimezone: location.ianaTimezone,
    locationLabel: location.label,
  });

  // Week Monday..Sunday containing focusedDateIso
  const [fy, fm, fd] = focusedDateIso.split('-').map(Number);
  const dow = new Date(Date.UTC(fy, fm - 1, fd)).getUTCDay();
  const mondayOffset = dow === 0 ? -6 : 1 - dow;
  const weekStartIso = shiftLocalDateIso(focusedDateIso, mondayOffset);
  const weekStartMs = localDateTimeToUtcMs(weekStartIso, '12:00:00', location.ianaTimezone);
  const weekEndMs = weekStartMs + 6 * MS_PER_DAY;

  const birthInput = resolution.core.k01.natalEvidenceCore.length
    ? resolution.rehydratedBundle.k01ToK07!.k01Repository.sourceChart.canonicalBirthInstant.input
    : { latitude: location.latitude, longitude: location.longitude, nodeConvention: 'mean' as const };

  const weekStub = buildMultiInstantEphemerisStub({
    startMs: weekStartMs - MS_PER_DAY,
    endMs: weekEndMs + MS_PER_DAY,
    sampleCount: 11,
    latitude: birthInput.latitude,
    longitude: birthInput.longitude,
    nodeConvention: birthInput.nodeConvention === 'true' ? 'true' : 'mean',
    cadence: 'daily',
    suppliedDailyPlanets: dailyTransits.planets,
    suppliedDateIso: dailyTransits.planets ? focusedDateIso : null,
    suppliedProviderSource: dailyTransits.source,
  });
  const weekNormEphem = normalizeTransitEphemerisSeriesStub(weekStub, {
    provenance: dailyTransits.planets ? 'live_ephemeris' : 'fixture_verified',
    deriveAdjacentVelocitiesWhenMissing: false,
  });

  // Focused day kernel parity evaluation
  const focusedKernel = evaluateNatalAndTemporalParitySlice({
    rehydratedBundle: resolution.rehydratedBundle,
    targetUtcIso,
    ianaTimezone: location.ianaTimezone,
    horizonStartUtcIso: new Date(weekStartMs).toISOString(),
    horizonEndUtcExclusiveIso: new Date(weekEndMs + MS_PER_DAY).toISOString(),
    normalizedEphemerisSeries: weekNormEphem,
    suppliedDailyPlanets: dailyTransits.planets,
  });

  const activeDasha = extractFiveLevelDashaFromK09(focusedKernel.k09);
  const domainEvaluations = mapT05DomainsToEvaluations(focusedKernel.t05);

  const k08DomainSummary: TimeTrackerDashboardResponse['k08DomainSummary'] = {};
  for (const kId of K08_DOMAIN_IDS) {
    const p = focusedKernel.t05.domainProfiles[kId];
    if (!p) continue;
    k08DomainSummary[kId] = {
      domainId: kId,
      natalStatus: p.natalDomainBaselineStatus,
      supportCount: p.temporalSupportArchitecture.deduplicatedSupportMechanismsCount,
      constraintCount: p.temporalConstraintArchitecture.deduplicatedConstraintMechanismsCount,
      salienceBand: p.emphasisProfile.salienceBand,
      resilienceClass: p.resilienceProfile.resilienceClass,
    };
  }

  // Build 7-day Week Strip via real K09 + T01-T05 parity per day
  const weekStrip: WeekStripDaySummary[] = [];
  for (let i = 0; i < 7; i++) {
    const dIso = shiftLocalDateIso(weekStartIso, i);
    const dNoonMs = localDateTimeToUtcMs(dIso, '12:00:00', location.ianaTimezone);
    const dKernel =
      dIso === focusedDateIso
        ? focusedKernel
        : evaluateNatalAndTemporalParitySlice({
            rehydratedBundle: resolution.rehydratedBundle,
            targetUtcIso: new Date(dNoonMs).toISOString(),
            ianaTimezone: location.ianaTimezone,
            horizonStartUtcIso: new Date(weekStartMs).toISOString(),
            horizonEndUtcExclusiveIso: new Date(weekEndMs + MS_PER_DAY).toISOString(),
            normalizedEphemerisSeries: weekNormEphem,
          });
    const dDomains = mapT05DomainsToEvaluations(dKernel.t05);
    const overall = overallBandsFromDomains(dDomains);
    const intraDayPeek = computeIntradayDayBundle({
      targetUtcIso: new Date(dNoonMs).toISOString(),
      latitude: location.latitude,
      longitude: location.longitude,
      ianaTimezone: location.ianaTimezone,
      locationLabel: location.label,
    });
    const tightContacts = dKernel.t03.contacts.filter(
      (c) => c.withinOrbAtTarget && (c.currentOrbOffsetDeg ?? 99) <= 2.5
    );
    const stationEpisode = dKernel.t03.retrogradeEpisodes.find(
      (r) => r.phaseAtTargetInstant === 'station_retrograde' || r.phaseAtTargetInstant === 'station_direct'
    );
    const [yy, mm, dd] = dIso.split('-').map(Number);
    const weekdayShort = new Intl.DateTimeFormat('en-GB', {
      weekday: 'short',
      timeZone: 'UTC',
    }).format(new Date(Date.UTC(yy, mm - 1, dd)));

    weekStrip.push({
      dateLocalIso: dIso,
      dayShort: weekdayShort,
      dayNum: String(dd).padStart(2, '0'),
      vedicVara: intraDayPeek.vedicDay.sanskritVara,
      moonSign: intraDayPeek.panchang.moonSign,
      moonNakshatra: intraDayPeek.panchang.moonNakshatra,
      supportBand: overall.supportBand,
      constraintBand: overall.constraintBand,
      supportBandPct: overall.supportBandPct,
      constraintBandPct: overall.constraintBandPct,
      hasCatalyst: tightContacts.length > 0 || Boolean(stationEpisode),
      catalystHint:
        tightContacts[0]
          ? `${tightContacts[0].transitingPlanet} → natal ${tightContacts[0].natalTargetRef} (${(tightContacts[0].currentOrbOffsetDeg ?? 0).toFixed(1)}°)`
          : stationEpisode
          ? `${stationEpisode.planet} ${stationEpisode.phaseAtTargetInstant.replace(/_/g, ' ')}`
          : null,
      isToday: dIso === todayLocalIso,
    });
  }

  const natalGeo = getNatalLongitudesFromCore(resolution.core);
  const meta = buildSnapshotMeta({
    resolution,
    natalLagnaSign: VEDIC_SIGNS[natalGeo.lagnaSignIndex] ?? null,
    natalMoonSign: VEDIC_SIGNS[natalGeo.moonSignIndex] ?? null,
    provenance: dailyTransits.planets ? 'daily_transits' : 'local_astronomical_ephemeris',
    dataOriginLabel: `K09 + T01–T05 (${resolution.cacheTier === 'computed_fallback' ? 'live V2 natal' : 'persisted NatalCore'})`,
  });

  return {
    meta,
    location,
    focusedDateIso,
    todayLocalIso,
    intradayBundle,
    weekStrip,
    activeDasha,
    domainEvaluations,
    k08DomainSummary,
    intentLenses: [...INTENT_LENSES_CATALOG],
    timingMs: { wallMs: Date.now() - startWall },
  };
}

/**
 * Generates a HorizonTimelineDataset backed by authoritative K09 + T01–T05 evaluations
 * and multi-instant T03 exact-orb / station detection across `intraday | week | month | year | lifetime`.
 */
export async function buildTimeTrackerHorizonPayload(params: {
  resolution: ProfileCoreResolutionResult;
  location: TimeTrackerLocationContext;
  horizon: TimeTrackerHorizonId;
  focusedDateIso?: string | null;
}): Promise<TimeTrackerHorizonResponse> {
  const startWall = Date.now();
  const { resolution, location, horizon } = params;
  if (!resolution.core || !resolution.rehydratedBundle || !resolution.profileMeta) {
    throw new Error(resolution.snapshotPendingMessage || 'Natal core unavailable for Time Tracker.');
  }

  const nowParts = resolveIanaDateTimeParts(Date.now(), location.ianaTimezone);
  const todayLocalIso = nowParts.dateLocalIso;
  const anchorDateIso =
    params.focusedDateIso && /^\d{4}-\d{2}-\d{2}$/.test(params.focusedDateIso)
      ? params.focusedDateIso
      : todayLocalIso;

  const natalGeo = getNatalLongitudesFromCore(resolution.core);
  const dailyTransits = await resolveOptionalDailyTransits(anchorDateIso);

  const moments: TimelineMomentSlice[] = [];
  const catalysts: TimelineCatalystSpike[] = [];
  const axisTicks: Array<{ pct: number; label: string; sublabel?: string }> = [];

  let rangeStartMs = Date.now();
  let rangeEndMs = rangeStartMs + MS_PER_DAY;
  let title = '';
  let subtitle = '';
  let sampleCountForT03 = 9;
  let cadence: T01TransitEphemerisSeriesStub['cadence'] = 'daily';

  const anchorRefTime = anchorDateIso === todayLocalIso ? nowParts.timeLocalHHMMSS : '10:30:00';
  const anchorIntradayUtcIso = new Date(
    localDateTimeToUtcMs(anchorDateIso, anchorRefTime, location.ianaTimezone)
  ).toISOString();
  const intradayBundle = computeIntradayDayBundle({
    targetUtcIso: anchorIntradayUtcIso,
    latitude: location.latitude,
    longitude: location.longitude,
    ianaTimezone: location.ianaTimezone,
    locationLabel: location.label,
  });

  if (horizon === 'intraday') {
    rangeStartMs = intradayBundle.solar.sunriseUtcIso
      ? Date.parse(intradayBundle.solar.sunriseUtcIso)
      : localDateTimeToUtcMs(anchorDateIso, '06:00:00', location.ianaTimezone);
    rangeEndMs = intradayBundle.solar.nextSunriseUtcIso
      ? Date.parse(intradayBundle.solar.nextSunriseUtcIso)
      : rangeStartMs + MS_PER_DAY;
    cadence = 'hourly';
    sampleCountForT03 = 13;
    title = `Solar Day · ${intradayBundle.vedicDay.sanskritVara}`;
    subtitle = `Sunrise to Next Sunrise (${location.city}) · ${intradayBundle.panchang.moonNakshatra} Pada ${intradayBundle.panchang.moonPada}`;
  } else if (horizon === 'week') {
    const [yy, mm, dd] = anchorDateIso.split('-').map(Number);
    const dow = new Date(Date.UTC(yy, mm - 1, dd)).getUTCDay();
    const monIso = shiftLocalDateIso(anchorDateIso, dow === 0 ? -6 : 1 - dow);
    rangeStartMs = localDateTimeToUtcMs(monIso, '00:00:00', location.ianaTimezone);
    rangeEndMs = rangeStartMs + 7 * MS_PER_DAY;
    cadence = 'daily';
    sampleCountForT03 = 15;
    title = `7-Day Timing Corridor · Week of ${monIso}`;
    subtitle = 'Synchronised K09 5-level Dasha & T03–T05 daily lunar/transit currents';
  } else if (horizon === 'month') {
    const startIso = shiftLocalDateIso(anchorDateIso, -7);
    rangeStartMs = localDateTimeToUtcMs(startIso, '00:00:00', location.ianaTimezone);
    rangeEndMs = rangeStartMs + 30 * MS_PER_DAY;
    cadence = 'daily';
    sampleCountForT03 = 21;
    title = `30-Day Synodic Horizon · ${anchorDateIso.slice(0, 7)}`;
    subtitle = 'Full lunar cycle, fast inner-planet ingresses, and multi-clock convergence';
  } else if (horizon === 'year') {
    const startIso = shiftLocalDateIso(anchorDateIso, -60);
    rangeStartMs = localDateTimeToUtcMs(startIso, '00:00:00', location.ianaTimezone);
    rangeEndMs = rangeStartMs + 365 * MS_PER_DAY;
    cadence = 'arbitrary_series';
    sampleCountForT03 = 29;
    title = `12-Month Horizon · ${anchorDateIso.slice(0, 4)}–${Number(anchorDateIso.slice(0, 4)) + 1}`;
    subtitle = 'Antardasha & Pratyantardasha handovers with Jupiter/Saturn/Node transits & stations';
  } else {
    const birthDateStr = resolution.profileMeta.birth_date || '1990-01-01';
    const [by, bm, bd] = birthDateStr.split('-').map(Number);
    rangeStartMs = Date.UTC(by || 1990, (bm || 1) - 1, bd || 1);
    rangeEndMs = rangeStartMs + 90 * 365.2422 * MS_PER_DAY;
    cadence = 'arbitrary_series';
    sampleCountForT03 = 24;
    title = 'Full 90-Year Vimshottari Macro Arc';
    subtitle = 'Mahadasha and Antardasha structural lifecycle from birth across decades';
  }

  const birthInput = resolution.rehydratedBundle.k01ToK07!.k01Repository.sourceChart.canonicalBirthInstant.input;
  const horizonStub = buildMultiInstantEphemerisStub({
    startMs: rangeStartMs,
    endMs: rangeEndMs,
    sampleCount: sampleCountForT03,
    latitude: birthInput.latitude,
    longitude: birthInput.longitude,
    nodeConvention: birthInput.nodeConvention === 'true' ? 'true' : 'mean',
    cadence,
    suppliedDailyPlanets: dailyTransits.planets,
    suppliedDateIso: dailyTransits.planets ? anchorDateIso : null,
    suppliedProviderSource: dailyTransits.source,
  });
  const horizonEphem = normalizeTransitEphemerisSeriesStub(horizonStub, {
    provenance: dailyTransits.planets ? 'live_ephemeris' : 'fixture_verified',
    deriveAdjacentVelocitiesWhenMissing: false,
  });

  const horizonStartUtcIso = new Date(rangeStartMs).toISOString();
  const horizonEndUtcExclusiveIso = new Date(rangeEndMs).toISOString();

  // Primary anchor evaluation captures T03 exact contacts & retrograde stations across the multi-instant stub
  const anchorMs = Math.min(rangeEndMs, Math.max(rangeStartMs, Date.now()));
  const anchorEval = evaluateNatalAndTemporalParitySlice({
    rehydratedBundle: resolution.rehydratedBundle,
    targetUtcIso: new Date(anchorMs).toISOString(),
    ianaTimezone: location.ianaTimezone,
    horizonStartUtcIso,
    horizonEndUtcExclusiveIso,
    normalizedEphemerisSeries: horizonEphem,
    suppliedDailyPlanets: dailyTransits.planets,
  });

  // Extract genuine T03 mid-sign exact-orb contacts & retrograde episodes across horizon
  if (horizon !== 'intraday') {
    for (const c of anchorEval.t03.contacts) {
      const bestPass =
        c.passes.length > 0
          ? [...c.passes].sort((a, b) => a.peakOrbOffsetDeg - b.peakOrbOffsetDeg)[0]
          : null;
      const orbDeg = bestPass ? bestPass.peakOrbOffsetDeg : c.currentOrbOffsetDeg;
      if (orbDeg === null || orbDeg > 2.2) continue;
      const evMs = bestPass ? Date.parse(bestPass.peakUtcIso) : anchorMs;
      const pct = ((evMs - rangeStartMs) / Math.max(1, rangeEndMs - rangeStartMs)) * 100;
      if (pct < 0 || pct > 100) continue;
      const isBen = BENEFIC_SET.has(c.transitingPlanet);
      catalysts.push({
        id: `t03:${c.contactId}`,
        kind: c.natalTargetRef === c.transitingPlanet ? 'dasha_lord_self_transit' : 'exact_contact',
        planet: c.transitingPlanet,
        label: `${c.transitingPlanet} ${c.interactionCode.replace(/^TNI\d+_/, '')} natal ${c.natalTargetRef}`,
        detail: `Closest orb ${orbDeg.toFixed(2)}° (${bestPass ? bestPass.phaseAtTarget : c.phaseAtTarget})`,
        polarity: isBen ? 'support' : 'constraint',
        orbDeg,
        positionPct: Number(pct.toFixed(2)),
        utcIso: new Date(evMs).toISOString(),
        localLabel: resolveIanaDateTimeParts(evMs, location.ianaTimezone).dateLocalIso,
        verifiedDeterministic: true,
      });
    }

    for (const rx of anchorEval.t03.retrogradeEpisodes) {
      const stationIso = rx.retrogradeStationUtcIso || rx.directStationUtcIso;
      if (stationIso) {
        const stMs = Date.parse(stationIso);
        const pct = ((stMs - rangeStartMs) / Math.max(1, rangeEndMs - rangeStartMs)) * 100;
        if (pct >= 0 && pct <= 100) {
          const isRetro = Boolean(rx.retrogradeStationUtcIso);
          catalysts.push({
            id: `rx:${rx.episodeId}`,
            kind: 'station',
            planet: rx.planet,
            label: `${rx.planet} ${isRetro ? 'Retrograde Station' : 'Direct Station'}`,
            detail: rx.disclosureNote,
            polarity: 'neutral',
            positionPct: Number(pct.toFixed(2)),
            utcIso: stationIso,
            localLabel: resolveIanaDateTimeParts(stMs, location.ianaTimezone).dateLocalIso,
            verifiedDeterministic: true,
          });
        }
      }
    }
  } else {
    for (const tr of intradayBundle.transitions) {
      catalysts.push({
        id: tr.id,
        kind:
          tr.kind === 'rahu_kaal' || tr.kind === 'abhijit_muhurta'
            ? 'kala_window'
            : 'lunar_shift',
        planet: tr.category === 'lunar' ? 'Moon' : 'Sun',
        label: tr.label,
        detail: tr.detail,
        polarity:
          tr.category === 'auspicious'
            ? 'support'
            : tr.category === 'caution'
            ? 'constraint'
            : 'neutral',
        positionPct: tr.positionPct,
        utcIso: tr.utcIso,
        localLabel: tr.localTime,
        verifiedDeterministic: true,
      });
    }
  }

  // Build moment slices with real K09 + T01-T05 kernel fidelity
  const sliceCount =
    horizon === 'intraday' ? 25 : horizon === 'week' ? 15 : horizon === 'month' ? 16 : horizon === 'year' ? 13 : 19;

  // For intraday, base kernel on the Vedic solar day anchor; for multi-day horizons, evaluate each sampled point via K09+T05
  let cachedDayEval: KernelInstantEvalResult | null = null;
  let cachedDayIso = '';

  for (let i = 0; i < sliceCount; i++) {
    const pct = (i / Math.max(1, sliceCount - 1)) * 100;
    const ms = Math.round(rangeStartMs + ((rangeEndMs - rangeStartMs) * i) / Math.max(1, sliceCount - 1));
    const utcIso = new Date(ms).toISOString();
    const parts = resolveIanaDateTimeParts(ms, location.ianaTimezone);

    const kernel =
      horizon === 'intraday'
        ? anchorEval
        : parts.dateLocalIso === cachedDayIso && cachedDayEval
        ? cachedDayEval
        : evaluateNatalAndTemporalParitySlice({
            rehydratedBundle: resolution.rehydratedBundle,
            targetUtcIso: utcIso,
            ianaTimezone: location.ianaTimezone,
            horizonStartUtcIso,
            horizonEndUtcExclusiveIso,
            normalizedEphemerisSeries: horizonEphem,
            suppliedDailyPlanets: parts.dateLocalIso === anchorDateIso ? dailyTransits.planets : null,
          });
    if (horizon !== 'intraday') {
      cachedDayEval = kernel;
      cachedDayIso = parts.dateLocalIso;
    }

    const domainSnapshots = mapT05DomainsToEvaluations(kernel.t05);
    const dasha5 = extractFiveLevelDashaFromK09(kernel.k09);
    const sliceOverall = overallBandsFromDomains(domainSnapshots);

    const planetsNow = computeSiderealPlanetsAtUtcMs(ms);
    const moonP = planetsNow.find((p) => p.name === 'Moon');
    const moonLon = moonP?.longitude ?? 0;
    const moonSignIdx = Math.floor((((moonLon % 360) + 360) % 360) / 30) % 12;
    const moonHouse = ((moonSignIdx - natalGeo.lagnaSignIndex + 12) % 12) + 1;

    // Intraday Hora/Kala gating if intraday
    const activeHora =
      horizon === 'intraday'
        ? intradayBundle.horas.find((h) => {
            const s = Date.parse(h.startUtcIso);
            const e = Date.parse(h.endUtcIso);
            return ms >= s && ms <= e;
          }) || null
        : null;

    const activeKala =
      horizon === 'intraday'
        ? intradayBundle.kalas.find((k) => {
            if (k.category !== 'caution') return false;
            const s = Date.parse(k.startUtcIso);
            const e = Date.parse(k.endUtcIso);
            return ms >= s && ms <= e;
          }) || null
        : null;

    const horaSupBoost = activeHora && BENEFIC_SET.has(activeHora.lord) ? 6 : 0;
    const kalaConBoost = activeKala ? 14 : 0;
    const supportBandPct = Math.min(95, sliceOverall.supportBandPct + horaSupBoost);
    const constraintBandPct = Math.min(94, sliceOverall.constraintBandPct + kalaConBoost);

    const exactContacts = kernel.t03.contacts
      .filter((c) => c.withinOrbAtTarget)
      .slice(0, 4)
      .map(
        (c) =>
          `${c.transitingPlanet} → natal ${c.natalTargetRef} (${(c.currentOrbOffsetDeg ?? 0).toFixed(1)}° ${c.phaseAtTarget})`
      );

    const sliceIntra =
      horizon === 'intraday'
        ? intradayBundle
        : null;

    const axisLabel =
      horizon === 'intraday'
        ? parts.timeLocalHHMM
        : horizon === 'week' || horizon === 'month'
        ? new Intl.DateTimeFormat('en-GB', { day: '2-digit', month: 'short', timeZone: location.ianaTimezone }).format(ms)
        : horizon === 'year'
        ? new Intl.DateTimeFormat('en-GB', { month: 'short', year: '2-digit', timeZone: location.ianaTimezone }).format(ms)
        : String(new Date(ms).getUTCFullYear());

    const activeDomainsSorted = Object.values(domainSnapshots).sort((a, b) => b.supportBandPct - a.supportBandPct);
    const leadDom = activeDomainsSorted[0];

    moments.push({
      index: i,
      positionPct: Number(pct.toFixed(2)),
      utcIso,
      localDateIso: parts.dateLocalIso,
      localTimeLabel: horizon === 'intraday' ? parts.timeLocalHHMM : '12:00 local',
      axisLabel,
      dashaStack: {
        md: dasha5.md,
        ad: dasha5.ad,
        pd: dasha5.pd,
        sd: dasha5.sd,
        pr: dasha5.pr,
      },
      activeHora: activeHora ? `${activeHora.lord} Hora` : null,
      activeKalaWarning: activeKala ? activeKala.label : null,
      moonSign: VEDIC_SIGNS[moonSignIdx] || 'Aries',
      moonHouseFromLagna: moonHouse,
      moonNakshatra: sliceIntra?.panchang.moonNakshatra || intradayBundle.panchang.moonNakshatra,
      moonPada: sliceIntra?.panchang.moonPada || intradayBundle.panchang.moonPada,
      tithiLabel: sliceIntra ? `${sliceIntra.panchang.paksha} ${sliceIntra.panchang.tithiName}` : intradayBundle.panchang.tithiName,
      lagnaSign: sliceIntra?.panchang.lagnaSign ?? null,
      supportBand: classifySupportBand(supportBandPct),
      constraintBand: classifyConstraintBand(constraintBandPct),
      supportBandPct,
      constraintBandPct,
      structuralState: activeKala && supportBandPct >= 50 ? 'Contested' : sliceOverall.state,
      confidence: leadDom?.confidence ?? 'Moderate',
      convergenceLabel: exactContacts.length > 0 ? `${exactContacts.length} active orb contact(s)` : 'Dasha baseline',
      plainHeadline: `${dasha5.md}–${dasha5.ad}–${dasha5.pd} · ${leadDom?.label || 'Active Rhythm'} (${leadDom?.state || sliceOverall.state})`,
      plainGuidance:
        activeKala
          ? `${activeKala.label} caution block active (${activeKala.startLocalTime}–${activeKala.endLocalTime}). Maintain steady execution and avoid rushed commitments.`
          : exactContacts.length > 0
          ? `${exactContacts[0]} aligns with your ${dasha5.md}–${dasha5.ad} chapter. Keep Support and Constraint signals distinct while navigating ${leadDom?.shortLabel || 'priorities'}.`
          : `${leadDom?.plainSummary || 'Balanced steady chapter.'}`,
      exactContacts,
      domainSnapshots,
    });
  }

  // Build Axis Ticks
  const tickCount = horizon === 'intraday' ? 7 : horizon === 'week' ? 7 : 6;
  for (let i = 0; i < tickCount; i++) {
    const idx = Math.round((i / Math.max(1, tickCount - 1)) * (moments.length - 1));
    const m = moments[idx];
    if (m) axisTicks.push({ pct: m.positionPct, label: m.axisLabel });
  }

  // Build Dasha Lanes directly from real moment K09 stacks
  const dashaLanes: DashaSpanBand[] = [];
  for (const lvl of ['MD', 'AD', 'PD'] as const) {
    let runStart = 0;
    let curLord = moments[0]?.dashaStack[lvl.toLowerCase() as 'md' | 'ad' | 'pd'] || '—';
    for (let i = 1; i <= moments.length; i++) {
      const m = moments[i];
      const nextLord = m ? m.dashaStack[lvl.toLowerCase() as 'md' | 'ad' | 'pd'] : '__END__';
      if (nextLord !== curLord) {
        const startPct = moments[runStart]?.positionPct ?? 0;
        const endPct = m ? m.positionPct : 100;
        dashaLanes.push({
          id: `${lvl}-${runStart}-${curLord}`,
          level: lvl,
          lord: curLord,
          startPct,
          endPct,
          dateRangeLabel: `${moments[runStart]?.localDateIso} → ${moments[Math.min(moments.length - 1, i - 1)]?.localDateIso}`,
          isCurrentAtToday: true,
        });
        if (m) {
          curLord = nextLord;
          runStart = i;
        }
      }
    }
  }

  // Build Transit Ribbons across the horizon
  const ribbonPlanets =
    horizon === 'intraday' ? ['Moon', 'Sun', 'Mercury'] : [...SLOW_PLANETS, 'Sun', 'Mars', 'Venus'];
  const transitRibbons: TransitRibbonTrack[] = ribbonPlanets.map((pName) => {
    const speedClass = (SLOW_PLANETS as readonly string[]).includes(pName) ? 'slow' : 'fast';
    const samples = moments.map((m) => {
      const ps = computeSiderealPlanetsAtUtcMs(Date.parse(m.utcIso));
      const p = ps.find((x) => x.name === pName);
      const lon = p?.longitude ?? 0;
      const signIdx = Math.floor((((lon % 360) + 360) % 360) / 30) % 12;
      const sign = VEDIC_SIGNS[signIdx] || 'Aries';
      const houseFromLagna = ((signIdx - natalGeo.lagnaSignIndex + 12) % 12) + 1;
      const houseFromMoon = ((signIdx - natalGeo.moonSignIndex + 12) % 12) + 1;
      const natalLon = natalGeo.natalPlanetLons[pName as PlanetaryStateSubjectName];
      const isSelfTransit = typeof natalLon === 'number' && circularDeltaDeg(lon, natalLon) <= 4.5;
      return {
        pct: m.positionPct,
        sign,
        houseFromLagna,
        houseFromMoon,
        isRetrograde: Boolean(p?.isRetrograde),
        isSelfTransit,
      };
    });

    const segments: TransitRibbonTrack['segments'] = [];
    let segStart = 0;
    for (let i = 1; i <= samples.length; i++) {
      const cur = samples[segStart];
      const nxt = samples[i];
      if (!nxt || nxt.sign !== cur.sign || nxt.isRetrograde !== cur.isRetrograde) {
        segments.push({
          id: `${pName}-${segStart}`,
          sign: cur.sign,
          houseFromLagna: cur.houseFromLagna,
          houseFromMoon: cur.houseFromMoon,
          isRetrograde: cur.isRetrograde,
          isSelfTransit: samples.slice(segStart, i).some((s) => s.isSelfTransit),
          savBindus: null,
          startPct: cur.pct,
          endPct: nxt ? nxt.pct : 100,
          label: `${cur.sign} (H${cur.houseFromLagna})`,
        });
        if (nxt) segStart = i;
      }
    }

    return { planet: pName, speedClass, segments };
  });

  // Build Domain Tracks from real K09/T05 moments
  const domainTracks = (Object.keys(DOMAIN_DISPLAY_META) as TimeTrackerDomainId[]).map((domId) => {
    const metaInfo = DOMAIN_DISPLAY_META[domId];
    const segments: HorizonTimelineDataset['domainTracks'][number]['segments'] = [];
    for (let i = 0; i < moments.length - 1; i++) {
      const snap = moments[i].domainSnapshots[domId];
      segments.push({
        startPct: moments[i].positionPct,
        endPct: moments[i + 1].positionPct,
        supportBandPct: snap?.supportBandPct ?? 40,
        constraintBandPct: snap?.constraintBandPct ?? 20,
        state: snap?.state ?? 'Conditional',
      });
    }
    return {
      domainId: domId,
      label: metaInfo.label,
      isPrimary: metaInfo.isPrimary,
      segments,
    };
  });

  // Build Convergence Brackets where multiple active mechanisms overlap
  const convergenceBrackets: ConvergenceBracket[] = [];
  for (let i = 0; i < moments.length - 1; i++) {
    const m = moments[i];
    if (m.exactContacts.length > 0 && m.supportBandPct >= 52) {
      convergenceBrackets.push({
        id: `conv-${i}`,
        label: `W_core Convergence (${m.dashaStack.md}/${m.dashaStack.ad})`,
        wCoreBand: m.exactContacts.length >= 2 ? 'High' : 'Moderate',
        startPct: m.positionPct,
        endPct: moments[i + 1].positionPct,
        activeMechanisms: m.exactContacts,
        domainIds: Object.values(m.domainSnapshots)
          .filter((d) => d.state === 'Core Activated' || d.state === 'Contested')
          .map((d) => d.domainId)
          .slice(0, 3),
      });
    }
  }

  const nowMs = Date.now();
  const todayMarkerPct =
    nowMs >= rangeStartMs && nowMs <= rangeEndMs
      ? Number((((nowMs - rangeStartMs) / Math.max(1, rangeEndMs - rangeStartMs)) * 100).toFixed(2))
      : null;

  const meta = buildSnapshotMeta({
    resolution,
    natalLagnaSign: VEDIC_SIGNS[natalGeo.lagnaSignIndex] ?? null,
    natalMoonSign: VEDIC_SIGNS[natalGeo.moonSignIndex] ?? null,
    provenance: dailyTransits.planets ? 'daily_transits' : 'local_astronomical_ephemeris',
    dataOriginLabel: `Deterministic K09 + T01–T05 (${horizon})`,
  });

  return {
    meta,
    location,
    dataset: {
      horizon,
      title,
      subtitle,
      dataOriginLabel: meta.epistemicMeta.dataOriginLabel,
      isPreviewSimulation: false,
      rangeStartIso: horizonStartUtcIso,
      rangeEndIso: horizonEndUtcExclusiveIso,
      todayMarkerPct,
      axisTicks,
      dashaLanes,
      transitRibbons,
      domainTracks,
      catalysts: catalysts.slice(0, 14),
      convergenceBrackets: convergenceBrackets.slice(0, 8),
      moments,
      compositeAuthorized: false,
      canonicalEventProbability: null,
      empiricalStatus: 'not_validated',
    },
    timingMs: { wallMs: Date.now() - startWall },
  };
}

/**
 * Deep Window Inspection (`resolveT01ToT08Pipeline`) explicitly passing `domainId: K08DomainId`
 * and multi-instant ephemeris series so T06 convergence, T07 EPR/APR candidate windows &
 * blocked gates, and T08 adjudication are grounded to the user's selected life domain & lens.
 */
export async function inspectTimeTrackerWindow(params: {
  resolution: ProfileCoreResolutionResult;
  location: TimeTrackerLocationContext;
  targetDateIso: string;
  domainId?: string | null;
  intentLensId?: string | null;
}): Promise<TimeTrackerDeepInspectResponse> {
  const startWall = Date.now();
  const { resolution, location, targetDateIso } = params;
  if (!resolution.core || !resolution.rehydratedBundle || !resolution.profileMeta) {
    throw new Error(resolution.snapshotPendingMessage || 'Natal core unavailable.');
  }
  if (!resolution.rehydratedBundle.k01ToK07 || !resolution.rehydratedBundle.q07q08 || !resolution.rehydratedBundle.k08) {
    throw new Error('Incomplete rehydrated natal bundle.');
  }

  const normalizedLensId: IntentLensId = isValidIntentLensId(params.intentLensId)
    ? params.intentLensId
    : 'all';
  const lens = resolveIntentLens(normalizedLensId);
  const k08DomainId: K08KernelDomainId = resolveTargetK08DomainForLens(
    normalizedLensId,
    params.domainId
  );

  const targetUtcMs = localDateTimeToUtcMs(targetDateIso, '12:00:00', location.ianaTimezone);
  const targetUtcIso = new Date(targetUtcMs).toISOString();
  const dailyTransits = await resolveOptionalDailyTransits(targetDateIso);
  const birthInput = resolution.rehydratedBundle.k01ToK07.k01Repository.sourceChart.canonicalBirthInstant.input;

  const startMs = targetUtcMs - 14 * MS_PER_DAY;
  const endMs = targetUtcMs + 30 * MS_PER_DAY;
  const stub = buildMultiInstantEphemerisStub({
    startMs,
    endMs,
    sampleCount: 13,
    latitude: birthInput.latitude,
    longitude: birthInput.longitude,
    nodeConvention: birthInput.nodeConvention === 'true' ? 'true' : 'mean',
    cadence: 'daily',
    suppliedDailyPlanets: dailyTransits.planets,
    suppliedDateIso: dailyTransits.planets ? targetDateIso : null,
    suppliedProviderSource: dailyTransits.source,
  });

  const transitSnapshot = buildDeterministicTransitSnapshotForDate(targetDateIso, dailyTransits.planets);
  const k08k09 = evaluateDev07K08K09Pipeline({
    k01ToK07Bundle: resolution.rehydratedBundle.k01ToK07,
    q07q08Output: resolution.rehydratedBundle.q07q08,
    options: {
      referenceDateIso: targetDateIso,
      targetUtcIso,
      transitSnapshot,
      cachedK08Result: resolution.rehydratedBundle.k08,
      productionLean: true,
      laboratoryActive: false,
    },
  });

  const propositionRef = `timetracker:${normalizedLensId}:domain:${k08DomainId}`;
  const fullBundle = resolveT01ToT08Pipeline({
    k01ToK07: resolution.rehydratedBundle.k01ToK07,
    q07q08: resolution.rehydratedBundle.q07q08,
    k08: k08k09.k08Deliverability,
    k09: k08k09.k09TemporalIntelligence,
    referenceDateIso: targetDateIso,
    targetUtcIso,
    ianaTimezone: location.ianaTimezone,
    horizonStartUtcIso: new Date(startMs).toISOString(),
    horizonEndUtcExclusiveIso: new Date(endMs + MS_PER_DAY).toISOString(),
    ephemerisSeriesStub: stub,
    suppliedDailyPlanets: dailyTransits.planets,
    suppliedProviderSource: dailyTransits.source,
    domainId: k08DomainId as K08DomainId,
    propositionRef,
    practicalConstraints: {
      practicalReadiness: 'not_supplied',
      contextNote: lens.practicalGuardrails.note,
    },
  });

  const t05Prof = fullBundle.t05.domainProfiles[k08DomainId as K08DomainId];
  const mccd = fullBundle.t06.multiClockDossierMCCD;
  const epr = fullBundle.t07.eventPropositionEPR;
  const apr = fullBundle.t07.actionPropositionAPR;
  const muhurta = fullBundle.t07.muhurtaAssessment;

  const natalGeo = getNatalLongitudesFromCore(resolution.core);
  const meta = buildSnapshotMeta({
    resolution,
    natalLagnaSign: VEDIC_SIGNS[natalGeo.lagnaSignIndex] ?? null,
    natalMoonSign: VEDIC_SIGNS[natalGeo.moonSignIndex] ?? null,
    provenance: dailyTransits.planets ? 'daily_transits' : 'local_astronomical_ephemeris',
    dataOriginLabel: `Full T01–T08 Inspection (${k08DomainId})`,
  });

  const entityRefs = Array.from(
    new Set([
      ...fullBundle.t07.candidateWindows.flatMap((w) => w.supportingMechanismRefs),
      ...t05Prof.temporalSupportArchitecture.activeSupportingPathwayRefs,
      ...t05Prof.temporalConstraintArchitecture.hardBlockedPrerequisiteRefs,
    ])
  ).slice(0, 12);

  return {
    meta,
    targetDateIso,
    domainId: k08DomainId,
    intentLensId: normalizedLensId,
    propositionRef,
    practicalGuardrail: {
      urgentActionTakesPrecedence: lens.practicalGuardrails.urgent_action_takes_precedence,
      applied: muhurta.practicalSafetyOverrideApplied,
      note: lens.practicalGuardrails.note,
    },
    t05Domain: {
      natalBaselineStatus: t05Prof.natalDomainBaselineStatus,
      salienceBand: t05Prof.emphasisProfile.salienceBand,
      activationDensityClass: t05Prof.intensityProfile.activationDensityClass,
      trajectoryDirectionTag: t05Prof.momentumProfile.trajectoryDirectionTag,
      resilienceClass: t05Prof.resilienceProfile.resilienceClass,
      supportSummary: t05Prof.temporalSupportArchitecture.summary,
      constraintSummary: t05Prof.temporalConstraintArchitecture.summary,
      residualConstraints: t05Prof.temporalConstraintArchitecture.residualConstraintsPreserved.slice(0, 6),
      blockedPrerequisites: t05Prof.temporalConstraintArchitecture.hardBlockedPrerequisiteRefs.slice(0, 6),
      alternativeRoutes: t05Prof.temporalSupportArchitecture.activeAlternativeBackupRefs.slice(0, 6),
    },
    t06Convergence: {
      verdict: mccd.verdict,
      independentConfirmationAchieved: mccd.independentConfirmationAchieved,
      inflatedSharedLineageDetected: mccd.inflatedSharedLineageDetected,
      rawSupportingMethodCount: mccd.rawSupportingMethodCount,
      uniqueSupportingClockCount: mccd.uniqueSupportingClockCount,
      uniqueSupportingLineageCount: mccd.uniqueSupportingLineageCount,
      supportingWCoreInterval: mccd.supportingWCoreTimeInterval,
      supportingWEnvelopeSpan: mccd.supportingWEnvelopeSpan,
      lomoSummary: mccd.lomoSummary,
      locoSummary: mccd.locoSummary,
      contradictionsCount: mccd.contradictionCount,
      divergences: fullBundle.t06.divergences.slice(0, 6).map((d) => ({
        familyCode: d.familyCode,
        description: d.description,
        mandatoryExclusionBlocksConsensus: d.mandatoryExclusionBlocksConsensus,
      })),
    },
    t07Windows: {
      eprLadderLevel: epr.ladderLevel,
      eprMandatoryGatesCleared: epr.mandatoryPrerequisitesSatisfied,
      eprValidWindowsCount: epr.validCandidateWindowsCount,
      eprBlockedCount: epr.blockedPathwaysCount,
      aprActionMode: apr.actionMode,
      aprAstrologicalReadiness: apr.astrologicalReadinessTag,
      aprRecommendedFocus: apr.recommendedFocus,
      nonDeterminismNote: apr.nonDeterminismNote,
      muhurtaStatus: muhurta.status,
      muhurtaDisclosure: muhurta.ephemerisPrecisionDisclosure,
      practicalSafetyOverrideApplied: muhurta.practicalSafetyOverrideApplied,
      practicalConstraintPrecedenceNote: muhurta.practicalConstraintPrecedenceNote,
      candidateWindows: fullBundle.t07.candidateWindows.slice(0, 6).map((w) => ({
        windowId: w.windowId,
        windowKind: w.windowKind,
        pathwayLabel: w.pathwayLabel,
        startUtcIso: w.startUtcIso,
        endUtcExclusiveIso: w.endUtcExclusiveIso,
        durationDays: w.durationDays,
        qualificationStatus: w.qualificationStatus,
        activationLadder: w.activationLadder,
        supportingMechanismRefs: w.supportingMechanismRefs.slice(0, 4),
        residualConstraintRefs: w.residualConstraintRefs.slice(0, 4),
      })),
      blockedPathways: fullBundle.t07.blockedPathways.slice(0, 4).map((b) => ({
        pathwayLabel: b.pathwayLabel,
        blockingReason: b.blockingReason,
        missingOrFailedMandatoryRefs: b.missingOrFailedMandatoryRefs.slice(0, 4),
        note: b.note,
      })),
    },
    t08Adjudication: {
      conclusionClass: fullBundle.t08.conclusionClass,
      precisionCeiling: fullBundle.t08.precisionCeiling,
      nonPredictiveDisclosure: fullBundle.provenance.nonPredictiveNote,
      limitations: fullBundle.t08.epistemicNotices.slice(0, 6),
      entityRefs,
    },
    timingMs: { wallMs: Date.now() - startWall },
  };
}
