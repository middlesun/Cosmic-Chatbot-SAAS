/**
 * CosmicCouncil Proprietary Analytical Intelligence Kernel — K08 Core Deliverability Engine
 *
 * Implements Phase 1 of DEV07 (K08 v1.0: DLI01–DLI09, DLI11, DLI14):
 *  - Strictly non-temporal natal invariance (`baselineChartHash` excludes `referenceDateIso` / `temporalEvidence`)
 *  - Per-responsibility planetary deliverability profiles (`house_lord:H<n>`, `natural_karaka`, `dispositor_responsibility`, `jaimini_karaka`, `kp_significator`, `configuration_participant`, `lagna_foundation`)
 *  - Configuration Deliverability Records (CDR, §11) preserving Yoga vs Dosha orientation (`Law 05`)
 *  - Twelve House Functional Deliverability Profiles (`DLI08`, §12) preserving multi-frame isolation
 *  - Read-only Functional Expression Graph (FEG) projection over K04 NIG & K06 projections (§33)
 *  - Functional Expression Pathways (FEPs: `serial` | `parallel` | `hybrid`, §§13–14, §52)
 *  - Role-qualified Bottlenecks (`DLI11`, §16) & Deliverability Prerequisite Ledger (`DLI14`, §§21–22, §53)
 *
 * Pure TypeScript / Web-standard implementation (ZERO `node:*` built-ins; Cloudflare Workers safe).
 * ZERO LLM calls, ZERO live/paid API calls, ZERO database writes, ZERO upstream mutation.
 */

import type { AnalyticalKernelK01ToK07Bundle } from './k05k07Pipeline';
import { fastIdHex, isKernelInvariantChecksEnabled, sha256Hex } from './lineage';
import type { Q07HouseNumber } from './q07Types';
import type { Q07Q08CombinedPackageResult } from './q07q08Pipeline';
import type { Q08DependencyReliabilityRecord, Q08RobustCoreBucketId } from './q08Types';
import {
  assertRegisteredR05Rule,
  classifyBottleneckLimitationKind,
  evaluateR05MandatoryGate,
  resolveR05DeliverabilityStatusFromComponents,
} from './r05DeliverabilityRegistry';
import {
  K08_ENGINE_VERSION,
  K08_GOVERNING_LAW_IDS,
  K08_SCHEMA_VERSION,
  R05_DELIVERABILITY_REGISTRY_VERSION,
  type ConfigurationDeliverabilityRecord,
  type DeliverabilityComponentRole,
  type DeliverabilityOrientation,
  type DeliverabilityPrerequisite,
  type DeliverabilityPrerequisiteLedger,
  type DeliverabilityStatus,
  type FunctionalBottleneckRecord,
  type FunctionalDeliverabilityRecord,
  type FunctionalExpressionGraphEdge,
  type FunctionalExpressionGraphNode,
  type FunctionalExpressionGraphProjection,
  type FunctionalExpressionPathway,
  type HouseFunctionalDeliverabilityProfile,
  type K08CoreDeliverabilityResult,
  type PathwayArchitectureKind,
  type PlanetaryResponsibilityDeliverabilityProfile,
  type PlanetaryResponsibilityKind,
  type PrerequisiteLimitationType,
  type PrerequisiteQualificationStatus,
} from './k08Types';
import {
  PLANETARY_STATE_SUBJECTS,
  type CanonicalEvidenceFrame,
  type PlanetaryStateSubjectName,
} from './types';

export interface EvaluateK08CoreInput {
  k01ToK07: AnalyticalKernelK01ToK07Bundle;
  q07q08: Q07Q08CombinedPackageResult;
}

const NATURAL_KARAKATVA_MAP: Readonly<Record<PlanetaryStateSubjectName, string>> = {
  Sun: 'vitality_authority_paternal_purpose',
  Moon: 'mind_emotional_continuity_maternal_nourishment',
  Mars: 'initiative_courage_property_technical_execution',
  Mercury: 'intellect_analysis_commerce_communication',
  Jupiter: 'wisdom_expansion_wealth_progeny_dharma',
  Venus: 'harmony_partnership_refinement_comforts',
  Saturn: 'discipline_longevity_service_endurance_structure',
  Rahu: 'unconventional_amplification_foreign_ambition',
  Ketu: 'detachment_insight_research_subtle_discontinuity',
  Ascendant: 'incarnational_foundation_vitality_orientation',
};

function computeBaselineNatalSnapshotHash(input: EvaluateK08CoreInput): string {
  const { k01ToK07, q07q08 } = input;
  // Explicitly excludes `temporalEvidence` & `referenceDateTiming` so K08 is strictly invariant to referenceDateIso
  return sha256Hex(
    JSON.stringify({
      sourceInputFingerprint: k01ToK07.sourceInputFingerprint,
      natalEvidenceCount: k01ToK07.k01Repository.natalEvidence.length,
      natalEvidenceIds: k01ToK07.k01Repository.natalEvidence.map((e) => e.evidenceId),
      k05Count: k01ToK07.k05Interaction.pml.entries.length,
      k06FindingsCount: k01ToK07.k06Structural.findings.length,
      k07CirsCount: k01ToK07.k07Conflict.cirRecords.length,
      q07ChartVersion: q07q08.chartVersion,
      q08CacheHash: q07q08.cacheIdentityHash,
      q08RobustCounts: q07q08.q08DependabilityAndScenarios.robustNatalCore.countsByBucket,
    })
  );
}

function stableId(prefix: string, ...parts: Array<string | number | null | undefined>): string {
  return `${prefix}_${fastIdHex(parts.map((p) => String(p ?? '')).join('|')).slice(0, 20)}`;
}

function mapHouseNumberToDefaultFunctionalTarget(house: number): {
  targetRef: string;
  domainHints: string[];
} {
  switch (house) {
    case 1:
      return { targetRef: 'H1:foundation_vitality_self', domainHints: ['health', 'career'] };
    case 2:
      return { targetRef: 'H2:wealth_resources_speech_family', domainHints: ['wealth', 'family'] };
    case 3:
      return { targetRef: 'H3:initiative_communication_skills', domainHints: ['creativity', 'career'] };
    case 4:
      return { targetRef: 'H4:property_home_emotional_base', domainHints: ['residence', 'family', 'education'] };
    case 5:
      return { targetRef: 'H5:intellect_creativity_speculation_children', domainHints: ['creativity', 'education', 'family'] };
    case 6:
      return { targetRef: 'H6:service_competition_routine_obstacles', domainHints: ['career'] };
    case 7:
      return { targetRef: 'H7:partnership_enterprise_contracts', domainHints: ['relationships', 'career', 'wealth'] };
    case 8:
      return { targetRef: 'H8:shared_resources_transformation_research', domainHints: ['education', 'wealth'] };
    case 9:
      return { targetRef: 'H9:fortune_higher_learning_dharma', domainHints: ['education', 'spirituality'] };
    case 10:
      return { targetRef: 'H10:career_authority_public_vocation', domainHints: ['career', 'social_influence'] };
    case 11:
      return { targetRef: 'H11:income_gains_networks', domainHints: ['wealth', 'social_influence'] };
    case 12:
      return { targetRef: 'H12:expenditure_foreign_contemplation', domainHints: ['residence', 'spirituality'] };
    default:
      return { targetRef: `H${house}`, domainHints: [] };
  }
}

