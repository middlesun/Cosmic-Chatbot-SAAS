/**
 * CosmicCouncil Proprietary Analytical Intelligence Kernel — Q03 Phase 2 (Module 2)
 * Foundational Networks (AH-D05), Chandra/Surya Frames, Dependency Cores (AH-D06 / Q02-R02)
 * & Five-Subject Divisional Foundation (AH-D07)
 *
 * Pure TypeScript / Web-standard implementation (zero Node built-ins; Cloudflare Workers safe).
 * Zero LLM calls, zero live API calls, zero DB writes, zero mutation of K01–K07 / Q01 / Q02.
 */

import {
  getDignity,
  getVargaSignIndex,
  normalizeDeg,
  SIGNS,
} from '../jyotishMath';
import type { AnalyticalKernelK01ToK07Bundle } from './k05k07Pipeline';
import type { HouseStructuralRecord } from './k06Types';
import { buildQ01DeterministicRecordId } from './q01Registry';
import {
  evaluateQ01EligibilityGates,
  evaluateQ01EvidenceIndependence,
} from './q01EligibilityAndIndependence';
import { buildQuantitativeIndicatorRecord } from './q01Normalization';
import { aggregateQ01Dimension } from './q01WeightingAndAggregation';
import type {
  Q01EligibilityCandidate,
  Q01GatingAuditRecord,
  Q01IndependenceAuditRecord,
  Q01UsagePolicyTier,
  QuantitativeIndicatorRecord,
} from './q01Types';
import type { Q02FullDiagnosticOutput } from './q02Pipeline';
import type { Q02ClassicalPlanet } from './q02Types';
import {
  resolveSignIndex,
  resolveSignLord,
  type Q03BoundaryAndLagneshResult,
} from './q03BoundaryAndLagnesh';
import {
  ensureQ03RegistryRegistered,
  getQ03IndicatorCatalogEntry,
  Q03_AHI_IMD,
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
  type Q03IndicatorCatalogEntry,
  type Q03KendraTrikonaNodeRecord,
  type Q03ReferenceFrameworkComparisonRecord,
  type Q03SolarReferenceFoundationRecord,
} from './q03Types';
import type {
  CanonicalEvidenceObject,
  EvidenceEntityRef,
  PlanetaryStateSubjectName,
  PropagatedTrustLevel,
} from './types';

// ============================================================================
// 1. Public Interfaces & Helpers
// ============================================================================

export interface Q03NetworkAndFramesResult {
  foundationalNetwork: Q03FoundationalNetworkDimension;
  moonReferenceFoundation: Q03ChandraReferenceFoundationRecord;
  sunReferenceFoundation: Q03SolarReferenceFoundationRecord;
  referenceFrameworkComparison: Q03ReferenceFrameworkComparisonRecord;
  dependencyArchitecture: Q03FoundationalDependencyIntegrityDimension;
  divisionalFoundation: Q03DivisionalFoundationDimension;
  gatingAudits: Q01GatingAuditRecord[];
  independenceAudits: Q01IndependenceAuditRecord[];
  sourceEvidenceIds: string[];
}

const ASCENDANT_ENTITY_REF: EvidenceEntityRef = Object.freeze({
  type: 'ascendant',
  id: 'Ascendant',
  name: 'Ascendant (Lagna)',
});

function round6(val: number): number {
  const r = Math.round(val * 1_000_000) / 1_000_000;
  return Object.is(r, -0) ? 0 : r;
}

function getNum(ev: CanonicalEvidenceObject | undefined, metric: string): number | null {
  if (!ev) return null;
  const hit = ev.measurements.find((m) => m.metric === metric);
  return hit && typeof hit.value === 'number' && Number.isFinite(hit.value) ? hit.value : null;
}

function getStr(ev: CanonicalEvidenceObject | undefined, metric: string): string | null {
  if (!ev) return null;
  const hit = ev.measurements.find((m) => m.metric === metric);
  if (!hit || typeof hit.value !== 'string') return null;
  const t = hit.value.trim();
  return t.length > 0 ? t : null;
}

function isClassicalPlanet(name: string | null | undefined): name is Q02ClassicalPlanet {
  return (
    name === 'Sun' ||
    name === 'Moon' ||
    name === 'Mars' ||
    name === 'Mercury' ||
    name === 'Jupiter' ||
    name === 'Venus' ||
    name === 'Saturn'
  );
}

function worstTrust(a: PropagatedTrustLevel, b: PropagatedTrustLevel): PropagatedTrustLevel {
  if (a === 'blocked' || b === 'blocked') return 'blocked';
  if (a === 'provisional' || b === 'provisional') return 'provisional';
  return 'usable';
}

function trustFromMaybeUnavailable(
  val: PropagatedTrustLevel | 'unavailable'
): PropagatedTrustLevel {
  return val === 'unavailable' ? 'provisional' : val;
}

function extractSubjectName(entityId: string): PlanetaryStateSubjectName | null {
  const bare = entityId.replace(/^planet:/, '').replace(/^node:/, '');
  const valid: PlanetaryStateSubjectName[] = [
    'Sun',
    'Moon',
    'Mars',
    'Mercury',
    'Jupiter',
    'Venus',
    'Saturn',
    'Rahu',
    'Ketu',
  ];
  return (valid as string[]).includes(bare) ? (bare as PlanetaryStateSubjectName) : null;
}

function catalogToQ01Spec(
  entry: Q03IndicatorCatalogEntry
): Parameters<typeof buildQuantitativeIndicatorRecord>[0]['spec'] {
  return {
    indicatorKey: entry.indicatorKey,
    property: entry.property,
    scale: entry.scale,
    normalizationMethodId: entry.normalizationMethodId,
  };
}

function buildQ03GateCandidate(params: {
  catalogEntry: Q03IndicatorCatalogEntry;
  entityRef: EvidenceEntityRef;
  evidenceIds: string[];
  rawNumericPresent: boolean;
  strictNonProvisional: boolean;
  usagePolicyTier: Q01UsagePolicyTier;
}): Q01EligibilityCandidate {
  const {
    catalogEntry,
    entityRef,
    evidenceIds,
    rawNumericPresent,
    strictNonProvisional,
    usagePolicyTier,
  } = params;
  return {
    indexId: Q03_AHI_IMD_ID,
    dimensionId: catalogEntry.q01DimensionId,
    indicatorKey: catalogEntry.indicatorKey,
    entityRef,
    subjectName: entityRef.id as Q01EligibilityCandidate['subjectName'],
    targetProperty: catalogEntry.property,
    dimensionProperty: catalogEntry.property,
    dimensionType: 'non_aggregatable',
    scale: catalogEntry.scale,
    expectedFrame: catalogEntry.requiredFrame,
    expectedTemporalScope: catalogEntry.temporalScope,
    allowProvisionalEvidence: !strictNonProvisional,
    strictNonProvisional,
    usagePolicyTier,
    modelClass: Q03_AHI_IMD.modelClass,
    normalizationMethodId: catalogEntry.normalizationMethodId,
    aggregationMethodId: 'A08',
    evidenceIds,
    rawNumericPresent,
    domainKind: catalogEntry.domainKind,
  };
}

// ============================================================================
// 2. Main Engine Entrypoint: AH-D05, Chandra/Surya Frames, AH-D06, AH-D07
// ============================================================================

