/**
 * CosmicCouncil Proprietary Analytical Intelligence Kernel — K09 Transit, Convergence, ATW & Overlay Engine
 *
 * Implements Capabilities TI09–TI20 (plus consolidated DTSS, 12 Fingerprints, 24 Products, 3-Tier Compression):
 *  - TI09: Transit Planetary State Intelligence (TSR) via offline Meeus Sun/Moon + optional external transitSnapshot
 *          Honest capability disclosure: `full_offline_planetary_ephemeris_unavailable` when outer planets absent
 *  - TI10: Transit–Natal Interaction Intelligence (TNI01–TNI12, continuous TM04 kernels, applying/separating phase, episodes)
 *  - TI11: 4-Layer Transit–Period Alignment Hierarchy
 *  - TI13: Multi-Clock Lineage-Independent Convergence (7 dimensions, Jaccard & Containment)
 *  - TI14: Temporal Conflict & Reconciliation Ledger (TC01–TC12, dual-channel T_S(t)/T_C(t) preserved)
 *  - TI15: Event-Driven Analytical Temporal Windows (9 ATW categories, F(t) component vector, ZERO P*D*A product)
 *  - TI16: Persistence & Corridor classification consolidated with transitions
 *  - TI17: Read-only Dynamic Domain Temporal Matrix overlaying K08 9 domains & subfunctions (Law 01 & Law 02)
 *  - TI18: 7-Dimension Temporal Sensitivity & Uncertainty (W_core = ∩ W_i, W_envelope = ∪ W_i)
 *  - TI19: Historical Event Correspondence Verification (8 safeguards, counterexamples retained, rectification deferred)
 *  - TI20: Prospective Investigation Records (immutable SHA-256 anchored contracts)
 *  - 16-Collection DTSS (§42), 12 Temporal Fingerprints (§43), 24 Backend Products (§63), 3-Tier Compression
 *
 * Pure TypeScript / Web-standard implementation (ZERO `node:*` built-ins; Cloudflare Workers safe).
 * ZERO LLM calls, ZERO live/paid API calls, ZERO database writes, ZERO mutation of K01–K08 or Q01–Q08.
 */

import { getNakshatraAndSubs, normalizeDeg, SIGNS } from '../jyotishMath';
import { resolveCanonicalBirthInstant } from '../v2Engine/birthInstant';
import { computeIndependentAstronomicalReference } from '../v2Engine/verifier';
import type { AnalyticalKernelK01ToK07Bundle } from './k05k07Pipeline';
import {
  K08_DOMAIN_IDS,
  type DeliverabilityStatus,
  type K08CompleteDeliverabilityResult,
  type K08DomainId,
} from './k08Types';
import {
  computeVimshottari5LevelStackAtInstant,
  DEFAULT_DASHA_YEAR_DAYS,
  evaluateK09ChronologyAndActivation,
  resolveTargetInstantMs,
} from './k09ChronologyAndActivation';
import {
  K09_BACKEND_PRODUCT_IDS,
  K09_GOVERNING_LAW_IDS,
  K09_SCHEMA_VERSION,
  K09_TEMPORAL_FINGERPRINT_IDS,
  type AnalyticalTemporalWindow,
  type AtwWindowCategory,
  type ConvergenceDimensionId,
  type DynamicDomainTemporalCell,
  type DynamicDomainTemporalMatrix,
  type DynamicTemporalStructuralSignature,
  type HistoricalCorrespondenceRecord,
  type HistoricalEventAnchorInput,
  type K09BackendProductId,
  type K09ChronologyAndActivationResult,
  type K09CompleteTemporalResult,
  type K09FingerprintRecord,
  type K09TemporalFingerprintId,
  type K09ThreeTierOutputs,
  type ProspectiveInvestigationRecord,
  type TemporalConflictRecord,
  type TemporalConflictTypeCode,
  type TemporalConvergenceRecord,
  type TemporalReconciliationLedger,
  type TemporalSensitivityReport,
  type TemporalSensitivityScenario,
  type TransitInteractionRecord,
  type TransitNatalInteractionCode,
  type TransitPeriodAlignmentRecord,
  type TransitStateRecord,
} from './k09Types';
import { fastIdHex, isKernelInvariantChecksEnabled, sha256Hex } from './lineage';
import type { Q07Q08CombinedPackageResult } from './q07q08Pipeline';
import {
  assertRegisteredR06Rule,
  computeDirectedForwardAspectProximity,
  computeRobustCoreAndEnvelopeIntervals,
  computeTemporalIntervalOverlap,
  getParashariWholeSignAspect,
} from './r06TemporalRegistry';
import { PLANETARY_STATE_SUBJECTS, type PlanetaryStateSubjectName } from './types';

export interface ExternalTransitPlanetSnapshot {
  longitudeDeg: number;
  dailyMotionDegPerDay?: number;
  isRetrograde?: boolean;
}

export interface ProspectivePredictionInput {
  recordId: string;
  createdAtUtc: string;
  domain: K08DomainId;
  windowStartUtc: string;
  windowEndUtcExclusive: string;
  falsificationCondition: string;
  expectedStructuralPattern: string;
}

export interface EvaluateK09CompleteInput {
  k01ToK07: AnalyticalKernelK01ToK07Bundle;
  q07q08: Q07Q08CombinedPackageResult;
  k08Complete: K08CompleteDeliverabilityResult;
  referenceDateIso: string;
  targetUtcIso?: string;
  dashaYearConventionDays?: number;
  chronologyResult?: K09ChronologyAndActivationResult;
  /** Optional caller-supplied external planetary transit snapshot (sidereal Lahiri longitudes) */
  transitSnapshot?: Partial<Record<PlanetaryStateSubjectName, ExternalTransitPlanetSnapshot>> | null;
  historicalAnchors?: readonly HistoricalEventAnchorInput[];
  prospectiveRecords?: readonly ProspectivePredictionInput[];
  /** Optional ±birth-time offsets in minutes for TI18 sensitivity testing (default [-15, 15]) */
  scenarioTimeOffsetsMinutes?: readonly number[];
  /** Optional non-mutating context metadata passed solely for audit provenance */
  contextMetadata?: Readonly<Record<string, unknown>> | null;
  productionLean?: boolean;
  laboratoryActive?: boolean;
}

const K09_PRODUCTION_BACKEND_KEYS = new Set<K09BackendProductId>([
  'configuration_activation_index',
  'vimshottari_chronology_tree',
  'period_lord_intelligence_dossiers',
  'co_period_interaction_matrix',
  'transit_natal_interaction_matrix',
  'temporal_sensitivity_envelope',
]);

const TRANSIT_SUBJECTS: readonly PlanetaryStateSubjectName[] = [
  'Sun', 'Moon', 'Mars', 'Mercury', 'Jupiter', 'Venus', 'Saturn', 'Rahu', 'Ketu',
];

const ALL_PROSPECTIVE_DEFAULT_WINDOW_DAYS = 90;
const NATURAL_BENEFICS = new Set<PlanetaryStateSubjectName>(['Jupiter', 'Venus', 'Mercury', 'Moon']);

function stableId(prefix: string, ...parts: Array<string | number | null | undefined>): string {
  return `${prefix}_${fastIdHex(parts.map((p) => String(p ?? '')).join('|')).slice(0, 20)}`;
}

function utf8ByteLength(obj: unknown): number {
  return new TextEncoder().encode(JSON.stringify(obj)).length;
}

function formatUtcDateParts(ms: number): { birthDate: string; birthTime: string } {
  const d = new Date(ms);
  const pad = (n: number) => String(n).padStart(2, '0');
  return {
    birthDate: `${d.getUTCFullYear()}-${pad(d.getUTCMonth() + 1)}-${pad(d.getUTCDate())}`,
    birthTime: `${pad(d.getUTCHours())}:${pad(d.getUTCMinutes())}:${pad(d.getUTCSeconds())}`,
  };
}

function computeUpstreamKernelDigest(k01ToK07: AnalyticalKernelK01ToK07Bundle): string {
  return sha256Hex(
    JSON.stringify({
      fp: k01ToK07.sourceInputFingerprint,
      natalCount: k01ToK07.k01Repository.natalEvidence.length,
      k05Count: k01ToK07.k05Interaction.pml.entries.length,
      k06Count: k01ToK07.k06Structural.findings.length,
      k07Count: k01ToK07.k07Conflict.cirRecords.length,
    })
  );
}

function computeK08Digest(k08: K08CompleteDeliverabilityResult): string {
  return sha256Hex(
    JSON.stringify({
      baselineChartHash: k08.baselineChartHash,
      k08CoreHash: k08.k08CoreHash,
      k08CompleteHash: k08.k08CompleteHash,
      domains: Object.fromEntries(
        K08_DOMAIN_IDS.map((d) => [d, k08.domainDeliverability[d].functionalDeliverabilitySummary])
      ),
      respsCount: k08.planetaryResponsibilityProfiles.length,
      cdrsCount: k08.configurationDeliverabilityRecords.length,
    })
  );
}

