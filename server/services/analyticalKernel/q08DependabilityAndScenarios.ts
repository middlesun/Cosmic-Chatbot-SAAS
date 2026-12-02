/**
 * CosmicCouncil Proprietary Analytical Intelligence Kernel — Q08 Engine
 * Phase 2 (DEV06 / Q08): Evidence Lineage Dependability (Q02-R05), Birth-Data Integrity,
 * Offline Plausible Scenario Generation, Boundary Sensitivity Mapping, Natal Stress Testing,
 * Dependency-Aware Reliability, Methodological vs Computational Separation, Robust Natal Core,
 * Dual Analytical Views & Read-Only Cross-Index Dependability Overlay.
 *
 * Pure TypeScript / Web-standard implementation (ZERO `node:*` imports; Cloudflare Workers safe).
 * ZERO LLM calls, ZERO live/paid API calls, ZERO DB writes, ZERO mutation of natal charts or K01–Q07.
 * Strictly blocks `confidence = mag * rel`, blocks universal time->deg factors, and keeps all
 * canonical composites strictly `null` with `empiricalStatus: 'not_validated'`.
 */

import {
  getDignity,
  getNakshatraAndSubs,
  getVargaSignIndex,
  NAKSHATRAS,
  normalizeDeg,
  SIGN_LORDS,
  SIGNS,
} from '../jyotishMath';
import {
  BirthInstantTimezoneError,
  normalizeDeg360,
  resolveCanonicalBirthInstant,
} from '../v2Engine/birthInstant';
import { computeLocalSripatiBhavaChalit } from '../v2Engine/localVedicMath';
import type {
  CanonicalBirthInput,
  CanonicalBirthInstant,
  VedicLahiriFrame,
} from '../v2Engine/types';
import {
  computeIndependentAstronomicalReference,
  type IndependentAstroReference,
} from '../v2Engine/verifier';
import type { AnalyticalKernelK01ToK07Bundle } from './k05k07Pipeline';
import { sha256Hex } from './lineage';
import { evaluateQ01Dependability } from './q01CompletenessAndDependability';
import { buildQ01DeterministicRecordId } from './q01Registry';
import type { Q01FullDiagnosticOutput } from './q01Pipeline';
import type { Q01DependabilityProfile, Q01UsagePolicyTier } from './q01Types';
import type { Q02FullDiagnosticOutput } from './q02Pipeline';
import { Q02_CLASSICAL_PLANETS, Q02_LUNAR_NODES, type Q02ClassicalPlanet } from './q02Types';
import {
  circularDistanceDeg,
  getBoolMetric,
  getNumMetric,
  getStrMetric,
} from './q03BoundaryAndLagnesh';
import type { Q03FullDiagnosticOutput } from './q03Types';
import { CANONICAL_STRENGTH_ISSUE_BRIDGE_REGISTER } from './q04Registry';
import {
  Q04_ELIGIBLE_PLANETARY_SUBJECTS,
  type Q04FullDiagnosticOutput,
} from './q04Types';
import type { Q05Q06CombinedPackageResult } from './q05q06Pipeline';
import {
  type Q07ComparativeAndCompositeOutput,
  type Q07HouseNumber,
  type Q07OptionalQ08OverlayInput,
} from './q07Types';

const Q07_HOUSE_NUMBERS: readonly Q07HouseNumber[] = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12];
import {
  Q08_ACCEPTANCE_CRITERIA,
  Q08_DEPENDABILITY_DIMENSIONS,
  Q08_ENGINE_VERSION,
  Q08_GOVERNING_LAWS,
  Q08_PIPELINE_VERSION,
  Q08_SCHEMA_VERSION,
  type Q08AcceptanceCriterionId,
  type Q08BirthDataIntegrityMetadata,
  type Q08BirthDataIntegrityProfile,
  type Q08BoundaryDomain,
  type Q08BoundaryMarginClassification,
  type Q08BoundarySensitivityEntry,
  type Q08BoundarySensitivityMap,
  type Q08CoverageLevel,
  type Q08CrossIndexDependabilityOverlay,
  type Q08DependabilityAndScenariosResult,
  type Q08DependabilityClass,
  type Q08DependabilityDimensionId,
  type Q08DependabilityDimensionValue,
  type Q08DependencyEdgeAssessment,
  type Q08DependencyReliabilityRecord,
  type Q08DiscrepancyCategory,
  type Q08DualAnalyticalViews,
  type Q08EvidenceLineageDependabilityReport,
  type Q08GovernanceSpec,
  type Q08LineageDependabilityRecord,
  type Q08LineagePropagationStep,
  type Q08MethodologicalAlternativeId,
  type Q08MethodologicalVsComputationalRecord,
  type Q08MethodologicalVsComputationalReport,
  type Q08OverlaySubjectAnnotation,
  type Q08OverlayTargetFamily,
  type Q08RobustCoreBucketId,
  type Q08RobustCoreProposition,
  type Q08RobustNatalCore,
  type Q08ScenarioDeltaRecord,
  type Q08ScenarioGenerationInput,
  type Q08ScenarioGenerationResult,
  type Q08ScenarioRecord,
  type Q08StressTestEvaluation,
  type Q08ViewDivergenceRecord,
} from './q08Types';
import {
  PLANETARY_STATE_SUBJECTS,
  type CanonicalEvidenceObject,
  type PlanetaryStateSubjectName,
  type PropagatedTrustLevel,
} from './types';

// ============================================================================
// 1. Governing Laws & Acceptance Criteria Registers (QC-L08..L16, QC-A14..A25)
// ============================================================================

export const Q08_GOVERNING_LAWS_REGISTRY: Readonly<Record<string, Q08GovernanceSpec>> =
  Object.freeze({
    'QC-L08': {
      id: 'QC-L08',
      title: 'Read-only dependability overlay never scales numeric magnitudes',
      specRef: '§§18, 30',
      enforcedInvariant:
        'Dependability profiles and overlays never multiply, rescale, or override original index magnitudes or canonical composites; confidence = mag * rel is strictly blocked.',
    },
    'QC-L09': {
      id: 'QC-L09',
      title: 'Evidence-specific lineage dependability isolation (Q02-R05)',
      specRef: '§§18–19',
      enforcedInvariant:
        'Provisional items downgrade only findings that actually depend on them via traced K01/K04/Q01 lineage; unrelated findings and independent D1 longitudes remain unaffected.',
    },
    'QC-L10': {
      id: 'QC-L10',
      title: 'Birth-time seconds do not imply verified accuracy',
      specRef: '§20',
      enforcedInvariant:
        'Unknown birth-time uncertainty stays explicitly "unknown" rather than being invented universally; seconds in HH:MM:SS never imply verified zero-error accuracy.',
    },
    'QC-L11': {
      id: 'QC-L11',
      title: 'Small sampled agreement never claims continuous invariance',
      specRef: '§§23–25',
      enforcedInvariant:
        'Scenario agreement over finite discrete probes is tagged "sampled_scenario_stability" and cannot claim "invariant" or "exact_or_bounded_verification" without bounded margin proof.',
    },
    'QC-L12': {
      id: 'QC-L12',
      title: 'Methodological variation separated from mathematical disagreement',
      specRef: '§27',
      enforcedInvariant:
        'Convention, coordinate frame, classical rule variant, analytical methodology, and computational disagreement are preserved separately with Issue Register caveats intact.',
    },
    'QC-L13': {
      id: 'QC-L13',
      title: 'Robust and Comprehensive analytical views preserve divergences',
      specRef: '§29',
      enforcedInvariant:
        'Dual views expose both high-assurance robust assertions and full comprehensive context while flagging divergences explicitly with zero auto-override.',
    },
    'QC-L14': {
      id: 'QC-L14',
      title: 'Strict immutability of natal chart & upstream analytical layers',
      specRef: '§§21, 23–30',
      enforcedInvariant:
        'CanonicalBirthInstant, CompiledV2FoundationalChartResult, K01–K07 bundles, and Q01–Q07 outputs remain SHA-256 identical before and after Q08 execution.',
    },
    'QC-L16': {
      id: 'QC-L16',
      title: 'Truthful astronomical capability boundary & zero online side-effects',
      specRef: '§21',
      enforcedInvariant:
        'Uses pure local recalculation for Ascendant/MC/Placidus/Sripati/Meeus Sun & Moon, explicitly discloses full_offline_planetary_ephemeris_unavailable, and never fabricates longitudes or runs live API/LLM/DB calls.',
    },
  });

export const Q08_ACCEPTANCE_CRITERIA_REGISTRY: Readonly<Record<string, Q08GovernanceSpec>> =
  Object.freeze({
    'QC-A14': {
      id: 'QC-A14',
      title: '7-dimension dependability preservation without collapsed confidence %',
      specRef: '§18',
      enforcedInvariant: 'All 7 Q08 dependability dimensions evaluated distinctly; empirical_support stays not_validated.',
    },
    'QC-A15': {
      id: 'QC-A15',
      title: 'Lineage-specific provisional isolation (Q02-R05)',
      specRef: '§19',
      enforcedInvariant: 'Provisional Cheshta/Bhavabala/Varga propagate only along actual lineage paths.',
    },
    'QC-A16': {
      id: 'QC-A16',
      title: 'Truthful BirthDataIntegrityProfile',
      specRef: '§20',
      enforcedInvariant: 'Preserves original local time, UTC/JD, tz/geo provenance, precision, rounding, rectification, and unknown intervals.',
    },
    'QC-A17': {
      id: 'QC-A17',
      title: 'Offline plausible scenario generation interface & capability disclosure',
      specRef: '§21',
      enforcedInvariant: 'Supports offsets, compiled fixtures, and methodological variants with explicit offline ephemeris disclosure.',
    },
    'QC-A18': {
      id: 'QC-A18',
      title: 'Boundary sensitivity map across signs/houses/nakshatras/vargas/KP/orbs/configs',
      specRef: '§22',
      enforcedInvariant: 'Exact circular margins computed only with compatible angular bounds; universal time->deg blocked.',
    },
    'QC-A19': {
      id: 'QC-A19',
      title: 'Budgeted natal stress testing with cached baseline & selective re-evaluation',
      specRef: '§§23–24',
      enforcedInvariant: 'Separates input degree shifts from analytical proposition changes under explicit budget.',
    },
    'QC-A20': {
      id: 'QC-A20',
      title: 'Truthful dependability & coverage classification safeguards',
      specRef: '§25',
      enforcedInvariant: 'Blocks continuous invariance from finite sampled agreement.',
    },
    'QC-A21': {
      id: 'QC-A21',
      title: 'Dependency-aware reliability across mandatory/alternative/optional edges',
      specRef: '§26',
      enforcedInvariant: 'Separates conjunctive mandatory prerequisites from sufficient OR alternatives without recursive multiplication.',
    },
    'QC-A22': {
      id: 'QC-A22',
      title: 'Methodological vs computational separation across Issue Register',
      specRef: '§27',
      enforcedInvariant: 'Separates mathematical error, convention, coordinate frame, rule variant, and analytical methodology.',
    },
    'QC-A23': {
      id: 'QC-A23',
      title: 'Four-bucket RobustNatalCore without replacing natal chart',
      specRef: '§28',
      enforcedInvariant: 'Groups findings cleanly into Buckets A–D with full lineage, eligibility, and conditions.',
    },
    'QC-A24': {
      id: 'QC-A24',
      title: 'Dual Robust vs Comprehensive analytical views preserving divergence',
      specRef: '§29',
      enforcedInvariant: 'Both views emitted side-by-side without auto-overriding divergences.',
    },
    'QC-A25': {
      id: 'QC-A25',
      title: 'Read-only cross-index dependability overlay & Q07 ranking bridge',
      specRef: '§30',
      enforcedInvariant: 'Covers PHI, NCI, AHI, PAI, YSI, DSI, House profiles, Rankings, Composite candidates, and K06 without scaling scores.',
    },
  });

// ============================================================================
// 2. Internal Utilities (Pure Deterministic Web TS)
// ============================================================================

const NAKSHATRA_SPAN_DEG = 360 / 27; // 13.333333...
const PADA_SPAN_DEG = 360 / 108; // 3.333333...
const GANDANTA_JUNCTIONS_DEG = [0, 120, 240] as const;

const MEAN_DAILY_SPEED_FOR_PROBE: Readonly<Record<PlanetaryStateSubjectName, number>> =
  Object.freeze({
    Ascendant: 360.9856,
    Sun: 0.9856,
    Moon: 13.1764,
    Mars: 0.524,
    Mercury: 1.383,
    Jupiter: 0.0831,
    Venus: 1.2,
    Saturn: 0.0335,
    Rahu: -0.0529,
    Ketu: -0.0529,
  });

const COMBUSTION_ORBS_DIRECT_RETRO: Readonly<
  Record<string, { direct: number; retrograde: number | null }>
> = Object.freeze({
  Moon: { direct: 12, retrograde: null },
  Mars: { direct: 17, retrograde: 17 },
  Mercury: { direct: 14, retrograde: 12 },
  Jupiter: { direct: 11, retrograde: 11 },
  Venus: { direct: 10, retrograde: 8 },
  Saturn: { direct: 15, retrograde: 15 },
});

function round6(v: number): number {
  const r = Math.round(v * 1_000_000) / 1_000_000;
  return Object.is(r, -0) ? 0 : r;
}

function uniqueSorted(items: Iterable<string>): string[] {
  return Array.from(new Set(Array.from(items).filter((x) => x.length > 0))).sort((a, b) =>
    a.localeCompare(b)
  );
}

function worstTrust(levels: readonly PropagatedTrustLevel[]): PropagatedTrustLevel {
  let worst: PropagatedTrustLevel = 'usable';
  for (const lvl of levels) {
    if (lvl === 'blocked') return 'blocked';
    if (lvl === 'provisional') worst = 'provisional';
  }
  return worst;
}

function pickBestEvidence(items: readonly CanonicalEvidenceObject[]): CanonicalEvidenceObject | undefined {
  if (items.length === 0) return undefined;
  const rank = (t: PropagatedTrustLevel) => (t === 'usable' ? 3 : t === 'provisional' ? 2 : 1);
  return [...items].sort((a, b) => {
    const td = rank(b.verification.propagatedTrust) - rank(a.verification.propagatedTrust);
    if (td !== 0) return td;
    const ra = getStrMetric(a, 'selection_source_role') === 'selected_analytical_input' ? 1 : 0;
    const rb = getStrMetric(b, 'selection_source_role') === 'selected_analytical_input' ? 1 : 0;
    if (rb !== ra) return rb - ra;
    return a.evidenceId.localeCompare(b.evidenceId);
  })[0];
}

function computeUpstreamHash(params: {
  k01ToK07Bundle: AnalyticalKernelK01ToK07Bundle;
  q02Output: Q02FullDiagnosticOutput;
  q01Output?: Q01FullDiagnosticOutput | null;
  q03Output?: Q03FullDiagnosticOutput | null;
  q04Output?: Q04FullDiagnosticOutput | null;
  q05q06Output?: Q05Q06CombinedPackageResult | null;
  q07Output?: Q07ComparativeAndCompositeOutput | null;
}): string {
  const { k01ToK07Bundle, q02Output, q01Output, q03Output, q04Output, q05q06Output, q07Output } = params;
  const repo = k01ToK07Bundle.k01Repository;
  const parts: string[] = [
    k01ToK07Bundle.sourceInputFingerprint,
    repo.sourceChart.inputFingerprint,
    repo.sourceChart.canonicalBirthInstant.utc.iso,
    String(repo.natalEvidence.length),
    String(repo.temporalEvidence.length),
    String(repo.lineageGraph.edges.length),
    String(repo.lineageGraph.overlapRelations.length),
    String(k01ToK07Bundle.k03Authority.cearRecords.length),
    String(k01ToK07Bundle.k04Relational.nig.edges.length),
    String(k01ToK07Bundle.k05Interaction.pml.entries.length),
    String(k01ToK07Bundle.k06Structural.findings.length),
    String(k01ToK07Bundle.k07Conflict.cirRecords.length),
    q01Output?.sourceInputFingerprint ?? 'none',
    q02Output.sourceInputFingerprint,
    String(q02Output.canonicalCompositePhi),
    String(q02Output.canonicalCompositeNci),
  ];

  for (const planet of Q02_CLASSICAL_PLANETS) {
    const p = q02Output.expandedForensic.planetaryHealthProfiles[planet];
    parts.push(
      `${planet}:${p.phD02PositionalIntegrity?.coordinateFrames?.wholeSignD1?.longitudeDeg ?? 'null'}:${p.phD01IntrinsicCapacity?.shadbala?.primaryUncappedRatio?.totalRupas ?? 'null'}:${p.dependabilityDualView?.strict?.overallDependabilityCeiling ?? 'null'}`
    );
  }
  for (const node of Q02_LUNAR_NODES) {
    const n = q02Output.expandedForensic.nodalConditionProfiles[node];
    parts.push(
      `${node}:${n.metadata.reliabilityCeiling}:${n.evidenceAndQ01Audits.sourceEvidenceIds.length}`
    );
  }

  parts.push(
    q03Output?.normalizedCanonical?.chartVersion ?? 'none',
    String(q03Output?.canonicalCompositeAhi ?? null),
    q04Output?.normalizedCanonical?.chartVersion ?? 'none',
    String(q04Output?.canonicalCompositePai ?? null),
    q05q06Output?.sourceInputFingerprint ?? 'none',
    String(q05q06Output?.canonicalCompositeYsi ?? null),
    String(q05q06Output?.canonicalCompositeDsi ?? null),
    String(q05q06Output?.foundation.configurations.length ?? 0),
    q07Output?.sourceInputFingerprint ?? 'none',
    String(q07Output?.canonicalCompositeHouse ?? null),
    String(q07Output?.sharedComparativeFoundation?.envelopes.length ?? 0)
  );

  return sha256Hex(parts.join('|'));
}

function extractD1SubjectLongitudeMap(
  k01Repo: AnalyticalKernelK01ToK07Bundle['k01Repository']
): Record<PlanetaryStateSubjectName, { lon: number | null; signIdx: number | null; sign: string | null; evidenceId: string | null; isRetrograde: boolean | null; speedDegPerDay: number | null; trust: PropagatedTrustLevel }> {
  const out = {} as Record<
    PlanetaryStateSubjectName,
    {
      lon: number | null;
      signIdx: number | null;
      sign: string | null;
      evidenceId: string | null;
      isRetrograde: boolean | null;
      speedDegPerDay: number | null;
      trust: PropagatedTrustLevel;
    }
  >;

  for (const subj of PLANETARY_STATE_SUBJECTS) {
    const lonEvs = k01Repo.natalEvidence.filter(
      (e) =>
        e.frame === 'vedic_lahiri' &&
        e.subject.id === subj &&
        (e.observation.code === 'VEDIC_D1_PLANET_LONGITUDE' ||
          e.observation.code === 'VEDIC_D1_ASCENDANT_LONGITUDE')
    );
    const signEvs = k01Repo.natalEvidence.filter(
      (e) =>
        e.frame === 'vedic_lahiri' &&
        e.subject.id === subj &&
        (e.observation.code === 'VEDIC_D1_SIGN_HOUSE_PLACEMENT' ||
          e.observation.code === 'VEDIC_D1_ASCENDANT_SIGN')
    );
    const opEv = pickBestEvidence(
      k01Repo.natalEvidence.filter(
        (e) =>
          e.frame === 'vedic_lahiri' &&
          e.subject.id === subj &&
          e.observation.code === 'VEDIC_PLANET_OPERATING_CONDITIONS'
      )
    );
    const westEv = pickBestEvidence(
      k01Repo.natalEvidence.filter(
        (e) =>
          e.frame === 'western_tropical' &&
          e.subject.id === subj &&
          e.observation.code === 'WESTERN_TROPICAL_PLANET_LONGITUDE'
      )
    );

    const bestLonEv = pickBestEvidence(lonEvs);
    const bestSignEv = pickBestEvidence(signEvs);
    const lon = getNumMetric(bestLonEv, 'longitude_deg');
    const signStr = getStrMetric(bestSignEv, 'sign') ?? (lon !== null ? SIGNS[Math.floor(normalizeDeg(lon) / 30) % 12] : null);
    const signIdx =
      getNumMetric(bestSignEv, 'sign_index') ??
      (lon !== null ? Math.floor(normalizeDeg(lon) / 30) % 12 : signStr ? SIGNS.indexOf(signStr as (typeof SIGNS)[number]) : null);

    const speedRaw = getNumMetric(westEv, 'speed_deg_per_day');
    const isRetrograde = getBoolMetric(opEv, 'is_retrograde');

    out[subj] = {
      lon,
      signIdx: signIdx !== null && signIdx >= 0 ? signIdx : null,
      sign: signStr,
      evidenceId: bestLonEv?.evidenceId ?? bestSignEv?.evidenceId ?? null,
      isRetrograde,
      speedDegPerDay:
        speedRaw !== null
          ? isRetrograde === true && speedRaw > 0
            ? -Math.abs(speedRaw)
            : speedRaw
          : null,
      trust: bestLonEv?.verification.propagatedTrust ?? bestSignEv?.verification.propagatedTrust ?? 'provisional',
    };
  }
  return out;
}

function formatShiftedLocalPartsFromMs(
  utcMs: number,
  ianaTimezone: string | null,
  historicalUtcOffsetSeconds: number
): { birthDate: string; birthTime: string } {
  if (ianaTimezone) {
    const fmt = new Intl.DateTimeFormat('en-CA', {
      timeZone: ianaTimezone,
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
      hour12: false,
      hourCycle: 'h23',
    });
    const parts = fmt.formatToParts(new Date(utcMs));
    const map: Record<string, string> = {};
    for (const p of parts) {
      if (p.type !== 'literal') map[p.type] = p.value;
    }
    const hour = map.hour === '24' ? '00' : map.hour;
    return {
      birthDate: `${map.year}-${map.month}-${map.day}`,
      birthTime: `${hour}:${map.minute}:${map.second}`,
    };
  }

  const shifted = new Date(utcMs + Math.round(historicalUtcOffsetSeconds * 1000));
  const pad = (n: number) => String(n).padStart(2, '0');
  return {
    birthDate: `${shifted.getUTCFullYear()}-${pad(shifted.getUTCMonth() + 1)}-${pad(shifted.getUTCDate())}`,
    birthTime: `${pad(shifted.getUTCHours())}:${pad(shifted.getUTCMinutes())}:${pad(shifted.getUTCSeconds())}`,
  };
}

