/**
 * CosmicCouncil Proprietary Analytical Intelligence Kernel — K09 Chronology & Activation Engine
 *
 * Implements Capabilities TI01–TI08, TI12, TI16 (partial transitions):
 *  - TI01: Exact half-open [startUtc, endUtcExclusive) chronological intervals & year-length disclosure
 *  - TI02: 5-Level Vimshottari Hierarchy (MD -> AD -> PD -> Sookshma -> Prana) + Provider Reconciliation
 *  - TI03: Temporal Authority Profiles (TA01–TA08) strictly separated from natal health/capacity
 *  - TI04: Period-Lord Intelligence Dossiers (PLID) preserving K08 per-responsibility isolation
 *  - TI05: Co-Period Interaction Matrix (CPI01–CPI12) across active pairs
 *  - TI06: Natal Activation Graph (NAG, ACT01–ACT10) with Tarjan SCC cycle-damping safeguard (TM11)
 *  - TI07: Configuration Activation Records (CAR) separating Yogas & Doshas
 *  - TI08: Dependency & Bottleneck Activation Map
 *  - TI12: Multi-Clock Timing Registry (strictly isolated clocks; zero cross-system blending)
 *  - TI16: Adjacent Upcoming Transition Radar & Persistence Profiles
 *
 * Pure TypeScript / Web-standard implementation (ZERO `node:*` built-ins; Cloudflare Workers safe).
 * ZERO LLM calls, ZERO live/paid API calls, ZERO database writes, ZERO mutation of K01–K08 or Q01–Q08.
 */

import { normalizeDeg, SIGNS, VIMSHOTTARI_ORDER } from '../jyotishMath';
import type { AnalyticalKernelK01ToK07Bundle } from './k05k07Pipeline';
import type { K08CompleteDeliverabilityResult } from './k08Types';
import { fastIdHex, sha256Hex } from './lineage';
import type { Q07Q08CombinedPackageResult } from './q07q08Pipeline';
import { assertRegisteredR06Rule } from './r06TemporalRegistry';
import {
  K09_ENGINE_VERSION,
  K09_SCHEMA_VERSION,
  R06_TEMPORAL_REGISTRY_VERSION,
  type CoPeriodInteractionCell,
  type CoPeriodInteractionType,
  type CoPeriodPlanetaryFriendshipProfile,
  type ConfigurationActivationRecord,
  type DashaHierarchyLevel,
  type DependencyActivationRecord,
  type K09ChronologyAndActivationResult,
  type NatalActivationGraphProjection,
  type NatalActivationMechanismCode,
  type PeriodLordIntelligenceDossier,
  type PeriodLordInteractionMatrix,
  type PersistenceProfileRecord,
  type TemporalActivationRecord,
  type TemporalAuthorityCode,
  type TemporalAuthorityProfile,
  type TemporalClockRegistryEntry,
  type TemporalIntervalRecord,
  type TemporalTransitionRecord,
} from './k09Types';
import type { DeliverabilityOrientation } from './k08Types';
import type { PlanetaryStateSubjectName } from './types';

export interface EvaluateK09ChronologyInput {
  k01ToK07: AnalyticalKernelK01ToK07Bundle;
  q07q08: Q07Q08CombinedPackageResult;
  k08Complete: K08CompleteDeliverabilityResult;
  referenceDateIso: string;
  targetUtcIso?: string;
  /** Default: 365.24219 mean tropical days per year (TM01/TI01 disclosed explicit basis) */
  dashaYearConventionDays?: number;
  /** Optional Moon longitude offset or birth-time shift for TI18 sensitivity scenarios */
  moonLongitudeOverrideDeg?: number;
  birthTimestampOffsetMs?: number;
}

const MS_PER_DAY = 86_400_000;
export const DEFAULT_DASHA_YEAR_DAYS = 365.24219;

const NATURAL_BENEFICS = new Set<PlanetaryStateSubjectName>(['Jupiter', 'Venus', 'Mercury', 'Moon']);
const NATURAL_MALEFICS = new Set<PlanetaryStateSubjectName>(['Saturn', 'Mars', 'Rahu', 'Ketu', 'Sun']);

// Classical Parashari Naisargika Maitri (Natural Friendship) pairs
const NATURAL_FRIENDS: Readonly<Record<string, readonly string[]>> = {
  Sun: ['Moon', 'Mars', 'Jupiter'],
  Moon: ['Sun', 'Mercury'],
  Mars: ['Sun', 'Moon', 'Jupiter'],
  Mercury: ['Sun', 'Venus'],
  Jupiter: ['Sun', 'Moon', 'Mars'],
  Venus: ['Mercury', 'Saturn'],
  Saturn: ['Mercury', 'Venus'],
  Rahu: ['Venus', 'Saturn', 'Mercury'],
  Ketu: ['Mars', 'Jupiter'],
};

const NATURAL_ENEMIES: Readonly<Record<string, readonly string[]>> = {
  Sun: ['Venus', 'Saturn'],
  Moon: [],
  Mars: ['Mercury'],
  Mercury: ['Moon'],
  Jupiter: ['Mercury', 'Venus'],
  Venus: ['Sun', 'Moon'],
  Saturn: ['Sun', 'Moon', 'Mars'],
  Rahu: ['Sun', 'Moon', 'Mars'],
  Ketu: ['Sun', 'Moon'],
};

function getNaturalDirection(a: string, b: string): 'friend' | 'neutral' | 'enemy' | 'self' {
  if (a === b) return 'self';
  if (NATURAL_FRIENDS[a]?.includes(b)) return 'friend';
  if (NATURAL_ENEMIES[a]?.includes(b)) return 'enemy';
  return 'neutral';
}

function getTatkalikaDirection(
  signIdxA: number | null,
  signIdxB: number | null,
  samePlanet: boolean
): 'friend' | 'enemy' | 'self' | 'unavailable' {
  if (samePlanet) return 'self';
  if (signIdxA === null || signIdxB === null) return 'unavailable';
  const relHouse = ((signIdxB - signIdxA + 12) % 12) + 1;
  return [2, 3, 4, 10, 11, 12].includes(relHouse) ? 'friend' : 'enemy';
}

function combinePanchadha(
  natural: 'friend' | 'neutral' | 'enemy' | 'self',
  tatkalika: 'friend' | 'enemy' | 'self' | 'unavailable'
): 'adhi_mitra' | 'mitra' | 'sama' | 'shatru' | 'adhi_shatru' | 'self' | 'unavailable' {
  if (natural === 'self') return 'self';
  if (tatkalika === 'unavailable') return 'unavailable';
  const nVal = natural === 'friend' ? 1 : natural === 'enemy' ? -1 : 0;
  const tVal = tatkalika === 'friend' ? 1 : -1;
  const sum = nVal + tVal;
  if (sum >= 2) return 'adhi_mitra';
  if (sum === 1) return 'mitra';
  if (sum === 0) return 'sama';
  if (sum === -1) return 'shatru';
  return 'adhi_shatru';
}

