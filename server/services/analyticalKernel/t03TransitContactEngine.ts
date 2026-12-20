/**
 * CosmicCouncil Proprietary Analytical Intelligence Kernel — T03 Dynamic Transit & Ephemeris Engine
 *
 * Implements Phase P5 (DEV15 — T03):
 *  - Consumes provider-independent `NormalizedTransitEphemerisSeries` (`live_ephemeris | fixture_verified | synthetic_test | unavailable`)
 *  - Multi-instant orb-bounded contact geometry (`applying | exact | separating | stationary | velocity_unavailable`)
 *  - Exact-contact root crossings AND non-crossing stationary closest-approach refinement across series instants
 *  - Retrograde & shadow episode segmentation (`pre_shadow`, `station_retrograde`, `retrograde_pass`, `station_direct`, `post_shadow`)
 *    grouping multi-pass hits under a shared `parentEpisodeId` to prevent independence inflation
 *  - Persistence metrics (`durationHoursInOrb`, `uninterruptedSpanHours`, `gapCount`, `horizonCoverageFraction`)
 *  - Ashtakavarga transit binding (`BAV`/`SAV`) with preserved contributor lineage
 *  - Natal Susceptibility (`NT01–NT14`) distinguishing structural importance from fragility (zero % susceptibility)
 *  - 4-Layer Period-Lord Transit Alignment (`TPAM`)
 *  - Explicit traceability registry of the 10 deferred §93 T03 mechanisms (`T03_DEFERRED_MECHANISMS_REGISTRY`)
 *
 * Pure TypeScript / Web-standard implementation (ZERO `node:*` built-ins; Cloudflare Workers safe).
 */

import { computeAshtakavarga, normalizeDeg, SIGNS, type PlanetPosition } from '../jyotishMath';
import type { AnalyticalKernelK01ToK07Bundle } from './k05k07Pipeline';
import type { K08CompleteDeliverabilityResult } from './k08Types';
import type { TransitNatalInteractionCode } from './k09Types';
import { sha256Hex } from './lineage';
import {
  assertRegisteredR06Rule,
  computeDirectedForwardAspectProximity,
  getParashariWholeSignAspect,
} from './r06TemporalRegistry';
import {
  T01_T04_SCHEMA_VERSION,
  T03_DEFERRED_MECHANISMS_REGISTRY,
  type NatalSusceptibilityDimensionId,
  type NormalizedEphemerisInstant,
  type NormalizedTransitEphemerisSeries,
  type T01TemporalFoundationResult,
  type T02PeriodIntelligenceResult,
  type T03AshtakavargaBindingRecord,
  type T03ExactContactPass,
  type T03NatalSusceptibilityProfile,
  type T03PeriodLordTransitAlignment,
  type T03RetrogradeStationEpisode,
  type T03TransitContactRecord,
  type T03TransitEngineResult,
  type TransitContactPhase,
} from './t01Types';
import { TRANSIT_PLANET_SUBJECTS } from './transitEphemerisSeries';
import { PLANETARY_STATE_SUBJECTS, type PlanetaryStateSubjectName } from './types';

export interface EvaluateT03TransitEngineInput {
  k01ToK07: AnalyticalKernelK01ToK07Bundle;
  k08Complete: K08CompleteDeliverabilityResult;
  t01Foundation: T01TemporalFoundationResult;
  t02Period: T02PeriodIntelligenceResult;
  ephemerisSeries: NormalizedTransitEphemerisSeries;
}

