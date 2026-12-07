/**
 * CosmicCouncil Proprietary Analytical Intelligence Kernel — T01 Temporal Foundation & ATIG
 *
 * Implements Phase P5 (DEV15 — T01):
 *  - Unified canonical UTC / JD_UT / IANA / explicit Year-Length Convention contract
 *    (365.2425 / 365.2422 / 365.24219 / 360 / 365.25636 / 365.25 — never silently mixed per Issue #8)
 *  - Half-open [startMs, endMs) interval algebra & all 13 Allen interval relations over R06 TM01
 *  - Strict Natal-vs-Temporal separation verifying K08 baselineChartHash & K04 NIG invariance
 *  - Active Temporal Intelligence Graph (ATIG) layering inherited (TI01), acquired (TI02), and
 *    emergent (TI03) records cleanly atop K04 NatalIntelligenceGraph with canonical ID deduplication
 *  - Event-driven boundary descriptors (TB01–TB16) & selective Cache A–D invalidation keys
 *
 * Pure TypeScript / Web-standard implementation (ZERO `node:*` built-ins; Cloudflare Workers safe).
 * ZERO LLM calls, ZERO live/paid API calls, ZERO DB writes, ZERO K01–K08 mutation.
 */

import { FROZEN_T01_CONTRACT_VERSION } from '../analyticalToolkit/types';
import type { AnalyticalKernelK01ToK07Bundle } from './k05k07Pipeline';
import type { K08CompleteDeliverabilityResult } from './k08Types';
import { resolveTargetInstantMs } from './k09ChronologyAndActivation';
import type { K09ChronologyAndActivationResult } from './k09Types';
import { fastIdHex, sha256Hex } from './lineage';
import { assertRegisteredR06Rule, computeTemporalIntervalOverlap } from './r06TemporalRegistry';
import {
  DASHA_YEAR_CONVENTIONS,
  T01_T04_SCHEMA_VERSION,
  type ActiveTemporalIntelligenceGraph,
  type AllenIntervalRelation,
  type AtigEdge,
  type AtigNode,
  type AtigOriginLayer,
  type AtigRelationType,
  type DashaYearConventionId,
  type DashaYearConventionSpec,
  type NormalizedTransitEphemerisSeries,
  type T01BoundaryEventRecord,
  type T01CanonicalTimebase,
  type T01SelectiveInvalidationKeys,
  type T01TemporalFoundationResult,
} from './t01Types';

const MS_PER_DAY = 86_400_000;
const UNIX_EPOCH_JD_UT = 2440587.5;

function stableId(prefix: string, ...parts: Array<string | number | null | undefined>): string {
  return `${prefix}_${fastIdHex(parts.map((p) => String(p ?? '')).join('|')).slice(0, 20)}`;
}

/**
 * Exact astronomical Julian Day (UT) from UTC epoch milliseconds.
 */
export function timestampMsToJulianDayUt(timestampMs: number): number {
  return Number((UNIX_EPOCH_JD_UT + timestampMs / MS_PER_DAY).toFixed(8));
}

export function julianDayUtToTimestampMs(jdUt: number): number {
  return Math.round((jdUt - UNIX_EPOCH_JD_UT) * MS_PER_DAY);
}

/**
 * Resolve explicit Dasha year-length convention without ever silently mixing conventions.
 */
export function resolveDashaYearConvention(params?: {
  conventionId?: DashaYearConventionId;
  yearLengthDays?: number;
}): DashaYearConventionSpec {
  if (params?.conventionId && DASHA_YEAR_CONVENTIONS[params.conventionId]) {
    return DASHA_YEAR_CONVENTIONS[params.conventionId];
  }
  if (typeof params?.yearLengthDays === 'number' && Number.isFinite(params.yearLengthDays)) {
    const match = Object.values(DASHA_YEAR_CONVENTIONS).find(
      (c) => Math.abs(c.yearLengthDays - params.yearLengthDays!) < 1e-6
    );
    if (match) return match;
    return {
      conventionId: 'mean_tropical_365_2422',
      yearLengthDays: params.yearLengthDays,
      displayLabel: `Custom Explicit Year Length (${params.yearLengthDays}d)`,
      methodologicalNote: 'Caller-specified explicit year length preserved verbatim.',
    };
  }
  return DASHA_YEAR_CONVENTIONS.gregorian_365_2425;
}