function evaluateCoPeriodFriendship(
  aLord: string,
  bLord: string,
  d1SignIndexByPlanet: ReadonlyMap<string, number>
): CoPeriodPlanetaryFriendshipProfile {
  const same = aLord === bLord;
  const naturalAtoB = getNaturalDirection(aLord, bLord);
  const naturalBtoA = getNaturalDirection(bLord, aLord);

  let naturalRelation: CoPeriodPlanetaryFriendshipProfile['naturalRelation'];
  if (same) naturalRelation = 'self';
  else if (naturalAtoB === 'friend' && naturalBtoA === 'friend') naturalRelation = 'mutual_friend';
  else if (naturalAtoB === 'enemy' && naturalBtoA === 'enemy') naturalRelation = 'mutual_enemy';
  else if (
    (naturalAtoB === 'friend' && naturalBtoA === 'enemy') ||
    (naturalAtoB === 'enemy' && naturalBtoA === 'friend')
  ) {
    naturalRelation = 'mixed_friend_enemy';
  } else if (naturalAtoB === 'friend' || naturalBtoA === 'friend') {
    naturalRelation = 'one_way_friend';
  } else if (naturalAtoB === 'enemy' || naturalBtoA === 'enemy') {
    naturalRelation = 'one_way_enemy';
  } else {
    naturalRelation = 'neutral';
  }

  const sA = d1SignIndexByPlanet.get(aLord) ?? null;
  const sB = d1SignIndexByPlanet.get(bLord) ?? null;
  const tatkalikaAtoB = getTatkalikaDirection(sA, sB, same);
  const tatkalikaBtoA = getTatkalikaDirection(sB, sA, same);

  return {
    naturalAtoB,
    naturalBtoA,
    naturalRelation,
    tatkalikaAtoB,
    tatkalikaBtoA,
    panchadhaAtoB: combinePanchadha(naturalAtoB, tatkalikaAtoB),
    panchadhaBtoA: combinePanchadha(naturalBtoA, tatkalikaBtoA),
  };
}

function stableId(prefix: string, ...parts: Array<string | number | null | undefined>): string {
  return `${prefix}_${fastIdHex(parts.map((p) => String(p ?? '')).join('|')).slice(0, 20)}`;
}

export function resolveTargetInstantMs(referenceDateIso: string, targetUtcIso?: string): {
  targetMs: number;
  targetUtcIso: string;
} {
  if (targetUtcIso) {
    const parsed = Date.parse(targetUtcIso);
    if (Number.isFinite(parsed)) {
      return { targetMs: parsed, targetUtcIso: new Date(parsed).toISOString() };
    }
  }
  const isoCandidate = referenceDateIso.includes('T')
    ? referenceDateIso
    : `${referenceDateIso.slice(0, 10)}T12:00:00.000Z`;
  const parsed = Date.parse(isoCandidate);
  const ms = Number.isFinite(parsed) ? parsed : Date.UTC(2026, 10, 27, 12, 0, 0);
  return { targetMs: ms, targetUtcIso: new Date(ms).toISOString() };
}

interface SubIntervalNode {
  lord: PlanetaryStateSubjectName;
  startMs: number;
  endMs: number;
}

function buildVimshottariSubIntervals(
  parentLord: PlanetaryStateSubjectName,
  parentStartMs: number,
  parentEndMs: number
): SubIntervalNode[] {
  const startIdx = VIMSHOTTARI_ORDER.findIndex((o) => o.lord === parentLord);
  const safeStartIdx = startIdx >= 0 ? startIdx : 0;
  const startInt = Math.round(parentStartMs);
  const endInt = Math.round(parentEndMs);
  const parentDur = endInt - startInt;
  const out: SubIntervalNode[] = [];
  let cursor = startInt;
  let accumYears = 0;
  for (let i = 0; i < 9; i++) {
    const entry = VIMSHOTTARI_ORDER[(safeStartIdx + i) % 9];
    accumYears += entry.years;
    const nextEnd =
      i === 8 ? endInt : startInt + Math.round((parentDur * accumYears) / 120);
    out.push({
      lord: entry.lord as PlanetaryStateSubjectName,
      startMs: cursor,
      endMs: nextEnd,
    });
    cursor = nextEnd;
  }
  return out;
}

function pickHalfOpenContainingInterval(
  nodes: readonly SubIntervalNode[],
  targetMs: number
): { current: SubIntervalNode; next: SubIntervalNode | null; index: number } | null {
  for (let i = 0; i < nodes.length; i++) {
    const n = nodes[i];
    if (targetMs >= n.startMs && targetMs < n.endMs) {
      return { current: n, next: nodes[i + 1] ?? null, index: i };
    }
  }
  return null;
}

