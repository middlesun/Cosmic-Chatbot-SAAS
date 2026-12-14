/**
 * CosmicCouncil Proprietary Analytical Intelligence Kernel — Q04 Phase 3 (Part 1)
 * PA-D01 Governance Authority (G)
 * PA-D02 Foundational Authority (F)
 * PA-D03 Positional & Direct Influence (I)
 * PA-D04 Dispositional Authority (D)
 * PA-D05 Indirect Influence & Reach (R) & Navigable InfluenceFootprintRecord
 * PA-D06 Configuration Authority (C) — Cluster Deduplicated + Q02-R01 Safeguard
 * PA-D07 Cross-Divisional Authority (V) — Strictly Frame-Isolated
 *
 * Pure TypeScript / Web-standard implementation (zero Node built-ins; Cloudflare Workers safe).
 * Zero LLM calls, zero live API calls, zero DB writes, zero upstream mutation.
 * Enforces PAL01, PAL04, PAL07–PAL12, PAL14, PAL15, PAL20, PAL24, PAL25, PA-A01–PA-A21, PA-A25, Q02-R01, Q02-R02.
 */

import { SIGN_LORDS } from '../jyotishMath';
import type { AnalyticalKernelK01ToK07Bundle } from './k05k07Pipeline';
import type { NigChartFrame, NigRelationshipEdge, NigRelationshipFamily } from './k04Types';
import type { K05ConfigurationIntegrityRecord } from './k05Types';
import type { CollectivePlanetaryCoreRecord, K06ProjectionGraph } from './k06Types';
import { sha256Hex } from './lineage';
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
  Q01MeasurementProperty,
  Q01ScaleContract,
  Q01UsagePolicyTier,
  QuantitativeDimensionRecord,
  QuantitativeIndicatorRecord,
} from './q01Types';
import type { Q02FullDiagnosticOutput } from './q02Pipeline';
import { Q02_CLASSICAL_PLANETS, type Q02ClassicalPlanet } from './q02Types';
import {
  ensureQ04RegistryRegistered,
  getQ04IndicatorCatalogEntry,
} from './q04Registry';
import {
  Q04_DIMENSION_TO_Q01_DIM_ID,
  Q04_ELIGIBLE_PLANETARY_SUBJECTS,
  Q04_PAI_IMD_ID,
  type Q04ConfigurationAuthorityDimension,
  type Q04ConfigurationParticipantRole,
  type Q04DirectInfluenceDimension,
  type Q04DirectInfluenceMechanismKind,
  type Q04DirectInfluenceRelationshipRecord,
  type Q04DispositionalAuthorityDimension,
  type Q04DivisionalAuthorityDimension,
  type Q04FootprintRelationshipFamily,
  type Q04FoundationalAuthorityDimension,
  type Q04GovernanceAuthorityDimension,
  type Q04GovernanceInventoryEntry,
  type Q04HouseClassificationRole,
  type Q04IndirectInfluenceDimension,
  type Q04InfluenceFootprintRecord,
  type Q04PlanetarySubject,
  type Q04ReachabilityRecord,
} from './q04Types';
import type {
  CanonicalEvidenceFrame,
  CanonicalEvidenceObject,
  EvidenceEntityRef,
  PropagatedTrustLevel,
} from './types';

// ============================================================================
// 1. Subject Guards & Shared Deterministic Helpers
// ============================================================================

export class Q04SubjectEligibilityError extends Error {
  readonly subject: string;
  constructor(subject: string, reason: string) {
    super(`Q04 Subject Eligibility Error for "${subject}": ${reason}`);
    this.name = 'Q04SubjectEligibilityError';
    this.subject = subject;
  }
}

export function isQ04EligiblePlanetarySubject(
  subject: string
): subject is Q04PlanetarySubject {
  return (Q04_ELIGIBLE_PLANETARY_SUBJECTS as readonly string[]).includes(subject);
}

export function assertQ04EligiblePlanetarySubject(
  subject: string
): asserts subject is Q04PlanetarySubject {
  if (subject === 'Ascendant') {
    throw new Q04SubjectEligibilityError(
      subject,
      'Ascendant is strictly excluded from classical planetary PAI (PA-A01, §64); evaluate Ascendant foundation in Q03 instead.'
    );
  }
  if (!isQ04EligiblePlanetarySubject(subject)) {
    throw new Q04SubjectEligibilityError(
      subject,
      `Subject "${subject}" is not among the 9 eligible Q04 planetary entities (Sun..Saturn, Rahu, Ketu).`
    );
  }
}

export function isQ04ClassicalPlanet(
  subject: Q04PlanetarySubject
): subject is Q02ClassicalPlanet {
  return (Q02_CLASSICAL_PLANETS as readonly string[]).includes(subject);
}

export function buildQ04EntityRef(subject: Q04PlanetarySubject): EvidenceEntityRef {
  return {
    type: 'planet',
    id: subject,
    name: subject,
  };
}

export function planetNodeId(subject: Q04PlanetarySubject): string {
  return `planet:${subject}`;
}

function round6(val: number): number {
  const r = Math.round(val * 1_000_000) / 1_000_000;
  return Object.is(r, -0) ? 0 : r;
}

export { round6 as q04Round6 };

export function buildStableQ04Id(
  prefix: string,
  parts: Array<string | number>
): string {
  return `${prefix}_${sha256Hex(parts.map((p) => String(p)).join('|')).slice(0, 16)}`;
}

export function worstQ04Trust(
  a: PropagatedTrustLevel,
  b: PropagatedTrustLevel
): PropagatedTrustLevel {
  if (a === 'blocked' || b === 'blocked') return 'blocked';
  if (a === 'provisional' || b === 'provisional') return 'provisional';
  return 'usable';
}

export function dedupeStrings(arr: readonly string[]): string[] {
  return Array.from(new Set(arr.filter((s) => typeof s === 'string' && s.length > 0))).sort(
    (a, b) => a.localeCompare(b)
  );
}

function getNumMetric(ev: CanonicalEvidenceObject | undefined, metric: string): number | null {
  if (!ev) return null;
  const hit = ev.measurements.find((m) => m.metric === metric);
  return hit && typeof hit.value === 'number' && Number.isFinite(hit.value) ? hit.value : null;
}

function getStrMetric(ev: CanonicalEvidenceObject | undefined, metric: string): string | null {
  if (!ev) return null;
  const hit = ev.measurements.find((m) => m.metric === metric);
  if (!hit || typeof hit.value !== 'string') return null;
  const t = hit.value.trim();
  return t.length > 0 ? t : null;
}

function parseHouseNumberFromId(houseEntityId: string): number | null {
  const m = /H(\d{1,2})$/i.exec(houseEntityId);
  if (!m) return null;
  const n = Number(m[1]);
  return Number.isInteger(n) && n >= 1 && n <= 12 ? n : null;
}

const KENDRA_HOUSES = new Set([1, 4, 7, 10]);
const TRIKONA_HOUSES = new Set([1, 5, 9]);
const DUSTHANA_HOUSES = new Set([6, 8, 12]);
const UPACHAYA_HOUSES = new Set([3, 6, 10, 11]);
const MARAKA_HOUSES = new Set([2, 7]);

const DEFAULT_N06_SATURATION_CONTEXT = {
  saturationModelId: 'hyperbolic_saturation' as const,
  saturationRateK: 1,
  asymptoteL: 1,
  provenanceNote:
    'Q04 uncalibrated structural density saturation (diagnostic only; non-composite; PAL23).',
};

export function toN06CompatibleScale(scale: Q01ScaleContract): Q01ScaleContract {
  if (scale.scaleType === 'structural_density') {
    return {
      ...scale,
      scaleType: 'ratio',
    };
  }
  return scale;
}

interface Q04SubjectEvidenceIndex {
  natalLen: number;
  cearLen: number;
  ac6Ids: Set<string>;
  natalById: Map<string, CanonicalEvidenceObject>;
  bySubjectToken: Map<string, CanonicalEvidenceObject[]>;
}

const q04BundleSubjectCache = new WeakMap<AnalyticalKernelK01ToK07Bundle, Q04SubjectEvidenceIndex>();

function getQ04SubjectEvidenceIndex(
  k01ToK07Bundle: AnalyticalKernelK01ToK07Bundle
): Q04SubjectEvidenceIndex {
  const natalList = k01ToK07Bundle.k01Repository.natalEvidence;
  const cearList = k01ToK07Bundle.k03Authority.cearRecords;
  const existing = q04BundleSubjectCache.get(k01ToK07Bundle);
  if (existing && existing.natalLen === natalList.length && existing.cearLen === cearList.length) {
    return existing;
  }

  const ac6Ids = new Set<string>();
  for (const c of cearList) {
    if (c.authorityClassification === 'AC6') {
      ac6Ids.add(c.evidenceId);
    }
  }

  const natalById = new Map<string, CanonicalEvidenceObject>();
  const bySubjectToken = new Map<string, CanonicalEvidenceObject[]>();

  const appendToToken = (token: string | undefined, ev: CanonicalEvidenceObject, seenForEv: Set<string>) => {
    if (!token || seenForEv.has(token)) return;
    seenForEv.add(token);
    let arr = bySubjectToken.get(token);
    if (!arr) {
      arr = [];
      bySubjectToken.set(token, arr);
    }
    arr.push(ev);
  };

  for (const ev of natalList) {
    natalById.set(ev.evidenceId, ev);
    const seenForEv = new Set<string>();
    appendToToken(ev.subject.id, ev, seenForEv);
    appendToToken(ev.subject.name, ev, seenForEv);
    for (const rel of ev.relatedEntities) {
      appendToToken(rel.id, ev, seenForEv);
      appendToToken(rel.name, ev, seenForEv);
    }
  }

  const created: Q04SubjectEvidenceIndex = {
    natalLen: natalList.length,
    cearLen: cearList.length,
    ac6Ids,
    natalById,
    bySubjectToken,
  };
  q04BundleSubjectCache.set(k01ToK07Bundle, created);
  return created;
}

export function collectSubjectNatalEvidenceIds(
  k01ToK07Bundle: AnalyticalKernelK01ToK07Bundle,
  subject: Q04PlanetarySubject,
  extraIds: readonly string[] = [],
  allowedFrames: readonly string[] = ['vedic_lahiri']
): string[] {
  const frameSet = new Set(allowedFrames);
  const idx = getQ04SubjectEvidenceIndex(k01ToK07Bundle);
  const subjectEvents = idx.bySubjectToken.get(subject) ?? [];

  const isClean = (ev: CanonicalEvidenceObject): boolean =>
    ev.temporalScope === 'natal_invariant' &&
    ev.family !== 'temporal' &&
    frameSet.has(ev.frame) &&
    !idx.ac6Ids.has(ev.evidenceId) &&
    ev.verification.propagatedTrust !== 'blocked';

  const matchedClean: string[] = [];
  for (const ev of subjectEvents) {
    if (isClean(ev)) matchedClean.push(ev.evidenceId);
  }

  const extraClean: string[] = [];
  for (const id of extraIds) {
    const ev = idx.natalById.get(id);
    if (ev && isClean(ev)) extraClean.push(id);
  }

  const combined = dedupeStrings([...extraClean, ...matchedClean]);
  if (combined.length > 0) return combined;

  // Fallback: preserve matched natal_invariant evidence in allowedFrames if all existing evidence is blocked/AC6
  const fallback: string[] = [];
  for (const ev of subjectEvents) {
    if (
      ev.temporalScope === 'natal_invariant' &&
      ev.family !== 'temporal' &&
      frameSet.has(ev.frame)
    ) {
      fallback.push(ev.evidenceId);
    }
  }
  return dedupeStrings(fallback);
}