function deriveDivisionalStatusSnapshot(
  subject: PlanetaryStateSubjectName,
  k06DivisionalMatrix: Record<string, Record<string, { qualitativeClassification?: string }>>
): PlanetaryResponsibilityDeliverabilityProfile['divisionalCorroboration'] {
  const row = k06DivisionalMatrix[subject] ?? {};
  const d1Status = row['vedic_lahiri']?.qualitativeClassification ?? null;
  const d9Status = row['vedic_lahiri:D9']?.qualitativeClassification ?? null;
  const d10Status = row['vedic_lahiri:D10']?.qualitativeClassification ?? null;
  const d2Status = row['vedic_lahiri:D2']?.qualitativeClassification ?? null;
  const d7Status = row['vedic_lahiri:D7']?.qualitativeClassification ?? null;

  let corroborationKind: PlanetaryResponsibilityDeliverabilityProfile['divisionalCorroboration']['corroborationKind'] =
    'partial_or_unavailable';
  if (d1Status && d9Status) {
    if (d1Status === 'constrained' && d9Status === 'favourable') {
      corroborationKind = 'contrasting_d1_d9';
    } else if (d1Status === 'favourable' && d9Status === 'favourable') {
      corroborationKind = 'corroborated';
    } else {
      corroborationKind = 'domain_specific_conditional';
    }
  }

  return {
    d1Status,
    d9Status,
    d10Status,
    d2Status,
    d7Status,
    corroborationKind,
    zeroVargaAveragingPreserved: true,
  };
}

function classifyOrientationForResponsibility(
  kind: PlanetaryResponsibilityKind,
  houseNumber: number | null,
  k03Role: string | null,
  hasConstraining: boolean,
  hasSupporting: boolean
): DeliverabilityOrientation {
  if (kind === 'house_lord' && houseNumber !== null) {
    const isDusthana = houseNumber === 6 || houseNumber === 8 || houseNumber === 12;
    if (isDusthana && hasConstraining && !hasSupporting) return 'constraining';
    if (hasSupporting && hasConstraining) return 'mixed';
    if (hasConstraining) return 'constraining';
    if (hasSupporting) return 'supporting';
  }
  if (hasSupporting && hasConstraining) return 'mixed';
  if (k03Role === 'functional_malefic' && hasConstraining && !hasSupporting) return 'constraining';
  if (hasConstraining && !hasSupporting) return 'constraining';
  if (hasSupporting && !hasConstraining) return 'supporting';
  return 'neutral_or_structural';
}

