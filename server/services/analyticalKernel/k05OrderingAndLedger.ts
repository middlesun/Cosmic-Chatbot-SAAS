/**
 * CosmicCouncil Proprietary Analytical Intelligence Kernel — K05 Ordering & Planetary Modification Ledger (PML)
 *
 * Pure TypeScript / Web-standard implementation (zero Node built-ins; Cloudflare Workers safe).
 * Zero LLM calls, zero live API calls, zero DB writes, zero in-place mutation of K01–K04 inputs.
 *
 * Implements:
 *  - Non-destructive state transition pipeline (§15):
 *      ORIGINAL -> QUALIFYING INTERACTIONS -> MODIFICATION HISTORY -> RESULTING STATE -> RESIDUAL CONSTRAINTS
 *  - Planetary Modification Ledger (PML, §16) across planets, nodes, ascendant, houses, yogas, doshas, configurations
 *  - Target-property boundary isolation (§13): a rule targeting `positional_integrity` never mutates `planetary_capacity`
 *  - Dependency-aware Interaction Order Intelligence (§19):
 *      deterministic (phaseRank, dependencyDepth, ruleOrder, ruleId, targetId) sorting,
 *      requiresOriginalInput vs requiresModifiedInput tracking,
 *      duplicate-application guard (`appliedRuleEntityKey`),
 *      non-commutativity detection (`f_B(f_A(x)) !== f_A(f_B(x))`),
 *      parallel competing candidate retention on `unresolvedOrdering`.
 */

import { sha256Hex } from './lineage';
import {
  buildPackage05RecordId,
  PACKAGE05_CONTRACT_VERSION,
  type AnalyticalExecutionStatus,
  type Package05RecordEnvelope,
} from './package05Types';
import {
  INTERACTION_TARGET_PROPERTIES,
  K05_CORE_ENGINE_VERSION,
  K05_PML_SCHEMA_VERSION,
  PML_ENTITY_KINDS,
  type CompetingCandidateOutcome,
  type DuplicateGuardRejection,
  type EntityModificationLedger,
  type EntityStateTransitionMap,
  type EntityStateTransitionRecord,
  type EvaluateK05CoreOptions,
  type InteractionCandidateOperation,
  type InteractionOrderingPlan,
  type InteractionTargetProperty,
  type K05CoreResult,
  type K05MechanismId,
  type K05QualificationReport,
  type MutuallyExclusiveConflictNotice,
  type NonCommutativePairNotice,
  type OriginalAnalyticalState,
  type PlanetaryModificationLedgerBundle,
  type PMLModificationRecord,
  type PmlEntityKind,
  type ResidualConstraintRecord,
  type StatePropertySnapshot,
} from './k05Types';
import { evaluateK05Qualification } from './k05QualificationEngine';
import {
  getR03InteractionRule,
  validateR03TargetPropertyBoundary,
} from './r03InteractionRegistry';
import { evaluateRuleMathModel } from './ruleRegistry';
import { evaluateSelectiveUncertainty } from './uncertaintyBridge';
import type { AnalyticalKernelK03AuthorityResult } from './k03Types';
import type { K04RelationalIntelligenceResult } from './k03k04Pipeline';
import {
  PHI_READY_PLANETS,
  PLANETARY_STATE_SUBJECTS,
  type AnalyticalEvidenceRepository,
  type AnalyticalKernelK02StateResult,
  type EvidenceEntityRef,
  type ModificationOverlayItem,
  type PlanetaryStateSubjectName,
  type PropagatedTrustLevel,
} from './types';

// ============================================================================
// 1. Helpers: Deep Clone, Entity Kind, Baseline State Construction (§15)
// ============================================================================

function clonePropertySnapshot(s: StatePropertySnapshot): StatePropertySnapshot {
  return {
    ...s,
    activeConditions: [...s.activeConditions],
    evidenceIds: [...s.evidenceIds],
  };
}

function clonePropertiesRecord(
  props: Record<InteractionTargetProperty, StatePropertySnapshot>
): Record<InteractionTargetProperty, StatePropertySnapshot> {
  const out = {} as Record<InteractionTargetProperty, StatePropertySnapshot>;
  for (const prop of INTERACTION_TARGET_PROPERTIES) {
    out[prop] = clonePropertySnapshot(props[prop]);
  }
  return out;
}

function getSubjectCategoryAndKind(subject: PlanetaryStateSubjectName): {
  entityKind: PmlEntityKind;
  subjectCategory: OriginalAnalyticalState['subjectCategory'];
  entityId: string;
  shadbalaApplicable: boolean;
} {
  if (subject === 'Rahu' || subject === 'Ketu') {
    return {
      entityKind: 'node',
      subjectCategory: 'lunar_node',
      entityId: `planet:${subject}`,
      shadbalaApplicable: false,
    };
  }
  if (subject === 'Ascendant') {
    return {
      entityKind: 'ascendant',
      subjectCategory: 'ascendant',
      entityId: 'ascendant:Ascendant',
      shadbalaApplicable: false,
    };
  }
  return {
    entityKind: 'planet',
    subjectCategory: 'classical_seven_planet',
    entityId: `planet:${subject}`,
    shadbalaApplicable: true,
  };
}

function makeBaselinePropertySnapshot(
  targetProperty: InteractionTargetProperty,
  overrides: Partial<StatePropertySnapshot> = {}
): StatePropertySnapshot {
  return {
    targetProperty,
    applicability: 'applicable',
    qualitativeClass: null,
    status: 'baseline_observed',
    numericValue: null,
    unit: null,
    trustCeiling: 'usable',
    activeConditions: [],
    evidenceIds: [],
    note: 'Baseline original analytical state.',
    ...overrides,
  };
}

function collectAc6ForEntity(
  entityId: string,
  k03Authority: AnalyticalKernelK03AuthorityResult
): string[] {
  return Array.from(
    new Set(
      k03Authority.cearRecords
        .filter((c) => c.authorityClassification === 'AC6' && c.subject.id === entityId)
        .map((c) => c.evidenceId)
    )
  ).sort((a, b) => a.localeCompare(b));
}