function resolveShiftedInstantClean(
  baseInstant: CanonicalBirthInstant,
  deltaMinutes: number
): CanonicalBirthInstant {
  const targetMs = baseInstant.utc.timestampMs + Math.round(deltaMinutes * 60_000);
  const local = formatShiftedLocalPartsFromMs(
    targetMs,
    baseInstant.timezone.ianaTimezone,
    baseInstant.timezone.historicalUtcOffsetSeconds
  );
  const rawInput: CanonicalBirthInput = {
    profileId: baseInstant.input.profileId,
    name: baseInstant.input.name,
    birthDate: local.birthDate,
    birthTime: local.birthTime,
    latitude: baseInstant.input.latitude,
    longitude: baseInstant.input.longitude,
    city: baseInstant.input.city,
    state: baseInstant.input.state,
    country: baseInstant.input.country,
    ianaTimezone: baseInstant.timezone.ianaTimezone,
    explicitHistoricalUtcOffsetHours:
      baseInstant.timezone.ianaTimezone === null
        ? baseInstant.timezone.historicalUtcOffsetHours
        : undefined,
    birthTimePrecision: baseInstant.input.birthTimePrecision,
    birthTimeUncertaintyMinutes: baseInstant.input.birthTimeUncertaintyMinutes,
    nodeConvention: baseInstant.input.nodeConvention,
  };

  try {
    return resolveCanonicalBirthInstant(rawInput);
  } catch (err) {
    if (err instanceof BirthInstantTimezoneError && err.code === 'AMBIGUOUS_LOCAL_TIME') {
      const earlier = resolveCanonicalBirthInstant({
        ...rawInput,
        dstFoldDisambiguation: 'earlier_occurrence',
      });
      if (Math.abs(earlier.utc.timestampMs - targetMs) < 1000) return earlier;
      return resolveCanonicalBirthInstant({
        ...rawInput,
        dstFoldDisambiguation: 'later_occurrence',
      });
    }
    // Pure fallback using exact historical offset if timezone gap/edge encountered
    return resolveCanonicalBirthInstant({
      ...rawInput,
      ianaTimezone: null,
      explicitHistoricalUtcOffsetHours: baseInstant.timezone.historicalUtcOffsetHours,
    });
  }
}

// ============================================================================
// 3. Stage A — Evidence-Specific Lineage Dependability (Q02-R05, §§18–19)
// ============================================================================

interface LineageRootInfo {
  evidence: CanonicalEvidenceObject;
  isTainted: boolean;
  issueNumbers: number[];
  taintReasons: string[];
}

function classifyEvidenceTaint(
  ev: CanonicalEvidenceObject,
  evidenceMap: Map<string, CanonicalEvidenceObject>
): { isTainted: boolean; issueNumbers: number[]; reasons: string[] } {
  const issueNumbers: number[] = [];
  const reasons: string[] = [];

  const code = ev.observation.code;
  const subj = ev.subject.id;

  // Issue #3: Luminary Cheshta Bala split or provisional Shadbala Cheshta
  const hasCheshtaSub =
    code === 'SHADBALA_SUBCOMPONENT_BUCKET' &&
    ev.measurements.some((m) => m.metric === 'bucket' && m.value === 'cheshta');
  if ((subj === 'Sun' || subj === 'Moon') && (hasCheshtaSub || code === 'SHADBALA_MAJOR_SIX_BALA')) {
    if (ev.verification.propagatedTrust === 'provisional' || hasCheshtaSub) {
      issueNumbers.push(3);
      reasons.push(`Issue #3: ${subj} Cheshta Bala convention split (ayana/paksha vs zero-strict vs BPHS 28.4).`);
    }
  }

  // Issue #5: Sun minimum strength threshold 5.0R vs 6.5R
  if (subj === 'Sun' && (code === 'SHADBALA_MAJOR_SIX_BALA' || code === 'CANONICAL_SHADBALA_RATIO')) {
    issueNumbers.push(5);
    reasons.push('Issue #5: Sun Shadbala minimum strength convention split (6.5R classical vs 5.0R modern).');
  }

  // Issue #4: Kala Bala / Planetary War provisional
  const isKalaBucket =
    code === 'SHADBALA_SUBCOMPONENT_BUCKET' &&
    ev.measurements.some((m) => m.metric === 'bucket' && m.value === 'kala');
  if (isKalaBucket || code === 'MODIFIER_GRAHA_YUDDHA') {
    issueNumbers.push(4);
    reasons.push('Issue #4: Kala Bala / Yuddha convention partially resolved externally.');
  }

  // Issue #1 / #6: Bhavabala compound dependency
  if (code === 'BHAVABALA_HOUSE_STRENGTH' || code === 'CANONICAL_BHAVABALA_STRENGTH') {
    issueNumbers.push(1, 6);
    reasons.push('Issues #1 & #6: Bhavabala inherits lord Shadbala and Bhava Madhya frame convention.');
  }

  // Issue #7: True Node vs Mean Node
  if ((subj === 'Rahu' || subj === 'Ketu') && ev.sensitivity.conventionSensitive) {
    issueNumbers.push(7);
    reasons.push('Issue #7: Rahu/Ketu True vs Mean node calculation convention sensitivity.');
  }

  if (ev.verification.propagatedTrust === 'provisional') {
    reasons.push(
      ...(ev.verification.statusNotes.length > 0
        ? ev.verification.statusNotes
        : [`Evidence ${ev.evidenceId} (${code}) carries propagatedTrust=provisional.`])
    );
  } else if (ev.verification.propagatedTrust === 'blocked') {
    reasons.push(`Evidence ${ev.evidenceId} (${code}) is blocked.`);
  }

  // Trace parent evidence lineage cleanly (iterative bounded depth)
  const visited = new Set<string>([ev.evidenceId]);
  const stack = [...ev.lineage.parentEvidenceIds];
  while (stack.length > 0) {
    const pid = stack.pop()!;
    if (visited.has(pid)) continue;
    visited.add(pid);
    const pev = evidenceMap.get(pid);
    if (!pev) continue;
    if (pev.verification.propagatedTrust !== 'usable') {
      reasons.push(`Inherited ${pev.verification.propagatedTrust} from parent ${pid} (${pev.observation.code}).`);
    }
    for (const gp of pev.lineage.parentEvidenceIds) {
      if (!visited.has(gp)) stack.push(gp);
    }
  }

  const isTainted =
    ev.verification.propagatedTrust !== 'usable' ||
    ev.verification.computational === 'provisional' ||
    ev.verification.computational === 'unverified' ||
    ev.verification.methodological === 'contested_or_uncalibrated';

  return {
    isTainted,
    issueNumbers: Array.from(new Set(issueNumbers)).sort((a, b) => a - b),
    reasons: uniqueSorted(reasons),
  };
}

function mapQ01DependabilityToQ08(params: {
  q01Dep: Q01DependabilityProfile | null;
  birthProfile: Q08BirthDataIntegrityProfile;
  taintedCount: number;
  totalCount: number;
  issueNumbers: number[];
  boundaryExposedCount: number;
  hasBoundaryUnknown: boolean;
  computationalDiscrepancyCount: number;
}): Record<Q08DependabilityDimensionId, Q08DependabilityDimensionValue> {
  const {
    q01Dep,
    birthProfile,
    taintedCount,
    totalCount,
    issueNumbers,
    boundaryExposedCount,
    hasBoundaryUnknown,
    computationalDiscrepancyCount,
  } = params;

  const compScore =
    q01Dep?.axes.computationalCertainty ??
    (taintedCount === 0 ? 1 : round6(Math.max(0.25, 1 - taintedCount / Math.max(1, totalCount))));
  const methScore =
    q01Dep?.axes.methodologicalConsensus ?? (issueNumbers.length > 0 ? 0.65 : 1);
  const inputStabScore = birthProfile.plausibleTimeInterval.known
    ? q01Dep?.epistemicAxes?.ephemerisAndTimeStability ?? 0.9
    : null;

  const boundaryScore = hasBoundaryUnknown
    ? null
    : boundaryExposedCount > 0
    ? round6(Math.max(0.25, 1 - boundaryExposedCount * 0.25))
    : q01Dep?.axes.sensitivityStability ?? 1;

  const depIntegrityScore = q01Dep
    ? q01Dep.mandatoryPathMinValue ?? q01Dep.alternativePathBestValue ?? q01Dep.axes.completenessCoverage
    : taintedCount === 0
    ? 1
    : 0.7;

  const sourceAgrScore =
    computationalDiscrepancyCount > 0
      ? round6(Math.max(0.2, 1 - computationalDiscrepancyCount * 0.25))
      : issueNumbers.some((n) => n === 1 || n === 4 || n === 6)
      ? 0.65
      : 1;

  return {
    computational_integrity: {
      dimensionId: 'computational_integrity',
      score: round6(compScore),
      status: taintedCount > 0 ? 'provisional' : 'verified',
      reason:
        taintedCount > 0
          ? `${taintedCount}/${Math.max(1, totalCount)} linked evidence record(s) carry provisional status.`
          : 'All linked evidence records passed internal computational verification.',
      issueRefs: issueNumbers,
    },
    input_stability: {
      dimensionId: 'input_stability',
      score: inputStabScore !== null ? round6(inputStabScore) : null,
      status: birthProfile.plausibleTimeInterval.known ? 'verified' : 'unbounded',
      reason: birthProfile.plausibleTimeInterval.known
        ? `Bounded birth-time uncertainty interval active (${birthProfile.plausibleTimeInterval.minusMinutes}m to +${birthProfile.plausibleTimeInterval.plusMinutes}m).`
        : 'Birth-time uncertainty is unknown/unbounded; input stability cannot be bounded continuously (QC-L10).',
      issueRefs: [],
    },
    boundary_stability: {
      dimensionId: 'boundary_stability',
      score: boundaryScore,
      status: hasBoundaryUnknown
        ? 'unbounded'
        : boundaryExposedCount > 0
        ? 'contested'
        : 'verified',
      reason: hasBoundaryUnknown
        ? 'Boundary margin unbounded under unknown birth-time uncertainty.'
        : boundaryExposedCount > 0
        ? `${boundaryExposedCount} relevant astronomical/structural boundary(ies) exposed within uncertainty bound.`
        : 'Positive boundary margin verified within declared scope.',
      issueRefs: [],
    },
    methodological_stability: {
      dimensionId: 'methodological_stability',
      score: round6(methScore),
      status: issueNumbers.length > 0 ? 'contested' : 'verified',
      reason:
        issueNumbers.length > 0
          ? `Touches documented methodological convention split(s): Issue #${issueNumbers.join(', #')}.`
          : 'Stable across primary canonical methodology without Issue Register split.',
      issueRefs: issueNumbers,
    },
    dependency_integrity: {
      dimensionId: 'dependency_integrity',
      score: round6(depIntegrityScore),
      status: taintedCount > 0 ? 'provisional' : 'verified',
      reason:
        taintedCount > 0
          ? 'Dependent finding preserves lineage ceiling from upstream prerequisites.'
          : 'Upstream dependency prerequisites clean.',
      issueRefs: issueNumbers,
    },
    source_agreement: {
      dimensionId: 'source_agreement',
      score: round6(sourceAgrScore),
      status:
        computationalDiscrepancyCount > 0 || issueNumbers.length > 0 ? 'contested' : 'verified',
      reason:
        computationalDiscrepancyCount > 0
          ? `${computationalDiscrepancyCount} K07 computational/provider disagreement(s) recorded without averaging.`
          : issueNumbers.length > 0
          ? `Known cross-provider convention variance documented (Issue #${issueNumbers.join(', #')}).`
          : 'Agreement across available internal/provider sources.',
      issueRefs: issueNumbers,
    },
    empirical_support: {
      dimensionId: 'empirical_support',
      score: 0,
      status: 'not_validated',
      reason: 'Q02-R06: Population-level empirical predictive validation remains strictly deferred (not_validated).',
      issueRefs: [],
    },
  };
}

export function evaluateEvidenceLineageDependability(params: {
  k01ToK07Bundle: AnalyticalKernelK01ToK07Bundle;
  q02Output: Q02FullDiagnosticOutput;
  q03Output?: Q03FullDiagnosticOutput | null;
  q04Output?: Q04FullDiagnosticOutput | null;
  q05q06Output?: Q05Q06CombinedPackageResult | null;
  q07Output?: Q07ComparativeAndCompositeOutput | null;
  birthProfile: Q08BirthDataIntegrityProfile;
}): Q08EvidenceLineageDependabilityReport {
  const {
    k01ToK07Bundle,
    q02Output,
    q03Output = null,
    q04Output = null,
    q05q06Output = null,
    q07Output = null,
    birthProfile,
  } = params;

  const repo = k01ToK07Bundle.k01Repository;
  const evidenceMap = new Map<string, CanonicalEvidenceObject>(
    repo.natalEvidence.map((ev) => [ev.evidenceId, ev])
  );

  const rootCache = new Map<string, LineageRootInfo>();
  const inspectEv = (evId: string): LineageRootInfo | null => {
    const cached = rootCache.get(evId);
    if (cached) return cached;
    const ev = evidenceMap.get(evId);
    if (!ev) return null;
    const cls = classifyEvidenceTaint(ev, evidenceMap);
    const info: LineageRootInfo = {
      evidence: ev,
      isTainted: cls.isTainted,
      issueNumbers: cls.issueNumbers,
      taintReasons: cls.reasons,
    };
    rootCache.set(evId, info);
    return info;
  };

  for (const ev of repo.natalEvidence) {
    inspectEv(ev.evidenceId);
  }

  const provisionalRootEvidenceIds = uniqueSorted(
    Array.from(rootCache.values())
      .filter((r) => r.isTainted)
      .map((r) => r.evidence.evidenceId)
  );

  const recordsByFindingId: Record<string, Q08LineageDependabilityRecord> = {};
  const downgradedDependentFindingIds: string[] = [];
  const unaffectedIndependentFindingIds: string[] = [];

  const buildRecord = (spec: {
    findingId: string;
    targetSubject: string;
    indexFamily: Q08LineageDependabilityRecord['indexFamily'];
    evidenceIds: string[];
    q01Dep: Q01DependabilityProfile | null;
    extraPathPrefix?: string[];
  }) => {
    const evIds = uniqueSorted(spec.evidenceIds);
    const taintedIds: string[] = [];
    const cleanIds: string[] = [];
    const issueSet = new Set<number>();
    const paths: Q08LineagePropagationStep[] = [];
    const trustLevels: PropagatedTrustLevel[] = [];

    for (const id of evIds) {
      const info = inspectEv(id);
      if (!info) continue;
      for (const n of info.issueNumbers) issueSet.add(n);
      if (info.isTainted) {
        taintedIds.push(id);
        trustLevels.push(info.evidence.verification.propagatedTrust === 'blocked' ? 'blocked' : 'provisional');
        paths.push({
          rootEvidenceId: id,
          issueOrCaveatCode:
            info.issueNumbers.length > 0
              ? `ISSUE_${info.issueNumbers.join('_')}`
              : info.evidence.observation.code,
          propagationPath: [
            ...(spec.extraPathPrefix ?? []),
            `${info.evidence.subject.id}:${info.evidence.observation.code}`,
            spec.findingId,
          ],
          reason: info.taintReasons[0] ?? 'Provisional upstream evidence.',
          downgradedTo:
            info.evidence.verification.propagatedTrust === 'blocked' ? 'blocked' : 'provisional',
        });
      } else {
        cleanIds.push(id);
        trustLevels.push('usable');
      }
    }

    const ceiling = evIds.length === 0 ? 'provisional' : worstTrust(trustLevels);
    const sevenDimensions = mapQ01DependabilityToQ08({
      q01Dep: spec.q01Dep,
      birthProfile,
      taintedCount: taintedIds.length,
      totalCount: evIds.length,
      issueNumbers: Array.from(issueSet).sort((a, b) => a - b),
      boundaryExposedCount: 0,
      hasBoundaryUnknown: !birthProfile.plausibleTimeInterval.known,
      computationalDiscrepancyCount: 0,
    });

    recordsByFindingId[spec.findingId] = {
      recordId: buildQ01DeterministicRecordId('q08lin', [spec.findingId, ceiling]),
      findingId: spec.findingId,
      targetSubject: spec.targetSubject,
      indexFamily: spec.indexFamily,
      sevenDimensions,
      universalConfidencePercentageBlocked: true,
      lineageTrustCeiling: ceiling,
      sourceEvidenceIds: evIds,
      taintedSourceEvidenceIds: uniqueSorted(taintedIds),
      cleanSourceEvidenceIds: uniqueSorted(cleanIds),
      propagationPaths: paths,
      isolatedFromGlobalContamination: true,
      empiricalStatus: 'not_validated',
    };

    if (ceiling !== 'usable') {
      downgradedDependentFindingIds.push(spec.findingId);
    } else {
      unaffectedIndependentFindingIds.push(spec.findingId);
    }
  };

  // 1. Independent D1 planetary coordinate findings (must NOT be tainted by provisional Shadbala/Cheshta!)
  for (const subj of PLANETARY_STATE_SUBJECTS) {
    const lonEv = pickBestEvidence(
      repo.natalEvidence.filter(
        (e) =>
          e.frame === 'vedic_lahiri' &&
          e.subject.id === subj &&
          (e.observation.code === 'VEDIC_D1_PLANET_LONGITUDE' ||
            e.observation.code === 'VEDIC_D1_ASCENDANT_LONGITUDE')
      )
    );
    const signEv = pickBestEvidence(
      repo.natalEvidence.filter(
        (e) =>
          e.frame === 'vedic_lahiri' &&
          e.subject.id === subj &&
          (e.observation.code === 'VEDIC_D1_SIGN_HOUSE_PLACEMENT' ||
            e.observation.code === 'VEDIC_D1_ASCENDANT_SIGN')
      )
    );
    const ids = [lonEv?.evidenceId, signEv?.evidenceId].filter((x): x is string => Boolean(x));
    buildRecord({
      findingId: `d1_coordinates:${subj}`,
      targetSubject: subj,
      indexFamily: 'D1_COORDINATES',
      evidenceIds: ids,
      q01Dep: null,
      extraPathPrefix: ['D1_LONGITUDE_LINEAGE'],
    });
  }

  // 2. Q02 Classical Planets (PHI) — separated by Shadbala intrinsic capacity vs positional D1/D9
  for (const planet of Q02_CLASSICAL_PLANETS) {
    const prof = q02Output.expandedForensic.planetaryHealthProfiles[planet];
    buildRecord({
      findingId: `phi:${planet}:shadbala_capacity`,
      targetSubject: planet,
      indexFamily: 'PHI',
      evidenceIds: prof.evidenceLineage.evidenceIdsByDimension['PH-D01'] ?? [],
      q01Dep: prof.dependabilityDualView.strict,
      extraPathPrefix: ['PH-D01:shadbala_lineage'],
    });
    buildRecord({
      findingId: `phi:${planet}:positional_integrity`,
      targetSubject: planet,
      indexFamily: 'PHI',
      evidenceIds: prof.evidenceLineage.evidenceIdsByDimension['PH-D02'] ?? [],
      q01Dep: prof.dependabilityDualView.comprehensive,
      extraPathPrefix: ['PH-D02:d1_positional_lineage'],
    });
    buildRecord({
      findingId: `phi:${planet}:divisional_varga`,
      targetSubject: planet,
      indexFamily: 'PHI',
      evidenceIds: prof.evidenceLineage.evidenceIdsByDimension['PH-D05'] ?? [],
      q01Dep: prof.dependabilityDualView.strict,
      extraPathPrefix: ['PH-D05:varga_lineage'],
    });
  }

  // 3. Q02 Nodes (NCI)
  for (const node of Q02_LUNAR_NODES) {
    const nProf = q02Output.expandedForensic.nodalConditionProfiles[node];
    buildRecord({
      findingId: `nci:${node}`,
      targetSubject: node,
      indexFamily: 'NCI',
      evidenceIds: nProf.evidenceAndQ01Audits.sourceEvidenceIds,
      q01Dep: null,
      extraPathPrefix: ['NCI:nodal_lineage'],
    });
  }

  // 4. Q03 Ascendant Health (AHI)
  if (q03Output) {
    const fsp = q03Output.expandedForensic.foundationalStructuralProfile;
    buildRecord({
      findingId: 'ahi:Ascendant:positional',
      targetSubject: 'Ascendant',
      indexFamily: 'AHI',
      evidenceIds: fsp.ascendantPositionalCondition.sourceEvidenceIds,
      q01Dep: fsp.dependabilityAndSensitivity.dependability,
      extraPathPrefix: ['AH-D01:ascendant'],
    });
    buildRecord({
      findingId: 'ahi:Ascendant:lagnesh_condition',
      targetSubject: fsp.lagneshIdentityAndHealthRefs.lagneshPlanet ?? 'Ascendant',
      indexFamily: 'AHI',
      evidenceIds: fsp.lagneshIdentityAndHealthRefs.sourceEvidenceIds,
      q01Dep: fsp.dependabilityAndSensitivity.dependability,
      extraPathPrefix: ['AH-D02:lagnesh'],
    });
    buildRecord({
      findingId: 'ahi:Ascendant:first_house_bhavabala',
      targetSubject: 'H1',
      indexFamily: 'AHI',
      evidenceIds: fsp.firstHouseStructuralCondition.sourceEvidenceIds,
      q01Dep: fsp.dependabilityAndSensitivity.dependability,
      extraPathPrefix: ['AH-D03:first_house_bhavabala'],
    });
  }

  // 5. Q04 Authority (PAI)
  if (q04Output) {
    for (const subj of Q04_ELIGIBLE_PLANETARY_SUBJECTS) {
      const pProf = q04Output.expandedForensic.planetaryAuthorityProfiles[subj];
      buildRecord({
        findingId: `pai:${subj}`,
        targetSubject: subj,
        indexFamily: 'PAI',
        evidenceIds: pProf.evidenceAndMathematicalTraces.sourceEvidenceIds,
        q01Dep: pProf.dependabilityAndSensitivity.dependability,
        extraPathPrefix: ['PAI:authority_lineage'],
      });
    }
  }

  // 6. Q05-Q06 YSI / DSI Configurations
  if (q05q06Output) {
    for (const yp of Object.values(q05q06Output.dimensionsAndComparison.yogaProfiles)) {
      buildRecord({
        findingId: `ysi:${yp.configurationId}`,
        targetSubject: yp.name,
        indexFamily: 'YSI',
        evidenceIds: yp.sourceEvidenceIds,
        q01Dep: yp.dependability,
        extraPathPrefix: ['YSI:yoga_lineage'],
      });
    }
    for (const dp of Object.values(q05q06Output.dimensionsAndComparison.doshaProfiles)) {
      buildRecord({
        findingId: `dsi:${dp.configurationId}`,
        targetSubject: dp.name,
        indexFamily: 'DSI',
        evidenceIds: dp.sourceEvidenceIds,
        q01Dep: dp.dependability,
        extraPathPrefix: ['DSI:dosha_lineage'],
      });
    }
  }

  // 7. Q07 House Profiles (Bhavabala Issue #6 vs SAV/Lordship)
  if (q07Output) {
    for (const h of Q07_HOUSE_NUMBERS) {
      const hp = q07Output.houseProfiles.byHouse[h];
      buildRecord({
        findingId: `house:H${h}:profile`,
        targetSubject: `H${h}`,
        indexFamily: 'HOUSE_PROFILES',
        evidenceIds: hp.sourceEvidenceIds,
        q01Dep: hp.dependability,
        extraPathPrefix: [`Q07:H${h}`],
      });
    }
  }

  const independentD1LongitudesPreservedUsable = PLANETARY_STATE_SUBJECTS.some(
    (s) => recordsByFindingId[`d1_coordinates:${s}`]?.lineageTrustCeiling === 'usable'
  );

  return {
    carryForwardRequirementId: 'Q02-R05',
    recordsByFindingId,
    provisionalRootEvidenceIds,
    downgradedDependentFindingIds: uniqueSorted(downgradedDependentFindingIds),
    unaffectedIndependentFindingIds: uniqueSorted(unaffectedIndependentFindingIds),
    independentD1LongitudesPreservedUsable,
    globalTaintBlocked: true,
    summaryNotes: [
      'Q02-R05 enforced: provisional Shadbala/Cheshta (Issue #3), Sun threshold (Issue #5), and Bhavabala (Issue #6) downgrade only dependent findings along explicit sourceEvidenceIds paths.',
      'Independent D1 coordinates and unrelated planets/dimensions remain unaffected by downstream provisional items (QC-L09).',
    ],
    empiricalStatus: 'not_validated',
  };
}

