/**
 * CosmicCouncil Proprietary Analytical Intelligence Kernel — Q05/Q06 Shared Configuration Foundation
 *
 * Consumes immutable upstream K01–K07 and Q01–Q04 outputs to build the shared configuration-level
 * quantitative projection (§§4–16, §33):
 *  - §5  Provider-observation vs locally verified qualification separation + 7 qualification states
 *  - §6  7-bucket configuration coverage inventory + explicit expansion register
 *  - §7  Consumes Q02-R01 resolved K04 Parashari Graha Drishti -> K05 NB3 aspect lineage
 *  - §8  Purity & defining condition coverage (established / total) without replacing mandatory conditions
 *  - §9  Role-specific participant health consumption (Q02 5D vector / NCI nodal profiles, never scalar PHI)
 *  - §10 8-role participant assignments (defining, mandatory, enabling, reinforcing, compensating,
 *        constraining, contextual, external_dependency)
 *  - §11–12 Multidimensional potency & integrity separation (constraints/cancellation preserved safely)
 *  - §13–14 K06/Q04 structural significance & non-circular Q03 foundational relevance
 *  - §15–16 K05/K07 modification history (idempotent order keys) + S09 overlap cluster deduplication
 *  - §33 Natal vs temporal/deliverability quarantine (K08 / K09)
 *
 * Pure TypeScript / Web-standard implementation (zero Node built-ins; Cloudflare Workers safe).
 * Zero LLM calls, zero live API calls, zero DB writes, zero upstream mutation.
 */

import { fastIdHex } from './lineage';
import type { AnalyticalKernelK01ToK07Bundle } from './k05k07Pipeline';
import type { K05ConfigurationIntegrityRecord, ThreeValuedLogicValue } from './k05Types';
import type { NigChartFrame, NigEdgeMethodology } from './k04Types';
import type { Q01MeasurementState, Q01UsagePolicyTier } from './q01Types';
import type { Q02FullDiagnosticOutput } from './q02Pipeline';
import { Q02_CLASSICAL_PLANETS, type Q02ClassicalPlanet, type Q02LunarNode } from './q02Types';
import type { Q03FullDiagnosticOutput } from './q03Types';
import type { Q04FullDiagnosticOutput, Q04PlanetarySubject } from './q04Types';
import {
  Q05_Q06_SCHEMA_VERSION,
  Q05_Q06_COVERAGE_CATEGORIES,
  Q05_Q06_QUALIFICATION_STATES,
  type Q05Q06ClusterSummary,
  type Q05Q06ConfigurationFoundationProfile,
  type Q05Q06ConfigurationKind,
  type Q05Q06ConfigurationPolarClass,
  type Q05Q06CoverageCategory,
  type Q05Q06CoverageInventoryEntry,
  type Q05Q06CoverageInventoryReport,
  type Q05Q06DefiningConditionRecord,
  type Q05Q06ModificationTransitionRecord,
  type Q05Q06ParticipantHealthSnapshotRef,
  type Q05Q06ParticipantRole,
  type Q05Q06ParticipantRoleBinding,
  type Q05Q06QualificationState,
  type Q05Q06RequiredRelationshipRecord,
  type Q05Q06SharedFoundationResult,
} from './q05q06Types';
import {
  Q05Q06_EXPANSION_REGISTER,
  ensureQ05Q06RegistriesRegistered,
  evaluateLocalConfigurationRule,
} from './q05q06Registry';
import {
  PLANETARY_STATE_SUBJECTS,
  type CanonicalEvidenceObject,
  type PlanetaryStateSubjectName,
  type PropagatedTrustLevel,
} from './types';

export interface BuildSharedConfigurationFoundationParams {
  k01ToK07Bundle: AnalyticalKernelK01ToK07Bundle;
  q02Output: Q02FullDiagnosticOutput;
  q03Output?: Q03FullDiagnosticOutput | null;
  q04Output?: Q04FullDiagnosticOutput | null;
  options?: {
    strictNonProvisional?: boolean;
    usagePolicyTier?: Q01UsagePolicyTier;
  };
}

function nowMs(): number {
  return typeof performance !== 'undefined' && typeof performance.now === 'function'
    ? performance.now()
    : Date.now();
}

const KENDRA_HOUSES = new Set([1, 4, 7, 10]);
const TRIKONA_HOUSES = new Set([1, 5, 9]);

function dedupeSorted(items: readonly string[]): string[] {
  return Array.from(new Set(items.filter((x) => x.length > 0))).sort((a, b) =>
    a.localeCompare(b)
  );
}

function lowestTrust(levels: readonly PropagatedTrustLevel[]): PropagatedTrustLevel {
  const rank: Record<PropagatedTrustLevel, number> = {
    blocked: 0,
    provisional: 1,
    usable: 2,
  };
  let best: PropagatedTrustLevel = 'usable';
  for (const lvl of levels) {
    if (rank[lvl] < rank[best]) best = lvl;
  }
  return levels.length > 0 ? best : 'provisional';
}

function mapSubjectFromEntityId(entityId: string): PlanetaryStateSubjectName | null {
  const raw = entityId.replace(/^planet:|^ascendant:/, '') as PlanetaryStateSubjectName;
  return (PLANETARY_STATE_SUBJECTS as readonly string[]).includes(raw) ? raw : null;
}

function inferConfigurationKindAndPolar(params: {
  k04Type?: string;
  name: string;
  observationCode?: string;
}): {
  kind: Q05Q06ConfigurationKind;
  polarClass: Q05Q06ConfigurationPolarClass;
  family: string;
} {
  const nameL = params.name.toLowerCase();
  if (params.k04Type === 'dosha' || params.observationCode === 'DOSHA_EVALUATION') {
    const family =
      nameL.includes('mangal') || nameL.includes('kuja')
        ? 'mangal_dosha'
        : nameL.includes('kaal') || nameL.includes('kala')
        ? 'kaal_sarp_dosha'
        : nameL.includes('pitra')
        ? 'pitra_dosha'
        : 'dosha';
    return { kind: 'dosha', polarClass: 'dosha', family };
  }
  if (
    params.k04Type === 'parivartana_exchange' ||
    params.observationCode === 'PARIVARTANA_MUTUAL_EXCHANGE'
  ) {
    return { kind: 'parivartana_exchange', polarClass: 'yoga', family: 'parivartana' };
  }
  if (params.k04Type === 'jaimini_yoga' || params.observationCode === 'JAIMINI_YOGA_CONFIGURATION') {
    return { kind: 'jaimini_yoga', polarClass: 'yoga', family: 'jaimini_yoga' };
  }
  if (params.k04Type === 'western_stellium' || params.observationCode === 'WESTERN_STELLIUM') {
    return { kind: 'western_stellium', polarClass: 'neutral_or_mixed', family: 'western_stellium' };
  }
  if (
    params.k04Type === 'western_aspect_configuration' ||
    params.observationCode === 'WESTERN_ASPECT_CONFIGURATION'
  ) {
    return {
      kind: 'western_aspect_configuration',
      polarClass: 'neutral_or_mixed',
      family: 'western_aspect_configuration',
    };
  }
  if (nameL.includes('neecha bhanga raja') || nameL.includes('neechabhanga raja')) {
    return {
      kind: 'neecha_bhanga_raja_yoga',
      polarClass: 'yoga',
      family: 'neecha_bhanga_raja_yoga',
    };
  }
  if (nameL.includes('neecha bhanga') || nameL.includes('neechabhanga')) {
    return { kind: 'neecha_bhanga', polarClass: 'yoga', family: 'neecha_bhanga' };
  }
  if (nameL.includes('gajakesari')) {
    return { kind: 'parashari_yoga', polarClass: 'yoga', family: 'gajakesari' };
  }
  if (
    nameL.includes('ruchaka') ||
    nameL.includes('bhadra') ||
    nameL.includes('hamsa') ||
    nameL.includes('malavya') ||
    nameL.includes('sasa') ||
    nameL.includes('sasha') ||
    nameL.includes('mahapurusha')
  ) {
    return { kind: 'parashari_yoga', polarClass: 'yoga', family: 'pancha_mahapurusha' };
  }
  if (params.k04Type === 'parashari_yoga' || params.observationCode === 'VEDIC_YOGA_CONFIGURATION') {
    return { kind: 'parashari_yoga', polarClass: 'yoga', family: 'parashari_yoga' };
  }
  return { kind: 'other_configuration', polarClass: 'neutral_or_mixed', family: 'other_configuration' };
}