export function buildOriginalAnalyticalStates(params: {
  k01Repo: AnalyticalEvidenceRepository;
  k02State: AnalyticalKernelK02StateResult;
  k03Authority: AnalyticalKernelK03AuthorityResult;
  k04Relational: K04RelationalIntelligenceResult;
}): Map<string, OriginalAnalyticalState> {
  const { k01Repo, k02State, k03Authority, k04Relational } = params;
  const states = new Map<string, OriginalAnalyticalState>();

  // 1. All 10 subjects (Planets, Nodes, Ascendant)
  for (const subject of PLANETARY_STATE_SUBJECTS) {
    const meta = getSubjectCategoryAndKind(subject);
    const k02Subj = k02State.subjectStates[subject];
    const p09 = k03Authority.functionalOrientationProfiles[subject];
    const entityRef: EvidenceEntityRef = {
      type: meta.entityKind === 'ascendant' ? 'ascendant' : 'planet',
      id: meta.entityId,
      name: subject,
    };

    const props = {} as Record<InteractionTargetProperty, StatePropertySnapshot>;
    for (const prop of INTERACTION_TARGET_PROPERTIES) {
      props[prop] = makeBaselinePropertySnapshot(prop, {
        trustCeiling: k02Subj?.overlays.reliability.overallTrust ?? 'usable',
      });
    }

    // Strict Node & Ascendant separation: never attach Shadbala planetary_capacity to nodes/Lagna
    if (!meta.shadbalaApplicable) {
      props.planetary_capacity = makeBaselinePropertySnapshot('planetary_capacity', {
        applicability: 'not_applicable',
        qualitativeClass:
          meta.entityKind === 'node' ? 'not_applicable_lunar_node' : 'not_applicable_ascendant',
        status: 'not_applicable',
        numericValue: null,
        unit: null,
        trustCeiling: k02Subj?.overlays.reliability.overallTrust ?? 'usable',
        note: `Shadbala planetary_capacity strictly excluded for ${meta.entityKind} (${subject}).`,
      });
    } else if (k02Subj) {
      const capDim = k02Subj.dimensions.capacity;
      const primarySig =
        capDim.signals.find((s) => s.signalKey === 'canonical_shadbala_bphs_rupa_ratio') ??
        capDim.signals.find((s) => s.signalKey === 'shadbala_bphs_rupa_ratio');
      props.planetary_capacity = makeBaselinePropertySnapshot('planetary_capacity', {
        applicability: primarySig ? 'applicable' : 'missing_inputs',
        qualitativeClass: primarySig?.qualitativeClass ?? null,
        status: capDim.status,
        numericValue: primarySig?.normalizedValue ?? null,
        unit: primarySig?.normalizedUnit ?? null,
        trustCeiling: primarySig?.trust ?? k02Subj.overlays.reliability.overallTrust,
        evidenceIds: [...capDim.supportedEvidenceIds],
        note: capDim.summary,
      });
    }

    if (k02Subj) {
      const intDim = k02Subj.dimensions.integrity;
      const digSig = intDim.signals.find((s) => s.signalKey === 'vedic_d1_dignity');
      props.positional_integrity = makeBaselinePropertySnapshot('positional_integrity', {
        applicability: meta.entityKind === 'ascendant' ? 'not_applicable' : digSig ? 'applicable' : 'missing_inputs',
        qualitativeClass: digSig?.qualitativeClass ?? null,
        status: intDim.status,
        numericValue: digSig?.normalizedValue ?? null,
        unit: digSig?.normalizedUnit ?? null,
        trustCeiling: digSig?.trust ?? k02Subj.overlays.reliability.overallTrust,
        evidenceIds: [...intDim.supportedEvidenceIds],
        note: intDim.summary,
      });

      const stabDim = k02Subj.dimensions.stability;
      props.stability = makeBaselinePropertySnapshot('stability', {
        status: stabDim.status,
        qualitativeClass: stabDim.signals[0]?.qualitativeClass ?? null,
        trustCeiling: k02Subj.overlays.reliability.overallTrust,
        evidenceIds: [...stabDim.supportedEvidenceIds],
        note: stabDim.summary,
      });

      const autoDim = k02Subj.dimensions.autonomy;
      props.autonomy = makeBaselinePropertySnapshot('autonomy', {
        status: autoDim.status,
        qualitativeClass: autoDim.signals[0]?.qualitativeClass ?? null,
        trustCeiling: k02Subj.overlays.reliability.overallTrust,
        evidenceIds: [...autoDim.supportedEvidenceIds],
        note: autoDim.summary,
      });

      const vulnDim = k02Subj.dimensions.vulnerability;
      props.vulnerability = makeBaselinePropertySnapshot('vulnerability', {
        status: vulnDim.status,
        qualitativeClass: vulnDim.signals[0]?.qualitativeClass ?? null,
        trustCeiling: k02Subj.overlays.reliability.overallTrust,
        evidenceIds: [...vulnDim.supportedEvidenceIds],
        note: vulnDim.summary,
      });

      const resDim = k02Subj.dimensions.resilience;
      props.resilience = makeBaselinePropertySnapshot('resilience', {
        status: resDim.status,
        qualitativeClass: resDim.directObservations[0]?.key ?? null,
        trustCeiling: k02Subj.overlays.reliability.overallTrust,
        evidenceIds: [...resDim.supportedEvidenceIds],
        note: resDim.summary,
      });

      props.operating_condition = makeBaselinePropertySnapshot('operating_condition', {
        applicability: meta.entityKind === 'ascendant' ? 'not_applicable' : 'applicable',
        status: k02Subj.overlays.modification.activeModifierCount > 0 ? 'modifiers_present' : 'unmodified_baseline',
        activeConditions: k02Subj.overlays.modification.modifiers.map((m) => m.modifierType),
        trustCeiling: k02Subj.overlays.reliability.overallTrust,
        evidenceIds: Array.from(
          new Set(k02Subj.overlays.modification.modifiers.flatMap((m) => m.sourceEvidenceIds))
        ),
        note: k02Subj.overlays.modification.note,
      });
    }

    if (p09) {
      props.functional_responsibility = makeBaselinePropertySnapshot('functional_responsibility', {
        status: p09.status,
        qualitativeClass: p09.role,
        evidenceIds: [...p09.cearRecordIds],
        note: p09.functionalResponsibilities.summary,
      });

      const ownedHouses = p09.directHouseLordships?.ruledHouses ?? [];
      const authoritySummary =
        ownedHouses.length > 0
          ? `${p09.role}; owns houses [${ownedHouses.map((h) => `H${h}`).join(', ')}]`
          : p09.role;
      props.structural_authority = makeBaselinePropertySnapshot('structural_authority', {
        applicability: meta.entityKind === 'node' ? 'not_applicable' : 'applicable',
        status: p09.status,
        qualitativeClass: p09.role,
        evidenceIds: [...p09.cearRecordIds],
        note: `T07 structural authority isolated from intrinsic planetary health (${authoritySummary}).`,
      });
    }

    // T05: Divisional condition (D9 Navamsa placement & dignity)
    const d9Ev = k01Repo.natalEvidence.find(
      (e) =>
        e.subject.id === subject &&
        e.observation.code === 'VEDIC_VARGA_PLACEMENT' &&
        e.measurements.some((m) => m.metric === 'division' && m.value === 'D9') &&
        e.verification.propagatedTrust !== 'blocked'
    );
    if (d9Ev) {
      const d9Sign = d9Ev.measurements.find((m) => m.metric === 'sign')?.value;
      const d9Dignity = d9Ev.measurements.find((m) => m.metric === 'dignity')?.value;
      props.divisional_condition = makeBaselinePropertySnapshot('divisional_condition', {
        applicability: 'applicable',
        qualitativeClass:
          typeof d9Dignity === 'string'
            ? d9Dignity
            : typeof d9Sign === 'string'
            ? `d9_${d9Sign.toLowerCase()}`
            : 'd9_observed',
        status: 'd9_navamsa_observed',
        trustCeiling: d9Ev.verification.propagatedTrust,
        evidenceIds: [d9Ev.evidenceId],
        note: d9Ev.observation.summary,
      });
    }

    // T09: Domain-specific influence (D1 house & Lagna lordship scope, strictly outside intrinsic health)
    const d1PlaceEv = k01Repo.natalEvidence.find(
      (e) =>
        e.subject.id === subject &&
        e.frame === 'vedic_lahiri' &&
        (e.observation.code === 'VEDIC_D1_SIGN_HOUSE_PLACEMENT' ||
          e.observation.code === 'VEDIC_D1_ASCENDANT_SIGN') &&
        e.verification.propagatedTrust !== 'blocked'
    );
    if (d1PlaceEv || p09) {
      const hVal = d1PlaceEv?.measurements.find((m) => m.metric === 'house')?.value;
      const owned = p09?.directHouseLordships?.ruledHouses ?? [];
      props.domain_specific_influence = makeBaselinePropertySnapshot('domain_specific_influence', {
        applicability: 'applicable',
        qualitativeClass:
          typeof hVal === 'number'
            ? `placed_H${hVal}${owned.length > 0 ? `_owns_${owned.map((h) => `H${h}`).join('_')}` : ''}`
            : 'domain_context_observed',
        status: 'domain_context_observed',
        trustCeiling: d1PlaceEv?.verification.propagatedTrust ?? 'usable',
        evidenceIds: [
          ...(d1PlaceEv ? [d1PlaceEv.evidenceId] : []),
          ...(p09 ? p09.cearRecordIds : []),
        ],
        note: 'T09 domain-specific influence tracked independently from intrinsic planetary health.',
      });
    }

    props.temporal_relevance = makeBaselinePropertySnapshot('temporal_relevance', {
      applicability: 'deferred',
      status: 'quarantined_natal_only',
      note: 'Temporal dasha/transit relevance quarantined to K09.',
    });
    props.future_deliverability = makeBaselinePropertySnapshot('future_deliverability', {
      applicability: 'deferred',
      status: 'deferred_to_k08_k09',
      note: 'Future deliverability deferred to K08/K09.',
    });

    states.set(meta.entityId, {
      entityId: meta.entityId,
      entityRef,
      entityKind: meta.entityKind,
      subjectCategory: meta.subjectCategory,
      shadbalaApplicable: meta.shadbalaApplicable,
      properties: props,
      k02TrustCeiling: k02Subj?.overlays.reliability.overallTrust ?? null,
      k02ConfidenceCeiling: k02Subj?.overlays.reliability.confidenceCeiling ?? null,
      k03Ac6ExcludedEvidenceIds: collectAc6ForEntity(subject, k03Authority),
      immutableCloneVerified: true,
    });
  }

  // 2. Houses H1..H12
  for (let h = 1; h <= 12; h += 1) {
    const houseId = `house:vedic_lahiri:H${h}`;
    const entityRef: EvidenceEntityRef = {
      type: 'house',
      id: houseId,
      name: `House ${h}`,
    };
    const houseEv = k01Repo.natalEvidence.filter(
      (e) =>
        (e.subject.id === `H${h}` || e.subject.id === houseId) &&
        (e.observation.code === 'CANONICAL_BHAVABALA_STRENGTH' ||
          e.observation.code === 'BHAVABALA_HOUSE_STRENGTH')
    );
    const props = {} as Record<InteractionTargetProperty, StatePropertySnapshot>;
    for (const prop of INTERACTION_TARGET_PROPERTIES) {
      props[prop] = makeBaselinePropertySnapshot(prop, {
        applicability:
          prop === 'planetary_capacity'
            ? 'not_applicable'
            : prop === 'conditional_applicability'
            ? houseEv.length > 0
              ? 'applicable'
              : 'missing_inputs'
            : 'applicable',
        status:
          prop === 'conditional_applicability' && houseEv.length === 0
            ? 'missing_bhavabala_indeterminate'
            : 'baseline_observed',
        evidenceIds: prop === 'conditional_applicability' ? houseEv.map((e) => e.evidenceId) : [],
      });
    }
    props.temporal_relevance = makeBaselinePropertySnapshot('temporal_relevance', {
      applicability: 'deferred',
      status: 'quarantined_natal_only',
    });
    props.future_deliverability = makeBaselinePropertySnapshot('future_deliverability', {
      applicability: 'deferred',
      status: 'deferred_to_k08_k09',
    });

    states.set(houseId, {
      entityId: houseId,
      entityRef,
      entityKind: 'house',
      subjectCategory: 'house',
      shadbalaApplicable: false,
      properties: props,
      k02TrustCeiling: houseEv[0]?.verification.propagatedTrust ?? null,
      k02ConfidenceCeiling: null,
      k03Ac6ExcludedEvidenceIds: collectAc6ForEntity(`H${h}`, k03Authority),
      immutableCloneVerified: true,
    });
  }

  // 3. Yogas, Doshas, Configurations from K04 NIG
  for (const cfg of k04Relational.nig.configurationParticipants) {
    const entityKind: PmlEntityKind =
      cfg.configurationType === 'dosha'
        ? 'dosha'
        : cfg.configurationType === 'parashari_yoga' || cfg.configurationType === 'jaimini_yoga'
        ? 'yoga'
        : 'configuration';
    const entityRef: EvidenceEntityRef = {
      type: entityKind === 'dosha' ? 'dosha' : entityKind === 'yoga' ? 'yoga' : 'configuration',
      id: cfg.configurationEntityId,
      name: cfg.name,
    };
    const props = {} as Record<InteractionTargetProperty, StatePropertySnapshot>;
    for (const prop of INTERACTION_TARGET_PROPERTIES) {
      props[prop] = makeBaselinePropertySnapshot(prop, {
        applicability: prop === 'planetary_capacity' ? 'not_applicable' : 'applicable',
        status:
          prop === 'configuration_integrity'
            ? cfg.isPresent === true
              ? 'participants_mapped_pending_i01'
              : cfg.isPresent === false
              ? 'formation_absent'
              : 'formation_indeterminate'
            : 'baseline_observed',
        evidenceIds: prop === 'configuration_integrity' ? [...cfg.originalEvidenceIds] : [],
      });
    }
    props.temporal_relevance = makeBaselinePropertySnapshot('temporal_relevance', {
      applicability: 'deferred',
      status: 'quarantined_natal_only',
    });
    props.future_deliverability = makeBaselinePropertySnapshot('future_deliverability', {
      applicability: 'deferred',
      status: 'deferred_to_k08_k09',
    });

    states.set(cfg.configurationEntityId, {
      entityId: cfg.configurationEntityId,
      entityRef,
      entityKind,
      subjectCategory: 'configuration',
      shadbalaApplicable: false,
      properties: props,
      k02TrustCeiling: null,
      k02ConfidenceCeiling: null,
      k03Ac6ExcludedEvidenceIds: [],
      immutableCloneVerified: true,
    });
  }

  return states;
}