export function evaluateSimpleQ04Gate(params: {
  k01ToK07Bundle: AnalyticalKernelK01ToK07Bundle;
  dimensionId: string;
  indicatorKey: string;
  entityRef: EvidenceEntityRef;
  evidenceIds: string[];
  rawNumericPresent: boolean;
  strictNonProvisional: boolean;
  usagePolicyTier: Q01UsagePolicyTier;
  allowProvisionalEvidence?: boolean;
  allowCrossFrameContract?: {
    explicitContractId: string;
    frames: readonly CanonicalEvidenceFrame[];
  } | null;
  includePairClassifications?: boolean;
}): {
  audit: Q01GatingAuditRecord;
  independenceAudit: Q01IndependenceAuditRecord;
} {
  ensureQ04RegistryRegistered();
  const cat = getQ04IndicatorCatalogEntry(params.indicatorKey);
  if (!cat || cat.normalizationMethodId === 'k05_three_valued_qualification') {
    throw new Error(`Q04 indicator "${params.indicatorKey}" is missing or invalid in catalog.`);
  }

  const candidate: Q01EligibilityCandidate = {
    indexId: Q04_PAI_IMD_ID,
    dimensionId: params.dimensionId,
    indicatorKey: cat.indicatorKey,
    entityRef: params.entityRef,
    subjectName: params.entityRef.name,
    targetProperty: cat.property,
    scale:
      cat.normalizationMethodId === 'N06'
        ? toN06CompatibleScale(cat.scale)
        : cat.scale,
    normalizationMethodId: cat.normalizationMethodId,
    aggregationMethodId: 'A08',
    weightingPolicyId: null,
    usagePolicyTier: params.usagePolicyTier,
    expectedFrame: 'vedic_lahiri',
    allowCrossFrameContract: params.allowCrossFrameContract ?? null,
    expectedTemporalScope: 'natal_invariant',
    evidenceIds: params.evidenceIds,
    rawNumericPresent: params.rawNumericPresent,
    strictNonProvisional: params.strictNonProvisional,
    allowProvisionalEvidence:
      params.allowProvisionalEvidence ?? !params.strictNonProvisional,
  };

  const gateOut = evaluateQ01EligibilityGates({
    k01Repo: params.k01ToK07Bundle.k01Repository,
    candidate,
    k03Authority: params.k01ToK07Bundle.k03Authority,
    k05Interaction: params.k01ToK07Bundle.k05Interaction,
    throwOnUnregistered: true,
  });

  const independenceAudit = evaluateQ01EvidenceIndependence({
    k01Repo: params.k01ToK07Bundle.k01Repository,
    evidenceIds: gateOut.audit.acceptedEvidenceIds,
    entityId: params.entityRef.id,
    indexId: Q04_PAI_IMD_ID,
    dimensionId: params.dimensionId,
    includePairClassifications: params.includePairClassifications,
  });

  const excludedOverlapSet = new Set(independenceAudit.excludedDoubleCountIds);
  const audit: Q01GatingAuditRecord =
    excludedOverlapSet.size > 0
      ? {
          ...gateOut.audit,
          acceptedEvidenceIds: gateOut.audit.acceptedEvidenceIds.filter(
            (id) => !excludedOverlapSet.has(id)
          ),
        }
      : gateOut.audit;

  return {
    audit,
    independenceAudit,
  };
}

export function buildQ04NonAggregatableDimensionRecord(params: {
  dimensionId: string;
  entityId: string;
  property: Q01MeasurementProperty;
  indicators: QuantitativeIndicatorRecord[];
  independenceAudit: Q01IndependenceAuditRecord;
  usagePolicyTier: Q01UsagePolicyTier;
  nonAggregatableReason: string;
}): QuantitativeDimensionRecord {
  return aggregateQ01Dimension({
    indexId: Q04_PAI_IMD_ID,
    dimensionId: params.dimensionId,
    entityId: params.entityId,
    property: params.property,
    dimensionType: 'non_aggregatable',
    aggregationMethodId: 'A08',
    indicators: params.indicators,
    independenceAudit: params.independenceAudit,
    usagePolicyTier: params.usagePolicyTier,
    nonAggregatableReason: params.nonAggregatableReason,
  });
}

function getD1QualifiedEdges(k01ToK07Bundle: AnalyticalKernelK01ToK07Bundle): NigRelationshipEdge[] {
  const nig = k01ToK07Bundle.k04Relational.nig;
  const d1Ids = nig.edgeIdsByFrame['vedic_lahiri'] ?? [];
  return d1Ids
    .map((id) => nig.edgesById[id])
    .filter(
      (e): e is NigRelationshipEdge =>
        Boolean(e) &&
        e.qualificationStatus !== 'blocked' &&
        e.qualificationStatus !== 'deferred_to_k09' &&
        e.family !== 'temporal_relationship'
    );
}

function findD1SignByHouse(k01ToK07Bundle: AnalyticalKernelK01ToK07Bundle): Map<number, string> {
  const map = new Map<number, string>();
  const lagnaEv = k01ToK07Bundle.k01Repository.natalEvidence.find(
    (ev) =>
      ev.temporalScope === 'natal_invariant' &&
      ev.frame === 'vedic_lahiri' &&
      ev.observation.code === 'VEDIC_ASCENDANT_POSITION'
  );
  const lagnaSign = getStrMetric(lagnaEv, 'sign');
  if (lagnaSign) {
    const signs = Object.keys(SIGN_LORDS);
    const idx = signs.findIndex((s) => s.toLowerCase() === lagnaSign.toLowerCase());
    if (idx >= 0) {
      for (let h = 1; h <= 12; h++) {
        map.set(h, signs[(idx + h - 1) % 12]);
      }
    }
  }
  return map;
}

// ============================================================================
// 2. PA-D01: Governance Authority (G)
// ============================================================================

export interface EvaluateQ04Options {
  strictNonProvisional?: boolean;
  usagePolicyTier?: Q01UsagePolicyTier;
  includePairClassifications?: boolean;
}

function classifyHouseRoles(
  governedHouses: number[],
  isYogakarakaHint: boolean
): Q04HouseClassificationRole[] {
  const roles = new Set<Q04HouseClassificationRole>();
  let hasNonLagnaKendra = false;
  let hasNonLagnaTrikona = false;
  for (const h of governedHouses) {
    if (h === 1) roles.add('lagnesh');
    if (KENDRA_HOUSES.has(h)) {
      roles.add('kendra_lord');
      if (h !== 1) hasNonLagnaKendra = true;
    }
    if (TRIKONA_HOUSES.has(h)) {
      roles.add('trikona_lord');
      if (h !== 1) hasNonLagnaTrikona = true;
    }
    if (DUSTHANA_HOUSES.has(h)) roles.add('dusthana_lord');
    if (UPACHAYA_HOUSES.has(h)) roles.add('upachaya_lord');
    if (MARAKA_HOUSES.has(h)) roles.add('maraka_related_lord');
  }
  if (isYogakarakaHint || (hasNonLagnaKendra && hasNonLagnaTrikona)) {
    roles.add('yogakaraka');
  }
  return Array.from(roles).sort((a, b) => a.localeCompare(b));
}

export function evaluateQ04PaD01GovernanceAuthority(
  k01ToK07Bundle: AnalyticalKernelK01ToK07Bundle,
  subject: Q04PlanetarySubject,
  options: EvaluateQ04Options = {}
): Q04GovernanceAuthorityDimension {
  assertQ04EligiblePlanetarySubject(subject);
  ensureQ04RegistryRegistered();

  const strictNonProvisional = options.strictNonProvisional ?? false;
  const usagePolicyTier = options.usagePolicyTier ?? 'analytical';
  const entityRef = buildQ04EntityRef(subject);
  const pNode = planetNodeId(subject);
  const d1Edges = getD1QualifiedEdges(k01ToK07Bundle);
  const signByHouse = findD1SignByHouse(k01ToK07Bundle);
  const classical = isQ04ClassicalPlanet(subject);
  const q01DimId = Q04_DIMENSION_TO_Q01_DIM_ID['PA-D01'];
  const cat = getQ04IndicatorCatalogEntry('governed_houses_distinct_count')!;

  const p09 = k01ToK07Bundle.k03Authority.functionalOrientationProfiles[subject];

  // Extract exact D1 bhavesha lordship edges only for classical 7 planets (PAL20)
  const houseEdges = classical
    ? d1Edges.filter(
        (e) =>
          e.sourceEntityId === pNode &&
          e.relationshipType === 'lords_whole_sign_house_bhavesha'
      )
    : [];

  const governedHouseMap = new Map<
    number,
    { sign: string; evidenceIds: string[]; ruleRefs: string[] }
  >();

  for (const edge of houseEdges) {
    const hNum = parseHouseNumberFromId(edge.targetEntityId);
    if (hNum === null) continue;
    const sign =
      (typeof edge.attributes.sign === 'string' ? edge.attributes.sign : null) ??
      signByHouse.get(hNum) ??
      'unknown';
    const prev = governedHouseMap.get(hNum);
    if (prev) {
      prev.evidenceIds = dedupeStrings([...prev.evidenceIds, ...edge.originalEvidenceIds]);
      prev.ruleRefs = dedupeStrings([...prev.ruleRefs, ...edge.ruleReferences]);
    } else {
      governedHouseMap.set(hNum, {
        sign,
        evidenceIds: dedupeStrings(edge.originalEvidenceIds),
        ruleRefs: dedupeStrings(edge.ruleReferences),
      });
    }
  }

  // Fallback to K03 P09 directHouseLordships if NIG edges were omitted in minimal fixtures
  if (classical && governedHouseMap.size === 0 && p09?.directHouseLordships.ruledHouses.length) {
    for (const hNum of p09.directHouseLordships.ruledHouses) {
      governedHouseMap.set(hNum, {
        sign: signByHouse.get(hNum) ?? 'unknown',
        evidenceIds: dedupeStrings(p09.cearRecordIds),
        ruleRefs: p09.ruleId ? [p09.ruleId] : [],
      });
    }
  }

  const governedHouses = Array.from(governedHouseMap.keys()).sort((a, b) => a - b);
  const coexistingRolesPreserved = classical
    ? classifyHouseRoles(governedHouses, p09?.yogakaraka === true)
    : [];

  const governanceInventory: Q04GovernanceInventoryEntry[] = classical
    ? governedHouses.map((houseNumber) => {
        const info = governedHouseMap.get(houseNumber)!;
        const perHouseRoles = classifyHouseRoles([houseNumber], false);
        const additionalResponsibilities: string[] = [];
        if (houseNumber === 1) additionalResponsibilities.push('lagnesh_foundational_anchor');
        if (p09?.directHouseLordships.badhakaNote && (houseNumber === 7 || houseNumber === 9 || houseNumber === 11)) {
          additionalResponsibilities.push('badhaka_candidate_context');
        }
        return {
          planet: subject,
          houseNumber,
          sign: info.sign,
          governanceConvention: 'bphs_whole_sign_bhavesha',
          chartFrame: 'vedic_lahiri',
          coexistingClassifications: perHouseRoles,
          evidenceIds: info.evidenceIds,
          additionalResponsibilities,
          methodologicalAlternatives: [
            'Whole-sign Bhavesha lordship retained regardless of debilitation, combustion, or Shadbala deficit (PAL04).',
          ],
        };
      })
    : [];

  // Foundational role count preview (distinct roles from H1 / Kendra / Trikona / Ascendant/Luminary dispositor)
  const foundationalCount =
    (governedHouses.includes(1) ? 1 : 0) +
    governedHouses.filter((h) => KENDRA_HOUSES.has(h) && h !== 1).length +
    governedHouses.filter((h) => TRIKONA_HOUSES.has(h) && h !== 1).length;

  const relevantConfigCount = k01ToK07Bundle.k05Interaction.configurationIntegrityRecords.filter(
    (cfg) =>
      cfg.qualification.result !== false &&
      cfg.participantCondition.participants.some((pt) => pt.entityId === pNode)
  ).length;

  const allGovEvidenceIds = classical
    ? collectSubjectNatalEvidenceIds(
        k01ToK07Bundle,
        subject,
        governanceInventory.flatMap((g) => g.evidenceIds)
      )
    : collectSubjectNatalEvidenceIds(k01ToK07Bundle, subject);

  // Objective house relevance evaluations from K03 CEARs
  const objectiveHouseRelevanceEvaluations: Q04GovernanceAuthorityDimension['objectiveHouseRelevanceEvaluations'] =
    [];
  const houseCears = k01ToK07Bundle.k03Authority.cearRecords.filter(
    (c) =>
      (c.subject.id === subject || c.relatedEntities.some((r) => r.id === subject)) &&
      (c.objectiveId === 'house_governance' ||
        c.objectiveId === 'functional_orientation_by_lagna' ||
        c.objectiveId === 'ascendant_and_lagnesh_condition')
  );
  for (const cear of houseCears.slice(0, 8)) {
    const qualState: 'true' | 'false' | 'indeterminate' =
      cear.qualificationStatus === 'excluded'
        ? 'false'
        : cear.qualificationStatus === 'unevaluated' ||
          cear.qualificationStatus === 'indeterminate'
        ? 'indeterminate'
        : 'true';
    objectiveHouseRelevanceEvaluations.push({
      objective: cear.objectiveId,
      relevantHouses: governedHouses,
      ruleId: cear.applicableRuleReferences[0]?.ruleId ?? 'R04_HOUSE_GOVERNANCE',
      context: cear.propositionRef,
      method: cear.applicableMethodology,
      qualificationState: qualState,
      structuralConsequence: `${subject} (${cear.authorityClassification}) across houses [${governedHouses.join(', ') || 'none'}]`,
    });
  }
  if (objectiveHouseRelevanceEvaluations.length === 0) {
    objectiveHouseRelevanceEvaluations.push({
      objective: 'house_governance',
      relevantHouses: governedHouses,
      ruleId: p09?.ruleId ?? (classical ? 'BPHS_BHAVESHA_LORDSHIP' : 'PAL20_NODAL_NON_LORDSHIP'),
      context: classical
        ? 'classical_whole_sign_lordship'
        : 'lunar_node_non_ownership_policy',
      method: 'vedic_parashari',
      qualificationState: classical
        ? governedHouses.length > 0
          ? 'true'
          : 'indeterminate'
        : 'false',
      structuralConsequence: classical
        ? `Governs D1 house(s) [${governedHouses.join(', ')}] with coexisting roles [${coexistingRolesPreserved.join(', ')}]`
        : 'Lunar nodes do not hold classical Parashari sign ownership (PAL20).',
    });
  }

  const gate = evaluateSimpleQ04Gate({
    k01ToK07Bundle,
    dimensionId: q01DimId,
    indicatorKey: cat.indicatorKey,
    entityRef,
    evidenceIds: classical ? allGovEvidenceIds : [],
    rawNumericPresent: classical && governedHouses.length > 0,
    strictNonProvisional,
    usagePolicyTier,
    includePairClassifications: options.includePairClassifications,
  });

  const qir = buildQuantitativeIndicatorRecord({
    indexId: Q04_PAI_IMD_ID,
    dimensionId: q01DimId,
    spec: {
      indicatorKey: cat.indicatorKey,
      property: cat.property,
      scale: toN06CompatibleScale(cat.scale),
      normalizationMethodId: 'N06',
    },
    entityRef,
    gatingAudit: gate.audit,
    independenceAuditId: gate.independenceAudit.auditId,
    rawValue: classical ? governedHouses.length : null,
    normalizationContext: DEFAULT_N06_SATURATION_CONTEXT,
    limitations: [
      ...(classical
        ? [
            'House count is purely descriptive structural density; never awards equal authority points per house (PAL04).',
          ]
        : [
            'Rahu/Ketu classical sign lordship strictly non-applicable and non-fabricated (PAL20, PA-A25).',
          ]),
    ],
  });

  if (!classical) {
    qir.measurementState = 'not_applicable';
    qir.trustCeiling = 'usable';
    qir.formulaTrace = 'pal20_nodal_non_lordship:not_applicable';
  }

  const qdr = buildQ04NonAggregatableDimensionRecord({
    dimensionId: q01DimId,
    entityId: entityRef.id,
    property: cat.property,
    indicators: [qir],
    independenceAudit: gate.independenceAudit,
    usagePolicyTier,
    nonAggregatableReason:
      'PA-D01 preserves exact D1 governed houses and coexisting roles without universal house ranking.',
  });

  const limitations: string[] = [];
  if (!classical) {
    limitations.push('PAL20: Lunar node excluded from classical Parashari sign/house lordship.');
  } else if (governedHouses.length === 0) {
    limitations.push('D1 Bhavesha whole-sign lordship edges unavailable (missing Lagna/chart anchor).');
  }

  return {
    dimensionId: 'PA-D01',
    vectorSymbol: 'G',
    q01DimensionId: q01DimId,
    subject,
    isClassicalLordshipApplicable: classical,
    nodalNonLordshipGuardApplied: !classical,
    governanceInventory,
    coexistingRolesPreserved,
    descriptiveCounts: {
      distinctGovernedHousesCount: governedHouses.length,
      distinctFoundationalGovernanceRolesCount: foundationalCount,
      relevantConfigurationResponsibilitiesCount: relevantConfigCount,
      governanceRelationshipsInSelectedFrameCount: houseEdges.length,
    },
    objectiveHouseRelevanceEvaluations,
    universalHouseRankingBlocked: true,
    equalAuthorityPointsBlocked: true,
    q01DimensionRecord: qdr,
    q01IndicatorRecords: [qir],
    gatingAudit: gate.audit,
    trustCeiling: classical ? gate.audit.trustCeiling : 'usable',
    sourceEvidenceIds: allGovEvidenceIds,
    limitations,
    empiricalStatus: 'not_validated',
  };
}

