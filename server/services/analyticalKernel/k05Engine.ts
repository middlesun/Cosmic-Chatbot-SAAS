/**
 * CosmicCouncil Proprietary Analytical Intelligence Kernel — K05 Top-Level Interaction Engine
 *
 * Pure TypeScript / Web-standard implementation (zero Node built-ins; Cloudflare Workers safe).
 * Zero LLM calls, zero live API calls, zero DB writes, zero input mutation.
 *
 * Composes:
 *  - I01 Three-Valued Qualification (`k05QualificationEngine.ts`)
 *  - §15, §16, §19 Non-Destructive State Transitions, PML & Interaction Ordering (`k05OrderingAndLedger.ts`)
 *  - I02–I14 Mechanisms, §17 Degree Sensitivity & §18 Subject Profiles (`k05MechanismsEngine.ts`)
 *  - §20 Configuration Integrity & §21 Tarjan SCC Cycle Safeguards (`k05ConfigurationAndCycleEngine.ts`)
 *  - §22 Full Output Collections + Compact Focused Consumption View
 */

import { sha256Hex } from './lineage';
import {
  K05_ENGINE_VERSION,
  K05_PML_SCHEMA_VERSION,
  K05_TARGET_FAMILY_MAP,
  type AnalyticalKernelK05InteractionResult,
  type EvaluateK05InteractionOptions,
  type InteractionCandidateOperation,
  type K05FocusedConsumptionView,
  type K05PlanetaryHealthProfile,
  type K05UnresolvedRequirementRecord,
} from './k05Types';
import { evaluateK05Qualification } from './k05QualificationEngine';
import {
  buildCandidateInteractionOperations,
  buildOriginalAnalyticalStates,
  executeOrderedPmlTransitions,
  planAndAuditInteractionOrder,
} from './k05OrderingAndLedger';
import { evaluateK05Mechanisms } from './k05MechanismsEngine';
import { evaluateK05ConfigurationsAndCycles } from './k05ConfigurationAndCycleEngine';
import { getR01RegistrySnapshot } from './r01QualificationRegistry';
import { getR03RegistrySnapshot } from './r03InteractionRegistry';
import { getR08RegistrySnapshot } from './r08VerificationRegistry';
import { exportR07MathModelRegistrySnapshot } from './ruleRegistry';
import type { AnalyticalKernelK03AuthorityResult } from './k03Types';
import type { K04RelationalIntelligenceResult } from './k03k04Pipeline';
import type {
  AnalyticalEvidenceRepository,
  AnalyticalKernelK02StateResult,
} from './types';

function deterministicShuffle<T>(items: T[], seed: number): T[] {
  const arr = [...items];
  let s = Math.abs(Math.floor(seed)) + 1;
  for (let i = arr.length - 1; i > 0; i -= 1) {
    s = (s * 1664525 + 1013904223) % 4294967296;
    const j = s % (i + 1);
    const tmp = arr[i];
    arr[i] = arr[j];
    arr[j] = tmp;
  }
  return arr;
}

