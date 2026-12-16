/**
 * CosmicCouncil — Server-Only Curated Benchmark Fixture Registry (Phase 2)
 *
 * Exposes read-only sanitized benchmark fixtures via static JSON module imports so
 * Cloudflare Workers & Node runtimes load them with ZERO `node:*` built-ins and
 * ZERO client-bundle leakage.
 *
 * NEVER import this file or raw fixture JSONs from `components/` or `lib/`.
 */

import astrowayChris4Json from '../../../scripts/fixtures/astroway-chris4-sanitized.json';
import freeastroChris4ChartJson from '../../../scripts/fixtures/charts/chris-4-birth-chart_8e64429a.json';
import freeastroSyntheticLayerAJson from '../../../scripts/fixtures/freeastroapi-v2-synthetic-layer-a-sanitized.json';
import type { DigestEvidenceOrigin } from '../chartIntelligence/analyticalDigestTypes';
import type { SavedProfileBridgeInput } from '../chartIntelligence/profileBridge';
import type { CompiledChartData } from '../chartCompiler';
import type { CanonicalBirthInput, LayerARawProviderRecord } from '../v2Engine/types';

export type WorkingNoteFixtureKey =
  | 'astroway_chris4'
  | 'freeastroapi_chris4_v2'
  | 'freeastroapi_synthetic_v2';

export interface BenchmarkFixtureMetadata {
  fixtureKey: WorkingNoteFixtureKey;
  label: string;
  description: string;
  expectedOrigin: Extract<DigestEvidenceOrigin, 'full_canonical' | 'partial_bridged'>;
  defaultTargetDateIso: string;
  providerLabel: string;
}

export type BenchmarkFixtureEntry =
  | {
      metadata: BenchmarkFixtureMetadata;
      executionKind: 'astroway_layer_a';
      canonicalInput: CanonicalBirthInput;
      layerA: LayerARawProviderRecord;
      capturedAtUtc: string;
    }
  | {
      metadata: BenchmarkFixtureMetadata;
      executionKind: 'saved_profile_bridge';
      bridgeInput: SavedProfileBridgeInput;
    };

function buildChris4ChartBridgeInput(): SavedProfileBridgeInput {
  const raw = freeastroChris4ChartJson as unknown as Record<string, unknown>;
  const meta = (raw.meta ?? {}) as Record<string, unknown>;
  const loc = (meta.location ?? {}) as Record<string, unknown>;
  const label = String(loc.locationLabel || 'Bardhaman, West Bengal, India').trim();
  const parts = label
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean);

  return {
    id: 'chris-4-freeastroapi-fixture',
    name: String(meta.name || 'Chris 4 (FreeAstroAPI V2)'),
    short_name: 'Chris 4 (FA)',
    is_default: false,
    birth_date: String(meta.birthDate || '1985-12-25'),
    birth_time: String(meta.birthTime || '04:33:00'),
    birth_city: parts[0] || 'Bardhaman',
    birth_state: parts.length >= 3 ? parts[1] : 'West Bengal',
    birth_country: parts[parts.length - 1] || 'India',
    latitude: Number(loc.latitude ?? 23.25572),
    longitude: Number(loc.longitude ?? 87.85691),
    timezone_offset: Number(loc.timezoneOffset ?? 5.5),
    is_activated: true,
    updated_at: String(meta.generatedAt || '2026-11-27T07:42:40.005Z'),
    analytical_updated_at: String(meta.generatedAt || '2026-11-27T07:42:40.005Z'),
    chart_json: raw as unknown as CompiledChartData,
  };
}

function buildFreeAstroSyntheticBridgeInput(): SavedProfileBridgeInput {
  const raw = freeastroSyntheticLayerAJson as unknown as {
    captureMetadata?: { capturedAtUtc?: string };
    canonicalInput: CanonicalBirthInput;
    layerA: LayerARawProviderRecord;
  };
  const ci = raw.canonicalInput;
  const capturedAt = String(raw.captureMetadata?.capturedAtUtc || '2026-12-12T17:05:44.770Z');

  return {
    id: ci.profileId || 'synthetic-c2d-ujjain-19960320',
    name: ci.name || 'C2D Synthetic Equator-Tropic Reference',
    short_name: 'Synthetic Ujjain',
    is_default: false,
    birth_date: ci.birthDate,
    birth_time: ci.birthTime,
    birth_city: ci.city || 'Ujjain',
    birth_state: ci.state ?? null,
    birth_country: ci.country || 'India',
    latitude: ci.latitude,
    longitude: ci.longitude,
    timezone_offset: 5.5,
    is_activated: true,
    updated_at: capturedAt,
    analytical_updated_at: capturedAt,
    chart_json: null,
    canonical_layer_a_json: raw.layerA,
  };
}

