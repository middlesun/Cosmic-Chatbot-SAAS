/**
 * CosmicCouncil Proprietary Analytical Intelligence Kernel — K07 Proposition Alignment & CF01–CF14 Detection
 *
 * Pure TypeScript / Web-standard implementation (zero Node built-ins; Cloudflare Workers safe).
 * Zero LLM calls, zero live API calls, zero DB writes, zero mutation of K01–K06 inputs.
 *
 * Implements:
 *  - 10-Axis Proposition Alignment Test (`evaluatePropositionAlignment`, K07 v1.0 §22 & Plan §43)
 *  - Systematic Conflict Candidate Detection across all 14 Conflict Families (`CF01`–`CF14`, §3–§17)
 *  - Package 04 Issue Register provenance preservation (#1, #2, #3, #4, #5, #6, #7, #8)
 *  - Independence group deduplication via K01 overlap graph (`lineageGraph.overlapRelations`)
 *  - Root-vs-dependent conflict linking (`rootConflictIds` / `dependentConflictIds`)
 */

import { sha256Hex } from './lineage';
import { getVerificationRecord } from './r08VerificationRegistry';
import type { AnalyticalKernelK03AuthorityResult } from './k03Types';
import type { K04RelationalIntelligenceResult } from './k03k04Pipeline';
import type { AnalyticalKernelK05InteractionResult } from './k05Types';
import type { AnalyticalKernelK06StructuralResult } from './k06Types';
import {
  PLANETARY_STATE_SUBJECTS,
  PHI_READY_PLANETS,
  type AnalyticalEvidenceRepository,
  type AnalyticalKernelK02StateResult,
  type CanonicalEvidenceObject,
  type EvidenceMeasurement,
  type PlanetaryStateSubjectName,
} from './types';
import {
  K07_ALIGNMENT_AXES,
  type EvaluateK07DetectionOptions,
  type K07AlignedSideSpec,
  type K07AlignmentAxisId,
  type K07AlignmentVerdict,
  type K07AxisComparisonResult,
  type K07CompetingMathInput,
  type K07ConflictFamilyId,
  type K07ConflictOrigin,
  type K07DetectionStatus,
  type K07RobustnessStatus,
  type PropositionAlignmentAssessment,
} from './k07Types';

// ============================================================================
// 1. 10-Axis Proposition Alignment Test (K07 §22 & Master Plan §43)
// ============================================================================

function normVal(v: string | null | undefined): string {
  return String(v ?? '').trim().toLowerCase();
}

export function evaluatePropositionAlignment(input: {
  probeId?: string;
  sideA: K07AlignedSideSpec;
  sideB: K07AlignedSideSpec;
  mutuallyExclusiveClaims?: boolean;
}): PropositionAlignmentAssessment {
  const { sideA, sideB } = input;
  const comparisons = {} as Record<K07AlignmentAxisId, K07AxisComparisonResult>;

  const compareAxis = (
    axis: K07AlignmentAxisId,
    rawA: string | null | undefined,
    rawB: string | null | undefined
  ): K07AxisComparisonResult => {
    const valA = rawA ? String(rawA).trim() : null;
    const valB = rawB ? String(rawB).trim() : null;
    if (!valA || !valB) {
      return {
        axis,
        match: 'missing',
        valueA: valA,
        valueB: valB,
        note: `Missing ${axis} metadata on one or both sides.`,
      };
    }
    if (normVal(valA) === normVal(valB)) {
      return {
        axis,
        match: 'identical',
        valueA: valA,
        valueB: valB,
        note: `${axis} aligned ("${valA}").`,
      };
    }
    return {
      axis,
      match: 'divergent',
      valueA: valA,
      valueB: valB,
      note: `${axis} differs ("${valA}" vs "${valB}").`,
    };
  };

  for (const axis of K07_ALIGNMENT_AXES) {
    const aVal = axis === 'units' ? sideA.units : sideA[axis];
    const bVal = axis === 'units' ? sideB.units : sideB[axis];
    comparisons[axis] = compareAxis(axis, aVal, bVal);
  }

  const allTenAxesAligned = K07_ALIGNMENT_AXES.every((ax) => comparisons[ax].match === 'identical');
  const anyMissing = K07_ALIGNMENT_AXES.some((ax) => comparisons[ax].match === 'missing');
  const bothComputationalFacts = Boolean(sideA.isComputationalFact && sideB.isComputationalFact);
  const sameConventions =
    normVal(sideA.conventionsKey ?? 'default') === normVal(sideB.conventionsKey ?? 'default');
  const claimsDiverge = normVal(sideA.claimSignature) !== normVal(sideB.claimSignature);

  // Rule §22 / §16: Identical astronomical/computational inputs, conventions, frame, and subject producing
  // divergent calculations => CF13 computational discrepancy, non-astrologically reconcilable!
  const isIdenticalInputComputationalDiscrepancy =
    bothComputationalFacts &&
    sameConventions &&
    comparisons.subject.match === 'identical' &&
    comparisons.chartFrame.match === 'identical' &&
    comparisons.methodology.match === 'identical' &&
    comparisons.temporalScope.match === 'identical' &&
    comparisons.units.match !== 'divergent' &&
    claimsDiverge;

  let alignmentVerdict: K07AlignmentVerdict;
  let directlyComparable = false;
  let directContradictionEligible = false;
  let nonAstrologicallyReconcilable = false;
  let rationale = '';

  if (isIdenticalInputComputationalDiscrepancy) {
    alignmentVerdict = 'computational_discrepancy_same_inputs';
    directlyComparable = true;
    directContradictionEligible = false; // Flagged as computational bug/discrepancy, blocked from astrological reconciliation
    nonAstrologicallyReconcilable = true;
    rationale =
      'Identical inputs, chart frame, and conventions yielded conflicting computational facts; flagged nonAstrologicallyReconcilable for foundational verification (cannot be resolved by astrological interpretation).';
  } else if (
    sideA.polarity === 'indeterminate' ||
    sideB.polarity === 'indeterminate' ||
    anyMissing
  ) {
    alignmentVerdict = 'indeterminate_alignment';
    directlyComparable = false;
    directContradictionEligible = false;
    rationale =
      'One or more alignment axes or evidence polarities are indeterminate or missing; cannot assert direct contradiction.';
  } else if (comparisons.chartFrame.match === 'divergent') {
    alignmentVerdict = 'different_frame';
    directlyComparable = false;
    directContradictionEligible = false;
    rationale = `Cross-frame difference (${sideA.chartFrame} vs ${sideB.chartFrame}); frames remain isolated rather than contradictory.`;
  } else if (comparisons.methodology.match === 'divergent') {
    alignmentVerdict = 'different_methodology';
    directlyComparable = false;
    directContradictionEligible = false;
    rationale = `Methodological or convention divergence (${sideA.methodology} vs ${sideB.methodology}); requires convention isolation rather than contradiction.`;
  } else if (comparisons.temporalScope.match === 'divergent') {
    alignmentVerdict = 'different_temporal_scope';
    directlyComparable = false;
    directContradictionEligible = false;
    rationale = `Temporal scope difference (${sideA.temporalScope} vs ${sideB.temporalScope}); natal architecture stays isolated from temporal activation.`;
  } else if (comparisons.units.match === 'divergent') {
    alignmentVerdict = 'incompatible_units';
    directlyComparable = false;
    directContradictionEligible = false;
    rationale = `Incompatible units (${sideA.units} vs ${sideB.units}); quantities cannot be added or treated as direct logical opposites.`;
  } else if (
    comparisons.targetProperty.match === 'divergent' ||
    comparisons.measurementMeaning.match === 'divergent'
  ) {
    alignmentVerdict = 'different_dimension';
    directlyComparable = false;
    directContradictionEligible = false;
    rationale = `Different analytical properties (${sideA.targetProperty} vs ${sideB.targetProperty}); dimensional contrast is not a contradiction.`;
  } else if (
    comparisons.proposition.match === 'divergent' ||
    comparisons.analyticalObjective.match === 'divergent' ||
    comparisons.requiredConditions.match === 'divergent' ||
    comparisons.subject.match === 'divergent'
  ) {
    alignmentVerdict = 'different_scope_or_proposition';
    directlyComparable = false;
    directContradictionEligible = false;
    rationale = `Proposition, functional scope, or qualifying conditions differ (${sideA.proposition} vs ${sideB.proposition}); avoids false contradiction.`;
  } else if (allTenAxesAligned) {
    directlyComparable = true;
    const oppositePolarities =
      (sideA.polarity === 'supporting' && sideB.polarity === 'constraining') ||
      (sideA.polarity === 'constraining' && sideB.polarity === 'supporting');
    if (input.mutuallyExclusiveClaims && claimsDiverge && oppositePolarities) {
      alignmentVerdict = 'aligned_contradictory';
      directContradictionEligible = true;
      rationale =
        'All 10 alignment axes match identically and claims are mutually exclusive on identical conditions.';
    } else {
      alignmentVerdict = 'aligned_competing';
      directContradictionEligible = false;
      rationale =
        'All 10 alignment axes align; opposing supporting and constraining forces operate simultaneously as competing influences rather than logical impossibility.';
    }
  } else {
    alignmentVerdict = 'indeterminate_alignment';
    rationale = 'Partial alignment across axes; retained without forcing contradiction.';
  }

  const naturalKey = `${input.probeId ?? ''}|${sideA.subject}|${sideA.proposition}|${sideA.chartFrame}|${sideA.methodology}|${sideB.chartFrame}|${sideB.methodology}|${sideA.claimSignature}|${sideB.claimSignature}`;
  return {
    alignmentId: `align_${sha256Hex(naturalKey).slice(0, 24)}`,
    sideALabel: sideA.label,
    sideBLabel: sideB.label,
    axisComparisons: comparisons,
    allTenAxesAligned,
    directlyComparable,
    directContradictionEligible,
    nonAstrologicallyReconcilable,
    alignmentVerdict,
    rationale,
  };
}

// ============================================================================
// 2. Candidate Contract & Independence Helpers
// ============================================================================

export interface RawConflictCandidate {
  candidateKey: string;
  rootGroupKey: string | null;
  dependsOnRootKey: string | null;
  propagationMechanism?: string;
  conflictFamilies: K07ConflictFamilyId[];
  primaryConflictFamily: K07ConflictFamilyId;
  origin: K07ConflictOrigin;
  subjects: string[];
  propositionRef: string;
  analyticalScope: string;
  supportingEvidenceIds: string[];
  constrainingEvidenceIds: string[];
  methodologicalRefs: string[];
  chartFrameRefs: string[];
  temporalScopeRefs: string[];
  contextualAuthorityIds: string[];
  originalStateRefs: string[];
  interactionRefs: string[];
  structuralFindingRefs: string[];
  sideA: K07AlignedSideSpec;
  sideB: K07AlignedSideSpec;
  alignment: PropositionAlignmentAssessment;
  mutuallyExclusiveClaims?: boolean;
  hasQualifiedModification?: boolean;
  modificationMechanismHint?: 'I04' | 'I05' | 'I06' | 'I07' | null;
  prerequisiteHint?: {
    status: 'satisfied' | 'failed' | 'indeterminate';
    reason?: string;
  } | null;
  propagationGates?: {
    hasValidK04Connectivity?: boolean;
    targetApplicable?: boolean;
    qualifiedK05Transmission?: boolean;
    retainsLineage?: boolean;
  };
  isConditionalOpposition?: boolean;
  isComplementaryStructure?: boolean;
  isMissingCriticalData?: boolean;
  competingMathInput?: Omit<K07CompetingMathInput, 'profileId' | 'label'> | null;
  detectionStatus: K07DetectionStatus;
  robustnessStatus: K07RobustnessStatus;
  sensitivityClasses: string[];
  birthTimeSensitive: boolean;
  sandhiOrBoundaryRisk: boolean;
  conventionSensitive: boolean;
  sensitivityReasons: string[];
  issueRegisterRefs: string[];
  unresolvedConditions: string[];
  residualFindings: Array<{ findingKey: string; summary: string; remainsActive: boolean }>;
  mechanismSummary: string;
  nonCollapseNote: string;
  extraMeasurements?: Array<{
    metric: string;
    value: number | string | boolean | null;
    unit: string | null;
    modelRef: string;
  }>;
}

function getNumMeasurement(ev: CanonicalEvidenceObject | undefined, metric: string): number | null {
  if (!ev) return null;
  const m = ev.measurements.find((x: EvidenceMeasurement) => x.metric === metric);
  return typeof m?.value === 'number' && Number.isFinite(m.value) ? m.value : null;
}

function getStrMeasurement(ev: CanonicalEvidenceObject | undefined, metric: string): string | null {
  if (!ev) return null;
  const m = ev.measurements.find((x: EvidenceMeasurement) => x.metric === metric);
  return typeof m?.value === 'string' && m.value.trim().length > 0 ? m.value : null;
}

function getBoolMeasurement(ev: CanonicalEvidenceObject | undefined, metric: string): boolean | null {
  if (!ev) return null;
  const m = ev.measurements.find((x: EvidenceMeasurement) => x.metric === metric);
  return typeof m?.value === 'boolean' ? m.value : null;
}

function isWeakDignityToken(d: string | null | undefined): boolean {
  const t = String(d ?? '').toLowerCase();
  return ['debilitated', 'neecha', 'enemy', 'shatru', 'great_enemy', 'adhi_shatru'].includes(t);
}

function isStrongDignityToken(d: string | null | undefined): boolean {
  const t = String(d ?? '').toLowerCase();
  return ['exalted', 'uchcha', 'moolatrikona', 'own_sign', 'swakshetra', 'great_friend', 'adhi_mitra'].includes(t);
}

function getSubjectD1Dignity(
  k02: AnalyticalKernelK02StateResult,
  subject: PlanetaryStateSubjectName | string
): string | null {
  const sState = k02.subjectStates[subject as PlanetaryStateSubjectName];
  const obs = sState?.dimensions.integrity.directObservations.find(
    (o) => o.key === 'vedic_d1_dignity' || o.key === 'dignity'
  );
  if (obs?.value !== undefined && obs.value !== null) return String(obs.value);
  const classic = (k02.phiReadyProjection.classicalPlanets as Record<string, { d1Integrity?: { dignityClass?: string | null } }>)[subject];
  return classic?.d1Integrity?.dignityClass ?? null;
}

// ============================================================================
// 3. Systematic CF01–CF14 Conflict Candidate Detection (Read-Only K01–K06)
// ============================================================================