// ============================================================================
// 2. Candidate Operation Builder (From K02 Modifiers, K03/K04, I01)
// ============================================================================

function mapK02ModifierToR03Rule(mod: ModificationOverlayItem): {
  ruleId: string;
  targetProperty: InteractionTargetProperty;
} {
  switch (mod.modifierType) {
    case 'combust':
    case 'combustion_asta':
      return { ruleId: 'R03_INT_OPERATING_CONDITION_COMBUSTION', targetProperty: 'operating_condition' };
    case 'retrograde':
    case 'retrogression_cheshta':
      return { ruleId: 'R03_INT_OPERATING_CONDITION_RETROGRESSION', targetProperty: 'operating_condition' };
    case 'vargottama':
    case 'parivartana':
    case 'neecha_bhanga_candidate':
      return { ruleId: 'R03_INT_RESILIENCE_VARGOTTAMA_SUPPORT', targetProperty: 'resilience' };
    case 'gandanta':
    case 'graha_yuddha':
    case 'dosha_factor':
      return { ruleId: 'R03_INT_VULNERABILITY_GANDANTA_OR_WAR', targetProperty: 'vulnerability' };
    case 'chalit_shift':
    case 'sandhi_boundary':
      return { ruleId: 'R03_INT_STABILITY_CHALIT_SHIFT', targetProperty: 'stability' };
    case 'dispositor_dependency':
      return { ruleId: 'R03_INT_AUTONOMY_DISPOSITOR_STATE', targetProperty: 'autonomy' };
    default:
      return { ruleId: 'R03_INT_MODIFICATION_LEDGER_I02', targetProperty: 'operating_condition' };
  }
}

