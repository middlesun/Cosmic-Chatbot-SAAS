/**
 * Chart Intelligence (DEV08-B) — Non-Destructive Saved-Profile-to-V2 Bridge
 *
 * Adapts a saved `profiles` row (`chart_json: CompiledChartData`) into a read-only
 * `CompiledV2FoundationalChartResult` + `CanonicalStrength` bundle WITHOUT ever mutating
 * or overwriting `profiles.chart_json`, and WITHOUT coercing legacy approximations into
 * canonical Shadbala/Bhavabala.
 *
 * Pure TypeScript / Web-standard module (zero Node built-ins; Cloudflare Workers safe).
 */

import type { CompiledChartData } from '../chartCompiler';
import { getNakshatraAndSubs, normalizeDeg, SIGNS } from '../jyotishMath';
import { resolveCanonicalBirthInstant } from '../v2Engine/birthInstant';
import { compileV2FoundationalChart } from '../v2Engine/compiler';
import type {
  CanonicalBirthInstant,
  CompiledV2FoundationalChartResult,
  LayerARawProviderRecord,
  SanitizedProviderCallRecord,
} from '../v2Engine/types';
import type { BridgeProvenanceReport, BridgeStatus } from './types';

export interface SavedProfileBridgeInput {
  id: string;
  name: string;
  short_name?: string | null;
  is_default?: boolean | null;
  birth_date: string;
  birth_time: string;
  birth_city: string;
  birth_state?: string | null;
  birth_country: string;
  latitude: number | string | null;
  longitude: number | string | null;
  timezone_offset: number | string | null;
  is_activated?: boolean | null;
  updated_at?: string | null;
  chart_json?: CompiledChartData | Record<string, unknown> | null;
}

export interface ProfileBridgeResult {
  instant: CanonicalBirthInstant | null;
  compiledFoundationalChart: CompiledV2FoundationalChartResult | null;
  bridgeReport: BridgeProvenanceReport;
}

function asObj(val: unknown): Record<string, unknown> | null {
  return val && typeof val === 'object' && !Array.isArray(val)
    ? (val as Record<string, unknown>)
    : null;
}

function normalizeBirthTimeHms(raw: string): string {
  const trimmed = String(raw || '').trim();
  const match = trimmed.match(/^(\d{1,2}):(\d{2})(?::(\d{2}))?/);
  if (!match) return '12:00:00';
  const hh = String(Math.min(23, Math.max(0, Number(match[1])))).padStart(2, '0');
  const mm = String(Math.min(59, Math.max(0, Number(match[2])))).padStart(2, '0');
  const ss = String(Math.min(59, Math.max(0, Number(match[3] || '0')))).padStart(2, '0');
  return `${hh}:${mm}:${ss}`;
}

function inferDeterministicIanaTimezone(
  lat: number,
  lng: number,
  country?: string | null
): string | null {
  const c = String(country || '').trim();
  if (/\bindia\b/i.test(c) && lat >= 6 && lat <= 38 && lng >= 68 && lng <= 98) {
    return 'Asia/Kolkata';
  }
  return null;
}

function extractNodeConvention(chartJson: CompiledChartData | null): {
  convention: 'mean' | 'true';
  explicit: boolean;
} {
  const meta = asObj(chartJson?.meta);
  const rawProvider = String(meta?.astrologyProvider || '').toLowerCase();
  const rawNode = String((meta as Record<string, unknown> | null)?.nodeConvention || '').toLowerCase();
  if (rawNode === 'true') return { convention: 'true', explicit: true };
  if (rawNode === 'mean') return { convention: 'mean', explicit: true };
  if (rawProvider.includes('freeastro')) return { convention: 'mean', explicit: false };
  return { convention: 'mean', explicit: false };
}