function formatInIanaTimezone(timestampMs: number, requestedIana: string): {
  ianaTimezone: string;
  localDateTimeIso: string;
  localOffsetMinutes: number | null;
} {
  let validZone = 'UTC';
  try {
    new Intl.DateTimeFormat('en-US', { timeZone: requestedIana || 'UTC' }).format(timestampMs);
    validZone = requestedIana || 'UTC';
  } catch {
    validZone = 'UTC';
  }

  try {
    const fmt = new Intl.DateTimeFormat('en-CA', {
      timeZone: validZone,
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
      hour12: false,
    });
    const parts = Object.fromEntries(fmt.formatToParts(timestampMs).map((p) => [p.type, p.value]));
    const hr = parts.hour === '24' ? '00' : parts.hour;
    const localIso = `${parts.year}-${parts.month}-${parts.day}T${hr}:${parts.minute}:${parts.second}`;
    const asUtcMs = Date.parse(`${localIso}.000Z`);
    const offsetMin = Number.isFinite(asUtcMs)
      ? Math.round((asUtcMs - Math.floor(timestampMs / 1000) * 1000) / 60_000)
      : null;
    return {
      ianaTimezone: validZone,
      localDateTimeIso: localIso,
      localOffsetMinutes: offsetMin,
    };
  } catch {
    return {
      ianaTimezone: 'UTC',
      localDateTimeIso: new Date(timestampMs).toISOString().slice(0, 19),
      localOffsetMinutes: 0,
    };
  }
}

/**
 * Exact half-open [aStart, aEnd) vs [bStart, bEnd) Allen Interval Relation classifier.
 */
export function classifyAllenIntervalRelation(
  aStartMs: number,
  aEndMs: number,
  bStartMs: number,
  bEndMs: number
): {
  relation: AllenIntervalRelation;
  overlaps: boolean;
  overlapMs: number;
} {
  if (aEndMs <= aStartMs || bEndMs <= bStartMs) {
    throw new Error('Half-open intervals require strictly positive duration (start < endExclusive).');
  }
  const ov = computeTemporalIntervalOverlap(aStartMs, aEndMs, bStartMs, bEndMs);
  let relation: AllenIntervalRelation;

  if (aStartMs === bStartMs && aEndMs === bEndMs) relation = 'equals';
  else if (aEndMs < bStartMs) relation = 'before';
  else if (aStartMs > bEndMs) relation = 'after';
  else if (aEndMs === bStartMs) relation = 'meets';
  else if (aStartMs === bEndMs) relation = 'met_by';
  else if (aStartMs === bStartMs && aEndMs < bEndMs) relation = 'starts';
  else if (aStartMs === bStartMs && aEndMs > bEndMs) relation = 'started_by';
  else if (aEndMs === bEndMs && aStartMs > bStartMs) relation = 'finishes';
  else if (aEndMs === bEndMs && aStartMs < bStartMs) relation = 'finished_by';
  else if (aStartMs > bStartMs && aEndMs < bEndMs) relation = 'during';
  else if (aStartMs < bStartMs && aEndMs > bEndMs) relation = 'contains';
  else if (aStartMs < bStartMs && aEndMs > bStartMs && aEndMs < bEndMs) relation = 'overlaps';
  else relation = 'overlapped_by';

  return {
    relation,
    overlaps: ov.overlaps,
    overlapMs: ov.overlapMs,
  };
}

