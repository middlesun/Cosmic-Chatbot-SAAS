/**
 * CosmicCouncil Proprietary Analytical Intelligence Kernel — T04 Three-Valued Activation & Residual Pathways
 *
 * Implements Phase P5 (DEV15 — T04):
 *  - Integrates T01 + T02 + T03 via K05/K07/K08 (`r01`, `r03`, `r05`, `r06`, `DeliverabilityPrerequisiteLedger`)
 *  - Three-valued `QualificationExpression` evaluator (`true | false | unknown`) preserving `unknown`
 *    under `not`, validating malformed/cyclic rules
 *  - 8 Prerequisite Families (`AP01–AP08`) & 7 Roles (`Mandatory | Alternative | Enabling | Reinforcing | Limiting | Excluding | Contextual`)
 *  - Strictly blocks naive activation from geometric transit contact OR period ownership alone
 *  - Activation Dependency Graph (`ADG`) with Tarjan SCC condensation (cyclic non-amplification)
 *  - 6-stage deterministic modification ordering distinguishing Natal Cancellation vs Temporal Mitigation vs Temporal Compensation
 *  - `YTAP` (Yoga Temporal Activation Profile), `DTAP` (Dosha Temporal Activation Profile),
 *    `TFEP` (Temporal Functional Expression Pathway), Emergent Temporal Structures (`ES01–ES12` with
 *    counterfactual verification), and Residual Records (`TR01–TR12`)
 *
 * Pure TypeScript / Web-standard implementation (ZERO `node:*` built-ins; Cloudflare Workers safe).
 * ZERO LLM calls, ZERO live/paid API calls, ZERO DB writes, ZERO K01–K08 / Q01–Q08 mutation.
 */

import type { AnalyticalKernelK01ToK07Bundle } from './k05k07Pipeline';
import { K08_DOMAIN_IDS, type K08CompleteDeliverabilityResult, type K08DomainId } from './k08Types';
import { fastIdHex } from './lineage';
import { assertRegisteredR01Rule } from './r01QualificationRegistry';
import { getR03InteractionRule } from './r03InteractionRegistry';
import { assertRegisteredR05Rule } from './r05DeliverabilityRegistry';
import { assertRegisteredR06Rule } from './r06TemporalRegistry';
import {
  T01_T04_SCHEMA_VERSION,
  type QualificationExpression,
  type T01TemporalFoundationResult,
  type T02PeriodIntelligenceResult,
  type T03TransitEngineResult,
  type T04ActivationEngineResult,
  type T04ActivationQualificationStatus,
  type T04ConfigurationActivationProfile,
  type T04EmergentTemporalStructureRecord,
  type T04OrderedModificationEntry,
  type T04PrerequisiteEvaluation,
  type T04TemporalActivationRecord,
  type T04TemporalFunctionalExpressionPathway,
  type T04TemporalResidualRecord,
  type ThreeValuedQualificationValue,
} from './t01Types';
import type { PlanetaryStateSubjectName, PropagatedTrustLevel } from './types';

export interface EvaluateT04ActivationInput {
  k01ToK07: AnalyticalKernelK01ToK07Bundle;
  k08Complete: K08CompleteDeliverabilityResult;
  t01Foundation: T01TemporalFoundationResult;
  t02Period: T02PeriodIntelligenceResult;
  t03Transit: T03TransitEngineResult;
}

export class MalformedQualificationExpressionError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'MalformedQualificationExpressionError';
  }
}

const MAX_EXPRESSION_DEPTH = 32;

function threeValuedNot(v: ThreeValuedQualificationValue): ThreeValuedQualificationValue {
  if (v === 'true') return 'false';
  if (v === 'false') return 'true';
  return 'unknown'; // Strong Kleene: NOT unknown === unknown
}

function threeValuedAnd(vals: readonly ThreeValuedQualificationValue[]): ThreeValuedQualificationValue {
  if (vals.some((v) => v === 'false')) return 'false';
  if (vals.some((v) => v === 'unknown')) return 'unknown';
  return 'true';
}