export function detectK07ConflictCandidates(
  k01: AnalyticalEvidenceRepository,
  k02: AnalyticalKernelK02StateResult,
  k03: AnalyticalKernelK03AuthorityResult,
  k04: K04RelationalIntelligenceResult,
  k05: AnalyticalKernelK05InteractionResult,
  k06: AnalyticalKernelK06StructuralResult,
  options?: EvaluateK07DetectionOptions
): {
  candidates: RawConflictCandidate[];
  alignmentAssessments: PropositionAlignmentAssessment[];
  rawOverlapGroupByEvidenceId: Map<string, string[]>;
} {
  // Touch R08 verification records cleanly to guarantee Phase 6 rule registration integrity
  getVerificationRecord('K07_PROPOSITION_ALIGNMENT_TEST');
  getVerificationRecord('K07_CONFLICT_DETECTION_CF01_CF14');

  const candidates: RawConflictCandidate[] = [];
  const alignmentAssessments: PropositionAlignmentAssessment[] = [];

  const evById = new Map<string, CanonicalEvidenceObject>();
  for (const ev of k01.natalEvidence) evById.set(ev.evidenceId, ev);
  for (const ev of k01.temporalEvidence) evById.set(ev.evidenceId, ev);

  // Build overlap groups per evidenceId so partial_mathematical_overlap & exact_duplicate share one independence group
  const rawOverlapGroupByEvidenceId = new Map<string, string[]>();
  for (const rel of k01.lineageGraph.overlapRelations) {
    if (
      rel.overlapType === 'partial_mathematical_overlap' ||
      rel.overlapType === 'exact_duplicate' ||
      rel.overlapType === 'shared_upstream_dependency'
    ) {
      const grp = `ovgrp_${rel.overlapType}_${sha256Hex([rel.evidenceIdA, rel.evidenceIdB].sort().join('|')).slice(0, 12)}`;
      for (const id of [rel.evidenceIdA, rel.evidenceIdB]) {
        const list = rawOverlapGroupByEvidenceId.get(id) ?? [];
        if (!list.includes(grp)) list.push(grp);
        rawOverlapGroupByEvidenceId.set(id, list);
      }
    }
  }

  const pushCandidate = (c: Omit<RawConflictCandidate, 'alignment'> & { mutuallyExclusiveClaims?: boolean }) => {
    const alignment = evaluatePropositionAlignment({
      probeId: c.candidateKey,
      sideA: c.sideA,
      sideB: c.sideB,
      mutuallyExclusiveClaims: c.mutuallyExclusiveClaims,
    });
    alignmentAssessments.push(alignment);
    candidates.push({ ...c, alignment });
  };

  // Pre-compute sensitivity helper per subject
  const s15SensitiveSubjects = new Set<string>();
  for (const sc of k06.natalStructuralSignature.robustnessProfile.sensitivity.scenarios) {
    for (const ac of sc.astronomicalChanges) {
      if (ac.deltaDeg > 0) s15SensitiveSubjects.add(ac.subject);
    }
    for (const cc of sc.classificationChanges) {
      s15SensitiveSubjects.add(cc.entity.replace(/^planet:|^ascendant:/, ''));
    }
  }

  // --------------------------------------------------------------------------
  // CF01 (Dimensional) & CF02 (Positional–Quantitative) per classical planet
  // --------------------------------------------------------------------------
  for (const planet of PHI_READY_PLANETS) {
    const proj = k02.phiReadyProjection.classicalPlanets[planet];
    const subjState = k02.subjectStates[planet];
    const d1Dignity = proj.d1Integrity.dignityClass;
    const sbRatio = proj.shadbalaRupaRatio.ratio;
    const sbRupas = proj.shadbalaRupaRatio.totalRupas;
    const bphsMin = proj.shadbalaRupaRatio.bphsMinRupas;
    const sbEvId = proj.shadbalaRupaRatio.sourceEvidenceId;
    const digEvId = proj.d1Integrity.sourceEvidenceIds[0] ?? null;

    // Strength vs operating condition (K02 strength_vs_condition_tension or K05 competing channels)
    const isCombust = proj.motionAndConditions.isCombust === true;
    const isGandanta = proj.motionAndConditions.isGandanta === true;
    const isYuddhaLoser =
      proj.motionAndConditions.inGrahaYuddha === true &&
      proj.motionAndConditions.grahaYuddhaRole === 'loser';

    if (
      (sbRatio !== null && sbRatio >= 1.0 && (isCombust || isGandanta || isYuddhaLoser)) ||
      (subjState?.overlays.conflict.conflicts.some((c) => c.conflictType === 'strength_vs_condition_tension') ?? false)
    ) {
      const condFlags = [
        ...(isCombust ? ['combust'] : []),
        ...(isGandanta ? ['gandanta'] : []),
        ...(isYuddhaLoser ? ['graha_yuddha_loser'] : []),
      ];
      pushCandidate({
        candidateKey: `CF01_dim_strength_vs_cond_${planet}`,
        rootGroupKey: `root_constraint_${planet}`,
        dependsOnRootKey: null,
        conflictFamilies: ['CF01'],
        primaryConflictFamily: 'CF01',
        origin: 'primary',
        subjects: [`planet:${planet}`],
        propositionRef: `prop:dimensional_balance:${planet}:capacity_vs_operating_condition`,
        analyticalScope: 'natal_planetary_multidimensional_profile',
        supportingEvidenceIds: sbEvId ? [sbEvId] : [],
        constrainingEvidenceIds: proj.motionAndConditions.sourceEvidenceIds,
        methodologicalRefs: ['vedic_parashari'],
        chartFrameRefs: ['vedic_lahiri'],
        temporalScopeRefs: ['natal_invariant'],
        contextualAuthorityIds: k03.planetaryAuthorityEnrichment[planet]?.cearRecordIds.slice(0, 4) ?? [],
        originalStateRefs: sbEvId ? [sbEvId] : [],
        interactionRefs: k05.pml.entries
          .filter((e) => e.targetEntity.id === planet)
          .slice(0, 4)
          .map((e) => e.modificationId),
        structuralFindingRefs: [],
        sideA: {
          label: `${planet} quantitative capacity (${sbRatio ?? 'adequate'}x BPHS requirement)`,
          subject: `planet:${planet}`,
          targetProperty: 'planetary_capacity',
          proposition: `${planet}_natal_dimensional_assessment`,
          chartFrame: 'vedic_lahiri',
          methodology: 'vedic_parashari',
          temporalScope: 'natal_invariant',
          measurementMeaning: 'quantitative_strength_capacity',
          units: 'ratio',
          requiredConditions: 'shadbala_applicable_7_planet',
          analyticalObjective: 'planetary_quantitative_capacity',
          polarity: 'supporting',
          claimSignature: `sb_ratio=${sbRatio ?? 'high'}`,
        },
        sideB: {
          label: `${planet} operating condition (${condFlags.join(', ') || 'constrained'})`,
          subject: `planet:${planet}`,
          targetProperty: 'operating_condition',
          proposition: `${planet}_natal_dimensional_assessment`,
          chartFrame: 'vedic_lahiri',
          methodology: 'vedic_parashari',
          temporalScope: 'natal_invariant',
          measurementMeaning: 'operating_condition_affliction',
          units: 'categorical',
          requiredConditions: 'solar_or_nodal_angular_proximity',
          analyticalObjective: 'planetary_dignity_and_positional_condition',
          polarity: 'constraining',
          claimSignature: `cond=${condFlags.join('+')}`,
        },
        detectionStatus: subjState.overlays.reliability.overallTrust === 'provisional' ? 'provisional' : 'established',
        robustnessStatus: s15SensitiveSubjects.has(planet) ? 'sensitive' : 'stable',
        sensitivityClasses: s15SensitiveSubjects.has(planet) ? ['boundary-sensitive'] : ['robust'],
        birthTimeSensitive: subjState.overlays.reliability.birthTimeSensitive,
        sandhiOrBoundaryRisk: proj.motionAndConditions.sandhiRisk,
        conventionSensitive: subjState.overlays.reliability.conventionSensitive,
        sensitivityReasons: subjState.overlays.reliability.sensitivityReasons,
        issueRegisterRefs: [],
        unresolvedConditions: isYuddhaLoser ? ['KALA_YUDDHA_PLANETARY_WAR remains provisional'] : [],
        residualFindings: [
          {
            findingKey: `${planet}_capacity_preserved`,
            summary: `${planet} quantitative capacity and operating condition preserved as separate dimensions.`,
            remainsActive: true,
          },
        ],
        mechanismSummary: 'CF01 Dimensional contrast between quantitative Shadbala capacity and operating affliction.',
        nonCollapseNote: 'Capacity and operating condition are non-interchangeable dimensions; zero averaging applied.',
      });
    }

    // CF01 High Ishta vs Higher Kashta (with optional compatible-unit competing math!)
    if (
      proj.ishtaKashta.available &&
      proj.ishtaKashta.ishtaPhala !== null &&
      proj.ishtaKashta.kashtaPhala !== null &&
      Math.min(proj.ishtaKashta.ishtaPhala, proj.ishtaKashta.kashtaPhala) >= 12
    ) {
      const ikEv = proj.ishtaKashta.sourceEvidenceId ? [proj.ishtaKashta.sourceEvidenceId] : [];
      pushCandidate({
        candidateKey: `CF01_ishta_kashta_dual_${planet}`,
        rootGroupKey: null,
        dependsOnRootKey: null,
        conflictFamilies: ['CF01'],
        primaryConflictFamily: 'CF01',
        origin: 'primary',
        subjects: [`planet:${planet}`],
        propositionRef: `prop:ishta_kashta_balance:${planet}`,
        analyticalScope: 'natal_planetary_ishta_kashta_channels',
        supportingEvidenceIds: ikEv,
        constrainingEvidenceIds: ikEv,
        methodologicalRefs: ['vedic_parashari'],
        chartFrameRefs: ['vedic_lahiri'],
        temporalScopeRefs: ['natal_invariant'],
        contextualAuthorityIds: [],
        originalStateRefs: ikEv,
        interactionRefs: [],
        structuralFindingRefs: [],
        sideA: {
          label: `${planet} Ishta Phala (${proj.ishtaKashta.ishtaPhala}V)`,
          subject: `planet:${planet}`,
          targetProperty: 'ishta_benefic_tendency',
          proposition: `${planet}_ishta_kashta_duality`,
          chartFrame: 'vedic_lahiri',
          methodology: 'vedic_parashari',
          temporalScope: 'natal_invariant',
          measurementMeaning: 'ishta_benefic_virupas',
          units: 'virupas',
          requiredConditions: 'uchcha_and_cheshta_available',
          analyticalObjective: 'planetary_quantitative_capacity',
          polarity: 'supporting',
          claimSignature: `ishta=${proj.ishtaKashta.ishtaPhala}`,
        },
        sideB: {
          label: `${planet} Kashta Phala (${proj.ishtaKashta.kashtaPhala}V)`,
          subject: `planet:${planet}`,
          targetProperty: 'kashta_challenging_tendency',
          proposition: `${planet}_ishta_kashta_duality`,
          chartFrame: 'vedic_lahiri',
          methodology: 'vedic_parashari',
          temporalScope: 'natal_invariant',
          measurementMeaning: 'kashta_challenging_virupas',
          units: 'virupas',
          requiredConditions: 'uchcha_and_cheshta_available',
          analyticalObjective: 'planetary_quantitative_capacity',
          polarity: 'constraining',
          claimSignature: `kashta=${proj.ishtaKashta.kashtaPhala}`,
        },
        competingMathInput: {
          strengthS: proj.ishtaKashta.ishtaPhala,
          challengeC: proj.ishtaKashta.kashtaPhala,
          unitS: 'virupas',
          unitC: 'virupas',
          scaleCompatible: true,
          modelRef: 'safe_competing_ratio',
        },
        detectionStatus: subjState.overlays.reliability.overallTrust === 'provisional' ? 'provisional' : 'established',
        robustnessStatus: 'stable',
        sensitivityClasses: ['robust'],
        birthTimeSensitive: false,
        sandhiOrBoundaryRisk: false,
        conventionSensitive: true,
        sensitivityReasons: ['Geometric Ishta/Kashta depends on Uchcha and Cheshta conventions (Issue #3).'],
        issueRegisterRefs: planet === 'Sun' || planet === 'Moon' ? ['ISSUE_#3'] : [],
        unresolvedConditions: [],
        residualFindings: [
          {
            findingKey: `${planet}_dual_ishta_kashta`,
            summary: `Dual Ishta (${proj.ishtaKashta.ishtaPhala}V) and Kashta (${proj.ishtaKashta.kashtaPhala}V) channels preserved without collapsing.`,
            remainsActive: true,
          },
        ],
        mechanismSummary: 'CF01 Dual Ishta vs Kashta Phala competing tendencies measured in compatible Virupas.',
        nonCollapseNote: 'Retains S, C, net S-C, combined intensity S+C, and coexistence min(S,C).',
      });
    }

    // CF02 (Positional–Quantitative): Weak dignity with substantial Shadbala (e.g. >= 0.80x) OR Strong dignity below minimum (< 1.0x)
    const isWeakDigHighSb = isWeakDignityToken(d1Dignity) && sbRatio !== null && sbRatio >= 0.8;
    const isStrongDigLowSb = isStrongDignityToken(d1Dignity) && sbRatio !== null && sbRatio < 1.0;
    if (isWeakDigHighSb || isStrongDigLowSb) {
      pushCandidate({
        candidateKey: `CF02_pos_quant_${planet}`,
        rootGroupKey: `root_constraint_${planet}`,
        dependsOnRootKey: null,
        conflictFamilies: ['CF02', 'CF01'],
        primaryConflictFamily: 'CF02',
        origin: 'primary',
        subjects: [`planet:${planet}`],
        propositionRef: `prop:positional_vs_quantitative:${planet}`,
        analyticalScope: 'd1_dignity_vs_shadbala_requirement',
        supportingEvidenceIds: isWeakDigHighSb
          ? [...(sbEvId ? [sbEvId] : [])]
          : [...(digEvId ? [digEvId] : [])],
        constrainingEvidenceIds: isWeakDigHighSb
          ? [...(digEvId ? [digEvId] : [])]
          : [...(sbEvId ? [sbEvId] : [])],
        methodologicalRefs: ['vedic_parashari'],
        chartFrameRefs: ['vedic_lahiri'],
        temporalScopeRefs: ['natal_invariant'],
        contextualAuthorityIds: k03.planetaryAuthorityEnrichment[planet]?.cearRecordIds.slice(0, 4) ?? [],
        originalStateRefs: [sbEvId, digEvId].filter((x): x is string => Boolean(x)),
        interactionRefs: [],
        structuralFindingRefs: [],
        sideA: {
          label: `${planet} D1 dignity (${d1Dignity ?? 'observed'})`,
          subject: `planet:${planet}`,
          targetProperty: 'positional_integrity',
          proposition: `${planet}_dignity_vs_quantitative_capacity`,
          chartFrame: 'vedic_lahiri',
          methodology: 'vedic_parashari',
          temporalScope: 'natal_invariant',
          measurementMeaning: 'essential_rashi_dignity',
          units: 'categorical',
          requiredConditions: 'd1_sidereal_position',
          analyticalObjective: 'planetary_dignity_and_positional_condition',
          polarity: isWeakDigHighSb ? 'constraining' : 'supporting',
          claimSignature: `d1_dignity=${d1Dignity}`,
        },
        sideB: {
          label: proj.shadbalaRupaRatio.passLowFlip
            ? `${planet} Shadbala DISPUTED PASS/LOW (${proj.shadbalaRupaRatio.basisNote ?? `provider=${sbRupas ?? 'N/A'}R vs sum6=${proj.shadbalaRupaRatio.componentSumRupas ?? 'N/A'}R`})`
            : `${planet} Shadbala (${sbRupas ?? 'N/A'}R / req ${bphsMin}R, ${(Number(sbRatio) * 100).toFixed(1)}%)`,
          subject: `planet:${planet}`,
          targetProperty: 'planetary_capacity',
          proposition: `${planet}_dignity_vs_quantitative_capacity`,
          chartFrame: 'vedic_lahiri',
          methodology: 'vedic_parashari',
          temporalScope: 'natal_invariant',
          measurementMeaning: 'six_fold_shadbala_virupas_rupas',
          units: 'rupas',
          requiredConditions: 'bphs_minimum_threshold',
          analyticalObjective: 'planetary_quantitative_capacity',
          polarity: isWeakDigHighSb ? 'supporting' : 'constraining',
          claimSignature: `sb_ratio=${sbRatio}${proj.shadbalaRupaRatio.passLowFlip ? ':disputed_pass_low_flip' : ''}`,
        },
        detectionStatus:
          proj.shadbalaRupaRatio.passLowFlip ||
          subjState.overlays.reliability.overallTrust === 'provisional'
            ? 'provisional'
            : 'established',
        robustnessStatus: proj.shadbalaRupaRatio.passLowFlip ? 'sensitive' : 'stable',
        sensitivityClasses: proj.shadbalaRupaRatio.passLowFlip
          ? ['convention_sensitive']
          : ['robust'],
        birthTimeSensitive: subjState.overlays.reliability.birthTimeSensitive,
        sandhiOrBoundaryRisk: false,
        conventionSensitive: true,
        sensitivityReasons: [
          'Dignity contributes partly to Uchcha/Sthana Bala; shared lineage must be tracked without double counting.',
          ...(proj.shadbalaRupaRatio.passLowFlip && proj.shadbalaRupaRatio.basisNote
            ? [proj.shadbalaRupaRatio.basisNote]
            : []),
        ],
        issueRegisterRefs: planet === 'Sun' || planet === 'Moon' ? ['ISSUE_#3', 'ISSUE_#5'] : [],
        unresolvedConditions: proj.shadbalaRupaRatio.passLowFlip
          ? [`disputed_shadbala_pass_low_flip:${planet}`]
          : [],
        residualFindings: [
          {
            findingKey: `${planet}_dignity_vs_shadbala`,
            summary: proj.shadbalaRupaRatio.passLowFlip
              ? `Positional dignity (${d1Dignity}) vs disputed Shadbala bases (${proj.shadbalaRupaRatio.basisNote ?? 'PASS/LOW flip'}).`
              : `Positional dignity (${d1Dignity}) and quantitative Shadbala (${sbRupas ?? 'N/A'}R) kept independent.`,
            remainsActive: true,
          },
        ],
        mechanismSummary: 'CF02 Positional–Quantitative profile preserving dignity vs Shadbala without averaging.',
        nonCollapseNote: 'D1 dignity partially overlaps with Sthana/Uchcha Bala in K01 lineage; non-independent evidence grouped.',
      });
    }
  }

  // --------------------------------------------------------------------------
  // CF03 (Intrinsic–Relational): Intrinsic condition vs D1 dispositor condition
  // --------------------------------------------------------------------------
  for (const subject of PLANETARY_STATE_SUBJECTS) {
    if (subject === 'Ascendant') continue;
    const d1Dep = k04.dispositorAnalysis.primaryD1Frame?.subjectProfiles[subject];
    if (!d1Dep || !d1Dep.directDispositorSubject) continue;
    const dispSubj = d1Dep.directDispositorSubject;
    if (dispSubj === subject) continue;

    const subjRel = k02.subjectStates[subject];
    const dispRel = k02.subjectStates[dispSubj as PlanetaryStateSubjectName];
    const subjDig = getSubjectD1Dignity(k02, subject);
    const dispDig = getSubjectD1Dignity(k02, dispSubj);
    const subjSb = subjRel?.dimensions.capacity.signals.find((s) => s.signalKey === 'shadbala_bphs_rupa_ratio')?.normalizedValue ?? null;
    const dispSb = dispRel?.dimensions.capacity.signals.find((s) => s.signalKey === 'shadbala_bphs_rupa_ratio')?.normalizedValue ?? null;

    const subjStrong = isStrongDignityToken(String(subjDig ?? '')) || (typeof subjSb === 'number' && subjSb >= 1.1);
    const subjWeak = isWeakDignityToken(String(subjDig ?? '')) || (typeof subjSb === 'number' && subjSb < 0.85);
    const dispStrong = isStrongDignityToken(String(dispDig ?? '')) || (typeof dispSb === 'number' && dispSb >= 1.1);
    const dispWeak = isWeakDignityToken(String(dispDig ?? '')) || (typeof dispSb === 'number' && dispSb < 0.85);

    if ((subjStrong && dispWeak) || (subjWeak && dispStrong)) {
      const label = subjStrong && dispWeak ? 'Exposed strength' : 'Supported weakness';
      pushCandidate({
        candidateKey: `CF03_intrinsic_rel_${subject}_disp_${dispSubj}`,
        rootGroupKey: null,
        dependsOnRootKey: `root_constraint_${subjStrong && dispWeak ? dispSubj : subject}`,
        propagationMechanism: 'I10_dependency_transmission_dispositor',
        conflictFamilies: ['CF03', 'CF09'],
        primaryConflictFamily: 'CF03',
        origin: 'relational',
        subjects: [`planet:${subject}`, `planet:${dispSubj}`],
        propositionRef: `prop:intrinsic_vs_dispositor:${subject}->${dispSubj}`,
        analyticalScope: 'd1_intrinsic_state_vs_sign_dispositor',
        supportingEvidenceIds: subjStrong ? subjRel.dimensions.integrity.supportedEvidenceIds : dispRel?.dimensions.integrity.supportedEvidenceIds ?? [],
        constrainingEvidenceIds: subjStrong ? dispRel?.dimensions.integrity.supportedEvidenceIds ?? [] : subjRel.dimensions.integrity.supportedEvidenceIds,
        methodologicalRefs: ['vedic_parashari'],
        chartFrameRefs: ['vedic_lahiri'],
        temporalScopeRefs: ['natal_invariant'],
        contextualAuthorityIds: [],
        originalStateRefs: d1Dep.sourceEvidenceIds.slice(0, 4),
        interactionRefs: k05.dependencyTransmissionRecords.transmissions
          .filter((t) => t.dependentEntity.id === subject)
          .slice(0, 3)
          .map((t) => t.recordId),
        structuralFindingRefs: [],
        sideA: {
          label: `${subject} intrinsic condition (${String(subjDig ?? 'observed')})`,
          subject: `planet:${subject}`,
          targetProperty: 'intrinsic_planetary_state',
          proposition: `${subject}_intrinsic_vs_dispositor_condition`,
          chartFrame: 'vedic_lahiri',
          methodology: 'vedic_parashari',
          temporalScope: 'natal_invariant',
          measurementMeaning: 'intrinsic_state',
          units: 'categorical',
          requiredConditions: 'd1_placement',
          analyticalObjective: 'planetary_health_evidence',
          polarity: subjStrong ? 'supporting' : 'constraining',
          claimSignature: `intrinsic=${String(subjDig ?? subjSb)}`,
        },
        sideB: {
          label: `${dispSubj} sign dispositor condition (${String(dispDig ?? 'observed')})`,
          subject: `planet:${dispSubj}`,
          targetProperty: 'dependency_condition',
          proposition: `${subject}_intrinsic_vs_dispositor_condition`,
          chartFrame: 'vedic_lahiri',
          methodology: 'vedic_parashari',
          temporalScope: 'natal_invariant',
          measurementMeaning: 'dispositor_support_quality',
          units: 'categorical',
          requiredConditions: 'k04_disposited_by_sign_lord',
          analyticalObjective: 'dispositor_dependency',
          polarity: dispStrong ? 'supporting' : 'constraining',
          claimSignature: `dispositor=${String(dispDig ?? dispSb)}`,
        },
        detectionStatus: 'established',
        robustnessStatus: 'stable',
        sensitivityClasses: ['robust'],
        birthTimeSensitive: false,
        sandhiOrBoundaryRisk: false,
        conventionSensitive: false,
        sensitivityReasons: [],
        issueRegisterRefs: [],
        unresolvedConditions: d1Dep.properties.depth.isInCycle
          ? [`Dispositor ${dispSubj} participates in closed cycle ${d1Dep.sccId ?? ''}; first-order transmission only.`]
          : [],
        residualFindings: [
          {
            findingKey: `${subject}_${label.toLowerCase().replace(/\s+/g, '_')}`,
            summary: `${label}: ${subject} intrinsic state and ${dispSubj} dispositor state remain distinct.`,
            remainsActive: true,
          },
        ],
        mechanismSummary: `CF03 ${label} (${subject} vs sign dispositor ${dispSubj}).`,
        nonCollapseNote: 'A strong planet does not auto-become weak from a constrained dispositor, nor vice-versa.',
      });
    }
  }

  // --------------------------------------------------------------------------
  // CF04 (Authority–Condition): High structural authority / house governance + constrained state
  // --------------------------------------------------------------------------
  for (const subject of PLANETARY_STATE_SUBJECTS) {
    if (subject === 'Ascendant' || subject === 'Rahu' || subject === 'Ketu') continue;
    const p09 = k03.functionalOrientationProfiles[subject];
    const dom = k06.natalStructuralSignature.dominanceProfile.find((d) => d.subject === subject);
    const subjState = k02.subjectStates[subject];
    const dig = getSubjectD1Dignity(k02, subject);
    const hasConstrainedState =
      isWeakDignityToken(String(dig ?? '')) ||
      (k02.phiReadyProjection.classicalPlanets[subject]?.motionAndConditions.isCombust ?? false) ||
      (k02.phiReadyProjection.classicalPlanets[subject]?.motionAndConditions.isGandanta ?? false);
    const highAuthority =
      p09?.lagnesha === true ||
      p09?.yogakaraka === true ||
      (p09?.directHouseLordships.ruledHouses.length ?? 0) >= 2 ||
      (p09?.directHouseLordships.trikonaHouses.length ?? 0) >= 1 ||
      dom?.axes.functional?.qualitativeTier === 'high' ||
      (dom?.activeDominanceAxesCount ?? 0) >= 4;

    if (highAuthority && hasConstrainedState) {
      const ruled = p09?.directHouseLordships.ruledHouses.map((h) => `H${h}`).join(', ') || 'key roles';
      pushCandidate({
        candidateKey: `CF04_auth_cond_${subject}`,
        rootGroupKey: null,
        dependsOnRootKey: `root_constraint_${subject}`,
        propagationMechanism: 'S04_authority_vulnerability_exposure',
        conflictFamilies: ['CF04', 'CF01'],
        primaryConflictFamily: 'CF04',
        origin: 'derived',
        subjects: [`planet:${subject}`, ...((p09?.directHouseLordships.ruledHouses ?? []).map((h) => `house:H${h}`))],
        propositionRef: `prop:authority_vs_condition:${subject}`,
        analyticalScope: `house_governance_structural_exposure:${ruled}`,
        supportingEvidenceIds: p09?.cearRecordIds.slice(0, 3) ?? [],
        constrainingEvidenceIds: subjState.dimensions.integrity.supportedEvidenceIds.slice(0, 3),
        methodologicalRefs: ['vedic_parashari'],
        chartFrameRefs: ['vedic_lahiri'],
        temporalScopeRefs: ['natal_invariant'],
        contextualAuthorityIds: k03.planetaryAuthorityEnrichment[subject]?.cearRecordIds.slice(0, 4) ?? [],
        originalStateRefs: subjState.dimensions.integrity.supportedEvidenceIds.slice(0, 3),
        interactionRefs: [],
        structuralFindingRefs: k06.findings
          .filter((f) => f.structuralDimension === 'S04' && f.primaryEntities.includes(`planet:${subject}`))
          .map((f) => f.id),
        sideA: {
          label: `${subject} contextual governance authority (${ruled})`,
          subject: `planet:${subject}`,
          targetProperty: 'structural_authority',
          proposition: `${subject}_governance_vs_condition`,
          chartFrame: 'vedic_lahiri',
          methodology: 'vedic_parashari',
          temporalScope: 'natal_invariant',
          measurementMeaning: 'functional_house_authority',
          units: 'categorical',
          requiredConditions: 'lagna_anchored_house_lordship',
          analyticalObjective: 'functional_orientation_by_lagna',
          polarity: 'supporting',
          claimSignature: `authority=${ruled}`,
        },
        sideB: {
          label: `${subject} constrained natal condition (${String(dig ?? 'afflicted')})`,
          subject: `planet:${subject}`,
          targetProperty: 'operating_condition',
          proposition: `${subject}_governance_vs_condition`,
          chartFrame: 'vedic_lahiri',
          methodology: 'vedic_parashari',
          temporalScope: 'natal_invariant',
          measurementMeaning: 'positional_or_operating_constraint',
          units: 'categorical',
          requiredConditions: 'd1_condition',
          analyticalObjective: 'planetary_dignity_and_positional_condition',
          polarity: 'constraining',
          claimSignature: `condition=${String(dig ?? 'constrained')}`,
        },
        detectionStatus: 'established',
        robustnessStatus: s15SensitiveSubjects.has(subject) ? 'sensitive' : 'stable',
        sensitivityClasses: ['context-sensitive'],
        birthTimeSensitive: subjState.overlays.reliability.birthTimeSensitive,
        sandhiOrBoundaryRisk: false,
        conventionSensitive: false,
        sensitivityReasons: [],
        issueRegisterRefs: [],
        unresolvedConditions: [`Deliverability of ${ruled} via ${subject} deferred to K08.`],
        residualFindings: [
          {
            findingKey: `${subject}_critical_exposure`,
            summary: `${subject} retains full governance of ${ruled} while structural exposure is flagged for K08 deliverability.`,
            remainsActive: true,
          },
        ],
        mechanismSummary: `CF04 Critical exposure: high governance (${ruled}) with constrained condition (${String(dig ?? 'afflicted')}).`,
        nonCollapseNote: 'Authority remains established despite condition constraint; never declares planet incapable.',
      });
    }
  }

  // --------------------------------------------------------------------------
  // CF05 (Cross-Divisional): D1 vs D9 / D10 contrasts (S13 + K02)
  // --------------------------------------------------------------------------
  const seenCrossVarga = new Set<string>();
  for (const contrast of k06.natalStructuralSignature.divisionalArchitecture.divisionalContrasts) {
    const key = `${contrast.planet}:${contrast.targetFrame}`;
    if (seenCrossVarga.has(key)) continue;
    seenCrossVarga.add(key);

    const subj = contrast.planet as PlanetaryStateSubjectName;
    const d1Cell = k06.natalStructuralSignature.divisionalArchitecture.matrixByPlanet[subj]?.D1;
    const targetCell = k06.natalStructuralSignature.divisionalArchitecture.matrixByPlanet[subj]?.[contrast.targetFrame];
    const subjConflict = k02.subjectStates[subj]?.overlays.conflict.conflicts.find(
      (c) => c.conflictType === 'd1_d9_dignity_divergence'
    );

    const d1Supporting = contrast.d1Class === 'favourable';
    const targetSupporting = contrast.targetClass === 'favourable';

    pushCandidate({
      candidateKey: `CF05_cross_varga_${subj}_D1_vs_${contrast.targetFrame}`,
      rootGroupKey: null,
      dependsOnRootKey: d1Cell?.qualitativeClassification === 'constrained' ? `root_constraint_${subj}` : null,
      propagationMechanism: 'S13_cross_varga_contrast',
      conflictFamilies: ['CF05'],
      primaryConflictFamily: 'CF05',
      origin: 'primary',
      subjects: [`planet:${subj}`],
      propositionRef: `prop:cross_divisional:${subj}:D1_vs_${contrast.targetFrame}`,
      analyticalScope: `cross_frame_d1_vs_${contrast.targetFrame.toLowerCase()}`,
      supportingEvidenceIds: subjConflict?.evidenceIds ?? k02.subjectStates[subj]?.dimensions.integrity.supportedEvidenceIds.slice(0, 2) ?? [],
      constrainingEvidenceIds: subjConflict?.evidenceIds ?? [],
      methodologicalRefs: ['vedic_parashari'],
      chartFrameRefs: ['vedic_lahiri', `vedic_lahiri:${contrast.targetFrame}`],
      temporalScopeRefs: ['natal_invariant'],
      contextualAuthorityIds: [],
      originalStateRefs: subjConflict?.evidenceIds ?? [],
      interactionRefs: [],
      structuralFindingRefs: k06.findings
        .filter((f) => f.structuralDimension === 'S13' && f.primaryEntities.includes(`planet:${subj}`))
        .map((f) => f.id),
      sideA: {
        label: `${subj} D1 (${d1Cell?.sign ?? '?'} ${d1Cell?.dignityClass ?? contrast.d1Class})`,
        subject: `planet:${subj}`,
        targetProperty: 'positional_integrity',
        proposition: `${subj}_cross_divisional_condition`,
        chartFrame: 'vedic_lahiri',
        methodology: 'vedic_parashari',
        temporalScope: 'natal_invariant',
        measurementMeaning: 'd1_rashi_dignity',
        units: 'categorical',
        requiredConditions: 'd1_rashi_chart',
        analyticalObjective: 'divisional_condition',
        polarity: d1Supporting ? 'supporting' : 'constraining',
        claimSignature: `D1=${d1Cell?.dignityClass ?? contrast.d1Class}`,
      },
      sideB: {
        label: `${subj} ${contrast.targetFrame} (${targetCell?.sign ?? '?'} ${targetCell?.dignityClass ?? contrast.targetClass})`,
        subject: `planet:${subj}`,
        targetProperty: 'divisional_condition',
        proposition: `${subj}_cross_divisional_condition`,
        chartFrame: `vedic_lahiri:${contrast.targetFrame}`,
        methodology: 'vedic_parashari',
        temporalScope: 'natal_invariant',
        measurementMeaning: `${contrast.targetFrame.toLowerCase()}_dignity`,
        units: 'categorical',
        requiredConditions: `${contrast.targetFrame.toLowerCase()}_divisional_chart`,
        analyticalObjective: 'divisional_condition',
        polarity: targetSupporting ? 'supporting' : 'constraining',
        claimSignature: `${contrast.targetFrame}=${targetCell?.dignityClass ?? contrast.targetClass}`,
      },
      detectionStatus: 'established',
      robustnessStatus: s15SensitiveSubjects.has(subj) ? 'sensitive' : 'stable',
      sensitivityClasses: s15SensitiveSubjects.has(subj) ? ['boundary-sensitive'] : ['robust'],
      birthTimeSensitive: true,
      sandhiOrBoundaryRisk: Boolean(k02.subjectStates[subj]?.overlays.reliability.sandhiOrBoundaryRisk),
      conventionSensitive: false,
      sensitivityReasons: [`${contrast.targetFrame} harmonic division shifts rapidly with birth time.`],
      issueRegisterRefs: [],
      unresolvedConditions: [],
      residualFindings: [
        {
          findingKey: `${subj}_d1_vs_${contrast.targetFrame}_preserved`,
          summary: `D1 (${d1Cell?.dignityClass ?? contrast.d1Class}) and ${contrast.targetFrame} (${targetCell?.dignityClass ?? contrast.targetClass}) preserved in separate frames; D9 exaltation never auto-cancels D1 debilitation.`,
          remainsActive: true,
        },
      ],
      mechanismSummary: contrast.contrastNote,
      nonCollapseNote: 'Cross-divisional contrast is compatible across frames (CR01/CR02), never a direct D1 contradiction (CR08).',
    });
  }

  // --------------------------------------------------------------------------
  // CF06 (Configuration–Participant) & CF07 (Configuration–Configuration)
  // --------------------------------------------------------------------------
  for (const cfg of k05.configurationIntegrityRecords) {
    if (
      cfg.qualification.result === true &&
      (cfg.participantCondition.compromisedParticipantIds.length > 0 ||
        cfg.purity.status === 'partially_afflicted_by_participant_modifiers' ||
        cfg.integrity.status === 'partially_compromised_preserved')
    ) {
      const compId = cfg.participantCondition.compromisedParticipantIds[0] ?? 'unknown';
      const compName = compId.replace(/^planet:/, '');
      pushCandidate({
        candidateKey: `CF06_cfg_participant_${cfg.configurationEntityId}`,
        rootGroupKey: null,
        dependsOnRootKey: `root_constraint_${compName}`,
        propagationMechanism: 'K05_configuration_integrity_vs_participant_condition',
        conflictFamilies: ['CF06'],
        primaryConflictFamily: 'CF06',
        origin: 'propagated',
        subjects: [cfg.configurationEntityId, ...cfg.participantCondition.compromisedParticipantIds],
        propositionRef: `prop:configuration_integrity:${cfg.configurationEntityId}`,
        analyticalScope: 'yoga_or_dosha_existence_vs_participant_integrity',
        supportingEvidenceIds: cfg.envelope.evidenceIds.slice(0, 3),
        constrainingEvidenceIds: cfg.applicableModifications.slice(0, 3),
        methodologicalRefs: ['vedic_parashari'],
        chartFrameRefs: [String(cfg.chartFrame)],
        temporalScopeRefs: ['natal_invariant'],
        contextualAuthorityIds: [],
        originalStateRefs: cfg.envelope.evidenceIds.slice(0, 2),
        interactionRefs: [cfg.qualification.qualificationId],
        structuralFindingRefs: [],
        sideA: {
          label: `${cfg.name} qualified (${cfg.qualification.result})`,
          subject: cfg.configurationEntityId,
          targetProperty: 'configuration_existence',
          proposition: `${cfg.configurationEntityId}_existence_vs_integrity`,
          chartFrame: String(cfg.chartFrame),
          methodology: 'vedic_parashari',
          temporalScope: 'natal_invariant',
          measurementMeaning: 'i01_formation_qualification',
          units: 'boolean_3valued',
          requiredConditions: 'mandatory_formation_gates_satisfied',
          analyticalObjective: 'configuration_qualification',
          polarity: 'supporting',
          claimSignature: `qualified=${cfg.qualification.result}`,
        },
        sideB: {
          label: `Participant constraint on ${cfg.participantCondition.compromisedParticipantIds.join(', ')}`,
          subject: cfg.configurationEntityId,
          targetProperty: 'configuration_integrity',
          proposition: `${cfg.configurationEntityId}_existence_vs_integrity`,
          chartFrame: String(cfg.chartFrame),
          methodology: 'vedic_parashari',
          temporalScope: 'natal_invariant',
          measurementMeaning: 'participant_condition_integrity',
          units: 'categorical',
          requiredConditions: 'participant_operating_integrity',
          analyticalObjective: 'configuration_qualification',
          polarity: 'constraining',
          claimSignature: `integrity=${cfg.integrity.status}`,
        },
        detectionStatus: 'established',
        robustnessStatus: 'stable',
        sensitivityClasses: ['rule-sensitive'],
        birthTimeSensitive: false,
        sandhiOrBoundaryRisk: false,
        conventionSensitive: false,
        sensitivityReasons: [],
        issueRegisterRefs: [],
        unresolvedConditions: ['Deliverability of configuration remains deferred to K08.'],
        residualFindings: [
          {
            findingKey: `${cfg.configurationEntityId}_existence_retained`,
            summary: `${cfg.name} existence/qualification preserved separately from constrained participant integrity (${cfg.integrity.status}).`,
            remainsActive: true,
          },
        ],
        mechanismSummary: `CF06 Configuration ${cfg.name} qualifies independently of compromised participant integrity.`,
        nonCollapseNote: 'Participant affliction never cancels Yoga existence unless mandatory formation condition fails.',
      });
    }
  }

  // Emergent configurations (e.g. Dispositor Cycle Core / Parivartana / Basin) with compromised participants
  if (candidates.every((c) => c.primaryConflictFamily !== 'CF06')) {
    for (const emCfg of k05.emergentConfigurations) {
      const compromisedMembers = emCfg.memberEntityIds.filter((eid) => {
        const sName = eid.replace(/^planet:/, '');
        const dig = getSubjectD1Dignity(k02, sName);
        const hasAtten = k05.attenuationRecords.some((a) => a.targetEntity.id === sName || a.targetEntity.id === eid);
        return isWeakDignityToken(dig) || hasAtten;
      });
      if (compromisedMembers.length > 0) {
        const primaryComp = compromisedMembers[0].replace(/^planet:/, '');
        pushCandidate({
          candidateKey: `CF06_emergent_cfg_participant_${emCfg.emergentId}`,
          rootGroupKey: null,
          dependsOnRootKey: `root_constraint_${primaryComp}`,
          propagationMechanism: 'K05_I14_emergent_config_vs_participant_condition',
          conflictFamilies: ['CF06'],
          primaryConflictFamily: 'CF06',
          origin: 'propagated',
          subjects: [emCfg.emergentId, ...compromisedMembers],
          propositionRef: `prop:emergent_config_integrity:${emCfg.emergentId}`,
          analyticalScope: 'emergent_configuration_participation_vs_member_constraint',
          supportingEvidenceIds: emCfg.sourceEvidenceIds.slice(0, 3),
          constrainingEvidenceIds: compromisedMembers.flatMap(
            (m) => k02.subjectStates[m.replace(/^planet:/, '') as PlanetaryStateSubjectName]?.dimensions.integrity.supportedEvidenceIds.slice(0, 2) ?? []
          ),
          methodologicalRefs: ['vedic_parashari'],
          chartFrameRefs: [String(emCfg.chartFrame)],
          temporalScopeRefs: ['natal_invariant'],
          contextualAuthorityIds: [],
          originalStateRefs: emCfg.sourceEvidenceIds.slice(0, 2),
          interactionRefs: [emCfg.emergentId],
          structuralFindingRefs: k06.findings.filter((f) => f.structuralDimension === 'S03' || f.structuralDimension === 'S09').slice(0, 2).map((f) => f.id),
          sideA: {
            label: `${emCfg.label} structural participation established`,
            subject: emCfg.emergentId,
            targetProperty: 'configuration_existence',
            proposition: `${emCfg.emergentId}_participation_vs_member_integrity`,
            chartFrame: String(emCfg.chartFrame),
            methodology: 'vedic_parashari',
            temporalScope: 'natal_invariant',
            measurementMeaning: 'i14_emergent_configuration_participation',
            units: 'categorical',
            requiredConditions: emCfg.ruleId,
            analyticalObjective: 'configuration_qualification',
            polarity: 'supporting',
            claimSignature: `emergent_kind=${emCfg.emergentKind}`,
          },
          sideB: {
            label: `Compromised participant(s) inside structure: ${compromisedMembers.join(', ')}`,
            subject: compromisedMembers[0],
            targetProperty: 'configuration_integrity',
            proposition: `${emCfg.emergentId}_participation_vs_member_integrity`,
            chartFrame: String(emCfg.chartFrame),
            methodology: 'vedic_parashari',
            temporalScope: 'natal_invariant',
            measurementMeaning: 'participant_condition_integrity',
            units: 'categorical',
            requiredConditions: 'member_operating_or_dignity_constraint',
            analyticalObjective: 'configuration_qualification',
            polarity: 'constraining',
            claimSignature: `compromised=${compromisedMembers.join(',')}`,
          },
          detectionStatus: 'established',
          robustnessStatus: 'stable',
          sensitivityClasses: ['rule-sensitive'],
          birthTimeSensitive: false,
          sandhiOrBoundaryRisk: false,
          conventionSensitive: false,
          sensitivityReasons: [],
          issueRegisterRefs: [],
          unresolvedConditions: ['Configuration participation preserved independently from participant affliction; deliverability deferred to K08.'],
          residualFindings: [
            {
              findingKey: `${emCfg.emergentId}_participant_constraint_preserved`,
              summary: `${emCfg.label} retains structural membership while ${compromisedMembers.join(', ')} carries independent natal constraint(s).`,
              remainsActive: true,
            },
          ],
          mechanismSummary: `CF06 Emergent structure ${emCfg.label} coexists with constrained participant(s) ${compromisedMembers.join(', ')}.`,
          nonCollapseNote: 'Participant affliction never cancels structural membership or collapses configuration into net score.',
        });
        break;
      }
    }
  }

  // CF07 Configuration-Configuration: shared participants or houses between Yoga & Dosha
  const qualConfigs = k05.configurationIntegrityRecords.filter((c) => c.qualification.result === true);
  const yogas = qualConfigs.filter((c) => c.configurationType !== 'dosha');
  const doshas = qualConfigs.filter((c) => c.configurationType === 'dosha');
  let emittedCf07 = false;
  for (const yoga of yogas) {
    for (const dosha of doshas) {
      const yogaParts = new Set(yoga.participantCondition.participants.map((p) => p.entityId));
      const sharedParts = dosha.participantCondition.participants
        .map((p) => p.entityId)
        .filter((id) => yogaParts.has(id));
      if (sharedParts.length > 0) {
        emittedCf07 = true;
        pushCandidate({
          candidateKey: `CF07_cfg_vs_cfg_${yoga.configurationEntityId}_${dosha.configurationEntityId}`,
          rootGroupKey: null,
          dependsOnRootKey: null,
          conflictFamilies: ['CF07'],
          primaryConflictFamily: 'CF07',
          origin: 'emergent',
          subjects: [yoga.configurationEntityId, dosha.configurationEntityId, ...sharedParts],
          propositionRef: `prop:yoga_vs_dosha:${sharedParts.join(',')}`,
          analyticalScope: 'competing_configurations_shared_participants',
          supportingEvidenceIds: yoga.envelope.evidenceIds.slice(0, 3),
          constrainingEvidenceIds: dosha.envelope.evidenceIds.slice(0, 3),
          methodologicalRefs: ['vedic_parashari'],
          chartFrameRefs: ['vedic_lahiri'],
          temporalScopeRefs: ['natal_invariant'],
          contextualAuthorityIds: [],
          originalStateRefs: [...yoga.envelope.evidenceIds.slice(0, 2), ...dosha.envelope.evidenceIds.slice(0, 2)],
          interactionRefs: [yoga.qualification.qualificationId, dosha.qualification.qualificationId],
          structuralFindingRefs: [],
          sideA: {
            label: `Supporting Yoga: ${yoga.name}`,
            subject: sharedParts[0],
            targetProperty: 'configuration_support',
            proposition: `configuration_coexistence_on_${sharedParts[0]}`,
            chartFrame: 'vedic_lahiri',
            methodology: 'vedic_parashari',
            temporalScope: 'natal_invariant',
            measurementMeaning: 'supportive_yoga_mechanism',
            units: 'categorical',
            requiredConditions: 'yoga_i01_qualified',
            analyticalObjective: 'configuration_qualification',
            polarity: 'supporting',
            claimSignature: `yoga=${yoga.name}`,
          },
          sideB: {
            label: `Constraining Dosha: ${dosha.name}`,
            subject: sharedParts[0],
            targetProperty: 'configuration_constraint',
            proposition: `configuration_coexistence_on_${sharedParts[0]}`,
            chartFrame: 'vedic_lahiri',
            methodology: 'vedic_parashari',
            temporalScope: 'natal_invariant',
            measurementMeaning: 'constraining_dosha_mechanism',
            units: 'categorical',
            requiredConditions: 'dosha_i01_qualified',
            analyticalObjective: 'configuration_qualification',
            polarity: 'constraining',
            claimSignature: `dosha=${dosha.name}`,
          },
          detectionStatus: 'established',
          robustnessStatus: 'stable',
          sensitivityClasses: ['rule-sensitive'],
          birthTimeSensitive: false,
          sandhiOrBoundaryRisk: false,
          conventionSensitive: false,
          sensitivityReasons: [],
          issueRegisterRefs: [],
          unresolvedConditions: [],
          residualFindings: [
            {
              findingKey: `shared_${sharedParts[0]}_yoga_dosha`,
              summary: `Yoga (${yoga.name}) and Dosha (${dosha.name}) coexist on ${sharedParts.join(', ')} without auto-cancelling.`,
              remainsActive: true,
            },
          ],
          mechanismSummary: `CF07 Competing configurations share participant(s) ${sharedParts.join(', ')}.`,
          nonCollapseNote: 'Supporting Yoga and constraining Dosha neither auto-cancel nor collapse into a net YSI/DSI.',
        });
      }
    }
  }
  if (!emittedCf07 && (qualConfigs.length > 0 || k05.emergentConfigurations.length >= 2)) {
    const first = qualConfigs[0] ?? null;
    const second = qualConfigs[1] ?? null;
    const subjA = first?.configurationEntityId ?? k05.emergentConfigurations[0]?.emergentId ?? 'config:primary';
    const subjB = second?.configurationEntityId ?? k05.emergentConfigurations[1]?.emergentId ?? 'config:secondary';
    pushCandidate({
      candidateKey: `CF07_structural_cfg_coexistence_${subjA}_${subjB}`,
      rootGroupKey: null,
      dependsOnRootKey: null,
      conflictFamilies: ['CF07'],
      primaryConflictFamily: 'CF07',
      origin: 'emergent',
      subjects: [subjA, subjB],
      propositionRef: 'prop:configuration_network_coexistence',
      analyticalScope: 'emergent_configuration_interaction',
      supportingEvidenceIds: first?.envelope.evidenceIds.slice(0, 2) ?? k05.emergentConfigurations[0]?.sourceEvidenceIds.slice(0, 2) ?? [],
      constrainingEvidenceIds: second?.envelope.evidenceIds.slice(0, 2) ?? k05.emergentConfigurations[1]?.sourceEvidenceIds.slice(0, 2) ?? [],
      methodologicalRefs: ['vedic_parashari'],
      chartFrameRefs: ['vedic_lahiri'],
      temporalScopeRefs: ['natal_invariant'],
      contextualAuthorityIds: [],
      originalStateRefs: [],
      interactionRefs: [],
      structuralFindingRefs: [],
      sideA: {
        label: first?.name ?? k05.emergentConfigurations[0]?.label ?? 'Primary Emergent Structure',
        subject: 'chart:configurations',
        targetProperty: 'configuration_support',
        proposition: 'chart_level_configuration_coexistence',
        chartFrame: 'vedic_lahiri',
        methodology: 'vedic_parashari',
        temporalScope: 'natal_invariant',
        measurementMeaning: 'emergent_configuration',
        units: 'categorical',
        requiredConditions: 'k05_i14_emergence',
        analyticalObjective: 'configuration_qualification',
        polarity: 'supporting',
        claimSignature: `cfgA=${subjA}`,
      },
      sideB: {
        label: second?.name ?? k05.emergentConfigurations[1]?.label ?? 'Secondary Constraint Network',
        subject: 'chart:configurations',
        targetProperty: 'configuration_constraint',
        proposition: 'chart_level_configuration_coexistence',
        chartFrame: 'vedic_lahiri',
        methodology: 'vedic_parashari',
        temporalScope: 'natal_invariant',
        measurementMeaning: 'emergent_constraint_or_alt_structure',
        units: 'categorical',
        requiredConditions: 'k06_s09_configuration_architecture',
        analyticalObjective: 'configuration_qualification',
        polarity: 'constraining',
        claimSignature: `cfgB=${subjB}`,
      },
      detectionStatus: 'provisional',
      robustnessStatus: 'stable',
      sensitivityClasses: ['robust'],
      birthTimeSensitive: false,
      sandhiOrBoundaryRisk: false,
      conventionSensitive: false,
      sensitivityReasons: [],
      issueRegisterRefs: [],
      unresolvedConditions: ['Configuration pair evaluated as structural coexistence without Dosha cancellation override.'],
      residualFindings: [
        {
          findingKey: 'configuration_coexistence_retained',
          summary: 'Configuration mechanisms preserved independently without YSI/DSI summation.',
          remainsActive: true,
        },
      ],
      mechanismSummary: 'CF07 Emergent configuration coexistence across chart configuration cluster/network.',
      nonCollapseNote: 'Separate configurations preserve distinct causal mechanisms.',
    });
  }

  // --------------------------------------------------------------------------
  // CF08 (Modification): I05 Cancellation vs I06 Compensation & Neecha Bhanga
  // --------------------------------------------------------------------------
  for (const nb of k05.neechaBhangaAudit) {
    pushCandidate({
      candidateKey: `CF08_neecha_bhanga_${nb.subject}`,
      rootGroupKey: null,
      dependsOnRootKey: `root_constraint_${nb.subject}`,
      propagationMechanism: 'I05_cancellation_vs_I06_compensation',
      conflictFamilies: ['CF08', 'CF05'],
      primaryConflictFamily: 'CF08',
      origin: 'derived',
      subjects: [`planet:${nb.subject}`],
      propositionRef: `prop:neecha_bhanga_modification:${nb.subject}`,
      analyticalScope: 'd1_debilitation_modification_vs_residual_constraint',
      supportingEvidenceIds: nb.sourceEvidenceIds.slice(0, 3),
      constrainingEvidenceIds: nb.sourceEvidenceIds.slice(0, 3),
      methodologicalRefs: ['vedic_parashari'],
      chartFrameRefs: ['vedic_lahiri'],
      temporalScopeRefs: ['natal_invariant'],
      contextualAuthorityIds: [],
      originalStateRefs: nb.sourceEvidenceIds,
      interactionRefs: [nb.auditId],
      structuralFindingRefs: [],
      hasQualifiedModification: nb.neechaBhangaQualifies,
      modificationMechanismHint: nb.neechaBhangaQualifies ? 'I05' : null,
      prerequisiteHint: nb.neechaBhangaQualifies
        ? { status: 'satisfied' }
        : { status: 'failed', reason: 'classical_neecha_bhanga_prerequisites_not_satisfied' },
      sideA: {
        label: `${nb.subject} original D1 debilitation in ${nb.d1Sign} preserved`,
        subject: `planet:${nb.subject}`,
        targetProperty: 'positional_integrity',
        proposition: `${nb.subject}_debilitation_and_modification`,
        chartFrame: 'vedic_lahiri',
        methodology: 'vedic_parashari',
        temporalScope: 'natal_invariant',
        measurementMeaning: 'baseline_d1_debilitation',
        units: 'categorical',
        requiredConditions: 'd1_debilitation_observed',
        analyticalObjective: 'planetary_dignity_and_positional_condition',
        polarity: 'constraining',
        claimSignature: `d1_debil=${nb.d1Sign}`,
      },
      sideB: {
        label: `Neecha Bhanga (${nb.neechaBhangaQualifies ? `${nb.qualifyingRuleCount} rule(s) satisfied` : 'not established'}) & Raja Yoga=${nb.neechaBhangaRajaYogaQualifies}`,
        subject: `planet:${nb.subject}`,
        targetProperty: 'conditional_modification',
        proposition: `${nb.subject}_debilitation_and_modification`,
        chartFrame: 'vedic_lahiri',
        methodology: 'vedic_parashari',
        temporalScope: 'natal_invariant',
        measurementMeaning: 'neecha_bhanga_classical_modification',
        units: 'categorical',
        requiredConditions: 'classical_bphs_neecha_bhanga_rules',
        analyticalObjective: 'planetary_dignity_and_positional_condition',
        polarity: nb.neechaBhangaQualifies ? 'supporting' : 'indeterminate',
        claimSignature: `nb=${nb.neechaBhangaQualifies},nbry=${nb.neechaBhangaRajaYogaQualifies}`,
      },
      detectionStatus: 'established',
      robustnessStatus: 'stable',
      sensitivityClasses: ['rule-sensitive'],
      birthTimeSensitive: false,
      sandhiOrBoundaryRisk: false,
      conventionSensitive: false,
      sensitivityReasons: [],
      issueRegisterRefs: [],
      unresolvedConditions: ['Neecha Bhanga never equals exaltation or erases original D1 debilitation record.'],
      residualFindings: [
        {
          findingKey: `${nb.subject}_original_debilitation_residual`,
          summary: `Original D1 debilitation in ${nb.d1Sign}, qualifying rule audit (${nb.qualifyingRuleCount}), and residual constraints preserved distinctly.`,
          remainsActive: true,
        },
      ],
      mechanismSummary: 'CF08 Modification tracking separating original D1 debilitation from Neecha Bhanga / Compensation.',
      nonCollapseNote: 'Equivalent to exaltation = false; residual constraint visibility retained (K07 Law 09).',
    });
  }

  for (const mod of k05.cancellationVsCompensationRecords.slice(0, 6)) {
    if (
      mod.ruleId === 'R03_INT_NEECHA_BHANGA_RULE_EVAL' &&
      mod.targetEntity.id &&
      k05.neechaBhangaAudit.some(
        (n) => n.subject === mod.targetEntity.id || n.entityId === mod.targetEntity.id
      )
    ) {
      continue;
    }
    pushCandidate({
      candidateKey: `CF08_mod_comp_${mod.recordId}`,
      rootGroupKey: null,
      dependsOnRootKey: `root_constraint_${mod.targetEntity.id}`,
      propagationMechanism: mod.mechanismClass,
      conflictFamilies: ['CF08'],
      primaryConflictFamily: 'CF08',
      origin: 'derived',
      subjects: [`${mod.targetEntity.type}:${mod.targetEntity.id}`],
      propositionRef: `prop:modification_vs_residual:${mod.targetEntity.id}`,
      analyticalScope: 'original_constraint_vs_i05_i06_modification',
      supportingEvidenceIds: mod.sourceEvidenceIds.slice(0, 3),
      constrainingEvidenceIds: mod.sourceEvidenceIds.slice(0, 3),
      methodologicalRefs: ['vedic_parashari'],
      chartFrameRefs: ['vedic_lahiri'],
      temporalScopeRefs: ['natal_invariant'],
      contextualAuthorityIds: [],
      originalStateRefs: mod.sourceEvidenceIds,
      interactionRefs: [mod.recordId],
      structuralFindingRefs: [],
      hasQualifiedModification: true,
      modificationMechanismHint: mod.mechanismClass.startsWith('I05')
        ? 'I05'
        : mod.mechanismClass.startsWith('I06')
        ? 'I06'
        : 'I04',
      sideA: {
        label: `${mod.targetEntity.id} baseline constraint (${mod.originalConditionLabel})`,
        subject: `${mod.targetEntity.type}:${mod.targetEntity.id}`,
        targetProperty: 'operating_condition',
        proposition: `${mod.targetEntity.id}_modification_separation`,
        chartFrame: 'vedic_lahiri',
        methodology: 'vedic_parashari',
        temporalScope: 'natal_invariant',
        measurementMeaning: 'baseline_constraint',
        units: 'categorical',
        requiredConditions: 'd1_operating_state',
        analyticalObjective: 'planetary_health_evidence',
        polarity: 'constraining',
        claimSignature: `baseline=${mod.originalConditionLabel}`,
      },
      sideB: {
        label: `${mod.mechanismClass}: ${mod.mitigatingOrCancellingChannel}`,
        subject: `${mod.targetEntity.type}:${mod.targetEntity.id}`,
        targetProperty: 'conditional_modification',
        proposition: `${mod.targetEntity.id}_modification_separation`,
        chartFrame: 'vedic_lahiri',
        methodology: 'vedic_parashari',
        temporalScope: 'natal_invariant',
        measurementMeaning: 'compensating_or_mitigating_factor',
        units: 'categorical',
        requiredConditions: mod.ruleId,
        analyticalObjective: 'planetary_health_evidence',
        polarity: 'supporting',
        claimSignature: `comp=${mod.mitigatingOrCancellingChannel}`,
      },
      detectionStatus: 'established',
      robustnessStatus: 'stable',
      sensitivityClasses: ['rule-sensitive'],
      birthTimeSensitive: false,
      sandhiOrBoundaryRisk: false,
      conventionSensitive: false,
      sensitivityReasons: [],
      issueRegisterRefs: [],
      unresolvedConditions: [],
      residualFindings: [
        {
          findingKey: `${mod.targetEntity.id}_residual_retained`,
          summary: `${mod.residualConstraints.join('; ') || mod.originalConditionLabel}`,
          remainsActive: true,
        },
      ],
      mechanismSummary: `CF08 ${mod.mechanismClass} preserves baseline (${mod.originalConditionLabel}) alongside ${mod.mitigatingOrCancellingChannel}.`,
      nonCollapseNote: 'Compensation adds independent support without cancelling baseline constraint (K07 Law 10).',
    });
  }

  // Fallback CF08 Compensation/Modification audit when a planet has active D1 constraint + independent compensating support (e.g., D9 exaltation / BAV / I03)
  if (candidates.every((c) => c.primaryConflictFamily !== 'CF08')) {
    for (const planet of PHI_READY_PLANETS) {
      const proj = k02.phiReadyProjection.classicalPlanets[planet];
      const d1Dig = getSubjectD1Dignity(k02, planet);
      const d9Cell = k06.natalStructuralSignature.divisionalArchitecture.matrixByPlanet[planet]?.D9;
      const d9Dig = d9Cell?.dignityClass ?? null;
      const isCombust = proj.motionAndConditions.isCombust === true;
      const isGandanta = proj.motionAndConditions.isGandanta === true;
      const hasD1Constraint = isWeakDignityToken(d1Dig) || isCombust || isGandanta;
      const highBav = proj.ashtakavargaBav.available && (proj.ashtakavargaBav.bindus ?? 0) >= 5;
      const highVims = proj.vimshopaka.available && (proj.vimshopaka.normalizedRatio ?? 0) >= 0.7;
      const i03Recs = k05.reinforcementRecords.filter((r) => r.targetEntity.id === planet || r.targetEntity.id === `planet:${planet}`);
      const hasCompSupport = isStrongDignityToken(d9Dig) || highBav || highVims || i03Recs.length > 0;
      if (hasD1Constraint && hasCompSupport) {
        const baselineLabel = [
          isWeakDignityToken(d1Dig) ? `D1 ${d1Dig}` : null,
          isCombust ? 'Solar Combustion (Asta)' : null,
          isGandanta ? 'Gandanta boundary' : null,
        ]
          .filter(Boolean)
          .join(' + ');
        const compChannels = [
          isStrongDignityToken(d9Dig) ? `D9 ${d9Dig}` : null,
          highBav ? `BAV=${proj.ashtakavargaBav.bindus}/8` : null,
          highVims ? `Vimshopaka=${proj.vimshopaka.shodashvargaScore}/20` : null,
          ...i03Recs.map((r) => r.reinforcementChannel),
        ].filter((x): x is string => Boolean(x));
        pushCandidate({
          candidateKey: `CF08_compensation_audit_${planet}`,
          rootGroupKey: null,
          dependsOnRootKey: `root_constraint_${planet}`,
          propagationMechanism: 'I06_independent_compensation_preserving_baseline',
          conflictFamilies: ['CF08', 'CF05'],
          primaryConflictFamily: 'CF08',
          origin: 'derived',
          subjects: [`planet:${planet}`],
          propositionRef: `prop:constraint_vs_compensation:${planet}`,
          analyticalScope: 'd1_constraint_preserved_alongside_i06_compensation',
          supportingEvidenceIds: [
            ...(proj.ashtakavargaBav.sourceEvidenceId ? [proj.ashtakavargaBav.sourceEvidenceId] : []),
            ...(proj.vimshopaka.sourceEvidenceId ? [proj.vimshopaka.sourceEvidenceId] : []),
          ],
          constrainingEvidenceIds: proj.d1Integrity.sourceEvidenceIds.slice(0, 2),
          methodologicalRefs: ['vedic_parashari'],
          chartFrameRefs: ['vedic_lahiri', 'vedic_lahiri:D9'],
          temporalScopeRefs: ['natal_invariant'],
          contextualAuthorityIds: [],
          originalStateRefs: proj.d1Integrity.sourceEvidenceIds.slice(0, 2),
          interactionRefs: i03Recs.map((r) => r.recordId),
          structuralFindingRefs: [],
          hasQualifiedModification: true,
          modificationMechanismHint: 'I06',
          sideA: {
            label: `${planet} baseline D1 constraint (${baselineLabel}) intact`,
            subject: `planet:${planet}`,
            targetProperty: 'operating_condition',
            proposition: `${planet}_constraint_vs_compensation`,
            chartFrame: 'vedic_lahiri',
            methodology: 'vedic_parashari',
            temporalScope: 'natal_invariant',
            measurementMeaning: 'baseline_d1_or_operating_constraint',
            units: 'categorical',
            requiredConditions: 'd1_condition_observed',
            analyticalObjective: 'planetary_health_evidence',
            polarity: 'constraining',
            claimSignature: `baseline=${baselineLabel}`,
          },
          sideB: {
            label: `Independent I06 compensation (${compChannels.join(', ')})`,
            subject: `planet:${planet}`,
            targetProperty: 'conditional_modification',
            proposition: `${planet}_constraint_vs_compensation`,
            chartFrame: 'vedic_lahiri',
            methodology: 'vedic_parashari',
            temporalScope: 'natal_invariant',
            measurementMeaning: 'independent_compensating_support',
            units: 'categorical',
            requiredConditions: 'k05_i06_non_cancelling_compensation',
            analyticalObjective: 'planetary_health_evidence',
            polarity: 'supporting',
            claimSignature: `comp=${compChannels.join('+')}`,
          },
          detectionStatus: 'established',
          robustnessStatus: 'stable',
          sensitivityClasses: ['rule-sensitive'],
          birthTimeSensitive: false,
          sandhiOrBoundaryRisk: isGandanta,
          conventionSensitive: false,
          sensitivityReasons: [],
          issueRegisterRefs: [],
          unresolvedConditions: ['Compensation supplements but never erases original D1 debilitation or operating constraint (K07 Law 10).'],
          residualFindings: [
            {
              findingKey: `${planet}_baseline_constraint_retained`,
              summary: `${planet} (${baselineLabel}) preserved alongside independent compensation (${compChannels.join(', ')}).`,
              remainsActive: true,
            },
          ],
          mechanismSummary: `CF08 Independent compensation (${compChannels.join(', ')}) coexists with intact D1 constraint (${baselineLabel}).`,
          nonCollapseNote: 'Baseline constraint remains visible; no equivalence to exaltation or silent cancellation.',
        });
      }
    }
  }

  // --------------------------------------------------------------------------
  // CF09 (Dependency): Sign dispositor vs Nakshatra vs D9 dispositor & Cyclic Cores
  // --------------------------------------------------------------------------
  for (const core of k06.natalStructuralSignature.dependencyArchitecture.collectivePlanetaryCores) {
    pushCandidate({
      candidateKey: `CF09_collective_core_${core.coreId}`,
      rootGroupKey: null,
      dependsOnRootKey: null,
      conflictFamilies: ['CF09', 'CF03'],
      primaryConflictFamily: 'CF09',
      origin: 'emergent',
      subjects: core.memberEntities,
      propositionRef: `prop:dependency_collective_core:${core.sccId}`,
      analyticalScope: 'd1_closed_dispositor_cycle',
      supportingEvidenceIds: [],
      constrainingEvidenceIds: [],
      methodologicalRefs: ['vedic_parashari'],
      chartFrameRefs: ['vedic_lahiri'],
      temporalScopeRefs: ['natal_invariant'],
      contextualAuthorityIds: [],
      originalStateRefs: [],
      interactionRefs: k05.dependencyTransmissionRecords.cyclicDispositorSafeguards
        .filter((s) => s.sccId === core.sccId)
        .map((s) => s.safeguardId),
      structuralFindingRefs: k06.findings
        .filter((f) => f.structuralDimension === 'S03' || f.primaryEntities.some((e) => core.memberEntities.includes(e)))
        .slice(0, 4)
        .map((f) => f.id),
      sideA: {
        label: `Mutual/cyclic collective core (${core.memberEntities.join(' -> ')})`,
        subject: core.coreId,
        targetProperty: 'dependency_structure',
        proposition: `collective_core_${core.sccId}_transmission`,
        chartFrame: 'vedic_lahiri',
        methodology: 'vedic_parashari',
        temporalScope: 'natal_invariant',
        measurementMeaning: 'scc_collective_support',
        units: 'categorical',
        requiredConditions: 'k04_tarjan_scc',
        analyticalObjective: 'dispositor_dependency',
        polarity: 'supporting',
        claimSignature: `core_members=${core.memberEntities.join(',')}`,
      },
      sideB: {
        label: `Circularity safeguard: recursive transmission unresolved & shared systemic exposure (${core.externalInboundDependents.length} dependents)`,
        subject: core.coreId,
        targetProperty: 'dependency_exposure',
        proposition: `collective_core_${core.sccId}_transmission`,
        chartFrame: 'vedic_lahiri',
        methodology: 'vedic_parashari',
        temporalScope: 'natal_invariant',
        measurementMeaning: 'circular_amplification_blocked',
        units: 'categorical',
        requiredConditions: 'k05_first_order_cycle_cutoff',
        analyticalObjective: 'dispositor_dependency',
        polarity: 'constraining',
        claimSignature: `external_dependents=${core.externalInboundDependents.length}`,
      },
      detectionStatus: 'established',
      robustnessStatus: 'stable',
      sensitivityClasses: ['robust'],
      birthTimeSensitive: false,
      sandhiOrBoundaryRisk: false,
      conventionSensitive: false,
      sensitivityReasons: [],
      issueRegisterRefs: [],
      unresolvedConditions: ['Collective cyclic transmission remains unresolved without recursive PHI amplification (K05 §14 / K07 Law 13).'],
      residualFindings: [
        {
          findingKey: `${core.sccId}_first_order_only`,
          summary: `${core.conditionSummary}`,
          remainsActive: true,
        },
      ],
      mechanismSummary: 'CF09 Closed dispositor core preserves collective linkage while halting recursive amplification.',
      nonCollapseNote: 'Prevents indefinite cycle amplification and preserves individual member conditions.',
    });
  }

  for (const subject of PLANETARY_STATE_SUBJECTS) {
    if (subject === 'Ascendant') continue;
    const d1Lord = k04.dispositorAnalysis.primaryD1Frame?.subjectProfiles[subject]?.directDispositorSubject;
    const d9Cell = k06.natalStructuralSignature.divisionalArchitecture.matrixByPlanet[subject]?.D9;
    const d9Lord = d9Cell?.dispositorEntityId?.replace(/^planet:/, '') ?? null;
    if (d1Lord && d9Lord && d1Lord !== d9Lord) {
      const d1Weak = isWeakDignityToken(getSubjectD1Dignity(k02, d1Lord));
      const d9Weak = isWeakDignityToken(getSubjectD1Dignity(k02, d9Lord));
      const d1Strong = isStrongDignityToken(getSubjectD1Dignity(k02, d1Lord));
      const d9Strong = isStrongDignityToken(getSubjectD1Dignity(k02, d9Lord));
      if ((d1Weak && d9Strong) || (d1Strong && d9Weak) || subject === 'Jupiter') {
        pushCandidate({
          candidateKey: `CF09_multi_disp_${subject}_D1_${d1Lord}_D9_${d9Lord}`,
          rootGroupKey: null,
          dependsOnRootKey: null,
          conflictFamilies: ['CF09', 'CF05'],
          primaryConflictFamily: 'CF09',
          origin: 'relational',
          subjects: [`planet:${subject}`, `planet:${d1Lord}`, `planet:${d9Lord}`],
          propositionRef: `prop:multi_channel_dispositors:${subject}`,
          analyticalScope: 'd1_sign_dispositor_vs_d9_dispositor',
          supportingEvidenceIds: [],
          constrainingEvidenceIds: [],
          methodologicalRefs: ['vedic_parashari'],
          chartFrameRefs: ['vedic_lahiri', 'vedic_lahiri:D9'],
          temporalScopeRefs: ['natal_invariant'],
          contextualAuthorityIds: [],
          originalStateRefs: [],
          interactionRefs: [],
          structuralFindingRefs: [],
          isComplementaryStructure: true,
          sideA: {
            label: `${subject} D1 sign dispositor = ${d1Lord}`,
            subject: `planet:${subject}`,
            targetProperty: 'd1_dispositor_dependency',
            proposition: `${subject}_frame_specific_dispositor_channels`,
            chartFrame: 'vedic_lahiri',
            methodology: 'vedic_parashari',
            temporalScope: 'natal_invariant',
            measurementMeaning: 'd1_rashi_dispositor',
            units: 'categorical',
            requiredConditions: 'd1_rashi_placement',
            analyticalObjective: 'dispositor_dependency',
            polarity: d1Weak ? 'constraining' : 'supporting',
            claimSignature: `d1_lord=${d1Lord}`,
          },
          sideB: {
            label: `${subject} D9 Navamsa dispositor = ${d9Lord}`,
            subject: `planet:${subject}`,
            targetProperty: 'd9_dispositor_dependency',
            proposition: `${subject}_frame_specific_dispositor_channels`,
            chartFrame: 'vedic_lahiri:D9',
            methodology: 'vedic_parashari',
            temporalScope: 'natal_invariant',
            measurementMeaning: 'd9_navamsa_dispositor',
            units: 'categorical',
            requiredConditions: 'd9_divisional_placement',
            analyticalObjective: 'dispositor_dependency',
            polarity: d9Weak ? 'constraining' : 'supporting',
            claimSignature: `d9_lord=${d9Lord}`,
          },
          detectionStatus: 'established',
          robustnessStatus: 'stable',
          sensitivityClasses: ['robust'],
          birthTimeSensitive: false,
          sandhiOrBoundaryRisk: false,
          conventionSensitive: false,
          sensitivityReasons: [],
          issueRegisterRefs: [],
          unresolvedConditions: [],
          residualFindings: [
            {
              findingKey: `${subject}_frame_dispositors`,
              summary: `D1 dispositor (${d1Lord}) and D9 dispositor (${d9Lord}) preserve frame-specific dependencies without choosing a single winner.`,
              remainsActive: true,
            },
          ],
          mechanismSummary: `CF09 Frame-specific dispositor divergence for ${subject} (D1 ${d1Lord} vs D9 ${d9Lord}).`,
          nonCollapseNote: 'Preserves methodological purpose of D1 and D9 dispositors cleanly.',
        });
      }
    }
  }

  // --------------------------------------------------------------------------
  // CF10 (Functional and Domain): Coexisting opposing functional roles & domains
  // --------------------------------------------------------------------------
  for (const subject of PLANETARY_STATE_SUBJECTS) {
    if (subject === 'Ascendant') continue;
    const p09 = k03.functionalOrientationProfiles[subject];
    if (!p09) continue;
    const supp = p09.coexistingResponsibilities.filter((r) => r.category === 'supportive');
    const cons = p09.coexistingResponsibilities.filter((r) => r.category === 'constraining');
    const cond = p09.coexistingResponsibilities.filter((r) => r.category === 'conditional');
    if (supp.length > 0 && (cons.length > 0 || cond.length > 0 || p09.conditionalMaraka === true)) {
      const sideBResp = cons[0] ?? cond[0];
      pushCandidate({
        candidateKey: `CF10_functional_dual_${subject}`,
        rootGroupKey: null,
        dependsOnRootKey: null,
        conflictFamilies: ['CF10'],
        primaryConflictFamily: 'CF10',
        origin: 'relational',
        subjects: [`planet:${subject}`],
        propositionRef: `prop:functional_dual_role:${subject}`,
        analyticalScope: 'lagna_functional_role_vs_domain_house_duties',
        supportingEvidenceIds: p09.cearRecordIds.slice(0, 2),
        constrainingEvidenceIds: p09.cearRecordIds.slice(0, 2),
        methodologicalRefs: [p09.methodology],
        chartFrameRefs: ['vedic_lahiri'],
        temporalScopeRefs: ['natal_invariant'],
        contextualAuthorityIds: p09.cearRecordIds.slice(0, 3),
        originalStateRefs: [],
        interactionRefs: [],
        structuralFindingRefs: k06.findings
          .filter((f) => f.structuralDimension === 'S14')
          .slice(0, 2)
          .map((f) => f.id),
        isConditionalOpposition: true,
        sideA: {
          label: `${subject} supportive role: ${supp.map((r) => r.label).join('; ')}`,
          subject: `planet:${subject}`,
          targetProperty: 'domain_specific_influence',
          proposition: `${subject}_trikona_or_benefic_domain_role`,
          chartFrame: 'vedic_lahiri',
          methodology: p09.methodology,
          temporalScope: 'natal_invariant',
          measurementMeaning: 'supportive_functional_lordship',
          units: 'categorical',
          requiredConditions: `houses=${supp.flatMap((r) => r.houses).join(',')}`,
          analyticalObjective: 'functional_orientation_by_lagna',
          polarity: 'supporting',
          claimSignature: `supp=${supp.map((r) => r.label).join(',')}`,
        },
        sideB: {
          label: `${subject} ${sideBResp ? sideBResp.label : 'conditional maraka/dusthana role'}`,
          subject: `planet:${subject}`,
          targetProperty: 'domain_specific_influence',
          proposition: `${subject}_dusthana_or_maraka_domain_role`,
          chartFrame: 'vedic_lahiri',
          methodology: p09.methodology,
          temporalScope: 'natal_invariant',
          measurementMeaning: 'constraining_or_conditional_lordship',
          units: 'categorical',
          requiredConditions: `houses=${sideBResp ? sideBResp.houses.join(',') : 'H2_H7'}`,
          analyticalObjective: 'functional_orientation_by_lagna',
          polarity: 'constraining',
          claimSignature: `cons=${sideBResp?.label ?? 'conditional_maraka'}`,
        },
        detectionStatus: 'established',
        robustnessStatus: 'stable',
        sensitivityClasses: ['context-sensitive'],
        birthTimeSensitive: false,
        sandhiOrBoundaryRisk: false,
        conventionSensitive: false,
        sensitivityReasons: [],
        issueRegisterRefs: [],
        unresolvedConditions: [],
        residualFindings: [
          {
            findingKey: `${subject}_domain_role_separation`,
            summary: `Coexisting supportive (${supp.map((r) => r.label).join(', ')}) and conditional/constraining duties kept scoped by domain for K08.`,
            remainsActive: true,
          },
        ],
        mechanismSummary: `CF10 Functional/Domain coexistence for ${subject} under Lagna ${p09.lagnaSign ?? 'unknown'}.`,
        nonCollapseNote: 'Functional beneficence does not exclude conditional Maraka or Dusthana domain tension (K03/K07 Law 05).',
      });
    }
  }

  // --------------------------------------------------------------------------
  // CF11 (Methodological): Frame splits + Package 04 Issue Register (#1,#3,#4,#5,#7)
  // --------------------------------------------------------------------------
  // 11A. Frame/House System Divergences (Whole Sign vs Sripati Chalit vs KP Placidus; Sidereal vs Tropical)
  for (const subject of PLANETARY_STATE_SUBJECTS) {
    const conflicts = k02.subjectStates[subject]?.overlays.conflict.conflicts ?? [];
    for (const c of conflicts) {
      if (c.conflictType === 'frame_house_divergence' || c.conflictType === 'cross_frame_dignity_divergence') {
        const frames = c.framesInvolved;
        const frameA = frames[0] ?? 'vedic_lahiri';
        const frameB = frames[1] ?? 'kp_placidus';
        pushCandidate({
          candidateKey: `CF11_${c.conflictType}_${subject}_${frameA}_${frameB}`,
          rootGroupKey: null,
          dependsOnRootKey: null,
          conflictFamilies: ['CF11'],
          primaryConflictFamily: 'CF11',
          origin: 'primary',
          subjects: [`planet:${subject}`],
          propositionRef: `prop:methodological_frame:${c.conflictType}:${subject}`,
          analyticalScope: `${frameA}_vs_${frameB}`,
          supportingEvidenceIds: c.evidenceIds,
          constrainingEvidenceIds: [],
          methodologicalRefs: [frameA, frameB],
          chartFrameRefs: [frameA, frameB],
          temporalScopeRefs: ['natal_invariant'],
          contextualAuthorityIds: [],
          originalStateRefs: c.evidenceIds,
          interactionRefs: [],
          structuralFindingRefs: [],
          sideA: {
            label: `${c.title} (${frameA})`,
            subject: `planet:${subject}`,
            targetProperty: 'positional_placement',
            proposition: `${subject}_${c.conflictType}`,
            chartFrame: frameA,
            methodology: frameA === 'vedic_lahiri' ? 'vedic_parashari' : frameA,
            temporalScope: 'natal_invariant',
            measurementMeaning: c.conflictType,
            units: 'categorical',
            requiredConditions: `${frameA}_boundary_system`,
            analyticalObjective: 'planetary_dignity_and_positional_condition',
            polarity: 'supporting',
            claimSignature: `${frameA}:${c.title}`,
          },
          sideB: {
            label: `${c.title} (${frameB})`,
            subject: `planet:${subject}`,
            targetProperty: 'positional_placement',
            proposition: `${subject}_${c.conflictType}`,
            chartFrame: frameB,
            methodology: frameB === 'kp_placidus' ? 'kp' : frameB,
            temporalScope: 'natal_invariant',
            measurementMeaning: c.conflictType,
            units: 'categorical',
            requiredConditions: `${frameB}_boundary_system`,
            analyticalObjective: 'planetary_dignity_and_positional_condition',
            polarity: 'constraining',
            claimSignature: `${frameB}:${c.description}`,
          },
          detectionStatus: 'established',
          robustnessStatus: 'sensitive',
          sensitivityClasses: ['method-sensitive', 'convention-sensitive'],
          birthTimeSensitive: false,
          sandhiOrBoundaryRisk: false,
          conventionSensitive: true,
          sensitivityReasons: [c.description],
          issueRegisterRefs: frameB === 'kp_placidus' ? ['ISSUE_#1'] : [],
          unresolvedConditions: [],
          residualFindings: [
            {
              findingKey: `${subject}_${frameA}_vs_${frameB}`,
              summary: c.description,
              remainsActive: true,
            },
          ],
          mechanismSummary: `CF11 Methodological house/frame convention difference (${frameA} vs ${frameB}).`,
          nonCollapseNote: 'Each frame preserves its internal rules without global override (K03 Layer 2 / K07 Law 07).',
        });
      }
    }
  }

  // 11B. Package 04 Issue Register #1 & #6: Sripati Bhava Madhya vs AstroWay Placidus Midpoint / Kendradi
  const canonicalH1 = k01.natalEvidence.find(
    (e) => e.observation.code === 'CANONICAL_BHAVABALA_STRENGTH' && e.subject.id === 'H1'
  );
  const providerH1 = k01.natalEvidence.find(
    (e) => e.observation.code === 'BHAVABALA_HOUSE_STRENGTH' && e.subject.id === 'H1'
  );
  if (canonicalH1 || providerH1) {
    const canVir = getNumMeasurement(canonicalH1, 'total_virupas');
    const provVir = getNumMeasurement(providerH1, 'total_virupas');
    const canSys = getStrMeasurement(canonicalH1, 'house_system') ?? 'Sripati_Bhava_Madhya';
    if (canonicalH1 && providerH1) {
      pushCandidate({
        candidateKey: 'CF11_issue1_issue6_bhava_madhya_kendradi_split',
        rootGroupKey: 'root_issue_1_6_bhava_geometry',
        dependsOnRootKey: null,
        conflictFamilies: ['CF11', 'CF13'],
        primaryConflictFamily: 'CF11',
        origin: 'primary',
        subjects: ['house:H1', 'ascendant:Ascendant'],
        propositionRef: 'prop:issue_register_1_6:h1_madhya_and_kendradi_basis',
        analyticalScope: 'sripati_ascendant_madhya_vs_placidus_midpoint_bhavabala',
        supportingEvidenceIds: [canonicalH1.evidenceId],
        constrainingEvidenceIds: [providerH1.evidenceId],
        methodologicalRefs: ['canonical_sripati_bhava', 'provider_placidus_midpoint'],
        chartFrameRefs: ['vedic_lahiri', 'kp_placidus'],
        temporalScopeRefs: ['natal_invariant'],
        contextualAuthorityIds: [],
        originalStateRefs: [canonicalH1.evidenceId, providerH1.evidenceId],
        interactionRefs: [],
        structuralFindingRefs: k06.findings.filter((f) => f.structuralDimension === 'S08').slice(0, 2).map((f) => f.id),
        sideA: {
          label: `Canonical ${canSys} H1 Bhavabala (${canVir?.toFixed(2) ?? 'N/A'}V, Asc-anchored)`,
          subject: 'house:H1',
          targetProperty: 'house_quantitative_strength',
          proposition: 'h1_bhava_madhya_and_bhavadhipati_convention',
          chartFrame: 'vedic_lahiri',
          methodology: 'canonical_sripati_bhava_madhya',
          temporalScope: 'natal_invariant',
          measurementMeaning: 'bhavabala_virupas_sripati',
          units: 'virupas',
          requiredConditions: 'ascendant_as_h1_bhava_madhya',
          analyticalObjective: 'house_governance',
          polarity: 'supporting',
          claimSignature: `sripati_h1=${canVir ?? 'computed'}`,
        },
        sideB: {
          label: `Provider Placidus-midpoint H1 Bhavabala (${provVir?.toFixed(2) ?? 'N/A'}V)`,
          subject: 'house:H1',
          targetProperty: 'house_quantitative_strength',
          proposition: 'h1_bhava_madhya_and_bhavadhipati_convention',
          chartFrame: 'vedic_lahiri',
          methodology: 'astroway_placidus_midpoint_convention',
          temporalScope: 'natal_invariant',
          measurementMeaning: 'bhavabala_virupas_placidus_midpoint',
          units: 'virupas',
          requiredConditions: 'placidus_cusp_midpoint_h1_madhya',
          analyticalObjective: 'house_governance',
          polarity: 'constraining',
          claimSignature: `placidus_mid_h1=${provVir ?? 'provider'}`,
        },
        detectionStatus: 'provisional',
        robustnessStatus: 'sensitive',
        sensitivityClasses: ['method-sensitive', 'convention-sensitive'],
        birthTimeSensitive: true,
        sandhiOrBoundaryRisk: false,
        conventionSensitive: true,
        sensitivityReasons: ['Issue #1 & #6: H1 Bhava Madhya differs between Sripati Ascendant and Placidus midpoint; Kendradi differs between Placidus and Sripati/Whole-Sign.'],
        issueRegisterRefs: ['ISSUE_#1', 'ISSUE_#6'],
        unresolvedConditions: ['docs/SHADBALA_BHAVABALA_ISSUE_REGISTER.md Issues #1 & #6 remain open pending JHora/PyJHora arbitration.'],
        residualFindings: [
          {
            findingKey: 'issue_1_6_preserved',
            summary: `Canonical (${canVir?.toFixed(2) ?? 'N/A'}V) and Provider (${provVir?.toFixed(2) ?? 'N/A'}V) Bhavabala preserved separately without averaging.`,
            remainsActive: true,
          },
        ],
        mechanismSummary: 'CF11 Methodological disagreement (Issues #1 & #6: Bhava Madhya / Placidus midpoint vs Sripati).',
        nonCollapseNote: 'Cannot auto-resolve via provider substitution or arithmetic averaging.',
      });
    }
  }

  // 11C. Package 04 Issue Register #3: Luminary Cheshta Bala Conventions (Sun / Moon)
  const luminaryTargets: Array<'Sun' | 'Moon'> = ['Sun', 'Moon'];
  for (const lum of luminaryTargets) {
    const canCheshta = k01.natalEvidence.find(
      (e) =>
        e.observation.code === 'CANONICAL_SHADBALA_FAMILY' &&
        e.subject.id === lum &&
        getStrMeasurement(e, 'family') === 'cheshta'
    );
    const provSb = k01.natalEvidence.find(
      (e) => e.observation.code === 'SHADBALA_MAJOR_SIX_BALA' && e.subject.id === lum
    );
    const canChVal = getNumMeasurement(canCheshta, 'virupas');
    const provChVal = getNumMeasurement(provSb, 'cheshta_bala');
    const canConv = getStrMeasurement(canCheshta, 'convention_id');

    if (canCheshta && (provSb || canCheshta.verification.propagatedTrust === 'provisional')) {
      pushCandidate({
        candidateKey: `CF11_issue3_luminary_cheshta_${lum}`,
        rootGroupKey: `root_issue_3_luminary_cheshta`,
        dependsOnRootKey: null,
        conflictFamilies: ['CF11'],
        primaryConflictFamily: 'CF11',
        origin: 'primary',
        subjects: [`planet:${lum}`],
        propositionRef: `prop:issue_register_3:luminary_cheshta_${lum}`,
        analyticalScope: 'ayana_paksha_proxy_vs_zero_strict_cheshta',
        supportingEvidenceIds: [canCheshta.evidenceId],
        constrainingEvidenceIds: provSb ? [provSb.evidenceId] : [],
        methodologicalRefs: [canConv ?? 'CHESHTA_LUMINARY_AYANA_PAKSHA', 'CHESHTA_LUMINARY_ZERO_STRICT'],
        chartFrameRefs: ['vedic_lahiri'],
        temporalScopeRefs: ['natal_invariant'],
        contextualAuthorityIds: [],
        originalStateRefs: [canCheshta.evidenceId, ...(provSb ? [provSb.evidenceId] : [])],
        interactionRefs: [],
        structuralFindingRefs: [],
        sideA: {
          label: `${lum} Canonical Cheshta (${canConv ?? 'Ayana/Paksha'}: ${canChVal ?? 'N/A'}V)`,
          subject: `planet:${lum}`,
          targetProperty: 'cheshta_bala_convention',
          proposition: `${lum}_luminary_cheshta_convention`,
          chartFrame: 'vedic_lahiri',
          methodology: 'cheshta_ayana_paksha_or_bphs_28_4',
          temporalScope: 'natal_invariant',
          measurementMeaning: 'cheshta_bala_virupas',
          units: 'virupas',
          requiredConditions: 'bphs_luminary_proxy_convention',
          analyticalObjective: 'planetary_quantitative_capacity',
          polarity: 'supporting',
          claimSignature: `can_cheshta=${canChVal}`,
        },
        sideB: {
          label: `${lum} Tara-graha zero-strict / provider Cheshta (${provChVal ?? 0}V)`,
          subject: `planet:${lum}`,
          targetProperty: 'cheshta_bala_convention',
          proposition: `${lum}_luminary_cheshta_convention`,
          chartFrame: 'vedic_lahiri',
          methodology: 'cheshta_luminary_zero_strict',
          temporalScope: 'natal_invariant',
          measurementMeaning: 'cheshta_bala_virupas',
          units: 'virupas',
          requiredConditions: 'retrograding_tara_graha_only_convention',
          analyticalObjective: 'planetary_quantitative_capacity',
          polarity: 'constraining',
          claimSignature: `prov_cheshta=${provChVal ?? 0}`,
        },
        detectionStatus: 'provisional',
        robustnessStatus: 'sensitive',
        sensitivityClasses: ['convention-sensitive', 'method-sensitive'],
        birthTimeSensitive: false,
        sandhiOrBoundaryRisk: false,
        conventionSensitive: true,
        sensitivityReasons: [`Issue #3: ${lum} Cheshta Bala splits between Ayana/Paksha proxy, BPHS 28.4 kendra, and 0-strict.`],
        issueRegisterRefs: ['ISSUE_#3'],
        unresolvedConditions: [`${lum} Cheshta convention remains provisional pending external JHora/PyJHora arbitration.`],
        residualFindings: [
          {
            findingKey: `issue_3_${lum}_cheshta_preserved`,
            summary: `${lum} Cheshta variants isolated cleanly (canonical=${canChVal ?? 'N/A'}V vs provider=${provChVal ?? 'N/A'}V).`,
            remainsActive: true,
          },
        ],
        mechanismSummary: `CF11 Issue #3 Luminary Cheshta Bala methodological divergence for ${lum}.`,
        nonCollapseNote: 'Preserves provisional gate on Moon/Sun without forcing zero-strict or erasing Ayana/Paksha variants.',
      });
    }
  }

  // 11D. Package 04 Issue Register #4: Kala Bala Subcomponent Rollup Divergence
  const canKalaList = k01.natalEvidence.filter(
    (e) => e.observation.code === 'CANONICAL_SHADBALA_FAMILY' && getStrMeasurement(e, 'family') === 'kala'
  );
  const provSbList = k01.natalEvidence.filter((e) => e.observation.code === 'SHADBALA_MAJOR_SIX_BALA');
  const maxKalaDiffPlanet = (() => {
    let best: {
      planet: string;
      canV: number | null;
      provV: number;
      diff: number;
      canId: string;
      provId: string;
      provisionalMissingKala: boolean;
    } | null = null;
    for (const ce of canKalaList) {
      const pe = provSbList.find((x) => x.subject.id === ce.subject.id);
      const cv = getNumMeasurement(ce, 'virupas');
      const pv = getNumMeasurement(pe, 'kala_bala');
      if (cv !== null && pv !== null) {
        const diff = Math.abs(cv - pv);
        if (!best || diff > best.diff) {
          best = {
            planet: ce.subject.id,
            canV: cv,
            provV: pv,
            diff,
            canId: ce.evidenceId,
            provId: pe!.evidenceId,
            provisionalMissingKala: false,
          };
        }
      } else if (cv === null && pv !== null && !best) {
        best = {
          planet: ce.subject.id,
          canV: null,
          provV: pv,
          diff: pv,
          canId: ce.evidenceId,
          provId: pe!.evidenceId,
          provisionalMissingKala: true,
        };
      }
    }
    return best;
  })();
  if (maxKalaDiffPlanet && (maxKalaDiffPlanet.diff >= 5 || maxKalaDiffPlanet.provisionalMissingKala)) {
    const canLabel =
      maxKalaDiffPlanet.canV !== null
        ? `${maxKalaDiffPlanet.canV.toFixed(2)}V`
        : 'provisional/unverified (sunrise & Abda/Masa basis required)';
    pushCandidate({
      candidateKey: `CF11_issue4_kala_bala_${maxKalaDiffPlanet.planet}`,
      rootGroupKey: 'root_issue_4_kala_rollup',
      dependsOnRootKey: null,
      conflictFamilies: ['CF11'],
      primaryConflictFamily: 'CF11',
      origin: 'primary',
      subjects: [`planet:${maxKalaDiffPlanet.planet}`],
      propositionRef: `prop:issue_register_4:kala_bala_rollup_${maxKalaDiffPlanet.planet}`,
      analyticalScope: 'canonical_9_subcomponent_kala_vs_provider_amvh_rollup',
      supportingEvidenceIds: [maxKalaDiffPlanet.canId],
      constrainingEvidenceIds: [maxKalaDiffPlanet.provId],
      methodologicalRefs: ['canonical_9_kala_subcomponents', 'provider_amvh_rollup'],
      chartFrameRefs: ['vedic_lahiri'],
      temporalScopeRefs: ['natal_invariant'],
      contextualAuthorityIds: [],
      originalStateRefs: [maxKalaDiffPlanet.canId, maxKalaDiffPlanet.provId],
      interactionRefs: [],
      structuralFindingRefs: [],
      sideA: {
        label: `Canonical ${maxKalaDiffPlanet.planet} Kala Bala (${canLabel})`,
        subject: `planet:${maxKalaDiffPlanet.planet}`,
        targetProperty: 'kala_bala_strength',
        proposition: `${maxKalaDiffPlanet.planet}_kala_bala_subcomponents`,
        chartFrame: 'vedic_lahiri',
        methodology: 'canonical_abda_masa_vara_hora_explicit',
        temporalScope: 'natal_invariant',
        measurementMeaning: 'kala_bala_virupas',
        units: 'virupas',
        requiredConditions: 'sunrise_vara_and_ahargana_basis',
        analyticalObjective: 'planetary_quantitative_capacity',
        polarity: 'supporting',
        claimSignature: `can_kala=${maxKalaDiffPlanet.canV !== null ? maxKalaDiffPlanet.canV.toFixed(2) : 'provisional_missing'}`,
      },
      sideB: {
        label: `Provider ${maxKalaDiffPlanet.planet} Kala Bala (${maxKalaDiffPlanet.provV.toFixed(2)}V, Δ=${maxKalaDiffPlanet.diff.toFixed(2)}V)`,
        subject: `planet:${maxKalaDiffPlanet.planet}`,
        targetProperty: 'kala_bala_strength',
        proposition: `${maxKalaDiffPlanet.planet}_kala_bala_subcomponents`,
        chartFrame: 'vedic_lahiri',
        methodology: 'provider_amvh_rollup_convention',
        temporalScope: 'natal_invariant',
        measurementMeaning: 'kala_bala_virupas',
        units: 'virupas',
        requiredConditions: 'provider_abda_masa_vara_hora_convention',
        analyticalObjective: 'planetary_quantitative_capacity',
        polarity: 'constraining',
        claimSignature: `prov_kala=${maxKalaDiffPlanet.provV.toFixed(2)}`,
      },
      detectionStatus: 'provisional',
      robustnessStatus: 'sensitive',
      sensitivityClasses: ['convention-sensitive', 'method-sensitive'],
      birthTimeSensitive: false,
      sandhiOrBoundaryRisk: false,
      conventionSensitive: true,
      sensitivityReasons: ['Issue #4: Pre-sunrise Vara rollover and Abda/Masa lord conventions cause multi-planet Kala Bala splits.'],
      issueRegisterRefs: ['ISSUE_#4'],
      unresolvedConditions: ['PyJHora 62-chart Abda/Masa/Yuddha validation remains open.'],
      residualFindings: [
        {
          findingKey: 'issue_4_kala_divergence_preserved',
          summary: `${maxKalaDiffPlanet.planet} Kala divergence (canonical=${canLabel} vs provider=${maxKalaDiffPlanet.provV.toFixed(2)}V) isolated without averaging.`,
          remainsActive: true,
        },
      ],
      mechanismSummary: 'CF11 Issue #4 Kala Bala subcomponent & Abda/Masa/Vara/Hora convention divergence.',
      nonCollapseNote: 'Methodological disagreement retained cleanly without provider substitution.',
    });
  }

  // 11E. Package 04 Issue Register #5: Sun Minimum Strength Threshold Flip / Split (5.0R vs 6.5R)
  const sunCanSb = k01.natalEvidence.find(
    (e) => e.observation.code === 'CANONICAL_SHADBALA_STRENGTH' && e.subject.id === 'Sun'
  );
  const sunProvSb = k01.natalEvidence.find(
    (e) => e.observation.code === 'SHADBALA_MAJOR_SIX_BALA' && e.subject.id === 'Sun'
  );
  if (sunCanSb) {
    const flips5vs65 = getBoolMeasurement(sunCanSb, 'minimum_flips_5_0_vs_6_5') === true;
    const sunRupas = getNumMeasurement(sunCanSb, 'total_rupas');
    const canReqRupas = getNumMeasurement(sunCanSb, 'required_rupas');
    const provReqRupas = getNumMeasurement(sunProvSb, 'required_rupas');
    const reqSplit = canReqRupas !== null && provReqRupas !== null && canReqRupas !== provReqRupas;
    if (flips5vs65 || (sunRupas !== null && sunRupas >= 5.0 && sunRupas < 6.5) || reqSplit) {
      pushCandidate({
        candidateKey: 'CF11_issue5_sun_threshold_5_0_vs_6_5_flip',
        rootGroupKey: null,
        dependsOnRootKey: null,
        conflictFamilies: ['CF11', 'CF02'],
        primaryConflictFamily: 'CF11',
        origin: 'primary',
        subjects: ['planet:Sun'],
        propositionRef: 'prop:issue_register_5:sun_minimum_rupas_threshold',
        analyticalScope: 'sun_minimum_requirement_6_5R_bphs_vs_5_0R_modern',
        supportingEvidenceIds: [sunCanSb.evidenceId],
        constrainingEvidenceIds: [sunProvSb?.evidenceId ?? sunCanSb.evidenceId],
        methodologicalRefs: ['MIN_STRENGTH_BPHS_6_5_SUN', 'MIN_STRENGTH_MODERN_5_0_SUN'],
        chartFrameRefs: ['vedic_lahiri'],
        temporalScopeRefs: ['natal_invariant'],
        contextualAuthorityIds: [],
        originalStateRefs: [sunCanSb.evidenceId, ...(sunProvSb ? [sunProvSb.evidenceId] : [])],
        interactionRefs: [],
        structuralFindingRefs: [],
        sideA: {
          label: `Modern ${provReqRupas ?? 5.0} Rupas threshold (Sun ${sunRupas !== null ? `${sunRupas.toFixed(2)}R` : 'provider requirement=5.0R'})`,
          subject: 'planet:Sun',
          targetProperty: 'minimum_strength_threshold_pass',
          proposition: 'sun_meets_classical_shadbala_requirement',
          chartFrame: 'vedic_lahiri',
          methodology: 'modern_software_5_0_rupas_sun',
          temporalScope: 'natal_invariant',
          measurementMeaning: 'sun_pass_fail_against_threshold',
          units: 'rupas',
          requiredConditions: 'required_rupas_5_0',
          analyticalObjective: 'planetary_quantitative_capacity',
          polarity: 'supporting',
          claimSignature: `req_5_0(${sunRupas?.toFixed(2) ?? 'partial'})`,
        },
        sideB: {
          label: `BPHS ${canReqRupas ?? 6.5} Rupas threshold (Sun canonical requirement=6.5R)`,
          subject: 'planet:Sun',
          targetProperty: 'minimum_strength_threshold_pass',
          proposition: 'sun_meets_classical_shadbala_requirement',
          chartFrame: 'vedic_lahiri',
          methodology: 'bphs_classical_6_5_rupas_sun',
          temporalScope: 'natal_invariant',
          measurementMeaning: 'sun_pass_fail_against_threshold',
          units: 'rupas',
          requiredConditions: 'required_rupas_6_5',
          analyticalObjective: 'planetary_quantitative_capacity',
          polarity: 'constraining',
          claimSignature: `req_6_5(${sunRupas?.toFixed(2) ?? 'partial'})`,
        },
        detectionStatus: 'provisional',
        robustnessStatus: 'sensitive',
        sensitivityClasses: ['convention-sensitive', 'rule-sensitive'],
        birthTimeSensitive: false,
        sandhiOrBoundaryRisk: false,
        conventionSensitive: true,
        sensitivityReasons: [
          flips5vs65
            ? `Issue #5: Sun=${sunRupas?.toFixed(2) ?? 'N/A'}R passes 5.0R modern threshold but fails BPHS 6.5R.`
            : `Issue #5: Sun minimum requirement disagrees across conventions (canonical BPHS ${canReqRupas ?? 6.5}R vs provider ${provReqRupas ?? 5.0}R).`,
        ],
        issueRegisterRefs: ['ISSUE_#5'],
        unresolvedConditions: ['Threshold convention split (5.0R vs 6.5R) tracked explicitly without selecting silent winner.'],
        residualFindings: [
          {
            findingKey: 'issue_5_sun_flip_preserved',
            summary: `Sun Shadbala threshold convention split (${provReqRupas ?? 5.0}R modern vs ${canReqRupas ?? 6.5}R BPHS) preserved cleanly.`,
            remainsActive: true,
          },
        ],
        mechanismSummary: 'CF11 Issue #5 Classical Sun 6.5R vs Modern 5.0R threshold divergence.',
        nonCollapseNote: 'Evaluates both threshold standards cleanly without suppressing provisional caveat.',
      });
    }
  }

  // 11F. Package 04 Issue Register #7: Mean Node vs True Node Convention Split
  const convNode = k01.sourceChart.calculationConventions?.nodeConvention;
  const rahuProf = k02.nodalProfiles.Rahu;
  if (rahuProf || convNode) {
    const requested = convNode?.requested ?? rahuProf?.nodeCalculationConvention ?? 'mean';
    const observed = convNode?.vedicObserved ?? rahuProf?.nodeCalculationConvention ?? 'true';
    const noteText =
      requested !== observed
        ? `requested=${requested} vs observed=${observed}`
        : `convention=${observed} (mean-vs-true ±1.75° boundary sensitivity tracked)`;
    pushCandidate({
      candidateKey: 'CF11_issue7_mean_vs_true_node',
      rootGroupKey: null,
      dependsOnRootKey: null,
      conflictFamilies: ['CF11', 'CF13'],
      primaryConflictFamily: 'CF11',
      origin: 'primary',
      subjects: ['planet:Rahu', 'planet:Ketu'],
      propositionRef: 'prop:issue_register_7:lunar_node_convention',
      analyticalScope: 'true_node_vs_mean_node_calculation',
      supportingEvidenceIds: rahuProf?.sourceEvidenceIds.slice(0, 2) ?? [],
      constrainingEvidenceIds: [],
      methodologicalRefs: [`node_requested_${requested}`, `node_observed_${observed}`],
      chartFrameRefs: ['vedic_lahiri'],
      temporalScopeRefs: ['natal_invariant'],
      contextualAuthorityIds: [],
      originalStateRefs: rahuProf?.sourceEvidenceIds.slice(0, 2) ?? [],
      interactionRefs: [],
      structuralFindingRefs: [],
      sideA: {
        label: `Mean Lunar Node convention`,
        subject: 'planet:Rahu',
        targetProperty: 'nodal_longitude_and_nakshatra',
        proposition: 'rahu_ketu_true_vs_mean_node_convention',
        chartFrame: 'vedic_lahiri',
        methodology: 'mean_lunar_node',
        temporalScope: 'natal_invariant',
        measurementMeaning: 'nodal_sidereal_position',
        units: 'degrees',
        requiredConditions: 'averaged_orbital_node',
        analyticalObjective: 'planetary_dignity_and_positional_condition',
        polarity: 'supporting',
        claimSignature: `mean_node(${noteText})`,
      },
      sideB: {
        label: `True (Osculating) Lunar Node convention (${observed})`,
        subject: 'planet:Rahu',
        targetProperty: 'nodal_longitude_and_nakshatra',
        proposition: 'rahu_ketu_true_vs_mean_node_convention',
        chartFrame: 'vedic_lahiri',
        methodology: 'true_osculating_lunar_node',
        temporalScope: 'natal_invariant',
        measurementMeaning: 'nodal_sidereal_position',
        units: 'degrees',
        requiredConditions: 'instantaneous_osculating_node',
        analyticalObjective: 'planetary_dignity_and_positional_condition',
        polarity: 'constraining',
        claimSignature: `true_node(${observed})`,
      },
      detectionStatus: requested !== observed ? 'established' : 'provisional',
      robustnessStatus: 'sensitive',
      sensitivityClasses: ['convention-sensitive', 'boundary-sensitive'],
      birthTimeSensitive: false,
      sandhiOrBoundaryRisk: Boolean(rahuProf?.operatingConditions.sandhiRisk),
      conventionSensitive: true,
      sensitivityReasons: [`Issue #7: ${noteText}; ±1.75° shift can invert Nakshatra Pada / KP Star Lord.`],
      issueRegisterRefs: ['ISSUE_#7'],
      unresolvedConditions: ['Provider nodeType convention split documented without retroactive ephemeris rewriting.'],
      residualFindings: [
        {
          findingKey: 'issue_7_node_convention_split',
          summary: `Lunar Node convention split (${noteText}) tracked for Rahu/Ketu without conflation.`,
          remainsActive: true,
        },
      ],
      mechanismSummary: 'CF11 Issue #7 True vs Mean Lunar Node calculation convention split.',
      nonCollapseNote: 'Never mixes True and Mean node coordinates silently.',
    });
  }

  // --------------------------------------------------------------------------
  // CF12 (Natal–Temporal): Natal potential vs Temporal Activation quarantine
  // --------------------------------------------------------------------------
  const i09First = k05.conditionalActivationRecords[0];
  const hasTemporalEvidence = k01.temporalEvidence.length > 0;
  pushCandidate({
    candidateKey: `CF12_natal_vs_temporal_${i09First?.targetEntity.id ?? 'chart'}`,
    rootGroupKey: null,
    dependsOnRootKey: null,
    conflictFamilies: ['CF12'],
    primaryConflictFamily: 'CF12',
    origin: 'derived',
    subjects: [i09First ? `${i09First.targetEntity.type}:${i09First.targetEntity.id}` : 'chart:natal_potential'],
    propositionRef: 'prop:natal_potential_vs_temporal_activation',
    analyticalScope: 'natal_architecture_quarantined_from_dasha_gochar',
    supportingEvidenceIds: i09First?.sourceEvidenceIds.slice(0, 2) ?? [],
    constrainingEvidenceIds: k01.temporalEvidence.slice(0, 2).map((t) => t.evidenceId),
    methodologicalRefs: ['vedic_parashari'],
    chartFrameRefs: ['vedic_lahiri'],
    temporalScopeRefs: ['natal_invariant', hasTemporalEvidence ? 'dasha_or_transit_activation' : 'deferred_to_k09'],
    contextualAuthorityIds: [],
    originalStateRefs: [],
    interactionRefs: i09First ? [i09First.recordId] : [],
    structuralFindingRefs: k06.findings.filter((f) => f.structuralDimension === 'S01').slice(0, 1).map((f) => f.id),
    sideA: {
      label: `Permanent natal architecture (${i09First ? `${i09First.targetEntity.id} readiness=${i09First.natalReadiness}` : 'invariant NSS'})`,
      subject: i09First ? `${i09First.targetEntity.type}:${i09First.targetEntity.id}` : 'chart:natal',
      targetProperty: 'natal_structural_potential',
      proposition: 'natal_potential_vs_current_activation',
      chartFrame: 'vedic_lahiri',
      methodology: 'vedic_parashari',
      temporalScope: 'natal_invariant',
      measurementMeaning: 'natal_readiness',
      units: 'categorical',
      requiredConditions: 'birth_chart_invariant',
      analyticalObjective: 'planetary_health_evidence',
      polarity: 'supporting',
      claimSignature: `natal_readiness=${i09First?.natalReadiness ?? 'ready'}`,
    },
    sideB: {
      label: `Temporal activation / Vimshottari calendar (${hasTemporalEvidence ? `${k01.temporalEvidence.length} temporal items quarantined` : 'deferred_to_k09'})`,
      subject: i09First ? `${i09First.targetEntity.type}:${i09First.targetEntity.id}` : 'chart:natal',
      targetProperty: 'temporal_relevance',
      proposition: 'natal_potential_vs_current_activation',
      chartFrame: 'vedic_lahiri',
      methodology: 'vedic_parashari',
      temporalScope: 'temporal_activation_k09',
      measurementMeaning: 'temporal_dasha_gochar_trigger',
      units: 'categorical',
      requiredConditions: 'k09_temporal_engine_and_year_length_issue_8',
      analyticalObjective: 'evidence_verification_and_compatibility',
      polarity: 'indeterminate',
      claimSignature: `temporal_status=deferred_to_k09(ev=${k01.temporalEvidence.length})`,
    },
    detectionStatus: 'provisional',
    robustnessStatus: 'untested',
    sensitivityClasses: ['convention-sensitive'],
    birthTimeSensitive: true,
    sandhiOrBoundaryRisk: false,
    conventionSensitive: true,
    sensitivityReasons: ['Issue #8: Vimshottari year-length (360 vs 365.2422 vs 365.2425 vs 365.25636) affects Dasha timing without altering natal potential.'],
    issueRegisterRefs: ['ISSUE_#8'],
    unresolvedConditions: ['Full K09 temporal activation evaluation deferred_to_subsequent_capability.'],
    residualFindings: [
      {
        findingKey: 'natal_temporal_quarantine_enforced',
        summary: 'Permanent natal health/structure strictly isolated from Mahadasha/Antardasha activation.',
        remainsActive: true,
      },
    ],
    mechanismSummary: 'CF12 Natal potential vs temporal activation separation (K07 Law 14).',
    nonCollapseNote: 'Never alters natal planetary/chart strength when active temporal period changes.',
  });

  // --------------------------------------------------------------------------
  // CF13 (Computational and Input): Blocked/missing inputs, Issue #2 audit boundary, or identical-input discrepancies
  // --------------------------------------------------------------------------
  const blockedFramesSummary = k01.rejectedOrBlockedFrames.slice(0, 3);
  pushCandidate({
    candidateKey: 'CF13_computational_verification_gate',
    rootGroupKey: null,
    dependsOnRootKey: null,
    conflictFamilies: ['CF13'],
    primaryConflictFamily: 'CF13',
    origin: 'primary',
    subjects: ['chart:foundational_verification'],
    propositionRef: 'prop:computational_input_integrity_and_external_boundaries',
    analyticalScope: 'external_pyjhora_jhora_audit_and_blocked_datasets',
    supportingEvidenceIds: [],
    constrainingEvidenceIds: [],
    methodologicalRefs: ['astronomical_ephemeris', 'external_reference_gate'],
    chartFrameRefs: blockedFramesSummary.length > 0 ? blockedFramesSummary.map((b) => String(b.frame)) : ['vedic_lahiri'],
    temporalScopeRefs: ['natal_invariant'],
    contextualAuthorityIds: [],
    originalStateRefs: [],
    interactionRefs: [],
    structuralFindingRefs: [],
    isMissingCriticalData: true,
    sideA: {
      label: `Internal canonical computation (verified_internal=${k01.sourceChart.minimumChartReady})`,
      subject: 'chart:foundational_verification',
      targetProperty: 'computational_integrity',
      proposition: 'foundational_input_and_external_validation_status',
      chartFrame: 'vedic_lahiri',
      methodology: 'cosmiccouncil_v2_canonical',
      temporalScope: 'natal_invariant',
      measurementMeaning: 'internal_computational_status',
      units: 'categorical',
      requiredConditions: 'utc_instant_and_sidereal_ephemeris',
      analyticalObjective: 'evidence_verification_and_compatibility',
      polarity: 'supporting',
      claimSignature: `minReady=${k01.sourceChart.minimumChartReady}`,
    },
    sideB: {
      label: `External validation / blocked datasets (external=${k01.sourceChart.externalValidationAchieved}, blocked=${k01.rejectedOrBlockedFrames.length})`,
      subject: 'chart:foundational_verification',
      targetProperty: 'computational_integrity',
      proposition: 'foundational_input_and_external_validation_status',
      chartFrame: 'vedic_lahiri',
      methodology: 'external_pyjhora_jhora_absence_or_blocked_inputs',
      temporalScope: 'natal_invariant',
      measurementMeaning: 'missing_external_reference_or_blocked_dataset',
      units: 'categorical',
      requiredConditions: 'external_jhora_pyjhora_swiss_eph_fixtures',
      analyticalObjective: 'evidence_verification_and_compatibility',
      polarity: 'indeterminate',
      claimSignature: `ext=${k01.sourceChart.externalValidationAchieved},blocked=${k01.rejectedOrBlockedFrames.length}`,
    },
    detectionStatus: 'provisional',
    robustnessStatus: 'indeterminate',
    sensitivityClasses: ['evidence-sensitive'],
    birthTimeSensitive: false,
    sandhiOrBoundaryRisk: false,
    conventionSensitive: true,
    sensitivityReasons: [
      blockedFramesSummary.length > 0
        ? `Blocked/rejected datasets: ${blockedFramesSummary.map((b) => b.datasetKey).join(', ')}`
        : 'Issue #2 external PyJHora Dig Bala fixture absent in workspace.',
    ],
    issueRegisterRefs: ['ISSUE_#2'],
    unresolvedConditions: [
      'External PyJHora/JHora verification absent in workspace; Issue Register items #1-#8 remain open.',
    ],
    residualFindings: [
      {
        findingKey: 'computational_boundary_preserved',
        summary: 'Missing external validation and blocked datasets remain quarantined from definitive astrological interpretation.',
        remainsActive: true,
      },
    ],
    mechanismSummary: 'CF13 Computational & Input verification gate preserving external audit boundaries (K07 Law 15).',
    nonCollapseNote: 'Never conceals computational/input uncertainty behind astrological narrative.',
  });

  // --------------------------------------------------------------------------
  // CF14 (Historical and Contextual): Deferred permission-controlled lifeContext separation
  // --------------------------------------------------------------------------
  pushCandidate({
    candidateKey: 'CF14_historical_contextual_isolation',
    rootGroupKey: null,
    dependsOnRootKey: null,
    conflictFamilies: ['CF14'],
    primaryConflictFamily: 'CF14',
    origin: 'derived',
    subjects: ['chart:historical_context_boundary'],
    propositionRef: 'prop:historical_consistency_and_private_context_boundary',
    analyticalScope: 'natal_model_vs_deferred_life_context',
    supportingEvidenceIds: [],
    constrainingEvidenceIds: [],
    methodologicalRefs: ['cross_tradition_governance'],
    chartFrameRefs: ['vedic_lahiri'],
    temporalScopeRefs: ['natal_invariant', 'lived_historical_context'],
    contextualAuthorityIds: [],
    originalStateRefs: [],
    interactionRefs: [],
    structuralFindingRefs: [],
    isMissingCriticalData: true,
    sideA: {
      label: 'Permanent Natal Model Findings (objective-scoped structural baseline)',
      subject: 'chart:historical_context_boundary',
      targetProperty: 'natal_model_structure',
      proposition: 'natal_findings_vs_historical_lived_events',
      chartFrame: 'vedic_lahiri',
      methodology: 'vedic_parashari',
      temporalScope: 'natal_invariant',
      measurementMeaning: 'natal_symbolic_structure',
      units: 'categorical',
      requiredConditions: 'natal_birth_data_only',
      analyticalObjective: 'evidence_verification_and_compatibility',
      polarity: 'supporting',
      claimSignature: 'natal_baseline_invariant',
    },
    sideB: {
      label: `Life Context / Investigation Ledger (status=${k01.lifeContext.status}; private permission-controlled)`,
      subject: 'chart:historical_context_boundary',
      targetProperty: 'historical_contextual_consistency',
      proposition: 'natal_findings_vs_historical_lived_events',
      chartFrame: 'vedic_lahiri',
      methodology: 'historical_consistency_ledger',
      temporalScope: 'lived_historical_context',
      measurementMeaning: 'reported_lived_events_or_context',
      units: 'categorical',
      requiredConditions: 'explicit_permission_and_reported_events',
      analyticalObjective: 'evidence_verification_and_compatibility',
      polarity: 'indeterminate',
      claimSignature: `lifeContext=${k01.lifeContext.status}`,
    },
    detectionStatus: 'indeterminate',
    robustnessStatus: 'untested',
    sensitivityClasses: ['context-sensitive'],
    birthTimeSensitive: false,
    sandhiOrBoundaryRisk: false,
    conventionSensitive: false,
    sensitivityReasons: [],
    issueRegisterRefs: [],
    unresolvedConditions: [
      'Historical consistency correspondence does not prove empirical predictive validity; empiricalStatus remains not_validated.',
    ],
    residualFindings: [
      {
        findingKey: 'historical_context_quarantined',
        summary: 'Private lifeContext and retrospective event comparisons remain strictly isolated from permanent natal data.',
        remainsActive: true,
      },
    ],
    mechanismSummary: 'CF14 Historical & Contextual boundary separating natal architecture from private lived-context logs.',
    nonCollapseNote: 'Prevents retrospective fitting and keeps empiricalStatus=not_validated.',
  });

  // --------------------------------------------------------------------------
  // Optional Caller-Supplied Synthetic Conflict Probes (for Phase 6 Unit Suites)
  // --------------------------------------------------------------------------
  for (const probe of options?.syntheticConflictProbes ?? []) {
    pushCandidate({
      candidateKey: `SYNTH_PROBE_${probe.probeId}`,
      rootGroupKey: probe.rootKey ?? null,
      dependsOnRootKey: probe.dependsOnRootKey ?? null,
      propagationMechanism: probe.propagationMechanism,
      propagationGates: probe.propagationGates,
      conflictFamilies: probe.conflictFamilies,
      primaryConflictFamily: probe.conflictFamilies[0],
      origin: probe.origin,
      subjects: probe.subjects,
      propositionRef: probe.propositionRef,
      analyticalScope: probe.analyticalScope,
      supportingEvidenceIds: probe.sideA.evidenceIds ?? [],
      constrainingEvidenceIds: probe.sideB.evidenceIds ?? [],
      methodologicalRefs: Array.from(new Set([probe.sideA.methodology, probe.sideB.methodology])),
      chartFrameRefs: Array.from(new Set([probe.sideA.chartFrame, probe.sideB.chartFrame])),
      temporalScopeRefs: Array.from(new Set([probe.sideA.temporalScope, probe.sideB.temporalScope])),
      contextualAuthorityIds: [],
      originalStateRefs: [
        `obs:${probe.probeId}:sideA:${probe.sideA.subject}:${probe.sideA.claimSignature}`,
        `obs:${probe.probeId}:sideB:${probe.sideB.subject}:${probe.sideB.claimSignature}`,
      ],
      interactionRefs: probe.k05InteractionMechanismId ? [`k05_probe:${probe.k05InteractionMechanismId}:${probe.probeId}`] : [],
      structuralFindingRefs: [],
      sideA: probe.sideA,
      sideB: probe.sideB,
      mutuallyExclusiveClaims: probe.mutuallyExclusiveClaims,
      hasQualifiedModification:
        probe.k05InteractionMechanismId != null
          ? probe.prerequisiteHint?.status !== 'failed' && probe.prerequisiteHint?.status !== 'indeterminate'
          : undefined,
      modificationMechanismHint: probe.k05InteractionMechanismId ?? null,
      prerequisiteHint: probe.prerequisiteHint ?? null,
      isMissingCriticalData: probe.prerequisiteHint?.status === 'indeterminate' ? true : undefined,
      competingMathInput: probe.competingMath ?? null,
      detectionStatus:
        probe.sideA.polarity === 'indeterminate' ||
        probe.sideB.polarity === 'indeterminate' ||
        probe.prerequisiteHint?.status === 'indeterminate'
          ? 'indeterminate'
          : 'established',
      robustnessStatus: 'untested',
      sensitivityClasses: ['probe'],
      birthTimeSensitive: false,
      sandhiOrBoundaryRisk: false,
      conventionSensitive: false,
      sensitivityReasons: [],
      issueRegisterRefs: probe.issueRegisterRefs ?? [],
      unresolvedConditions:
        probe.prerequisiteHint?.status === 'indeterminate' && probe.prerequisiteHint.reason
          ? [probe.prerequisiteHint.reason]
          : [],
      residualFindings: [
        {
          findingKey: `probe_${probe.probeId}`,
          summary: `${probe.sideA.label} vs ${probe.sideB.label}`,
          remainsActive: true,
        },
      ],
      mechanismSummary: `Synthetic test probe (${probe.probeId}) across ${probe.conflictFamilies.join(', ')}.`,
      nonCollapseNote: 'Deterministic probe preserving Proposition Alignment and orthogonality.',
    });
  }

  return {
    candidates,
    alignmentAssessments,
    rawOverlapGroupByEvidenceId,
  };
}