// ============================================================================
// 3. PA-D02: Foundational Authority (F)
// ============================================================================

export function evaluateQ04PaD02FoundationalAuthority(
  k01ToK07Bundle: AnalyticalKernelK01ToK07Bundle,
  subject: Q04PlanetarySubject,
  paD01: Q04GovernanceAuthorityDimension,
  options: EvaluateQ04Options = {}
): Q04FoundationalAuthorityDimension {
  assertQ04EligiblePlanetarySubject(subject);
  ensureQ04RegistryRegistered();

  const strictNonProvisional = options.strictNonProvisional ?? false;
  const usagePolicyTier = options.usagePolicyTier ?? 'analytical';
  const entityRef = buildQ04EntityRef(subject);
  const pNode = planetNodeId(subject);
  const d1Edges = getD1QualifiedEdges(k01ToK07Bundle);
  const q01DimId = Q04_DIMENSION_TO_Q01_DIM_ID['PA-D02'];
  const cat = getQ04IndicatorCatalogEntry('foundational_governance_roles_count')!;

  const governedHouses = paD01.governanceInventory.map((g) => g.houseNumber);
  const holdsAscendantLordship =
    governedHouses.includes(1) ||
    d1Edges.some(
      (e) =>
        e.relationshipType === 'lagna_depends_on_lagnesh' &&
        e.targetEntityId === pNode
    );

  // H1 relationship refs: occupancy, aspect onto H1, lordship of H1, or conjunct Lagnesh
  const lagnaEdge = d1Edges.find((e) => e.relationshipType === 'lagna_depends_on_lagnesh');
  const lagneshNode = lagnaEdge?.targetEntityId ?? null;
  const h1Node = 'house:vedic_lahiri:H1';

  const firstHouseEdges = d1Edges.filter(
    (e) =>
      (e.sourceEntityId === pNode &&
        (e.targetEntityId === h1Node || e.targetEntityId === 'ascendant:Ascendant')) ||
      (e.targetEntityId === pNode &&
        (e.sourceEntityId === h1Node || e.sourceEntityId === 'ascendant:Ascendant')) ||
      (lagneshNode &&
        e.relationshipType === 'conjunct_in_d1_rashi_sign' &&
        e.sourceEntityId === pNode &&
        e.targetEntityId === lagneshNode)
  );
  const firstHouseRelationshipRefs = dedupeStrings(
    firstHouseEdges.map((e) => `${e.relationshipType}:${e.relationshipId}`)
  );

  const kendraGovernanceHouses = governedHouses.filter((h) => KENDRA_HOUSES.has(h));
  const trikonaGovernanceHouses = governedHouses.filter((h) => TRIKONA_HOUSES.has(h));

  // Foundational dependency responsibilities: disposes Ascendant, Moon, Sun, or Lagnesh
  const foundationalDependencyResponsibilities: string[] = [];
  const d1Frame = k01ToK07Bundle.k04Relational.dispositorAnalysis.frames['vedic_lahiri'];
  if (d1Frame) {
    if (d1Frame.directDispositorByEntity['ascendant:Ascendant'] === pNode) {
      foundationalDependencyResponsibilities.push('dispositor_of_ascendant_lagnesh');
    }
    if (d1Frame.directDispositorByEntity['planet:Moon'] === pNode) {
      foundationalDependencyResponsibilities.push('dispositor_of_moon_chandra_sign');
    }
    if (d1Frame.directDispositorByEntity['planet:Sun'] === pNode) {
      foundationalDependencyResponsibilities.push('dispositor_of_sun_surya_sign');
    }
    if (lagneshNode && d1Frame.directDispositorByEntity[lagneshNode] === pNode) {
      foundationalDependencyResponsibilities.push(`dispositor_of_lagnesh:${lagneshNode}`);
    }
  }
  // Stellar (Nakshatra) dependency of Ascendant / Moon / Sun
  const nakEdges = d1Edges.filter(
    (e) =>
      (e.relationshipType === 'lagna_depends_on_nakshatra_lord' ||
        e.relationshipType === 'disposited_by_nakshatra_lord') &&
      e.targetEntityId === pNode
  );
  for (const ne of nakEdges) {
    if (
      ne.sourceEntityId === 'ascendant:Ascendant' ||
      ne.sourceEntityId === 'planet:Moon' ||
      ne.sourceEntityId === 'planet:Sun'
    ) {
      foundationalDependencyResponsibilities.push(`nakshatra_lord_of:${ne.sourceEntityId}`);
    }
  }

  // Secondary Chandra & Surya reference roles (never mixed into primary D1 count!)
  const chandraReferenceRoles: string[] = [];
  const solarReferenceRoles: string[] = [];
  if (d1Frame?.directDispositorByEntity['planet:Moon'] === pNode) {
    chandraReferenceRoles.push('chandra_rashi_lord');
  }
  if (
    d1Edges.some(
      (e) =>
        e.sourceEntityId === pNode &&
        e.targetEntityId === 'planet:Moon' &&
        (e.family === 'aspect' || e.family === 'association')
    )
  ) {
    chandraReferenceRoles.push('direct_aspect_or_association_with_moon');
  }
  if (d1Frame?.directDispositorByEntity['planet:Sun'] === pNode) {
    solarReferenceRoles.push('surya_rashi_lord');
  }
  if (
    d1Edges.some(
      (e) =>
        e.sourceEntityId === pNode &&
        e.targetEntityId === 'planet:Sun' &&
        (e.family === 'aspect' || e.family === 'association')
    )
  ) {
    solarReferenceRoles.push('direct_aspect_or_association_with_sun');
  }

  // D9 foundational responsibilities (strictly isolated in D9 frame)
  const d9FoundationalResponsibilities: string[] = [];
  const d9Edges = (k01ToK07Bundle.k04Relational.nig.edgeIdsByFrame['vedic_lahiri:D9'] ?? [])
    .map((id) => k01ToK07Bundle.k04Relational.nig.edgesById[id])
    .filter((e): e is NigRelationshipEdge => Boolean(e) && e.qualificationStatus !== 'blocked');
  for (const e of d9Edges) {
    if (e.sourceEntityId === pNode || e.targetEntityId === pNode) {
      if (
        e.relationshipType === 'lagna_depends_on_lagnesh' ||
        e.targetEntityId === 'house:vedic_lahiri:D9:H1' ||
        e.targetEntityId === 'ascendant:Ascendant'
      ) {
        d9FoundationalResponsibilities.push(`${e.relationshipType}:${e.relationshipId}`);
      }
    }
  }
  const d9Frame = k01ToK07Bundle.k04Relational.dispositorAnalysis.frames['vedic_lahiri:D9'];
  if (d9Frame?.directDispositorByEntity['ascendant:Ascendant'] === pNode) {
    d9FoundationalResponsibilities.push('d9_lagna_dispositor');
  }

  // Foundational configurations
  const foundationalConfigurationRefs = dedupeStrings(
    k01ToK07Bundle.k05Interaction.configurationIntegrityRecords
      .filter(
        (cfg) =>
          cfg.qualification.result !== false &&
          cfg.participantCondition.participants.some((pt) => pt.entityId === pNode) &&
          (cfg.name.toLowerCase().includes('lagna') ||
            cfg.name.toLowerCase().includes('kendra') ||
            cfg.name.toLowerCase().includes('raja') ||
            cfg.name.toLowerCase().includes('panch') ||
            (lagneshNode &&
              cfg.participantCondition.participants.some((pt) => pt.entityId === lagneshNode)))
      )
      .map((cfg) => cfg.configurationEntityId)
  );

  // Distinct primary D1 foundational roles count (bounded cleanly, zero PHI/AHI mixing)
  const primaryRoleKeys = new Set<string>();
  if (holdsAscendantLordship) primaryRoleKeys.add('lagnesh');
  for (const h of kendraGovernanceHouses) primaryRoleKeys.add(`kendra_H${h}`);
  for (const h of trikonaGovernanceHouses) primaryRoleKeys.add(`trikona_H${h}`);
  for (const r of foundationalDependencyResponsibilities) primaryRoleKeys.add(r);
  if (
    firstHouseEdges.some(
      (e) =>
        e.sourceEntityId === pNode &&
        (e.relationshipType === 'occupies_whole_sign_house' ||
          e.relationshipType === 'parashari_house_drishti')
    )
  ) {
    primaryRoleKeys.add('h1_direct_occupancy_or_aspect');
  }

  const evidenceIds = collectSubjectNatalEvidenceIds(k01ToK07Bundle, subject, [
    ...firstHouseEdges.flatMap((e) => e.originalEvidenceIds),
    ...paD01.sourceEvidenceIds,
  ]);

  const gate = evaluateSimpleQ04Gate({
    k01ToK07Bundle,
    dimensionId: q01DimId,
    indicatorKey: cat.indicatorKey,
    entityRef,
    evidenceIds,
    rawNumericPresent: evidenceIds.length > 0,
    strictNonProvisional,
    usagePolicyTier,
    includePairClassifications: options.includePairClassifications,
  });

  const qir = buildQuantitativeIndicatorRecord({
    indexId: Q04_PAI_IMD_ID,
    dimensionId: q01DimId,
    spec: {
      indicatorKey: cat.indicatorKey,
      property: cat.property,
      scale: toN06CompatibleScale(cat.scale),
      normalizationMethodId: 'N06',
    },
    entityRef,
    gatingAudit: gate.audit,
    independenceAuditId: gate.independenceAudit.auditId,
    rawValue: evidenceIds.length > 0 ? primaryRoleKeys.size : null,
    normalizationContext: DEFAULT_N06_SATURATION_CONTEXT,
    limitations: [
      'PAL01: Foundational authority computed without consuming scalar PHI or Q03 AHI.',
    ],
  });

  const qdr = buildQ04NonAggregatableDimensionRecord({
    dimensionId: q01DimId,
    entityId: entityRef.id,
    property: cat.property,
    indicators: [qir],
    independenceAudit: gate.independenceAudit,
    usagePolicyTier,
    nonAggregatableReason:
      'PA-D02 preserves D1 foundational roles separate from Chandra/Surya/D9 frames and planetary health.',
  });

  return {
    dimensionId: 'PA-D02',
    vectorSymbol: 'F',
    q01DimensionId: q01DimId,
    subject,
    holdsAscendantLordship,
    firstHouseRelationshipRefs,
    kendraGovernanceHouses,
    trikonaGovernanceHouses,
    foundationalDependencyResponsibilities: dedupeStrings(foundationalDependencyResponsibilities),
    chandraReferenceRoles: dedupeStrings(chandraReferenceRoles),
    solarReferenceRoles: dedupeStrings(solarReferenceRoles),
    d9FoundationalResponsibilities: dedupeStrings(d9FoundationalResponsibilities),
    foundationalConfigurationRefs,
    primaryVsAlternativeFramesSeparated: true,
    authorityIndependentOfPhi: true,
    multipliedByPhiBlocked: true,
    q01DimensionRecord: qdr,
    q01IndicatorRecords: [qir],
    gatingAudit: gate.audit,
    trustCeiling: gate.audit.trustCeiling,
    sourceEvidenceIds: evidenceIds,
    limitations: [],
    empiricalStatus: 'not_validated',
  };
}

