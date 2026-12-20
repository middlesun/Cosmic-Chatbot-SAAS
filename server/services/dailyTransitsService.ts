/**
 * Lightweight, Web-Standard Daily Global Transits Service (`0 node:*` imports).
 *
 * Extracted cleanly from `astrologyApi.ts` so both Express (`server/app.ts`) and the
 * slim Cloudflare Preparation Worker (`worker.prep.ts`) can read/prewarm `daily_transits`
 * without pulling `platformSettings.ts` (`crypto`), OpenRouter, Express, or PDFKit.
 */

import type { SupabaseClient } from '@supabase/supabase-js';
import { getSupabaseAdmin } from '../lib/supabaseAdmin';
import { logger } from '../lib/logger';
import {
  computeDeterministicSiderealPlanets,
  computeSlowPlanetTransitPairs,
  computeWesternDailyTransits,
  formatDMS,
  getDignity,
  getNakshatraAndSubs,
  getNaturalSignRelationship,
  normalizeDeg,
  SIGNS,
  type PlanetPosition,
  type SlowPlanetTransitPair,
  type WesternPlanetPosition,
} from './jyotishMath';
import {
  DEFAULT_ASTROLOGY_PROVIDER,
  getActiveAstrologyProviderSync,
  getAstrologyProviderCatalogEntry,
  isAstrologyProviderEnvConfigured,
  normalizeAstrologyProviderId,
  setActiveAstrologyProviderSync,
} from './astrologyProviders/registry';
import {
  fetchDailyTransitPlanetsFreeAstroApi,
  isFreeAstroApiConfigured,
} from './astrologyProviders/freeAstroApiAdapter';
import type { AstrologyProviderId } from './astrologyProviders/types';

const BASE_URL = 'https://json.freeastrologyapi.com';
const DEFAULT_RATE_LIMIT_INTERVAL_MS = 1100;

export const DAILY_TRANSIT_FALLBACK_TTL_MS = 12 * 60 * 1000;
const PROVIDER_CONFIG_CACHE_TTL_MS = 60 * 1000;

export type DailyTransitSource = 'provider_api' | 'deterministic_fallback';
export type DailyTransitProviderId = AstrologyProviderId | 'deterministic_ephemeris';

export interface BirthApiPayload {
  year: number;
  month: number;
  date: number;
  hours: number;
  minutes: number;
  seconds: number;
  latitude: number;
  longitude: number;
  timezone: number;
  config: {
    observation_point: 'topocentric' | 'geocentric';
    ayanamsha: 'lahiri';
    language: 'en';
  };
}

export interface DailyTransitsResult {
  transitDate: string;
  planets: PlanetPosition[];
  transitsText: string;
  slowTransitPairs: SlowPlanetTransitPair[];
  upcomingTransitionsText: string;
  westernPlanets: WesternPlanetPosition[];
  westernTransitsText: string;
  source: DailyTransitSource;
  providerId: DailyTransitProviderId;
  referenceUtcIso: string;
}

export interface DailyTransitsFetchOptions {
  supabase?: SupabaseClient | null;
  nowMs?: number;
  todayIso?: string;
  fallbackTtlMs?: number;
  bypassMemoryCache?: boolean;
}

let nextAvailableSlotMs = 0;

function getFreeAstrologyRateMs(): number {
  const raw = Number(process.env.FREE_ASTROLOGY_RATE_MS);
  return Number.isFinite(raw) && raw >= 0 ? raw : DEFAULT_RATE_LIMIT_INTERVAL_MS;
}

async function scheduleFreeAstrologyRateLimited<T>(fn: () => Promise<T>): Promise<T> {
  const intervalMs = getFreeAstrologyRateMs();
  const now = Date.now();
  const reservedAtMs = Math.max(now, nextAvailableSlotMs);
  nextAvailableSlotMs = reservedAtMs + intervalMs;
  const waitMs = Math.max(0, reservedAtMs - now);
  if (waitMs > 0) {
    await new Promise((r) => setTimeout(r, waitMs));
  }
  return fn();
}

