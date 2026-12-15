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
import { sha256Hex } from '../analyticalKernel/lineage';
import { getNakshatraAndSubs, normalizeDeg, SIGNS } from '../jyotishMath';
import { resolveCanonicalBirthInstant } from '../v2Engine/birthInstant';
import { compileV2FoundationalChart } from '../v2Engine/compiler';
import type {
  CanonicalBirthInput,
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
  analytical_updated_at?: string | null;
  chart_json?: CompiledChartData | Record<string, unknown> | null;
  /** Stored C2-C Layer A canonical acquisition contract integrated into C3 bridge */
  canonical_layer_a_json?: LayerARawProviderRecord | Record<string, unknown> | null;
}

export function resolveProfileAnalyticalUpdatedAt(profile?: {
  analytical_updated_at?: string | null;
  updated_at?: string | null;
} | null): string {
  return String(profile?.analytical_updated_at || profile?.updated_at || '');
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

function asFiniteNumber(val: unknown): number | null {
  if (val === null || val === undefined || val === '') return null;
  const n = Number(val);
  return Number.isFinite(n) ? n : null;
}

function resolveFiniteSignIndex(rec: Record<string, unknown> | null): number | null {
  if (!rec) return null;
  const direct = asFiniteNumber(rec.signIndex ?? rec.sign_index);
  if (direct !== null && direct >= 0 && direct < 12) {
    return Math.floor(direct);
  }
  const signName = String(rec.sign || '').trim().toLowerCase();
  if (!signName) return null;
  const idx = SIGNS.findIndex(
    (s) => s.toLowerCase() === signName || s.slice(0, 3).toLowerCase() === signName.slice(0, 3)
  );
  return idx >= 0 ? idx : null;
}

function resolveFiniteLongitude(rec: Record<string, unknown> | null): number | null {
  if (!rec) return null;
  const directLon = asFiniteNumber(
    rec.longitude ?? rec.fullDegree ?? rec.absolute_degree ?? rec.abs_pos
  );
  if (directLon !== null) {
    return normalizeDeg(directLon);
  }
  const deg = asFiniteNumber(rec.degreeInSign ?? rec.degree_in_sign ?? rec.normDegree ?? rec.degree);
  if (deg === null) return null;
  const signIdx = resolveFiniteSignIndex(rec);
  if (signIdx !== null && deg >= 0 && deg < 30) {
    return normalizeDeg(signIdx * 30 + deg);
  }
  const rawFullDeg = asFiniteNumber(rec.degree ?? rec.normDegree);
  if (rawFullDeg !== null && (rawFullDeg >= 30 || signIdx !== null)) {
    return normalizeDeg(rawFullDeg);
  }
  return null;
}

function isAscendantEntry(rec: Record<string, unknown> | null): boolean {
  if (!rec) return false;
  const rawName = String(rec.name ?? rec.planet ?? '').trim().toLowerCase();
  return rawName === 'ascendant' || rawName === 'lagna' || rawName === 'asc';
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

/**
 * Resolves a deterministic `CanonicalBirthInput` from a saved profile row for both
 * canonical Layer A acquisition (`C2-C`) and V2 profile bridging (`DEV08-B` / `C3`).
 */
export function buildCanonicalBirthInputFromProfile(profile: {
  id?: string | null;
  name?: string | null;
  birth_date?: string | null;
  birth_time?: string | null;
  birth_city?: string | null;
  birth_state?: string | null;
  birth_country?: string | null;
  latitude?: number | string | null;
  longitude?: number | string | null;
  timezone_offset?: number | string | null;
  chart_json?: CompiledChartData | Record<string, unknown> | null;
}): {
  birthInput: CanonicalBirthInput | null;
  nodeExplicit: boolean;
  missingInputs: string[];
} {
  const lat = Number(profile.latitude);
  const lng = Number(profile.longitude);
  const tzOffset = Number(profile.timezone_offset);
  const birthDate = String(profile.birth_date || '').trim();
  const rawBirthTime = String(profile.birth_time || '').trim();
  const birthTime = normalizeBirthTimeHms(rawBirthTime);

  const missingInputs: string[] = [];
  if (!/^\d{4}-\d{2}-\d{2}$/.test(birthDate)) missingInputs.push('birth_date');
  if (!rawBirthTime) missingInputs.push('birth_time');
  if (!Number.isFinite(lat) || !Number.isFinite(lng)) missingInputs.push('coordinates');

  const chartObj = asObj(profile.chart_json) as unknown as CompiledChartData | null;
  const metaObj = asObj(chartObj?.meta);
  const explicitMetaIana =
    typeof metaObj?.ianaTimezone === 'string' && metaObj.ianaTimezone.trim()
      ? metaObj.ianaTimezone.trim()
      : null;
  const resolvedIana =
    explicitMetaIana ??
    (Number.isFinite(lat) && Number.isFinite(lng)
      ? inferDeterministicIanaTimezone(lat, lng, profile.birth_country)
      : null);

  if (!resolvedIana && !Number.isFinite(tzOffset)) {
    missingInputs.push('timezone');
  }

  const { convention: nodeConvention, explicit: nodeExplicit } = extractNodeConvention(chartObj);

  if (missingInputs.length > 0) {
    return {
      birthInput: null,
      nodeExplicit,
      missingInputs,
    };
  }

  return {
    birthInput: {
      profileId: profile.id ? String(profile.id) : undefined,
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
    },
    nodeExplicit,
    missingInputs: [],
  };
}

function buildSynthesizedVedicCalculateCall(
  chartJson: CompiledChartData,
  instant: CanonicalBirthInstant,
  nodeConvention: 'mean' | 'true'
): SanitizedProviderCallRecord {
  const chartRec = chartJson as unknown as Record<string, unknown>;
  const rawPlanets = Array.isArray(chartJson.planets) ? chartJson.planets : [];
  const ascPlanet = rawPlanets.find((p) => isAscendantEntry(asObj(p)));
  const topLevelAsc = asObj(chartRec.ascendant);
  const ascSourceObj = asObj(ascPlanet) || topLevelAsc;
  const nonAscPlanets = rawPlanets.filter((p) => !isAscendantEntry(asObj(p)));

  const ascLon =
    resolveFiniteLongitude(ascSourceObj) ??
    asFiniteNumber(chartRec.ascendantLongitude) ??
    0;
  const ascSignIdx = resolveFiniteSignIndex(ascSourceObj) ?? (Math.floor(ascLon / 30) % 12);
  const ascSign =
    (typeof ascSourceObj?.sign === 'string' && ascSourceObj.sign) ||
    SIGNS[ascSignIdx] ||
    'Aries';
  const ascNak = getNakshatraAndSubs(ascLon);

  const ascendantObj = {
    name: 'Ascendant',
    sign: ascSign,
    sign_index: ascSignIdx,
    degree: Number((ascLon % 30).toFixed(6)),
    degree_in_sign: Number((ascLon % 30).toFixed(6)),
    absolute_degree: Number(ascLon.toFixed(6)),
    longitude: Number(ascLon.toFixed(6)),
    nakshatra: (ascSourceObj?.nakshatra as string | undefined) || ascNak.nakshatra,
    nakshatra_lord:
      (ascSourceObj?.nakshatraLord as string | undefined) ||
      (ascSourceObj?.nakshatra_lord as string | undefined) ||
      ascNak.nakshatraLord,
    pada: asFiniteNumber(ascSourceObj?.pada) ?? ascNak.pada,
  };

  const mappedPlanets = nonAscPlanets
    .map((p) => {
      const pObj = asObj(p);
      const lon = resolveFiniteLongitude(pObj);
      if (lon === null) return null;
      const signIndex = resolveFiniteSignIndex(pObj) ?? (Math.floor(lon / 30) % 12);
      const sign = p.sign || SIGNS[signIndex] || 'Aries';
      const nak = getNakshatraAndSubs(lon);
      const houseNum = asFiniteNumber(pObj?.house);
      const retroRaw = pObj?.isRetrograde ?? pObj?.is_retrograde ?? pObj?.retrograde;
      return {
        name: String(pObj?.name || pObj?.planet || ''),
        planet: String(pObj?.name || pObj?.planet || ''),
        sign,
        sign_index: signIndex,
        degree: Number((lon % 30).toFixed(6)),
        degree_in_sign: Number((lon % 30).toFixed(6)),
        absolute_degree: Number(lon.toFixed(6)),
        longitude: Number(lon.toFixed(6)),
        house:
          houseNum !== null && houseNum >= 1 && houseNum <= 12
            ? Math.floor(houseNum)
            : ((signIndex - ascSignIdx + 12) % 12) + 1,
        is_retrograde: Boolean(retroRaw),
        retrograde: Boolean(retroRaw),
        nakshatra: (pObj?.nakshatra as string | undefined) || nak.nakshatra,
        nakshatra_lord:
          (pObj?.nakshatraLord as string | undefined) ||
          (pObj?.nakshatra_lord as string | undefined) ||
          nak.nakshatraLord,
        pada: asFiniteNumber(pObj?.pada) ?? nak.pada,
        dignity: (pObj?.dignity as string | undefined) || undefined,
      };
    })
    .filter((item): item is NonNullable<typeof item> => item !== null);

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
      const divRec = divVal as unknown as Record<string, unknown>;
      const divAscObj = asObj(divRec.ascendant);
      const divAscIdxRaw = asFiniteNumber(
        divRec.ascendantSignIndex ?? divAscObj?.sign_index ?? divAscObj?.signIndex
      );
      const divAscIdx =
        divAscIdxRaw !== null && divAscIdxRaw >= 0 && divAscIdxRaw < 12
          ? Math.floor(divAscIdxRaw)
          : (resolveFiniteSignIndex(divAscObj) ?? ascSignIdx);
      const placements = Array.isArray(divRec.placements)
        ? divRec.placements
        : Array.isArray(divRec.planets)
        ? divRec.planets
        : [];
      vargasMapped[divKey] = {
        ascendantSignIndex: divAscIdx,
        ascendant: { sign: SIGNS[divAscIdx] || ascSign, sign_index: divAscIdx },
        planets: placements.map((pl) => {
          const plRec = asObj(pl);
          const sIdx = resolveFiniteSignIndex(plRec) ?? 0;
          return {
            name: String(plRec?.name || plRec?.planet || ''),
            sign: String(plRec?.sign || SIGNS[sIdx] || 'Aries'),
            signIndex: sIdx,
            house: asFiniteNumber(plRec?.house) ?? undefined,
          };
        }),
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
  const ascPlanet = rawPlanets.find((p) => isAscendantEntry(asObj(p)));
  const ascPlanetRec = asObj(ascPlanet);
  const mappedCusps = cusps.map((c) => {
    const cRec = asObj(c);
    const cLon = resolveFiniteLongitude(cRec) ?? Number(c.longitude ?? 0);
    return {
      house: c.house,
      longitude: cLon,
      degree: cLon,
      sign: c.sign,
      sign_lord: c.signLord,
      star_lord: c.starLord,
      sub_lord: c.subLord,
    };
  });

  const mappedPlanets = rawPlanets
    .filter((p) => !isAscendantEntry(asObj(p)))
    .map((p) => {
      const pRec = asObj(p);
      const pLon = resolveFiniteLongitude(pRec) ?? Number(p.longitude ?? 0);
      return {
        name: p.name,
        longitude: pLon,
        degree: pLon,
        sign: p.sign,
        nakshatra: p.nakshatra,
        star_lord: p.nakshatraLord,
        sub_lord: p.subLord,
        sub_sub_lord: p.subSubLord,
      };
    });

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
      ascendant: ascPlanetRec
        ? {
            longitude: resolveFiniteLongitude(ascPlanetRec) ?? Number(ascPlanet?.longitude ?? 0),
            sign: ascPlanetRec.sign,
            star_lord: ascPlanetRec.nakshatraLord ?? ascPlanetRec.nakshatra_lord,
            sub_lord: ascPlanetRec.subLord ?? ascPlanetRec.sub_lord,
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

function timestampsMatchIso(a: unknown, b: unknown): boolean {
  const sA = String(a ?? '').trim();
  const sB = String(b ?? '').trim();
  if (!sA || !sB) return false;
  if (sA === sB) return true;
  const msA = Date.parse(sA);
  const msB = Date.parse(sB);
  return Number.isFinite(msA) && Number.isFinite(msB) && Math.abs(msA - msB) <= 1000;
}

function isUsableCanonicalCall(
  endpointId: 'vedic_calculate' | 'vedic_kp' | 'western_natal' | 'ephemeris',
  callVal: unknown
): callVal is SanitizedProviderCallRecord {
  const call = asObj(callVal);
  if (!call || call.ok !== true) return false;
  const raw = asObj(call.rawResponse);
  if (!raw) return false;

  if (endpointId === 'vedic_calculate') {
    const chart = asObj(raw.chart);
    const planets = Array.isArray(chart?.planets) ? chart.planets : [];
    const asc = asObj(chart?.ascendant);
    const ascDeg = asFiniteNumber(asc?.degree ?? asc?.absolute_degree ?? asc?.longitude);
    return planets.length >= 9 && ascDeg !== null;
  }
  if (endpointId === 'vedic_kp') {
    const kpRoot = asObj(raw.data) ?? raw;
    const cusps = Array.isArray(kpRoot.cusps)
      ? kpRoot.cusps
      : Array.isArray(kpRoot.house_cusps)
      ? kpRoot.house_cusps
      : [];
    const planets = Array.isArray(kpRoot.planets) ? kpRoot.planets : [];
    return cusps.length === 12 && planets.length >= 9;
  }
  if (endpointId === 'western_natal') {
    const planets = Array.isArray(raw.planets) ? raw.planets : [];
    const houses = Array.isArray(raw.houses) ? raw.houses : [];
    return planets.length >= 10 && houses.length === 12;
  }
  // ephemeris
  const dataNode =
    asObj(raw.data) || (Array.isArray(raw.data) ? asObj(raw.data[0]) : null);
  const bodies = asObj(dataNode?.bodies);
  return bodies !== null && Object.keys(bodies).length >= 7;
}

function extractUsableCanonicalLayerA(
  rawCanonical: unknown,
  instant?: CanonicalBirthInstant | null
): {
  aligned: boolean;
  mismatchReason: string | null;
  usableCalls: Partial<
    Record<
      'vedic_calculate' | 'vedic_kp' | 'western_natal' | 'ephemeris',
      SanitizedProviderCallRecord
    >
  >;
  ephemerisTimestampCheck: LayerARawProviderRecord['ephemerisTimestampCheck'] | null;
  rawRecord: Record<string, unknown> | null;
} {
  const rec = asObj(rawCanonical);
  if (!rec) {
    return {
      aligned: false,
      mismatchReason: null,
      usableCalls: {},
      ephemerisTimestampCheck: null,
      rawRecord: null,
    };
  }
  const callsObj = asObj(rec.calls);
  if (!callsObj) {
    return {
      aligned: false,
      mismatchReason: null,
      usableCalls: {},
      ephemerisTimestampCheck: null,
      rawRecord: rec,
    };
  }

  if (instant) {
    const hasFp = typeof rec.inputFingerprint === 'string' && rec.inputFingerprint.length > 0;
    const hasUtc = typeof rec.canonicalUtcIso === 'string' && rec.canonicalUtcIso.length > 0;
    const fpMatch = hasFp && rec.inputFingerprint === instant.inputFingerprint;
    const utcMatch = hasUtc && timestampsMatchIso(rec.canonicalUtcIso, instant.utc.iso);
    if ((hasFp || hasUtc) && !fpMatch && !utcMatch) {
      return {
        aligned: false,
        mismatchReason:
          'Stored canonical_layer_a_json does not match current birth instant fingerprint and was excluded.',
        usableCalls: {},
        ephemerisTimestampCheck: null,
        rawRecord: rec,
      };
    }
  }

  const usableCalls: Partial<
    Record<
      'vedic_calculate' | 'vedic_kp' | 'western_natal' | 'ephemeris',
      SanitizedProviderCallRecord
    >
  > = {};
  for (const endpointId of [
    'vedic_calculate',
    'vedic_kp',
    'western_natal',
    'ephemeris',
  ] as const) {
    const candidate = callsObj[endpointId];
    if (isUsableCanonicalCall(endpointId, candidate)) {
      usableCalls[endpointId] = candidate;
    }
  }

  return {
    aligned: true,
    mismatchReason: null,
    usableCalls,
    ephemerisTimestampCheck:
      (asObj(rec.ephemerisTimestampCheck) as unknown as LayerARawProviderRecord['ephemerisTimestampCheck'] | null) ??
      null,
    rawRecord: rec,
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

  const rawChartRec = asObj(profile.chart_json);
  const chartObj = rawChartRec as unknown as CompiledChartData | null;
  const planets = Array.isArray(chartObj?.planets) ? chartObj.planets : [];
  const ascPlanetFromArr = planets.find((p) => isAscendantEntry(asObj(p)));
  const topLevelAscLon =
    resolveFiniteLongitude(asObj(rawChartRec?.ascendant)) ??
    asFiniteNumber(rawChartRec?.ascendantLongitude);
  const hasAscendant =
    resolveFiniteLongitude(asObj(ascPlanetFromArr)) !== null || topLevelAscLon !== null;
  const classicalAndNodesCount = planets.filter(
    (p) => !isAscendantEntry(asObj(p)) && resolveFiniteLongitude(asObj(p)) !== null
  ).length;

  const preCanonCheck = extractUsableCanonicalLayerA(profile.canonical_layer_a_json, null);
  const hasUsableCanonicalVedic = Boolean(preCanonCheck.usableCalls.vedic_calculate);

  if (!hasUsableCanonicalVedic) {
    if (!chartObj) missingInputs.push('chart_json');
    if (!hasAscendant) missingInputs.push('ascendant_longitude');
    if (classicalAndNodesCount < 9) missingInputs.push('nine_graha_longitudes');
  }

  if (missingInputs.length > 0 || (!chartObj && !hasUsableCanonicalVedic)) {
    return {
      instant: null,
      compiledFoundationalChart: null,
      bridgeReport: {
        bridgeStatus: 'insufficient_inputs',
        provenanceSource:
          chartObj?.meta?.astrologyProviderLabel ||
          chartObj?.meta?.astrologyProvider ||
          (hasUsableCanonicalVedic ? 'FreeAstroAPI Canonical Layer A' : 'none'),
        canonicalLayerAUsed: false,
        canonicalEndpointsUsed: [],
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

  const canonicalResolved = buildCanonicalBirthInputFromProfile(profile);
  const resolvedIana =
    canonicalResolved.birthInput?.ianaTimezone ??
    inferDeterministicIanaTimezone(lat, lng, profile.birth_country);
  const { convention: nodeConvention, explicit: nodeExplicit } = extractNodeConvention(chartObj);

  const instant = resolveCanonicalBirthInstant(
    canonicalResolved.birthInput ?? {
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
    }
  );

  const canonExtraction = extractUsableCanonicalLayerA(profile.canonical_layer_a_json, instant);
  const usableCanon = canonExtraction.usableCalls;
  const canonicalEndpointsUsed = (
    ['vedic_calculate', 'vedic_kp', 'western_natal', 'ephemeris'] as const
  ).filter((k) => Boolean(usableCanon[k]));

  const calcCall =
    usableCanon.vedic_calculate ??
    (chartObj ? buildSynthesizedVedicCalculateCall(chartObj, instant, nodeConvention) : null);
  if (!calcCall) {
    return {
      instant: null,
      compiledFoundationalChart: null,
      bridgeReport: {
        bridgeStatus: 'insufficient_inputs',
        provenanceSource: chartObj?.meta?.astrologyProviderLabel || 'none',
        canonicalLayerAUsed: false,
        canonicalEndpointsUsed: [],
        upgradedStrengthLocally: false,
        canonicalStrengthStatus: 'blocked_missing_inputs',
        nodeConvention: 'unspecified',
        ayanamsa: chartObj?.meta?.ayanamsha || 'Lahiri',
        houseFrameSupport: {
          wholeSign: false,
          sripati: false,
          placidusKp: false,
        },
        missingInputs: ['vedic_calculate'],
        caveats: [
          canonExtraction.mismatchReason ||
            'Saved profile lacks usable Vedic astronomical positions for bridging.',
        ],
        datasetReadiness: {
          minimumChartReady: false,
          comprehensiveFoundationalReady: false,
          completenessRatio: 0,
        },
      },
    };
  }

  const kpCall =
    usableCanon.vedic_kp ??
    (chartObj ? buildSynthesizedKpCall(chartObj, instant, nodeConvention) : null);
  const westCall = usableCanon.western_natal ?? null;
  const ephCall = usableCanon.ephemeris ?? null;

  const calls: Record<string, SanitizedProviderCallRecord> = {
    vedic_calculate: calcCall,
    ...(kpCall ? { vedic_kp: kpCall } : {}),
    ...(westCall ? { western_natal: westCall } : {}),
    ...(ephCall ? { ephemeris: ephCall } : {}),
  };

  const missingCanonicalEndpoints = (
    ['vedic_calculate', 'vedic_kp', 'western_natal', 'ephemeris'] as const
  ).filter((k) => !usableCanon[k]);

  const hasAllFourCanonical = canonicalEndpointsUsed.length === 4;

  const layerA: LayerARawProviderRecord = {
    schemaVersion: 'v2.raw.1.0',
    capturedAtUtc:
      (typeof canonExtraction.rawRecord?.capturedAtUtc === 'string' &&
      canonExtraction.rawRecord.capturedAtUtc
        ? canonExtraction.rawRecord.capturedAtUtc
        : chartObj?.meta?.generatedAt) || new Date().toISOString(),
    providerId: 'freeastroapi',
    providerLabel: hasAllFourCanonical
      ? 'FreeAstroAPI V2 Canonical Layer A'
      : canonicalEndpointsUsed.length > 0
      ? `Partial Canonical Layer A (${canonicalEndpointsUsed.length}/4) + Saved Profile Bridge`
      : chartObj?.meta?.astrologyProviderLabel ||
        chartObj?.meta?.astrologyProvider ||
        'Saved Profile Chart Bridge',
    providerBaseUrl:
      typeof canonExtraction.rawRecord?.providerBaseUrl === 'string' &&
      canonicalEndpointsUsed.length > 0
        ? canonExtraction.rawRecord.providerBaseUrl
        : 'bridge://saved_profile',
    inputFingerprint: instant.inputFingerprint,
    canonicalUtcIso: instant.utc.iso,
    canonicalJulianDayUt: instant.utc.julianDayUt,
    acquisitionStatus: hasAllFourCanonical ? 'complete' : 'partial',
    missingDatasets: hasAllFourCanonical
      ? []
      : missingCanonicalEndpoints.length > 0
      ? [...missingCanonicalEndpoints]
      : kpCall
      ? []
      : ['kp_placidus'],
    validationFailures: [],
    calls,
    ...(ephCall && canonExtraction.ephemerisTimestampCheck
      ? { ephemerisTimestampCheck: canonExtraction.ephemerisTimestampCheck }
      : {}),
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
        note:
          canonicalEndpointsUsed.length > 0
            ? `Bridged with ${canonicalEndpointsUsed.length}/4 persisted canonical endpoints`
            : 'Bridged locally from saved profile',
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
  if (canonExtraction.mismatchReason) {
    caveats.push(canonExtraction.mismatchReason);
  }
  if (!nodeExplicit && !usableCanon.vedic_calculate) {
    caveats.push(
      'Node convention was not explicitly tagged on the saved profile chart; bridged under default Mean Node convention (OAR-10).'
    );
  }
  if (!kpCall) {
    caveats.push('KP Placidus cusps were absent in saved profile chart_json and canonical Layer A; KP frame marked unavailable.');
  } else if (!usableCanon.vedic_kp) {
    caveats.push('KP Placidus frame relies on synthesized legacy chart_json rather than acquired canonical /api/v2/vedic/kp output.');
  }
  if (!hasAllFourCanonical) {
    caveats.push(
      canonicalEndpointsUsed.length > 0
        ? `Canonical Layer A is partial (${canonicalEndpointsUsed.length}/4 endpoints acquired; missing ${missingCanonicalEndpoints.join(', ')}); bridge remains partial_bridged.`
        : 'No full canonical 4-endpoint Layer A record is attached; bridged strictly as partial_bridged from saved chart_json.'
    );
  }
  if (policyCaveats.length > 0) {
    caveats.push(...Array.from(new Set(policyCaveats)).slice(0, 4));
  }
  caveats.push(
    'Shadbala & Bhavabala computed deterministically via the Local V2 Canonical Strength Engine from verified saved planetary longitudes (legacy approximate Shadbala excluded).'
  );

  // Strict C3.5 gate: full_canonical ONLY when all 4 canonical endpoints were acquired & verified usable
  const bridgeStatus: BridgeStatus =
    hasAllFourCanonical && manifest.minimumChartReadiness.ready && !hasBlockedStrength && Boolean(kpCall)
      ? 'full_canonical'
      : 'partial_bridged';

  const canonicalStrengthStatus: BridgeProvenanceReport['canonicalStrengthStatus'] =
    hasBlockedStrength
      ? 'blocked_missing_inputs'
      : hasProvisionalStrength
      ? 'provisional_local'
      : 'verified_local';

  const bridgeMissingInputs: string[] = [];
  if (!kpCall) bridgeMissingInputs.push('kp_placidus_cusps');
  for (const ep of missingCanonicalEndpoints) {
    bridgeMissingInputs.push(`canonical_${ep}`);
  }

  return {
    instant,
    compiledFoundationalChart,
    bridgeReport: {
      bridgeStatus,
      provenanceSource: hasAllFourCanonical
        ? 'FreeAstroAPI V2 Canonical Layer A'
        : canonicalEndpointsUsed.length > 0
        ? `Partial Canonical Layer A (${canonicalEndpointsUsed.length}/4) + Saved Profile`
        : chartObj?.meta?.astrologyProviderLabel ||
          chartObj?.meta?.astrologyProvider ||
          'Saved Profile + V2 Canonical Strength Engine',
      canonicalLayerAUsed: canonicalEndpointsUsed.length > 0,
      canonicalEndpointsUsed,
      upgradedStrengthLocally: !hasBlockedStrength,
      canonicalStrengthStatus,
      nodeConvention,
      ayanamsa: chartObj?.meta?.ayanamsha || 'Lahiri',
      houseFrameSupport: {
        wholeSign: Boolean(compiledFoundationalChart.layerBMaster.frames.vedicLahiri?.data),
        sripati: Boolean(compiledFoundationalChart.layerBMaster.frames.bhavaChalit?.data),
        placidusKp: Boolean(compiledFoundationalChart.layerBMaster.frames.kpPlacidus?.data),
      },
      missingInputs: bridgeMissingInputs,
      caveats,
      datasetReadiness: {
        minimumChartReady: manifest.minimumChartReadiness.ready,
        comprehensiveFoundationalReady: manifest.comprehensiveFoundationalCompleteness.ready,
        completenessRatio: manifest.comprehensiveFoundationalCompleteness.completenessRatio,
      },
    },
  };
}

export interface ProfileAnalyticalRevisions {
  birthInputRevision: string;
  chartInputRevision: string | null;
}

function normalizeCoordRev(val: unknown, decimals: number): string | null {
  const n = asFiniteNumber(val);
  if (n === null) return null;
  return n.toFixed(decimals);
}

/**
 * Computes deterministic, Web-standard SHA-256 revision hashes strictly from
 * analytical natal inputs (`birth_date`, `birth_time`, coordinates, `timezone_offset`,
 * `is_activated`, and optionally `chart_json` analytical core).
 *
 * Strictly excludes conversational/metadata fields (`updated_at`, `life_context_json`,
 * `deep_profile_json`, `profile_memory_summary`, `analyst_notes_json`, `short_name`, `name`).
 */
export function computeProfileAnalyticalRevisions(profile: {
  birth_date?: string | null;
  birth_time?: string | null;
  latitude?: number | string | null;
  longitude?: number | string | null;
  timezone_offset?: number | string | null;
  is_activated?: boolean | null;
  chart_json?: CompiledChartData | Record<string, unknown> | null;
  canonical_layer_a_json?: LayerARawProviderRecord | Record<string, unknown> | null;
}): ProfileAnalyticalRevisions {
  const birthPayload = {
    birthDate: String(profile.birth_date || '').trim(),
    birthTime: profile.birth_time ? normalizeBirthTimeHms(String(profile.birth_time)) : '',
    latitude: normalizeCoordRev(profile.latitude, 6),
    longitude: normalizeCoordRev(profile.longitude, 6),
    timezoneOffset: normalizeCoordRev(profile.timezone_offset, 4),
    isActivated: Boolean(profile.is_activated),
  };
  const birthInputRevision = `bir_${sha256Hex(JSON.stringify(birthPayload)).slice(0, 24)}`;

  const canonCheck = extractUsableCanonicalLayerA(profile.canonical_layer_a_json, null);
  const usableEndpointEntries = (
    ['vedic_calculate', 'vedic_kp', 'western_natal', 'ephemeris'] as const
  )
    .map((endpointId) => {
      const call = canonCheck.usableCalls[endpointId];
      if (!call) return null;
      return [
        endpointId,
        sha256Hex(JSON.stringify(call.rawResponse ?? {})).slice(0, 16),
      ] as const;
    })
    .filter((x): x is NonNullable<typeof x> => x !== null);
  const canonicalLayerARevision =
    usableEndpointEntries.length > 0
      ? sha256Hex(
          JSON.stringify({
            inputFingerprint: canonCheck.rawRecord?.inputFingerprint ?? null,
            canonicalUtcIso: canonCheck.rawRecord?.canonicalUtcIso ?? null,
            endpoints: usableEndpointEntries,
          })
        ).slice(0, 16)
      : null;

  const chartObj = asObj(profile.chart_json);
  if (!chartObj) {
    if (canonicalLayerARevision) {
      return {
        birthInputRevision,
        chartInputRevision: `cir_${sha256Hex(
          JSON.stringify({ birthInputRevision, canonicalLayerARevision })
        ).slice(0, 24)}`,
      };
    }
    return { birthInputRevision, chartInputRevision: null };
  }

  const meta = asObj(chartObj.meta);
  const rawPlanets = Array.isArray(chartObj.planets) ? chartObj.planets : [];
  const normalizedPlanets = rawPlanets
    .map((entry) => {
      const p = asObj(entry);
      if (!p) return null;
      const lon = resolveFiniteLongitude(p);
      return {
        name: String(p.name ?? p.planet ?? '').trim(),
        sign: String(p.sign ?? '').trim(),
        signIndex: resolveFiniteSignIndex(p),
        longitude: lon !== null ? Number(lon.toFixed(6)) : null,
        house: asFiniteNumber(p.house),
        retro: Boolean(p.isRetrograde ?? p.is_retrograde ?? p.retrograde),
      };
    })
    .filter((item): item is NonNullable<typeof item> => item !== null)
    .sort((a, b) => a.name.localeCompare(b.name));

  const ascLon =
    resolveFiniteLongitude(asObj(chartObj.ascendant)) ??
    asFiniteNumber(chartObj.ascendantLongitude);

  const rawVargas = asObj(chartObj.vargas);
  const vargaSummary = rawVargas
    ? Object.keys(rawVargas)
        .sort()
        .map((divKey) => {
          const divRec = asObj(rawVargas[divKey]);
          if (!divRec) return [divKey, null];
          const ascDiv = asObj(divRec.ascendant);
          return [
            divKey,
            asFiniteNumber(divRec.ascendantSignIndex ?? ascDiv?.sign_index ?? ascDiv?.signIndex) ??
              resolveFiniteSignIndex(ascDiv),
          ];
        })
    : null;

  const chartPayload: Record<string, unknown> = {
    birthInputRevision,
    meta: meta
      ? {
          generatedAt: typeof meta.generatedAt === 'string' ? meta.generatedAt : null,
          ayanamsha: typeof meta.ayanamsha === 'string' ? meta.ayanamsha : null,
          nodeConvention: typeof meta.nodeConvention === 'string' ? meta.nodeConvention : null,
          astrologyProvider:
            typeof meta.astrologyProvider === 'string' ? meta.astrologyProvider : null,
        }
      : null,
    ascendantLongitude: ascLon !== null ? Number(ascLon.toFixed(6)) : null,
    planets: normalizedPlanets,
    vargas: vargaSummary,
  };
  if (canonicalLayerARevision) {
    chartPayload.canonicalLayerARevision = canonicalLayerARevision;
  }

  const chartInputRevision = `cir_${sha256Hex(JSON.stringify(chartPayload)).slice(0, 24)}`;
  return { birthInputRevision, chartInputRevision };
}

export function computeNatalInputRevisionHash(profile: {
  birth_date?: string | null;
  birth_time?: string | null;
  latitude?: number | string | null;
  longitude?: number | string | null;
  timezone_offset?: number | string | null;
  is_activated?: boolean | null;
  chart_json?: CompiledChartData | Record<string, unknown> | null;
  canonical_layer_a_json?: LayerARawProviderRecord | Record<string, unknown> | null;
}): string {
  const rev = computeProfileAnalyticalRevisions(profile);
  return rev.chartInputRevision ?? rev.birthInputRevision;
}