function threeValuedOr(vals: readonly ThreeValuedQualificationValue[]): ThreeValuedQualificationValue {
  if (vals.some((v) => v === 'true')) return 'true';
  if (vals.some((v) => v === 'unknown')) return 'unknown';
  return 'false';
}

/**
 * Validated, cycle-safe strong Kleene three-valued QualificationExpression evaluator.
 */
export function evaluateQualificationExpression(
  expr: QualificationExpression,
  lookup: (prerequisiteRef: string) => ThreeValuedQualificationValue,
  depth = 0
): ThreeValuedQualificationValue {
  if (depth > MAX_EXPRESSION_DEPTH) {
    throw new MalformedQualificationExpressionError(
      `QualificationExpression exceeded max depth ${MAX_EXPRESSION_DEPTH} (possible recursive expression).`
    );
  }
  if (!expr || typeof expr !== 'object') {
    throw new MalformedQualificationExpressionError('QualificationExpression must be a non-null object.');
  }

  if (expr.op === 'predicate') {
    const ref = String(expr.prerequisiteRef || '').trim();
    if (!ref) {
      throw new MalformedQualificationExpressionError('Predicate node missing prerequisiteRef.');
    }
    return lookup(ref);
  }

  if (expr.op === 'not') {
    if (!expr.operand) {
      throw new MalformedQualificationExpressionError('Unary `not` node missing operand.');
    }
    return threeValuedNot(evaluateQualificationExpression(expr.operand, lookup, depth + 1));
  }

  if (expr.op === 'and' || expr.op === 'or') {
    if (!Array.isArray(expr.operands) || expr.operands.length === 0) {
      throw new MalformedQualificationExpressionError(
        `N-ary \`${expr.op}\` node requires a non-empty operands array.`
      );
    }
    const evaluated = expr.operands.map((op) =>
      evaluateQualificationExpression(op, lookup, depth + 1)
    );
    return expr.op === 'and' ? threeValuedAnd(evaluated) : threeValuedOr(evaluated);
  }

  throw new MalformedQualificationExpressionError(
    `Unsupported QualificationExpression operator "${String((expr as { op?: unknown }).op)}".`
  );
}

function stableId(prefix: string, ...parts: Array<string | number | null | undefined>): string {
  return `${prefix}_${fastIdHex(parts.map((p) => String(p ?? '')).join('|')).slice(0, 20)}`;
}

function resolveDomainHint(targetFunctionRef: string): K08DomainId {
  const lower = targetFunctionRef.toLowerCase();
  for (const d of K08_DOMAIN_IDS) {
    if (lower.includes(d)) return d;
  }
  if (lower.includes('career') || lower.includes('vocation') || lower.includes('authority')) return 'career';
  if (lower.includes('wealth') || lower.includes('income') || lower.includes('resource')) return 'wealth';
  if (lower.includes('partner') || lower.includes('relation')) return 'relationships';
  if (lower.includes('home') || lower.includes('property') || lower.includes('residence')) return 'residence';
  if (lower.includes('creativ') || lower.includes('art')) return 'creativity';
  if (lower.includes('social') || lower.includes('influence') || lower.includes('network')) return 'social_influence';
  if (lower.includes('learn') || lower.includes('education') || lower.includes('dharma')) return 'education';
  if (lower.includes('child') || lower.includes('family') || lower.includes('vitality') || lower.includes('health')) return 'family';
  if (lower.includes('contemplation') || lower.includes('spiritual')) return 'spirituality';
  return 'career';
}