export async function postAstrologyEndpoint<T = unknown>(
  endpointPath: string,
  payload: Record<string, unknown>,
  retries = 2
): Promise<T> {
  const apiKey = (process.env.FREE_ASTROLOGY_API_KEY || '').trim();
  if (!apiKey) {
    throw new Error('FREE_ASTROLOGY_API_KEY is not configured on the server.');
  }

  return scheduleFreeAstrologyRateLimited(async () => {
    for (let attempt = 0; attempt <= retries; attempt++) {
      const response = await fetch(`${BASE_URL}${endpointPath}`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-api-key': apiKey,
        },
        body: JSON.stringify(payload),
      });

      if (response.status === 429 && attempt < retries) {
        const backoff = 1500 * (attempt + 1);
        await new Promise((r) => setTimeout(r, backoff));
        continue;
      }

      if (!response.ok) {
        const text = await response.text().catch(() => '');
        throw new Error(
          `FreeAstrologyAPI ${endpointPath} failed (${response.status}): ${text.slice(0, 200)}`
        );
      }

      const json = await response.json();
      return json as T;
    }

    throw new Error(`FreeAstrologyAPI ${endpointPath} exceeded retries`);
  });
}

export function buildApiPayload(
  birthDateISO: string,
  birthTimeStr: string,
  lat: number,
  lon: number,
  tz: number,
  options?: {
    observationPoint?: 'topocentric' | 'geocentric';
  }
): BirthApiPayload {
  const [year, month, date] = birthDateISO.split('-').map(Number);
  const [hours, minutes, seconds] = birthTimeStr.split(':').map(Number);

  return {
    year,
    month,
    date,
    hours: hours || 0,
    minutes: minutes || 0,
    seconds: seconds || 0,
    latitude: lat,
    longitude: lon,
    timezone: tz,
    config: {
      observation_point: options?.observationPoint === 'topocentric' ? 'topocentric' : 'geocentric',
      ayanamsha: 'lahiri',
      language: 'en',
    },
  };
}