function buildSynthesizedVedicCalculateCall(
  chartJson: CompiledChartData,
  instant: CanonicalBirthInstant,
  nodeConvention: 'mean' | 'true'
): SanitizedProviderCallRecord {
  const rawPlanets = Array.isArray(chartJson.planets) ? chartJson.planets : [];
  const ascPlanet = rawPlanets.find((p) => p.name === 'Ascendant');
  const nonAscPlanets = rawPlanets.filter((p) => p.name !== 'Ascendant');

  const ascLon = ascPlanet ? normalizeDeg(Number(ascPlanet.longitude)) : 0;
  const ascSignIdx =
    ascPlanet && typeof ascPlanet.signIndex === 'number'
      ? ascPlanet.signIndex
      : Math.floor(ascLon / 30) % 12;
  const ascSign = ascPlanet?.sign || SIGNS[ascSignIdx] || 'Aries';
  const ascNak = getNakshatraAndSubs(ascLon);

  const ascendantObj = {
    name: 'Ascendant',
    sign: ascSign,
    sign_index: ascSignIdx,
    degree: Number((ascLon % 30).toFixed(6)),
    absolute_degree: Number(ascLon.toFixed(6)),
    longitude: Number(ascLon.toFixed(6)),
    nakshatra: ascPlanet?.nakshatra || ascNak.nakshatra,
    nakshatra_lord: ascPlanet?.nakshatraLord || ascNak.nakshatraLord,
    pada: ascPlanet?.pada || ascNak.pada,
  };

  const mappedPlanets = nonAscPlanets.map((p) => {
    const lon = normalizeDeg(Number(p.longitude));
    const signIndex =
      typeof p.signIndex === 'number' && p.signIndex >= 0 && p.signIndex < 12
        ? p.signIndex
        : Math.floor(lon / 30) % 12;
    const sign = p.sign || SIGNS[signIndex] || 'Aries';
    const nak = getNakshatraAndSubs(lon);
    return {
      name: p.name,
      planet: p.name,
      sign,
      sign_index: signIndex,
      degree: Number((lon % 30).toFixed(6)),
      absolute_degree: Number(lon.toFixed(6)),
      longitude: Number(lon.toFixed(6)),
      house:
        typeof p.house === 'number' && p.house >= 1 && p.house <= 12
          ? p.house
          : ((signIndex - ascSignIdx + 12) % 12) + 1,
      is_retrograde: Boolean(p.isRetrograde),
      retrograde: Boolean(p.isRetrograde),
      nakshatra: p.nakshatra || nak.nakshatra,
      nakshatra_lord: p.nakshatraLord || nak.nakshatraLord,
      pada: p.pada || nak.pada,
      dignity: p.dignity || undefined,
    };
  });

  const wholeSignHouses = Array.from({ length: 12 }, (_, idx) => {
    const sIdx = (ascSignIdx + idx) % 12;
    return {
      house: idx + 1,
      sign: SIGNS[sIdx],
      sign_index: sIdx,
      degree: sIdx * 30,
    };
  });

  const vargasMapped: Record<string, Record<string, unknown>> = {};
  if (chartJson.vargas && typeof chartJson.vargas === 'object') {
    for (const [divKey, divVal] of Object.entries(chartJson.vargas)) {
      if (!divVal || typeof divVal !== 'object') continue;
      const divAscIdx =
        typeof divVal.ascendantSignIndex === 'number' &&
        divVal.ascendantSignIndex >= 0 &&
        divVal.ascendantSignIndex < 12
          ? divVal.ascendantSignIndex
          : ascSignIdx;
      const placements = Array.isArray(divVal.placements) ? divVal.placements : [];
      vargasMapped[divKey] = {
        ascendantSignIndex: divAscIdx,
        ascendant: { sign: SIGNS[divAscIdx] || ascSign, sign_index: divAscIdx },
        planets: placements.map((pl) => ({
          name: pl.name,
          sign: pl.sign || SIGNS[pl.signIndex] || 'Aries',
          signIndex: pl.signIndex,
          house: pl.house,
        })),
      };
    }
  }

  const ashtakavargaObj =
    chartJson.ashtakavarga &&
    Array.isArray(chartJson.ashtakavarga.sarva) &&
    chartJson.ashtakavarga.sarva.length === 12
      ? {
          sarvashtakavarga: chartJson.ashtakavarga.sarva,
          bhinnashtakavarga: chartJson.ashtakavarga.bhinna || {},
          prastharashtakavarga: {},
          total_points:
            chartJson.ashtakavarga.totalBindus ||
            chartJson.ashtakavarga.sarva.reduce((a, b) => a + Number(b || 0), 0),
        }
      : null;

  const computeDurationYears = (startDate: string, endDate: string): number => {
    const startMs = Date.parse(startDate);
    const endMs = Date.parse(endDate);
    if (!Number.isFinite(startMs) || !Number.isFinite(endMs)) return 0;
    return Number(((endMs - startMs) / (365.24219 * 86_400_000)).toFixed(4));
  };

  const vimTimeline = Array.isArray(chartJson.vimshottari?.timeline)
    ? chartJson.vimshottari.timeline
    : [];
  const vimMapped = vimTimeline.length
    ? {
        mahadashas: vimTimeline.map((node) => ({
          lord: node.lord,
          planet: node.lord,
          start: node.startDate,
          end: node.endDate,
          start_date: node.startDate,
          end_date: node.endDate,
          duration_years: computeDurationYears(node.startDate, node.endDate),
          sub_periods: Array.isArray(node.children)
            ? node.children.map((ad) => ({
                lord: ad.lord,
                start_date: ad.startDate,
                end_date: ad.endDate,
                sub_periods: Array.isArray(ad.children)
                  ? ad.children.map((pd) => ({
                      lord: pd.lord,
                      start_date: pd.startDate,
                      end_date: pd.endDate,
                    }))
                  : [],
              }))
            : [],
        })),
        current_dasha: chartJson.vimshottari.currentStack
          ? {
              mahadasha: chartJson.vimshottari.currentStack.mahadasha,
              antardasha: chartJson.vimshottari.currentStack.antardasha,
              pratyantardasha: chartJson.vimshottari.currentStack.pratyantardasha,
              md_end: chartJson.vimshottari.currentStack.mdEnd,
              ad_end: chartJson.vimshottari.currentStack.adEnd,
              pd_end: chartJson.vimshottari.currentStack.pdEnd,
            }
          : null,
      }
    : null;

  const yogaItems = Array.isArray(chartJson.yogas)
    ? chartJson.yogas.map((y) => {
        const rawYoga = y as unknown as Record<string, unknown>;
        return {
          name: y.name,
          category: y.category,
          present: true,
          is_present: true,
          description:
            typeof rawYoga.description === 'string'
              ? rawYoga.description
              : typeof rawYoga.effect === 'string'
              ? rawYoga.effect
              : typeof rawYoga.condition === 'string'
              ? rawYoga.condition
              : '',
          planets: y.planets,
          contributingPlanets: y.planets,
        };
      })
    : [];

  // CRITICAL: Do NOT map legacy `chartJson.shadbala` (from jyotishMath.computeShadbala approximation).
  // Leaving `shadbala` omitted ensures V2 Canonical Strength Engine computes canonical Shadbala & Bhavabala
  // locally from verified planetary coordinates and birth instant, preserving full provenance.
  const rawResponse: Record<string, unknown> = {
    ayanamsha: 'lahiri',
    ayanamsha_value: instant.astronomy.lahiriAyanamsaApproxDeg,
    timezone_used: instant.timezone.ianaTimezone || `UTC${instant.timezone.historicalUtcOffsetHours}`,
    chart: {
      ascendant: ascendantObj,
      planets: mappedPlanets,
      houses: wholeSignHouses,
      metadata: {
        house_system: 'whole_sign',
        node_type: nodeConvention,
        ruleset_version: 'saved_profile_bridge.1.0',
      },
    },
    ...(Object.keys(vargasMapped).length > 0 ? { vargas: { vargas: vargasMapped } } : {}),
    ...(ashtakavargaObj ? { ashtakavarga: ashtakavargaObj } : {}),
    ...(vimMapped ? { vimshottari_dasha: vimMapped } : {}),
    ...(chartJson.panchang ? { panchang: chartJson.panchang } : {}),
    ...(yogaItems.length > 0 ? { yogas: { yogas: yogaItems } } : {}),
    metadata: {
      bridged_from_saved_profile: true,
      source_provider: chartJson.meta?.astrologyProvider || 'saved_profile_chart_json',
      node_type: nodeConvention,
    },
  };

  return {
    id: 'vedic_calculate',
    endpoint: 'bridge://saved_profile/vedic_calculate',
    method: 'POST',
    timestampUtc: chartJson.meta?.generatedAt || new Date().toISOString(),
    sanitizedRequest: {
      ayanamsa: 'lahiri',
      node_type: nodeConvention,
      bridgedFromProfile: true,
    },
    httpStatus: 200,
    ok: true,
    attempts: 1,
    rateWaitMs: 0,
    coordinationMode: 'isolate_memory_only',
    latencyMs: 0,
    payloadBytes: 0,
    quotaAndMetaHeaders: {},
    acquisitionClassification: 'successfully_acquired',
    rawResponse,
  };
}