// ============================================================================
// 4. PA-D03: Positional & Direct Influence (I)
// ============================================================================

function mapEdgeToMechanismKind(edge: NigRelationshipEdge): Q04DirectInfluenceMechanismKind | null {
  switch (edge.family) {
    case 'occupancy':
      return 'occupancy';
    case 'governance':
      return 'governance';
    case 'association':
      return 'association';
    case 'aspect':
      return 'aspect';
    case 'dependency':
      return 'dependency';
    case 'modification':
      return 'modification';
    default:
      return null;
  }
}

export function evaluateQ04PaD03DirectInfluence(
  k01ToK07Bundle: AnalyticalKernelK01ToK07Bundle,
  subject: Q04PlanetarySubject,
  options: EvaluateQ04Options = {}
): Q04DirectInfluenceDimension {
  assertQ04EligiblePlanetarySubject(subject);
  ensureQ04RegistryRegistered();

  const strictNonProvisional = options.strictNonProvisional ?? false;
  const usagePolicyTier = options.usagePolicyTier ?? 'analytical';
  const entityRef = buildQ04EntityRef(subject);
  const pNode = planetNodeId(subject);
  const d1Edges = getD1QualifiedEdges(k01ToK07Bundle);
  const q01DimId = Q04_DIMENSION_TO_Q01_DIM_ID['PA-D03'];
  const cat = getQ04IndicatorCatalogEntry('direct_influence_unique_target_count')!;

  const occupiedHouses: Array<{ house: number; frame: CanonicalEvidenceFrame }> = [];
  for (const edge of d1Edges) {
    if (
      edge.sourceEntityId === pNode &&
      edge.relationshipType === 'occupies_whole_sign_house'
    ) {
      const h = parseHouseNumberFromId(edge.targetEntityId);
      if (h !== null && !occupiedHouses.some((o) => o.house === h && o.frame === 'vedic_lahiri')) {
        occupiedHouses.push({ house: h, frame: 'vedic_lahiri' });
      }
    }
  }
  occupiedHouses.sort((a, b) => a.house - b.house);

  // Track mutual/reciprocal pairs explicitly (only when bidirectional edges exist for the same mechanism)
  const edgeDirIndex = new Set(
    d1Edges.map((e) => `${e.family}|${e.sourceEntityId}->${e.targetEntityId}`)
  );

  const directRelationships: Q04DirectInfluenceRelationshipRecord[] = [];
  const seenRelIds = new Set<string>();
  const semanticBreakdownByMechanism: Record<Q04DirectInfluenceMechanismKind, number> = {
    occupancy: 0,
    governance: 0,
    association: 0,
    aspect: 0,
    dependency: 0,
    modification: 0,
  };
  const directTargetR1Set = new Set<string>();

  for (const edge of d1Edges) {
    const mechanismKind = mapEdgeToMechanismKind(edge);
    if (!mechanismKind) continue;

    // Outgoing direct influence from pNode, OR incoming dependency (reverse authority: entity depends on pNode),
    // OR modification/association where pNode is source or target
    const isOutgoing = edge.sourceEntityId === pNode;
    const isReverseDependency =
      edge.family === 'dependency' && edge.targetEntityId === pNode && edge.sourceEntityId !== pNode;
    const isIncomingAssociationOrMod =
      (edge.family === 'association' || edge.family === 'modification') &&
      edge.targetEntityId === pNode;

    if (!isOutgoing && !isReverseDependency && !isIncomingAssociationOrMod) continue;
    if (seenRelIds.has(edge.relationshipId)) continue;
    seenRelIds.add(edge.relationshipId);

    const hasExplicitReciprocal =
      edge.sourceEntityId !== edge.targetEntityId &&
      edgeDirIndex.has(`${edge.family}|${edge.targetEntityId}->${edge.sourceEntityId}`);

    const direction: Q04DirectInfluenceRelationshipRecord['direction'] = hasExplicitReciprocal
      ? 'reciprocal'
      : 'directed';

    const targetEntityId =
      edge.sourceEntityId === pNode ? edge.targetEntityId : edge.sourceEntityId;

    // Direct influence target R1(p): targets directly acted upon by p (or directly depending on p)
    if (targetEntityId !== pNode) {
      directTargetR1Set.add(targetEntityId);
    }

    semanticBreakdownByMechanism[mechanismKind] += 1;
    directRelationships.push({
      relationshipId: edge.relationshipId,
      sourceEntityId: edge.sourceEntityId,
      targetEntityId: edge.targetEntityId,
      direction,
      mechanismKind,
      frame: 'vedic_lahiri',
      applicableConditionSummary: `${edge.relationshipType} (${edge.qualificationStatus})`,
      methodology: edge.methodology,
      evidenceIds: dedupeStrings(edge.originalEvidenceIds),
    });
  }

  directRelationships.sort((a, b) => a.relationshipId.localeCompare(b.relationshipId));

  const evidenceIds = collectSubjectNatalEvidenceIds(
    k01ToK07Bundle,
    subject,
    directRelationships.flatMap((r) => r.evidenceIds)
  );

  const gate = evaluateSimpleQ04Gate({
    k01ToK07Bundle,
    dimensionId: q01DimId,
    indicatorKey: cat.indicatorKey,
    entityRef,
    evidenceIds,
    rawNumericPresent: evidenceIds.length > 0,
    strictNonProvisional,
    usagePolicyTier,
    includePairClassifications: options.includePairClassifications,
  });

  const qir = buildQuantitativeIndicatorRecord({
    indexId: Q04_PAI_IMD_ID,
    dimensionId: q01DimId,
    spec: {
      indicatorKey: cat.indicatorKey,
      property: cat.property,
      scale: toN06CompatibleScale(cat.scale),
      normalizationMethodId: 'N06',
    },
    entityRef,
    gatingAudit: gate.audit,
    independenceAuditId: gate.independenceAudit.auditId,
    rawValue: evidenceIds.length > 0 ? directTargetR1Set.size : null,
    normalizationContext: DEFAULT_N06_SATURATION_CONTEXT,
    limitations: [
      'PAL09: Direction preserved explicitly; reciprocal influence only when explicit bidirectional rule exists.',
    ],
  });

  const qdr = buildQ04NonAggregatableDimensionRecord({
    dimensionId: q01DimId,
    entityId: entityRef.id,
    property: cat.property,
    indicators: [qir],
    independenceAudit: gate.independenceAudit,
    usagePolicyTier,
    nonAggregatableReason:
      'PA-D03 separates direct influence R1(p) across 6 explicit mechanisms from indirect reach R(p).',
  });

  return {
    dimensionId: 'PA-D03',
    vectorSymbol: 'I',
    q01DimensionId: q01DimId,
    subject,
    occupiedHouses,
    directRelationships,
    semanticBreakdownByMechanism,
    reciprocalInferredMerelyFromConnectivityBlocked: true,
    q01DimensionRecord: qdr,
    q01IndicatorRecords: [qir],
    gatingAudit: gate.audit,
    trustCeiling: gate.audit.trustCeiling,
    sourceEvidenceIds: evidenceIds,
    limitations: [],
    empiricalStatus: 'not_validated',
  };
}

// ============================================================================
// 5. PA-D04: Dispositional Authority (D) — Reverse Authority + Q02-R02 Cores
// ============================================================================

function computeReverseBfsDepthAndDependents(
  edges: Array<{ dependent: string; dispositor: string }>,
  targetDispositor: string
): {
  directDependents: string[];
  distinctIndirectDependents: string[];
  maxQualifiedDepth: number | null;
} {
  const revAdj = new Map<string, Set<string>>();
  for (const e of edges) {
    if (e.dependent === e.dispositor) continue;
    if (!revAdj.has(e.dispositor)) revAdj.set(e.dispositor, new Set());
    revAdj.get(e.dispositor)!.add(e.dependent);
  }

  const directSet = new Set(revAdj.get(targetDispositor) ?? []);
  const visited = new Set<string>([targetDispositor]);
  const indirectSet = new Set<string>();
  const queue: Array<{ id: string; depth: number }> = [];

  for (const d of Array.from(directSet).sort((a, b) => a.localeCompare(b))) {
    visited.add(d);
    queue.push({ id: d, depth: 1 });
  }

  let maxDepth = directSet.size > 0 ? 1 : 0;
  while (queue.length > 0) {
    const cur = queue.shift()!;
    maxDepth = Math.max(maxDepth, cur.depth);
    for (const nxt of Array.from(revAdj.get(cur.id) ?? []).sort((a, b) => a.localeCompare(b))) {
      if (!visited.has(nxt)) {
        visited.add(nxt);
        if (!directSet.has(nxt)) indirectSet.add(nxt);
        queue.push({ id: nxt, depth: cur.depth + 1 });
      }
    }
  }

  return {
    directDependents: Array.from(directSet).sort((a, b) => a.localeCompare(b)),
    distinctIndirectDependents: Array.from(indirectSet).sort((a, b) => a.localeCompare(b)),
    maxQualifiedDepth: edges.length > 0 ? maxDepth : null,
  };
}