export function evaluateK05InteractionIntelligence(
  k01Repo: AnalyticalEvidenceRepository,
  k02State: AnalyticalKernelK02StateResult,
  k03Authority: AnalyticalKernelK03AuthorityResult,
  k04Relational: K04RelationalIntelligenceResult,
  options: EvaluateK05InteractionOptions = {}
): AnalyticalKernelK05InteractionResult {
  const strictNonProvisional = options.strictNonProvisional === true;

  // 1. I01 Three-Valued Qualification Gate
  const qualificationRecords = evaluateK05Qualification({
    k01Repo,
    k02State,
    k03Authority,
    k04Relational,
    strictNonProvisional,
    customQualificationProbes: options.customQualificationProbes,
  });

  // 2. Immutable Baseline States (ORIGINAL)
  const baselineStates = buildOriginalAnalyticalStates({
    k01Repo,
    k02State,
    k03Authority,
    k04Relational,
  });

  // 3. Phase 2 Base Candidate Operations
  const baseCandidates = buildCandidateInteractionOperations({
    k01Repo,
    k02State,
    k03Authority,
    k04Relational,
    qualificationReport: qualificationRecords,
    customCandidateOperations: [],
    shuffleInputOrderSeed: null,
  });

  // 4. Phase 3 Mechanisms Engine (I02–I14, §17 Degree, §18 Subject Profiles)
  const mechOutput = evaluateK05Mechanisms({
    k01Repo,
    k02State,
    k03Authority,
    k04Relational,
    qualificationReport: qualificationRecords,
    strictNonProvisional,
    syntheticDegreeProbeOrbsDeg: options.syntheticDegreeProbeOrbsDeg,
    syntheticCompetitionProbes: options.syntheticCompetitionProbes,
  });

  // 5. Phase 3 Configuration Integrity (§20) & Tarjan SCC Cycle Safeguards (§21)
  const cfgCycleOutput = evaluateK05ConfigurationsAndCycles({
    k01Repo,
    k02State,
    k03Authority,
    k04Relational,
    qualificationReport: qualificationRecords,
  });

  // 6. Merge Phase 2 + Phase 3 + Custom Candidates & Run Unified §19 Ordering + §15/§16 PML Execution
  const customOps = (options.customCandidateOperations ?? []).map((custom) => ({
    ...custom,
    sourceEvidenceIds: [...custom.sourceEvidenceIds],
    qualifyingEvidenceIds: [...custom.qualifyingEvidenceIds],
    mutuallyExclusiveWith: [...custom.mutuallyExclusiveWith],
    precedenceOver: [...custom.precedenceOver],
    independentSupportOrCompensation: [...custom.independentSupportOrCompensation],
    unresolvedPrerequisites: [...custom.unresolvedPrerequisites],
  }));

  let mergedCandidates: InteractionCandidateOperation[] = [
    ...baseCandidates,
    ...mechOutput.candidateOperations,
    ...cfgCycleOutput.candidateOperations,
    ...customOps,
  ];
  if (
    typeof options.shuffleInputOrderSeed === 'number' &&
    Number.isFinite(options.shuffleInputOrderSeed)
  ) {
    mergedCandidates = deterministicShuffle(mergedCandidates, options.shuffleInputOrderSeed);
  }

  const orderingAudit = planAndAuditInteractionOrder(mergedCandidates, baselineStates);
  const { pmlBundle, transitionMap } = executeOrderedPmlTransitions({
    k01Repo,
    k03Authority,
    baselineStates,
    qualificationReport: qualificationRecords,
    orderingPlan: orderingAudit,
  });

  // 7. Collect Unresolved / Uncalibrated / Deferred Requirements Audit
  const unresolvedRequirements: K05UnresolvedRequirementRecord[] = [];
  const pushUnresolved = (item: Omit<K05UnresolvedRequirementRecord, 'requirementId'>) => {
    const requirementId = `unr_${sha256Hex(
      `${item.category}|${item.ruleId}|${item.entityId}|${item.status}`
    ).slice(0, 16)}`;
    unresolvedRequirements.push({ requirementId, ...item });
  };

  for (const q of qualificationRecords.evaluations) {
    if (q.combinedResult === 'indeterminate') {
      pushUnresolved({
        category: 'missing_input_data',
        ruleId: q.ruleId,
        entityId: q.targetEntity.id,
        status: 'qualification_indeterminate',
        reason: `I01 qualification indeterminate: missing [${q.unresolvedPrerequisites.join(', ') || 'input'}].`,
      });
    }
  }

  for (const cyc of cfgCycleOutput.dependencyTransmissionRecords.cyclicDispositorSafeguards) {
    pushUnresolved({
      category: 'cyclic_dispositor_transmission',
      ruleId: cyc.ruleId,
      entityId: cyc.sccId,
      status: 'unresolved',
      reason: cyc.reason,
    });
  }

  if (mechOutput.degreeSensitivityRecords.pairInteractions.length > 0) {
    pushUnresolved({
      category: 'missing_docx_calibration',
      ruleId: 'R03_DEG_ORB_SENSITIVITY',
      entityId: 'chart:global',
      status: 'applicable_numerically_uncalibrated',
      reason:
        'Canonical K05 .docx companion specification absent: exact degree orb attenuation curves remain uncalibrated (synthetic curves isolated).',
    });
  }

  for (const att of mechOutput.attenuationRecords) {
    if (att.attenuationKind === 'solar_combustion_asta') {
      pushUnresolved({
        category: 'missing_docx_calibration',
        ruleId: att.ruleId,
        entityId: att.targetEntity.id,
        status: 'applicable_categorical_only',
        reason: 'Solar combustion attenuation magnitude uncalibrated; categorical condition recorded without arbitrary penalty.',
      });
    }
  }

  for (const act of mechOutput.conditionalActivationRecords) {
    pushUnresolved({
      category: 'temporal_quarantine',
      ruleId: act.ruleId,
      entityId: act.targetEntity.id,
      status: 'deferred_to_subsequent_capability',
      reason: 'Configuration conditional activation timing deferred to K08 (Deliverability) and K09 (Temporal Intelligence).',
    });
  }

  for (const prof of mechOutput.targetProfiles.list) {
    if (prof.trustCeiling === 'provisional') {
      pushUnresolved({
        category: 'provisional_methodology_gate',
        ruleId: prof.ruleId,
        entityId: prof.entityId,
        status: 'applicable_categorical_only',
        reason: `Provisional methodological ceiling retained (${prof.provisionalFlags.join(', ')}).`,
      });
    }
  }

  unresolvedRequirements.sort((a, b) => a.requirementId.localeCompare(b.requirementId));

  // 8. Build Compact Focused Consumption View (§22)
  const cycleMemberSet = new Set(
    cfgCycleOutput.dependencyTransmissionRecords.cyclicDispositorSafeguards.flatMap((c) => c.members)
  );
  const compByEntity = new Map(
    mechOutput.competitionProfiles.map((c) => [c.targetEntity.id, c])
  );

  const focusedConsumption: K05FocusedConsumptionView = {
    engineVersion: K05_ENGINE_VERSION,
    sourceInputFingerprint: k01Repo.sourceChart.inputFingerprint,
    strictNonProvisional,
    countsSummary: {
      targetProfiles: mechOutput.targetProfiles.list.length,
      pmlEntries: pmlBundle.entries.length,
      i01True: qualificationRecords.countsByResult.true,
      i01False: qualificationRecords.countsByResult.false,
      i01Indeterminate: qualificationRecords.countsByResult.indeterminate,
      degreePairRecords: mechOutput.degreeSensitivityRecords.pairInteractions.length,
      boundaryRiskCount: mechOutput.degreeSensitivityRecords.boundaryRisks.length,
      independentContributionChecks: mechOutput.independentContributionRecords.length,
      reinforcements: mechOutput.reinforcementRecords.length,
      attenuations: mechOutput.attenuationRecords.length,
      cancellationsVsCompensations: mechOutput.cancellationVsCompensationRecords.length,
      neechaBhangaAudits: mechOutput.neechaBhangaAudit.length,
      configurationsEvaluated: cfgCycleOutput.configurationIntegrityRecords.length,
      cyclicSafeguardsApplied:
        cfgCycleOutput.dependencyTransmissionRecords.cyclicDispositorSafeguards.length,
      emergentStructuresForK06: cfgCycleOutput.emergentConfigurations.length,
      unresolvedRequirements: unresolvedRequirements.length,
    },
    subjectHighlights: mechOutput.targetProfiles.list.map((p) => {
      const comp = compByEntity.get(p.entityId);
      return {
        entityId: p.entityId,
        subjectClass: p.subjectClass,
        shadbalaApplicable: p.shadbalaApplicable,
        supportingChannelCount: comp?.supportingChannels.length ?? 0,
        constrainingChannelCount: comp?.constrainingChannels.length ?? 0,
        inCycleScc: cycleMemberSet.has(p.entityId),
        trustCeiling: p.trustCeiling,
      };
    }),
    tightConjunctions: mechOutput.degreeSensitivityRecords.pairInteractions
      .filter((p) => p.proximityBand === 'tight_exact_conjunction' || p.proximityBand === 'close_conjunction')
      .slice(0, 12)
      .map((p) => ({
        pairId: p.pairId,
        entities: [p.entityA.id, p.entityB.id],
        arcDeg: p.shortestCircularArcDeg,
      })),
    activeCycleSafeguards:
      cfgCycleOutput.dependencyTransmissionRecords.cyclicDispositorSafeguards.map((c) => ({
        sccId: c.sccId,
        members: c.members,
        cycleSafeguardApplied: true,
      })),
    qualifyingConfigurations: cfgCycleOutput.configurationIntegrityRecords
      .filter((c) => c.qualification.result === true)
      .slice(0, 20)
      .map((c) => ({
        id: c.configurationEntityId,
        name: c.name,
        integrityStatus: c.integrity.status,
      })),
    empiricalStatus: 'not_validated',
  };

  // 8b. §20 Five-Axis Planetary Health Profiles (excludes structural_authority, domain_specific_influence, temporal_relevance; compositePhiComputed: false)
  const planetaryHealthProfiles: K05PlanetaryHealthProfile[] = (
    ['Sun', 'Moon', 'Mars', 'Mercury', 'Jupiter', 'Venus', 'Saturn'] as const
  )
    .map((subj): K05PlanetaryHealthProfile | null => {
      const entityId = `planet:${subj}`;
      const trans = transitionMap.byEntityId[entityId];
      if (!trans) return null;
      return {
        profileId: `phi5_${subj.toLowerCase()}`,
        entityId,
        subject: subj,
        intrinsicCapacity: trans.resultingState.planetary_capacity,
        positionalIntegrity: trans.resultingState.positional_integrity,
        operatingCondition: trans.resultingState.operating_condition,
        dependencyCondition: trans.resultingState.dependency_condition,
        divisionalCondition: trans.resultingState.divisional_condition,
        excludesStructuralAuthority: true,
        excludesDomainSpecificInfluence: true,
        excludesTemporalActivation: true,
        compositePhiComputed: false,
        empiricalStatus: 'not_validated',
      };
    })
    .filter((item): item is K05PlanetaryHealthProfile => item !== null);

  // 9. Registry Snapshot
  const r01Snap = getR01RegistrySnapshot();
  const r03Snap = getR03RegistrySnapshot();
  const r07Snap = exportR07MathModelRegistrySnapshot();
  const r08Snap = getR08RegistrySnapshot();

  return {
    engineVersion: K05_ENGINE_VERSION,
    pmlSchemaVersion: K05_PML_SCHEMA_VERSION,
    generatedAtUtc: new Date().toISOString(),
    sourceInputFingerprint: k01Repo.sourceChart.inputFingerprint,
    strictNonProvisional,
    specGateNotice: {
      companionDocxAvailable: true,
      authoritativeSpecAvailable: true,
      authoritativeSpecFile: 'CosmicCouncil_K05_Interaction_Intelligence_v1.0_a2e3163d.md',
      missingSpecFile: 'CosmicCouncil_K05_Interaction_Intelligence_v1.0.docx',
      policyApplied:
        'aligned_with_authoritative_k05_v1_0_spec_uncalibrated_coefficients_kept_categorical',
    },
    targetFamilyMap: K05_TARGET_FAMILY_MAP,
    registrySnapshot: {
      r01RegistryVersion: r01Snap.registryVersion,
      r01TotalRules: r01Snap.totalRules,
      r03RegistryVersion: r03Snap.registryVersion,
      r03TotalRules: r03Snap.totalRules,
      r07RegistryVersion: r07Snap.registryVersion,
      r07TotalModels: r07Snap.totalModels,
      r08RegistryVersion: r08Snap.registryVersion,
      r08TotalRecords: r08Snap.totalRecords,
    },
    targetProfiles: mechOutput.targetProfiles,
    planetaryHealthProfiles,
    pml: pmlBundle,
    stateTransitions: transitionMap,
    qualificationRecords,
    orderingAudit,
    degreeSensitivityRecords: mechOutput.degreeSensitivityRecords,
    independentContributionRecords: mechOutput.independentContributionRecords,
    reinforcementRecords: mechOutput.reinforcementRecords,
    attenuationRecords: mechOutput.attenuationRecords,
    cancellationVsCompensationRecords: mechOutput.cancellationVsCompensationRecords,
    neechaBhangaAudit: mechOutput.neechaBhangaAudit,
    transformationRecords: mechOutput.transformationRecords,
    limitationRecords: mechOutput.limitationRecords,
    conditionalActivationRecords: mechOutput.conditionalActivationRecords,
    dependencyTransmissionRecords: cfgCycleOutput.dependencyTransmissionRecords,
    synergyRecords: mechOutput.synergyRecords,
    saturationRecords: mechOutput.saturationRecords,
    competitionProfiles: mechOutput.competitionProfiles,
    modelSensitivityRecords: mechOutput.modelSensitivityRecords,
    configurationIntegrityRecords: cfgCycleOutput.configurationIntegrityRecords,
    emergentConfigurations: cfgCycleOutput.emergentConfigurations,
    unresolvedRequirements,
    focusedConsumption,
    baselineClonesImmutable: true,
    empiricalStatus: 'not_validated',
  };
}