function buildSynthesizedKpCall(
  chartJson: CompiledChartData,
  instant: CanonicalBirthInstant,
  nodeConvention: 'mean' | 'true'
): SanitizedProviderCallRecord | null {
  const cusps = Array.isArray(chartJson.kp?.cusps) ? chartJson.kp.cusps : [];
  if (cusps.length !== 12) return null;

  const rawPlanets = Array.isArray(chartJson.planets) ? chartJson.planets : [];
  const ascPlanet = rawPlanets.find((p) => p.name === 'Ascendant');
  const mappedCusps = cusps.map((c) => ({
    house: c.house,
    longitude: c.longitude,
    degree: c.longitude,
    sign: c.sign,
    sign_lord: c.signLord,
    star_lord: c.starLord,
    sub_lord: c.subLord,
  }));

  const mappedPlanets = rawPlanets
    .filter((p) => p.name !== 'Ascendant')
    .map((p) => ({
      name: p.name,
      longitude: p.longitude,
      degree: p.longitude,
      sign: p.sign,
      nakshatra: p.nakshatra,
      star_lord: p.nakshatraLord,
      sub_lord: p.subLord,
      sub_sub_lord: p.subSubLord,
    }));

  const planetSignificators = Array.isArray(chartJson.kp?.significators)
    ? chartJson.kp.significators.map((s) => ({
        planet: s.planet,
        occupies_house: s.occupiesHouse,
        owns_houses: s.ownsHouses,
        star_lord: s.starLord,
        all_signified_houses: s.signifiesHouses,
      }))
    : [];

  return {
    id: 'vedic_kp',
    endpoint: 'bridge://saved_profile/vedic_kp',
    method: 'POST',
    timestampUtc: chartJson.meta?.generatedAt || new Date().toISOString(),
    sanitizedRequest: {
      ayanamsa: 'kp',
      house_system: 'placidus',
      bridgedFromProfile: true,
    },
    httpStatus: 200,
    ok: true,
    attempts: 1,
    rateWaitMs: 0,
    coordinationMode: 'isolate_memory_only',
    latencyMs: 0,
    payloadBytes: 0,
    quotaAndMetaHeaders: {},
    acquisitionClassification: 'successfully_acquired',
    rawResponse: {
      ayanamsha: {
        id: 'kp',
        name: 'Krishnamurti (KP)',
        value_degrees: instant.astronomy.kpAyanamsaApproxDeg,
      },
      ascendant: ascPlanet
        ? {
            longitude: ascPlanet.longitude,
            sign: ascPlanet.sign,
            star_lord: ascPlanet.nakshatraLord,
            sub_lord: ascPlanet.subLord,
          }
        : null,
      planets: mappedPlanets,
      cusps: mappedCusps,
      cuspal_sub_lord_table: mappedCusps,
      planet_significators: planetSignificators,
      ruling_planets: chartJson.kp?.rulingPlanets || null,
      metadata: {
        node_type: nodeConvention,
        bridged_from_saved_profile: true,
      },
    },
  };
}