// Parse FreeAstrologyAPI /planets/extended response across slight schema variations
export function normalizeExtendedPlanets(raw: unknown): PlanetPosition[] {
  const root = raw as Record<string, unknown>;
  const output = (root?.output ?? root) as unknown;

  const entries: Array<Record<string, unknown>> = [];

  if (Array.isArray(output)) {
    for (const item of output) {
      if (item && typeof item === 'object') {
        const obj = item as Record<string, unknown>;
        // Sometimes FreeAstrologyAPI returns array with single keyed object {"0": {...}, "Ascendant": {...}}
        if ('name' in obj || 'fullDegree' in obj || 'normDegree' in obj) {
          entries.push(obj);
        } else {
          for (const [k, v] of Object.entries(obj)) {
            if (v && typeof v === 'object') {
              entries.push({ name: k, ...(v as Record<string, unknown>) });
            }
          }
        }
      }
    }
  } else if (output && typeof output === 'object') {
    for (const [k, v] of Object.entries(output as Record<string, unknown>)) {
      if (v && typeof v === 'object') {
        entries.push({ name: k, ...(v as Record<string, unknown>) });
      }
    }
  }

  const wanted = new Set([
    'Ascendant',
    'Sun',
    'Moon',
    'Mars',
    'Mercury',
    'Jupiter',
    'Venus',
    'Saturn',
    'Rahu',
    'Ketu',
  ]);

  const mapped: PlanetPosition[] = [];
  let ascSignIdx = 0;

  for (const row of entries) {
    const rawName = String(row.planet_name || row.name || row.localized_name || '').trim();
    const canonicalName =
      rawName.toLowerCase() === 'lagna' || rawName.toLowerCase() === 'ascendant'
        ? 'Ascendant'
        : rawName.charAt(0).toUpperCase() + rawName.slice(1).toLowerCase();

    if (!wanted.has(canonicalName)) continue;

    const fullDegRaw = Number(row.fullDegree ?? row.longitude ?? row.full_degree ?? NaN);
    const signNumRaw = Number(row.current_sign ?? row.sign_number ?? row.rasi_no ?? NaN);
    const normDegRaw = Number(row.normDegree ?? row.degree ?? NaN);

    let lon = fullDegRaw;
    if (Number.isNaN(lon) && !Number.isNaN(signNumRaw) && !Number.isNaN(normDegRaw)) {
      lon = ((signNumRaw - 1) % 12) * 30 + normDegRaw;
    }
    if (!Number.isFinite(lon)) continue;

    lon = normalizeDeg(lon);
    const signIndex = Math.floor(lon / 30) % 12;
    const degreeInSign = lon % 30;
    const nak = getNakshatraAndSubs(lon);

    if (canonicalName === 'Ascendant') {
      ascSignIdx = signIndex;
    }

    const retroVal = row.isRetro ?? row.is_retrograde ?? row.retrograde;
    const isRetrograde =
      retroVal === true || retroVal === 'true' || retroVal === 'R' || retroVal === 1;

    mapped.push({
      name: canonicalName,
      longitude: Number(lon.toFixed(4)),
      signIndex,
      sign: SIGNS[signIndex],
      degreeInSign: Number(degreeInSign.toFixed(4)),
      dms: formatDMS(degreeInSign),
      nakshatra: nak.nakshatra,
      nakshatraIndex: nak.nakshatraIndex,
      nakshatraLord: nak.nakshatraLord,
      pada: nak.pada,
      subLord: nak.subLord,
      subSubLord: nak.subSubLord,
      isRetrograde,
      house: Number(row.house_number) || 1,
      dignity: getDignity(canonicalName, signIndex),
    });
  }

  const ascItem = mapped.find((p) => p.name === 'Ascendant');
  if (ascItem) {
    ascSignIdx = ascItem.signIndex;
  }

  return mapped.map((p) => ({
    ...p,
    house: ((p.signIndex - ascSignIdx + 12) % 12) + 1,
  }));
}

let dailyTransitsMemoryCache: {
  transitDate: string;
  expiresAtMs: number;
  result: DailyTransitsResult;
} | null = null;

let dailyTransitsInFlight: {
  transitDate: string;
  promise: Promise<DailyTransitsResult>;
} | null = null;

let providerConfigCache: {
  providerId: AstrologyProviderId;
  expiresAtMs: number;
} | null = null;

let testProviderOverride: AstrologyProviderId | null = null;
let testErrorOverride: Error | null = null;

export function resetDailyTransitsCacheForTests(): void {
  dailyTransitsMemoryCache = null;
  dailyTransitsInFlight = null;
  providerConfigCache = null;
  testProviderOverride = null;
  testErrorOverride = null;
  nextAvailableSlotMs = 0;
  setActiveAstrologyProviderSync(DEFAULT_ASTROLOGY_PROVIDER);
}

export function setDailyTransitsErrorOverrideForTest(err: Error | null): void {
  testErrorOverride = err;
}

export function setDailyTransitProviderOverrideForTest(
  providerId: AstrologyProviderId | null
): void {
  testProviderOverride = providerId;
  if (providerId) {
    setActiveAstrologyProviderSync(providerId);
  }
}

export function isAstrologyApiConfigured(): boolean {
  const active = getActiveAstrologyProviderSync();
  return isAstrologyProviderEnvConfigured(active);
}