// ============================================================================
// 4. Stage B — Birth Data Integrity Profile (§20, QC-A16, QC-L10)
// ============================================================================

function resolveRoundingIntervalMinutes(rounding: Q08BirthDataIntegrityMetadata['knownRounding']): number | null {
  switch (rounding) {
    case 'none':
      return 0;
    case 'nearest_5m':
      return 2.5;
    case 'nearest_10m':
      return 5;
    case 'nearest_15m':
      return 7.5;
    case 'nearest_30m':
      return 15;
    case 'hourly':
      return 30;
    default:
      return null;
  }
}

export function buildBirthDataIntegrityProfile(params: {
  instant: CanonicalBirthInstant;
  k01ToK07Bundle: AnalyticalKernelK01ToK07Bundle;
  metadata?: Q08BirthDataIntegrityMetadata | null;
}): Q08BirthDataIntegrityProfile {
  const { instant, k01ToK07Bundle, metadata } = params;
  const birthTimeSource = metadata?.birthTimeSource ?? 'unknown';
  const recordedPrecision = metadata?.recordedPrecision ?? instant.input.birthTimePrecision;
  const knownRounding = metadata?.knownRounding ?? 'unknown';
  const rectificationStatus = metadata?.rectificationStatus ?? 'unknown';

  const hasSecondsComponent =
    instant.input.second !== 0 || /^\d{2}:\d{2}:\d{2}$/.test(instant.input.birthTime.trim());

  const declaredUnc =
    metadata?.userDeclaredUncertaintyMinutes !== undefined
      ? metadata.userDeclaredUncertaintyMinutes
      : instant.input.birthTimeUncertaintyMinutes;

  const diagnosticNotes: string[] = [
    'QC-L10 enforced: seconds in recorded birthTime never imply verified astronomical/hospital accuracy.',
  ];

  let plausibleInterval: Q08BirthDataIntegrityProfile['plausibleTimeInterval'];
  const exploratoryMin =
    typeof metadata?.exploratoryIntervalMinutes === 'number' &&
    Number.isFinite(metadata.exploratoryIntervalMinutes) &&
    metadata.exploratoryIntervalMinutes > 0
      ? metadata.exploratoryIntervalMinutes
      : null;

  if (metadata?.plausibleTimeInterval) {
    const minus = -Math.abs(metadata.plausibleTimeInterval.minusMinutes);
    const plus = Math.abs(metadata.plausibleTimeInterval.plusMinutes);
    plausibleInterval = {
      status: minus === 0 && plus === 0 ? 'verified_exact_zero' : 'bounded_interval',
      known: true,
      minusMinutes: minus,
      plusMinutes: plus,
      basis: metadata.plausibleTimeInterval.basisLabel,
      exploratoryIntervalMinutes: exploratoryMin,
      exploratoryOnly: false,
    };
  } else if (recordedPrecision === 'unknown' || recordedPrecision === 'sunrise_unknown') {
    plausibleInterval = {
      status: 'unknown',
      known: false,
      minusMinutes: null,
      plusMinutes: null,
      basis: `recordedPrecision="${recordedPrecision}" leaves time uncertainty explicitly unknown (never invented universally).`,
      exploratoryIntervalMinutes: exploratoryMin,
      exploratoryOnly: exploratoryMin !== null,
    };
    diagnosticNotes.push(
      'Unknown birth-time precision preserved as unbounded unknown uncertainty (no default ±5m/±15m assumption).'
    );
  } else if (typeof declaredUnc === 'number' && Number.isFinite(declaredUnc) && declaredUnc >= 0) {
    const verifiedZero =
      declaredUnc === 0 &&
      (birthTimeSource === 'birth_certificate' || birthTimeSource === 'hospital_record');
    plausibleInterval = {
      status: verifiedZero ? 'verified_exact_zero' : 'bounded_interval',
      known: true,
      minusMinutes: -Math.abs(declaredUnc),
      plusMinutes: Math.abs(declaredUnc),
      basis:
        declaredUnc === 0
          ? `Declared uncertainty ±0m (source=${birthTimeSource}).`
          : `Declared birth-time uncertainty ±${declaredUnc}m (source=${birthTimeSource}).`,
      exploratoryIntervalMinutes: exploratoryMin,
      exploratoryOnly: false,
    };
  } else {
    const roundingBound = resolveRoundingIntervalMinutes(knownRounding);
    if (roundingBound !== null) {
      plausibleInterval = {
        status: roundingBound === 0 ? 'verified_exact_zero' : 'bounded_interval',
        known: true,
        minusMinutes: -roundingBound,
        plusMinutes: roundingBound,
        basis: `Derived from explicit rounding="${knownRounding}" (±${roundingBound}m).`,
        exploratoryIntervalMinutes: exploratoryMin,
        exploratoryOnly: false,
      };
    } else if (
      recordedPrecision === 'exact' &&
      (birthTimeSource === 'birth_certificate' || birthTimeSource === 'hospital_record')
    ) {
      plausibleInterval = {
        status: 'bounded_interval',
        known: true,
        minusMinutes: -1,
        plusMinutes: 1,
        basis: `Source "${birthTimeSource}" with exact precision and unspecified sub-minute tolerance bounded conservatively to ±1m.`,
        exploratoryIntervalMinutes: exploratoryMin,
        exploratoryOnly: false,
      };
    } else {
      // QC-L10: exact timestamp string with ":00" seconds and no declared uncertainty or verified source stays unknown!
      plausibleInterval = {
        status: 'unknown',
        known: false,
        minusMinutes: null,
        plusMinutes: null,
        basis:
          'Recorded timestamp precision lacks declared uncertainty or verified record source; uncertainty remains unknown (QC-L10).',
        exploratoryIntervalMinutes: exploratoryMin,
        exploratoryOnly: exploratoryMin !== null,
      };
      diagnosticNotes.push(
        'Timestamp includes seconds/exact formatting without declared uncertainty or hospital/certificate verification; kept explicitly unknown.'
      );
    }
  }

  const conv = k01ToK07Bundle?.k01Repository?.sourceChart?.calculationConventions;
  const locationUncertainty = {
    radiusKm: metadata?.locationUncertainty?.radiusKm ?? null,
    status: metadata?.locationUncertainty?.status ?? 'unknown',
    note:
      metadata?.locationUncertainty?.note ??
      'Coordinates preserved directly from CanonicalBirthInstant; no silent city-centroid substitution.',
  };

  return {
    profileId: buildQ01DeterministicRecordId('q08bdip', [
      instant.inputFingerprint,
      recordedPrecision,
      birthTimeSource,
      plausibleInterval.status,
      String(plausibleInterval.minusMinutes),
      String(plausibleInterval.plusMinutes),
    ]),
    recordedBirthDate: instant.input.birthDate,
    recordedBirthTime: instant.input.birthTime,
    originalLocalTime: {
      date: instant.input.birthDate,
      time: instant.input.birthTime,
      hasSecondsComponent,
      secondsValue: instant.input.second,
      secondsDoNotImplyVerifiedAccuracy: true,
    },
    canonicalUtcInstant: {
      iso: instant.utc.iso,
      timestampMs: instant.utc.timestampMs,
      julianDayUt: instant.utc.julianDayUt,
      lmstDeg: instant.astronomy.localMeanSiderealTimeDeg,
      inputFingerprint: instant.inputFingerprint,
    },
    timezoneAndOffsetProvenance: {
      ianaTimezone: instant.timezone.ianaTimezone,
      resolutionMethod: instant.timezone.resolutionMethod,
      historicalUtcOffsetHours: instant.timezone.historicalUtcOffsetHours,
      isDst: instant.timezone.isDst,
      dstTransitionNote: instant.timezone.dstTransitionNote,
    },
    locationAndCoordinateProvenance: {
      latitude: instant.input.latitude,
      longitude: instant.input.longitude,
      city: instant.input.city,
      state: instant.input.state,
      country: instant.input.country,
    },
    birthTimeSource,
    recordedPrecision,
    knownRounding,
    userDeclaredUncertainty: {
      minutes: typeof declaredUnc === 'number' && Number.isFinite(declaredUnc) ? declaredUnc : null,
      status:
        typeof declaredUnc === 'number' && Number.isFinite(declaredUnc)
          ? 'declared'
          : birthTimeSource === 'unknown'
          ? 'unknown'
          : 'not_declared',
    },
    rectificationStatus,
    plausibleTimeInterval: plausibleInterval,
    locationUncertainty,
    applicableConventions: {
      ayanamsa: metadata?.applicableConventions?.ayanamsa ?? conv?.ayanamsa.vedic ?? 'lahiri',
      nodeConvention:
        metadata?.applicableConventions?.nodeConvention ?? instant.input.nodeConvention,
      houseSystem:
        metadata?.applicableConventions?.houseSystem ?? conv?.houseSystems.parashari ?? 'whole_sign',
      calendarConvention:
        metadata?.applicableConventions?.calendarConvention ?? 'gregorian_ut_meeus',
    },
    unknownUncertaintyPreserved: !plausibleInterval.known,
    diagnosticNotes,
  };
}

// ============================================================================
// 5. Stage C — Offline Plausible Scenario Generation (§21, QC-A17, QC-L16)
// ============================================================================

const DEFAULT_METHODOLOGICAL_ALTERNATIVES: readonly Q08MethodologicalAlternativeId[] = [
  'house_system_sripati_bhava',
  'house_system_kp_placidus',
  'house_system_astroway_placidus_midpoint',
  'node_true_vs_mean',
  'sun_min_5_0_vs_6_5_rupas',
  'luminary_cheshta_ayana_vs_zero',
];

export function generateOfflinePlausibleScenarios(params: {
  baseInstant: CanonicalBirthInstant;
  k01ToK07Bundle: AnalyticalKernelK01ToK07Bundle;
  birthProfile: Q08BirthDataIntegrityProfile;
  scenarioInput?: Q08ScenarioGenerationInput | null;
}): Q08ScenarioGenerationResult {
  const { baseInstant, k01ToK07Bundle, birthProfile, scenarioInput } = params;
  const repo = k01ToK07Bundle.k01Repository;
  const d1Map = extractD1SubjectLongitudeMap(repo);
  const baseRef = computeIndependentAstronomicalReference(baseInstant);

  const budgetMax = Math.max(1, scenarioInput?.budget?.maxScenarios ?? 16);
  const allowSpeedProbe = scenarioInput?.budget?.allowSpeedExtrapolatedDiagnosticProbe === true;
  const includeExploratory = scenarioInput?.budget?.includeExploratoryOnUnknownTime === true;

  const basePlanetLons: Partial<Record<PlanetaryStateSubjectName, number | null>> = {};
  for (const s of PLANETARY_STATE_SUBJECTS) {
    basePlanetLons[s] = d1Map[s].lon;
  }

  const baselineScenario: Q08ScenarioRecord = {
    scenarioId: 'baseline_canonical',
    label: 'Canonical Baseline Natal Instant',
    kind: 'baseline',
    recalculationMode: 'baseline_canonical',
    timeDeltaMinutes: 0,
    methodologyAlternativeId: null,
    exploratoryOnly: false,
    astronomicalCapabilityGapDisclosed: true,
    capabilityGapCode: 'full_offline_planetary_ephemeris_unavailable',
    snapshot: {
      utcIso: baseInstant.utc.iso,
      julianDayUt: baseInstant.utc.julianDayUt,
      lahiriAscendantDeg: d1Map.Ascendant.lon ?? round6(baseRef.lahiriAscendantDeg),
      lahiriAscendantSign:
        d1Map.Ascendant.sign ?? SIGNS[Math.floor(normalizeDeg(baseRef.lahiriAscendantDeg) / 30) % 12],
      lahiriMcDeg: round6(baseRef.lahiriMcDeg),
      kpAscendantDeg: round6(baseRef.kpAscendantDeg),
      kpPlacidusCuspsDeg: baseRef.kpPlacidusCuspsDeg.map(round6),
      sripatiBhavaMadhyasDeg: baseRef.sripatiLahiriBhavaMadhyasDeg.map(round6),
      lahiriSunLonDeg: d1Map.Sun.lon ?? round6(baseRef.lahiriSunLonDeg),
      lahiriMoonLonDeg: d1Map.Moon.lon ?? round6(baseRef.lahiriMoonLonDeg),
      planetLongitudesDeg: basePlanetLons,
      recalculatedBodies: [],
      unrecalculatedHeldAtBaselineBodies: [],
      independentRef: baseRef,
    },
    notes: ['Immutable canonical natal baseline.'],
  };

  // Assemble candidate scenarios cleanly without duplicates
  const pending: Q08ScenarioRecord[] = [];
  const timeOffsetsSet = new Set<number>();

  if (scenarioInput?.explicitTimeOffsetsMinutes) {
    for (const d of scenarioInput.explicitTimeOffsetsMinutes) {
      if (typeof d === 'number' && Number.isFinite(d) && d !== 0) {
        timeOffsetsSet.add(round6(d));
      }
    }
  } else if (birthProfile.plausibleTimeInterval.known) {
    const minus = birthProfile.plausibleTimeInterval.minusMinutes ?? 0;
    const plus = birthProfile.plausibleTimeInterval.plusMinutes ?? 0;
    if (minus !== 0) timeOffsetsSet.add(round6(minus));
    if (plus !== 0) timeOffsetsSet.add(round6(plus));
  } else if (
    includeExploratory &&
    birthProfile.plausibleTimeInterval.exploratoryIntervalMinutes !== null
  ) {
    const exp = birthProfile.plausibleTimeInterval.exploratoryIntervalMinutes;
    timeOffsetsSet.add(-exp);
    timeOffsetsSet.add(exp);
  }

  for (const deltaMin of Array.from(timeOffsetsSet).sort((a, b) => a - b)) {
    const isExploratory =
      !birthProfile.plausibleTimeInterval.known &&
      (!scenarioInput?.explicitTimeOffsetsMinutes ||
        scenarioInput.explicitTimeOffsetsMinutes.length === 0);

    const shiftedInstant = resolveShiftedInstantClean(baseInstant, deltaMin);
    const shiftedRef = computeIndependentAstronomicalReference(shiftedInstant);

    const ascDelta = shiftedRef.lahiriAscendantDeg - baseRef.lahiriAscendantDeg;
    const sunDelta = shiftedRef.lahiriSunLonDeg - baseRef.lahiriSunLonDeg;
    const moonDelta = shiftedRef.lahiriMoonLonDeg - baseRef.lahiriMoonLonDeg;

    const shiftedAscLon =
      d1Map.Ascendant.lon !== null
        ? round6(normalizeDeg360(d1Map.Ascendant.lon + ascDelta))
        : round6(shiftedRef.lahiriAscendantDeg);
    const shiftedSunLon =
      d1Map.Sun.lon !== null
        ? round6(normalizeDeg360(d1Map.Sun.lon + sunDelta))
        : round6(shiftedRef.lahiriSunLonDeg);
    const shiftedMoonLon =
      d1Map.Moon.lon !== null
        ? round6(normalizeDeg360(d1Map.Moon.lon + moonDelta))
        : round6(shiftedRef.lahiriMoonLonDeg);

    const planetLons: Partial<Record<PlanetaryStateSubjectName, number | null>> = {
      Ascendant: shiftedAscLon,
      Sun: shiftedSunLon,
      Moon: shiftedMoonLon,
    };
    const recalculatedBodies = [
      'Ascendant',
      'MC',
      'Placidus_Cusps',
      'Sripati_Cusps',
      'Sun_Meeus',
      'Moon_Meeus',
    ];
    const heldBodies: string[] = [];

    for (const p of ['Mars', 'Mercury', 'Jupiter', 'Venus', 'Saturn', 'Rahu', 'Ketu'] as const) {
      const bLon = d1Map[p].lon;
      if (allowSpeedProbe && bLon !== null) {
        const spd = d1Map[p].speedDegPerDay ?? MEAN_DAILY_SPEED_FOR_PROBE[p];
        planetLons[p] = round6(normalizeDeg360(bLon + (deltaMin / 1440) * spd));
        recalculatedBodies.push(`${p}_speed_probe`);
      } else {
        // QC-L16: never fabricate planetary longitudes when full offline ephemeris is unavailable!
        planetLons[p] = null;
        heldBodies.push(p);
      }
    }

    // Build shifted Sripati Bhava Chalit using computeLocalSripatiBhavaChalit
    const shiftedVedicLike: VedicLahiriFrame = {
      ayanamshaLabel: 'Lahiri',
      houseSystem: 'sripati',
      nodeType: baseInstant.input.nodeConvention,
      timezoneUsed: baseInstant.timezone.ianaTimezone ?? 'UTC',
      ascendant: {
        sign: SIGNS[Math.floor(shiftedAscLon / 30) % 12],
        degree: shiftedAscLon,
      },
      planets: Q02_CLASSICAL_PLANETS.concat(['Rahu', 'Ketu'] as unknown as Q02ClassicalPlanet[]).map(
        (p) => {
          const pLon =
            p === 'Sun'
              ? shiftedSunLon
              : p === 'Moon'
              ? shiftedMoonLon
              : planetLons[p] ?? d1Map[p].lon ?? 0;
          return {
            name: p,
            absolute_degree: pLon,
            degree: pLon,
            sign: SIGNS[Math.floor(normalizeDeg(pLon) / 30) % 12],
          };
        }
      ),
      houses: [],
      sadeSati: null,
      vargas: null,
      ashtakavarga: null,
      yogas: null,
      panchang: null,
      vimshottariDasha: null,
      providerMetadata: null,
    };
    const localSripati = computeLocalSripatiBhavaChalit(shiftedVedicLike, shiftedRef);

    pending.push({
      scenarioId: `time_${deltaMin >= 0 ? 'plus' : 'minus'}_${Math.abs(deltaMin)}m`,
      label: `${isExploratory ? '[Exploratory] ' : ''}Birth Time ${deltaMin >= 0 ? '+' : ''}${deltaMin}m`,
      kind: isExploratory ? 'exploratory_time_probe' : 'birth_time_offset_recalculated',
      recalculationMode: allowSpeedProbe
        ? 'speed_extrapolated_diagnostic_probe'
        : 'independent_angles_and_luminaries_only',
      timeDeltaMinutes: deltaMin,
      methodologyAlternativeId: null,
      exploratoryOnly: isExploratory,
      astronomicalCapabilityGapDisclosed: true,
      capabilityGapCode: 'full_offline_planetary_ephemeris_unavailable',
      snapshot: {
        utcIso: shiftedInstant.utc.iso,
        julianDayUt: shiftedInstant.utc.julianDayUt,
        lahiriAscendantDeg: shiftedAscLon,
        lahiriAscendantSign: SIGNS[Math.floor(shiftedAscLon / 30) % 12],
        lahiriMcDeg: round6(shiftedRef.lahiriMcDeg),
        kpAscendantDeg: round6(shiftedRef.kpAscendantDeg),
        kpPlacidusCuspsDeg: shiftedRef.kpPlacidusCuspsDeg.map(round6),
        sripatiBhavaMadhyasDeg: localSripati
          ? localSripati.houses.map((h) => Number(h.degree_cusp))
          : shiftedRef.sripatiLahiriBhavaMadhyasDeg.map(round6),
        lahiriSunLonDeg: shiftedSunLon,
        lahiriMoonLonDeg: shiftedMoonLon,
        planetLongitudesDeg: planetLons,
        recalculatedBodies,
        unrecalculatedHeldAtBaselineBodies: heldBodies,
        independentRef: shiftedRef,
      },
      notes: [
        isExploratory
          ? `Exploratory interval ±${Math.abs(deltaMin)}m under unknown birth-time precision (QC-L10).`
          : `Recalculated Ascendant/MC/Placidus/Sripati/Sun/Moon via resolveCanonicalBirthInstant + computeIndependentAstronomicalReference.`,
        allowSpeedProbe
          ? 'Diagnostic speed-extrapolation probe applied to Tara Grahas & Nodes (not full Swiss Ephemeris).'
          : 'full_offline_planetary_ephemeris_unavailable: Mars..Ketu not fabricated for arbitrary offset.',
      ],
    });
  }

  // (b) Optional caller-provided compiled scenario fixtures
  for (const fix of scenarioInput?.compiledScenarioFixtures ?? []) {
    const vedic = fix.compiledResult.layerBMaster.frames.vedicLahiri.data;
    const fInst = fix.compiledResult.canonicalBirthInstant;
    const fRef = computeIndependentAstronomicalReference(fInst);
    const pLons: Partial<Record<PlanetaryStateSubjectName, number | null>> = {};
    const fAscLon = Number(vedic?.ascendant?.degree ?? vedic?.ascendant?.absolute_degree ?? fRef.lahiriAscendantDeg);
    pLons.Ascendant = Number.isFinite(fAscLon) ? round6(normalizeDeg360(fAscLon)) : null;
    for (const p of vedic?.planets ?? []) {
      const pName = String(p.name ?? p.planet ?? '') as PlanetaryStateSubjectName;
      const pVal = Number(p.absolute_degree ?? p.degree ?? p.longitude ?? NaN);
      if (PLANETARY_STATE_SUBJECTS.includes(pName) && Number.isFinite(pVal)) {
        pLons[pName] = round6(normalizeDeg360(pVal));
      }
    }
    pending.push({
      scenarioId: fix.scenarioId,
      label: fix.label,
      kind: 'compiled_fixture',
      recalculationMode: 'full_compiled_fixture',
      timeDeltaMinutes: fix.timeDeltaMinutes ?? null,
      methodologyAlternativeId: fix.methodologyId ?? null,
      exploratoryOnly: fix.exploratoryOnly === true,
      astronomicalCapabilityGapDisclosed: false,
      capabilityGapCode: null,
      snapshot: {
        utcIso: fInst.utc.iso,
        julianDayUt: fInst.utc.julianDayUt,
        lahiriAscendantDeg: pLons.Ascendant ?? round6(fRef.lahiriAscendantDeg),
        lahiriAscendantSign:
          pLons.Ascendant !== null && pLons.Ascendant !== undefined
            ? SIGNS[Math.floor(pLons.Ascendant / 30) % 12]
            : null,
        lahiriMcDeg: round6(fRef.lahiriMcDeg),
        kpAscendantDeg: round6(fRef.kpAscendantDeg),
        kpPlacidusCuspsDeg: fRef.kpPlacidusCuspsDeg.map(round6),
        sripatiBhavaMadhyasDeg: fRef.sripatiLahiriBhavaMadhyasDeg.map(round6),
        lahiriSunLonDeg: pLons.Sun ?? round6(fRef.lahiriSunLonDeg),
        lahiriMoonLonDeg: pLons.Moon ?? round6(fRef.lahiriMoonLonDeg),
        planetLongitudesDeg: pLons,
        recalculatedBodies: PLANETARY_STATE_SUBJECTS.filter((s) => pLons[s] !== null && pLons[s] !== undefined),
        unrecalculatedHeldAtBaselineBodies: [],
        independentRef: fRef,
      },
      notes: ['Pre-compiled CompiledV2FoundationalChartResult scenario fixture evaluated offline.'],
    });
  }

  // (c) Registered methodological alternatives
  const methIds =
    scenarioInput?.methodologicalAlternatives && scenarioInput.methodologicalAlternatives.length > 0
      ? scenarioInput.methodologicalAlternatives
      : DEFAULT_METHODOLOGICAL_ALTERNATIVES;

  for (const mId of methIds) {
    pending.push({
      scenarioId: `meth_${mId}`,
      label: `Methodological Variant: ${mId}`,
      kind: 'methodological_alternative',
      recalculationMode: 'methodological_reinterpretation',
      timeDeltaMinutes: 0,
      methodologyAlternativeId: mId,
      exploratoryOnly: false,
      astronomicalCapabilityGapDisclosed: false,
      capabilityGapCode: null,
      snapshot: {
        ...baselineScenario.snapshot,
        recalculatedBodies: [],
        unrecalculatedHeldAtBaselineBodies: [],
      },
      notes: [`Evaluates ${mId} without altering baseline astronomical coordinates.`],
    });
  }

  const maxNonBase = Math.max(0, budgetMax - 1);
  const executedNonBase = pending.slice(0, maxNonBase);
  const truncatedCount = Math.max(0, pending.length - executedNonBase.length);

  return {
    scenarios: [baselineScenario, ...executedNonBase],
    budgetApplied: {
      maxScenarios: budgetMax,
      scenariosRequested: 1 + pending.length,
      scenariosExecuted: 1 + executedNonBase.length,
      scenariosTruncated: truncatedCount,
      budgetExhausted: truncatedCount > 0,
    },
    capabilityDisclosure: {
      fullOfflinePlanetaryEphemerisAvailable: false,
      capabilityGapCode: 'full_offline_planetary_ephemeris_unavailable',
      recalculatedOfflineBodies: [
        'Ascendant',
        'MC',
        'Placidus_Cusps',
        'Sripati_Cusps',
        'Sun_Meeus',
        'Moon_Meeus',
      ],
      unrecalculatedBodiesWithoutFixture: [
        'Mars',
        'Mercury',
        'Jupiter',
        'Venus',
        'Saturn',
        'Rahu',
        'Ketu',
      ],
      liveApiCalled: false,
      llmCalled: false,
      dbWritten: false,
      fabricatedPlanetaryLongitudes: false,
      statement:
        'Offline scenario recalculation uses resolveCanonicalBirthInstant + computeIndependentAstronomicalReference for Ascendant, MC, Placidus cusps, Sripati Bhava Chalit cusps, and Meeus Sun/Moon; Mars..Ketu remain unrecalculated unless caller supplies compiled scenario fixtures (QC-L16).',
    },
    originalNatalInputsMutated: false,
  };
}