/**
 * Non-destructively bridges a saved profile into a V2 Foundational Chart + Canonical Strength bundle.
 */
export function bridgeSavedProfileToV2Chart(
  profile: SavedProfileBridgeInput
): ProfileBridgeResult {
  const lat = Number(profile.latitude);
  const lng = Number(profile.longitude);
  const tzOffset = Number(profile.timezone_offset);
  const birthDate = String(profile.birth_date || '').trim();
  const birthTime = normalizeBirthTimeHms(String(profile.birth_time || ''));

  const missingInputs: string[] = [];
  if (!/^\d{4}-\d{2}-\d{2}$/.test(birthDate)) missingInputs.push('birth_date');
  if (!String(profile.birth_time || '').trim()) missingInputs.push('birth_time');
  if (!Number.isFinite(lat) || !Number.isFinite(lng)) missingInputs.push('coordinates');

  const chartObj = asObj(profile.chart_json) as unknown as CompiledChartData | null;
  const planets = Array.isArray(chartObj?.planets) ? chartObj.planets : [];
  const hasAscendant = planets.some(
    (p) => p.name === 'Ascendant' && Number.isFinite(Number(p.longitude))
  );
  const classicalAndNodesCount = planets.filter(
    (p) => p.name !== 'Ascendant' && Number.isFinite(Number(p.longitude))
  ).length;

  if (!chartObj) missingInputs.push('chart_json');
  if (!hasAscendant) missingInputs.push('ascendant_longitude');
  if (classicalAndNodesCount < 9) missingInputs.push('nine_graha_longitudes');

  if (missingInputs.length > 0 || !chartObj) {
    return {
      instant: null,
      compiledFoundationalChart: null,
      bridgeReport: {
        bridgeStatus: 'insufficient_inputs',
        provenanceSource: chartObj?.meta?.astrologyProviderLabel || chartObj?.meta?.astrologyProvider || 'none',
        upgradedStrengthLocally: false,
        canonicalStrengthStatus: 'blocked_missing_inputs',
        nodeConvention: 'unspecified',
        ayanamsa: chartObj?.meta?.ayanamsha || 'Lahiri',
        houseFrameSupport: {
          wholeSign: false,
          sripati: false,
          placidusKp: false,
        },
        missingInputs,
        caveats: [
          'Saved profile lacks the foundational chart coordinates required for deterministic analytical evaluation. Activate or refresh the birth chart to populate coordinates.',
        ],
        datasetReadiness: {
          minimumChartReady: false,
          comprehensiveFoundationalReady: false,
          completenessRatio: 0,
        },
      },
    };
  }

  const resolvedIana = inferDeterministicIanaTimezone(lat, lng, profile.birth_country);
  const { convention: nodeConvention, explicit: nodeExplicit } = extractNodeConvention(chartObj);

  const instant = resolveCanonicalBirthInstant({
    profileId: profile.id,
    name: profile.name || 'Saved Profile',
    birthDate,
    birthTime,
    latitude: lat,
    longitude: lng,
    city: profile.birth_city || '',
    state: profile.birth_state || null,
    country: profile.birth_country || '',
    ianaTimezone: resolvedIana,
    explicitHistoricalUtcOffsetHours: Number.isFinite(tzOffset) ? tzOffset : null,
    birthTimePrecision: 'exact',
    nodeConvention,
  });

  const calcCall = buildSynthesizedVedicCalculateCall(chartObj, instant, nodeConvention);
  const kpCall = buildSynthesizedKpCall(chartObj, instant, nodeConvention);

  const calls: Record<string, SanitizedProviderCallRecord> = {
    vedic_calculate: calcCall,
    ...(kpCall ? { vedic_kp: kpCall } : {}),
  };

  const layerA: LayerARawProviderRecord = {
    schemaVersion: 'v2.raw.1.0',
    capturedAtUtc: chartObj.meta?.generatedAt || new Date().toISOString(),
    providerId: 'freeastroapi',
    providerLabel:
      chartObj.meta?.astrologyProviderLabel ||
      chartObj.meta?.astrologyProvider ||
      'Saved Profile Chart Bridge',
    providerBaseUrl: 'bridge://saved_profile',
    inputFingerprint: instant.inputFingerprint,
    canonicalUtcIso: instant.utc.iso,
    canonicalJulianDayUt: instant.utc.julianDayUt,
    acquisitionStatus: kpCall ? 'complete' : 'partial',
    missingDatasets: kpCall ? [] : ['kp_placidus'],
    validationFailures: [],
    calls,
    quotaAndPerformanceSummary: {
      plannedRequestsCount: 0,
      totalCalls: Object.keys(calls).length,
      actualHttpRequestsSent: 0,
      retryCount: 0,
      totalRateWaitMs: 0,
      successfulCalls: Object.keys(calls).length,
      failedCalls: 0,
      totalLatencyMs: 0,
      totalPayloadBytes: 0,
      coordinationModesObserved: ['isolate_memory_only'],
      quotaHeadersObserved: {
        status: 'not_provided_by_provider',
        observedHeadersByEndpoint: {},
        remainingQuotaObserved: null,
        rateLimitObserved: null,
        note: 'Bridged locally from saved profile',
      },
    },
  };

  // Run the full V2 foundational compiler (automatically computes local Ashtakavarga,
  // Panchadha Maitri, Vimshopaka, Sripati fallback, and Local V2 Canonical Strength Engine)
  const compiledFoundationalChart = compileV2FoundationalChart({
    instant,
    primaryLayerA: layerA,
    options: {
      includeLocalModules: true,
      preferLocalAshtakavarga: true,
      fallbackToLocalSripatiBhavaChalit: true,
    },
  });

  const manifest = compiledFoundationalChart.manifest;
  const canonicalStrength = compiledFoundationalChart.layerBMaster.canonicalStrength;
  const selectionPolicy = canonicalStrength?.selectionPolicy;
  const datasetSummaries = selectionPolicy?.datasetSummaries
    ? Object.values(selectionPolicy.datasetSummaries)
    : [];
  const hasProvisionalStrength = datasetSummaries.some(
    (d) => (d.provisionalCount ?? 0) > 0 || (d.unavailableOrBlockedCount ?? 0) > 0
  );
  const policyCaveats = datasetSummaries.flatMap((d) => d.caveats ?? []);
  const hasBlockedStrength =
    !canonicalStrength ||
    !compiledFoundationalChart.layerBMaster.canonicalStrength?.normalized_canonical;

  const caveats: string[] = [];
  if (!nodeExplicit) {
    caveats.push(
      'Node convention was not explicitly tagged on the saved profile chart; bridged under default Mean Node convention (OAR-10).'
    );
  }
  if (!kpCall) {
    caveats.push('KP Placidus cusps were absent in saved profile chart_json; KP frame marked unavailable.');
  }
  if (policyCaveats.length > 0) {
    caveats.push(...Array.from(new Set(policyCaveats)).slice(0, 4));
  }
  caveats.push(
    'Shadbala & Bhavabala computed deterministically via the Local V2 Canonical Strength Engine from verified saved planetary longitudes (legacy approximate Shadbala excluded).'
  );

  const bridgeStatus: BridgeStatus =
    manifest.minimumChartReadiness.ready && !hasBlockedStrength && kpCall
      ? 'full_canonical'
      : 'partial_bridged';

  const canonicalStrengthStatus: BridgeProvenanceReport['canonicalStrengthStatus'] =
    hasBlockedStrength
      ? 'blocked_missing_inputs'
      : hasProvisionalStrength
      ? 'provisional_local'
      : 'verified_local';

  return {
    instant,
    compiledFoundationalChart,
    bridgeReport: {
      bridgeStatus,
      provenanceSource:
        chartObj.meta?.astrologyProviderLabel ||
        chartObj.meta?.astrologyProvider ||
        'Saved Profile + V2 Canonical Strength Engine',
      upgradedStrengthLocally: !hasBlockedStrength,
      canonicalStrengthStatus,
      nodeConvention,
      ayanamsa: chartObj.meta?.ayanamsha || 'Lahiri',
      houseFrameSupport: {
        wholeSign: Boolean(compiledFoundationalChart.layerBMaster.frames.vedicLahiri?.data),
        sripati: Boolean(compiledFoundationalChart.layerBMaster.frames.bhavaChalit?.data),
        placidusKp: Boolean(compiledFoundationalChart.layerBMaster.frames.kpPlacidus?.data),
      },
      missingInputs: kpCall ? [] : ['kp_placidus_cusps'],
      caveats,
      datasetReadiness: {
        minimumChartReady: manifest.minimumChartReadiness.ready,
        comprehensiveFoundationalReady: manifest.comprehensiveFoundationalCompleteness.ready,
        completenessRatio: manifest.comprehensiveFoundationalCompleteness.completenessRatio,
      },
    },
  };
}
