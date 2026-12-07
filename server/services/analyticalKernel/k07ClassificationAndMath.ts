/**
 * CosmicCouncil Proprietary Analytical Intelligence Kernel — K07 Classification (CR01–CR09), Competing Math & CIR Assembler
 *
 * Pure TypeScript / Web-standard implementation (zero Node built-ins; Cloudflare Workers safe).
 * Zero LLM calls, zero live API calls, zero DB writes, zero mutation of K01–K06 inputs.
 *
 * Implements:
 *  - Strictly orthogonal 9 Relationship Classes (`CR01`–`CR09`, K07 v1.0 §23)
 *  - Competing-Influence Mathematics (`S-C`, `S+C`, `min(S,C)`, `|S-C|`, `(S-C)/(S+C)`, `2min(S,C)/(S+C)`)
 *    via R07 `safe_competing_ratio` with incompatible-unit rejection and zero-denominator guard
 *  - Intensity vs. Significance Multidimensional Profile (§20; zero Conflict Severity Index `CSI`)
 *  - Complete Conflict Intelligence Record (CIR, §40) assembly (`reconciliationRefs` empty until Phase 7)
 *  - Root-vs-dependent conflict dependency linking (`CDG` edges without inflating evidence counts)
 */

import { fastIdHex } from './lineage';
import { evaluateRuleMathModel } from './ruleRegistry';
import {
  buildPackage05RecordId,
  PACKAGE05_CONTRACT_VERSION,
  type AnalyticalExecutionStatus,
  type Package05RecordEnvelope,
  type Package05SensitivityMetadata,
  type Package05VerificationMetadata,
} from './package05Types';
import { evaluateSelectiveUncertainty } from './uncertaintyBridge';
import { getVerificationRecord } from './r08VerificationRegistry';
import type { AnalyticalKernelK03AuthorityResult } from './k03Types';
import type { K04RelationalIntelligenceResult } from './k03k04Pipeline';
import type { AnalyticalKernelK05InteractionResult } from './k05Types';
import type { AnalyticalKernelK06StructuralResult } from './k06Types';
import type {
  AnalyticalEvidenceRepository,
  AnalyticalKernelK02StateResult,
} from './types';
import {
  detectK07ConflictCandidates,
  type RawConflictCandidate,
} from './k07AlignmentAndDetection';
import {
  K07_CIR_SCHEMA_VERSION,
  K07_CONFLICT_FAMILY_IDS,
  K07_ENGINE_VERSION,
  K07_RELATIONSHIP_CLASS_CATALOG,
  K07_RELATIONSHIP_CLASS_IDS,
  K07_RULE_VERSION,
  type ConflictIntelligenceRecord,
  type EvaluateK07DetectionOptions,
  type K07CompetingMathInput,
  type K07CompetingMathProfile,
  type K07CompetingQuadrant,
  type K07ConflictDependencyLink,
  type K07ConflictFamilyId,
  type K07DetectionAndClassificationResult,
  type K07IntensityVsSignificanceProfile,
  type K07IssueRegisterSummaryItem,
  type K07RelationshipClassId,
} from './k07Types';

// ============================================================================
// 1. Competing-Influence Mathematics (§18–§19 & R07 safe_competing_ratio)
// ============================================================================

function classifyQuadrant(
  s: number,
  c: number,
  scaleCompatible: boolean
): K07CompetingQuadrant {
  if (!scaleCompatible) return 'blocked_incompatible_units';
  if (s === 0 && c === 0) return 'zero_input';
  if (s >= 50 && c >= 50) return 'strong_competing_forces';
  if (s > c && s >= 25) return 'support_dominant';
  if (c > s && c >= 25) return 'constraint_dominant';
  return 'limited_influence';
}