function buildParticipantHealthSnapshot(params: {
  subject: PlanetaryStateSubjectName;
  entityId: string;
  q02Output: Q02FullDiagnosticOutput;
  q03Output?: Q03FullDiagnosticOutput | null;
  q04Output?: Q04FullDiagnosticOutput | null;
  k01ToK07Bundle: AnalyticalKernelK01ToK07Bundle;
}): Q05Q06ParticipantHealthSnapshotRef {
  const { subject, entityId, q02Output, q03Output, q04Output, k01ToK07Bundle } = params;
  const isClassical = (Q02_CLASSICAL_PLANETS as readonly string[]).includes(subject);
  const isNode = subject === 'Rahu' || subject === 'Ketu';
  const isAscendant = subject === 'Ascendant';
  const k02Subj = k01ToK07Bundle.k02State.subjectStates[subject];
  const d1Dig = k02Subj?.dimensions.integrity.signals[0]?.qualitativeClass ?? null;
  const modifiers = k02Subj?.overlays.modification.modifiers.map((m) => m.modifierType) ?? [];

  let q02HealthRef: Q05Q06ParticipantHealthSnapshotRef['q02HealthRef'];

  if (isClassical) {
    const prof = q02Output.expandedForensic.planetaryHealthProfiles[subject as Q02ClassicalPlanet];
    const shadbalaRatio =
      prof?.phD01IntrinsicCapacity?.shadbala?.primaryUncappedRatio?.canonicalUncappedRatio ?? null;
    const d9Note =
      prof?.phD05DivisionalCondition?.s13CrossVargaSummary?.divisionalContrasts?.[0] ?? null;
    const residualList = prof?.modificationStates
      ? dedupeSorted(
          Object.values(prof.modificationStates).flatMap(
            (ms) => ms.residualState.residualConstraints
          )
        )
      : [];
    q02HealthRef = {
      kind: 'classical_phi_vector',
      canonicalCompositePhi: null,
      canonicalCompositeNci: null,
      dimensionStates: {
        'PH-D01': prof?.phD01IntrinsicCapacity?.dimensionRecord?.measurementState ?? 'missing',
        'PH-D02': prof?.phD02PositionalIntegrity?.dimensionRecord?.measurementState ?? 'missing',
        'PH-D03': prof?.phD03OperatingCondition?.dimensionRecord?.measurementState ?? 'missing',
        'PH-D04': prof?.phD04DependencyIntegrity?.dimensionRecord?.measurementState ?? 'missing',
        'PH-D05': prof?.phD05DivisionalCondition?.dimensionRecord?.measurementState ?? 'missing',
      },
      shadbalaRequirementRatio: shadbalaRatio,
      d1DignityClass: d1Dig,
      operatingConditionModifiers: modifiers,
      d9DignityOrVargottamaNote: d9Note,
      nodalConditionSummary: null,
      residualConstraints: residualList,
      trustCeiling:
        prof?.evidenceLineage?.strictTrustCeiling ??
        k02Subj?.overlays.reliability.overallTrust ??
        'provisional',
    };
  } else if (isNode) {
    const nodeProf =
      q02Output.expandedForensic.nodalConditionProfiles[subject as Q02LunarNode];
    const nodeCompact =
      q02Output.normalizedCanonical.nodalProfilesCompact[subject as Q02LunarNode];
    const dimStates: Record<string, Q01MeasurementState> = {};
    if (nodeCompact?.dimensionsCompact) {
      for (const dim of nodeCompact.dimensionsCompact) {
        dimStates[dim.dimensionId] = dim.measurementState;
      }
    }
    q02HealthRef = {
      kind: 'nodal_nci_vector',
      canonicalCompositePhi: null,
      canonicalCompositeNci: null,
      dimensionStates: dimStates,
      shadbalaRequirementRatio: null, // Never fabricate Shadbala for Rahu/Ketu (§9, YD-A07)
      d1DignityClass: d1Dig,
      operatingConditionModifiers: modifiers,
      d9DignityOrVargottamaNote: null,
      nodalConditionSummary: nodeProf
        ? `${subject} NCI profile (dispositor=${nodeProf.signDispositor?.d1SignLord ?? 'unknown'})`
        : `${subject} Chhaya Graha nodal condition`,
      residualConstraints: nodeProf?.modificationAndDependency?.k05UnresolvedRequirements ?? [],
      trustCeiling:
        nodeProf?.metadata?.reliabilityCeiling ??
        k02Subj?.overlays.reliability.overallTrust ??
        'provisional',
    };
  } else {
    q02HealthRef = {
      kind: 'non_planetary_ascendant',
      canonicalCompositePhi: null,
      canonicalCompositeNci: null,
      dimensionStates: {},
      shadbalaRequirementRatio: null,
      d1DignityClass: null,
      operatingConditionModifiers: modifiers,
      d9DignityOrVargottamaNote: null,
      nodalConditionSummary: null,
      residualConstraints: [],
      trustCeiling: k02Subj?.overlays.reliability.overallTrust ?? 'usable',
    };
  }

  let q03FoundationalRef: Q05Q06ParticipantHealthSnapshotRef['q03FoundationalRef'] = null;
  if (q03Output) {
    const fsp = q03Output.expandedForensic.foundationalStructuralProfile;
    const isLagnesh = fsp.lagneshIdentityAndHealthRefs.lagneshPlanet === subject;
    const relatesToAsc =
      isAscendant ||
      isLagnesh ||
      fsp.firstHouseStructuralCondition.occupants.some((o) => o.planet === subject) ||
      fsp.firstHouseStructuralCondition.aspects.some((a) => a.sourcePlanet === subject);
    const vec = q03Output.normalizedCanonical.dimensionVector;
    q03FoundationalRef = {
      isLagnesh,
      relatesToAscendant: relatesToAsc,
      dimensionStates: {
        'AH-D01': vec.P.measurementState,
        'AH-D02': vec.L.measurementState,
        'AH-D03': vec.H.measurementState,
        'AH-D04': vec.R.measurementState,
      },
    };
  }

  let q04AuthorityRef: Q05Q06ParticipantHealthSnapshotRef['q04AuthorityRef'] = null;
  if (q04Output && !isAscendant) {
    const authProf =
      q04Output.expandedForensic.planetaryAuthorityProfiles[subject as Q04PlanetarySubject];
    const authVec = q04Output.normalizedCanonical.vectorsBySubject[subject as Q04PlanetarySubject];
    if (authProf && authVec) {
      const governedHouses = Array.from(
        new Set(authProf.governanceInventory.governanceInventory.map((g) => g.houseNumber))
      ).sort((a, b) => a - b);
      q04AuthorityRef = {
        governedHouseCount:
          authProf.governanceInventory.descriptiveCounts.distinctGovernedHousesCount,
        governedHouses,
        inCollectiveCore: authProf.collectiveCoreResponsibilities.inCollectiveCore,
        activeAuthorityPropositions: [...authProf.fingerprints.activePropositionIds],
        dimensionStates: {
          'PA-D01': authVec.G.measurementState,
          'PA-D02': authVec.F.measurementState,
          'PA-D03': authVec.I.measurementState,
          'PA-D06': authVec.C.measurementState,
        },
      };
    }
  }

  return {
    subject,
    entityId,
    isClassicalPlanet: isClassical,
    isNode,
    isAscendant,
    q02HealthRef,
    q03FoundationalRef,
    q04AuthorityRef,
  };
}

function mapK04RoleToQ05Q06Role(params: {
  sourceRoleLabel: string | null;
  k04Role: 'required' | 'alternative' | 'supporting' | 'modifying';
  isConstrained: boolean;
  isCompensating: boolean;
  isExternalDependency: boolean;
}): Q05Q06ParticipantRole[] {
  const roles = new Set<Q05Q06ParticipantRole>();
  const labelL = (params.sourceRoleLabel ?? '').toLowerCase();

  if (
    labelL.includes('defining') ||
    labelL.includes('parivartana') ||
    params.k04Role === 'required'
  ) {
    roles.add('defining');
    roles.add('mandatory');
  }
  if (labelL.includes('enabling') || labelL.includes('dispositor')) {
    roles.add('enabling');
  }
  if (params.k04Role === 'supporting' || labelL.includes('support') || labelL.includes('reinforc')) {
    roles.add('reinforcing');
  }
  if (params.isCompensating || labelL.includes('compensat')) {
    roles.add('compensating');
  }
  if (params.isConstrained || params.k04Role === 'modifying') {
    roles.add('constraining');
  }
  if (labelL.includes('context') || params.k04Role === 'alternative') {
    roles.add('contextual');
  }
  if (params.isExternalDependency) {
    roles.add('external_dependency');
  }
  if (roles.size === 0) roles.add('contextual');
  return Array.from(roles);
}

