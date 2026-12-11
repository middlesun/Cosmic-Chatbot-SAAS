import {
  buildApiPayload,
  fetchChartFromApi,
  geocodeBirthLocation,
  resolveHistoricalTimezoneOffset,
  type BirthLocationResolved,
} from './astrologyApi';
import { getAstrologyProviderCatalogEntry } from './astrologyProviders/registry';
import { getBirthChartConversionConfig } from './platformSettings';
import {
  computeAscendantMaturity,
  computeAshtakavarga,
  computeBhavaChalitShifts,
  computeDeterministicSiderealNatalPlanets,
  computeDispositorChain,
  computeDivisionalCharts,
  computeExtendedJaimini,
  computeJaiminiKarakas,
  computeKPPlacidusCusps,
  computeKPRulingPlanets,
  computeKPSignificators,
  computeLalKitab,
  computeMajorYogas,
  computePanchangAndAvakhada,
  computePlanetaryConditions,
  computePlanetaryHealthIndex,
  computeScoredYogaRegistry,
  computeShadbala,
  computeSpecialVedicPoints,
  computeStructuralFlagsAndDoshas,
  computeVimshottariTimeline,
  computeWesternChart,
  computeWesternTimingSnapshot,
  SIGNS,
  type DashaNode,
  type KPCusp,
  type KPRulingPlanets,
  type KPSignificatorRow,
  type LalKitabData,
  type PanchangAvakhada,
  type PlanetaryConditionRow,
  type PlanetaryHealthRow,
  type PlanetPosition,
  type ScoredYogaItem,
  type ShadbalaReport,
  type SpecialVedicPointsReport,
  type StructuralFlagsReport,
  type VedicYogaItem,
  type WesternChartData,
  type WesternPlanetPosition,
} from './jyotishMath';
import {
  enrichCompiledChart,
  formatChartForLLM,
  formatWesternTimingForLLM,
  type ChartLocationMeta,
  type CompiledChartData,
} from './chartEnrichment';

export {
  enrichCompiledChart,
  formatChartForLLM,
  formatWesternTimingForLLM,
  type ChartLocationMeta,
  type CompiledChartData,
};

export interface CompileProfileInput {
  name: string;
  birthDate: string; // YYYY-MM-DD
  birthTime: string; // HH:MM or HH:MM:SS
  birthCity: string;
  birthState?: string | null;
  birthCountry: string;
  latitude?: number | null;
  longitude?: number | null;
  timezoneOffset?: number | null;
}

export async function compileBirthChart(input: CompileProfileInput): Promise<{
  location: BirthLocationResolved;
  chartJson: CompiledChartData;
  chartTextContext: string;
}> {
  let location: BirthLocationResolved;

  if (
    typeof input.latitude === 'number' &&
    typeof input.longitude === 'number'
  ) {
    const resolvedTz = await resolveHistoricalTimezoneOffset(
      input.latitude,
      input.longitude,
      input.birthDate,
      input.birthTime,
      typeof input.timezoneOffset === 'number' ? input.timezoneOffset : 0
    );
    location = {
      latitude: input.latitude,
      longitude: input.longitude,
      timezoneOffset: resolvedTz,
      locationLabel: [input.birthCity, input.birthState, input.birthCountry].filter(Boolean).join(', '),
    };
  } else {
    location = await geocodeBirthLocation(
      input.birthCity,
      input.birthState,
      input.birthCountry,
      input.birthDate,
      input.birthTime
    );
  }

  const conversionConfig = await getBirthChartConversionConfig();

  const payload = buildApiPayload(
    input.birthDate,
    input.birthTime,
    location.latitude,
    location.longitude,
    location.timezoneOffset,
    { observationPoint: conversionConfig.observation_point }
  );

  const apiData = await fetchChartFromApi(payload, {
    fetchApiShadBala: conversionConfig.fetch_api_shadbala,
    fetchApiWesternPlanets: conversionConfig.fetch_api_western_planets,
    westernHouseSystem: conversionConfig.western_house_system,
  });
  const planets = apiData.planets;
  const providerMeta = getAstrologyProviderCatalogEntry(conversionConfig.astrology_provider);

  const chartJson = assembleCompiledChartData({
    input,
    location,
    planets,
    astrologyProvider: conversionConfig.astrology_provider,
    astrologyProviderLabel: providerMeta.label,
    apiShadBala: apiData.apiShadBala ?? null,
    apiWesternPlanets: apiData.apiWesternPlanets,
  });

  const chartTextContext = formatChartForLLM(chartJson, 'vedic');

  return {
    location,
    chartJson,
    chartTextContext,
  };
}

