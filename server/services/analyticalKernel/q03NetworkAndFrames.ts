/**
 * CosmicCouncil Proprietary Analytical Intelligence Kernel — Q03 Phase 2 (Part 2)
 * AH-D05 Foundational Network Condition (N) — Kendra & Trikona Architecture
 * Chandra Lagna & Surya Lagna Isolated Reference Projections
 * AH-D06 Foundational Dependency Integrity (D) — Herfindahl DCI & Q02-R02 Cycle Safeguards
 * AH-D07 Divisional Foundation (V) — 5-Subject D1/D9 Non-Collapsed Architecture
 *
 * Pure TypeScript / Web-standard implementation (zero Node built-ins; Cloudflare Workers safe).
 * Zero LLM calls, zero live API calls, zero DB writes, zero upstream mutation.
 * Enforces AHL09–AHL13, AHL18–AHL24, AH-A15–AH-A22.
 */

import { getVargaSignIndex, SIGN_LORDS, SIGNS } from '../jyotishMath';
import type { CanonicalBhavabalaCompilationResult } from '../v2Engine/canonicalStrength/bhavabala/bhavabalaCompiler';
import type { AnalyticalKernelK01ToK07Bundle } from './k05k07Pipeline';
import type { HouseStructuralRecord } from './k06Types';
import { buildQuantitativeIndicatorRecord } from './q01Normalization';
import { aggregateQ01Dimension } from './q01WeightingAndAggregation';
import type {
  Q01GatingAuditRecord,
  Q01UsagePolicyTier,
  QuantitativeDimensionRecord,
  QuantitativeIndicatorRecord,
} from './q01Types';
import {
  resolveQ02DownstreamConsumerView,
  type Q02FullDiagnosticOutput,
} from './q02Pipeline';
import type { Q02ClassicalPlanet } from './q02Types';
import {
  ensureQ03RegistryRegistered,
} from './q03Registry';
import {
  Q03_AHI_IMD_ID,
  Q03_DIMENSION_TO_Q01_DIM_ID,
  type Q03ChandraReferenceFoundationRecord,
  type Q03CollectiveDispositorCoreRecord,
  type Q03DivisionalFoundationClassification,
  type Q03DivisionalFoundationDimension,
  type Q03FiveDivisionalSubjectsRecord,
  type Q03FoundationalDependencyConcentrationRecord,
  type Q03FoundationalDependencyIntegrityDimension,
  type Q03FoundationalNetworkDimension,
  type Q03KendraTrikonaNodeRecord,
  type Q03ReferenceFrameworkComparisonRecord,
  type Q03SolarReferenceFoundationRecord,
} from './q03Types';
import {
  ASCENDANT_ENTITY_REF,
  circularDistanceDeg,
  evaluateQ03AhD01PositionalIntegrity,
  evaluateQ03AhD02LagneshCondition,
  evaluateQ03AhD03FirstHouseStructural,
  evaluateQ03AhD04Alignment,
  evaluateSimpleQ03Gate,
  getBoolMetric,
  getNumMetric,
  getStrMetric,
  isClassicalPlanetName,
  isVedicSignName,
  makeCatalogFallbackSpec,
  NATURAL_BENEFICS,
  pickBestEvidence,
  round6,
  signIndexFromName,
  worstTrustLevel,
  type Q03AlignmentExtendedResult,
  type Q03AscendantPositionalExtendedResult,
  type Q03FirstHouseExtendedResult,
  type Q03LagneshExtendedResult,
} from './q03BoundaryAndLagnesh';
import { getR04LagnaFunctionalRule } from './r04AuthorityRegistry';
import type {
  CanonicalEvidenceObject,
  PlanetaryStateSubjectName,
  PropagatedTrustLevel,
} from './types';

// ============================================================================
// 1. AH-D05: Foundational Network (N) — Kendra [1,4,7,10] & Trikona [1,5,9]
// ============================================================================

const KENDRA_HOUSE_NUMS: readonly (1 | 4 | 7 | 10)[] = [1, 4, 7, 10];
const TRIKONA_HOUSE_NUMS: readonly (1 | 5 | 9)[] = [1, 5, 9];
const ALL_FOUNDATIONAL_HOUSE_NUMS: readonly (1 | 4 | 5 | 7 | 9 | 10)[] = [1, 4, 5, 7, 9, 10];
const NAVAMSA_SPAN_DEG = 360 / 108; // 3°20'

export interface Q03FoundationalNetworkExtendedResult
  extends Q03FoundationalNetworkDimension {
  deduplicatedUniqueHouseNodes: Record<number, Q03KendraTrikonaNodeRecord>;
  yogakarakas: Q02ClassicalPlanet[];
  kendraTrikonaRajaYogaPairs: string[];
}

export interface EvaluateQ03AhD05Options {
  ahD01?: Q03AscendantPositionalExtendedResult | null;
  ahD02?: Q03LagneshExtendedResult | null;
  ahD03?: Q03FirstHouseExtendedResult | null;
  ahD04?: Q03AlignmentExtendedResult | null;
  canonicalBhavabala?: CanonicalBhavabalaCompilationResult | null;
  strictNonProvisional?: boolean;
  usagePolicyTier?: Q01UsagePolicyTier;
}

function getHouseBhavabalaTotalVirupas(
  natalEv: CanonicalEvidenceObject[],
  houseNumber: number,
  canonicalBhavabala?: CanonicalBhavabalaCompilationResult | null
): number | null {
  const canonEv = pickBestEvidence(
    natalEv.filter(
      (e) =>
        e.frame === 'vedic_lahiri' &&
        e.observation.code === 'CANONICAL_BHAVABALA_STRENGTH' &&
        (e.subject.id === `H${houseNumber}` || getNumMetric(e, 'house') === houseNumber)
    )
  );
  const canonMetric = getNumMetric(canonEv, 'total_virupas');
  if (canonMetric !== null) return canonMetric;
  const fromArg = canonicalBhavabala?.canonical.byHouse[houseNumber]?.totalVirupas ?? null;
  if (fromArg !== null) return fromArg;

  const provEv = pickBestEvidence(
    natalEv.filter(
      (e) =>
        e.frame === 'vedic_lahiri' &&
        e.observation.code === 'BHAVABALA_HOUSE_STRENGTH' &&
        (e.subject.id === `H${houseNumber}` || getNumMetric(e, 'house') === houseNumber)
    )
  );
  return getNumMetric(provEv, 'total_virupas');
}