function choosePrimaryRole(roles: readonly Q05Q06ParticipantRole[]): Q05Q06ParticipantRole {
  const priority: readonly Q05Q06ParticipantRole[] = [
    'defining',
    'mandatory',
    'enabling',
    'constraining',
    'compensating',
    'reinforcing',
    'external_dependency',
    'contextual',
  ];
  for (const r of priority) {
    if (roles.includes(r)) return r;
  }
  return 'contextual';
}

function findRequiredRelationships(params: {
  participantEntityIds: readonly string[];
  chartFrame: string;
  k01ToK07Bundle: AnalyticalKernelK01ToK07Bundle;
}): Q05Q06RequiredRelationshipRecord[] {
  const pSet = new Set(params.participantEntityIds);
  const out: Q05Q06RequiredRelationshipRecord[] = [];
  const seen = new Set<string>();

  for (const edge of params.k01ToK07Bundle.k04Relational.nig.edges) {
    if (
      edge.qualificationStatus === 'blocked' ||
      edge.qualificationStatus === 'deferred_to_k09'
    ) {
      continue;
    }
    const frameMatches =
      edge.chartFrame === params.chartFrame ||
      (params.chartFrame === 'kp_placidus' && edge.chartFrame === 'vedic_lahiri');
    if (!frameMatches) continue;

    if (
      edge.family === 'aspect' ||
      edge.family === 'association' ||
      edge.family === 'dependency'
    ) {
      if (pSet.has(edge.sourceEntityId) && pSet.has(edge.targetEntityId)) {
        if (seen.has(edge.relationshipId)) continue;
        seen.add(edge.relationshipId);
        out.push({
          relationshipId: edge.relationshipId,
          relationshipType: edge.relationshipType,
          sourceEntityId: edge.sourceEntityId,
          targetEntityId: edge.targetEntityId,
          chartFrame: edge.chartFrame,
          methodology: edge.methodology,
          qualificationStatus: edge.qualificationStatus,
          originalEvidenceIds: [...edge.originalEvidenceIds],
          orbDeg:
            typeof edge.attributes?.orbDeg === 'number' ? edge.attributes.orbDeg : null,
          drishtiType:
            typeof edge.attributes?.drishtiType === 'string'
              ? edge.attributes.drishtiType
              : null,
        });
      }
    }
  }

  return out.sort((a, b) => a.relationshipId.localeCompare(b.relationshipId));
}

function buildConfigurationModificationTransitions(params: {
  configurationId: string;
  polarClass: Q05Q06ConfigurationPolarClass;
  chartFrame: string;
  participantEntityIds: readonly string[];
  k01ToK07Bundle: AnalyticalKernelK01ToK07Bundle;
  originalSummary: string;
}): {
  modifications: Q05Q06ModificationTransitionRecord[];
  compensations: Q05Q06ConfigurationFoundationProfile['independentCompensationRecords'];
  conflictRefs: string[];
} {
  const { configurationId, participantEntityIds, k01ToK07Bundle, originalSummary } = params;
  const pSet = new Set(participantEntityIds);
  const mods: Q05Q06ModificationTransitionRecord[] = [];
  const seenKeys = new Set<string>();

  // 1. Consume K05 PML transitions scoped to this configuration or its direct participants without duplicate keys (§15, YD-A16)
  // Strictly ignore I01 qualification gates, I14 NB classifications, subject boilerplate (_profile_applied),
  // non-constraint I02 descriptive observations, and failed/not_applicable PML entries.
  const NON_CONSTRAINT_I02_RULES = new Set<string>([
    'R03_INT_POSITIONAL_INTEGRITY_OBSERVATION',
    'R03_INT_CAPACITY_SHADBALA_OBSERVATION',
    'R03_INT_FUNCTIONAL_RESPONSIBILITY_GATE',
    'R03_INT_DEPENDENCY_CONDITION_GATE',
    'R03_MOD_DIVISIONAL_CONDITION',
    'R03_MOD_STRUCTURAL_AUTHORITY',
    'R03_MOD_DOMAIN_INFLUENCE',
    'R03_INT_INDEPENDENT_CONTRIBUTION_I02',
    'R03_INT_MODIFICATION_LEDGER_I02',
    'R03_INT_AUTONOMY_DISPOSITOR_STATE',
    'R03_INT_OPERATING_CONDITION_RETROGRESSION',
  ]);
  const I02_OPERATION_BY_RULE: Record<string, Q05Q06ModificationTransitionRecord['operation']> = {
    R03_INT_OPERATING_CONDITION_COMBUSTION: 'attenuation',
    R03_INT_VULNERABILITY_GANDANTA_OR_WAR: 'limitation',
    R03_INT_STABILITY_CHALIT_SHIFT: 'limitation',
    R03_INT_RESILIENCE_VARGOTTAMA_SUPPORT: 'reinforcement',
  };
  const opMap: Record<string, Q05Q06ModificationTransitionRecord['operation']> = {
    I03: 'reinforcement',
    I04: 'attenuation',
    I05: 'cancellation',
    I06: 'compensation',
    I07: 'transformation',
    I08: 'limitation',
    I09: 'conditional_activation',
    I10: 'dependency_transmission',
    I11: 'synergy',
    I13: 'competition',
  };

  for (const entry of k01ToK07Bundle.k05Interaction.pml.entries) {
    const matchesCfg = entry.targetEntity.id === configurationId;
    const matchesPart = pSet.has(entry.targetEntity.id);
    if (!matchesCfg && !matchesPart) continue;
    if (
      entry.executionStatus === 'qualification_failed' ||
      entry.executionStatus === 'not_applicable'
    ) {
      continue;
    }
    if (entry.mechanism === 'I01' || entry.mechanism === 'I14') continue;
    if (entry.appliedModification.categoricalOutcome.endsWith('_profile_applied')) continue;

    let mappedOp: Q05Q06ModificationTransitionRecord['operation'] | undefined;
    if (entry.mechanism === 'I02') {
      if (NON_CONSTRAINT_I02_RULES.has(entry.ruleRef.ruleId)) continue;
      mappedOp = I02_OPERATION_BY_RULE[entry.ruleRef.ruleId];
      if (!mappedOp) continue;
    } else {
      mappedOp = opMap[entry.mechanism];
      if (!mappedOp) continue;
    }

    const orderKey = `${entry.executionOrder}:${entry.ruleRef.ruleId}:${entry.targetEntity.id}:${entry.targetProperty}`;
    if (seenKeys.has(orderKey)) continue;
    seenKeys.add(orderKey);

    mods.push({
      modificationId: entry.modificationId,
      ruleId: entry.ruleRef.ruleId,
      targetEntityId: entry.targetEntity.id,
      targetProperty: entry.targetProperty,
      modifyingMechanism: entry.mechanism,
      operation: mappedOp,
      originalCondition: originalSummary,
      qualification:
        entry.executionStatus === 'applicable_and_executed' ||
        entry.executionStatus === 'applicable_categorical_only' ||
        entry.executionStatus === 'applicable_numerically_uncalibrated' ||
        entry.executionStatus === 'partially_executed'
          ? true
          : 'indeterminate',
      modifiedCondition: entry.appliedModification.categoricalOutcome,
      residualCondition: entry.residualState.note,
      independentCompensation: [...entry.independentSupportOrCompensation],
      isTargetSpecific: true,
      alreadyAppliedK05OrderKey: orderKey,
      doubleApplicationBlocked: true,
      evidenceIds: [...entry.originalEvidenceIds],
      conflictRefIds: [],
    });
  }

  // 2. Consume K05 I05/I06 Cancellation vs Compensation records for participant/config entities
  const compensations: Q05Q06ConfigurationFoundationProfile['independentCompensationRecords'] = [];
  const seenComp = new Set<string>();
  for (const cc of k01ToK07Bundle.k05Interaction.cancellationVsCompensationRecords) {
    if (!pSet.has(cc.targetEntity.id) && cc.targetEntity.id !== configurationId) continue;
    if (cc.mechanismClass === 'I06_compensation' && !seenComp.has(cc.recordId)) {
      seenComp.add(cc.recordId);
      compensations.push({
        recordId: cc.recordId,
        ruleId: cc.ruleId,
        targetEntityId: cc.targetEntity.id,
        description: `${cc.mitigatingOrCancellingChannel} (${cc.affectedCondition})`,
        evidenceIds: [...cc.sourceEvidenceIds],
        distinctFromCancellation: true,
      });
    }
  }

  // 3. Consume K07 Conflict Intelligence References (CIRs touching configuration or participants)
  const conflictRefs = dedupeSorted(
    k01ToK07Bundle.k07Conflict.cirRecords
      .filter(
        (cir) =>
          cir.subjects.some((se) => se === configurationId || pSet.has(se))
      )
      .map((cir) => cir.conflictId)
  );

  return {
    modifications: mods.sort((a, b) => a.modificationId.localeCompare(b.modificationId)),
    compensations,
    conflictRefs,
  };
}