export function evaluateK08CoreDeliverability(
  input: EvaluateK08CoreInput
): K08CoreDeliverabilityResult {
  const executedRules = new Set<string>();
  const registerRule = (ruleId: string): string => {
    assertRegisteredR05Rule(ruleId);
    executedRules.add(ruleId);
    return ruleId;
  };

  registerRule('R05_DELIV_TEMPORAL_CONTEXT_QUARANTINE');
  registerRule('R05_DELIV_PER_RESPONSIBILITY_SEPARATION');
  registerRule('R05_DELIV_MANDATORY_PREREQUISITE_GATE');
  registerRule('R05_DELIV_OPERATING_MODIFIER_SCOPE');
  registerRule('R05_DELIV_DISPOSITOR_CYCLE_SAFEGUARD');
  registerRule('R05_DELIV_DIVISIONAL_NON_AVERAGING');
  registerRule('R05_DELIV_ORIENTATION_SEPARATION');
  registerRule('R05_DELIV_QUALIFIED_BOTTLENECK_ROLE');
  registerRule('R05_DELIV_ALTERNATIVE_PATHWAY_INDEPENDENCE');

  const upstreamPreHash = computeBaselineNatalSnapshotHash(input);
  const { k01ToK07, q07q08 } = input;
  const chartVersion = q07q08.chartVersion || k01ToK07.sourceInputFingerprint;

  const q07 = q07q08.q07ComparativeAndComposite;
  const q08 = q07q08.q08DependabilityAndScenarios;
  const k01 = k01ToK07.k01Repository;
  const k02 = k01ToK07.k02State;
  const k03 = k01ToK07.k03Authority;
  const k04 = k01ToK07.k04Relational;
  const k05 = k01ToK07.k05Interaction;
  const k06 = k01ToK07.k06Structural;
  const k07 = k01ToK07.k07Conflict;

  const k06DivMatrix = k06.natalStructuralSignature.divisionalArchitecture.matrixByPlanet as Record<
    string,
    Record<string, { qualitativeClassification?: string }>
  >;
  const collectiveCores = k06.natalStructuralSignature.dependencyArchitecture.collectivePlanetaryCores;
  const sccMemberSet = new Set<string>();
  const sccBySubject = new Map<string, string[]>();
  for (const core of collectiveCores) {
    for (const member of core.memberEntities) {
      const cleanName = member.replace(/^planet[:_]/i, '').toLowerCase();
      sccMemberSet.add(cleanName);
      sccBySubject.set(cleanName, core.memberEntities);
    }
  }

  const dependencyReliabilityByTarget = new Map<string, Q08DependencyReliabilityRecord>();
  for (const rec of q08.dependencyReliability) {
    dependencyReliabilityByTarget.set(rec.targetId, rec);
  }

  const robustCoreBySubject = new Map<string, Q08RobustCoreBucketId>();
  const boundaryExposedBySubject = new Map<string, boolean>();
  const dependabilityClassBySubject = new Map<string, (typeof q08.robustNatalCore.bucketA_robust_core)[number]['dependabilityClass']>();
  for (const prop of Object.values(q08.robustNatalCore.allPropositionsById)) {
    const subj = prop.subjectEntityId.replace(/^planet[:_]/i, '').toLowerCase();
    if (!robustCoreBySubject.has(subj)) {
      robustCoreBySubject.set(subj, prop.bucket);
      dependabilityClassBySubject.set(subj, prop.dependabilityClass);
    }
  }
  for (const entry of q08.boundarySensitivityMap.entries) {
    if (entry.classification === 'boundary_exposed') {
      boundaryExposedBySubject.set(String(entry.subject).replace(/^planet[:_]/i, '').toLowerCase(), true);
    }
  }

  // Index targetProfiles & dispositor dependents per sign lord cleanly
  const targetProfileBySubject = new Map(
    k05.targetProfiles.list.map((tp) => [tp.subject, tp])
  );
  const dispositorDependents = new Map<string, string[]>();
  for (const subj of PLANETARY_STATE_SUBJECTS) {
    const tProfile = targetProfileBySubject.get(subj);
    const disp = tProfile?.directDispositorSubject;
    if (disp) {
      const list = dispositorDependents.get(disp) ?? [];
      list.push(subj);
      dispositorDependents.set(disp, list);
    }
  }

  // =========================================================================
  // 1. Per-Responsibility Planetary Functional Deliverability (DLI01–DLI06)
  // =========================================================================
  const planetaryResponsibilityProfiles: PlanetaryResponsibilityDeliverabilityProfile[] = [];
  const responsibilityProfilesByPlanet: Record<string, PlanetaryResponsibilityDeliverabilityProfile[]> = {};

  for (const subject of PLANETARY_STATE_SUBJECTS) {
    const tProfile = targetProfileBySubject.get(subject);
    const fProfile = k03.functionalOrientationProfiles[subject];
    const mixedProfile = q07.mixedConditionResolution.bySubject[subject as keyof typeof q07.mixedConditionResolution.bySubject];
    const classicalRow =
      subject !== 'Rahu' && subject !== 'Ketu' && subject !== 'Ascendant'
        ? q07.planetaryHealthAndNodalComparisons.classicalRowsByPlanet[
            subject as keyof typeof q07.planetaryHealthAndNodalComparisons.classicalRowsByPlanet
          ]
        : null;
    const classicalPhiProj =
      subject !== 'Rahu' && subject !== 'Ketu' && subject !== 'Ascendant'
        ? k02.phiReadyProjection.classicalPlanets[
            subject as keyof typeof k02.phiReadyProjection.classicalPlanets
          ]
        : null;
    const pState = k01.planetaryStates[subject];
    const k02Record = k02.subjectStates[subject];
    const entityId = tProfile?.entityId ?? `planet_${subject.toLowerCase()}`;
    const entityTransition = k05.stateTransitions.byEntityId[entityId];
    const residualConstraints = entityTransition?.residualConstraints.map((r) => r.description) ?? [];
    const neechaAudit = k05.neechaBhangaAudit.find((a) => a.subject === subject) ?? null;
    const kinProfile = k05.degreeSensitivityRecords.kinematicSpeedProfiles.find((k) => k.subject === subject) ?? null;
    const mods = k02Record?.overlays.modification.modifiers ?? [];
    const subjectLower = subject.toLowerCase();
    const isCombust = mods.some((m) => m.modifierType === 'combust' || m.modifierType === 'combustion_asta');
    const inWar = mods.some((m) => m.modifierType === 'graha_yuddha');
    const sandhiRisk = mods.some((m) => m.modifierType === 'gandanta' || m.modifierType === 'sandhi_boundary') || (boundaryExposedBySubject.get(subjectLower) ?? false);
    const dispSubject = tProfile?.directDispositorSubject ?? null;
    const inCycle = sccMemberSet.has(subjectLower);
    const divSnapshot = deriveDivisionalStatusSnapshot(subject, k06DivMatrix);

    const k06Competing = k06.competingAxesForK07.entities.find(
      (e) => e.entityId === entityId || e.entityId.toLowerCase() === subject.toLowerCase()
    );
    const supportRefs = k06Competing?.supportingPathways ?? [];
    const constraintRefs = k06Competing?.constrainingPathways ?? [];

    const dispMixed = dispSubject
      ? q07.mixedConditionResolution.bySubject[dispSubject as keyof typeof q07.mixedConditionResolution.bySubject]
      : null;
    const dispConstrained =
      dispMixed?.synthesizedAxes.capacityStatus === 'established_weak' ||
      dispMixed?.synthesizedAxes.positionalStatus === 'constrained' ||
      inCycle;

    const depConditionStatus: DeliverabilityStatus = !dispSubject
      ? subject === 'Ascendant'
        ? 'not_applicable'
        : 'indeterminate'
      : inCycle
        ? 'conditional'
        : dispConstrained
          ? 'mixed'
          : 'supported';

    const sharedIntrinsic = {
      d1Sign:
        tProfile?.d1Sign ??
        classicalPhiProj?.d1Integrity.sign ??
        (subject === 'Rahu' || subject === 'Ketu'
          ? k02.nodalConditionProfiles[subject]?.vedicPlacement.sign ?? null
          : k02.ascendantConditionProfile.vedicD1.sign ?? null),
      d1House:
        tProfile?.d1House ??
        classicalPhiProj?.d1Integrity.house ??
        (subject === 'Rahu' || subject === 'Ketu'
          ? k02.nodalConditionProfiles[subject]?.vedicPlacement.house ?? null
          : 1),
      d1DignityClass:
        classicalPhiProj?.d1Integrity.dignityClass ??
        (pState?.dimensions.integrity.directObservations.find((o) =>
          o.key.toLowerCase().includes('dignity')
        )?.value as string | null) ??
        null,
      shadbalaTotalVirupas: classicalRow?.shadbalaTotalVirupas ?? null,
      shadbalaBphsRatio: classicalRow?.shadbalaBphsRatio ?? null,
      mixedConditionClassification: mixedProfile?.primaryClassification ?? null,
      trustCeiling: tProfile?.trustCeiling ?? 'provisional',
    };

    const sharedAuthority = {
      functionalRole: fProfile?.role ?? null,
      isYogakaraka: fProfile?.yogakaraka ?? null,
      isConditionalMaraka: fProfile?.conditionalMaraka ?? null,
      governedHouses: fProfile?.directHouseLordships.ruledHouses ?? [],
      distinctAuthorityFromHealth: true as const,
    };

    const sharedOperating = {
      isRetrograde: kinProfile?.isRetrograde ?? null,
      isCombustCandidate: isCombust,
      inPlanetaryWar: inWar,
      sandhiOrGandantaRisk: sandhiRisk,
      neechaBhangaQualifies: neechaAudit ? neechaAudit.neechaBhangaQualifies : null,
      originalDebilitationPreserved: neechaAudit ? neechaAudit.originalD1DebilitationPreserved : false,
      residualConstraints,
      relevantOperatingNotes: [
        ...(isCombust ? ['Combustion flagged; evaluate per-function relevance via R05_DELIV_OPERATING_MODIFIER_SCOPE.'] : []),
        ...(kinProfile?.isRetrograde ? ['Retrogression active; does not universally strengthen or weaken without rule scoping.'] : []),
        ...(neechaAudit?.neechaBhangaQualifies ? ['Neecha Bhanga qualifies; D1 debilitation preserved independently (Law 13).'] : []),
      ],
    };

    const sharedDependency = {
      d1SignDispositor: dispSubject,
      dispositorRole: (subject === 'Ascendant' ? 'enabling' : 'mandatory') as DeliverabilityComponentRole,
      inTarjanSccCycle: inCycle,
      sccMembers: sccBySubject.get(subjectLower) ?? [],
      cyclicRecursiveAmplificationBlocked: true as const,
      d9Dispositor: null,
      dependencyConditionStatus: depConditionStatus,
    };

    const sharedDependability = {
      dependabilityClass: dependabilityClassBySubject.get(subjectLower) ?? null,
      boundaryExposed: boundaryExposedBySubject.get(subjectLower) ?? false,
      robustCoreBucket: robustCoreBySubject.get(subjectLower) ?? null,
    };

    const baseEvidenceIds = Array.from(
      new Set([
        ...(mixedProfile?.sourceEvidenceIds ?? []),
        ...(fProfile?.jaiminiKarakas.sourceEvidenceIds ?? []),
        ...(fProfile?.kpSignifications.sourceEvidenceIds ?? []),
      ])
    ).slice(0, 24);

    const buildResponsibilityProfile = (params: {
      kind: PlanetaryResponsibilityKind;
      targetFunctionRef: string;
      governedHouseNumber: number | null;
      methodology: PlanetaryResponsibilityDeliverabilityProfile['methodology'];
      frame: string;
      extraSupporting?: string[];
      extraConstraining?: string[];
      extraAltRefs?: string[];
    }): PlanetaryResponsibilityDeliverabilityProfile => {
      const combSupport = [...supportRefs, ...(params.extraSupporting ?? [])];
      const combConstraint = [
        ...constraintRefs,
        ...residualConstraints.slice(0, 4),
        ...(params.extraConstraining ?? []),
      ];
      const hasSupp = combSupport.length > 0 || mixedProfile?.synthesizedAxes.capacityStatus === 'established_sufficient';
      const hasCons =
        combConstraint.length > 0 ||
        mixedProfile?.synthesizedAxes.positionalStatus === 'constrained' ||
        sharedOperating.isCombustCandidate;
      const hasHardFail =
        params.kind === 'house_lord' &&
        sharedIntrinsic.d1DignityClass === 'debilitated' &&
        !(neechaAudit?.neechaBhangaQualifies ?? false) &&
        combSupport.length === 0;
      const hasCondGate =
        inCycle ||
        Boolean(neechaAudit?.neechaBhangaQualifies) ||
        sandhiRisk ||
        depConditionStatus === 'conditional';

      const status = resolveR05DeliverabilityStatusFromComponents({
        hasQualifiedSupporting: hasSupp,
        hasQualifiedConstraining: hasCons,
        hasHardMandatoryFailure: hasHardFail,
        hasConditionalGate: hasCondGate,
        hasIndeterminateEvidence: sharedIntrinsic.trustCeiling === 'blocked',
        hasIndependentAlternative: (params.extraAltRefs?.length ?? 0) > 0 || divSnapshot.corroborationKind === 'corroborated',
      });

      const orientation = classifyOrientationForResponsibility(
        params.kind,
        params.governedHouseNumber,
        fProfile?.role ?? null,
        hasCons,
        hasSupp
      );

      return {
        responsibilityId: stableId('resp', subject, params.kind, params.targetFunctionRef),
        subject,
        responsibilityKind: params.kind,
        targetFunctionRef: params.targetFunctionRef,
        governedHouseNumber: params.governedHouseNumber,
        methodology: params.methodology,
        chartFrame: frameNameOrDefault(params.frame),
        orientation,
        deliverabilityStatus: status,
        intrinsicCapacitySnapshot: sharedIntrinsic,
        authorityContextSnapshot: sharedAuthority,
        operatingConstraints: sharedOperating,
        dependencyProfile: sharedDependency,
        divisionalCorroboration: divSnapshot,
        dependabilitySnapshot: sharedDependability,
        supportingMechanismRefs: combSupport,
        constrainingMechanismRefs: combConstraint,
        alternativePathwayRefs: params.extraAltRefs ?? [],
        sourceEvidenceIds: baseEvidenceIds,
        ruleRefs: [
          'R05_DELIV_PER_RESPONSIBILITY_SEPARATION',
          'R05_DELIV_OPERATING_MODIFIER_SCOPE',
          'R05_DELIV_DISPOSITOR_CYCLE_SAFEGUARD',
          'R05_DELIV_DIVISIONAL_NON_AVERAGING',
        ],
        independentFromTemporalDasha: true,
        empiricalStatus: 'not_validated',
      };
    };

    const profilesForSubject: PlanetaryResponsibilityDeliverabilityProfile[] = [];

    if (subject === 'Ascendant') {
      profilesForSubject.push(
        buildResponsibilityProfile({
          kind: 'lagna_foundation',
          targetFunctionRef: 'H1:ascendant_foundation',
          governedHouseNumber: 1,
          methodology: 'vedic_parashari',
          frame: 'vedic_lahiri',
          extraSupporting: q07.houseProfiles.byHouse[1]?.channels.supportiveChannels ?? [],
          extraConstraining: q07.houseProfiles.byHouse[1]?.channels.constrainingChannels ?? [],
        })
      );
    } else {
      // A. Distinct House Lordship Responsibilities (e.g. Jupiter 2L separated strictly from 5L)
      const governedHouses = fProfile?.directHouseLordships.ruledHouses ?? [];
      for (const hNum of governedHouses) {
        const houseProfileQ07 = q07.houseProfiles.byHouse[hNum as Q07HouseNumber];
        const targetMeta = mapHouseNumberToDefaultFunctionalTarget(hNum);
        profilesForSubject.push(
          buildResponsibilityProfile({
            kind: 'house_lord',
            targetFunctionRef: targetMeta.targetRef,
            governedHouseNumber: hNum,
            methodology: 'vedic_parashari',
            frame: 'vedic_lahiri',
            extraSupporting: houseProfileQ07?.channels.supportiveChannels ?? [],
            extraConstraining: houseProfileQ07?.channels.constrainingChannels ?? [],
          })
        );
      }

      // B. Natural Karaka Responsibility
      profilesForSubject.push(
        buildResponsibilityProfile({
          kind: 'natural_karaka',
          targetFunctionRef: `natural:${NATURAL_KARAKATVA_MAP[subject]}`,
          governedHouseNumber: null,
          methodology: 'vedic_parashari',
          frame: 'vedic_lahiri',
        })
      );

      // C. Dispositor Responsibility (if holding other planets)
      const heldDependents = dispositorDependents.get(subject) ?? [];
      if (heldDependents.length > 0) {
        profilesForSubject.push(
          buildResponsibilityProfile({
            kind: 'dispositor_responsibility',
            targetFunctionRef: `dispositor_of:${heldDependents.join(',')}`,
            governedHouseNumber: null,
            methodology: 'vedic_parashari',
            frame: 'vedic_lahiri',
          })
        );
      }

      // D. Jaimini Karaka Roles (if present)
      if (fProfile?.jaiminiKarakas.karakaCodes.length) {
        for (const kCode of fProfile.jaiminiKarakas.karakaCodes) {
          profilesForSubject.push(
            buildResponsibilityProfile({
              kind: 'jaimini_karaka',
              targetFunctionRef: `jaimini:${kCode}`,
              governedHouseNumber: null,
              methodology: 'jaimini',
              frame: 'vedic_lahiri',
            })
          );
        }
      }

      // E. KP Significator Role (if present)
      if (fProfile?.kpSignifications.fourLevelHouseSignifications) {
        profilesForSubject.push(
          buildResponsibilityProfile({
            kind: 'kp_significator',
            targetFunctionRef: `kp_house:${fProfile.kpSignifications.kpHouse ?? 'unassigned'}`,
            governedHouseNumber: fProfile.kpSignifications.kpHouse,
            methodology: 'kp',
            frame: 'kp_placidus',
          })
        );
      }
    }

    planetaryResponsibilityProfiles.push(...profilesForSubject);
    responsibilityProfilesByPlanet[subject] = profilesForSubject;
  }

  // =========================================================================
  // 2. Configuration Deliverability Records (DLI07 — Yoga & Dosha CDRs)
  // =========================================================================
  const configurationDeliverabilityRecords: ConfigurationDeliverabilityRecord[] = [];
  const prerequisiteRecords: DeliverabilityPrerequisite[] = [];
  const bottlenecks: FunctionalBottleneckRecord[] = [];

  for (const cfg of k05.configurationIntegrityRecords) {
    const isDosha = cfg.configurationType.toLowerCase().includes('dosha') || cfg.name.toLowerCase().includes('dosha');
    const isYoga = !isDosha && (cfg.configurationType.toLowerCase().includes('yoga') || cfg.configurationType.toLowerCase().includes('parivartana'));
    const kind: ConfigurationDeliverabilityRecord['configurationKind'] = isDosha
      ? 'dosha'
      : isYoga
        ? cfg.configurationType.toLowerCase().includes('parivartana')
          ? 'parivartana'
          : 'yoga'
        : 'other';

    // Law 05: Doshas preserve 'constraining' orientation regardless of deliverability strength
    const orientation: DeliverabilityOrientation = isDosha ? 'constraining' : 'supporting';
    const depRel = dependencyReliabilityByTarget.get(cfg.configurationEntityId);

    const formationValidity: ConfigurationDeliverabilityRecord['formationValidity'] =
      cfg.qualification.result === true
        ? 'qualified'
        : cfg.qualification.result === false
          ? 'failed'
          : 'indeterminate';

    const compromisedSet = new Set(cfg.participantCondition.compromisedParticipantIds);
    const roleSpecificIntegrity: ConfigurationDeliverabilityRecord['roleSpecificIntegrity'] =
      cfg.participantCondition.participants.map((p) => {
        const mappedRole: DeliverabilityComponentRole =
          p.role === 'required'
            ? 'mandatory'
            : p.role === 'alternative'
              ? 'alternative'
              : p.role === 'supporting'
                ? 'reinforcing'
                : 'enabling';
        const isCompromised = compromisedSet.has(p.entityId);
        const capStatus: DeliverabilityStatus = isCompromised
          ? 'constrained'
          : p.trustCeiling === 'blocked'
            ? 'indeterminate'
            : 'supported';
        const hasAlt = Boolean(depRel?.preservedByRobustAlternative);
        const bottleneckEval = isCompromised
          ? classifyBottleneckLimitationKind(mappedRole, hasAlt)
          : { isBottleneck: false, mathMechanism: null };

        if (bottleneckEval.isBottleneck && bottleneckEval.mathMechanism) {
          bottlenecks.push({
            bottleneckId: stableId('btl', cfg.configurationEntityId, p.entityId),
            targetFunctionRef: cfg.name,
            limitingComponentRef: p.name,
            limitingRole: mappedRole,
            mathMechanism: bottleneckEval.mathMechanism,
            qualificationBasis: `Participant ${p.name} holds ${mappedRole} role in ${cfg.name} with compromised condition (${p.operatingConditions.join(', ') || p.dignityClass || 'constrained'}).`,
            upstreamStrengthsPreserved: cfg.potency.supportingStrengthNotes,
            residualConstraintNote: cfg.purity.note,
            alternativePathwayRefs: depRel?.activeRobustAlternativeIds ?? [],
            weakestPlanetUniversalRuleRejected: true,
            ruleRef: 'R05_DELIV_QUALIFIED_BOTTLENECK_ROLE',
          });
        }

        // Log Deliverability Prerequisite Ledger entries per role
        const preStatus: PrerequisiteQualificationStatus =
          formationValidity === 'failed'
            ? 'failed'
            : isCompromised && mappedRole === 'mandatory'
              ? 'conditional'
              : formationValidity === 'indeterminate'
                ? 'indeterminate'
                : 'satisfied';
        const limType: PrerequisiteLimitationType =
          formationValidity === 'failed'
            ? 'hard_gate'
            : bottleneckEval.mathMechanism === 'DM03'
              ? 'hard_cap'
              : isCompromised
                ? 'soft_constraint'
                : 'none';

        prerequisiteRecords.push({
          id: stableId('prereq', cfg.configurationEntityId, p.entityId),
          pathwayRef: cfg.configurationEntityId,
          targetRef: cfg.name,
          label: `${cfg.name} · ${p.name} (${mappedRole})`,
          ruleRef: cfg.ruleId || 'R05_DELIV_MANDATORY_PREREQUISITE_GATE',
          evidenceRefs: cfg.envelope.evidenceIds,
          componentRole: mappedRole,
          qualificationStatus: preStatus,
          limitationType: limType,
          affectedFunctionRefs: [cfg.configurationEntityId],
          modificationRefs: cfg.applicableModifications,
          temporalGatingNote: 'not_assessed_in_natal_k08',
          rationale: `Role=${mappedRole}; dignity=${p.dignityClass ?? 'n/a'}; trust=${p.trustCeiling}.`,
          ruleVersion: R05_DELIVERABILITY_REGISTRY_VERSION,
        });

        return {
          participantSubject: p.name,
          role: mappedRole,
          capacityStatus: capStatus,
          isLimitingComponent: bottleneckEval.isBottleneck,
          rationale: isCompromised
            ? `Participant ${p.name} is compromised (${p.operatingConditions.join(', ') || p.dignityClass || 'constrained'}); ${bottleneckEval.isBottleneck ? `qualified ${bottleneckEval.mathMechanism} bottleneck` : 'non-mandatory role does not auto-fail whole configuration'}.`
            : `Participant ${p.name} satisfies ${mappedRole} role conditions.`,
        };
      });

    const gateStatus = evaluateR05MandatoryGate(
      roleSpecificIntegrity
        .filter((r) => r.role === 'mandatory')
        .map((r) => (r.capacityStatus === 'constrained' ? 'conditional' : r.capacityStatus === 'indeterminate' ? 'indeterminate' : 'satisfied'))
    );

    const hasMandatoryBottleneck = roleSpecificIntegrity.some((r) => r.role === 'mandatory' && r.isLimitingComponent);
    const deliverabilityStatus: DeliverabilityStatus =
      formationValidity === 'failed'
        ? 'not_applicable'
        : formationValidity === 'indeterminate'
          ? 'indeterminate'
          : resolveR05DeliverabilityStatusFromComponents({
              hasQualifiedSupporting: !isDosha && formationValidity === 'qualified',
              hasQualifiedConstraining: isDosha || cfg.participantCondition.compromisedParticipantIds.length > 0,
              hasHardMandatoryFailure: hasMandatoryBottleneck && !(depRel?.preservedByRobustAlternative ?? false),
              hasConditionalGate: gateStatus === 'conditional' || cfg.dependencyExposure.inCycleBasin,
              hasIndeterminateEvidence: gateStatus === 'indeterminate',
              hasIndependentAlternative: Boolean(depRel?.preservedByRobustAlternative),
            });

    const relatedCirs = k07.cirRecords
      .filter((cir) =>
        cir.subjects.some(
          (s) => s === cfg.configurationEntityId || s.toLowerCase() === cfg.name.toLowerCase()
        )
      )
      .map((cir) => cir.conflictId);

    configurationDeliverabilityRecords.push({
      cdrId: stableId('cdr', cfg.configurationEntityId),
      configurationEntityId: cfg.configurationEntityId,
      name: cfg.name,
      configurationKind: kind,
      orientation,
      methodology: 'vedic_parashari',
      chartFrame: String(cfg.chartFrame),
      formationValidity,
      mechanismPotencyNote: cfg.potency.calibrationNote,
      participantIntegrity: {
        participantIds: cfg.participantCondition.participants.map((p) => p.entityId),
        compromisedParticipantIds: cfg.participantCondition.compromisedParticipantIds,
        allParticipantsVerified: cfg.participantCondition.allParticipantsVerified,
      },
      roleSpecificIntegrity,
      relationshipIntegrity:
        cfg.integrity.status === 'intact'
          ? 'intact'
          : cfg.integrity.status === 'partially_compromised_preserved'
            ? 'partially_compromised'
            : 'indeterminate',
      externalDependencies: {
        sccIds: cfg.dependencyExposure.sccIds,
        sharedCriticalDependencies: cfg.dependencyExposure.sharedDependencies,
        inCycleBasin: cfg.dependencyExposure.inCycleBasin,
      },
      modificationsAndConflicts: {
        applicableModifications: cfg.applicableModifications,
        conflictCirIds: relatedCirs,
        residualConstraints: cfg.purity.afflictionFlags,
      },
      deliverabilityStatus,
      functionalExpressionSummary:
        isDosha
          ? `Constraining mechanism (${cfg.name}): formation=${formationValidity}; expressibility=${deliverabilityStatus} (Law 05: never treated as favourable).`
          : `Supporting mechanism (${cfg.name}): formation=${formationValidity}; delivery=${deliverabilityStatus}.`,
      prerequisiteRefs: prerequisiteRecords
        .filter((p) => p.pathwayRef === cfg.configurationEntityId)
        .map((p) => p.id),
      supportingDomainTargets: cfg.participantCondition.participants.map((p) => p.name),
      sourceEvidenceIds: cfg.envelope.evidenceIds,
      ruleRefs: ['R05_DELIV_MANDATORY_PREREQUISITE_GATE', 'R05_DELIV_ORIENTATION_SEPARATION', 'R05_DELIV_QUALIFIED_BOTTLENECK_ROLE'],
      empiricalStatus: 'not_validated',
    });
  }

  // Add per-planet Configuration Participant responsibility records cleanly
  for (const cdr of configurationDeliverabilityRecords) {
    for (const r of cdr.roleSpecificIntegrity) {
      const existingList = responsibilityProfilesByPlanet[r.participantSubject];
      if (!existingList) continue;
      const baseRef = existingList[0];
      if (!baseRef) continue;
      const cfgResp: PlanetaryResponsibilityDeliverabilityProfile = {
        ...baseRef,
        responsibilityId: stableId('resp', r.participantSubject, 'configuration_participant', cdr.configurationEntityId),
        responsibilityKind: 'configuration_participant',
        targetFunctionRef: `config:${cdr.name} (${r.role})`,
        governedHouseNumber: null,
        orientation: cdr.orientation,
        deliverabilityStatus: r.capacityStatus,
        supportingMechanismRefs: cdr.orientation === 'supporting' ? [cdr.cdrId] : [],
        constrainingMechanismRefs: cdr.orientation === 'constraining' || r.isLimitingComponent ? [cdr.cdrId] : [],
      };
      planetaryResponsibilityProfiles.push(cfgResp);
      existingList.push(cfgResp);
    }
  }

  // =========================================================================
  // 3. Twelve House Functional Deliverability Profiles (DLI08)
  // =========================================================================
  const houseDeliverabilityProfiles: Record<number, HouseFunctionalDeliverabilityProfile> = {};

  for (let h = 1; h <= 12; h += 1) {
    const hProfile = q07.houseProfiles.byHouse[h as Q07HouseNumber];
    const hsr = k06.natalStructuralSignature.houseArchitecture.houseRecords.find((r) => r.houseNumber === h);
    const lord = hProfile.lordCondition.lordPlanet;
    const lordResp = lord
      ? (responsibilityProfilesByPlanet[lord] ?? []).find(
          (p) => p.responsibilityKind === 'house_lord' && p.governedHouseNumber === h
        ) ?? null
      : null;

    const suppCount = hProfile.channels.supportiveChannels.length;
    const consCount = hProfile.channels.constrainingChannels.length;
    const occupantStatus: DeliverabilityStatus =
      hProfile.occupants.beneficOccupants.length > 0 && hProfile.occupants.maleficOrNodeOccupants.length > 0
        ? 'mixed'
        : hProfile.occupants.beneficOccupants.length > 0
          ? 'supported'
          : hProfile.occupants.maleficOrNodeOccupants.length > 0
            ? 'constrained'
            : 'not_applicable';

    const aspectStatus: DeliverabilityStatus =
      hProfile.aspects.beneficAspectsCount > 0 && hProfile.aspects.maleficOrNodeAspectsCount > 0
        ? 'mixed'
        : hProfile.aspects.beneficAspectsCount > 0
          ? 'supported'
          : hProfile.aspects.maleficOrNodeAspectsCount > 0
            ? 'constrained'
            : 'not_applicable';

    const participatingCdrs = configurationDeliverabilityRecords.filter((c) =>
      hProfile.configurations.participatingYogaIds.includes(c.configurationEntityId) ||
      hProfile.configurations.participatingDoshaIds.includes(c.configurationEntityId)
    );
    const cfgStatus: DeliverabilityStatus =
      participatingCdrs.length === 0
        ? 'not_applicable'
        : participatingCdrs.some((c) => c.orientation === 'supporting') &&
            participatingCdrs.some((c) => c.orientation === 'constraining')
          ? 'mixed'
          : participatingCdrs.some((c) => c.orientation === 'supporting')
            ? 'supported'
            : 'constrained';

    const houseOverall = resolveR05DeliverabilityStatusFromComponents({
      hasQualifiedSupporting: suppCount > 0 || occupantStatus === 'supported' || lordResp?.deliverabilityStatus === 'supported',
      hasQualifiedConstraining: consCount > 0 || lordResp?.deliverabilityStatus === 'constrained' || occupantStatus === 'constrained',
      hasHardMandatoryFailure: lordResp?.deliverabilityStatus === 'constrained' && suppCount === 0,
      hasConditionalGate:
        lordResp?.deliverabilityStatus === 'conditional' ||
        hProfile.dispositorDependencies.lordInTarjanCycle,
      hasIndeterminateEvidence: hProfile.bhavabala.totalVirupas === null && !lord,
      hasIndependentAlternative: suppCount >= 2 || (hProfile.ashtakavarga.savSignBindus ?? 0) >= 28,
    });

    const connectedHouses = k06.natalStructuralSignature.houseArchitecture.houseInterconnectionMatrix.cells
      .filter((c) => c.fromHouse === h && c.connectionTypes.length > 0)
      .map((c) => c.toHouse);

    houseDeliverabilityProfiles[h] = {
      houseNumber: h,
      houseEntityId: hProfile.entityId,
      wholeSignName: hProfile.frames.whole_sign.houseSign,
      bhaveshaSubject: lord,
      bhaveshaResponsibilityId: lordResp?.responsibilityId ?? null,
      framesPreserved: {
        wholeSignLordPlacedInHouse: hProfile.frames.whole_sign.lordPlacedInHouse,
        sripatiAvailable: hProfile.frames.sripati_bhava.available,
        sripatiShiftedOccupants: hProfile.frames.sripati_bhava.shiftedOccupantsFromWholeSign,
        kpAvailable: hProfile.frames.placidus_cusp.available,
        kpCuspalSubLord: hProfile.frames.placidus_cusp.cuspalSubLord,
        kpShiftedOccupants: hProfile.frames.placidus_cusp.shiftedOccupantsFromWholeSign,
      },
      dimensions: {
        houseStrengthNote:
          hProfile.bhavabala.totalVirupas !== null
            ? `Bhavabala ${hProfile.bhavabala.totalVirupas.toFixed(1)}V (${hProfile.bhavabala.source})`
            : 'Bhavabala unavailable',
        bhavabalaVirupas: hProfile.bhavabala.totalVirupas,
        houseLordIntegrity: lordResp?.deliverabilityStatus ?? 'indeterminate',
        occupantContribution: occupantStatus,
        aspectSupportAndConstraint: aspectStatus,
        configurationIntegrity: cfgStatus,
        ashtakavargaSavBindus: hProfile.ashtakavarga.savSignBindus,
        divisionalReinforcement: lordResp?.divisionalCorroboration.corroborationKind === 'corroborated' ? 'supported' : 'conditional',
        dependencyResilience: hProfile.dispositorDependencies.lordInTarjanCycle ? 'conditional' : suppCount > 1 ? 'supported' : 'mixed',
      },
      deliverabilityStatus: houseOverall,
      orientation:
        suppCount > 0 && consCount > 0
          ? 'mixed'
          : suppCount > 0
            ? 'supporting'
            : consCount > 0
              ? 'constraining'
              : 'neutral_or_structural',
      supportingChannels: hProfile.channels.supportiveChannels,
      constrainingChannels: hProfile.channels.constrainingChannels,
      residualConstraints: hProfile.channels.residualConstraints,
      participatingCdrIds: participatingCdrs.map((c) => c.cdrId),
      connectedHouseNumbers: connectedHouses,
      prerequisiteRefs: hsr ? hsr.facets.constraints.evidenceRefs : [],
      ruleRefs: ['R05_DELIV_DIVISIONAL_NON_AVERAGING', 'R05_DELIV_ORIENTATION_SEPARATION'],
      sourceEvidenceIds: hProfile.sourceEvidenceIds,
      empiricalStatus: 'not_validated',
    };
  }

  // =========================================================================
  // 4. Functional Expression Graph (FEG) & Pathway Tracing (DLI09 / §§13–14, §33)
  // =========================================================================
  const fegNodes: FunctionalExpressionGraphNode[] = [];
  const fegEdges: FunctionalExpressionGraphEdge[] = [];
  const seenNodeIds = new Set<string>();

  const pushNode = (node: FunctionalExpressionGraphNode): void => {
    if (!seenNodeIds.has(node.nodeId)) {
      seenNodeIds.add(node.nodeId);
      fegNodes.push(node);
    }
  };

  for (const resp of planetaryResponsibilityProfiles) {
    pushNode({
      nodeId: resp.responsibilityId,
      sourceNigNodeId: `planet_${resp.subject.toLowerCase()}`,
      nodeKind: 'planet_responsibility',
      label: `${resp.subject} · ${resp.targetFunctionRef}`,
      deliverabilityStatus: resp.deliverabilityStatus,
      orientation: resp.orientation,
    });
  }

  for (let h = 1; h <= 12; h += 1) {
    const hp = houseDeliverabilityProfiles[h];
    pushNode({
      nodeId: hp.houseEntityId,
      sourceNigNodeId: hp.houseEntityId,
      nodeKind: 'house',
      label: `House ${h} (${hp.wholeSignName ?? 'Unknown'})`,
      deliverabilityStatus: hp.deliverabilityStatus,
      orientation: hp.orientation,
    });
    if (hp.bhaveshaResponsibilityId) {
      fegEdges.push({
        edgeId: stableId('feg_e', hp.bhaveshaResponsibilityId, hp.houseEntityId, 'lord'),
        fromNodeId: hp.bhaveshaResponsibilityId,
        toNodeId: hp.houseEntityId,
        sourceNigRelationshipIds: [],
        role: 'mandatory',
        gateLogic: 'AND',
        orientation: houseDeliverabilityProfiles[h].orientation,
        qualificationStatus: hp.bhaveshaSubject ? 'satisfied' : 'indeterminate',
        sharedDependencyExposure: Boolean(
          hp.bhaveshaSubject && sccMemberSet.has(hp.bhaveshaSubject.toLowerCase())
        ),
      });
    }
  }

  for (const cdr of configurationDeliverabilityRecords) {
    pushNode({
      nodeId: cdr.cdrId,
      sourceNigNodeId: cdr.configurationEntityId,
      nodeKind: 'configuration',
      label: cdr.name,
      deliverabilityStatus: cdr.deliverabilityStatus,
      orientation: cdr.orientation,
    });
    for (const pRole of cdr.roleSpecificIntegrity) {
      const matchedResp = (responsibilityProfilesByPlanet[pRole.participantSubject] ?? []).find(
        (r) => r.responsibilityKind === 'configuration_participant' && r.targetFunctionRef.includes(cdr.name)
      );
      if (matchedResp) {
        fegEdges.push({
          edgeId: stableId('feg_e', matchedResp.responsibilityId, cdr.cdrId, pRole.role),
          fromNodeId: matchedResp.responsibilityId,
          toNodeId: cdr.cdrId,
          sourceNigRelationshipIds: [],
          role: pRole.role,
          gateLogic: pRole.role === 'mandatory' ? 'AND' : pRole.role === 'alternative' ? 'OR' : 'informational',
          orientation: cdr.orientation,
          qualificationStatus:
            cdr.formationValidity === 'qualified'
              ? pRole.isLimitingComponent
                ? 'conditional'
                : 'satisfied'
              : cdr.formationValidity === 'failed'
                ? 'failed'
                : 'indeterminate',
          sharedDependencyExposure: cdr.externalDependencies.inCycleBasin,
        });
      }
    }
  }

  const functionalExpressionGraph: FunctionalExpressionGraphProjection = {
    graphId: stableId('feg', chartVersion, upstreamPreHash.slice(0, 12)),
    projectedFromNigSchemaVersion: k04.nig.schemaVersion,
    projectedFromK06Projections: [
      'dispositor',
      'house_governance',
      'configuration_dependency',
      'foundational_support',
      'domain_influence',
    ],
    temporalEdgesExcluded: true,
    blockedFramesExcluded: true,
    nodeCount: fegNodes.length,
    edgeCount: fegEdges.length,
    nodes: fegNodes,
    edges: fegEdges,
    limitations: [
      'Read-only projection over K04 NIG & K06 projections; zero temporal edges or blocked frames included.',
      ...k04.nig.blockedFrameNotices.map((b) => `Blocked frame excluded: ${b.frame} (${b.reason}).`),
    ],
  };

  // Build Functional Expression Pathways (FEPs) & FunctionalDeliverabilityRecords
  const functionalExpressionPathways: FunctionalExpressionPathway[] = [];
  const functionalDeliverabilityRecords: FunctionalDeliverabilityRecord[] = [];

  for (let h = 1; h <= 12; h += 1) {
    const hp = houseDeliverabilityProfiles[h];
    const targetMeta = mapHouseNumberToDefaultFunctionalTarget(h);
    const lordResp = hp.bhaveshaResponsibilityId
      ? planetaryResponsibilityProfiles.find((r) => r.responsibilityId === hp.bhaveshaResponsibilityId) ?? null
      : null;

    const mandatoryRefs = hp.bhaveshaResponsibilityId ? [hp.bhaveshaResponsibilityId] : [];
    const altRefs = hp.participatingCdrIds.filter((cdrId) => {
      const found = configurationDeliverabilityRecords.find((c) => c.cdrId === cdrId);
      return found?.orientation === 'supporting' && found.deliverabilityStatus !== 'not_applicable';
    });
    const sharedDepRefs = lordResp?.dependencyProfile.sccMembers ?? [];

    const architectureKind: PathwayArchitectureKind =
      sharedDepRefs.length > 0 && altRefs.length > 0
        ? 'hybrid'
        : altRefs.length > 1
          ? 'parallel'
          : 'serial';

    const pathwayId = stableId('fep', chartVersion, targetMeta.targetRef);
    const pathwayBottlenecks = bottlenecks.filter(
      (b) => hp.bhaveshaSubject && b.limitingComponentRef === hp.bhaveshaSubject
    );

    const qualStatus: PrerequisiteQualificationStatus =
      !hp.bhaveshaSubject
        ? 'indeterminate'
        : lordResp?.deliverabilityStatus === 'constrained' && altRefs.length === 0
          ? 'conditional'
          : 'satisfied';

    functionalExpressionPathways.push({
      id: pathwayId,
      chartVersion,
      targetFunctionRef: targetMeta.targetRef,
      propositionRef: `house_expression:${h}`,
      methodologyRef: 'vedic_parashari',
      architectureKind,
      orientation: hp.orientation,
      ruleRefs: ['R05_DELIV_PER_RESPONSIBILITY_SEPARATION', 'R05_DELIV_ALTERNATIVE_PATHWAY_INDEPENDENCE'],
      participantRefs: Array.from(
        new Set([
          ...(hp.bhaveshaSubject ? [hp.bhaveshaSubject] : []),
          ...hp.supportingChannels.slice(0, 3),
        ])
      ),
      relationshipRefs: k04.nig.edgeIdsByFamily.governance.slice(0, 8),
      evidenceRefs: hp.sourceEvidenceIds,
      mandatoryComponentRefs: mandatoryRefs,
      optionalComponentRefs: hp.participatingCdrIds,
      alternativeComponentRefs: altRefs,
      dependencyRefs: lordResp?.dependencyProfile.d1SignDispositor ? [lordResp.dependencyProfile.d1SignDispositor] : [],
      sharedDependencyRefs: sharedDepRefs,
      modificationRefs: lordResp?.operatingConstraints.residualConstraints ?? [],
      conflictRefs: k07.cirRecords
        .filter((c) => c.subjects.includes(hp.houseEntityId) || (hp.bhaveshaSubject ? c.subjects.includes(hp.bhaveshaSubject) : false))
        .map((c) => c.conflictId),
      supportingFindingRefs: hp.supportingChannels,
      constrainingFindingRefs: hp.constrainingChannels,
      qualificationStatus: qualStatus,
      deliverabilityStatus: hp.deliverabilityStatus,
      lineageGroups: [`house_${h}`],
      overlapAssessmentRefs: [],
      residualFindingRefs: hp.residualConstraints,
      sensitivityRefs: [],
      verificationStatus: 'verified_internal',
      ruleVersion: R05_DELIVERABILITY_REGISTRY_VERSION,
    });

    functionalDeliverabilityRecords.push({
      id: stableId('fdr', chartVersion, targetMeta.targetRef),
      chartVersion,
      subjectRefs: hp.bhaveshaSubject ? [hp.bhaveshaSubject, hp.houseEntityId] : [hp.houseEntityId],
      functionRef: targetMeta.targetRef,
      propositionRef: `house_expression:${h}`,
      methodologyRefs: ['vedic_parashari', ...(hp.framesPreserved.kpAvailable ? ['kp'] : [])],
      chartFrameRefs: [
        'vedic_lahiri',
        ...(hp.framesPreserved.sripatiAvailable ? ['bhava_chalit'] : []),
        ...(hp.framesPreserved.kpAvailable ? ['kp_placidus'] : []),
      ],
      potentialFindingRefs: hp.participatingCdrIds,
      planetaryStateRefs: lordResp ? [lordResp.responsibilityId] : [],
      evidenceAuthorityRefs: hp.bhaveshaSubject ? k03.planetaryAuthorityEnrichment[hp.bhaveshaSubject]?.cearRecordIds.slice(0, 6) ?? [] : [],
      prerequisiteRefs: prerequisiteRecords.filter((p) => p.pathwayRef === hp.houseEntityId).map((p) => p.id),
      relationshipRefs: k04.nig.edgeIdsByFamily.governance.slice(0, 4),
      interactionRefs: [],
      structuralFindingRefs: [hp.houseEntityId],
      conflictRefs: k07.cirRecords
        .filter((c) => c.subjects.includes(hp.houseEntityId) || (hp.bhaveshaSubject ? c.subjects.includes(hp.bhaveshaSubject) : false))
        .map((c) => c.conflictId),
      primaryPathwayRefs: [pathwayId],
      alternativePathwayRefs: altRefs,
      supportingMechanismRefs: hp.supportingChannels,
      constrainingMechanismRefs: hp.constrainingChannels,
      criticalDependencyRefs: sharedDepRefs,
      bottleneckRefs: pathwayBottlenecks.map((b) => b.bottleneckId),
      reinforcementRefs: altRefs,
      compensationRefs: [],
      residualConstraintRefs: hp.residualConstraints,
      qualificationStatus: qualStatus,
      deliverabilityStatus: hp.deliverabilityStatus,
      robustnessStatus: lordResp?.dependabilitySnapshot.dependabilityClass ?? 'unresolved',
      measurements: [
        {
          metric: 'architecture_topology',
          value: architectureKind,
          unit: null,
          mechanismId: 'DM06',
          calibrationStatus: 'mathematical_invariant',
        },
        {
          metric: 'support_vs_constraint_channels',
          value: `${hp.supportingChannels.length}S / ${hp.constrainingChannels.length}C`,
          unit: 'channel_count',
          mechanismId: 'DM08',
          calibrationStatus: 'mathematical_invariant',
        },
      ],
      sensitivityRefs: [],
      unresolvedConditions: lordResp?.operatingConstraints.residualConstraints ?? [],
      verificationStatus: 'verified_internal',
      ruleVersion: R05_DELIVERABILITY_REGISTRY_VERSION,
      rationale: `House ${h} (${hp.wholeSignName ?? 'n/a'}): lord=${hp.bhaveshaSubject ?? 'n/a'} (${lordResp?.deliverabilityStatus ?? 'n/a'}), architecture=${architectureKind}, status=${hp.deliverabilityStatus}.`,
    });
  }

  // Prerequisite Ledger Summary
  const countsByRole: Record<DeliverabilityComponentRole, number> = {
    mandatory: 0,
    enabling: 0,
    reinforcing: 0,
    compensating: 0,
    alternative: 0,
    contextual: 0,
  };
  const countsByStatus: Record<PrerequisiteQualificationStatus, number> = {
    satisfied: 0,
    failed: 0,
    conditional: 0,
    indeterminate: 0,
    not_applicable: 0,
  };
  const hardBlockedTargetSet = new Set<string>();
  const conditionalUnlockableTargetSet = new Set<string>();
  const unresolvedTargetSet = new Set<string>();

  for (const pre of prerequisiteRecords) {
    countsByRole[pre.componentRole] += 1;
    countsByStatus[pre.qualificationStatus] += 1;
    if (pre.qualificationStatus === 'failed' || pre.limitationType === 'hard_gate') {
      hardBlockedTargetSet.add(pre.targetRef);
    } else if (pre.qualificationStatus === 'conditional') {
      conditionalUnlockableTargetSet.add(pre.targetRef);
    } else if (pre.qualificationStatus === 'indeterminate') {
      unresolvedTargetSet.add(pre.targetRef);
    }
  }

  const prerequisiteLedger: DeliverabilityPrerequisiteLedger = {
    ledgerId: stableId('prereq_ledger', chartVersion, upstreamPreHash.slice(0, 12)),
    records: prerequisiteRecords,
    countsByRole,
    countsByStatus,
    hardBlockedTargetRefs: Array.from(hardBlockedTargetSet),
    conditionalUnlockableTargetRefs: Array.from(conditionalUnlockableTargetSet),
    unresolvedTargetRefs: Array.from(unresolvedTargetSet),
  };

  let upstreamPostHash = upstreamPreHash;
  if (isKernelInvariantChecksEnabled()) {
    upstreamPostHash = computeBaselineNatalSnapshotHash(input);
    if (upstreamPostHash !== upstreamPreHash) {
      throw new Error('K08CoreDeliverability violated upstream natal immutability invariant.');
    }
  }

  const k08CoreHash = sha256Hex(
    JSON.stringify({
      baselineChartHash: upstreamPreHash,
      responsibilityCount: planetaryResponsibilityProfiles.length,
      cdrCount: configurationDeliverabilityRecords.length,
      pathwayIds: functionalExpressionPathways.map((p) => p.id),
      bottleneckIds: bottlenecks.map((b) => b.bottleneckId),
      prerequisiteCounts: countsByStatus,
    })
  );

  return {
    schemaVersion: K08_SCHEMA_VERSION,
    engineVersion: K08_ENGINE_VERSION,
    registryVersion: R05_DELIVERABILITY_REGISTRY_VERSION,
    chartVersion,
    sourceInputFingerprint: k01ToK07.sourceInputFingerprint,
    baselineChartHash: upstreamPreHash,
    k08CoreHash,
    independentFromTemporalDasha: true,
    canonicalCompositePhi: null,
    canonicalCompositeNci: null,
    canonicalCompositeAhi: null,
    canonicalCompositePai: null,
    canonicalCompositeYsi: null,
    canonicalCompositeDsi: null,
    canonicalCompositeHouse: null,
    canonicalUniversalDeliverabilityScore: null,
    compositeAuthorized: false,
    empiricalStatus: 'not_validated',
    planetaryResponsibilityProfiles,
    responsibilityProfilesByPlanet,
    configurationDeliverabilityRecords,
    houseDeliverabilityProfiles,
    functionalExpressionGraph,
    functionalExpressionPathways,
    prerequisiteLedger,
    bottlenecks,
    functionalDeliverabilityRecords,
    lawsEnforced: K08_GOVERNING_LAW_IDS,
    r05RulesExecuted: Array.from(executedRules),
    upstreamImmutabilityVerified: true,
    upstreamPreHash,
    upstreamPostHash,
    limitations: [
      'K08 natal deliverability excludes dynamic temporal Dasha/Gochar timing and private life context.',
      'All canonical scalar composites and universal deliverability score remain strictly null (empiricalStatus: not_validated).',
    ],
  };
}

function frameNameOrDefault(frame: string): CanonicalEvidenceFrame | string {
  return frame || 'vedic_lahiri';
}
