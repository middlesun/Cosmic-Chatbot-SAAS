/**
 * Pure Deterministic Timing Radar Projection (`server/services/timingRadarProjection.ts`)
 *
 * ZERO `node:*`, ZERO `backgroundTask`, ZERO `openrouter`, ZERO `platformSettings`.
 * Extracted so `worker.prep.ts` and `/api/radar` share the exact same projection
 * without pulling Express/AsyncLocalStorage/OpenRouter into the slim preparation Worker.
 */

import {
  deriveIntelligenceChartVersion,
  type ChartIntelligenceEngineResult,
  type T01ToT08ProvenanceDisclosure,
} from './chartIntelligence';
import { formatDMS, SIGNS } from './jyotishMath';

export interface DashaProgressItem {
  level:
    | 'Mahadasha'
    | 'Antardasha'
    | 'Pratyantardasha'
    | 'Sookshma'
    | 'Prana'
    | 'Annual Profection'
    | 'Progressed Moon'
    | 'Solar Return';
  entityRef?: string;
  lord: string;
  startDate: string;
  endDate: string;
  percentElapsed: number;
  daysRemaining: number;
}

export interface TransitAlignmentItem {
  entityRef?: string;
  planet: string;
  sign: string;
  dms: string;
  nakshatra: string;
  isRetrograde: boolean;
  houseFromLagna: number;
  houseFromMoon: number;
  savBindus: number;
  bavBindus?: number | null;
  velocityStatus?: string;
  signal: 'supportive' | 'neutral' | 'intense';
  note: string;
}

export interface ConvergenceWindow {
  entityRef?: string;
  windowId?: string;
  label: string;
  windowRange: string;
  focusDomain: string;
  intensity: 'Peak Alignment' | 'Steady Consolidation' | 'Reflective Calibration';
  drivers: string;
  qualificationStatus?: 'qualified' | 'conditional' | 'input_limited';
  empiricalStatus?: 'not_validated';
}

export interface TimingRadarSnapshot {
  mode?: 'vedic' | 'western';
  profileId: string;
  profileName: string;
  chartVersion?: string;
  referenceDateIso?: string;
  ascendantSign: string;
  moonSign: string;
  dashaLadder: DashaProgressItem[];
  upcomingShift: {
    type: 'Antardasha' | 'Pratyantardasha' | 'Profection' | 'Progressed Moon';
    fromLord: string;
    toLord: string;
    transitionDate: string;
  } | null;
  transitsDate: string | null;
  slowPlanetShifts: TransitAlignmentItem[];
  convergenceWindows: ConvergenceWindow[];
  dailyBrief: {
    date: string;
    headline: string;
    guidance: string;
    focusAction: string;
  };
  monthlyBrief: {
    month: string;
    headline: string;
    guidance: string;
    themeWatch: string;
  };
  proseSource?: 'deterministic_template' | 'openrouter_cached';
  transitsAvailable: boolean;
  provenance?: T01ToT08ProvenanceDisclosure | {
    ephemerisProvenance: string;
    precisionClass: string;
    providerSource: string;
    inputLimited: boolean;
    inputLimitedReasons: string[];
    empiricalStatus: 'not_validated';
    canonicalEventProbability: null;
    compositeAuthorized: false;
    nonPredictiveNote: string;
  };
  t02Periods?: {
    conventionId: string;
    conventionDisplay: string;
    yearLengthDays: number;
    pac: number;
    structuralSignatures: Array<{ signatureId: string; summary: string }>;
    structuralTurnoverSummary: string | null;
    preservedConstraints: string[];
  } | null;
  t05Phases?: Array<{
    phaseId: string;
    entityRef: string;
    title: string;
    phaseArchetype: string;
    startDate: string;
    endDate: string;
    spansMultipleDashas: boolean;
    splitsSingleDasha: boolean;
    dominantDomains: string[];
  }>;
  t06Convergence?: {
    verdict: string;
    independentConfirmationAchieved: boolean;
    rawSupportingMethodCount: number;
    uniqueSupportingClockCount: number;
    uniqueSupportingLineageCount: number;
    divergenceCount: number;
    wCoreInterval: { startDate: string; endDate: string; durationHours: number } | null;
    lomoSummary: string;
    locoSummary: string;
  } | null;
  t07CandidateWindows?: {
    eprLadderLevel: string;
    aprActionMode: string;
    blockedPathwaysCount: number;
    muhurtaStatus: string;
    muhurtaDisclosure: string;
    windows: Array<{
      windowId: string;
      entityRef: string;
      domain: string;
      windowKind: string;
      horizonScale: string;
      label: string;
      startDate: string;
      endDate: string;
      durationDays: number;
      qualificationStatus: 'qualified' | 'conditional';
      activationLadder: string;
    }>;
  } | null;
  westernMethodologicalBoundaries?: {
    sharedInfrastructure: string[];
    preservedWesternMechanisms: string[];
    nonImposedVedicMechanisms: string[];
    boundaryNote: string;
  } | null;
}

