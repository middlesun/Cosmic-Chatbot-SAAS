/**
 * CosmicCouncil Proprietary Analytical Intelligence Kernel — K05 Configuration Integrity & Cycle Safeguards (§20–§21, I10, I14)
 *
 * Pure TypeScript / Web-standard implementation (zero Node built-ins; Cloudflare Workers safe).
 * Zero LLM calls, zero live API calls, zero DB writes, zero input mutation.
 *
 * Implements:
 *  - §20 Yoga / Dosha / Configuration Integrity Intelligence:
 *      Strictly keeps Qualification, Participant Condition, Potency, Purity, Integrity,
 *      Applicable Modifications, Dependency Exposure, Structural Significance,
 *      Future Deliverability (deferred_to_k08), and Future Temporal Activation (deferred_to_k09)
 *      independent. Zero YSI/DSI scalars. Constituent cancellation NEVER auto-cancels whole configuration.
 *  - §21 Cyclic Dispositor Dependency Safeguards (I10):
 *      Consumes K04 Tarjan SCCs (`dispositorAnalysis`), terminates cyclic loops at first-order links,
 *      enforces `zeroRecursiveAmplification: true`, `cycleSafeguardApplied: true`, and marks collective
 *      cyclic transmission `'unresolved'` pending calibrated model.
 *  - I14 Emergent Configuration Synthesis exported cleanly for K06 Structural Intelligence.
 */

import { sha256Hex } from './lineage';
import {
  buildPackage05RecordId,
  PACKAGE05_CONTRACT_VERSION,
  type AnalyticalExecutionStatus,
  type Package05RecordEnvelope,
} from './package05Types';
import type {
  I10DependencyTransmissionRecord,
  I14EmergentConfigurationRecord,
  InteractionCandidateOperation,
  K05ConfigurationIntegrityRecord,
  K05ConfigurationParticipantCondition,
  K05CyclicDispositorSafeguardRecord,
  K05QualificationReport,
} from './k05Types';
import { getR03InteractionRule } from './r03InteractionRegistry';
import { evaluateSelectiveUncertainty } from './uncertaintyBridge';
import { evaluateShadbalaDualBasis } from './shadbalaBasisHelper';
import type { AnalyticalKernelK03AuthorityResult } from './k03Types';
import type { K04RelationalIntelligenceResult } from './k03k04Pipeline';
import {
  PLANETARY_STATE_SUBJECTS,
  type AnalyticalEvidenceRepository,
  type AnalyticalKernelK02StateResult,
  type EvidenceEntityRef,
  type PlanetaryStateSubjectName,
  type PropagatedTrustLevel,
} from './types';