export function evaluateQ04PaD04DispositionalAuthority(
  k01ToK07Bundle: AnalyticalKernelK01ToK07Bundle,
  subject: Q04PlanetarySubject,
  options: EvaluateQ04Options = {}
): Q04DispositionalAuthorityDimension {
  assertQ04EligiblePlanetarySubject(subject);
  ensureQ04RegistryRegistered();

  const strictNonProvisional = options.strictNonProvisional ?? false;
  const usagePolicyTier = options.usagePolicyTier ?? 'analytical';
  const entityRef = buildQ04EntityRef(subject);
  const pNode = planetNodeId(subject);
  const d1Edges = getD1QualifiedEdges(k01ToK07Bundle);
  const q01DimId = Q04_DIMENSION_TO_Q01_DIM_ID['PA-D04'];
  const cat = getQ04IndicatorCatalogEntry('dispositional_dependents_distinct_count')!;

  const d1Frame = k01ToK07Bundle.k04Relational.dispositorAnalysis.frames['vedic_lahiri'];
  const subjProfile = d1Frame?.subjectProfiles[subject];

  // Build sign dispositor reverse projection edges from NIG (authoritative for Ascendant + 9 planets)
  const signDepEdges = d1Edges
    .filter(
      (e) =>
        e.family === 'dependency' &&
        (e.relationshipType === 'disposited_by_sign_lord' ||
          e.relationshipType === 'lagna_depends_on_lagnesh')
    )
    .map((e) => ({ dependent: e.sourceEntityId, dispositor: e.targetEntityId }));

  const signBfs = computeReverseBfsDepthAndDependents(signDepEdges, pNode);

  // Also merge K04 Dispositor profile breadth if any extra upstream dependents exist
  const directDependents = dedupeStrings([
    ...signBfs.directDependents,
    ...(subjProfile?.properties.breadth.directDependentEntityIds ?? []).filter((x) => x !== pNode),
  ]);
  const directSet = new Set(directDependents);
  const distinctIndirectDependents = dedupeStrings([
    ...signBfs.distinctIndirectDependents,
    ...(subjProfile?.properties.breadth.totalUpstreamDependentEntityIds ?? []).filter(
      (x) => x !== pNode && !directSet.has(x)
    ),
  ]);

  // Collective core membership from K06 (§21, Q02-R02)
  const matchingCore: CollectivePlanetaryCoreRecord | undefined =
    k01ToK07Bundle.k06Structural.natalStructuralSignature.dependencyArchitecture.collectivePlanetaryCores.find(
      (c) => c.memberEntities.includes(pNode)
    );

  const memberSet = new Set(matchingCore?.memberEntities ?? []);
  const externalOutgoing = matchingCore
    ? d1Edges
        .filter(
          (e) =>
            e.family === 'dependency' &&
            e.relationshipType === 'disposited_by_sign_lord' &&
            memberSet.has(e.sourceEntityId) &&
            !memberSet.has(e.targetEntityId)
        )
        .map((e) => e.targetEntityId)
    : [];

  const collectiveCoreMembership = matchingCore
    ? {
        inCollectiveCore: true,
        sccId: matchingCore.sccId,
        coreMembers: [...matchingCore.memberEntities].sort((a, b) => a.localeCompare(b)),
        internalDependencies: matchingCore.internalCycleEdges.map(
          (ed) => `${ed.fromEntityId}->${ed.toEntityId}`
        ),
        externalIncomingDependencies: [...matchingCore.externalInboundDependents],
        externalOutgoingDependencies: dedupeStrings(externalOutgoing),
      }
    : {
        inCollectiveCore: false,
        sccId: null,
        coreMembers: [],
        internalDependencies: [],
        externalIncomingDependencies: [],
        externalOutgoingDependencies: [],
      };

  // Stellar (Nakshatra) reverse dispositor graph
  const stellarDepEdges = d1Edges
    .filter(
      (e) =>
        e.family === 'dependency' &&
        (e.relationshipType === 'disposited_by_nakshatra_lord' ||
          e.relationshipType === 'lagna_depends_on_nakshatra_lord')
    )
    .map((e) => ({ dependent: e.sourceEntityId, dispositor: e.targetEntityId }));

  const stellarBfs = computeReverseBfsDepthAndDependents(stellarDepEdges, pNode);

  // Distinct union across sign & stellar dispositional dependents
  const totalDistinctDependents = dedupeStrings([
    ...directDependents,
    ...distinctIndirectDependents,
    ...stellarBfs.directDependents,
    ...stellarBfs.distinctIndirectDependents,
  ]);

  const evidenceIds = collectSubjectNatalEvidenceIds(k01ToK07Bundle, subject, [
    ...(subjProfile?.sourceEvidenceIds ?? []),
    ...d1Edges
      .filter(
        (e) =>
          e.family === 'dependency' &&
          (e.targetEntityId === pNode || e.sourceEntityId === pNode)
      )
      .flatMap((e) => e.originalEvidenceIds),
  ]);

  const gate = evaluateSimpleQ04Gate({
    k01ToK07Bundle,
    dimensionId: q01DimId,
    indicatorKey: cat.indicatorKey,
    entityRef,
    evidenceIds,
    rawNumericPresent: evidenceIds.length > 0,
    strictNonProvisional,
    usagePolicyTier,
    includePairClassifications: options.includePairClassifications,
  });

  const qir = buildQuantitativeIndicatorRecord({
    indexId: Q04_PAI_IMD_ID,
    dimensionId: q01DimId,
    spec: {
      indicatorKey: cat.indicatorKey,
      property: cat.property,
      scale: toN06CompatibleScale(cat.scale),
      normalizationMethodId: 'N06',
    },
    entityRef,
    gatingAudit: gate.audit,
    independenceAuditId: gate.independenceAudit.auditId,
    rawValue: evidenceIds.length > 0 ? totalDistinctDependents.length : null,
    normalizationContext: DEFAULT_N06_SATURATION_CONTEXT,
    limitations: [
      'PAL11/PAL12/Q02-R02: Collective SCC core authority is non-duplicated across members; weak dispositor condition does not auto-cancel authority.',
    ],
  });

  const qdr = buildQ04NonAggregatableDimensionRecord({
    dimensionId: q01DimId,
    entityId: entityRef.id,
    property: cat.property,
    indicators: [qir],
    independenceAudit: gate.independenceAudit,
    usagePolicyTier,
    nonAggregatableReason:
      'PA-D04 distinguishes sign dispositor dependents, stellar dependents, and SCC collective cores.',
  });

  return {
    dimensionId: 'PA-D04',
    vectorSymbol: 'D',
    q01DimensionId: q01DimId,
    subject,
    signDispositionalGraph: {
      directDependents,
      distinctIndirectDependents,
      maxQualifiedDepth: signBfs.maxQualifiedDepth,
      terminalBasinMembership:
        subjProfile?.properties.depth.isTerminalSinkMember ?? false,
      terminalBasinSize:
        subjProfile && subjProfile.properties.concentration.terminalBasinSize > 0
          ? subjProfile.properties.concentration.terminalBasinSize
          : null,
      collectiveCoreMembership,
    },
    stellarDispositionalGraph: {
      directStellarDependents: stellarBfs.directDependents,
      distinctIndirectStellarDependents: stellarBfs.distinctIndirectDependents,
      maxQualifiedStellarDepth: stellarBfs.maxQualifiedDepth,
    },
    directionConventionExplicit: 'planet_to_dispositor_vs_reverse_authority_projection',
    collectiveAuthorityNotDuplicatedAcrossMembers: true,
    constraintOnDispositorDoesNotAutoReduceAuthority: true,
    q01DimensionRecord: qdr,
    q01IndicatorRecords: [qir],
    gatingAudit: gate.audit,
    trustCeiling: gate.audit.trustCeiling,
    sourceEvidenceIds: evidenceIds,
    limitations: [],
    empiricalStatus: 'not_validated',
  };
}

// ============================================================================
// 6. PA-D05: Indirect Influence & Reach (R) + Navigable InfluenceFootprintRecord
// ============================================================================

function runBoundedReachabilityProjection(params: {
  projectionId: string;
  frame: CanonicalEvidenceFrame;
  direction: 'outgoing_authority_projection' | 'incoming_dependency_projection';
  eligibleEdgeTypes: string[];
  adjacency: Record<string, string[]>;
  universeNodes: string[];
  startNode: string;
  maxDepthK: number;
}): Q04ReachabilityRecord {
  const universeSet = new Set(params.universeNodes);
  const directTargets = dedupeStrings(
    (params.adjacency[params.startNode] ?? []).filter(
      (n) => n !== params.startNode && universeSet.has(n)
    )
  );

  const visited = new Set<string>([params.startNode]);
  const reachableWithinK = new Set<string>();
  const queue: Array<{ id: string; depth: number }> = [{ id: params.startNode, depth: 0 }];
  let cycleEncountered = false;
  let depthLimitTruncated = false;

  while (queue.length > 0) {
    const cur = queue.shift()!;
    const neighbors = [...(params.adjacency[cur.id] ?? [])].sort((a, b) => a.localeCompare(b));
    if (cur.depth >= params.maxDepthK) {
      if (neighbors.some((n) => !visited.has(n))) {
        depthLimitTruncated = true;
      }
      continue;
    }
    for (const nxt of neighbors) {
      if (nxt === params.startNode) {
        cycleEncountered = true;
        continue;
      }
      if (!visited.has(nxt)) {
        visited.add(nxt);
        if (universeSet.has(nxt)) {
          reachableWithinK.add(nxt);
        }
        queue.push({ id: nxt, depth: cur.depth + 1 });
      } else {
        cycleEncountered = true;
      }
    }
  }

  const r1Set = new Set(directTargets);
  const boundedTargetsWithinKRleK = Array.from(reachableWithinK).sort((a, b) => a.localeCompare(b));
  const indirectTargetsRIndirect = boundedTargetsWithinKRleK.filter((n) => !r1Set.has(n));

  // Source excluded from eligible target universe so reachRatio stays in [0, 1] cleanly
  const targetUniverse = params.universeNodes.filter((n) => n !== params.startNode);
  const declaredUniverseSizeU = targetUniverse.length > 0 ? targetUniverse.length : null;
  const reachRatio =
    declaredUniverseSizeU !== null && declaredUniverseSizeU > 0
      ? round6(indirectTargetsRIndirect.length / declaredUniverseSizeU)
      : null;

  const truncated = cycleEncountered || depthLimitTruncated;
  const truncationReasons: string[] = [];
  if (cycleEncountered) truncationReasons.push('cycle_revisit_blocked_at_visited_node');
  if (depthLimitTruncated) truncationReasons.push(`bounded_at_max_depth_k_${params.maxDepthK}`);

  return {
    projectionId: params.projectionId,
    frame: params.frame,
    direction: params.direction,
    eligibleEdgeTypes: params.eligibleEdgeTypes,
    maxDepthK: params.maxDepthK,
    directTargetsR1: directTargets,
    boundedTargetsWithinKRleK,
    indirectTargetsRIndirect,
    declaredUniverseSizeU,
    sourceIncludedInUniverse: false,
    reachRatio,
    truncated,
    truncationReason: truncationReasons.length > 0 ? truncationReasons.join('; ') : null,
    topologicalReachNotAstrologicalEffectMagnitude: true,
  };
}

function buildReverseProjectionAdjacency(
  graph: K06ProjectionGraph
): Record<string, string[]> {
  return graph.reverseAdjacency;
}