/**
 * Pure deterministic projection of `TimingRadarSnapshot` from a unified
 * `ChartIntelligenceEngineResult` (`0` LLM calls). Used by both `/api/radar`
 * and preparation snapshot generation.
 */
export function projectTimingRadarFromEngine(params: {
  engine: ChartIntelligenceEngineResult;
  profileName: string;
  transitsDate?: string | null;
}): Omit<TimingRadarSnapshot, 'dailyBrief' | 'monthlyBrief' | 'proseSource'> {
  const { engine } = params;
  const refDate = engine.targetDateIso;
  const refMs = Date.parse(`${refDate}T12:00:00.000Z`);

  const vedicPlanets = engine.compiledChart?.layerBMaster.frames.vedicLahiri.data?.planets ?? [];
  const asc = vedicPlanets.find((p) => String(p.name) === 'Ascendant');
  const moon = vedicPlanets.find((p) => String(p.name) === 'Moon');
  const ascSign = String(asc?.sign || engine.q03?.focusedConsumption.ascendantSign || 'Aries');
  const moonSign = String(moon?.sign || 'Aries');
  const ascSignIdx = Math.max(0, SIGNS.indexOf(ascSign as (typeof SIGNS)[number]));
  const moonSignIdx = Math.max(0, SIGNS.indexOf(moonSign as (typeof SIGNS)[number]));

  const LEVEL_DISPLAY: Record<string, DashaProgressItem['level']> = {
    mahadasha: 'Mahadasha',
    antardasha: 'Antardasha',
    pratyantardasha: 'Pratyantardasha',
    sookshma: 'Sookshma',
    prana: 'Prana',
  };

  const activeIntervals = engine.t02?.activeIntervals ?? engine.k09?.activeIntervals ?? [];
  const primaryLevels = new Set(['mahadasha', 'antardasha', 'pratyantardasha']);
  const dashaLadder: DashaProgressItem[] = activeIntervals
    .filter((iv) => primaryLevels.has(iv.hierarchyLevel))
    .map((iv) => {
      const endMs = Date.parse(iv.endUtcExclusive);
      const daysRemaining = Number.isFinite(endMs)
        ? Math.max(0, Math.ceil((endMs - refMs) / 86_400_000))
        : 0;
      const pct = Math.max(0, Math.min(100, Math.round((iv.progressFractionAtTarget ?? 0) * 100)));
      return {
        level: LEVEL_DISPLAY[iv.hierarchyLevel] || 'Mahadasha',
        entityRef: `period:${iv.hierarchyLevel}`,
        lord: String(iv.lord || 'Unknown'),
        startDate: iv.startUtc.slice(0, 10),
        endDate: iv.endUtcExclusive.slice(0, 10),
        percentElapsed: pct,
        daysRemaining,
      };
    });

  const nextPdTransition = (engine.k09?.transitions ?? []).find(
    (t) => t.hierarchyLevel === 'pratyantardasha' || t.hierarchyLevel === 'antardasha'
  );
  const upcomingShift: TimingRadarSnapshot['upcomingShift'] = nextPdTransition
    ? {
        type:
          nextPdTransition.hierarchyLevel === 'antardasha'
            ? 'Antardasha'
            : 'Pratyantardasha',
        fromLord: String(nextPdTransition.fromLord || dashaLadder[dashaLadder.length - 1]?.lord || ''),
        toLord: String(nextPdTransition.toLord || ''),
        transitionDate: nextPdTransition.transitionUtc.slice(0, 10),
      }
    : null;

  const wantedTransits = new Set(['Saturn', 'Jupiter', 'Rahu', 'Ketu', 'Sun', 'Mars']);
  const t03Bodies = engine.t03?.transitBodiesAtTarget ?? [];
  const bavList = engine.t03?.ashtakavargaBindings ?? [];
  const t03Contacts = engine.t03?.contacts ?? [];
  const t03Alignments = engine.t03?.periodAlignments ?? [];

  const slowPlanetShifts: TransitAlignmentItem[] = t03Bodies
    .filter((b) => wantedTransits.has(b.planet) && b.signIndex !== null)
    .map((b) => {
      const signIdx = b.signIndex!;
      const houseFromLagna = ((signIdx - ascSignIdx + 12) % 12) + 1;
      const houseFromMoon = ((signIdx - moonSignIdx + 12) % 12) + 1;
      const bavRec = bavList.find((x) => x.planet === b.planet);
      const savBindus = bavRec?.savTotalBindus ?? 28;
      const bavBindus = bavRec?.bavBindus ?? null;
      const activeContacts = t03Contacts.filter(
        (c) => c.transitingPlanet === b.planet && c.withinOrbAtTarget
      );
      const align = t03Alignments.find((a) => a.transitingPlanet === b.planet);

      let signal: 'supportive' | 'neutral' | 'intense' = 'neutral';
      if (b.planet === 'Jupiter' && [2, 5, 7, 9, 11].includes(houseFromMoon)) {
        signal = 'supportive';
      } else if (b.planet === 'Saturn' && [12, 1, 2, 8].includes(houseFromMoon)) {
        signal = 'intense';
      } else if (align?.alignmentTier === 'multi_layer_anchored') {
        signal = savBindus >= 28 ? 'supportive' : 'intense';
      } else if (savBindus >= 30) {
        signal = 'supportive';
      }

      const contactSummary =
        activeContacts.length > 0
          ? `Orb contact: ${activeContacts[0].natalTargetRef.replace(/^(planet|ascendant):/, '')} (${activeContacts[0].currentOrbOffsetDeg?.toFixed(1) ?? '—'}°)`
          : `${houseFromMoon}th from Moon · ${savBindus} SAV${bavBindus !== null ? ` (${bavBindus}/8 BAV)` : ''}`;

      return {
        entityRef: `transit:${b.planet}`,
        planet: b.planet,
        sign: b.signName || SIGNS[signIdx] || 'Aries',
        dms: b.degreeInSign !== null ? formatDMS(b.degreeInSign) : '—',
        nakshatra: b.nakshatra || '',
        isRetrograde: Boolean(b.isRetrograde),
        houseFromLagna,
        houseFromMoon,
        savBindus,
        bavBindus,
        velocityStatus: b.velocityStatus,
        signal,
        note: contactSummary,
      };
    });

  const t07Windows = engine.t07?.candidateWindows ?? [];
  const pursuitCalendar = engine.t07?.pursuitAlignmentPAIT.pursuitCalendar ?? [];
  const convergenceWindows: ConvergenceWindow[] =
    t07Windows.length > 0
      ? t07Windows.slice(0, 4).map((w) => ({
          entityRef: `window:${w.windowId}`,
          windowId: w.windowId,
          label: w.pathwayLabel,
          windowRange: `${w.startUtcIso.slice(0, 10)} → ${w.endUtcExclusiveIso.slice(0, 10)}`,
          focusDomain: `${w.domain.replace(/_/g, ' ')} · ${w.horizonScale}`,
          intensity:
            w.qualificationStatus === 'qualified'
              ? 'Peak Alignment'
              : w.fingerprint14D.residualConstraintsCount > 0
              ? 'Reflective Calibration'
              : 'Steady Consolidation',
          drivers: `${w.activationLadder.replace(/_/g, ' ')} · ${w.fingerprint14D.independentLineageCount} independent clock lineage(s)`,
          qualificationStatus: w.qualificationStatus,
          empiricalStatus: 'not_validated',
        }))
      : pursuitCalendar.slice(0, 3).map((entry) => ({
          label: entry.label,
          windowRange: `${entry.startUtcIso.slice(0, 10)} → ${entry.endUtcExclusiveIso.slice(0, 10)}`,
          focusDomain: entry.activePeriodStackSummary,
          intensity:
            entry.regime === 'supportive'
              ? 'Peak Alignment'
              : entry.regime === 'constrained'
              ? 'Reflective Calibration'
              : 'Steady Consolidation',
          drivers: entry.temporalOpportunityCostNote,
          qualificationStatus: 'input_limited',
          empiricalStatus: 'not_validated',
        }));

  const chartVersion = deriveIntelligenceChartVersion({
    natalCacheIdentityHash: engine.natalCacheIdentityHash,
    engineBundleVersion: engine.engineBundleVersion,
    profileUpdatedAt: engine.profileUpdatedAt,
  });

  const t06Mccd = engine.t06?.multiClockDossierMCCD;

  return {
    mode: 'vedic',
    profileId: engine.profileId,
    profileName: params.profileName,
    chartVersion,
    referenceDateIso: refDate,
    ascendantSign: ascSign,
    moonSign,
    dashaLadder,
    upcomingShift,
    transitsDate: params.transitsDate ?? refDate,
    slowPlanetShifts,
    convergenceWindows,
    transitsAvailable: Boolean(engine.t03 && engine.t03.ephemerisSeries.precisionClass !== 'unavailable'),
    provenance: engine.t01ToT08Provenance ?? undefined,
    t02Periods: engine.t02
      ? {
          conventionId: engine.t02.convention.conventionId,
          conventionDisplay: engine.t02.convention.displayLabel,
          yearLengthDays: engine.t02.convention.yearLengthDays,
          pac: engine.t02.periodAuthorityConcentrationPac,
          structuralSignatures: engine.t02.structuralSignatures
            .filter((s) => s.active)
            .slice(0, 6)
            .map((s) => ({ signatureId: s.signatureId, summary: s.summary })),
          structuralTurnoverSummary: engine.t02.structuralTurnover
            ? `J=${engine.t02.structuralTurnover.jaccardSimilarityJ.toFixed(2)} (Turnover U=${engine.t02.structuralTurnover.structuralTurnoverU.toFixed(2)})`
            : null,
          preservedConstraints: engine.t02.preservedResidualConstraints.slice(0, 5),
        }
      : null,
    t05Phases: (engine.t05?.emergentPhasesELPR ?? []).slice(0, 6).map((ph) => ({
      phaseId: ph.phaseId,
      entityRef: `phase:${ph.phaseId}`,
      title: ph.label || ph.archetype.replace(/_/g, ' '),
      phaseArchetype: ph.archetype,
      startDate: ph.startUtcIso.slice(0, 10),
      endDate: ph.endUtcExclusiveIso.slice(0, 10),
      spansMultipleDashas: ph.spansAcrossDashaBoundaries,
      splitsSingleDasha: ph.splitInsideSingleDasha,
      dominantDomains: ph.dominantDomains.map(String),
    })),
    t06Convergence: t06Mccd
      ? {
          verdict: t06Mccd.verdict,
          independentConfirmationAchieved: t06Mccd.independentConfirmationAchieved,
          rawSupportingMethodCount: t06Mccd.rawSupportingMethodCount,
          uniqueSupportingClockCount: t06Mccd.uniqueSupportingClockCount,
          uniqueSupportingLineageCount: t06Mccd.uniqueSupportingLineageCount,
          divergenceCount: engine.t06?.divergences.length ?? 0,
          wCoreInterval: t06Mccd.supportingWCoreTimeInterval
            ? {
                startDate: t06Mccd.supportingWCoreTimeInterval.startUtcIso.slice(0, 10),
                endDate: t06Mccd.supportingWCoreTimeInterval.endUtcExclusiveIso.slice(0, 10),
                durationHours: t06Mccd.supportingWCoreTimeInterval.durationHours,
              }
            : null,
          lomoSummary: t06Mccd.lomoSummary,
          locoSummary: t06Mccd.locoSummary,
        }
      : null,
    t07CandidateWindows: engine.t07
      ? {
          eprLadderLevel: engine.t07.eventPropositionEPR.ladderLevel,
          aprActionMode: engine.t07.actionPropositionAPR.actionMode,
          blockedPathwaysCount: engine.t07.blockedPathways.length,
          muhurtaStatus: engine.t07.muhurtaAssessment.status,
          muhurtaDisclosure: engine.t07.muhurtaAssessment.ephemerisPrecisionDisclosure,
          windows: t07Windows.slice(0, 6).map((w) => ({
            windowId: w.windowId,
            entityRef: `window:${w.windowId}`,
            domain: w.domain,
            windowKind: w.windowKind,
            horizonScale: w.horizonScale,
            label: w.pathwayLabel,
            startDate: w.startUtcIso.slice(0, 10),
            endDate: w.endUtcExclusiveIso.slice(0, 10),
            durationDays: w.durationDays,
            qualificationStatus: w.qualificationStatus,
            activationLadder: w.activationLadder,
          })),
        }
      : null,
  };
}