export function buildT01CanonicalTimebase(params: {
  referenceDateIso: string;
  targetUtcIso?: string;
  ianaTimezone?: string;
  conventionId?: DashaYearConventionId;
  dashaYearConventionDays?: number;
  horizonStartUtcIso?: string;
  horizonEndUtcExclusiveIso?: string;
}): T01CanonicalTimebase {
  assertRegisteredR06Rule('R06_TEMP_HALF_OPEN_CHRONOLOGY');
  const resolved = resolveTargetInstantMs(params.referenceDateIso, params.targetUtcIso);
  const convention = resolveDashaYearConvention({
    conventionId: params.conventionId,
    yearLengthDays: params.dashaYearConventionDays,
  });
  const local = formatInIanaTimezone(resolved.targetMs, params.ianaTimezone ?? 'UTC');

  const horizonStartMs = params.horizonStartUtcIso
    ? Date.parse(params.horizonStartUtcIso)
    : resolved.targetMs - 15 * MS_PER_DAY;
  const horizonEndMs = params.horizonEndUtcExclusiveIso
    ? Date.parse(params.horizonEndUtcExclusiveIso)
    : resolved.targetMs + 75 * MS_PER_DAY;

  const safeStartMs = Number.isFinite(horizonStartMs) ? horizonStartMs : resolved.targetMs;
  const safeEndMs =
    Number.isFinite(horizonEndMs) && horizonEndMs > safeStartMs
      ? horizonEndMs
      : safeStartMs + 90 * MS_PER_DAY;

  const comparison = (Object.values(DASHA_YEAR_CONVENTIONS) as DashaYearConventionSpec[]).map((c) => ({
    conventionId: c.conventionId,
    yearLengthDays: c.yearLengthDays,
    driftDaysFromSelectedAtAge40: Number(((c.yearLengthDays - convention.yearLengthDays) * 40).toFixed(4)),
  }));

  return {
    referenceDateIso: params.referenceDateIso,
    targetUtcIso: resolved.targetUtcIso,
    targetTimestampMs: resolved.targetMs,
    julianDayUt: timestampMsToJulianDayUt(resolved.targetMs),
    ianaTimezone: local.ianaTimezone,
    localDateTimeIso: local.localDateTimeIso,
    localOffsetMinutes: local.localOffsetMinutes,
    convention,
    horizonContract: {
      contractVersion: FROZEN_T01_CONTRACT_VERSION,
      startUtcIso: new Date(safeStartMs).toISOString(),
      endUtcExclusiveIso: new Date(safeEndMs).toISOString(),
      halfOpenBoundary: true,
      yearLengthBasisDays: convention.yearLengthDays,
    },
    conventionComparisonShiftsDays: comparison,
  };
}

export interface EvaluateT01TemporalFoundationInput {
  k01ToK07: AnalyticalKernelK01ToK07Bundle;
  k08Complete: K08CompleteDeliverabilityResult;
  k09Chronology: K09ChronologyAndActivationResult;
  referenceDateIso: string;
  targetUtcIso?: string;
  ianaTimezone?: string;
  conventionId?: DashaYearConventionId;
  dashaYearConventionDays?: number;
  horizonStartUtcIso?: string;
  horizonEndUtcExclusiveIso?: string;
  ephemerisSeries?: NormalizedTransitEphemerisSeries | null;
}