export function evaluateQ04PaD05IndirectInfluence(
  k01ToK07Bundle: AnalyticalKernelK01ToK07Bundle,
  subject: Q04PlanetarySubject,
  paD01: Q04GovernanceAuthorityDimension,
  paD02: Q04FoundationalAuthorityDimension,
  paD03: Q04DirectInfluenceDimension,
  paD04: Q04DispositionalAuthorityDimension,
  options: EvaluateQ04Options = {}
): Q04IndirectInfluenceDimension {
  assertQ04EligiblePlanetarySubject(subject);
  ensureQ04RegistryRegistered();

  const strictNonProvisional = options.strictNonProvisional ?? false;
  const usagePolicyTier = options.usagePolicyTier ?? 'analytical';
  const entityRef = buildQ04EntityRef(subject);
  const pNode = planetNodeId(subject);
  const d1Edges = getD1QualifiedEdges(k01ToK07Bundle);
  const q01DimId = Q04_DIMENSION_TO_Q01_DIM_ID['PA-D05'];
  const cat = getQ04IndicatorCatalogEntry('bounded_indirect_reach_ratio')!;

  const p08 = k01ToK07Bundle.k04Relational.p08InfluenceFootprint.subjectFootprints[subject];
  const footprintRecords: Q04InfluenceFootprintRecord[] = [];
  const seenFootprintKeys = new Set<string>();

  const pushFootprint = (rec: Omit<Q04InfluenceFootprintRecord, 'footprintId'>) => {
    const key = `${rec.relationshipFamily}|${rec.direction}|${rec.reachKind}|${rec.frame}|${rec.targetEntityId}|${rec.mechanism}`;
    if (seenFootprintKeys.has(key)) return;
    seenFootprintKeys.add(key);
    footprintRecords.push({
      footprintId: buildStableQ04Id('q04fp', [subject, key]),
      ...rec,
    });
  };

  // 1. Direct & foundational records from D1 edges
  for (const rel of paD03.directRelationships) {
    const target = rel.sourceEntityId === pNode ? rel.targetEntityId : rel.sourceEntityId;
    let family: Q04FootprintRelationshipFamily = 'qualified_modifications';
    let dir: Q04InfluenceFootprintRecord['direction'] =
      rel.direction === 'reciprocal'
        ? 'reciprocal'
        : rel.sourceEntityId === pNode
        ? 'outgoing'
        : 'incoming';

    if (rel.mechanismKind === 'occupancy') family = 'houses_occupied';
    else if (rel.mechanismKind === 'governance') family = 'houses_governed';
    else if (rel.mechanismKind === 'aspect') {
      family = target.startsWith('house:') ? 'houses_aspected' : 'planets_associated';
    } else if (rel.mechanismKind === 'association') {
      family = 'planets_associated';
    } else if (rel.mechanismKind === 'dependency') {
      if (rel.applicableConditionSummary.includes('nakshatra')) {
        family = 'stellar_relationships';
      } else if (rel.targetEntityId === pNode) {
        family = 'planets_disposed';
        dir = 'outgoing'; // Reverse authority projection: target depends on pNode
      } else {
        continue;
      }
    }

    pushFootprint({
      sourcePlanet: subject,
      targetEntityId: target,
      relationshipFamily: family,
      direction: dir,
      reachKind: 'direct',
      frame: 'vedic_lahiri',
      mechanism: rel.applicableConditionSummary,
      pathwayRefs: [rel.relationshipId],
      evidenceIds: rel.evidenceIds,
      qualificationState: 'true',
      dependabilityCeiling: paD03.trustCeiling,
      applicableModificationRefs: [],
      contextualRelevanceSummary: null,
    });
  }

  // 2. Indirect dispositional dependents (PAL08)
  for (const indDep of paD04.signDispositionalGraph.distinctIndirectDependents) {
    pushFootprint({
      sourcePlanet: subject,
      targetEntityId: indDep,
      relationshipFamily: 'planets_depending_indirectly',
      direction: 'outgoing',
      reachKind: 'indirect',
      frame: 'vedic_lahiri',
      mechanism: 'indirect_sign_dispositor_authority',
      pathwayRefs: [`dispositor_upstream:${indDep}->${pNode}`],
      evidenceIds: paD04.sourceEvidenceIds.slice(0, 6),
      qualificationState: 'true',
      dependabilityCeiling: paD04.trustCeiling,
      applicableModificationRefs: [],
      contextualRelevanceSummary: null,
    });
  }

  // 3. Stellar dependents
  for (const stDep of paD04.stellarDispositionalGraph.directStellarDependents) {
    pushFootprint({
      sourcePlanet: subject,
      targetEntityId: stDep,
      relationshipFamily: 'stellar_relationships',
      direction: 'outgoing',
      reachKind: 'direct',
      frame: 'vedic_lahiri',
      mechanism: 'nakshatra_dispositor_authority',
      pathwayRefs: [`stellar_dep:${stDep}->${pNode}`],
      evidenceIds: paD04.sourceEvidenceIds.slice(0, 4),
      qualificationState: 'true',
      dependabilityCeiling: paD04.trustCeiling,
      applicableModificationRefs: [],
      contextualRelevanceSummary: null,
    });
  }

  // 4. Foundational roles
  if (paD02.holdsAscendantLordship) {
    pushFootprint({
      sourcePlanet: subject,
      targetEntityId: 'ascendant:Ascendant',
      relationshipFamily: 'foundational_roles',
      direction: 'outgoing',
      reachKind: 'direct',
      frame: 'vedic_lahiri',
      mechanism: 'lagnesh_foundational_governance',
      pathwayRefs: paD02.firstHouseRelationshipRefs,
      evidenceIds: paD02.sourceEvidenceIds.slice(0, 4),
      qualificationState: 'true',
      dependabilityCeiling: paD02.trustCeiling,
      applicableModificationRefs: [],
      contextualRelevanceSummary: 'primary_lagnesh_anchor',
    });
  }

  // 5. Configuration participation (qualified only; unqualified excluded)
  for (const cfg of k01ToK07Bundle.k05Interaction.configurationIntegrityRecords) {
    if (cfg.qualification.result === false) continue;
    if (!cfg.participantCondition.participants.some((pt) => pt.entityId === pNode)) continue;
    const qualEval = k01ToK07Bundle.k05Interaction.qualificationRecords.evaluations.find(
      (ev) => ev.qualificationId === cfg.qualification.qualificationId
    );
    pushFootprint({
      sourcePlanet: subject,
      targetEntityId: cfg.configurationEntityId,
      relationshipFamily: 'configuration_participation',
      direction: 'collective',
      reachKind: 'direct',
      frame: (cfg.chartFrame as CanonicalEvidenceFrame) || 'vedic_lahiri',
      mechanism: cfg.configurationType,
      pathwayRefs: [cfg.qualification.qualificationId],
      evidenceIds: dedupeStrings(
        qualEval?.qualifyingEvidenceIds ?? qualEval?.sourceEvidenceIds ?? []
      ),
      qualificationState: cfg.qualification.result === true ? 'true' : 'indeterminate',
      dependabilityCeiling: paD01.trustCeiling,
      applicableModificationRefs: cfg.applicableModifications,
      contextualRelevanceSummary: cfg.structuralSignificance.emergentCategory,
    });
  }

  // 6. Cross-divisional responsibilities (D9/D10/etc. explicitly frame-isolated)
  for (const link of p08?.crossDivisionalRelationships ?? []) {
    pushFootprint({
      sourcePlanet: subject,
      targetEntityId: link.counterpartyEntityId,
      relationshipFamily: 'divisional_responsibilities',
      direction: link.directionRole,
      reachKind: 'direct',
      frame: (link.chartFrame as CanonicalEvidenceFrame) || 'vedic_lahiri',
      mechanism: link.relationshipType,
      pathwayRefs: [link.relationshipId],
      evidenceIds: link.originalEvidenceIds,
      qualificationState: 'true',
      dependabilityCeiling: paD03.trustCeiling,
      applicableModificationRefs: [],
      contextualRelevanceSummary: `frame_isolated:${link.chartFrame}`,
    });
  }

  // 7. Bounded graph reachability across 3 K06 D1 projections (cycle-safe, maxDepthK=3)
  const k06Proj = k01ToK07Bundle.k06Structural.projections;
  const domainReach = runBoundedReachabilityProjection({
    projectionId: 'domain_influence',
    frame: 'vedic_lahiri',
    direction: 'outgoing_authority_projection',
    eligibleEdgeTypes: [...k06Proj.domain_influence.eligibleRelationshipTypes],
    adjacency: k06Proj.domain_influence.adjacency,
    universeNodes: k06Proj.domain_influence.nodeIds,
    startNode: pNode,
    maxDepthK: 3,
  });

  // Reverse dispositor projection gives upstream authority reach (who depends on pNode directly or indirectly)
  const dispositorAuthorityReach = runBoundedReachabilityProjection({
    projectionId: 'dispositor_reverse_authority',
    frame: 'vedic_lahiri',
    direction: 'incoming_dependency_projection',
    eligibleEdgeTypes: [...k06Proj.dispositor.eligibleRelationshipTypes],
    adjacency: buildReverseProjectionAdjacency(k06Proj.dispositor),
    universeNodes: k06Proj.dispositor.nodeIds,
    startNode: pNode,
    maxDepthK: 4,
  });

  // Combined multi-hop D1 projection (governance + domain_influence + reverse dispositor)
  const combinedAdj: Record<string, Set<string>> = {};
  const combinedNodes = new Set<string>([
    ...k06Proj.domain_influence.nodeIds,
    ...k06Proj.dispositor.nodeIds,
  ]);
  for (const n of combinedNodes) combinedAdj[n] = new Set();
  for (const [u, vs] of Object.entries(k06Proj.domain_influence.adjacency)) {
    for (const v of vs) combinedAdj[u]?.add(v);
  }
  for (const [u, vs] of Object.entries(k06Proj.dispositor.reverseAdjacency)) {
    for (const v of vs) combinedAdj[u]?.add(v);
  }
  const combinedAdjFlat: Record<string, string[]> = {};
  for (const n of combinedNodes) {
    combinedAdjFlat[n] = Array.from(combinedAdj[n]).sort((a, b) => a.localeCompare(b));
  }
  const combinedMultiHopReach = runBoundedReachabilityProjection({
    projectionId: 'k04_bounded_multi_hop_d1_projection',
    frame: 'vedic_lahiri',
    direction: 'outgoing_authority_projection',
    eligibleEdgeTypes: [
      ...k06Proj.domain_influence.eligibleRelationshipTypes,
      ...k06Proj.dispositor.eligibleRelationshipTypes,
    ],
    adjacency: combinedAdjFlat,
    universeNodes: Array.from(combinedNodes).sort((a, b) => a.localeCompare(b)),
    startNode: pNode,
    maxDepthK: 3,
  });

  // Ensure any indirect reach targets beyond R1 appear in navigable footprint
  for (const rInd of combinedMultiHopReach.indirectTargetsRIndirect) {
    if (!footprintRecords.some((fp) => fp.targetEntityId === rInd)) {
      pushFootprint({
        sourcePlanet: subject,
        targetEntityId: rInd,
        relationshipFamily: 'planets_depending_indirectly',
        direction: 'outgoing',
        reachKind: 'indirect',
        frame: 'vedic_lahiri',
        mechanism: 'bounded_multi_hop_d1_reachability',
        pathwayRefs: [`bounded_reach:${pNode}->${rInd}`],
        evidenceIds: paD03.sourceEvidenceIds.slice(0, 4),
        qualificationState: 'true',
        dependabilityCeiling: paD03.trustCeiling,
        applicableModificationRefs: [],
        contextualRelevanceSummary: 'topological_reachability_only',
      });
    }
  }

  const reachabilityByProjection = [
    domainReach,
    dispositorAuthorityReach,
    combinedMultiHopReach,
  ];

  // Non-inflated semantic counts strictly from D1 typed edges + unique targets
  const d1OnlyTouching = d1Edges.filter(
    (e) =>
      (e.sourceEntityId === pNode || e.targetEntityId === pNode) &&
      e.family !== 'evidence_lineage'
  );
  const distinctMechanismFamilies = new Set<NigRelationshipFamily>(
    d1OnlyTouching.map((e) => e.family)
  );
  const uniqueConnected = new Set<string>();
  for (const e of d1OnlyTouching) {
    const other = e.sourceEntityId === pNode ? e.targetEntityId : e.sourceEntityId;
    if (other !== pNode) uniqueConnected.add(other);
  }

  const evidenceIds = collectSubjectNatalEvidenceIds(k01ToK07Bundle, subject, [
    ...paD03.sourceEvidenceIds,
    ...paD04.sourceEvidenceIds,
  ]);

  const gate = evaluateSimpleQ04Gate({
    k01ToK07Bundle,
    dimensionId: q01DimId,
    indicatorKey: cat.indicatorKey,
    entityRef,
    evidenceIds,
    rawNumericPresent:
      evidenceIds.length > 0 && combinedMultiHopReach.reachRatio !== null,
    strictNonProvisional,
    usagePolicyTier,
    includePairClassifications: options.includePairClassifications,
  });

  const qir = buildQuantitativeIndicatorRecord({
    indexId: Q04_PAI_IMD_ID,
    dimensionId: q01DimId,
    spec: {
      indicatorKey: cat.indicatorKey,
      property: cat.property,
      scale: cat.scale,
      normalizationMethodId: 'N06',
    },
    entityRef,
    gatingAudit: gate.audit,
    independenceAuditId: gate.independenceAudit.auditId,
    rawValue:
      evidenceIds.length > 0 && combinedMultiHopReach.reachRatio !== null
        ? combinedMultiHopReach.reachRatio
        : null,
    normalizationContext: DEFAULT_N06_SATURATION_CONTEXT,
    limitations: [
      'PAL07/PAL08: Indirect reach strictly excludes R1 direct targets and self; topological reach never implies hop decay or astrological effect magnitude.',
    ],
  });

  const qdr = buildQ04NonAggregatableDimensionRecord({
    dimensionId: q01DimId,
    entityId: entityRef.id,
    property: cat.property,
    indicators: [qir],
    independenceAudit: gate.independenceAudit,
    usagePolicyTier,
    nonAggregatableReason:
      'PA-D05 preserves typed navigable InfluenceFootprintRecord entries and bounded reachability projections without multiplier inflation.',
  });

  return {
    dimensionId: 'PA-D05',
    vectorSymbol: 'R',
    q01DimensionId: q01DimId,
    subject,
    footprintRecords,
    reachabilityByProjection,
    semanticFootprintCounts: {
      totalTypedEdges: d1OnlyTouching.length,
      uniqueConnectedEntities: uniqueConnected.size,
      d1OnlyRelationships: d1OnlyTouching.length,
      distinctMechanismFamilies: distinctMechanismFamilies.size,
      unapprovedAuthorityMultiplierBlocked: true,
    },
    propagationBoundaries: {
      connectivityNotQualifiedTransmission: true,
      universalGraphHopDecayBlocked: true,
    },
    q01DimensionRecord: qdr,
    q01IndicatorRecords: [qir],
    gatingAudit: gate.audit,
    trustCeiling: gate.audit.trustCeiling,
    sourceEvidenceIds: evidenceIds,
    limitations: [],
    empiricalStatus: 'not_validated',
  };
}