// ============================================================================
// 6. Stage D — Boundary Sensitivity Map (§22, QC-A18)
// ============================================================================

export function buildBoundarySensitivityMap(params: {
  k01ToK07Bundle: AnalyticalKernelK01ToK07Bundle;
  q02Output: Q02FullDiagnosticOutput;
  q05q06Output?: Q05Q06CombinedPackageResult | null;
  birthProfile: Q08BirthDataIntegrityProfile;
  scenarios: readonly Q08ScenarioRecord[];
}): Q08BoundarySensitivityMap {
  const { k01ToK07Bundle, q02Output, q05q06Output = null, birthProfile, scenarios } = params;
  const repo = k01ToK07Bundle.k01Repository;
  const d1Map = extractD1SubjectLongitudeMap(repo);

  // Derive compatible angular bounds ONLY from genuinely recalculated offset scenarios or explicit convention deltas
  const nonExpTimeScenarios = scenarios.filter(
    (s) => s.kind === 'birth_time_offset_recalculated' || s.kind === 'compiled_fixture'
  );
  const baselineScen = scenarios.find((s) => s.kind === 'baseline') ?? scenarios[0];

  const deriveRecalculatedAngularBound = (
    subj: PlanetaryStateSubjectName
  ): { boundDeg: number | null; source: Q08BoundarySensitivityEntry['uncertaintyBoundSource'] } => {
    if (!birthProfile.plausibleTimeInterval.known) {
      if ((subj === 'Rahu' || subj === 'Ketu') && scenarios.some((s) => s.methodologyAlternativeId === 'node_true_vs_mean')) {
        return { boundDeg: null, source: 'unavailable_unknown_time' };
      }
      return { boundDeg: null, source: 'unavailable_unknown_time' };
    }

    if (subj === 'Ascendant') {
      const baseAsc = baselineScen?.snapshot.lahiriAscendantDeg;
      if (baseAsc === null || baseAsc === undefined) return { boundDeg: null, source: 'unavailable_unknown_time' };
      let maxArc = 0;
      for (const s of nonExpTimeScenarios) {
        const val = s.snapshot.lahiriAscendantDeg;
        if (val !== null && val !== undefined) {
          maxArc = Math.max(maxArc, circularDistanceDeg(baseAsc, val));
        }
      }
      return {
        boundDeg: nonExpTimeScenarios.length > 0 ? round6(maxArc) : 0,
        source: 'recalculated_time_interval_arc',
      };
    }

    if (subj === 'Sun' || subj === 'Moon') {
      const baseVal =
        subj === 'Sun'
          ? baselineScen?.snapshot.lahiriSunLonDeg
          : baselineScen?.snapshot.lahiriMoonLonDeg;
      if (baseVal === null || baseVal === undefined) return { boundDeg: null, source: 'unavailable_unknown_time' };
      let maxArc = 0;
      for (const s of nonExpTimeScenarios) {
        const val = subj === 'Sun' ? s.snapshot.lahiriSunLonDeg : s.snapshot.lahiriMoonLonDeg;
        if (val !== null && val !== undefined) {
          maxArc = Math.max(maxArc, circularDistanceDeg(baseVal, val));
        }
      }
      return {
        boundDeg: nonExpTimeScenarios.length > 0 ? round6(maxArc) : 0,
        source: 'recalculated_time_interval_arc',
      };
    }

    // Check if compiled fixtures provided Mars..Ketu recalculated positions
    const compiledWithSubj = nonExpTimeScenarios.filter(
      (s) =>
        s.recalculationMode === 'full_compiled_fixture' &&
        typeof s.snapshot.planetLongitudesDeg[subj] === 'number'
    );
    const baseLon = d1Map[subj].lon;
    if (compiledWithSubj.length > 0 && baseLon !== null) {
      let maxArc = 0;
      for (const s of compiledWithSubj) {
        maxArc = Math.max(maxArc, circularDistanceDeg(baseLon, s.snapshot.planetLongitudesDeg[subj]!));
      }
      return { boundDeg: round6(maxArc), source: 'recalculated_time_interval_arc' };
    }

    // If declared uncertainty is literally verified 0m, angular time error is 0
    if (
      birthProfile.plausibleTimeInterval.minusMinutes === 0 &&
      birthProfile.plausibleTimeInterval.plusMinutes === 0
    ) {
      return { boundDeg: 0, source: 'explicit_angular_bound' };
    }

    return { boundDeg: null, source: 'unrecalculated_offline_ephemeris' };
  };

  const entries: Q08BoundarySensitivityEntry[] = [];

  const pushEntry = (spec: {
    subject: PlanetaryStateSubjectName | string;
    entityId: string;
    boundaryDomain: Q08BoundaryDomain;
    currentValue: string | number | null;
    currentLongitudeDeg: number | null;
    nearestBoundaryDeg: number | null;
    boundaryLabel: string;
    circularDistanceDeg: number | null;
    boundInfo: { boundDeg: number | null; source: Q08BoundarySensitivityEntry['uncertaintyBoundSource'] };
    sourceEvidenceIds: string[];
    notes?: string[];
  }) => {
    const { circularDistanceDeg: dist, boundInfo } = spec;
    let margin: number | null = null;
    let classification: Q08BoundaryMarginClassification = 'unbounded_unknown_uncertainty';
    if (dist !== null && boundInfo.boundDeg !== null) {
      margin = round6(dist - boundInfo.boundDeg);
      classification = margin > 0 ? 'positive_margin_within_scope' : 'boundary_exposed';
    }
    entries.push({
      entryId: buildQ01DeterministicRecordId('q08bnd', [
        spec.subject,
        spec.boundaryDomain,
        spec.boundaryLabel,
      ]),
      subject: spec.subject,
      entityId: spec.entityId,
      boundaryDomain: spec.boundaryDomain,
      currentValue: spec.currentValue,
      currentLongitudeDeg: spec.currentLongitudeDeg,
      nearestBoundaryDeg: spec.nearestBoundaryDeg,
      boundaryLabel: spec.boundaryLabel,
      circularDistanceDeg: dist,
      uncertaintyBoundDeg: boundInfo.boundDeg,
      uncertaintyBoundSource: boundInfo.source,
      boundaryMarginDeg: margin,
      classification,
      universalTimeToDegFactorBlocked: true,
      sourceEvidenceIds: uniqueSorted(spec.sourceEvidenceIds),
      notes: spec.notes ?? [],
    });
  };

  // Helper to get KP sub-lord boundaries within Nakshatra (in degrees from 0..360)
  const VIMS_ORDER = [
    { lord: 'Ketu', years: 7 },
    { lord: 'Venus', years: 20 },
    { lord: 'Sun', years: 6 },
    { lord: 'Moon', years: 10 },
    { lord: 'Mars', years: 7 },
    { lord: 'Rahu', years: 18 },
    { lord: 'Jupiter', years: 16 },
    { lord: 'Saturn', years: 19 },
    { lord: 'Mercury', years: 17 },
  ] as const;

  const findNearestSubBoundary = (lonDeg: number): { distDeg: number; boundaryDeg: number } => {
    const lon = normalizeDeg(lonDeg);
    const nakIdx = Math.floor(lon / NAKSHATRA_SPAN_DEG) % 27;
    const nakStart = nakIdx * NAKSHATRA_SPAN_DEG;
    const offset = lon - nakStart;
    const startLordIdx = nakIdx % 9;
    let acc = 0;
    let subStart = 0;
    let subEnd = NAKSHATRA_SPAN_DEG;
    for (let i = 0; i < 9; i++) {
      const entry = VIMS_ORDER[(startLordIdx + i) % 9];
      const span = (entry.years / 120) * NAKSHATRA_SPAN_DEG;
      if (offset <= acc + span + 1e-9 || i === 8) {
        subStart = acc;
        subEnd = Math.min(NAKSHATRA_SPAN_DEG, acc + span);
        break;
      }
      acc += span;
    }
    const dStart = Math.abs(offset - subStart);
    const dEnd = Math.abs(subEnd - offset);
    if (dStart <= dEnd) {
      return { distDeg: round6(dStart), boundaryDeg: round6(normalizeDeg(nakStart + subStart)) };
    }
    return { distDeg: round6(dEnd), boundaryDeg: round6(normalizeDeg(nakStart + subEnd)) };
  };

  // 1. All 10 subjects (Ascendant + Sun..Ketu): D1 sign, Nakshatra, Pada, D9, D10, KP Star & Sub
  const ascLon = d1Map.Ascendant.lon;
  const ascBound = deriveRecalculatedAngularBound('Ascendant');
  const sripatiRef = baselineScen?.snapshot.independentRef;

  for (const subj of PLANETARY_STATE_SUBJECTS) {
    const info = d1Map[subj];
    const lon = info.lon;
    const entityId = subj === 'Ascendant' ? 'ascendant:Ascendant' : `planet:${subj}`;
    const evIds = info.evidenceId ? [info.evidenceId] : [];
    const bound = deriveRecalculatedAngularBound(subj);

    if (lon === null) {
      pushEntry({
        subject: subj,
        entityId,
        boundaryDomain: 'd1_sign',
        currentValue: info.sign,
        currentLongitudeDeg: null,
        nearestBoundaryDeg: null,
        boundaryLabel: 'D1 sign degree unavailable',
        circularDistanceDeg: null,
        boundInfo: { boundDeg: null, source: 'unavailable_unknown_time' },
        sourceEvidenceIds: evIds,
      });
      continue;
    }

    const nLon = normalizeDeg(lon);
    const signIdx = Math.floor(nLon / 30) % 12;
    const degInSign = nLon % 30;
    const prevSignDeg = signIdx * 30;
    const nextSignDeg = ((signIdx + 1) % 12) * 30;
    const distPrev = degInSign;
    const distNext = 30 - degInSign;
    const nearSignDist = round6(Math.min(distPrev, distNext));
    const nearSignCusp = distPrev <= distNext ? prevSignDeg : nextSignDeg;

    pushEntry({
      subject: subj,
      entityId,
      boundaryDomain: 'd1_sign',
      currentValue: SIGNS[signIdx],
      currentLongitudeDeg: round6(nLon),
      nearestBoundaryDeg: round6(nearSignCusp),
      boundaryLabel: `${SIGNS[signIdx]} cusp (${round6(nearSignCusp)}°)`,
      circularDistanceDeg: nearSignDist,
      boundInfo: bound,
      sourceEvidenceIds: evIds,
    });

    // Gandanta junction distance (0°, 120°, 240°)
    let nearestGandanta = 0;
    let minGandantaDist = 360;
    for (const g of GANDANTA_JUNCTIONS_DEG) {
      const d = circularDistanceDeg(nLon, g);
      if (d < minGandantaDist) {
        minGandantaDist = d;
        nearestGandanta = g;
      }
    }
    pushEntry({
      subject: subj,
      entityId,
      boundaryDomain: 'gandanta_junction',
      currentValue: round6(nLon),
      currentLongitudeDeg: round6(nLon),
      nearestBoundaryDeg: nearestGandanta,
      boundaryLabel: `Water-Fire Gandanta ${nearestGandanta}°`,
      circularDistanceDeg: round6(minGandantaDist),
      boundInfo: bound,
      sourceEvidenceIds: evIds,
    });

    // Nakshatra & KP Star Lord share the 13°20' span
    const nakInfo = getNakshatraAndSubs(nLon);
    const nakIdx = nakInfo.nakshatraIndex;
    const nakStart = nakIdx * NAKSHATRA_SPAN_DEG;
    const nakEnd = ((nakIdx + 1) % 27) * NAKSHATRA_SPAN_DEG;
    const dNakStart = circularDistanceDeg(nLon, nakStart);
    const dNakEnd = circularDistanceDeg(nLon, nakEnd);
    const nearNakDist = round6(Math.min(dNakStart, dNakEnd));
    const nearNakCusp = round6(dNakStart <= dNakEnd ? nakStart : nakEnd);

    pushEntry({
      subject: subj,
      entityId,
      boundaryDomain: 'nakshatra',
      currentValue: nakInfo.nakshatra,
      currentLongitudeDeg: round6(nLon),
      nearestBoundaryDeg: nearNakCusp,
      boundaryLabel: `${nakInfo.nakshatra} boundary`,
      circularDistanceDeg: nearNakDist,
      boundInfo: bound,
      sourceEvidenceIds: evIds,
    });

    pushEntry({
      subject: subj,
      entityId,
      boundaryDomain: 'kp_star_lord',
      currentValue: nakInfo.nakshatraLord,
      currentLongitudeDeg: round6(nLon),
      nearestBoundaryDeg: nearNakCusp,
      boundaryLabel: `KP Star Lord (${nakInfo.nakshatraLord}) boundary`,
      circularDistanceDeg: nearNakDist,
      boundInfo: bound,
      sourceEvidenceIds: evIds,
    });

    // Pada (3°20')
    const padaGlobalIdx = Math.floor(nLon / PADA_SPAN_DEG) % 108;
    const pStart = padaGlobalIdx * PADA_SPAN_DEG;
    const pEnd = ((padaGlobalIdx + 1) % 108) * PADA_SPAN_DEG;
    const dPStart = circularDistanceDeg(nLon, pStart);
    const dPEnd = circularDistanceDeg(nLon, pEnd);
    pushEntry({
      subject: subj,
      entityId,
      boundaryDomain: 'pada',
      currentValue: `Pada ${nakInfo.pada}`,
      currentLongitudeDeg: round6(nLon),
      nearestBoundaryDeg: round6(dPStart <= dPEnd ? pStart : pEnd),
      boundaryLabel: `Pada ${nakInfo.pada} boundary`,
      circularDistanceDeg: round6(Math.min(dPStart, dPEnd)),
      boundInfo: bound,
      sourceEvidenceIds: evIds,
    });

    // D9 Navamsa (3°20' exact boundary)
    const d9SignIdx = getVargaSignIndex(nLon, 9);
    pushEntry({
      subject: subj,
      entityId,
      boundaryDomain: 'varga_d9',
      currentValue: SIGNS[d9SignIdx],
      currentLongitudeDeg: round6(nLon),
      nearestBoundaryDeg: round6(dPStart <= dPEnd ? pStart : pEnd),
      boundaryLabel: `D9 Navamsa (${SIGNS[d9SignIdx]}) boundary`,
      circularDistanceDeg: round6(Math.min(dPStart, dPEnd)),
      boundInfo: bound,
      sourceEvidenceIds: evIds,
    });

    // D10 Dasamsa (3°00' boundary)
    const d10Span = 3;
    const d10Part = Math.floor(degInSign / d10Span);
    const d10Start = signIdx * 30 + d10Part * d10Span;
    const d10End = signIdx * 30 + (d10Part + 1) * d10Span;
    const d10Dist = round6(Math.min(nLon - d10Start, d10End - nLon));
    const d10SignIdx = getVargaSignIndex(nLon, 10);
    pushEntry({
      subject: subj,
      entityId,
      boundaryDomain: 'varga_d10',
      currentValue: SIGNS[d10SignIdx],
      currentLongitudeDeg: round6(nLon),
      nearestBoundaryDeg: round6(nLon - d10Start <= d10End - nLon ? d10Start : normalizeDeg(d10End)),
      boundaryLabel: `D10 Dasamsa (${SIGNS[d10SignIdx]}) boundary`,
      circularDistanceDeg: d10Dist,
      boundInfo: bound,
      sourceEvidenceIds: evIds,
    });

    // KP Sub-Lord boundary
    const subBnd = findNearestSubBoundary(nLon);
    pushEntry({
      subject: subj,
      entityId,
      boundaryDomain: 'kp_sub_lord',
      currentValue: nakInfo.subLord,
      currentLongitudeDeg: round6(nLon),
      nearestBoundaryDeg: subBnd.boundaryDeg,
      boundaryLabel: `KP Sub-Lord (${nakInfo.subLord}) boundary`,
      circularDistanceDeg: subBnd.distDeg,
      boundInfo: bound,
      sourceEvidenceIds: evIds,
    });

    // Whole-sign House & Sripati/KP house cusp sensitivity for planets
    if (subj !== 'Ascendant' && ascLon !== null) {
      const ascSignIdx = Math.floor(normalizeDeg(ascLon) / 30) % 12;
      const wsHouse = ((signIdx - ascSignIdx + 12) % 12) + 1;
      // Whole-sign house changes either if planet crosses its sign cusp OR Ascendant crosses its sign cusp
      const ascDegInSign = normalizeDeg(ascLon) % 30;
      const ascNearCusp = round6(Math.min(ascDegInSign, 30 - ascDegInSign));
      const combinedBound =
        bound.boundDeg !== null && ascBound.boundDeg !== null
          ? { boundDeg: round6(bound.boundDeg + ascBound.boundDeg), source: bound.source }
          : bound.boundDeg === null
          ? bound
          : ascBound;
      const minHouseCuspDist = round6(Math.min(nearSignDist, ascNearCusp));
      pushEntry({
        subject: subj,
        entityId,
        boundaryDomain: 'd1_whole_sign_house',
        currentValue: `H${wsHouse}`,
        currentLongitudeDeg: round6(nLon),
        nearestBoundaryDeg: nearSignDist <= ascNearCusp ? round6(nearSignCusp) : round6(Math.floor(ascLon / 30) * 30),
        boundaryLabel: `Whole-Sign H${wsHouse} cusp (planet vs Ascendant sign boundary)`,
        circularDistanceDeg: minHouseCuspDist,
        boundInfo: combinedBound,
        sourceEvidenceIds: evIds,
      });

      if (sripatiRef && sripatiRef.sripatiLahiriSandhisDeg.length === 12) {
        let minSandhiDist = 360;
        let nearSandhiDeg = 0;
        let chalitHouse = wsHouse;
        for (const sh of sripatiRef.sripatiLahiriSandhisDeg) {
          const dS = circularDistanceDeg(nLon, sh.start);
          const dE = circularDistanceDeg(nLon, sh.end);
          const m = Math.min(dS, dE);
          if (m < minSandhiDist) {
            minSandhiDist = m;
            nearSandhiDeg = dS <= dE ? sh.start : sh.end;
          }
          const st = normalizeDeg(sh.start);
          const en = normalizeDeg(sh.end);
          const inSandhi = st < en ? nLon >= st && nLon < en : nLon >= st || nLon < en;
          if (inSandhi) chalitHouse = sh.house;
        }
        pushEntry({
          subject: subj,
          entityId,
          boundaryDomain: 'sripati_bhava_sandhi',
          currentValue: `Chalit H${chalitHouse}`,
          currentLongitudeDeg: round6(nLon),
          nearestBoundaryDeg: round6(nearSandhiDeg),
          boundaryLabel: `Sripati Sandhi boundary around H${chalitHouse}`,
          circularDistanceDeg: round6(minSandhiDist),
          boundInfo: combinedBound,
          sourceEvidenceIds: evIds,
        });
      }

      if (sripatiRef && sripatiRef.kpPlacidusCuspsDeg.length === 12) {
        let minKpDist = 360;
        let nearKpDeg = 0;
        for (const cusp of sripatiRef.kpPlacidusCuspsDeg) {
          const d = circularDistanceDeg(nLon, cusp);
          if (d < minKpDist) {
            minKpDist = d;
            nearKpDeg = cusp;
          }
        }
        pushEntry({
          subject: subj,
          entityId,
          boundaryDomain: 'kp_placidus_cusp',
          currentValue: `KP Placidus cusp margin`,
          currentLongitudeDeg: round6(nLon),
          nearestBoundaryDeg: round6(nearKpDeg),
          boundaryLabel: `Nearest KP Placidus cusp (${round6(nearKpDeg)}°)`,
          circularDistanceDeg: round6(minKpDist),
          boundInfo: combinedBound,
          sourceEvidenceIds: evIds,
        });
      }
    }
  }

  // 2. Combustion Thresholds (Moon..Saturn vs Sun)
  const sunLon = d1Map.Sun.lon;
  const sunBound = deriveRecalculatedAngularBound('Sun');
  if (sunLon !== null) {
    for (const p of ['Moon', 'Mars', 'Mercury', 'Jupiter', 'Venus', 'Saturn'] as const) {
      const pLon = d1Map[p].lon;
      if (pLon === null) continue;
      const orbCfg = COMBUSTION_ORBS_DIRECT_RETRO[p];
      const retro = d1Map[p].isRetrograde === true;
      const orb = retro && orbCfg.retrograde !== null ? orbCfg.retrograde : orbCfg.direct;
      const sep = circularDistanceDeg(pLon, sunLon);
      const distToCombustionEdge = round6(Math.abs(sep - orb));
      const pBound = deriveRecalculatedAngularBound(p);
      const combBound =
        pBound.boundDeg !== null && sunBound.boundDeg !== null
          ? { boundDeg: round6(pBound.boundDeg + sunBound.boundDeg), source: pBound.source }
          : pBound.boundDeg === null
          ? pBound
          : sunBound;
      pushEntry({
        subject: p,
        entityId: `planet:${p}`,
        boundaryDomain: 'combustion_threshold',
        currentValue: sep <= orb ? `combust (${round6(sep)}° <= ${orb}°)` : `not_combust (${round6(sep)}° > ${orb}°)`,
        currentLongitudeDeg: round6(pLon),
        nearestBoundaryDeg: orb,
        boundaryLabel: `Combustion orb threshold ${orb}°`,
        circularDistanceDeg: distToCombustionEdge,
        boundInfo: combBound,
        sourceEvidenceIds: d1Map[p].evidenceId ? [d1Map[p].evidenceId!] : [],
      });
    }
  }

  // 3. Planetary War (Graha Yuddha 1° boundary among Mars..Saturn)
  const taraGrahas = ['Mars', 'Mercury', 'Jupiter', 'Venus', 'Saturn'] as const;
  for (let i = 0; i < taraGrahas.length; i++) {
    for (let j = i + 1; j < taraGrahas.length; j++) {
      const a = taraGrahas[i];
      const b = taraGrahas[j];
      const lonA = d1Map[a].lon;
      const lonB = d1Map[b].lon;
      if (lonA === null || lonB === null) continue;
      const sep = circularDistanceDeg(lonA, lonB);
      if (sep <= 5.0) {
        const bA = deriveRecalculatedAngularBound(a);
        const bB = deriveRecalculatedAngularBound(b);
        const pairBound =
          bA.boundDeg !== null && bB.boundDeg !== null
            ? { boundDeg: round6(bA.boundDeg + bB.boundDeg), source: bA.source }
            : bA.boundDeg === null
            ? bA
            : bB;
        pushEntry({
          subject: `${a}-${b}`,
          entityId: `pair:${a}_${b}`,
          boundaryDomain: 'planetary_war',
          currentValue: sep <= 1.0 ? `war_active (${round6(sep)}°)` : `near_war (${round6(sep)}°)`,
          currentLongitudeDeg: round6(lonA),
          nearestBoundaryDeg: 1.0,
          boundaryLabel: `Graha Yuddha 1.0° orb between ${a} and ${b}`,
          circularDistanceDeg: round6(Math.abs(sep - 1.0)),
          boundInfo: pairBound,
          sourceEvidenceIds: [d1Map[a].evidenceId, d1Map[b].evidenceId].filter(
            (x): x is string => Boolean(x)
          ),
        });
      }
    }
  }

  // 4. Aspect boundaries (Conjunction / Opposition 12° orb proximity)
  const aspectPlanets = ['Sun', 'Moon', 'Mars', 'Mercury', 'Jupiter', 'Venus', 'Saturn'] as const;
  for (let i = 0; i < aspectPlanets.length; i++) {
    for (let j = i + 1; j < aspectPlanets.length; j++) {
      const a = aspectPlanets[i];
      const b = aspectPlanets[j];
      const lonA = d1Map[a].lon;
      const lonB = d1Map[b].lon;
      if (lonA === null || lonB === null) continue;
      const sep = circularDistanceDeg(lonA, lonB);
      // Flag near 0°/180° degree-orb boundary (12° standard orb) if close to edge (within 2°)
      for (const targetAngle of [0, 180] as const) {
        const distTarget = Math.abs(sep - targetAngle);
        const distFromOrbEdge = Math.abs(distTarget - 12);
        if (distFromOrbEdge <= 3) {
          const bA = deriveRecalculatedAngularBound(a);
          const bB = deriveRecalculatedAngularBound(b);
          const pairBound =
            bA.boundDeg !== null && bB.boundDeg !== null
              ? { boundDeg: round6(bA.boundDeg + bB.boundDeg), source: bA.source }
              : bA.boundDeg === null
              ? bA
              : bB;
          pushEntry({
            subject: `${a}-${b}`,
            entityId: `aspect:${a}_${b}_${targetAngle}`,
            boundaryDomain: 'aspect_boundary',
            currentValue: `sep=${round6(sep)}°`,
            currentLongitudeDeg: round6(lonA),
            nearestBoundaryDeg: targetAngle,
            boundaryLabel: `${a}-${b} ${targetAngle === 0 ? 'Conjunction' : 'Opposition'} 12° orb edge`,
            circularDistanceDeg: round6(distFromOrbEdge),
            boundInfo: pairBound,
            sourceEvidenceIds: [],
          });
        }
      }
    }
  }

  // 5. Configuration prerequisites (from Q05-Q06 configurations whose participants are boundary-sensitive)
  if (q05q06Output) {
    for (const cfg of q05q06Output.foundation.configurations) {
      const participantDists: number[] = [];
      const participantBounds: Array<number | null> = [];
      for (const p of cfg.participants) {
        const signEntry = entries.find(
          (e) => e.subject === p.subject && e.boundaryDomain === 'd1_sign'
        );
        if (signEntry && signEntry.circularDistanceDeg !== null) {
          participantDists.push(signEntry.circularDistanceDeg);
          participantBounds.push(signEntry.uncertaintyBoundDeg);
        }
      }
      if (participantDists.length > 0) {
        const minDist = Math.min(...participantDists);
        const hasNullBound = participantBounds.some((b) => b === null);
        const maxBound = hasNullBound
          ? null
          : Math.max(...participantBounds.filter((b): b is number => b !== null));
        pushEntry({
          subject: cfg.name,
          entityId: cfg.configurationId,
          boundaryDomain: 'configuration_prerequisite',
          currentValue: cfg.qualificationState,
          currentLongitudeDeg: null,
          nearestBoundaryDeg: null,
          boundaryLabel: `${cfg.name} participant sign/house prerequisite`,
          circularDistanceDeg: round6(minDist),
          boundInfo: {
            boundDeg: maxBound,
            source: hasNullBound ? 'unavailable_unknown_time' : 'recalculated_time_interval_arc',
          },
          sourceEvidenceIds: cfg.sourceEvidenceIds,
        });
      }
    }
  }

  const countsByClassification: Record<Q08BoundaryMarginClassification, number> = {
    positive_margin_within_scope: 0,
    boundary_exposed: 0,
    unbounded_unknown_uncertainty: 0,
  };
  const countsByDomain: Partial<Record<Q08BoundaryDomain, number>> = {};
  const exposedSet = new Set<string>();
  const unboundedSet = new Set<string>();
  const positiveSet = new Set<string>();

  for (const e of entries) {
    countsByClassification[e.classification] += 1;
    countsByDomain[e.boundaryDomain] = (countsByDomain[e.boundaryDomain] ?? 0) + 1;
    if (e.classification === 'boundary_exposed') exposedSet.add(e.subject);
    else if (e.classification === 'unbounded_unknown_uncertainty') unboundedSet.add(e.subject);
    else positiveSet.add(e.subject);
  }

  return {
    entries,
    countsByClassification,
    countsByDomain,
    exposedSubjects: uniqueSorted(exposedSet),
    unboundedSubjects: uniqueSorted(unboundedSet),
    positiveMarginSubjects: uniqueSorted(positiveSet),
    universalTimeToDegFactorBlocked: true,
  };
}

