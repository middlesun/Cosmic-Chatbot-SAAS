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
  assembleCompiledChartData,
  compileBirthChartLocalDeterministicFallback,
  enrichCompiledChart,
  formatChartForLLM,
  formatWesternTimingForLLM,
  hasMinimalBirthCoordinates,
  type ChartLocationMeta,
  type CompiledChartData,
  type CompileProfileInput,
} from './chartCompilerDeterministic';

export {
  compileBirthChartLocalDeterministicFallback,
  enrichCompiledChart,
  formatChartForLLM,
  formatWesternTimingForLLM,
  hasMinimalBirthCoordinates,
  type ChartLocationMeta,
  type CompiledChartData,
  type CompileProfileInput,
};

type CompileBirthChartFn = (input: CompileProfileInput) => Promise<{
  location: BirthLocationResolved;
  chartJson: CompiledChartData;
  chartTextContext: string;
}>;

let testCompilerOverride: CompileBirthChartFn | null = null;

export function setBirthChartCompilerForTest(fn: CompileBirthChartFn | null): void {
  testCompilerOverride = fn;
}

export async function compileBirthChart(input: CompileProfileInput): Promise<{
  location: BirthLocationResolved;
  chartJson: CompiledChartData;
  chartTextContext: string;
}> {
  if (testCompilerOverride) {
    return testCompilerOverride(input);
  }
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