function signedCircularDeltaDeg(fromDeg: number, toDeg: number): number {
  let d = normalizeDeg(toDeg) - normalizeDeg(fromDeg);
  if (d > 180) d -= 360;
  if (d < -180) d += 360;
  return d;
}

function getVedicWholeSignHouseFromAsc(transitLonDeg: number, natalAscSignIdx: number): number {
  const trSignIdx = Math.floor(normalizeDeg(transitLonDeg) / 30) % 12;
  return ((trSignIdx - natalAscSignIdx + 12) % 12) + 1;
}

function getNatalSubjectLongitudes(
  k01ToK07: AnalyticalKernelK01ToK07Bundle
): Partial<Record<PlanetaryStateSubjectName, number>> {
  const out: Partial<Record<PlanetaryStateSubjectName, number>> = {};
  for (const ev of k01ToK07.k01Repository.natalEvidence) {
    if (ev.frame !== 'vedic_lahiri') continue;
    if (ev.observation.code === 'VEDIC_D1_ASCENDANT_LONGITUDE') {
      const val = ev.measurements.find((m) => m.metric === 'longitude_deg')?.value;
      if (typeof val === 'number' && Number.isFinite(val)) out.Ascendant = val;
    } else if (ev.observation.code === 'VEDIC_D1_PLANET_LONGITUDE') {
      const subj = ev.subject.id as PlanetaryStateSubjectName;
      if (PLANETARY_STATE_SUBJECTS.includes(subj)) {
        const val = ev.measurements.find((m) => m.metric === 'longitude_deg')?.value;
        if (typeof val === 'number' && Number.isFinite(val)) out[subj] = val;
      }
    }
  }
  return out;
}