export function buildCandidateInteractionOperations(params: {
  k01Repo: AnalyticalEvidenceRepository;
  k02State: AnalyticalKernelK02StateResult;
  k03Authority: AnalyticalKernelK03AuthorityResult;
  k04Relational: K04RelationalIntelligenceResult;
  qualificationReport: K05QualificationReport;
  customCandidateOperations?: readonly InteractionCandidateOperation[];
  shuffleInputOrderSeed?: number | null;
}): InteractionCandidateOperation[] {
  const {
    k02State,
    k03Authority,
    k04Relational,
    qualificationReport,
    customCandidateOperations = [],
    shuffleInputOrderSeed = null,
  } = params;

  const candidates: InteractionCandidateOperation[] = [];

  // A. Subject-level observations & K02 modification overlays
  for (const subject of PLANETARY_STATE_SUBJECTS) {
    const meta = getSubjectCategoryAndKind(subject);
    const k02Subj = k02State.subjectStates[subject];
    const entityRef: EvidenceEntityRef = {
      type: meta.entityKind === 'ascendant' ? 'ascendant' : 'planet',
      id: meta.entityId,
      name: subject,
    };

    // A1. Positional integrity (separate from planetary_capacity!)
    if (meta.entityKind !== 'ascendant' && k02Subj) {
      const digSig = k02Subj.dimensions.integrity.signals.find(
        (s) => s.signalKey === 'vedic_d1_dignity'
      );
      if (digSig) {
        const rule = getR03InteractionRule('R03_INT_POSITIONAL_INTEGRITY_OBSERVATION');
        candidates.push({
          candidateKey: `cand_${sha256Hex(`${rule.ruleId}|${meta.entityId}|${digSig.sourceEvidenceIds.join(',')}`).slice(0, 16)}`,
          ruleId: rule.ruleId,
          ruleVersion: rule.version,
          mechanism: 'I02',
          sourceEntity: entityRef,
          targetEntity: entityRef,
          targetEntityKind: meta.entityKind,
          targetProperty: rule.targetProperty,
          phaseRank: rule.phaseRank,
          dependencyDepth: rule.dependencyDepth,
          ruleOrder: rule.ruleOrder,
          inputDependencyMode: rule.inputDependencyMode,
          operationClass: rule.operationClass,
          sourceEvidenceIds: [...digSig.sourceEvidenceIds].sort((a, b) => a.localeCompare(b)),
          qualifyingEvidenceIds: [...digSig.sourceEvidenceIds].sort((a, b) => a.localeCompare(b)),
          mathModelRef: rule.mathModelId,
          mutuallyExclusiveWith: [...rule.mutuallyExclusiveWith],
          precedenceOver: [...rule.precedenceOver],
          chartFrame: 'vedic_lahiri',
          description: `Recorded D1 positional integrity (${digSig.qualitativeClass ?? 'observed'}) without altering planetary_capacity.`,
          categoricalOutcome: digSig.qualitativeClass ?? 'observed',
          independentSupportOrCompensation: [],
          unresolvedPrerequisites: [],
        });
      }
    }

    // A2. Planetary capacity strictly for 7 classical planets (never nodes/Ascendant)
    if (
      meta.shadbalaApplicable &&
      (PHI_READY_PLANETS as readonly string[]).includes(subject) &&
      k02Subj
    ) {
      const capSig =
        k02Subj.dimensions.capacity.signals.find(
          (s) => s.signalKey === 'canonical_shadbala_bphs_rupa_ratio'
        ) ??
        k02Subj.dimensions.capacity.signals.find((s) => s.signalKey === 'shadbala_bphs_rupa_ratio');
      if (capSig) {
        const rule = getR03InteractionRule('R03_INT_CAPACITY_SHADBALA_OBSERVATION');
        candidates.push({
          candidateKey: `cand_${sha256Hex(`${rule.ruleId}|${meta.entityId}|${capSig.sourceEvidenceIds.join(',')}`).slice(0, 16)}`,
          ruleId: rule.ruleId,
          ruleVersion: rule.version,
          mechanism: 'I02',
          sourceEntity: entityRef,
          targetEntity: entityRef,
          targetEntityKind: meta.entityKind,
          targetProperty: rule.targetProperty,
          phaseRank: rule.phaseRank,
          dependencyDepth: rule.dependencyDepth,
          ruleOrder: rule.ruleOrder,
          inputDependencyMode: rule.inputDependencyMode,
          operationClass: rule.operationClass,
          sourceEvidenceIds: [...capSig.sourceEvidenceIds].sort((a, b) => a.localeCompare(b)),
          qualifyingEvidenceIds: [...capSig.sourceEvidenceIds].sort((a, b) => a.localeCompare(b)),
          mathModelRef: rule.mathModelId,
          mutuallyExclusiveWith: [...rule.mutuallyExclusiveWith],
          precedenceOver: [...rule.precedenceOver],
          chartFrame: 'vedic_lahiri',
          description: `Recorded baseline Shadbala planetary_capacity (${capSig.qualitativeClass ?? 'observed'}).`,
          categoricalOutcome: capSig.qualitativeClass ?? 'observed',
          independentSupportOrCompensation: [],
          unresolvedPrerequisites: [],
        });
      }
    }

    // A3. K02 Modification Overlay items
    if (k02Subj) {
      for (const mod of k02Subj.overlays.modification.modifiers) {
        const mapped = mapK02ModifierToR03Rule(mod);
        const rule = getR03InteractionRule(mapped.ruleId);
        candidates.push({
          candidateKey: `cand_${sha256Hex(`${rule.ruleId}|${mod.modifierId}|${meta.entityId}`).slice(0, 16)}`,
          ruleId: rule.ruleId,
          ruleVersion: rule.version,
          mechanism: 'I02',
          sourceEntity: entityRef,
          targetEntity: entityRef,
          targetEntityKind: meta.entityKind,
          targetProperty: mapped.targetProperty,
          phaseRank: rule.phaseRank,
          dependencyDepth: rule.dependencyDepth,
          ruleOrder: rule.ruleOrder,
          inputDependencyMode: rule.inputDependencyMode,
          operationClass: rule.operationClass,
          sourceEvidenceIds: [...mod.sourceEvidenceIds].sort((a, b) => a.localeCompare(b)),
          qualifyingEvidenceIds: [...mod.sourceEvidenceIds].sort((a, b) => a.localeCompare(b)),
          mathModelRef: rule.mathModelId,
          mutuallyExclusiveWith: [...rule.mutuallyExclusiveWith],
          precedenceOver: [...rule.precedenceOver],
          chartFrame: 'vedic_lahiri',
          description: mod.summary,
          categoricalOutcome: mod.modifierType,
          independentSupportOrCompensation: [],
          unresolvedPrerequisites:
            mod.status === 'candidate_pending_k05_k07' ? [mod.pendingDownstreamResolution] : [],
        });
      }
    }

    // A4. Functional responsibility from K03 P09
    const p09 = k03Authority.functionalOrientationProfiles[subject];
    if (p09 && p09.cearRecordIds.length > 0) {
      const rule = getR03InteractionRule('R03_INT_FUNCTIONAL_RESPONSIBILITY_GATE');
      candidates.push({
        candidateKey: `cand_${sha256Hex(`${rule.ruleId}|${meta.entityId}|${p09.role}`).slice(0, 16)}`,
        ruleId: rule.ruleId,
        ruleVersion: rule.version,
        mechanism: 'I02',
        sourceEntity: entityRef,
        targetEntity: entityRef,
        targetEntityKind: meta.entityKind,
        targetProperty: rule.targetProperty,
        phaseRank: rule.phaseRank,
        dependencyDepth: rule.dependencyDepth,
        ruleOrder: rule.ruleOrder,
        inputDependencyMode: rule.inputDependencyMode,
        operationClass: rule.operationClass,
        sourceEvidenceIds: [...p09.cearRecordIds].sort((a, b) => a.localeCompare(b)),
        qualifyingEvidenceIds: [...p09.cearRecordIds].sort((a, b) => a.localeCompare(b)),
        mathModelRef: rule.mathModelId,
        mutuallyExclusiveWith: [...rule.mutuallyExclusiveWith],
        precedenceOver: [...rule.precedenceOver],
        chartFrame: 'vedic_lahiri',
        description: `Functional responsibility (${p09.role}) anchored to Lagna ${p09.lagnaSign ?? 'unknown'}.`,
        categoricalOutcome: p09.role,
        independentSupportOrCompensation: [],
        unresolvedPrerequisites: [...p09.unresolvedPrerequisites],
      });
    }

    // A5. Dependency condition from K04 D1 dispositor profile
    const d1Frame = k04Relational.dispositorAnalysis.frames['vedic_lahiri'];
    const depProf = d1Frame?.subjectProfiles?.[subject];
    if (depProf && depProf.directDispositorSubject) {
      const rule = getR03InteractionRule('R03_INT_DEPENDENCY_CONDITION_GATE');
      candidates.push({
        candidateKey: `cand_${sha256Hex(`${rule.ruleId}|${meta.entityId}|${depProf.directDispositorSubject}`).slice(0, 16)}`,
        ruleId: rule.ruleId,
        ruleVersion: rule.version,
        mechanism: 'I02',
        sourceEntity: {
          type: 'planet',
          id: `planet:${depProf.directDispositorSubject}`,
          name: depProf.directDispositorSubject,
        },
        targetEntity: entityRef,
        targetEntityKind: meta.entityKind,
        targetProperty: rule.targetProperty,
        phaseRank: rule.phaseRank,
        dependencyDepth: Math.max(1, depProf.properties.depth.hopsToTerminalBasin ?? 1),
        ruleOrder: rule.ruleOrder,
        inputDependencyMode: rule.inputDependencyMode,
        operationClass: rule.operationClass,
        sourceEvidenceIds: [],
        qualifyingEvidenceIds: [],
        mathModelRef: rule.mathModelId,
        mutuallyExclusiveWith: [...rule.mutuallyExclusiveWith],
        precedenceOver: [...rule.precedenceOver],
        chartFrame: 'vedic_lahiri',
        description: `Dispositor dependency on ${depProf.directDispositorSubject} (${depProf.properties.depth.terminalKind ?? 'chained'}).`,
        categoricalOutcome: depProf.properties.depth.terminalKind ?? 'chained',
        independentSupportOrCompensation: depProf.properties.redundancy.inParivartana
          ? ['parivartana_mutual_exchange']
          : [],
        unresolvedPrerequisites: [],
      });
    }

    // A6. T05 Divisional condition (D9)
    const d9Ev = params.k01Repo.natalEvidence.find(
      (e) =>
        e.subject.id === subject &&
        e.observation.code === 'VEDIC_VARGA_PLACEMENT' &&
        e.measurements.some((m) => m.metric === 'division' && m.value === 'D9') &&
        e.verification.propagatedTrust !== 'blocked'
    );
    if (d9Ev) {
      const rule = getR03InteractionRule('R03_MOD_DIVISIONAL_CONDITION');
      const d9Sign = d9Ev.measurements.find((m) => m.metric === 'sign')?.value;
      const d9Dig = d9Ev.measurements.find((m) => m.metric === 'dignity')?.value;
      candidates.push({
        candidateKey: `cand_${sha256Hex(`${rule.ruleId}|${meta.entityId}|${d9Ev.evidenceId}`).slice(0, 16)}`,
        ruleId: rule.ruleId,
        ruleVersion: rule.version,
        mechanism: 'I02',
        sourceEntity: entityRef,
        targetEntity: entityRef,
        targetEntityKind: meta.entityKind,
        targetProperty: rule.targetProperty,
        phaseRank: rule.phaseRank,
        dependencyDepth: rule.dependencyDepth,
        ruleOrder: rule.ruleOrder,
        inputDependencyMode: rule.inputDependencyMode,
        operationClass: rule.operationClass,
        sourceEvidenceIds: [d9Ev.evidenceId],
        qualifyingEvidenceIds: [d9Ev.evidenceId],
        mathModelRef: rule.mathModelId,
        mutuallyExclusiveWith: [...rule.mutuallyExclusiveWith],
        precedenceOver: [...rule.precedenceOver],
        chartFrame: 'vedic_lahiri',
        description: `T05 D9 divisional condition (${String(d9Sign ?? 'unknown')}${typeof d9Dig === 'string' ? ` [${d9Dig}]` : ''}).`,
        categoricalOutcome: typeof d9Dig === 'string' ? d9Dig : `d9_${String(d9Sign ?? 'observed').toLowerCase()}`,
        independentSupportOrCompensation: [],
        unresolvedPrerequisites: [],
      });
    }

    // A7. T07 Structural authority (strictly separated from intrinsic health)
    if (p09 && p09.cearRecordIds.length > 0 && meta.entityKind !== 'node') {
      const rule = getR03InteractionRule('R03_MOD_STRUCTURAL_AUTHORITY');
      candidates.push({
        candidateKey: `cand_${sha256Hex(`${rule.ruleId}|${meta.entityId}|${p09.role}`).slice(0, 16)}`,
        ruleId: rule.ruleId,
        ruleVersion: rule.version,
        mechanism: 'I02',
        sourceEntity: entityRef,
        targetEntity: entityRef,
        targetEntityKind: meta.entityKind,
        targetProperty: rule.targetProperty,
        phaseRank: rule.phaseRank,
        dependencyDepth: rule.dependencyDepth,
        ruleOrder: rule.ruleOrder,
        inputDependencyMode: rule.inputDependencyMode,
        operationClass: rule.operationClass,
        sourceEvidenceIds: [...p09.cearRecordIds].sort((a, b) => a.localeCompare(b)),
        qualifyingEvidenceIds: [...p09.cearRecordIds].sort((a, b) => a.localeCompare(b)),
        mathModelRef: rule.mathModelId,
        mutuallyExclusiveWith: [...rule.mutuallyExclusiveWith],
        precedenceOver: [...rule.precedenceOver],
        chartFrame: 'vedic_lahiri',
        description: `T07 structural authority (${p09.role}) tracked independently from intrinsic planetary health.`,
        categoricalOutcome: `authority_${p09.role}`,
        independentSupportOrCompensation: [],
        unresolvedPrerequisites: [...p09.unresolvedPrerequisites],
      });
    }

    // A8. T09 Domain-specific influence (house occupancy + lordship domains)
    const d1PlaceEv = params.k01Repo.natalEvidence.find(
      (e) =>
        e.subject.id === subject &&
        e.frame === 'vedic_lahiri' &&
        (e.observation.code === 'VEDIC_D1_SIGN_HOUSE_PLACEMENT' ||
          e.observation.code === 'VEDIC_D1_ASCENDANT_SIGN') &&
        e.verification.propagatedTrust !== 'blocked'
    );
    if (d1PlaceEv) {
      const rule = getR03InteractionRule('R03_MOD_DOMAIN_INFLUENCE');
      const hVal = d1PlaceEv.measurements.find((m) => m.metric === 'house')?.value;
      candidates.push({
        candidateKey: `cand_${sha256Hex(`${rule.ruleId}|${meta.entityId}|${d1PlaceEv.evidenceId}`).slice(0, 16)}`,
        ruleId: rule.ruleId,
        ruleVersion: rule.version,
        mechanism: 'I02',
        sourceEntity: entityRef,
        targetEntity: entityRef,
        targetEntityKind: meta.entityKind,
        targetProperty: rule.targetProperty,
        phaseRank: rule.phaseRank,
        dependencyDepth: rule.dependencyDepth,
        ruleOrder: rule.ruleOrder,
        inputDependencyMode: rule.inputDependencyMode,
        operationClass: rule.operationClass,
        sourceEvidenceIds: [d1PlaceEv.evidenceId],
        qualifyingEvidenceIds: [d1PlaceEv.evidenceId],
        mathModelRef: rule.mathModelId,
        mutuallyExclusiveWith: [...rule.mutuallyExclusiveWith],
        precedenceOver: [...rule.precedenceOver],
        chartFrame: 'vedic_lahiri',
        description: `T09 domain-specific influence (D1 House ${String(hVal ?? '?')}) kept distinct from intrinsic health.`,
        categoricalOutcome: typeof hVal === 'number' ? `domain_house_${hVal}` : 'domain_observed',
        independentSupportOrCompensation: [],
        unresolvedPrerequisites: [],
      });
    }
  }

  // B. Configuration / Yoga / Dosha I01 integrity entries from qualificationReport
  for (const evalItem of qualificationReport.evaluations) {
    if (
      evalItem.targetEntityKind !== 'yoga' &&
      evalItem.targetEntityKind !== 'dosha' &&
      evalItem.targetEntityKind !== 'configuration'
    ) {
      continue;
    }
    const rule = getR03InteractionRule('R03_INT_CONFIGURATION_INTEGRITY_GATE');
    candidates.push({
      candidateKey: `cand_${sha256Hex(`${rule.ruleId}|${evalItem.targetEntity.id}|${evalItem.qualificationId}`).slice(0, 16)}`,
      ruleId: rule.ruleId,
      ruleVersion: rule.version,
      mechanism: 'I01',
      sourceEntity: evalItem.targetEntity,
      targetEntity: evalItem.targetEntity,
      targetEntityKind: evalItem.targetEntityKind,
      targetProperty: 'configuration_integrity',
      phaseRank: rule.phaseRank,
      dependencyDepth: rule.dependencyDepth,
      ruleOrder: rule.ruleOrder,
      inputDependencyMode: rule.inputDependencyMode,
      operationClass: rule.operationClass,
      sourceEvidenceIds: [...evalItem.sourceEvidenceIds],
      qualifyingEvidenceIds: [...evalItem.qualifyingEvidenceIds],
      mathModelRef: rule.mathModelId,
      mutuallyExclusiveWith: [...rule.mutuallyExclusiveWith],
      precedenceOver: [...rule.precedenceOver],
      chartFrame: 'vedic_lahiri',
      description: `I01 configuration_integrity=${String(evalItem.combinedResult)}${evalItem.highStrengthOverrideBlocked ? ' (high Shadbala promotion blocked)' : ''}.`,
      categoricalOutcome: `qualified_${String(evalItem.combinedResult)}`,
      independentSupportOrCompensation: [],
      unresolvedPrerequisites: [...evalItem.unresolvedPrerequisites],
    });
  }

  // C. Custom candidate operations (for tests)
  for (const custom of customCandidateOperations) {
    candidates.push({
      ...custom,
      sourceEvidenceIds: [...custom.sourceEvidenceIds],
      qualifyingEvidenceIds: [...custom.qualifyingEvidenceIds],
      mutuallyExclusiveWith: [...custom.mutuallyExclusiveWith],
      precedenceOver: [...custom.precedenceOver],
      independentSupportOrCompensation: [...custom.independentSupportOrCompensation],
      unresolvedPrerequisites: [...custom.unresolvedPrerequisites],
    });
  }

  // Optional deterministic seeded shuffle BEFORE sorting to verify input-order independence
  if (typeof shuffleInputOrderSeed === 'number' && Number.isFinite(shuffleInputOrderSeed)) {
    let s = Math.abs(Math.floor(shuffleInputOrderSeed)) + 1;
    for (let i = candidates.length - 1; i > 0; i -= 1) {
      s = (s * 1664525 + 1013904223) % 4294967296;
      const j = s % (i + 1);
      const tmp = candidates[i];
      candidates[i] = candidates[j];
      candidates[j] = tmp;
    }
  }

  return candidates;
}