export function evaluateQ03AhD05FoundationalNetwork(
  k01ToK07Bundle: AnalyticalKernelK01ToK07Bundle,
  q02Output: Q02FullDiagnosticOutput,
  options: EvaluateQ03AhD05Options = {}
): Q03FoundationalNetworkExtendedResult {
  ensureQ03RegistryRegistered();
  const strictNonProvisional = options.strictNonProvisional ?? false;
  const usagePolicyTier = options.usagePolicyTier ?? 'analytical';

  const ahD01 = options.ahD01 ?? evaluateQ03AhD01PositionalIntegrity(k01ToK07Bundle, options);
  const ahD02 =
    options.ahD02 ??
    evaluateQ03AhD02LagneshCondition(k01ToK07Bundle, q02Output, { ...options, ahD01 });
  const ahD03 =
    options.ahD03 ??
    evaluateQ03AhD03FirstHouseStructural(k01ToK07Bundle, q02Output, {
      ...options,
      ahD01,
      ahD02,
    });
  const ahD04 =
    options.ahD04 ??
    evaluateQ03AhD04Alignment(k01ToK07Bundle, q02Output, {
      ...options,
      ahD01,
      ahD02,
      ahD03,
    });

  const q02View = resolveQ02DownstreamConsumerView(q02Output, 'Q03');
  const repo = k01ToK07Bundle.k01Repository;
  const natalEv = repo.natalEvidence;
  const houseRecords: HouseStructuralRecord[] =
    k01ToK07Bundle.k06Structural.natalStructuralSignature.houseArchitecture.houseRecords;
  const ascSign = ahD01.astronomicalCoordinates.sign;
  const ascIdx = signIndexFromName(ascSign);
  const lagnesh = ahD02.lagneshPlanet;
  const dimId = Q03_DIMENSION_TO_Q01_DIM_ID['AH-D05'];

  const functionalRule = isVedicSignName(ascSign) ? getR04LagnaFunctionalRule(ascSign) : null;
  const yogakarakas: Q02ClassicalPlanet[] = functionalRule?.lagnaFunctionalSpec
    ? [...functionalRule.lagnaFunctionalSpec.yogakarakas]
    : [];

  const nig = k01ToK07Bundle.k04Relational.nig;
  const d1Edges = (nig.edgeIdsByFrame['vedic_lahiri'] ?? [])
    .map((id) => nig.edgesById[id])
    .filter((e): e is NonNullable<typeof e> => Boolean(e));

  // Build deduplicated unique nodes once per house {1, 4, 5, 7, 9, 10}
  const deduplicatedUniqueHouseNodes: Record<number, Q03KendraTrikonaNodeRecord> = {};
  const lordHousesMap = new Map<Q02ClassicalPlanet, number[]>();

  for (const hNum of ALL_FOUNDATIONAL_HOUSE_NUMS) {
    const hRec = houseRecords.find((h) => h.houseNumber === hNum) ?? null;
    const derivedSignIdx = ascIdx >= 0 ? (ascIdx + hNum - 1) % 12 : -1;
    const lordFromHsr = isClassicalPlanetName(hRec?.bhaveshaSubject)
      ? hRec!.bhaveshaSubject
      : null;
    const lord: Q02ClassicalPlanet | null =
      lordFromHsr ?? (derivedSignIdx >= 0 ? (SIGN_LORDS[derivedSignIdx] as Q02ClassicalPlanet) : null);

    if (lord) {
      const prev = lordHousesMap.get(lord) ?? [];
      if (!prev.includes(hNum)) lordHousesMap.set(lord, [...prev, hNum]);
    }

    const lordProf = lord ? q02Output.expandedForensic.planetaryHealthProfiles[lord] : null;
    const lordFocused = lord ? q02View.focusedSummary.classicalPlanets[lord] : null;
    const lordHouse = lordProf?.phD02PositionalIntegrity.coordinateFrames.wholeSignD1.house ?? null;
    const lordDisp = lordProf?.phD04DependencyIntegrity.directSignDispositor.subject ?? null;

    const occupants = (
      hRec?.occupants.map((o) => o.replace(/^planet:/, '') as PlanetaryStateSubjectName) ?? []
    );
    const bhavabalaTotalVirupas = getHouseBhavabalaTotalVirupas(
      natalEv,
      hNum,
      options.canonicalBhavabala
    );

    const relationshipsToAscendantAndLagnesh: string[] = [];
    if (hNum === 1) {
      relationshipsToAscendantAndLagnesh.push('primary_ascendant_house_both_kendra_and_trikona');
    } else {
      relationshipsToAscendantAndLagnesh.push(`relational_house_offset_${hNum}_from_lagna`);
    }
    if (lord && lagnesh) {
      if (lord === lagnesh) {
        relationshipsToAscendantAndLagnesh.push(`shared_lord_with_lagnesh:${lord}`);
      } else {
        if (lordHouse !== null && ALL_FOUNDATIONAL_HOUSE_NUMS.includes(lordHouse as 1 | 4 | 5 | 7 | 9 | 10)) {
          relationshipsToAscendantAndLagnesh.push(`${lord}_placed_in_foundational_H${lordHouse}`);
        }
        if (lordProf?.phD04DependencyIntegrity.parivartanaPartners.includes(lagnesh)) {
          relationshipsToAscendantAndLagnesh.push(`parivartana_with_lagnesh:${lord}<->${lagnesh}`);
        }
      }
    }

    const dependencyRefs: string[] = [];
    if (lordDisp) dependencyRefs.push(`dispositor:${lordDisp}`);
    if (lordProf?.phD04DependencyIntegrity.nakshatraDispositor.subject) {
      dependencyRefs.push(
        `nakshatra_lord:${lordProf.phD04DependencyIntegrity.nakshatraDispositor.subject}`
      );
    }

    const supportingMechanisms = [...(hRec?.supportingPathways ?? [])];
    if (lordFocused) {
      const lordBphs = lordProf?.phD01IntrinsicCapacity.shadbala.bphs6_5Evaluation?.meetsThreshold;
      if (lordBphs === true) supportingMechanisms.push(`${lord}_meets_bphs_shadbala`);
      if (lordHouse !== null && [1, 4, 5, 7, 9, 10].includes(lordHouse)) {
        supportingMechanisms.push(`${lord}_in_kendra_or_trikona_H${lordHouse}`);
      }
      if (yogakarakas.includes(lord!)) {
        supportingMechanisms.push(`yogakaraka_lord:${lord}`);
      }
    }

    const constrainingMechanisms = [...(hRec?.constrainingPathways ?? [])];
    if (lordFocused && lordFocused.materialConstraints.flags.length > 0) {
      for (const fl of lordFocused.materialConstraints.flags.slice(0, 3)) {
        constrainingMechanisms.push(`${lord}_constraint:${fl}`);
      }
    }
    if (lordHouse !== null && [6, 8, 12].includes(lordHouse)) {
      constrainingMechanisms.push(`${lord}_placed_in_dusthana_H${lordHouse}`);
    }

    const modRefs = k01ToK07Bundle.k05Interaction.pml.entries
      .filter(
        (m) =>
          m.targetEntity.id === `H${hNum}` ||
          (lord !== null && m.targetEntity.id === lord)
      )
      .map((m) => m.modificationId);

    const dependabilityCeiling: PropagatedTrustLevel | 'unavailable' = !lordProf
      ? 'unavailable'
      : strictNonProvisional
      ? lordProf.dependabilityDualView.strict.overallDependabilityCeiling
      : lordProf.dependabilityDualView.comprehensive.overallDependabilityCeiling;

    const classification: Q03KendraTrikonaNodeRecord['classification'] =
      hNum === 1
        ? 'kendra_and_trikona'
        : KENDRA_HOUSE_NUMS.includes(hNum as 1 | 4 | 7 | 10)
        ? 'kendra'
        : 'trikona';

    deduplicatedUniqueHouseNodes[hNum] = {
      houseNumber: hNum,
      classification,
      k06HouseRecordRef: hRec?.houseEntityId ?? null,
      lord,
      bhavabalaTotalVirupas,
      occupants,
      q02LordHealthProfileRef: lordProf ? lordProf.metadata.entityId : null,
      relationshipsToAscendantAndLagnesh: Array.from(new Set(relationshipsToAscendantAndLagnesh)),
      dependencyRefs: Array.from(new Set(dependencyRefs)),
      supportingMechanisms: Array.from(new Set(supportingMechanisms)),
      constrainingMechanisms: Array.from(new Set(constrainingMechanisms)),
      modificationRefs: Array.from(new Set(modRefs)),
      dependabilityCeiling,
    };
  }

  // Project Kendra [1,4,7,10] and Trikona [1,5,9] pointing to deduplicated House 1 record
  const kendraHouses = KENDRA_HOUSE_NUMS.map((h) => deduplicatedUniqueHouseNodes[h]);
  const trikonaHouses = TRIKONA_HOUSE_NUMS.map((h) => deduplicatedUniqueHouseNodes[h]);

  const sharedHouseGovernance: Array<{ planet: Q02ClassicalPlanet; houses: number[] }> = [];
  for (const [planet, houses] of lordHousesMap.entries()) {
    if (houses.length > 1) {
      sharedHouseGovernance.push({ planet, houses: [...houses].sort((a, b) => a - b) });
    }
  }

  // Exchanges among Kendra/Trikona lords
  const exchanges: string[] = [];
  const seenEx = new Set<string>();
  const kendraTrikonaLords = new Set<Q02ClassicalPlanet>(lordHousesMap.keys());
  for (const lord of kendraTrikonaLords) {
    const lp = q02Output.expandedForensic.planetaryHealthProfiles[lord];
    for (const partner of lp.phD04DependencyIntegrity.parivartanaPartners) {
      if (isClassicalPlanetName(partner) && kendraTrikonaLords.has(partner)) {
        const key = [lord, partner].sort().join('<->');
        if (!seenEx.has(key)) {
          seenEx.add(key);
          exchanges.push(`kendra_trikona_parivartana:${key}`);
        }
      }
    }
  }

  // Aspect relationships connecting Kendra/Trikona houses or lords
  const aspectRelationships: string[] = [];
  for (const edge of d1Edges) {
    if (
      edge.relationshipType !== 'parashari_house_drishti' &&
      edge.relationshipType !== 'parashari_graha_drishti'
    ) {
      continue;
    }
    const srcPlanet = edge.sourceEntityId.replace(/^planet:/, '') as Q02ClassicalPlanet;
    const tgtClean = edge.targetEntityId.replace(/^house:vedic_lahiri:/, '').replace(/^planet:/, '');
    const srcIsKtLord = kendraTrikonaLords.has(srcPlanet);
    const tgtIsKtHouse = /^H(1|4|5|7|9|10)$/.test(tgtClean);
    const tgtIsKtLord = isClassicalPlanetName(tgtClean) && kendraTrikonaLords.has(tgtClean);
    if (srcIsKtLord && (tgtIsKtHouse || tgtIsKtLord)) {
      aspectRelationships.push(`${srcPlanet}->${tgtClean}(${edge.relationshipType})`);
    }
  }

  // Qualified configurations touching foundational network
  const foundationalConfigurationRefs: string[] = [];
  for (const cfg of k01ToK07Bundle.k05Interaction.configurationIntegrityRecords) {
    if (cfg.qualification.result !== true) continue;
    const pNames = cfg.participantCondition.participants.map((p) => p.name);
    const touchesKt = pNames.some(
      (n) =>
        n === 'Ascendant' ||
        n === 'H1' ||
        (isClassicalPlanetName(n) && kendraTrikonaLords.has(n))
    );
    if (touchesKt) {
      foundationalConfigurationRefs.push(`${cfg.configurationEntityId}:${cfg.name}`);
    }
  }

  // Kendra-Trikona Raja Yoga pairs (distinct Kendra lord & Trikona lord in mutual association/aspect/conjunction/exchange)
  const kendraTrikonaRajaYogaPairs: string[] = [];
  const kendraLordsSet = new Set(kendraHouses.map((n) => n.lord).filter(Boolean) as Q02ClassicalPlanet[]);
  const trikonaLordsSet = new Set(trikonaHouses.map((n) => n.lord).filter(Boolean) as Q02ClassicalPlanet[]);
  for (const kl of kendraLordsSet) {
    for (const tl of trikonaLordsSet) {
      if (kl === tl) {
        if (yogakarakas.includes(kl) || (lordHousesMap.get(kl)?.some((h) => h !== 1) ?? false)) {
          kendraTrikonaRajaYogaPairs.push(`yogakaraka_single_planet:${kl}`);
        }
        continue;
      }
      const kp = q02Output.expandedForensic.planetaryHealthProfiles[kl];
      const tp = q02Output.expandedForensic.planetaryHealthProfiles[tl];
      const sameHouse =
        kp.phD02PositionalIntegrity.coordinateFrames.wholeSignD1.house !== null &&
        kp.phD02PositionalIntegrity.coordinateFrames.wholeSignD1.house ===
          tp.phD02PositionalIntegrity.coordinateFrames.wholeSignD1.house;
      const inExchange = kp.phD04DependencyIntegrity.parivartanaPartners.includes(tl);
      const mutualAspect = d1Edges.some(
        (e) =>
          (e.relationshipType === 'parashari_graha_drishti' ||
            e.relationshipType === 'parashari_house_drishti') &&
          ((e.sourceEntityId === `planet:${kl}` && e.targetEntityId === `planet:${tl}`) ||
            (e.sourceEntityId === `planet:${tl}` && e.targetEntityId === `planet:${kl}`))
      );
      if (sameHouse || inExchange || mutualAspect) {
        const mode = sameHouse ? 'conjunction' : inExchange ? 'parivartana' : 'aspect';
        const pairKey = [kl, tl].sort().join('+') + `(${mode})`;
        if (!kendraTrikonaRajaYogaPairs.includes(pairKey)) {
          kendraTrikonaRajaYogaPairs.push(pairKey);
        }
      }
    }
  }

  // Shared dispositors & dependencies across unique Kendra/Trikona lords
  const dispUsersMap = new Map<string, string[]>();
  for (const lord of kendraTrikonaLords) {
    const disp =
      q02Output.expandedForensic.planetaryHealthProfiles[lord].phD04DependencyIntegrity
        .directSignDispositor.subject;
    if (disp) {
      const list = dispUsersMap.get(disp) ?? [];
      list.push(lord);
      dispUsersMap.set(disp, list);
    }
  }
  const sharedDispositors: string[] = [];
  const commonDependencyExposures: string[] = [];
  for (const [disp, users] of dispUsersMap.entries()) {
    if (users.length >= 2) {
      sharedDispositors.push(`dispositor:${disp}->[${users.join(',')}]`);
      commonDependencyExposures.push(`shared_dispositor_exposure:${disp}(count=${users.length})`);
    }
  }

  // Network 7-bucket qualitative summary (strictly deduplicated over unique houses & unique lords)
  const individuallySupportedEntities: string[] = [];
  const independentlySupportedStructures: string[] = [];
  const sharedDependencyStructures: string[] = [...commonDependencyExposures];
  const constrainedPathways: string[] = [];
  const competingInfluences: string[] = [];
  const alternativeSupportPathways: string[] = [...exchanges, ...ahD04.indirectSupportMechanisms];
  const unresolvedConditions: string[] = [];

  for (const lord of kendraTrikonaLords) {
    const lp = q02Output.expandedForensic.planetaryHealthProfiles[lord];
    const lf = q02View.focusedSummary.classicalPlanets[lord];
    const hasSupport =
      lp.phD01IntrinsicCapacity.shadbala.bphs6_5Evaluation?.meetsThreshold === true ||
      lp.competingInfluences.supportingChannels.length > 0;
    const hasConstraint =
      lf.materialConstraints.flags.length > 0 ||
      lp.competingInfluences.constrainingChannels.length > 0;

    if (hasSupport) individuallySupportedEntities.push(`lord:${lord}`);
    if (hasConstraint) {
      constrainedPathways.push(
        `lord:${lord}(${lf.materialConstraints.flags[0] ?? 'residual_constraint'})`
      );
    }
    if (hasSupport && hasConstraint) {
      competingInfluences.push(`lord:${lord}_dual_support_and_constraint`);
    }
    const trust = strictNonProvisional
      ? lp.dependabilityDualView.strict.overallDependabilityCeiling
      : lp.dependabilityDualView.comprehensive.overallDependabilityCeiling;
    if (trust !== 'usable') {
      unresolvedConditions.push(`lord:${lord}_trust_${trust}`);
    }
  }

  const independentSupportMechanisms: string[] = [];
  for (const hNum of ALL_FOUNDATIONAL_HOUSE_NUMS) {
    const node = deduplicatedUniqueHouseNodes[hNum];
    if (node.supportingMechanisms.length > 0 && node.constrainingMechanisms.length === 0) {
      independentlySupportedStructures.push(`H${hNum}(lord:${node.lord ?? 'N/A'})`);
    }
    if (node.supportingMechanisms.length > 0) {
      independentSupportMechanisms.push(`H${hNum}:${node.supportingMechanisms[0]}`);
    }
  }

  // Quantitative Q01 ratio across the 6 unique foundational houses [1,4,5,7,9,10] (no H1 duplicate!)
  const supportedUniqueHouseCount = ALL_FOUNDATIONAL_HOUSE_NUMS.filter(
    (h) => deduplicatedUniqueHouseNodes[h].supportingMechanisms.length > 0
  ).length;
  const networkSupportRatio = round6(
    supportedUniqueHouseCount / ALL_FOUNDATIONAL_HOUSE_NUMS.length
  );

  const evidenceIds = Array.from(
    new Set([
      ...ahD03.sourceEvidenceIds,
      ...Array.from(kendraTrikonaLords).flatMap((l) =>
        q02Output.expandedForensic.planetaryHealthProfiles[l].evidenceLineage.sourceEvidenceIds.slice(
          0,
          4
        )
      ),
    ])
  );

  const netGate = evaluateSimpleQ03Gate({
    k01ToK07Bundle,
    dimensionId: dimId,
    indicatorKey: 'kendra_trikona_network_integrity',
    entityRef: ASCENDANT_ENTITY_REF,
    evidenceIds,
    rawNumericPresent: ascIdx >= 0,
    strictNonProvisional,
    usagePolicyTier,
    independenceGroupKey: 'IG_KENDRA_TRIKONA_H1_OVERLAP',
  });

  const qirNet = buildQuantitativeIndicatorRecord({
    indexId: Q03_AHI_IMD_ID,
    dimensionId: dimId,
    spec: makeCatalogFallbackSpec('kendra_trikona_network_integrity', 'integrity'),
    entityRef: ASCENDANT_ENTITY_REF,
    gatingAudit: netGate,
    rawValue: ascIdx >= 0 ? networkSupportRatio : null,
    normalizationContext: {
      minValue: 0,
      maxValue: 1,
      saturationModelId: 'hyperbolic_saturation',
      saturationRateK: 1,
      asymptoteL: 1,
      provenanceNote:
        'Deduplicated Kendra [1,4,7,10] and Trikona [1,5,9] structural support fraction across the 6 unique houses (House 1 counted once via IG_KENDRA_TRIKONA_H1_OVERLAP).',
    },
  });

  const indicators = [qirNet];
  const trustCeiling = Array.from(kendraTrikonaLords).reduce<PropagatedTrustLevel>(
    (acc, l) => {
      const lp = q02Output.expandedForensic.planetaryHealthProfiles[l];
      const t = strictNonProvisional
        ? lp.dependabilityDualView.strict.overallDependabilityCeiling
        : lp.dependabilityDualView.comprehensive.overallDependabilityCeiling;
      return worstTrustLevel(acc, t);
    },
    ahD03.trustCeiling
  );

  const q01DimensionRecord = aggregateQ01Dimension({
    indexId: Q03_AHI_IMD_ID,
    dimensionId: dimId,
    entityId: 'Ascendant',
    property: 'integrity',
    dimensionType: 'non_aggregatable',
    aggregationMethodId: 'A08',
    indicators,
  });

  return {
    dimensionId: 'AH-D05',
    vectorSymbol: 'N',
    q01DimensionId: dimId,
    kendraHouses,
    trikonaHouses,
    house1DeduplicationRuleApplied: true,
    sharedGovernanceDeduplicated: true,
    kendraTrikonaInterconnections: {
      sharedHouseGovernance,
      exchanges,
      aspectRelationships: Array.from(new Set(aspectRelationships)),
      foundationalConfigurationRefs,
      sharedDispositors,
      independentSupportMechanisms: Array.from(new Set(independentSupportMechanisms)),
      commonDependencyExposures,
    },
    networkProfileSummary: {
      individuallySupportedEntities: Array.from(new Set(individuallySupportedEntities)),
      independentlySupportedStructures: Array.from(new Set(independentlySupportedStructures)),
      sharedDependencyStructures: Array.from(new Set(sharedDependencyStructures)),
      constrainedPathways: Array.from(new Set(constrainedPathways)),
      competingInfluences: Array.from(new Set(competingInfluences)),
      alternativeSupportPathways: Array.from(new Set(alternativeSupportPathways)),
      unresolvedConditions: Array.from(new Set(unresolvedConditions)),
    },
    naiveAveragingBlocked: true,
    q01DimensionRecord,
    q01IndicatorRecords: indicators,
    gatingAudit: netGate,
    trustCeiling,
    sourceEvidenceIds: evidenceIds,
    limitations: [
      'House 1 is present in both Kendra [1,4,7,10] and Trikona [1,5,9]; deduplicated under IG_KENDRA_TRIKONA_H1_OVERLAP (AHL09).',
      'Shared multi-house lordships deduplicated before network summarization; naive arithmetic averaging blocked.',
    ],
    empiricalStatus: 'not_validated',
    deduplicatedUniqueHouseNodes,
    yogakarakas,
    kendraTrikonaRajaYogaPairs,
  };
}