// ============================================================================
// 7. Stage E — Stress Testing, Coverage & Safeguards (§§23–25, QC-A19..A20)
// ============================================================================

export function runQ08StressTesting(params: {
  k01ToK07Bundle: AnalyticalKernelK01ToK07Bundle;
  q02Output: Q02FullDiagnosticOutput;
  q05q06Output?: Q05Q06CombinedPackageResult | null;
  q07Output?: Q07ComparativeAndCompositeOutput | null;
  birthProfile: Q08BirthDataIntegrityProfile;
  scenarioGen: Q08ScenarioGenerationResult;
  boundaryMap: Q08BoundarySensitivityMap;
}): Q08StressTestEvaluation {
  const {
    k01ToK07Bundle,
    q02Output,
    q05q06Output = null,
    q07Output = null,
    birthProfile,
    scenarioGen,
    boundaryMap,
  } = params;

  const repo = k01ToK07Bundle.k01Repository;
  const d1Map = extractD1SubjectLongitudeMap(repo);

  // Shared immutable baseline snapshot cache
  const baselineCache = {
    ascLon: d1Map.Ascendant.lon,
    ascSignIdx: d1Map.Ascendant.signIdx,
    signs: {} as Record<PlanetaryStateSubjectName, string | null>,
    wsHouses: {} as Record<PlanetaryStateSubjectName, number | null>,
    naks: {} as Record<PlanetaryStateSubjectName, string | null>,
    padas: {} as Record<PlanetaryStateSubjectName, number | null>,
    d9Signs: {} as Record<PlanetaryStateSubjectName, string | null>,
    d10Signs: {} as Record<PlanetaryStateSubjectName, string | null>,
  };

  for (const subj of PLANETARY_STATE_SUBJECTS) {
    const lon = d1Map[subj].lon;
    baselineCache.signs[subj] = d1Map[subj].sign;
    if (lon !== null) {
      const sIdx = Math.floor(normalizeDeg(lon) / 30) % 12;
      const nak = getNakshatraAndSubs(lon);
      baselineCache.naks[subj] = nak.nakshatra;
      baselineCache.padas[subj] = nak.pada;
      baselineCache.d9Signs[subj] = SIGNS[getVargaSignIndex(lon, 9)];
      baselineCache.d10Signs[subj] = SIGNS[getVargaSignIndex(lon, 10)];
      if (subj !== 'Ascendant' && baselineCache.ascSignIdx !== null) {
        baselineCache.wsHouses[subj] = ((sIdx - baselineCache.ascSignIdx + 12) % 12) + 1;
      } else {
        baselineCache.wsHouses[subj] = subj === 'Ascendant' ? 1 : null;
      }
    } else {
      baselineCache.naks[subj] = null;
      baselineCache.padas[subj] = null;
      baselineCache.d9Signs[subj] = null;
      baselineCache.d10Signs[subj] = null;
      baselineCache.wsHouses[subj] = null;
    }
  }

  const sharedBaselineCacheFingerprint = sha256Hex(JSON.stringify(baselineCache));
  const scenarioDeltas: Q08ScenarioDeltaRecord[] = [];
  const flipsByProp = new Map<string, Set<string>>();
  const addFlip = (propId: string, scenId: string) => {
    let set = flipsByProp.get(propId);
    if (!set) {
      set = new Set<string>();
      flipsByProp.set(propId, set);
    }
    set.add(scenId);
  };

  const baselineScen =
    scenarioGen.scenarios.find((s) => s.kind === 'baseline') ?? scenarioGen.scenarios[0];

  for (const scen of scenarioGen.scenarios) {
    if (scen.kind === 'baseline') continue;

    const changedSignPlacements: Q08ScenarioDeltaRecord['analyticalChanges']['changedSignPlacements'] = [];
    const changedHouses: Q08ScenarioDeltaRecord['analyticalChanges']['changedHouses'] = [];
    const changedNakshatraOrPada: Q08ScenarioDeltaRecord['analyticalChanges']['changedNakshatraOrPada'] = [];
    const changedVargas: Q08ScenarioDeltaRecord['analyticalChanges']['changedVargas'] = [];
    const changedConfigurations: Q08ScenarioDeltaRecord['analyticalChanges']['changedConfigurations'] = [];
    const changedRankingPositions: Q08ScenarioDeltaRecord['analyticalChanges']['changedRankingPositions'] = [];
    const affectedDomains = new Set<string>();

    const ascShiftDeg =
      scen.snapshot.lahiriAscendantDeg !== null && baselineScen?.snapshot.lahiriAscendantDeg !== null
        ? round6(circularDistanceDeg(scen.snapshot.lahiriAscendantDeg, baselineScen.snapshot.lahiriAscendantDeg!))
        : null;
    const sunShiftDeg =
      scen.snapshot.lahiriSunLonDeg !== null && baselineScen?.snapshot.lahiriSunLonDeg !== null
        ? round6(circularDistanceDeg(scen.snapshot.lahiriSunLonDeg, baselineScen.snapshot.lahiriSunLonDeg!))
        : null;
    const moonShiftDeg =
      scen.snapshot.lahiriMoonLonDeg !== null && baselineScen?.snapshot.lahiriMoonLonDeg !== null
        ? round6(circularDistanceDeg(scen.snapshot.lahiriMoonLonDeg, baselineScen.snapshot.lahiriMoonLonDeg!))
        : null;

    let maxPlanetShiftDeg: number | null = null;
    for (const s of PLANETARY_STATE_SUBJECTS) {
      if (s === 'Ascendant') continue;
      const bL = d1Map[s].lon;
      const sL = scen.snapshot.planetLongitudesDeg[s];
      if (bL !== null && typeof sL === 'number') {
        const d = circularDistanceDeg(bL, sL);
        maxPlanetShiftDeg = maxPlanetShiftDeg === null ? d : Math.max(maxPlanetShiftDeg, d);
      }
    }

    if (scen.kind === 'methodological_alternative' && scen.methodologyAlternativeId) {
      const mId = scen.methodologyAlternativeId;
      if (mId === 'house_system_sripati_bhava') {
        // Compare Whole-Sign vs Sripati Bhava Chalit for planets in K02/Q02
        for (const p of Q02_CLASSICAL_PLANETS) {
          const prof = q02Output.expandedForensic.planetaryHealthProfiles[p];
          const ws = prof.phD02PositionalIntegrity.coordinateFrames.wholeSignD1.house;
          const sr = prof.phD02PositionalIntegrity.coordinateFrames.bhavaChalit.house;
          if (ws !== null && sr !== null && ws !== sr) {
            changedHouses.push({ subject: p, frame: 'sripati_bhava', baselineHouse: ws, scenarioHouse: sr });
            addFlip(`house_placement:${p}`, scen.scenarioId);
            addFlip(`phi:${p}:positional`, scen.scenarioId);
            affectedDomains.add('house_geometry');
          }
        }
      } else if (mId === 'house_system_kp_placidus') {
        for (const p of Q02_CLASSICAL_PLANETS) {
          const prof = q02Output.expandedForensic.planetaryHealthProfiles[p];
          const ws = prof.phD02PositionalIntegrity.coordinateFrames.wholeSignD1.house;
          const kp = prof.phD02PositionalIntegrity.coordinateFrames.kpPlacidus.kpHouse;
          if (ws !== null && kp !== null && ws !== kp) {
            changedHouses.push({ subject: p, frame: 'kp_placidus', baselineHouse: ws, scenarioHouse: kp });
            addFlip(`house_placement:${p}`, scen.scenarioId);
            affectedDomains.add('kp_placidus_houses');
          }
        }
      } else if (mId === 'house_system_astroway_placidus_midpoint') {
        // Issue #1: H1 Bhava Madhya Scorpio (Mars) vs AstroWay Placidus midpoint Sagittarius (Jupiter)
        if (q07Output) {
          const h1 = q07Output.houseProfiles.byHouse[1];
          const wsLord = h1.frames.whole_sign.houseLord;
          const madhyaLon =
            h1.frames.sripati_bhava.bhavaMadhyaDeg ?? h1.frames.placidus_cusp.cuspLongitudeDeg;
          const awSignLord = madhyaLon !== null ? SIGN_LORDS[Math.floor(normalizeDeg(madhyaLon) / 30) % 12] : null;
          if (wsLord && awSignLord && wsLord !== awSignLord) {
            changedConfigurations.push({
              configId: 'issue_1_h1_bhavadhipati',
              name: 'H1 Bhava Madhya Lord (Issue #1)',
              baselineState: `WholeSign/Sripati=${wsLord}`,
              scenarioImpact: `AstroWay Placidus midpoint=${awSignLord}`,
            });
            addFlip('ahi:Ascendant:first_house_bhavabala', scen.scenarioId);
            addFlip('house:H1:profile', scen.scenarioId);
            affectedDomains.add('bhavabala');
          } else if (
            h1.bhavabala.sripatiVsAstroWayDeltaVirupas !== null &&
            Math.abs(h1.bhavabala.sripatiVsAstroWayDeltaVirupas) > 0
          ) {
            changedConfigurations.push({
              configId: 'issue_1_h1_bhavadhipati',
              name: 'H1 Bhava Madhya Lord (Issue #1)',
              baselineState: `WholeSign/Sripati=${wsLord ?? 'N/A'}`,
              scenarioImpact: `AstroWay Placidus midpoint delta=${h1.bhavabala.sripatiVsAstroWayDeltaVirupas} virupas`,
            });
            addFlip('ahi:Ascendant:first_house_bhavabala', scen.scenarioId);
            addFlip('house:H1:profile', scen.scenarioId);
            affectedDomains.add('bhavabala');
          }
        }
      } else if (mId === 'node_true_vs_mean') {
        // Issue #7: Probe Rahu/Ketu +-1.75 deg convention difference
        for (const node of Q02_LUNAR_NODES) {
          const bLon = d1Map[node].lon;
          if (bLon !== null) {
            const pLon = normalizeDeg(bLon + 1.75);
            const bNak = getNakshatraAndSubs(bLon);
            const pNak = getNakshatraAndSubs(pLon);
            if (bNak.nakshatra !== pNak.nakshatra || bNak.pada !== pNak.pada) {
              changedNakshatraOrPada.push({
                subject: node,
                baseline: `${bNak.nakshatra} P${bNak.pada}`,
                scenario: `${pNak.nakshatra} P${pNak.pada}`,
              });
              addFlip(`nci:${node}`, scen.scenarioId);
              affectedDomains.add('nodal_convention');
            }
          }
        }
      } else if (mId === 'sun_min_5_0_vs_6_5_rupas') {
        const sunProf = q02Output.expandedForensic.planetaryHealthProfiles.Sun;
        if (sunProf.phD01IntrinsicCapacity.shadbala.sunIssue5FlipsPassFail) {
          changedConfigurations.push({
            configId: 'issue_5_sun_min_threshold',
            name: 'Sun Minimum Strength Pass/Fail (Issue #5)',
            baselineState: '6.5R_BPHS',
            scenarioImpact: '5.0R_modern_flips_pass_fail',
          });
          addFlip('phi:Sun:shadbala_capacity', scen.scenarioId);
          affectedDomains.add('shadbala_threshold');
        }
      } else if (mId === 'luminary_cheshta_ayana_vs_zero') {
        // Issue #3: Luminary Cheshta convention split
        changedConfigurations.push({
          configId: 'issue_3_luminary_cheshta',
          name: 'Sun/Moon Cheshta Bala Convention (Issue #3)',
          baselineState: 'ayana_paksha_proxy',
          scenarioImpact: 'zero_strict_tara_only',
        });
        addFlip('phi:Sun:shadbala_capacity', scen.scenarioId);
        addFlip('phi:Moon:shadbala_capacity', scen.scenarioId);
        affectedDomains.add('luminary_cheshta');
      }
    } else {
      // Astronomical time-offset or compiled-fixture re-evaluation
      const scenAscLon = scen.snapshot.lahiriAscendantDeg;
      const scenAscSignIdx =
        scenAscLon !== null ? Math.floor(normalizeDeg(scenAscLon) / 30) % 12 : baselineCache.ascSignIdx;
      const scenAscSign = scenAscSignIdx !== null ? SIGNS[scenAscSignIdx] : null;

      if (scenAscSign && baselineCache.signs.Ascendant && scenAscSign !== baselineCache.signs.Ascendant) {
        changedSignPlacements.push({
          subject: 'Ascendant',
          baselineSign: baselineCache.signs.Ascendant,
          scenarioSign: scenAscSign,
        });
        addFlip('d1_coordinates:Ascendant', scen.scenarioId);
        addFlip('ahi:Ascendant:positional', scen.scenarioId);
        affectedDomains.add('ascendant_sign');
      }

      if (scenAscLon !== null) {
        const sNak = getNakshatraAndSubs(scenAscLon);
        if (
          baselineCache.naks.Ascendant &&
          (sNak.nakshatra !== baselineCache.naks.Ascendant || sNak.pada !== baselineCache.padas.Ascendant)
        ) {
          changedNakshatraOrPada.push({
            subject: 'Ascendant',
            baseline: `${baselineCache.naks.Ascendant} P${baselineCache.padas.Ascendant}`,
            scenario: `${sNak.nakshatra} P${sNak.pada}`,
          });
          addFlip('d1_coordinates:Ascendant', scen.scenarioId);
          addFlip('ahi:Ascendant:positional', scen.scenarioId);
          affectedDomains.add('ascendant_nakshatra');
        }
        const sD9 = SIGNS[getVargaSignIndex(scenAscLon, 9)];
        if (baselineCache.d9Signs.Ascendant && sD9 !== baselineCache.d9Signs.Ascendant) {
          changedVargas.push({
            subject: 'Ascendant',
            division: 'D9',
            baselineSign: baselineCache.d9Signs.Ascendant,
            scenarioSign: sD9,
          });
          addFlip('ahi:Ascendant:positional', scen.scenarioId);
          affectedDomains.add('ascendant_d9');
        }
        const sD10 = SIGNS[getVargaSignIndex(scenAscLon, 10)];
        if (baselineCache.d10Signs.Ascendant && sD10 !== baselineCache.d10Signs.Ascendant) {
          changedVargas.push({
            subject: 'Ascendant',
            division: 'D10',
            baselineSign: baselineCache.d10Signs.Ascendant,
            scenarioSign: sD10,
          });
          addFlip('ahi:Ascendant:positional', scen.scenarioId);
          affectedDomains.add('ascendant_d10');
        }
      }

      // Evaluate planets (recalculated Sun/Moon + compiled fixture planets or baseline planets against shifted Ascendant!)
      for (const subj of PLANETARY_STATE_SUBJECTS) {
        if (subj === 'Ascendant') continue;
        const pLon =
          scen.snapshot.planetLongitudesDeg[subj] ??
          (subj === 'Sun'
            ? scen.snapshot.lahiriSunLonDeg
            : subj === 'Moon'
            ? scen.snapshot.lahiriMoonLonDeg
            : d1Map[subj].lon);
        if (pLon === null) continue;
        const sIdx = Math.floor(normalizeDeg(pLon) / 30) % 12;
        const pSign = SIGNS[sIdx];
        if (baselineCache.signs[subj] && pSign !== baselineCache.signs[subj]) {
          changedSignPlacements.push({
            subject: subj,
            baselineSign: baselineCache.signs[subj]!,
            scenarioSign: pSign,
          });
          addFlip(`d1_coordinates:${subj}`, scen.scenarioId);
          addFlip(`phi:${subj}:positional_integrity`, scen.scenarioId);
          affectedDomains.add('planet_signs');
        }

        if (scenAscSignIdx !== null && baselineCache.wsHouses[subj] !== null) {
          const newWsHouse = ((sIdx - scenAscSignIdx + 12) % 12) + 1;
          if (newWsHouse !== baselineCache.wsHouses[subj]) {
            changedHouses.push({
              subject: subj,
              frame: 'whole_sign',
              baselineHouse: baselineCache.wsHouses[subj]!,
              scenarioHouse: newWsHouse,
            });
            addFlip(`house_placement:${subj}`, scen.scenarioId);
            addFlip(`phi:${subj}:positional_integrity`, scen.scenarioId);
            addFlip(`house:H${baselineCache.wsHouses[subj]}:profile`, scen.scenarioId);
            addFlip(`house:H${newWsHouse}:profile`, scen.scenarioId);
            affectedDomains.add('whole_sign_houses');
          }
        }

        const pNak = getNakshatraAndSubs(pLon);
        if (
          baselineCache.naks[subj] &&
          (pNak.nakshatra !== baselineCache.naks[subj] || pNak.pada !== baselineCache.padas[subj])
        ) {
          changedNakshatraOrPada.push({
            subject: subj,
            baseline: `${baselineCache.naks[subj]} P${baselineCache.padas[subj]}`,
            scenario: `${pNak.nakshatra} P${pNak.pada}`,
          });
          addFlip(`phi:${subj}:positional_integrity`, scen.scenarioId);
          affectedDomains.add('planet_nakshatra');
        }

        const pD9 = SIGNS[getVargaSignIndex(pLon, 9)];
        if (baselineCache.d9Signs[subj] && pD9 !== baselineCache.d9Signs[subj]) {
          changedVargas.push({
            subject: subj,
            division: 'D9',
            baselineSign: baselineCache.d9Signs[subj]!,
            scenarioSign: pD9,
          });
          addFlip(`phi:${subj}:divisional_varga`, scen.scenarioId);
          affectedDomains.add('planet_d9');
        }
        const pD10 = SIGNS[getVargaSignIndex(pLon, 10)];
        if (baselineCache.d10Signs[subj] && pD10 !== baselineCache.d10Signs.Ascendant) {
          if (baselineCache.d10Signs[subj] && pD10 !== baselineCache.d10Signs[subj]) {
            changedVargas.push({
              subject: subj,
              division: 'D10',
              baselineSign: baselineCache.d10Signs[subj]!,
              scenarioSign: pD10,
            });
            addFlip(`phi:${subj}:divisional_varga`, scen.scenarioId);
            affectedDomains.add('planet_d10');
          }
        }
      }

      // Selective configuration impact check: did any participant house/sign change?
      if (q05q06Output && (changedSignPlacements.length > 0 || changedHouses.length > 0)) {
        const affectedSubjects = new Set([
          ...changedSignPlacements.map((c) => c.subject),
          ...changedHouses.map((c) => c.subject),
        ]);
        for (const cfg of q05q06Output.foundation.configurations) {
          if (cfg.participants.some((p) => affectedSubjects.has(p.subject))) {
            changedConfigurations.push({
              configId: cfg.configurationId,
              name: cfg.name,
              baselineState: cfg.qualificationState,
              scenarioImpact: 'participant_sign_or_house_changed',
            });
            addFlip(`${cfg.polarClass === 'dosha' ? 'dsi' : 'ysi'}:${cfg.configurationId}`, scen.scenarioId);
            affectedDomains.add('configurations');
          }
        }
      }

      // Selective Q07 House SAV / Bhavabala ranking sensitivity when Ascendant rotates houses
      if (q07Output && changedHouses.length > 0) {
        for (const h of Q07_HOUSE_NUMBERS) {
          changedRankingPositions.push({
            entityId: `house:H${h}`,
            family: 'HOUSE_PROFILES',
            baselineRank: null,
            scenarioRank: null,
          });
        }
      }
    }

    const totalChanges =
      changedSignPlacements.length +
      changedHouses.length +
      changedNakshatraOrPada.length +
      changedVargas.length +
      changedConfigurations.length;

    const allDomains = [
      'ascendant_sign',
      'ascendant_nakshatra',
      'ascendant_d9',
      'ascendant_d10',
      'planet_signs',
      'whole_sign_houses',
      'planet_nakshatra',
      'planet_d9',
      'planet_d10',
      'configurations',
    ];

    scenarioDeltas.push({
      scenarioId: scen.scenarioId,
      scenarioLabel: scen.label,
      scenarioKind: scen.kind,
      exploratoryOnly: scen.exploratoryOnly,
      inputShifts: {
        timeDeltaMinutes: scen.timeDeltaMinutes,
        ascendantShiftDeg: ascShiftDeg,
        sunShiftDeg: sunShiftDeg,
        moonShiftDeg: moonShiftDeg,
        maxPlanetShiftDeg: maxPlanetShiftDeg !== null ? round6(maxPlanetShiftDeg) : null,
      },
      analyticalChanges: {
        changedSignPlacements,
        changedHouses,
        changedNakshatraOrPada,
        changedVargas,
        changedConfigurations,
        changedRankingPositions,
        totalPropositionChanges: totalChanges,
      },
      affectedDomains: uniqueSorted(affectedDomains),
      unaffectedDomainsCached: allDomains.filter((d) => !affectedDomains.has(d)),
    });
  }

  // Classify propositions across boundary map + stress test deltas (enforcing QC-L11!)
  const propositionStabilityById: Q08StressTestEvaluation['propositionStabilityById'] = {};

  const hasBoundedProofForSubject = (subj: string): boolean => {
    const subjEntries = boundaryMap.entries.filter((e) => e.subject === subj);
    if (subjEntries.length === 0) return false;
    // Must have bounded uncertainty (not unbounded) AND no exposed boundaries
    const anyUnbounded = subjEntries.some((e) => e.classification === 'unbounded_unknown_uncertainty');
    const anyExposed = subjEntries.some((e) => e.classification === 'boundary_exposed');
    return !anyUnbounded && !anyExposed;
  };

  const hasAnyExposedForSubject = (subj: string): boolean =>
    boundaryMap.entries.some(
      (e) => e.subject === subj && e.classification === 'boundary_exposed'
    );

  const hasAnyUnboundedForSubject = (subj: string): boolean =>
    boundaryMap.entries.some(
      (e) => e.subject === subj && e.classification === 'unbounded_unknown_uncertainty'
    );

  for (const subj of PLANETARY_STATE_SUBJECTS) {
    const propId = `d1_coordinates:${subj}`;
    const flips = Array.from(flipsByProp.get(propId) ?? []);
    const exposed = hasAnyExposedForSubject(subj);
    const unbounded = hasAnyUnboundedForSubject(subj);
    const boundedOk = hasBoundedProofForSubject(subj);
    const anyTimeScen = scenarioDeltas.some(
      (d) =>
        d.scenarioKind === 'birth_time_offset_recalculated' ||
        d.scenarioKind === 'compiled_fixture' ||
        d.scenarioKind === 'exploratory_time_probe'
    );
    const inputShifted = scenarioDeltas.some(
      (d) =>
        (subj === 'Ascendant' && (d.inputShifts.ascendantShiftDeg ?? 0) > 0) ||
        (subj === 'Sun' && (d.inputShifts.sunShiftDeg ?? 0) > 0) ||
        (subj === 'Moon' && (d.inputShifts.moonShiftDeg ?? 0) > 0)
    );

    let dependabilityClass: Q08DependabilityClass;
    let coverageLevel: Q08CoverageLevel;
    const reasons: string[] = [];

    if (flips.length > 0 || exposed) {
      dependabilityClass = 'sensitive';
      coverageLevel = boundedOk || !unbounded ? 'boundary_aware_interval' : 'unresolved_sensitivity';
      reasons.push(
        flips.length > 0
          ? `Flipped in scenario(s): ${flips.join(', ')}.`
          : `${subj} has exposed boundary margin <= 0.`
      );
    } else if (!birthProfile.plausibleTimeInterval.known || unbounded) {
      // QC-L11: Small sampled agreement with unknown uncertainty NEVER claims invariant or exact verification!
      if (anyTimeScen && scenarioDeltas.every((d) => !d.analyticalChanges.changedSignPlacements.some((c) => c.subject === subj))) {
        dependabilityClass = 'indeterminate';
        coverageLevel = 'sampled_scenario_stability';
        reasons.push(
          'Unknown birth-time uncertainty prevents continuous invariance proof even when finite sampled scenarios agree (QC-L10, QC-L11).'
        );
      } else {
        dependabilityClass = 'indeterminate';
        coverageLevel = 'unresolved_sensitivity';
        reasons.push('Unbounded unknown birth-time uncertainty or unrecalculated planetary ephemeris.');
      }
    } else if (boundedOk) {
      dependabilityClass = 'invariant';
      coverageLevel = 'exact_or_bounded_verification';
    } else {
      dependabilityClass = 'stable';
      coverageLevel = scenarioGen.budgetApplied.budgetExhausted
        ? 'incomplete_scenario_coverage'
        : 'sampled_scenario_stability';
      reasons.push('Stable across finite tested scenarios without full bounded proof across every Varga.');
    }

    propositionStabilityById[propId] = {
      propositionId: propId,
      dependabilityClass,
      coverageLevel,
      inputDegreesShifted: inputShifted,
      analyticalPropositionChanged: flips.length > 0,
      flippedInScenarioIds: flips,
      sensitivityReasons: reasons,
      smallSampleInvarianceBlocked: true,
    };
  }

  return {
    sharedBaselineCacheFingerprint,
    scenariosEvaluatedCount: scenarioDeltas.length,
    scenarioDeltas,
    propositionStabilityById,
    budgetRespected: true,
    continuousInvarianceClaimBlockedWithoutBoundedProof: true,
    empiricalStatus: 'not_validated',
  };
}