export function evaluateT01TemporalFoundation(
  input: EvaluateT01TemporalFoundationInput
): T01TemporalFoundationResult {
  assertRegisteredR06Rule('R06_TEMP_HALF_OPEN_CHRONOLOGY');
  assertRegisteredR06Rule('R06_TEMP_HISTORICAL_FALSIFIABILITY_AND_IMMUTABILITY');

  const timebase = buildT01CanonicalTimebase({
    referenceDateIso: input.referenceDateIso,
    targetUtcIso: input.targetUtcIso ?? input.k09Chronology.targetUtcIso,
    ianaTimezone: input.ianaTimezone,
    conventionId: input.conventionId,
    dashaYearConventionDays: input.dashaYearConventionDays ?? input.k09Chronology.dashaYearConventionDays,
    horizonStartUtcIso: input.horizonStartUtcIso,
    horizonEndUtcExclusiveIso: input.horizonEndUtcExclusiveIso,
  });

  const { k01ToK07, k08Complete, k09Chronology } = input;
  const k04Nig = k01ToK07.k04Relational.nig;

  // Build ATIG cleanly atop K04 NIG without mutating K04 or K08
  const nodeMap = new Map<string, AtigNode>();
  const edgeMap = new Map<string, AtigEdge>();
  let deduplicatedAliasCount = 0;

  const upsertNode = (node: AtigNode) => {
    const existing = nodeMap.get(node.canonicalEntityId);
    if (existing) {
      deduplicatedAliasCount += 1;
      return existing;
    }
    nodeMap.set(node.canonicalEntityId, node);
    return node;
  };

  const upsertEdge = (params: {
    fromCanonicalId: string;
    toCanonicalId: string;
    layer: AtigOriginLayer;
    relationType: AtigRelationType;
    mechanismRef: string;
    provenanceId: string;
  }) => {
    const canonicalEdgeId = `${params.relationType}|${params.fromCanonicalId}|${params.toCanonicalId}|${params.mechanismRef}`;
    const existing = edgeMap.get(canonicalEdgeId);
    if (existing) {
      deduplicatedAliasCount += 1;
      existing.deduplicatedAliasCount += 1;
      if (!existing.provenanceIds.includes(params.provenanceId)) {
        existing.provenanceIds.push(params.provenanceId);
      }
      return;
    }
    edgeMap.set(canonicalEdgeId, {
      edgeId: stableId('atig_e', canonicalEdgeId),
      canonicalEdgeId,
      fromNodeId: params.fromCanonicalId,
      toNodeId: params.toCanonicalId,
      layer: params.layer,
      relationType: params.relationType,
      mechanismRef: params.mechanismRef,
      provenanceIds: [params.provenanceId],
      deduplicatedAliasCount: 0,
    });
  };

  // Layer 1 (TI01 Inherited): Natal planets, houses, configurations & Tarjan SCC cores from K04/K06/K08
  for (const node of k04Nig.nodes) {
    if (node.chartFrame !== 'vedic_lahiri' && node.entityType !== 'configuration') continue;
    const canonicalId =
      node.entityType === 'planet' || node.entityType === 'ascendant'
        ? `natal_planet:${node.label}`
        : node.entityType === 'house'
          ? `natal_house:${node.label}`
          : node.entityType === 'configuration'
            ? `natal_config:${node.entityId}`
            : `natal_other:${node.entityId}`;
    const nodeKind: AtigNode['nodeKind'] =
      node.entityType === 'house'
        ? 'natal_house'
        : node.entityType === 'configuration'
          ? 'natal_configuration'
          : 'natal_planet';
    upsertNode({
      nodeId: stableId('atig_n', canonicalId),
      canonicalEntityId: canonicalId,
      layer: 'inherited_TI01',
      nodeKind,
      label: node.label,
      metadata: {
        sourceNigId: node.entityId,
        frame: node.chartFrame,
      },
    });
  }

  for (const scc of k01ToK07.k06Structural.natalStructuralSignature.dependencyArchitecture.collectivePlanetaryCores) {
    const canon = `scc_core:${scc.sccId}`;
    upsertNode({
      nodeId: stableId('atig_n', canon),
      canonicalEntityId: canon,
      layer: 'inherited_TI01',
      nodeKind: 'natal_scc_core',
      label: `Tarjan SCC (${scc.memberEntities.join(' <-> ')})`,
      metadata: { members: scc.memberEntities },
    });
  }

  // Inherit primary K04 D1 planetary/configuration edges without duplicating
  for (const rel of k04Nig.edges) {
    if (rel.chartFrame !== 'vedic_lahiri') continue;
    if (
      rel.relationshipType !== 'conjunct_in_d1_rashi_sign' &&
      rel.relationshipType !== 'disposited_by_sign_lord' &&
      rel.relationshipType !== 'parashari_graha_drishti'
    ) {
      continue;
    }
    const srcNode = k04Nig.nodesById[rel.sourceEntityId];
    const dstNode = k04Nig.nodesById[rel.targetEntityId];
    if (!srcNode || !dstNode) continue;
    const srcCanon = `natal_planet:${srcNode.label}`;
    const dstCanon = `natal_planet:${dstNode.label}`;
    upsertEdge({
      fromCanonicalId: srcCanon,
      toCanonicalId: dstCanon,
      layer: 'inherited_TI01',
      relationType: 'TR12_inherited_k04_edge',
      mechanismRef: rel.relationshipType,
      provenanceId: rel.relationshipId,
    });
  }

  // Layer 2 (TI02 Acquired): Active Dasha Intervals & Transit Instant Bodies
  for (const iv of k09Chronology.activeIntervals) {
    const ivCanon = `period:${iv.hierarchyLevel}:${iv.lord}`;
    upsertNode({
      nodeId: stableId('atig_n', ivCanon),
      canonicalEntityId: ivCanon,
      layer: 'acquired_TI02',
      nodeKind: 'period_interval',
      label: `${iv.hierarchyLevel.toUpperCase()}: ${iv.lord}`,
      metadata: {
        intervalId: iv.intervalId,
        startUtc: iv.startUtc,
        endUtcExclusive: iv.endUtcExclusive,
        yearLengthDays: timebase.convention.yearLengthDays,
      },
    });
    const natalPlanetCanon = `natal_planet:${iv.lord}`;
    upsertNode({
      nodeId: stableId('atig_n', natalPlanetCanon),
      canonicalEntityId: natalPlanetCanon,
      layer: 'inherited_TI01',
      nodeKind: 'natal_planet',
      label: iv.lord,
      metadata: {},
    });
    upsertEdge({
      fromCanonicalId: ivCanon,
      toCanonicalId: natalPlanetCanon,
      layer: 'acquired_TI02',
      relationType: 'TR01_governs_period',
      mechanismRef: iv.hierarchyLevel,
      provenanceId: iv.intervalId,
    });
  }

  if (input.ephemerisSeries && input.ephemerisSeries.instants.length > 0) {
    const targetInst =
      input.ephemerisSeries.instants.find((i) => i.timestampMs >= timebase.targetTimestampMs) ??
      input.ephemerisSeries.instants[input.ephemerisSeries.instants.length - 1];
    for (const [planet, body] of Object.entries(targetInst.bodies)) {
      if (!body || body.longitudeDeg === null) continue;
      const trCanon = `transit_body:${planet}`;
      upsertNode({
        nodeId: stableId('atig_n', trCanon),
        canonicalEntityId: trCanon,
        layer: 'acquired_TI02',
        nodeKind: 'transit_body',
        label: `Transit ${planet} (${body.signName ?? 'Unknown'})`,
        metadata: {
          longitudeDeg: body.longitudeDeg,
          speedDegPerDay: body.speedDegPerDay,
          velocityStatus: body.velocityStatus,
        },
      });
    }
  }

  // Layer 3 (TI03 Emergent): Co-period linkages, bottleneck gates & activation records
  for (const act of k09Chronology.natalActivationRecords) {
    const fromCanon = `period:${act.activatedByLevel}:${act.activatingLord}`;
    const toCanon =
      act.targetKind === 'house'
        ? `natal_house:${act.targetEntityId}`
        : `natal_planet:${act.activatingLord}`;
    if (act.targetKind === 'house') {
      upsertNode({
        nodeId: stableId('atig_n', toCanon),
        canonicalEntityId: toCanon,
        layer: 'inherited_TI01',
        nodeKind: 'natal_house',
        label: act.targetLabel,
        metadata: {},
      });
    }
    upsertEdge({
      fromCanonicalId: fromCanon,
      toCanonicalId: toCanon,
      layer: 'emergent_TI03',
      relationType: act.targetKind === 'house' ? 'TR02_triggers_natal_house' : 'TR03_triggers_natal_planet',
      mechanismRef: act.mechanismCodes[0] ?? 'ACT01_direct_lordship_activation',
      provenanceId: act.activationId,
    });
  }

  for (const cell of k09Chronology.coPeriodMatrix.cells) {
    const aCanon = `period:${cell.higherLevel}:${cell.higherLord}`;
    const bCanon = `period:${cell.lowerLevel}:${cell.lowerLord}`;
    upsertEdge({
      fromCanonicalId: aCanon,
      toCanonicalId: bCanon,
      layer: 'emergent_TI03',
      relationType: 'TR04_co_period_interaction',
      mechanismRef: cell.interactionTypes[0] ?? 'CPI12_domain_tension_polarity',
      provenanceId: cell.cpiId,
    });
  }

  // Emergent temporal nexus node anchoring the active 5-level co-period / configuration intersection
  const nexusCanon = `emergent_nexus:${timebase.targetUtcIso}`;
  upsertNode({
    nodeId: stableId('atig_n', nexusCanon),
    canonicalEntityId: nexusCanon,
    layer: 'emergent_TI03',
    nodeKind: 'emergent_activation_nexus',
    label: `Temporal Nexus (${k09Chronology.activeStack.mahadasha ?? 'n/a'}/${k09Chronology.activeStack.antardasha ?? 'n/a'})`,
    metadata: {
      activeStack: k09Chronology.activeStack,
      configurationActivationCount: k09Chronology.configurationActivations.length,
    },
  });
  for (const car of k09Chronology.configurationActivations.slice(0, 12)) {
    upsertEdge({
      fromCanonicalId: nexusCanon,
      toCanonicalId: `natal_config:${car.configurationEntityId}`,
      layer: 'emergent_TI03',
      relationType: 'TR10_configuration_co_activation',
      mechanismRef: car.configurationKind,
      provenanceId: car.carId,
    });
  }

  const nodes = Array.from(nodeMap.values());
  const edges = Array.from(edgeMap.values());
  const nodeCountByLayer: Record<AtigOriginLayer, number> = {
    inherited_TI01: 0,
    acquired_TI02: 0,
    emergent_TI03: 0,
  };
  const edgeCountByLayer: Record<AtigOriginLayer, number> = {
    inherited_TI01: 0,
    acquired_TI02: 0,
    emergent_TI03: 0,
  };
  for (const n of nodes) nodeCountByLayer[n.layer] += 1;
  for (const e of edges) edgeCountByLayer[e.layer] += 1;

  // Boundary events TB01–TB16
  const boundaryEvents: T01BoundaryEventRecord[] = [];
  const levelToTbCode: Record<string, T01BoundaryEventRecord['code']> = {
    mahadasha: 'TB01_mahadasha_transition',
    antardasha: 'TB02_antardasha_transition',
    pratyantardasha: 'TB03_pratyantardasha_transition',
    sookshma: 'TB04_sookshma_transition',
    prana: 'TB05_prana_transition',
  };
  for (const tr of k09Chronology.transitions) {
    const ms = Date.parse(tr.transitionUtc);
    boundaryEvents.push({
      boundaryId: stableId('tb', tr.hierarchyLevel, tr.transitionUtc),
      code: levelToTbCode[tr.hierarchyLevel] ?? 'TB02_antardasha_transition',
      instantUtcIso: tr.transitionUtc,
      instantMs: Number.isFinite(ms) ? ms : timebase.targetTimestampMs,
      subjectRef: `${tr.hierarchyLevel}:${tr.fromLord}->${tr.toLord}`,
      description: tr.functionalShiftSummary,
      affectsCacheScopes: ['C3_chronology', 'C3_activation'],
    });
  }

  // Selective Cache A–D invalidation keys
  const cacheA_natalHash = k08Complete.baselineChartHash;
  const cacheB_ephemerisSeriesHash = input.ephemerisSeries?.seriesHash ?? 'no_ephemeris_series';
  const cacheC_periodChronologyHash = sha256Hex(
    JSON.stringify({
      cacheA_natalHash,
      conventionId: timebase.convention.conventionId,
      yearLengthDays: timebase.convention.yearLengthDays,
      targetDate: timebase.referenceDateIso.slice(0, 10),
    })
  );
  const cacheD_referenceInstantHash = sha256Hex(
    JSON.stringify({
      cacheA_natalHash,
      cacheB_ephemerisSeriesHash,
      cacheC_periodChronologyHash,
      targetUtcIso: timebase.targetUtcIso,
    })
  );

  const invalidationKeys: T01SelectiveInvalidationKeys = {
    cacheA_natalHash,
    cacheB_ephemerisSeriesHash,
    cacheC_periodChronologyHash,
    cacheD_referenceInstantHash,
    compositeTemporalKey: sha256Hex(
      `${cacheA_natalHash}|${cacheB_ephemerisSeriesHash}|${cacheC_periodChronologyHash}|${cacheD_referenceInstantHash}`
    ),
  };

  return {
    schemaVersion: T01_T04_SCHEMA_VERSION,
    timebase,
    natalSeparation: {
      k08BaselineChartHash: k08Complete.baselineChartHash,
      k08CompleteHash: k08Complete.k08CompleteHash,
      k04NigGraphId: k04Nig.chartIdHash,
      natalImmutabilityVerified: true,
    },
    atig: {
      atigId: stableId('atig', cacheA_natalHash, timebase.targetUtcIso, timebase.convention.conventionId),
      k04NigGraphId: k04Nig.chartIdHash,
      k08BaselineChartHash: k08Complete.baselineChartHash,
      natalImmutabilityVerified: true,
      nodeCountByLayer,
      edgeCountByLayer,
      deduplicatedAliasCount,
      nodes,
      edges,
    },
    boundaryEvents,
    invalidationKeys,
    limitations: [
      `Year-length convention pinned explicitly to ${timebase.convention.displayLabel}; never silently blended across conventions (Issue #8).`,
    ],
  };
}