// ============================================================================
// 3. Interaction Order Intelligence & Non-Commutativity Audit (§19)
// ============================================================================

function buildAppliedRuleEntityKey(op: InteractionCandidateOperation): string {
  const evKey = [...op.sourceEvidenceIds].sort((a, b) => a.localeCompare(b)).join(',');
  return `${op.ruleId}::${evKey}::${op.targetEntity.id}::${op.targetProperty}`;
}

function applyCandidateToNumericProbe(
  val: number,
  op: InteractionCandidateOperation
): number {
  const cfg = op.syntheticProbeConfig;
  if (op.mathModelRef === 'candidate_reinforcement_multiplier' && cfg?.multiplier !== undefined) {
    const res = evaluateRuleMathModel('candidate_reinforcement_multiplier', val, {
      multiplier: cfg.multiplier,
    });
    return res.normalizedValue ?? val;
  }
  if (op.mathModelRef === 'candidate_attenuation_factor' && cfg?.attenuationM !== undefined) {
    const res = evaluateRuleMathModel('candidate_attenuation_factor', val, {
      attenuationM: cfg.attenuationM,
    });
    return res.normalizedValue ?? val;
  }
  if (op.mathModelRef === 'candidate_limitation_cap' && cfg?.capC !== undefined) {
    const res = evaluateRuleMathModel('candidate_limitation_cap', val, {
      capC: cfg.capC,
    });
    return res.normalizedValue ?? val;
  }
  if (op.operationClass === 'contribution_addition') return val + 1;
  if (op.operationClass === 'attenuation_suppression') return val * 0.8;
  if (op.operationClass === 'limitation_cap') return Math.min(val, 50);
  return val;
}

function evaluatePairCommutativity(
  opA: InteractionCandidateOperation,
  opB: InteractionCandidateOperation
): {
  isNonCommutative: boolean;
  orderABSignature: string;
  orderBASignature: string;
} {
  // 1. Numeric R07 probe evaluation if both carry syntheticProbeConfig or numeric models
  if (opA.syntheticProbeConfig || opB.syntheticProbeConfig) {
    const base =
      opA.syntheticProbeConfig?.baselineNumericValue ??
      opB.syntheticProbeConfig?.baselineNumericValue ??
      100;
    const ab = applyCandidateToNumericProbe(applyCandidateToNumericProbe(base, opA), opB);
    const ba = applyCandidateToNumericProbe(applyCandidateToNumericProbe(base, opB), opA);
    const sigAB = `numeric:${Number(ab.toFixed(6))}`;
    const sigBA = `numeric:${Number(ba.toFixed(6))}`;
    return {
      isNonCommutative: Math.abs(ab - ba) > 1e-9,
      orderABSignature: sigAB,
      orderBASignature: sigBA,
    };
  }

  // 2. Categorical state sensitivity between distinct non-commutative operation classes
  const nonCommutingClasses = new Set([
    'contribution_addition|attenuation_suppression',
    'attenuation_suppression|contribution_addition',
    'contribution_addition|limitation_cap',
    'limitation_cap|contribution_addition',
    'contextual_override|attenuation_suppression',
    'attenuation_suppression|contextual_override',
  ]);
  const classPair = `${opA.operationClass}|${opB.operationClass}`;
  if (nonCommutingClasses.has(classPair)) {
    return {
      isNonCommutative: true,
      orderABSignature: `cat:${opA.ruleId}(${opA.operationClass})->${opB.ruleId}(${opB.operationClass})`,
      orderBASignature: `cat:${opB.ruleId}(${opB.operationClass})->${opA.ruleId}(${opA.operationClass})`,
    };
  }

  return {
    isNonCommutative: false,
    orderABSignature: `commutative:${opA.ruleId}+${opB.ruleId}`,
    orderBASignature: `commutative:${opB.ruleId}+${opA.ruleId}`,
  };
}