// ============================================================================
// 8. Stage F — Dependency-Aware Reliability & Methodological Separation (§§26–27)
// ============================================================================

export function evaluateDependencyAwareReliability(params: {
  k01ToK07Bundle: AnalyticalKernelK01ToK07Bundle;
  q03Output?: Q03FullDiagnosticOutput | null;
  q05q06Output?: Q05Q06CombinedPackageResult | null;
  stressTesting: Q08StressTestEvaluation;
  boundaryMap: Q08BoundarySensitivityMap;
}): Q08DependencyReliabilityRecord[] {
  const { k01ToK07Bundle, q03Output = null, q05q06Output = null, stressTesting, boundaryMap } = params;
  const records: Q08DependencyReliabilityRecord[] = [];

  const getSubjectDep = (subj: string): Q08DependabilityClass => {
    const prop = stressTesting.propositionStabilityById[`d1_coordinates:${subj}`];
    if (prop) return prop.dependabilityClass;
    const exposed = boundaryMap.entries.some(
      (e) => e.subject === subj && e.classification === 'boundary_exposed'
    );
    if (exposed) return 'sensitive';
    return 'conditional';
  };

  // 1. Foundational Ascendant-Lagnesh conjunctive prerequisite (if Q03 available)
  if (q03Output) {
    const fsp = q03Output.expandedForensic.foundationalStructuralProfile;
    const lagnesh = fsp.lagneshIdentityAndHealthRefs.lagneshPlanet ?? 'Mars';
    const ascClass = getSubjectDep('Ascendant');
    const lagClass = getSubjectDep(lagnesh);

    const edges: Q08DependencyEdgeAssessment[] = [
      {
        prerequisiteId: 'ascendant_d1_position',
        prerequisiteLabel: 'D1 Sidereal Ascendant Sign & Degree',
        edgeKind: 'mandatory_conjunctive',
        dependabilityClass: ascClass,
        coverageLevel:
          stressTesting.propositionStabilityById['d1_coordinates:Ascendant']?.coverageLevel ??
          'unresolved_sensitivity',
        satisfied: ascClass === 'indeterminate' ? 'indeterminate' : true,
        reason: `Mandatory conjunctive foundational anchor (${ascClass}).`,
      },
      {
        prerequisiteId: `lagnesh:${lagnesh}`,
        prerequisiteLabel: `Lagnesh (${lagnesh}) Sign & Condition`,
        edgeKind: 'mandatory_conjunctive',
        dependabilityClass: lagClass,
        coverageLevel:
          stressTesting.propositionStabilityById[`d1_coordinates:${lagnesh}`]?.coverageLevel ??
          'unresolved_sensitivity',
        satisfied: lagClass === 'indeterminate' ? 'indeterminate' : true,
        reason: `Mandatory conjunctive Lagnesh prerequisite (${lagClass}).`,
      },
    ];

    const sensitiveMand = edges
      .filter((e) => e.edgeKind === 'mandatory_conjunctive' && (e.dependabilityClass === 'sensitive' || e.dependabilityClass === 'indeterminate'))
      .map((e) => e.prerequisiteId);

    const outcomeClass: Q08DependabilityClass =
      sensitiveMand.length > 0
        ? ascClass === 'indeterminate' && lagClass === 'indeterminate'
          ? 'indeterminate'
          : 'conditional'
        : ascClass === 'invariant' && lagClass === 'invariant'
        ? 'invariant'
        : 'stable';

    records.push({
      targetId: 'foundational:ascendant_lagnesh_core',
      targetName: `Ascendant + Lagnesh (${lagnesh}) Foundational Core`,
      targetKind: 'foundational_structure',
      logicStructure: 'conjunctive_and',
      prerequisites: edges,
      outcomeDependabilityClass: outcomeClass,
      preservedByRobustAlternative: false,
      activeRobustAlternativeIds: [],
      downgradedBySensitiveMandatoryIds: sensitiveMand,
      optionalOrUnrelatedIsolatedIds: [],
      recursiveScalarMultiplicationBlocked: true,
      rationale:
        sensitiveMand.length > 0
          ? `Mandatory conjunctive prerequisite(s) [${sensitiveMand.join(', ')}] constrain foundational stability.`
          : 'All mandatory conjunctive foundational prerequisites are stable.',
    });
  }

  // 2. Configurations (distinguishing mandatory conjunctive vs NB1-NB4 / alternative pathways!)
  if (q05q06Output) {
    for (const cfg of q05q06Output.foundation.configurations) {
      const edges: Q08DependencyEdgeAssessment[] = [];

      // Defining mandatory prerequisites from participants
      for (const p of cfg.participants) {
        if (p.subject && (p.roles.includes('defining') || p.roles.includes('mandatory'))) {
          const pClass = getSubjectDep(p.subject);
          edges.push({
            prerequisiteId: `mandatory:${p.subject}`,
            prerequisiteLabel: `${p.subject} (${p.primaryRole})`,
            edgeKind: 'mandatory_conjunctive',
            dependabilityClass: pClass,
            coverageLevel:
              stressTesting.propositionStabilityById[`d1_coordinates:${p.subject}`]?.coverageLevel ??
              'unresolved_sensitivity',
            satisfied: true,
            reason: `Mandatory participant ${p.subject} for ${cfg.name}.`,
          });
        }
      }

      // Sufficient alternative pathways (e.g., Neecha Bhanga NB1..NB4)
      const pathways = cfg.localVerification.pathwayMatches;
      for (const pw of pathways) {
        const isAlt = cfg.purityClass === 'alternative_pathway' || cfg.configurationKind.includes('neecha_bhanga');
        edges.push({
          prerequisiteId: pw.pathwayId,
          prerequisiteLabel: pw.label,
          edgeKind: isAlt ? 'sufficient_alternative' : 'mandatory_conjunctive',
          dependabilityClass: pw.satisfied === true ? 'stable' : pw.satisfied === 'indeterminate' ? 'indeterminate' : 'conditional',
          coverageLevel: 'sampled_scenario_stability',
          satisfied: pw.satisfied,
          reason: pw.reason,
        });
      }

      const mandEdges = edges.filter((e) => e.edgeKind === 'mandatory_conjunctive');
      const altEdges = edges.filter((e) => e.edgeKind === 'sufficient_alternative');
      const sensitiveMand = mandEdges
        .filter((e) => e.dependabilityClass === 'sensitive' || e.dependabilityClass === 'indeterminate')
        .map((e) => e.prerequisiteId);
      const robustAlts = altEdges
        .filter((e) => e.satisfied === true && (e.dependabilityClass === 'invariant' || e.dependabilityClass === 'stable'))
        .map((e) => e.prerequisiteId);

      const preservedByRobustAlt = altEdges.length > 0 && robustAlts.length > 0;
      let outcomeClass: Q08DependabilityClass;

      if (cfg.qualificationState === 'indeterminate') {
        outcomeClass = 'indeterminate';
      } else if (preservedByRobustAlt && sensitiveMand.length === 0) {
        outcomeClass = 'stable';
      } else if (sensitiveMand.length > 0) {
        outcomeClass = 'conditional';
      } else if (altEdges.length > 0 && !preservedByRobustAlt) {
        outcomeClass = 'conditional';
      } else {
        outcomeClass = 'stable';
      }

      records.push({
        targetId: cfg.configurationId,
        targetName: cfg.name,
        targetKind: 'configuration',
        logicStructure:
          mandEdges.length > 0 && altEdges.length > 0
            ? 'mixed_and_or'
            : altEdges.length > 0
            ? 'disjunctive_or'
            : 'conjunctive_and',
        prerequisites: edges,
        outcomeDependabilityClass: outcomeClass,
        preservedByRobustAlternative: preservedByRobustAlt,
        activeRobustAlternativeIds: robustAlts,
        downgradedBySensitiveMandatoryIds: sensitiveMand,
        optionalOrUnrelatedIsolatedIds: [],
        recursiveScalarMultiplicationBlocked: true,
        rationale: preservedByRobustAlt
          ? `Outcome preserved by robust sufficient alternative pathway(s): [${robustAlts.join(', ')}] (OR semantics prevent single-branch sensitivity collapse).`
          : sensitiveMand.length > 0
          ? `Downgraded due to sensitive mandatory conjunctive prerequisite(s): [${sensitiveMand.join(', ')}].`
          : 'Evaluated from configuration qualification and participant stability without recursive scalar multiplication.',
      });
    }
  }

  // Fallback check on K05 cyclic safeguards to mark optional/unrelated isolation
  for (const cyc of k01ToK07Bundle.k05Interaction.dependencyTransmissionRecords.cyclicDispositorSafeguards) {
    records.push({
      targetId: `cycle:${cyc.sccId}`,
      targetName: `Dispositor Cycle Core (${cyc.sccId})`,
      targetKind: 'planetary_profile',
      logicStructure: 'unrelated',
      prerequisites: [
        {
          prerequisiteId: cyc.sccId,
          prerequisiteLabel: `SCC members: ${cyc.members.join(', ')}`,
          edgeKind: 'optional_or_unrelated',
          dependabilityClass: 'conditional',
          coverageLevel: 'boundary_aware_interval',
          satisfied: 'indeterminate',
          reason: cyc.reason,
        },
      ],
      outcomeDependabilityClass: 'conditional',
      preservedByRobustAlternative: false,
      activeRobustAlternativeIds: [],
      downgradedBySensitiveMandatoryIds: [],
      optionalOrUnrelatedIsolatedIds: [cyc.sccId],
      recursiveScalarMultiplicationBlocked: true,
      rationale: 'Cyclic dispositor topology isolated from recursive scalar multiplication and unrelated branches.',
    });
  }

  return records;
}