// ============================================================================
// 2. Chandra Lagna & Surya Lagna Reference Foundations (AHL10 — Isolated)
// ============================================================================

export interface Q03ReferenceFrameworksBundle {
  chandraLagna: Q03ChandraReferenceFoundationRecord;
  suryaLagna: Q03SolarReferenceFoundationRecord;
  comparison: Q03ReferenceFrameworkComparisonRecord & {
    classification: 'convergent' | 'complementary' | 'divergent' | 'indeterminate';
  };
  q01ReferenceIndicatorRecord: QuantitativeIndicatorRecord;
  gatingAudit: Q01GatingAuditRecord;
  sourceEvidenceIds: string[];
}

export function evaluateQ03ChandraAndSuryaFrames(
  k01ToK07Bundle: AnalyticalKernelK01ToK07Bundle,
  q02Output: Q02FullDiagnosticOutput,
  options: {
    ahD01?: Q03AscendantPositionalExtendedResult | null;
    ahD02?: Q03LagneshExtendedResult | null;
    strictNonProvisional?: boolean;
    usagePolicyTier?: Q01UsagePolicyTier;
  } = {}
): Q03ReferenceFrameworksBundle {
  ensureQ03RegistryRegistered();
  const strictNonProvisional = options.strictNonProvisional ?? false;
  const usagePolicyTier = options.usagePolicyTier ?? 'analytical';

  const ahD01 = options.ahD01 ?? evaluateQ03AhD01PositionalIntegrity(k01ToK07Bundle, options);
  const ahD02 =
    options.ahD02 ??
    evaluateQ03AhD02LagneshCondition(k01ToK07Bundle, q02Output, { ...options, ahD01 });

  const q02View = resolveQ02DownstreamConsumerView(q02Output, 'Q03');
  const natalEv = k01ToK07Bundle.k01Repository.natalEvidence;
  const ascSign = ahD01.astronomicalCoordinates.sign;

  // --- A. Chandra Lagna (Moon Reference) ---
  const moonProf = q02Output.expandedForensic.planetaryHealthProfiles.Moon;
  const moonFocused = q02View.focusedSummary.classicalPlanets.Moon;
  const moonPosEv = pickBestEvidence(
    natalEv.filter(
      (e) =>
        e.frame === 'vedic_lahiri' &&
        e.subject.id === 'Moon' &&
        (e.observation.code === 'VEDIC_D1_SIGN_HOUSE_PLACEMENT' ||
          e.observation.code === 'VEDIC_D1_PLANET_LONGITUDE')
    )
  );
  const moonSign =
    moonProf.phD02PositionalIntegrity.coordinateFrames.wholeSignD1.sign ??
    getStrMetric(moonPosEv, 'sign');
  const moonIdx = signIndexFromName(moonSign);
  const moonSignLord: Q02ClassicalPlanet | null =
    moonIdx >= 0 ? (SIGN_LORDS[moonIdx] as Q02ClassicalPlanet) : null;

  const moonSavEv = moonSign
    ? pickBestEvidence(
        natalEv.filter(
          (e) =>
            e.frame === 'vedic_lahiri' &&
            e.observation.code === 'ASHTAKAVARGA_SARVA_SAV_SIGN' &&
            (getStrMetric(e, 'sign') ?? '').toLowerCase() === moonSign.toLowerCase()
        )
      )
    : undefined;
  const moonSavBindus = getNumMetric(moonSavEv, 'sav_bindus');

  const moonDependencies: string[] = [];
  const moonDisp = moonProf.phD04DependencyIntegrity.directSignDispositor.subject;
  if (moonDisp) moonDependencies.push(`moon_sign_dispositor:${moonDisp}`);
  const moonNakLord = moonProf.phD04DependencyIntegrity.nakshatraDispositor.subject;
  if (moonNakLord) moonDependencies.push(`moon_nakshatra_lord:${moonNakLord}`);
  if (moonSignLord) {
    const mlProf = q02Output.expandedForensic.planetaryHealthProfiles[moonSignLord];
    const mlDisp = mlProf.phD04DependencyIntegrity.directSignDispositor.subject;
    if (mlDisp) moonDependencies.push(`moon_lord_${moonSignLord}_dispositor:${mlDisp}`);
  }

  const moonDivNotes: string[] = [];
  if (moonProf.phD05DivisionalCondition.d9Summary.sign) {
    moonDivNotes.push(
      `Moon D9=${moonProf.phD05DivisionalCondition.d9Summary.sign} (${
        moonProf.phD05DivisionalCondition.d9Summary.dignityClass ?? 'neutral'
      })`
    );
  }
  if (moonProf.phD05DivisionalCondition.isVargottama === true) {
    moonDivNotes.push('Moon is Vargottama');
  }

  const moonSupporting: string[] = moonProf.competingInfluences.supportingChannels.map(
    (c) => `moon_support:${c.sourceMechanism}`
  );
  if (moonSavBindus !== null) {
    moonSupporting.push(`moon_sign_sav_bindus:${moonSavBindus}`);
  }
  if (moonProf.phD01IntrinsicCapacity.shadbala.bphs6_5Evaluation?.meetsThreshold === true) {
    moonSupporting.push('moon_meets_bphs_shadbala');
  }

  const moonConstraining: string[] = [
    ...moonFocused.materialConstraints.flags.map((f) => `moon_constraint:${f}`),
    ...moonProf.competingInfluences.constrainingChannels.map(
      (c) => `moon_constraint:${c.sourceMechanism}`
    ),
  ];
  if (moonProf.dependabilityDualView.comprehensive.issueRegisterTaints.length > 0) {
    moonConstraining.push(...moonProf.dependabilityDualView.comprehensive.issueRegisterTaints);
  }

  const chandraLagna: Q03ChandraReferenceFoundationRecord = {
    referenceFrame: 'chandra_lagna',
    moonSign,
    moonSignLord,
    moonConditionRef: moonSign ? moonProf.metadata.entityId : null,
    moonKendraTrikonaHousesFromMoon: moonSign ? [1, 4, 5, 7, 9, 10] : [],
    applicableDependencies: Array.from(new Set(moonDependencies)),
    divisionalNotes: moonDivNotes,
    supportingInfluences: Array.from(new Set(moonSupporting)),
    constrainingInfluences: Array.from(new Set(moonConstraining)),
    mergedIntoPrimaryAscendantFrame: false,
    entersPrimaryAhiComposite: false,
    sourceEvidenceIds: Array.from(
      new Set([
        ...(moonPosEv ? [moonPosEv.evidenceId] : []),
        ...(moonSavEv ? [moonSavEv.evidenceId] : []),
        ...moonProf.evidenceLineage.sourceEvidenceIds.slice(0, 6),
      ])
    ),
  };

  // --- B. Surya Lagna (Sun Reference) ---
  const sunProf = q02Output.expandedForensic.planetaryHealthProfiles.Sun;
  const sunFocused = q02View.focusedSummary.classicalPlanets.Sun;
  const sunPosEv = pickBestEvidence(
    natalEv.filter(
      (e) =>
        e.frame === 'vedic_lahiri' &&
        e.subject.id === 'Sun' &&
        (e.observation.code === 'VEDIC_D1_SIGN_HOUSE_PLACEMENT' ||
          e.observation.code === 'VEDIC_D1_PLANET_LONGITUDE')
    )
  );
  const sunSign =
    sunProf.phD02PositionalIntegrity.coordinateFrames.wholeSignD1.sign ??
    getStrMetric(sunPosEv, 'sign');
  const sunIdx = signIndexFromName(sunSign);
  const sunSignLord: Q02ClassicalPlanet | null =
    sunIdx >= 0 ? (SIGN_LORDS[sunIdx] as Q02ClassicalPlanet) : null;

  const sunSavEv = sunSign
    ? pickBestEvidence(
        natalEv.filter(
          (e) =>
            e.frame === 'vedic_lahiri' &&
            e.observation.code === 'ASHTAKAVARGA_SARVA_SAV_SIGN' &&
            (getStrMetric(e, 'sign') ?? '').toLowerCase() === sunSign.toLowerCase()
        )
      )
    : undefined;
  const sunSavBindus = getNumMetric(sunSavEv, 'sav_bindus');

  const sunDependencies: string[] = [];
  const sunDisp = sunProf.phD04DependencyIntegrity.directSignDispositor.subject;
  if (sunDisp) sunDependencies.push(`sun_sign_dispositor:${sunDisp}`);
  const sunNakLord = sunProf.phD04DependencyIntegrity.nakshatraDispositor.subject;
  if (sunNakLord) sunDependencies.push(`sun_nakshatra_lord:${sunNakLord}`);

  const sunSupporting: string[] = sunProf.competingInfluences.supportingChannels.map(
    (c) => `sun_support:${c.sourceMechanism}`
  );
  if (sunSavBindus !== null) {
    sunSupporting.push(`sun_sign_sav_bindus:${sunSavBindus}`);
  }
  if (sunProf.phD01IntrinsicCapacity.shadbala.bphs6_5Evaluation?.meetsThreshold === true) {
    sunSupporting.push('sun_meets_bphs_shadbala');
  }

  const sunConstraining: string[] = [
    ...sunFocused.materialConstraints.flags.map((f) => `sun_constraint:${f}`),
    ...sunProf.competingInfluences.constrainingChannels.map(
      (c) => `sun_constraint:${c.sourceMechanism}`
    ),
  ];
  if (sunProf.dependabilityDualView.comprehensive.issueRegisterTaints.length > 0) {
    sunConstraining.push(...sunProf.dependabilityDualView.comprehensive.issueRegisterTaints);
  }

  const suryaLagna: Q03SolarReferenceFoundationRecord = {
    referenceFrame: 'surya_lagna',
    sunSign,
    sunSignLord,
    solarConditionRef: sunSign ? sunProf.metadata.entityId : null,
    solarKendraTrikonaHousesFromSun: sunSign ? [1, 4, 5, 7, 9, 10] : [],
    applicableDependencies: Array.from(new Set(sunDependencies)),
    supportingInfluences: Array.from(new Set(sunSupporting)),
    constrainingInfluences: Array.from(new Set(sunConstraining)),
    onlySupportedRegisteredConventions: true,
    mergedIntoPrimaryAscendantFrame: false,
    entersPrimaryAhiComposite: false,
    sourceEvidenceIds: Array.from(
      new Set([
        ...(sunPosEv ? [sunPosEv.evidenceId] : []),
        ...(sunSavEv ? [sunSavEv.evidenceId] : []),
        ...sunProf.evidenceLineage.sourceEvidenceIds.slice(0, 6),
      ])
    ),
  };

  // --- C. Cross-Framework Comparison (Isolated — Never 3 Independent Votes) ---
  const sharedMechanisms: string[] = [];
  const distinctFindings: string[] = [];
  const crossReferenceReinforcements: string[] = [];
  const crossReferenceContrasts: string[] = [];

  if (ascSign && moonSign && ascSign === moonSign) {
    sharedMechanisms.push(`D1 Lagna and Chandra Lagna share sign ${ascSign}`);
    crossReferenceReinforcements.push(`Lagna=Chandra coincidence in ${ascSign} (evidence overlapped, not double-counted)`);
  } else if (ascSign && moonSign) {
    distinctFindings.push(`Primary Lagna=${ascSign} vs Chandra Lagna=${moonSign}`);
  }
  if (ascSign && sunSign && ascSign === sunSign) {
    sharedMechanisms.push(`D1 Lagna and Surya Lagna share sign ${ascSign}`);
  } else if (ascSign && sunSign) {
    distinctFindings.push(`Primary Lagna=${ascSign} vs Surya Lagna=${sunSign}`);
  }
  if (moonSign && sunSign && moonSign === sunSign) {
    sharedMechanisms.push(`Chandra and Surya frames coincide in ${moonSign}`);
  }

  const lagneshDispositor = ahD02.structuralContext.dispositor;
  if (moonSignLord && ahD02.lagneshPlanet && moonSignLord === ahD02.lagneshPlanet) {
    crossReferenceReinforcements.push(`Lagnesh and Moon sign lord share ruler ${moonSignLord}`);
  }
  if (sunSignLord && ahD02.lagneshPlanet && sunSignLord === ahD02.lagneshPlanet) {
    crossReferenceReinforcements.push(`Lagnesh and Sun sign lord share ruler ${sunSignLord}`);
  }
  if (lagneshDispositor && (lagneshDispositor === moonDisp || lagneshDispositor === sunDisp)) {
    sharedMechanisms.push(`Shared dispositor anchor ${lagneshDispositor} across reference frames`);
  }

  const primaryHasConstraint = ahD02.q02ResidualConstraints.length > 0;
  const moonStrong = moonProf.competingInfluences.supportingChannels.length > moonProf.competingInfluences.constrainingChannels.length;
  const sunStrong = sunProf.competingInfluences.supportingChannels.length > sunProf.competingInfluences.constrainingChannels.length;

  if (primaryHasConstraint && (moonStrong || sunStrong)) {
    crossReferenceContrasts.push(
      'Primary Ascendant/Lagnesh retains constraints while Moon or Sun reference carries compensating support'
    );
  }
  if (!primaryHasConstraint && (moonConstraining.length > 0 || sunConstraining.length > 0)) {
    crossReferenceContrasts.push(
      'Chandra or Surya reference highlights constraints absent in primary Lagna anchor'
    );
  }

  let compClassification: 'convergent' | 'complementary' | 'divergent' | 'indeterminate' =
    'indeterminate';
  if (!ascSign || (!moonSign && !sunSign)) {
    compClassification = 'indeterminate';
  } else if (crossReferenceContrasts.length > 0 && crossReferenceReinforcements.length === 0) {
    compClassification = 'divergent';
  } else if (crossReferenceReinforcements.length > 0 && crossReferenceContrasts.length === 0) {
    compClassification = 'convergent';
  } else {
    compClassification = 'complementary';
  }

  const refEvidenceIds = Array.from(
    new Set([...chandraLagna.sourceEvidenceIds, ...suryaLagna.sourceEvidenceIds])
  );
  const dimId = Q03_DIMENSION_TO_Q01_DIM_ID['AH-D05'];
  const refGate = evaluateSimpleQ03Gate({
    k01ToK07Bundle,
    dimensionId: dimId,
    indicatorKey: 'chandra_surya_reference_frame_projection',
    entityRef: ASCENDANT_ENTITY_REF,
    evidenceIds: refEvidenceIds,
    rawNumericPresent: Boolean(moonSign || sunSign),
    strictNonProvisional,
    usagePolicyTier,
    independenceGroupKey: 'IG_CHANDRA_SURYA_FRAME_ISOLATION',
  });

  const q01ReferenceIndicatorRecord = buildQuantitativeIndicatorRecord({
    indexId: Q03_AHI_IMD_ID,
    dimensionId: dimId,
    spec: makeCatalogFallbackSpec('chandra_surya_reference_frame_projection', 'integrity'),
    entityRef: ASCENDANT_ENTITY_REF,
    gatingAudit: refGate,
    rawValue: moonSign && sunSign ? compClassification : moonSign || sunSign ? 'partial_reference' : 'indeterminate',
    normalizationContext: {
      provenanceNote:
        'Isolated Chandra Lagna and Surya Lagna cross-reference projection (AHL10; never merged into primary frame or primary AHI vector).',
    },
  });

  return {
    chandraLagna,
    suryaLagna,
    comparison: {
      classification: compClassification,
      sharedMechanisms: Array.from(new Set(sharedMechanisms)),
      distinctFindings: Array.from(new Set(distinctFindings)),
      crossReferenceReinforcements: Array.from(new Set(crossReferenceReinforcements)),
      crossReferenceContrasts: Array.from(new Set(crossReferenceContrasts)),
      methodologicalLimitations: [
        'Chandra Lagna (Moon) and Surya Lagna (Sun) are kept strictly separate from the primary Ascendant frame and excluded from primary AHI (AHL10).',
        'Shared planet conditions between primary Lagna, Moon, and Sun are tracked under IG_CHANDRA_SURYA_FRAME_ISOLATION and never counted as 3 independent votes.',
        ...(moonSign === null ? ['Moon D1 sign unavailable; Chandra Lagna unavailable.'] : []),
        ...(sunSign === null ? ['Sun D1 sign unavailable; Surya Lagna unavailable.'] : []),
      ],
      evidenceOverlapGroups: ['IG_CHANDRA_SURYA_FRAME_ISOLATION'],
      notCountedAsThreeIndependentVotes: true,
      excludedFromPrimaryAhiComposite: true,
    },
    q01ReferenceIndicatorRecord,
    gatingAudit: refGate,
    sourceEvidenceIds: refEvidenceIds,
  };
}

