/**
 * CosmicCouncil Proprietary Analytical Intelligence Kernel — T02 Planetary Period Intelligence
 *
 * Implements Phase P5 (DEV15 — T02):
 *  - Extends K09 5-level Vimshottari chronology (MD -> AD -> PD -> Sookshma -> Prana) honoring
 *    T01 explicit year-length conventions (never silently mixing conventions)
 *  - Zero fixed percentage weights across hierarchy levels (NO hardcoded 50/30/20 weights)
 *  - Role-specific TPAP profiles (TA01–TA08) + K08 per-responsibility deliverability isolation
 *  - 12-dimension Period Influence Footprint (PF01–PF12)
 *  - Co-period interaction (CPI01–CPI12) with Parivartana & Conjunction checks + Repeated-Lord
 *    Evidence Deduplication
 *  - Descriptive Period Authority Concentration (PAC = sum(p_i^2))
 *  - 14 Period Structural Signatures (PS01–PS14), Period Structural Turnover (J / U = 1 - J),
 *    Residual Constraint Preservation & 20-Collection Dossier Index (PP01–PP20)
 *
 * Pure TypeScript / Web-standard implementation (ZERO `node:*` built-ins; Cloudflare Workers safe).
 */

import type { AnalyticalKernelK01ToK07Bundle } from './k05k07Pipeline';
import type { K08CompleteDeliverabilityResult } from './k08Types';
import { evaluateK09ChronologyAndActivation } from './k09ChronologyAndActivation';
import type {
  DashaHierarchyLevel,
  K09ChronologyAndActivationResult,
} from './k09Types';
import { sha256Hex } from './lineage';
import type { Q07Q08CombinedPackageResult } from './q07q08Pipeline';
import { assertRegisteredR06Rule } from './r06TemporalRegistry';
import {
  T01_T04_SCHEMA_VERSION,
  type PeriodInfluenceFootprintDimension,
  type T01TemporalFoundationResult,
  type T02DeduplicatedCoPeriodCell,
  type T02PeriodIntelligenceResult,
  type T02PeriodStructuralSignatureId,
  type T02PeriodStructuralTurnover,
  type T02TemporalPlanetaryAuthorityProfile,
} from './t01Types';
import type { PlanetaryStateSubjectName } from './types';

export interface EvaluateT02PeriodIntelligenceInput {
  k01ToK07: AnalyticalKernelK01ToK07Bundle;
  q07q08: Q07Q08CombinedPackageResult;
  k08Complete: K08CompleteDeliverabilityResult;
  t01Foundation: T01TemporalFoundationResult;
  k09Chronology?: K09ChronologyAndActivationResult;
}

const LEVEL_TO_HORIZON_CLASS: Record<
  DashaHierarchyLevel,
  T02TemporalPlanetaryAuthorityProfile['scaleRoles'][number]['scaleHorizonClass']
> = {
  mahadasha: 'macro_era',
  antardasha: 'sub_chapter',
  pratyantardasha: 'operational_phase',
  sookshma: 'tactical_window',
  prana: 'micro_trigger',
};

const PP01_TO_PP20_NAMES: readonly { code: string; name: string }[] = [
  { code: 'PP01', name: 'Canonical Period Chronology & Convention Basis' },
  { code: 'PP02', name: 'Active 5-Level Hierarchy Stack' },
  { code: 'PP03', name: 'Scale-Role Differentiation & Remaining Spans' },
  { code: 'PP04', name: 'Temporal Planetary Authority Profiles (TPAP)' },
  { code: 'PP05', name: 'K08 Per-Responsibility Deliverability Links' },
  { code: 'PP06', name: 'Period Influence Footprints (PF01–PF12)' },
  { code: 'PP07', name: 'Co-Period Pairwise Matrix (CPI01–CPI12)' },
  { code: 'PP08', name: 'Parivartana & Conjunction Resonance Ledger' },
  { code: 'PP09', name: 'Repeated-Lord Evidence Deduplication Audit' },
  { code: 'PP10', name: 'Period Authority Concentration (PAC)' },
  { code: 'PP11', name: 'Active Configuration Co-Activations (Yogas/Doshas)' },
  { code: 'PP12', name: 'Dispositor Chain & Tarjan SCC Basin Entrainment' },
  { code: 'PP13', name: 'Bottleneck & Prerequisite Gate Footprint' },
  { code: 'PP14', name: 'Dual-Lordship & Mixed Polarity Splits' },
  { code: 'PP15', name: 'Nodal Dispositor Redirects (Rahu/Ketu)' },
  { code: 'PP16', name: 'Domain & House Governance Distribution' },
  { code: 'PP17', name: 'Divisional D9/D10 Corroboration Footprint' },
  { code: 'PP18', name: 'Period Structural Signatures (PS01–PS14)' },
  { code: 'PP19', name: 'Period Structural Turnover (Jaccard vs Upcoming)' },
  { code: 'PP20', name: 'Preserved Residual Constraints & Limitations' },
];