export function computeVimshottari5LevelStackAtInstant(params: {
  moonSiderealLonDeg: number;
  birthTimestampMs: number;
  targetMs: number;
  dashaYearConventionDays: number;
}): {
  intervals: TemporalIntervalRecord[];
  activeLords: Record<DashaHierarchyLevel, PlanetaryStateSubjectName | null>;
  upcomingTransitions: Array<{
    level: DashaHierarchyLevel;
    fromLord: PlanetaryStateSubjectName;
    toLord: PlanetaryStateSubjectName;
    transitionMs: number;
  }>;
} {
  const lon = normalizeDeg(params.moonSiderealLonDeg);
  const nakSpan = 360 / 27;
  const nakIdx = Math.floor(lon / nakSpan) % 27;
  const offsetInNak = lon - nakIdx * nakSpan;
  const remainingFraction = Math.max(0, Math.min(1, (nakSpan - offsetInNak) / nakSpan));
  const startLordIdx = nakIdx % 9;
  const msPerYear = params.dashaYearConventionDays * MS_PER_DAY;

  // First Mahadasha started earlier by elapsed fraction before birth
  const firstEntry = VIMSHOTTARI_ORDER[startLordIdx];
  const firstFullMs = firstEntry.years * msPerYear;
  const firstElapsedMs = (1 - remainingFraction) * firstFullMs;
  const mdOrigin = Math.round(params.birthTimestampMs - firstElapsedMs);
  let mdCursor = mdOrigin;
  let accumYears = 0;

  const mahadashas: SubIntervalNode[] = [];
  for (let cycle = 0; cycle < 2; cycle++) {
    for (let i = 0; i < 9; i++) {
      const entry = VIMSHOTTARI_ORDER[(startLordIdx + i) % 9];
      accumYears += entry.years;
      const nextMdEnd = mdOrigin + Math.round(accumYears * msPerYear);
      mahadashas.push({
        lord: entry.lord as PlanetaryStateSubjectName,
        startMs: mdCursor,
        endMs: nextMdEnd,
      });
      mdCursor = nextMdEnd;
    }
  }

  const levels: Array<{
    level: DashaHierarchyLevel;
    clockId: TemporalIntervalRecord['clockId'];
    nodes: SubIntervalNode[];
  }> = [];

  const mdHit = pickHalfOpenContainingInterval(mahadashas, params.targetMs);
  if (!mdHit) {
    return {
      intervals: [],
      activeLords: {
        mahadasha: null,
        antardasha: null,
        pratyantardasha: null,
        sookshma: null,
        prana: null,
      },
      upcomingTransitions: [],
    };
  }
  levels.push({ level: 'mahadasha', clockId: 'vimshottari_mahadasha', nodes: mahadashas });

  const adNodes = buildVimshottariSubIntervals(mdHit.current.lord, mdHit.current.startMs, mdHit.current.endMs);
  const adHit = pickHalfOpenContainingInterval(adNodes, params.targetMs);
  if (adHit) levels.push({ level: 'antardasha', clockId: 'vimshottari_antardasha', nodes: adNodes });

  const pdNodes = adHit
    ? buildVimshottariSubIntervals(adHit.current.lord, adHit.current.startMs, adHit.current.endMs)
    : [];
  const pdHit = pdNodes.length > 0 ? pickHalfOpenContainingInterval(pdNodes, params.targetMs) : null;
  if (pdHit) levels.push({ level: 'pratyantardasha', clockId: 'vimshottari_pratyantardasha', nodes: pdNodes });

  const sdNodes = pdHit
    ? buildVimshottariSubIntervals(pdHit.current.lord, pdHit.current.startMs, pdHit.current.endMs)
    : [];
  const sdHit = sdNodes.length > 0 ? pickHalfOpenContainingInterval(sdNodes, params.targetMs) : null;
  if (sdHit) levels.push({ level: 'sookshma', clockId: 'vimshottari_sookshma', nodes: sdNodes });

  const prNodes = sdHit
    ? buildVimshottariSubIntervals(sdHit.current.lord, sdHit.current.startMs, sdHit.current.endMs)
    : [];
  const prHit = prNodes.length > 0 ? pickHalfOpenContainingInterval(prNodes, params.targetMs) : null;
  if (prHit) levels.push({ level: 'prana', clockId: 'vimshottari_prana', nodes: prNodes });

  const hits: Array<{
    level: DashaHierarchyLevel;
    clockId: TemporalIntervalRecord['clockId'];
    hit: { current: SubIntervalNode; next: SubIntervalNode | null; index: number };
  }> = [];
  hits.push({ level: 'mahadasha', clockId: 'vimshottari_mahadasha', hit: mdHit });
  if (adHit) hits.push({ level: 'antardasha', clockId: 'vimshottari_antardasha', hit: adHit });
  if (pdHit) hits.push({ level: 'pratyantardasha', clockId: 'vimshottari_pratyantardasha', hit: pdHit });
  if (sdHit) hits.push({ level: 'sookshma', clockId: 'vimshottari_sookshma', hit: sdHit });
  if (prHit) hits.push({ level: 'prana', clockId: 'vimshottari_prana', hit: prHit });

  const intervals: TemporalIntervalRecord[] = [];
  const upcomingTransitions: Array<{
    level: DashaHierarchyLevel;
    fromLord: PlanetaryStateSubjectName;
    toLord: PlanetaryStateSubjectName;
    transitionMs: number;
  }> = [];

  let parentIntervalId: string | null = null;
  const lineageAncestors: string[] = [];

  for (const h of hits) {
    const cur = h.hit.current;
    const durMs = Math.max(1, cur.endMs - cur.startMs);
    const durDays = durMs / MS_PER_DAY;
    const progress = (params.targetMs - cur.startMs) / durMs;
    const distToBoundaryHours = Math.min(
      Math.abs(params.targetMs - cur.startMs),
      Math.abs(cur.endMs - params.targetMs)
    ) / 3_600_000;
    const intervalId = stableId('interval', h.level, cur.lord, Math.round(cur.startMs));

    intervals.push({
      intervalId,
      clockId: h.clockId,
      hierarchyLevel: h.level,
      lord: cur.lord,
      parentIntervalId,
      startUtc: new Date(cur.startMs).toISOString(),
      endUtcExclusive: new Date(cur.endMs).toISOString(),
      startTimestampMs: Math.round(cur.startMs),
      endTimestampMs: Math.round(cur.endMs),
      durationDays: Number(durDays.toFixed(4)),
      progressFractionAtTarget: Number(Math.max(0, Math.min(1, progress)).toFixed(6)),
      yearLengthBasisDays: params.dashaYearConventionDays,
      lineageAncestors: [...lineageAncestors],
      providerReconciled: false,
      providerDiscrepancyDays: null,
      boundaryProximityHours: Number(distToBoundaryHours.toFixed(2)),
      nearBoundaryTransitionRisk: distToBoundaryHours < 24 || progress < 0.02 || progress > 0.98,
      sourceEvidenceIds: [],
    });

    if (h.hit.next) {
      upcomingTransitions.push({
        level: h.level,
        fromLord: cur.lord,
        toLord: h.hit.next.lord,
        transitionMs: cur.endMs,
      });
    } else if (h.level === 'antardasha' && mdHit.next) {
      upcomingTransitions.push({
        level: 'antardasha',
        fromLord: cur.lord,
        toLord: mdHit.next.lord,
        transitionMs: cur.endMs,
      });
    }

    parentIntervalId = intervalId;
    lineageAncestors.push(cur.lord);
  }

  return {
    intervals,
    activeLords: {
      mahadasha: mdHit.current.lord,
      antardasha: adHit?.current.lord ?? null,
      pratyantardasha: pdHit?.current.lord ?? null,
      sookshma: sdHit?.current.lord ?? null,
      prana: prHit?.current.lord ?? null,
    },
    upcomingTransitions,
  };
}