export function evaluateCompetingInfluenceMath(
  input: K07CompetingMathInput
): K07CompetingMathProfile {
  const modelId = input.modelRef ?? 'safe_competing_ratio';
  const unitsDiffer =
    input.unitS !== null &&
    input.unitC !== null &&
    input.unitS.trim().toLowerCase() !== input.unitC.trim().toLowerCase();
  const explicitIncompatible = input.scaleCompatible === false || unitsDiffer;

  const evalRes = evaluateRuleMathModel(
    modelId,
    input.strengthS,
    {
      challengeC: input.challengeC,
      scaleCompatible: !explicitIncompatible,
      unitS: input.unitS,
      unitC: input.unitC,
    }
  );

  if (!evalRes.valid || !evalRes.r07Output?.safeCompetingRatioOutput) {
    // Even if competing_influence_triple was passed with incompatible units, enforce K07 unit guard
    if (explicitIncompatible || !evalRes.valid) {
      return {
        profileId: input.profileId,
        label: input.label,
        valid: false,
        scaleCompatible: false,
        unitS: input.unitS,
        unitC: input.unitC,
        strengthS: input.strengthS,
        challengeC: input.challengeC,
        netOrientation: null,
        combinedIntensity: null,
        coexistenceIntensity: null,
        absoluteImbalance: null,
        relativeOrientation: null,
        relativeBalance: null,
        denominatorZeroGuardApplied: false,
        quadrant: 'blocked_incompatible_units',
        blockedReason: evalRes.reason,
        modelRef: modelId,
        calibrationStatus: 'mathematical_invariant',
        conflictSeverityIndexComputed: false,
        empiricalStatus: 'not_validated',
      };
    }

    const out = evalRes.r07Output;
    const s = input.strengthS;
    const c = input.challengeC;
    const denomZero = s + c === 0;
    return {
      profileId: input.profileId,
      label: input.label,
      valid: true,
      scaleCompatible: true,
      unitS: input.unitS,
      unitC: input.unitC,
      strengthS: s,
      challengeC: c,
      netOrientation: out.netBalance ?? null,
      combinedIntensity: out.combinedIntensity ?? null,
      coexistenceIntensity: out.sharedIntensity ?? null,
      absoluteImbalance: Math.round(Math.abs(s - c) * 1e6) / 1e6,
      relativeOrientation: denomZero ? null : Math.round(((s - c) / (s + c)) * 1e6) / 1e6,
      relativeBalance: denomZero ? null : Math.round(((2 * Math.min(s, c)) / (s + c)) * 1e6) / 1e6,
      denominatorZeroGuardApplied: denomZero,
      quadrant: classifyQuadrant(s, c, true),
      blockedReason: null,
      modelRef: modelId,
      calibrationStatus: 'mathematical_invariant',
      conflictSeverityIndexComputed: false,
      empiricalStatus: 'not_validated',
    };
  }

  const sOut = evalRes.r07Output.safeCompetingRatioOutput;
  return {
    profileId: input.profileId,
    label: input.label,
    valid: true,
    scaleCompatible: sOut.scaleCompatible,
    unitS: input.unitS,
    unitC: input.unitC,
    strengthS: sOut.strengthS,
    challengeC: sOut.challengeC,
    netOrientation: sOut.netOrientation,
    combinedIntensity: sOut.combinedIntensity,
    coexistenceIntensity: sOut.coexistenceIntensity,
    absoluteImbalance: sOut.absoluteImbalance,
    relativeOrientation: sOut.relativeOrientation,
    relativeBalance: sOut.relativeBalance,
    denominatorZeroGuardApplied: sOut.denominatorZeroGuardApplied,
    quadrant: classifyQuadrant(sOut.strengthS, sOut.challengeC, sOut.scaleCompatible),
    blockedReason: null,
    modelRef: modelId,
    calibrationStatus: 'mathematical_invariant',
    conflictSeverityIndexComputed: false,
    empiricalStatus: 'not_validated',
  };
}

// ============================================================================
// 2. Orthogonal 9-Class Relationship Classifier (CR01–CR09, §23)
// ============================================================================