function makeEnvelope(params: {
  ruleId: string;
  targetEntityId: string;
  evidenceIds: string[];
  chartVersion: string;
  trustCeiling: PropagatedTrustLevel;
  executionStatus: AnalyticalExecutionStatus;
  limitations: string[];
  extraKey?: string;
}): Package05RecordEnvelope {
  return {
    schemaVersion: PACKAGE05_CONTRACT_VERSION,
    recordId: buildPackage05RecordId('K05', params.ruleId, params.targetEntityId, params.extraKey),
    capability: 'K05',
    ruleId: params.ruleId,
    evidenceIds: Array.from(new Set(params.evidenceIds)).sort((a, b) => a.localeCompare(b)),
    relationshipIds: [],
    authorityRecordIds: [],
    parentFindingIds: [],
    chartVersion: params.chartVersion,
    independenceGroups: [],
    dependencyLineage: [],
    sensitivity: {
      birthTimeSensitive: false,
      sandhiOrBoundaryRisk: false,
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

export interface K05ConfigAndCycleOutput {
  configurationIntegrityRecords: K05ConfigurationIntegrityRecord[];
  dependencyTransmissionRecords: {
    transmissions: I10DependencyTransmissionRecord[];
    cyclicDispositorSafeguards: K05CyclicDispositorSafeguardRecord[];
  };
  emergentConfigurations: I14EmergentConfigurationRecord[];
  candidateOperations: InteractionCandidateOperation[];
}

export function evaluateK05ConfigurationsAndCycles(params: {
  k01Repo: AnalyticalEvidenceRepository;
  k02State: AnalyticalKernelK02StateResult;
  k03Authority: AnalyticalKernelK03AuthorityResult;
  k04Relational: K04RelationalIntelligenceResult;
  qualificationReport: K05QualificationReport;
}): K05ConfigAndCycleOutput {
  const { k01Repo, k02State, k04Relational, qualificationReport } = params;
  const chartVersion = k01Repo.sourceChart.sourceSchemaVersion || 'k01.1.0';

  const cfgRule = getR03InteractionRule('R03_CFG_CONFIGURATION_INTEGRITY');
  const i10Rule = getR03InteractionRule('R03_INT_DEPENDENCY_TRANSMISSION_I10');
  const cycleRule = getR03InteractionRule('R03_CYCLE_DISPOSITOR_SAFEGUARD');
  const i14Rule = getR03InteractionRule('R03_INT_EMERGENCE_I14');

  const candidateOperations: InteractionCandidateOperation[] = [];
  const pushPmlCandidate = (op: Omit<InteractionCandidateOperation, 'candidateKey'>) => {
    const candidateKey = `cand_${sha256Hex(
      `${op.ruleId}|${op.mechanism}|${op.sourceEntity.id}|${op.targetEntity.id}|${op.targetProperty}|${op.categoricalOutcome}`
    ).slice(0, 16)}`;
    candidateOperations.push({ candidateKey, ...op });
  };

  // ============================================================================
  // 1. §21 Cyclic Dispositor Dependency Safeguards & I10 Transmission
  // ============================================================================
  const cyclicDispositorSafeguards: K05CyclicDispositorSafeguardRecord[] = [];
  const transmissions: I10DependencyTransmissionRecord[] = [];

  const d1Frame = k04Relational.dispositorAnalysis.frames['vedic_lahiri'];
  const sccByEntityId = new Map<string, { sccId: string; isCycle: boolean }>();

  if (d1Frame) {
    for (const scc of d1Frame.sccs) {
      for (const member of scc.members) {
        sccByEntityId.set(member, { sccId: scc.sccId, isCycle: scc.isCycle });
      }
      if (!scc.isCycle) continue;

      const memberSet = new Set(scc.members);
      const directCycleEdges: Array<{ fromEntityId: string; toEntityId: string }> = [];
      for (const fromId of [...scc.members].sort((a, b) => a.localeCompare(b))) {
        const directTarget = d1Frame.directDispositorByEntity[fromId];
        if (directTarget && memberSet.has(directTarget)) {
          directCycleEdges.push({ fromEntityId: fromId, toEntityId: directTarget });
        }
      }

      const upstreamFeedingEntities = Object.entries(d1Frame.subjectProfiles)
        .filter(([, prof]) => {
          if (!prof) return false;
          const notMember = !memberSet.has(prof.entityId);
          const sharedBasin = d1Frame.terminalBasins.some(
            (b) => b.sinkSccId === scc.sccId && b.assignedEntities.includes(prof.entityId)
          );
          return notMember && sharedBasin;
        })
        .map(([, prof]) => prof!.entityId)
        .sort((a, b) => a.localeCompare(b));

      const safeguardId = `cyc_${sha256Hex(`${d1Frame.chartFrame}|${scc.sccId}`).slice(0, 16)}`;
      const reason = `Tarjan SCC ${scc.sccId} (${scc.sccType}: ${scc.members.join(' -> ')}) evaluated at first-order links only; infinite recursion & PHI propagation strictly forbidden; collective cyclic transmission unresolved without calibrated model.`;

      cyclicDispositorSafeguards.push({
        safeguardId,
        ruleId: cycleRule.ruleId,
        chartFrame: d1Frame.chartFrame,
        sccId: scc.sccId,
        sccType: scc.sccType,
        members: [...scc.members].sort((a, b) => a.localeCompare(b)),
        isTerminalSink: scc.isTerminalSink,
        directCycleEdges,
        upstreamFeedingEntities,
        originalStatesPreserved: true,
        firstOrderOnly: true,
        cycleSafeguardApplied: true,
        zeroRecursiveAmplification: true,
        forbidsPhiPropagation: true,
        collectiveCyclicTransmissionStatus: 'unresolved',
        reason,
        executionStatus: 'unresolved',
        envelope: makeEnvelope({
          ruleId: cycleRule.ruleId,
          targetEntityId: scc.members[0] ?? scc.sccId,
          evidenceIds: [],
          chartVersion,
          trustCeiling: 'usable',
          executionStatus: 'unresolved',
          limitations: [reason],
          extraKey: safeguardId,
        }),
        empiricalStatus: 'not_validated',
      });

      // Record PML safeguard on each member inside the cycle cleanly
      for (const mId of scc.members) {
        const subjName = mId.replace(/^planet:/, '') as PlanetaryStateSubjectName;
        if (!(PLANETARY_STATE_SUBJECTS as readonly string[]).includes(subjName)) continue;
        const mRef = getEntityRef(subjName);
        pushPmlCandidate({
          ruleId: cycleRule.ruleId,
          ruleVersion: cycleRule.version,
          mechanism: 'I10',
          sourceEntity: mRef,
          targetEntity: mRef,
          targetEntityKind: subjName === 'Rahu' || subjName === 'Ketu' ? 'node' : 'planet',
          targetProperty: cycleRule.targetProperty,
          phaseRank: cycleRule.phaseRank,
          dependencyDepth: cycleRule.dependencyDepth,
          ruleOrder: cycleRule.ruleOrder,
          inputDependencyMode: cycleRule.inputDependencyMode,
          operationClass: cycleRule.operationClass,
          sourceEvidenceIds: [],
          qualifyingEvidenceIds: [],
          mathModelRef: cycleRule.mathModelId,
          mutuallyExclusiveWith: [...cycleRule.mutuallyExclusiveWith],
          precedenceOver: [...cycleRule.precedenceOver],
          chartFrame: 'vedic_lahiri',
          description: reason,
          categoricalOutcome: 'cyclic_first_order_safeguard_applied',
          independentSupportOrCompensation: [],
          unresolvedPrerequisites: ['collective_cyclic_transmission_uncalibrated'],
        });
      }
    }

    // Per-subject I10 Dependency Transmission records (first-order only)
    for (const subject of PLANETARY_STATE_SUBJECTS) {
      const prof = d1Frame.subjectProfiles[subject];
      if (!prof || !prof.directDispositorSubject) continue;

      const depRef = getEntityRef(subject);
      const dispRef = getEntityRef(prof.directDispositorSubject);
      const sccInfo = sccByEntityId.get(depRef.id);
      const feedsCycle = prof.properties.depth.terminalKind === 'cycle' || Boolean(sccInfo?.isCycle);
      const dispSubjState = k02State.subjectStates[prof.directDispositorSubject];
      const dispDig = dispSubjState?.dimensions.integrity.signals[0]?.qualitativeClass ?? 'observed';
      const recId = buildPackage05RecordId('K05', i10Rule.ruleId, depRef.id, `disp_${dispRef.id}`);
      const execStatus: AnalyticalExecutionStatus = feedsCycle
        ? 'unresolved'
        : 'applicable_categorical_only';

      transmissions.push({
        recordId: recId,
        ruleId: i10Rule.ruleId,
        dependentEntity: depRef,
        dispositorEntity: dispRef,
        channel: 'd1_sign_dispositor',
        chartFrame: 'vedic_lahiri',
        hopsToTerminalBasin: prof.properties.depth.hopsToTerminalBasin,
        terminalKind: prof.properties.depth.terminalKind,
        sccId: prof.sccId,
        cycleSafeguardApplied: feedsCycle,
        zeroRecursiveAmplification: true,
        dispositorQualitySummary: `${prof.directDispositorSubject} (${dispDig}; status=${prof.properties.quality.qualitativeSummary})`,
        transmissionStatus: feedsCycle ? 'cyclic_safeguarded_unresolved' : 'first_order_evaluated',
        sourceEvidenceIds: [...prof.sourceEvidenceIds],
        executionStatus: execStatus,
        envelope: makeEnvelope({
          ruleId: i10Rule.ruleId,
          targetEntityId: depRef.id,
          evidenceIds: prof.sourceEvidenceIds,
          chartVersion,
          trustCeiling: dispSubjState?.overlays.reliability.overallTrust ?? 'usable',
          executionStatus: execStatus,
          limitations: feedsCycle
            ? ['Cyclic dispositor chain stopped at first-order link; zero recursive amplification.']
            : ['First-order categorical dispositor dependency transmitted without recursive scalar propagation.'],
          extraKey: recId,
        }),
        empiricalStatus: 'not_validated',
      });
    }
  }

  // ============================================================================
  // 2. §20 Configuration Integrity Intelligence (Yogas, Doshas, Parivartana, Western)
  // ============================================================================
  const configurationIntegrityRecords: K05ConfigurationIntegrityRecord[] = [];
  const sortedConfigs = [...k04Relational.nig.configurationParticipants].sort((a, b) =>
    a.configurationEntityId.localeCompare(b.configurationEntityId)
  );

  for (const cfg of sortedConfigs) {
    const qEval = qualificationReport.byEntityId[cfg.configurationEntityId]?.[0];
    const allParticipants = [
      ...cfg.requiredParticipants,
      ...cfg.alternativeParticipants,
      ...cfg.supportingParticipants,
      ...cfg.modifyingParticipants,
    ];

    const participantConditions: K05ConfigurationParticipantCondition[] = [];
    const compromisedParticipantIds: string[] = [];
    const supportingStrengthNotes: string[] = [];
    const afflictionFlags: string[] = [];
    const modSet = new Set<string>();
    const sccIds = new Set<string>();
    let inCycleBasin = false;

    for (const part of allParticipants) {
      const subjName = part.name as PlanetaryStateSubjectName;
      const isKnownSubj = (PLANETARY_STATE_SUBJECTS as readonly string[]).includes(subjName);
      const k02Subj = isKnownSubj ? k02State.subjectStates[subjName] : undefined;
      const dignity = k02Subj?.dimensions.integrity.signals[0]?.qualitativeClass ?? null;
      const mods = k02Subj?.overlays.modification.modifiers.map((m) => m.modifierType) ?? [];
      for (const m of mods) modSet.add(`${part.name}:${m}`);

      const isNonPlanetary = subjName === 'Rahu' || subjName === 'Ketu' || subjName === 'Ascendant';
      const capSig = isNonPlanetary
        ? undefined
        : k02Subj?.dimensions.capacity.signals.find(
            (s) =>
              s.signalKey === 'canonical_shadbala_bphs_rupa_ratio' ||
              s.signalKey === 'shadbala_bphs_rupa_ratio'
          );
      const sbEv = isNonPlanetary
        ? undefined
        : k01Repo.natalEvidence.find(
            (e) =>
              e.subject.id === subjName &&
              e.observation.code === 'SHADBALA_MAJOR_SIX_BALA'
          );
      const sbReqRupasRaw = sbEv?.measurements.find((m) => m.metric === 'required_rupas')?.value;
      const sbReqRupas =
        typeof sbReqRupasRaw === 'number' && Number.isFinite(sbReqRupasRaw)
          ? sbReqRupasRaw
          : null;
      const sbDual = evaluateShadbalaDualBasis(sbEv, sbReqRupas);
      const shadbalaStatus = isNonPlanetary
        ? 'not_applicable_non_planetary'
        : sbDual.passLowFlip
        ? `disputed_pass_low_flip (${sbDual.basisNote})`
        : capSig
        ? `${capSig.qualitativeClass ?? 'observed'} (${capSig.normalizedValue ?? '?'} ratio)`
        : 'unavailable';

      if (sbDual.passLowFlip) {
        supportingStrengthNotes.push(
          `${part.name}: Shadbala PASS/LOW disputed (${sbDual.basisNote})`
        );
      } else if (capSig && typeof capSig.normalizedValue === 'number' && capSig.normalizedValue >= 1.0) {
        supportingStrengthNotes.push(`${part.name}: Shadbala ratio ${capSig.normalizedValue} >= 1.0`);
      }

      const digNorm = dignity?.toLowerCase().trim().replace(/[\s-]+/g, '_') ?? null;
      const hasAffliction =
        digNorm === 'debilitated' ||
        digNorm === 'enemy_sign' ||
        digNorm === 'shatru' ||
        digNorm === 'adhi_shatru' ||
        mods.some((m) => m === 'combust' || m === 'combustion_asta' || m === 'gandanta' || m === 'graha_yuddha');
      if (hasAffliction) {
        compromisedParticipantIds.push(part.entityId);
        if (digNorm === 'debilitated' || digNorm === 'enemy_sign' || digNorm === 'shatru' || digNorm === 'adhi_shatru') {
          afflictionFlags.push(`${part.name}:${dignity}`);
        }
        for (const m of mods) {
          if (m === 'combust' || m === 'combustion_asta' || m === 'gandanta' || m === 'graha_yuddha') {
            afflictionFlags.push(`${part.name}:${m}`);
          }
        }
      }

      const depProf = isKnownSubj ? d1Frame?.subjectProfiles?.[subjName] : undefined;
      if (depProf?.sccId) sccIds.add(depProf.sccId);
      if (depProf?.properties.depth.isInCycle || depProf?.properties.depth.terminalKind === 'cycle') {
        inCycleBasin = true;
      }

      participantConditions.push({
        entityId: part.entityId,
        name: part.name,
        role: part.role,
        dignityClass: dignity,
        shadbalaStatus,
        operatingConditions: mods,
        trustCeiling: k02Subj?.overlays.reliability.overallTrust ?? 'unavailable',
      });
    }

    const qResult = qEval?.combinedResult ?? (cfg.isPresent === true ? true : 'indeterminate');
    const purityStatus: K05ConfigurationIntegrityRecord['purity']['status'] =
      qResult !== true
        ? 'cancelled_or_indeterminate'
        : afflictionFlags.length > 0
        ? 'partially_afflicted_by_participant_modifiers'
        : 'unobstructed';

    // CRITICAL §20 Invariant: constituent affliction or single-member cancellation NEVER auto-cancels whole configuration!
    const integrityStatus: K05ConfigurationIntegrityRecord['integrity']['status'] =
      qResult === false
        ? 'failed_qualification'
        : qResult === 'indeterminate'
        ? 'indeterminate'
        : compromisedParticipantIds.length > 0
        ? 'partially_compromised_preserved'
        : 'intact';

    const uncertainty = evaluateSelectiveUncertainty(cfg.originalEvidenceIds, k01Repo);
    const execStatus: AnalyticalExecutionStatus =
      qResult === false
        ? 'qualification_failed'
        : qResult === 'indeterminate'
        ? 'qualification_indeterminate'
        : uncertainty.trustCeiling === 'provisional'
        ? 'partially_executed'
        : 'applicable_categorical_only';

    const configRec: K05ConfigurationIntegrityRecord = {
      configurationEntityId: cfg.configurationEntityId,
      name: cfg.name,
      configurationType: cfg.configurationType,
      ruleId: cfgRule.ruleId,
      chartFrame: cfg.chartFrame,
      qualification: {
        qualificationId: qEval?.qualificationId ?? `qual_${cfg.configurationEntityId}`,
        result: qResult,
        formulaKind: qEval?.formulaKind ?? 'A_AND_B_OR_C',
        highStrengthOverrideBlocked: qEval?.highStrengthOverrideBlocked ?? false,
      },
      participantCondition: {
        participants: participantConditions,
        allParticipantsVerified: participantConditions.every((p) => p.trustCeiling !== 'unavailable'),
        compromisedParticipantIds,
      },
      potency: {
        status: qResult === true ? 'applicable_categorical_only' : qResult === false ? 'not_applicable' : 'indeterminate',
        supportingStrengthNotes,
        calibrationNote: 'Participant potency recorded categorically; zero scalar YSI/DSI summation.',
      },
      purity: {
        status: purityStatus,
        afflictionFlags,
        note:
          purityStatus === 'partially_afflicted_by_participant_modifiers'
            ? 'Participant affliction lowers purity without automatically erasing configuration qualification.'
            : 'Purity evaluated strictly separate from potency and qualification.',
      },
      integrity: {
        status: integrityStatus,
        constituentCancellationNeverAutoCancelsWhole: true,
        note:
          integrityStatus === 'partially_compromised_preserved'
            ? 'Constituent compromise/cancellation flagged while preserving valid configuration formation.'
            : `Configuration integrity status=${integrityStatus}.`,
      },
      applicableModifications: Array.from(modSet).sort((a, b) => a.localeCompare(b)),
      dependencyExposure: {
        sccIds: Array.from(sccIds).sort((a, b) => a.localeCompare(b)),
        sharedDependencies: [...cfg.sharedDependencies],
        inCycleBasin,
      },
      structuralSignificance: {
        participatingCount: participantConditions.length,
        rolesSummary: `${cfg.requiredParticipants.length} required / ${cfg.supportingParticipants.length} supporting / ${cfg.modifyingParticipants.length} modifying`,
        emergentCategory: cfg.configurationType,
      },
      futureDeliverability: 'deferred_to_k08',
      futureTemporalActivation: 'deferred_to_k09',
      ysiComputed: false,
      dsiComputed: false,
      executionStatus: execStatus,
      envelope: makeEnvelope({
        ruleId: cfgRule.ruleId,
        targetEntityId: cfg.configurationEntityId,
        evidenceIds: cfg.originalEvidenceIds,
        chartVersion,
        trustCeiling: uncertainty.trustCeiling,
        executionStatus: execStatus,
        limitations: ['Zero YSI/DSI scalar totals emitted; multi-dimensional assessment preserved.'],
        extraKey: 'cfg_integrity',
      }),
      empiricalStatus: 'not_validated',
    };

    configurationIntegrityRecords.push(configRec);
  }

  // ============================================================================
  // 3. I14 Emergent Collective Configurations (Exported for K06 Structural Intelligence)
  // ============================================================================
  const emergentConfigurations: I14EmergentConfigurationRecord[] = [];

  // 3a. Qualifying Yogas & Configurations
  for (const cfg of configurationIntegrityRecords) {
    if (cfg.qualification.result !== true) continue;
    const cfgPart = sortedConfigs.find((c) => c.configurationEntityId === cfg.configurationEntityId);
    const memberIds = Array.from(
      new Set([
        ...(cfgPart?.requiredParticipants.map((p) => p.entityId) ?? []),
        ...(cfgPart?.alternativeParticipants.map((p) => p.entityId) ?? []),
        ...(cfgPart?.supportingParticipants.map((p) => p.entityId) ?? []),
      ])
    ).sort((a, b) => a.localeCompare(b));
    const emKind: I14EmergentConfigurationRecord['emergentKind'] =
      cfg.configurationType === 'parivartana_exchange'
        ? 'parivartana_exchange'
        : cfg.configurationType === 'parashari_yoga' || cfg.configurationType === 'jaimini_yoga'
        ? 'qualifying_yoga'
        : 'joint_configuration';
    const emergentId = `emg_${sha256Hex(`${emKind}|${cfg.configurationEntityId}`).slice(0, 16)}`;
    emergentConfigurations.push({
      emergentId,
      ruleId: i14Rule.ruleId,
      emergentKind: emKind,
      label: cfg.name,
      chartFrame: cfg.chartFrame,
      memberEntityIds: memberIds,
      structuralNotes: `Qualified ${cfg.configurationType} (${cfg.integrity.status}) across ${memberIds.length} member(s).`,
      readyForK06StructuralIntelligence: true,
      sourceEvidenceIds: cfgPart?.originalEvidenceIds ?? [],
      executionStatus: 'applicable_and_executed',
      envelope: makeEnvelope({
        ruleId: i14Rule.ruleId,
        targetEntityId: cfg.configurationEntityId,
        evidenceIds: cfgPart?.originalEvidenceIds ?? [],
        chartVersion,
        trustCeiling: 'usable',
        executionStatus: 'applicable_and_executed',
        limitations: [],
        extraKey: emergentId,
      }),
      empiricalStatus: 'not_validated',
    });
  }

  // 3b. Collective Dispositor Cores (Cyclic SCCs)
  for (const cyc of cyclicDispositorSafeguards) {
    const emergentId = `emg_${sha256Hex(`collective_dispositor_core|${cyc.sccId}`).slice(0, 16)}`;
    emergentConfigurations.push({
      emergentId,
      ruleId: i14Rule.ruleId,
      emergentKind: 'collective_dispositor_core',
      label: `Dispositor Cycle Core (${cyc.members.map((m) => m.replace('planet:', '')).join(' <-> ')})`,
      chartFrame: cyc.chartFrame,
      memberEntityIds: cyc.members,
      structuralNotes: `Closed ${cyc.sccType} Tarjan SCC (${cyc.upstreamFeedingEntities.length} upstream feeding bodies; first-order safeguarded).`,
      readyForK06StructuralIntelligence: true,
      sourceEvidenceIds: [],
      executionStatus: 'applicable_categorical_only',
      envelope: makeEnvelope({
        ruleId: i14Rule.ruleId,
        targetEntityId: cyc.sccId,
        evidenceIds: [],
        chartVersion,
        trustCeiling: 'usable',
        executionStatus: 'applicable_categorical_only',
        limitations: ['Collective cyclic weighting unresolved; topological core exported cleanly for K06.'],
        extraKey: emergentId,
      }),
      empiricalStatus: 'not_validated',
    });
  }

  // 3c. Shared Dependency Concentration Basins
  if (d1Frame) {
    for (const basin of d1Frame.terminalBasins) {
      if (basin.assignedEntities.length < 3) continue;
      const emergentId = `emg_${sha256Hex(`shared_dependency_concentration|${basin.basinId}`).slice(0, 16)}`;
      emergentConfigurations.push({
        emergentId,
        ruleId: i14Rule.ruleId,
        emergentKind: 'shared_dependency_concentration',
        label: `Terminal Basin ${basin.sinkMembers.map((m) => m.replace('planet:', '')).join('+')} (${basin.assignedEntities.length} bodies)`,
        chartFrame: d1Frame.chartFrame,
        memberEntityIds: [...basin.assignedEntities].sort((a, b) => a.localeCompare(b)),
        structuralNotes: `${basin.assignedEntities.length} subjects converge structurally onto terminal sink ${basin.sinkSccId} (${basin.terminalKind}).`,
        readyForK06StructuralIntelligence: true,
        sourceEvidenceIds: [],
        executionStatus: 'applicable_and_executed',
        envelope: makeEnvelope({
          ruleId: i14Rule.ruleId,
          targetEntityId: basin.basinId,
          evidenceIds: [],
          chartVersion,
          trustCeiling: 'usable',
          executionStatus: 'applicable_and_executed',
          limitations: [],
          extraKey: emergentId,
        }),
        empiricalStatus: 'not_validated',
      });
    }
  }

  emergentConfigurations.sort((a, b) => a.emergentId.localeCompare(b.emergentId));

  return {
    configurationIntegrityRecords,
    dependencyTransmissionRecords: {
      transmissions,
      cyclicDispositorSafeguards,
    },
    emergentConfigurations,
    candidateOperations,
  };
}