async function resolveActiveTransitProvider(
  supabaseAdmin: SupabaseClient | null,
  nowMs: number
): Promise<AstrologyProviderId> {
  if (testProviderOverride) {
    return testProviderOverride;
  }

  if (providerConfigCache && nowMs < providerConfigCache.expiresAtMs) {
    return providerConfigCache.providerId;
  }

  let resolved = getActiveAstrologyProviderSync();

  if (supabaseAdmin) {
    try {
      const { data } = await supabaseAdmin
        .from('platform_settings')
        .select('value_json')
        .eq('key', 'birth_chart_conversion_config')
        .maybeSingle();

      const valueJson =
        data && typeof data === 'object' && 'value_json' in data
          ? (data.value_json as Record<string, unknown> | null)
          : null;

      if (valueJson && typeof valueJson.astrology_provider === 'string') {
        resolved = normalizeAstrologyProviderId(valueJson.astrology_provider, resolved);
        setActiveAstrologyProviderSync(resolved);
      }
    } catch {
      // Non-fatal: e.g. cold DB timeout or minimal test mock without platform_settings
    }
  }

  providerConfigCache = {
    providerId: resolved,
    expiresAtMs: nowMs + PROVIDER_CONFIG_CACHE_TTL_MS,
  };
  return resolved;
}

export async function isDailyTransitProviderConfigured(options?: {
  supabase?: SupabaseClient | null;
  nowMs?: number;
}): Promise<{
  configured: boolean;
  providerId: AstrologyProviderId;
  envKeyName: string;
}> {
  const nowMs = options?.nowMs ?? Date.now();
  const supabaseAdmin =
    options?.supabase !== undefined ? options.supabase : getSupabaseAdmin();
  const providerId = await resolveActiveTransitProvider(supabaseAdmin, nowMs);
  const entry = getAstrologyProviderCatalogEntry(providerId);
  return {
    configured: isAstrologyProviderEnvConfigured(providerId),
    providerId,
    envKeyName: entry.envKeyName,
  };
}

function toFiniteNumber(value: unknown): number | null {
  if (typeof value === 'number') return Number.isFinite(value) ? value : null;
  if (typeof value === 'string' && value.trim().length > 0) {
    const parsed = Number(value);
    return Number.isFinite(parsed) ? parsed : null;
  }
  return null;
}

function parseRetrogradeFlag(value: unknown): boolean {
  return (
    value === true ||
    value === 'true' ||
    value === 'R' ||
    value === 'r' ||
    value === 1 ||
    value === '1'
  );
}

/**
 * Coerces cached `daily_transits.transits_json` rows into valid `PlanetPosition[]`,
 * protecting downstream math and text formatting from historical stringified/partial fields.
 */
function sanitizeCachedTransitPlanets(raw: unknown): PlanetPosition[] {
  if (!Array.isArray(raw)) return [];
  const sanitized: PlanetPosition[] = [];

  for (const item of raw) {
    if (!item || typeof item !== 'object') continue;
    const row = item as Record<string, unknown>;
    const rawName = typeof row.name === 'string' ? row.name.trim() : '';
    if (!rawName || rawName === 'Ascendant') continue;

    const lonRaw = toFiniteNumber(row.longitude);
    const signIdxRaw = toFiniteNumber(row.signIndex);
    const degInSignRaw = toFiniteNumber(row.degreeInSign);

    let lon: number | null = lonRaw !== null ? normalizeDeg(lonRaw) : null;
    if (lon === null && signIdxRaw !== null && degInSignRaw !== null) {
      const normalizedSign = ((Math.trunc(signIdxRaw) % 12) + 12) % 12;
      const clampedDeg = Math.max(0, Math.min(29.9999, degInSignRaw));
      lon = normalizeDeg(normalizedSign * 30 + clampedDeg);
    }
    if (lon === null) continue;

    const signIndex =
      signIdxRaw !== null
        ? ((Math.trunc(signIdxRaw) % 12) + 12) % 12
        : Math.floor(lon / 30) % 12;
    const degreeInSign =
      degInSignRaw !== null
        ? Math.max(0, Math.min(29.9999, degInSignRaw))
        : Number((lon % 30).toFixed(4));
    const nak = getNakshatraAndSubs(lon);
    const padaRaw = toFiniteNumber(row.pada);
    const nakIdxRaw = toFiniteNumber(row.nakshatraIndex);
    const houseRaw = toFiniteNumber(row.house);

    sanitized.push({
      name: rawName,
      longitude: Number(lon.toFixed(4)),
      signIndex,
      sign:
        typeof row.sign === 'string' && row.sign.trim()
          ? row.sign.trim()
          : SIGNS[signIndex],
      degreeInSign: Number(degreeInSign.toFixed(4)),
      dms:
        typeof row.dms === 'string' && row.dms.trim()
          ? row.dms.trim()
          : formatDMS(degreeInSign),
      nakshatra:
        typeof row.nakshatra === 'string' && row.nakshatra.trim()
          ? row.nakshatra.trim()
          : nak.nakshatra,
      nakshatraIndex: nakIdxRaw !== null ? Math.trunc(nakIdxRaw) : nak.nakshatraIndex,
      nakshatraLord:
        typeof row.nakshatraLord === 'string' && row.nakshatraLord.trim()
          ? row.nakshatraLord.trim()
          : nak.nakshatraLord,
      pada:
        padaRaw !== null && padaRaw >= 1 && padaRaw <= 4 ? Math.trunc(padaRaw) : nak.pada,
      subLord:
        typeof row.subLord === 'string' && row.subLord.trim()
          ? row.subLord.trim()
          : nak.subLord,
      subSubLord:
        typeof row.subSubLord === 'string' && row.subSubLord.trim()
          ? row.subSubLord.trim()
          : nak.subSubLord,
      isRetrograde: parseRetrogradeFlag(row.isRetrograde),
      house: houseRaw !== null ? Math.max(1, Math.min(12, Math.trunc(houseRaw))) : 1,
      dignity:
        typeof row.dignity === 'string' && row.dignity.trim()
          ? row.dignity.trim()
          : getDignity(rawName, signIndex),
    });
  }

  return sanitized;
}