export function classifyK07Relationship(candidate: RawConflictCandidate): {
  relationshipClass: K07RelationshipClassId;
  resolutionDifficulty: K07IntensityVsSignificanceProfile['resolutionDifficulty'];
  persistence: K07IntensityVsSignificanceProfile['persistence'];
  reason: string;
} {
  const { alignment, primaryConflictFamily } = candidate;

  // 1. Indeterminate missing or unresolved alignment/data => CR09
  if (
    candidate.isMissingCriticalData ||
    alignment.alignmentVerdict === 'indeterminate_alignment'
  ) {
    return {
      relationshipClass: 'CR09',
      resolutionDifficulty: alignment.nonAstrologicallyReconcilable
        ? 'irreconcilable_computational'
        : 'unresolved_no_approved_rule',
      persistence: 'indeterminate',
      reason: 'Missing critical inputs, deferred capability, or indeterminate alignment blocks definitive comparison (CR09).',
    };
  }

  // 2. Identical-input computational discrepancy => CR08 (non-astrologically reconcilable fact conflict!)
  if (alignment.alignmentVerdict === 'computational_discrepancy_same_inputs') {
    return {
      relationshipClass: 'CR08',
      resolutionDifficulty: 'irreconcilable_computational',
      persistence: 'full_unmitigated',
      reason: 'Identical inputs and conventions yielded conflicting mathematical facts; non-astrologically reconcilable contradiction (CR08).',
    };
  }

  // 3. Direct aligned logical contradiction => CR08
  if (alignment.alignmentVerdict === 'aligned_contradictory' && alignment.directContradictionEligible) {
    return {
      relationshipClass: 'CR08',
      resolutionDifficulty: 'unresolved_no_approved_rule',
      persistence: 'full_unmitigated',
      reason: 'All 10 alignment axes match identically with mutually exclusive propositions (CR08).',
    };
  }

  // 4. Methodological or convention split => CR07
  if (
    primaryConflictFamily === 'CF11' ||
    alignment.alignmentVerdict === 'different_methodology'
  ) {
    return {
      relationshipClass: 'CR07',
      resolutionDifficulty: 'methodological_split',
      persistence: 'preserves_both_sides',
      reason: 'Divergence stems from distinct frameworks, boundaries, or unresolved threshold/Cheshta/Kala conventions (CR07).',
    };
  }

  // 5. Rule-qualified modification => CR05
  if (primaryConflictFamily === 'CF08' && candidate.hasQualifiedModification) {
    return {
      relationshipClass: 'CR05',
      resolutionDifficulty: 'rule_qualified',
      persistence: 'compensated_constraint_retained',
      reason: 'Qualified classical modification or compensation alters operational outcome while retaining residual state (CR05).',
    };
  }

  // 6. Conditional domain/scope opposition => CR04
  if (candidate.isConditionalOpposition) {
    return {
      relationshipClass: 'CR04',
      resolutionDifficulty: 'rule_qualified',
      persistence: 'preserves_both_sides',
      reason: 'Opposite functional duties or conditional scopes apply under distinct life domains or conditions (CR04).',
    };
  }

  // 7. Aligned competing forces (or Yoga vs Dosha / Ishta vs Kashta) => CR06
  if (
    alignment.alignmentVerdict === 'aligned_competing' ||
    primaryConflictFamily === 'CF07' ||
    candidate.competingMathInput
  ) {
    return {
      relationshipClass: 'CR06',
      resolutionDifficulty: 'unresolved_no_approved_rule',
      persistence: 'preserves_both_sides',
      reason: 'Supporting and constraining influences operate concurrently on a shared target without cancelling (CR06).',
    };
  }

  // 8. Complementary structural roles => CR03
  if (candidate.isComplementaryStructure || primaryConflictFamily === 'CF09') {
    return {
      relationshipClass: 'CR03',
      resolutionDifficulty: 'dimensional_non_conflict',
      persistence: 'preserves_both_sides',
      reason: 'Distinct structural pathways (e.g., D1 vs D9 dispositor or configuration integrity facets) complement one another (CR03).',
    };
  }

  // 9. Different properties / dimensional contrast => CR02 vs compatible coexistence => CR01
  if (
    alignment.alignmentVerdict === 'different_dimension' ||
    alignment.alignmentVerdict === 'incompatible_units' ||
    primaryConflictFamily === 'CF01' ||
    primaryConflictFamily === 'CF02'
  ) {
    return {
      relationshipClass: 'CR02',
      resolutionDifficulty: 'dimensional_non_conflict',
      persistence: 'preserves_both_sides',
      reason: 'Different analytical dimensions or non-interchangeable metrics contrast cleanly without opposing truth claims (CR02).',
    };
  }

  // Cross-frame / cross-scope coexistence (e.g. CF05 D1 vs D9, CF03, CF04, CF06, CF12)
  if (alignment.alignmentVerdict === 'different_frame' && primaryConflictFamily === 'CF05') {
    return {
      relationshipClass: 'CR01',
      resolutionDifficulty: 'dimensional_non_conflict',
      persistence: 'preserves_both_sides',
      reason: 'Distinct chart frames (e.g., D1 vs D9) can both hold simultaneously without cancelling one another (CR01).',
    };
  }

  return {
    relationshipClass: 'CR02',
    resolutionDifficulty: 'dimensional_non_conflict',
    persistence: 'preserves_both_sides',
    reason: 'Distinct properties or structural roles contrast within their respective analytical scopes (CR02).',
  };
}