function stableId(prefix: string, ...parts: Array<string | number | null | undefined>): string {
  return `${prefix}_${sha256Hex(parts.map((p) => String(p ?? '')).join('|')).slice(0, 20)}`;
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

function getWholeSignIndex(lonDeg: number): number {
  return Math.floor(normalizeDeg(lonDeg) / 30) % 12;
}

function pickNearestInstant(
  instants: readonly NormalizedEphemerisInstant[],
  targetMs: number
): NormalizedEphemerisInstant | null {
  if (instants.length === 0) return null;
  let best = instants[0];
  let bestDiff = Math.abs(best.timestampMs - targetMs);
  for (const inst of instants) {
    const d = Math.abs(inst.timestampMs - targetMs);
    if (d < bestDiff) {
      best = inst;
      bestDiff = d;
    }
  }
  return best;
}

function segmentRetrogradeEpisodeForPlanet(
  planet: PlanetaryStateSubjectName,
  instants: readonly NormalizedEphemerisInstant[],
  targetMs: number,
  provenance: NormalizedTransitEphemerisSeries['provenance']
): T03RetrogradeStationEpisode | null {
  if (planet === 'Sun' || planet === 'Moon' || instants.length < 2) return null;

  const samples = instants
    .map((i) => ({ ms: i.timestampMs, iso: i.instantUtcIso, body: i.bodies[planet] }))
    .filter(
      (s): s is { ms: number; iso: string; body: NonNullable<typeof s.body> } =>
        Boolean(s.body && s.body.longitudeDeg !== null && s.body.speedDegPerDay !== null)
    );
  if (samples.length < 2) return null;

  let srxIdx = -1;
  let sdIdx = -1;
  for (let i = 0; i < samples.length - 1; i++) {
    const sp0 = samples[i].body.speedDegPerDay!;
    const sp1 = samples[i + 1].body.speedDegPerDay!;
    if (srxIdx === -1 && sp0 >= 0 && sp1 < 0) srxIdx = i + 1;
    if (sdIdx === -1 && sp0 < 0 && sp1 >= 0) sdIdx = i + 1;
  }

  const anyRetro = samples.some((s) => s.body.isRetrograde === true || (s.body.speedDegPerDay ?? 1) < 0);
  if (srxIdx === -1 && sdIdx === -1 && !anyRetro) return null;

  const srxSample = srxIdx >= 0 ? samples[srxIdx] : samples.find((s) => s.body.speedDegPerDay! < 0) ?? samples[0];
  const sdSample =
    sdIdx >= 0
      ? samples[sdIdx]
      : [...samples].reverse().find((s) => s.body.speedDegPerDay! < 0) ?? samples[samples.length - 1];

  const srxLon = srxSample.body.longitudeDeg!;
  const sdLon = sdSample.body.longitudeDeg!;
  const bandStart = Math.min(srxLon, sdLon);
  const bandEnd = Math.max(srxLon, sdLon);

  const inZone = (lon: number) => {
    const span = bandEnd - bandStart;
    if (span <= 60) return lon >= bandStart && lon <= bandEnd;
    // Zodiac wrap around 360/0
    return lon >= bandEnd || lon <= bandStart;
  };

  let preShadowStart = srxSample.iso;
  for (let i = Math.max(0, srxIdx); i >= 0; i--) {
    if (inZone(samples[i].body.longitudeDeg!)) preShadowStart = samples[i].iso;
    else break;
  }
  let postShadowEnd = sdSample.iso;
  const startSearch = sdIdx >= 0 ? sdIdx : samples.length - 1;
  for (let i = startSearch; i < samples.length; i++) {
    if (inZone(samples[i].body.longitudeDeg!)) postShadowEnd = samples[i].iso;
    else break;
  }

  const segments: T03RetrogradeStationEpisode['segments'] = [];
  if (Date.parse(preShadowStart) < srxSample.ms) {
    segments.push({
      phase: 'pre_shadow',
      startUtcIso: preShadowStart,
      endUtcExclusiveIso: srxSample.iso,
      passNumber: 1,
    });
  }
  if (srxIdx >= 0) {
    segments.push({
      phase: 'station_retrograde',
      startUtcIso: srxSample.iso,
      endUtcExclusiveIso: new Date(srxSample.ms + 3600_000).toISOString(),
      passNumber: 1,
    });
  }
  if (srxSample.ms < sdSample.ms) {
    segments.push({
      phase: 'retrograde_pass',
      startUtcIso: srxSample.iso,
      endUtcExclusiveIso: sdSample.iso,
      passNumber: srxIdx >= 0 ? 2 : 1,
    });
  }
  if (sdIdx >= 0) {
    segments.push({
      phase: 'station_direct',
      startUtcIso: sdSample.iso,
      endUtcExclusiveIso: new Date(sdSample.ms + 3600_000).toISOString(),
      passNumber: srxIdx >= 0 ? 2 : 1,
    });
  }
  if (sdIdx >= 0 && sdSample.ms < Date.parse(postShadowEnd)) {
    segments.push({
      phase: 'post_shadow',
      startUtcIso: sdSample.iso,
      endUtcExclusiveIso: postShadowEnd,
      passNumber: 3,
    });
  }

  let phaseAtTarget: T03RetrogradeStationEpisode['phaseAtTargetInstant'] = 'outside_retrograde_zone';
  for (const seg of segments) {
    const s = Date.parse(seg.startUtcIso);
    const e = Date.parse(seg.endUtcExclusiveIso);
    if (targetMs >= s && targetMs < e) {
      phaseAtTarget = seg.phase;
    }
  }

  return {
    episodeId: stableId('rx_ep', planet, srxSample.iso, sdSample.iso),
    planet,
    retrogradeStationUtcIso: srxIdx >= 0 ? srxSample.iso : null,
    retrogradeStationLonDeg: srxIdx >= 0 ? srxLon : null,
    directStationUtcIso: sdIdx >= 0 ? sdSample.iso : null,
    directStationLonDeg: sdIdx >= 0 ? sdLon : null,
    shadowBandStartLonDeg: Number(bandStart.toFixed(4)),
    shadowBandEndLonDeg: Number(bandEnd.toFixed(4)),
    preShadowStartUtcIso: preShadowStart,
    postShadowEndUtcIso: postShadowEnd,
    phaseAtTargetInstant: phaseAtTarget,
    segments,
    provenance,
    disclosureNote: 'Retrograde station & shadow band segmented strictly from ephemeris speed reversals.',
  };
}

export function evaluateT03TransitEngine(input: EvaluateT03TransitEngineInput): T03TransitEngineResult {
  assertRegisteredR06Rule('R06_TEMP_CONTINUOUS_TRANSIT_PROXIMITY');
  assertRegisteredR06Rule('R06_TEMP_FOUR_LAYER_TRANSIT_PERIOD_ALIGNMENT');

  const { k01ToK07, k08Complete, t01Foundation, t02Period, ephemerisSeries } = input;
  const targetMs = t01Foundation.timebase.targetTimestampMs;
  const targetUtcIso = t01Foundation.timebase.targetUtcIso;
  const natalLongitudes = getNatalSubjectLongitudes(k01ToK07);
  const targetInstant = pickNearestInstant(ephemerisSeries.instants, targetMs);

  const transitBodiesAtTarget = TRANSIT_PLANET_SUBJECTS.map((planet) => {
    const b = targetInstant?.bodies[planet];
    if (b) return b;
    return {
      planet,
      longitudeDeg: null,
      signIndex: null,
      signName: null,
      degreeInSign: null,
      nakshatra: null,
      nakshatraLord: null,
      subLord: null,
      speedDegPerDay: null,
      velocityStatus: 'velocity_unavailable' as const,
      isRetrograde: null,
      isStationaryCandidate: null,
      ayanamsa: ephemerisSeries.ayanamsa,
      nodeConvention: ephemerisSeries.nodeConvention,
      precisionClass: 'unavailable' as const,
    };
  });

  // Segment retrograde/shadow episodes across series instants (only when velocities exist)
  const retrogradeEpisodes: T03RetrogradeStationEpisode[] = [];
  for (const planet of TRANSIT_PLANET_SUBJECTS) {
    const ep = segmentRetrogradeEpisodeForPlanet(
      planet,
      ephemerisSeries.instants,
      targetMs,
      ephemerisSeries.provenance
    );
    if (ep) retrogradeEpisodes.push(ep);
  }

  // Strictly Vedic Parashari directed whole-sign Graha Drishti + conjunction, with degree-based
  // orb/proximity attached as intensification & timing metadata.
  // Western geometric aspects (TNI04_major_western_aspect) are intentionally excluded from Vedic T03
  // to maintain strict tradition isolation (AGENTS.md §2.3).
  const aspectDefs: Array<{
    code: TransitNatalInteractionCode;
    angle: number;
    houseOffset: number;
    orb: number;
    orbModelRef: string;
    doctrine: 'parashari_conjunction' | 'parashari_whole_sign_drishti';
    label: string;
    specialFor?: PlanetaryStateSubjectName[];
  }> = [
    {
      code: 'TNI01_conjunction',
      angle: 0,
      houseOffset: 1,
      orb: 8,
      orbModelRef: 'parashari_conjunction_8deg',
      doctrine: 'parashari_conjunction',
      label: 'Conjunction (same-sign / 0°)',
    },
    {
      code: 'TNI02_opposition',
      angle: 180,
      houseOffset: 7,
      orb: 8,
      orbModelRef: 'parashari_7th_aspect_8deg',
      doctrine: 'parashari_whole_sign_drishti',
      label: '7th-house aspect (Parashari)',
    },
    {
      code: 'TNI03_parashari_special_aspect',
      angle: 60,
      houseOffset: 3,
      orb: 5,
      orbModelRef: 'saturn_3rd_special_5deg',
      doctrine: 'parashari_whole_sign_drishti',
      label: '3rd-house special aspect (Parashari)',
      specialFor: ['Saturn'],
    },
    {
      code: 'TNI03_parashari_special_aspect',
      angle: 270,
      houseOffset: 10,
      orb: 5,
      orbModelRef: 'saturn_10th_special_5deg',
      doctrine: 'parashari_whole_sign_drishti',
      label: '10th-house special aspect (Parashari)',
      specialFor: ['Saturn'],
    },
    {
      code: 'TNI03_parashari_special_aspect',
      angle: 90,
      houseOffset: 4,
      orb: 5,
      orbModelRef: 'mars_4th_special_5deg',
      doctrine: 'parashari_whole_sign_drishti',
      label: '4th-house special aspect (Parashari)',
      specialFor: ['Mars'],
    },
    {
      code: 'TNI03_parashari_special_aspect',
      angle: 210,
      houseOffset: 8,
      orb: 5,
      orbModelRef: 'mars_8th_special_5deg',
      doctrine: 'parashari_whole_sign_drishti',
      label: '8th-house special aspect (Parashari)',
      specialFor: ['Mars'],
    },
    {
      code: 'TNI03_parashari_special_aspect',
      angle: 120,
      houseOffset: 5,
      orb: 5,
      orbModelRef: 'jupiter_5th_special_5deg',
      doctrine: 'parashari_whole_sign_drishti',
      label: '5th-house special aspect (Parashari)',
      specialFor: ['Jupiter'],
    },
    {
      code: 'TNI03_parashari_special_aspect',
      angle: 240,
      houseOffset: 9,
      orb: 5,
      orbModelRef: 'jupiter_9th_special_5deg',
      doctrine: 'parashari_whole_sign_drishti',
      label: '9th-house special aspect (Parashari)',
      specialFor: ['Jupiter'],
    },
  ];

  const instants = ephemerisSeries.instants;
  const horizonSpanHours =
    instants.length >= 2
      ? Math.max(1, (instants[instants.length - 1].timestampMs - instants[0].timestampMs) / 3_600_000)
      : 24;

  const activeLordSet = new Set(t02Period.activeIntervals.map((iv) => iv.lord));
  const contacts: T03TransitContactRecord[] = [];

  for (const targetBody of transitBodiesAtTarget) {
    if (targetBody.longitudeDeg === null) continue;
    const planet = targetBody.planet;
    const rxEpisode = retrogradeEpisodes.find((e) => e.planet === planet);
    const transitSignIdx = targetBody.signIndex ?? getWholeSignIndex(targetBody.longitudeDeg);

    for (const natalSubj of PLANETARY_STATE_SUBJECTS) {
      const natalLon = natalLongitudes[natalSubj];
      if (natalLon === undefined) continue;
      const natalSignIdx = getWholeSignIndex(natalLon);
      const wholeSignSpec = getParashariWholeSignAspect(planet, transitSignIdx, natalSignIdx);

      for (const asp of aspectDefs) {
        if (asp.specialFor && !asp.specialFor.includes(planet)) continue;
        const orbLimit = planet === 'Moon' ? Math.min(asp.orb, 6) : asp.orb;

        const isWholeSignMatch =
          asp.doctrine === 'parashari_conjunction'
            ? wholeSignSpec.aspectKind === 'parashari_conjunction'
            : asp.doctrine === 'parashari_whole_sign_drishti' &&
              wholeSignSpec.isParashariAspect &&
              wholeSignSpec.wholeSignHouseOffset === asp.houseOffset;

        // Evaluate across series instants using strictly directed forward arc
        const seriesEval = instants
          .map((inst) => {
            const b = inst.bodies[planet];
            if (!b || b.longitudeDeg === null) return null;
            const prox = computeDirectedForwardAspectProximity(
              b.longitudeDeg,
              natalLon,
              asp.angle,
              orbLimit
            );
            return { inst, b, prox, signedErr: prox.signedErrDeg };
          })
          .filter((x): x is NonNullable<typeof x> => x !== null);

        const withinAtTargetProx = computeDirectedForwardAspectProximity(
          targetBody.longitudeDeg,
          natalLon,
          asp.angle,
          orbLimit
        );
        const anyInOrbAcrossSeries = seriesEval.some((e) => e.prox.withinOrb);
        if (!isWholeSignMatch && !withinAtTargetProx.withinOrb && !anyInOrbAcrossSeries) continue;

        // Determine exact phase at target instant strictly preserving velocity_unavailable
        let phaseAtTarget: TransitContactPhase = 'velocity_unavailable';
        if (targetBody.velocityStatus !== 'velocity_unavailable' && targetBody.speedDegPerDay !== null) {
          if (withinAtTargetProx.orbOffsetDeg <= 0.15) {
            phaseAtTarget = 'exact';
          } else if (
            targetBody.velocityStatus === 'velocity_available' &&
            Math.abs(targetBody.speedDegPerDay) < 0.03
          ) {
            phaseAtTarget = 'stationary';
          } else {
            const steppedLon = normalizeDeg(targetBody.longitudeDeg + targetBody.speedDegPerDay / 24);
            const steppedProx = computeDirectedForwardAspectProximity(
              steppedLon,
              natalLon,
              asp.angle,
              orbLimit
            );
            phaseAtTarget =
              steppedProx.orbOffsetDeg < withinAtTargetProx.orbOffsetDeg
                ? 'applying'
                : steppedProx.orbOffsetDeg > withinAtTargetProx.orbOffsetDeg
                  ? 'separating'
                  : targetBody.velocityStatus === 'velocity_available'
                    ? 'stationary'
                    : 'velocity_unavailable';
          }
        }

        // Detect passes (root crossings + non-crossing local minima within orb)
        const passes: T03ExactContactPass[] = [];
        const parentEpisodeId = stableId('t_ep_parent', planet, natalSubj, asp.angle, rxEpisode?.episodeId ?? targetUtcIso.slice(0, 10));

        if (seriesEval.length >= 2) {
          for (let i = 0; i < seriesEval.length - 1; i++) {
            const a = seriesEval[i];
            const b = seriesEval[i + 1];
            const crossesZero =
              (a.signedErr <= 0 && b.signedErr >= 0) || (a.signedErr >= 0 && b.signedErr <= 0);
            if (crossesZero && (a.prox.withinOrb || b.prox.withinOrb) && Math.abs(a.signedErr - b.signedErr) < 90) {
              const denom = Math.abs(a.signedErr) + Math.abs(b.signedErr);
              const tFrac = denom > 1e-9 ? Math.abs(a.signedErr) / denom : 0.5;
              const peakMs = Math.round(a.inst.timestampMs + tFrac * (b.inst.timestampMs - a.inst.timestampMs));
              passes.push({
                passId: stableId('pass', parentEpisodeId, passes.length + 1),
                parentEpisodeId,
                passNumber: passes.length + 1,
                totalPassesInEpisode: 0,
                contactKind: 'root_crossing',
                peakUtcIso: new Date(peakMs).toISOString(),
                peakOrbOffsetDeg: 0,
                phaseAtTarget,
                retrogradeDuringPass: a.b.isRetrograde === true || b.b.isRetrograde === true,
              });
            }
          }
          // Non-crossing local closest approach minima within orb
          for (let i = 1; i < seriesEval.length - 1; i++) {
            const prev = seriesEval[i - 1];
            const cur = seriesEval[i];
            const next = seriesEval[i + 1];
            if (
              cur.prox.withinOrb &&
              cur.prox.orbOffsetDeg > 0.05 &&
              cur.prox.orbOffsetDeg < prev.prox.orbOffsetDeg &&
              cur.prox.orbOffsetDeg <= next.prox.orbOffsetDeg
            ) {
              const alreadyNear = passes.some(
                (p) => Math.abs(Date.parse(p.peakUtcIso) - cur.inst.timestampMs) < 36 * 3600_000
              );
              if (!alreadyNear) {
                passes.push({
                  passId: stableId('pass', parentEpisodeId, passes.length + 1),
                  parentEpisodeId,
                  passNumber: passes.length + 1,
                  totalPassesInEpisode: 0,
                  contactKind: 'non_crossing_closest_approach',
                  peakUtcIso: cur.inst.instantUtcIso,
                  peakOrbOffsetDeg: cur.prox.orbOffsetDeg,
                  phaseAtTarget,
                  retrogradeDuringPass: cur.b.isRetrograde === true,
                });
              }
            }
          }
        }

        if (passes.length === 0 && withinAtTargetProx.withinOrb) {
          passes.push({
            passId: stableId('pass', parentEpisodeId, 1),
            parentEpisodeId,
            passNumber: 1,
            totalPassesInEpisode: 1,
            contactKind: 'instant_orb_sample',
            peakUtcIso: targetUtcIso,
            peakOrbOffsetDeg: withinAtTargetProx.orbOffsetDeg,
            phaseAtTarget,
            retrogradeDuringPass: targetBody.isRetrograde === true,
          });
        }

        for (const p of passes) {
          p.totalPassesInEpisode = passes.length;
        }

        // Persistence metrics over series
        let hoursInOrb = 0;
        let currentRunHours = 0;
        let maxRunHours = 0;
        let gapCount = 0;
        let wasInOrb = false;
        for (let i = 0; i < seriesEval.length; i++) {
          const dtHours =
            i < seriesEval.length - 1
              ? Math.max(0, (seriesEval[i + 1].inst.timestampMs - seriesEval[i].inst.timestampMs) / 3_600_000)
              : 0;
          if (seriesEval[i].prox.withinOrb) {
            hoursInOrb += dtHours;
            currentRunHours += dtHours;
            maxRunHours = Math.max(maxRunHours, currentRunHours);
            wasInOrb = true;
          } else if (wasInOrb) {
            gapCount += 1;
            currentRunHours = 0;
            wasInOrb = false;
          }
        }
        if (seriesEval.length <= 1 && withinAtTargetProx.withinOrb) {
          hoursInOrb = 24;
          maxRunHours = 24;
        }

        let interactionCode: TransitNatalInteractionCode = asp.code;
        if (asp.angle === 0 && planet === natalSubj) interactionCode = 'TNI06_natal_lord_return_or_over';
        else if (asp.angle === 0 && activeLordSet.has(planet)) interactionCode = 'TNI11_dasha_lord_self_transit';
        else if (natalSubj === 'Rahu' || natalSubj === 'Ketu') interactionCode = 'TNI08_nodal_axis_trigger';

        contacts.push({
          contactId: stableId('t03_c', planet, natalSubj, asp.angle, targetUtcIso.slice(0, 10)),
          parentEpisodeId,
          transitingPlanet: planet,
          natalTargetRef: `natal:${natalSubj}`,
          natalTargetLonDeg: Number(natalLon.toFixed(4)),
          interactionCode,
          targetAngleDeg: asp.angle,
          orbModelRef: asp.orbModelRef,
          orbLimitDeg: orbLimit,
          currentAngularSepDeg: withinAtTargetProx.directedForwardArcDeg,
          currentOrbOffsetDeg: withinAtTargetProx.orbOffsetDeg,
          withinOrbAtTarget: withinAtTargetProx.withinOrb,
          phaseAtTarget,
          relativeSpeedDegPerDay: targetBody.speedDegPerDay,
          velocityStatus: targetBody.velocityStatus,
          passes,
          multiPassRecurrenceCount: passes.length,
          deduplicatedFromParentEpisode: passes.length > 1,
          persistence: {
            durationHoursInOrb: Number(hoursInOrb.toFixed(2)),
            uninterruptedSpanHours: Number(maxRunHours.toFixed(2)),
            gapCount,
            horizonCoverageFraction: Number(Math.min(1, hoursInOrb / Math.max(1, horizonSpanHours)).toFixed(4)),
          },
          tradition: 'vedic_parashari',
          aspectDoctrine: asp.doctrine,
          wholeSignDrishtiActive: isWholeSignMatch,
          wholeSignHouseOffset: wholeSignSpec.wholeSignHouseOffset,
          directedForwardAngleDeg: asp.angle,
          degreeOrbActive: withinAtTargetProx.withinOrb,
          aspectLabel: asp.label,
          ruleRefs: ['R06_TEMP_CONTINUOUS_TRANSIT_PROXIMITY'],
        });
      }
    }
  }

  // Ashtakavarga Transit Binding (BAV/SAV with contributor lineage; include Ascendant pseudo-planet)
  const natalPlanetsForAv = (['Sun', 'Moon', 'Mars', 'Mercury', 'Jupiter', 'Venus', 'Saturn'] as const)
    .filter((p) => typeof natalLongitudes[p] === 'number')
    .map((p) => ({
      name: p,
      signIndex: Math.floor(normalizeDeg(natalLongitudes[p]!) / 30) % 12,
    }));
  const natalAscSignIdx =
    typeof natalLongitudes.Ascendant === 'number'
      ? Math.floor(normalizeDeg(natalLongitudes.Ascendant) / 30) % 12
      : 0;
  const avInput = [
    ...natalPlanetsForAv,
    { name: 'Ascendant', signIndex: natalAscSignIdx },
  ] as unknown as PlanetPosition[];
  const localAv = natalPlanetsForAv.length === 7 ? computeAshtakavarga(avInput) : null;

  const ashtakavargaBindings: T03AshtakavargaBindingRecord[] = transitBodiesAtTarget.map((tb) => {
    if (tb.signIndex === null || !localAv || tb.planet === 'Rahu' || tb.planet === 'Ketu' || tb.planet === 'Ascendant') {
      return {
        planet: tb.planet,
        transitSignName: tb.signName,
        transitSignIndex: tb.signIndex,
        bavBindus: null,
        savTotalBindus: tb.signIndex !== null && localAv ? localAv.sarva[tb.signIndex] ?? null : null,
        contributorPlanetsPresent: [],
        contributorLineagePreserved: true,
        dataStatus: 'unavailable',
      };
    }
    const bavArr = localAv.bhinna[tb.planet];
    const contributors: PlanetaryStateSubjectName[] = ['Sun', 'Moon', 'Mars', 'Mercury', 'Jupiter', 'Venus', 'Saturn', 'Ascendant']
      .filter((c) => c === 'Ascendant' || typeof natalLongitudes[c as PlanetaryStateSubjectName] === 'number') as PlanetaryStateSubjectName[];
    return {
      planet: tb.planet,
      transitSignName: SIGNS[tb.signIndex] ?? tb.signName,
      transitSignIndex: tb.signIndex,
      bavBindus: bavArr ? bavArr[tb.signIndex] ?? null : null,
      savTotalBindus: localAv.sarva[tb.signIndex] ?? null,
      contributorPlanetsPresent: contributors,
      contributorLineagePreserved: true,
      dataStatus: 'available',
    };
  });

  // Natal Susceptibility (NT01–NT14) separating importance from fragility
  const sccSet = new Set(
    k01ToK07.k06Structural.natalStructuralSignature.dependencyArchitecture.collectivePlanetaryCores.flatMap((c) =>
      c.memberEntities.map((m) => m.replace(/^planet[:_]/i, '').toLowerCase())
    )
  );
  const bottleneckSet = new Set(k08Complete.bottlenecks.map((b) => b.limitingComponentRef.toLowerCase()));

  const natalSusceptibilities: T03NatalSusceptibilityProfile[] = PLANETARY_STATE_SUBJECTS.map((subj) => {
    const resps = k08Complete.responsibilityProfilesByPlanet[subj] ?? [];
    const dims: NatalSusceptibilityDimensionId[] = ['NT01_natal_intrinsic_capacity', 'NT02_k08_deliverability_status'];
    const isScc = sccSet.has(subj.toLowerCase());
    const hasBn = bottleneckSet.has(`planet_${subj.toLowerCase()}`) || resps.some((r) => r.deliverabilityStatus === 'constrained');
    const isConditional = resps.some((r) => r.deliverabilityStatus === 'conditional');
    const isActivePeriod = activeLordSet.has(subj);

    if (isScc) dims.push('NT03_scc_cycle_exposure');
    if (hasBn) dims.push('NT04_bottleneck_vulnerability');
    if (resps.length >= 3) dims.push('NT06_configuration_hub_role');
    if (resps.some((r) => r.orientation === 'supporting') && resps.some((r) => r.orientation === 'constraining')) {
      dims.push('NT07_dual_lordship_tension');
    }
    if (subj === 'Rahu' || subj === 'Ketu') dims.push('NT10_nodal_axis_sensitivity');
    if (isActivePeriod) dims.push('NT12_period_lord_active_sensitivity');

    const importanceTag: T03NatalSusceptibilityProfile['importanceTag'] =
      resps.length >= 3 || activeLordSet.has(subj) ? 'structural_hub' : resps.length >= 1 ? 'standard_node' : 'peripheral';
    const fragilityTag: T03NatalSusceptibilityProfile['fragilityTag'] =
      hasBn ? 'bottleneck_exposed' : isScc ? 'scc_entrained' : isConditional ? 'conditional_gated' : 'resilient';

    return {
      targetRef: `natal:${subj}`,
      planet: subj,
      importanceTag,
      fragilityTag,
      activeDimensions: dims,
      automaticSusceptibilityPercentAuthorized: false,
      rationale: `${subj}: importance=${importanceTag} (${resps.length} responsibilities) strictly separate from fragility=${fragilityTag}.`,
    };
  });

  // 4-Layer Period-Lord Transit Alignment (TPAM)
  const periodAlignments: T03PeriodLordTransitAlignment[] = transitBodiesAtTarget
    .filter((tb) => tb.longitudeDeg !== null)
    .map((tb) => {
      const pContacts = contacts.filter((c) => c.transitingPlanet === tb.planet);
      const L1 = activeLordSet.has(tb.planet);
      const matchedTargets = pContacts
        .map((c) => c.natalTargetRef)
        .filter((ref) => activeLordSet.has(ref.replace('natal:', '') as PlanetaryStateSubjectName));
      const L2 = matchedTargets.length > 0;
      const L3 =
        L2 || (tb.nakshatraLord !== null && activeLordSet.has(tb.nakshatraLord as PlanetaryStateSubjectName));
      const L4 = (L1 || L2) && tb.planet !== 'Moon' && tb.planet !== 'Sun';
      const count = [L1, L2, L3, L4].filter(Boolean).length;

      return {
        alignmentId: stableId('tpam', tb.planet, targetUtcIso),
        transitingPlanet: tb.planet,
        layers: {
          L1_dashaLordSelfTransit: L1,
          L2_sharedTargetConvergence: L2,
          L3_nakshatraOrDomainResonance: L3,
          L4_sustainedSlowPlanetCorridor: L4,
        },
        alignmentTier: count >= 2 ? 'multi_layer_anchored' : count === 1 ? 'single_layer_resonance' : 'unanchored_transient',
        alignedDashaLevels: t02Period.activeIntervals
          .filter((iv) => iv.lord === tb.planet || matchedTargets.some((m) => m.includes(iv.lord)))
          .map((iv) => iv.hierarchyLevel),
        sharedTargetRefs: Array.from(new Set(matchedTargets)),
        note: `${tb.planet} transit aligns across ${count}/4 TPAM layers.`,
      };
    });

  const limitations = [...ephemerisSeries.limitations];
  if (!ephemerisSeries.velocitiesAvailableForOuterPlanets) {
    limitations.push('Outer-planet velocities absent: contact phase disclosed honestly as velocity_unavailable.');
  }
  if (ephemerisSeries.instants.length < 2) {
    limitations.push('Single-instant ephemeris snapshot: retrograde multi-pass root segmentation requires multi-instant TransitEphemerisSeries.');
  }

  return {
    schemaVersion: T01_T04_SCHEMA_VERSION,
    referenceDateIso: t01Foundation.timebase.referenceDateIso,
    targetUtcIso,
    ephemerisSeries,
    transitBodiesAtTarget,
    contacts,
    retrogradeEpisodes,
    ashtakavargaBindings,
    natalSusceptibilities,
    periodAlignments,
    deferredMechanisms: T03_DEFERRED_MECHANISMS_REGISTRY,
    compositeTransitScoreAuthorized: false,
    limitations: Array.from(new Set(limitations)),
  };
}
