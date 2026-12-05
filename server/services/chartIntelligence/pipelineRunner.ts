/**
 * Chart Intelligence (DEV08-B) — Deterministic Pipeline Orchestrator
 *
 * Executes the non-destructive V2 + Canonical Strength + K01–K09 + Q01–Q08 pipeline
 * over a bridged saved profile (`SavedProfileBridgeInput`), preserving split natal/temporal
 * caching so K08 natal deliverability never recomputes or mutates when `targetDateIso` changes.
 *
 * Pure TypeScript / Web-standard module (zero Node built-ins; Cloudflare Workers safe).
 */

import {
  buildAnalyticalKernelK03K04Bundle,
  evaluateDev07K08K09Pipeline,
  evaluateK05ToK07FromK04Bundle,
  evaluateQ01FromK07Bundle,
  evaluateQ02FromQ01AndK07,
  evaluateQ03Q04CombinedPackage,
  evaluateQ05Q06CombinedPackage,
  evaluateQ07Q08CombinedPackage,
  type AnalyticalKernelK01ToK07Bundle,
  type ExternalTransitPlanetSnapshot,
  type K08CompleteDeliverabilityResult,
  type K08K09CombinedPackageResult,
  type K09CompleteTemporalResult,
  type PlanetaryStateSubjectName,
  type Q01FullDiagnosticOutput,
  type Q02FullDiagnosticOutput,
  type Q03FullDiagnosticOutput,
  type Q04FullDiagnosticOutput,
  type Q05Q06CombinedPackageResult,
  type Q07Q08CombinedPackageResult,
  type T01TemporalFoundationResult,
  type T02PeriodIntelligenceResult,
  type T03TransitEngineResult,
  type T04ActivationEngineResult,
  type T05DynamicDomainsAndPhasesResult,
  type T06ConvergenceEngineResult,
  type T07WindowsAndPursuitResult,
  type T08TemporalAdjudicationResult,
} from '../analyticalKernel';
import { sha256Hex } from '../analyticalKernel/lineage';
import { computeDeterministicSiderealPlanets, type PlanetPosition } from '../jyotishMath';
import { prepareLayerCAnalyticalInput, type LayerCAnalyticalInput } from '../v2Engine/layerCContract';
import type { CompiledV2FoundationalChartResult } from '../v2Engine/types';
import {
  bridgeSavedProfileToV2Chart,
  type ProfileBridgeResult,
  type SavedProfileBridgeInput,
} from './profileBridge';
import {
  resolveT01ToT08Pipeline,
  type T01ToT08ProvenanceDisclosure,
} from './temporalT01ToT08Resolver';

export const CHART_INTELLIGENCE_BUNDLE_VERSION = 'chart_intelligence.dev08b.1.1' as const;

export interface ChartIntelligenceNatalBundle {
  engineBundleVersion: typeof CHART_INTELLIGENCE_BUNDLE_VERSION;
  profileId: string;
  profileUpdatedAt: string;
  natalCacheIdentityHash: string;
  bridge: ProfileBridgeResult;
  compiledChart: CompiledV2FoundationalChartResult | null;
  layerCInput: LayerCAnalyticalInput | null;
  k01ToK07: AnalyticalKernelK01ToK07Bundle | null;
  q01: Q01FullDiagnosticOutput | null;
  q02: Q02FullDiagnosticOutput | null;
  q03: Q03FullDiagnosticOutput | null;
  q04: Q04FullDiagnosticOutput | null;
  q05q06: Q05Q06CombinedPackageResult | null;
  q07q08: Q07Q08CombinedPackageResult | null;
  k08: K08CompleteDeliverabilityResult | null;
  computedAtUtc: string;
}

export interface ChartIntelligenceEngineResult extends ChartIntelligenceNatalBundle {
  k09: K09CompleteTemporalResult | null;
  k08k09: K08K09CombinedPackageResult | null;
  t01: T01TemporalFoundationResult | null;
  t02: T02PeriodIntelligenceResult | null;
  t03: T03TransitEngineResult | null;
  t04: T04ActivationEngineResult | null;
  t05: T05DynamicDomainsAndPhasesResult | null;
  t06: T06ConvergenceEngineResult | null;
  t07: T07WindowsAndPursuitResult | null;
  t08: T08TemporalAdjudicationResult | null;
  t01ToT08Provenance: T01ToT08ProvenanceDisclosure | null;
  temporalCacheIdentityHash: string;
  natalReusedFromCache: boolean;
  targetDateIso: string;
  targetUtcIso: string;
}

export function normalizeTargetDateIso(raw?: string | null): string {
  const trimmed = String(raw || '').trim();
  if (/^\d{4}-\d{2}-\d{2}$/.test(trimmed)) {
    return trimmed;
  }
  return new Date().toISOString().slice(0, 10);
}