export function evaluateK09ChronologyAndActivation(
  input: EvaluateK09ChronologyInput
): K09ChronologyAndActivationResult {
  const executedRules = new Set<string>();
  const registerRule = (ruleId: string): string => {
    assertRegisteredR06Rule(ruleId);
    executedRules.add(ruleId);
    return ruleId;
  };

  registerRule('R06_TEMP_HALF_OPEN_CHRONOLOGY');
  registerRule('R06_TEMP_MULTI_LEVEL_AUTHORITY_ISOLATION');
  registerRule('R06_TEMP_CO_PERIOD_RELATIONAL_INTERACTION');
  registerRule('R06_TEMP_CYCLE_SAFE_NATAL_ACTIVATION');

  const { k01ToK07, k08Complete, referenceDateIso } = input;
  const dashaYearDays = input.dashaYearConventionDays ?? DEFAULT_DASHA_YEAR_DAYS;
  const { targetMs, targetUtcIso } = resolveTargetInstantMs(referenceDateIso, input.targetUtcIso);

  const k01 = k01ToK07.k01Repository;
  const k03 = k01ToK07.k03Authority;
  const k04 = k01ToK07.k04Relational;
  const k05 = k01ToK07.k05Interaction;
  const k06 = k01ToK07.k06Structural;

  const moonEv = k01.natalEvidence.find(
    (e) =>
      e.frame === 'vedic_lahiri' &&
      e.subject.id === 'Moon' &&
      e.observation.code === 'VEDIC_D1_PLANET_LONGITUDE'
  );
  const rawMoonLon = moonEv?.measurements.find((m) => m.metric === 'longitude_deg')?.value;
  const moonSiderealLon =
    typeof input.moonLongitudeOverrideDeg === 'number'
      ? input.moonLongitudeOverrideDeg
      : typeof rawMoonLon === 'number'
        ? rawMoonLon
        : 0;

  const birthTimestampMs =
    k01.sourceChart.canonicalBirthInstant.utc.timestampMs + (input.birthTimestampOffsetMs ?? 0);

  const stackResult = computeVimshottari5LevelStackAtInstant({
    moonSiderealLonDeg: moonSiderealLon,
    birthTimestampMs,
    targetMs,
    dashaYearConventionDays: dashaYearDays,
  });

  // Reconcile against K01 provider MD / reference-date Vimshottari items (read-only)
  const mdEvidenceItems = k01.natalEvidence.filter(
    (e) => e.family === 'temporal' && e.observation.code === 'VIMSHOTTARI_NATAL_MAHADASHA'
  );
  const activeProviderRefEv = k01.temporalEvidence.find(
    (e) =>
      e.observation.code === 'REFERENCE_DATE_VIMSHOTTARI_ACTIVE' &&
      e.referenceDateIso === referenceDateIso
  );
  const birthBalanceEv = k01.natalEvidence.find(
    (e) => e.observation.code === 'VIMSHOTTARI_BIRTH_BALANCE'
  );
  const altDashaEvs = k01.natalEvidence.filter(
    (e) => e.observation.code === 'ALTERNATIVE_DASHA_NATAL_TIMELINE'
  );
  const profectionEv = k01.temporalEvidence.find(
    (e) => e.observation.code === 'REFERENCE_DATE_WESTERN_PROFECTION'
  );
  const kpRpEv = k01.temporalEvidence.find(
    (e) => e.observation.code === 'REFERENCE_DATE_KP_RULING_PLANETS'
  );

  for (const iv of stackResult.intervals) {
    if (moonEv) iv.sourceEvidenceIds.push(moonEv.evidenceId);
    if (birthBalanceEv) iv.sourceEvidenceIds.push(birthBalanceEv.evidenceId);
    if (iv.hierarchyLevel === 'mahadasha') {
      const matchingMd = mdEvidenceItems.find((e) => {
        const l = e.measurements.find((m) => m.metric === 'lord')?.value;
        if (l !== iv.lord) return false;
        const sStr = e.measurements.find((m) => m.metric === 'start_date')?.value;
        const sMs = typeof sStr === 'string' ? Date.parse(sStr) : NaN;
        return Number.isFinite(sMs) && Math.abs(sMs - iv.startTimestampMs) < 365 * MS_PER_DAY;
      });
      if (matchingMd) {
        iv.sourceEvidenceIds.push(matchingMd.evidenceId);
        const sStr = matchingMd.measurements.find((m) => m.metric === 'start_date')?.value;
        const sMs = typeof sStr === 'string' ? Date.parse(sStr) : NaN;
        if (Number.isFinite(sMs)) {
          iv.providerReconciled = true;
          iv.providerDiscrepancyDays = Number((Math.abs(sMs - iv.startTimestampMs) / MS_PER_DAY).toFixed(2));
        }
      }
    } else if (activeProviderRefEv) {
      const mKey = `${iv.hierarchyLevel}_lord`;
      const pLord = activeProviderRefEv.measurements.find((m) => m.metric === mKey)?.value;
      if (pLord === iv.lord) {
        iv.providerReconciled = true;
        iv.providerDiscrepancyDays = 0;
        iv.sourceEvidenceIds.push(activeProviderRefEv.evidenceId);
      }
    }
  }

  // TI12: Multi-Clock Timing Registry
  const clockRegistry: TemporalClockRegistryEntry[] = [
    {
      clockId: 'vimshottari_mahadasha',
      tradition: 'vedic_parashari',
      methodologyName: 'Vimshottari Mahadasha (120-Year Nakshatra Cycle)',
      available: stackResult.activeLords.mahadasha !== null,
      yearLengthConventionDays: dashaYearDays,
      lineageRootFamily: 'moon_nakshatra_vimshottari',
      sourceEvidenceIds: mdEvidenceItems.slice(0, 3).map((e) => e.evidenceId),
      limitations: [],
    },
    {
      clockId: 'vimshottari_antardasha',
      tradition: 'vedic_parashari',
      methodologyName: 'Vimshottari Antardasha (Bhukti)',
      available: stackResult.activeLords.antardasha !== null,
      yearLengthConventionDays: dashaYearDays,
      lineageRootFamily: 'moon_nakshatra_vimshottari',
      sourceEvidenceIds: activeProviderRefEv ? [activeProviderRefEv.evidenceId] : [],
      limitations: ['Shares natal Moon nakshatra lineage with Mahadasha; not an independent clock for convergence.'],
    },
    {
      clockId: 'vimshottari_pratyantardasha',
      tradition: 'vedic_parashari',
      methodologyName: 'Vimshottari Pratyantardasha',
      available: stackResult.activeLords.pratyantardasha !== null,
      yearLengthConventionDays: dashaYearDays,
      lineageRootFamily: 'moon_nakshatra_vimshottari',
      sourceEvidenceIds: activeProviderRefEv ? [activeProviderRefEv.evidenceId] : [],
      limitations: ['Shares Moon nakshatra lineage; sensitive to birth time beyond ~20 minutes.'],
    },
    {
      clockId: 'vimshottari_sookshma',
      tradition: 'vedic_parashari',
      methodologyName: 'Vimshottari Sookshma Dasha (Level 4)',
      available: stackResult.activeLords.sookshma !== null,
      yearLengthConventionDays: dashaYearDays,
      lineageRootFamily: 'moon_nakshatra_vimshottari',
      sourceEvidenceIds: moonEv ? [moonEv.evidenceId] : [],
      limitations: ['Birth-time sensitive: ±15 min shifts Sookshma boundaries cleanly tracked in TI18.'],
    },
    {
      clockId: 'vimshottari_prana',
      tradition: 'vedic_parashari',
      methodologyName: 'Vimshottari Prana Dasha (Level 5)',
      available: stackResult.activeLords.prana !== null,
      yearLengthConventionDays: dashaYearDays,
      lineageRootFamily: 'moon_nakshatra_vimshottari',
      sourceEvidenceIds: moonEv ? [moonEv.evidenceId] : [],
      limitations: ['High-frequency hour-scale trigger only; requires exact recorded birth second.'],
    },
    {
      clockId: 'alternative_dasha',
      tradition: 'jaimini',
      methodologyName: 'Alternative Dasha Timelines (Chara/Yogini/Ashtottari/Kalachakra)',
      available: altDashaEvs.length > 0,
      yearLengthConventionDays: null,
      lineageRootFamily: 'sign_based_dasha',
      sourceEvidenceIds: altDashaEvs.map((e) => e.evidenceId),
      limitations: altDashaEvs.length > 0
        ? ['Natal timelines indexed from K01; dynamic cross-system active interpolation kept unblended.']
        : ['Alternative Dasha timelines unavailable in this offline chart package.'],
    },
    {
      clockId: 'annual_profection',
      tradition: 'hellenistic',
      methodologyName: 'Hellenistic Annual Profection',
      available: Boolean(profectionEv),
      yearLengthConventionDays: null,
      lineageRootFamily: 'solar_profection',
      sourceEvidenceIds: profectionEv ? [profectionEv.evidenceId] : [],
      limitations: profectionEv ? [] : ['Annual profection snapshot not populated for this referenceDateIso.'],
    },
    {
      clockId: 'kp_ruling_planets',
      tradition: 'kp_krishnamurti',
      methodologyName: 'KP Ruling Planets Moment',
      available: Boolean(kpRpEv),
      yearLengthConventionDays: null,
      lineageRootFamily: 'kp_moment',
      sourceEvidenceIds: kpRpEv ? [kpRpEv.evidenceId] : [],
      limitations: kpRpEv ? [] : ['KP Ruling Planets moment snapshot unavailable for offline target timestamp.'],
    },
    {
      clockId: 'transit_clock',
      tradition: 'astronomical',
      methodologyName: 'Sidereal Transit Ephemeris Clock',
      available: true,
      yearLengthConventionDays: null,
      lineageRootFamily: 'astronomical_ephemeris',
      sourceEvidenceIds: [],
      limitations: ['Offline astronomical Meeus computes Sun & Moon; outer planets require external transitSnapshot.'],
    },
  ];

  // Collect Tarjan SCC members from K06
  const sccCores = k06.natalStructuralSignature.dependencyArchitecture.collectivePlanetaryCores;
  const sccMemberSet = new Set<string>();
  const sccMembersByPlanet = new Map<string, string[]>();
  for (const core of sccCores) {
    const cleanMembers = core.memberEntities.map((m) => m.replace(/^planet[:_]/i, '').toLowerCase());
    for (const cm of cleanMembers) {
      sccMemberSet.add(cm);
      sccMembersByPlanet.set(cm, core.memberEntities);
    }
  }

  // TI03 & TI04: Temporal Authority (TA01–TA08) & Period-Lord Intelligence Dossiers (PLID)
  const temporalAuthorityProfiles: TemporalAuthorityProfile[] = [];
  const plidByPlanet = new Map<PlanetaryStateSubjectName, PeriodLordIntelligenceDossier>();
  const activeBottleneckSet = new Set(k08Complete.bottlenecks.map((b) => b.limitingComponentRef));

  const levelToPrimaryAuthority: Record<DashaHierarchyLevel, TemporalAuthorityCode> = {
    mahadasha: 'TA01_primary_period_authority',
    antardasha: 'TA02_co_period_qualifier',
    pratyantardasha: 'TA03_timing_refinement_agent',
    sookshma: 'TA03_timing_refinement_agent',
    prana: 'TA03_timing_refinement_agent',
  };

  for (const iv of stackResult.intervals) {
    const lord = iv.lord;
    const fProfile = k03.functionalOrientationProfiles[lord];
    const k08Resps = k08Complete.responsibilityProfilesByPlanet[lord] ?? [];
    const governedHouses = fProfile?.directHouseLordships.ruledHouses ?? [];
    const k08Dossier = k08Complete.periodLordNatalDossiers[lord];
    const isScc = sccMemberSet.has(lord.toLowerCase());
    const hasResidual = (k08Dossier?.residualConstraints.length ?? 0) > 0;
    const isConstrainedAny = k08Resps.some((r) => r.deliverabilityStatus === 'constrained');
    const isConditionalAny = k08Resps.some((r) => r.deliverabilityStatus === 'conditional');
    const isMixedAny = k08Resps.some((r) => r.deliverabilityStatus === 'mixed');

    const authorityCodes: TemporalAuthorityCode[] = [levelToPrimaryAuthority[iv.hierarchyLevel]];
    if (isConditionalAny) authorityCodes.push('TA04_conditional_period_activator');
    if (isConstrainedAny) authorityCodes.push('TA05_constrained_period_lord');
    if (isScc || activeBottleneckSet.has(`planet_${lord.toLowerCase()}`)) {
      authorityCodes.push('TA06_dependency_bound_authority');
    }
    if (isMixedAny || hasResidual) authorityCodes.push('TA08_temporal_conflict_focal_point');

    const taProfile: TemporalAuthorityProfile = {
      authorityId: stableId('ta', iv.hierarchyLevel, lord, iv.intervalId),
      lord,
      hierarchyLevel: iv.hierarchyLevel,
      intervalId: iv.intervalId,
      authorityCodes: Array.from(new Set(authorityCodes)),
      natalResponsibilityIds: k08Resps.map((r) => r.responsibilityId),
      activatedHouseNumbers: governedHouses,
      functionalRole: fProfile?.role ?? null,
      isYogakaraka: fProfile?.yogakaraka ?? null,
      isConditionalMaraka: fProfile?.conditionalMaraka ?? null,
      scaleContextNote: `${iv.hierarchyLevel.toUpperCase()} scale lord (${governedHouses.map((h) => `H${h}`).join(', ') || 'node/karaka'}); distinct from natal PHI health.`,
      distinctFromNatalHealth: true,
      ruleRefs: ['R06_TEMP_MULTI_LEVEL_AUTHORITY_ISOLATION'],
    };
    temporalAuthorityProfiles.push(taProfile);

    let dossier = plidByPlanet.get(lord);
    if (!dossier) {
      const relevantCdrs = k08Complete.configurationDeliverabilityRecords.filter((cdr) =>
        cdr.participantIntegrity.participantIds.some((pid) =>
          pid.toLowerCase().includes(lord.toLowerCase())
        )
      );
      const activeDepRefs = [
        ...(isScc ? [`scc_core:${(sccMembersByPlanet.get(lord.toLowerCase()) ?? []).join('+')}`] : []),
        ...k08Complete.dependencyConcentrations
          .filter((d) => d.sharedDependencyRef.toLowerCase().includes(lord.toLowerCase()))
          .map((d) => d.sharedDependencyRef),
      ];
      const activeBns = k08Complete.bottlenecks
        .filter((b) =>
          b.limitingComponentRef.toLowerCase().includes(lord.toLowerCase()) ||
          governedHouses.some((h) => b.targetFunctionRef.includes(`H${h}`))
        )
        .map((b) => b.bottleneckId);

      dossier = {
        plidId: stableId('plid', lord, referenceDateIso),
        planet: lord,
        activeAtLevels: [iv.hierarchyLevel],
        intervalIds: [iv.intervalId],
        temporalAuthority: [taProfile],
        linkedK08ResponsibilityIds: k08Resps.map((r) => r.responsibilityId),
        k08NatalDossierSummary: k08Dossier?.natalCapacitySummary ?? `${lord} natal dossier`,
        domainOrientations: k08Dossier?.domainStatuses ?? {},
        activatedConfigurationIds: relevantCdrs.map((c) => c.cdrId),
        activeDependencyRefs: Array.from(new Set(activeDepRefs)),
        activeBottleneckRefs: Array.from(new Set(activeBns)),
        residualConstraints: k08Dossier?.residualConstraints ?? [],
        sourceEvidenceIds: Array.from(new Set(iv.sourceEvidenceIds)),
      };
      plidByPlanet.set(lord, dossier);
    } else {
      if (!dossier.activeAtLevels.includes(iv.hierarchyLevel)) {
        dossier.activeAtLevels.push(iv.hierarchyLevel);
      }
      dossier.intervalIds.push(iv.intervalId);
      dossier.temporalAuthority.push(taProfile);
    }
  }

  // TI05: Co-Period Interaction Matrix (CPI01–CPI12)
  const cpiCells: CoPeriodInteractionCell[] = [];
  const activeTopIntervals = stackResult.intervals.filter((iv) =>
    iv.hierarchyLevel === 'mahadasha' ||
    iv.hierarchyLevel === 'antardasha' ||
    iv.hierarchyLevel === 'pratyantardasha' ||
    iv.hierarchyLevel === 'sookshma'
  );

  const d1SignIndexByPlanet = new Map<string, number>();
  for (const ev of k01.natalEvidence) {
    if (
      ev.observation.code === 'VEDIC_D1_SIGN_HOUSE_PLACEMENT' &&
      ev.subject.type === 'planet'
    ) {
      const signMeas = ev.measurements.find((m) => m.metric === 'sign');
      if (typeof signMeas?.value === 'string') {
        const idx = (SIGNS as readonly string[]).indexOf(signMeas.value);
        if (idx >= 0) d1SignIndexByPlanet.set(ev.subject.id, idx);
      }
    }
  }

  for (let i = 0; i < activeTopIntervals.length; i++) {
    for (let j = i + 1; j < activeTopIntervals.length; j++) {
      const a = activeTopIntervals[i];
      const b = activeTopIntervals[j];
      const isSelfPeriod = a.lord === b.lord;
      const interactionTypes: CoPeriodInteractionType[] = [];
      const rationales: string[] = [];

      const friendship = evaluateCoPeriodFriendship(a.lord, b.lord, d1SignIndexByPlanet);
      if (!isSelfPeriod) {
        if (friendship.naturalRelation === 'mutual_friend') {
          interactionTypes.push('CPI01_mutual_friendship_resonance');
          rationales.push(
            `${a.lord} and ${b.lord} share reciprocal natural friendship (natural: friend/friend; tatkalika: ${friendship.tatkalikaAtoB}/${friendship.tatkalikaBtoA}; panchadha: ${friendship.panchadhaAtoB}/${friendship.panchadhaBtoA}).`
          );
        } else if (friendship.naturalRelation === 'mutual_enemy') {
          interactionTypes.push('CPI02_mutual_enmity_friction');
          rationales.push(
            `${a.lord} and ${b.lord} share reciprocal natural enmity (natural: enemy/enemy; tatkalika: ${friendship.tatkalikaAtoB}/${friendship.tatkalikaBtoA}; panchadha: ${friendship.panchadhaAtoB}/${friendship.panchadhaBtoA}). Polarity noted without independently forcing a restrictive verdict.`
          );
        } else if (friendship.naturalRelation === 'one_way_enemy') {
          const enemyFrom = friendship.naturalAtoB === 'enemy' ? a.lord : b.lord;
          const enemyTo = friendship.naturalAtoB === 'enemy' ? b.lord : a.lord;
          const reverseRel = friendship.naturalAtoB === 'enemy' ? friendship.naturalBtoA : friendship.naturalAtoB;
          rationales.push(
            `Directional one-way natural enmity: ${enemyFrom} -> ${enemyTo} is enemy, while ${enemyTo} -> ${enemyFrom} is ${reverseRel} (NOT mutual enmity; tatkalika: ${friendship.tatkalikaAtoB}/${friendship.tatkalikaBtoA}; panchadha: ${friendship.panchadhaAtoB}/${friendship.panchadhaBtoA}).`
          );
        } else if (friendship.naturalRelation === 'one_way_friend') {
          const friendFrom = friendship.naturalAtoB === 'friend' ? a.lord : b.lord;
          const friendTo = friendship.naturalAtoB === 'friend' ? b.lord : a.lord;
          const reverseRel = friendship.naturalAtoB === 'friend' ? friendship.naturalBtoA : friendship.naturalAtoB;
          rationales.push(
            `Directional one-way natural friendship: ${friendFrom} -> ${friendTo} is friend, while ${friendTo} -> ${friendFrom} is ${reverseRel} (tatkalika: ${friendship.tatkalikaAtoB}/${friendship.tatkalikaBtoA}; panchadha: ${friendship.panchadhaAtoB}/${friendship.panchadhaBtoA}).`
          );
        } else if (friendship.naturalRelation === 'mixed_friend_enemy') {
          rationales.push(
            `Asymmetric natural relationship: ${a.lord} -> ${b.lord} is ${friendship.naturalAtoB}, while ${b.lord} -> ${a.lord} is ${friendship.naturalBtoA} (tatkalika: ${friendship.tatkalikaAtoB}/${friendship.tatkalikaBtoA}; panchadha: ${friendship.panchadhaAtoB}/${friendship.panchadhaBtoA}).`
          );
        } else if (friendship.tatkalikaAtoB !== 'unavailable') {
          rationales.push(
            `Natural relationship is neutral/neutral (tatkalika: ${friendship.tatkalikaAtoB}/${friendship.tatkalikaBtoA}; panchadha: ${friendship.panchadhaAtoB}/${friendship.panchadhaBtoA}).`
          );
        }
      }

      const aTp = k05.targetProfiles.list.find((tp) => tp.subject === a.lord);
      const bTp = k05.targetProfiles.list.find((tp) => tp.subject === b.lord);
      if (aTp?.directDispositorSubject === b.lord || bTp?.directDispositorSubject === a.lord) {
        interactionTypes.push('CPI03_dispositor_chain_activation');
        rationales.push(`Direct sign-dispositor linkage exists between ${a.lord} and ${b.lord}.`);
      }

      const aHouses = k03.functionalOrientationProfiles[a.lord]?.directHouseLordships.ruledHouses ?? [];
      const bHouses = k03.functionalOrientationProfiles[b.lord]?.directHouseLordships.ruledHouses ?? [];
      const sharedHouses = aHouses.filter((h) => bHouses.includes(h));
      if (sharedHouses.length > 0 || a.lord === b.lord) {
        interactionTypes.push('CPI06_shared_house_responsibility_overlap');
        rationales.push(
          a.lord === b.lord
            ? `Self-period resonance (${a.lord}/${b.lord}) concentrates all ruled houses.`
            : `Co-lords overlap on house governance: ${sharedHouses.map((h) => `H${h}`).join(', ')}.`
        );
      }

      const sharedCdrs = k08Complete.configurationDeliverabilityRecords.filter(
        (cdr) =>
          cdr.participantIntegrity.participantIds.some((p) => p.toLowerCase().includes(a.lord.toLowerCase())) &&
          cdr.participantIntegrity.participantIds.some((p) => p.toLowerCase().includes(b.lord.toLowerCase()))
      );
      for (const cdr of sharedCdrs) {
        if (cdr.orientation === 'supporting' && !interactionTypes.includes('CPI07_yoga_co_activation')) {
          interactionTypes.push('CPI07_yoga_co_activation');
          rationales.push(`Co-activate supporting configuration: ${cdr.name}.`);
        }
        if (cdr.orientation === 'constraining' && !interactionTypes.includes('CPI08_dosha_co_activation')) {
          interactionTypes.push('CPI08_dosha_co_activation');
          rationales.push(`Co-activate constraining Dosha/modification: ${cdr.name}.`);
        }
      }

      if (a.lord === 'Rahu' || a.lord === 'Ketu' || b.lord === 'Rahu' || b.lord === 'Ketu') {
        interactionTypes.push('CPI09_karmic_nodal_override_axis');
        rationales.push(`Nodal co-period involvement shifts expression toward dispositor & sign axis.`);
      }

      // AUD-06: Guard against self-period (e.g. Ju/Ju) and never treat SCC co-membership as an independent constraining vote.
      const bothInScc =
        !isSelfPeriod &&
        sccMemberSet.has(a.lord.toLowerCase()) &&
        sccMemberSet.has(b.lord.toLowerCase());
      if (bothInScc) {
        interactionTypes.push('CPI10_bottleneck_amplification_pair');
        rationales.push(
          `Both ${a.lord} and ${b.lord} belong to natal Tarjan SCC cycle core (structural coupling damped per TM11; not counted as an independent constraining vote).`
        );
      }

      // Check aspect / conjunction via NIG edges
      const relEdges = k04.nig.edges.filter(
        (e) =>
          (e.sourceEntityId.toLowerCase().includes(a.lord.toLowerCase()) &&
            e.targetEntityId.toLowerCase().includes(b.lord.toLowerCase())) ||
          (e.sourceEntityId.toLowerCase().includes(b.lord.toLowerCase()) &&
            e.targetEntityId.toLowerCase().includes(a.lord.toLowerCase()))
      );
      if (relEdges.length > 0) {
        interactionTypes.push('CPI05_mutual_aspect_conjunction');
        rationales.push(`Direct NIG planetary linkage (${relEdges.slice(0, 2).map((e) => e.relationshipType).join(', ')}).`);
      }

      const hasSup = interactionTypes.some(
        (t) =>
          t === 'CPI01_mutual_friendship_resonance' ||
          t === 'CPI07_yoga_co_activation' ||
          t === 'CPI04_exchange_parivartana_resonance'
      );
      // AUD-05 & AUD-06: Neither one-way/compound enmity nor bare SCC co-membership independently forces 'constraining'.
      const hasCon = interactionTypes.some(
        (t) =>
          t === 'CPI08_dosha_co_activation' ||
          t === 'CPI09_karmic_nodal_override_axis'
      );
      const orientation: DeliverabilityOrientation =
        hasSup && hasCon
          ? 'mixed'
          : hasCon
            ? 'constraining'
            : hasSup
              ? 'supporting'
              : 'neutral_or_structural';

      if (interactionTypes.length === 0) {
        interactionTypes.push('CPI12_domain_tension_polarity');
        rationales.push(`Co-period alignment across ${a.lord} (${a.hierarchyLevel}) and ${b.lord} (${b.hierarchyLevel}).`);
      }

      cpiCells.push({
        cpiId: stableId('cpi', a.hierarchyLevel, a.lord, b.hierarchyLevel, b.lord),
        pairLabel: `${a.lord} (${a.hierarchyLevel.toUpperCase()}) × ${b.lord} (${b.hierarchyLevel.toUpperCase()})`,
        higherLevel: a.hierarchyLevel,
        lowerLevel: b.hierarchyLevel,
        higherLord: a.lord,
        lowerLord: b.lord,
        interactionTypes: Array.from(new Set(interactionTypes)),
        orientation,
        sharedHouseNumbers: sharedHouses,
        sharedConfigurationIds: sharedCdrs.map((c) => c.cdrId),
        sharedSccCycle: bothInScc,
        planetaryFriendship: friendship,
        rationales,
        ruleRefs: ['R06_TEMP_CO_PERIOD_RELATIONAL_INTERACTION'],
      });
    }
  }

  const coPeriodMatrix: PeriodLordInteractionMatrix = {
    matrixId: stableId('cpi_matrix', referenceDateIso, ...stackResult.intervals.map((i) => i.lord)),
    activeStack: stackResult.activeLords,
    cells: cpiCells,
    ruleRefs: ['R06_TEMP_CO_PERIOD_RELATIONAL_INTERACTION'],
  };

  // TI06: Natal Activation Propagation Graph (NAG) with Tarjan SCC Cycle Damping
  const natalActivationRecords: TemporalActivationRecord[] = [];
  const nagEdges: NatalActivationGraphProjection['edges'] = [];
  const activatedResps = new Set<string>();
  const activatedHouses = new Set<number>();
  const activatedCdrs = new Set<string>();
  let sccCycleGuardsTriggered = 0;

  for (const iv of stackResult.intervals) {
    const lord = iv.lord;
    const resps = k08Complete.responsibilityProfilesByPlanet[lord] ?? [];
    const respsKeyed = new Set(resps.map((r) => r.responsibilityId));
    const isSccLord = sccMemberSet.has(lord.toLowerCase());

    // Depth 0: Direct responsibilities of the active period lord (kept per-responsibility!)
    for (const r of resps) {
      const mechanisms: NatalActivationMechanismCode[] = [];
      if (r.responsibilityKind === 'house_lord') mechanisms.push('ACT01_direct_lordship_activation');
      else if (r.responsibilityKind === 'natural_karaka') mechanisms.push('ACT02_natural_karaka_activation');
      else if (r.responsibilityKind === 'dispositor_responsibility') mechanisms.push('ACT05_dispositor_transmission');
      else if (r.responsibilityKind === 'jaimini_karaka') mechanisms.push('ACT08_jaimini_karaka_activation');
      else if (r.responsibilityKind === 'kp_significator') mechanisms.push('ACT09_kp_star_sub_activation');
      else mechanisms.push('ACT07_configuration_participant');

      activatedResps.add(r.responsibilityId);
      if (r.governedHouseNumber !== null) {
        activatedHouses.add(r.governedHouseNumber);
      }

      natalActivationRecords.push({
        activationId: stableId('act', iv.hierarchyLevel, lord, r.responsibilityId),
        targetEntityId: r.responsibilityId,
        targetKind: 'planet_responsibility',
        targetLabel: `${lord} -> ${r.targetFunctionRef}`,
        activatedByLevel: iv.hierarchyLevel,
        activatingLord: lord,
        mechanismCodes: mechanisms,
        propagationDepth: 0,
        cycleGuardApplied: isSccLord,
        orientation: r.orientation,
        k08BaselineStatus: r.deliverabilityStatus,
        activeConstraints: r.operatingConstraints.residualConstraints,
        sourceEvidenceIds: r.sourceEvidenceIds,
        ruleRefs: ['R06_TEMP_CYCLE_SAFE_NATAL_ACTIVATION'],
      });

      nagEdges.push({
        fromId: `${iv.hierarchyLevel}:${lord}`,
        toId: r.responsibilityId,
        mechanism: mechanisms[0],
        depth: 0,
        cycleDamped: isSccLord,
      });
    }

    // Depth 1: Placement house & Dispositor transmission (strictly cycle-damped at depth 1!)
    const tProfile = k05.targetProfiles.list.find((tp) => tp.subject === lord);
    const placedHouse = tProfile?.d1House ?? null;
    if (placedHouse !== null && placedHouse >= 1 && placedHouse <= 12) {
      activatedHouses.add(placedHouse);
      const hp = k08Complete.houseDeliverabilityProfiles[placedHouse];
      if (hp) {
        natalActivationRecords.push({
          activationId: stableId('act_h', iv.hierarchyLevel, lord, placedHouse),
          targetEntityId: hp.houseEntityId,
          targetKind: 'house',
          targetLabel: `House ${placedHouse} (occupied by ${lord})`,
          activatedByLevel: iv.hierarchyLevel,
          activatingLord: lord,
          mechanismCodes: ['ACT03_placement_house_activation'],
          propagationDepth: 1,
          cycleGuardApplied: isSccLord,
          orientation: hp.orientation,
          k08BaselineStatus: hp.deliverabilityStatus,
          activeConstraints: hp.residualConstraints,
          sourceEvidenceIds: hp.sourceEvidenceIds,
          ruleRefs: ['R06_TEMP_CYCLE_SAFE_NATAL_ACTIVATION'],
        });
        nagEdges.push({
          fromId: `${iv.hierarchyLevel}:${lord}`,
          toId: hp.houseEntityId,
          mechanism: 'ACT03_placement_house_activation',
          depth: 1,
          cycleDamped: isSccLord,
        });
      }
    }

    const disp = tProfile?.directDispositorSubject ?? null;
    if (disp && disp !== lord) {
      const dispInScc = sccMemberSet.has(disp.toLowerCase());
      if (isSccLord || dispInScc) {
        sccCycleGuardsTriggered += 1;
      }
      const dispResps = k08Complete.responsibilityProfilesByPlanet[disp] ?? [];
      const firstDispResp = dispResps[0];
      if (firstDispResp && !respsKeyed.has(firstDispResp.responsibilityId)) {
        nagEdges.push({
          fromId: `${iv.hierarchyLevel}:${lord}`,
          toId: `dispositor:${disp}`,
          mechanism: 'ACT05_dispositor_transmission',
          depth: 1,
          cycleDamped: isSccLord || dispInScc,
        });
      }
    }
  }

  const natalActivationGraph: NatalActivationGraphProjection = {
    nagId: stableId('nag', referenceDateIso, ...stackResult.intervals.map((i) => `${i.hierarchyLevel}:${i.lord}`)),
    nodeCount: activatedResps.size + activatedHouses.size + stackResult.intervals.length,
    edgeCount: nagEdges.length,
    sccCycleGuardsTriggered,
    maxTraversalDepth: 1,
    activatedPlanetResponsibilities: Array.from(activatedResps),
    activatedHouseNumbers: Array.from(activatedHouses).sort((a, b) => a - b),
    activatedConfigurationIds: Array.from(activatedCdrs),
    edges: nagEdges,
  };

  // TI07: Configuration Activation Records (CAR)
  const activeLordSet = new Set(stackResult.intervals.map((i) => i.lord));
  const configurationActivations: ConfigurationActivationRecord[] =
    k08Complete.configurationDeliverabilityRecords.map((cdr) => {
      const matchedLords: PlanetaryStateSubjectName[] = [];
      for (const lord of activeLordSet) {
        if (cdr.participantIntegrity.participantIds.some((p) => p.toLowerCase().includes(lord.toLowerCase()))) {
          matchedLords.push(lord);
        }
      }
      if (matchedLords.length > 0) activatedCdrs.add(cdr.cdrId);

      let activationState: ConfigurationActivationRecord['activationState'] = 'dormant';
      if (matchedLords.length >= 2) {
        activationState =
          cdr.deliverabilityStatus === 'constrained'
            ? 'constrained_by_bottleneck'
            : cdr.modificationsAndConflicts.conflictCirIds.length > 0 && cdr.orientation === 'mixed'
              ? 'conflict_suppressed'
              : 'fully_co_activated';
      } else if (matchedLords.length === 1) {
        activationState =
          cdr.deliverabilityStatus === 'constrained'
            ? 'constrained_by_bottleneck'
            : 'partially_triggered';
      }

      return {
        carId: stableId('car', cdr.cdrId, referenceDateIso),
        cdrId: cdr.cdrId,
        configurationEntityId: cdr.configurationEntityId,
        name: cdr.name,
        configurationKind: cdr.configurationKind,
        orientation: cdr.orientation,
        activationState,
        activatingPeriodLords: matchedLords,
        activatingTransitPlanets: [],
        k08NatalDeliverabilityStatus: cdr.deliverabilityStatus,
        rationale:
          matchedLords.length === 0
            ? 'Configuration remains dormant under current active Dasha stack.'
            : `${cdr.configurationKind === 'dosha' ? 'Constraining Dosha' : 'Supporting Yoga'} triggered by active period lord(s): ${matchedLords.join(', ')}.`,
        ruleRefs: ['R06_TEMP_CYCLE_SAFE_NATAL_ACTIVATION'],
      };
    });
  natalActivationGraph.activatedConfigurationIds = Array.from(activatedCdrs);

  // TI08: Dependency & Bottleneck Activation Records
  const dependencyActivations: DependencyActivationRecord[] = [];
  for (const core of sccCores) {
    const triggeredBy = Array.from(activeLordSet).filter((l) =>
      core.memberEntities.some((m) => m.toLowerCase().includes(l.toLowerCase()))
    );
    dependencyActivations.push({
      depActivationId: stableId('dep_scc', core.sccId, referenceDateIso),
      dependencyRef: `scc:${core.memberEntities.join('_')}`,
      dependencyKind: 'tarjan_scc_cycle',
      activatedByPeriodLords: triggeredBy,
      isActiveNow: triggeredBy.length > 0,
      cyclicNonAmplificationEnforced: true,
      k08StatusPreserved: 'conditional',
      impactNote:
        triggeredBy.length > 0
          ? `Active lord(s) ${triggeredBy.join(', ')} belong to natal Tarjan SCC cycle (${core.memberEntities.join(' ↔ ')}); recursive amplification blocked (TM11).`
          : `Natal Tarjan SCC cycle (${core.memberEntities.join(' ↔ ')}) is currently inactive at active Dasha tiers.`,
      ruleRefs: ['R06_TEMP_CYCLE_SAFE_NATAL_ACTIVATION'],
    });
  }

  for (const bn of k08Complete.bottlenecks) {
    const triggeredBy = Array.from(activeLordSet).filter(
      (l) =>
        bn.limitingComponentRef.toLowerCase().includes(l.toLowerCase()) ||
        (k03.functionalOrientationProfiles[l]?.directHouseLordships.ruledHouses ?? []).some((h) =>
          bn.targetFunctionRef.includes(`H${h}`)
        )
    );
    dependencyActivations.push({
      depActivationId: stableId('dep_bn', bn.bottleneckId, referenceDateIso),
      dependencyRef: bn.bottleneckId,
      dependencyKind: 'k08_bottleneck',
      activatedByPeriodLords: triggeredBy,
      isActiveNow: triggeredBy.length > 0,
      cyclicNonAmplificationEnforced: true,
      k08StatusPreserved: 'constrained',
      impactNote:
        triggeredBy.length > 0
          ? `Natal bottleneck ${bn.targetFunctionRef} (${bn.mathMechanism}) entered active timing via ${triggeredBy.join(', ')}.`
          : `Natal bottleneck ${bn.targetFunctionRef} remains dormant in current period.`,
      ruleRefs: ['R06_TEMP_CYCLE_SAFE_NATAL_ACTIVATION'],
    });
  }

  // TI16: Transitions & Persistence Profiles
  const transitions: TemporalTransitionRecord[] = stackResult.upcomingTransitions.map((ut) => {
    const daysAway = (ut.transitionMs - targetMs) / MS_PER_DAY;
    return {
      transitionId: stableId('trans', ut.level, ut.fromLord, ut.toLord, Math.round(ut.transitionMs)),
      clockId:
        ut.level === 'mahadasha'
          ? 'vimshottari_mahadasha'
          : ut.level === 'antardasha'
            ? 'vimshottari_antardasha'
            : ut.level === 'pratyantardasha'
              ? 'vimshottari_pratyantardasha'
              : ut.level === 'sookshma'
                ? 'vimshottari_sookshma'
                : 'vimshottari_prana',
      hierarchyLevel: ut.level,
      fromLord: ut.fromLord,
      toLord: ut.toLord,
      transitionUtc: new Date(ut.transitionMs).toISOString(),
      daysFromTargetInstant: Number(daysAway.toFixed(2)),
      within90Days: daysAway >= 0 && daysAway <= 90,
      functionalShiftSummary: `${ut.level.toUpperCase()} shifts from ${ut.fromLord} to ${ut.toLord} in ${daysAway.toFixed(1)} days.`,
    };
  });

  const persistenceProfiles: PersistenceProfileRecord[] = Array.from(plidByPlanet.values()).map(
    (dossier) => {
      const ivs = stackResult.intervals.filter((i) => i.lord === dossier.planet);
      const maxDurDays = ivs.reduce((mx, i) => Math.max(mx, i.durationDays), 0);
      const minBoundaryHrs = ivs.reduce((mn, i) => Math.min(mn, i.boundaryProximityHours), 999999);
      const persistenceKind: PersistenceProfileRecord['persistenceKind'] =
        minBoundaryHrs < 24
          ? 'transition_boundary'
          : dossier.activeAtLevels.includes('mahadasha') || dossier.activeAtLevels.includes('antardasha')
            ? 'sustained_structural_corridor'
            : dossier.activeAtLevels.length >= 2
              ? 'episodic_oscillating'
              : 'transient_short_trigger';
      return {
        targetRef: `planet:${dossier.planet}`,
        persistenceKind,
        activeAcrossLevels: dossier.activeAtLevels,
        transitAnchorCount: 0,
        corridorDurationDays: Number(maxDurDays.toFixed(2)),
        note: `${dossier.planet} active at ${dossier.activeAtLevels.join(' + ')} (${maxDurDays.toFixed(1)}d max span).`,
      };
    }
  );

  const k09ChronologyHash = sha256Hex(
    JSON.stringify({
      referenceDateIso,
      targetUtcIso,
      dashaYearDays,
      activeStack: stackResult.activeLords,
      intervalIds: stackResult.intervals.map((i) => i.intervalId),
      cpiCount: cpiCells.length,
      carCount: configurationActivations.length,
      k08CompleteHash: k08Complete.k08CompleteHash,
    })
  );

  // Use NATURAL_BENEFICS / NATURAL_MALEFICS cleanly for diagnostic polarity tag
  const activeBenefitCount = Array.from(activeLordSet).filter((l) => NATURAL_BENEFICS.has(l)).length;
  const activeMaleficCount = Array.from(activeLordSet).filter((l) => NATURAL_MALEFICS.has(l)).length;
  const limitations: string[] = [
    `Vimshottari chronology computed dynamically using explicit ${dashaYearDays}-day tropical year basis (${activeBenefitCount} natural benefic / ${activeMaleficCount} natural malefic active stack lords).`,
  ];

  return {
    schemaVersion: K09_SCHEMA_VERSION,
    engineVersion: K09_ENGINE_VERSION,
    registryVersion: R06_TEMPORAL_REGISTRY_VERSION,
    referenceDateIso,
    targetUtcIso,
    dashaYearConventionDays: dashaYearDays,
    k08BaselineChartHash: k08Complete.baselineChartHash,
    k08CompleteHash: k08Complete.k08CompleteHash,
    k09ChronologyHash,
    canonicalUniversalActivationScore: null,
    compositeAuthorized: false,
    empiricalStatus: 'not_validated',
    clockRegistry,
    activeIntervals: stackResult.intervals,
    activeStack: stackResult.activeLords,
    temporalAuthorityProfiles,
    periodLordDossiers: Array.from(plidByPlanet.values()),
    coPeriodMatrix,
    natalActivationGraph,
    natalActivationRecords,
    configurationActivations,
    dependencyActivations,
    transitions,
    persistenceProfiles,
    r06RulesExecuted: Array.from(executedRules),
    limitations,
  };
}