export function evaluateMethodologicalVsComputationalStability(params: {
  k01ToK07Bundle: AnalyticalKernelK01ToK07Bundle;
  q02Output: Q02FullDiagnosticOutput;
}): Q08MethodologicalVsComputationalReport {
  const { k01ToK07Bundle, q02Output } = params;
  const records: Q08MethodologicalVsComputationalRecord[] = [];
  const issueNums = new Set<number>();

  // 1. Project Canonical Strength Issue Register (#1..#8) into strict Q08 taxonomy (QC-L12)
  const categoryForIssue: Record<number, Q08DiscrepancyCategory> = {
    1: 'coordinate_frame',
    2: 'mathematical_disagreement',
    3: 'convention',
    4: 'mathematical_disagreement',
    5: 'convention',
    6: 'analytical_methodology',
    7: 'convention',
    8: 'convention',
  };

  for (const entry of CANONICAL_STRENGTH_ISSUE_BRIDGE_REGISTER) {
    issueNums.add(entry.issueNumber);
    const cat = categoryForIssue[entry.issueNumber] ?? 'convention';
    const sunIssue5Flips =
      entry.issueNumber === 5 &&
      q02Output.expandedForensic.planetaryHealthProfiles.Sun.phD01IntrinsicCapacity.shadbala
        .sunIssue5FlipsPassFail;

    records.push({
      recordId: buildQ01DeterministicRecordId('q08mc', ['issue', String(entry.issueNumber), cat]),
      topic: `Issue #${entry.issueNumber}: ${entry.title}`,
      category: cat,
      affectedEntities:
        entry.issueNumber === 3
          ? ['Sun', 'Moon']
          : entry.issueNumber === 5
          ? ['Sun']
          : entry.issueNumber === 7
          ? ['Rahu', 'Ketu']
          : entry.issueNumber === 1 || entry.issueNumber === 6
          ? ['Houses 1..12']
          : ['Sun..Saturn'],
      affectedDimensions: [...entry.q03ImpactDimensions, ...entry.q04ImpactDimensions],
      canonicalStrengthIssueNumbers: [entry.issueNumber],
      observedVariants: [
        {
          variantLabel: entry.dispositionInCanonicalStrength,
          sourceOrRule: 'CanonicalStrengthIssueBridge',
          valueSummary: entry.handlingSummary,
        },
      ],
      flipsClassificationOrThreshold: sunIssue5Flips || entry.issueNumber === 1 || entry.issueNumber === 7,
      isComputationalError: cat === 'mathematical_disagreement',
      caveatPreserved: entry.handlingSummary,
    });
  }

  // 2. K07 Unreconcilable Computational Discrepancies (strictly separated from astrological variants!)
  for (const cir of k01ToK07Bundle.k07Conflict.unreconcilableComputationalDiscrepancies) {
    records.push({
      recordId: buildQ01DeterministicRecordId('q08mc', ['k07_comp', cir.conflictId]),
      topic: cir.propositionRef,
      category: 'mathematical_disagreement',
      affectedEntities: [...cir.subjects],
      affectedDimensions: [],
      canonicalStrengthIssueNumbers: [],
      observedVariants: [
        {
          variantLabel: cir.primaryConflictFamily,
          sourceOrRule: 'K07_CIR',
          valueSummary: cir.structuredRationale?.sideASummary ?? cir.conflictId,
        },
      ],
      flipsClassificationOrThreshold: true,
      isComputationalError: true,
      caveatPreserved: 'K07 unreconcilable computational discrepancy blocked from astrological averaging.',
    });
  }

  // 3. Analytical methodology split (Q02 Strict vs Comprehensive dual view)
  records.push({
    recordId: buildQ01DeterministicRecordId('q08mc', ['analytical_strict_vs_comp']),
    topic: 'Strict Non-Provisional vs Comprehensive Provisional Inclusion Policy',
    category: 'analytical_methodology',
    affectedEntities: [...Q02_CLASSICAL_PLANETS],
    affectedDimensions: ['PH-D01', 'PH-D05'],
    canonicalStrengthIssueNumbers: [3, 4, 6],
    observedVariants: [
      {
        variantLabel: 'strict_non_provisional',
        sourceOrRule: 'Q02_Strict_View',
        valueSummary: 'Excludes provisional Shadbala/Bhavabala/Varga from scalar eligibility.',
      },
      {
        variantLabel: 'comprehensive_provisional_retained',
        sourceOrRule: 'Q02_Comprehensive_View',
        valueSummary: 'Retains provisional metrics with explicit lineage ceilings and caveats.',
      },
    ],
    flipsClassificationOrThreshold: false,
    isComputationalError: false,
    caveatPreserved: 'Both strict and comprehensive policies represent analytical choices, not computation errors (QC-L12).',
  });

  const countsByCategory: Record<Q08DiscrepancyCategory, number> = {
    mathematical_disagreement: 0,
    convention: 0,
    coordinate_frame: 0,
    classical_rule_variant: 0,
    analytical_methodology: 0,
  };
  for (const r of records) {
    countsByCategory[r.category] += 1;
  }

  return {
    records,
    countsByCategory,
    issueRegisterCaveatsPreserved: Array.from(issueNums).sort((a, b) => a - b),
    unaveragedVariantsPreserved: true,
    empiricalStatus: 'not_validated',
  };
}

// ============================================================================
// 9. Stage G — Robust Natal Core, Dual Views & Cross-Index Overlay (§§28–30)
// ============================================================================

function chooseBucket(
  depClass: Q08DependabilityClass,
  coverage: Q08CoverageLevel
): Q08RobustCoreBucketId {
  if (
    depClass === 'invariant' ||
    (depClass === 'stable' &&
      (coverage === 'exact_or_bounded_verification' || coverage === 'boundary_aware_interval'))
  ) {
    return 'A_robust_core';
  }
  if (depClass === 'stable' || depClass === 'conditional') {
    return 'B_stable_and_conditional';
  }
  if (depClass === 'sensitive') {
    return 'C_sensitive';
  }
  return 'D_indeterminate';
}

export function buildRobustNatalCoreAndDualViews(params: {
  chartVersion: string;
  birthProfile: Q08BirthDataIntegrityProfile;
  lineageReport: Q08EvidenceLineageDependabilityReport;
  boundaryMap: Q08BoundarySensitivityMap;
  stressTesting: Q08StressTestEvaluation;
  dependencyReliability: Q08DependencyReliabilityRecord[];
  q02Output: Q02FullDiagnosticOutput;
  q03Output?: Q03FullDiagnosticOutput | null;
  q05q06Output?: Q05Q06CombinedPackageResult | null;
}): {
  robustNatalCore: Q08RobustNatalCore;
  dualViews: Q08DualAnalyticalViews;
} {
  const {
    chartVersion,
    birthProfile,
    lineageReport,
    boundaryMap,
    stressTesting,
    dependencyReliability,
    q02Output,
    q03Output = null,
    q05q06Output = null,
  } = params;

  const props: Q08RobustCoreProposition[] = [];
  const d1Signs = new Map<string, string>();
  for (const p of Q02_CLASSICAL_PLANETS) {
    const sign = q02Output.expandedForensic.planetaryHealthProfiles[p].phD02PositionalIntegrity.coordinateFrames.wholeSignD1.sign;
    if (sign) d1Signs.set(p, sign);
  }
  if (q03Output) {
    const ascSign = q03Output.focusedConsumption.ascendantSign;
    if (ascSign) d1Signs.set('Ascendant', ascSign);
  }

  // 1. D1 Coordinate propositions for all 10 bodies
  for (const subj of PLANETARY_STATE_SUBJECTS) {
    const propId = `d1_coordinates:${subj}`;
    const stab = stressTesting.propositionStabilityById[propId];
    const lin = lineageReport.recordsByFindingId[propId];
    const depClass = stab?.dependabilityClass ?? 'indeterminate';
    const covLevel = stab?.coverageLevel ?? 'unresolved_sensitivity';
    const bucket = chooseBucket(depClass, covLevel);
    const signLabel = d1Signs.get(subj) ?? 'recorded';

    props.push({
      propositionId: propId,
      title: `${subj} D1 Sidereal Sign (${signLabel})`,
      domain: 'positional_d1',
      indexFamily: 'D1_COORDINATES',
      subjectEntityId: subj === 'Ascendant' ? 'ascendant:Ascendant' : `planet:${subj}`,
      statement: `${subj} occupies D1 sidereal sign ${signLabel}.`,
      bucket,
      dependabilityClass: depClass,
      coverageLevel: covLevel,
      methodology: {
        frame: 'vedic_lahiri',
        conventionTags: [
          `ayanamsa:${birthProfile.applicableConventions.ayanamsa}`,
          `node:${birthProfile.applicableConventions.nodeConvention}`,
        ],
        ruleVariant: 'whole_sign_d1',
      },
      evidenceIds: lin?.sourceEvidenceIds ?? [],
      sevenDimDependability: lin?.sevenDimensions ?? mapQ01DependabilityToQ08({
        q01Dep: null,
        birthProfile,
        taintedCount: 0,
        totalCount: 1,
        issueNumbers: [],
        boundaryExposedCount: boundaryMap.entries.filter((e) => e.subject === subj && e.classification === 'boundary_exposed').length,
        hasBoundaryUnknown: !birthProfile.plausibleTimeInterval.known,
        computationalDiscrepancyCount: 0,
      }),
      conditions: [
        birthProfile.plausibleTimeInterval.known
          ? `Verified within time interval [${birthProfile.plausibleTimeInterval.minusMinutes}m, +${birthProfile.plausibleTimeInterval.plusMinutes}m]`
          : 'Unbounded birth-time uncertainty',
      ],
      sensitivityReasons: stab?.sensitivityReasons ?? [],
      dependencyRefs: {
        mandatoryRefs: [],
        alternativeRefs: [],
        unaffectedRefs: [],
      },
      eligibility: {
        analyticalAllowed: bucket !== 'D_indeterminate',
        consumerCaveatedOnly: bucket === 'B_stable_and_conditional' || bucket === 'C_sensitive',
        requiresExplicitCaveat: bucket !== 'A_robust_core',
        empiricalStatus: 'not_validated',
      },
    });
  }

  // 2. Q02 Classical Planet Shadbala propositions (showing Issue #3/#5 lineage isolation!)
  for (const planet of Q02_CLASSICAL_PLANETS) {
    const propId = `phi:${planet}:shadbala_capacity`;
    const lin = lineageReport.recordsByFindingId[propId];
    const ratio =
      q02Output.expandedForensic.planetaryHealthProfiles[planet].phD01IntrinsicCapacity.shadbala
        .primaryUncappedRatio?.canonicalUncappedRatio ?? null;
    const isLuminary = planet === 'Sun' || planet === 'Moon';
    const flipsSun5 =
      planet === 'Sun' &&
      q02Output.expandedForensic.planetaryHealthProfiles.Sun.phD01IntrinsicCapacity.shadbala
        .sunIssue5FlipsPassFail;

    const depClass: Q08DependabilityClass =
      ratio === null ? 'indeterminate' : isLuminary || flipsSun5 ? 'conditional' : 'stable';
    const covLevel: Q08CoverageLevel =
      ratio === null ? 'unresolved_sensitivity' : 'boundary_aware_interval';
    const bucket = chooseBucket(depClass, covLevel);

    props.push({
      propositionId: propId,
      title: `${planet} Shadbala Capacity (BPHS Uncapped Ratio=${ratio ?? 'N/A'})`,
      domain: 'intrinsic_capacity',
      indexFamily: 'PHI',
      subjectEntityId: `planet:${planet}`,
      statement: `${planet} canonical BPHS Shadbala ratio=${ratio ?? 'missing'}.`,
      bucket,
      dependabilityClass: depClass,
      coverageLevel: covLevel,
      methodology: {
        frame: 'vedic_lahiri',
        conventionTags: [
          'shadbala_bphs_min_rupas',
          ...(isLuminary ? ['issue_3_luminary_cheshta'] : []),
          ...(flipsSun5 ? ['issue_5_sun_5_0_vs_6_5_reversal'] : []),
        ],
        ruleVariant: 'canonical_bphs_shadbala',
      },
      evidenceIds: lin?.sourceEvidenceIds ?? [],
      sevenDimDependability: lin?.sevenDimensions ?? mapQ01DependabilityToQ08({
        q01Dep: null,
        birthProfile,
        taintedCount: isLuminary ? 1 : 0,
        totalCount: 1,
        issueNumbers: isLuminary ? [3] : [],
        boundaryExposedCount: 0,
        hasBoundaryUnknown: !birthProfile.plausibleTimeInterval.known,
        computationalDiscrepancyCount: 0,
      }),
      conditions: [
        ...(isLuminary ? ['Conditional on luminary Cheshta convention (Issue #3)'] : []),
        ...(flipsSun5 ? ['Pass/fail flips under Sun 5.0R vs 6.5R (Issue #5)'] : []),
      ],
      sensitivityReasons: lin?.propagationPaths.map((p) => p.reason) ?? [],
      dependencyRefs: {
        mandatoryRefs: [],
        alternativeRefs: [],
        unaffectedRefs: [],
      },
      eligibility: {
        analyticalAllowed: ratio !== null,
        consumerCaveatedOnly: true,
        requiresExplicitCaveat: true,
        empiricalStatus: 'not_validated',
      },
    });
  }

  // 3. Configurations from Q05-Q06 + Dependency Reliability
  if (q05q06Output) {
    for (const cfg of q05q06Output.foundation.configurations) {
      const depRec = dependencyReliability.find((d) => d.targetId === cfg.configurationId);
      const depClass = depRec?.outcomeDependabilityClass ?? 'conditional';
      const covLevel: Q08CoverageLevel =
        depClass === 'indeterminate'
          ? 'unresolved_sensitivity'
          : birthProfile.plausibleTimeInterval.known
          ? 'boundary_aware_interval'
          : 'sampled_scenario_stability';
      const bucket = chooseBucket(depClass, covLevel);
      const lin =
        lineageReport.recordsByFindingId[`ysi:${cfg.configurationId}`] ??
        lineageReport.recordsByFindingId[`dsi:${cfg.configurationId}`];

      props.push({
        propositionId: `config:${cfg.configurationId}`,
        title: `${cfg.name} (${cfg.qualificationState})`,
        domain: cfg.polarClass === 'dosha' ? 'dosha_configuration' : 'yoga_configuration',
        indexFamily: cfg.polarClass === 'dosha' ? 'DSI' : 'YSI',
        subjectEntityId: cfg.configurationId,
        statement: `${cfg.name} is ${cfg.qualificationState} (purity=${cfg.purityClass}).`,
        bucket,
        dependabilityClass: depClass,
        coverageLevel: covLevel,
        methodology: {
          frame: 'vedic_lahiri',
          conventionTags: [cfg.configurationKind, cfg.purityClass],
          ruleVariant: cfg.localVerification.pathwayMatches.map((m) => m.pathwayId).join('+') || cfg.configurationKind,
        },
        evidenceIds: cfg.sourceEvidenceIds,
        sevenDimDependability: lin?.sevenDimensions ?? mapQ01DependabilityToQ08({
          q01Dep: null,
          birthProfile,
          taintedCount: 0,
          totalCount: 1,
          issueNumbers: [],
          boundaryExposedCount: 0,
          hasBoundaryUnknown: !birthProfile.plausibleTimeInterval.known,
          computationalDiscrepancyCount: 0,
        }),
        conditions: [depRec?.rationale ?? 'Evaluated under canonical K05/Q05-Q06 qualification rules.'],
        sensitivityReasons:
          depRec?.downgradedBySensitiveMandatoryIds.map((id) => `Mandatory prerequisite sensitive: ${id}`) ?? [],
        dependencyRefs: {
          mandatoryRefs: depRec?.downgradedBySensitiveMandatoryIds ?? [],
          alternativeRefs: depRec?.activeRobustAlternativeIds ?? [],
          unaffectedRefs: depRec?.optionalOrUnrelatedIsolatedIds ?? [],
        },
        eligibility: {
          analyticalAllowed: cfg.qualificationState !== 'indeterminate',
          consumerCaveatedOnly: bucket !== 'A_robust_core',
          requiresExplicitCaveat: bucket !== 'A_robust_core',
          empiricalStatus: 'not_validated',
        },
      });
    }
  }

  const bucketA = props.filter((p) => p.bucket === 'A_robust_core');
  const bucketB = props.filter((p) => p.bucket === 'B_stable_and_conditional');
  const bucketC = props.filter((p) => p.bucket === 'C_sensitive');
  const bucketD = props.filter((p) => p.bucket === 'D_indeterminate');

  const allPropositionsById: Record<string, Q08RobustCoreProposition> = {};
  for (const p of props) {
    allPropositionsById[p.propositionId] = p;
  }

  const robustNatalCore: Q08RobustNatalCore = {
    coreId: buildQ01DeterministicRecordId('q08core', [
      chartVersion,
      String(bucketA.length),
      String(bucketB.length),
      String(bucketC.length),
      String(bucketD.length),
    ]),
    chartVersion,
    replacesNatalChart: false,
    bucketA_robust_core: bucketA,
    bucketB_stable_and_conditional: bucketB,
    bucketC_sensitive: bucketC,
    bucketD_indeterminate: bucketD,
    countsByBucket: {
      A_robust_core: bucketA.length,
      B_stable_and_conditional: bucketB.length,
      C_sensitive: bucketC.length,
      D_indeterminate: bucketD.length,
    },
    allPropositionsById,
    empiricalStatus: 'not_validated',
  };

  // Dual Views: Robust vs Comprehensive without auto-override (QC-L13)
  const robustIncluded = props.filter(
    (p) =>
      p.bucket === 'A_robust_core' ||
      (p.bucket === 'B_stable_and_conditional' && p.dependabilityClass === 'stable')
  );
  const robustIncludedIds = new Set(robustIncluded.map((p) => p.propositionId));
  const withheldProps = props.filter((p) => !robustIncludedIds.has(p.propositionId));

  const withheldSummaryReasons: Record<string, string> = {};
  const divergences: Q08ViewDivergenceRecord[] = [];
  for (const p of withheldProps) {
    const reason =
      p.bucket === 'C_sensitive'
        ? `Withheld from Robust primary claims: sensitive (${p.sensitivityReasons[0] ?? 'boundary/scenario exposed'}).`
        : p.bucket === 'D_indeterminate'
        ? `Withheld from Robust primary claims: indeterminate (${p.sensitivityReasons[0] ?? 'unknown uncertainty / missing prerequisite'}).`
        : `Conditional in Comprehensive view only (${p.conditions[0] ?? 'methodological/prerequisite conditional'}).`;
    withheldSummaryReasons[p.propositionId] = reason;
    divergences.push({
      propositionId: p.propositionId,
      title: p.title,
      inRobustView: false,
      inComprehensiveView: true,
      bucket: p.bucket,
      divergenceReason: reason,
      autoOverrideApplied: false,
      bothViewsPreserved: true,
    });
  }

  const dualViews: Q08DualAnalyticalViews = {
    robustView: {
      viewId: 'q08_robust_view',
      inclusionPolicy: 'bucket_A_and_verified_B_only',
      includedPropositionIds: robustIncluded.map((p) => p.propositionId),
      withheldFromPrimaryClaimIds: withheldProps.map((p) => p.propositionId),
      propositions: robustIncluded,
      withheldSummaryReasons,
    },
    comprehensiveView: {
      viewId: 'q08_comprehensive_view',
      inclusionPolicy: 'all_A_B_C_D_with_explicit_dependability',
      includedPropositionIds: props.map((p) => p.propositionId),
      propositions: props,
    },
    divergences,
    autoOverrideBlocked: true,
    empiricalStatus: 'not_validated',
  };

  return { robustNatalCore, dualViews };
}

