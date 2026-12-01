/**
 * CosmicCouncil Proprietary Analytical Intelligence Kernel — K05 Mechanisms Engine (I02–I14, §17, §18)
 *
 * Pure TypeScript / Web-standard implementation (zero Node built-ins; Cloudflare Workers safe).
 * Zero LLM calls, zero live API calls, zero DB writes, zero input mutation.
 *
 * Implements:
 *  - §17 Degree-Based Interaction Sensitivity (shortestCircularArcDeg, exact vs wide orb distinction,
 *       Sandhi/Gandanta/divisional boundaries, R07 uncalibrated synthetic curve probes only)
 *  - §18 Planet / Luminary / Node / Ascendant Specific Interaction Profiles (strictly excludes
 *       Shadbala/BAV/combustion/war from Rahu, Ketu, Ascendant)
 *  - Mechanisms I02–I14 (excluding I05/I06/I10/I14 cross-checks completed cleanly alongside config/cycle engine)
 */

import {
  BPHS_DEBILITATION_DEGREES,
  BPHS_EXALTATION_DEGREES,
} from '../v2Engine/canonicalStrength/shadbala/sthanaBala';
import { getNakshatraAndSubs, SIGNS, SIGN_LORDS } from '../jyotishMath';
import { shortestCircularArcDeg } from '../v2Engine/canonicalStrength/mathematicalPrimitives';
import { sha256Hex } from './lineage';
import {
  buildPackage05RecordId,
  PACKAGE05_CONTRACT_VERSION,
  type AnalyticalExecutionStatus,
  type Package05RecordEnvelope,
} from './package05Types';
import type {
  I02IndependentContributionRecord,
  I02RejectedOverlapEntry,
  I03ReinforcementRecord,
  I04AttenuationRecord,
  I05CancellationVsI06CompensationRecord,
  I07TransformationRecord,
  I08LimitationRecord,
  I09ConditionalActivationRecord,
  I11SynergyRecord,
  I12SaturationRecord,
  I13CompetitionChannel,
  I13CompetitionProfile,
  InteractionCandidateOperation,
  K05BoundarySensitivityRecord,
  K05DegreePairSensitivityRecord,
  K05DegreeProximityBand,
  K05DegreeResponseSyntheticProbe,
  K05DegreeSensitivityBundle,
  K05ExaltationDebilitationDistanceRecord,
  K05KinematicAndLunarPhaseRecord,
  K05ModelSensitivityRecord,
  K05NakshatraBoundaryProximityRecord,
  K05NeechaBhangaAuditRecord,
  K05NeechaBhangaRuleResult,
  K05QualificationReport,
  K05SubjectClass,
  K05TargetSubjectProfile,
} from './k05Types';
import { getR03InteractionRule } from './r03InteractionRegistry';
import { evaluateRuleMathModel } from './ruleRegistry';
import { evaluateSelectiveUncertainty } from './uncertaintyBridge';
import type { AnalyticalKernelK03AuthorityResult } from './k03Types';
import type { K04RelationalIntelligenceResult } from './k03k04Pipeline';
import {
  PLANETARY_STATE_SUBJECTS,
  type AnalyticalEvidenceRepository,
  type AnalyticalKernelK02StateResult,
  type CanonicalEvidenceObject,
  type EvidenceEntityRef,
  type PlanetaryStateSubjectName,
  type PropagatedTrustLevel,
} from './types';

function makeEnvelope(params: {
  ruleId: string;
  targetEntityId: string;
  evidenceIds: string[];
  authorityRecordIds?: string[];
  chartVersion: string;
  trustCeiling: PropagatedTrustLevel;
  executionStatus: AnalyticalExecutionStatus;
  limitations: string[];
  sandhiOrBoundaryRisk?: boolean;
  birthTimeSensitive?: boolean;
  extraKey?: string;
}): Package05RecordEnvelope {
  return {
    schemaVersion: PACKAGE05_CONTRACT_VERSION,
    recordId: buildPackage05RecordId('K05', params.ruleId, params.targetEntityId, params.extraKey),
    capability: 'K05',
    ruleId: params.ruleId,
    evidenceIds: Array.from(new Set(params.evidenceIds)).sort((a, b) => a.localeCompare(b)),
    relationshipIds: [],
    authorityRecordIds: Array.from(new Set(params.authorityRecordIds ?? [])).sort((a, b) =>
      a.localeCompare(b)
    ),
    parentFindingIds: [],
    chartVersion: params.chartVersion,
    independenceGroups: [],
    dependencyLineage: [],
    sensitivity: {
      birthTimeSensitive: params.birthTimeSensitive === true,
      sandhiOrBoundaryRisk: params.sandhiOrBoundaryRisk === true,
      conventionSensitive: params.trustCeiling === 'provisional',
      reasons: params.limitations,
    },
    verification: {
      computational: params.trustCeiling === 'blocked' ? 'unavailable' : 'verified_internal',
      methodological: params.trustCeiling === 'provisional' ? 'contested_or_uncalibrated' : 'classical_standard',
      empirical: 'not_validated',
    },
    executionStatus: params.executionStatus,
    limitations: params.limitations,
    empiricalStatus: 'not_validated',
  };
}

function getEntityRef(subject: PlanetaryStateSubjectName): EvidenceEntityRef {
  return {
    type: subject === 'Ascendant' ? 'ascendant' : 'planet',
    id: subject === 'Ascendant' ? 'ascendant:Ascendant' : `planet:${subject}`,
    name: subject,
  };
}

function getMeasurementValue(
  ev: CanonicalEvidenceObject | undefined,
  metric: string
): string | number | boolean | null {
  if (!ev) return null;
  const m = ev.measurements.find((item) => item.metric === metric);
  return m ? m.value : null;
}

function getNumMeasurement(ev: CanonicalEvidenceObject | undefined, metric: string): number | null {
  const v = getMeasurementValue(ev, metric);
  return typeof v === 'number' && Number.isFinite(v) ? v : null;
}

function getBoolMeasurement(ev: CanonicalEvidenceObject | undefined, metric: string): boolean | null {
  const v = getMeasurementValue(ev, metric);
  return typeof v === 'boolean' ? v : null;
}

function getStrMeasurement(ev: CanonicalEvidenceObject | undefined, metric: string): string | null {
  const v = getMeasurementValue(ev, metric);
  return typeof v === 'string' ? v : null;
}

function getSubjectClass(subject: PlanetaryStateSubjectName): K05SubjectClass {
  if (subject === 'Sun' || subject === 'Moon') return 'luminary';
  if (subject === 'Rahu' || subject === 'Ketu') return 'lunar_node';
  if (subject === 'Ascendant') return 'ascendant';
  return 'tara_graha';
}

function classifyProximityBand(
  arcDeg: number,
  kind: K05DegreePairSensitivityRecord['interactionKind']
): K05DegreeProximityBand {
  if (kind === 'd1_same_sign_conjunction') {
    if (arcDeg <= 1.0) return 'tight_exact_conjunction';
    if (arcDeg <= 5.0) return 'close_conjunction';
    if (arcDeg <= 15.0) return 'moderate_sign_co_occupancy';
    return 'wide_sign_co_occupancy';
  }
  return arcDeg <= 3.0 ? 'aspect_tight_orb' : 'aspect_wide_orb';
}

export interface K05MechanismsBundleOutput {
  targetProfiles: {
    byEntityId: Record<string, K05TargetSubjectProfile>;
    list: K05TargetSubjectProfile[];
  };
  degreeSensitivityRecords: K05DegreeSensitivityBundle;
  independentContributionRecords: I02IndependentContributionRecord[];
  reinforcementRecords: I03ReinforcementRecord[];
  attenuationRecords: I04AttenuationRecord[];
  cancellationVsCompensationRecords: I05CancellationVsI06CompensationRecord[];
  neechaBhangaAudit: K05NeechaBhangaAuditRecord[];
  transformationRecords: I07TransformationRecord[];
  limitationRecords: I08LimitationRecord[];
  conditionalActivationRecords: I09ConditionalActivationRecord[];
  synergyRecords: I11SynergyRecord[];
  saturationRecords: I12SaturationRecord[];
  competitionProfiles: I13CompetitionProfile[];
  modelSensitivityRecords: K05ModelSensitivityRecord[];
  candidateOperations: InteractionCandidateOperation[];
}