const FIXTURE_ENTRIES: Record<WorkingNoteFixtureKey, BenchmarkFixtureEntry> = {
  astroway_chris4: (() => {
    const raw = astrowayChris4Json as unknown as {
      targetDateIso?: string;
      canonicalInput: CanonicalBirthInput;
      layerA: LayerARawProviderRecord;
      sourceStats?: { capturedAtUtc?: string };
    };
    return {
      metadata: {
        fixtureKey: 'astroway_chris4',
        label: 'Chris 4 — AstroWay Full Canonical Capture',
        description:
          'Sanitized AstroWay V1 capture (68/72 endpoints) with full 60-rupa Shadbala, Bhavabala, Jaimini, KP, K01–K10 & T01–T08.',
        expectedOrigin: 'full_canonical',
        defaultTargetDateIso: raw.targetDateIso || '2026-11-27',
        providerLabel: 'AstroWay V1 Capture (Sanitized)',
      },
      executionKind: 'astroway_layer_a',
      canonicalInput: raw.canonicalInput,
      layerA: raw.layerA,
      capturedAtUtc: String(raw.sourceStats?.capturedAtUtc || '2026-11-27T11:18:46.958Z'),
    };
  })(),
  freeastroapi_chris4_v2: {
    metadata: {
      fixtureKey: 'freeastroapi_chris4_v2',
      label: 'Chris 4 — FreeAstroAPI V2 Bridged Chart',
      description:
        'Sanitized Chris 4 compiled chart bridged through V2 local Canonical Strength, K01–K10, Q01–Q08 & T01–T08.',
      expectedOrigin: 'partial_bridged',
      defaultTargetDateIso: '2026-11-27',
      providerLabel: 'FreeAstroAPI V2 + Local Canonical Bridge',
    },
    executionKind: 'saved_profile_bridge',
    bridgeInput: buildChris4ChartBridgeInput(),
  },
  freeastroapi_synthetic_v2: (() => {
    const raw = freeastroSyntheticLayerAJson as unknown as { targetDateIso?: string };
    return {
      metadata: {
        fixtureKey: 'freeastroapi_synthetic_v2',
        label: 'Synthetic Equator-Tropic — FreeAstroAPI Layer A',
        description:
          'Non-personal 1996 March Equinox Ujjain synthetic reference with raw FreeAstroAPI Layer A (`vedic_calculate`, `western_natal`, `ephemeris`).',
        expectedOrigin: 'partial_bridged',
        defaultTargetDateIso: raw.targetDateIso || '2026-12-12',
        providerLabel: 'FreeAstroAPI V2 Layer A (Synthetic)',
      },
      executionKind: 'saved_profile_bridge',
      bridgeInput: buildFreeAstroSyntheticBridgeInput(),
    };
  })(),
};

const ORDERED_FIXTURE_KEYS: readonly WorkingNoteFixtureKey[] = [
  'astroway_chris4',
  'freeastroapi_chris4_v2',
  'freeastroapi_synthetic_v2',
];

export function isValidBenchmarkFixtureKey(key: string): key is WorkingNoteFixtureKey {
  return Object.prototype.hasOwnProperty.call(FIXTURE_ENTRIES, key);
}

/**
 * Returns privacy-safe fixture display metadata (no coordinates or raw provider payloads).
 */
export function listBenchmarkFixtures(): BenchmarkFixtureMetadata[] {
  return ORDERED_FIXTURE_KEYS.map((key) => ({ ...FIXTURE_ENTRIES[key].metadata }));
}

export function getBenchmarkFixtureEntry(fixtureKey: string): BenchmarkFixtureEntry | null {
  if (!isValidBenchmarkFixtureKey(fixtureKey)) {
    return null;
  }
  return FIXTURE_ENTRIES[fixtureKey];
}