export function toQ07OverlayInput(params: {
  q08RunId: string;
  stressTesting: Q08StressTestEvaluation;
  lineageReport: Q08EvidenceLineageDependabilityReport;
  boundaryMap: Q08BoundarySensitivityMap;
  q07Output?: Q07ComparativeAndCompositeOutput | null;
}): Q07OptionalQ08OverlayInput {
  const { q08RunId, stressTesting, lineageReport, boundaryMap, q07Output = null } = params;
  const dependabilityOverridesBySubject: Record<string, PropagatedTrustLevel> = {};
  const scenarioRankRangeOverrides: Record<
    string,
    {
      minRank: number;
      maxRank: number;
      unstableUnderBirthTimePerturbation?: boolean;
      robustCoreTag?: string;
    }
  > = {};

  for (const subj of PLANETARY_STATE_SUBJECTS) {
    const phiCap = lineageReport.recordsByFindingId[`phi:${subj}:shadbala_capacity`];
    const d1Rec = lineageReport.recordsByFindingId[`d1_coordinates:${subj}`];
    const trust = phiCap?.lineageTrustCeiling ?? d1Rec?.lineageTrustCeiling ?? 'usable';
    dependabilityOverridesBySubject[subj] = trust;
    dependabilityOverridesBySubject[`planet:${subj}`] = trust;
  }

  // Flag scenario ranking instability whenever boundary exposed or flips observed (e.g., Issue #1, #5, time offsets)
  if (q07Output) {
    for (const env of q07Output.sharedComparativeFoundation.envelopes) {
      env.q01RankingResult.orderedGroups.forEach((group, idx) => {
        const baselineRank = idx + 1;
        for (const entityId of group) {
          const plain = entityId.replace(/^planet:|^ascendant:|^house:/, '');
          const isExposed = boundaryMap.exposedSubjects.includes(plain);
          const propStab = stressTesting.propositionStabilityById[`d1_coordinates:${plain}`];
          const sunFlips =
            plain === 'Sun' &&
            env.comparisonId.includes('shadbala') &&
            stressTesting.scenarioDeltas.some((d) =>
              d.analyticalChanges.changedConfigurations.some((c) => c.configId === 'issue_5_sun_min_threshold')
            );
          const h1Issue1Flips =
            entityId === 'house:H1' &&
            env.comparisonId.includes('bhavabala') &&
            stressTesting.scenarioDeltas.some((d) =>
              d.analyticalChanges.changedConfigurations.some((c) => c.configId === 'issue_1_h1_bhavadhipati')
            );

          if (isExposed || sunFlips || h1Issue1Flips || (propStab && propStab.flippedInScenarioIds.length > 0)) {
            scenarioRankRangeOverrides[entityId] = {
              minRank: Math.max(1, baselineRank - 1),
              maxRank: baselineRank + 1,
              unstableUnderBirthTimePerturbation:
                isExposed || Boolean(propStab && propStab.flippedInScenarioIds.length > 0),
              robustCoreTag: isExposed ? 'bucket_C_sensitive' : 'bucket_B_conditional',
            };
          }
        }
      });
    }
  }

  return {
    q08RunId,
    dependabilityOverridesBySubject,
    scenarioRankRangeOverrides,
  };
}

export function buildCrossIndexDependabilityOverlay(params: {
  q08RunId: string;
  k01ToK07Bundle: AnalyticalKernelK01ToK07Bundle;
  q02Output: Q02FullDiagnosticOutput;
  q03Output?: Q03FullDiagnosticOutput | null;
  q04Output?: Q04FullDiagnosticOutput | null;
  q05q06Output?: Q05Q06CombinedPackageResult | null;
  q07Output?: Q07ComparativeAndCompositeOutput | null;
  lineageReport: Q08EvidenceLineageDependabilityReport;
  boundaryMap: Q08BoundarySensitivityMap;
  stressTesting: Q08StressTestEvaluation;
  robustNatalCore: Q08RobustNatalCore;
}): Q08CrossIndexDependabilityOverlay {
  const {
    q08RunId,
    k01ToK07Bundle,
    q02Output,
    q03Output = null,
    q04Output = null,
    q05q06Output = null,
    q07Output = null,
    lineageReport,
    boundaryMap,
    stressTesting,
    robustNatalCore,
  } = params;

  const families: readonly Q08OverlayTargetFamily[] = [
    'PHI',
    'NCI',
    'AHI',
    'PAI',
    'YSI',
    'DSI',
    'HOUSE_PROFILES',
    'RANKINGS',
    'COMPOSITE_CANDIDATES',
    'K06_STRUCTURAL',
  ];

  const byFamily = {} as Record<Q08OverlayTargetFamily, Q08OverlaySubjectAnnotation[]>;
  for (const f of families) byFamily[f] = [];

  const mkAnn = (spec: {
    family: Q08OverlayTargetFamily;
    subjectId: string;
    trust: PropagatedTrustLevel;
    depClass: Q08DependabilityClass;
    cov: Q08CoverageLevel;
    caveats: string[];
    issueIds?: number[];
  }): Q08OverlaySubjectAnnotation => {
    const bucket = chooseBucket(spec.depClass, spec.cov);
    return {
      overlayId: buildQ01DeterministicRecordId('q08ovl', [spec.family, spec.subjectId, bucket]),
      family: spec.family,
      subjectId: spec.subjectId,
      lineageTrustCeiling: spec.trust,
      dependabilityClass: spec.depClass,
      coverageLevel: spec.cov,
      robustCoreBucket: bucket,
      boundaryExposed: boundaryMap.exposedSubjects.includes(spec.subjectId.replace(/^planet:|^ascendant:/, '')),
      methodologicalCaveatIds: spec.issueIds ?? [],
      caveats: spec.caveats,
      q08Tag: `${bucket}:${spec.depClass}:${spec.cov}`,
      originalNumericScoresUnscaled: true,
      canonicalCompositeValuePreservedNull: true,
    };
  };

  // PHI
  for (const p of Q02_CLASSICAL_PLANETS) {
    const lin = lineageReport.recordsByFindingId[`phi:${p}:shadbala_capacity`];
    const prop = robustNatalCore.allPropositionsById[`phi:${p}:shadbala_capacity`];
    byFamily.PHI.push(
      mkAnn({
        family: 'PHI',
        subjectId: `planet:${p}`,
        trust: lin?.lineageTrustCeiling ?? 'provisional',
        depClass: prop?.dependabilityClass ?? 'conditional',
        cov: prop?.coverageLevel ?? 'boundary_aware_interval',
        caveats: prop?.sensitivityReasons ?? [],
        issueIds: p === 'Sun' ? [3, 5] : p === 'Moon' ? [3] : [],
      })
    );
  }

  // NCI
  for (const n of Q02_LUNAR_NODES) {
    const lin = lineageReport.recordsByFindingId[`nci:${n}`];
    const stab = stressTesting.propositionStabilityById[`d1_coordinates:${n}`];
    byFamily.NCI.push(
      mkAnn({
        family: 'NCI',
        subjectId: `planet:${n}`,
        trust: lin?.lineageTrustCeiling ?? 'usable',
        depClass: stab?.dependabilityClass ?? 'conditional',
        cov: stab?.coverageLevel ?? 'sampled_scenario_stability',
        caveats: ['Issue #7: True vs Mean node convention preserved separately.'],
        issueIds: [7],
      })
    );
  }

  // AHI
  if (q03Output) {
    const lin = lineageReport.recordsByFindingId['ahi:Ascendant:positional'];
    const stab = stressTesting.propositionStabilityById['d1_coordinates:Ascendant'];
    byFamily.AHI.push(
      mkAnn({
        family: 'AHI',
        subjectId: 'ascendant:Ascendant',
        trust: lin?.lineageTrustCeiling ?? 'provisional',
        depClass: stab?.dependabilityClass ?? 'conditional',
        cov: stab?.coverageLevel ?? 'unresolved_sensitivity',
        caveats: stab?.sensitivityReasons ?? [],
        issueIds: [1, 6],
      })
    );
  }

  // PAI
  if (q04Output) {
    for (const s of Q04_ELIGIBLE_PLANETARY_SUBJECTS) {
      const lin = lineageReport.recordsByFindingId[`pai:${s}`];
      const stab = stressTesting.propositionStabilityById[`d1_coordinates:${s}`];
      byFamily.PAI.push(
        mkAnn({
          family: 'PAI',
          subjectId: `planet:${s}`,
          trust: lin?.lineageTrustCeiling ?? 'usable',
          depClass: stab?.dependabilityClass ?? 'stable',
          cov: stab?.coverageLevel ?? 'sampled_scenario_stability',
          caveats: stab?.sensitivityReasons ?? [],
        })
      );
    }
  }

  // YSI & DSI
  if (q05q06Output) {
    for (const yp of Object.values(q05q06Output.dimensionsAndComparison.yogaProfiles)) {
      const prop = robustNatalCore.allPropositionsById[`config:${yp.configurationId}`];
      byFamily.YSI.push(
        mkAnn({
          family: 'YSI',
          subjectId: yp.configurationId,
          trust: yp.dependability.overallDependabilityCeiling,
          depClass: prop?.dependabilityClass ?? 'conditional',
          cov: prop?.coverageLevel ?? 'sampled_scenario_stability',
          caveats: prop?.sensitivityReasons ?? [],
        })
      );
    }
    for (const dp of Object.values(q05q06Output.dimensionsAndComparison.doshaProfiles)) {
      const prop = robustNatalCore.allPropositionsById[`config:${dp.configurationId}`];
      byFamily.DSI.push(
        mkAnn({
          family: 'DSI',
          subjectId: dp.configurationId,
          trust: dp.dependability.overallDependabilityCeiling,
          depClass: prop?.dependabilityClass ?? 'conditional',
          cov: prop?.coverageLevel ?? 'sampled_scenario_stability',
          caveats: prop?.sensitivityReasons ?? [],
        })
      );
    }
  }

  // Q07 House Profiles, Rankings & Composite Candidates
  if (q07Output) {
    for (const h of Q07_HOUSE_NUMBERS) {
      const lin = lineageReport.recordsByFindingId[`house:H${h}:profile`];
      byFamily.HOUSE_PROFILES.push(
        mkAnn({
          family: 'HOUSE_PROFILES',
          subjectId: `house:H${h}`,
          trust: lin?.lineageTrustCeiling ?? 'provisional',
          depClass: h === 1 ? 'conditional' : 'stable',
          cov: 'boundary_aware_interval',
          caveats: ['Issues #1 & #6: Bhavabala provisionality and lord overlap guarded.'],
          issueIds: [1, 6],
        })
      );
    }
    for (const env of q07Output.sharedComparativeFoundation.envelopes) {
      const hasSens = Object.values(
        q07Output.rankingStabilityExplorer.entriesByComparisonId[env.comparisonId] ?? []
      ).some((e) => e.stabilityClass === 'sensitive');
      byFamily.RANKINGS.push(
        mkAnn({
          family: 'RANKINGS',
          subjectId: env.comparisonId,
          trust: env.dependabilitySummary.overallCeiling,
          depClass: hasSens ? 'sensitive' : 'conditional',
          cov: 'sampled_scenario_stability',
          caveats: ['Partial orders, ties, and scenario rank ranges preserved without ordinal distortion.'],
        })
      );
    }
    for (const cm of q07Output.compositeModelInventory) {
      byFamily.COMPOSITE_CANDIDATES.push(
        mkAnn({
          family: 'COMPOSITE_CANDIDATES',
          subjectId: cm.modelKey,
          trust: 'provisional',
          depClass: 'indeterminate',
          cov: 'unresolved_sensitivity',
          caveats: [
            'Q02-R04 & Q02-R06: Canonical composite stays strictly null until external & empirical validation.',
          ],
          issueIds: [1, 3, 4, 5, 6],
        })
      );
    }
  }

  // K06 Structural
  for (const sf of k01ToK07Bundle.k06Structural.findings.slice(0, 64)) {
    byFamily.K06_STRUCTURAL.push(
      mkAnn({
        family: 'K06_STRUCTURAL',
        subjectId: sf.id,
        trust: 'usable',
        depClass: 'conditional',
        cov: 'sampled_scenario_stability',
        caveats: sf.unresolvedConditions,
      })
    );
  }

  const q07OverlayBridge = toQ07OverlayInput({
    q08RunId,
    stressTesting,
    lineageReport,
    boundaryMap,
    q07Output,
  });

  return {
    overlayRunId: buildQ01DeterministicRecordId('q08cross', [q08RunId, robustNatalCore.coreId]),
    readOnly: true,
    originalNumericValuesScaledOrMutated: false,
    confidenceEqualsMagTimesRelBlocked: true,
    familiesCovered: families,
    byFamily,
    q07OverlayBridge,
    empiricalStatus: 'not_validated',
  };
}

// ============================================================================
// 10. Top-Level Orchestrator: evaluateQ08DependabilityAndScenarios
// ============================================================================

export interface EvaluateQ08Options {
  birthInstant?: CanonicalBirthInstant | null;
  birthDataMetadata?: Q08BirthDataIntegrityMetadata | null;
  scenarios?: Q08ScenarioGenerationInput | null;
  usagePolicyTier?: Q01UsagePolicyTier;
  strictNonProvisional?: boolean;
}

export function evaluateQ08DependabilityAndScenarios(params: {
  k01ToK07Bundle: AnalyticalKernelK01ToK07Bundle;
  q02Output: Q02FullDiagnosticOutput;
  q01Output?: Q01FullDiagnosticOutput | null;
  q03Output?: Q03FullDiagnosticOutput | null;
  q04Output?: Q04FullDiagnosticOutput | null;
  q05q06Output?: Q05Q06CombinedPackageResult | null;
  q07Output?: Q07ComparativeAndCompositeOutput | null;
  options?: EvaluateQ08Options;
}): Q08DependabilityAndScenariosResult {
  const {
    k01ToK07Bundle,
    q02Output,
    q01Output = null,
    q03Output = null,
    q04Output = null,
    q05q06Output = null,
    q07Output = null,
    options = {},
  } = params;

  if (!k01ToK07Bundle || !k01ToK07Bundle.k01Repository || !q02Output) {
    throw new Error('Q08 Validation Error: k01ToK07Bundle and q02Output are required.');
  }

  const upstreamPreHash = computeUpstreamHash({
    k01ToK07Bundle,
    q02Output,
    q01Output,
    q03Output,
    q04Output,
    q05q06Output,
    q07Output,
  });

  const baseInstant =
    options.birthInstant ?? k01ToK07Bundle.k01Repository.sourceChart.canonicalBirthInstant;
  const usagePolicyTier = options.usagePolicyTier ?? 'analytical';
  const strictNonProvisional = options.strictNonProvisional ?? false;
  const chartVersion =
    q03Output?.normalizedCanonical?.chartVersion ??
    q04Output?.normalizedCanonical?.chartVersion ??
    q05q06Output?.foundation.chartVersion ??
    k01ToK07Bundle.k01Repository.sourceChart.contractVersion;
  const chartId =
    q03Output?.expandedForensic?.foundationalStructuralProfile?.subjectAndChartVersion?.chartId ??
    k01ToK07Bundle.k01Repository.sourceChart.inputFingerprint;

  // Stage 1: Birth Data Integrity Profile (§20)
  const birthDataIntegrityProfile = buildBirthDataIntegrityProfile({
    instant: baseInstant,
    k01ToK07Bundle,
    metadata: options.birthDataMetadata,
  });

  // Stage 2: Evidence-Specific Lineage Dependability Q02-R05 (§§18–19)
  const evidenceLineageDependability = evaluateEvidenceLineageDependability({
    k01ToK07Bundle,
    q02Output,
    q03Output,
    q04Output,
    q05q06Output,
    q07Output,
    birthProfile: birthDataIntegrityProfile,
  });

  // Stage 3: Offline Plausible Scenario Generation (§21)
  const scenarioGeneration = generateOfflinePlausibleScenarios({
    baseInstant,
    k01ToK07Bundle,
    birthProfile: birthDataIntegrityProfile,
    scenarioInput: options.scenarios,
  });

  // Stage 4: Boundary Sensitivity Map (§22)
  const boundarySensitivityMap = buildBoundarySensitivityMap({
    k01ToK07Bundle,
    q02Output,
    q05q06Output,
    birthProfile: birthDataIntegrityProfile,
    scenarios: scenarioGeneration.scenarios,
  });

  // Stage 5: Stress Testing, Coverage & Safeguards (§§23–25)
  const stressTesting = runQ08StressTesting({
    k01ToK07Bundle,
    q02Output,
    q05q06Output,
    q07Output,
    birthProfile: birthDataIntegrityProfile,
    scenarioGen: scenarioGeneration,
    boundaryMap: boundarySensitivityMap,
  });

  // Stage 6: Dependency-Aware Reliability (§26)
  const dependencyReliability = evaluateDependencyAwareReliability({
    k01ToK07Bundle,
    q03Output,
    q05q06Output,
    stressTesting,
    boundaryMap: boundarySensitivityMap,
  });

  // Stage 7: Methodological vs Computational Separation (§27)
  const methodologicalVsComputational = evaluateMethodologicalVsComputationalStability({
    k01ToK07Bundle,
    q02Output,
  });

  // Stage 8: Robust Natal Core & Dual Analytical Views (§§28–29)
  const { robustNatalCore, dualViews } = buildRobustNatalCoreAndDualViews({
    chartVersion,
    birthProfile: birthDataIntegrityProfile,
    lineageReport: evidenceLineageDependability,
    boundaryMap: boundarySensitivityMap,
    stressTesting,
    dependencyReliability,
    q02Output,
    q03Output,
    q05q06Output,
  });

  const q08RunId = buildQ01DeterministicRecordId('q08run', [
    k01ToK07Bundle.sourceInputFingerprint,
    birthDataIntegrityProfile.profileId,
    stressTesting.sharedBaselineCacheFingerprint,
  ]);

  // Stage 9: Cross-Index Dependability Overlay + Q07 Overlay Bridge (§30)
  const crossIndexOverlay = buildCrossIndexDependabilityOverlay({
    q08RunId,
    k01ToK07Bundle,
    q02Output,
    q03Output,
    q04Output,
    q05q06Output,
    q07Output,
    lineageReport: evidenceLineageDependability,
    boundaryMap: boundarySensitivityMap,
    stressTesting,
    robustNatalCore,
  });

  // Keep lint happy if q01Output was optional reference
  if (q01Output && !q01Output.sourceInputFingerprint) {
    throw new Error('Q08 Validation Error: q01Output missing sourceInputFingerprint.');
  }

  // Post-execution SHA-256 immutability proof
  const upstreamPostHash = computeUpstreamHash({
    k01ToK07Bundle,
    q02Output,
    q01Output,
    q03Output,
    q04Output,
    q05q06Output,
    q07Output,
  });

  if (upstreamPreHash !== upstreamPostHash) {
    throw new Error(
      'Q08 Immutability Violation (QC-L14): upstream natal chart or K01–Q07 state mutated.'
    );
  }

  return {
    schemaVersion: Q08_SCHEMA_VERSION,
    engineVersion: Q08_ENGINE_VERSION,
    pipelineVersion: Q08_PIPELINE_VERSION,
    q08RunId,
    chartId,
    chartVersion,
    sourceInputFingerprint: sha256Hex(
      `${upstreamPreHash}|${birthDataIntegrityProfile.profileId}|${usagePolicyTier}`
    ),
    usagePolicyTier,
    strictNonProvisional,

    canonicalCompositePhi: null,
    canonicalCompositeNci: null,
    canonicalCompositeAhi: null,
    canonicalCompositePai: null,
    canonicalCompositeYsi: null,
    canonicalCompositeDsi: null,
    canonicalCompositeHouse: null,
    compositeAuthorized: false,
    empiricalStatus: 'not_validated',

    evidenceLineageDependability,
    birthDataIntegrityProfile,
    scenarioGeneration,
    boundarySensitivityMap,
    stressTesting,
    dependencyReliability,
    methodologicalVsComputational,
    robustNatalCore,
    dualViews,
    crossIndexOverlay,

    upstreamImmutabilityVerified: true,
    upstreamPreHash,
    upstreamPostHash,
    zeroNodeBuiltins: true,
    zeroLlmCalls: true,
    zeroLiveApiCalls: true,
    zeroDatabaseWrites: true,
    synchronousChatRecomputationBlocked: true,
    confidenceEqualsMagTimesRelBlocked: true,
    governingLawsEnforced: Q08_GOVERNING_LAWS,
    acceptanceCriteriaCovered: Q08_ACCEPTANCE_CRITERIA,
    upstreamReferences: {
      q02DimsCount: 5,
      q03DimsCount: q03Output ? 8 : 0,
      q04DimsCount: q04Output ? 10 : 0,
      q05DimsCount: q05q06Output ? 7 : 0,
      q06DimsCount: q05q06Output ? 7 : 0,
      q07HousesChecked: q07Output ? [...Q07_HOUSE_NUMBERS] : [],
      k06DimsCount: 16,
      k05QualStatesIncluded: q05q06Output
        ? Array.from(new Set(q05q06Output.foundation.configurations.map((c) => c.qualificationState)))
        : [],
    },
  };
}