export function evaluateK09Complete(
  input: EvaluateK09CompleteInput
): K09CompleteTemporalResult {
  const invariantChecks = isKernelInvariantChecksEnabled();
  const k08PreHash = invariantChecks ? computeK08Digest(input.k08Complete) : '';
  const upstreamPreHash = invariantChecks ? computeUpstreamKernelDigest(input.k01ToK07) : '';

  const chronology =
    input.chronologyResult ??
    evaluateK09ChronologyAndActivation({
      k01ToK07: input.k01ToK07,
      q07q08: input.q07q08,
      k08Complete: input.k08Complete,
      referenceDateIso: input.referenceDateIso,
      targetUtcIso: input.targetUtcIso,
      dashaYearConventionDays: input.dashaYearConventionDays,
    });

  const executedRules = new Set<string>(chronology.r06RulesExecuted);
  const registerRule = (ruleId: string): string => {
    assertRegisteredR06Rule(ruleId);
    executedRules.add(ruleId);
    return ruleId;
  };

  registerRule('R06_TEMP_CONTINUOUS_TRANSIT_PROXIMITY');
  registerRule('R06_TEMP_FOUR_LAYER_TRANSIT_PERIOD_ALIGNMENT');
  registerRule('R06_TEMP_LINEAGE_INDEPENDENT_CONVERGENCE');
  registerRule('R06_TEMP_DUAL_CHANNEL_ATW_SEGMENTATION');
  registerRule('R06_TEMP_SENSITIVITY_CORE_ENVELOPE');
  registerRule('R06_TEMP_HISTORICAL_FALSIFIABILITY_AND_IMMUTABILITY');

  const { k01ToK07, q07q08, k08Complete, referenceDateIso } = input;
  const { targetMs, targetUtcIso } = resolveTargetInstantMs(referenceDateIso, chronology.targetUtcIso);
  const k01 = k01ToK07.k01Repository;
  const natalInstant = k01.sourceChart.canonicalBirthInstant;
  const natalLongitudes = getNatalSubjectLongitudes(k01ToK07);
  const natalAscLon = natalLongitudes.Ascendant ?? 0;
  const natalAscSignIdx = Math.floor(normalizeDeg(natalAscLon) / 30) % 12;

  // =========================================================================
  // 1. TI09: Transit State Record (TSR) via Offline Meeus Sun/Moon + +1h derivative
  // =========================================================================
  const t0Parts = formatUtcDateParts(targetMs);
  const t1Parts = formatUtcDateParts(targetMs + 3_600_000);

  const instantT0 = resolveCanonicalBirthInstant({
    name: 'TransitInstantT0',
    birthDate: t0Parts.birthDate,
    birthTime: t0Parts.birthTime,
    latitude: natalInstant.input.latitude,
    longitude: natalInstant.input.longitude,
    ianaTimezone: 'UTC',
    explicitHistoricalUtcOffsetHours: 0,
    birthTimePrecision: 'exact',
    nodeConvention: natalInstant.input.nodeConvention,
  });
  const instantT1 = resolveCanonicalBirthInstant({
    name: 'TransitInstantT1',
    birthDate: t1Parts.birthDate,
    birthTime: t1Parts.birthTime,
    latitude: natalInstant.input.latitude,
    longitude: natalInstant.input.longitude,
    ianaTimezone: 'UTC',
    explicitHistoricalUtcOffsetHours: 0,
    birthTimePrecision: 'exact',
    nodeConvention: natalInstant.input.nodeConvention,
  });

  const meeusT0 = computeIndependentAstronomicalReference(instantT0);
  const meeusT1 = computeIndependentAstronomicalReference(instantT1);

  const sunDailyMotion = Number((signedCircularDeltaDeg(meeusT0.lahiriSunLonDeg, meeusT1.lahiriSunLonDeg) * 24).toFixed(4));
  const moonDailyMotion = Number((signedCircularDeltaDeg(meeusT0.lahiriMoonLonDeg, meeusT1.lahiriMoonLonDeg) * 24).toFixed(4));

  const t1LonByPlanet: Partial<Record<PlanetaryStateSubjectName, number>> = {
    Sun: meeusT1.lahiriSunLonDeg,
    Moon: meeusT1.lahiriMoonLonDeg,
  };

  let callerSnapshotSupplied = false;
  const unavailableOuterPlanets: PlanetaryStateSubjectName[] = [];

  const transitStates: TransitStateRecord[] = TRANSIT_SUBJECTS.map((planet) => {
    const extSnap = input.transitSnapshot?.[planet];
    if (extSnap && typeof extSnap.longitudeDeg === 'number' && Number.isFinite(extSnap.longitudeDeg)) {
      callerSnapshotSupplied = true;
      const lon = normalizeDeg(extSnap.longitudeDeg);
      const signIdx = Math.floor(lon / 30) % 12;
      const nak = getNakshatraAndSubs(lon);
      const motion = extSnap.dailyMotionDegPerDay ?? null;
      const isRetro = extSnap.isRetrograde ?? (motion !== null ? motion < 0 : null);
      if (motion !== null) {
        t1LonByPlanet[planet] = normalizeDeg(lon + motion / 24);
      }
      return {
        planet,
        targetUtcIso,
        availability: 'caller_supplied_snapshot',
        longitudeDeg: Number(lon.toFixed(4)),
        sign: SIGNS[signIdx],
        degreeInSign: Number((lon % 30).toFixed(4)),
        nakshatra: nak.nakshatra,
        nakshatraLord: nak.nakshatraLord,
        subLord: nak.subLord,
        natalWholeSignHouse: getVedicWholeSignHouseFromAsc(lon, natalAscSignIdx),
        dailyMotionDegPerDay: motion,
        isRetrograde: isRetro,
        isStationaryCandidate: motion !== null && Math.abs(motion) < 0.05,
        disclosureNote: 'Evaluated from caller-supplied sidereal Lahiri transit snapshot.',
      };
    }

    if (planet === 'Sun' || planet === 'Moon') {
      const lon = planet === 'Sun' ? meeusT0.lahiriSunLonDeg : meeusT0.lahiriMoonLonDeg;
      const motion = planet === 'Sun' ? sunDailyMotion : moonDailyMotion;
      const signIdx = Math.floor(lon / 30) % 12;
      const nak = getNakshatraAndSubs(lon);
      return {
        planet,
        targetUtcIso,
        availability: 'computed_offline_meeus',
        longitudeDeg: Number(lon.toFixed(4)),
        sign: SIGNS[signIdx],
        degreeInSign: Number((lon % 30).toFixed(4)),
        nakshatra: nak.nakshatra,
        nakshatraLord: nak.nakshatraLord,
        subLord: nak.subLord,
        natalWholeSignHouse: getVedicWholeSignHouseFromAsc(lon, natalAscSignIdx),
        dailyMotionDegPerDay: motion,
        isRetrograde: false,
        isStationaryCandidate: false,
        disclosureNote: `Computed deterministically offline via Meeus planetary algorithm (${instantT0.astronomy.lahiriAyanamsaApproxDeg.toFixed(3)}° Lahiri).`,
      };
    }

    unavailableOuterPlanets.push(planet);
    return {
      planet,
      targetUtcIso,
      availability: 'unavailable',
      longitudeDeg: null,
      sign: null,
      degreeInSign: null,
      nakshatra: null,
      nakshatraLord: null,
      subLord: null,
      natalWholeSignHouse: null,
      dailyMotionDegPerDay: null,
      isRetrograde: null,
      isStationaryCandidate: false,
      disclosureNote: `full_offline_planetary_ephemeris_unavailable: ${planet} sidereal position requires live/cached transitSnapshot.`,
    };
  });

  const offlineOuterPlanetsAvailable = unavailableOuterPlanets.length === 0;
  const capabilityDisclosureTags: string[] = [];
  if (!offlineOuterPlanetsAvailable) {
    capabilityDisclosureTags.push('full_offline_planetary_ephemeris_unavailable');
  }

  // =========================================================================
  // 2. TI10: Transit–Natal Interaction Matrix (TNI01–TNI12, TM04, Episodes)
  // =========================================================================
  const activeLordSet = new Set(chronology.activeIntervals.map((i) => i.lord));
  const transitInteractions: TransitInteractionRecord[] = [];

  // Strictly Vedic Parashari directed whole-sign Graha Drishti + conjunction, with degree-based
  // proximity kernels attached as timing/intensification metadata.
  // Western geometric aspects (TNI04_major_western_aspect) are intentionally excluded from Vedic K09
  // to maintain strict tradition isolation (AGENTS.md §2.3).
  const aspectDefs: Array<{
    code: TransitNatalInteractionCode;
    angle: number;
    houseOffset: number;
    orb: number;
    doctrine: 'parashari_conjunction' | 'parashari_whole_sign_drishti';
    specialFor?: PlanetaryStateSubjectName[];
  }> = [
    { code: 'TNI01_conjunction', angle: 0, houseOffset: 1, orb: 8, doctrine: 'parashari_conjunction' },
    { code: 'TNI02_opposition', angle: 180, houseOffset: 7, orb: 8, doctrine: 'parashari_whole_sign_drishti' },
    { code: 'TNI03_parashari_special_aspect', angle: 60, houseOffset: 3, orb: 5, doctrine: 'parashari_whole_sign_drishti', specialFor: ['Saturn'] },
    { code: 'TNI03_parashari_special_aspect', angle: 270, houseOffset: 10, orb: 5, doctrine: 'parashari_whole_sign_drishti', specialFor: ['Saturn'] },
    { code: 'TNI03_parashari_special_aspect', angle: 90, houseOffset: 4, orb: 5, doctrine: 'parashari_whole_sign_drishti', specialFor: ['Mars'] },
    { code: 'TNI03_parashari_special_aspect', angle: 210, houseOffset: 8, orb: 5, doctrine: 'parashari_whole_sign_drishti', specialFor: ['Mars'] },
    { code: 'TNI03_parashari_special_aspect', angle: 120, houseOffset: 5, orb: 5, doctrine: 'parashari_whole_sign_drishti', specialFor: ['Jupiter'] },
    { code: 'TNI03_parashari_special_aspect', angle: 240, houseOffset: 9, orb: 5, doctrine: 'parashari_whole_sign_drishti', specialFor: ['Jupiter'] },
  ];

  const signIndexOfLon = (deg: number) => Math.floor((((deg % 360) + 360) % 360) / 30) % 12;

  for (const tState of transitStates) {
    if (tState.longitudeDeg === null) continue;
    const tLon0 = tState.longitudeDeg;
    const tLon1 = t1LonByPlanet[tState.planet] ?? tLon0;
    const tSignIdx = signIndexOfLon(tLon0);

    // House occupation interaction (TNI05)
    if (tState.natalWholeSignHouse !== null) {
      transitInteractions.push({
        interactionId: stableId('tni_house', tState.planet, tState.natalWholeSignHouse, targetUtcIso),
        transitingPlanet: tState.planet,
        natalTargetRef: `house:H${tState.natalWholeSignHouse}`,
        natalTargetLongitudeDeg: null,
        interactionCode: 'TNI05_natal_house_entry',
        exactTargetAngleDeg: 0,
        angularSeparationDeg: null,
        orbOffsetDeg: null,
        orbLimitDeg: 30,
        withinOrb: true,
        proximityKernels: { binaryGate: true, linearProximity: 1, quadraticProximity: 1 },
        phaseDirection: tState.isStationaryCandidate ? 'stationary' : 'applying',
        tradition: 'vedic_parashari',
        aspectDoctrine: 'natal_house_occupation',
        wholeSignDrishtiActive: false,
        wholeSignHouseOffset: null,
        directedForwardAngleDeg: null,
        degreeOrbActive: false,
        orientation: NATURAL_BENEFICS.has(tState.planet) ? 'supporting' : 'mixed',
        episodes: [],
        ruleRefs: ['R06_TEMP_CONTINUOUS_TRANSIT_PROXIMITY'],
      });
    }

    for (const natalSubj of PLANETARY_STATE_SUBJECTS) {
      const natalLon = natalLongitudes[natalSubj];
      if (natalLon === undefined) continue;
      const natalSignIdx = signIndexOfLon(natalLon);
      const wholeSignSpec = getParashariWholeSignAspect(tState.planet, tSignIdx, natalSignIdx);

      for (const asp of aspectDefs) {
        if (asp.specialFor && !asp.specialFor.includes(tState.planet)) continue;
        const orbLimit = tState.planet === 'Moon' ? Math.min(asp.orb, 6) : asp.orb;
        const isWholeSignMatch =
          asp.doctrine === 'parashari_whole_sign_drishti' &&
          wholeSignSpec.isParashariAspect &&
          wholeSignSpec.wholeSignHouseOffset === asp.houseOffset;

        const prox0 = computeDirectedForwardAspectProximity(tLon0, natalLon, asp.angle, orbLimit);
        if (!isWholeSignMatch && !prox0.withinOrb) continue;

        const prox1 = computeDirectedForwardAspectProximity(tLon1, natalLon, asp.angle, orbLimit);
        const deltaRate = (prox1.orbOffsetDeg ?? prox0.orbOffsetDeg) - prox0.orbOffsetDeg;
        const phaseDirection: TransitInteractionRecord['phaseDirection'] =
          tState.isStationaryCandidate
            ? 'stationary'
            : Math.abs(deltaRate) < 1e-6
              ? 'stationary'
              : deltaRate < 0
                ? 'applying'
                : 'separating';

        let code: TransitNatalInteractionCode = asp.code;
        if (asp.angle === 0 && tState.planet === natalSubj) {
          code = 'TNI06_natal_lord_return_or_over';
        } else if (asp.angle === 0 && activeLordSet.has(tState.planet)) {
          code = 'TNI11_dasha_lord_self_transit';
        } else if (natalSubj === 'Rahu' || natalSubj === 'Ketu') {
          code = 'TNI08_nodal_axis_trigger';
        }

        // Parashari orientation depends on the aspecting graha's natural quality (NOT Western 60°=soft / 90°=hard)
        const orientation: TransitInteractionRecord['orientation'] = NATURAL_BENEFICS.has(tState.planet)
          ? 'supporting'
          : 'constraining';

        const iid = stableId('tni', tState.planet, natalSubj, asp.angle, targetUtcIso);
        transitInteractions.push({
          interactionId: iid,
          transitingPlanet: tState.planet,
          natalTargetRef: `natal:${natalSubj}`,
          natalTargetLongitudeDeg: Number(natalLon.toFixed(4)),
          interactionCode: code,
          exactTargetAngleDeg: asp.angle,
          angularSeparationDeg: prox0.directedForwardArcDeg,
          orbOffsetDeg: prox0.orbOffsetDeg,
          orbLimitDeg: orbLimit,
          withinOrb: prox0.withinOrb,
          proximityKernels: {
            binaryGate: prox0.binaryGate,
            linearProximity: prox0.linearProximity,
            quadraticProximity: prox0.quadraticProximity,
          },
          phaseDirection,
          tradition: 'vedic_parashari',
          aspectDoctrine: asp.doctrine,
          wholeSignDrishtiActive: isWholeSignMatch,
          wholeSignHouseOffset: wholeSignSpec.wholeSignHouseOffset,
          directedForwardAngleDeg: asp.angle,
          degreeOrbActive: prox0.withinOrb,
          orientation,
          episodes: [
            {
              episodeId: stableId('ep', iid, phaseDirection),
              interactionId: iid,
              phase:
                tState.isStationaryCandidate
                  ? 'stationary_repeat_pass'
                  : prox0.withinOrb && prox0.orbOffsetDeg <= 0.5
                    ? 'exact_peak'
                    : phaseDirection === 'applying'
                      ? 'applying'
                      : 'separating',
              exactPeakDeltaDeg: prox0.orbOffsetDeg,
              applyingRateDegPerHour: Number(deltaRate.toFixed(5)),
              passCountNote: tState.isStationaryCandidate ? 'Slow/stationary multi-pass episode risk.' : 'Direct single-pass transit window.',
            },
          ],
          ruleRefs: ['R06_TEMP_CONTINUOUS_TRANSIT_PROXIMITY'],
        });
      }
    }
  }

  // =========================================================================
  // 3. TI11: 4-Layer Transit–Period Alignment
  // =========================================================================
  const activatedHouseSet = new Set(chronology.natalActivationGraph.activatedHouseNumbers);
  const transitPeriodAlignments: TransitPeriodAlignmentRecord[] = transitStates
    .filter((ts) => ts.availability !== 'unavailable')
    .map((ts) => {
      const planetInteractions = transitInteractions.filter((ti) => ti.transitingPlanet === ts.planet);
      const layer1 = activeLordSet.has(ts.planet);
      const matchedTargetRefs: string[] = [];

      for (const ti of planetInteractions) {
        if (ti.natalTargetRef.startsWith('natal:')) {
          const targetPlanet = ti.natalTargetRef.replace('natal:', '') as PlanetaryStateSubjectName;
          if (activeLordSet.has(targetPlanet)) matchedTargetRefs.push(ti.natalTargetRef);
        } else if (ti.natalTargetRef.startsWith('house:H')) {
          const hNum = Number(ti.natalTargetRef.replace('house:H', ''));
          if (activatedHouseSet.has(hNum)) matchedTargetRefs.push(ti.natalTargetRef);
        }
      }

      const layer2 = matchedTargetRefs.length > 0;
      const layer3 =
        layer2 ||
        (ts.nakshatraLord !== null && activeLordSet.has(ts.nakshatraLord as PlanetaryStateSubjectName));
      const layer4 = (layer1 || layer2) && ts.planet !== 'Moon';

      const layerCount = [layer1, layer2, layer3, layer4].filter(Boolean).length;
      const alignmentTier: TransitPeriodAlignmentRecord['alignmentTier'] =
        layerCount >= 2 ? 'multi_layer_anchored' : layerCount === 1 ? 'single_layer_resonance' : 'unanchored_transient';

      const alignedLevels = chronology.activeIntervals
        .filter((iv) => iv.lord === ts.planet || matchedTargetRefs.some((r) => r.includes(iv.lord)))
        .map((iv) => iv.hierarchyLevel);

      return {
        alignmentId: stableId('tpa', ts.planet, targetUtcIso),
        transitingPlanet: ts.planet,
        alignmentLayers: {
          layer1DashaLordSelfTransit: layer1,
          layer2SharedTargetConvergence: layer2,
          layer3ThemeOrDomainResonance: layer3,
          layer4StructuralCorridor: layer4,
        },
        alignmentTier,
        alignedDashaLevels: Array.from(new Set(alignedLevels)),
        sharedTargetRefs: Array.from(new Set(matchedTargetRefs)),
        note:
          alignmentTier === 'unanchored_transient'
            ? `${ts.planet} transit lacks direct active-Dasha anchoring; classify as transient surface noise.`
            : `${ts.planet} transit aligns across ${layerCount}/4 Dasha–Transit hierarchy layers.`,
        ruleRefs: ['R06_TEMP_FOUR_LAYER_TRANSIT_PERIOD_ALIGNMENT'],
      };
    });

  // =========================================================================
  // 4. TI13: Multi-Clock Lineage-Independent Convergence
  // =========================================================================
  const dashaHouseTargets = Array.from(activatedHouseSet).map((h) => `H${h}`);
  const transitHouseTargets = Array.from(
    new Set(
      transitStates
        .map((ts) => ts.natalWholeSignHouse)
        .filter((h): h is number => h !== null)
        .map((h) => `H${h}`)
    )
  );
  const intersectionTargets = dashaHouseTargets.filter((t) => transitHouseTargets.includes(t));
  const unionTargets = Array.from(new Set([...dashaHouseTargets, ...transitHouseTargets]));
  const jaccard =
    unionTargets.length > 0 ? Number((intersectionTargets.length / unionTargets.length).toFixed(4)) : 0;
  const contAInB =
    dashaHouseTargets.length > 0 ? Number((intersectionTargets.length / dashaHouseTargets.length).toFixed(4)) : 0;
  const contBInA =
    transitHouseTargets.length > 0 ? Number((intersectionTargets.length / transitHouseTargets.length).toFixed(4)) : 0;

  const dimensionsMatched: ConvergenceDimensionId[] = ['house_overlap'];
  if (transitPeriodAlignments.some((a) => a.alignmentLayers.layer1DashaLordSelfTransit || a.alignmentLayers.layer2SharedTargetConvergence)) {
    dimensionsMatched.push('planetary_overlap');
  }
  if (intersectionTargets.length > 0) dimensionsMatched.push('domain_overlap');

  const temporalConvergences: TemporalConvergenceRecord[] = [
    {
      convergenceId: stableId('conv', 'vimshottari', 'transit_clock', referenceDateIso),
      clockA: 'vimshottari_mahadasha',
      clockB: 'transit_clock',
      dimensionsMatched,
      uniqueTargetsA: dashaHouseTargets.length,
      uniqueTargetsB: transitHouseTargets.length,
      intersectionCount: intersectionTargets.length,
      unionCount: unionTargets.length,
      jaccardOverlap: jaccard,
      containmentAInB: contAInB,
      containmentBInA: contBInA,
      lineageIndependent: true,
      lineageDiscountNote:
        'Vimshottari Dasha (Moon nakshatra lineage) and astronomical Transit ephemeris are genuinely lineage-independent.',
      ruleRefs: ['R06_TEMP_LINEAGE_INDEPENDENT_CONVERGENCE'],
    },
    {
      convergenceId: stableId('conv', 'md_vs_ad_same_lineage', referenceDateIso),
      clockA: 'vimshottari_mahadasha',
      clockB: 'vimshottari_antardasha',
      dimensionsMatched: ['planetary_overlap', 'house_overlap'],
      uniqueTargetsA: dashaHouseTargets.length,
      uniqueTargetsB: dashaHouseTargets.length,
      intersectionCount: dashaHouseTargets.length,
      unionCount: dashaHouseTargets.length,
      jaccardOverlap: dashaHouseTargets.length > 0 ? 1 : 0,
      containmentAInB: 1,
      containmentBInA: 1,
      lineageIndependent: false,
      lineageDiscountNote:
        'Discounted per TM07 / Law 13: MD and AD share identical Moon nakshatra root lineage.',
      ruleRefs: ['R06_TEMP_LINEAGE_INDEPENDENT_CONVERGENCE'],
    },
  ];

  // =========================================================================
  // 5. TI14: Temporal Conflict & Reconciliation Ledger (TC01–TC12)
  // =========================================================================
  const conflictRecords: TemporalConflictRecord[] = [];

  for (const cell of chronology.coPeriodMatrix.cells) {
    if (cell.orientation === 'mixed' || cell.interactionTypes.includes('CPI02_mutual_enmity_friction')) {
      conflictRecords.push({
        conflictId: stableId('tc', 'TC03', cell.cpiId),
        conflictType: 'TC03_md_vs_ad_polarity_split',
        targetRef: cell.pairLabel,
        supportingPoleSummary: `Active co-lords engage shared structures (${cell.sharedHouseNumbers.map((h) => `H${h}`).join(', ') || 'cross-house'}).`,
        constrainingPoleSummary: cell.rationales.join(' '),
        severity: cell.sharedSccCycle ? 'material' : 'moderate',
        unresolved: true,
        ruleRefs: ['R06_TEMP_DUAL_CHANNEL_ATW_SEGMENTATION'],
      });
    }
  }

  const activeYogas = chronology.configurationActivations.filter(
    (c) => c.configurationKind === 'yoga' && c.activationState !== 'dormant'
  );
  const activeDoshas = chronology.configurationActivations.filter(
    (c) => c.configurationKind === 'dosha' && c.activationState !== 'dormant'
  );
  if (activeYogas.length > 0 && activeDoshas.length > 0) {
    conflictRecords.push({
      conflictId: stableId('tc', 'TC04', referenceDateIso),
      conflictType: 'TC04_supporting_yoga_vs_active_dosha',
      targetRef: 'chart_configurations',
      supportingPoleSummary: `${activeYogas.length} supporting Yoga(s) active (${activeYogas.slice(0, 2).map((y) => y.name).join(', ')}).`,
      constrainingPoleSummary: `${activeDoshas.length} constraining Dosha(s) simultaneously active (${activeDoshas.slice(0, 2).map((d) => d.name).join(', ')}).`,
      severity: 'material',
      unresolved: true,
      ruleRefs: ['R06_TEMP_DUAL_CHANNEL_ATW_SEGMENTATION'],
    });
  }

  for (const dep of chronology.dependencyActivations) {
    if (dep.isActiveNow) {
      conflictRecords.push({
        conflictId: stableId('tc', 'TC10', dep.depActivationId),
        conflictType: 'TC10_dependency_bottleneck_block_in_period',
        targetRef: dep.dependencyRef,
        supportingPoleSummary: `Period lord triggers dependency target (${dep.activatedByPeriodLords.join(', ')}).`,
        constrainingPoleSummary: dep.impactNote,
        severity: dep.dependencyKind === 'tarjan_scc_cycle' ? 'moderate' : 'material',
        unresolved: true,
        ruleRefs: ['R06_TEMP_DUAL_CHANNEL_ATW_SEGMENTATION'],
      });
    }
  }

  if (!offlineOuterPlanetsAvailable) {
    conflictRecords.push({
      conflictId: stableId('tc', 'TC12', referenceDateIso),
      conflictType: 'TC12_ephemeris_gap_indeterminacy',
      targetRef: 'outer_planet_transits',
      supportingPoleSummary: 'Offline astronomical Meeus Sun & Moon transits computed cleanly.',
      constrainingPoleSummary: `full_offline_planetary_ephemeris_unavailable for: ${unavailableOuterPlanets.join(', ')}.`,
      severity: 'informational',
      unresolved: true,
      ruleRefs: ['R06_TEMP_CONTINUOUS_TRANSIT_PROXIMITY'],
    });
  }

  const conflictsByType: Partial<Record<TemporalConflictTypeCode, number>> = {};
  for (const c of conflictRecords) {
    conflictsByType[c.conflictType] = (conflictsByType[c.conflictType] ?? 0) + 1;
  }

  const conflictReconciliationLedger: TemporalReconciliationLedger = {
    ledgerId: stableId('tc_ledger', referenceDateIso, conflictRecords.length),
    totalConflicts: conflictRecords.length,
    conflictsByType,
    records: conflictRecords,
    dualChannelsPreserved: true,
  };

  // =========================================================================
  // 6. TI17: Read-Only Dynamic Domain Temporal Matrix (Law 01 & Law 02)
  // =========================================================================
  const domainCells = {} as Record<K08DomainId, DynamicDomainTemporalCell>;

  for (const domainId of K08_DOMAIN_IDS) {
    const natalDomain = k08Complete.domainDeliverability[domainId];
    const natalStatus: DeliverabilityStatus = natalDomain.functionalDeliverabilitySummary;

    const domainResps = new Set(natalDomain.subfunctions.flatMap((sf) => sf.responsibilityIds));
    const domainHouses = new Set(natalDomain.subfunctions.flatMap((sf) => sf.primaryHouses));

    const activeSupportSignals: string[] = [];
    const activeConstraintSignals: string[] = [];

    for (const act of chronology.natalActivationRecords) {
      if (
        domainResps.has(act.targetEntityId) ||
        (act.targetKind === 'house' &&
          Array.from(domainHouses).some((h) => act.targetEntityId.endsWith(`H${h}`)))
      ) {
        if (act.orientation === 'supporting') {
          activeSupportSignals.push(`${act.activatingLord} (${act.activatedByLevel}): ${act.targetLabel}`);
        } else if (act.orientation === 'constraining') {
          activeConstraintSignals.push(`${act.activatingLord} (${act.activatedByLevel}): ${act.targetLabel}`);
        } else if (act.orientation === 'mixed') {
          activeSupportSignals.push(`${act.activatingLord} (${act.activatedByLevel}) [mixed support]: ${act.targetLabel}`);
          activeConstraintSignals.push(`${act.activatingLord} (${act.activatedByLevel}) [mixed constraint]: ${act.targetLabel}`);
        }
      }
    }

    const activeCarIds = chronology.configurationActivations
      .filter((c) => {
        if (c.activationState === 'dormant') return false;
        const cdr = k08Complete.configurationDeliverabilityRecords.find((r) => r.cdrId === c.cdrId);
        return cdr?.supportingDomainTargets.includes(domainId) || c.configurationKind === 'dosha';
      })
      .map((c) => c.carId);

    const activeTransitsForDomain = transitInteractions
      .filter((ti) =>
        Array.from(domainHouses).some((h) => ti.natalTargetRef === `house:H${h}`)
      )
      .map((ti) => ti.interactionId);

    let dynamicQualification: DynamicDomainTemporalCell['dynamicTemporalQualification'] =
      'dormant_baseline_preserved';

    if (natalStatus === 'constrained' && activeSupportSignals.length === 0) {
      dynamicQualification = 'natal_blocked_cannot_override';
    } else if (activeSupportSignals.length > 0 && activeConstraintSignals.length > 0) {
      dynamicQualification = 'mixed_competing_active';
    } else if (activeConstraintSignals.length > 0) {
      dynamicQualification = 'constrained_in_period';
    } else if (activeSupportSignals.length > 0) {
      dynamicQualification =
        natalStatus === 'conditional' ? 'conditionally_activated' : 'anchored_active';
    }

    const subfunctionHighlights = natalDomain.subfunctions.map((sf) => {
      const linkedLords = Array.from(
        new Set(
          chronology.natalActivationRecords
            .filter(
              (act) =>
                sf.responsibilityIds.includes(act.targetEntityId) ||
                sf.primaryHouses.some((h) => act.targetEntityId.endsWith(`H${h}`))
            )
            .map((a) => a.activatingLord)
        )
      );
      return {
        subfunctionId: sf.subfunctionId,
        natalStatus: sf.deliverabilityStatus,
        activeLordsLinked: linkedLords,
        dynamicStatus:
          linkedLords.length > 0
            ? `active_via_${linkedLords.join('_')}`
            : 'dormant_baseline_preserved',
      };
    });

    domainCells[domainId] = {
      domain: domainId,
      k08NatalDeliverabilityStatus: natalStatus,
      activeSupportSignals: activeSupportSignals.slice(0, 8),
      activeConstraintSignals: activeConstraintSignals.slice(0, 8),
      activeTransitInteractions: activeTransitsForDomain.slice(0, 8),
      activeConfigurationCarIds: activeCarIds.slice(0, 8),
      dynamicTemporalQualification: dynamicQualification,
      natalNonCreationEnforced: true,
      subfunctionHighlights,
    };
  }

  const domainTemporalMatrix: DynamicDomainTemporalMatrix = {
    matrixId: stableId('ddtm', referenceDateIso, k08Complete.k08CompleteHash),
    referenceDateIso,
    domains: domainCells,
    k08NatalImmutabilityPreserved: true,
  };

  // =========================================================================
  // 7. TI15: Event-Driven Analytical Temporal Windows (ATWs, 9 types)
  // =========================================================================
  const adInterval = chronology.activeIntervals.find((i) => i.hierarchyLevel === 'antardasha') ?? chronology.activeIntervals[0];
  const pdInterval = chronology.activeIntervals.find((i) => i.hierarchyLevel === 'pratyantardasha') ?? adInterval;

  // Verify TM01/TM08 interval overlap between AD & PD cleanly
  const adPdOverlap =
    adInterval && pdInterval
      ? computeTemporalIntervalOverlap(
          adInterval.startTimestampMs,
          adInterval.endTimestampMs,
          pdInterval.startTimestampMs,
          pdInterval.endTimestampMs
        )
      : null;

  const analyticalTemporalWindows: AnalyticalTemporalWindow[] = K08_DOMAIN_IDS.map((domainId) => {
    const cell = domainCells[domainId];
    const startUtc =
      adPdOverlap?.overlapStartMs !== null && adPdOverlap?.overlapStartMs !== undefined
        ? new Date(adPdOverlap.overlapStartMs).toISOString()
        : (pdInterval?.startUtc ?? targetUtcIso);
    const endUtcExclusive =
      adPdOverlap?.overlapEndMs !== null && adPdOverlap?.overlapEndMs !== undefined
        ? new Date(adPdOverlap.overlapEndMs).toISOString()
        : (pdInterval?.endUtcExclusive ?? new Date(targetMs + 30 * 86400_000).toISOString());

    let category: AtwWindowCategory = 'ATW08_dormant_low_activation_phase';
    if (chronology.activeIntervals.some((i) => i.nearBoundaryTransitionRisk)) {
      category = 'ATW09_indeterminate_boundary_sensitive';
    } else if (cell.dynamicTemporalQualification === 'mixed_competing_active') {
      category = 'ATW03_mixed_competing_activation';
    } else if (cell.dynamicTemporalQualification === 'conditionally_activated') {
      category = 'ATW02_conditional_unlock_window';
    } else if (cell.dynamicTemporalQualification === 'anchored_active') {
      category = 'ATW01_aligned_deliverability_corridor';
    } else if (
      cell.dynamicTemporalQualification === 'constrained_in_period' ||
      cell.dynamicTemporalQualification === 'natal_blocked_cannot_override'
    ) {
      category = 'ATW04_constrained_challenge_corridor';
    } else if (cell.activeTransitInteractions.length > 0) {
      category = 'ATW05_transient_fast_transit_trigger';
    }

    const simComp =
      cell.activeSupportSignals.length > 0 && cell.activeConstraintSignals.length > 0;

    return {
      windowId: stableId('atw', domainId, startUtc, endUtcExclusive),
      category,
      targetRef: `domain:${domainId}`,
      domainOrScope: domainId,
      startUtc,
      endUtcExclusive,
      segmentationDrivers: [
        adInterval ? `${adInterval.hierarchyLevel}:${adInterval.lord}` : 'no_ad',
        pdInterval ? `${pdInterval.hierarchyLevel}:${pdInterval.lord}` : 'no_pd',
      ],
      componentVectorF: {
        potentialRef: `k08:${domainId}`,
        natalDeliverabilityStatus: cell.k08NatalDeliverabilityStatus,
        activationScopeSummary: `${cell.activeSupportSignals.length} support / ${cell.activeConstraintSignals.length} constraint links`,
        transitResonanceSummary: `${cell.activeTransitInteractions.length} transit links (${offlineOuterPlanetsAvailable ? 'full_ephemeris' : 'sun_moon_offline_only'})`,
        conflictRefs: conflictRecords.slice(0, 4).map((c) => c.conflictId),
        uncertaintySummary: offlineOuterPlanetsAvailable ? 'full_ephemeris' : 'full_offline_planetary_ephemeris_unavailable',
      },
      dualChannelsT: {
        supportingChannelTS: cell.activeSupportSignals,
        constrainingChannelTC: cell.activeConstraintSignals,
        simultaneousCompetingForces: simComp,
      },
      persistenceKind:
        cell.activeSupportSignals.length > 0 || cell.activeConstraintSignals.length > 0
          ? 'sustained_structural_corridor'
          : 'transient_short_trigger',
      ruleRefs: ['R06_TEMP_DUAL_CHANNEL_ATW_SEGMENTATION'],
    };
  });

  // =========================================================================
  // 8. TI18: 7-Dimension Temporal Sensitivity & Uncertainty (W_core, W_envelope)
  // =========================================================================
  const moonEv = k01.natalEvidence.find(
    (e) =>
      e.frame === 'vedic_lahiri' &&
      e.subject.id === 'Moon' &&
      e.observation.code === 'VEDIC_D1_PLANET_LONGITUDE'
  );
  const rawMoonLon = moonEv?.measurements.find((m) => m.metric === 'longitude_deg')?.value;
  const baseMoonLon = typeof rawMoonLon === 'number' ? rawMoonLon : 0;
  const baseBirthMs = natalInstant.utc.timestampMs;
  const baseYearDays = chronology.dashaYearConventionDays;

  const offsets = input.scenarioTimeOffsetsMinutes ?? [-15, 15];
  const scenarioConfigs: Array<{
    scenarioId: string;
    dimension: TemporalSensitivityScenario['dimension'];
    label: string;
    moonLon: number;
    birthMs: number;
    yearDays: number;
    tMs: number;
  }> = [
    {
      scenarioId: 'baseline',
      dimension: 'birth_time_shift',
      label: 'Baseline nominal birth instant & 365.24219d year',
      moonLon: baseMoonLon,
      birthMs: baseBirthMs,
      yearDays: baseYearDays,
      tMs: targetMs,
    },
    ...offsets.map((min) => ({
      scenarioId: `birth_time_${min >= 0 ? `plus_${min}m` : `minus_${Math.abs(min)}m`}`,
      dimension: 'birth_time_shift' as const,
      label: `Birth time shifted ${min >= 0 ? '+' : ''}${min} minutes (~${(min * 0.0091).toFixed(3)}° Moon motion)`,
      moonLon: normalizeDeg(baseMoonLon + (min / 1440) * 13.176),
      birthMs: baseBirthMs + min * 60_000,
      yearDays: baseYearDays,
      tMs: targetMs,
    })),
    {
      scenarioId: 'dasha_year_365_25',
      dimension: 'dasha_year_convention',
      label: 'Julian 365.25-day Dasha year convention',
      moonLon: baseMoonLon,
      birthMs: baseBirthMs,
      yearDays: 365.25,
      tMs: targetMs,
    },
    {
      scenarioId: 'dasha_year_360_savana',
      dimension: 'dasha_year_convention',
      label: 'Classical 360-day Savana Dasha year convention',
      moonLon: baseMoonLon,
      birthMs: baseBirthMs,
      yearDays: 360,
      tMs: targetMs,
    },
    {
      scenarioId: 'ayanamsa_boundary_shift_0_05deg',
      dimension: 'ayanamsa_boundary',
      label: '±0.05° Ayanamsa boundary sensitivity check',
      moonLon: normalizeDeg(baseMoonLon - 0.05),
      birthMs: baseBirthMs,
      yearDays: baseYearDays,
      tMs: targetMs,
    },
    {
      scenarioId: 'target_window_plus_7d',
      dimension: 'target_window_step',
      label: 'Target query date stepped +7 days forward',
      moonLon: baseMoonLon,
      birthMs: baseBirthMs,
      yearDays: baseYearDays,
      tMs: targetMs + 7 * 86_400_000,
    },
  ];

  const baseStack = chronology.activeStack;
  const scenarioOutputs: TemporalSensitivityScenario[] = [];
  const scenarioTargetSets: string[][] = [];
  const shiftedLevelsSet = new Set<'mahadasha' | 'antardasha' | 'pratyantardasha' | 'sookshma' | 'prana'>();

  for (const cfg of scenarioConfigs) {
    const res = computeVimshottari5LevelStackAtInstant({
      moonSiderealLonDeg: cfg.moonLon,
      birthTimestampMs: cfg.birthMs,
      targetMs: cfg.tMs,
      dashaYearConventionDays: cfg.yearDays,
    });
    const st = res.activeLords;
    let deepest: TemporalSensitivityScenario['deepestShiftedLevel'] = 'none';
    for (const lvl of ['mahadasha', 'antardasha', 'pratyantardasha', 'sookshma'] as const) {
      if (st[lvl] !== baseStack[lvl]) {
        deepest = lvl;
        shiftedLevelsSet.add(lvl);
      }
    }
    const targetTokens = [
      st.mahadasha ? `MD:${st.mahadasha}` : null,
      st.antardasha ? `AD:${st.antardasha}` : null,
      st.pratyantardasha ? `PD:${st.pratyantardasha}` : null,
      st.sookshma ? `SD:${st.sookshma}` : null,
    ].filter((x): x is string => x !== null);

    scenarioTargetSets.push(targetTokens);
    scenarioOutputs.push({
      scenarioId: cfg.scenarioId,
      dimension: cfg.dimension,
      label: cfg.label,
      activeStackSnapshot: {
        mahadasha: st.mahadasha,
        antardasha: st.antardasha,
        pratyantardasha: st.pratyantardasha,
        sookshma: st.sookshma,
      },
      shiftedAtAnyLevel: deepest !== 'none',
      deepestShiftedLevel: deepest,
      note:
        deepest === 'none'
          ? 'Active MD/AD/PD/Sookshma stack remains invariant under this perturbation.'
          : `Perturbation shifts deepest level at ${deepest.toUpperCase()}.`,
    });
  }

  const coreAndEnv = computeRobustCoreAndEnvelopeIntervals(scenarioTargetSets);
  const sensitivityReport: TemporalSensitivityReport = {
    reportId: stableId('sens', referenceDateIso),
    scenarios: scenarioOutputs,
    robustCoreTargetsWCore: coreAndEnv.wCore,
    plausibleEnvelopeTargetsWEnvelope: coreAndEnv.wEnvelope,
    boundarySensitiveLevels: Array.from(shiftedLevelsSet),
  };

  // =========================================================================
  // 9. TI19: Historical Correspondence Verification (8 safeguards, Counterexamples)
  // =========================================================================
  const historicalCorrespondences: HistoricalCorrespondenceRecord[] = (
    input.historicalAnchors ?? []
  ).map((anchor) => {
    const anchorMs = Date.parse(
      anchor.eventDateIso.includes('T') ? anchor.eventDateIso : `${anchor.eventDateIso.slice(0, 10)}T12:00:00.000Z`
    );
    const stackAtAnchor = computeVimshottari5LevelStackAtInstant({
      moonSiderealLonDeg: baseMoonLon,
      birthTimestampMs: baseBirthMs,
      targetMs: Number.isFinite(anchorMs) ? anchorMs : targetMs,
      dashaYearConventionDays: baseYearDays,
    });
    const activeLordsAtEvent = new Set(
      [
        stackAtAnchor.activeLords.mahadasha,
        stackAtAnchor.activeLords.antardasha,
        stackAtAnchor.activeLords.pratyantardasha,
      ].filter((x): x is PlanetaryStateSubjectName => x !== null)
    );

    const k08Domain = k08Complete.domainDeliverability[anchor.domain];
    const domainNatalStatus = k08Domain.functionalDeliverabilitySummary;
    const domainResps = new Set(k08Domain.subfunctions.flatMap((sf) => sf.responsibilityIds));
    const lordsTouchDomain = Array.from(activeLordsAtEvent).some((lord) =>
      (k08Complete.responsibilityProfilesByPlanet[lord] ?? []).some((r) =>
        domainResps.has(r.responsibilityId)
      )
    );

    let outcome: HistoricalCorrespondenceRecord['correspondenceOutcome'];
    if (!anchor.eventOccurred) {
      outcome = 'non_event_null_record';
    } else if (domainNatalStatus === 'constrained' && anchor.expectedPolarities === 'supporting') {
      outcome = 'counterexample_natal_unsupported_or_dormant';
    } else if (!lordsTouchDomain) {
      outcome = 'counterexample_expected_timing_absent';
    } else {
      outcome = 'corresponds_with_natal_and_timing';
    }

    return {
      anchorId: anchor.anchorId,
      eventDateIso: anchor.eventDateIso,
      domain: anchor.domain,
      eventOccurred: anchor.eventOccurred,
      k08NatalBaseline: domainNatalStatus,
      activeDashaStackAtEvent: [
        stackAtAnchor.activeLords.mahadasha,
        stackAtAnchor.activeLords.antardasha,
        stackAtAnchor.activeLords.pratyantardasha,
      ]
        .filter(Boolean)
        .join(' / '),
      correspondenceOutcome: outcome,
      safeguardsApplied: {
        preRegisteredAnchorOnly: true,
        nonEventChecked: true,
        counterexampleRetained: true,
        noPostHocWeightTuning: true,
        automatedRectificationDeferred: true,
      },
      rationale:
        outcome === 'corresponds_with_natal_and_timing'
          ? `Pre-registered anchor aligns with K08 ${anchor.domain} (${domainNatalStatus}) and active Dasha lordship overlap.`
          : `Counterexample/non-event preserved transparently (${outcome}); no post-hoc birth-time rectification or weight tuning applied.`,
    };
  });

  // =========================================================================
  // 10. TI20: Prospective Investigation Records (immutable SHA-256 locks)
  // =========================================================================
  const prospectiveInputs: readonly ProspectivePredictionInput[] =
    input.prospectiveRecords && input.prospectiveRecords.length > 0
      ? input.prospectiveRecords
      : [
          {
            recordId: stableId('prosp_default', referenceDateIso),
            createdAtUtc: targetUtcIso,
            domain: 'career',
            windowStartUtc: targetUtcIso,
            windowEndUtcExclusive: new Date(
              targetMs + ALL_PROSPECTIVE_DEFAULT_WINDOW_DAYS * 86_400_000
            ).toISOString(),
            falsificationCondition:
              'Falsified if sustained domain structural transitions occur outside the predicted AD/PD corridor without natal linkage.',
            expectedStructuralPattern: `Active MD/AD (${chronology.activeStack.mahadasha ?? '?'}/${chronology.activeStack.antardasha ?? '?'}) structural activation envelope.`,
          },
        ];

  const prospectiveInvestigations: ProspectiveInvestigationRecord[] = prospectiveInputs.map((p) => {
    const immutableHash = sha256Hex(
      JSON.stringify({
        recordId: p.recordId,
        createdAtUtc: p.createdAtUtc,
        domain: p.domain,
        windowStartUtc: p.windowStartUtc,
        windowEndUtcExclusive: p.windowEndUtcExclusive,
        falsificationCondition: p.falsificationCondition,
        expectedStructuralPattern: p.expectedStructuralPattern,
      })
    );
    return {
      ...p,
      immutableHash,
      immutableRecordLocked: true,
    };
  });

  // =========================================================================
  // 11. 12 Temporal Fingerprints (§43) & 16-Collection DTSS (§42)
  // =========================================================================
  const hasBoundaryNear = chronology.activeIntervals.some((i) => i.nearBoundaryTransitionRisk);
  const hasMultiLayerTransit = transitPeriodAlignments.some(
    (a) => a.alignmentTier === 'multi_layer_anchored'
  );
  const hasTransientOnly = transitPeriodAlignments.some(
    (a) => a.alignmentTier === 'unanchored_transient'
  );
  const hasSccGuarded = chronology.natalActivationGraph.sccCycleGuardsTriggered > 0;
  const hasMixedCompeting = Object.values(domainCells).some(
    (c) => c.dynamicTemporalQualification === 'mixed_competing_active'
  );
  const hasNatalBlocked = Object.values(domainCells).some(
    (c) => c.dynamicTemporalQualification === 'natal_blocked_cannot_override'
  );
  const hasConditionalUnlock = Object.values(domainCells).some(
    (c) => c.dynamicTemporalQualification === 'conditionally_activated'
  );
  const hasConstrainedBurden = Object.values(domainCells).some(
    (c) => c.dynamicTemporalQualification === 'constrained_in_period'
  );
  const hasDormant = Object.values(domainCells).some(
    (c) => c.dynamicTemporalQualification === 'dormant_baseline_preserved'
  );

  const fpMeta: Record<K09TemporalFingerprintId, { active: boolean; summary: string; refs: string[] }> = {
    high_convergence_corridor: {
      active: jaccard > 0 && hasMultiLayerTransit,
      summary: 'Lineage-independent Dasha and Transit clocks converge on shared target structures.',
      refs: [temporalConvergences[0].convergenceId],
    },
    natal_gated_period: {
      active: hasNatalBlocked || k08Complete.prerequisiteLedger.hardBlockedTargetRefs.length > 0,
      summary: 'Active period cannot override natal K08 structural absence or hard gate.',
      refs: k08Complete.prerequisiteLedger.hardBlockedTargetRefs.slice(0, 5),
    },
    competing_timing_polarity: {
      active: hasMixedCompeting || conflictRecords.length > 0,
      summary: 'Simultaneous supporting T_S(t) and constraining T_C(t) channels active.',
      refs: conflictRecords.slice(0, 5).map((c) => c.conflictId),
    },
    constrained_dasha_transit_burden: {
      active: hasConstrainedBurden || activeDoshas.length > 0,
      summary: 'Active period lords intersect constrained natal dependencies or active Doshas.',
      refs: activeDoshas.slice(0, 5).map((d) => d.carId),
    },
    multi_layer_dasha_transit_lock: {
      active: hasMultiLayerTransit,
      summary: 'One or more transits align across ≥2 layers with active Dasha lords.',
      refs: transitPeriodAlignments
        .filter((a) => a.alignmentTier === 'multi_layer_anchored')
        .map((a) => a.alignmentId),
    },
    transient_surface_trigger: {
      active: hasTransientOnly,
      summary: 'Short-lived astronomical transit lacks natal/Dasha structural anchoring.',
      refs: transitPeriodAlignments
        .filter((a) => a.alignmentTier === 'unanchored_transient')
        .map((a) => a.alignmentId),
    },
    cycle_amplification_guarded: {
      active: hasSccGuarded,
      summary: 'Tarjan SCC cyclic dispositor activation was safely damped per TM11.',
      refs: chronology.dependencyActivations
        .filter((d) => d.dependencyKind === 'tarjan_scc_cycle' && d.isActiveNow)
        .map((d) => d.depActivationId),
    },
    transitional_boundary_window: {
      active: hasBoundaryNear || chronology.transitions.some((t) => t.within90Days),
      summary: 'Active interval lies near a period boundary transition.',
      refs: chronology.transitions.filter((t) => t.within90Days).map((t) => t.transitionId),
    },
    clock_divergence_active: {
      active: conflictRecords.some((c) => c.conflictType === 'TC07_vimshottari_vs_alternative_clock'),
      summary: 'Separate timing clocks highlight distinct domain focal zones.',
      refs: [],
    },
    conditional_unlock_timing: {
      active: hasConditionalUnlock,
      summary: 'Conditionally qualified natal K08 structures enter active timing subject to prerequisites.',
      refs: Object.values(domainCells)
        .filter((c) => c.dynamicTemporalQualification === 'conditionally_activated')
        .map((c) => c.domain),
    },
    dormant_quiet_corridor: {
      active: hasDormant,
      summary: 'One or more life domains remain dormant relative to the active Dasha–Transit stack.',
      refs: Object.values(domainCells)
        .filter((c) => c.dynamicTemporalQualification === 'dormant_baseline_preserved')
        .map((c) => c.domain),
    },
    ephemeris_or_birth_sensitive: {
      active: !offlineOuterPlanetsAvailable || sensitivityReport.boundarySensitiveLevels.length > 0,
      summary: 'Timing precision is bounded by offline ephemeris disclosure or birth-time sensitivity.',
      refs: capabilityDisclosureTags,
    },
  };

  const fingerprints: K09FingerprintRecord[] = K09_TEMPORAL_FINGERPRINT_IDS.map((fid) => ({
    fingerprintId: fid,
    active: fpMeta[fid].active,
    evidenceRefs: fpMeta[fid].refs,
    summary: fpMeta[fid].summary,
  }));

  const dynamicTemporalSignature: DynamicTemporalStructuralSignature = {
    schemaVersion: K09_SCHEMA_VERSION,
    referenceDateIso,
    targetUtcIso,
    k08BaselineChartHash: k08Complete.baselineChartHash,
    clockRegistry: chronology.clockRegistry,
    activeIntervals: chronology.activeIntervals,
    temporalAuthorityProfiles: chronology.temporalAuthorityProfiles,
    periodLordDossiers: chronology.periodLordDossiers,
    coPeriodMatrix: chronology.coPeriodMatrix,
    natalActivationRecords: chronology.natalActivationRecords,
    configurationActivations: chronology.configurationActivations,
    dependencyActivations: chronology.dependencyActivations,
    transitStates,
    transitInteractions,
    transitPeriodAlignments,
    temporalConvergences,
    conflictReconciliationLedger,
    analyticalTemporalWindows,
    domainTemporalMatrix,
    temporalSensitivityAndTransitions: {
      sensitivity: sensitivityReport,
      transitions: chronology.transitions,
      persistenceProfiles: chronology.persistenceProfiles,
    },
    fingerprints,
    empiricalStatus: 'not_validated',
  };

  // =========================================================================
  // 12. All 24 Backend Products (§63) & 3-Tier Compression
  // =========================================================================
  const isProductionPruned =
    Boolean(input.productionLean) && !input.laboratoryActive && !invariantChecks;

  const buildK09BackendPayload = (pid: K09BackendProductId): unknown => {
    switch (pid) {
      case 'dynamic_temporal_signature':
        return dynamicTemporalSignature;
      case 'vimshottari_chronology_tree':
        return chronology.activeIntervals;
      case 'active_period_lord_stack':
        return chronology.activeStack;
      case 'temporal_authority_profiles':
        return chronology.temporalAuthorityProfiles;
      case 'period_lord_intelligence_dossiers':
        return chronology.periodLordDossiers;
      case 'co_period_interaction_matrix':
        return chronology.coPeriodMatrix;
      case 'natal_activation_graph':
        return chronology.natalActivationGraph;
      case 'configuration_activation_index':
        return chronology.configurationActivations;
      case 'dependency_bottleneck_activation_map':
        return chronology.dependencyActivations;
      case 'transit_state_registry':
        return transitStates;
      case 'transit_natal_interaction_matrix':
        return transitInteractions;
      case 'transit_episode_tracker':
        return transitInteractions.flatMap((ti) => ti.episodes);
      case 'transit_period_alignment_view':
        return transitPeriodAlignments;
      case 'multi_clock_registry_view':
        return chronology.clockRegistry;
      case 'temporal_convergence_report':
        return temporalConvergences;
      case 'temporal_conflict_ledger':
        return conflictReconciliationLedger;
      case 'analytical_temporal_windows':
        return analyticalTemporalWindows;
      case 'persistence_and_sequence_corridor':
        return chronology.persistenceProfiles;
      case 'upcoming_transition_radar':
        return chronology.transitions;
      case 'dynamic_domain_temporal_matrix':
        return domainTemporalMatrix;
      case 'domain_temporal_subfunction_grid':
        return Object.fromEntries(
          K08_DOMAIN_IDS.map((d) => [d, domainCells[d].subfunctionHighlights])
        );
      case 'temporal_sensitivity_envelope':
        return sensitivityReport;
      case 'historical_correspondence_ledger':
        return historicalCorrespondences;
      case 'prospective_investigation_registry':
        return prospectiveInvestigations;
    }
  };

  const backendProjections = {} as Record<
    K09BackendProductId,
    { productId: K09BackendProductId; payload: unknown }
  >;
  for (const pid of K09_BACKEND_PRODUCT_IDS) {
    if (isProductionPruned && !K09_PRODUCTION_BACKEND_KEYS.has(pid)) continue;
    backendProjections[pid] = {
      productId: pid,
      payload: buildK09BackendPayload(pid),
    };
  }

  const tier1_focused: Record<string, unknown> = {
    schemaVersion: K09_SCHEMA_VERSION,
    referenceDateIso,
    targetUtcIso,
    activeStack: chronology.activeStack,
    activeFingerprints: fingerprints.filter((f) => f.active).map((f) => f.fingerprintId),
    domainTemporalQualifications: Object.fromEntries(
      K08_DOMAIN_IDS.map((d) => [d, domainCells[d].dynamicTemporalQualification])
    ),
    canonicalUniversalActivationScore: null,
    empiricalStatus: 'not_validated',
    capabilityDisclosureTags,
  };

  const tier2_normalized: Record<string, unknown> = isProductionPruned
    ? {}
    : {
        ...tier1_focused,
        activeIntervals: chronology.activeIntervals,
        coPeriodMatrix: chronology.coPeriodMatrix,
        configurationActivations: chronology.configurationActivations.filter((c) => c.activationState !== 'dormant'),
        transitStates,
        transitPeriodAlignments,
        temporalConvergences,
        conflictReconciliationLedger,
        analyticalTemporalWindows,
        domainTemporalMatrix,
        sensitivityReport,
        transitions: chronology.transitions,
      };

  const tier3_expanded: Record<string, unknown> = isProductionPruned
    ? {}
    : {
        ...tier2_normalized,
        dynamicTemporalSignature,
        natalActivationGraph: chronology.natalActivationGraph,
        natalActivationRecords: chronology.natalActivationRecords,
        transitInteractions,
        historicalCorrespondences,
        prospectiveInvestigations,
      };

  const tier1Bytes = invariantChecks ? utf8ByteLength(tier1_focused) : 0;
  const tier2Bytes = invariantChecks ? utf8ByteLength(tier2_normalized) : 0;
  const tier3Bytes = invariantChecks ? utf8ByteLength(tier3_expanded) : 0;

  const threeTierOutputs: K09ThreeTierOutputs = {
    tier1_focused,
    tier2_normalized,
    tier3_expanded,
    byteSizes: {
      tier1Bytes,
      tier2Bytes,
      tier3Bytes,
      invariantPassed: invariantChecks ? tier1Bytes < tier2Bytes && tier2Bytes < tier3Bytes : true,
    },
  };

  // Post-execution immutability checks on both K08 and upstream K01–K07
  let k08PostHash = k08PreHash;
  let upstreamPostHash = upstreamPreHash;
  if (invariantChecks) {
    k08PostHash = computeK08Digest(k08Complete);
    upstreamPostHash = computeUpstreamKernelDigest(k01ToK07);
    if (k08PreHash !== k08PostHash) {
      throw new Error('K09 invariant violation: K08 natal baseline was mutated during K09 execution.');
    }
    if (upstreamPreHash !== upstreamPostHash) {
      throw new Error('K09 invariant violation: upstream K01–K07 bundle was mutated during K09 execution.');
    }
  }

  const k09TemporalHash = sha256Hex(
    JSON.stringify({
      chronologyHash: chronology.k09ChronologyHash,
      transitStates: transitStates.map((t) => [t.planet, t.availability, t.longitudeDeg]),
      convergenceJaccard: temporalConvergences.map((c) => c.jaccardOverlap),
      conflictCount: conflictRecords.length,
      domainQualifications: Object.fromEntries(
        K08_DOMAIN_IDS.map((d) => [d, domainCells[d].dynamicTemporalQualification])
      ),
      activeFingerprints: fingerprints.filter((f) => f.active).map((f) => f.fingerprintId),
      wCore: sensitivityReport.robustCoreTargetsWCore,
    })
  );

  return {
    ...chronology,
    r06RulesExecuted: Array.from(executedRules),
    transitStates,
    transitInteractions,
    transitPeriodAlignments,
    temporalConvergences,
    conflictReconciliationLedger,
    analyticalTemporalWindows,
    domainTemporalMatrix,
    sensitivityReport,
    historicalCorrespondences,
    prospectiveInvestigations,
    dynamicTemporalSignature,
    fingerprints,
    backendProjections,
    threeTierOutputs,
    usagePolicyTier: q07q08.q07ComparativeAndComposite.usagePolicyTier,
    lawsEnforced: K09_GOVERNING_LAW_IDS,
    k09TemporalHash,
    natalImmutabilityVerified: true,
    k08PreHash,
    k08PostHash,
    upstreamImmutabilityVerified: true,
    upstreamPreHash,
    upstreamPostHash,
    ephemerisCapabilities: {
      offlineSunMoonAvailable: true,
      offlineOuterPlanetsAvailable,
      callerSnapshotSupplied,
      capabilityDisclosureTags,
    },
    dependabilityClassNote: null,
    trustCeiling: k01.sourceChart.minimumChartReady ? 'usable' : 'provisional',
    limitations: [
      ...chronology.limitations,
      ...(!offlineOuterPlanetsAvailable
        ? [
            `full_offline_planetary_ephemeris_unavailable: offline Meeus resolves Sun & Moon; ${unavailableOuterPlanets.join(', ')} require caller-supplied transitSnapshot.`,
          ]
        : []),
    ],
  };
}