/**
 * Builds the shared Q05/Q06 configuration foundation cleanly over immutable K01–K07 and Q01–Q04 outputs.
 */
export function buildSharedConfigurationFoundation(
  params: BuildSharedConfigurationFoundationParams
): Q05Q06SharedFoundationResult {
  const startMs = nowMs();
  ensureQ05Q06RegistriesRegistered();

  const { k01ToK07Bundle, q02Output, q03Output = null, q04Output = null, options = {} } = params;
  const strictNonProvisional = options.strictNonProvisional === true;
  const chartVersion = k01ToK07Bundle.k01Repository.sourceChart.sourceSchemaVersion || 'k01.1.0';
  const inputFingerprint = k01ToK07Bundle.sourceInputFingerprint;

  const q02R01ResolvedViaK04AspectLineage =
    k01ToK07Bundle.k04Relational.nig.edges.some(
      (e) =>
        e.relationshipType === 'parashari_graha_drishti' &&
        e.chartFrame === 'vedic_lahiri' &&
        e.methodology === 'vedic_parashari' &&
        e.qualificationStatus !== 'blocked'
    );

  // Build map of K01 configuration & dosha evidence objects for lookup
  const k01ById = new Map<string, CanonicalEvidenceObject>();
  for (const ev of k01ToK07Bundle.k01Repository.natalEvidence) {
    k01ById.set(ev.evidenceId, ev);
  }

  const k04ParticipantByConfigId = new Map(
    k01ToK07Bundle.k04Relational.nig.configurationParticipants.map((c) => [
      c.configurationEntityId,
      c,
    ])
  );
  const k05CfgById = new Map<string, K05ConfigurationIntegrityRecord>(
    k01ToK07Bundle.k05Interaction.configurationIntegrityRecords.map((c) => [
      c.configurationEntityId,
      c,
    ])
  );
  const k06S09 = k01ToK07Bundle.k06Structural.natalStructuralSignature.configurationArchitecture;
  const k06Clusters = k06S09?.yogaClusters ?? [];

  // Build candidate descriptors from K04/K05 configuration records + K05 Neecha Bhanga audits
  interface CandidateDescriptor {
    configurationId: string;
    name: string;
    alternativeNames: string[];
    k04Type?: string;
    chartFrame: NigChartFrame;
    methodology: NigEdgeMethodology;
    participantEntityIds: string[];
    sourceRoleLabels: Record<string, string | null>;
    k04Roles: Record<string, 'required' | 'alternative' | 'supporting' | 'modifying'>;
    sharedDependencies: string[];
    originalEvidenceIds: string[];
    neechaBhangaAudit?: (typeof k01ToK07Bundle.k05Interaction.neechaBhangaAudit)[number] | null;
  }

  const candidateDescriptors: CandidateDescriptor[] = [];
  const seenDescriptorIds = new Set<string>();

  for (const k04Cfg of k01ToK07Bundle.k04Relational.nig.configurationParticipants) {
    seenDescriptorIds.add(k04Cfg.configurationEntityId);
    const allParts = [
      ...k04Cfg.requiredParticipants,
      ...k04Cfg.alternativeParticipants,
      ...k04Cfg.supportingParticipants,
      ...k04Cfg.modifyingParticipants,
    ];
    const pIds: string[] = [];
    const roleLabels: Record<string, string | null> = {};
    const k04Roles: Record<string, 'required' | 'alternative' | 'supporting' | 'modifying'> = {};
    for (const p of allParts) {
      if (!pIds.includes(p.entityId)) {
        pIds.push(p.entityId);
        roleLabels[p.entityId] = p.sourceRoleLabel;
        k04Roles[p.entityId] = p.role;
      }
    }
    candidateDescriptors.push({
      configurationId: k04Cfg.configurationEntityId,
      name: k04Cfg.name,
      alternativeNames: [],
      k04Type: k04Cfg.configurationType,
      chartFrame: k04Cfg.chartFrame,
      methodology: k04Cfg.methodology,
      participantEntityIds: pIds,
      sourceRoleLabels: roleLabels,
      k04Roles,
      sharedDependencies: [...k04Cfg.sharedDependencies],
      originalEvidenceIds: [...k04Cfg.originalEvidenceIds],
      neechaBhangaAudit: null,
    });
  }

  // Ensure every K05 Neecha Bhanga & Neecha Bhanga Raja Yoga audit record is explicitly exposed as a configuration profile (§7, §38)
  for (const nb of k01ToK07Bundle.k05Interaction.neechaBhangaAudit) {
    const nbId = `configuration:NeechaBhanga_${nb.subject}`;
    if (!seenDescriptorIds.has(nbId)) {
      seenDescriptorIds.add(nbId);
      candidateDescriptors.push({
        configurationId: nbId,
        name: `Neecha Bhanga (${nb.subject} in ${nb.d1Sign})`,
        alternativeNames: [`${nb.subject} Neecha Bhanga`],
        k04Type: 'neecha_bhanga',
        chartFrame: 'vedic_lahiri',
        methodology: 'vedic_parashari',
        participantEntityIds: [nb.entityId],
        sourceRoleLabels: { [nb.entityId]: 'debilitated_defining_planet' },
        k04Roles: { [nb.entityId]: 'required' },
        sharedDependencies: [`sign:vedic_lahiri:${nb.d1Sign}`],
        originalEvidenceIds: [...nb.sourceEvidenceIds],
        neechaBhangaAudit: nb,
      });
    }
    const nbRajaId = `configuration:NeechaBhangaRajaYoga_${nb.subject}`;
    if (!seenDescriptorIds.has(nbRajaId)) {
      seenDescriptorIds.add(nbRajaId);
      candidateDescriptors.push({
        configurationId: nbRajaId,
        name: `Neecha Bhanga Raja Yoga (${nb.subject})`,
        alternativeNames: [`${nb.subject} Neecha Bhanga Raja Yoga`],
        k04Type: 'neecha_bhanga_raja_yoga',
        chartFrame: 'vedic_lahiri',
        methodology: 'vedic_parashari',
        participantEntityIds: [nb.entityId],
        sourceRoleLabels: { [nb.entityId]: 'debilitated_defining_planet' },
        k04Roles: { [nb.entityId]: 'required' },
        sharedDependencies: [`sign:vedic_lahiri:${nb.d1Sign}`],
        originalEvidenceIds: [...nb.sourceEvidenceIds],
        neechaBhangaAudit: nb,
      });
    }
  }

  candidateDescriptors.sort((a, b) => a.configurationId.localeCompare(b.configurationId));

  // Build foundation profiles
  const rawProfiles: Q05Q06ConfigurationFoundationProfile[] = [];
  const d1Frame = k01ToK07Bundle.k04Relational.dispositorAnalysis.frames['vedic_lahiri'];
  const sccSafeSet = new Set(
    k01ToK07Bundle.k05Interaction.dependencyTransmissionRecords.cyclicDispositorSafeguards.map(
      (c) => c.sccId
    )
  );

  for (const desc of candidateDescriptors) {
    const { kind, polarClass, family } = inferConfigurationKindAndPolar({
      k04Type: desc.k04Type,
      name: desc.name,
      observationCode: desc.originalEvidenceIds[0]
        ? k01ById.get(desc.originalEvidenceIds[0])?.observation.code
        : undefined,
    });
    const k04Cfg = k04ParticipantByConfigId.get(desc.configurationId);
    const k05Cfg = k05CfgById.get(desc.configurationId);
    const firstEv = desc.originalEvidenceIds[0]
      ? k01ById.get(desc.originalEvidenceIds[0])
      : undefined;

    const providerPresent: boolean | null =
      k04Cfg?.isPresent ??
      (firstEv?.measurements.find((m) => m.metric === 'is_present')?.value as boolean | null) ??
      null;
    const providerCancelled: boolean | null =
      k04Cfg?.isCancelled ??
      (firstEv?.measurements.find((m) => m.metric === 'is_cancelled')?.value as boolean | null) ??
      null;
    const severityOrGradeRaw = firstEv?.measurements.find(
      (m) => m.metric === 'severity' || m.metric === 'strength_or_grade'
    )?.value;
    const severityOrGrade =
      typeof severityOrGradeRaw === 'string' || typeof severityOrGradeRaw === 'number'
        ? String(severityOrGradeRaw)
        : null;

    // Local rule evaluation (§5, §6, §7)
    const localOutcome = evaluateLocalConfigurationRule({
      name: desc.name,
      configurationKind: kind,
      chartFrame: desc.chartFrame,
      methodology: desc.methodology,
      participantIds: desc.participantEntityIds,
      providerPresent,
      providerEvidenceIds: desc.originalEvidenceIds,
      k01Repo: k01ToK07Bundle.k01Repository,
      k04Relational: k01ToK07Bundle.k04Relational,
      neechaBhangaAudit: desc.neechaBhangaAudit,
    });

    // Derive qualification state & coverage category strictly separating provider observation from local proof (§5)
    let qualificationState: Q05Q06QualificationState;
    let threeValuedResult: ThreeValuedLogicValue;
    let coverageCategory: Q05Q06CoverageCategory;
    let localStatus: Q05Q06ConfigurationFoundationProfile['localVerification']['status'];
    let ruleId: string;
    let ruleVersion: string;
    let definingConditions: Q05Q06DefiningConditionRecord[];
    let pathwayMatches: Q05Q06ConfigurationFoundationProfile['localVerification']['pathwayMatches'];

    if (localOutcome) {
      qualificationState = localOutcome.qualificationState;
      threeValuedResult = localOutcome.threeValuedResult;
      localStatus = localOutcome.localVerificationStatus;
      ruleId = localOutcome.ruleId;
      ruleVersion = localOutcome.ruleVersion;
      definingConditions = localOutcome.definingConditions;
      pathwayMatches = localOutcome.pathwayMatches;
      coverageCategory =
        qualificationState === 'method_dependent'
          ? 'methodological_variant'
          : qualificationState === 'indeterminate'
          ? 'requires_additional_evidence'
          : 'fully_supported';
    } else if (providerPresent !== null) {
      // Provider reported configuration, but no local classical verifier exists yet (§5, §6)
      ruleId = 'RULE_CFG_PROVIDER_UNVERIFIED';
      ruleVersion = '1.0.0';
      localStatus = 'unverified_provider_only';
      threeValuedResult =
        providerPresent === false
          ? 'indeterminate'
          : k05Cfg?.qualification.result ?? true;
      qualificationState =
        providerPresent === false
          ? 'not_evaluated'
          : desc.methodology === 'jaimini' || desc.methodology === 'kp'
          ? 'method_dependent'
          : 'conditionally_qualified';
      coverageCategory =
        desc.methodology === 'jaimini' || desc.methodology === 'kp'
          ? 'methodological_variant'
          : providerPresent === false
          ? 'requires_additional_rule_implementation'
          : 'provider_detected_locally_unverified';
      definingConditions = [
        {
          conditionId: 'provider_reported_presence',
          label: 'Upstream provider configuration detection (unverified locally)',
          conditionRole: 'conditional',
          satisfied: providerPresent ? true : false,
          pathwayId: null,
          evidenceIds: [...desc.originalEvidenceIds],
          missingInputs: ['local_classical_rule_verifier'],
          reason:
            providerPresent === false
              ? 'Provider reported is_present=false and no local classical rule verifier is registered yet (not_evaluated, distinct from locally verified not_qualified).'
              : `Provider reported is_present=${String(providerPresent)}; preserved as provider-detected without claiming independent classical verification (§5).`,
        },
      ];
      pathwayMatches = [];
    } else {
      ruleId = 'RULE_CFG_PROVIDER_UNVERIFIED';
      ruleVersion = '1.0.0';
      localStatus = 'verified_indeterminate';
      threeValuedResult = 'indeterminate';
      qualificationState = 'unsupported_by_current_registry';
      coverageCategory = 'unsupported';
      definingConditions = [];
      pathwayMatches = [];
    }

    // Condition coverage calculation (§8): established / total (never replaces mandatory condition!)
    const mandatoryConds = definingConditions.filter((c) => c.conditionRole === 'mandatory');
    const mandatorySatisfied: ThreeValuedLogicValue =
      mandatoryConds.some((c) => c.satisfied === false)
        ? false
        : mandatoryConds.length > 0 && mandatoryConds.every((c) => c.satisfied === true)
        ? true
        : mandatoryConds.length === 0 && definingConditions.length > 0
        ? threeValuedResult
        : 'indeterminate';

    const establishedCount = definingConditions.filter((c) => c.satisfied === true).length;
    const totalCount = definingConditions.length;
    const conditionCoverageRatio =
      qualificationState === 'not_evaluated' || qualificationState === 'unsupported_by_current_registry'
        ? null
        : totalCount > 0
        ? Number((establishedCount / totalCount).toFixed(4))
        : null;

    const purityClass: Q05Q06ConfigurationFoundationProfile['purityClass'] =
      qualificationState === 'not_qualified'
        ? 'disqualified'
        : localStatus === 'unverified_provider_only' ||
          threeValuedResult === 'indeterminate' ||
          qualificationState === 'not_evaluated' ||
          qualificationState === 'unsupported_by_current_registry'
        ? 'unverified_or_indeterminate'
        : pathwayMatches.length > 1 && definingConditions.some((c) => c.conditionRole === 'alternative_sufficient')
        ? 'alternative_pathway'
        : mandatorySatisfied === true && (conditionCoverageRatio ?? 0) >= 0.9999
        ? 'high_direct'
        : 'partial_or_conditional';

    // Participants & role bindings (§9, §10)
    const sccSet = new Set<string>(k05Cfg?.dependencyExposure.sccIds ?? []);
    let inCycleBasin = k05Cfg?.dependencyExposure.inCycleBasin ?? false;
    const participants: Q05Q06ParticipantRoleBinding[] = [];
    const mandatoryParticipantIds: string[] = [];
    const optionalParticipantIds: string[] = [];

    // Also include hint entities from local verification (e.g., compensating Jupiter in Mangal Dosha)
    const hintEntities = localOutcome ? Object.keys(localOutcome.participantRoleHints) : [];
    const allParticipantEntityIds = dedupeSorted([...desc.participantEntityIds, ...hintEntities]);

    for (const entId of allParticipantEntityIds) {
      const subj = mapSubjectFromEntityId(entId);
      const isNode = subj === 'Rahu' || subj === 'Ketu';
      const isAsc = subj === 'Ascendant';
      const k02Subj = subj ? k01ToK07Bundle.k02State.subjectStates[subj] : undefined;
      const healthSnapshot = subj
        ? buildParticipantHealthSnapshot({
            subject: subj,
            entityId: entId,
            q02Output,
            q03Output,
            q04Output,
            k01ToK07Bundle,
          })
        : null;

      const digClass = healthSnapshot?.q02HealthRef.d1DignityClass ?? null;
      const digNorm = digClass?.toLowerCase().trim().replace(/[\s-]+/g, '_') ?? '';
      const mods = healthSnapshot?.q02HealthRef.operatingConditionModifiers ?? [];
      const constrainedReasons: string[] = [];
      if (digNorm === 'debilitated' || digNorm === 'enemy_sign' || digNorm === 'shatru' || digNorm === 'adhi_shatru') {
        constrainedReasons.push(`d1_dignity:${digClass}`);
      }
      for (const m of mods) {
        if (m === 'combust' || m === 'combustion_asta' || m === 'gandanta' || m === 'graha_yuddha') {
          constrainedReasons.push(`modifier:${m}`);
        }
      }
      const isConstrained = constrainedReasons.length > 0;

      const supportingReasons: string[] = [];
      if (digNorm === 'exalted' || digNorm === 'own_sign' || digNorm === 'moolatrikona' || digNorm === 'friendly_sign') {
        supportingReasons.push(`d1_dignity:${digClass}`);
      }
      if (
        healthSnapshot?.q02HealthRef.shadbalaRequirementRatio !== null &&
        healthSnapshot?.q02HealthRef.shadbalaRequirementRatio !== undefined &&
        healthSnapshot.q02HealthRef.shadbalaRequirementRatio >= 1.0
      ) {
        supportingReasons.push(
          `shadbala_ratio:${healthSnapshot.q02HealthRef.shadbalaRequirementRatio.toFixed(3)}`
        );
      }

      const depProf = subj && d1Frame ? d1Frame.subjectProfiles?.[subj] : undefined;
      if (depProf?.sccId) {
        sccSet.add(depProf.sccId);
        if (sccSafeSet.has(depProf.sccId) || depProf.properties.depth.isInCycle) {
          inCycleBasin = true;
        }
      }

      const k04Role = desc.k04Roles[entId] ?? 'supporting';
      const hintedRoles = localOutcome?.participantRoleHints[entId] ?? [];
      const baseMapped = mapK04RoleToQ05Q06Role({
        sourceRoleLabel: desc.sourceRoleLabels[entId] ?? null,
        k04Role,
        isConstrained,
        isCompensating: hintedRoles.includes('compensating'),
        isExternalDependency: Boolean(depProf?.directDispositorEntityId && !allParticipantEntityIds.includes(depProf.directDispositorEntityId)),
      });
      const roles = Array.from(new Set([...hintedRoles, ...baseMapped]));
      const primaryRole = choosePrimaryRole(roles);

      if (roles.includes('defining') || roles.includes('mandatory')) {
        mandatoryParticipantIds.push(entId);
      } else {
        optionalParticipantIds.push(entId);
      }

      participants.push({
        entityId: entId,
        name: subj ?? entId.replace(/^planet:|^ascendant:/, ''),
        subject: subj,
        isNode,
        isAscendant: isAsc,
        roles,
        primaryRole,
        k04SourceRoleLabel: desc.sourceRoleLabels[entId] ?? null,
        healthSnapshot,
        isConstrained,
        constrainedReasons,
        isSupporting: supportingReasons.length > 0,
        supportingReasons,
        trustCeiling:
          healthSnapshot?.q02HealthRef.trustCeiling ??
          k02Subj?.overlays.reliability.overallTrust ??
          'provisional',
        authorityNote: healthSnapshot?.q04AuthorityRef
          ? `governs ${healthSnapshot.q04AuthorityRef.governedHouseCount} house(s); core=${String(healthSnapshot.q04AuthorityRef.inCollectiveCore)}`
          : null,
      });
    }

    const requiredRelationships = findRequiredRelationships({
      participantEntityIds: allParticipantEntityIds,
      chartFrame: desc.chartFrame,
      k01ToK07Bundle,
    });

    // Potency Profile (§11, YD-L01, YD-L04)
    const classicalRatios: Q05Q06ConfigurationFoundationProfile['potencyProfile']['participantShadbalaRatios'] = [];
    const mandatoryRatios: number[] = [];
    const allRatios: number[] = [];
    let divContinuityCount = 0;

    for (const p of participants) {
      if (p.subject && (Q02_CLASSICAL_PLANETS as readonly string[]).includes(p.subject)) {
        const ratio = p.healthSnapshot?.q02HealthRef.shadbalaRequirementRatio ?? null;
        const state = p.healthSnapshot?.q02HealthRef.dimensionStates['PH-D01'] ?? 'missing';
        classicalRatios.push({
          subject: p.subject as Q02ClassicalPlanet,
          role: p.primaryRole,
          ratio,
          state,
        });
        if (typeof ratio === 'number' && Number.isFinite(ratio)) {
          allRatios.push(ratio);
          if (p.roles.includes('mandatory') || p.roles.includes('defining')) {
            mandatoryRatios.push(ratio);
          }
        }
      }
      if (p.healthSnapshot?.q02HealthRef.d9DignityOrVargottamaNote) {
        divContinuityCount += 1;
      }
    }

    const obsDegPairs = k01ToK07Bundle.k05Interaction.degreeSensitivityRecords.pairInteractions.filter(
      (dp) => allParticipantEntityIds.includes(dp.entityA.id) && allParticipantEntityIds.includes(dp.entityB.id)
    );
    const tightestOrb =
      obsDegPairs.length > 0
        ? Math.min(...obsDegPairs.map((dp) => dp.shortestCircularArcDeg))
        : null;

    const minMandatoryRatio =
      mandatoryRatios.length > 0 ? Number(Math.min(...mandatoryRatios).toFixed(4)) : null;
    const meanRatio =
      allRatios.length > 0
        ? Number((allRatios.reduce((a, b) => a + b, 0) / allRatios.length).toFixed(4))
        : null;

    // Integrity Profile (§12, YD-L02)
    const compromisedIds = participants.filter((p) => p.isConstrained).map((p) => p.entityId);
    const reqPartIntact: ThreeValuedLogicValue =
      qualificationState === 'indeterminate'
        ? 'indeterminate'
        : participants.some(
            (p) => (p.roles.includes('mandatory') || p.roles.includes('defining')) && p.isConstrained
          )
        ? false
        : participants.length > 0
        ? true
        : 'indeterminate';

    const originalSummary =
      polarClass === 'dosha'
        ? `${desc.name} original affliction mechanism (${definingConditions.map((c) => c.reason).join('; ') || 'provider-reported'}) prior to mitigation/compensation`
        : `${desc.name} original configuration mechanism (${qualificationState})`;

    const isInactiveConfig =
      qualificationState === 'not_qualified' ||
      qualificationState === 'not_evaluated' ||
      qualificationState === 'unsupported_by_current_registry';

    const rawTransitions = buildConfigurationModificationTransitions({
      configurationId: desc.configurationId,
      polarClass,
      chartFrame: desc.chartFrame,
      participantEntityIds: allParticipantEntityIds,
      k01ToK07Bundle,
      originalSummary,
    });
    const modifications = isInactiveConfig ? [] : rawTransitions.modifications;
    const compensations = isInactiveConfig ? [] : rawTransitions.compensations;
    const conflictRefs = isInactiveConfig ? [] : rawTransitions.conflictRefs;

    const hasI05Cancel =
      !isInactiveConfig &&
      (providerCancelled === true || modifications.some((m) => m.operation === 'cancellation'));
    const hasI04Atten =
      !isInactiveConfig && modifications.some((m) => m.operation === 'attenuation');
    const residualSummary =
      qualificationState === 'not_qualified'
        ? 'Configuration not qualified under defining rules.'
        : qualificationState === 'not_evaluated' ||
          qualificationState === 'unsupported_by_current_registry'
        ? 'Provider-negative or unimplemented configuration rule; not locally evaluated as an active mechanism.'
        : hasI05Cancel
        ? `Qualified cancellation signal recorded separately while preserving original baseline (${originalSummary}).`
        : hasI04Atten
        ? 'Attenuation/constraints retained in residual profile without erasing qualification.'
        : compensations.length > 0
        ? 'Independent compensation recorded separately; original mechanism remains inspectable.'
        : 'Original qualified condition retained intact.';

    // Structural Significance (§13, K06/Q04, never potency * authority)
    const housesSet = new Set<number>();
    const govResps: string[] = [];
    for (const p of participants) {
      if (p.healthSnapshot?.q04AuthorityRef) {
        for (const h of p.healthSnapshot.q04AuthorityRef.governedHouses) housesSet.add(h);
        if (p.healthSnapshot.q04AuthorityRef.governedHouses.length > 0) {
          govResps.push(
            `${p.name} governs H${p.healthSnapshot.q04AuthorityRef.governedHouses.join(', H')}`
          );
        }
      }
      if (p.subject) {
        const d1Place = k01ToK07Bundle.k01Repository.natalEvidence.find(
          (e) =>
            e.subject.id === p.subject &&
            e.frame === 'vedic_lahiri' &&
            e.observation.code === 'VEDIC_D1_SIGN_HOUSE_PLACEMENT'
        );
        const hNum = d1Place?.measurements.find((m) => m.metric === 'house')?.value;
        if (typeof hNum === 'number' && Number.isFinite(hNum)) housesSet.add(hNum);
      }
    }

    // Foundational Relevance (§14, consumes Q03 strictly one-way, never auto-awards Yoga/Dosha)
    const relAsc = participants.some((p) => p.isAscendant || p.healthSnapshot?.q03FoundationalRef?.relatesToAscendant);
    const relLagnesh = participants.some((p) => p.healthSnapshot?.q03FoundationalRef?.isLagnesh);
    const relH1 = housesSet.has(1);
    const relKendra = Array.from(housesSet).some((h) => KENDRA_HOUSES.has(h));
    const relTrikona = Array.from(housesSet).some((h) => TRIKONA_HOUSES.has(h));
    const qualifiedFoundationalTargets = [
      ...(relAsc ? ['ascendant'] : []),
      ...(relLagnesh ? ['lagnesh'] : []),
      ...(relH1 ? ['first_house'] : []),
      ...(relKendra ? ['kendra_network'] : []),
      ...(relTrikona ? ['trikona_network'] : []),
    ];

    // S09 cluster matching + sharedMechanismId (§16, YD-L08)
    const matchedK06Cluster = k06Clusters.find((c) =>
      c.memberConfigurationIds.includes(desc.configurationId)
    );
    const sharedMechKey = matchedK06Cluster
      ? matchedK06Cluster.clusterId
      : `mech_${fastIdHex(`${polarClass}|${desc.chartFrame}|${allParticipantEntityIds.join(',')}`).slice(0, 14)}`;

    // Evidence lineage & dependability (§32)
    const allEvIds = dedupeSorted([
      ...desc.originalEvidenceIds,
      ...(localOutcome?.sourceEvidenceIds ?? []),
      ...requiredRelationships.flatMap((r) => r.originalEvidenceIds),
      ...modifications.flatMap((m) => m.evidenceIds),
    ]);
    const provisionalEvIds = allEvIds.filter(
      (id) => k01ById.get(id)?.verification.propagatedTrust === 'provisional'
    );
    const unaffectedVerifiedEvIds = allEvIds.filter(
      (id) => k01ById.get(id)?.verification.propagatedTrust === 'usable'
    );
    const overallTrust = lowestTrust([
      ...(allEvIds
        .map((id) => k01ById.get(id)?.verification.propagatedTrust)
        .filter((t): t is PropagatedTrustLevel => Boolean(t))),
      ...participants.map((p) => p.trustCeiling),
    ]);

    // Temporal & deliverability references (§33, YD-L15, YD-L16)
    const participantNames = participants
      .map((p) => p.subject)
      .filter((s): s is PlanetaryStateSubjectName => Boolean(s));
    const potentialTemporalEvIds = dedupeSorted(
      k01ToK07Bundle.k01Repository.temporalEvidence
        .filter((ev) => participantNames.includes(ev.subject.id as PlanetaryStateSubjectName))
        .map((ev) => ev.evidenceId)
    );

    const isCrossDivContrast = participants.some((p) =>
      Boolean(p.healthSnapshot?.q02HealthRef.d9DignityOrVargottamaNote)
    );

    const limitations = dedupeSorted([
      ...(localOutcome?.notes ?? []),
      ...(localStatus === 'unverified_provider_only'
        ? ['Provider label preserved without claiming local classical rule proof (§5).']
        : []),
      ...(provisionalEvIds.length > 0
        ? [`Provisional evidence scoped strictly to ${provisionalEvIds.length} affected item(s).`]
        : []),
    ]);

    rawProfiles.push({
      configurationId: desc.configurationId,
      canonicalKey: desc.configurationId.replace(/^configuration:/, ''),
      name: desc.name,
      alternativeNames: desc.alternativeNames,
      polarClass,
      configurationKind: kind,
      configurationFamily: family,
      chartFrame: desc.chartFrame,
      methodology: desc.methodology,
      ruleId,
      ruleVersion,
      coverageCategory,
      qualificationState,
      threeValuedResult,
      providerObservation: {
        present: providerPresent,
        cancelled: providerCancelled,
        severityOrGrade,
        evidenceIds: [...desc.originalEvidenceIds],
        insufficientAsClassicalProof: true,
      },
      localVerification: {
        status: localStatus,
        ruleId,
        pathwayMatches,
        duplicatePathwayContributionsBlocked: true,
        sourceEvidenceIds: localOutcome?.sourceEvidenceIds ?? [],
      },
      highStrengthOverrideBlocked: k05Cfg?.qualification.highStrengthOverrideBlocked ?? false,
      definingConditions,
      establishedApplicableConditionsCount: establishedCount,
      totalApplicableConditionsCount: totalCount,
      conditionCoverageRatio,
      mandatoryConditionsSatisfied: mandatorySatisfied,
      purityClass,
      purityIsNotManifestationProbability: true,
      participants,
      mandatoryParticipantIds: dedupeSorted(mandatoryParticipantIds),
      optionalParticipantIds: dedupeSorted(optionalParticipantIds),
      requiredRelationships,
      supportingEvidenceIds: dedupeSorted([
        ...unaffectedVerifiedEvIds,
        ...pathwayMatches.filter((p) => p.satisfied === true).flatMap((p) => p.evidenceIds),
      ]),
      contradictoryEvidenceIds: dedupeSorted(
        modifications
          .filter((m) => m.operation === 'attenuation' || m.operation === 'limitation')
          .flatMap((m) => m.evidenceIds)
      ),
      sharedDependencies: dedupeSorted(desc.sharedDependencies),
      sccIds: dedupeSorted(Array.from(sccSet)),
      inCycleBasin,
      potencyProfile: {
        status:
          threeValuedResult === false
            ? 'not_applicable'
            : allRatios.length > 0
            ? 'measured'
            : threeValuedResult === 'indeterminate'
            ? 'indeterminate'
            : 'categorical_only',
        participantShadbalaRatios: classicalRatios,
        mandatoryParticipantMinShadbalaRatio: minMandatoryRatio,
        meanQualifiedParticipantShadbalaRatio: meanRatio,
        definingRelationshipCount: requiredRelationships.length,
        tightestConjunctionOrAspectOrbDeg: tightestOrb,
        divisionalContinuityCount: divContinuityCount,
        supportingMechanismRefs: dedupeSorted(
          modifications.filter((m) => m.operation === 'reinforcement').map((m) => m.ruleId)
        ),
        nonClassicalOrNodalParticipantsPresent: participants.some((p) => p.isNode || p.isAscendant),
        scalarAggregationAuthorized: false,
        notes: [
          'Multidimensional potency profile preserved without collapsing participant roles or authority into scalar YSI/DSI (§11).',
        ],
      },
      integrityProfile: {
        status:
          qualificationState === 'not_qualified'
            ? 'failed_qualification'
            : isInactiveConfig || threeValuedResult === 'indeterminate'
            ? 'indeterminate'
            : compromisedIds.length > 0 || modifications.some((m) => m.operation === 'attenuation')
            ? 'partially_compromised_preserved'
            : 'intact',
        requiredParticipantConditionIntact: isInactiveConfig ? 'indeterminate' : reqPartIntact,
        requiredRelationshipContinuityIntact: isInactiveConfig
          ? 'indeterminate'
          : requiredRelationships.length > 0
          ? true
          : participants.length <= 1
          ? true
          : 'indeterminate',
        dependencyIntegrityIntact: isInactiveConfig ? true : !inCycleBasin,
        competingRelationshipCount: conflictRefs.length,
        crossDivisionalContrastDetected: isInactiveConfig ? false : isCrossDivContrast,
        compromisedParticipantIds: isInactiveConfig ? [] : dedupeSorted(compromisedIds),
        internalConstraints: isInactiveConfig ? [] : participants.flatMap((p) => p.constrainedReasons),
        externalConstraints: isInactiveConfig
          ? []
          : modifications
              .filter((m) => m.operation === 'limitation' || m.operation === 'competition')
              .map((m) => m.modifiedCondition),
        constituentCancellationNeverAutoCancelsWhole: true,
        constraintsDoNotAutoCancel: true,
      },
      structuralSignificance: {
        relevantHouses: Array.from(housesSet).sort((a, b) => a - b),
        foundationalRelations: qualifiedFoundationalTargets,
        governanceResponsibilities: govResps,
        structuralDependencies: dedupeSorted(desc.sharedDependencies),
        sccIds: dedupeSorted(Array.from(sccSet)),
        inCycleBasin,
        clusterId: matchedK06Cluster?.clusterId ?? null,
        sharedMechanismId: sharedMechKey,
        mandatoryParticipantIds: dedupeSorted(mandatoryParticipantIds),
        exclusiveResponsibilities: govResps.slice(0, 3),
        alternativeSupportPathways: compensations.map((c) => c.description),
        contextualRelevance:
          housesSet.size > 0
            ? `Touches house(s) H${Array.from(housesSet).sort((a, b) => a - b).join(', H')}`
            : `Scoped to ${desc.chartFrame} (${desc.methodology})`,
        authorityCountInvolved: participants.filter(
          (p) => (p.healthSnapshot?.q04AuthorityRef?.governedHouseCount ?? 0) > 0
        ).length,
        multipliesPotencyByAuthority: false,
      },
      foundationalRelevance: {
        hasQualifiedFoundationalRelevance: qualifiedFoundationalTargets.length > 0,
        relatesToAscendant: relAsc,
        relatesToLagnesh: relLagnesh,
        relatesToFirstHouse: relH1,
        relatesToKendraNetwork: relKendra,
        relatesToTrikonaNetwork: relTrikona,
        relatesToFoundationalDependencies: inCycleBasin || relLagnesh,
        qualifiedTargetProperties: qualifiedFoundationalTargets,
        evidenceIds: allEvIds,
        circularFeedbackIntoQ03Blocked: true,
      },
      originalConditionSummary: originalSummary,
      applicableModifications: modifications,
      residualConditionSummary: residualSummary,
      independentCompensationRecords: compensations,
      clusterMembership: {
        clusterId: matchedK06Cluster?.clusterId ?? null,
        sharedMechanismId: sharedMechKey,
        isPrimaryRepresentative: true,
        coMemberConfigurationIds: [],
        coMemberNames: [],
        sharedCoreEntities: matchedK06Cluster?.sharedCoreEntities ?? allParticipantEntityIds,
        overlapType: matchedK06Cluster ? 'shared_mechanism_cluster' : 'independent_mechanism',
        repeatedNameInflationBlocked: true,
      },
      conflictReferences: conflictRefs,
      temporalAndDeliverability: {
        temporal: {
          natalInvariant: true,
          activationSubjects: dedupeSorted(participantNames),
          potentialTemporalEvidenceIds: potentialTemporalEvIds,
          activationPrerequisites: ['K09 Dasha/Gochar activation evaluation required'],
          mutatedByCurrentDashaOrTransit: false,
          deferredTo: 'K09',
        },
        deliverability: {
          deferredTo: 'K08',
          potencyDoesNotEstablishDeliverability: true,
          notes: ['Functional manifestation deliverability strictly quarantined to K08 (§33, YD-L15).'],
        },
      },
      dependability: {
        overallDependabilityCeiling: overallTrust,
        boundarySensitive: participants.some((p) =>
          p.healthSnapshot?.q02HealthRef.operatingConditionModifiers.includes('gandanta')
        ),
        birthTimeSensitive: participants.some(
          (p) => p.subject === 'Ascendant' || p.subject === 'Moon'
        ),
        provisionalEvidenceIds: provisionalEvIds,
        unaffectedVerifiedEvidenceIds: unaffectedVerifiedEvIds,
        q01DependabilityProfileId: `dep_cfg_${fastIdHex(desc.configurationId).slice(0, 14)}`,
        limitations,
      },
      sourceEvidenceIds: allEvIds,
      limitations,
      empiricalStatus: 'not_validated',
    });
  }

  // Group into §16 overlap clusters (sharedMechanismId) without erasing individual named configs
  const byMech = new Map<string, Q05Q06ConfigurationFoundationProfile[]>();
  for (const prof of rawProfiles) {
    const arr = byMech.get(prof.clusterMembership.sharedMechanismId) ?? [];
    arr.push(prof);
    byMech.set(prof.clusterMembership.sharedMechanismId, arr);
  }

  const clusters: Q05Q06ClusterSummary[] = [];
  for (const [mechId, members] of byMech.entries()) {
    members.sort((a, b) => a.configurationId.localeCompare(b.configurationId));
    const repId = members[0]?.configurationId ?? null;
    for (let i = 0; i < members.length; i++) {
      const m = members[i];
      m.clusterMembership.isPrimaryRepresentative = i === 0;
      m.clusterMembership.coMemberConfigurationIds = members
        .filter((o) => o.configurationId !== m.configurationId)
        .map((o) => o.configurationId);
      m.clusterMembership.coMemberNames = members
        .filter((o) => o.configurationId !== m.configurationId)
        .map((o) => o.name);
      if (members.length > 1) {
        m.clusterMembership.overlapType = 'shared_mechanism_cluster';
      }
    }
    clusters.push({
      clusterId: members[0]?.clusterMembership.clusterId ?? mechId,
      sharedMechanismId: mechId,
      polarClass: members[0]?.polarClass ?? 'neutral_or_mixed',
      sharedCoreEntities: dedupeSorted(
        members.flatMap((m) => m.clusterMembership.sharedCoreEntities)
      ),
      memberConfigurationIds: members.map((m) => m.configurationId),
      memberNames: members.map((m) => m.name),
      primaryRepresentativeId: repId,
      independentMechanismCount: 1,
      repeatedNameInflationBlocked: true,
    });
  }
  clusters.sort((a, b) => a.clusterId.localeCompare(b.clusterId));

  // Build §6 Coverage Inventory Report
  const countsByCategory = Object.fromEntries(
    Q05_Q06_COVERAGE_CATEGORIES.map((c) => [c, 0])
  ) as Record<Q05Q06CoverageCategory, number>;
  const countsByQualificationState = Object.fromEntries(
    Q05_Q06_QUALIFICATION_STATES.map((s) => [s, 0])
  ) as Record<Q05Q06QualificationState, number>;
  const countsByFamily: Record<string, number> = {};

  const entries: Q05Q06CoverageInventoryEntry[] = rawProfiles.map((p) => {
    countsByCategory[p.coverageCategory] += 1;
    countsByQualificationState[p.qualificationState] += 1;
    countsByFamily[p.configurationFamily] = (countsByFamily[p.configurationFamily] ?? 0) + 1;
    return {
      configurationId: p.configurationId,
      name: p.name,
      polarClass: p.polarClass,
      configurationKind: p.configurationKind,
      configurationFamily: p.configurationFamily,
      methodology: p.methodology,
      chartFrame: p.chartFrame,
      coverageCategory: p.coverageCategory,
      qualificationState: p.qualificationState,
      providerReportedPresent: p.providerObservation.present,
      locallyVerified: p.localVerification.status !== 'unverified_provider_only',
      ruleId: p.ruleId,
      missingEvidenceOrRuleReason:
        p.localVerification.status === 'unverified_provider_only'
          ? 'Provider observation preserved; awaiting future classical rule specification (§6).'
          : p.qualificationState === 'indeterminate'
          ? 'Missing required upstream astronomical/aspect evidence.'
          : null,
    };
  });

  const excludedOrUnqualifiedConfigurationIds = rawProfiles
    .filter(
      (p) =>
        p.qualificationState === 'not_qualified' ||
        p.qualificationState === 'not_evaluated' ||
        p.qualificationState === 'unsupported_by_current_registry'
    )
    .map((p) => p.configurationId);

  return {
    schemaVersion: Q05_Q06_SCHEMA_VERSION,
    chartVersion,
    sourceInputFingerprint: inputFingerprint,
    strictNonProvisional,
    q02R01ResolvedViaK04AspectLineage,
    coverageInventory: {
      totalConfigurationsInspected: rawProfiles.length,
      countsByCategory,
      countsByQualificationState,
      countsByFamily,
      entries,
      exhaustiveCoverageClaimed: false,
      limitations: [
        'Preserves existing K01–K07 configuration families without initiating an exhaustive classical Yoga/Dosha library (§6, §42).',
        'Provider-detected configurations lacking local classical verification are tracked honestly under provider_detected_locally_unverified (§5).',
      ],
    },
    expansionRegister: Q05Q06_EXPANSION_REGISTER,
    configurations: rawProfiles,
    clusters,
    excludedOrUnqualifiedConfigurationIds,
    executionTimeMs: Number((nowMs() - startMs).toFixed(3)),
    sourceChartImmutabilityVerified: true,
    empiricalStatus: 'not_validated',
  };
}