// ============================================================================
// 3. Main Phase 6 Entrypoint: Detection, Alignment, Classification & Math
// ============================================================================

export function detectAndClassifyK07Conflicts(
  k01: AnalyticalEvidenceRepository,
  k02: AnalyticalKernelK02StateResult,
  k03: AnalyticalKernelK03AuthorityResult,
  k04: K04RelationalIntelligenceResult,
  k05: AnalyticalKernelK05InteractionResult,
  k06: AnalyticalKernelK06StructuralResult,
  options?: EvaluateK07DetectionOptions
): K07DetectionAndClassificationResult {
  getVerificationRecord('K07_CLASSIFICATION_CR01_CR09');
  getVerificationRecord('safe_competing_ratio');

  const detected = detectK07ConflictCandidates(k01, k02, k03, k04, k05, k06, options);

  // Deterministic ordering by (primaryConflictFamily, propositionRef, candidateKey)
  const sortedCandidates = [...detected.candidates].sort((a, b) => {
    const f = a.primaryConflictFamily.localeCompare(b.primaryConflictFamily);
    if (f !== 0) return f;
    const p = a.propositionRef.localeCompare(b.propositionRef);
    if (p !== 0) return p;
    return a.candidateKey.localeCompare(b.candidateKey);
  });

  // First pass: assign deterministic conflictIds & build rootKey lookup for root/dependent linking
  const conflictIdByCandidateKey = new Map<string, string>();
  const conflictIdByRootKey = new Map<string, string>();

  for (const c of sortedCandidates) {
    const natural = `${k01.sourceChart.inputFingerprint}|${c.primaryConflictFamily}|${c.propositionRef}|${c.candidateKey}`;
    const conflictId = `cir_${fastIdHex(natural).slice(0, 24)}`;
    conflictIdByCandidateKey.set(c.candidateKey, conflictId);
    if (c.rootGroupKey && !conflictIdByRootKey.has(c.rootGroupKey)) {
      conflictIdByRootKey.set(c.rootGroupKey, conflictId);
    }
  }

  // Collect root -> dependent links cleanly with 4-gate enforcement & cycle amplification blocking
  const dependentIdsByRootId = new Map<string, string[]>();
  const rootIdByDependentId = new Map<string, string[]>();
  const conflictDependencyLinks: K07ConflictDependencyLink[] = [];
  let blockedDependencyPropagationsCount = 0;
  let cyclesDetectedAndBlockedCount = 0;

  const wouldCreateDirectedCycle = (parentId: string, childId: string): boolean => {
    if (parentId === childId) return true;
    // If parentId is already reachable from childId via existing parent -> child edges, adding parentId -> childId closes a directed cycle.
    const visited = new Set<string>();
    const queue: string[] = [childId];
    while (queue.length > 0) {
      const current = queue.shift()!;
      if (current === parentId) return true;
      if (visited.has(current)) continue;
      visited.add(current);
      for (const next of dependentIdsByRootId.get(current) ?? []) {
        if (!visited.has(next)) queue.push(next);
      }
    }
    return false;
  };

  for (const c of sortedCandidates) {
    const childId = conflictIdByCandidateKey.get(c.candidateKey)!;
    if (c.dependsOnRootKey) {
      const parentId = conflictIdByRootKey.get(c.dependsOnRootKey);
      if (parentId && parentId !== childId) {
        const gates = c.propagationGates;
        const passesConnectivity = gates?.hasValidK04Connectivity !== false;
        const passesApplicability = gates?.targetApplicable !== false;
        const passesTransmission = gates?.qualifiedK05Transmission !== false;
        const passesLineage = gates?.retainsLineage !== false;
        if (!passesConnectivity || !passesApplicability || !passesTransmission || !passesLineage) {
          blockedDependencyPropagationsCount += 1;
          continue;
        }
        if (wouldCreateDirectedCycle(parentId, childId)) {
          cyclesDetectedAndBlockedCount += 1;
          continue;
        }

        const depList = dependentIdsByRootId.get(parentId) ?? [];
        if (!depList.includes(childId)) depList.push(childId);
        dependentIdsByRootId.set(parentId, depList);

        const rootList = rootIdByDependentId.get(childId) ?? [];
        if (!rootList.includes(parentId)) rootList.push(parentId);
        rootIdByDependentId.set(childId, rootList);

        conflictDependencyLinks.push({
          linkId: `cdg_${fastIdHex(`${parentId}->${childId}`).slice(0, 20)}`,
          rootConflictId: parentId,
          dependentConflictId: childId,
          propagationMechanism: c.propagationMechanism ?? 'structural_or_dependency_propagation',
          sharedSubjectOrOrigin: c.dependsOnRootKey,
          validK04RelationshipRequired: true,
          evidenceDeduplicationApplied: true,
          note: 'Root origin evidence counts once across shared-origin downstream conflicts (K07 §27–§29 / Law 11); 4 CDG gates verified and cycles blocked.',
        });
      }
    }
  }

  const cirRecords: ConflictIntelligenceRecord[] = [];
  const competingMathProfiles: K07CompetingMathProfile[] = [];

  for (const c of sortedCandidates) {
    const conflictId = conflictIdByCandidateKey.get(c.candidateKey)!;
    const classification = classifyK07Relationship(c);
    const relSpec = K07_RELATIONSHIP_CLASS_CATALOG[classification.relationshipClass];

    const suppIds = Array.from(new Set(c.supportingEvidenceIds)).sort();
    const consIds = Array.from(new Set(c.constrainingEvidenceIds)).sort();
    const allEvIds = Array.from(new Set([...suppIds, ...consIds])).sort();

    // Build deduplicated independence groups from K01 overlap graph + root origin
    const indGroupSet = new Set<string>();
    for (const id of allEvIds) {
      const ovs = detected.rawOverlapGroupByEvidenceId.get(id);
      if (ovs && ovs.length > 0) {
        for (const g of ovs) indGroupSet.add(g);
      } else {
        indGroupSet.add(`ind_${id}`);
      }
    }
    const rootIds = rootIdByDependentId.get(conflictId) ?? [];
    for (const rid of rootIds) {
      indGroupSet.add(`shared_origin_${rid}`);
    }
    const independenceGroups = Array.from(indGroupSet).sort();

    const unc = evaluateSelectiveUncertainty(allEvIds, k01);
    const propagatedTrust =
      c.alignment.nonAstrologicallyReconcilable
        ? 'blocked'
        : c.detectionStatus === 'provisional' || unc.trustCeiling === 'provisional'
        ? 'provisional'
        : unc.trustCeiling;

    let competingMathProfile: K07CompetingMathProfile | null = null;
    if (c.competingMathInput) {
      competingMathProfile = evaluateCompetingInfluenceMath({
        profileId: `cmath_${conflictId}`,
        label: `${c.propositionRef} (${c.subjects.join(', ')})`,
        ...c.competingMathInput,
      });
      competingMathProfiles.push(competingMathProfile);
    }

    const primarySubject = c.subjects[0] ?? '';
    const cleanSubj = primarySubject.replace(/^planet:|^ascendant:/, '');
    const p05 = k03.planetaryAuthorityEnrichment[cleanSubj as keyof typeof k03.planetaryAuthorityEnrichment];
    const domProf = k06.natalStructuralSignature.dominanceProfile.find((d) => d.subject === cleanSubj);
    const critRecs = k06.natalStructuralSignature.criticalityProfile.filter(
      (cr) => cr.criticalTargetEntityId === primarySubject || cr.subjectEntityId === primarySubject
    );

    const structuralSignificance: K07IntensityVsSignificanceProfile['structuralSignificance'] =
      domProf && domProf.activeDominanceAxesCount >= 4
        ? 'core_hub'
        : domProf?.axes.foundational?.qualitativeTier === 'high'
        ? 'foundational'
        : c.primaryConflictFamily === 'CF10'
        ? 'domain_wide'
        : c.subjects.length > 0
        ? 'localized'
        : 'unassessed';

    const dependencyCriticality: K07IntensityVsSignificanceProfile['dependencyCriticality'] =
      c.primaryConflictFamily === 'CF09'
        ? 'cyclic_core'
        : critRecs.some((x) => x.dependencyClass === 'unique' || x.isMandatoryDominator)
        ? 'mandatory_or_unique'
        : rootIds.length > 0
        ? 'shared_upstream'
        : critRecs.length > 0
        ? 'replaceable_or_low'
        : 'none';

    const intensityVsSignificance: K07IntensityVsSignificanceProfile = {
      numericalIntensity: competingMathProfile && competingMathProfile.valid
        ? {
            computable: true,
            combinedIntensity: competingMathProfile.combinedIntensity,
            coexistenceIntensity: competingMathProfile.coexistenceIntensity,
            unit: competingMathProfile.unitS,
            note: 'Compatible units verified via safe_competing_ratio.',
          }
        : {
            computable: false,
            combinedIntensity: null,
            coexistenceIntensity: null,
            unit: null,
            note: 'Categorical or multi-unit conflict; numerical addition across incompatible units strictly blocked.',
          },
      propositionRelevance:
        c.primaryConflictFamily === 'CF04' || c.primaryConflictFamily === 'CF11' || c.primaryConflictFamily === 'CF13'
          ? 'direct_core'
          : c.origin === 'propagated' || c.origin === 'relational'
          ? 'indirect_dependency'
          : 'contextual_supporting',
      dependencyCriticality,
      structuralSignificance,
      contextualAuthority: p05?.overallHighestClassification ?? 'scoped_categorical',
      resolutionDifficulty: classification.resolutionDifficulty,
      persistence: classification.persistence,
      sensitivity: {
        status: c.robustnessStatus,
        classes: c.sensitivityClasses,
        boundaryOrConventionSensitive: c.sandhiOrBoundaryRisk || c.conventionSensitive,
      },
      methodologicalReliability:
        c.issueRegisterRefs.length > 0
          ? 'contested_or_uncalibrated_issue_register'
          : propagatedTrust === 'provisional'
          ? 'provisional_with_caveats'
          : 'classical_standard_internal',
      independence: {
        independenceGroupCount: independenceGroups.length,
        hasDeduplicatedSharedOrigin:
          independenceGroups.some((g) => g.startsWith('ovgrp_') || g.startsWith('shared_origin_')),
        independenceStatus:
          independenceGroups.some((g) => g.startsWith('ovgrp_'))
            ? 'overlap_deduplicated'
            : rootIds.length > 0
            ? 'shared_root_conflict_linked'
            : 'distinct',
      },
      conflictSeverityIndexComputed: false,
    };

    const envelope: Package05RecordEnvelope = {
      schemaVersion: PACKAGE05_CONTRACT_VERSION,
      recordId: buildPackage05RecordId('K07', K07_RULE_VERSION, conflictId),
      capability: 'K07',
      ruleId: K07_RULE_VERSION,
      evidenceIds: allEvIds,
      relationshipIds: c.interactionRefs,
      authorityRecordIds: c.contextualAuthorityIds,
      parentFindingIds: [...c.structuralFindingRefs, ...rootIds],
      chartVersion: k01.sourceChart.contractVersion,
      independenceGroups,
      dependencyLineage: rootIds.map((r) => `root:${r}`),
      sensitivity: {
        birthTimeSensitive: c.birthTimeSensitive,
        sandhiOrBoundaryRisk: c.sandhiOrBoundaryRisk,
        conventionSensitive: c.conventionSensitive,
        reasons: c.sensitivityReasons,
      } satisfies Package05SensitivityMetadata,
      verification: {
        computational: c.alignment.nonAstrologicallyReconcilable ? 'incompatible' : 'verified_internal',
        methodological: c.issueRegisterRefs.length > 0 ? 'contested_or_uncalibrated' : 'classical_standard',
        empirical: 'not_validated',
      } satisfies Package05VerificationMetadata,
      executionStatus: (c.alignment.nonAstrologicallyReconcilable
        ? 'blocked_incompatible_methodology'
        : c.detectionStatus === 'indeterminate'
        ? 'qualification_indeterminate'
        : 'applicable_categorical_only') satisfies AnalyticalExecutionStatus,
      limitations: Array.from(
        new Set([
          ...c.unresolvedConditions,
          ...unc.inheritedLimitations,
          'Phase 6 CIR: reconciliation deferred to Phase 7 (reconciliationRefs empty).',
        ])
      ),
      empiricalStatus: 'not_validated',
    };

    const cir: ConflictIntelligenceRecord = {
      schemaVersion: K07_CIR_SCHEMA_VERSION,
      conflictId,
      chartVersion: k01.sourceChart.contractVersion,
      conflictFamilies: c.conflictFamilies,
      primaryConflictFamily: c.primaryConflictFamily,
      relationshipClass: classification.relationshipClass,
      relationshipClassLabel: relSpec.label,
      classificationSummary: relSpec.summaryBucket,
      origin: c.origin,
      subjects: c.subjects,
      propositionRef: c.propositionRef,
      analyticalScope: c.analyticalScope,
      supportingEvidenceIds: suppIds,
      constrainingEvidenceIds: consIds,
      deduplicatedEvidenceCount: independenceGroups.length,
      methodologicalRefs: c.methodologicalRefs,
      chartFrameRefs: c.chartFrameRefs,
      temporalScopeRefs: c.temporalScopeRefs,
      alignmentAssessment: c.alignment,
      contextualAuthorityIds: c.contextualAuthorityIds,
      originalStateRefs: c.originalStateRefs,
      interactionRefs: c.interactionRefs,
      structuralFindingRefs: c.structuralFindingRefs,
      rootConflictIds: rootIds,
      dependentConflictIds: dependentIdsByRootId.get(conflictId) ?? [],
      independenceGroups,
      reconciliationRefs: [], // Strictly empty until Phase 7
      residualFindings: c.residualFindings,
      detectionStatus: c.detectionStatus,
      reconciliationStatus: c.alignment.nonAstrologicallyReconcilable
        ? 'unresolved'
        : 'pending_phase7_reconciliation',
      robustnessStatus: c.robustnessStatus,
      nonAstrologicallyReconcilable: c.alignment.nonAstrologicallyReconcilable,
      issueRegisterRefs: c.issueRegisterRefs,
      intensityVsSignificance,
      competingMathProfile,
      applicableMeasurements: [
        ...(competingMathProfile && competingMathProfile.valid
          ? [
              {
                metric: 'net_orientation',
                value: competingMathProfile.netOrientation,
                unit: competingMathProfile.unitS,
                modelRef: competingMathProfile.modelRef,
              },
              {
                metric: 'combined_intensity',
                value: competingMathProfile.combinedIntensity,
                unit: competingMathProfile.unitS,
                modelRef: competingMathProfile.modelRef,
              },
              {
                metric: 'coexistence_intensity',
                value: competingMathProfile.coexistenceIntensity,
                unit: competingMathProfile.unitS,
                modelRef: competingMathProfile.modelRef,
              },
            ]
          : []),
        ...(c.extraMeasurements ?? []),
      ],
      sensitivity: {
        birthTimeSensitive: c.birthTimeSensitive,
        sandhiOrBoundaryRisk: c.sandhiOrBoundaryRisk,
        conventionSensitive: c.conventionSensitive,
        reasons: c.sensitivityReasons,
        classes: c.sensitivityClasses,
      },
      unresolvedConditions: c.unresolvedConditions,
      verification: {
        computational: c.alignment.nonAstrologicallyReconcilable ? 'incompatible' : 'verified_internal',
        methodological: c.issueRegisterRefs.length > 0 ? 'contested_or_uncalibrated' : 'classical_standard',
        empirical: 'not_validated',
        propagatedTrust,
      },
      ruleVersion: K07_RULE_VERSION,
      modificationMechanismHint: c.modificationMechanismHint ?? null,
      prerequisiteHint: c.prerequisiteHint ?? null,
      structuredRationale: {
        mechanismSummary: c.mechanismSummary,
        sideASummary: c.sideA.label,
        sideBSummary: c.sideB.label,
        independenceNote: `Deduplicated across ${independenceGroups.length} independent evidence group(s); ${classification.reason}`,
        nonCollapseNote: c.nonCollapseNote,
      },
      envelope,
      empiricalStatus: 'not_validated',
    };

    cirRecords.push(cir);
  }

  // Evaluate standalone synthetic competing math probes (if provided)
  for (const probe of options?.syntheticCompetingMathProbes ?? []) {
    competingMathProfiles.push(evaluateCompetingInfluenceMath(probe));
  }

  // Index by CF01–CF14 and CR01–CR09
  const cirsByFamily = {} as Record<K07ConflictFamilyId, string[]>;
  for (const f of K07_CONFLICT_FAMILY_IDS) cirsByFamily[f] = [];
  const cirsByRelationshipClass = {} as Record<K07RelationshipClassId, string[]>;
  for (const cr of K07_RELATIONSHIP_CLASS_IDS) cirsByRelationshipClass[cr] = [];

  for (const cir of cirRecords) {
    for (const f of cir.conflictFamilies) {
      if (!cirsByFamily[f].includes(cir.conflictId)) {
        cirsByFamily[f].push(cir.conflictId);
      }
    }
    cirsByRelationshipClass[cir.relationshipClass].push(cir.conflictId);
  }

  const unreconcilableComputationalDiscrepancies = cirRecords.filter(
    (c) => c.nonAstrologicallyReconcilable
  );

  // Build Issue Register Findings Summary
  const issueMap = new Map<string, ConflictIntelligenceRecord[]>();
  for (const cir of cirRecords) {
    for (const ir of cir.issueRegisterRefs) {
      const list = issueMap.get(ir) ?? [];
      list.push(cir);
      issueMap.set(ir, list);
    }
  }
  const ISSUE_TITLES: Record<string, string> = {
    'ISSUE_#1': 'AstroWay Bhava Midpoint & Kendradi Bala Discrepancy',
    'ISSUE_#2': 'PyJHora Suspected Dig Bala Angular Wrapping Defect Boundary',
    'ISSUE_#3': 'Luminary Cheshta Bala Conventions (Sun & Moon)',
    'ISSUE_#4': 'Kala Bala Conventions & Subcomponent Rollup',
    'ISSUE_#5': 'Sun Minimum Strength Requirement (5.0 vs 6.5 Rupas)',
    'ISSUE_#6': 'Bhavabala Dependencies (Shadbala + Bhava Madhya Basis)',
    'ISSUE_#7': 'True Node vs Mean Node Calculation Discrepancy',
    'ISSUE_#8': 'Vimshottari Year-Length Conventions & Timestamp Precision',
  };
  const issueRegisterFindingsSummary: K07IssueRegisterSummaryItem[] = Array.from(issueMap.entries())
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([issueId, recs]) => ({
      issueId,
      title: ISSUE_TITLES[issueId] ?? issueId,
      status: 'open_unresolved_methodological_divergence',
      cirIds: recs.map((r) => r.conflictId),
      relationshipClasses: Array.from(new Set(recs.map((r) => r.relationshipClass))),
      autoResolved: false,
    }));

  const familiesRepresented = K07_CONFLICT_FAMILY_IDS.filter((f) => cirsByFamily[f].length > 0).length;
  const relationshipClassesRepresented = K07_RELATIONSHIP_CLASS_IDS.filter(
    (cr) => cirsByRelationshipClass[cr].length > 0
  ).length;

  return {
    engineVersion: K07_ENGINE_VERSION,
    cirSchemaVersion: K07_CIR_SCHEMA_VERSION,
    sourceInputFingerprint: k01.sourceChart.inputFingerprint,
    chartIdHash: k04.nig.chartIdHash,
    generatedAtUtc: k01.generatedAtUtc,
    specGateNotice: {
      authoritativeSpecFile: 'CosmicCouncil_K07_Conflict_Intelligence_v1.0_8e4a84a1.md',
      missingSpecFile: 'CosmicCouncil_K07_Conflict_Intelligence_v1.0.docx',
      policyApplied: 'aligned_with_authoritative_k07_v1_0_phase6_detection_alignment_math_only',
    },
    cirRecords,
    cirsByFamily,
    cirsByRelationshipClass,
    alignmentAssessments: detected.alignmentAssessments,
    competingMathProfiles,
    conflictDependencyLinks,
    unreconcilableComputationalDiscrepancies,
    issueRegisterFindingsSummary,
    countsSummary: {
      totalCirs: cirRecords.length,
      familiesRepresented,
      relationshipClassesRepresented,
      unreconcilableComputationalCount: unreconcilableComputationalDiscrepancies.length,
      dependencyLinksCount: conflictDependencyLinks.length,
      blockedDependencyPropagationsCount,
      cyclesDetectedAndBlockedCount,
      competingMathProfilesCount: competingMathProfiles.length,
      issueRegisterCirsCount: cirRecords.filter((c) => c.issueRegisterRefs.length > 0).length,
    },
    epistemicGuarantees: {
      mutatedK01Repository: false,
      mutatedK02State: false,
      mutatedK03Authority: false,
      mutatedK04Relational: false,
      mutatedK05Interaction: false,
      mutatedK06Structural: false,
      phase6OnlyReconciliationDeferredToPhase7: true,
      reconciliationRefsAllEmpty: true,
      conflictSeverityIndexComputed: false,
      incompatibleUnitSummationBlocked: true,
      directContradictionRequiresAlignedProposition: true,
      empiricalStatus: 'not_validated',
    },
    empiricalStatus: 'not_validated',
  };
}