export function evaluateQ03NetworkAndFrames(params: {
  bundle: AnalyticalKernelK01ToK07Bundle;
  q02Result: Q02FullDiagnosticOutput;
  boundaryAndLagnesh: Q03BoundaryAndLagneshResult;
}): Q03NetworkAndFramesResult {
  ensureQ03RegistryRegistered();

  const { bundle, q02Result, boundaryAndLagnesh } = params;
  const { strictNonProvisional, usagePolicyTier } = boundaryAndLagnesh;
  const { k01Repository, k02State, k03Authority, k04Relational, k05Interaction, k06Structural } =
    bundle;

  const natalEv = k01Repository.natalEvidence;
  const vedicEv = natalEv.filter((e) => e.frame === 'vedic_lahiri');
  const gatingAudits: Q01GatingAuditRecord[] = [];
  const independenceAudits: Q01IndependenceAuditRecord[] = [];
  const allSourceEvidenceIds = new Set<string>();
  const addEv = (ids: readonly string[]) => {
    for (const id of ids) {
      if (id) allSourceEvidenceIds.add(id);
    }
  };

  // Helper to read K06 House Structural Record
  const houseRecords = k06Structural.natalStructuralSignature.houseArchitecture.houseRecords;
  const houseRecordByNumber = new Map<number, HouseStructuralRecord>();
  for (const hr of houseRecords) {
    houseRecordByNumber.set(hr.houseNumber, hr);
  }

  // Helper to read Bhavabala virupas per house H1..H12
  const bhavabalaByHouse = new Map<number, number>();
  for (const ev of vedicEv) {
    if (
      (ev.observation.code === 'CANONICAL_BHAVABALA_STRENGTH' ||
        ev.observation.code === 'BHAVABALA_HOUSE_STRENGTH') &&
      ev.subject.type === 'house'
    ) {
      const hm = ev.subject.id.match(/^H(\d+)$/);
      const hNum = hm ? Number(hm[1]) : null;
      const val = getNum(ev, 'total_virupas') ?? getNum(ev, 'bhavabala_virupas');
      if (hNum && val !== null && (!bhavabalaByHouse.has(hNum) || ev.observation.code === 'CANONICAL_BHAVABALA_STRENGTH')) {
        bhavabalaByHouse.set(hNum, round6(val));
      }
    }
  }

  // ==========================================================================
  // AH-D05: Foundational Network Condition (Kendra [1,4,7,10] + Trikona [1,5,9])
  // ==========================================================================

  const ascSign = boundaryAndLagnesh.ascendantPositionalCondition.exactPosition.sign;
  const ascSignIdx = resolveSignIndex(ascSign);
  const lagneshPlanet = boundaryAndLagnesh.lagneshCondition.lagneshPlanet;
  const p09BySubject = k03Authority.p09FunctionalOrientationBySubject;

  const buildKendraTrikonaNode = (
    houseNumber: 1 | 4 | 5 | 7 | 9 | 10
  ): Q03KendraTrikonaNodeRecord => {
    const hRec = houseRecordByNumber.get(houseNumber) ?? null;
    const signName =
      hRec?.signName ??
      (ascSignIdx >= 0 ? SIGNS[(ascSignIdx + houseNumber - 1) % 12] : null);
    const lord =
      (hRec?.bhaveshaSubject && isClassicalPlanet(hRec.bhaveshaSubject)
        ? hRec.bhaveshaSubject
        : null) ?? resolveSignLord(signName);
    const classification: Q03KendraTrikonaNodeRecord['classification'] =
      houseNumber === 1
        ? 'kendra_and_trikona'
        : houseNumber === 4 || houseNumber === 7 || houseNumber === 10
        ? 'kendra'
        : 'trikona';

    const occupants: PlanetaryStateSubjectName[] = (hRec?.occupants ?? [])
      .map((id) => extractSubjectName(id))
      .filter((s): s is PlanetaryStateSubjectName => s !== null);

    const lordHealthCompact = lord
      ? q02Result.normalizedCanonical.classicalPlanetsCompact[lord]
      : null;

    const relationshipsToAscAndLagnesh: string[] = [];
    if (houseNumber === 1) {
      relationshipsToAscAndLagnesh.push('primary_ascendant_house_H1_deduplicated_across_kendra_trikona');
    }
    if (lord && lagneshPlanet && lord === lagneshPlanet) {
      relationshipsToAscAndLagnesh.push(`shared_lordship_with_lagnesh_${lord}`);
    }
    if (lord && ascSignIdx >= 0 && lord !== lagneshPlanet) {
      const relEdges = k04Relational.nig.edges.filter(
        (e) =>
          (e.sourceEntityId === `planet:${lord}` &&
            (e.targetEntityId === 'house:vedic_lahiri:H1' ||
              e.targetEntityId === `planet:${lagneshPlanet}`)) ||
          (e.targetEntityId === `planet:${lord}` &&
            e.sourceEntityId === `planet:${lagneshPlanet}`)
      );
      for (const e of relEdges.slice(0, 4)) {
        relationshipsToAscAndLagnesh.push(`${e.relationshipType}:${e.sourceEntityId}->${e.targetEntityId}`);
      }
    }

    const dependencyRefs = (lord ? k04Relational.dispositorAnalysis.chains[`planet:${lord}`]?.dispositorEntityId : null)
      ? [`dispositor:${k04Relational.dispositorAnalysis.chains[`planet:${lord}`]?.dispositorEntityId}`]
      : [];

    const supportingMechanisms: string[] = [...(hRec?.supportingPathways ?? [])];
    const constrainingMechanisms: string[] = [...(hRec?.constrainingPathways ?? [])];
    if (lord && lordHealthCompact) {
      const lordState = q02Result.expandedForensic.planetaryHealthProfiles[lord];
      if (lordState.phD01IntrinsicCapacity.bphsThresholdMet === true) {
        supportingMechanisms.push(`${lord}_meets_bphs_shadbala_threshold`);
      } else if (lordState.phD01IntrinsicCapacity.bphsThresholdMet === false) {
        constrainingMechanisms.push(`${lord}_below_bphs_shadbala_threshold`);
      }
    }

    const modRefs = lord
      ? k05Interaction.pml.byEntityId[`planet:${lord}`]?.entries.map((m) => m.entryId) ?? []
      : [];

    const bhavVirupas = bhavabalaByHouse.get(houseNumber) ?? null;

    return {
      houseNumber,
      classification,
      k06HouseRecordRef: hRec ? `k06:H${houseNumber}:${hRec.houseEntityId}` : null,
      lord,
      bhavabalaTotalVirupas: bhavVirupas,
      occupants,
      q02LordHealthProfileRef: lord
        ? `q02:PHI:${lord}:ceiling=${lordHealthCompact?.strictDependabilityCeiling ?? 'unavailable'}`
        : null,
      relationshipsToAscAndLagnesh,
      dependencyRefs,
      supportingMechanisms,
      constrainingMechanisms,
      modificationRefs: modRefs,
      dependabilityCeiling: lordHealthCompact?.strictDependabilityCeiling ?? 'unavailable',
    };
  };

  const node1 = buildKendraTrikonaNode(1);
  const kendraHouses: Q03KendraTrikonaNodeRecord[] = [
    node1,
    buildKendraTrikonaNode(4),
    buildKendraTrikonaNode(7),
    buildKendraTrikonaNode(10),
  ];
  const trikonaHouses: Q03KendraTrikonaNodeRecord[] = [
    node1, // Same exact object reference/identity deduplicated under IG_KENDRA_TRIKONA_H1_OVERLAP
    buildKendraTrikonaNode(5),
    buildKendraTrikonaNode(9),
  ];

  // Unique foundational nodes across {1,4,5,7,9,10} (H1 counted ONCE!)
  const uniqueNodesByHouse = new Map<number, Q03KendraTrikonaNodeRecord>();
  for (const n of [...kendraHouses, ...trikonaHouses]) {
    if (!uniqueNodesByHouse.has(n.houseNumber)) {
      uniqueNodesByHouse.set(n.houseNumber, n);
    }
  }
  const uniqueFoundationalNodes = Array.from(uniqueNodesByHouse.values());

  // Shared house governance deduplication (including Yogakaraka owning Kendra + Trikona)
  const housesByLord = new Map<Q02ClassicalPlanet, number[]>();
  for (const n of uniqueFoundationalNodes) {
    if (n.lord) {
      const list = housesByLord.get(n.lord) ?? [];
      if (!list.includes(n.houseNumber)) list.push(n.houseNumber);
      housesByLord.set(n.lord, list);
    }
  }
  // Also incorporate full 12-house governance from K03 P09 for shared governance transparency
  for (const [lord, ktHouses] of housesByLord.entries()) {
    const p09 = p09BySubject[lord];
    if (p09) {
      for (const h of p09.governedHouses) {
        if ([1, 4, 5, 7, 9, 10].includes(h) && !ktHouses.includes(h)) {
          ktHouses.push(h);
        }
      }
      ktHouses.sort((a, b) => a - b);
    }
  }

  const sharedHouseGovernance: Array<{ planet: Q02ClassicalPlanet; houses: number[] }> = [];
  for (const [planet, houses] of housesByLord.entries()) {
    if (houses.length > 1) {
      sharedHouseGovernance.push({ planet, houses: [...houses].sort((a, b) => a - b) });
    }
  }
  sharedHouseGovernance.sort((a, b) => a.planet.localeCompare(b.planet));

  const kendraTrikonaLordIds = Array.from(housesByLord.keys()).map((p) => `planet:${p}`);
  const ktExchanges = k04Relational.nig.edges
    .filter(
      (e) =>
        e.relationshipType === 'parivartana_exchange' &&
        (kendraTrikonaLordIds.includes(e.sourceEntityId) ||
          kendraTrikonaLordIds.includes(e.targetEntityId))
    )
    .map((e) => `${e.sourceEntityId}<->${e.targetEntityId}`);

  const ktAspects = k04Relational.nig.edges
    .filter(
      (e) =>
        (e.relationshipType === 'parashari_graha_drishti' ||
          e.relationshipType === 'parashari_house_drishti') &&
        kendraTrikonaLordIds.includes(e.sourceEntityId) &&
        (kendraTrikonaLordIds.includes(e.targetEntityId) ||
          /^house:vedic_lahiri:H(1|4|5|7|9|10)$/.test(e.targetEntityId))
    )
    .map((e) => `${e.sourceEntityId}->${e.targetEntityId}(${e.relationshipType})`)
    .slice(0, 16);

  const foundationalConfigRefs = k06Structural.natalStructuralSignature.configurationArchitecture.qualifiedConfigurations
    .filter((cfg) => cfg.participants.some((p) => kendraTrikonaLordIds.includes(p)))
    .map((cfg) => `${cfg.name}[${cfg.qualificationStatus}]`);

  const dispositorTargetsByLord = new Map<string, string[]>();
  for (const lord of housesByLord.keys()) {
    const ch = k04Relational.dispositorAnalysis.chains[`planet:${lord}`];
    if (ch?.dispositorEntityId) {
      const list = dispositorTargetsByLord.get(ch.dispositorEntityId) ?? [];
      list.push(lord);
      dispositorTargetsByLord.set(ch.dispositorEntityId, list);
    }
  }
  const sharedDispositors: string[] = [];
  const commonDependencyExposures: string[] = [];
  for (const [disp, dependents] of dispositorTargetsByLord.entries()) {
    if (dependents.length >= 2) {
      sharedDispositors.push(`${disp}:[${dependents.join(',')}]`);
      commonDependencyExposures.push(`shared_dispositor_${disp}_for_[${dependents.join(',')}]`);
    }
  }

  const individuallySupportedEntities: string[] = [];
  const constrainedPathways: string[] = [];
  const competingInfluences: string[] = [];
  for (const n of uniqueFoundationalNodes) {
    if (n.supportingMechanisms.length > 0) {
      individuallySupportedEntities.push(`H${n.houseNumber}(lord:${n.lord ?? 'unknown'})`);
    }
    if (n.constrainingMechanisms.length > 0) {
      constrainedPathways.push(`H${n.houseNumber}:${n.constrainingMechanisms.slice(0, 2).join(';')}`);
    }
    if (n.supportingMechanisms.length > 0 && n.constrainingMechanisms.length > 0) {
      competingInfluences.push(`H${n.houseNumber}_coexisting_support_and_constraint`);
    }
  }

  const independentSupportMechanisms = Array.from(
    new Set(
      uniqueFoundationalNodes
        .filter((n) => n.supportingMechanisms.length > 0)
        .map((n) => `H${n.houseNumber}:${n.lord ?? 'unknown'}`)
    )
  );
  const supportedUniqueCount = uniqueFoundationalNodes.filter(
    (n) => n.supportingMechanisms.length > 0
  ).length;
  const supportedFoundationalHouseRatio = round6(
    uniqueFoundationalNodes.length > 0 ? supportedUniqueCount / uniqueFoundationalNodes.length : 0
  );

  // Also capture AH-D05 Q01 records
  const ktEvIds = Array.from(
    new Set(
      vedicEv
        .filter(
          (e) =>
            e.observation.code === 'VEDIC_D1_SIGN_HOUSE_PLACEMENT' &&
            (e.subject.type === 'planet' || e.subject.type === 'ascendant')
        )
        .map((e) => e.evidenceId)
    )
  );
  addEv(ktEvIds);

  const ahD05IndAudit = evaluateQ01EvidenceIndependence({
    k01Repo: k01Repository,
    evidenceIds: ktEvIds,
    entityId: 'ascendant:Ascendant',
    indexId: Q03_AHI_IMD_ID,
    dimensionId: Q03_DIMENSION_TO_Q01_DIM_ID['AH-D05'],
  });
  independenceAudits.push(ahD05IndAudit);

  const ktIntegrityCat = getQ03IndicatorCatalogEntry('kendra_trikona_network_integrity')!;
  const ktGate = evaluateQ01EligibilityGates({
    k01Repo: k01Repository,
    k03Authority,
    k05Interaction,
    candidate: buildQ03GateCandidate({
      catalogEntry: ktIntegrityCat,
      entityRef: ASCENDANT_ENTITY_REF,
      evidenceIds: ktEvIds,
      rawNumericPresent: uniqueFoundationalNodes.length > 0 && ktEvIds.length > 0,
      strictNonProvisional,
      usagePolicyTier,
    }),
    throwOnUnregistered: false,
    throwOnInvariantViolation: false,
  }).audit;
  gatingAudits.push(ktGate);

  const ktQir = buildQuantitativeIndicatorRecord({
    indexId: Q03_AHI_IMD_ID,
    dimensionId: Q03_DIMENSION_TO_Q01_DIM_ID['AH-D05'],
    spec: catalogToQ01Spec(ktIntegrityCat),
    entityRef: ASCENDANT_ENTITY_REF,
    gatingAudit: ktGate,
    independenceAuditId: ahD05IndAudit.auditId,
    rawValue: ktEvIds.length > 0 ? supportedFoundationalHouseRatio : null,
    normalizationContext: {
      saturationModelId: 'hyperbolic_saturation',
      saturationRateK: 1.0,
      asymptoteL: 1,
      provenanceNote: 'AH-D05 Kendra/Trikona supported foundational house ratio (H1 deduplicated).',
    },
    limitations: [
      'House 1 deduplicated across Kendra [1,4,7,10] and Trikona [1,5,9]; Yogakaraka multi-lordship preserved.',
    ],
  });

  const ahD05DimRec = aggregateQ01Dimension({
    indexId: Q03_AHI_IMD_ID,
    dimensionId: Q03_DIMENSION_TO_Q01_DIM_ID['AH-D05'],
    entityId: 'ascendant:Ascendant',
    property: 'integrity',
    dimensionType: 'non_aggregatable',
    aggregationMethodId: 'A08',
    indicators: [ktQir],
  });

  const foundationalNetwork: Q03FoundationalNetworkDimension = {
    dimensionId: 'AH-D05',
    vectorSymbol: 'N',
    q01DimensionId: Q03_DIMENSION_TO_Q01_DIM_ID['AH-D05'],
    kendraHouses,
    trikonaHouses,
    house1DeduplicationRuleApplied: true,
    sharedGovernanceDeduplicated: true,
    kendraTrikonaInterconnections: {
      sharedHouseGovernance,
      exchanges: ktExchanges,
      aspectRelationships: ktAspects,
      foundationalConfigurationRefs: foundationalConfigRefs,
      sharedDispositors,
      independentSupportMechanisms,
      commonDependencyExposures,
    },
    networkProfileSummary: {
      individuallySupportedEntities,
      independentlySupportedStructures: independentSupportMechanisms,
      sharedDependencyStructures: commonDependencyExposures,
      constrainedPathways,
      competingInfluences,
      alternativeSupportPathways: ktExchanges,
      unresolvedConditions: uniqueFoundationalNodes
        .filter((n) => !n.lord || n.dependabilityCeiling === 'unavailable')
        .map((n) => `H${n.houseNumber}_incomplete_lord_evidence`),
    },
    naiveAveragingBlocked: true,
    q01DimensionRecord: ahD05DimRec,
    q01IndicatorRecords: [ktQir],
    gatingAudit: ktGate,
    trustCeiling: ahD05DimRec.trustCeiling,
    sourceEvidenceIds: ktEvIds,
    limitations: [
      'Kendra & Trikona network deduplicates House 1 and shared multi-house lords under IG_KENDRA_TRIKONA_H1_OVERLAP; naive arithmetic averaging blocked.',
    ],
    empiricalStatus: 'not_validated',
  };

  // ==========================================================================
  // Separate Chandra Lagna (Moon) & Surya Lagna (Sun) Reference Projections (AHL10)
  // ==========================================================================

  const moonD1State = k02State.planets.find((p) => p.subject === 'Moon');
  const sunD1State = k02State.planets.find((p) => p.subject === 'Sun');
  const moonSign = moonD1State?.positional.rashi ?? null;
  const sunSign = sunD1State?.positional.rashi ?? null;
  const moonSignIdx = resolveSignIndex(moonSign);
  const sunSignIdx = resolveSignIndex(sunSign);
  const moonSignLord = resolveSignLord(moonSign);
  const sunSignLord = resolveSignLord(sunSign);

  const moonEvIds = Array.from(
    new Set(
      vedicEv
        .filter((e) => e.subject.id === 'Moon')
        .map((e) => e.evidenceId)
    )
  );
  const sunEvIds = Array.from(
    new Set(
      vedicEv
        .filter((e) => e.subject.id === 'Sun')
        .map((e) => e.evidenceId)
    )
  );
  addEv(moonEvIds);
  addEv(sunEvIds);

  const moonQ02 = q02Result.normalizedCanonical.classicalPlanetsCompact.Moon;
  const sunQ02 = q02Result.normalizedCanonical.classicalPlanetsCompact.Sun;

  const moonKendraTrikonaFromMoon =
    moonSignIdx >= 0 && ascSignIdx >= 0
      ? [1, 4, 5, 7, 9, 10].map((offset) => ((moonSignIdx - ascSignIdx + offset - 1 + 12) % 12) + 1)
      : [];
  const sunKendraTrikonaFromSun =
    sunSignIdx >= 0 && ascSignIdx >= 0
      ? [1, 4, 5, 7, 9, 10].map((offset) => ((sunSignIdx - ascSignIdx + offset - 1 + 12) % 12) + 1)
      : [];

  const moonSupporting: string[] = [];
  const moonConstraining: string[] = [];
  if (moonQ02) {
    if (moonQ02.bphsThresholdMet === true) moonSupporting.push('moon_meets_bphs_shadbala_threshold');
    if (moonQ02.bphsThresholdMet === false) moonConstraining.push('moon_below_bphs_shadbala_threshold');
    if (moonD1State?.positional.dignityClass && /exalt|own|moolatrikona/i.test(moonD1State.positional.dignityClass)) {
      moonSupporting.push(`moon_dignity_${moonD1State.positional.dignityClass}`);
    }
    if (moonD1State?.positional.dignityClass && /debilitat|enemy/i.test(moonD1State.positional.dignityClass)) {
      moonConstraining.push(`moon_dignity_${moonD1State.positional.dignityClass}`);
    }
  }
  const moonMod = k05Interaction.pml.byEntityId['planet:Moon'];
  if (moonMod && moonMod.residualConstraints.length > 0) {
    moonConstraining.push(...moonMod.residualConstraints.map((r) => `moon_residual:${r}`));
  }

  const sunSupporting: string[] = [];
  const sunConstraining: string[] = [];
  if (sunQ02) {
    if (sunQ02.bphsThresholdMet === true) sunSupporting.push('sun_meets_bphs_shadbala_threshold');
    if (sunQ02.bphsThresholdMet === false) sunConstraining.push('sun_below_bphs_shadbala_threshold');
    if (sunD1State?.positional.dignityClass && /exalt|own|moolatrikona/i.test(sunD1State.positional.dignityClass)) {
      sunSupporting.push(`sun_dignity_${sunD1State.positional.dignityClass}`);
    }
    if (sunD1State?.positional.dignityClass && /debilitat|enemy/i.test(sunD1State.positional.dignityClass)) {
      sunConstraining.push(`sun_dignity_${sunD1State.positional.dignityClass}`);
    }
  }
  const sunMod = k05Interaction.pml.byEntityId['planet:Sun'];
  if (sunMod && sunMod.residualConstraints.length > 0) {
    sunConstraining.push(...sunMod.residualConstraints.map((r) => `sun_residual:${r}`));
  }

  const moonD9Sign = moonD1State?.divisional.vargas.D9?.sign ?? null;
  const moonReferenceFoundation: Q03ChandraReferenceFoundationRecord = {
    referenceFrame: 'chandra_lagna',
    moonSign,
    moonSignLord,
    moonConditionRef: moonQ02
      ? `q02:PHI:Moon:ceiling=${moonQ02.strictDependabilityCeiling}`
      : null,
    moonKendraTrikonaHousesFromMoon: moonKendraTrikonaFromMoon,
    applicableDependencies: moonSignLord
      ? [`moon_sign_dispositor:${moonSignLord}`]
      : [],
    divisionalNotes: moonD9Sign ? [`moon_d9_sign:${moonD9Sign}`] : ['moon_d9_sign:unavailable'],
    supportingInfluences: moonSupporting,
    constrainingInfluences: moonConstraining,
    mergedIntoPrimaryAscendantFrame: false,
    entersPrimaryAhiComposite: false,
    sourceEvidenceIds: moonEvIds,
  };

  const sunReferenceFoundation: Q03SolarReferenceFoundationRecord = {
    referenceFrame: 'surya_lagna',
    sunSign,
    sunSignLord,
    solarConditionRef: sunQ02
      ? `q02:PHI:Sun:ceiling=${sunQ02.strictDependabilityCeiling}`
      : null,
    solarKendraTrikonaHousesFromSun: sunKendraTrikonaFromSun,
    applicableDependencies: sunSignLord
      ? [`sun_sign_dispositor:${sunSignLord}`]
      : [],
    supportingInfluences: sunSupporting,
    constrainingInfluences: sunConstraining,
    onlySupportedRegisteredConventions: true,
    mergedIntoPrimaryAscendantFrame: false,
    entersPrimaryAhiComposite: false,
    sourceEvidenceIds: sunEvIds,
  };

  // Evaluate separate isolated reference descriptor under IG_CHANDRA_SURYA_FRAME_ISOLATION
  const csRefCat = getQ03IndicatorCatalogEntry('chandra_surya_reference_frame_projection')!;
  const csEvIds = Array.from(new Set([...moonEvIds, ...sunEvIds]));
  const csGate = evaluateQ01EligibilityGates({
    k01Repo: k01Repository,
    k03Authority,
    k05Interaction,
    candidate: buildQ03GateCandidate({
      catalogEntry: csRefCat,
      entityRef: ASCENDANT_ENTITY_REF,
      evidenceIds: csEvIds,
      rawNumericPresent: Boolean(moonSign || sunSign),
      strictNonProvisional,
      usagePolicyTier,
    }),
    throwOnUnregistered: false,
    throwOnInvariantViolation: false,
  }).audit;
  gatingAudits.push(csGate);

  const distinctFindings: string[] = [];
  const crossRefReinforcements: string[] = [];
  const crossRefContrasts: string[] = [];
  if (ascSign && moonSign) {
    if (ascSign === moonSign) {
      crossRefReinforcements.push(`ascendant_and_chandra_lagna_share_sign_${ascSign}`);
    } else {
      distinctFindings.push(`chandra_lagna_${moonSign}_differs_from_ascendant_${ascSign}`);
    }
  }
  if (ascSign && sunSign) {
    if (ascSign === sunSign) {
      crossRefReinforcements.push(`ascendant_and_surya_lagna_share_sign_${ascSign}`);
    } else {
      distinctFindings.push(`surya_lagna_${sunSign}_differs_from_ascendant_${ascSign}`);
    }
  }
  if (
    lagneshPlanet &&
    q02Result.normalizedCanonical.classicalPlanetsCompact[lagneshPlanet]?.bphsThresholdMet === true &&
    moonQ02?.bphsThresholdMet === false
  ) {
    crossRefContrasts.push('lagnesh_shadbala_met_while_chandra_reference_below_threshold');
  }
  if (
    lagneshPlanet &&
    q02Result.normalizedCanonical.classicalPlanetsCompact[lagneshPlanet]?.bphsThresholdMet === false &&
    moonQ02?.bphsThresholdMet === true
  ) {
    crossRefContrasts.push('lagnesh_below_threshold_while_chandra_reference_supported');
  }

  const sharedRefMechanisms: string[] = [];
  if (lagneshPlanet && moonSignLord && lagneshPlanet === moonSignLord) {
    sharedRefMechanisms.push(`shared_ascendant_and_moon_lord_${lagneshPlanet}`);
  }
  if (lagneshPlanet && sunSignLord && lagneshPlanet === sunSignLord) {
    sharedRefMechanisms.push(`shared_ascendant_and_sun_lord_${lagneshPlanet}`);
  }
  if (moonSignLord && sunSignLord && moonSignLord === sunSignLord) {
    sharedRefMechanisms.push(`shared_moon_and_sun_lord_${moonSignLord}`);
  }

  const csMethodLimitations: string[] = [
    'Chandra and Surya reference views use Moon/Sun D1 sign anchor only; no Sudarshana or three-chart additive summation.',
  ];
  if (!moonSign) csMethodLimitations.push('Moon D1 sign unavailable; Chandra Lagna projection incomplete.');
  if (!sunSign) csMethodLimitations.push('Sun D1 sign unavailable; Surya Lagna projection incomplete.');

  const referenceFrameworkComparison: Q03ReferenceFrameworkComparisonRecord = {
    sharedMechanisms: sharedRefMechanisms,
    distinctFindings,
    crossReferenceReinforcements: crossRefReinforcements,
    crossReferenceContrasts: crossRefContrasts,
    methodologicalLimitations: csMethodLimitations,
    evidenceOverlapGroups: ['IG_CHANDRA_SURYA_FRAME_ISOLATION'],
    notCountedAsThreeIndependentVotes: true,
    excludedFromPrimaryAhiComposite: true,
  };

  // ==========================================================================
  // AH-D06: Foundational Dependency Architecture, Collective Cores (Q02-R02) & DCI
  // ==========================================================================

  const dispAnalysis = k04Relational.dispositorAnalysis;
  const lagneshEntityId = lagneshPlanet ? `planet:${lagneshPlanet}` : null;
  const lagneshChain = lagneshEntityId ? dispAnalysis.chains[lagneshEntityId] : undefined;
  const lagneshDispositorId = lagneshChain?.dispositorEntityId ?? null;
  const lagneshDispositorChain = lagneshDispositorId
    ? dispAnalysis.chains[lagneshDispositorId]
    : undefined;

  const lagneshDependencyRef = lagneshEntityId
    ? `ascendant->${lagneshEntityId}(${lagneshChain?.terminalKind ?? 'direct'})`
    : null;
  const lagneshDispositorDependencyRef =
    lagneshEntityId && lagneshDispositorId
      ? `${lagneshEntityId}->${lagneshDispositorId}(hops=${lagneshChain?.hopsToTerminal ?? 'n/a'})`
      : null;

  const stellarDeps: string[] = [];
  const ascNakLord = boundaryAndLagnesh.ascendantPositionalCondition.exactPosition.nakshatraLord;
  if (ascNakLord) stellarDeps.push(`ascendant_nakshatra_lord:${ascNakLord}`);
  if (lagneshPlanet) {
    const lagState = k02State.planets.find((p) => p.subject === lagneshPlanet);
    if (lagState?.stellar.nakshatraLord) {
      stellarDeps.push(`lagnesh_${lagneshPlanet}_nakshatra_lord:${lagState.stellar.nakshatraLord}`);
    }
  }

  const h1OccupantDeps = boundaryAndLagnesh.firstHouseStructuralCondition.occupants.map((occ) => {
    const disp = dispAnalysis.chains[`planet:${occ.planet}`]?.dispositorEntityId ?? 'unknown';
    return `H1_occupant_${occ.planet}->${disp}`;
  });

  const ktLordDeps = Array.from(housesByLord.entries()).map(([lord, hs]) => {
    const disp = dispAnalysis.chains[`planet:${lord}`]?.dispositorEntityId ?? 'unknown';
    return `KT_lord_${lord}(H${hs.join(',')})->${disp}`;
  });

  // Shared prerequisites among foundational entities
  const sharedFoundationalPrereqs: string[] = [...commonDependencyExposures];
  if (lagneshPlanet && ascNakLord && lagneshPlanet === ascNakLord) {
    sharedFoundationalPrereqs.push(`ascendant_sign_and_nakshatra_share_${lagneshPlanet}`);
  }

  // Consume K06 / K04 Tarjan SCCs strictly under Q02-R02!
  const k06Cores =
    k06Structural.natalStructuralSignature.dependencyArchitecture.collectivePlanetaryCores;
  const sccs = dispAnalysis.stronglyConnectedComponents.filter((s) => s.members.length >= 2 || s.hasSelfLoop);

  const q02ClassicalCompact = q02Result.normalizedCanonical.classicalPlanetsCompact;
  const hasQualifiedConstraintOnEntity = (entityId: string): {
    constrained: boolean;
    unknown: boolean;
    summary: string;
  } => {
    const subj = extractSubjectName(entityId);
    if (!subj || !isClassicalPlanet(subj)) {
      return {
        constrained: false,
        unknown: true,
        summary: `${entityId}:non_classical_condition_tracked`,
      };
    }
    const q02Prof = q02Result.expandedForensic.planetaryHealthProfiles[subj];
    const compact = q02ClassicalCompact[subj];
    const pml = k05Interaction.pml.byEntityId[entityId];
    const hasResid = (pml?.residualConstraints.length ?? 0) > 0;
    const isDebilitated = q02Prof.phD02PositionalIntegrity.dignityClass?.toLowerCase().includes('debilitat') ?? false;
    const belowBphs = compact?.bphsThresholdMet === false;
    const unknownShadbala = compact?.bphsThresholdMet === null;
    const constrained = hasResid || isDebilitated || belowBphs;
    const flags: string[] = [];
    if (belowBphs) flags.push('below_bphs_shadbala');
    if (isDebilitated) flags.push('debilitated');
    if (hasResid) flags.push(`residual_constraints:${pml!.residualConstraints.length}`);
    if (unknownShadbala) flags.push('shadbala_missing_or_unavailable');
    return {
      constrained,
      unknown: unknownShadbala && !constrained,
      summary: `${subj}:${flags.length > 0 ? flags.join(',') : 'no_active_qualified_constraint'}`,
    };
  };

  // Filter SCCs connected to foundational scope (Ascendant, Lagnesh, H1 occupants, Kendra/Trikona lords)
  const foundationalScopeSet = new Set<string>([
    ...(lagneshEntityId ? [lagneshEntityId] : []),
    ...(lagneshDispositorId ? [lagneshDispositorId] : []),
    ...kendraTrikonaLordIds,
    ...boundaryAndLagnesh.firstHouseStructuralCondition.occupants.map((o) => `planet:${o.planet}`),
  ]);

  const collectiveDispositorCores: Q03CollectiveDispositorCoreRecord[] = [];
  for (const scc of sccs) {
    const touchesFoundational =
      scc.members.some((m) => foundationalScopeSet.has(m)) ||
      scc.upstreamFeedingEntities.some((u) => foundationalScopeSet.has(u));
    if (!touchesFoundational && sccs.length > 0) {
      // Keep foundational-relevant SCCs prioritized, or still surface all multi-planet SCCs for completeness
      if (scc.members.length < 2) continue;
    }

    const matchingK06Core = k06Cores.find((c) => c.sccId === scc.sccId);
    const memberSummaries: Record<string, string> = {};
    let hasQualifiedCoreConstraint = false;
    let hasUnknownCoreCondition = false;
    for (const m of scc.members) {
      const st = hasQualifiedConstraintOnEntity(m);
      memberSummaries[m] = st.summary;
      if (st.constrained) hasQualifiedCoreConstraint = true;
      if (st.unknown) hasUnknownCoreCondition = true;
    }

    // Also inspect Q02's Q02-R02 cycle safeguard evaluation if any classical member participates
    const q02MemberWithCore = scc.members
      .map((m) => extractSubjectName(m))
      .filter((s): s is Q02ClassicalPlanet => isClassicalPlanet(s))
      .map((s) => q02Result.expandedForensic.planetaryHealthProfiles[s]);

    // Determine whether alternative pathways exist (e.g. parivartana mutual support or K06 redundancy >= 2 or supported member inside/outside)
    const redundancyPaths = k06Structural.natalStructuralSignature.resilienceProfile.redundancyPathways.filter(
      (r) =>
        scc.members.includes(r.sourceEntityId) || scc.members.includes(r.targetEntityId)
    );
    const hasRedundantAlt =
      redundancyPaths.some((r) => r.vertexDisjointPathCount >= 2 || r.edgeDisjointPathCount >= 2) ||
      scc.outgoingExternalTargets.length > 0;
    const anyMemberWellSupported = q02MemberWithCore.some(
      (p) =>
        p.phD01IntrinsicCapacity.bphsThresholdMet === true &&
        (p.k06StructuralOverlay?.constrainingPathways?.length ?? 0) === 0
    );
    const alternativePathwaysAvailable = hasRedundantAlt || (anyMemberWellSupported && !hasQualifiedCoreConstraint);

    // STRICT Q02-R02 / AHL13 LAW:
    // Cycle membership and concentration NEVER establish vulnerability by themselves.
    // Vulnerability requires qualified core constraint evidence AND absence of viable compensating alternatives.
    const qualifiedVulnerabilityEstablished =
      hasQualifiedCoreConstraint && !alternativePathwaysAvailable;

    collectiveDispositorCores.push({
      sccId: scc.sccId,
      sccType: matchingK06Core?.coreType ?? scc.sccType,
      members: [...scc.members],
      internalDependencies: scc.internalEdges.map((e) => `${e.from}->${e.to}`),
      externalIncomingDependencies: [...scc.upstreamFeedingEntities],
      externalOutgoingDependencies: [...scc.outgoingExternalTargets],
      feederEntities: [...scc.upstreamFeedingEntities],
      memberConditionSummaries: memberSummaries,
      hasQualifiedCoreConstraint,
      hasUnknownCoreCondition,
      alternativePathwaysAvailable,
      qualifiedVulnerabilityEstablished,
      fabricatedFinalDispositorBlocked: true,
      recursiveCycleAmplificationBlocked: true,
    });
  }

  // Foundational Dependency Concentration (DCI = sum p_i^2 over foundational responsibility universe)
  // Responsibility universe = 6 unique Kendra/Trikona foundational houses {1,4,5,7,9,10} mapped to governing lord or SCC core
  const responsibilityCounts: Record<string, number> = {};
  const responsibilityUniverseNodes = uniqueFoundationalNodes.filter((n) => n.lord !== null);
  for (const n of responsibilityUniverseNodes) {
    const entityKey = `planet:${n.lord!}`;
    const core = collectiveDispositorCores.find((c) => c.members.includes(entityKey));
    const bucketKey = core ? `core:${core.sccId}` : entityKey;
    responsibilityCounts[bucketKey] = (responsibilityCounts[bucketKey] ?? 0) + 1;
  }
  const respDenominator =
    responsibilityUniverseNodes.length === uniqueFoundationalNodes.length &&
    uniqueFoundationalNodes.length > 0
      ? responsibilityUniverseNodes.length
      : null;

  const sharesByEntityOrCore: Record<string, number> = {};
  let dciHerfindahl: number | null = null;
  if (respDenominator !== null && respDenominator > 0) {
    let sumSq = 0;
    for (const key of Object.keys(responsibilityCounts).sort()) {
      const share = responsibilityCounts[key] / respDenominator;
      sharesByEntityOrCore[key] = round6(share);
      sumSq += share * share;
    }
    dciHerfindahl = round6(sumSq);
  }

  const concentrationMeasurement: Q03FoundationalDependencyConcentrationRecord = {
    universeId: 'q03_kendra_trikona_unique_foundational_houses',
    universeDescription:
      'Six unique foundational houses {H1, H4, H5, H7, H9, H10} (H1 deduplicated) assigned to governing lord or containing Tarjan SCC core.',
    assignmentRule:
      'each_unique_foundational_house_counts_1_unit_mapped_to_lord_or_scc_core',
    denominator: respDenominator,
    sharesByEntityOrCore,
    dciHerfindahl,
    duplicateCountingPrevented: true,
    compatibleSharesVerified:
      respDenominator !== null &&
      Math.abs(Object.values(sharesByEntityOrCore).reduce((a, b) => a + b, 0) - 1) < 1e-4,
    concentrationNotVulnerabilityNote:
      'AHL12/Q02-R02: DCI = sum(p_i^2) measures foundational authority/dependency concentration only and never implies vulnerability or predictive failure probability.',
  };

  const alternativeDepPathways: string[] = [
    ...ktExchanges.map((x) => `parivartana_exchange:${x}`),
    ...(lagneshDispositorChain && lagneshDispositorChain.terminalKind === 'self_disposited'
      ? [`self_disposited_anchor:${lagneshDispositorId}`]
      : []),
    ...(collectiveDispositorCores
      .filter((c) => c.alternativePathwaysAvailable)
      .map((c) => `core_with_alternative_support:${c.sccId}`)),
  ];

  // AH-D06 Q01 records (DCI + Q02-R02 cycle safeguard)
  const dciCat = getQ03IndicatorCatalogEntry('foundational_dependency_herfindahl_dci')!;
  const coreCat = getQ03IndicatorCatalogEntry('collective_dispositor_core_q02r02_safeguard')!;

  const ahD06EvIds = Array.from(
    new Set([
      ...ktEvIds,
      ...boundaryAndLagnesh.ascendantPositionalCondition.sourceEvidenceIds.filter((id) =>
        vedicEv.some((e) => e.evidenceId === id)
      ),
    ])
  );
  addEv(ahD06EvIds);

  const ahD06IndAudit = evaluateQ01EvidenceIndependence({
    k01Repo: k01Repository,
    evidenceIds: ahD06EvIds,
    entityId: 'ascendant:Ascendant',
    indexId: Q03_AHI_IMD_ID,
    dimensionId: Q03_DIMENSION_TO_Q01_DIM_ID['AH-D06'],
  });
  independenceAudits.push(ahD06IndAudit);

  const dciGate = evaluateQ01EligibilityGates({
    k01Repo: k01Repository,
    k03Authority,
    k05Interaction,
    candidate: buildQ03GateCandidate({
      catalogEntry: dciCat,
      entityRef: ASCENDANT_ENTITY_REF,
      evidenceIds: ahD06EvIds,
      rawNumericPresent: dciHerfindahl !== null && ahD06EvIds.length > 0,
      strictNonProvisional,
      usagePolicyTier,
    }),
    throwOnUnregistered: false,
    throwOnInvariantViolation: false,
  }).audit;
  gatingAudits.push(dciGate);

  const dciQir = buildQuantitativeIndicatorRecord({
    indexId: Q03_AHI_IMD_ID,
    dimensionId: Q03_DIMENSION_TO_Q01_DIM_ID['AH-D06'],
    spec: catalogToQ01Spec(dciCat),
    entityRef: ASCENDANT_ENTITY_REF,
    gatingAudit: dciGate,
    independenceAuditId: ahD06IndAudit.auditId,
    rawValue: ahD06EvIds.length > 0 ? dciHerfindahl : null,
    normalizationContext: {
      saturationModelId: 'hyperbolic_saturation',
      saturationRateK: 1.0,
      asymptoteL: 1,
      provenanceNote: `Foundational DCI raw value = ${dciHerfindahl ?? 'null'} (descriptive concentration only; not vulnerability).`,
    },
    limitations: ['concentration_is_not_vulnerability_AHL12'],
  });

  const coreGate = evaluateQ01EligibilityGates({
    k01Repo: k01Repository,
    k03Authority,
    k05Interaction,
    candidate: buildQ03GateCandidate({
      catalogEntry: coreCat,
      entityRef: ASCENDANT_ENTITY_REF,
      evidenceIds: ahD06EvIds,
      rawNumericPresent: true,
      strictNonProvisional,
      usagePolicyTier,
    }),
    throwOnUnregistered: false,
    throwOnInvariantViolation: false,
  }).audit;
  gatingAudits.push(coreGate);

  const anyQualifiedCoreVuln = collectiveDispositorCores.some(
    (c) => c.qualifiedVulnerabilityEstablished
  );
  const anyCoreUnknown = collectiveDispositorCores.some((c) => c.hasUnknownCoreCondition);
  const coreQir = buildQuantitativeIndicatorRecord({
    indexId: Q03_AHI_IMD_ID,
    dimensionId: Q03_DIMENSION_TO_Q01_DIM_ID['AH-D06'],
    spec: catalogToQ01Spec(coreCat),
    entityRef: ASCENDANT_ENTITY_REF,
    gatingAudit: coreGate,
    independenceAuditId: ahD06IndAudit.auditId,
    rawValue: anyQualifiedCoreVuln
      ? true
      : anyCoreUnknown
      ? 'indeterminate'
      : false,
    limitations: ['q02_r02_cycle_safeguard_enforced'],
  });

  const ahD06Qirs = [dciQir, coreQir];
  const ahD06DimRec = aggregateQ01Dimension({
    indexId: Q03_AHI_IMD_ID,
    dimensionId: Q03_DIMENSION_TO_Q01_DIM_ID['AH-D06'],
    entityId: 'ascendant:Ascendant',
    property: 'resilience',
    dimensionType: 'non_aggregatable',
    aggregationMethodId: 'A08',
    indicators: ahD06Qirs,
  });

  const dependencyArchitecture: Q03FoundationalDependencyIntegrityDimension = {
    dimensionId: 'AH-D06',
    vectorSymbol: 'D',
    q01DimensionId: Q03_DIMENSION_TO_Q01_DIM_ID['AH-D06'],
    lagneshDependencyRef,
    lagneshDispositorDependencyRef,
    stellarDependencies: stellarDeps,
    firstHouseOccupantDependencies: h1OccupantDeps,
    kendraTrikonaLordDependencies: ktLordDeps,
    sharedFoundationalPrerequisites: sharedFoundationalPrereqs,
    collectiveDispositorCores,
    alternativePathways: alternativeDepPathways,
    concentrationMeasurement,
    dependencyAggregationMethodId: 'A08',
    q02R02CycleSafeguardEnforced: true,
    q01DimensionRecord: ahD06DimRec,
    q01IndicatorRecords: ahD06Qirs,
    gatingAudit: dciGate,
    trustCeiling: ahD06DimRec.trustCeiling,
    sourceEvidenceIds: ahD06EvIds,
    limitations: [
      'Q02-R02 & AHL12/13 strictly enforced: Tarjan SCC membership and DCI concentration never automatically establish dependency vulnerability.',
    ],
    empiricalStatus: 'not_validated',
  };

  // ==========================================================================
  // AH-D07: Five-Subject Divisional Foundation (D1/D9) & Cross-Varga Separation
  // ==========================================================================

  const ascLonDeg = boundaryAndLagnesh.ascendantPositionalCondition.exactPosition.longitudeDeg;
  const uEnvDeg = boundaryAndLagnesh.angularUncertaintyEnvelopeDeg ?? 0;

  // Read K01 VEDIC_VARGA_PLACEMENT & MODIFIER_VARGOTTAMA records
  const vargaEvAll = vedicEv.filter((e) => e.observation.code === 'VEDIC_VARGA_PLACEMENT');
  const vargottamaEvAll = vedicEv.filter((e) => e.observation.code === 'MODIFIER_VARGOTTAMA');

  const findVargaPlacement = (
    div: string,
    subjectId: string
  ): { sign: string | null; dignity: string | null; evidenceId: string | null } => {
    const hit = vargaEvAll.find(
      (e) =>
        e.subject.id === subjectId &&
        (getStr(e, 'division')?.toUpperCase() === div || e.qualifier?.toUpperCase() === div)
    );
    return {
      sign: getStr(hit, 'sign'),
      dignity: getStr(hit, 'dignity'),
      evidenceId: hit?.evidenceId ?? null,
    };
  };

  // Resolve D9 Ascendant sign from K01 first, fallback mathematically via getVargaSignIndex ONLY from ascLonDeg
  const k01D9Asc = findVargaPlacement('D9', 'Ascendant');
  let d9AscSign = k01D9Asc.sign;
  let d9AscLonApprox: number | null = null;
  if (ascLonDeg !== null) {
    const d9Idx = getVargaSignIndex(ascLonDeg, 9);
    if (!d9AscSign && d9Idx >= 0 && d9Idx < 12) {
      d9AscSign = SIGNS[d9Idx];
    }
    // Navamsa exact continuous degree inside its D9 sign: (lon * 9) mod 360
    const lonInNav = normalizeDeg(ascLonDeg * 9);
    d9AscLonApprox = round6(lonInNav);
  }
  const d9AscSignIdx = resolveSignIndex(d9AscSign);
  const d9AscLord = resolveSignLord(d9AscSign);

  // Check D9 boundary sensitivity under uEnvDeg (each Navamsa span = 3°20' = 3.333333°)
  const NAVAMSA_SPAN = 360 / 108;
  let d9BoundarySensitive = false;
  if (ascLonDeg !== null) {
    const posInNav = normalizeDeg(ascLonDeg) % NAVAMSA_SPAN;
    const distNavBoundary = Math.min(posInNav, NAVAMSA_SPAN - posInNav);
    if (distNavBoundary <= uEnvDeg || distNavBoundary <= 0.25) {
      d9BoundarySensitive = true;
    }
  }

  // Vargottama check (from K01 MODIFIER_VARGOTTAMA or D1 sign === D9 sign)
  const ascVargottamaEv = vargottamaEvAll.find((e) => e.subject.id === 'Ascendant');
  const d9AscVargottama: boolean | null =
    ascSign && d9AscSign ? ascSign.toLowerCase() === d9AscSign.toLowerCase() : null;

  // D1 Lagnesh evaluated in D9 (subject 5)
  const k01D9Lagnesh = lagneshPlanet ? findVargaPlacement('D9', lagneshPlanet) : { sign: null, dignity: null, evidenceId: null };
  const lagneshD1State = lagneshPlanet
    ? k02State.planets.find((p) => p.subject === lagneshPlanet)
    : undefined;
  const lagneshD9FromK02 = lagneshD1State?.divisional.vargas.D9;
  const lagneshD9Sign =
    k01D9Lagnesh.sign ??
    lagneshD9FromK02?.sign ??
    (lagneshD1State && lagneshD1State.positional.longitudeDeg !== null
      ? SIGNS[getVargaSignIndex(lagneshD1State.positional.longitudeDeg, 9)] ?? null
      : null);
  const lagneshD9Dignity =
    k01D9Lagnesh.dignity ??
    lagneshD9FromK02?.dignity ??
    (lagneshPlanet && lagneshD9Sign && isClassicalPlanet(lagneshPlanet)
      ? getDignity(lagneshPlanet, resolveSignIndex(lagneshD9Sign))
      : null);

  const d9AscLordD9 = d9AscLord ? findVargaPlacement('D9', d9AscLord) : { sign: null, dignity: null, evidenceId: null };
  const d9AscLordState = d9AscLord ? k02State.planets.find((p) => p.subject === d9AscLord) : undefined;
  const d9AscLordD9Sign =
    d9AscLordD9.sign ??
    d9AscLordState?.divisional.vargas.D9?.sign ??
    (d9AscLordState && d9AscLordState.positional.longitudeDeg !== null
      ? SIGNS[getVargaSignIndex(d9AscLordState.positional.longitudeDeg, 9)] ?? null
      : null);

  const fiveSubjects: Q03FiveDivisionalSubjectsRecord = {
    d1Ascendant: {
      entityId: 'ascendant:Ascendant:D1',
      sign: ascSign,
      longitudeDeg: ascLonDeg,
      boundarySensitive:
        boundaryAndLagnesh.ascendantPositionalCondition.classifications.includes('boundary_sensitive_ascendant') ||
        boundaryAndLagnesh.ascendantPositionalCondition.classifications.includes('gandanta_boundary_ascendant'),
    },
    d1AscendantLord: {
      entityId: lagneshPlanet ? `planet:${lagneshPlanet}:D1` : 'planet:unknown:D1',
      planet: lagneshPlanet,
      d1Sign: boundaryAndLagnesh.lagneshCondition.structuralContext.sign,
      d1House: boundaryAndLagnesh.lagneshCondition.structuralContext.wholeSignHouse,
    },
    d9Ascendant: {
      entityId: 'ascendant:Ascendant:D9',
      sign: d9AscSign,
      longitudeDeg: d9AscLonApprox,
      vargottama: d9AscVargottama,
      boundarySensitive: d9BoundarySensitive,
    },
    d9AscendantLord: {
      entityId: d9AscLord ? `planet:${d9AscLord}:D9` : 'planet:unknown:D9',
      planet: d9AscLord,
      d9Sign: d9AscLordD9Sign,
    },
    d1LagneshEvaluatedInD9: {
      entityId: lagneshPlanet ? `planet:${lagneshPlanet}:evaluated_in_D9` : 'planet:unknown:evaluated_in_D9',
      planet: lagneshPlanet,
      d9Sign: lagneshD9Sign,
      d9Dignity: lagneshD9Dignity,
    },
    samePlanetMultiRoleEvidenceDeduplicated: true,
  };

  // D9 1st-house occupants
  const d9FirstHouseOccupants: PlanetaryStateSubjectName[] = [];
  if (d9AscSign) {
    for (const p of k02State.planets) {
      const pD9Sign =
        findVargaPlacement('D9', p.subject).sign ??
        p.divisional.vargas.D9?.sign ??
        (p.positional.longitudeDeg !== null
          ? SIGNS[getVargaSignIndex(p.positional.longitudeDeg, 9)] ?? null
          : null);
      if (pD9Sign && pD9Sign.toLowerCase() === d9AscSign.toLowerCase()) {
        d9FirstHouseOccupants.push(p.subject);
      }
    }
  }

  // Classify D1/D9 foundational correspondence
  const d1D9Classifications: Q03DivisionalFoundationClassification[] = [];
  const d1AscConstrained =
    boundaryAndLagnesh.ascendantPositionalCondition.classifications.includes('boundary_sensitive_ascendant') ||
    boundaryAndLagnesh.ascendantPositionalCondition.classifications.includes('gandanta_boundary_ascendant');
  const lagneshD1Compact = lagneshPlanet ? q02ClassicalCompact[lagneshPlanet] : null;
  const lagneshD1Constrained =
    lagneshD1Compact?.bphsThresholdMet === false ||
    (lagneshPlanet &&
      (k02State.planets
        .find((p) => p.subject === lagneshPlanet)
        ?.positional.dignityClass?.toLowerCase()
        .includes('debilitat') ??
        false));

  const lagneshD9Favourable =
    lagneshD9Dignity !== null && /exalt|own|moolatrikona|friend/i.test(lagneshD9Dignity);
  const lagneshD9Constrained =
    lagneshD9Dignity !== null && /debilitat|enemy/i.test(lagneshD9Dignity);

  if (d9BoundarySensitive) {
    d1D9Classifications.push('boundary_sensitive_divisional_foundation');
  }
  if (!d9AscSign || !lagneshD9Sign) {
    d1D9Classifications.push('indeterminate_correspondence');
  } else {
    if (!d1AscConstrained && !lagneshD1Constrained && (d9AscVargottama || lagneshD9Favourable)) {
      d1D9Classifications.push('d1_and_d9_foundational_continuity');
    }
    if (!lagneshD1Constrained && lagneshD9Constrained) {
      d1D9Classifications.push('d1_support_with_d9_constraint');
    }
    if ((d1AscConstrained || lagneshD1Constrained) && (d9AscVargottama || lagneshD9Favourable)) {
      d1D9Classifications.push('d1_constraint_with_d9_reinforcement');
    }
    if (d9AscLord && lagneshPlanet && d9AscLord !== lagneshPlanet && (lagneshD9Constrained || d1AscConstrained)) {
      d1D9Classifications.push('divergent_divisional_dependencies');
    }
    if (d1D9Classifications.length === 0) {
      d1D9Classifications.push('mixed_foundational_correspondence');
    }
  }

  // Additional Varga observations (D6, D10, D12 when present in K01; kept strictly separate)
  const additionalVargaObservations: Q03DivisionalFoundationDimension['additionalVargaObservations'] = [];
  for (const divCode of ['D6', 'D10', 'D12']) {
    const vEv = vargaEvAll.find(
      (e) =>
        e.subject.id === 'Ascendant' &&
        (getStr(e, 'division')?.toUpperCase() === divCode || e.qualifier?.toUpperCase() === divCode)
    );
    if (vEv) {
      additionalVargaObservations.push({
        varga: divCode,
        sign: getStr(vEv, 'sign'),
        methodConvention: vEv.methodology,
        keptSeparateFromGeneralNatalAhi: true,
      });
    }
  }

  // AH-D07 Evidence IDs & Q01 Record
  const ahD07EvIds = Array.from(
    new Set([
      ...vargaEvAll
        .filter(
          (e) =>
            (e.subject.id === 'Ascendant' ||
              e.subject.id === lagneshPlanet ||
              e.subject.id === d9AscLord) &&
            (getStr(e, 'division') === 'D9' ||
              getStr(e, 'division') === 'D6' ||
              getStr(e, 'division') === 'D10' ||
              getStr(e, 'division') === 'D12')
        )
        .map((e) => e.evidenceId),
      ...(ascVargottamaEv ? [ascVargottamaEv.evidenceId] : []),
    ])
  );
  addEv(ahD07EvIds);

  const ahD07IndAudit = evaluateQ01EvidenceIndependence({
    k01Repo: k01Repository,
    evidenceIds: ahD07EvIds,
    entityId: 'ascendant:Ascendant',
    indexId: Q03_AHI_IMD_ID,
    dimensionId: Q03_DIMENSION_TO_Q01_DIM_ID['AH-D07'],
  });
  independenceAudits.push(ahD07IndAudit);

  const d1D9Cat = getQ03IndicatorCatalogEntry('d1_d9_five_subject_correspondence')!;
  const d1D9Gate = evaluateQ01EligibilityGates({
    k01Repo: k01Repository,
    k03Authority,
    k05Interaction,
    candidate: buildQ03GateCandidate({
      catalogEntry: d1D9Cat,
      entityRef: ASCENDANT_ENTITY_REF,
      evidenceIds: ahD07EvIds,
      rawNumericPresent: d9AscSign !== null && ahD07EvIds.length > 0,
      strictNonProvisional,
      usagePolicyTier,
    }),
    throwOnUnregistered: false,
    throwOnInvariantViolation: false,
  }).audit;
  gatingAudits.push(d1D9Gate);

  const primaryClass = d1D9Classifications[0] ?? 'indeterminate_correspondence';
  const classRankMap: Record<Q03DivisionalFoundationClassification, number> = {
    indeterminate_correspondence: 1,
    boundary_sensitive_divisional_foundation: 2,
    divergent_divisional_dependencies: 3,
    d1_support_with_d9_constraint: 4,
    mixed_foundational_correspondence: 5,
    d1_constraint_with_d9_reinforcement: 6,
    d1_and_d9_foundational_continuity: 7,
  };

  const d1D9Qir = buildQuantitativeIndicatorRecord({
    indexId: Q03_AHI_IMD_ID,
    dimensionId: Q03_DIMENSION_TO_Q01_DIM_ID['AH-D07'],
    spec: catalogToQ01Spec(d1D9Cat),
    entityRef: ASCENDANT_ENTITY_REF,
    gatingAudit: d1D9Gate,
    independenceAuditId: ahD07IndAudit.auditId,
    rawValue: ahD07EvIds.length > 0 ? primaryClass : null,
    normalizationContext: {
      ordinalRank: classRankMap[primaryClass] ?? 1,
      totalLevels: 7,
      categoryLabel: primaryClass,
      provenanceNote: 'Five-subject D1/D9 foundational correspondence preserved non-cardinally (AHL11).',
    },
    limitations: [
      'D9 reinforcement and Vargottama never automatically cancel D1 constraints (AHL11).',
      ...(d9BoundarySensitive ? ['D9 Ascendant falls close to Navamsa 3d20m boundary under uncertainty envelope u.'] : []),
    ],
  });

  const ahD07DimRec = aggregateQ01Dimension({
    indexId: Q03_AHI_IMD_ID,
    dimensionId: Q03_DIMENSION_TO_Q01_DIM_ID['AH-D07'],
    entityId: 'ascendant:Ascendant',
    property: 'integrity',
    dimensionType: 'non_aggregatable',
    aggregationMethodId: 'A08',
    indicators: [d1D9Qir],
  });

  const divisionalFoundation: Q03DivisionalFoundationDimension = {
    dimensionId: 'AH-D07',
    vectorSymbol: 'V',
    q01DimensionId: Q03_DIMENSION_TO_Q01_DIM_ID['AH-D07'],
    fiveSubjects,
    d9FirstHouseOccupants,
    d1D9CorrespondenceClassifications: d1D9Classifications,
    additionalVargaObservations,
    nonAutoCancellationGuards: {
      d9FavourableDoesNotCancelD1Constraint: true,
      vargottamaNotAutoFavourableHealth: true,
      unapprovedVargaWeightsBlocked: true,
    },
    q01DimensionRecord: ahD07DimRec,
    q01IndicatorRecords: [d1D9Qir],
    gatingAudit: d1D9Gate,
    trustCeiling: worstTrust(
      ahD07DimRec.trustCeiling,
      d9AscSignIdx >= 0 ? 'usable' : 'provisional'
    ),
    sourceEvidenceIds: ahD07EvIds,
    limitations: [
      'Preserves 5 distinct subjects (D1 Asc, D1 Lagnesh, D9 Asc, D9 Lagnesh, D1 Lagnesh in D9) under IG_DIVISIONAL_ROLE_OVERLAP without auto-canceling D1 constraints.',
    ],
    empiricalStatus: 'not_validated',
  };

  void trustFromMaybeUnavailable;

  return {
    foundationalNetwork,
    moonReferenceFoundation,
    sunReferenceFoundation,
    referenceFrameworkComparison,
    dependencyArchitecture,
    divisionalFoundation,
    gatingAudits,
    independenceAudits,
    sourceEvidenceIds: Array.from(allSourceEvidenceIds),
  };
}