function stableId(prefix: string, ...parts: Array<string | number | null | undefined>): string {
  return `${prefix}_${sha256Hex(parts.map((p) => String(p ?? '')).join('|')).slice(0, 20)}`;
}

export function evaluateT02PeriodIntelligence(
  input: EvaluateT02PeriodIntelligenceInput
): T02PeriodIntelligenceResult {
  assertRegisteredR06Rule('R06_TEMP_MULTI_LEVEL_AUTHORITY_ISOLATION');
  assertRegisteredR06Rule('R06_TEMP_CO_PERIOD_RELATIONAL_INTERACTION');

  const { k01ToK07, q07q08, k08Complete, t01Foundation } = input;
  const convention = t01Foundation.timebase.convention;
  const targetMs = t01Foundation.timebase.targetTimestampMs;

  const chronology =
    input.k09Chronology &&
    Math.abs(input.k09Chronology.dashaYearConventionDays - convention.yearLengthDays) < 1e-6 &&
    input.k09Chronology.targetUtcIso === t01Foundation.timebase.targetUtcIso
      ? input.k09Chronology
      : evaluateK09ChronologyAndActivation({
          k01ToK07,
          q07q08,
          k08Complete,
          referenceDateIso: t01Foundation.timebase.referenceDateIso,
          targetUtcIso: t01Foundation.timebase.targetUtcIso,
          dashaYearConventionDays: convention.yearLengthDays,
        });

  const k03 = k01ToK07.k03Authority;
  const k04 = k01ToK07.k04Relational;
  const k05 = k01ToK07.k05Interaction;
  const k06 = k01ToK07.k06Structural;

  const sccMemberMap = new Map<string, string[]>();
  for (const core of k06.natalStructuralSignature.dependencyArchitecture.collectivePlanetaryCores) {
    for (const m of core.memberEntities) {
      sccMemberMap.set(m.replace(/^planet[:_]/i, '').toLowerCase(), core.memberEntities);
    }
  }

  // Group active intervals by lord so repeated lords across MD/AD/PD are deduplicated cleanly
  const intervalsByLord = new Map<PlanetaryStateSubjectName, typeof chronology.activeIntervals>();
  for (const iv of chronology.activeIntervals) {
    const arr = intervalsByLord.get(iv.lord) ?? [];
    arr.push(iv);
    intervalsByLord.set(iv.lord, arr);
  }

  const repeatedLordsDetected: PlanetaryStateSubjectName[] = [];
  const tpapProfiles: T02TemporalPlanetaryAuthorityProfile[] = [];
  const allDedupMechSet = new Set<string>();
  const allPreservedResidualConstraints = new Set<string>();
  let rawAuthorityCount = 0;

  const houseResponsibilityCounts = new Map<string, number>();

  for (const [lord, lordIntervals] of intervalsByLord.entries()) {
    if (lordIntervals.length > 1) {
      repeatedLordsDetected.push(lord);
    }
    const taProfiles = chronology.temporalAuthorityProfiles.filter((ta) => ta.lord === lord);
    rawAuthorityCount += taProfiles.length;

    const k08Resps = k08Complete.responsibilityProfilesByPlanet[lord] ?? [];
    const perRespList = k08Resps.map((r) => {
      for (const rc of r.operatingConstraints.residualConstraints) {
        allPreservedResidualConstraints.add(rc);
      }
      if (r.governedHouseNumber !== null) {
        const key = `H${r.governedHouseNumber}`;
        houseResponsibilityCounts.set(key, (houseResponsibilityCounts.get(key) ?? 0) + 1);
      } else {
        houseResponsibilityCounts.set(r.targetFunctionRef, (houseResponsibilityCounts.get(r.targetFunctionRef) ?? 0) + 1);
      }
      return {
        responsibilityId: r.responsibilityId,
        kind: r.responsibilityKind,
        targetFunctionRef: r.targetFunctionRef,
        governedHouseNumber: r.governedHouseNumber,
        k08Status: r.deliverabilityStatus,
        orientation: r.orientation,
        residualConstraints: r.operatingConstraints.residualConstraints,
      };
    });

    const tProfile = k05.targetProfiles.list.find((tp) => tp.subject === lord);
    const fProfile = k03.functionalOrientationProfiles[lord];
    const governedHouses = fProfile?.directHouseLordships.ruledHouses ?? [];
    const nigEdgesForLord = k04.nig.edges.filter(
      (e) =>
        e.chartFrame === 'vedic_lahiri' &&
        (e.sourceEntityId.toLowerCase().includes(lord.toLowerCase()) ||
          e.targetEntityId.toLowerCase().includes(lord.toLowerCase()))
    );
    const conjunctionPartners = Array.from(
      new Set(
        nigEdgesForLord
          .filter((e) => e.relationshipType === 'conjunct_in_d1_rashi_sign')
          .map((e) =>
            e.sourceEntityId.toLowerCase().includes(lord.toLowerCase()) ? e.targetEntityId : e.sourceEntityId
          )
      )
    );
    const aspectPartners = Array.from(
      new Set(
        nigEdgesForLord
          .filter((e) => e.relationshipType.includes('aspect') || e.relationshipType.includes('drishti'))
          .map((e) => `${e.relationshipType}:${e.targetEntityId}`)
      )
    );
    const relevantCdrs = k08Complete.configurationDeliverabilityRecords
      .filter((cdr) =>
        cdr.participantIntegrity.participantIds.some((p) => p.toLowerCase().includes(lord.toLowerCase()))
      )
      .map((c) => `${c.cdrId}:${c.name}`);

    const k08Dossier = k08Complete.periodLordNatalDossiers[lord];
    for (const rc of k08Dossier?.residualConstraints ?? []) {
      allPreservedResidualConstraints.add(rc);
    }

    const footprint: Record<PeriodInfluenceFootprintDimension, string[]> = {
      PF01_houses_governed: governedHouses.map((h) => `H${h}`),
      PF02_house_occupied: tProfile?.d1House ? [`H${tProfile.d1House}`] : [],
      PF03_natal_planets_conjoined: conjunctionPartners,
      PF04_aspects_cast_and_received: aspectPartners.slice(0, 12),
      PF05_dispositor_chain_reach: tProfile?.directDispositorSubject ? [`dispositor:${tProfile.directDispositorSubject}`] : [],
      PF06_tarjan_scc_basin_membership: sccMemberMap.get(lord.toLowerCase()) ?? [],
      PF07_natural_and_jaimini_karakatva: k08Resps
        .filter((r) => r.responsibilityKind === 'natural_karaka' || r.responsibilityKind === 'jaimini_karaka')
        .map((r) => r.targetFunctionRef),
      PF08_kp_star_sub_significations: k08Resps
        .filter((r) => r.responsibilityKind === 'kp_significator')
        .map((r) => r.targetFunctionRef),
      PF09_configurations_participated: relevantCdrs,
      PF10_residual_bottlenecks_constraints: k08Dossier?.residualConstraints ?? [],
      PF11_domain_footprint: Object.keys(k08Dossier?.domainStatuses ?? {}),
      PF12_divisional_d9_d10_corroboration: k08Resps
        .map((r) => `D9:${r.divisionalCorroboration.d9Status ?? 'n/a'}|D10:${r.divisionalCorroboration.d10Status ?? 'n/a'}`)
        .slice(0, 4),
    };

    const dedupMechIds = Array.from(
      new Set([
        ...perRespList.map((p) => `resp:${p.responsibilityId}`),
        ...relevantCdrs.map((c) => `cfg:${c.split(':')[0]}`),
      ])
    );
    for (const dm of dedupMechIds) allDedupMechSet.add(dm);

    tpapProfiles.push({
      tpapId: stableId('tpap', lord, t01Foundation.timebase.targetUtcIso, convention.conventionId),
      planet: lord,
      activeLevels: lordIntervals.map((iv) => iv.hierarchyLevel),
      intervalIds: lordIntervals.map((iv) => iv.intervalId),
      scaleRoles: lordIntervals.map((iv) => {
        const ta = taProfiles.find((p) => p.hierarchyLevel === iv.hierarchyLevel);
        return {
          level: iv.hierarchyLevel,
          scaleHorizonClass: LEVEL_TO_HORIZON_CLASS[iv.hierarchyLevel],
          authorityCodes: ta?.authorityCodes ?? [],
          remainingDays: Number(Math.max(0, (iv.endTimestampMs - targetMs) / 86_400_000).toFixed(3)),
          progressFraction: iv.progressFractionAtTarget,
        };
      }),
      hierarchyWeightsAuthorized: false,
      perResponsibilityDeliverabilities: perRespList,
      footprint,
      repeatedLordOccurrences: lordIntervals.length,
      deduplicatedDistinctMechanismCount: dedupMechIds.length,
      deduplicatedMechanismIds: dedupMechIds,
    });
  }

  // Co-Period Interactions with explicit Parivartana / Conjunction / Repeated-Lord Dedup
  const coPeriodInteractions: T02DeduplicatedCoPeriodCell[] = chronology.coPeriodMatrix.cells.map((cell) => {
    const aLower = cell.higherLord.toLowerCase();
    const bLower = cell.lowerLord.toLowerCase();
    const pairEdges = k04.nig.edges.filter(
      (e) =>
        e.chartFrame === 'vedic_lahiri' &&
        ((e.sourceEntityId.toLowerCase().includes(aLower) && e.targetEntityId.toLowerCase().includes(bLower)) ||
          (e.sourceEntityId.toLowerCase().includes(bLower) && e.targetEntityId.toLowerCase().includes(aLower)))
    );
    const parivartanaDetected =
      cell.interactionTypes.includes('CPI04_exchange_parivartana_resonance') ||
      k04.nig.configurationParticipants.some(
        (cp) =>
          cp.configurationType === 'parivartana_exchange' &&
          [...cp.requiredParticipants, ...cp.supportingParticipants].some((m) =>
            m.name.toLowerCase().includes(aLower)
          ) &&
          [...cp.requiredParticipants, ...cp.supportingParticipants].some((m) =>
            m.name.toLowerCase().includes(bLower)
          )
      );
    const conjunctionDetected = pairEdges.some((e) => e.relationshipType === 'conjunct_in_d1_rashi_sign');
    const mutualAspectDetected = pairEdges.some(
      (e) => e.relationshipType.includes('aspect') || e.relationshipType.includes('drishti')
    );

    const interactionTypes = [...cell.interactionTypes];
    if (parivartanaDetected && !interactionTypes.includes('CPI04_exchange_parivartana_resonance')) {
      interactionTypes.push('CPI04_exchange_parivartana_resonance');
    }
    if ((conjunctionDetected || mutualAspectDetected) && !interactionTypes.includes('CPI05_mutual_aspect_conjunction')) {
      interactionTypes.push('CPI05_mutual_aspect_conjunction');
    }

    const dedupIds = new Set([
      ...cell.sharedConfigurationIds.map((c) => `cfg:${c}`),
      ...cell.sharedHouseNumbers.map((h) => `house:H${h}`),
      ...interactionTypes.map((t) => `cpi:${t}`),
    ]);

    const rawCount =
      cell.sharedConfigurationIds.length + cell.sharedHouseNumbers.length + interactionTypes.length + (parivartanaDetected ? 1 : 0);

    return {
      cpiId: cell.cpiId,
      higherLevel: cell.higherLevel,
      lowerLevel: cell.lowerLevel,
      higherLord: cell.higherLord,
      lowerLord: cell.lowerLord,
      isSamePlanetSelfPeriod: cell.higherLord === cell.lowerLord,
      interactionTypes,
      parivartanaExchangeDetected: parivartanaDetected,
      conjunctionDetected,
      mutualAspectDetected,
      orientation: cell.orientation,
      sharedHouseNumbers: cell.sharedHouseNumbers,
      sharedConfigurationIds: cell.sharedConfigurationIds,
      deduplicatedEvidenceCount: dedupIds.size,
      rawEvidenceCount: rawCount,
      rationales: cell.rationales,
    };
  });

  // Descriptive PAC = sum(p_i^2) over deduplicated responsibility shares
  const totalRespShareUnits = Array.from(houseResponsibilityCounts.values()).reduce((a, b) => a + b, 0);
  const pac =
    totalRespShareUnits > 0
      ? Number(
          Array.from(houseResponsibilityCounts.values())
            .reduce((sum, cnt) => sum + (cnt / totalRespShareUnits) ** 2, 0)
            .toFixed(6)
        )
      : 0;

  // Period Structural Turnover against nearest upcoming transition
  let structuralTurnover: T02PeriodStructuralTurnover | null = null;
  const sortedUpcoming = [...chronology.transitions]
    .filter((t) => t.daysFromTargetInstant >= 0)
    .sort((a, b) => a.daysFromTargetInstant - b.daysFromTargetInstant);
  const nearest = sortedUpcoming[0];
  if (nearest) {
    const currentSet = new Set(chronology.natalActivationGraph.activatedHouseNumbers.map((h) => `H${h}`));
    const nextLords = new Set<PlanetaryStateSubjectName>(
      chronology.activeIntervals
        .map((iv) => (iv.hierarchyLevel === nearest.hierarchyLevel ? nearest.toLord : iv.lord))
    );
    const nextSet = new Set<string>();
    for (const l of nextLords) {
      for (const h of k03.functionalOrientationProfiles[l]?.directHouseLordships.ruledHouses ?? []) {
        nextSet.add(`H${h}`);
      }
      const tp = k05.targetProfiles.list.find((p) => p.subject === l);
      if (tp?.d1House) nextSet.add(`H${tp.d1House}`);
    }
    const curArr = Array.from(currentSet).sort();
    const nxtArr = Array.from(nextSet).sort();
    const persistent = curArr.filter((x) => nextSet.has(x));
    const unionCount = new Set([...curArr, ...nxtArr]).size;
    const jaccard = unionCount > 0 ? Number((persistent.length / unionCount).toFixed(4)) : 1;
    structuralTurnover = {
      horizonDescription: `${nearest.hierarchyLevel.toUpperCase()} transition ${nearest.fromLord} -> ${nearest.toLord} at ${nearest.transitionUtc}`,
      currentHouseSignature: curArr,
      nextTransitionHouseSignature: nxtArr,
      jaccardSimilarityJ: jaccard,
      structuralTurnoverU: Number((1 - jaccard).toFixed(4)),
      enteringEntities: nxtArr.filter((x) => !currentSet.has(x)),
      exitingEntities: curArr.filter((x) => !nextSet.has(x)),
      persistentEntities: persistent,
    };
  }

  // 14 Period Structural Signatures (PS01–PS14)
  const mdLord = chronology.activeStack.mahadasha;
  const mdF = mdLord ? k03.functionalOrientationProfiles[mdLord] : undefined;
  const hasSccActive = chronology.dependencyActivations.some(
    (d) => d.dependencyKind === 'tarjan_scc_cycle' && d.isActiveNow
  );
  const hasBottleneckActive = chronology.dependencyActivations.some(
    (d) => d.dependencyKind === 'k08_bottleneck' && d.isActiveNow
  );
  const activeYogas = chronology.configurationActivations.filter(
    (c) => c.configurationKind === 'yoga' && c.activationState !== 'dormant'
  );
  const activeDoshas = chronology.configurationActivations.filter(
    (c) => c.configurationKind === 'dosha' && c.activationState !== 'dormant'
  );

  const structuralSignatures: Array<{
    signatureId: T02PeriodStructuralSignatureId;
    active: boolean;
    evidenceRefs: string[];
    summary: string;
  }> = [
    {
      signatureId: 'PS01_concentrated_authority',
      active: pac >= 0.2,
      evidenceRefs: tpapProfiles.map((t) => t.tpapId),
      summary: `PAC=${pac} across deduplicated active lord responsibilities.`,
    },
    {
      signatureId: 'PS02_repeated_self_lord_resonance',
      active: repeatedLordsDetected.length > 0,
      evidenceRefs: repeatedLordsDetected.map((l) => `lord:${l}`),
      summary:
        repeatedLordsDetected.length > 0
          ? `Repeated lord(s) ${repeatedLordsDetected.join(', ')} deduplicated without mechanism double-counting.`
          : 'Distinct lords occupy active Dasha hierarchy tiers.',
    },
    {
      signatureId: 'PS03_parivartana_exchange_corridor',
      active: coPeriodInteractions.some((c) => c.parivartanaExchangeDetected),
      evidenceRefs: coPeriodInteractions.filter((c) => c.parivartanaExchangeDetected).map((c) => c.cpiId),
      summary: 'Mutual sign exchange (Parivartana) links active period lords.',
    },
    {
      signatureId: 'PS04_scc_cycle_entrainment',
      active: hasSccActive,
      evidenceRefs: chronology.dependencyActivations.filter((d) => d.dependencyKind === 'tarjan_scc_cycle' && d.isActiveNow).map((d) => d.depActivationId),
      summary: 'Active period lord belongs to natal Tarjan SCC dispositor basin (non-amplified).',
    },
    {
      signatureId: 'PS05_bottleneck_gated_period',
      active: hasBottleneckActive,
      evidenceRefs: chronology.dependencyActivations.filter((d) => d.dependencyKind === 'k08_bottleneck' && d.isActiveNow).map((d) => d.depActivationId),
      summary: 'Active period responsibilities intersect K08 structural bottleneck(s).',
    },
    {
      signatureId: 'PS06_dual_lordship_polarity_split',
      active: tpapProfiles.some((t) =>
        t.perResponsibilityDeliverabilities.some((r) => r.orientation === 'supporting') &&
        t.perResponsibilityDeliverabilities.some((r) => r.orientation === 'constraining')
      ),
      evidenceRefs: tpapProfiles.map((t) => t.tpapId),
      summary: 'Single active lord carries contrasting supporting vs constraining house responsibilities.',
    },
    {
      signatureId: 'PS07_nodal_dispositor_redirect',
      active: coPeriodInteractions.some((c) => c.interactionTypes.includes('CPI09_karmic_nodal_override_axis')),
      evidenceRefs: coPeriodInteractions.filter((c) => c.interactionTypes.includes('CPI09_karmic_nodal_override_axis')).map((c) => c.cpiId),
      summary: 'Rahu/Ketu involvement channels expression through dispositor & sign axis.',
    },
    {
      signatureId: 'PS08_multi_level_yoga_co_activation',
      active: activeYogas.some((y) => y.activationState === 'fully_co_activated'),
      evidenceRefs: activeYogas.filter((y) => y.activationState === 'fully_co_activated').map((y) => y.carId),
      summary: 'Multiple active period lords co-activate supporting natal Yoga(s).',
    },
    {
      signatureId: 'PS09_dosha_burdened_stack',
      active: activeDoshas.length > 0,
      evidenceRefs: activeDoshas.map((d) => d.carId),
      summary: 'Active period stack co-activates constraining Dosha configuration(s).',
    },
    {
      signatureId: 'PS10_transition_imminent_boundary',
      active: chronology.activeIntervals.some((iv) => iv.nearBoundaryTransitionRisk),
      evidenceRefs: chronology.activeIntervals.filter((iv) => iv.nearBoundaryTransitionRisk).map((iv) => iv.intervalId),
      summary: 'One or more active intervals lie within <24h or 2% of a period boundary.',
    },
    {
      signatureId: 'PS11_dispersed_multi_domain_footprint',
      active: new Set(tpapProfiles.flatMap((t) => t.footprint.PF11_domain_footprint)).size >= 5,
      evidenceRefs: tpapProfiles.map((t) => t.tpapId),
      summary: 'Active stack spans 5+ natal K08 life domains simultaneously.',
    },
    {
      signatureId: 'PS12_yogakaraka_structural_corridor',
      active: Boolean(mdF?.yogakaraka),
      evidenceRefs: mdLord ? [`lord:${mdLord}`] : [],
      summary: 'Mahadasha lord holds classical Yogakaraka trikona-kendra dual authority.',
    },
    {
      signatureId: 'PS13_conditional_unlock_dependency',
      active: tpapProfiles.some((t) => t.perResponsibilityDeliverabilities.some((r) => r.k08Status === 'conditional')),
      evidenceRefs: tpapProfiles.map((t) => t.tpapId),
      summary: 'Active period responsibilities carry conditional K08 unlock prerequisites.',
    },
    {
      signatureId: 'PS14_convention_sensitive_subperiod',
      active: chronology.activeIntervals.some(
        (iv) => (iv.hierarchyLevel === 'sookshma' || iv.hierarchyLevel === 'prana') && iv.boundaryProximityHours < 72
      ),
      evidenceRefs: chronology.activeIntervals.map((iv) => iv.intervalId),
      summary: 'Sub-period boundary lies within year-length convention drift sensitivity window.',
    },
  ];

  const collapsedDuplicateMechanismCount = Math.max(
    0,
    tpapProfiles.reduce((s, p) => s + p.repeatedLordOccurrences * Math.max(1, p.deduplicatedDistinctMechanismCount), 0) -
      allDedupMechSet.size
  );

  const dossierCounts: Record<string, number> = {
    PP01: 1,
    PP02: chronology.activeIntervals.length,
    PP03: tpapProfiles.reduce((s, t) => s + t.scaleRoles.length, 0),
    PP04: tpapProfiles.length,
    PP05: tpapProfiles.reduce((s, t) => s + t.perResponsibilityDeliverabilities.length, 0),
    PP06: tpapProfiles.length * 12,
    PP07: coPeriodInteractions.length,
    PP08: coPeriodInteractions.filter((c) => c.parivartanaExchangeDetected || c.conjunctionDetected).length,
    PP09: repeatedLordsDetected.length,
    PP10: 1,
    PP11: activeYogas.length + activeDoshas.length,
    PP12: chronology.dependencyActivations.filter((d) => d.dependencyKind === 'tarjan_scc_cycle').length,
    PP13: chronology.dependencyActivations.filter((d) => d.dependencyKind === 'k08_bottleneck').length,
    PP14: structuralSignatures.find((s) => s.signatureId === 'PS06_dual_lordship_polarity_split')?.active ? 1 : 0,
    PP15: coPeriodInteractions.filter((c) => c.interactionTypes.includes('CPI09_karmic_nodal_override_axis')).length,
    PP16: houseResponsibilityCounts.size,
    PP17: tpapProfiles.reduce((s, t) => s + t.footprint.PF12_divisional_d9_d10_corroboration.length, 0),
    PP18: structuralSignatures.filter((s) => s.active).length,
    PP19: structuralTurnover ? 1 : 0,
    PP20: allPreservedResidualConstraints.size,
  };

  return {
    schemaVersion: T01_T04_SCHEMA_VERSION,
    referenceDateIso: t01Foundation.timebase.referenceDateIso,
    targetUtcIso: t01Foundation.timebase.targetUtcIso,
    convention,
    hierarchyWeightsAuthorized: false,
    canonicalCompositePeriodScore: null,
    activeIntervals: chronology.activeIntervals,
    activeStack: chronology.activeStack,
    tpapProfiles,
    coPeriodInteractions,
    deduplicationAudit: {
      rawAuthorityCount,
      deduplicatedMechanismCount: allDedupMechSet.size,
      repeatedLordsDetected,
      collapsedDuplicateMechanismCount,
    },
    periodAuthorityConcentrationPac: pac,
    structuralSignatures,
    structuralTurnover,
    preservedResidualConstraints: Array.from(allPreservedResidualConstraints),
    dossierCollectionIndexPP01ToPP20: PP01_TO_PP20_NAMES.map((entry) => ({
      code: entry.code,
      name: entry.name,
      populatedCount: dossierCounts[entry.code] ?? 0,
    })),
    limitations: [
      `Zero fixed MD/AD/PD percentage weights enforced (${convention.displayLabel}).`,
      ...chronology.limitations,
    ],
  };
}