function detectStoredTransitsProvenance(
  transitsText: string,
  fallbackProviderId: AstrologyProviderId
): { source: DailyTransitSource; providerId: DailyTransitProviderId } {
  if (/—\s*Ephemeris\b|\bEphemeris Fallback\b|\bsource:deterministic_fallback\b/i.test(transitsText)) {
    return {
      source: 'deterministic_fallback',
      providerId: 'deterministic_ephemeris',
    };
  }

  const providerMatch = /\bProvider:\s*([a-z0-9_]+)/i.exec(transitsText);
  if (providerMatch?.[1]) {
    const normalized = normalizeAstrologyProviderId(providerMatch[1], fallbackProviderId);
    return {
      source: 'provider_api',
      providerId: normalized,
    };
  }

  return {
    source: 'provider_api',
    providerId: fallbackProviderId,
  };
}

function buildUpcomingTransitionsText(pairs: SlowPlanetTransitPair[]): string {
  return [
    'SLOW-PLANET SIGN INGRESSES (Estimated Sidereal Lahiri — sign crossings ONLY, NOT retrograde/direct stations):',
    ...pairs.map((p) => {
      const deg = Number.isFinite(p.currentDegreeInSign) ? p.currentDegreeInSign.toFixed(1) : '0.0';
      return `- Tr:${p.planet}: currently ${p.currentSign} (${deg}°${p.isRetrograde ? ' Rx' : ''}${
        p.currentSignEntryApproxDate ? `, entered ~${p.currentSignEntryApproxDate}` : ''
      }) -> sign ingress into ${p.nextSign} (${p.direction} motion, NOT a station) around ${p.nextIngressApproxDate} (~${p.daysUntilIngress}d)`;
    }),
  ].join('\n');
}

function buildWesternTransitsText(westernPlanets: WesternPlanetPosition[], dateISO: string): string {
  return [
    `GLOBAL WESTERN TRANSITS FOR ${dateISO} (Tropical Zodiac):`,
    ...westernPlanets.map(
      (p) => `- ${p.name}: ${p.sign} ${p.dms}${p.isRetrograde ? ' [Rx]' : ''}`
    ),
  ].join('\n');
}

function computeEndOfUtcDayMs(todayISO: string, nowMs: number): number {
  const parsed = Date.parse(`${todayISO}T23:59:59.999Z`);
  return Number.isFinite(parsed) ? parsed + 1 : nowMs + 24 * 60 * 60 * 1000;
}