// ============================================================================
// 7. PA-D06: Configuration Authority (C) — Cluster Deduplicated + Q02-R01
// ============================================================================

function mapConfigParticipantRole(
  role: string,
  mandatory: boolean
): Q04ConfigurationParticipantRole {
  const lower = role.toLowerCase();
  if (mandatory || lower.includes('required') || lower.includes('primary')) {
    return 'mandatory_participant';
  }
  if (lower.includes('compensat')) return 'compensating_participant';
  if (lower.includes('reinforc')) return 'reinforcing_participant';
  if (lower.includes('enabl') || lower.includes('support')) return 'enabling_participant';
  return 'contextual_participant';
}

function buildSharedMechanismClusterKey(cfg: K05ConfigurationIntegrityRecord): string {
  const participantsKey = cfg.participantCondition.participants
    .map((p) => p.entityId)
    .sort((a, b) => a.localeCompare(b))
    .join('+');
  const sharedDepsKey = [...cfg.dependencyExposure.sharedDependencies]
    .sort((a, b) => a.localeCompare(b))
    .join('|');
  if (cfg.configurationType === 'parivartana_exchange') {
    return `mech:parivartana:${participantsKey}`;
  }
  const lowerName = cfg.name.toLowerCase();
  if (lowerName.includes('gajakesari')) return `mech:gajakesari:${participantsKey}`;
  if (lowerName.includes('raja') || lowerName.includes('kendra')) {
    return `mech:kendra_trikona_nexus:${participantsKey}`;
  }
  if (lowerName.includes('dhana')) return `mech:dhana_nexus:${participantsKey}`;
  if (sharedDepsKey) return `mech:${cfg.configurationType}:${sharedDepsKey}:${participantsKey}`;
  return `mech:${cfg.configurationType}:${participantsKey}`;
}

export function evaluateQ04PaD06ConfigurationAuthority(
  k01ToK07Bundle: AnalyticalKernelK01ToK07Bundle,
  subject: Q04PlanetarySubject,
  options: EvaluateQ04Options = {}
): Q04ConfigurationAuthorityDimension {
  assertQ04EligiblePlanetarySubject(subject);
  ensureQ04RegistryRegistered();

  const strictNonProvisional = options.strictNonProvisional ?? false;
  const usagePolicyTier = options.usagePolicyTier ?? 'analytical';
  const entityRef = buildQ04EntityRef(subject);
  const pNode = planetNodeId(subject);
  const q01DimId = Q04_DIMENSION_TO_Q01_DIM_ID['PA-D06'];
  const cat = getQ04IndicatorCatalogEntry('distinct_configuration_mechanisms_count')!;

  const participations: Q04ConfigurationAuthorityDimension['participations'] = [];
  const mechanismClusterSet = new Set<string>();
  const sharedDepSet = new Set<string>();
  let mandatoryParticipantRoleCount = 0;

  for (const cfg of k01ToK07Bundle.k05Interaction.configurationIntegrityRecords) {
    // Strictly exclude unqualified configurations (PAL14, PA-A19)
    if (cfg.qualification.result === false) continue;

    const myPart = cfg.participantCondition.participants.find(
      (pt) => pt.entityId === pNode
    );
    if (!myPart) continue;

    const isMandatory = myPart.role === 'required';

    const participantRole = mapConfigParticipantRole(myPart.role, isMandatory);
    if (participantRole === 'mandatory_participant') {
      mandatoryParticipantRoleCount += 1;
    }

    const sharedMechanismId = buildSharedMechanismClusterKey(cfg);
    mechanismClusterSet.add(sharedMechanismId);
    for (const dep of cfg.dependencyExposure.sharedDependencies) {
      sharedDepSet.add(dep);
    }

    const internalDeps = cfg.participantCondition.participants
      .map((pt) => pt.entityId)
      .filter((id) => id !== pNode);

    const qualState: 'true' | 'false' | 'indeterminate' =
      cfg.qualification.result === true ? 'true' : 'indeterminate';

    participations.push({
      configurationId: cfg.configurationEntityId,
      configurationName: cfg.name,
      participantRole,
      definingRelationship: `${cfg.configurationType} (${cfg.ruleId})`,
      mandatoryOrOptional: isMandatory ? 'mandatory' : 'optional',
      sharedMechanismId,
      internalDependencies: dedupeStrings(internalDeps),
      externalDependencies: dedupeStrings(cfg.dependencyExposure.sharedDependencies),
      applicableModifications: dedupeStrings(cfg.applicableModifications),
      qualificationState: qualState,
    });
  }

  participations.sort((a, b) => a.configurationId.localeCompare(b.configurationId));

  // Count independent clusters (disjoint sharedMechanismId groups that don't share the exact same sharedDependencies)
  const independentClusters = new Set<string>(
    participations.map((p) => p.sharedMechanismId)
  );

  // Q02-R01 safeguard check: inspect K05 Neecha Bhanga NB3 or aspect-missing indeterminacy without failing
  const nbAudit = k01ToK07Bundle.k05Interaction.neechaBhangaAudit.find(
    (a) => a.entityId === subject || a.subject === subject
  );
  const hasNb3MissingAspect =
    nbAudit?.ruleEvaluations.some(
      (r) => r.ruleCode === 'NB3_DISPOSITOR_ASPECT_OR_PARIVARTANA' && r.satisfied === 'indeterminate'
    ) ?? false;

  const structuralConsequences: string[] = [];
  if (participations.length > mechanismClusterSet.size && mechanismClusterSet.size > 0) {
    structuralConsequences.push(
      `Deduplicated ${participations.length} named configurations into ${mechanismClusterSet.size} distinct structural mechanism(s) (PAL14).`
    );
  }
  if (hasNb3MissingAspect) {
    structuralConsequences.push(
      'Q02-R01: Missing aspect evidence retained as indeterminate rather than failed.'
    );
  }

  const evidenceIds = collectSubjectNatalEvidenceIds(
    k01ToK07Bundle,
    subject,
    k01ToK07Bundle.k05Interaction.configurationIntegrityRecords
      .filter(
        (cfg) =>
          cfg.qualification.result !== false &&
          cfg.participantCondition.participants.some((pt) => pt.entityId === pNode)
      )
      .flatMap((cfg) => {
        const qualEval = k01ToK07Bundle.k05Interaction.qualificationRecords.evaluations.find(
          (ev) => ev.qualificationId === cfg.qualification.qualificationId
        );
        return qualEval?.qualifyingEvidenceIds ?? qualEval?.sourceEvidenceIds ?? [];
      })
  );

  const gate = evaluateSimpleQ04Gate({
    k01ToK07Bundle,
    dimensionId: q01DimId,
    indicatorKey: cat.indicatorKey,
    entityRef,
    evidenceIds,
    rawNumericPresent: evidenceIds.length > 0,
    strictNonProvisional,
    usagePolicyTier,
    includePairClassifications: options.includePairClassifications,
  });

  const qir = buildQuantitativeIndicatorRecord({
    indexId: Q04_PAI_IMD_ID,
    dimensionId: q01DimId,
    spec: {
      indicatorKey: cat.indicatorKey,
      property: cat.property,
      scale: toN06CompatibleScale(cat.scale),
      normalizationMethodId: 'N06',
    },
    entityRef,
    gatingAudit: gate.audit,
    independenceAuditId: gate.independenceAudit.auditId,
    rawValue: evidenceIds.length > 0 ? mechanismClusterSet.size : null,
    normalizationContext: DEFAULT_N06_SATURATION_CONTEXT,
    limitations: [
      'PAL14: Unqualified configurations excluded; named Yogas sharing a structural mechanism deduplicated; Q02-R01 missing aspect evidence preserved.',
    ],
  });

  const qdr = buildQ04NonAggregatableDimensionRecord({
    dimensionId: q01DimId,
    entityId: entityRef.id,
    property: cat.property,
    indicators: [qir],
    independenceAudit: gate.independenceAudit,
    usagePolicyTier,
    nonAggregatableReason:
      'PA-D06 counts deduplicated qualified structural mechanisms without computing potency YSI/DSI scalars.',
  });

  return {
    dimensionId: 'PA-D06',
    vectorSymbol: 'C',
    q01DimensionId: q01DimId,
    subject,
    participations,
    metrics: {
      qualifiedConfigurationMembershipCount: participations.length,
      distinctConfigurationMechanismCount: mechanismClusterSet.size,
      mandatoryParticipantRoleCount,
      distinctSharedDependencyCount: sharedDepSet.size,
      independentConfigurationClusterCount: independentClusters.size,
      structuralConsequences,
    },
    unqualifiedConfigurationsExcluded: true,
    configurationPotencyScoresBlocked: true,
    q02R01AspectEvidenceSafeguard: {
      carryForwardId: 'Q02-R01',
      missingAspectEvidenceNotFailed: true,
      status: 'resolved_in_q05_q06',
    },
    q01DimensionRecord: qdr,
    q01IndicatorRecords: [qir],
    gatingAudit: gate.audit,
    trustCeiling: gate.audit.trustCeiling,
    sourceEvidenceIds: evidenceIds,
    limitations: [],
    empiricalStatus: 'not_validated',
  };
}

// ============================================================================
// 8. PA-D07: Cross-Divisional Authority (V) — Strictly Frame-Isolated (PAL15)
// ============================================================================