// ============================================================================
// 3. AH-D06: Foundational Dependency Integrity (D) & Q02-R02 Safeguards
// ============================================================================

export interface EvaluateQ03AhD06Options {
  ahD01?: Q03AscendantPositionalExtendedResult | null;
  ahD02?: Q03LagneshExtendedResult | null;
  ahD03?: Q03FirstHouseExtendedResult | null;
  ahD05?: Q03FoundationalNetworkExtendedResult | null;
  strictNonProvisional?: boolean;
  usagePolicyTier?: Q01UsagePolicyTier;
}

export function evaluateQ03AhD06DependencyIntegrity(
  k01ToK07Bundle: AnalyticalKernelK01ToK07Bundle,
  q02Output: Q02FullDiagnosticOutput,
  options: EvaluateQ03AhD06Options = {}
): Q03FoundationalDependencyIntegrityDimension {
  ensureQ03RegistryRegistered();
  const strictNonProvisional = options.strictNonProvisional ?? false;
  const usagePolicyTier = options.usagePolicyTier ?? 'analytical';

  const ahD01 = options.ahD01 ?? evaluateQ03AhD01PositionalIntegrity(k01ToK07Bundle, options);
  const ahD02 =
    options.ahD02 ??
    evaluateQ03AhD02LagneshCondition(k01ToK07Bundle, q02Output, { ...options, ahD01 });
  const ahD03 =
    options.ahD03 ??
    evaluateQ03AhD03FirstHouseStructural(k01ToK07Bundle, q02Output, {
      ...options,
      ahD01,
      ahD02,
    });
  const ahD05 =
    options.ahD05 ??
    evaluateQ03AhD05FoundationalNetwork(k01ToK07Bundle, q02Output, {
      ...options,
      ahD01,
      ahD02,
      ahD03,
    });

  const q02View = resolveQ02DownstreamConsumerView(q02Output, 'Q03');
  const dimId = Q03_DIMENSION_TO_Q01_DIM_ID['AH-D06'];
  const lagnesh = ahD02.lagneshPlanet;
  const lagneshDispositor = ahD02.structuralContext.dispositor;

  const lagneshDependencyRef = lagnesh
    ? lagneshDispositor
      ? `${lagnesh}->${lagneshDispositor}`
      : `${lagnesh}->unresolved`
    : null;

  let lagneshDispositorDependencyRef: string | null = null;
  if (lagneshDispositor) {
    const dispProf = q02Output.expandedForensic.planetaryHealthProfiles[lagneshDispositor];
    const secondDisp = dispProf.phD04DependencyIntegrity.directSignDispositor.subject;
    lagneshDispositorDependencyRef = secondDisp
      ? `${lagneshDispositor}->${secondDisp}`
      : `${lagneshDispositor}->unresolved`;
  }

  // Stellar & sub dependencies
  const stellarDependencies: string[] = [];
  if (ahD01.astronomicalCoordinates.nakshatraLord) {
    stellarDependencies.push(`ascendant_nakshatra_lord:${ahD01.astronomicalCoordinates.nakshatraLord}`);
  }
  if (ahD01.astronomicalCoordinates.kpSubLord) {
    stellarDependencies.push(`ascendant_kp_sub_lord:${ahD01.astronomicalCoordinates.kpSubLord}`);
  }
  if (lagnesh) {
    const lp = q02Output.expandedForensic.planetaryHealthProfiles[lagnesh];
    if (lp.phD04DependencyIntegrity.nakshatraDispositor.subject) {
      stellarDependencies.push(
        `lagnesh_nakshatra_lord:${lp.phD04DependencyIntegrity.nakshatraDispositor.subject}`
      );
    }
  }

  // H1 occupant dependencies
  const firstHouseOccupantDependencies: string[] = [];
  for (const occ of ahD03.occupants) {
    if (isClassicalPlanetName(occ.planet)) {
      const occDisp =
        q02Output.expandedForensic.planetaryHealthProfiles[occ.planet].phD04DependencyIntegrity
          .directSignDispositor.subject;
      if (occDisp) {
        firstHouseOccupantDependencies.push(`${occ.planet}->${occDisp}`);
      }
    } else if (lagnesh) {
      firstHouseOccupantDependencies.push(`${occ.planet}->${lagnesh}`);
    }
  }

  // Kendra/Trikona lord dependencies (deduplicated across unique houses [1,4,5,7,9,10])
  const uniqueKtLords = new Set<Q02ClassicalPlanet>();
  for (const hNum of ALL_FOUNDATIONAL_HOUSE_NUMS) {
    const lord = ahD05.deduplicatedUniqueHouseNodes[hNum]?.lord;
    if (lord) uniqueKtLords.add(lord);
  }
  const kendraTrikonaLordDependencies: string[] = [];
  const prerequisiteCounts = new Map<string, string[]>();

  const registerPrereq = (prereq: string, dependent: string) => {
    const arr = prerequisiteCounts.get(prereq) ?? [];
    if (!arr.includes(dependent)) arr.push(dependent);
    prerequisiteCounts.set(prereq, arr);
  };

  if (lagnesh && lagneshDispositor) registerPrereq(lagneshDispositor, `Lagnesh:${lagnesh}`);
  if (ahD01.astronomicalCoordinates.nakshatraLord) {
    registerPrereq(ahD01.astronomicalCoordinates.nakshatraLord, 'Ascendant_Nakshatra');
  }
  for (const lord of uniqueKtLords) {
    const lp = q02Output.expandedForensic.planetaryHealthProfiles[lord];
    const ld = lp.phD04DependencyIntegrity.directSignDispositor.subject;
    if (ld) {
      kendraTrikonaLordDependencies.push(`${lord}->${ld}`);
      registerPrereq(ld, `KT_Lord:${lord}`);
    }
    if (lp.phD04DependencyIntegrity.nakshatraDispositor.subject) {
      registerPrereq(lp.phD04DependencyIntegrity.nakshatraDispositor.subject, `KT_Lord:${lord}_nak`);
    }
  }

  const sharedFoundationalPrerequisites: string[] = [];
  for (const [prereq, deps] of prerequisiteCounts.entries()) {
    if (deps.length >= 2) {
      sharedFoundationalPrerequisites.push(`${prereq}<-shared_by(${deps.join(',')})`);
    }
  }

  // Localized Foundational Herfindahl Concentration (DCI = sum p_i^2)
  // Universe: deduplicated classical foundational planets = (KT lords U H1 classical occupants)
  const universePlanets = new Set<Q02ClassicalPlanet>(uniqueKtLords);
  for (const occ of ahD03.occupants) {
    if (isClassicalPlanetName(occ.planet)) {
      universePlanets.add(occ.planet);
    }
  }
  const d1Frame = k01ToK07Bundle.k04Relational.dispositorAnalysis.frames['vedic_lahiri'];
  const basinCounts: Record<string, number> = {};
  let assignedCount = 0;

  for (const planet of universePlanets) {
    const subjProf = d1Frame?.subjectProfiles[planet];
    const basinId = subjProf?.properties.concentration.terminalBasinId;
    if (basinId) {
      basinCounts[basinId] = (basinCounts[basinId] ?? 0) + 1;
      assignedCount += 1;
    } else {
      const q02Disp =
        q02Output.expandedForensic.planetaryHealthProfiles[planet].phD04DependencyIntegrity
          .directSignDispositor.subject;
      if (q02Disp) {
        const key = `dispositor_${q02Disp}`;
        basinCounts[key] = (basinCounts[key] ?? 0) + 1;
        assignedCount += 1;
      }
    }
  }

  const sharesByEntityOrCore: Record<string, number> = {};
  let dciHerfindahl: number | null = null;
  if (assignedCount > 0) {
    let sumSq = 0;
    for (const [basinId, cnt] of Object.entries(basinCounts)) {
      const share = round6(cnt / assignedCount);
      sharesByEntityOrCore[basinId] = share;
      sumSq += share * share;
    }
    dciHerfindahl = round6(Math.min(1, Math.max(0, sumSq)));
  }

  const concentrationMeasurement: Q03FoundationalDependencyConcentrationRecord = {
    universeId: 'q03_foundational_unique_lords_and_h1_occupants',
    universeDescription:
      'Deduplicated union of unique Kendra/Trikona house lords {1,4,5,7,9,10} and D1 classical H1 occupants mapped to their D1 terminal dispositor basins.',
    assignmentRule: 'One unit per distinct classical foundational planet assigned to its D1 terminal basin (no multi-house double counting).',
    denominator: assignedCount > 0 ? assignedCount : null,
    sharesByEntityOrCore,
    dciHerfindahl,
    duplicateCountingPrevented: true,
    compatibleSharesVerified: assignedCount > 0,
    concentrationNotVulnerabilityNote:
      'DCI measures concentration of foundational dependency basins only [0,1]; high DCI never automatically implies vulnerability or unfavorable outcome (AHL12).',
  };

  // Collective Dispositor Cores (Tarjan SCCs + Q02-R02 cycle safeguard, AHL13)
  const collectiveDispositorCores: Q03CollectiveDispositorCoreRecord[] = [];
  const k05Safeguards =
    k01ToK07Bundle.k05Interaction.dependencyTransmissionRecords.cyclicDispositorSafeguards;
  const sccs = d1Frame?.sccs ?? [];

  for (const scc of sccs) {
    const isCyclicOrMutual =
      scc.members.length > 1 ||
      scc.sccType === 'mutual_cycle' ||
      scc.sccType === 'multi_node_cycle';
    if (!isCyclicOrMutual) continue;

    const cleanMembers = scc.members.map((m) => m.replace(/^planet:/, ''));
    const foundationalEntitySet = new Set<string>([
      ...(lagnesh ? [lagnesh] : []),
      ...(lagneshDispositor ? [lagneshDispositor] : []),
      ...Array.from(universePlanets),
    ]);
    const safeguard = k05Safeguards.find((sg) => sg.sccId === scc.sccId) ?? null;

    const memberConditionSummaries: Record<string, string> = {};
    let hasQualifiedCoreConstraint = false;
    let hasUnknownCoreCondition = false;

    for (const mem of cleanMembers) {
      if (isClassicalPlanetName(mem)) {
        const mf = q02View.focusedSummary.classicalPlanets[mem];
        const mp = q02Output.expandedForensic.planetaryHealthProfiles[mem];
        const mConstraints = [
          ...mf.materialConstraints.flags,
          ...Q02_SUMMARY_RESIDUALS(mp),
        ];
        if (mConstraints.length > 0) {
          hasQualifiedCoreConstraint = true;
        }
        const mTrust = strictNonProvisional
          ? mp.dependabilityDualView.strict.overallDependabilityCeiling
          : mp.dependabilityDualView.comprehensive.overallDependabilityCeiling;
        if (mTrust === 'blocked') {
          hasUnknownCoreCondition = true;
        }
        memberConditionSummaries[mem] =
          mConstraints.length > 0
            ? `constrained(${mConstraints.slice(0, 2).join('; ')})`
            : `supported_or_unconstrained(trust=${mTrust})`;
      } else {
        hasUnknownCoreCondition = true;
        memberConditionSummaries[mem] = 'nodal_or_non_classical_member';
      }
    }

    const touchesFoundation =
      cleanMembers.some((m) => foundationalEntitySet.has(m)) ||
      (safeguard?.upstreamFeedingEntities.some((u) =>
        foundationalEntitySet.has(u.replace(/^planet:/, ''))
      ) ??
        false);

    // Check viable non-cycle / alternative foundational pathways
    const externalNonCycleSupport = Array.from(universePlanets).filter(
      (p) => !cleanMembers.includes(p) && ahD05.networkProfileSummary.individuallySupportedEntities.includes(`lord:${p}`)
    );
    const alternativePathwaysAvailable =
      externalNonCycleSupport.length > 0 ||
      ahD05.kendraTrikonaInterconnections.exchanges.some(
        (ex) => !cleanMembers.every((m) => ex.includes(m))
      ) ||
      ahD03.aspects.some((a) => a.qualificationState === 'true' && !cleanMembers.includes(a.sourcePlanet));

    // Q02-R02 CRITICAL INVARIANT:
    // Cycle membership alone NEVER establishes vulnerability; requires qualified constraint evidence without viable compensating alternative.
    const qualifiedVulnerabilityEstablished =
      hasQualifiedCoreConstraint && !alternativePathwaysAvailable;

    const internalDependencies =
      safeguard?.directCycleEdges.map((e) => `${e.fromEntityId}->${e.toEntityId}`) ??
      cleanMembers.map((m, idx) => `${m}->${cleanMembers[(idx + 1) % cleanMembers.length]}`);

    collectiveDispositorCores.push({
      sccId: scc.sccId,
      sccType: `${scc.sccType}${touchesFoundation ? ' [touches_foundation]' : ''}`,
      members: cleanMembers,
      internalDependencies,
      externalIncomingDependencies:
        safeguard?.upstreamFeedingEntities.map((u) => u.replace(/^planet:/, '')) ?? [],
      externalOutgoingDependencies: [],
      feederEntities:
        safeguard?.upstreamFeedingEntities.map((u) => u.replace(/^planet:/, '')) ?? [],
      memberConditionSummaries,
      hasQualifiedCoreConstraint,
      hasUnknownCoreCondition,
      alternativePathwaysAvailable,
      qualifiedVulnerabilityEstablished,
      fabricatedFinalDispositorBlocked: true,
      recursiveCycleAmplificationBlocked: true,
    });
  }

  const alternativePathways: string[] = Array.from(
    new Set([
      ...ahD05.networkProfileSummary.alternativeSupportPathways,
      ...stellarDependencies,
      ...ahD03.aspects
        .filter((a) => a.qualificationState === 'true' && NATURAL_BENEFICS.has(a.sourcePlanet))
        .map((a) => `benefic_h1_aspect:${a.sourcePlanet}`),
    ])
  );

  const evidenceIds = Array.from(new Set([...ahD02.sourceEvidenceIds, ...ahD05.sourceEvidenceIds]));

  const dciGate = evaluateSimpleQ03Gate({
    k01ToK07Bundle,
    dimensionId: dimId,
    indicatorKey: 'foundational_dependency_herfindahl_dci',
    entityRef: ASCENDANT_ENTITY_REF,
    evidenceIds,
    rawNumericPresent: dciHerfindahl !== null,
    strictNonProvisional,
    usagePolicyTier,
  });
  const qirDci = buildQuantitativeIndicatorRecord({
    indexId: Q03_AHI_IMD_ID,
    dimensionId: dimId,
    spec: makeCatalogFallbackSpec('foundational_dependency_herfindahl_dci', 'resilience'),
    entityRef: ASCENDANT_ENTITY_REF,
    gatingAudit: dciGate,
    rawValue: dciHerfindahl,
    normalizationContext:
      assignedCount > 0
        ? {
            basinCounts,
            totalExpectedPopulation: assignedCount,
            provenanceNote:
              'Herfindahl concentration across unique foundational D1 dependency terminal basins (AHL12; neutral descriptor via N05).',
          }
        : {
            provenanceNote:
              'Herfindahl concentration across unique foundational D1 dependency terminal basins (AHL12; neutral descriptor via N05).',
          },
  });

  const coreGate = evaluateSimpleQ03Gate({
    k01ToK07Bundle,
    dimensionId: dimId,
    indicatorKey: 'collective_dispositor_core_q02r02_safeguard',
    entityRef: ASCENDANT_ENTITY_REF,
    evidenceIds,
    rawNumericPresent: true,
    strictNonProvisional,
    usagePolicyTier,
  });
  const anyCoreVulnerable = collectiveDispositorCores.some(
    (c) => c.qualifiedVulnerabilityEstablished
  );
  const qirCore = buildQuantitativeIndicatorRecord({
    indexId: Q03_AHI_IMD_ID,
    dimensionId: dimId,
    spec: makeCatalogFallbackSpec('collective_dispositor_core_q02r02_safeguard', 'resilience'),
    entityRef: ASCENDANT_ENTITY_REF,
    gatingAudit: coreGate,
    rawValue: collectiveDispositorCores.length === 0 ? 'false' : anyCoreVulnerable ? 'true' : 'false',
    normalizationContext: {
      provenanceNote:
        'Q02-R02 compliance: cyclic dispositor topology requires qualified core constraint evidence without compensating alternative before establishing vulnerability.',
    },
  });

  const indicators = [qirDci, qirCore];
  const trustCeiling = worstTrustLevel(ahD02.trustCeiling, ahD05.trustCeiling);

  const q01DimensionRecord = aggregateQ01Dimension({
    indexId: Q03_AHI_IMD_ID,
    dimensionId: dimId,
    entityId: 'Ascendant',
    property: 'resilience',
    dimensionType: 'non_aggregatable',
    aggregationMethodId: 'A08',
    indicators,
  });

  return {
    dimensionId: 'AH-D06',
    vectorSymbol: 'D',
    q01DimensionId: dimId,
    lagneshDependencyRef,
    lagneshDispositorDependencyRef,
    stellarDependencies,
    firstHouseOccupantDependencies,
    kendraTrikonaLordDependencies,
    sharedFoundationalPrerequisites,
    collectiveDispositorCores,
    alternativePathways,
    concentrationMeasurement,
    dependencyAggregationMethodId: 'A08',
    q02R02CycleSafeguardEnforced: true,
    q01DimensionRecord,
    q01IndicatorRecords: indicators,
    gatingAudit: dciGate,
    trustCeiling,
    sourceEvidenceIds: evidenceIds,
    limitations: [
      'Herfindahl DCI is strictly descriptive dependency concentration and never equals vulnerability (AHL12).',
      'Tarjan SCC cycles never auto-trigger vulnerability without qualified constraint evidence and absence of alternative support (Q02-R02, AHL13).',
      ...(dciHerfindahl === null ? ['Insufficient D1 dependency links to compute foundational DCI (null).'] : []),
    ],
    empiricalStatus: 'not_validated',
  };
}