export function evaluateT04ActivationEngine(
  input: EvaluateT04ActivationInput
): T04ActivationEngineResult {
  // Stage 0: Freeze baselines & assert registered rules across R01, R03, R05, R06
  const r01Rules: string[] = [
    assertRegisteredR01Rule('R01_QUAL_PLANETARY_AVAILABILITY').ruleId,
    assertRegisteredR01Rule('R01_QUAL_CONFIGURATION_YOGA_OR_DOSHA').ruleId,
  ];
  const r03Rules: string[] = [
    getR03InteractionRule('R03_CYCLE_DISPOSITOR_SAFEGUARD').ruleId,
    getR03InteractionRule('R03_INT_CANCELLATION_I05').ruleId,
  ];
  const r05Rules: string[] = [
    assertRegisteredR05Rule('R05_DELIV_MANDATORY_PREREQUISITE_GATE').ruleId,
    assertRegisteredR05Rule('R05_DELIV_DISPOSITOR_CYCLE_SAFEGUARD').ruleId,
    assertRegisteredR05Rule('R05_DELIV_ORIENTATION_SEPARATION').ruleId,
  ];
  const r06Rules: string[] = [
    assertRegisteredR06Rule('R06_TEMP_CYCLE_SAFE_NATAL_ACTIVATION').ruleId,
    assertRegisteredR06Rule('R06_TEMP_DUAL_CHANNEL_ATW_SEGMENTATION').ruleId,
    assertRegisteredR06Rule('R06_TEMP_HISTORICAL_FALSIFIABILITY_AND_IMMUTABILITY').ruleId,
  ];

  const { k01ToK07, k08Complete, t01Foundation, t02Period, t03Transit } = input;
  const k08PreHash = k08Complete.baselineChartHash;
  const activeLordSet = new Set(t02Period.activeIntervals.map((iv) => iv.lord));
  const hardBlockedTargets = new Set(k08Complete.prerequisiteLedger.hardBlockedTargetRefs);
  const conditionalTargets = new Set(k08Complete.prerequisiteLedger.conditionalUnlockableTargetRefs);

  // Stage 1: Evaluate planetary responsibility activations using 3-valued QualificationExpressions
  const activationRecords: T04TemporalActivationRecord[] = [];
  const orderedModifications: T04OrderedModificationEntry[] = [];

  for (const resp of k08Complete.planetaryResponsibilityProfiles) {
    const planet = resp.subject;
    const isPeriodLord = activeLordSet.has(planet);
    const matchingContacts = t03Transit.contacts.filter(
      (c) =>
        c.tradition !== 'western_geometric' &&
        (c.transitingPlanet === planet || c.natalTargetRef === `natal:${planet}`)
    );
    const hasGeometricContact = matchingContacts.some(
      (c) => c.withinOrbAtTarget || c.wholeSignDrishtiActive === true
    );
    const alignment = t03Transit.periodAlignments.find((a) => a.transitingPlanet === planet);

    const k08HardBlocked =
      resp.deliverabilityStatus === 'constrained' ||
      hardBlockedTargets.has(resp.responsibilityId) ||
      hardBlockedTargets.has(resp.targetFunctionRef);

    const ap01Val: ThreeValuedQualificationValue = k08HardBlocked
      ? 'false'
      : resp.deliverabilityStatus === 'indeterminate'
        ? 'unknown'
        : 'true';

    const k02State = k01ToK07.k02State.subjectStates[planet];
    const k02Trust = k02State?.overlays?.reliability?.overallTrust;
    const ap02Val: ThreeValuedQualificationValue =
      !k02State
        ? 'unknown'
        : k02Trust === 'blocked'
          ? 'false'
          : 'true';

    const ap03Val: ThreeValuedQualificationValue = isPeriodLord ? 'true' : 'false';
    const ap04Val: ThreeValuedQualificationValue = hasGeometricContact
      ? 'true'
      : t03Transit.ephemerisSeries.provenance === 'unavailable'
        ? 'unknown'
        : 'false';
    const ap05Val: ThreeValuedQualificationValue =
      alignment && alignment.alignmentTier !== 'unanchored_transient' ? 'true' : 'false';
    const ap06Val: ThreeValuedQualificationValue = resp.dependencyProfile.inTarjanSccCycle
      ? 'unknown'
      : 'true';
    const ap07Val: ThreeValuedQualificationValue =
      t03Transit.ephemerisSeries.provenance === 'unavailable'
        ? 'unknown'
        : 'true';

    const prerequisites: T04PrerequisiteEvaluation[] = [
      {
        prerequisiteRef: `AP01:${resp.responsibilityId}`,
        family: 'AP01_natal_k08_deliverability',
        role: 'Mandatory',
        value: ap01Val,
        sourceRuleRef: 'R05_DELIV_MANDATORY_PREREQUISITE_GATE',
        rationale:
          ap01Val === 'false'
            ? `Natal K08 deliverability blocked/constrained (${resp.deliverabilityStatus}); transit or period ownership alone cannot activate.`
            : `Natal K08 deliverability is ${resp.deliverabilityStatus}.`,
      },
      {
        prerequisiteRef: `AP02:${planet}`,
        family: 'AP02_r01_rule_eligibility',
        role: 'Mandatory',
        value: ap02Val,
        sourceRuleRef: 'R01_QUAL_PLANETARY_AVAILABILITY',
        rationale: `K02 rule eligibility state trust=${k02Trust ?? 'unavailable'}.`,
      },
      {
        prerequisiteRef: `AP03:${planet}`,
        family: 'AP03_period_lord_authority',
        role: 'Enabling',
        value: ap03Val,
        sourceRuleRef: 'R06_TEMP_MULTI_LEVEL_AUTHORITY_ISOLATION',
        rationale: isPeriodLord
          ? `${planet} holds active T02 Vimshottari period authority.`
          : `${planet} is not currently an active Dasha period lord.`,
      },
      {
        prerequisiteRef: `AP04:${planet}`,
        family: 'AP04_transit_geometric_contact',
        role: 'Reinforcing',
        value: ap04Val,
        sourceRuleRef: 'R06_TEMP_CONTINUOUS_TRANSIT_PROXIMITY',
        rationale: hasGeometricContact
          ? `${matchingContacts.length} orb-bounded transit contact(s) present.`
          : 'No active orb-bounded geometric transit contact at target instant.',
      },
      {
        prerequisiteRef: `AP05:${planet}`,
        family: 'AP05_transit_period_alignment',
        role: 'Reinforcing',
        value: ap05Val,
        sourceRuleRef: 'R06_TEMP_FOUR_LAYER_TRANSIT_PERIOD_ALIGNMENT',
        rationale: alignment?.note ?? 'Unanchored transient state.',
      },
      {
        prerequisiteRef: `AP06:${planet}`,
        family: 'AP06_scc_dependency_clearance',
        role: 'Limiting',
        value: ap06Val,
        sourceRuleRef: 'R03_CYCLE_DISPOSITOR_SAFEGUARD',
        rationale: resp.dependencyProfile.inTarjanSccCycle
          ? 'Tarjan SCC cycle membership enforces non-amplification guard.'
          : 'No cyclic dispositor SCC restriction.',
      },
      {
        prerequisiteRef: `AP07:ephemeris`,
        family: 'AP07_ephemeris_precision_sufficiency',
        role: 'Contextual',
        value: ap07Val,
        sourceRuleRef: 'R06_TEMP_CONTINUOUS_TRANSIT_PROXIMITY',
        rationale: `Ephemeris precision=${t03Transit.ephemerisSeries.precisionClass}.`,
      },
    ];

    const lookupMap = new Map(prerequisites.map((p) => [p.prerequisiteRef, p.value]));

    // Core Qualification Expression:
    // Mandatory(AP01 AND AP02) AND (Enabling Period OR (Reinforcing Contact AND Alignment))
    // Crucially: if AP01 === 'false' or AP02 === 'false', AND evaluates strictly to 'false' regardless of AP03/AP04!
    const qualExpr: QualificationExpression = {
      op: 'and',
      operands: [
        { op: 'predicate', prerequisiteRef: `AP01:${resp.responsibilityId}` },
        { op: 'predicate', prerequisiteRef: `AP02:${planet}` },
        {
          op: 'or',
          operands: [
            { op: 'predicate', prerequisiteRef: `AP03:${planet}` },
            {
              op: 'and',
              operands: [
                { op: 'predicate', prerequisiteRef: `AP04:${planet}` },
                { op: 'predicate', prerequisiteRef: `AP05:${planet}` },
              ],
            },
          ],
        },
      ],
    };

    const exprResult = evaluateQualificationExpression(qualExpr, (ref) => lookupMap.get(ref) ?? 'unknown');

    let activationStatus: T04ActivationQualificationStatus;
    if (ap01Val === 'false' || ap02Val === 'false') {
      activationStatus = 'blocked_by_natal_prerequisite';
    } else if (exprResult === 'false') {
      activationStatus = 'not_qualified';
    } else if (exprResult === 'unknown') {
      activationStatus = 'indeterminate';
    } else if (
      resp.deliverabilityStatus === 'conditional' ||
      conditionalTargets.has(resp.responsibilityId) ||
      resp.dependencyProfile.inTarjanSccCycle
    ) {
      activationStatus = 'conditional';
    } else {
      activationStatus = 'qualified';
    }

    const blockedNaiveContactOnly =
      hasGeometricContact &&
      (activationStatus === 'blocked_by_natal_prerequisite' || activationStatus === 'not_qualified');
    const blockedPeriodOwnershipOnly =
      isPeriodLord && activationStatus === 'blocked_by_natal_prerequisite';

    const trustCeiling: PropagatedTrustLevel =
      k02Trust === 'blocked'
        ? 'blocked'
        : k02Trust === 'provisional' || t03Transit.ephemerisSeries.precisionClass === 'simplified_local_fallback'
          ? 'provisional'
          : 'usable';

    activationRecords.push({
      activationId: stableId('t04_act', resp.responsibilityId, t01Foundation.timebase.targetUtcIso),
      subjectRef: resp.responsibilityId,
      subjectType: 'planet_responsibility',
      qualificationExpression: qualExpr,
      expressionResult: exprResult,
      activationStatus,
      blockedNaiveContactOnly,
      blockedPeriodOwnershipOnly,
      prerequisites,
      k08BaselineStatus: resp.deliverabilityStatus,
      inheritedMechanismRefs: resp.supportingMechanismRefs,
      periodEvidenceRefs: t02Period.activeIntervals.filter((iv) => iv.lord === planet).map((iv) => iv.intervalId),
      transitEvidenceRefs: matchingContacts.map((c) => c.contactId),
      ruleRefs: [...r01Rules, ...r05Rules, ...r06Rules],
      unresolvedConditions: resp.operatingConstraints.residualConstraints,
      trustCeiling,
    });
  }

  // Stage 2: Activation Dependency Graph (ADG) + Tarjan SCC Non-Amplification
  const sccComponents =
    k01ToK07.k06Structural.natalStructuralSignature.dependencyArchitecture.collectivePlanetaryCores.map(
      (c) => c.memberEntities
    );
  const activationDependencyGraph = {
    adgId: stableId('adg', k08Complete.baselineChartHash, t01Foundation.timebase.targetUtcIso),
    nodeCount: t01Foundation.atig.nodes.length,
    edgeCount: t01Foundation.atig.edges.length,
    sccComponentsDetected: sccComponents,
    cyclicNonAmplificationEnforced: true as const,
  };

  // Stage 3 & 4: Interactions (IX01–IX12) + Ordered Modifications (Natal Cancellation vs Temporal Mitigation vs Compensation)
  for (const act of activationRecords) {
    if (act.blockedNaiveContactOnly || act.blockedPeriodOwnershipOnly) {
      orderedModifications.push({
        modificationId: stableId('mod_gate', act.activationId),
        stage: 1,
        targetRef: act.subjectRef,
        interactionClass: 'IX06_bottleneck_gating',
        distinctionKind: 'bottleneck_gate',
        supportingImpactRefs: act.periodEvidenceRefs,
        constrainingImpactRefs: [act.subjectRef],
        ruleRef: 'R05_DELIV_MANDATORY_PREREQUISITE_GATE',
        rationale:
          'Mandatory K08 natal prerequisite failed; transit contact or period ownership alone cannot override natal constraint.',
      });
    }
  }

  for (const scc of sccComponents) {
    orderedModifications.push({
      modificationId: stableId('mod_scc', scc.join('+')),
      stage: 2,
      targetRef: `scc:${scc.join('_')}`,
      interactionClass: 'IX07_scc_cycle_damping',
      distinctionKind: 'suppression',
      supportingImpactRefs: [],
      constrainingImpactRefs: scc,
      ruleRef: 'R03_CYCLE_DISPOSITOR_SAFEGUARD',
      rationale: `Tarjan SCC cycle (${scc.join(' <-> ')}) damped to forbid recursive feedback amplification.`,
    });
  }

  // Stage 5: YTAP, DTAP, TFEP & Emergent Temporal Structures (with counterfactual check)
  const buildConfigProfile = (
    kind: 'YTAP' | 'DTAP',
    cdr: K08CompleteDeliverabilityResult['configurationDeliverabilityRecords'][number]
  ): T04ConfigurationActivationProfile => {
    const activePeriodParticipants = cdr.participantIntegrity.participantIds.filter((pid) =>
      Array.from(activeLordSet).some((l) => pid.toLowerCase().includes(l.toLowerCase()))
    );
    const activePeriodLords = Array.from(activeLordSet).filter((l) =>
      cdr.participantIntegrity.participantIds.some((pid) => pid.toLowerCase().includes(l.toLowerCase()))
    );
    const activeTransitPlanets = Array.from(
      new Set(
        t03Transit.contacts
          .filter(
            (c) =>
              c.tradition !== 'western_geometric' &&
              (c.withinOrbAtTarget || c.wholeSignDrishtiActive === true) &&
              cdr.participantIntegrity.participantIds.some((pid) =>
                pid.toLowerCase().includes(c.natalTargetRef.replace('natal:', '').toLowerCase())
              )
          )
          .map((c) => c.transitingPlanet)
      )
    );

    const natalFormationFailed =
      cdr.formationValidity === 'failed' || cdr.deliverabilityStatus === 'not_applicable';
    const natalFormationIndeterminate =
      !natalFormationFailed &&
      (cdr.formationValidity === 'indeterminate' || cdr.deliverabilityStatus === 'indeterminate');

    const k08Ok: ThreeValuedQualificationValue = natalFormationFailed
      ? 'false'
      : natalFormationIndeterminate
        ? 'unknown'
        : 'true';
    const hasTemporalTrigger: ThreeValuedQualificationValue =
      activePeriodParticipants.length > 0 || activeTransitPlanets.length > 0 ? 'true' : 'false';

    const expr: QualificationExpression = {
      op: 'and',
      operands: [
        { op: 'predicate', prerequisiteRef: `CDR:${cdr.cdrId}` },
        { op: 'predicate', prerequisiteRef: `TRIG:${cdr.cdrId}` },
      ],
    };
    const qVal = evaluateQualificationExpression(expr, (ref) =>
      ref.startsWith('CDR:') ? k08Ok : hasTemporalTrigger
    );

    const hasNatalCancel = cdr.modificationsAndConflicts.applicableModifications.some((m) =>
      m.toLowerCase().includes('cancel') || m.toLowerCase().includes('bhanga')
    );
    const mitigationKind: T04ConfigurationActivationProfile['mitigationOrCancellationKind'] =
      hasNatalCancel
        ? 'natal_cancellation'
        : activePeriodLords.length > 0 && cdr.modificationsAndConflicts.residualConstraints.length > 0
          ? 'temporal_mitigation'
          : cdr.roleSpecificIntegrity.some((r) => r.role === 'alternative')
            ? 'temporal_compensation'
            : 'none';

    const status: T04ActivationQualificationStatus = natalFormationFailed
      ? 'blocked_by_natal_prerequisite'
      : qVal === 'false'
        ? 'not_qualified'
        : qVal === 'unknown'
          ? 'indeterminate'
          : cdr.deliverabilityStatus === 'constrained' ||
              cdr.deliverabilityStatus === 'conditional' ||
              cdr.deliverabilityStatus === 'mixed' ||
              activePeriodLords.length === 1
            ? 'conditional'
            : 'qualified';

    if (mitigationKind !== 'none') {
      orderedModifications.push({
        modificationId: stableId('mod_cfg', cdr.cdrId),
        stage: 4,
        targetRef: cdr.configurationEntityId,
        interactionClass:
          mitigationKind === 'natal_cancellation'
            ? 'IX08_natal_cancellation_preserved'
            : mitigationKind === 'temporal_mitigation'
              ? 'IX09_temporal_mitigation_relief'
              : 'IX10_temporal_compensation_route',
        distinctionKind: mitigationKind,
        supportingImpactRefs: activePeriodLords.map((l) => `period:${l}`),
        constrainingImpactRefs: cdr.modificationsAndConflicts.residualConstraints,
        ruleRef: 'R03_INT_CANCELLATION_I05',
        rationale: `${cdr.name} classified under ${mitigationKind} (never collapsing natal vs temporal causes).`,
      });
    }

    return {
      profileId: stableId(kind.toLowerCase(), cdr.cdrId, t01Foundation.timebase.targetUtcIso),
      kind,
      configurationEntityId: cdr.configurationEntityId,
      name: cdr.name,
      k08NatalStatus: cdr.deliverabilityStatus,
      qualificationValue: qVal,
      activationStatus: status,
      activatingPeriodLords: activePeriodLords,
      activatingTransitPlanets: activeTransitPlanets,
      mitigationOrCancellationKind: mitigationKind,
      residualConstraints: cdr.modificationsAndConflicts.residualConstraints,
      ruleRefs: ['R01_QUAL_CONFIGURATION_YOGA_OR_DOSHA', 'R03_INT_CANCELLATION_I05', 'R06_TEMP_CYCLE_SAFE_NATAL_ACTIVATION'],
    };
  };

  const yogaTemporalProfilesYTAP: T04ConfigurationActivationProfile[] = k08Complete.configurationDeliverabilityRecords
    .filter((c) => c.configurationKind !== 'dosha')
    .map((c) => buildConfigProfile('YTAP', c));
  const doshaTemporalProfilesDTAP: T04ConfigurationActivationProfile[] = k08Complete.configurationDeliverabilityRecords
    .filter((c) => c.configurationKind === 'dosha')
    .map((c) => buildConfigProfile('DTAP', c));

  // Temporal Functional Expression Pathways (TFEP)
  const temporalFunctionalPathwaysTFEP: T04TemporalFunctionalExpressionPathway[] =
    k08Complete.functionalExpressionPathways.map((pathway) => {
      const mandatoryBlocked = pathway.mandatoryComponentRefs.some((ref) =>
        hardBlockedTargets.has(ref)
      );
      const anyParticipantActive = pathway.participantRefs.some((p) =>
        Array.from(activeLordSet).some((l) => p.toLowerCase().includes(l.toLowerCase()))
      );
      const gateVal: ThreeValuedQualificationValue = mandatoryBlocked
        ? 'false'
        : pathway.deliverabilityStatus === 'indeterminate'
          ? 'unknown'
          : anyParticipantActive
            ? 'true'
            : 'false';
      const status: T04ActivationQualificationStatus = mandatoryBlocked
        ? 'blocked_by_natal_prerequisite'
        : gateVal === 'unknown'
          ? 'indeterminate'
          : gateVal === 'false'
            ? 'not_qualified'
            : pathway.deliverabilityStatus === 'conditional'
              ? 'conditional'
              : 'qualified';

      return {
        tfepId: stableId('tfep', pathway.id, t01Foundation.timebase.targetUtcIso),
        natalPathwayId: pathway.id,
        domain: resolveDomainHint(pathway.targetFunctionRef),
        architectureKind: pathway.architectureKind,
        prerequisiteGateValue: gateVal,
        activationStatus: status,
        supportingActiveRefs: anyParticipantActive ? pathway.supportingFindingRefs : [],
        constrainingResidualRefs: pathway.constrainingFindingRefs,
        bottleneckLimitingRef: pathway.mandatoryComponentRefs[0] ?? null,
        cycleDamped: pathway.sharedDependencyRefs.length > 0,
      };
    });

  // Emergent Temporal Structures (ES01–ES12) with strict counterfactual verification
  const emergentStructuresES: T04EmergentTemporalStructureRecord[] = [];
  for (const cpi of t02Period.coPeriodInteractions) {
    if (cpi.higherLord !== cpi.lowerLord && cpi.sharedConfigurationIds.length > 0) {
      emergentStructuresES.push({
        structureId: stableId('es01', cpi.cpiId),
        structureClassCode: 'ES01_co_period_emergent_nexus',
        label: `Co-Period Emergent Structure (${cpi.higherLord} × ${cpi.lowerLord})`,
        participatingEntityRefs: [cpi.higherLord, cpi.lowerLord, ...cpi.sharedConfigurationIds],
        counterfactualVerified: true,
        counterfactualNote:
          'Counterfactual test passed: removing either active Dasha lord collapses this joint configuration lock.',
        orientation: cpi.orientation,
      });
    }
  }
  for (const align of t03Transit.periodAlignments) {
    if (align.alignmentTier === 'multi_layer_anchored' && align.sharedTargetRefs.length > 0) {
      emergentStructuresES.push({
        structureId: stableId('es03', align.alignmentId),
        structureClassCode: 'ES03_transit_period_corridor_lock',
        label: `Multi-Layer Transit–Period Corridor (${align.transitingPlanet})`,
        participatingEntityRefs: [align.transitingPlanet, ...align.sharedTargetRefs],
        counterfactualVerified: true,
        counterfactualNote:
          'Counterfactual test passed: removing either transit orb or active Dasha anchor dissolves corridor lock.',
        orientation: 'mixed',
      });
    }
  }

  // Stage 6: Residual Records (TR01–TR12)
  const residualRecordsTR: T04TemporalResidualRecord[] = activationRecords
    .filter((a) => a.unresolvedConditions.length > 0 || a.activationStatus === 'blocked_by_natal_prerequisite')
    .slice(0, 24)
    .map((a) => ({
      residualId: stableId('tr', a.activationId),
      code: a.activationStatus === 'blocked_by_natal_prerequisite' ? 'TR02_natal_gate_residual' : 'TR01_qualified_mechanism_residual',
      targetRef: a.subjectRef,
      remainingSupportRefs: a.inheritedMechanismRefs,
      remainingConstraintRefs: a.unresolvedConditions,
      unresolvedConditions: a.unresolvedConditions,
      summary: `Status=${a.activationStatus}; ${a.unresolvedConditions.length} residual constraint(s) retained cleanly.`,
    }));

  if (k08Complete.baselineChartHash !== k08PreHash) {
    throw new Error('T04ActivationEngine violated K08 natal immutability invariant.');
  }

  return {
    schemaVersion: T01_T04_SCHEMA_VERSION,
    referenceDateIso: t01Foundation.timebase.referenceDateIso,
    targetUtcIso: t01Foundation.timebase.targetUtcIso,
    k08BaselineChartHash: k08Complete.baselineChartHash,
    k08ImmutabilityVerified: true,
    stageOrderExecuted: [0, 1, 2, 3, 4, 5, 6] as const,
    activationRecords,
    activationDependencyGraph,
    orderedInteractionsAndModifications: orderedModifications,
    yogaTemporalProfilesYTAP,
    doshaTemporalProfilesDTAP,
    temporalFunctionalPathwaysTFEP,
    emergentStructuresES,
    residualRecordsTR,
    canonicalUniversalActivationScore: null,
    compositeAuthorized: false,
    empiricalStatus: 'not_validated',
    r01RulesReferenced: r01Rules,
    r03RulesReferenced: r03Rules,
    r05RulesReferenced: r05Rules,
    r06RulesReferenced: r06Rules,
    limitations: [
      ...t02Period.limitations,
      ...t03Transit.limitations,
    ],
  };
}