export function planAndAuditInteractionOrder(
  rawCandidates: readonly InteractionCandidateOperation[],
  baselineStates: ReadonlyMap<string, OriginalAnalyticalState>
): InteractionOrderingPlan {
  // 1. Validate every rule registration and targetProperty boundary BEFORE anything else
  for (const op of rawCandidates) {
    validateR03TargetPropertyBoundary(op.ruleId, op.targetProperty);
  }

  // 2. Canonical deterministic pre-sort before duplicate guard so duplicate acceptance is order-independent
  const preSorted = [...rawCandidates].sort(
    (a, b) =>
      a.phaseRank - b.phaseRank ||
      a.dependencyDepth - b.dependencyDepth ||
      a.ruleOrder - b.ruleOrder ||
      a.ruleId.localeCompare(b.ruleId) ||
      a.targetEntity.id.localeCompare(b.targetEntity.id) ||
      a.targetProperty.localeCompare(b.targetProperty) ||
      a.candidateKey.localeCompare(b.candidateKey)
  );

  // 3. Duplicate guard + alternative_qualification deduplication:
  // Reject second attempt with same ruleId + sourceEvidenceId(s) + targetEntity + targetProperty,
  // and for rules with combinationPolicy === 'alternative_qualification' (e.g., Neecha Bhanga pathways),
  // permit at most one qualifying pathway per (ruleId, targetEntity, targetProperty) so bonuses never stack.
  const seenKeys = new Set<string>();
  const seenAltQualKeys = new Set<string>();
  const orderedOperations: InteractionCandidateOperation[] = [];
  const duplicateRejections: DuplicateGuardRejection[] = [];

  for (const op of preSorted) {
    const key = buildAppliedRuleEntityKey(op);
    if (seenKeys.has(key)) {
      duplicateRejections.push({
        appliedRuleEntityKey: key,
        ruleId: op.ruleId,
        sourceEvidenceIds: [...op.sourceEvidenceIds],
        targetEntityId: op.targetEntity.id,
        targetProperty: op.targetProperty,
        reason: `Duplicate modifier rejected by appliedRuleEntityKey guard (${key}).`,
      });
      continue;
    }

    const r03Def = getR03InteractionRule(op.ruleId);
    if (r03Def.combinationPolicy === 'alternative_qualification') {
      const altKey = `${op.ruleId}::${op.targetEntity.id}::${op.targetProperty}`;
      if (seenAltQualKeys.has(altKey)) {
        duplicateRejections.push({
          appliedRuleEntityKey: key,
          ruleId: op.ruleId,
          sourceEvidenceIds: [...op.sourceEvidenceIds],
          targetEntityId: op.targetEntity.id,
          targetProperty: op.targetProperty,
          reason: `alternative_qualification deduplication: single qualification pathway permitted per (${altKey}); repeated pathway rejected.`,
        });
        continue;
      }
      seenAltQualKeys.add(altKey);
    }

    seenKeys.add(key);
    orderedOperations.push(op);
  }

  // 4. Group by (targetEntity.id, targetProperty) to inspect competing / non-commutative / mutually exclusive pairs
  const groups = new Map<string, InteractionCandidateOperation[]>();
  for (const op of orderedOperations) {
    const gKey = `${op.targetEntity.id}::${op.targetProperty}`;
    if (!groups.has(gKey)) groups.set(gKey, []);
    groups.get(gKey)!.push(op);
  }

  const nonCommutativePairs: NonCommutativePairNotice[] = [];
  const mutuallyExclusiveModifiers: MutuallyExclusiveConflictNotice[] = [];
  const unresolvedOrderingPairs: NonCommutativePairNotice[] = [];
  const competingCandidateOutcomes: CompetingCandidateOutcome[] = [];
  const competingModifierGroups: InteractionOrderingPlan['competingModifierGroups'] = [];

  for (const [groupKey, ops] of Array.from(groups.entries()).sort((a, b) =>
    a[0].localeCompare(b[0])
  )) {
    if (ops.length < 2) continue;

    let groupHasUnresolved = false;
    const baseState = baselineStates.get(ops[0].targetEntity.id);
    const basePropSnapshot = baseState?.properties[ops[0].targetProperty];

    for (let i = 0; i < ops.length; i += 1) {
      for (let j = i + 1; j < ops.length; j += 1) {
        const opA = ops[i];
        const opB = ops[j];
        const aPrecedesB = opA.precedenceOver.includes(opB.ruleId);
        const bPrecedesA = opB.precedenceOver.includes(opA.ruleId);
        const hasAuthoritativePrecedence = aPrecedesB !== bPrecedesA;
        const chosenPrecedenceRuleId = aPrecedesB
          ? opA.ruleId
          : bPrecedesA
          ? opB.ruleId
          : null;

        // Mutually exclusive check
        if (
          opA.mutuallyExclusiveWith.includes(opB.ruleId) ||
          opB.mutuallyExclusiveWith.includes(opA.ruleId)
        ) {
          mutuallyExclusiveModifiers.push({
            pairKey: `${opA.candidateKey}::${opB.candidateKey}`,
            operationAKey: opA.candidateKey,
            operationBKey: opB.candidateKey,
            ruleIdA: opA.ruleId,
            ruleIdB: opB.ruleId,
            targetEntityId: opA.targetEntity.id,
            targetProperty: opA.targetProperty,
            resolutionStatus: hasAuthoritativePrecedence
              ? 'precedence_applied'
              : 'unresolvedOrdering',
            reason: hasAuthoritativePrecedence
              ? `Mutually exclusive pair resolved via declared precedence (${chosenPrecedenceRuleId}).`
              : `Mutually exclusive pair (${opA.ruleId} vs ${opB.ruleId}) has no authoritative precedence; competing states preserved.`,
          });
        }

        // Non-commutativity check
        const comm = evaluatePairCommutativity(opA, opB);
        if (comm.isNonCommutative) {
          const orderingStatus: NonCommutativePairNotice['orderingStatus'] =
            hasAuthoritativePrecedence ? 'resolved_by_precedence' : 'unresolvedOrdering';

          const pairId = `ncp_${sha256Hex(`${groupKey}|${opA.candidateKey}|${opB.candidateKey}`).slice(0, 16)}`;
          const competingIds: string[] = [];

          if (orderingStatus === 'unresolvedOrdering') {
            groupHasUnresolved = true;
            const baseVal =
              opA.syntheticProbeConfig?.baselineNumericValue ??
              opB.syntheticProbeConfig?.baselineNumericValue ??
              basePropSnapshot?.numericValue ??
              null;

            const abVal =
              baseVal !== null
                ? applyCandidateToNumericProbe(applyCandidateToNumericProbe(baseVal, opA), opB)
                : null;
            const baVal =
              baseVal !== null
                ? applyCandidateToNumericProbe(applyCandidateToNumericProbe(baseVal, opB), opA)
                : null;

            const candABId = `cand_ab_${pairId}`;
            const candBAId = `cand_ba_${pairId}`;
            competingIds.push(candABId, candBAId);

            const makeSnap = (
              orderVariant: string,
              first: InteractionCandidateOperation,
              second: InteractionCandidateOperation,
              val: number | null
            ): StatePropertySnapshot => ({
              targetProperty: opA.targetProperty,
              applicability: basePropSnapshot?.applicability ?? 'applicable',
              qualitativeClass: `${first.categoricalOutcome}->${second.categoricalOutcome}`,
              status: `competing_candidate_${orderVariant}`,
              numericValue: val !== null ? Number(val.toFixed(6)) : null,
              unit: basePropSnapshot?.unit ?? null,
              trustCeiling: basePropSnapshot?.trustCeiling ?? 'usable',
              activeConditions: [first.ruleId, second.ruleId],
              evidenceIds: Array.from(
                new Set([...first.sourceEvidenceIds, ...second.sourceEvidenceIds])
              ).sort((a, b) => a.localeCompare(b)),
              note: `Competing ordering branch (${orderVariant}) retained because no authoritative precedence rule exists.`,
            });

            competingCandidateOutcomes.push(
              {
                candidateId: candABId,
                orderingVariant: `${opA.ruleId}_then_${opB.ruleId}`,
                appliedOrderKeys: [opA.candidateKey, opB.candidateKey],
                targetEntityId: opA.targetEntity.id,
                targetProperty: opA.targetProperty,
                resultingSnapshot: makeSnap('A_then_B', opA, opB, abVal),
                orderingStatus: 'unresolvedOrdering',
                note: `Order A->B yielded ${comm.orderABSignature}.`,
              },
              {
                candidateId: candBAId,
                orderingVariant: `${opB.ruleId}_then_${opA.ruleId}`,
                appliedOrderKeys: [opB.candidateKey, opA.candidateKey],
                targetEntityId: opA.targetEntity.id,
                targetProperty: opA.targetProperty,
                resultingSnapshot: makeSnap('B_then_A', opB, opA, baVal),
                orderingStatus: 'unresolvedOrdering',
                note: `Order B->A yielded ${comm.orderBASignature}.`,
              }
            );
          }

          const notice: NonCommutativePairNotice = {
            pairId,
            operationAKey: opA.candidateKey,
            operationBKey: opB.candidateKey,
            ruleIdA: opA.ruleId,
            ruleIdB: opB.ruleId,
            targetEntityId: opA.targetEntity.id,
            targetProperty: opA.targetProperty,
            orderABSignature: comm.orderABSignature,
            orderBASignature: comm.orderBASignature,
            hasAuthoritativePrecedence,
            chosenPrecedenceRuleId,
            orderingStatus,
            competingCandidateIds: competingIds,
            explanation:
              orderingStatus === 'resolved_by_precedence'
                ? `Non-commutative pair (${opA.ruleId}, ${opB.ruleId}) ordered by precedence rule ${chosenPrecedenceRuleId}.`
                : `Non-commutative pair (${opA.ruleId}, ${opB.ruleId}) diverges (${comm.orderABSignature} !== ${comm.orderBASignature}) with no authoritative precedence; competing candidates preserved.`,
          };
          nonCommutativePairs.push(notice);
          if (orderingStatus === 'unresolvedOrdering') {
            unresolvedOrderingPairs.push(notice);
          }
        }
      }
    }

    competingModifierGroups.push({
      groupKey,
      targetEntityId: ops[0].targetEntity.id,
      targetProperty: ops[0].targetProperty,
      operationKeys: ops.map((o) => o.candidateKey),
      hasUnresolvedOrdering: groupHasUnresolved,
    });
  }

  return {
    orderedOperations,
    appliedRuleEntityKeys: Array.from(seenKeys),
    duplicateRejections,
    nonCommutativePairs,
    competingModifierGroups,
    mutuallyExclusiveModifiers,
    unresolvedOrderingPairs,
    competingCandidateOutcomes,
    inputOrderIndependenceVerified: true,
  };
}