function Q02_SUMMARY_RESIDUALS(
  mp: Q02FullDiagnosticOutput['expandedForensic']['planetaryHealthProfiles'][Q02ClassicalPlanet]
): string[] {
  const out: string[] = [];
  for (const modState of Object.values(mp.modificationStates)) {
    for (const r of modState.residualState.residualConstraints) {
      out.push(r);
    }
  }
  return Array.from(new Set(out));
}

// ============================================================================
// 4. AH-D07: Divisional Foundation (V) — 5-Subject D1/D9 Correspondence
// ============================================================================

export interface EvaluateQ03AhD07Options {
  ahD01?: Q03AscendantPositionalExtendedResult | null;
  ahD02?: Q03LagneshExtendedResult | null;
  ahD04?: Q03AlignmentExtendedResult | null;
  strictNonProvisional?: boolean;
  usagePolicyTier?: Q01UsagePolicyTier;
}

export function evaluateQ03AhD07DivisionalFoundation(
  k01ToK07Bundle: AnalyticalKernelK01ToK07Bundle,
  q02Output: Q02FullDiagnosticOutput,
  options: EvaluateQ03AhD07Options = {}
): Q03DivisionalFoundationDimension {
  ensureQ03RegistryRegistered();
  const strictNonProvisional = options.strictNonProvisional ?? false;
  const usagePolicyTier = options.usagePolicyTier ?? 'analytical';

  const ahD01 = options.ahD01 ?? evaluateQ03AhD01PositionalIntegrity(k01ToK07Bundle, options);
  const ahD02 =
    options.ahD02 ??
    evaluateQ03AhD02LagneshCondition(k01ToK07Bundle, q02Output, { ...options, ahD01 });

  const q02View = resolveQ02DownstreamConsumerView(q02Output, 'Q03');
  const repo = k01ToK07Bundle.k01Repository;
  const natalEv = repo.natalEvidence;
  const dimId = Q03_DIMENSION_TO_Q01_DIM_ID['AH-D07'];

  const d1AscSign = ahD01.astronomicalCoordinates.sign;
  const d1AscLon = ahD01.astronomicalCoordinates.exactLongitudeDeg;
  const d1AscBoundarySensitive =
    ahD01.classifications.includes('boundary_sensitive_condition') ||
    ahD01.isSignBoundarySensitive ||
    ahD01.isNakshatraBoundarySensitive ||
    ahD01.isPadaBoundarySensitive;

  const lagnesh = ahD02.lagneshPlanet;
  const lagneshD1Sign = ahD02.structuralContext.sign;
  const lagneshD1House = ahD02.structuralContext.wholeSignHouse;

  // Resolve D9 Ascendant from K01 VEDIC_VARGA_PLACEMENT or deterministic getVargaSignIndex(d1AscLon, 9)
  const d9AscEv = pickBestEvidence(
    natalEv.filter(
      (e) =>
        e.frame === 'vedic_lahiri' &&
        e.subject.id === 'Ascendant' &&
        e.observation.code === 'VEDIC_VARGA_PLACEMENT' &&
        getStrMetric(e, 'division') === 'D9'
    )
  );
  let d9AscSign = getStrMetric(d9AscEv, 'sign');
  let d9AscComputedLocally = false;
  if (!d9AscSign && d1AscLon !== null) {
    d9AscSign = SIGNS[getVargaSignIndex(d1AscLon, 9)];
    d9AscComputedLocally = true;
  }

  const d9VargottamaModEv = pickBestEvidence(
    natalEv.filter(
      (e) =>
        e.frame === 'vedic_lahiri' &&
        e.subject.id === 'Ascendant' &&
        e.observation.code === 'MODIFIER_VARGOTTAMA'
    )
  );
  const vargottamaFromEv = getBoolMetric(d9VargottamaModEv, 'active');
  const ascVargottama: boolean | null =
    vargottamaFromEv !== null
      ? vargottamaFromEv
      : d1AscSign && d9AscSign
      ? d1AscSign.toLowerCase() === d9AscSign.toLowerCase()
      : null;

  // Navamsa 3°20' boundary sensitivity check using angular uncertainty u if provided
  const uDeg = ahD01.angularUncertaintyEnvelopeDeg;
  let d9AscBoundarySensitive = d1AscBoundarySensitive;
  if (d1AscLon !== null) {
    const posInNav = ((d1AscLon % NAVAMSA_SPAN_DEG) + NAVAMSA_SPAN_DEG) % NAVAMSA_SPAN_DEG;
    const distNavCusp = Math.min(posInNav, NAVAMSA_SPAN_DEG - posInNav);
    const navMargin = uDeg !== null ? distNavCusp - uDeg : distNavCusp;
    if (navMargin <= 0.5 || ahD01.isPadaBoundarySensitive) {
      d9AscBoundarySensitive = true;
    }
  }

  const d9AscIdx = signIndexFromName(d9AscSign);
  const d9AscLord: Q02ClassicalPlanet | null =
    d9AscIdx >= 0 ? (SIGN_LORDS[d9AscIdx] as Q02ClassicalPlanet) : null;
  const d9AscLordD9Ev = d9AscLord
    ? pickBestEvidence(
        natalEv.filter(
          (e) =>
            e.frame === 'vedic_lahiri' &&
            e.subject.id === d9AscLord &&
            e.observation.code === 'VEDIC_VARGA_PLACEMENT' &&
            getStrMetric(e, 'division') === 'D9'
        )
      )
    : undefined;
  const d9AscLordProf = d9AscLord
    ? q02Output.expandedForensic.planetaryHealthProfiles[d9AscLord]
    : null;
  const d9AscLordD9Sign =
    d9AscLordProf?.phD05DivisionalCondition.d9Summary.sign ??
    getStrMetric(d9AscLordD9Ev, 'sign');

  const lagneshProf = lagnesh
    ? q02Output.expandedForensic.planetaryHealthProfiles[lagnesh]
    : null;
  const lagneshD9Sign = lagneshProf?.phD05DivisionalCondition.d9Summary.sign ?? null;
  const lagneshD9Dignity = lagneshProf?.phD05DivisionalCondition.d9Summary.dignityClass ?? null;

  const fiveSubjects: Q03FiveDivisionalSubjectsRecord = {
    d1Ascendant: {
      entityId: 'ascendant:Ascendant',
      sign: d1AscSign,
      longitudeDeg: d1AscLon,
      boundarySensitive: d1AscBoundarySensitive,
    },
    d1AscendantLord: {
      entityId: lagnesh ? `planet:${lagnesh}` : 'planet:unknown',
      planet: lagnesh,
      d1Sign: lagneshD1Sign,
      d1House: lagneshD1House,
    },
    d9Ascendant: {
      entityId: 'ascendant:D9_Ascendant',
      sign: d9AscSign,
      longitudeDeg: d1AscLon !== null ? round6((d1AscLon * 9) % 360) : null,
      vargottama: ascVargottama,
      boundarySensitive: d9AscBoundarySensitive,
    },
    d9AscendantLord: {
      entityId: d9AscLord ? `planet:${d9AscLord}` : 'planet:unknown',
      planet: d9AscLord,
      d9Sign: d9AscLordD9Sign,
    },
    d1LagneshEvaluatedInD9: {
      entityId: lagnesh ? `planet:${lagnesh}:D9` : 'planet:unknown:D9',
      planet: lagnesh,
      d9Sign: lagneshD9Sign,
      d9Dignity: lagneshD9Dignity,
    },
    samePlanetMultiRoleEvidenceDeduplicated: true,
  };

  // D9 H1 occupants
  const d9FirstHouseOccupants: PlanetaryStateSubjectName[] = [];
  if (d9AscSign) {
    const subjects = ['Sun', 'Moon', 'Mars', 'Mercury', 'Jupiter', 'Venus', 'Saturn', 'Rahu', 'Ketu'] as const;
    for (const subj of subjects) {
      const ev = pickBestEvidence(
        natalEv.filter(
          (e) =>
            e.frame === 'vedic_lahiri' &&
            e.subject.id === subj &&
            e.observation.code === 'VEDIC_VARGA_PLACEMENT' &&
            getStrMetric(e, 'division') === 'D9'
        )
      );
      const sSign = getStrMetric(ev, 'sign');
      if (sSign && sSign.toLowerCase() === d9AscSign.toLowerCase()) {
        d9FirstHouseOccupants.push(subj);
      }
    }
  }

  // Classify D1-D9 foundational correspondence across all 7 categories (never auto-cancelling D1!)
  const classifications: Q03DivisionalFoundationClassification[] = [];
  const d1HasConstraint =
    ahD02.q02ResidualConstraints.length > 0 ||
    (lagnesh !== null &&
      q02View.focusedSummary.classicalPlanets[lagnesh].materialConstraints.flags.length > 0) ||
    (lagneshD1House !== null && [6, 8, 12].includes(lagneshD1House));
  const d1HasSupport =
    ahD02.q02LagneshProfileRef.bphsThresholdMet === true ||
    (options.ahD04?.directSupportMechanisms.length ?? 0) > 0 ||
    ahD02.foundationalRoles.isInKendra === true ||
    ahD02.foundationalRoles.isInTrikona === true;

  const d9FavorableDignities = ['Exalted', 'Moolatrikona', 'Own', 'Own Sign', 'Swakshetra', 'Friend', 'Mitra'];
  const d9ConstrainedDignities = ['Debilitated', 'Neecha', 'Enemy', 'Shatru', 'Adhi Shatru', 'Bitter Enemy'];
  const d9HasSupport =
    ascVargottama === true ||
    d9FavorableDignities.includes(lagneshD9Dignity ?? '') ||
    lagneshProf?.phD05DivisionalCondition.isVargottama === true;
  const d9HasConstraint = d9ConstrainedDignities.includes(lagneshD9Dignity ?? '');

  if (!d1AscSign || !d9AscSign) {
    classifications.push('indeterminate_correspondence');
  } else {
    if (d9AscBoundarySensitive || d1AscBoundarySensitive) {
      classifications.push('boundary_sensitive_divisional_foundation');
    }
    if (d1HasSupport && !d1HasConstraint && d9HasSupport && !d9HasConstraint) {
      classifications.push('d1_and_d9_foundational_continuity');
    } else if (d1HasSupport && d9HasConstraint) {
      classifications.push('d1_support_with_d9_constraint');
    } else if (d1HasConstraint && d9HasSupport) {
      classifications.push('d1_constraint_with_d9_reinforcement');
    } else if ((d1HasConstraint && d9HasConstraint) || (d1HasSupport && d9HasSupport)) {
      classifications.push('mixed_foundational_correspondence');
    } else {
      classifications.push('mixed_foundational_correspondence');
    }

    if (lagnesh && d9AscLord && lagnesh !== d9AscLord) {
      const lagDisp = ahD02.structuralContext.dispositor;
      const d9LordDisp =
        d9AscLordProf?.phD04DependencyIntegrity.directSignDispositor.subject ?? null;
      if (lagDisp && d9LordDisp && lagDisp !== d9LordDisp) {
        classifications.push('divergent_divisional_dependencies');
      }
    }
  }

  // Additional Varga observations (D6, D12, KP Lagna Sub-Lord) kept isolated
  const additionalVargaObservations: Q03DivisionalFoundationDimension['additionalVargaObservations'] = [];
  for (const div of ['D6', 'D12']) {
    const vEv = pickBestEvidence(
      natalEv.filter(
        (e) =>
          e.frame === 'vedic_lahiri' &&
          e.subject.id === 'Ascendant' &&
          e.observation.code === 'VEDIC_VARGA_PLACEMENT' &&
          getStrMetric(e, 'division') === div
      )
    );
    const vSign =
      getStrMetric(vEv, 'sign') ??
      (d1AscLon !== null ? SIGNS[getVargaSignIndex(d1AscLon, div === 'D6' ? 6 : 12)] : null);
    if (vSign) {
      additionalVargaObservations.push({
        varga: div,
        sign: vSign,
        methodConvention: vEv ? 'k01_evidence_varga' : `jyotishMath_getVargaSignIndex_${div}`,
        keptSeparateFromGeneralNatalAhi: true,
      });
    }
  }
  if (ahD01.astronomicalCoordinates.kpSubLord) {
    additionalVargaObservations.push({
      varga: 'KP_Nakshatra_Sub',
      sign: `${ahD01.astronomicalCoordinates.nakshatra ?? ''}/${ahD01.astronomicalCoordinates.kpSubLord}`,
      methodConvention: 'kp_vimshottari_sub_lord_249',
      keptSeparateFromGeneralNatalAhi: true,
    });
  }

  const evidenceIds = Array.from(
    new Set([
      ...ahD01.sourceEvidenceIds,
      ...(d9AscEv ? [d9AscEv.evidenceId] : []),
      ...(d9VargottamaModEv ? [d9VargottamaModEv.evidenceId] : []),
      ...(d9AscLordD9Ev ? [d9AscLordD9Ev.evidenceId] : []),
      ...(lagneshProf ? lagneshProf.evidenceLineage.sourceEvidenceIds.slice(0, 6) : []),
    ])
  );

  const divGate = evaluateSimpleQ03Gate({
    k01ToK07Bundle,
    dimensionId: dimId,
    indicatorKey: 'd1_d9_five_subject_correspondence',
    entityRef: ASCENDANT_ENTITY_REF,
    evidenceIds,
    rawNumericPresent: Boolean(d1AscSign && d9AscSign),
    strictNonProvisional,
    usagePolicyTier,
    independenceGroupKey: 'IG_DIVISIONAL_ROLE_OVERLAP',
  });

  // Ordinal mapping for QIR numeric/categorical tracking (never treated as auto-cancellation)
  const primaryCls = classifications[0] ?? 'indeterminate_correspondence';
  const qirDiv = buildQuantitativeIndicatorRecord({
    indexId: Q03_AHI_IMD_ID,
    dimensionId: dimId,
    spec: makeCatalogFallbackSpec('d1_d9_five_subject_correspondence', 'integrity'),
    entityRef: ASCENDANT_ENTITY_REF,
    gatingAudit: divGate,
    rawValue: primaryCls,
    normalizationContext: {
      ordinalRank:
        primaryCls === 'd1_and_d9_foundational_continuity'
          ? 4
          : primaryCls === 'd1_constraint_with_d9_reinforcement' ||
            primaryCls === 'd1_support_with_d9_constraint'
          ? 3
          : primaryCls === 'mixed_foundational_correspondence'
          ? 2
          : 1,
      totalLevels: 4,
      provenanceNote:
        'Preserves all 5 distinct D1/D9 foundational subjects under IG_DIVISIONAL_ROLE_OVERLAP; D9 support or Vargottama never auto-cancels D1 constraints (AHL11).',
    },
  });

  const indicators = [qirDiv];
  const trustCeiling = worstTrustLevel(ahD01.trustCeiling, ahD02.trustCeiling);

  const q01DimensionRecord = aggregateQ01Dimension({
    indexId: Q03_AHI_IMD_ID,
    dimensionId: dimId,
    entityId: 'Ascendant',
    property: 'integrity',
    dimensionType: 'non_aggregatable',
    aggregationMethodId: 'A08',
    indicators,
  });

  return {
    dimensionId: 'AH-D07',
    vectorSymbol: 'V',
    q01DimensionId: dimId,
    fiveSubjects,
    d9FirstHouseOccupants,
    d1D9CorrespondenceClassifications: Array.from(new Set(classifications)),
    additionalVargaObservations,
    nonAutoCancellationGuards: {
      d9FavourableDoesNotCancelD1Constraint: true,
      vargottamaNotAutoFavourableHealth: true,
      unapprovedVargaWeightsBlocked: true,
    },
    q01DimensionRecord,
    q01IndicatorRecords: indicators,
    gatingAudit: divGate,
    trustCeiling,
    sourceEvidenceIds: evidenceIds,
    limitations: [
      'D9 reinforcement or Vargottama status never automatically cancels D1 constraints (AHL11).',
      'Same-planet multi-role evidence (D1 Lagnesh vs D9 Lagnesh vs D1 Lagnesh in D9) deduplicated under IG_DIVISIONAL_ROLE_OVERLAP.',
      ...(d9AscComputedLocally
        ? ['D9 Ascendant derived deterministically from exact D1 Ascendant longitude via getVargaSignIndex(lon, 9).']
        : []),
      ...(d9AscSign === null ? ['D9 Ascendant unavailable; D1-D9 correspondence indeterminate.'] : []),
    ],
    empiricalStatus: 'not_validated',
  };
}