export function evaluateQ04PaD07DivisionalAuthority(
  k01ToK07Bundle: AnalyticalKernelK01ToK07Bundle,
  subject: Q04PlanetarySubject,
  paD01: Q04GovernanceAuthorityDimension,
  paD02: Q04FoundationalAuthorityDimension,
  paD04: Q04DispositionalAuthorityDimension,
  options: EvaluateQ04Options = {}
): Q04DivisionalAuthorityDimension {
  assertQ04EligiblePlanetarySubject(subject);
  ensureQ04RegistryRegistered();

  const strictNonProvisional = options.strictNonProvisional ?? false;
  const usagePolicyTier = options.usagePolicyTier ?? 'analytical';
  const entityRef = buildQ04EntityRef(subject);
  const pNode = planetNodeId(subject);
  const nig = k01ToK07Bundle.k04Relational.nig;
  const q01DimId = Q04_DIMENSION_TO_Q01_DIM_ID['PA-D07'];
  const cat = getQ04IndicatorCatalogEntry('cross_divisional_frame_authority_span')!;

  const vargaFrames = Object.keys(nig.projectionsByFrame)
    .filter((f) => f === 'vedic_lahiri' || f.startsWith('vedic_lahiri:'))
    .sort((a, b) => (a === 'vedic_lahiri' ? -1 : b === 'vedic_lahiri' ? 1 : a.localeCompare(b)));

  const perFrameAuthority: Q04DivisionalAuthorityDimension['perFrameAuthority'] = [];
  const d1Gov = paD01.governanceInventory.map((g) => g.houseNumber);
  const d1Found = [
    ...(paD02.holdsAscendantLordship ? ['lagnesh'] : []),
    ...paD02.kendraGovernanceHouses.map((h) => `kendra_H${h}`),
    ...paD02.trikonaGovernanceHouses.map((h) => `trikona_H${h}`),
  ];

  for (const frameStr of vargaFrames) {
    const frame = frameStr as NigChartFrame;
    const division = frame === 'vedic_lahiri' ? 'D1' : frame.replace('vedic_lahiri:', '');

    if (division === 'D1') {
      perFrameAuthority.push({
        division: 'D1',
        frame: 'vedic_lahiri',
        governedHouses: d1Gov,
        foundationalRoles: dedupeStrings(d1Found),
        dispositionalDependents: dedupeStrings([
          ...paD04.signDispositionalGraph.directDependents,
          ...paD04.signDispositionalGraph.distinctIndirectDependents,
        ]),
        configurationRoles: k01ToK07Bundle.k05Interaction.configurationIntegrityRecords
          .filter(
            (cfg) =>
              cfg.qualification.result !== false &&
              cfg.chartFrame === 'vedic_lahiri' &&
              cfg.participantCondition.participants.some((pt) => pt.entityId === pNode)
          )
          .map((cfg) => cfg.name),
        domainRelevanceNote: 'Primary natal D1 structural frame (never mixed with Varga edges).',
      });
      continue;
    }

    const frameEdges = (nig.edgeIdsByFrame[frameStr] ?? [])
      .map((id) => nig.edgesById[id])
      .filter((e): e is NigRelationshipEdge => Boolean(e) && e.qualificationStatus !== 'blocked');

    const frameDispositor = k01ToK07Bundle.k04Relational.dispositorAnalysis.frames[frameStr];
    const frameSubjProf = frameDispositor?.subjectProfiles[subject];

    const vargaGovHouses: number[] = [];
    const vargaFoundRoles: string[] = [];
    for (const e of frameEdges) {
      if (e.sourceEntityId === pNode && e.relationshipType === 'lords_whole_sign_house_bhavesha') {
        const h = parseHouseNumberFromId(e.targetEntityId);
        if (h !== null && !vargaGovHouses.includes(h)) vargaGovHouses.push(h);
      }
      if (
        e.targetEntityId === pNode &&
        e.relationshipType === 'lagna_depends_on_lagnesh'
      ) {
        vargaFoundRoles.push(`${division}_lagnesh`);
      }
    }
    if (frameDispositor?.directDispositorByEntity['ascendant:Ascendant'] === pNode) {
      vargaFoundRoles.push(`${division}_lagna_dispositor`);
    }

    // Check Varga sign ownership against D1 sign/house placements if divisional_sign_dispositor exists
    const dispDependents = dedupeStrings([
      ...(frameSubjProf?.properties.breadth.directDependentEntityIds ?? []).filter((x) => x !== pNode),
      ...frameEdges
        .filter(
          (e) =>
            e.targetEntityId === pNode &&
            (e.relationshipType === 'divisional_sign_dispositor' ||
              e.relationshipType === 'disposited_by_sign_lord')
        )
        .map((e) => e.sourceEntityId),
    ]);

    const domainRelevanceNote =
      division === 'D9'
        ? 'Navamsha (D9) structural frame — isolated reinforcement/contrast check.'
        : division === 'D10'
        ? 'Dashamsha (D10) career/karma frame — isolated structural role.'
        : division === 'D7'
        ? 'Saptamsha (D7) frame — isolated structural role.'
        : division === 'D12'
        ? 'Dwadashamsha (D12) frame — isolated structural role.'
        : `Divisional frame ${division} — isolated structural role.`;

    perFrameAuthority.push({
      division,
      frame: frameStr as CanonicalEvidenceFrame,
      governedHouses: vargaGovHouses.sort((a, b) => a - b),
      foundationalRoles: dedupeStrings(vargaFoundRoles),
      dispositionalDependents: dispDependents,
      configurationRoles: [],
      domainRelevanceNote,
    });
  }

  // Cross-divisional comparison (D1 vs non-D1 Varga frames)
  const nonD1Frames = perFrameAuthority.filter((f) => f.division !== 'D1');
  const repeatedGovernanceRoles: string[] = [];
  const repeatedFoundationalRoles: string[] = [];
  const repeatedDependencyMechanisms: string[] = [];
  const distinctVargaSpecificAuthority: string[] = [];
  const authorityReinforcedAcrossFrames: string[] = [];
  const authorityChangingAcrossFrames: string[] = [];

  for (const vf of nonD1Frames) {
    const sharedHouses = vf.governedHouses.filter((h) => d1Gov.includes(h));
    if (sharedHouses.length > 0) {
      repeatedGovernanceRoles.push(`${vf.division}:houses[${sharedHouses.join(',')}]`);
      authorityReinforcedAcrossFrames.push(
        `Shared house governance H[${sharedHouses.join(',')}] in D1 and ${vf.division}`
      );
    }
    if (paD02.holdsAscendantLordship && vf.foundationalRoles.some((r) => r.includes('lagnesh') || r.includes('lagna_dispositor'))) {
      repeatedFoundationalRoles.push(`${vf.division}:lagna_authority_reinforced`);
      authorityReinforcedAcrossFrames.push(
        `Foundational Lagna authority appears in both D1 and ${vf.division}`
      );
    }
    const d1Deps = new Set(paD04.signDispositionalGraph.directDependents);
    const sharedDeps = vf.dispositionalDependents.filter((d) => d1Deps.has(d));
    if (sharedDeps.length > 0) {
      repeatedDependencyMechanisms.push(`${vf.division}:disposes[${sharedDeps.join(',')}]`);
      authorityReinforcedAcrossFrames.push(
        `Dispositional authority over [${sharedDeps.join(',')}] repeats in ${vf.division}`
      );
    }

    const vargaOnlyDeps = vf.dispositionalDependents.filter((d) => !d1Deps.has(d));
    if (vargaOnlyDeps.length > 0 || vf.foundationalRoles.length > 0) {
      distinctVargaSpecificAuthority.push(
        `${vf.division}:deps[${vargaOnlyDeps.join(',')}],found[${vf.foundationalRoles.join(',')}]`
      );
      authorityChangingAcrossFrames.push(
        `${vf.division} introduces frame-specific dispositional/foundational authority distinct from D1`
      );
    } else if (paD04.signDispositionalGraph.directDependents.length > 0 && vf.dispositionalDependents.length === 0) {
      authorityChangingAcrossFrames.push(
        `D1 dispositional hub (${paD04.signDispositionalGraph.directDependents.length} direct dependents) has zero dependents in ${vf.division}`
      );
    }
  }

  // Count how many supported non-D1 Varga frames grant an authority role (plus D1 if active)
  const vargaFramesWithAuthorityCount = perFrameAuthority.filter(
    (f) =>
      f.division !== 'D1' &&
      (f.governedHouses.length > 0 ||
        f.foundationalRoles.length > 0 ||
        f.dispositionalDependents.length > 0)
  ).length;

  const vargaEvidenceIds = dedupeStrings(
    nonD1Frames.flatMap((vf) =>
      (nig.edgeIdsByFrame[vf.frame] ?? [])
        .map((id) => nig.edgesById[id])
        .filter(
          (e): e is NigRelationshipEdge =>
            Boolean(e) && (e.sourceEntityId === pNode || e.targetEntityId === pNode)
        )
        .flatMap((e) => e.originalEvidenceIds)
    )
  );
  const evidenceIds = collectSubjectNatalEvidenceIds(
    k01ToK07Bundle,
    subject,
    vargaEvidenceIds,
    vargaFrames
  );

  const gate = evaluateSimpleQ04Gate({
    k01ToK07Bundle,
    dimensionId: q01DimId,
    indicatorKey: cat.indicatorKey,
    entityRef,
    evidenceIds,
    rawNumericPresent: nonD1Frames.length > 0 && evidenceIds.length > 0,
    strictNonProvisional,
    usagePolicyTier,
    includePairClassifications: options.includePairClassifications,
    allowCrossFrameContract:
      vargaFrames.length > 1
        ? {
            explicitContractId: 'q04_pa_d07_frame_isolated_varga_span',
            frames: vargaFrames as CanonicalEvidenceFrame[],
          }
        : null,
  });

  const qir = buildQuantitativeIndicatorRecord({
    indexId: Q04_PAI_IMD_ID,
    dimensionId: q01DimId,
    spec: {
      indicatorKey: cat.indicatorKey,
      property: cat.property,
      scale: toN06CompatibleScale(cat.scale),
      normalizationMethodId: 'N06',
    },
    entityRef,
    gatingAudit: gate.audit,
    independenceAuditId: gate.independenceAudit.auditId,
    rawValue:
      nonD1Frames.length > 0 && evidenceIds.length > 0
        ? vargaFramesWithAuthorityCount
        : null,
    normalizationContext: DEFAULT_N06_SATURATION_CONTEXT,
    limitations: [
      'PAL15: Each Varga frame is evaluated in strict frame isolation; Varga edges never inflate D1 counts.',
    ],
  });

  const qdr = buildQ04NonAggregatableDimensionRecord({
    dimensionId: q01DimId,
    entityId: entityRef.id,
    property: cat.property,
    indicators: [qir],
    independenceAudit: gate.independenceAudit,
    usagePolicyTier,
    nonAggregatableReason:
      'PA-D07 preserves frame-isolated divisional authority profiles (D1, D9, D10, etc.) without cross-Varga summing.',
  });

  return {
    dimensionId: 'PA-D07',
    vectorSymbol: 'V',
    q01DimensionId: q01DimId,
    subject,
    perFrameAuthority,
    crossDivisionalComparison: {
      repeatedGovernanceRoles: dedupeStrings(repeatedGovernanceRoles),
      repeatedFoundationalRoles: dedupeStrings(repeatedFoundationalRoles),
      repeatedDependencyMechanisms: dedupeStrings(repeatedDependencyMechanisms),
      distinctVargaSpecificAuthority: dedupeStrings(distinctVargaSpecificAuthority),
      authorityReinforcedAcrossFrames: dedupeStrings(authorityReinforcedAcrossFrames),
      authorityChangingAcrossFrames: dedupeStrings(authorityChangingAcrossFrames),
    },
    vargaEdgesExcludedFromD1Total: true,
    q01DimensionRecord: qdr,
    q01IndicatorRecords: [qir],
    gatingAudit: gate.audit,
    trustCeiling: gate.audit.trustCeiling,
    sourceEvidenceIds: evidenceIds,
    limitations:
      nonD1Frames.length === 0
        ? ['No divisional (Varga) frames populated in chart evidence; PA-D07 remains missing rather than fabricated.']
        : [],
    empiricalStatus: 'not_validated',
  };
}

// ============================================================================
// 9. Per-Subject Bundle Runner (PA-D01 through PA-D07)
// ============================================================================

export interface Q04DirectAndFootprintSubjectResult {
  subject: Q04PlanetarySubject;
  paD01: Q04GovernanceAuthorityDimension;
  paD02: Q04FoundationalAuthorityDimension;
  paD03: Q04DirectInfluenceDimension;
  paD04: Q04DispositionalAuthorityDimension;
  paD05: Q04IndirectInfluenceDimension;
  paD06: Q04ConfigurationAuthorityDimension;
  paD07: Q04DivisionalAuthorityDimension;
}

export function evaluateQ04DirectAndFootprintForSubject(
  k01ToK07Bundle: AnalyticalKernelK01ToK07Bundle,
  subject: Q04PlanetarySubject,
  options: EvaluateQ04Options = {}
): Q04DirectAndFootprintSubjectResult {
  assertQ04EligiblePlanetarySubject(subject);
  const paD01 = evaluateQ04PaD01GovernanceAuthority(k01ToK07Bundle, subject, options);
  const paD02 = evaluateQ04PaD02FoundationalAuthority(k01ToK07Bundle, subject, paD01, options);
  const paD03 = evaluateQ04PaD03DirectInfluence(k01ToK07Bundle, subject, options);
  const paD04 = evaluateQ04PaD04DispositionalAuthority(k01ToK07Bundle, subject, options);
  const paD05 = evaluateQ04PaD05IndirectInfluence(
    k01ToK07Bundle,
    subject,
    paD01,
    paD02,
    paD03,
    paD04,
    options
  );
  const paD06 = evaluateQ04PaD06ConfigurationAuthority(k01ToK07Bundle, subject, options);
  const paD07 = evaluateQ04PaD07DivisionalAuthority(
    k01ToK07Bundle,
    subject,
    paD01,
    paD02,
    paD04,
    options
  );

  return {
    subject,
    paD01,
    paD02,
    paD03,
    paD04,
    paD05,
    paD06,
    paD07,
  };
}