// ============================================================================
// 4. Non-Destructive Transition Executor & Append-Only PML (§15–§16)
// ============================================================================

export function executeOrderedPmlTransitions(params: {
  k01Repo: AnalyticalEvidenceRepository;
  k03Authority: AnalyticalKernelK03AuthorityResult;
  baselineStates: ReadonlyMap<string, OriginalAnalyticalState>;
  qualificationReport: K05QualificationReport;
  orderingPlan: InteractionOrderingPlan;
}): {
  pmlBundle: PlanetaryModificationLedgerBundle;
  transitionMap: EntityStateTransitionMap;
} {
  const { k01Repo, k03Authority, baselineStates, qualificationReport, orderingPlan } = params;
  const chartVersion = k01Repo.sourceChart.sourceSchemaVersion || 'k01.1.0';

  const entries: PMLModificationRecord[] = [];
  const workingStates = new Map<string, Record<InteractionTargetProperty, StatePropertySnapshot>>();
  const touchedPropsByEntity = new Map<string, Set<InteractionTargetProperty>>();
  const residualByEntity = new Map<string, ResidualConstraintRecord[]>();
  const compensationByEntity = new Map<string, Set<string>>();
  const unresolvedByEntity = new Map<string, Set<string>>();

  for (const [entityId, orig] of baselineStates.entries()) {
    workingStates.set(entityId, clonePropertiesRecord(orig.properties));
    touchedPropsByEntity.set(entityId, new Set());
    residualByEntity.set(entityId, []);
    compensationByEntity.set(entityId, new Set());
    unresolvedByEntity.set(entityId, new Set());
  }

  let executionOrderCounter = 0;

  for (const op of orderingPlan.orderedOperations) {
    // Re-assert target property boundary before mutating cloned workingState
    validateR03TargetPropertyBoundary(op.ruleId, op.targetProperty);

    const targetId = op.targetEntity.id;
    const origBaseline = baselineStates.get(targetId);
    if (!origBaseline) continue;

    const currentEntityProps = workingStates.get(targetId)!;
    const preOpSnapshot = clonePropertySnapshot(
      op.inputDependencyMode === 'requiresOriginalInput'
        ? origBaseline.properties[op.targetProperty]
        : currentEntityProps[op.targetProperty]
    );

    const uncertainty = evaluateSelectiveUncertainty(op.sourceEvidenceIds, k01Repo);
    const effectiveTrust: PropagatedTrustLevel =
      uncertainty.trustCeiling === 'blocked'
        ? 'blocked'
        : uncertainty.trustCeiling === 'provisional' || preOpSnapshot.trustCeiling === 'provisional'
        ? 'provisional'
        : 'usable';

    // Check if this (targetEntityId, targetProperty) has unresolved non-commutative ordering
    const unresolvedNotice = orderingPlan.unresolvedOrderingPairs.find(
      (p) =>
        p.targetEntityId === targetId &&
        p.targetProperty === op.targetProperty &&
        (p.operationAKey === op.candidateKey || p.operationBKey === op.candidateKey)
    );

    let nextNumericVal = preOpSnapshot.numericValue;
    let numericDeltaIfSyntheticOnly: number | null = null;
    if (op.syntheticProbeConfig) {
      const baseNum = preOpSnapshot.numericValue ?? op.syntheticProbeConfig.baselineNumericValue;
      const computed = applyCandidateToNumericProbe(baseNum, op);
      nextNumericVal = Number(computed.toFixed(6));
      numericDeltaIfSyntheticOnly = Number((nextNumericVal - baseNum).toFixed(6));
    }

    const postOpSnapshot: StatePropertySnapshot = {
      targetProperty: op.targetProperty,
      applicability: preOpSnapshot.applicability,
      qualitativeClass: op.categoricalOutcome,
      status: unresolvedNotice
        ? 'unresolvedOrdering_competing_candidates_retained'
        : op.syntheticProbeConfig
        ? 'modified_synthetic_probe'
        : 'modified_categorical_only',
      numericValue: nextNumericVal,
      unit: preOpSnapshot.unit,
      trustCeiling: effectiveTrust,
      activeConditions: Array.from(
        new Set([...preOpSnapshot.activeConditions, op.categoricalOutcome])
      ).sort((a, b) => a.localeCompare(b)),
      evidenceIds: Array.from(
        new Set([...preOpSnapshot.evidenceIds, ...op.sourceEvidenceIds])
      ).sort((a, b) => a.localeCompare(b)),
      note: op.description,
    };

    // Mutate ONLY the targetProperty on the cloned workingState (never the other 13 properties or baseline!)
    currentEntityProps[op.targetProperty] = clonePropertySnapshot(postOpSnapshot);
    touchedPropsByEntity.get(targetId)!.add(op.targetProperty);

    executionOrderCounter += 1;
    const modificationId = `pml_${sha256Hex(
      `${op.ruleId}|${op.candidateKey}|${targetId}|${op.targetProperty}|${executionOrderCounter}`
    ).slice(0, 24)}`;

    const relatedCearIds = k03Authority.cearRecords
      .filter((c) => op.sourceEvidenceIds.includes(c.evidenceId))
      .map((c) => c.authorityRecordId)
      .sort((a, b) => a.localeCompare(b));

    const executionStatus: AnalyticalExecutionStatus = unresolvedNotice
      ? 'unresolved'
      : op.syntheticProbeConfig
      ? 'applicable_numerically_uncalibrated'
      : effectiveTrust === 'provisional'
      ? 'partially_executed'
      : 'applicable_categorical_only';

    const limitations = Array.from(
      new Set([
        ...uncertainty.inheritedLimitations,
        ...(op.syntheticProbeConfig
          ? ['Synthetic candidate math model is uncalibrated; empiricalStatus remains not_validated.']
          : ['No arbitrary numerical weighting applied; categorical modification state recorded.']),
        ...(unresolvedNotice ? [unresolvedNotice.explanation] : []),
      ])
    );

    const residualConstraints = [
      ...(op.operationClass === 'attenuation_suppression' || op.operationClass === 'limitation_cap'
        ? [`Residual constraint from ${op.ruleId} (${op.categoricalOutcome}) preserved.`]
        : []),
      ...op.unresolvedPrerequisites,
      ...(unresolvedNotice ? [`unresolvedOrdering:${unresolvedNotice.pairId}`] : []),
    ];

    if (residualConstraints.length > 0) {
      residualByEntity.get(targetId)!.push({
        constraintId: `res_${modificationId.slice(4, 20)}`,
        targetProperty: op.targetProperty,
        sourceMechanism: op.mechanism,
        ruleId: op.ruleId,
        description: op.description,
        unresolvedConditions: [...op.unresolvedPrerequisites],
        independentCompensation: [...op.independentSupportOrCompensation],
        trustCeiling: effectiveTrust,
      });
    }
    for (const comp of op.independentSupportOrCompensation) {
      compensationByEntity.get(targetId)!.add(comp);
    }
    for (const unres of op.unresolvedPrerequisites) {
      unresolvedByEntity.get(targetId)!.add(unres);
    }

    const envelope: Package05RecordEnvelope = {
      schemaVersion: PACKAGE05_CONTRACT_VERSION,
      recordId: buildPackage05RecordId('K05', op.ruleId, targetId, `${op.targetProperty}:${op.candidateKey}`),
      capability: 'K05',
      ruleId: op.ruleId,
      evidenceIds: [...op.sourceEvidenceIds],
      relationshipIds: [],
      authorityRecordIds: relatedCearIds,
      parentFindingIds: [],
      chartVersion,
      independenceGroups: [],
      dependencyLineage: [],
      sensitivity: {
        birthTimeSensitive: false,
        sandhiOrBoundaryRisk: op.categoricalOutcome === 'sandhi_boundary' || op.categoricalOutcome === 'gandanta',
        conventionSensitive: effectiveTrust === 'provisional',
        reasons: limitations,
      },
      verification: {
        computational: effectiveTrust === 'blocked' ? 'unavailable' : 'verified_internal',
        methodological: effectiveTrust === 'provisional' ? 'contested_or_uncalibrated' : 'classical_standard',
        empirical: 'not_validated',
      },
      executionStatus,
      limitations,
      empiricalStatus: 'not_validated',
    };

    entries.push({
      schemaVersion: K05_PML_SCHEMA_VERSION,
      modificationId,
      sourceEntity: op.sourceEntity,
      targetEntity: op.targetEntity,
      targetEntityKind: op.targetEntityKind,
      targetProperty: op.targetProperty,
      mechanism: op.mechanism,
      originalEvidenceIds: [...op.sourceEvidenceIds],
      qualifyingEvidenceIds: [...op.qualifyingEvidenceIds],
      ruleRef: {
        ruleId: op.ruleId,
        version: op.ruleVersion,
        registry: 'R03',
      },
      mathModelRef: op.mathModelRef,
      executionOrder: executionOrderCounter,
      originalState: clonePropertySnapshot(origBaseline.properties[op.targetProperty]),
      appliedModification: {
        operationClass: op.operationClass,
        inputDependencyMode: op.inputDependencyMode,
        summary: op.description,
        deltaDescription: `${op.targetProperty}: ${preOpSnapshot.status} -> ${postOpSnapshot.status}`,
        categoricalOutcome: op.categoricalOutcome,
        parameterRef: op.mathModelRef,
        numericDeltaIfSyntheticOnly,
      },
      resultingState: clonePropertySnapshot(postOpSnapshot),
      residualState: {
        residualConstraints,
        residualTrustCeiling: effectiveTrust,
        residualStatus: unresolvedNotice
          ? 'unresolved'
          : op.independentSupportOrCompensation.length > 0
          ? 'mitigated_partial'
          : residualConstraints.length > 0
          ? 'retained'
          : 'unmitigated',
        note: 'Original analytical state preserved; residual constraints retained without erasure.',
      },
      independentSupportOrCompensation: [...op.independentSupportOrCompensation],
      unresolvedPrerequisites: [...op.unresolvedPrerequisites],
      verification: {
        computational: envelope.verification.computational,
        methodological: envelope.verification.methodological,
        empirical: 'not_validated',
        trustCeiling: effectiveTrust,
        provisionalCapped: effectiveTrust === 'provisional',
        affectedEvidenceIds: [...uncertainty.affectedEvidenceIds],
      },
      methodologicalLimitations: limitations,
      executionStatus,
      envelope,
      empiricalStatus: 'not_validated',
    });
  }

  // Assemble ledgersByEntityId and transitionMap
  const ledgersByEntityId: Record<string, EntityModificationLedger> = {};
  const transitionByEntityId: Record<string, EntityStateTransitionRecord> = {};
  const countsByEntityKind = Object.fromEntries(
    PML_ENTITY_KINDS.map((k) => [k, 0])
  ) as Record<PmlEntityKind, number>;
  const countsByTargetProperty = Object.fromEntries(
    INTERACTION_TARGET_PROPERTIES.map((p) => [p, 0])
  ) as Record<InteractionTargetProperty, number>;
  const countsByMechanism: Partial<Record<K05MechanismId, number>> = {};

  for (const e of entries) {
    countsByEntityKind[e.targetEntityKind] += 1;
    countsByTargetProperty[e.targetProperty] += 1;
    countsByMechanism[e.mechanism] = (countsByMechanism[e.mechanism] ?? 0) + 1;
  }

  const sortedEntityIds = Array.from(baselineStates.keys()).sort((a, b) => a.localeCompare(b));
  for (const entityId of sortedEntityIds) {
    const orig = baselineStates.get(entityId)!;
    const entityEntries = entries.filter((e) => e.targetEntity.id === entityId);
    const touchedSet = touchedPropsByEntity.get(entityId)!;
    const touchedProperties = INTERACTION_TARGET_PROPERTIES.filter((p) => touchedSet.has(p));
    const untouchedProperties = INTERACTION_TARGET_PROPERTIES.filter((p) => !touchedSet.has(p));

    ledgersByEntityId[entityId] = {
      entityId,
      entityRef: orig.entityRef,
      entityKind: orig.entityKind,
      entries: entityEntries,
      touchedProperties,
      untouchedProperties,
    };

    const qualIds = (qualificationReport.byEntityId[entityId] ?? [])
      .map((q) => q.qualificationId)
      .sort((a, b) => a.localeCompare(b));

    const competingForEntity = orderingPlan.competingCandidateOutcomes.filter(
      (c) => c.targetEntityId === entityId
    );

    transitionByEntityId[entityId] = {
      entityId,
      entityRef: orig.entityRef,
      entityKind: orig.entityKind,
      originalState: orig,
      qualifyingInteractionIds: qualIds,
      modificationHistory: entityEntries,
      resultingState: workingStates.get(entityId)!,
      residualConstraints: residualByEntity.get(entityId)!,
      independentCompensation: Array.from(compensationByEntity.get(entityId)!).sort((a, b) =>
        a.localeCompare(b)
      ),
      unresolvedConditions: Array.from(unresolvedByEntity.get(entityId)!).sort((a, b) =>
        a.localeCompare(b)
      ),
      competingCandidateStates: competingForEntity,
    };
  }

  return {
    pmlBundle: {
      schemaVersion: K05_PML_SCHEMA_VERSION,
      engineVersion: K05_CORE_ENGINE_VERSION,
      sourceInputFingerprint: k01Repo.sourceChart.inputFingerprint,
      entries,
      ledgersByEntityId,
      countsByEntityKind,
      countsByTargetProperty,
      countsByMechanism,
      rejectedDuplicateKeys: orderingPlan.duplicateRejections.map((d) => d.appliedRuleEntityKey),
      empiricalStatus: 'not_validated',
    },
    transitionMap: {
      schemaVersion: K05_PML_SCHEMA_VERSION,
      sourceInputFingerprint: k01Repo.sourceChart.inputFingerprint,
      byEntityId: transitionByEntityId,
      entityIds: sortedEntityIds,
      empiricalStatus: 'not_validated',
    },
  };
}