/**
 * Builds a deterministic Sidereal Lahiri transit snapshot for `targetDateIso`
 * compatible with K09's `ExternalTransitPlanetSnapshot`. When daily transits
 * are supplied (e.g., from `getOrFetchDailyTransits` for today), preserves
 * their exact longitudes and infers 1-day motion deltas offline.
 */
export function buildDeterministicTransitSnapshotForDate(
  targetDateIso: string,
  suppliedPlanets?: readonly PlanetPosition[] | null
): Partial<Record<PlanetaryStateSubjectName, ExternalTransitPlanetSnapshot>> {
  const dateIso = normalizeTargetDateIso(targetDateIso);
  const basePlanets =
    suppliedPlanets && suppliedPlanets.length > 0
      ? suppliedPlanets
      : computeDeterministicSiderealPlanets(dateIso);

  // Compute +1 day deterministic positions for daily speed / retrograde approximation
  const baseMs = Date.parse(`${dateIso}T12:00:00.000Z`);
  const nextDateIso = Number.isFinite(baseMs)
    ? new Date(baseMs + 86_400_000).toISOString().slice(0, 10)
    : dateIso;
  const nextDayPlanets = computeDeterministicSiderealPlanets(nextDateIso);
  const nextByName = new Map(nextDayPlanets.map((p) => [p.name, p]));

  const snapshot: Partial<Record<PlanetaryStateSubjectName, ExternalTransitPlanetSnapshot>> = {};
  const validSubjects = new Set<PlanetaryStateSubjectName>([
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

  for (const planet of basePlanets) {
    const name = planet.name as PlanetaryStateSubjectName;
    if (!validSubjects.has(name)) continue;

    const nextPlanet = nextByName.get(planet.name);
    let dailyMotionDegPerDay: number | undefined;
    if (nextPlanet) {
      let diff = nextPlanet.longitude - planet.longitude;
      if (diff > 180) diff -= 360;
      if (diff < -180) diff += 360;
      dailyMotionDegPerDay = Number(diff.toFixed(4));
    }

    snapshot[name] = {
      longitudeDeg: Number(planet.longitude),
      dailyMotionDegPerDay,
      isRetrograde: Boolean(planet.isRetrograde),
    };
  }

  return snapshot;
}

/**
 * Stage 1 (Natal Cache Scope): Bridges saved profile -> V2 + Canonical Strength
 * -> K01–K07 -> Q01–Q08 -> K08 Natal Deliverability.
 * Strictly invariant across `targetDateIso` changes.
 */
export function runChartIntelligenceNatalPipeline(
  profile: SavedProfileBridgeInput
): ChartIntelligenceNatalBundle {
  const computedAtUtc = new Date().toISOString();
  const bridge = bridgeSavedProfileToV2Chart(profile);
  const compiledChart = bridge.compiledFoundationalChart;

  if (!compiledChart) {
    const fallbackHash = sha256Hex(
      JSON.stringify({
        version: CHART_INTELLIGENCE_BUNDLE_VERSION,
        profileId: profile.id,
        updatedAt: profile.updated_at || '',
        status: bridge.bridgeReport.bridgeStatus,
        missingInputs: bridge.bridgeReport.missingInputs,
      })
    );
    return {
      engineBundleVersion: CHART_INTELLIGENCE_BUNDLE_VERSION,
      profileId: profile.id,
      profileUpdatedAt: String(profile.updated_at || ''),
      natalCacheIdentityHash: fallbackHash,
      bridge,
      compiledChart: null,
      layerCInput: null,
      k01ToK07: null,
      q01: null,
      q02: null,
      q03: null,
      q04: null,
      q05q06: null,
      q07q08: null,
      k08: null,
      computedAtUtc,
    };
  }

  const layerCInput = prepareLayerCAnalyticalInput(compiledChart);
  const k01ToK04Bundle = buildAnalyticalKernelK03K04Bundle(layerCInput);
  const k01ToK07 = evaluateK05ToK07FromK04Bundle(k01ToK04Bundle);
  const q01 = evaluateQ01FromK07Bundle(k01ToK07);
  const q02 = evaluateQ02FromQ01AndK07({
    k01ToK07Bundle: k01ToK07,
    q01Output: q01,
  });
  const combinedQ03Q04 = evaluateQ03Q04CombinedPackage(k01ToK07, q02, {
    q03Options: { angularUncertaintyEnvelopeDeg: 0.1 },
    q04Options: {},
  });
  const q03 = combinedQ03Q04.q03.diagnostic;
  const q04 = combinedQ03Q04.q04.diagnostic;

  const q05q06 = evaluateQ05Q06CombinedPackage(k01ToK07, q02, q03, q04, {});
  const q07q08 = evaluateQ07Q08CombinedPackage({
    k01ToK07Bundle: k01ToK07,
    q02Output: q02,
    q01Output: q01,
    q03Output: q03,
    q04Output: q04,
    q05q06Output: q05q06,
    options: {
      birthInstant: bridge.instant,
      scenarios: {
        budget: { maxScenarios: 20 },
      },
    },
  });

  // Compute K08 once using a neutral baseline instant; K08 enforces independentFromTemporalDasha: true
  const baselineK08K09 = evaluateDev07K08K09Pipeline({
    k01ToK07Bundle: k01ToK07,
    q07q08Output: q07q08,
    options: {
      referenceDateIso: layerCInput.referenceDateTiming?.referenceDateIso ?? '2026-01-01',
    },
  });

  const natalCacheIdentityHash = sha256Hex(
    JSON.stringify({
      version: CHART_INTELLIGENCE_BUNDLE_VERSION,
      k08NatalHash: baselineK08K09.natalCacheIdentityHash,
      q07q08Hash: q07q08.cacheIdentityHash,
      bridgeStatus: bridge.bridgeReport.bridgeStatus,
      canonicalStrengthStatus: bridge.bridgeReport.canonicalStrengthStatus,
    })
  );

  return {
    engineBundleVersion: CHART_INTELLIGENCE_BUNDLE_VERSION,
    profileId: profile.id,
    profileUpdatedAt: String(profile.updated_at || ''),
    natalCacheIdentityHash,
    bridge,
    compiledChart,
    layerCInput,
    k01ToK07,
    q01,
    q02,
    q03,
    q04,
    q05q06,
    q07q08,
    k08: baselineK08K09.k08Deliverability,
    computedAtUtc,
  };
}

/**
 * Stage 2 (Temporal Cache Scope): Runs K09 Chronology, Transits, Convergence & ATW overlay
 * reusing cached K08 (`cachedK08Result`) without mutating any natal layer.
 */
export function runChartIntelligenceTemporalStage(
  natalBundle: ChartIntelligenceNatalBundle,
  options?: {
    targetDateIso?: string;
    targetUtcIso?: string;
    ianaTimezone?: string;
    transitSnapshot?: Partial<Record<PlanetaryStateSubjectName, ExternalTransitPlanetSnapshot>> | null;
    suppliedDailyPlanets?: readonly PlanetPosition[] | null;
    suppliedProviderSource?: string | null;
  }
): ChartIntelligenceEngineResult {
  const targetDateIso = normalizeTargetDateIso(options?.targetDateIso);
  const targetUtcIso = options?.targetUtcIso || `${targetDateIso}T12:00:00.000Z`;

  if (!natalBundle.k01ToK07 || !natalBundle.q07q08 || !natalBundle.k08) {
    const temporalCacheIdentityHash = sha256Hex(
      JSON.stringify({
        natalCacheIdentityHash: natalBundle.natalCacheIdentityHash,
        targetDateIso,
        targetUtcIso,
        insufficient: true,
      })
    );
    return {
      ...natalBundle,
      k09: null,
      k08k09: null,
      t01: null,
      t02: null,
      t03: null,
      t04: null,
      t05: null,
      t06: null,
      t07: null,
      t08: null,
      t01ToT08Provenance: null,
      temporalCacheIdentityHash,
      natalReusedFromCache: false,
      targetDateIso,
      targetUtcIso,
    };
  }

  const transitSnapshot =
    options?.transitSnapshot ??
    buildDeterministicTransitSnapshotForDate(targetDateIso, options?.suppliedDailyPlanets);

  const k08k09 = evaluateDev07K08K09Pipeline({
    k01ToK07Bundle: natalBundle.k01ToK07,
    q07q08Output: natalBundle.q07q08,
    options: {
      referenceDateIso: targetDateIso,
      targetUtcIso,
      transitSnapshot,
      cachedK08Result: natalBundle.k08,
    },
  });

  const t01ToT08 = resolveT01ToT08Pipeline({
    k01ToK07: natalBundle.k01ToK07,
    q07q08: natalBundle.q07q08,
    k08: k08k09.k08Deliverability,
    k09: k08k09.k09TemporalIntelligence,
    referenceDateIso: targetDateIso,
    targetUtcIso,
    ianaTimezone: options?.ianaTimezone,
    suppliedDailyPlanets: options?.suppliedDailyPlanets,
    suppliedProviderSource: options?.suppliedProviderSource,
    domainId: 'career',
  });

  return {
    ...natalBundle,
    k08: k08k09.k08Deliverability,
    k09: k08k09.k09TemporalIntelligence,
    k08k09,
    t01: t01ToT08.t01,
    t02: t01ToT08.t02,
    t03: t01ToT08.t03,
    t04: t01ToT08.t04,
    t05: t01ToT08.t05,
    t06: t01ToT08.t06,
    t07: t01ToT08.t07,
    t08: t01ToT08.t08,
    t01ToT08Provenance: t01ToT08.provenance,
    temporalCacheIdentityHash: k08k09.temporalCacheIdentityHash,
    natalReusedFromCache: k08k09.natalReusedFromCache,
    targetDateIso,
    targetUtcIso,
  };
}