export function evaluateK05Mechanisms(params: {
  k01Repo: AnalyticalEvidenceRepository;
  k02State: AnalyticalKernelK02StateResult;
  k03Authority: AnalyticalKernelK03AuthorityResult;
  k04Relational: K04RelationalIntelligenceResult;
  qualificationReport: K05QualificationReport;
  strictNonProvisional: boolean;
  syntheticDegreeProbeOrbsDeg?: ReadonlyArray<{ orbDeg: number; orbLimitDeg: number }>;
  syntheticCompetitionProbes?: ReadonlyArray<{
    targetEntity: EvidenceEntityRef;
    unit: string;
    strengthSumS: number;
    challengeSumC: number;
  }>;
}): K05MechanismsBundleOutput {
  const {
    k01Repo,
    k02State,
    k03Authority,
    k04Relational,
    qualificationReport,
    strictNonProvisional,
    syntheticDegreeProbeOrbsDeg,
    syntheticCompetitionProbes,
  } = params;

  const chartVersion = k01Repo.sourceChart.sourceSchemaVersion || 'k01.1.0';
  const ac6ByEvidenceId = new Set<string>(
    k03Authority.cearRecords.filter((c) => c.authorityClassification === 'AC6').map((c) => c.evidenceId)
  );
  const ac5ByEvidenceId = new Set<string>(
    k03Authority.cearRecords.filter((c) => c.authorityClassification === 'AC5').map((c) => c.evidenceId)
  );

  // Build quick lookup maps for D1 coordinates, signs, dignities, operating conditions
  const d1LonBySubject = new Map<
    PlanetaryStateSubjectName,
    { lon: number; degInSign: number | null; sign: string | null; house: number | null; evidenceId: string }
  >();
  for (const subj of PLANETARY_STATE_SUBJECTS) {
    const posEv = k01Repo.natalEvidence.find(
      (e) =>
        e.subject.id === subj &&
        e.frame === 'vedic_lahiri' &&
        (e.observation.code === 'VEDIC_D1_PLANET_LONGITUDE' ||
          e.observation.code === 'VEDIC_D1_ASCENDANT_SIGN') &&
        e.verification.propagatedTrust !== 'blocked'
    );
    const signEv = k01Repo.natalEvidence.find(
      (e) =>
        e.subject.id === subj &&
        e.frame === 'vedic_lahiri' &&
        (e.observation.code === 'VEDIC_D1_SIGN_HOUSE_PLACEMENT' ||
          e.observation.code === 'VEDIC_D1_ASCENDANT_SIGN') &&
        e.verification.propagatedTrust !== 'blocked'
    );
    const lon = getNumMeasurement(posEv, 'longitude_deg') ?? getNumMeasurement(signEv, 'longitude_deg');
    const degInSign =
      getNumMeasurement(posEv, 'degree_in_sign') ??
      getNumMeasurement(signEv, 'degree_in_sign') ??
      (lon !== null ? Number((lon % 30).toFixed(4)) : null);
    const sign = getStrMeasurement(signEv, 'sign') ?? getStrMeasurement(posEv, 'sign');
    const house = getNumMeasurement(signEv, 'house');
    if (lon !== null) {
      d1LonBySubject.set(subj, {
        lon,
        degInSign,
        sign,
        house,
        evidenceId: (posEv ?? signEv)!.evidenceId,
      });
    } else if (signEv) {
      d1LonBySubject.set(subj, {
        lon: NaN,
        degInSign,
        sign,
        house,
        evidenceId: signEv.evidenceId,
      });
    }
  }

  const d1Frame = k04Relational.dispositorAnalysis.frames['vedic_lahiri'];
  const candidateOperations: InteractionCandidateOperation[] = [];
  const pushPmlCandidate = (op: Omit<InteractionCandidateOperation, 'candidateKey'>) => {
    const candidateKey = `cand_${sha256Hex(
      `${op.ruleId}|${op.mechanism}|${op.sourceEntity.id}|${op.targetEntity.id}|${op.targetProperty}|${op.categoricalOutcome}`
    ).slice(0, 16)}`;
    candidateOperations.push({ candidateKey, ...op });
  };

  // ============================================================================
  // A. §18 Subject-Specific Target Profiles (Planets, Luminaries, Nodes, Ascendant)
  // ============================================================================
  const profileById: Record<string, K05TargetSubjectProfile> = {};
  const profileList: K05TargetSubjectProfile[] = [];

  for (const subject of PLANETARY_STATE_SUBJECTS) {
    const subjClass = getSubjectClass(subject);
    const entityRef = getEntityRef(subject);
    const k02Subj = k02State.subjectStates[subject];
    const d1Info = d1LonBySubject.get(subject);
    const depProf = d1Frame?.subjectProfiles?.[subject];
    const isClassical7 = subjClass === 'luminary' || subjClass === 'tara_graha';
    const isTaraGraha = subjClass === 'tara_graha';

    const ruleId =
      subjClass === 'luminary'
        ? 'R03_SUBJ_LUMINARY_RULE'
        : subjClass === 'tara_graha'
        ? 'R03_SUBJ_TARA_GRAHA_MODIFICATION'
        : subjClass === 'lunar_node'
        ? 'R03_SUBJ_NODAL_AGENTIC_RULE'
        : 'R03_SUBJ_ASCENDANT_REFERENCE_RULE';

    const provisionalFlags: string[] = [];
    const interactionNotes: string[] = [];
    const excludedMetrics: string[] = [];

    if (subject === 'Sun') {
      provisionalFlags.push('sun_5_vs_6_5_rupa_minimum_convention_contested');
      excludedMetrics.push('solar_combustion', 'graha_yuddha');
      interactionNotes.push('Sun is the combusting luminary and cannot undergo solar combustion or Graha Yuddha.');
    } else if (subject === 'Moon') {
      provisionalFlags.push('moon_cheshta_methodologically_provisional');
      excludedMetrics.push('graha_yuddha');
      interactionNotes.push('Moon exempt from planetary war (Graha Yuddha); Cheshta held provisional per Package 04 Issue #3.');
    } else if (subjClass === 'lunar_node') {
      excludedMetrics.push('shadbala', 'ashtakavarga_bav', 'solar_combustion', 'graha_yuddha');
      interactionNotes.push(
        `${subject} is a Chhaya Graha: zero Shadbala/BAV/combustion/war; interacts via sign dispositor (${
          depProf?.directDispositorSubject ?? 'unknown'
        }) and close conjunctions.`
      );
    } else if (subjClass === 'ascendant') {
      excludedMetrics.push(
        'shadbala',
        'ashtakavarga_bav',
        'planetary_dignity',
        'solar_combustion',
        'retrogression',
        'graha_yuddha'
      );
      interactionNotes.push(
        'Ascendant (Lagna) is a non-planetary ecliptic anchor; excludes all planetary strength metrics while remaining birth-time / Sandhi sensitive.'
      );
    } else {
      const opEv = k01Repo.natalEvidence.find(
        (e) => e.subject.id === subject && e.observation.code === 'VEDIC_PLANET_OPERATING_CONDITIONS'
      );
      const isRetro = getBoolMeasurement(opEv, 'is_retrograde');
      const isComb = getBoolMeasurement(opEv, 'is_combust');
      const inWar = getBoolMeasurement(opEv, 'in_graha_yuddha');
      if (isRetro) {
        provisionalFlags.push('retrograde_operating_ambiguity_distinct_from_cheshta_scalar');
        interactionNotes.push(`${subject} is retrograde (Vakra); behavioral orientation noted without arbitrary polarity multipliers.`);
      }
      if (isComb) {
        provisionalFlags.push('combustion_attenuation_magnitude_uncalibrated');
        interactionNotes.push(`${subject} experiences solar combustion (Asta).`);
      }
      if (inWar) {
        provisionalFlags.push('graha_yuddha_provisional_convention');
        interactionNotes.push(`${subject} participates in Graha Yuddha (< 1° arc); selective provisional cap propagated.`);
      }
    }

    const subjEvIds = k01Repo.natalEvidence
      .filter((e) => e.subject.id === subject)
      .map((e) => e.evidenceId);
    const trustCeiling = k02Subj?.overlays.reliability.overallTrust ?? 'usable';
    const execStatus: AnalyticalExecutionStatus =
      trustCeiling === 'blocked'
        ? 'blocked_missing_inputs'
        : trustCeiling === 'provisional'
        ? 'partially_executed'
        : 'applicable_and_executed';

    const profile: K05TargetSubjectProfile = {
      entityId: entityRef.id,
      subject,
      subjectClass: subjClass,
      ruleId,
      shadbalaApplicable: isClassical7,
      bavApplicable: isClassical7,
      combustionApplicable: subject !== 'Sun' && isClassical7,
      grahaYuddhaApplicable: isTaraGraha,
      retrogressionMode:
        subjClass === 'lunar_node'
          ? 'always_retrograde_convention'
          : isTaraGraha
          ? 'direct_or_vakra'
          : 'not_applicable',
      d1Sign: d1Info?.sign ?? null,
      d1House: d1Info?.house ?? null,
      d1LongitudeDeg: d1Info && Number.isFinite(d1Info.lon) ? d1Info.lon : null,
      directDispositorSubject: depProf?.directDispositorSubject ?? null,
      provisionalFlags,
      excludedMetrics,
      interactionNotes,
      trustCeiling,
      executionStatus: execStatus,
      envelope: makeEnvelope({
        ruleId,
        targetEntityId: entityRef.id,
        evidenceIds: d1Info ? [d1Info.evidenceId] : subjEvIds.slice(0, 4),
        chartVersion,
        trustCeiling,
        executionStatus: execStatus,
        limitations: provisionalFlags.length > 0 ? provisionalFlags : interactionNotes,
      }),
      empiricalStatus: 'not_validated',
    };

    profileById[entityRef.id] = profile;
    profileList.push(profile);

    // Emit corresponding §18 PML operation matching rule targetProperty cleanly
    const r03Rule = getR03InteractionRule(ruleId);
    pushPmlCandidate({
      ruleId: r03Rule.ruleId,
      ruleVersion: r03Rule.version,
      mechanism: (r03Rule.mechanismCode ?? 'I02'),
      sourceEntity: entityRef,
      targetEntity: entityRef,
      targetEntityKind: subject === 'Ascendant' ? 'ascendant' : subjClass === 'lunar_node' ? 'node' : 'planet',
      targetProperty: r03Rule.targetProperty,
      phaseRank: r03Rule.phaseRank,
      dependencyDepth: r03Rule.dependencyDepth,
      ruleOrder: r03Rule.ruleOrder,
      inputDependencyMode: r03Rule.inputDependencyMode,
      operationClass: r03Rule.operationClass,
      sourceEvidenceIds: d1Info ? [d1Info.evidenceId] : [],
      qualifyingEvidenceIds: d1Info ? [d1Info.evidenceId] : [],
      mathModelRef: r03Rule.mathModelId,
      mutuallyExclusiveWith: [...r03Rule.mutuallyExclusiveWith],
      precedenceOver: [...r03Rule.precedenceOver],
      chartFrame: 'vedic_lahiri',
      description: interactionNotes[0] ?? `Applied ${subjClass} interaction rules for ${subject}.`,
      categoricalOutcome: `${subjClass}_profile_applied`,
      independentSupportOrCompensation: [],
      unresolvedPrerequisites: provisionalFlags,
    });
  }

  // ============================================================================
  // B. §17 Degree-Based Interaction Sensitivity (shortestCircularArcDeg + Boundaries + Synthetic Curves)
  // ============================================================================
  const pairInteractions: K05DegreePairSensitivityRecord[] = [];
  const degRule = getR03InteractionRule('R03_DEG_ORB_SENSITIVITY');

  for (let i = 0; i < PLANETARY_STATE_SUBJECTS.length; i += 1) {
    for (let j = i + 1; j < PLANETARY_STATE_SUBJECTS.length; j += 1) {
      const sA = PLANETARY_STATE_SUBJECTS[i];
      const sB = PLANETARY_STATE_SUBJECTS[j];
      const infoA = d1LonBySubject.get(sA);
      const infoB = d1LonBySubject.get(sB);
      if (!infoA || !infoB || !Number.isFinite(infoA.lon) || !Number.isFinite(infoB.lon)) continue;
      const signA = infoA.sign ?? String(Math.floor(infoA.lon / 30));
      const signB = infoB.sign ?? String(Math.floor(infoB.lon / 30));
      const sameSign = signA === signB;
      if (!sameSign) continue;

      const arc = Number(shortestCircularArcDeg(infoA.lon, infoB.lon).toFixed(4));
      const band = classifyProximityBand(arc, 'd1_same_sign_conjunction');
      const entA = getEntityRef(sA);
      const entB = getEntityRef(sB);
      const pairId = `deg_${sha256Hex(`${entA.id}|${entB.id}|d1_same_sign`).slice(0, 16)}`;
      const evIds = [infoA.evidenceId, infoB.evidenceId];
      const uncertainty = evaluateSelectiveUncertainty(evIds, k01Repo);

      pairInteractions.push({
        pairId,
        ruleId: degRule.ruleId,
        interactionKind: 'd1_same_sign_conjunction',
        frame: 'vedic_lahiri',
        entityA: entA,
        entityB: entB,
        longitudeADeg: infoA.lon,
        longitudeBDeg: infoB.lon,
        shortestCircularArcDeg: arc,
        proximityBand: band,
        sameSign: true,
        label: `${sA}-${sB} D1 same-sign conjunction (${arc.toFixed(2)}° — ${band})`,
        sourceEvidenceIds: evIds,
        numericalScalingStatus: 'applicable_numerically_uncalibrated',
        arbitraryScalingBlocked: true,
        executionStatus: 'applicable_categorical_only',
        envelope: makeEnvelope({
          ruleId: degRule.ruleId,
          targetEntityId: entA.id,
          evidenceIds: evIds,
          chartVersion,
          trustCeiling: uncertainty.trustCeiling,
          executionStatus: 'applicable_categorical_only',
          limitations: ['Degree orb decay curves uncalibrated pending canonical .docx specification.'],
          extraKey: pairId,
        }),
        empiricalStatus: 'not_validated',
      });
    }
  }

  // Also capture Sidereal & Western aspect degree separations present in K01
  const aspectEvs = k01Repo.natalEvidence.filter(
    (e) =>
      (e.observation.code === 'SIDEREAL_PLANETARY_ASPECT' ||
        e.observation.code === 'WESTERN_GEOMETRIC_ASPECT') &&
      e.verification.propagatedTrust !== 'blocked'
  );
  for (const aspEv of aspectEvs) {
    const orb = getNumMeasurement(aspEv, 'orb_deg');
    if (orb === null) continue;
    const partner = aspEv.relatedEntities[0];
    if (!partner) continue;
    const kind: K05DegreePairSensitivityRecord['interactionKind'] =
      aspEv.frame === 'western_tropical' ? 'western_aspect' : 'sidereal_aspect';
    const band = classifyProximityBand(Math.abs(orb), kind);
    const pairId = `deg_${sha256Hex(`${aspEv.evidenceId}|${partner.id}`).slice(0, 16)}`;
    pairInteractions.push({
      pairId,
      ruleId: degRule.ruleId,
      interactionKind: kind,
      frame: aspEv.frame,
      entityA: aspEv.subject,
      entityB: partner,
      longitudeADeg: null,
      longitudeBDeg: null,
      shortestCircularArcDeg: Number(Math.abs(orb).toFixed(4)),
      proximityBand: band,
      sameSign: false,
      label: `${aspEv.observation.label} (orb ${Math.abs(orb).toFixed(2)}° — ${band})`,
      sourceEvidenceIds: [aspEv.evidenceId],
      numericalScalingStatus: 'applicable_numerically_uncalibrated',
      arbitraryScalingBlocked: true,
      executionStatus: 'applicable_categorical_only',
      envelope: makeEnvelope({
        ruleId: degRule.ruleId,
        targetEntityId: aspEv.subject.id,
        evidenceIds: [aspEv.evidenceId],
        chartVersion,
        trustCeiling: aspEv.verification.propagatedTrust,
        executionStatus: 'applicable_categorical_only',
        limitations: ['Aspect orb continuous falloff uncalibrated pending canonical .docx specification.'],
        extraKey: pairId,
      }),
      empiricalStatus: 'not_validated',
    });
  }

  pairInteractions.sort(
    (a, b) => a.shortestCircularArcDeg - b.shortestCircularArcDeg || a.pairId.localeCompare(b.pairId)
  );

  // Boundary risks (Sandhi, Gandanta, Divisional boundary)
  const boundaryRisks: K05BoundarySensitivityRecord[] = [];
  const boundaryRule = getR03InteractionRule('R03_DEG_SANDHI_GANDANTA_BOUNDARY');
  for (const subject of PLANETARY_STATE_SUBJECTS) {
    const info = d1LonBySubject.get(subject);
    const entityRef = getEntityRef(subject);
    const deg = info?.degInSign ?? null;
    const gandantaEv = k01Repo.natalEvidence.find(
      (e) => e.subject.id === subject && e.observation.code === 'MODIFIER_GANDANTA_JUNCTION'
    );
    const sensitiveEvs = k01Repo.natalEvidence.filter(
      (e) =>
        e.subject.id === subject &&
        (e.sensitivity.sandhiOrBoundaryRisk || e.sensitivity.birthTimeSensitive)
    );
    const earlySandhi = deg !== null && deg < 1.0;
    const lateSandhi = deg !== null && deg > 29.0;
    const isGandanta = Boolean(gandantaEv);
    const hasDivBoundary = sensitiveEvs.some((e) => e.observation.code === 'VEDIC_VARGA_PLACEMENT');

    const reasons: string[] = [];
    if (earlySandhi) reasons.push(`Early Rashi Sandhi (${deg?.toFixed(2)}° in sign < 1°)`);
    if (lateSandhi) reasons.push(`Late Rashi Sandhi (${deg?.toFixed(2)}° in sign > 29°)`);
    if (isGandanta) reasons.push('Water-Fire Rashi/Nakshatra Gandanta junction detected');
    if (hasDivBoundary) reasons.push('Divisional cusp boundary sensitivity flagged upstream');

    if (reasons.length > 0) {
      const evIds = Array.from(
        new Set([
          ...(info ? [info.evidenceId] : []),
          ...(gandantaEv ? [gandantaEv.evidenceId] : []),
          ...sensitiveEvs.map((e) => e.evidenceId),
        ])
      );
      const sandhiKind: K05BoundarySensitivityRecord['sandhiKind'] = isGandanta
        ? 'gandanta_junction'
        : earlySandhi
        ? 'early_sign_sandhi'
        : lateSandhi
        ? 'late_sign_sandhi'
        : 'divisional_cusp_sensitive';
      const boundaryId = `bnd_${sha256Hex(`${entityRef.id}|${sandhiKind}`).slice(0, 16)}`;

      boundaryRisks.push({
        boundaryId,
        ruleId: boundaryRule.ruleId,
        entity: entityRef,
        degreeInSign: deg,
        signBoundaryRisk: earlySandhi || lateSandhi,
        gandantaRisk: isGandanta,
        divisionalBoundarySensitivity: hasDivBoundary,
        sandhiKind,
        birthTimeSensitive: subject === 'Ascendant' || subject === 'Moon' || sensitiveEvs.some((e) => e.sensitivity.birthTimeSensitive),
        reasons,
        sourceEvidenceIds: evIds,
        executionStatus: 'applicable_categorical_only',
        envelope: makeEnvelope({
          ruleId: boundaryRule.ruleId,
          targetEntityId: entityRef.id,
          evidenceIds: evIds,
          chartVersion,
          trustCeiling: 'usable',
          executionStatus: 'applicable_categorical_only',
          limitations: reasons,
          sandhiOrBoundaryRisk: true,
          birthTimeSensitive: subject === 'Ascendant' || subject === 'Moon',
          extraKey: boundaryId,
        }),
        empiricalStatus: 'not_validated',
      });
    }
  }

  // Exercise R07 candidate degree-response curves ONLY when explicitly supplied (or default diagnostic orbs)
  const degreeProbesInput = syntheticDegreeProbeOrbsDeg ?? [
    { orbDeg: 0.4, orbLimitDeg: 15 },
    { orbDeg: 23.0, orbLimitDeg: 15 },
  ];
  const syntheticCurveEvaluations: K05DegreeResponseSyntheticProbe[] = degreeProbesInput.map((p, idx) => {
    const lin = evaluateRuleMathModel('degree_response_candidate_linear', p.orbDeg, {
      orbDeg: p.orbDeg,
      orbLimitDeg: p.orbLimitDeg,
    });
    const quad = evaluateRuleMathModel('degree_response_candidate_quadratic', p.orbDeg, {
      orbDeg: p.orbDeg,
      orbLimitDeg: p.orbLimitDeg,
    });
    const bin = evaluateRuleMathModel('degree_response_candidate_binary', p.orbDeg, {
      orbDeg: p.orbDeg,
      orbLimitDeg: p.orbLimitDeg,
    });
    return {
      probeId: `deg_probe_${idx}_${p.orbDeg}`,
      orbDeg: p.orbDeg,
      orbLimitDeg: p.orbLimitDeg,
      linearValue: lin.normalizedValue,
      quadraticValue: quad.normalizedValue,
      binaryValue: bin.normalizedValue,
      calibrationStatus: 'uncalibrated_synthetic_only',
      formulaTraces: {
        linear: lin.formulaTrace,
        quadratic: quad.formulaTrace,
        binary: bin.formulaTrace,
      },
      empiricalStatus: 'not_validated',
    };
  });

  // §7 Exaltation & Debilitation Angular Distances (Classical 7 Planets)
  const exaltationDebilitationDistances: K05ExaltationDebilitationDistanceRecord[] = [];
  for (const subject of ['Sun', 'Moon', 'Mars', 'Mercury', 'Jupiter', 'Venus', 'Saturn'] as const) {
    const info = d1LonBySubject.get(subject);
    if (!info || !Number.isFinite(info.lon)) continue;
    const exactEx = BPHS_EXALTATION_DEGREES[subject];
    const exactDeb = BPHS_DEBILITATION_DEGREES[subject];
    if (typeof exactEx !== 'number' || typeof exactDeb !== 'number') continue;
    const digEv = k01Repo.natalEvidence.find(
      (e) =>
        e.subject.id === subject &&
        e.observation.code === 'VEDIC_D1_DIGNITY' &&
        e.verification.propagatedTrust !== 'blocked'
    );
    const digClass = getStrMeasurement(digEv, 'dignity');
    exaltationDebilitationDistances.push({
      entityId: getEntityRef(subject).id,
      subject,
      dignityClass: digClass,
      longitudeDeg: Number(info.lon.toFixed(4)),
      exactExaltationDeg: exactEx,
      distanceFromExaltationDeg: Number(shortestCircularArcDeg(info.lon, exactEx).toFixed(4)),
      exactDebilitationDeg: exactDeb,
      distanceFromDebilitationDeg: Number(shortestCircularArcDeg(info.lon, exactDeb).toFixed(4)),
      sourceEvidenceIds: Array.from(
        new Set([info.evidenceId, ...(digEv ? [digEv.evidenceId] : [])])
      ),
      empiricalStatus: 'not_validated',
    });
  }

  // §7 Nakshatra Boundary Proximity (13°20′ = 40/3 deg span)
  const NAKSHATRA_SPAN_DEG = 360 / 27;
  const nakshatraBoundaryProximities: K05NakshatraBoundaryProximityRecord[] = [];
  for (const subject of PLANETARY_STATE_SUBJECTS) {
    const info = d1LonBySubject.get(subject);
    if (!info || !Number.isFinite(info.lon)) continue;
    const normLon = ((info.lon % 360) + 360) % 360;
    const nakInfo = getNakshatraAndSubs(normLon);
    const lowerEdge = nakInfo.nakshatraIndex * NAKSHATRA_SPAN_DEG;
    const distLower = Number(Math.max(0, normLon - lowerEdge).toFixed(4));
    const distUpper = Number(Math.max(0, NAKSHATRA_SPAN_DEG - distLower).toFixed(4));
    const nearest = Number(Math.min(distLower, distUpper).toFixed(4));
    const nakEv = k01Repo.natalEvidence.find(
      (e) => e.subject.id === subject && e.observation.code === 'VEDIC_NAKSHATRA_PADA'
    );
    nakshatraBoundaryProximities.push({
      entityId: getEntityRef(subject).id,
      subject,
      longitudeDeg: Number(normLon.toFixed(4)),
      nakshatraIndex: nakInfo.nakshatraIndex,
      nakshatraName: getStrMeasurement(nakEv, 'nakshatra') ?? nakInfo.nakshatra,
      pada: getNumMeasurement(nakEv, 'pada') ?? nakInfo.pada,
      distanceToLowerBoundaryDeg: distLower,
      distanceToUpperBoundaryDeg: distUpper,
      nearestBoundaryDistanceDeg: nearest,
      nearNakshatraJunction: nearest <= 1.0,
      sourceEvidenceIds: Array.from(
        new Set([info.evidenceId, ...(nakEv ? [nakEv.evidenceId] : [])])
      ),
      empiricalStatus: 'not_validated',
    });
  }

  // §7 Kinematic Speed Profiles & Lunar Paksha Phase Telemetry
  const kinematicSpeedProfiles: K05KinematicAndLunarPhaseRecord[] = [];
  const sunLonInfo = d1LonBySubject.get('Sun');
  const moonLonInfo = d1LonBySubject.get('Moon');
  for (const subject of ['Sun', 'Moon', 'Mars', 'Mercury', 'Jupiter', 'Venus', 'Saturn', 'Rahu', 'Ketu'] as const) {
    const teleEv = k01Repo.natalEvidence.find(
      (e) =>
        e.subject.id === subject &&
        e.observation.code === 'ASTRONOMICAL_BODY_TELEMETRY' &&
        e.verification.propagatedTrust !== 'blocked'
    );
    const westEv = k01Repo.natalEvidence.find(
      (e) =>
        e.subject.id === subject &&
        e.observation.code === 'WESTERN_TROPICAL_PLANET_LONGITUDE' &&
        e.verification.propagatedTrust !== 'blocked'
    );
    const opEv = k01Repo.natalEvidence.find(
      (e) =>
        e.subject.id === subject &&
        e.observation.code === 'VEDIC_PLANET_OPERATING_CONDITIONS' &&
        e.verification.propagatedTrust !== 'blocked'
    );
    const speed =
      getNumMeasurement(teleEv, 'speed_deg_per_day') ??
      getNumMeasurement(westEv, 'speed_deg_per_day');
    const isRetro =
      subject === 'Rahu' || subject === 'Ketu'
        ? true
        : subject === 'Sun' || subject === 'Moon'
        ? false
        : getBoolMeasurement(opEv, 'is_retrograde') ?? (speed !== null ? speed < 0 : null);
    const isStationaryCandidate =
      speed !== null &&
      subject !== 'Sun' &&
      subject !== 'Moon' &&
      subject !== 'Rahu' &&
      subject !== 'Ketu' &&
      Math.abs(speed) < 0.05;

    let moonPhaseInfo: K05KinematicAndLunarPhaseRecord['moonPhaseInfo'] = null;
    if (
      subject === 'Moon' &&
      sunLonInfo &&
      moonLonInfo &&
      Number.isFinite(sunLonInfo.lon) &&
      Number.isFinite(moonLonInfo.lon)
    ) {
      const elongation = Number((((moonLonInfo.lon - sunLonInfo.lon) % 360 + 360) % 360).toFixed(4));
      moonPhaseInfo = {
        sunMoonElongationDeg: elongation,
        paksha: elongation < 180 ? 'Shukla' : 'Krishna',
        lunarDayFraction: Number((elongation / 360).toFixed(6)),
      };
    }

    kinematicSpeedProfiles.push({
      entityId: getEntityRef(subject).id,
      subject,
      speedDegPerDay: speed !== null ? Number(speed.toFixed(6)) : null,
      isRetrograde: isRetro,
      isStationaryCandidate,
      moonPhaseInfo,
      note:
        subject === 'Moon' && moonPhaseInfo
          ? `Moon ${moonPhaseInfo.paksha} Paksha (Sun-Moon elongation ${moonPhaseInfo.sunMoonElongationDeg}°); speed telemetry uncalibrated.`
          : isStationaryCandidate
          ? `${subject} low apparent daily speed (< 0.05°/d); stationary threshold telemetry only (no arbitrary scalar penalty).`
          : `Kinematic daily motion telemetry recorded cleanly (${speed !== null ? `${speed.toFixed(4)}°/d` : 'unavailable'}).`,
      empiricalStatus: 'not_validated',
    });
  }

  // ============================================================================
  // C. I02 Independent Contribution (Strict Overlap & Double-Counting Guard)
  // ============================================================================
  const independentContributionRecords: I02IndependentContributionRecord[] = [];
  const i02Rule = getR03InteractionRule('R03_INT_INDEPENDENT_CONTRIBUTION_I02');
  const overlapGraph = k01Repo.lineageGraph.overlapRelations;

  for (const subject of ['Sun', 'Moon', 'Mars', 'Mercury', 'Jupiter', 'Venus', 'Saturn'] as const) {
    const entityRef = getEntityRef(subject);
    const capCandidates = k01Repo.natalEvidence.filter(
      (e) =>
        e.subject.id === subject &&
        (e.observation.code === 'CANONICAL_SHADBALA_STRENGTH' ||
          e.observation.code === 'SHADBALA_MAJOR_SIX_BALA' ||
          e.observation.code === 'SHADBALA_SUBCOMPONENT_BUCKET' ||
          e.observation.code === 'CANONICAL_SHADBALA_FAMILY')
    );
    if (capCandidates.length === 0) continue;

    // Choose primary composite Shadbala metric strictly from non-AC6, non-blocked candidates
    const eligibleTotals = capCandidates.filter(
      (e) =>
        !ac6ByEvidenceId.has(e.evidenceId) &&
        e.verification.propagatedTrust !== 'blocked' &&
        (e.observation.code === 'CANONICAL_SHADBALA_STRENGTH' ||
          e.observation.code === 'SHADBALA_MAJOR_SIX_BALA')
    );
    const primaryEv =
      eligibleTotals.find((e) => e.observation.code === 'CANONICAL_SHADBALA_STRENGTH') ??
      eligibleTotals.find((e) => e.observation.code === 'SHADBALA_MAJOR_SIX_BALA');
    const accepted: string[] = [];
    const rejected: I02RejectedOverlapEntry[] = [];
    let subcomponentBlocked = false;

    for (const ev of capCandidates) {
      if (
        ev.observation.code === 'SHADBALA_SUBCOMPONENT_BUCKET' ||
        ev.observation.code === 'CANONICAL_SHADBALA_FAMILY'
      ) {
        subcomponentBlocked = true;
        rejected.push({
          evidenceId: ev.evidenceId,
          observationCode: ev.observation.code,
          rejectionReason: 'partial_mathematical_overlap',
          overlapsWithEvidenceIds: primaryEv ? [primaryEv.evidenceId] : [],
          explanation: `Blocked Shadbala subcomponent/family (${ev.observation.label}) from summing independently with composite Shadbala total.`,
        });
        continue;
      }

      if (ac6ByEvidenceId.has(ev.evidenceId) || ev.verification.propagatedTrust === 'blocked') {
        rejected.push({
          evidenceId: ev.evidenceId,
          observationCode: ev.observation.code,
          rejectionReason: 'k03_ac6_excluded',
          overlapsWithEvidenceIds: [],
          explanation: `Evidence ${ev.evidenceId} excluded by K03 AC6 or blocked verification.`,
        });
        continue;
      }

      // Check K01 overlap relations & K03 AC5
      const overlapHit = overlapGraph.find(
        (rel) =>
          (rel.evidenceIdA === ev.evidenceId || rel.evidenceIdB === ev.evidenceId) &&
          (rel.overlapType === 'exact_duplicate' || rel.overlapType === 'partial_mathematical_overlap') &&
          rel.collapseRecommended
      );
      if (primaryEv && ev.evidenceId !== primaryEv.evidenceId && (overlapHit || ac5ByEvidenceId.has(ev.evidenceId))) {
        subcomponentBlocked = true;
        rejected.push({
          evidenceId: ev.evidenceId,
          observationCode: ev.observation.code,
          rejectionReason: overlapHit?.overlapType === 'exact_duplicate' ? 'exact_duplicate' : 'partial_mathematical_overlap',
          overlapsWithEvidenceIds: [primaryEv.evidenceId],
          explanation: `Blocked overlapping Shadbala family metric (${ev.observation.code}) via K01/K03 double-counting guard.`,
        });
        continue;
      }

      if (primaryEv && ev.evidenceId === primaryEv.evidenceId) {
        accepted.push(ev.evidenceId);
      } else {
        // Same-property alternative provider representation of Shadbala is also mathematically overlapping
        subcomponentBlocked = true;
        rejected.push({
          evidenceId: ev.evidenceId,
          observationCode: ev.observation.code,
          rejectionReason: 'partial_mathematical_overlap',
          overlapsWithEvidenceIds: primaryEv ? [primaryEv.evidenceId] : [],
          explanation: `Secondary Shadbala representation excluded to preserve non-double-counting.`,
        });
      }
    }

    const limitations = [
      'Blocks combining total Shadbala + Sthana + Uchcha (or duplicate provider metrics) as independent contributions.',
    ];
    const uncertainty = evaluateSelectiveUncertainty(accepted, k01Repo);
    const execStatus: AnalyticalExecutionStatus =
      accepted.length === 0
        ? strictNonProvisional
          ? 'excluded_by_provisional_policy'
          : 'blocked_missing_inputs'
        : uncertainty.trustCeiling === 'provisional'
        ? 'partially_executed'
        : 'applicable_and_executed';

    independentContributionRecords.push({
      recordId: buildPackage05RecordId('K05', i02Rule.ruleId, entityRef.id, 'planetary_capacity'),
      ruleId: i02Rule.ruleId,
      targetEntity: entityRef,
      targetProperty: 'planetary_capacity',
      unit: 'rupas_or_virupas',
      candidateEvidenceIds: capCandidates.map((c) => c.evidenceId),
      acceptedIndependentEvidenceIds: accepted,
      rejectedOverlapEntries: rejected,
      shadbalaSubcomponentDoubleCountBlocked: subcomponentBlocked,
      summationPermitted: accepted.length > 1,
      executionStatus: execStatus,
      limitations,
      envelope: makeEnvelope({
        ruleId: i02Rule.ruleId,
        targetEntityId: entityRef.id,
        evidenceIds: accepted,
        chartVersion,
        trustCeiling: uncertainty.trustCeiling,
        executionStatus: execStatus,
        limitations,
        extraKey: 'i02_cap',
      }),
      empiricalStatus: 'not_validated',
    });

    pushPmlCandidate({
      ruleId: i02Rule.ruleId,
      ruleVersion: i02Rule.version,
      mechanism: 'I02',
      sourceEntity: entityRef,
      targetEntity: entityRef,
      targetEntityKind: 'planet',
      targetProperty: i02Rule.targetProperty,
      phaseRank: i02Rule.phaseRank,
      dependencyDepth: i02Rule.dependencyDepth,
      ruleOrder: i02Rule.ruleOrder,
      inputDependencyMode: i02Rule.inputDependencyMode,
      operationClass: i02Rule.operationClass,
      sourceEvidenceIds: accepted,
      qualifyingEvidenceIds: accepted,
      mathModelRef: i02Rule.mathModelId,
      mutuallyExclusiveWith: [...i02Rule.mutuallyExclusiveWith],
      precedenceOver: [...i02Rule.precedenceOver],
      chartFrame: 'vedic_lahiri',
      description: `I02 independent capacity audit: ${accepted.length} independent, ${rejected.length} overlap-blocked.`,
      categoricalOutcome: rejected.length > 0 ? 'overlap_blocked_single_primary' : 'independent_verified',
      independentSupportOrCompensation: [],
      unresolvedPrerequisites: [],
    });
  }

  // ============================================================================
  // D. I03 Reinforcement, I04 Attenuation (+ Planet Combustion), I05/I06 Cancellation vs Compensation,
  //    I07 Transformation, I08 Limitation, I09 Conditional Activation, I11 Synergy, I12 Saturation, I13 Competition
  // ============================================================================
  const reinforcementRecords: I03ReinforcementRecord[] = [];
  const attenuationRecords: I04AttenuationRecord[] = [];
  const cancellationVsCompensationRecords: I05CancellationVsI06CompensationRecord[] = [];
  const transformationRecords: I07TransformationRecord[] = [];
  const limitationRecords: I08LimitationRecord[] = [];
  const conditionalActivationRecords: I09ConditionalActivationRecord[] = [];
  const synergyRecords: I11SynergyRecord[] = [];
  const saturationRecords: I12SaturationRecord[] = [];
  const competitionProfiles: I13CompetitionProfile[] = [];

  const i03Rule = getR03InteractionRule('R03_INT_REINFORCEMENT_I03');
  const i04Rule = getR03InteractionRule('R03_INT_ATTENUATION_I04');
  const i04CombRule = getR03InteractionRule('R03_INT_ATTENUATION_COMBUSTION_PLANET');
  const i05Rule = getR03InteractionRule('R03_INT_CANCELLATION_I05');
  const i06Rule = getR03InteractionRule('R03_INT_COMPENSATION_I06');
  const i07Rule = getR03InteractionRule('R03_INT_TRANSFORMATION_I07');
  const i08Rule = getR03InteractionRule('R03_INT_LIMITATION_I08');
  const i09Rule = getR03InteractionRule('R03_INT_CONDITIONAL_ACTIVATION_I09');
  const i11Rule = getR03InteractionRule('R03_INT_SYNERGY_I11');
  const i12Rule = getR03InteractionRule('R03_INT_SATURATION_I12');
  const i13Rule = getR03InteractionRule('R03_INT_COMPETITION_I13');

  const parivartanaEvs = k01Repo.natalEvidence.filter(
    (e) => e.observation.code === 'PARIVARTANA_MUTUAL_EXCHANGE' && e.verification.propagatedTrust !== 'blocked'
  );

  // Track channels per entity for I12 Saturation & I13 Competition
  const channelsByEntityId = new Map<string, I13CompetitionChannel[]>();
  const ensureChannels = (entityId: string) => {
    if (!channelsByEntityId.has(entityId)) channelsByEntityId.set(entityId, []);
    return channelsByEntityId.get(entityId)!;
  };

  for (const subject of PLANETARY_STATE_SUBJECTS) {
    const entityRef = getEntityRef(subject);
    const subjClass = getSubjectClass(subject);
    const k02Subj = k02State.subjectStates[subject];
    const channels = ensureChannels(entityRef.id);

    const dignityEv = k01Repo.natalEvidence.find(
      (e) => e.subject.id === subject && e.observation.code === 'VEDIC_D1_DIGNITY' && e.verification.propagatedTrust !== 'blocked'
    );
    const dignityClass = getStrMeasurement(dignityEv, 'dignity') ?? k02Subj?.dimensions.integrity.signals[0]?.qualitativeClass ?? null;
    const vargottamaEv = k01Repo.natalEvidence.find(
      (e) => e.subject.id === subject && e.observation.code === 'MODIFIER_VARGOTTAMA' && e.verification.propagatedTrust !== 'blocked'
    );
    const combustEv = k01Repo.natalEvidence.find(
      (e) => e.subject.id === subject && e.observation.code === 'MODIFIER_COMBUSTION_ASTA' && e.verification.propagatedTrust !== 'blocked'
    );
    const gandantaEv = k01Repo.natalEvidence.find(
      (e) => e.subject.id === subject && e.observation.code === 'MODIFIER_GANDANTA_JUNCTION' && e.verification.propagatedTrust !== 'blocked'
    );
    const opEv = k01Repo.natalEvidence.find(
      (e) => e.subject.id === subject && e.observation.code === 'VEDIC_PLANET_OPERATING_CONDITIONS' && e.verification.propagatedTrust !== 'blocked'
    );
    const yuddhaEv = k01Repo.natalEvidence.find(
      (e) =>
        e.observation.code === 'MODIFIER_GRAHA_YUDDHA' &&
        (e.subject.id === subject || e.relatedEntities.some((r) => r.id === subject)) &&
        e.verification.propagatedTrust !== 'blocked'
    );

    const subjParivartana = parivartanaEvs.filter(
      (e) => e.subject.id === subject || e.relatedEntities.some((r) => r.id === subject)
    );

    // 1. I03 Reinforcements
    if (dignityClass && ['exalted', 'own_sign', 'moolatrikona', 'friendly_sign'].includes(dignityClass) && dignityEv) {
      const trust = evaluateSelectiveUncertainty([dignityEv.evidenceId], k01Repo).trustCeiling;
      const recId = buildPackage05RecordId('K05', i03Rule.ruleId, entityRef.id, `dignity_${dignityClass}`);
      reinforcementRecords.push({
        recordId: recId,
        ruleId: i03Rule.ruleId,
        sourceEntity: entityRef,
        targetEntity: entityRef,
        targetProperty: 'resilience',
        reinforcementChannel: 'dignity_positional_corroboration',
        directionNote: `${subject} self-placement dignity (${dignityClass}) corroborates resilience.`,
        sourceEvidenceIds: [dignityEv.evidenceId],
        calibrationStatus: 'uncalibrated_synthetic_only',
        syntheticMultiplierRef: 'candidate_reinforcement_multiplier',
        trustCeiling: trust,
        executionStatus: 'applicable_categorical_only',
        envelope: makeEnvelope({
          ruleId: i03Rule.ruleId,
          targetEntityId: entityRef.id,
          evidenceIds: [dignityEv.evidenceId],
          chartVersion,
          trustCeiling: trust,
          executionStatus: 'applicable_categorical_only',
          limitations: ['Multiplier R uncalibrated; categorical corroboration recorded.'],
          extraKey: recId,
        }),
        empiricalStatus: 'not_validated',
      });
      channels.push({
        channelId: recId,
        polarity: 'supporting',
        sourceMechanism: 'I03',
        ruleId: i03Rule.ruleId,
        description: `Positional dignity reinforcement (${dignityClass})`,
        unit: null,
        numericValueIfCompatible: null,
        trustCeiling: trust,
        sourceEvidenceIds: [dignityEv.evidenceId],
      });
    }

    if (vargottamaEv) {
      const trust = evaluateSelectiveUncertainty([vargottamaEv.evidenceId], k01Repo).trustCeiling;
      const recId = buildPackage05RecordId('K05', i03Rule.ruleId, entityRef.id, 'vargottama');
      reinforcementRecords.push({
        recordId: recId,
        ruleId: i03Rule.ruleId,
        sourceEntity: entityRef,
        targetEntity: entityRef,
        targetProperty: 'resilience',
        reinforcementChannel: 'd9_vargottama_alignment',
        directionNote: `D1 = D9 Vargottama sign alignment reinforces ${subject} resilience.`,
        sourceEvidenceIds: [vargottamaEv.evidenceId],
        calibrationStatus: 'uncalibrated_synthetic_only',
        syntheticMultiplierRef: 'candidate_reinforcement_multiplier',
        trustCeiling: trust,
        executionStatus: 'applicable_categorical_only',
        envelope: makeEnvelope({
          ruleId: i03Rule.ruleId,
          targetEntityId: entityRef.id,
          evidenceIds: [vargottamaEv.evidenceId],
          chartVersion,
          trustCeiling: trust,
          executionStatus: 'applicable_categorical_only',
          limitations: ['Vargottama reinforcement weight uncalibrated; never auto-cancels D1 debilitation.'],
          extraKey: recId,
        }),
        empiricalStatus: 'not_validated',
      });
      channels.push({
        channelId: recId,
        polarity: 'supporting',
        sourceMechanism: 'I03',
        ruleId: i03Rule.ruleId,
        description: 'D1-D9 Vargottama alignment reinforcement',
        unit: null,
        numericValueIfCompatible: null,
        trustCeiling: trust,
        sourceEvidenceIds: [vargottamaEv.evidenceId],
      });

      // I07 Transformation (Vargottama cross-frame bridge)
      const tId = buildPackage05RecordId('K05', i07Rule.ruleId, entityRef.id, 'vargottama_bridge');
      transformationRecords.push({
        recordId: tId,
        ruleId: i07Rule.ruleId,
        targetEntity: entityRef,
        targetProperty: 'functional_responsibility',
        transformationKind: 'vargottama_cross_frame_bridge',
        beforeExpression: `D1 base sign (${dignityClass ?? 'observed'})`,
        transformedExpression: 'D1=D9 Vargottama cross-divisional continuity',
        sourceEvidenceIds: [vargottamaEv.evidenceId],
        calibrationStatus: 'unresolved',
        executionStatus: 'applicable_categorical_only',
        envelope: makeEnvelope({
          ruleId: i07Rule.ruleId,
          targetEntityId: entityRef.id,
          evidenceIds: [vargottamaEv.evidenceId],
          chartVersion,
          trustCeiling: trust,
          executionStatus: 'applicable_categorical_only',
          limitations: ['Qualitative expression bridge recorded without numerical re-weighting.'],
          extraKey: tId,
        }),
        empiricalStatus: 'not_validated',
      });
    }

    // 2. I04 Attenuations + Planet-Specific Combustion Rules
    if (combustEv && subjClass !== 'lunar_node' && subjClass !== 'ascendant' && subject !== 'Sun') {
      const sunSep = getNumMeasurement(combustEv, 'sun_separation_deg');
      const combOrb = getNumMeasurement(combustEv, 'combustion_orb_deg');
      const isRetroComb = getBoolMeasurement(combustEv, 'is_retrograde');
      const rulesApplied = [
        `${subject} combustion (Asta) evaluated against Sun separation (${sunSep ?? '?'}° <= orb ${combOrb ?? '?'}°).`,
      ];
      if (isRetroComb) {
        rulesApplied.push(`${subject} retrograde during combustion: Surya Siddhanta orb nuance & vakra interaction applied.`);
      }
      if (subject === 'Venus' || subject === 'Saturn') {
        rulesApplied.push(`Classical ${subject} combustion nuance flagged (uncalibrated attenuation degree).`);
      }
      const trust = evaluateSelectiveUncertainty([combustEv.evidenceId], k01Repo).trustCeiling;
      const recId = buildPackage05RecordId('K05', i04CombRule.ruleId, entityRef.id, 'combustion');
      attenuationRecords.push({
        recordId: recId,
        ruleId: i04CombRule.ruleId,
        sourceEntity: getEntityRef('Sun'),
        targetEntity: entityRef,
        targetProperty: 'operating_condition',
        attenuationKind: 'solar_combustion_asta',
        planetSpecificRulesApplied: rulesApplied,
        sunSeparationDeg: sunSep,
        combustionOrbDeg: combOrb,
        isRetrogradeDuringCombustion: isRetroComb,
        originalStatePreserved: true,
        calibrationStatus: 'uncalibrated_synthetic_only',
        syntheticAttenuationRef: 'candidate_attenuation_factor',
        sourceEvidenceIds: [combustEv.evidenceId],
        trustCeiling: trust,
        executionStatus: 'applicable_categorical_only',
        envelope: makeEnvelope({
          ruleId: i04CombRule.ruleId,
          targetEntityId: entityRef.id,
          evidenceIds: [combustEv.evidenceId],
          chartVersion,
          trustCeiling: trust,
          executionStatus: 'applicable_categorical_only',
          limitations: ['No universal combustion penalty coefficient applied; raw Shadbala & dignity preserved.'],
          extraKey: recId,
        }),
        empiricalStatus: 'not_validated',
      });
      channels.push({
        channelId: recId,
        polarity: 'constraining',
        sourceMechanism: 'I04',
        ruleId: i04CombRule.ruleId,
        description: `Solar combustion (${sunSep !== null ? `${sunSep.toFixed(2)}°` : 'active'})`,
        unit: null,
        numericValueIfCompatible: null,
        trustCeiling: trust,
        sourceEvidenceIds: [combustEv.evidenceId],
      });
    }

    if (dignityClass && ['debilitated', 'enemy_sign'].includes(dignityClass) && dignityEv) {
      const trust = evaluateSelectiveUncertainty([dignityEv.evidenceId], k01Repo).trustCeiling;
      const recId = buildPackage05RecordId('K05', i04Rule.ruleId, entityRef.id, `dignity_${dignityClass}`);
      attenuationRecords.push({
        recordId: recId,
        ruleId: i04Rule.ruleId,
        sourceEntity: entityRef,
        targetEntity: entityRef,
        targetProperty: 'operating_condition',
        attenuationKind: 'debilitation_pressure',
        planetSpecificRulesApplied: [`${subject} in ${dignityClass} introduces non-destructive positional strain.`],
        sunSeparationDeg: null,
        combustionOrbDeg: null,
        isRetrogradeDuringCombustion: null,
        originalStatePreserved: true,
        calibrationStatus: 'uncalibrated_synthetic_only',
        syntheticAttenuationRef: 'candidate_attenuation_factor',
        sourceEvidenceIds: [dignityEv.evidenceId],
        trustCeiling: trust,
        executionStatus: 'applicable_categorical_only',
        envelope: makeEnvelope({
          ruleId: i04Rule.ruleId,
          targetEntityId: entityRef.id,
          evidenceIds: [dignityEv.evidenceId],
          chartVersion,
          trustCeiling: trust,
          executionStatus: 'applicable_categorical_only',
          limitations: ['Original positional_integrity preserved; attenuation magnitude uncalibrated.'],
          extraKey: recId,
        }),
        empiricalStatus: 'not_validated',
      });
      channels.push({
        channelId: recId,
        polarity: 'constraining',
        sourceMechanism: 'I04',
        ruleId: i04Rule.ruleId,
        description: `Positional dignity constraint (${dignityClass})`,
        unit: null,
        numericValueIfCompatible: null,
        trustCeiling: trust,
        sourceEvidenceIds: [dignityEv.evidenceId],
      });
    }

    if (gandantaEv) {
      const trust = evaluateSelectiveUncertainty([gandantaEv.evidenceId], k01Repo).trustCeiling;
      const recId = buildPackage05RecordId('K05', i04Rule.ruleId, entityRef.id, 'gandanta');
      attenuationRecords.push({
        recordId: recId,
        ruleId: i04Rule.ruleId,
        sourceEntity: entityRef,
        targetEntity: entityRef,
        targetProperty: 'operating_condition',
        attenuationKind: 'gandanta_boundary_stress',
        planetSpecificRulesApplied: [`${subject} lies in Gandanta Water-Fire junction.`],
        sunSeparationDeg: null,
        combustionOrbDeg: null,
        isRetrogradeDuringCombustion: null,
        originalStatePreserved: true,
        calibrationStatus: 'unresolved',
        syntheticAttenuationRef: 'candidate_attenuation_factor',
        sourceEvidenceIds: [gandantaEv.evidenceId],
        trustCeiling: trust,
        executionStatus: 'applicable_categorical_only',
        envelope: makeEnvelope({
          ruleId: i04Rule.ruleId,
          targetEntityId: entityRef.id,
          evidenceIds: [gandantaEv.evidenceId],
          chartVersion,
          trustCeiling: trust,
          executionStatus: 'applicable_categorical_only',
          limitations: ['Gandanta boundary attenuation categorical only.'],
          sandhiOrBoundaryRisk: true,
          extraKey: recId,
        }),
        empiricalStatus: 'not_validated',
      });
      channels.push({
        channelId: recId,
        polarity: 'constraining',
        sourceMechanism: 'I04',
        ruleId: i04Rule.ruleId,
        description: 'Gandanta junction vulnerability constraint',
        unit: null,
        numericValueIfCompatible: null,
        trustCeiling: trust,
        sourceEvidenceIds: [gandantaEv.evidenceId],
      });
    }

    if (yuddhaEv && getStrMeasurement(yuddhaEv, 'loser') === subject) {
      const loserId = buildPackage05RecordId('K05', i04Rule.ruleId, entityRef.id, 'graha_yuddha_loser');
      attenuationRecords.push({
        recordId: loserId,
        ruleId: i04Rule.ruleId,
        sourceEntity: {
          type: 'planet',
          id: `planet:${getStrMeasurement(yuddhaEv, 'winner') ?? 'unknown'}`,
          name: getStrMeasurement(yuddhaEv, 'winner') ?? 'Opponent',
        },
        targetEntity: entityRef,
        targetProperty: 'operating_condition',
        attenuationKind: 'planetary_war_loss',
        planetSpecificRulesApplied: ['Graha Yuddha defeated status propagated selectively as provisional attenuation.'],
        sunSeparationDeg: null,
        combustionOrbDeg: null,
        isRetrogradeDuringCombustion: null,
        originalStatePreserved: true,
        calibrationStatus: 'unresolved',
        syntheticAttenuationRef: 'candidate_attenuation_factor',
        sourceEvidenceIds: [yuddhaEv.evidenceId],
        trustCeiling: 'provisional',
        executionStatus: 'partially_executed',
        envelope: makeEnvelope({
          ruleId: i04Rule.ruleId,
          targetEntityId: entityRef.id,
          evidenceIds: [yuddhaEv.evidenceId],
          chartVersion,
          trustCeiling: 'provisional',
          executionStatus: 'partially_executed',
          limitations: ['Graha Yuddha resolution uses ecliptic latitude convention (provisional).'],
          extraKey: loserId,
        }),
        empiricalStatus: 'not_validated',
      });
      channels.push({
        channelId: loserId,
        polarity: 'constraining',
        sourceMechanism: 'I04',
        ruleId: i04Rule.ruleId,
        description: 'Graha Yuddha defeat attenuation (provisional)',
        unit: null,
        numericValueIfCompatible: null,
        trustCeiling: 'provisional',
        sourceEvidenceIds: [yuddhaEv.evidenceId],
      });
    }

    // 3. I06 Compensation (strictly separated from I05 Cancellation)
    const neechaMod = k02Subj?.overlays.modification.modifiers.find(
      (m) => m.modifierType === 'neecha_bhanga_candidate'
    );
    const digNorm = dignityClass?.toLowerCase().trim().replace(/[\s-]+/g, '_') ?? null;
    const hasSupportDuringDebilitation =
      (digNorm === 'debilitated' || Boolean(combustEv)) &&
      (Boolean(vargottamaEv) || subjParivartana.length > 0 || Boolean(neechaMod));

    if (hasSupportDuringDebilitation) {
      const evIds = Array.from(
        new Set([
          ...(dignityEv ? [dignityEv.evidenceId] : []),
          ...(combustEv ? [combustEv.evidenceId] : []),
          ...(vargottamaEv ? [vargottamaEv.evidenceId] : []),
          ...subjParivartana.map((p) => p.evidenceId),
          ...(neechaMod ? neechaMod.sourceEvidenceIds : []),
        ])
      );
      const trust = evaluateSelectiveUncertainty(evIds, k01Repo).trustCeiling;
      const condLabel = digNorm === 'debilitated' ? 'D1 debilitation' : 'Solar combustion (Asta)';
      const compChannels: string[] = [];
      if (vargottamaEv) compChannels.push('Vargottama D1=D9 reinforcement');
      if (subjParivartana.length > 0) compChannels.push('Parivartana mutual exchange');
      if (neechaMod) compChannels.push('Neecha Bhanga candidate factor');

      const recId = buildPackage05RecordId('K05', i06Rule.ruleId, entityRef.id, 'compensation');
      cancellationVsCompensationRecords.push({
        recordId: recId,
        ruleId: i06Rule.ruleId,
        mechanismClass: 'I06_compensation',
        targetEntity: entityRef,
        targetProperty: 'resilience',
        affectedCondition: condLabel,
        originalConditionIntact: true,
        originalConditionLabel: dignityClass ?? 'combust',
        mitigatingOrCancellingChannel: compChannels.join(' + '),
        residualConstraints: [
          `Original ${condLabel} remains intact in positional_integrity / operating_condition; compensation mitigates without erasing strain.`,
        ],
        calibrationStatus: 'unresolved',
        sourceEvidenceIds: evIds,
        trustCeiling: trust,
        executionStatus: 'applicable_categorical_only',
        envelope: makeEnvelope({
          ruleId: i06Rule.ruleId,
          targetEntityId: entityRef.id,
          evidenceIds: evIds,
          chartVersion,
          trustCeiling: trust,
          executionStatus: 'applicable_categorical_only',
          limitations: ['I06 Compensation strictly distinguished from I05 Cancellation; degree of relief uncalibrated without .docx.'],
          extraKey: recId,
        }),
        empiricalStatus: 'not_validated',
      });
      channels.push({
        channelId: recId,
        polarity: 'supporting',
        sourceMechanism: 'I06',
        ruleId: i06Rule.ruleId,
        description: `I06 compensation (${compChannels.join(', ')}) preserving residual`,
        unit: null,
        numericValueIfCompatible: null,
        trustCeiling: trust,
        sourceEvidenceIds: evIds,
      });

      pushPmlCandidate({
        ruleId: i06Rule.ruleId,
        ruleVersion: i06Rule.version,
        mechanism: 'I06',
        sourceEntity: entityRef,
        targetEntity: entityRef,
        targetEntityKind: subjClass === 'lunar_node' ? 'node' : 'planet',
        targetProperty: i06Rule.targetProperty,
        phaseRank: i06Rule.phaseRank,
        dependencyDepth: i06Rule.dependencyDepth,
        ruleOrder: i06Rule.ruleOrder,
        inputDependencyMode: i06Rule.inputDependencyMode,
        operationClass: i06Rule.operationClass,
        sourceEvidenceIds: evIds,
        qualifyingEvidenceIds: evIds,
        mathModelRef: i06Rule.mathModelId,
        mutuallyExclusiveWith: [...i06Rule.mutuallyExclusiveWith],
        precedenceOver: [...i06Rule.precedenceOver],
        chartFrame: 'vedic_lahiri',
        description: `I06 partial compensation (${compChannels.join(' + ')}) preserving original ${condLabel} + residual.`,
        categoricalOutcome: 'i06_partial_compensation',
        independentSupportOrCompensation: compChannels,
        unresolvedPrerequisites: [],
      });
    }

    // 4. I08 Limitations (non-planetary exclusions, provisional caps, Sandhi caps)
    const boundaryHit = boundaryRisks.find((b) => b.entity.id === entityRef.id);
    if (subjClass === 'lunar_node' || subjClass === 'ascendant' || boundaryHit || k02Subj?.overlays.reliability.overallTrust === 'provisional') {
      const limKind: I08LimitationRecord['limitationKind'] =
        subjClass === 'lunar_node' || subjClass === 'ascendant'
          ? 'non_planetary_metric_exclusion'
          : boundaryHit
          ? 'sandhi_gandanta_cap'
          : 'provisional_convention_cap';
      const recId = buildPackage05RecordId('K05', i08Rule.ruleId, entityRef.id, limKind);
      const evIds = boundaryHit ? boundaryHit.sourceEvidenceIds : d1LonBySubject.has(subject) ? [d1LonBySubject.get(subject)!.evidenceId] : [];
      const trust: PropagatedTrustLevel =
        k02Subj?.overlays.reliability.overallTrust === 'provisional' ? 'provisional' : 'usable';
      limitationRecords.push({
        recordId: recId,
        ruleId: i08Rule.ruleId,
        targetEntity: entityRef,
        targetProperty: 'vulnerability',
        limitationKind: limKind,
        capConditionDescription:
          limKind === 'non_planetary_metric_exclusion'
            ? `${subject} excluded from planetary strength metrics (Shadbala/BAV/combustion/war).`
            : limKind === 'sandhi_gandanta_cap'
            ? `Boundary sensitivity ceiling on ${subject}: ${boundaryHit?.reasons.join('; ')}.`
            : `Package 04 provisional trust ceiling constrains ${subject} non-provisional assertion.`,
        preservesUnderlyingBaseline: true,
        syntheticCapRef: 'candidate_limitation_cap',
        sourceEvidenceIds: evIds,
        executionStatus: trust === 'provisional' ? 'partially_executed' : 'applicable_categorical_only',
        envelope: makeEnvelope({
          ruleId: i08Rule.ruleId,
          targetEntityId: entityRef.id,
          evidenceIds: evIds,
          chartVersion,
          trustCeiling: trust,
          executionStatus: trust === 'provisional' ? 'partially_executed' : 'applicable_categorical_only',
          limitations: ['Structural/epistemic limitation cap applied without erasing baseline values.'],
          sandhiOrBoundaryRisk: Boolean(boundaryHit),
          extraKey: recId,
        }),
        empiricalStatus: 'not_validated',
      });
    }

    // Check retrograde awareness for I03/I04 notice cleanly
    if (opEv && getBoolMeasurement(opEv, 'is_retrograde') === true && subjClass === 'tara_graha') {
      channels.push({
        channelId: `retro_${entityRef.id}`,
        polarity: 'supporting',
        sourceMechanism: 'I03',
        ruleId: 'R03_SUBJ_TARA_GRAHA_MODIFICATION',
        description: 'Retrograde (Vakra) Cheshta operating mode',
        unit: null,
        numericValueIfCompatible: null,
        trustCeiling: 'usable',
        sourceEvidenceIds: [opEv.evidenceId],
      });
    }
  }

  // Dosha I05 Cancellation vs I06 active Dosha recording
  const doshaEvs = k01Repo.natalEvidence.filter(
    (e) => e.observation.code === 'DOSHA_EVALUATION' && e.verification.propagatedTrust !== 'blocked'
  );
  for (const dEv of doshaEvs) {
    const isPresent = getBoolMeasurement(dEv, 'is_present');
    const isCancelled = getBoolMeasurement(dEv, 'is_cancelled');
    if (isPresent !== true && isCancelled !== true) continue;

    if (isCancelled === true) {
      const recId = buildPackage05RecordId('K05', i05Rule.ruleId, dEv.subject.id, dEv.evidenceId);
      cancellationVsCompensationRecords.push({
        recordId: recId,
        ruleId: i05Rule.ruleId,
        mechanismClass: 'I05_cancellation',
        targetEntity: dEv.subject,
        targetProperty: 'configuration_integrity',
        affectedCondition: dEv.observation.label,
        originalConditionIntact: true,
        originalConditionLabel: dEv.observation.summary,
        mitigatingOrCancellingChannel: 'Upstream Dosha cancellation prerequisite satisfied (is_cancelled=true).',
        residualConstraints: ['Original Dosha geometric detection retained in K01/PML history for audit traceability.'],
        calibrationStatus: 'calibrated_classical',
        sourceEvidenceIds: [dEv.evidenceId],
        trustCeiling: dEv.verification.propagatedTrust,
        executionStatus: 'applicable_and_executed',
        envelope: makeEnvelope({
          ruleId: i05Rule.ruleId,
          targetEntityId: dEv.subject.id,
          evidenceIds: [dEv.evidenceId],
          chartVersion,
          trustCeiling: dEv.verification.propagatedTrust,
          executionStatus: 'applicable_and_executed',
          limitations: ['I05 cancellation applied strictly from Dosha cancellation flag while keeping raw detection intact.'],
          extraKey: recId,
        }),
        empiricalStatus: 'not_validated',
      });
    }
  }

  // Missing Bhavabala -> I08 Missing-Input Limitation records
  for (let h = 1; h <= 12; h += 1) {
    const hId = `house:vedic_lahiri:H${h}`;
    const qBhava = qualificationReport.byEntityId[hId]?.find(
      (q) => q.ruleId === 'R01_QUAL_BHAVABALA_APPLICABILITY'
    );
    if (qBhava && qBhava.combinedResult === 'indeterminate') {
      const recId = buildPackage05RecordId('K05', i08Rule.ruleId, hId, 'missing_bhavabala');
      limitationRecords.push({
        recordId: recId,
        ruleId: i08Rule.ruleId,
        targetEntity: { type: 'house', id: hId, name: `House ${h}` },
        targetProperty: 'conditional_applicability',
        limitationKind: 'missing_bhavabala_gate',
        capConditionDescription: `H${h} Bhavabala inputs unavailable; house capacity cannot be forged as 0 or true.`,
        preservesUnderlyingBaseline: true,
        syntheticCapRef: 'candidate_limitation_cap',
        sourceEvidenceIds: [],
        executionStatus: 'qualification_indeterminate',
        envelope: makeEnvelope({
          ruleId: i08Rule.ruleId,
          targetEntityId: hId,
          evidenceIds: [],
          chartVersion,
          trustCeiling: 'usable',
          executionStatus: 'qualification_indeterminate',
          limitations: ['Missing Bhavabala stays indeterminate without synthetic coercion.'],
          extraKey: recId,
        }),
        empiricalStatus: 'not_validated',
      });
    }
  }

  // Parivartana -> I07 Transformation & I11 Synergy
  for (const pvEv of parivartanaEvs) {
    const pA = pvEv.subject;
    const pB = pvEv.relatedEntities[0];
    const pvType = getStrMeasurement(pvEv, 'parivartana_type') ?? 'exchange';
    const div = getStrMeasurement(pvEv, 'division') ?? 'D1';
    const tId = buildPackage05RecordId('K05', i07Rule.ruleId, pA.id, `parivartana_${div}_${pB?.id ?? 'pair'}`);
    transformationRecords.push({
      recordId: tId,
      ruleId: i07Rule.ruleId,
      targetEntity: pA,
      targetProperty: 'functional_responsibility',
      transformationKind: 'parivartana_functional_shift',
      beforeExpression: `Individual house/sign lordship (${pA.name}, ${pB?.name ?? '?'})`,
      transformedExpression: `${div} ${pvType} Parivartana mutual sign exchange`,
      sourceEvidenceIds: [pvEv.evidenceId],
      calibrationStatus: 'unresolved',
      executionStatus: 'applicable_categorical_only',
      envelope: makeEnvelope({
        ruleId: i07Rule.ruleId,
        targetEntityId: pA.id,
        evidenceIds: [pvEv.evidenceId],
        chartVersion,
        trustCeiling: pvEv.verification.propagatedTrust,
        executionStatus: 'applicable_categorical_only',
        limitations: ['Parivartana functional transformation recorded categorically.'],
        extraKey: tId,
      }),
      empiricalStatus: 'not_validated',
    });

    if (pB) {
      const synId = buildPackage05RecordId('K05', i11Rule.ruleId, `${pA.id}|${pB.id}`, `parivartana_${div}`);
      synergyRecords.push({
        recordId: synId,
        ruleId: i11Rule.ruleId,
        participatingEntities: [pA, pB],
        synergyKind: 'parivartana_joint_effect',
        nonAdditiveExplanation: `${div} Parivartana (${pvType}) produces joint mutual-support effects not reducible to isolated single-planet sum.`,
        syntheticModelRef: 'candidate_synergy_joint_term',
        calibrationStatus: 'uncalibrated_synthetic_only',
        sourceEvidenceIds: [pvEv.evidenceId],
        executionStatus: 'applicable_categorical_only',
        envelope: makeEnvelope({
          ruleId: i11Rule.ruleId,
          targetEntityId: pA.id,
          evidenceIds: [pvEv.evidenceId],
          chartVersion,
          trustCeiling: pvEv.verification.propagatedTrust,
          executionStatus: 'applicable_categorical_only',
          limitations: ['Joint synergy term J(A,B) is uncalibrated_synthetic_only pending .docx calibration.'],
          extraKey: synId,
        }),
        empiricalStatus: 'not_validated',
      });
    }
  }

  // Tight conjunctions -> I11 Synergy
  for (const pair of pairInteractions) {
    if (pair.proximityBand === 'tight_exact_conjunction' || pair.proximityBand === 'close_conjunction') {
      const synId = buildPackage05RecordId('K05', i11Rule.ruleId, `${pair.entityA.id}|${pair.entityB.id}`, pair.pairId);
      synergyRecords.push({
        recordId: synId,
        ruleId: i11Rule.ruleId,
        participatingEntities: [pair.entityA, pair.entityB],
        synergyKind: 'close_conjunction_joint_effect',
        nonAdditiveExplanation: `${pair.entityA.name} & ${pair.entityB.name} within ${pair.shortestCircularArcDeg.toFixed(2)}° generate joint conjunction interaction.`,
        syntheticModelRef: 'candidate_synergy_joint_term',
        calibrationStatus: 'uncalibrated_synthetic_only',
        sourceEvidenceIds: pair.sourceEvidenceIds,
        executionStatus: 'applicable_categorical_only',
        envelope: makeEnvelope({
          ruleId: i11Rule.ruleId,
          targetEntityId: pair.entityA.id,
          evidenceIds: pair.sourceEvidenceIds,
          chartVersion,
          trustCeiling: 'usable',
          executionStatus: 'applicable_categorical_only',
          limitations: ['Synergy joint term J(A,B) is uncalibrated_synthetic_only.'],
          extraKey: synId,
        }),
        empiricalStatus: 'not_validated',
      });
    }
  }

  // I09 Conditional Activation across configurations
  for (const cfg of k04Relational.nig.configurationParticipants) {
    const qEval = qualificationReport.byEntityId[cfg.configurationEntityId]?.[0];
    const natalReadiness: I09ConditionalActivationRecord['natalReadiness'] =
      qEval?.combinedResult === true
        ? 'ready'
        : qEval?.combinedResult === false
        ? 'failed_qualification'
        : 'indeterminate';
    const recId = buildPackage05RecordId('K05', i09Rule.ruleId, cfg.configurationEntityId, 'activation');
    conditionalActivationRecords.push({
      recordId: recId,
      ruleId: i09Rule.ruleId,
      targetEntity: {
        type:
          cfg.configurationType === 'dosha'
            ? 'dosha'
            : cfg.configurationType === 'parashari_yoga' || cfg.configurationType === 'jaimini_yoga'
            ? 'yoga'
            : 'configuration',
        id: cfg.configurationEntityId,
        name: cfg.name,
      },
      targetProperty: 'temporal_relevance',
      natalReadiness,
      temporalActivationStatus: 'deferred_to_k09',
      deliverabilityStatus: 'deferred_to_k08',
      requiredActivationChannels: [
        'K08 life-context deliverability assessment',
        'K09 Vimshottari Dasha / Gochar period activation',
      ],
      sourceEvidenceIds: [...cfg.originalEvidenceIds],
      executionStatus: 'deferred_to_subsequent_capability',
      envelope: makeEnvelope({
        ruleId: i09Rule.ruleId,
        targetEntityId: cfg.configurationEntityId,
        evidenceIds: cfg.originalEvidenceIds,
        chartVersion,
        trustCeiling: qEval?.trustCeiling ?? 'usable',
        executionStatus: 'deferred_to_subsequent_capability',
        limitations: ['Natal conditional readiness recorded; actual temporal firing strictly quarantined to K09.'],
        extraKey: recId,
      }),
      empiricalStatus: 'not_validated',
    });
  }

  // I12 Saturation & I13 Competition across all 10 subjects (+ synthetic competition probes)
  for (const subject of PLANETARY_STATE_SUBJECTS) {
    const entityRef = getEntityRef(subject);
    const channels = ensureChannels(entityRef.id);
    const supporting = channels.filter((c) => c.polarity === 'supporting');
    const constraining = channels.filter((c) => c.polarity === 'constraining');

    if (channels.length >= 2) {
      const satId = buildPackage05RecordId('K05', i12Rule.ruleId, entityRef.id, 'saturation');
      saturationRecords.push({
        recordId: satId,
        ruleId: i12Rule.ruleId,
        targetEntity: entityRef,
        targetProperty: 'stability',
        modifierChannelCount: channels.length,
        channelLabels: channels.map((c) => c.description),
        diminishingReturnWarning: `${subject} has ${channels.length} stacked interaction channels; unbounded additive amplification blocked by saturation guard.`,
        syntheticModelRef: 'candidate_saturation_exponential',
        calibrationStatus: 'uncalibrated_synthetic_only',
        executionStatus: 'applicable_categorical_only',
        envelope: makeEnvelope({
          ruleId: i12Rule.ruleId,
          targetEntityId: entityRef.id,
          evidenceIds: channels.flatMap((c) => c.sourceEvidenceIds),
          chartVersion,
          trustCeiling: profileById[entityRef.id]?.trustCeiling ?? 'usable',
          executionStatus: 'applicable_categorical_only',
          limitations: ['Saturation parameters (L, k) uncalibrated pending .docx; diminishing-return warning recorded.'],
          extraKey: satId,
        }),
        empiricalStatus: 'not_validated',
      });
    }

    const compId = buildPackage05RecordId('K05', i13Rule.ruleId, entityRef.id, 'competition');
    const hasTension = supporting.length > 0 && constraining.length > 0;
    const compStatus: AnalyticalExecutionStatus =
      hasTension ? 'applicable_categorical_only' : 'applicable_and_executed';
    competitionProfiles.push({
      recordId: compId,
      ruleId: i13Rule.ruleId,
      targetEntity: entityRef,
      supportingChannels: supporting,
      constrainingChannels: constraining,
      hasSimultaneousTension: hasTension,
      competingInfluenceTriple: null,
      tripleStatus:
        supporting.length === 0 && constraining.length === 0
          ? 'no_competing_channels'
          : 'categorical_only_incompatible_or_uncalibrated_units',
      noScalarArbitraryCombination: true,
      executionStatus: compStatus,
      envelope: makeEnvelope({
        ruleId: i13Rule.ruleId,
        targetEntityId: entityRef.id,
        evidenceIds: channels.flatMap((c) => c.sourceEvidenceIds),
        chartVersion,
        trustCeiling: profileById[entityRef.id]?.trustCeiling ?? 'usable',
        executionStatus: compStatus,
        limitations: hasTension
          ? ['Simultaneous supporting & constraining channels retained separately; zero arbitrary scalar cancellation.']
          : [],
        extraKey: compId,
      }),
      empiricalStatus: 'not_validated',
    });

    if (hasTension) {
      pushPmlCandidate({
        ruleId: i13Rule.ruleId,
        ruleVersion: i13Rule.version,
        mechanism: 'I13',
        sourceEntity: entityRef,
        targetEntity: entityRef,
        targetEntityKind: subjClassToKind(subject),
        targetProperty: i13Rule.targetProperty,
        phaseRank: i13Rule.phaseRank,
        dependencyDepth: i13Rule.dependencyDepth,
        ruleOrder: i13Rule.ruleOrder,
        inputDependencyMode: i13Rule.inputDependencyMode,
        operationClass: i13Rule.operationClass,
        sourceEvidenceIds: Array.from(new Set(channels.flatMap((c) => c.sourceEvidenceIds))),
        qualifyingEvidenceIds: Array.from(new Set(channels.flatMap((c) => c.sourceEvidenceIds))),
        mathModelRef: i13Rule.mathModelId,
        mutuallyExclusiveWith: [...i13Rule.mutuallyExclusiveWith],
        precedenceOver: [...i13Rule.precedenceOver],
        chartFrame: 'vedic_lahiri',
        description: `I13 simultaneous tension: ${supporting.length} supporting vs ${constraining.length} constraining channel(s) retained.`,
        categoricalOutcome: 'i13_competing_tension_preserved',
        independentSupportOrCompensation: supporting.map((s) => s.description),
        unresolvedPrerequisites: [],
      });
    }
  }

  // Optional synthetic I13 competing-influence triple probes on compatible verified units
  for (const probe of syntheticCompetitionProbes ?? []) {
    const tripleRes = evaluateRuleMathModel('competing_influence_triple', probe.strengthSumS, {
      challengeC: probe.challengeSumC,
    });
    const compId = buildPackage05RecordId(
      'K05',
      i13Rule.ruleId,
      probe.targetEntity.id,
      `synthetic_triple_${probe.unit}`
    );
    competitionProfiles.push({
      recordId: compId,
      ruleId: i13Rule.ruleId,
      targetEntity: probe.targetEntity,
      supportingChannels: [
        {
          channelId: `synth_s_${compId}`,
          polarity: 'supporting',
          sourceMechanism: 'I02',
          ruleId: i13Rule.ruleId,
          description: `Compatible-unit support sum (${probe.unit})`,
          unit: probe.unit,
          numericValueIfCompatible: probe.strengthSumS,
          trustCeiling: 'usable',
          sourceEvidenceIds: [],
        },
      ],
      constrainingChannels: [
        {
          channelId: `synth_c_${compId}`,
          polarity: 'constraining',
          sourceMechanism: 'I04',
          ruleId: i13Rule.ruleId,
          description: `Compatible-unit challenge sum (${probe.unit})`,
          unit: probe.unit,
          numericValueIfCompatible: probe.challengeSumC,
          trustCeiling: 'usable',
          sourceEvidenceIds: [],
        },
      ],
      hasSimultaneousTension: true,
      competingInfluenceTriple: {
        unit: probe.unit,
        strengthSumS: probe.strengthSumS,
        challengeSumC: probe.challengeSumC,
        netBalance: tripleRes.r07Output?.netBalance ?? probe.strengthSumS - probe.challengeSumC,
        combinedIntensity: tripleRes.r07Output?.combinedIntensity ?? probe.strengthSumS + probe.challengeSumC,
        sharedIntensity:
          tripleRes.r07Output?.sharedIntensity ?? Math.min(probe.strengthSumS, probe.challengeSumC),
      },
      tripleStatus: 'computed_compatible_units',
      noScalarArbitraryCombination: true,
      executionStatus: 'applicable_numerically_uncalibrated',
      envelope: makeEnvelope({
        ruleId: i13Rule.ruleId,
        targetEntityId: probe.targetEntity.id,
        evidenceIds: [],
        chartVersion,
        trustCeiling: 'usable',
        executionStatus: 'applicable_numerically_uncalibrated',
        limitations: ['Compatible-unit R07 competing_influence_triple computed as uncalibrated mathematical probe.'],
        extraKey: compId,
      }),
      empiricalStatus: 'not_validated',
    });
  }

  // ============================================================================
  // E. Phase 3B Authoritative Spec Extensions:
  //    - Per-rule I05 Neecha Bhanga vs Neecha Bhanga Raja Yoga Audit (NB1–NB4)
  //    - §19 Multi-Model Sensitivity Comparisons (uncalibrated_synthetic_only)
  // ============================================================================
  const neechaBhangaAudit: K05NeechaBhangaAuditRecord[] = [];
  const nbRule = getR03InteractionRule('R03_INT_NEECHA_BHANGA_RULE_EVAL');
  const nbRajaRule = getR03InteractionRule('R03_INT_NEECHA_BHANGA_RAJA_YOGA');

  const moonD1 = d1LonBySubject.get('Moon');
  const moonSignIdx = moonD1?.sign ? (SIGNS as readonly string[]).indexOf(moonD1.sign) : -1;
  const KENDRA_HOUSES = new Set([1, 4, 7, 10]);
  const KENDRA_TRIKONA_HOUSES = new Set([1, 4, 5, 7, 9, 10]);

  const isInKendraFromLagnaOrMoon = (subj: PlanetaryStateSubjectName): boolean | null => {
    const info = d1LonBySubject.get(subj);
    if (!info) return null;
    if (info.house !== null && KENDRA_HOUSES.has(info.house)) return true;
    if (info.sign && moonSignIdx >= 0) {
      const sIdx = (SIGNS as readonly string[]).indexOf(info.sign);
      if (sIdx >= 0) {
        const hFromMoon = ((sIdx - moonSignIdx + 12) % 12) + 1;
        if (KENDRA_HOUSES.has(hFromMoon)) return true;
      }
    }
    return info.house !== null || (info.sign !== null && moonSignIdx >= 0) ? false : null;
  };

  for (const subject of ['Sun', 'Moon', 'Mars', 'Mercury', 'Jupiter', 'Venus', 'Saturn'] as const) {
    const digEv = k01Repo.natalEvidence.find(
      (e) =>
        e.subject.id === subject &&
        e.observation.code === 'VEDIC_D1_DIGNITY' &&
        e.verification.propagatedTrust !== 'blocked'
    );
    const digClass = getStrMeasurement(digEv, 'dignity');
    const digClassNorm = digClass?.toLowerCase().trim().replace(/[\s-]+/g, '_') ?? null;
    if (digClassNorm !== 'debilitated') continue;

    const d1Info = d1LonBySubject.get(subject);
    const d1Sign = d1Info?.sign ?? null;
    if (!d1Sign) continue;

    const entityRef = getEntityRef(subject);
    const d9Ev = k01Repo.natalEvidence.find(
      (e) =>
        e.subject.id === subject &&
        e.observation.code === 'VEDIC_VARGA_PLACEMENT' &&
        e.measurements.some((m) => m.metric === 'division' && m.value === 'D9') &&
        e.verification.propagatedTrust !== 'blocked'
    );
    const d9Sign = getStrMeasurement(d9Ev, 'sign');
    const d9Dignity = getStrMeasurement(d9Ev, 'dignity');
    const vargottamaEv = k01Repo.natalEvidence.find(
      (e) => e.subject.id === subject && e.observation.code === 'MODIFIER_VARGOTTAMA' && e.verification.propagatedTrust !== 'blocked'
    );

    const d1SignIdx = (SIGNS as readonly string[]).indexOf(d1Sign);
    const debLord =
      ((d1SignIdx >= 0 ? SIGN_LORDS[d1SignIdx] : undefined) as
        | PlanetaryStateSubjectName
        | undefined) ?? null;
    const exaltLordOfDebSign = (['Sun', 'Moon', 'Mars', 'Mercury', 'Jupiter', 'Venus', 'Saturn'] as const).find(
      (p) => SIGNS[Math.floor(BPHS_EXALTATION_DEGREES[p] / 30) % 12] === d1Sign
    ) ?? null;

    const ruleEvaluations: K05NeechaBhangaRuleResult[] = [];
    const auditEvidenceIds = new Set<string>();
    if (digEv) auditEvidenceIds.add(digEv.evidenceId);
    if (d1Info) auditEvidenceIds.add(d1Info.evidenceId);
    if (d9Ev) auditEvidenceIds.add(d9Ev.evidenceId);

    // NB1: Dispositor (lord of debilitation sign) placed in Kendra from Lagna or Moon
    const debLordKendra = debLord ? isInKendraFromLagnaOrMoon(debLord) : null;
    const debLordInfo = debLord ? d1LonBySubject.get(debLord) : undefined;
    if (debLordInfo) auditEvidenceIds.add(debLordInfo.evidenceId);
    ruleEvaluations.push({
      ruleCode: 'NB1_DEBILITATION_LORD_IN_KENDRA',
      label: 'Lord of debilitation sign in Kendra (1,4,7,10) from Lagna or Moon',
      satisfied: debLordKendra === null ? 'indeterminate' : debLordKendra,
      evidenceIds: debLordInfo ? [debLordInfo.evidenceId] : [],
      reason: debLord
        ? `${debLord} (lord of ${d1Sign}) in H${debLordInfo?.house ?? '?'} (${debLordKendra === true ? 'in Kendra' : debLordKendra === false ? 'not in Kendra' : 'indeterminate'}).`
        : 'Debilitation sign lord unavailable.',
    });

    // NB2: Planet exalted in that debilitation sign placed in Kendra from Lagna or Moon
    const exLordKendra = exaltLordOfDebSign ? isInKendraFromLagnaOrMoon(exaltLordOfDebSign) : null;
    const exLordInfo = exaltLordOfDebSign ? d1LonBySubject.get(exaltLordOfDebSign) : undefined;
    if (exLordInfo) auditEvidenceIds.add(exLordInfo.evidenceId);
    ruleEvaluations.push({
      ruleCode: 'NB2_EXALTATION_LORD_OF_SIGN_IN_KENDRA',
      label: `Planet exalted in ${d1Sign} in Kendra from Lagna or Moon`,
      satisfied: exaltLordOfDebSign
        ? exLordKendra === null
          ? 'indeterminate'
          : exLordKendra
        : false,
      evidenceIds: exLordInfo ? [exLordInfo.evidenceId] : [],
      reason: exaltLordOfDebSign
        ? `${exaltLordOfDebSign} (exalted in ${d1Sign}) in H${exLordInfo?.house ?? '?'} (${exLordKendra === true ? 'in Kendra' : exLordKendra === false ? 'not in Kendra' : 'indeterminate'}).`
        : `No classical planet is exalted in ${d1Sign}.`,
    });

    // NB3: Mutual exchange (Parivartana) or sidereal/Parashari aspect from debilitation-sign lord / exaltation lord (Q02-R01)
    const nbExchangeEv = parivartanaEvs.find(
      (pv) =>
        (pv.subject.id === subject && pv.relatedEntities.some((r) => r.id === debLord)) ||
        (pv.subject.id === debLord && pv.relatedEntities.some((r) => r.id === subject))
    );
    const nbAspectEv = k01Repo.natalEvidence.find(
      (e) =>
        e.observation.code === 'SIDEREAL_PLANETARY_ASPECT' &&
        e.verification.propagatedTrust !== 'blocked' &&
        ((e.subject.id === debLord || (exaltLordOfDebSign && e.subject.id === exaltLordOfDebSign)) &&
          e.relatedEntities.some((r) => r.id === subject))
    );
    const hasK01SiderealAspectEvidence = k01Repo.natalEvidence.some(
      (e) =>
        e.observation.code === 'SIDEREAL_PLANETARY_ASPECT' &&
        e.verification.propagatedTrust !== 'blocked'
    );
    const debLordEntityId = debLord ? `planet:${debLord}` : null;
    const exaltLordEntityId = exaltLordOfDebSign ? `planet:${exaltLordOfDebSign}` : null;
    const targetSubjectEntityId = `planet:${subject}`;
    const qualifiedK04ParashariAspectEdges = (k04Relational.nig.edges ?? []).filter(
      (edge) =>
        edge.relationshipType === 'parashari_graha_drishti' &&
        edge.chartFrame === 'vedic_lahiri' &&
        edge.methodology === 'vedic_parashari' &&
        edge.qualificationStatus !== 'blocked' &&
        edge.qualificationStatus !== 'deferred_to_k09' &&
        edge.verificationStatus.propagatedTrust !== 'blocked'
    );
    const nbK04AspectEdges = qualifiedK04ParashariAspectEdges.filter(
      (edge) =>
        edge.targetEntityId === targetSubjectEntityId &&
        ((debLordEntityId !== null && edge.sourceEntityId === debLordEntityId) ||
          (exaltLordEntityId !== null && edge.sourceEntityId === exaltLordEntityId))
    );
    const nbK04EvidenceIds = Array.from(
      new Set(nbK04AspectEdges.flatMap((edge) => edge.originalEvidenceIds))
    ).sort((a, b) => a.localeCompare(b));
    const hasAnySiderealAspectSource =
      hasK01SiderealAspectEvidence || qualifiedK04ParashariAspectEdges.length > 0;

    if (nbExchangeEv) auditEvidenceIds.add(nbExchangeEv.evidenceId);
    if (nbAspectEv) auditEvidenceIds.add(nbAspectEv.evidenceId);
    for (const evId of nbK04EvidenceIds) auditEvidenceIds.add(evId);

    const nb3EvidenceIds = Array.from(
      new Set([
        ...(nbExchangeEv ? [nbExchangeEv.evidenceId] : []),
        ...(nbAspectEv ? [nbAspectEv.evidenceId] : []),
        ...nbK04EvidenceIds,
      ])
    ).sort((a, b) => a.localeCompare(b));

    const nb3Satisfied: boolean | 'indeterminate' =
      nbExchangeEv || nbAspectEv || nbK04AspectEdges.length > 0
        ? true
        : hasAnySiderealAspectSource
        ? false
        : 'indeterminate';
    ruleEvaluations.push({
      ruleCode: 'NB3_DISPOSITOR_ASPECT_OR_PARIVARTANA',
      label: 'Aspected by or in Parivartana exchange with debilitation-sign lord / exaltation lord',
      satisfied: nb3Satisfied,
      evidenceIds: nb3EvidenceIds,
      reason: nbExchangeEv
        ? `Parivartana exchange between ${subject} and ${debLord}.`
        : nbAspectEv
        ? `${nbAspectEv.subject.id} casts sidereal aspect on debilitated ${subject}.`
        : nbK04AspectEdges.length > 0
        ? `K04 Parashari Graha Drishti (${nbK04AspectEdges
            .map(
              (edge) =>
                `${edge.sourceEntityId.replace('planet:', '')}->${subject} [${String(
                  edge.attributes?.drishtiType ?? 'drishti'
                )}]`
            )
            .join(', ')}) qualifies NB3 (Q02-R01 resolved via K04->K05 edge lineage).`
        : hasAnySiderealAspectSource
        ? `No Parivartana or Parashari/sidereal lordship aspect from ${debLord ?? 'dispositor'}${
            exaltLordOfDebSign ? `/${exaltLordOfDebSign}` : ''
          } detected onto ${subject}.`
        : 'No Parivartana detected and neither K01 SIDEREAL_PLANETARY_ASPECT nor K04 parashari_graha_drishti evidence is available (indeterminate; Q02-R01 missing-aspect safeguard).',
    });

    // NB4: Vargottama or D9 exaltation/own-sign strength
    const d9DigNorm = d9Dignity?.toLowerCase().trim().replace(/[\s-]+/g, '_') ?? null;
    const d9SignIdx = d9Sign ? (SIGNS as readonly string[]).indexOf(d9Sign) : -1;
    const d9ExaltSign = SIGNS[Math.floor(BPHS_EXALTATION_DEGREES[subject] / 30) % 12];
    const d9IsExaltedBySign = d9Sign !== null && d9Sign === d9ExaltSign;
    const d9IsOwnBySign = d9SignIdx >= 0 && SIGN_LORDS[d9SignIdx] === subject;
    const hasVargottama = Boolean(
      vargottamaEv &&
        !vargottamaEv.measurements.some((m) => m.metric === 'is_vargottama' && m.value === false)
    );
    const nb4Satisfied =
      hasVargottama ||
      d9DigNorm === 'exalted' ||
      d9DigNorm === 'own_sign' ||
      d9DigNorm === 'own' ||
      d9DigNorm === 'swakshetra' ||
      d9IsExaltedBySign ||
      d9IsOwnBySign;
    if (hasVargottama && vargottamaEv) auditEvidenceIds.add(vargottamaEv.evidenceId);
    ruleEvaluations.push({
      ruleCode: 'NB4_VARGOTTAMA_OR_D9_DIGNITY_SUPPORT',
      label: 'Vargottama (D1=D9) or Navamsa exaltation/own-sign reinforcement',
      satisfied: d9Ev ? nb4Satisfied : 'indeterminate',
      evidenceIds: [...(hasVargottama && vargottamaEv ? [vargottamaEv.evidenceId] : []), ...(d9Ev ? [d9Ev.evidenceId] : [])],
      reason: hasVargottama
        ? `${subject} is Vargottama in ${d1Sign}.`
        : d9DigNorm === 'exalted' ||
          d9DigNorm === 'own_sign' ||
          d9DigNorm === 'own' ||
          d9DigNorm === 'swakshetra'
        ? `${subject} attains ${d9Dignity} in D9 (${d9Sign}).`
        : d9IsExaltedBySign
        ? `${subject} is Exalted by D9 sign (${d9Sign}).`
        : d9IsOwnBySign
        ? `${subject} is in Own Sign in D9 (${d9Sign}).`
        : d9Ev
        ? `D9 placement (${d9Sign ?? '?'}) does not provide Vargottama/exalted/own-sign support.`
        : 'D9 data unavailable.',
    });

    const satisfiedRules = ruleEvaluations.filter((r) => r.satisfied === true);
    const neechaBhangaQualifies = satisfiedRules.length >= 1;
    const inKendraTrikona = d1Info?.house !== null && d1Info?.house !== undefined && KENDRA_TRIKONA_HOUSES.has(d1Info.house);
    const lordKendraTrikona =
      debLordInfo?.house !== null && debLordInfo?.house !== undefined && KENDRA_TRIKONA_HOUSES.has(debLordInfo.house);
    const neechaBhangaRajaYogaQualifies = neechaBhangaQualifies && (inKendraTrikona || lordKendraTrikona);

    const evList = Array.from(auditEvidenceIds).sort((a, b) => a.localeCompare(b));
    const trust = evaluateSelectiveUncertainty(evList, k01Repo).trustCeiling;

    const auditRec: K05NeechaBhangaAuditRecord = {
      auditId: buildPackage05RecordId('K05', nbRule.ruleId, entityRef.id, 'nb_audit'),
      entityId: entityRef.id,
      subject,
      d1Sign,
      d9Sign,
      ruleId: nbRule.ruleId,
      rajaYogaRuleId: nbRajaRule.ruleId,
      ruleEvaluations,
      qualifyingRuleCount: satisfiedRules.length,
      neechaBhangaQualifies,
      neechaBhangaRajaYogaQualifies,
      distinctFromRajaYoga: true,
      originalD1DebilitationPreserved: true,
      equivalentToExaltation: false,
      residualConstraintsPreserved: true,
      combinationPolicy: 'alternative_qualification',
      sourceEvidenceIds: evList,
      executionStatus: neechaBhangaQualifies ? 'applicable_and_executed' : 'applicable_categorical_only',
      envelope: makeEnvelope({
        ruleId: nbRule.ruleId,
        targetEntityId: entityRef.id,
        evidenceIds: evList,
        chartVersion,
        trustCeiling: trust,
        executionStatus: neechaBhangaQualifies ? 'applicable_and_executed' : 'applicable_categorical_only',
        limitations: [
          'Original D1 debilitation preserved; Neecha Bhanga neither erases D1 debilitation nor guarantees exaltation parity.',
          'Multiple satisfied NB pathways share alternative_qualification policy and never stack repeated bonuses.',
        ],
        extraKey: 'nb_audit',
      }),
      empiricalStatus: 'not_validated',
    };
    neechaBhangaAudit.push(auditRec);

    if (neechaBhangaQualifies) {
      const cancelId = buildPackage05RecordId('K05', nbRule.ruleId, entityRef.id, 'i05_neecha_bhanga');
      cancellationVsCompensationRecords.push({
        recordId: cancelId,
        ruleId: nbRule.ruleId,
        mechanismClass: 'I05_cancellation',
        targetEntity: entityRef,
        targetProperty: 'positional_integrity',
        affectedCondition: `D1 debilitation in ${d1Sign}`,
        originalConditionIntact: true,
        originalConditionLabel: 'debilitated',
        mitigatingOrCancellingChannel: satisfiedRules.map((s) => s.ruleCode).join(' | '),
        residualConstraints: [
          'Original D1 debilitation remains recorded in originalState; equivalence to exaltation explicitly blocked.',
          ...(neechaBhangaRajaYogaQualifies
            ? ['Qualifies separately under R03_INT_NEECHA_BHANGA_RAJA_YOGA (distinct configuration tier).']
            : []),
        ],
        calibrationStatus: 'calibrated_classical',
        sourceEvidenceIds: evList,
        trustCeiling: trust,
        executionStatus: 'applicable_and_executed',
        envelope: makeEnvelope({
          ruleId: nbRule.ruleId,
          targetEntityId: entityRef.id,
          evidenceIds: evList,
          chartVersion,
          trustCeiling: trust,
          executionStatus: 'applicable_and_executed',
          limitations: ['alternative_qualification deduplication applied across NB1–NB4 pathways.'],
          extraKey: cancelId,
        }),
        empiricalStatus: 'not_validated',
      });

      // Emit one candidate per satisfied pathway so ordering plan demonstrably exercises
      // `alternative_qualification` deduplication without stacking multiple bonuses.
      for (const sat of satisfiedRules) {
        pushPmlCandidate({
          ruleId: nbRule.ruleId,
          ruleVersion: nbRule.version,
          mechanism: 'I05',
          sourceEntity: entityRef,
          targetEntity: entityRef,
          targetEntityKind: 'planet',
          targetProperty: nbRule.targetProperty,
          phaseRank: nbRule.phaseRank,
          dependencyDepth: nbRule.dependencyDepth,
          ruleOrder: nbRule.ruleOrder,
          inputDependencyMode: nbRule.inputDependencyMode,
          operationClass: nbRule.operationClass,
          sourceEvidenceIds: sat.evidenceIds.length > 0 ? sat.evidenceIds : evList,
          qualifyingEvidenceIds: sat.evidenceIds.length > 0 ? sat.evidenceIds : evList,
          mathModelRef: nbRule.mathModelId,
          mutuallyExclusiveWith: [...nbRule.mutuallyExclusiveWith],
          precedenceOver: [...nbRule.precedenceOver],
          chartFrame: 'vedic_lahiri',
          description: `Neecha Bhanga I05 pathway (${sat.ruleCode}) preserving original D1 debilitation + residual.`,
          categoricalOutcome: `neecha_bhanga_i05_${sat.ruleCode.toLowerCase()}`,
          independentSupportOrCompensation: [sat.ruleCode],
          unresolvedPrerequisites: [],
        });
      }

      if (neechaBhangaRajaYogaQualifies) {
        pushPmlCandidate({
          ruleId: nbRajaRule.ruleId,
          ruleVersion: nbRajaRule.version,
          mechanism: 'I14',
          sourceEntity: entityRef,
          targetEntity: entityRef,
          targetEntityKind: 'planet',
          targetProperty: nbRajaRule.targetProperty,
          phaseRank: nbRajaRule.phaseRank,
          dependencyDepth: nbRajaRule.dependencyDepth,
          ruleOrder: nbRajaRule.ruleOrder,
          inputDependencyMode: nbRajaRule.inputDependencyMode,
          operationClass: nbRajaRule.operationClass,
          sourceEvidenceIds: evList,
          qualifyingEvidenceIds: evList,
          mathModelRef: nbRajaRule.mathModelId,
          mutuallyExclusiveWith: [...nbRajaRule.mutuallyExclusiveWith],
          precedenceOver: [...nbRajaRule.precedenceOver],
          chartFrame: 'vedic_lahiri',
          description: `Neecha Bhanga Raja Yoga configuration for ${subject} (tracked separately from positional_integrity I05 cancellation).`,
          categoricalOutcome: 'neecha_bhanga_raja_yoga',
          independentSupportOrCompensation: satisfiedRules.map((s) => s.ruleCode),
          unresolvedPrerequisites: [],
        });
      }
    }
  }

  // §19 Multi-Model Sensitivity Comparisons (Strict non-binding uncalibrated probes)
  const modelSensitivityRecords: K05ModelSensitivityRecord[] = [];
  const shadbalaValues: number[] = [];
  for (const subject of ['Sun', 'Moon', 'Mars', 'Mercury', 'Jupiter', 'Venus', 'Saturn'] as const) {
    const capSig =
      k02State.subjectStates[subject]?.dimensions.capacity.signals.find(
        (s) => s.signalKey === 'canonical_shadbala_bphs_rupa_ratio'
      ) ??
      k02State.subjectStates[subject]?.dimensions.capacity.signals.find(
        (s) => s.signalKey === 'shadbala_bphs_rupa_ratio'
      );
    if (capSig && typeof capSig.normalizedValue === 'number' && capSig.normalizedValue > 0) {
      shadbalaValues.push(Number(capSig.normalizedValue.toFixed(6)));
    }
  }
  if (shadbalaValues.length > 0) {
    const arith = shadbalaValues.reduce((a, b) => a + b, 0) / shadbalaValues.length;
    const geom = Math.exp(
      shadbalaValues.reduce((a, b) => a + Math.log(Math.max(1e-9, b)), 0) / shadbalaValues.length
    );
    const minVal = Math.min(...shadbalaValues);
    const maxVal = Math.max(...shadbalaValues);
    modelSensitivityRecords.push({
      sensitivityId: `sens_${sha256Hex(`shadbala|${shadbalaValues.join(',')}`).slice(0, 16)}`,
      scopeLabel: 'classical_7_shadbala_rupa_ratios',
      entityId: 'chart:global',
      sampleInputs: shadbalaValues,
      arithmeticMean: Number(arith.toFixed(6)),
      geometricMean: Number(geom.toFixed(6)),
      minimumValue: Number(minVal.toFixed(6)),
      spreadRange: Number((maxVal - minVal).toFixed(6)),
      calibrationStatus: 'uncalibrated_synthetic_only',
      approvedYsiOrPhiFormula: false,
      explanation:
        'Compares arithmetic vs geometric vs minimum aggregation sensitivity on Shadbala Rupa ratios without adopting any canonical PHI or YSI scalar formula.',
      empiricalStatus: 'not_validated',
    });
  }

  const diagProbe = [1.0, 0.5, 0.25];
  const diagArith = diagProbe.reduce((a, b) => a + b, 0) / diagProbe.length;
  const diagGeom = Math.exp(diagProbe.reduce((a, b) => a + Math.log(b), 0) / diagProbe.length);
  modelSensitivityRecords.push({
    sensitivityId: `sens_${sha256Hex('diag_probe|1,0.5,0.25').slice(0, 16)}`,
    scopeLabel: 'multi_model_dispersion_diagnostic_probe',
    entityId: 'chart:global',
    sampleInputs: diagProbe,
    arithmeticMean: Number(diagArith.toFixed(6)),
    geometricMean: Number(diagGeom.toFixed(6)),
    minimumValue: 0.25,
    spreadRange: 0.75,
    calibrationStatus: 'uncalibrated_synthetic_only',
    approvedYsiOrPhiFormula: false,
    explanation:
      'Reference sensitivity comparison demonstrating divergence between arithmetic mean, geometric mean, and minimum bottleneck without establishing production weighting.',
    empiricalStatus: 'not_validated',
  });

  return {
    targetProfiles: {
      byEntityId: profileById,
      list: profileList,
    },
    degreeSensitivityRecords: {
      pairInteractions,
      boundaryRisks,
      exaltationDebilitationDistances,
      nakshatraBoundaryProximities,
      kinematicSpeedProfiles,
      syntheticCurveEvaluations,
      summary: {
        totalPairsEvaluated: pairInteractions.length,
        tightConjunctionCount: pairInteractions.filter(
          (p) => p.proximityBand === 'tight_exact_conjunction'
        ).length,
        wideConjunctionCount: pairInteractions.filter(
          (p) => p.proximityBand === 'wide_sign_co_occupancy'
        ).length,
        boundaryRiskEntityCount: boundaryRisks.length,
        nakshatraBoundaryRiskCount: nakshatraBoundaryProximities.filter((n) => n.nearNakshatraJunction).length,
        stationaryCandidateCount: kinematicSpeedProfiles.filter((k) => k.isStationaryCandidate).length,
        canonicalCurveStatus: 'applicable_numerically_uncalibrated',
      },
    },
    independentContributionRecords,
    reinforcementRecords,
    attenuationRecords,
    cancellationVsCompensationRecords,
    neechaBhangaAudit,
    transformationRecords,
    limitationRecords,
    conditionalActivationRecords,
    synergyRecords,
    saturationRecords,
    competitionProfiles,
    modelSensitivityRecords,
    candidateOperations,
  };
}

function subjClassToKind(subject: PlanetaryStateSubjectName) {
  if (subject === 'Ascendant') return 'ascendant' as const;
  if (subject === 'Rahu' || subject === 'Ketu') return 'node' as const;
  return 'planet' as const;
}