// Global Daily Transit (Gochar + Western Tropical) Cache — maximum 1 API call per UTC day across ALL users
export async function getOrFetchDailyTransits(
  options?: DailyTransitsFetchOptions
): Promise<DailyTransitsResult> {
  if (testErrorOverride) {
    throw testErrorOverride;
  }
  const nowMs = options?.nowMs ?? Date.now();
  const todayISO = options?.todayIso ?? new Date(nowMs).toISOString().slice(0, 10);
  const fallbackTtlMs = options?.fallbackTtlMs ?? DAILY_TRANSIT_FALLBACK_TTL_MS;

  if (!options?.bypassMemoryCache && dailyTransitsMemoryCache && dailyTransitsMemoryCache.transitDate === todayISO) {
    if (dailyTransitsMemoryCache.result.source === 'provider_api') {
      return dailyTransitsMemoryCache.result;
    }
    if (nowMs < dailyTransitsMemoryCache.expiresAtMs) {
      return dailyTransitsMemoryCache.result;
    }
  }

  if (!options?.bypassMemoryCache && dailyTransitsInFlight && dailyTransitsInFlight.transitDate === todayISO) {
    return dailyTransitsInFlight.promise;
  }

  const task = (async (): Promise<DailyTransitsResult> => {
    const supabaseAdmin =
      options?.supabase !== undefined ? options.supabase : getSupabaseAdmin();

    const activeProvider = await resolveActiveTransitProvider(supabaseAdmin, nowMs);

    if (supabaseAdmin) {
      try {
        const { data: cached } = await supabaseAdmin
          .from('daily_transits')
          .select('transits_json, transits_text')
          .eq('transit_date', todayISO)
          .maybeSingle();

        if (
          cached &&
          typeof cached.transits_text === 'string' &&
          cached.transits_text.trim().length > 0
        ) {
          const planets = sanitizeCachedTransitPlanets(cached.transits_json);
          const provenance = detectStoredTransitsProvenance(cached.transits_text, activeProvider);

          if (planets.length > 0 && provenance.source === 'provider_api') {
            const slowTransitPairs = computeSlowPlanetTransitPairs(planets, todayISO);
            const upcomingTransitionsText = buildUpcomingTransitionsText(slowTransitPairs);
            const westernPlanets = computeWesternDailyTransits(planets, todayISO);
            const result: DailyTransitsResult = {
              transitDate: todayISO,
              planets,
              transitsText: cached.transits_text,
              slowTransitPairs,
              upcomingTransitionsText,
              westernPlanets,
              westernTransitsText: buildWesternTransitsText(westernPlanets, todayISO),
              source: 'provider_api',
              providerId: provenance.providerId,
              // Both supported daily transit providers fetch 12:00 Asia/Kolkata (IST = UTC+5:30).
              referenceUtcIso: `${todayISO}T06:30:00.000Z`,
            };

            dailyTransitsMemoryCache = {
              transitDate: todayISO,
              expiresAtMs: computeEndOfUtcDayMs(todayISO, nowMs),
              result,
            };
            return result;
          }
        }
      } catch (dbErr) {
        logger.warn('[dailyTransitsService] Failed reading daily_transits DB cache', {
          error: dbErr,
          transitDate: todayISO,
        });
      }
    }

    let planets: PlanetPosition[] | null = null;
    let fetchedFromApi = false;
    let usedProviderId: DailyTransitProviderId = 'deterministic_ephemeris';

    if (activeProvider === 'freeastroapi' && isFreeAstroApiConfigured()) {
      try {
        const parsed = await fetchDailyTransitPlanetsFreeAstroApi(todayISO);
        if (parsed.length > 0) {
          planets = parsed;
          fetchedFromApi = true;
          usedProviderId = 'freeastroapi';
        }
      } catch (err) {
        logger.warn(
          '[dailyTransitsService] FreeAstroAPI daily transits fetch failed; using bounded-TTL deterministic Sidereal Lahiri fallback',
          { error: err, transitDate: todayISO }
        );
      }
    } else if (
      activeProvider === 'freeastrologyapi' &&
      isAstrologyProviderEnvConfigured('freeastrologyapi')
    ) {
      try {
        const payload = buildApiPayload(todayISO, '12:00:00', 28.6139, 77.209, 5.5);
        const raw = await postAstrologyEndpoint(
          '/planets/extended',
          payload as unknown as Record<string, unknown>
        );
        const parsed = normalizeExtendedPlanets(raw).filter((p) => p.name !== 'Ascendant');
        if (parsed.length > 0) {
          planets = parsed;
          fetchedFromApi = true;
          usedProviderId = 'freeastrologyapi';
        }
      } catch (err) {
        logger.warn(
          '[dailyTransitsService] FreeAstrologyAPI daily transits fetch failed; using bounded-TTL deterministic Sidereal Lahiri fallback',
          { error: err, transitDate: todayISO }
        );
      }
    }

    if (!planets) {
      planets = computeDeterministicSiderealPlanets(todayISO);
      usedProviderId = 'deterministic_ephemeris';
    }

    const source: DailyTransitSource = fetchedFromApi ? 'provider_api' : 'deterministic_fallback';
    const slowTransitPairs = computeSlowPlanetTransitPairs(planets, todayISO);
    const upcomingTransitionsText = buildUpcomingTransitionsText(slowTransitPairs);

    const headerLine = fetchedFromApi
      ? `GLOBAL GOCHAR (TRANSITS) FOR ${todayISO} (Sidereal Lahiri · Provider: ${usedProviderId}):`
      : `GLOBAL GOCHAR (TRANSITS) FOR ${todayISO} (Sidereal Lahiri — Ephemeris Fallback):`;

    const transitsText = [
      headerLine,
      ...planets.map((p) => {
        const signIdx = Number.isFinite(p.signIndex)
          ? p.signIndex
          : Math.floor(normalizeDeg(p.longitude) / 30) % 12;
        const digInfo = getNaturalSignRelationship(p.name, signIdx);
        return `- Tr:${p.name}: ${p.sign} ${p.dms} | ${p.nakshatra} (Pada ${p.pada}) | ${digInfo.displayLabel}${
          p.isRetrograde ? ' [Retrograde]' : ''
        }`;
      }),
      '',
      upcomingTransitionsText,
    ].join('\n');

    const westernPlanets = computeWesternDailyTransits(planets, todayISO);
    const westernTransitsText = buildWesternTransitsText(westernPlanets, todayISO);

    // Authoritative provider responses only: never overwrite an authoritative DB row with fallback
    if (supabaseAdmin && fetchedFromApi) {
      try {
        await supabaseAdmin.from('daily_transits').upsert(
          {
            transit_date: todayISO,
            transits_json: planets,
            transits_text: transitsText,
          },
          { onConflict: 'transit_date' }
        );
      } catch {
        // Non-fatal DB cache write failure
      }
    }

    const result: DailyTransitsResult = {
      transitDate: todayISO,
      planets,
      transitsText,
      slowTransitPairs,
      upcomingTransitionsText,
      westernPlanets,
      westernTransitsText,
      source,
      providerId: usedProviderId,
      referenceUtcIso: fetchedFromApi
        ? `${todayISO}T06:30:00.000Z`
        : `${todayISO}T12:00:00.000Z`,
    };

    dailyTransitsMemoryCache = {
      transitDate: todayISO,
      expiresAtMs: fetchedFromApi
        ? computeEndOfUtcDayMs(todayISO, nowMs)
        : nowMs + Math.max(1_000, fallbackTtlMs),
      result,
    };

    return result;
  })().finally(() => {
    if (dailyTransitsInFlight?.transitDate === todayISO) {
      dailyTransitsInFlight = null;
    }
  });

  if (!options?.bypassMemoryCache) {
    dailyTransitsInFlight = { transitDate: todayISO, promise: task };
  }
  return task;
}