function assembleCompiledChartData(params: {
  input: CompileProfileInput;
  location: BirthLocationResolved;
  planets: PlanetPosition[];
  astrologyProvider: string;
  astrologyProviderLabel: string;
  apiShadBala?: unknown;
  apiWesternPlanets?: Array<{ name: string; longitude: number; isRetrograde?: boolean }> | null;
}): CompiledChartData {
  const { input, location, planets } = params;
  const asc = planets.find((p) => p.name === 'Ascendant');
  const moon = planets.find((p) => p.name === 'Moon');
  const safeBirthTime = (input.birthTime || '').trim() || '12:00:00';

  const vargas = computeDivisionalCharts(planets);
  const kpCusps = computeKPPlacidusCusps(
    input.birthDate,
    safeBirthTime,
    location.timezoneOffset,
    location.latitude,
    location.longitude,
    asc?.longitude
  );
  const kpSignificators = computeKPSignificators(planets, kpCusps);
  const kpRulingPlanets = computeKPRulingPlanets(planets, input.birthDate);
  const jaiminiBase = computeJaiminiKarakas(planets);
  const jaiminiExt = computeExtendedJaimini(planets, input.birthDate);
  const ashtakavarga = computeAshtakavarga(planets);
  const vimshottari = computeVimshottariTimeline(
    moon ? moon.longitude : 0,
    input.birthDate,
    safeBirthTime,
    location.timezoneOffset
  );
  const shadbala = computeShadbala(planets, input.birthDate, safeBirthTime);
  const panchang = computePanchangAndAvakhada(planets, input.birthDate);
  const conditions = computePlanetaryConditions(planets, vargas);
  const yogas = computeMajorYogas(planets);
  const lalKitab = computeLalKitab(planets, input.birthDate);
  const western = computeWesternChart({
    siderealPlanets: planets,
    kpCusps,
    birthDateISO: input.birthDate,
    birthTimeStr: safeBirthTime,
    timezoneOffsetHours: location.timezoneOffset,
    apiWesternPlanets: params.apiWesternPlanets ?? undefined,
  });

  const specialPoints = computeSpecialVedicPoints(planets, vargas);
  const bhavaChalit = computeBhavaChalitShifts(planets, kpCusps);
  const ascendantMaturity = computeAscendantMaturity(planets, vargas);
  const structuralFlags = computeStructuralFlagsAndDoshas(planets, vargas, conditions, ashtakavarga);
  const planetaryHealth = computePlanetaryHealthIndex({
    planets,
    vargas,
    shadbala,
    conditions,
    structuralFlags,
    bhavaChalit,
  });
  const scoredYogas = computeScoredYogaRegistry({
    planets,
    vargas,
    conditions,
    planetaryHealth,
    structuralFlags,
  });
  const dispositorChain = computeDispositorChain(planets);

  return {
    meta: {
      name: input.name,
      birthDate: input.birthDate,
      birthTime: safeBirthTime,
      location,
      ayanamsha: 'Lahiri (Chitrapaksha) + KP Placidus',
      generatedAt: new Date().toISOString(),
      astrologyProvider: params.astrologyProvider,
      astrologyProviderLabel: params.astrologyProviderLabel,
    },
    planets,
    vargas,
    kp: {
      cusps: kpCusps,
      significators: kpSignificators,
      rulingPlanets: kpRulingPlanets,
    },
    jaimini: {
      ...jaiminiBase,
      ...jaiminiExt,
    },
    ashtakavarga,
    vimshottari,
    shadbala,
    panchang,
    conditions,
    yogas,
    lalKitab,
    western,
    shadBalaSummary: params.apiShadBala ?? null,
    specialPoints,
    bhavaChalit,
    ascendantMaturity,
    planetaryHealth,
    scoredYogas,
    structuralFlags,
    dispositorChain,
  };
}

export function hasMinimalBirthCoordinates(input: {
  birthDate?: string | null;
  latitude?: number | null;
  longitude?: number | null;
}): boolean {
  const bd = String(input.birthDate || '').trim();
  if (!/^\d{4}-\d{2}-\d{2}$/.test(bd)) return false;
  return Number.isFinite(Number(input.latitude)) && Number.isFinite(Number(input.longitude)) && input.latitude !== null && input.longitude !== null;
}

/**
 * Pure local deterministic chart fallback when saved `chart_json` is null and
 * live external ephemeris API is unconfigured or unavailable, provided coordinates exist.
 * Marks explicit provenance (`local_deterministic_fallback`) without touching the database.
 */
export function compileBirthChartLocalDeterministicFallback(
  input: CompileProfileInput & { mode?: 'vedic' | 'western' }
): {
  location: BirthLocationResolved;
  chartJson: CompiledChartData;
  chartTextContext: string;
} {
  const lat = Number(input.latitude);
  const lon = Number(input.longitude);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(String(input.birthDate || '').trim())) {
    throw new Error('Cannot compile local deterministic fallback chart without valid YYYY-MM-DD birthDate.');
  }
  if (!Number.isFinite(lat) || !Number.isFinite(lon) || input.latitude === null || input.longitude === null) {
    throw new Error('Cannot compile local deterministic fallback chart without finite birth coordinates.');
  }
  const tzOffset =
    typeof input.timezoneOffset === 'number' && Number.isFinite(input.timezoneOffset)
      ? input.timezoneOffset
      : Math.round((lon / 15) * 2) / 2;
  const safeBirthTime = (input.birthTime || '').trim() || '12:00:00';

  const location: BirthLocationResolved = {
    latitude: lat,
    longitude: lon,
    timezoneOffset: tzOffset,
    locationLabel: [input.birthCity, input.birthState, input.birthCountry].filter(Boolean).join(', ') || 'Coordinates Supplied',
  };

  const planets = computeDeterministicSiderealNatalPlanets({
    birthDateISO: input.birthDate,
    birthTimeStr: safeBirthTime,
    timezoneOffsetHours: tzOffset,
    latitude: lat,
    longitude: lon,
  });

  const chartJson = assembleCompiledChartData({
    input: { ...input, birthTime: safeBirthTime },
    location,
    planets,
    astrologyProvider: 'local_deterministic_fallback',
    astrologyProviderLabel: 'Local Deterministic Ephemeris Fallback',
  });

  const chartTextContext = formatChartForLLM(chartJson, input.mode ?? 'vedic');

  return {
    location,
    chartJson,
    chartTextContext,
  };
}