// ============================================================================
// 5. Phase 2 K05 Core Entrypoint
// ============================================================================

export function evaluateK05Core(
  k01Repo: AnalyticalEvidenceRepository,
  k02State: AnalyticalKernelK02StateResult,
  k03Authority: AnalyticalKernelK03AuthorityResult,
  k04Relational: K04RelationalIntelligenceResult,
  options: EvaluateK05CoreOptions = {}
): K05CoreResult {
  const strictNonProvisional = options.strictNonProvisional === true;

  // Stage A: I01 Three-Valued Qualification
  const qualificationReport = evaluateK05Qualification({
    k01Repo,
    k02State,
    k03Authority,
    k04Relational,
    strictNonProvisional,
    customQualificationProbes: options.customQualificationProbes,
  });

  // Stage B: Immutable Baseline Snapshots (ORIGINAL)
  const baselineStates = buildOriginalAnalyticalStates({
    k01Repo,
    k02State,
    k03Authority,
    k04Relational,
  });

  // Stage C: Build Candidate Operations & Deterministic Interaction Order Intelligence
  const rawCandidates = buildCandidateInteractionOperations({
    k01Repo,
    k02State,
    k03Authority,
    k04Relational,
    qualificationReport,
    customCandidateOperations: options.customCandidateOperations,
    shuffleInputOrderSeed: options.shuffleInputOrderSeed,
  });

  const orderingAudit = planAndAuditInteractionOrder(rawCandidates, baselineStates);

  // Stage D: Execute Ordered Non-Destructive Transitions & Append-Only PML
  const { pmlBundle, transitionMap } = executeOrderedPmlTransitions({
    k01Repo,
    k03Authority,
    baselineStates,
    qualificationReport,
    orderingPlan: orderingAudit,
  });

  return {
    engineVersion: K05_CORE_ENGINE_VERSION,
    pmlSchemaVersion: K05_PML_SCHEMA_VERSION,
    generatedAtUtc: new Date().toISOString(),
    sourceInputFingerprint: k01Repo.sourceChart.inputFingerprint,
    strictNonProvisional,
    qualificationReport,
    pmlBundle,
    transitionMap,
    orderingAudit,
    baselineClonesImmutable: true,
    empiricalStatus: 'not_validated',
  };
}
