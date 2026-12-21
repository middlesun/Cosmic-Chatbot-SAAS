/**
 * CosmicCouncil — Deterministic Natal Analytical Digest Extractor (Checkpoint 1 Refined)
 *
 * Extracts a genuinely distilled, AI-consumable, untruncated Natal Analytical Digest
 * from the complete computational Natal pipeline (V2 Chart Engine + K01–K08 + Q01–Q08 + Natal K10)
 * OR gracefully falls back to persisted 16-slice projections (Mode B, e.g., `uncondensed_cl.json`)
 * with explicit provenance & omission disclosure.
 *
 * Design Principles:
 *  - Distills significant astrological findings, mechanisms, supporting measurements,
 *    dual-polarity conflicts, cancellations vs independent compensations, and qualifications.
 *  - Strips machine-only engine bookkeeping (`ev_*` / `rel_*` hashes, `.envelope` wrappers,
 *    rule-registry metadata, `not_applicable` empty slots, duplicate property-bag snapshots)
 *    while preserving compact traceability refs (`recordId`, `conflictId`, `modificationId`, `cdrId`).
 *  - Pure TypeScript / Web-standard implementation (ZERO `node:*` imports; Cloudflare Workers safe).
 *  - ZERO LLM calls, ZERO live/paid API calls, ZERO DB writes, ZERO mutation of upstream inputs.
 *  - ZERO fabricated composite scalars (`compositeAuthorized: false`) or event probabilities (`null`).
 *  - Rahu/Ketu Shadbala and Ashtakavarga kept strictly `null` (never `0`).
 */

import {
  evaluateK10Adjudication,
  K08_DOMAIN_IDS,
  Q02_CLASSICAL_PLANETS,
  type AnalyticalKernelK01ToK07Bundle,
  type K08CompleteDeliverabilityResult,
  type K08DomainId,
  type K10AdjudicationBundle,
  type K10Proposition,
  type K10PropositionAdjudicationResult,
  type Q07Q08CombinedPackageResult,
} from '../analyticalKernel';
import type { PlanetaryStateSubjectName } from '../analyticalKernel/types';
import { formatDMS, normalizeDeg } from '../jyotishMath';
import { neutralizeCiToken } from './neutralTerminology';
import {
  ANALYTICAL_DIGEST_SCHEMA_VERSION,
  type ClassicalDossierParityBlock,
  type ClassicalHouseDossierRow,
  type ClassicalPlanetDossierRow,
  type DigestEvidenceOrigin,
  type DigestOmissionEntry,
  type NatalAnalyticalDigest,
  type NatalDigestExtractionInput,
  type NatalDigestExtractionOptions,
  type PersistedSliceBundleInput,
  type PlanetaryIntelligenceEntry,
} from './analyticalDigestTypes';
import type { ChartIntelligenceNatalBundle } from './pipelineRunner';

const ALL_9_GRAHAS: readonly PlanetaryStateSubjectName[] = [
  'Sun',
  'Moon',
  'Mars',
  'Mercury',
  'Jupiter',
  'Venus',
  'Saturn',
  'Rahu',
  'Ketu',
] as const;

const ALL_9_GRAHA_SET = new Set<string>(ALL_9_GRAHAS);
const CLASSICAL_7_PLANETS = new Set<string>(Q02_CLASSICAL_PLANETS);

function nowMs(): number {
  return typeof globalThis.performance?.now === 'function'
    ? globalThis.performance.now()
    : Date.now();
}

function asRec(val: unknown): Record<string, unknown> | null {
  return val && typeof val === 'object' && !Array.isArray(val)
    ? (val as Record<string, unknown>)
    : null;
}

function asArr<T = unknown>(val: unknown): T[] {
  return Array.isArray(val) ? ([...val] as T[]) : [];
}

function asNum(val: unknown): number | null {
  if (val === null || val === undefined || val === '') return null;
  const n = Number(val);
  return Number.isFinite(n) ? n : null;
}

function asStr(val: unknown): string | null {
  return typeof val === 'string' && val.trim().length > 0 ? val.trim() : null;
}

function asBool(val: unknown): boolean | null {
  return typeof val === 'boolean' ? val : null;
}

function stripEntityPrefix(id: string | null | undefined): string {
  if (!id) return '';
  return id.replace(/^(planet:|house:vedic_lahiri:|ascendant:|configuration:)/, '');
}

const TAINTED_EVIDENCE_RE = /^Evidence\s+ev_[0-9a-f]+\s+tainted by provisional policy or Issue Register gate\.$/i;
const STATIC_PML_BOILERPLATE = new Set([
  'Original analytical state preserved; residual constraints retained without erasure.',
  'No arbitrary numerical weighting applied; categorical modification state recorded.',
]);

function collapseTaintedEvidenceLimitations(lims: unknown): string[] {
  const arr = asArr<string>(lims);
  const out: string[] = [];
  const seen = new Set<string>();
  let taintedCount = 0;
  for (const s of arr) {
    if (TAINTED_EVIDENCE_RE.test(s)) {
      taintedCount++;
    } else if (!STATIC_PML_BOILERPLATE.has(s) && !seen.has(s)) {
      seen.add(s);
      out.push(s);
    }
  }
  if (taintedCount > 0) {
    out.push(`${taintedCount} underlying evidence item(s) flagged as provisional or Issue Register gated.`);
  }
  return out;
}

const BOOKKEEPING_KEYS = new Set([
  'sourceEvidenceIds',
  'evidenceIds',
  'evidenceRefs',
  'supportingEvidenceIds',
  'derivedEvidenceIds',
  'envelope',
]);

function stripDigestBookkeeping<T>(val: T): T {
  if (val === null || val === undefined || typeof val !== 'object') return val;
  if (Array.isArray(val)) {
    return val.map((item) => stripDigestBookkeeping(item)) as unknown as T;
  }
  const out: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(val as Record<string, unknown>)) {
    if (BOOKKEEPING_KEYS.has(k)) continue;
    if (k === 'limitations' && Array.isArray(v) && v.every((x) => typeof x === 'string')) {
      out[k] = collapseTaintedEvidenceLimitations(v);
    } else {
      out[k] = stripDigestBookkeeping(v);
    }
  }
  return out as T;
}

function degInSignFromRec(rec: Record<string, unknown> | null): number | null {
  if (!rec) return null;
  const d = asNum(rec.degreeInSign ?? rec.degree_in_sign ?? rec.degree ?? rec.normDegree);
  if (d !== null) return Number((((d % 30) + 30) % 30).toFixed(4));
  const lon = asNum(rec.longitude ?? rec.fullDegree ?? rec.absolute_degree);
  if (lon !== null) return Number((normalizeDeg(lon) % 30).toFixed(4));
  return null;
}

function dmsFromRec(rec: Record<string, unknown> | null): string | null {
  if (!rec) return null;
  const s = asStr(rec.dms);
  if (s) return s;
  const deg = degInSignFromRec(rec);
  return deg !== null ? formatDMS(deg) : null;
}

// ============================================================================
// Natal K10 Propositions — Genuine K08 Domain Subject & House Matching
// ============================================================================

/**
 * Builds comprehensive Natal K10 propositions covering:
 *  - All 9 K08_DOMAIN_IDS (`wealth..spirituality`) with genuine K08-derived
 *    `targetSubjects`, `targetHouses`, `targetFunctionRefs`, and domain-specific
 *    `targetConfigurationIds` so `k10RefineEngine` adjudicates real independent
 *    evidence units while still allowing legitimate `insufficient_evidence`.
 *  - Top CDRs (up to `maxConfigPropositions`, default 12)
 *  - Ascendant / Lagnesha foundational anchor
 */
export function buildComprehensiveNatalK10Propositions(params: {
  k01ToK07: AnalyticalKernelK01ToK07Bundle;
  k08Deliverability: K08CompleteDeliverabilityResult;
  maxConfigPropositions?: number;
}): K10Proposition[] {
  const { k01ToK07, k08Deliverability, maxConfigPropositions = 12 } = params;
  const propositions: K10Proposition[] = [];

  // Map responsibilityId -> planet for genuine domain linkage
  const respPlanetById = new Map<string, string>();
  for (const r of k08Deliverability.planetaryResponsibilityProfiles ?? []) {
    if (r.responsibilityId && r.subject) {
      respPlanetById.set(r.responsibilityId, r.subject);
    }
  }

  // 1. All 9 K08 domains with genuine domain-matched houses & subjects
  for (const dom of K08_DOMAIN_IDS) {
    const profile = k08Deliverability.domainDeliverability[dom];
    if (!profile) continue;

    const houseSet = new Set<number>();
    const primaryLeadHouseSet = new Set<number>();
    const subjectSet = new Set<PlanetaryStateSubjectName>();

    for (const sub of profile.subfunctions ?? []) {
      const pHouses = sub.primaryHouses ?? [];
      if (pHouses.length > 0) primaryLeadHouseSet.add(pHouses[0]);
      for (const h of pHouses) houseSet.add(h);
      for (const sig of sub.significatorEntities ?? []) {
        const clean = stripEntityPrefix(sig);
        if (ALL_9_GRAHA_SET.has(clean)) {
          subjectSet.add(clean as PlanetaryStateSubjectName);
        }
      }
      for (const respId of sub.responsibilityIds ?? []) {
        const pl = respPlanetById.get(respId);
        if (pl && ALL_9_GRAHA_SET.has(pl)) {
          subjectSet.add(pl as PlanetaryStateSubjectName);
        }
      }
    }

    // Add Bhavesha (lord) of each subfunction's primary lead house
    for (const hNum of primaryLeadHouseSet) {
      const lord = k08Deliverability.houseDeliverabilityProfiles?.[hNum]?.bhaveshaSubject;
      if (lord && ALL_9_GRAHA_SET.has(lord)) {
        subjectSet.add(lord as PlanetaryStateSubjectName);
      }
    }

    // Include domain-relevant house expression refs alongside subfunction refs
    const targetHouses = Array.from(houseSet).sort((a, b) => a - b);
    const targetSubjects = ALL_9_GRAHAS.filter((g) => subjectSet.has(g));
    const houseRefs = targetHouses.map((h) => {
      const hProf = k08Deliverability.houseDeliverabilityProfiles?.[h];
      return hProf?.houseEntityId ?? `house:${h}`;
    });

    // Only attach formed/applicable CDRs tied to this domain's subjects (never unformed/not_applicable CDRs)
    const domainCdrIds = k08Deliverability.configurationDeliverabilityRecords
      .filter((cdr) => {
        if (cdr.formationValidity === 'failed' || cdr.deliverabilityStatus === 'not_applicable') {
          return false;
        }
        const parts = cdr.roleSpecificIntegrity.map((r) => stripEntityPrefix(r.participantSubject));
        return parts.length > 0 && parts.some((p) => subjectSet.has(p as PlanetaryStateSubjectName));
      })
      .slice(0, 4)
      .map((c) => c.configurationEntityId);

    propositions.push({
      propositionId: `prop_domain:${dom}`,
      title: `${dom} natal functional deliverability`,
      statement: `Natal chart pathways sustainably support ${dom} domain expression.`,
      propositionKind: 'domain_deliverability',
      domain: dom,
      targetSubjects,
      targetHouses,
      targetFunctionRefs: [...profile.subfunctions.map((s) => s.subfunctionId), ...houseRefs],
      targetConfigurationIds: domainCdrIds,
      methodologyScope: ['vedic_parashari', 'kp', 'cross_tradition'],
      initialProposedVerdict:
        profile.functionalDeliverabilitySummary === 'supported' ? 'established' : 'conditional',
      temporalExtensionSlot: null,
    });
  }

  // 2. Configuration propositions from K08 CDRs
  const sortedCdrs = [...k08Deliverability.configurationDeliverabilityRecords].sort((a, b) => {
    const aRank = a.formationValidity === 'qualified' ? 0 : 1;
    const bRank = b.formationValidity === 'qualified' ? 0 : 1;
    if (aRank !== bRank) return aRank - bRank;
    return a.configurationEntityId.localeCompare(b.configurationEntityId);
  });

  for (const cdr of sortedCdrs.slice(0, Math.max(0, maxConfigPropositions))) {
    const subjects = cdr.roleSpecificIntegrity
      .map((r) => r.participantSubject)
      .filter((s): s is PlanetaryStateSubjectName =>
        [...ALL_9_GRAHAS, 'Ascendant'].includes(s)
      );
    propositions.push({
      propositionId: `prop_config:${cdr.configurationEntityId}`,
      title: `${cdr.name} (${cdr.configurationKind}) structural deliverability`,
      statement: `Configuration "${cdr.name}" can structurally express and deliver its indicated natal function.`,
      propositionKind: 'configuration_promise',
      domain: 'general',
      targetSubjects: Array.from(new Set(subjects)),
      targetHouses: [],
      targetFunctionRefs: [cdr.configurationEntityId],
      targetConfigurationIds: [cdr.configurationEntityId],
      methodologyScope: ['vedic_parashari'],
      initialProposedVerdict:
        cdr.formationValidity === 'qualified' ? 'established' : 'conditional',
      temporalExtensionSlot: null,
    });
  }

  // 3. Explicit Ascendant & Lagnesha foundational anchor
  const lagnaSign = k01ToK07.k02State.ascendantConditionProfile.vedicD1.sign ?? 'Unknown';
  const lagnesh = k01ToK07.k02State.ascendantConditionProfile.vedicD1.signLord;
  const anchorSubjects: PlanetaryStateSubjectName[] = ['Ascendant'];
  if (lagnesh && ALL_9_GRAHA_SET.has(lagnesh)) {
    anchorSubjects.push(lagnesh as PlanetaryStateSubjectName);
  }
  propositions.push({
    propositionId: 'prop_lagna_foundation',
    title: `Ascendant (${lagnaSign}) & Lagnesha (${lagnesh ?? 'Unknown'}) foundational promise`,
    statement: `The natal Ascendant and Lagna Lord provide a dependable structural anchor for chart interpretation.`,
    propositionKind: 'planetary_function_delivery',
    domain: 'general',
    targetSubjects: anchorSubjects,
    targetHouses: [1],
    targetFunctionRefs: ['H1:foundation_vitality_self'],
    targetConfigurationIds: [],
    methodologyScope: ['vedic_parashari', 'cross_tradition'],
    initialProposedVerdict: 'established',
    temporalExtensionSlot: null,
  });

  return propositions;
}

// ============================================================================
// Analytical Distillation Helpers (Signal Over Machine Bookkeeping)
// ============================================================================

function summarizeK10Result(res: K10PropositionAdjudicationResult) {
  return {
    propositionId: res.proposition.propositionId,
    title: res.proposition.title,
    targetSubjects: [...res.proposition.targetSubjects],
    targetHouses: [...res.proposition.targetHouses],
    initialProposedVerdict: res.verdict.initialProposedVerdict,
    adjudicatedVerdict: res.verdict.adjudicatedVerdict,
    verdictChangedFromInitial: res.verdict.verdictChangedFromInitial,
    verdictChangeDirection: res.verdict.verdictChangeDirection,
    highestSupportingAuthority: res.verdict.highestSupportingAuthority,
    highestConstrainingAuthority: res.verdict.highestConstrainingAuthority,
    independentUnits: {
      supporting: res.lineageDedupAudit.independentSupportingUnitCount,
      constraining: res.lineageDedupAudit.independentConstrainingUnitCount,
      collapsedDuplicates: res.lineageDedupAudit.collapsedDuplicateCount,
    },
    dependabilityCeiling: res.verdict.dependabilityCeiling,
    robustCoreBucket: res.verdict.robustCoreBucket,
    qualifyingConditions: [...res.verdict.qualifyingConditions],
    constraintsAndBottlenecks: [...res.verdict.constraintsAndBottlenecks],
    limitations: [...res.verdict.limitations],
    unresolvedTensions: [...res.verdict.unresolvedTensions],
    adjudicationSummary: res.verdict.adjudicationSummary,
    lineageDedupAudit: {
      rawFindingsCount: res.rawFindings.length,
      independentSupportingUnits: res.lineageDedupAudit.independentSupportingUnitCount,
      independentConstrainingUnits: res.lineageDedupAudit.independentConstrainingUnitCount,
      collapsedDuplicateCount: res.lineageDedupAudit.collapsedDuplicateCount,
      summaryNote: res.lineageDedupAudit.summaryNote,
    },
    contradictions: res.contradictions.map((c) => ({
      contradictionId: c.contradictionId,
      family: c.conflictFamily,
      relationshipClass: c.relationshipClass,
      reconciliationMechanism: c.reconciliationMechanism,
      resolutionOutcome: c.resolutionOutcome,
      sideAHighestAuthority: c.sideAHighestAuthority,
      sideBHighestAuthority: c.sideBHighestAuthority,
      authorityDifferentialNote: c.authorityDifferentialNote,
      rationale: c.rationale,
    })),
    counterAnalysisChallenges: res.counterAnalysisChallenges.map((ch) => ({
      challengeId: ch.challengeId,
      category: ch.category,
      severity: ch.severity,
      outcome: ch.challengeOutcome,
      target: ch.targetClaimOrFindingId,
      rationale: ch.rationale,
    })),
    sufficiencyLedger: {
      overallSufficiencyTier: res.sufficiencyLedger.overallSufficiencyTier,
      missingRequiredInputs: res.sufficiencyLedger.missingRequiredInputs,
      provisionalDependenciesCount: res.sufficiencyLedger.provisionalDependencies.length,
    },
    followUpGapRequests: res.verdict.followUpGapRequests.map((g) => ({
      gapKind: g.gapKind,
      priority: g.priority,
      targetSubjects: g.targetSubjects,
      recommendedTool: g.recommendedToolOrData,
      rationale: g.rationale,
    })),
  };
}

function distillAscendantFrame(frameData: unknown): unknown {
  const rec = asRec(frameData);
  if (!rec) return null;
  const out: Record<string, unknown> = {};
  for (const key of [
    'sign',
    'signIndex',
    'longitude',
    'degreeInSign',
    'dms',
    'nakshatra',
    'pada',
    'nakshatraLord',
    'signLord',
    'starLord',
    'subLord',
    'subSubLord',
    'isSandhi',
  ]) {
    if (rec[key] !== undefined && rec[key] !== null) out[key] = rec[key];
  }
  if (Object.keys(out).length === 0) return rec;
  return out;
}

function distillConventions(conv: unknown): unknown {
  const rec = asRec(conv);
  if (!rec) return null;
  return {
    ayanamsa: rec.ayanamsa ?? null,
    nodeConvention: rec.nodeConvention ?? null,
    houseSystemPrimary: rec.primaryHouseSystem ?? rec.houseSystem ?? null,
    dashaYearDays: rec.vimshottariYearDays ?? rec.dashaYearLengthDays ?? null,
    kpSystem: rec.kpAyanamsaOrCuspSystem ?? null,
  };
}

function distillQ03AscendantCondition(prof: unknown, normalizedCanonical: unknown): unknown {
  const rec = asRec(prof);
  if (!rec) return null;

  const lagnesh = asRec(rec.lagneshIdentityAndHealthRefs);
  const firstHouse = asRec(rec.firstHouseStructuralCondition);
  const align = asRec(rec.ascendantLagneshAlignment);
  const kendra = asRec(rec.kendraNetwork);
  const trikona = asRec(rec.trikonaNetwork);
  const moonRef = asRec(rec.moonReferenceFoundation);
  const sunRef = asRec(rec.sunReferenceFoundation);
  const divFound = asRec(rec.divisionalFoundation);
  const pos = asRec(rec.ascendantPositionalCondition);
  const modRes = asRec(rec.modificationAndResidualConditions);
  const resAlt = asRec(rec.resilienceAndAlternativePathways);
  const fpEntries = asArr<Record<string, unknown>>(asRec(rec.foundationalFingerprints)?.entries);
  const activeFps = fpEntries
    .filter((f) => f.active === true || f.status === 'active')
    .map((f) => ({
      id: f.propositionId ?? f.fingerprintId ?? f.classificationId,
      title: f.title,
      statement: f.propositionStatement ?? f.summary,
    }));

  const normRec = asRec(normalizedCanonical);
  const dimVec = asRec(normRec?.dimensionVector);
  const compactDimStates = dimVec
    ? Object.fromEntries(
        Object.entries(dimVec).map(([sym, v]) => {
          const vr = asRec(v);
          return [
            sym,
            {
              dimensionId: vr?.dimensionId,
              measurementState: vr?.measurementState,
              trustCeiling: vr?.trustCeiling,
            },
          ];
        })
      )
    : null;

  return {
    positionalCondition: pos
      ? {
          sign: pos.d1Sign ?? pos.sign,
          degreeInSign: pos.d1DegreeInSign ?? pos.degreeInSign,
          nakshatra: pos.nakshatra,
          pada: pos.pada,
          isSandhi: pos.isSandhi ?? pos.sandhiFlag,
          isGandanta: pos.isGandanta ?? pos.gandantaFlag,
          d9Sign: pos.d9Sign,
          isVargottama: pos.isVargottama,
        }
      : null,
    lagneshCondition: lagnesh
      ? {
          ascendantSign: lagnesh.ascendantSign,
          lagneshPlanet: lagnesh.lagneshPlanet,
          alternativeRulershipNotes: lagnesh.alternativeRulershipConventions,
          summary: lagnesh.summary ?? lagnesh.lagneshConditionSummary ?? null,
        }
      : null,
    firstHouseStructuralCondition: firstHouse
      ? {
          frameSeparation: firstHouse.frameSeparation ?? null,
          summary: firstHouse.summary ?? null,
        }
      : null,
    ascendantLagneshAlignment: align
      ? {
          alignmentClass: align.alignmentClass ?? align.classification ?? null,
          summary: align.summary ?? null,
        }
      : null,
    kendraTrikonaAnchors: {
      kendraSummary: kendra?.summary ?? kendra?.occupiedKendras ?? kendra ?? null,
      trikonaSummary: trikona?.summary ?? trikona?.occupiedTrikonas ?? trikona ?? null,
    },
    moonAndSunFoundations: {
      moon: moonRef ? { sign: moonRef.sign, house: moonRef.house, nakshatra: moonRef.nakshatra, summary: moonRef.summary } : null,
      sun: sunRef ? { sign: sunRef.sign, house: sunRef.house, nakshatra: sunRef.nakshatra, summary: sunRef.summary } : null,
    },
    divisionalFoundationSummary: divFound?.summary ?? divFound?.d9Alignment ?? null,
    modificationsAndResidualConditions: modRes?.residualConditions ?? modRes?.summary ?? null,
    resilienceAndAlternatives: resAlt?.alternativePathwaysSummary ?? resAlt?.summary ?? null,
    activeFoundationalFingerprints: activeFps,
    ahiDimensionStates: compactDimStates,
  };
}

function distillPlanetStateTransition(st: unknown): unknown {
  const rec = asRec(st);
  if (!rec) return null;
  const origProps = asRec(asRec(rec.originalState)?.properties) ?? {};
  const resProps = asRec(asRec(rec.resultingState)?.properties) ?? {};
  const propNames = Array.from(new Set([...Object.keys(origProps), ...Object.keys(resProps)]));

  const propertyStates: Array<Record<string, unknown>> = [];
  for (const prop of propNames) {
    const o = asRec(origProps[prop]);
    const r = asRec(resProps[prop]);
    const oApp = asStr(o?.applicability);
    const rApp = asStr(r?.applicability);
    if (oApp === 'not_applicable' && rApp === 'not_applicable') continue;
    const oStatus = o?.status ?? null;
    const rStatus = r?.status ?? null;
    const activeConds = asArr(r?.activeConditions ?? o?.activeConditions);
    // Omit unmodified baseline stubs where nothing was modified or observed
    if (
      oStatus === 'baseline_observed' &&
      !rStatus &&
      o?.qualitativeClass == null &&
      o?.numericValue == null &&
      activeConds.length === 0
    ) {
      continue;
    }
    propertyStates.push({
      property: prop,
      originalStatus: oStatus,
      ...(o?.qualitativeClass != null ? { originalClass: o.qualitativeClass } : {}),
      ...(o?.numericValue != null ? { originalValue: o.numericValue } : {}),
      ...(o?.unit ?? r?.unit ? { unit: o?.unit ?? r?.unit } : {}),
      ...(rStatus != null ? { resultingStatus: rStatus } : {}),
      ...(r?.qualitativeClass != null ? { resultingClass: r.qualitativeClass } : {}),
      ...(r?.numericValue != null ? { resultingValue: r.numericValue } : {}),
      trustCeiling: r?.trustCeiling ?? o?.trustCeiling ?? null,
      ...(activeConds.length > 0 ? { activeConditions: activeConds } : {}),
      ...(r?.note ?? o?.note ? { note: r?.note ?? o?.note } : {}),
    });
  }

  return {
    entity: stripEntityPrefix(asStr(rec.entityId)),
    modificationsAppliedCount: asArr(rec.modificationHistory).length,
    propertyStates,
    ...(asArr(rec.residualConstraints).length > 0
      ? { residualConstraints: asArr(rec.residualConstraints) }
      : {}),
    ...(asArr(rec.independentCompensation).length > 0
      ? { independentCompensation: asArr(rec.independentCompensation) }
      : {}),
    ...(asArr(rec.unresolvedConditions).length > 0
      ? { unresolvedConditions: asArr(rec.unresolvedConditions) }
      : {}),
  };
}

function distillPmlEntry(entry: unknown): unknown {
  const rec = asRec(entry);
  if (!rec) return entry;
  const orig = asRec(rec.originalState);
  const app = asRec(rec.appliedModification);
  const res = asRec(rec.resultingState);
  const resid = asRec(rec.residualState);
  const resConstraints = asArr<string>(resid?.residualConstraints);
  const unresPrereqs = asArr(rec.unresolvedPrerequisites);
  const lims = collapseTaintedEvidenceLimitations(rec.methodologicalLimitations);
  return {
    ref: rec.modificationId ?? null,
    mechanism: rec.mechanism ?? null,
    sourceEntity: asStr(asRec(rec.sourceEntity)?.name) ?? asStr(asRec(rec.sourceEntity)?.id),
    targetEntity: asStr(asRec(rec.targetEntity)?.name) ?? asStr(asRec(rec.targetEntity)?.id),
    targetProperty: rec.targetProperty ?? null,
    original: orig
      ? {
          status: orig.status ?? null,
          class: orig.qualitativeClass ?? null,
          value: orig.numericValue ?? null,
          conditions: orig.activeConditions ?? [],
        }
      : null,
    appliedModification: app
      ? {
          kind: app.modificationKind ?? app.kind ?? app.label ?? null,
          summary: app.summary ?? app.description ?? null,
          effect: app.effect ?? app.direction ?? null,
        }
      : null,
    resulting: res
      ? {
          status: res.status ?? null,
          class: res.qualitativeClass ?? null,
          value: res.numericValue ?? null,
          conditions: res.activeConditions ?? [],
        }
      : null,
    residualState: resid
      ? {
          status: resid.residualStatus ?? null,
          trustCeiling: resid.residualTrustCeiling ?? null,
          ...(resConstraints.length > 0 ? { residualConstraints: resConstraints } : {}),
        }
      : null,
    ...(unresPrereqs.length > 0 ? { unresolvedPrerequisites: unresPrereqs } : {}),
    ...(lims.length > 0 ? { limitations: lims } : {}),
  };
}

function distillQ02Dimension(dim: unknown): unknown {
  const rec = asRec(dim);
  if (!rec) return dim;
  return {
    dimensionId: rec.dimensionId,
    dimensionKey: rec.dimensionKey,
    property: rec.property,
    measurementState: rec.measurementState,
    scalarValue: rec.scalarValue ?? null,
    trustCeiling: rec.trustCeiling,
    indicators: asArr<Record<string, unknown>>(rec.indicatorSummaries).map((ind) => ({
      key: ind.indicatorKey,
      value: ind.value ?? ind.rawValue ?? ind.qualitativeValue ?? null,
      unit: ind.unit ?? null,
      class: ind.qualitativeClass ?? ind.classification ?? null,
      note: ind.note ?? null,
    })),
  };
}

function distillK08Responsibility(
  resp: unknown,
  pathwayLabelById: ReadonlyMap<string, string>
): unknown {
  const rec = asRec(resp);
  if (!rec) return resp;
  const oc = asRec(rec.operatingConstraints);
  const sm = asArr<string>(rec.supportingMechanismRefs).map((id) => pathwayLabelById.get(id) ?? id);
  const cm = asArr<string>(rec.constrainingMechanismRefs).map((id) => pathwayLabelById.get(id) ?? id);
  return {
    ref: rec.responsibilityId ?? null,
    responsibilityKind: rec.responsibilityKind ?? null,
    targetFunctionRef: rec.targetFunctionRef ?? null,
    orientation: rec.orientation ?? null,
    deliverabilityStatus: rec.deliverabilityStatus ?? null,
    supportingMechanisms: sm,
    constrainingMechanisms: cm,
    residualConstraints: asArr<string>(oc?.residualConstraints),
  };
}

function distillStructuralFinding(f: unknown): unknown {
  const rec = asRec(f);
  if (!rec) return f;
  return {
    ref: rec.id ?? null,
    dimension: rec.structuralDimension ?? null,
    findingType: rec.findingType ?? null,
    scope: rec.analyticalScope ?? null,
    entities: asArr<string>(rec.primaryEntities).map(stripEntityPrefix),
    relatedEntities: asArr<string>(rec.relatedEntities).map(stripEntityPrefix),
    measurements: asArr<Record<string, unknown>>(rec.measurements).map((m) => ({
      metric: m.metric,
      value: m.value,
      unit: m.unit,
      calibrationStatus: m.calibrationStatus,
    })),
    observation: rec.observation ?? rec.summary ?? rec.structuralClaim ?? null,
    qualifications: rec.qualifications ?? rec.limitations ?? undefined,
  };
}

function distillP08FootprintSummary(fp: unknown): unknown {
  const rec = asRec(fp);
  if (!rec) return fp;
  const disp = asRec(rec.dispositorDependencies);
  const profilesByFrame = asRec(disp?.profilesByFrame);
  const d1 = asRec(profilesByFrame?.vedic_lahiri ?? profilesByFrame?.D1);
  const d9 = asRec(profilesByFrame?.['vedic_lahiri:D9']);

  const directOcc = asArr<Record<string, unknown>>(rec.directOccupancy).map((r) => ({
    frame: r.chartFrame,
    target: r.counterpartyLabel,
    sign: asRec(r.attributes)?.sign ?? null,
    house: asRec(r.attributes)?.house ?? null,
  }));
  const gov = asArr<Record<string, unknown>>(rec.governance).map((r) => r.counterpartyLabel);
  const assoc = asArr<Record<string, unknown>>(rec.directAssociation).map(
    (r) => r.counterpartyLabel
  );
  const aspects = asArr<Record<string, unknown>>(rec.aspects).map((r) => ({
    direction: r.directionRole,
    type: r.relationshipType,
    counterparty: r.counterpartyLabel,
  }));
  const crossDiv = asArr<Record<string, unknown>>(rec.crossDivisionalRelationships);
  const d9Bridges = crossDiv
    .filter((r) => r.relationshipType === 'cross_frame_d1_d9_placement_bridge')
    .map((r) => r.counterpartyLabel);

  return {
    subject: rec.subject,
    directOccupancy: directOcc,
    governs: gov,
    directAssociations: assoc,
    aspects,
    dispositorInD1: d1
      ? {
          directDispositor: d1.directDispositorSubject,
          sccMembers: asArr<string>(d1.sccMembers).map(stripEntityPrefix),
          hopsToBasin: asRec(asRec(d1.properties)?.depth)?.hopsToTerminalBasin ?? null,
        }
      : null,
    dispositorInD9: d9 ? d9.directDispositorSubject : null,
    d9PlacementBridges: d9Bridges,
    crossDivisionalConnectionsCount: crossDiv.length,
    semanticCounts: rec.semanticCountBreakdown ?? rec.counts ?? null,
  };
}

function distillK05Record(rec: unknown, kind: string): unknown {
  const r = asRec(rec);
  if (!r) return rec;
  const target =
    asStr(asRec(r.targetEntity)?.name) ??
    asStr(asRec(r.targetEntity)?.id) ??
    asStr(r.dependentEntity) ??
    asArr<string>(r.participatingEntities).join(', ') ??
    null;
  const source =
    asStr(asRec(r.sourceEntity)?.name) ??
    asStr(asRec(r.sourceEntity)?.id) ??
    asStr(r.dispositorEntity) ??
    null;

  return {
    ref: r.recordId ?? r.emergentId ?? r.pairId ?? null,
    mechanismKind: kind,
    ...(source ? { source } : {}),
    ...(target ? { target } : {}),
    ...(r.targetProperty ? { targetProperty: r.targetProperty } : {}),
    ...(r.reinforcementChannel ? { channel: r.reinforcementChannel, directionNote: r.directionNote } : {}),
    ...(r.attenuationKind
      ? {
          attenuationKind: r.attenuationKind,
          sunSeparationDeg: r.sunSeparationDeg,
          combustionOrbDeg: r.combustionOrbDeg,
          isRetrogradeDuringCombustion: r.isRetrogradeDuringCombustion,
        }
      : {}),
    ...(r.mechanismClass
      ? {
          mechanismClass: r.mechanismClass,
          affectedCondition: r.affectedCondition,
          originalConditionIntact: r.originalConditionIntact,
          originalConditionLabel: r.originalConditionLabel,
          mitigatingChannel: r.mitigatingOrCancellingChannel,
          residualConstraints: r.residualConstraints,
        }
      : {}),
    ...(r.transformationKind
      ? {
          transformationKind: r.transformationKind,
          beforeExpression: r.beforeExpression,
          transformedExpression: r.transformedExpression,
        }
      : {}),
    ...(r.limitationKind
      ? {
          limitationKind: r.limitationKind,
          description: r.capConditionDescription,
          preservesUnderlyingBaseline: r.preservesUnderlyingBaseline,
        }
      : {}),
    ...(r.natalReadiness
      ? {
          natalReadiness: r.natalReadiness,
          temporalActivationStatus: r.temporalActivationStatus,
          deliverabilityStatus: r.deliverabilityStatus,
          requiredActivationChannels: r.requiredActivationChannels,
        }
      : {}),
    ...(r.cycleSafeguardApplied !== undefined
      ? {
          chartFrame: r.chartFrame,
          hopsToTerminalBasin: r.hopsToTerminalBasin,
          terminalKind: r.terminalKind,
          cycleSafeguardApplied: r.cycleSafeguardApplied,
          zeroRecursiveAmplification: r.zeroRecursiveAmplification,
          dispositorQualitySummary: r.dispositorQualitySummary,
          transmissionStatus: r.transmissionStatus,
        }
      : {}),
    ...(r.synergyKind
      ? {
          synergyKind: r.synergyKind,
          explanation: r.nonAdditiveExplanation,
        }
      : {}),
    ...(r.diminishingReturnWarning
      ? {
          modifierChannelCount: r.modifierChannelCount,
          channelLabels: r.channelLabels,
          diminishingReturnWarning: r.diminishingReturnWarning,
        }
      : {}),
    ...(r.hasSimultaneousTension !== undefined
      ? {
          hasSimultaneousTension: r.hasSimultaneousTension,
          supportingChannels: r.supportingChannels,
          constrainingChannels: r.constrainingChannels,
          tripleStatus: r.tripleStatus,
        }
      : {}),
    ...(r.emergentKind
      ? {
          emergentKind: r.emergentKind,
          label: r.label,
          members: asArr<string>(r.memberEntityIds).map(stripEntityPrefix),
          structuralNotes: r.structuralNotes,
        }
      : {}),
    ...(r.limitations && asArr(r.limitations).length > 0 ? { limitations: r.limitations } : {}),
  };
}

function distillNeechaBhangaAudit(nb: unknown): unknown {
  const r = asRec(nb);
  if (!r) return nb;
  return {
    ref: r.auditId ?? null,
    subject: r.subject ?? stripEntityPrefix(asStr(r.entityId)),
    d1Sign: r.d1Sign ?? null,
    d9Sign: r.d9Sign ?? null,
    qualifyingRuleCount: r.qualifyingRuleCount ?? null,
    neechaBhangaQualifies: r.neechaBhangaQualifies ?? null,
    neechaBhangaRajaYogaQualifies: r.neechaBhangaRajaYogaQualifies ?? null,
    distinctFromRajaYoga: r.distinctFromRajaYoga ?? true,
    originalD1DebilitationPreserved: r.originalD1DebilitationPreserved ?? true,
    equivalentToExaltation: r.equivalentToExaltation ?? false,
    residualConstraintsPreserved: r.residualConstraintsPreserved ?? true,
    combinationPolicy: r.combinationPolicy ?? null,
    ruleEvaluations: asArr<Record<string, unknown>>(r.ruleEvaluations).map((re) => ({
      ruleId: re.ruleId,
      label: re.label,
      satisfied: re.satisfied,
      reason: re.reason,
    })),
  };
}

function distillConflictAndReconciliationPair(
  cir: unknown,
  rerByConflictId: ReadonlyMap<string, Record<string, unknown>>
): unknown {
  const c = asRec(cir);
  if (!c) return cir;
  const conflictId = asStr(c.conflictId) ?? '';
  const align = asRec(c.alignmentAssessment);
  const rer = rerByConflictId.get(conflictId) ?? null;
  const resState = asRec(rer?.residualState);
  const structRat = asRec(c.structuredRationale);

  return {
    conflictId: conflictId || null,
    family: c.primaryConflictFamily ?? null,
    relationshipClass: c.relationshipClassLabel ?? c.relationshipClass ?? null,
    classification: c.classificationSummary ?? null,
    subjects: asArr<string>(c.subjects).map(stripEntityPrefix),
    proposition: c.propositionRef ?? null,
    supportingPole: align?.sideALabel ?? null,
    constrainingPole: align?.sideBLabel ?? null,
    reconciliationMechanism: rer
      ? {
          mechanismId: rer.mechanismId,
          mechanismName: rer.mechanismName,
          outcomeKind: rer.mechanismOutcomeKind,
          rationale: rer.rationale ?? null,
          intentionalNonResolution: rer.intentionalNonResolution ?? null,
        }
      : null,
    reconciliationStatus: c.reconciliationStatus ?? null,
    robustnessStatus: c.robustnessStatus ?? null,
    residualConstraint: asRec(resState?.residualConstraint)?.label ?? null,
    unresolvedConditions: c.unresolvedConditions ?? [],
    rationale: structRat?.summary ?? structRat?.headline ?? c.structuredRationale ?? null,
  };
}

function distillK08Pathway(p: unknown): unknown {
  const rec = asRec(p);
  if (!rec) return p;
  return {
    ref: rec.id ?? null,
    targetFunctionRef: rec.targetFunctionRef ?? null,
    orientation: rec.orientation ?? null,
    architectureKind: rec.architectureKind ?? null,
    qualificationStatus: rec.qualificationStatus ?? null,
    deliverabilityStatus: rec.deliverabilityStatus ?? null,
    participants: asArr(rec.participantRefs),
    supportingFindings: asArr(rec.supportingFindingRefs),
    constrainingFindings: asArr(rec.constrainingFindingRefs),
    residualFindings: asArr(rec.residualFindingRefs),
  };
}

function distillNatalDeliverabilitySignature(nds: unknown): unknown {
  const rec = asRec(nds);
  if (!rec) return null;
  const fps = asArr<Record<string, unknown>>(rec.fingerprints)
    .filter((f) => f.active === true)
    .map((f) => ({ id: f.fingerprintId, summary: f.summary }));
  return {
    independentFromTemporalDasha: rec.independentFromTemporalDasha ?? true,
    activeFingerprints: fps,
    functionalRobustness: rec.functionalRobustness ?? null,
    competingAxesPreservedCount: asArr(rec.competingAxesPreserved).length,
    competingAxesPreserved: rec.competingAxesPreserved ?? [],
    bottleneckProfiles: rec.bottleneckProfiles ?? [],
    criticalPrerequisitesSummary: rec.criticalPrerequisites ?? [],
    residualLimitations: rec.residualLimitations ?? [],
  };
}

function determineEvidenceOrigin(
  bundle: ChartIntelligenceNatalBundle | null | undefined,
  slicesExport: PersistedSliceBundleInput | null | undefined
): DigestEvidenceOrigin {
  if (bundle) {
    if (!bundle.compiledChart && !bundle.k01ToK07 && !bundle.k08) {
      return slicesExport ? 'persisted_slice_projection' : 'unavailable';
    }
    return bundle.bridge.bridgeReport.bridgeStatus === 'full_canonical'
      ? 'full_canonical'
      : 'partial_bridged';
  }
  if (slicesExport?.slices) return 'persisted_slice_projection';
  return 'unavailable';
}

function collectOmissionsAndLimitations(params: {
  origin: DigestEvidenceOrigin;
  bundle: ChartIntelligenceNatalBundle | null | undefined;
  slicesExport: PersistedSliceBundleInput | null | undefined;
  jaiminiAvailable: boolean;
  shadbalaSubcomponentsCount: number;
  bhavabalaSource: string;
  hasK10: boolean;
}): { structuredOmissions: DigestOmissionEntry[]; limitations: string[] } {
  const {
    origin,
    bundle,
    slicesExport,
    jaiminiAvailable,
    shadbalaSubcomponentsCount,
    bhavabalaSource,
    hasK10,
  } = params;
  const structuredOmissions: DigestOmissionEntry[] = [];
  const limSet = new Set<string>();

  if (origin === 'persisted_slice_projection') {
    structuredOmissions.push(
      {
        fieldOrBlock: 'natalK10Adjudication',
        status: 'omitted_from_slice_contract',
        reason:
          'Persisted 16-slice export (Mode B) does not contain Natal K10 Adjudication or raw K01-K07/Q07-Q08 payloads needed to evaluate it.',
        sourceModule: 'sliceProjector.ts',
      },
      {
        fieldOrBlock: 'classicalDossier.shadbalaSubcomponents_and_jaimini_and_vimshottari',
        status: 'omitted_from_slice_contract',
        reason:
          'Persisted slices omit granular 60-rupa Shadbala subcomponents, Jaimini Karakas/Arudhas/Argala, full KP Extended tables, Ashtakavarga BAV 7x12 sign grid, and full Vimshottari Mahadasha timeline.',
        sourceModule: 'sliceProjector.ts',
      },
      {
        fieldOrBlock: 'structuralAndRelational.structuralFindings_and_S01_S07_S12_S13_S14',
        status: 'truncated_in_slice_projection',
        reason:
          'projectStructuralSlice empties `structuralFindings: []` and omits S01 dominance, S07 foundational profile, S12 polarisation, S13 cross-varga matrix, and S14 domain Jaccard overlaps.',
        sourceModule: 'sliceProjector.ts:2039',
      },
      {
        fieldOrBlock: 'modificationIntelligence.interactionMechanismsK05',
        status: 'truncated_in_slice_projection',
        reason:
          'projectModificationsSlice empties `configurationIntegrityRecords: []` and `evidenceIds: []`, and omits I02-I14 mechanism records, degreeSensitivity, and stateTransitions.',
        sourceModule: 'sliceProjector.ts:2201,2223',
      },
      {
        fieldOrBlock: 'conflictAndReconciliation.conflictResolutionMatrix_and_full_CIR_RER_fields',
        status: 'truncated_in_slice_projection',
        reason:
          'projectConflictsSlice empties `conflictResolutionMatrix: []` and slims CIRs/RERs to summary fields.',
        sourceModule: 'sliceProjector.ts:2234-2278',
      },
      {
        fieldOrBlock: 'houseAndLifeDomainIntelligence.expressionPathways',
        status: 'truncated_in_slice_projection',
        reason:
          'projectDeliverabilitySlice caps `functionalExpressionPathways` at 48 entries; full pathway list beyond 48 is unavailable in slice exports.',
        sourceModule: 'sliceProjector.ts:2319',
      },
      {
        fieldOrBlock: 'planetaryIntelligence.deliverabilityK08',
        status: 'truncated_in_slice_projection',
        reason:
          'projectPlanetsSlice truncates `deliverabilityResponsibilities` per planet to 6 items (though `deliverability` slice carries `planetaryResponsibilities`).',
        sourceModule: 'sliceProjector.ts:1370',
      }
    );
  }

  if (bundle) {
    if (bundle.prunedForProductionLean) {
      structuredOmissions.push({
        fieldOrBlock: 'prunedProductionLeanIntermediates',
        status: 'unavailable',
        reason:
          'Natal bundle was compiled with `productionLean: true`, pruning `layerCInput`, `k02ImpactContracts`, `k03.ruleExecutionTraces`, `k04.nig.edgesById`, `q01`, and `q07q08.expandedForensic` mirrors.',
        sourceModule: 'pipelineRunner.ts:pruneNatalBundleIntermediatesForProductionLean',
      });
    }
    if (!jaiminiAvailable) {
      structuredOmissions.push({
        fieldOrBlock: 'classicalDossier.jaimini',
        status: 'unavailable',
        reason:
          'Provider extended Jaimini dataset (Chara Karakas, Arudha Padas, Upapada, Argala, Rasi/Graha Drishti) is not present in the chart payload.',
        sourceModule: 'v2Engine:providerExtendedDatasets.jaimini',
      });
    }
    if (shadbalaSubcomponentsCount === 0) {
      structuredOmissions.push({
        fieldOrBlock: 'classicalDossier.planetsAll9.shadbala.subcomponents',
        status: 'provisional',
        reason:
          'Granular Shadbala 60-rupa subcomponents (Natonnata, Paksha, Tribhaga, Ayana, Saptavargaja, etc.) require AstroWay extended Shadbala capture; 6-fold summary or local canonical strength is retained.',
        sourceModule: 'v2Engine:providerExtendedDatasets.shadbalaSubcomponentsNormalized',
      });
    }
    if (bhavabalaSource === 'unavailable') {
      structuredOmissions.push({
        fieldOrBlock: 'classicalDossier.housesAll12.bhavabala',
        status: 'unavailable',
        reason: 'Bhavabala dataset unavailable in source payload.',
        sourceModule: 'canonicalStrength / providerExtendedDatasets.bhavabala',
      });
    }
    if (!hasK10) {
      structuredOmissions.push({
        fieldOrBlock: 'natalK10Adjudication',
        status: 'unavailable',
        reason: 'K01-K07 / Q07-Q08 / K08 outputs insufficient to execute Natal K10 adjudication.',
        sourceModule: 'k10RefineEngine.ts',
      });
    }
    for (const c of bundle.bridge.bridgeReport.caveats ?? []) limSet.add(c);
    for (const l of bundle.k08?.limitations ?? []) limSet.add(l);
    for (const l of bundle.k01ToK07?.k06Structural?.projections?.dispositor?.limitations ?? []) {
      limSet.add(l);
    }
    for (const b of bundle.compiledChart?.externalValidationBlockers ?? []) limSet.add(b);
  } else if (slicesExport) {
    const depData = asRec(slicesExport.slices?.dependability?.data);
    const bp = asRec(depData?.bridgeProvenance);
    for (const c of asArr<string>(bp?.caveats)) limSet.add(c);
  }

  return {
    structuredOmissions,
    limitations: Array.from(limSet),
  };
}

// ============================================================================
// Main Natal Analytical Digest Extractor
// ============================================================================

export function extractNatalAnalyticalDigest(
  input: NatalDigestExtractionInput,
  options?: NatalDigestExtractionOptions
): NatalAnalyticalDigest {
  const tStart = nowMs();
  const bundle = input.natalBundle ?? null;
  const slices = input.persistedSlicesExport?.slices ?? null;
  const sliceMeta = input.persistedSlicesExport?.metadata ?? null;
  const evidenceOrigin = determineEvidenceOrigin(bundle, input.persistedSlicesExport);

  const evaluateK10Flag = options?.evaluateNatalK10 ?? true;
  const compiled = bundle?.compiledChart ?? null;
  const layerB = compiled?.layerBMaster ?? null;
  const vedic = layerB?.frames.vedicLahiri.data ?? null;
  const bhavaChalit = layerB?.frames.bhavaChalit.data ?? null;
  const kpFrame = layerB?.frames.kpPlacidus.data ?? null;
  const westernFrame = layerB?.frames.westernTropical.data ?? null;
  const canonicalStrength = layerB?.canonicalStrength ?? null;
  const providerExt = asRec(layerB?.providerExtendedDatasets) ?? {};
  const localModules = layerB?.localModules ?? compiled?.localModules ?? null;

  const k01ToK07 = bundle?.k01ToK07 ?? null;
  const q02 = bundle?.q02 ?? null;
  const q03 = bundle?.q03 ?? null;
  const q04 = bundle?.q04 ?? null;
  const q05q06 = bundle?.q05q06 ?? null;
  const q07q08 = bundle?.q07q08 ?? null;
  const k08 = bundle?.k08 ?? null;

  // --------------------------------------------------------------------------
  // Lookup dictionaries for resolving internal IDs to astrological labels
  // --------------------------------------------------------------------------
  const pathwayLabelById = new Map<string, string>();
  for (const p of k08?.functionalExpressionPathways ?? []) {
    const pRec = asRec(p);
    const pid = asStr(pRec?.id);
    if (pid) {
      const parts = asArr<string>(pRec?.participantRefs).slice(0, 4).join(', ');
      pathwayLabelById.set(
        pid,
        `${asStr(pRec?.targetFunctionRef) ?? 'pathway'} [${asStr(pRec?.deliverabilityStatus) ?? '?'}] (${parts})`
      );
    }
  }
  for (const cdr of k08?.configurationDeliverabilityRecords ?? []) {
    if (cdr.configurationEntityId) {
      pathwayLabelById.set(
        cdr.configurationEntityId,
        `${cdr.name} (${cdr.configurationKind}) [${cdr.deliverabilityStatus}]`
      );
    }
  }
  const prereqLabelById = new Map<string, string>();
  for (const pr of k08?.prerequisiteLedger?.records ?? []) {
    const pRec = asRec(pr);
    const pid = asStr(pRec?.id);
    if (pid) {
      prereqLabelById.set(
        pid,
        `${asStr(pRec?.label) ?? pid} [${asStr(pRec?.qualificationStatus) ?? '?'}]`
      );
    }
  }

  // --------------------------------------------------------------------------
  // Block 7 first if needed (non-mutating evaluation on natal bundle)
  // --------------------------------------------------------------------------
  let k10Bundle: K10AdjudicationBundle | null =
    (input.natalK10 as K10AdjudicationBundle | null | undefined) ?? null;
  let k10Source: NatalAnalyticalDigest['natalK10Adjudication']['source'] = k10Bundle
    ? 'caller_supplied'
    : 'unavailable';
  let k10TimeMs = 0;

  if (!k10Bundle && evaluateK10Flag && k01ToK07 && q07q08 && k08) {
    const k10Start = nowMs();
    const propositions = buildComprehensiveNatalK10Propositions({
      k01ToK07,
      k08Deliverability: k08,
      maxConfigPropositions: options?.maxK10ConfigPropositions ?? 12,
    });
    k10Bundle = evaluateK10Adjudication({
      k01ToK07,
      q07q08,
      k08Deliverability: k08,
      propositions,
      maxFollowUpGapsPerProposition: options?.maxFollowUpGapsPerProposition ?? 4,
    });
    k10TimeMs = Number((nowMs() - k10Start).toFixed(3));
    k10Source = 'evaluated_live_on_natal_bundle';
  }

  // --------------------------------------------------------------------------
  // Classical Dossier Parity Extraction (Distilled, Zero Boilerplate Loss)
  // --------------------------------------------------------------------------
  const vedicPlanets = vedic?.planets ?? [];
  const bhavaPlanets = bhavaChalit?.planets ?? [];
  const kpPlanets = kpFrame?.planets ?? [];
  const westernPlanets = westernFrame?.planets ?? [];
  const sbSubNorm = asRec(asRec(providerExt.shadbalaSubcomponentsNormalized)?.byPlanet);
  const bhavabalaExt = asRec(providerExt.bhavabala);
  const bhavabalaExtHouses = asArr<Record<string, unknown>>(bhavabalaExt?.houses);
  const jaiminiExt = asRec(providerExt.jaimini);
  const kpExt = asRec(providerExt.kpExtended);
  const vimshopakaMod = asRec(localModules?.vimshopakaBala?.data);
  const advancedAvasthasMod = asRec(localModules?.advancedAvasthas?.data?.byPlanet);
  const avReductionsMod = asRec(localModules?.ashtakavargaReductions?.data);

  // Slices fallback helpers for Mode B
  const sliceOverview = asRec(slices?.overview?.data);
  const sliceDependability = asRec(slices?.dependability?.data);
  const slicePlanets = asRec(slices?.planets?.data);
  const sliceAscendant = asRec(slices?.ascendant?.data);
  const sliceHouses = asRec(slices?.houses?.data);
  const sliceVargas = asRec(slices?.vargas?.data);
  const sliceDispositors = asRec(slices?.dispositors?.data);
  const sliceStructural = asRec(slices?.structural?.data);
  const sliceYogasDoshas = asRec(slices?.yogas_doshas?.data);
  const sliceModifications = asRec(slices?.modifications?.data);
  const sliceConflicts = asRec(slices?.conflicts?.data);
  const sliceDeliverability = asRec(slices?.deliverability?.data);
  const sliceDomains = asRec(slices?.domains?.data);

  const sliceClassicalList = asArr<Record<string, unknown>>(slicePlanets?.classicalPlanets);
  const sliceNodeList = asArr<Record<string, unknown>>(slicePlanets?.lunarNodes);
  const sliceHouseList = asArr<Record<string, unknown>>(sliceHouses?.houses);

  const csNormRecs = canonicalStrength?.normalized_canonical?.recordsById ?? {};
  const csPlanetRefs = canonicalStrength?.normalized_canonical?.planetRecordRefs;
  const csPlanetsFocused = asRec(canonicalStrength?.focused_consumption?.planetStrengths);
  const csHousesFocused = asRec(canonicalStrength?.focused_consumption?.houseStrengths);
  const sbReconPerPlanet = layerB?.shadbalaReconciliation?.data?.perPlanet ?? [];

  let shadbalaSubcomponentsCount = 0;

  const planetsAll9: ClassicalPlanetDossierRow[] = ALL_9_GRAHAS.map((planet) => {
    const isClassical = CLASSICAL_7_PLANETS.has(planet);
    const isNode = !isClassical;
    const entityRef = `planet:${planet}`;

    const vedicP = asRec(vedicPlanets.find((p) => String(p.name) === planet));
    const bhavaP = asRec(bhavaPlanets.find((p) => String(p.name) === planet));
    const kpP = asRec(kpPlanets.find((p) => String(p.name) === planet));
    const westP = asRec(westernPlanets.find((p) => String(p.name) === planet));

    const q02Compact = isClassical
      ? q02?.normalizedCanonical.classicalPlanetsCompact[
          planet as (typeof Q02_CLASSICAL_PLANETS)[number]
        ]
      : null;

    const sliceP =
      (isClassical
        ? sliceClassicalList.find((r) => r.planet === planet)
        : sliceNodeList.find((r) => r.planet === planet)) ?? null;
    const slicePos = asRec(sliceP?.positions);
    const sliceOp = asRec(sliceP?.operating);
    const sliceSb = asRec(sliceP?.shadbala);
    const sliceSbSix = asRec(sliceP?.shadbalaSixFold);
    const sliceAvVim = asRec(sliceP?.ashtakavargaAndVimshopaka);

    const avasthaEntry = asRec(advancedAvasthasMod?.[planet]);

    const d1House =
      asNum(vedicP?.house) ??
      q02Compact?.positionalAndDivisionalCompact.d1House ??
      asNum(slicePos?.d1House);
    const bhavaHouse =
      asNum(bhavaP?.house ?? bhavaP?.chalit_house ?? bhavaP?.chalitHouse) ??
      q02Compact?.positionalAndDivisionalCompact.bhavaChalitHouse ??
      asNum(slicePos?.sripatiHouse);
    const kpHouse =
      asNum(kpP?.house ?? kpP?.kp_house ?? kpP?.kpHouse) ??
      q02Compact?.positionalAndDivisionalCompact.kpHouse ??
      asNum(slicePos?.kpHouse);

    // Shadbala (STRICTLY NULL for Rahu & Ketu)
    let shadbalaBlock: ClassicalPlanetDossierRow['shadbala'] = null;
    if (isClassical) {
      const sbC = q02Compact?.shadbalaBphsVsModern;
      const sbRecon = sbReconPerPlanet.find((r) => String(r.planet) === planet);
      const sbSrc = asRec(sbRecon?.provider ?? sbRecon?.legacyLocal);
      const csRef = csPlanetRefs?.[planet as keyof typeof csPlanetRefs];
      const csMinRec = csRef ? csNormRecs[csRef.minimumStrengthId] : undefined;
      const csIshtaRec = csRef ? csNormRecs[csRef.ishtaKashtaId] : undefined;
      const csIshtaVal = asRec(csIshtaRec?.rawResult);
      const csF = asRec(csPlanetsFocused?.[planet]);
      const subObj = asRec(sbSubNorm?.[planet]);
      if (subObj && Object.keys(subObj).length > 0) shadbalaSubcomponentsCount += 1;

      const totalRupas =
        sbC?.totalRupas ??
        asNum(csF?.shadbalaTotalRupas) ??
        asNum(sbSrc?.totalRupas) ??
        asNum(sliceSb?.totalRupas);
      const totalVirupas =
        asNum(csF?.shadbalaTotalVirupas) ??
        asNum(sbSrc?.totalVirupas) ??
        asNum(sliceSbSix?.totalVirupas) ??
        (totalRupas !== null ? Number((totalRupas * 60).toFixed(2)) : null);
      const bphsMin =
        sbC?.bphsMinRupas ?? asNum(csF?.shadbalaBphsMinimumRupas) ?? asNum(sliceSb?.bphsMinRupas);
      const bphsRatio =
        sbC?.bphsUncappedRatio ??
        asNum(csF?.shadbalaBphsRatio) ??
        asNum(sliceSb?.bphsUncappedRatio) ??
        (totalRupas !== null && bphsMin && bphsMin > 0
          ? Number((totalRupas / bphsMin).toFixed(4))
          : null);

      const sthana =
        asNum(sbSrc?.sthanaBala) ?? asNum(csF?.sthanaBalaVirupas) ?? asNum(sliceSbSix?.sthanaBala);
      const dig =
        asNum(sbSrc?.digBala) ?? asNum(csF?.digBalaVirupas) ?? asNum(sliceSbSix?.digBala);
      const kala =
        asNum(sbSrc?.kalaBala) ?? asNum(csF?.kalaBalaVirupas) ?? asNum(sliceSbSix?.kalaBala);
      const cheshta =
        asNum(sbSrc?.cheshtaBala ?? sbSrc?.chestaBala) ??
        asNum(csF?.cheshtaBalaVirupas) ??
        asNum(sliceSbSix?.cheshtaBala);
      const naisargika =
        asNum(sbSrc?.naisargikaBala) ??
        asNum(csF?.naisargikaBalaVirupas) ??
        asNum(sliceSbSix?.naisargikaBala);
      const drik =
        asNum(sbSrc?.drikBala) ?? asNum(csF?.drikBalaVirupas) ?? asNum(sliceSbSix?.drikBala);

      const sixFold =
        sthana !== null ||
        dig !== null ||
        kala !== null ||
        cheshta !== null ||
        naisargika !== null ||
        drik !== null
          ? {
              sthanaBala: sthana,
              digBala: dig,
              kalaBala: kala,
              cheshtaBala: cheshta,
              naisargikaBala: naisargika,
              drikBala: drik,
            }
          : null;

      shadbalaBlock = {
        applicable: true,
        status:
          asStr(csF?.shadbalaStatus) ??
          csMinRec?.computationalVerification ??
          (totalRupas !== null ? 'AVAILABLE' : 'UNAVAILABLE'),
        totalRupas,
        totalVirupas,
        bphsMinRupas: bphsMin,
        bphsUncappedRatio: bphsRatio,
        bphsThresholdMet: bphsRatio !== null ? bphsRatio >= 1 : asBool(sliceSb?.meetsMinimum),
        modernMinRupas: sbC?.modernMinRupas ?? null,
        modernUncappedRatio: sbC?.modernUncappedRatio ?? null,
        sixFoldFamilies: sixFold,
        subcomponents: subObj,
        ishtaPhala:
          asNum(csF?.ishtaPhala) ??
          asNum(csIshtaVal?.ishtaPhala) ??
          asNum(vedicP?.ishtaPhala) ??
          null,
        kashtaPhala:
          asNum(csF?.kashtaPhala) ??
          asNum(csIshtaVal?.kashtaPhala) ??
          asNum(vedicP?.kashtaPhala) ??
          null,
      };
    }

    const bavBindus = isClassical
      ? q02Compact?.bavAndVimshopaka.bavNatalSignBindus ??
        asNum(sliceAvVim?.bavNatalSignBindus) ??
        null
      : null;

    const vimPlanetMod = isClassical ? asRec(asRec(vimshopakaMod?.byPlanet)?.[planet]) : null;
    const vimRatio =
      q02Compact?.bavAndVimshopaka.vimshopakaRatio ?? asNum(sliceAvVim?.vimshopakaRatio);
    const vimScore =
      asNum(vimPlanetMod?.shodashvargaScore) ??
      (vimRatio !== null ? Number((vimRatio * 20).toFixed(3)) : null);

    const nciForensic = isNode
      ? q02?.expandedForensic?.nodalConditionProfiles?.[planet as 'Rahu' | 'Ketu']
      : null;

    const rawLon =
      asNum(vedicP?.longitude ?? vedicP?.fullDegree) ??
      asNum(
        k01ToK07?.k01Repository?.natalEvidence?.find(
          (ev) =>
            ev.frame === 'vedic_lahiri' &&
            ev.subject.id === planet &&
            ev.observation.code === 'VEDIC_D1_PLANET_LONGITUDE'
        )?.measurements?.find((m) => m.metric === 'longitude_deg')?.value
      );

    return {
      planet,
      entityRef,
      isClassicalPlanet: isClassical,
      isLunarNode: isNode,
      d1Placement: {
        longitudeDeg: rawLon !== null ? Number(rawLon.toFixed(4)) : null,
        sign:
          asStr(vedicP?.sign) ??
          q02Compact?.positionalAndDivisionalCompact.d1Sign ??
          asStr(slicePos?.sign),
        signIndex: asNum(vedicP?.signIndex),
        degreeInSign: degInSignFromRec(vedicP) ?? asNum(slicePos?.degreeInSign),
        dms: dmsFromRec(vedicP) ?? asStr(slicePos?.dms),
        houseWholeSign: d1House,
        nakshatra: asStr(vedicP?.nakshatra) ?? asStr(slicePos?.nakshatra),
        pada: asNum(vedicP?.pada) ?? asNum(slicePos?.pada),
        nakshatraLord: asStr(vedicP?.nakshatraLord) ?? asStr(slicePos?.nakshatraLord),
        signLord: asStr(vedicP?.signLord) ?? null,
        dignity:
          q02Compact?.positionalAndDivisionalCompact.d1DignityLabel ??
          asStr(vedicP?.dignity) ??
          asStr(slicePos?.d1Dignity),
        isPushkaraNavamsha: asBool(vedicP?.isPushkaraNavamsha),
        isPushkaraBhaga: asBool(vedicP?.isPushkaraBhaga),
        isMrityuBhaga: asBool(vedicP?.isMrityuBhaga),
        mrityuBhagaDegree: asNum(vedicP?.mrityuBhagaDegree),
        isGandanta:
          q02Compact?.positionalAndDivisionalCompact.isGandanta ??
          asBool(slicePos?.isGandanta) ??
          asBool(vedicP?.isGandanta),
      },
      multiFramePositions: {
        bhavaChalitHouse: bhavaHouse,
        shiftedInBhavaChalit:
          d1House !== null && bhavaHouse !== null ? d1House !== bhavaHouse : null,
        kpPlacidusHouse: kpHouse,
        shiftedInKpPlacidus: d1House !== null && kpHouse !== null ? d1House !== kpHouse : null,
        kpStarLord: asStr(kpP?.starLord) ?? asStr(vedicP?.nakshatraLord),
        kpSubLord: asStr(kpP?.subLord) ?? asStr(slicePos?.kpSubLord),
        kpSubSubLord: asStr(kpP?.subSubLord),
        westernTropicalSign: asStr(westP?.sign),
        westernTropicalHouse: asNum(westP?.house),
        westernTropicalDegreeInSign: degInSignFromRec(westP),
        westernDignity: asStr(westP?.dignity),
      },
      navamsaD9: {
        sign:
          q02Compact?.positionalAndDivisionalCompact.d9Sign ??
          nciForensic?.divisional?.d9Sign ??
          asStr(slicePos?.d9Sign),
        dignity:
          q02Compact?.positionalAndDivisionalCompact.d9DignityLabel ?? asStr(slicePos?.d9Dignity),
        isVargottama:
          q02Compact?.positionalAndDivisionalCompact.isVargottama ??
          nciForensic?.divisional?.isVargottama ??
          asBool(slicePos?.isVargottama),
        divisionalClassification:
          q02Compact?.positionalAndDivisionalCompact.divisionalClassification ?? null,
      },
      operatingAndMotion: {
        motionState: asStr(vedicP?.motionState) ?? asStr(sliceOp?.motionState),
        dailySpeedDegPerDay: asNum(vedicP?.speed ?? vedicP?.dailyMotion),
        isRetrograde:
          q02Compact?.operatingCompact.isRetrograde ??
          asBool(vedicP?.isRetrograde) ??
          asBool(sliceOp?.isRetrograde),
        isCombust:
          q02Compact?.operatingCompact.isCombust ??
          asBool(vedicP?.isCombust) ??
          asBool(sliceOp?.isCombust),
        combustionStatus:
          q02Compact?.operatingCompact.combustionStatus ?? asStr(sliceOp?.combustionStatus),
        sunSeparationDeg:
          asNum(vedicP?.sunSeparationDeg) ?? asNum(sliceOp?.sunSeparationDeg),
        inGrahaYuddha:
          q02Compact?.operatingCompact.inGrahaYuddha ?? asBool(sliceOp?.inPlanetaryWar),
        grahaYuddhaRole:
          q02Compact?.operatingCompact.grahaYuddhaRole ??
          asStr(vedicP?.grahaYuddhaRole) ??
          asStr(sliceOp?.planetaryWarRole),
        avasthas: {
          baladi:
            q02Compact?.operatingCompact.baladiAvastha ??
            asStr(avasthaEntry?.baladiAvastha) ??
            asStr(sliceOp?.baladiAvastha),
          baladiStrengthPercent: asNum(avasthaEntry?.baladiStrengthPercent),
          jagradadi: asStr(avasthaEntry?.jagradadiAvastha),
          deeptadi: asStr(avasthaEntry?.deeptadiAvastha),
        },
      },
      shadbala: shadbalaBlock,
      ashtakavargaNatalSignBavBindus: bavBindus,
      vimshopaka: isClassical
        ? {
            shodashvargaScore: vimScore,
            normalizedRatio: vimRatio,
            tier: asStr(vimPlanetMod?.tier) ?? null,
            allSchemes: vimPlanetMod
              ? (asRec(vimPlanetMod.schemeScores ?? vimPlanetMod.byScheme) ?? null)
              : null,
          }
        : null,
    };
  });

  // Houses (All 12)
  const savArr = vedic?.ashtakavarga?.sarvashtakavarga ?? [];
  const ascRecVedic = asRec(vedic?.ascendant);
  const ascSignIdx = asNum(ascRecVedic?.signIndex) ?? 0;

  let bhavabalaSourceFound = 'unavailable';
  const housesAll12: ClassicalHouseDossierRow[] = Array.from({ length: 12 }, (_, idx) => {
    const houseNumber = idx + 1;
    const entityRef = `house:${houseNumber}`;
    const k08H = k08?.houseDeliverabilityProfiles[houseNumber];
    const q07HSum = q07q08?.normalizedCanonical.houseSummaryByNumber[houseNumber];
    const q07HFull =
      q07q08?.expandedForensic?.q07WithOverlay?.houseProfiles?.byHouse?.[
        houseNumber as keyof typeof q07q08.expandedForensic.q07WithOverlay.houseProfiles.byHouse
      ] ?? null;
    const vedicH = asRec(
      (vedic?.houses ?? []).find((h) => Number(h.house ?? h.houseNumber) === houseNumber)
    );
    const bhavaH = asRec(
      (bhavaChalit?.houses ?? []).find((h) => Number(h.house ?? h.houseNumber) === houseNumber)
    );
    const kpCusp = asRec(
      (kpFrame?.cusps ?? []).find((c) => Number(c.house ?? c.houseNumber) === houseNumber)
    );
    const bbFocused = asRec(csHousesFocused?.[String(houseNumber)]);
    const bbExtH =
      bhavabalaExtHouses.find((h) => Number(h.house ?? h.houseNumber) === houseNumber) ?? null;
    const k06HR =
      k01ToK07?.k06Structural?.natalStructuralSignature?.houseArchitecture?.houseRecords?.find(
        (hr) => hr.houseNumber === houseNumber
      ) ?? null;

    const sliceH = sliceHouseList.find((h) => Number(h.houseNumber) === houseNumber) ?? null;
    const sliceCusp = asRec(sliceH?.cuspDetails);

    const wholeSignIdx = (ascSignIdx + idx) % 12;
    const savBindus =
      q07HSum?.savBindus ?? asNum(savArr[wholeSignIdx]) ?? asNum(sliceH?.savBindus);

    const bbVirupas =
      q07HFull?.bhavabala.totalVirupas ??
      k08H?.dimensions.bhavabalaVirupas ??
      asNum(bbFocused?.bhavabalaTotalVirupas) ??
      asNum(bbExtH?.totalVirupas) ??
      asNum(sliceH?.bhavabalaVirupas);
    const bbRupas =
      q07HFull?.bhavabala.totalRupas ??
      asNum(bbFocused?.bhavabalaTotalRupas) ??
      asNum(bbExtH?.totalRupas) ??
      asNum(sliceH?.bhavabalaRupas) ??
      (bbVirupas !== null ? Number((bbVirupas / 60).toFixed(4)) : null);
    const bbSrc =
      q07HFull?.bhavabala.source ?? (bbVirupas !== null ? 'canonical_or_provider' : 'unavailable');
    if (bbSrc !== 'unavailable') bhavabalaSourceFound = bbSrc;

    const wholeSignOccupants =
      q07HFull?.occupants.wholeSignOccupants ??
      k06HR?.occupants.map(stripEntityPrefix) ??
      asArr<string>(sliceH?.wholeSignOccupants);

    return {
      houseNumber,
      entityRef,
      wholeSign: {
        sign:
          k08H?.wholeSignName ??
          q07HFull?.frames.whole_sign.houseSign ??
          asStr(vedicH?.sign) ??
          asStr(sliceH?.wholeSignName),
        lord:
          k08H?.bhaveshaSubject ??
          q07HSum?.lordPlanet ??
          q07HFull?.lordCondition.lordPlanet ??
          asStr(sliceH?.bhaveshaSubject),
        lordPlacedInHouse:
          k08H?.framesPreserved.wholeSignLordPlacedInHouse ??
          q07HFull?.lordCondition.lordPlacedInHouse ??
          asNum(sliceH?.bhaveshaWholeSignHouse),
        lordDignity: q07HFull?.lordCondition.lordHealthPhiRefs.dignityLabel ?? null,
        occupants: wholeSignOccupants,
      },
      sripatiBhavaChalit: {
        available:
          q07HFull?.frames.sripati_bhava.available ??
          Boolean(bhavaChalit) ??
          Boolean(sliceHouses?.sripatiAvailable),
        bhavaMadhyaDeg:
          q07HFull?.frames.sripati_bhava.bhavaMadhyaDeg ??
          asNum(bhavaH?.midpointLongitude ?? bhavaH?.cuspLongitude) ??
          asNum(sliceCusp?.sripatiMidpointDeg),
        bhavaSandhiStartDeg: q07HFull?.frames.sripati_bhava.bhavaSandhiStartDeg ?? null,
        bhavaSandhiEndDeg: q07HFull?.frames.sripati_bhava.bhavaSandhiEndDeg ?? null,
        occupants: q07HFull?.frames.sripati_bhava.chalitOccupants ?? [],
        shiftedFromWholeSign:
          q07HFull?.frames.sripati_bhava.shiftedOccupantsFromWholeSign ??
          k08H?.framesPreserved.sripatiShiftedOccupants ??
          [],
      },
      kpPlacidus: {
        available:
          q07HFull?.frames.placidus_cusp.available ??
          Boolean(kpFrame) ??
          Boolean(sliceHouses?.placidusKpAvailable),
        cuspLongitudeDeg:
          q07HFull?.frames.placidus_cusp.cuspLongitudeDeg ??
          asNum(kpCusp?.longitude) ??
          asNum(sliceCusp?.kpLongitudeDeg),
        sign: asStr(kpCusp?.sign) ?? asStr(sliceCusp?.kpSign),
        signLord: q07HFull?.frames.placidus_cusp.cuspalSignLord ?? asStr(kpCusp?.signLord),
        starLord:
          q07HFull?.frames.placidus_cusp.cuspalStarLord ??
          asStr(kpCusp?.starLord) ??
          asStr(sliceCusp?.kpStarLord),
        subLord:
          q07HFull?.frames.placidus_cusp.cuspalSubLord ??
          asStr(kpCusp?.subLord) ??
          k08H?.framesPreserved.kpCuspalSubLord ??
          asStr(sliceCusp?.kpSubLord),
        subSubLord: q07HFull?.frames.placidus_cusp.cuspalSubSubLord ?? asStr(kpCusp?.subSubLord),
        occupants: q07HFull?.frames.placidus_cusp.kpOccupants ?? [],
        shiftedFromWholeSign:
          q07HFull?.frames.placidus_cusp.shiftedOccupantsFromWholeSign ??
          k08H?.framesPreserved.kpShiftedOccupants ??
          [],
        kpVerdict: null,
      },
      bhavabala: {
        available: bbVirupas !== null,
        source: bbSrc,
        verificationStatus:
          q07HFull?.bhavabala.verificationStatus ?? asStr(bbFocused?.verificationStatus),
        totalVirupas: bbVirupas,
        totalRupas: bbRupas,
        rank: asNum(bbExtH?.rank ?? bbExtH?.strengthRank) ?? asNum(bbFocused?.rank),
        components: {
          bhavadhipatiVirupas:
            q07HFull?.bhavabala.components.bhavadhipatiVirupas ??
            asNum(bbExtH?.bhavadhipatiBala) ??
            asNum(bbFocused?.bhavadhipatiBalaVirupas),
          bhavaDigVirupas:
            q07HFull?.bhavabala.components.bhavaDigVirupas ??
            asNum(bbExtH?.bhavaDigBala) ??
            asNum(bbFocused?.bhavaDigBalaVirupas),
          bhavaDrishtiVirupas:
            q07HFull?.bhavabala.components.bhavaDrishtiVirupas ??
            asNum(bbExtH?.bhavaDrishtiBala) ??
            asNum(bbFocused?.bhavaDrishtiBalaVirupas),
        },
        direction: asStr(bbExtH?.direction),
        signClass: asStr(bbExtH?.signClass),
        astrowayComparisonVirupas: q07HFull?.bhavabala.astroWayPlacidusComparisonVirupas ?? null,
        missingOrBlockedComponents: q07HFull?.bhavabala.missingOrBlockedComponents ?? [],
      },
      savBindus,
      aspectsReceived:
        q07HFull?.aspects.aspectingPlanets ??
        k06HR?.aspectingPlanets.map(stripEntityPrefix) ??
        asArr<string>(sliceH?.aspectingPlanets),
      tags: {
        isLagna: houseNumber === 1,
        isKendra: [1, 4, 7, 10].includes(houseNumber),
        isTrikona: [1, 5, 9].includes(houseNumber),
        isDusthana: [6, 8, 12].includes(houseNumber),
        isUpachaya: [3, 6, 10, 11].includes(houseNumber),
        isMaraka: [2, 7].includes(houseNumber),
      },
    };
  });

  // Ashtakavarga 12-sign SAV + 7-planet BAV (NO Rahu/Ketu) + Distilled Reductions
  const rawAv = vedic?.ashtakavarga ?? null;
  const rawBavMap =
    asRec(rawAv?.bhinnashtakavarga) ?? asRec(localModules?.localAshtakavarga?.data?.bhinnashtakavarga);
  const bavByClassicalPlanet: Record<string, number[]> = {};
  if (rawBavMap) {
    for (const pl of Q02_CLASSICAL_PLANETS) {
      const arr = rawBavMap[pl];
      if (Array.isArray(arr)) bavByClassicalPlanet[pl] = arr.map((x) => Number(x));
    }
  }
  const savArrClean =
    Array.isArray(savArr) && savArr.length === 12
      ? savArr.map((x) => Number(x))
      : asArr<Record<string, unknown>>(asRec(sliceOverview?.houseExtremes)?.savByHouse)
          .map((h) => asNum(h.savBindus))
          .filter((x): x is number => x !== null);

  const avPerPlanetDistilled = asRec(avReductionsMod?.perPlanet)
    ? Object.fromEntries(
        Object.entries(asRec(avReductionsMod?.perPlanet)!).map(([pl, pData]) => {
          const pd = asRec(pData);
          return [
            pl,
            {
              rashiPinda: pd?.rashiPinda ?? null,
              grahaPinda: pd?.grahaPinda ?? null,
              sodhyaPinda: pd?.sodhyaPinda ?? null,
            },
          ];
        })
      )
    : null;

  // Distilled Vargas (D1..D60: ascendant sign + planet sign/degree, stripping raw metadata)
  const vargasRaw = vedic?.vargas ?? null;
  const chartsByDivision: Record<string, unknown> = {};
  if (vargasRaw?.chartsByDivision) {
    for (const [divKey, divVal] of Object.entries(vargasRaw.chartsByDivision)) {
      const dRec = asRec(divVal);
      if (!dRec) continue;
      const asc = asRec(dRec.ascendant);
      const planets = asArr<Record<string, unknown>>(dRec.planets);
      chartsByDivision[divKey] = {
        varga: divKey,
        ascendantSign: asc?.sign ?? null,
        ascendantDeg: degInSignFromRec(asc),
        planets: planets.map((p) => ({
          planet: p.name,
          sign: p.sign ?? null,
          deg: degInSignFromRec(p),
          ...(p.is_retrograde === true || p.isRetrograde === true ? { retrograde: true } : {}),
        })),
      };
    }
  } else {
    for (const d of asArr<Record<string, unknown>>(sliceVargas?.divisions)) {
      if (typeof d.division === 'string') chartsByDivision[d.division] = d;
    }
  }

  // Distilled Cross-Varga Matrix (planet -> division: sign instead of raw nested arrays)
  const rawMatrix = k01ToK07?.k06Structural?.natalStructuralSignature?.divisionalArchitecture?.matrixByPlanet;
  const crossVargaMatrix = rawMatrix
    ? Object.entries(rawMatrix).map(([planet, frames]) => ({
        planet,
        signsByDivision: asRec(frames)
          ? Object.fromEntries(
              Object.entries(asRec(frames)!).map(([f, v]) => {
                const vr = asRec(v);
                return [f, vr ? { sign: vr.sign ?? null, dignity: vr.dignity ?? null } : v];
              })
            )
          : frames,
      }))
    : asArr(sliceVargas?.d1VsD9Comparisons);

  // Distilled Vimshottari Timeline
  const vimDasha = asRec(vedic?.vimshottariDasha);
  const mahadashasClean = asArr<Record<string, unknown>>(vimDasha?.mahadashas).map((md) => ({
    lord: md.lord ?? null,
    start: md.start_date ?? md.startDate ?? null,
    end: md.end_date ?? md.endDate ?? null,
    durationYears: md.duration_years ?? md.durationYears ?? null,
  }));

  // Distilled KP System (keep cusps, significators, ruling planets, strip boilerplate)
  const kpAvailable = Boolean(
    (kpFrame?.cusps && kpFrame.cusps.length > 0) || asBool(sliceOverview?.kpAvailable)
  );
  const kpCuspsClean = (kpFrame?.cusps ?? []).map((c) => {
    const cr = asRec(c);
    return {
      house: cr?.house ?? cr?.houseNumber ?? null,
      sign: cr?.sign ?? null,
      deg: degInSignFromRec(cr),
      signLord: cr?.signLord ?? null,
      starLord: cr?.starLord ?? null,
      subLord: cr?.subLord ?? null,
      subSubLord: cr?.subSubLord ?? null,
    };
  });

  // Distilled Western Aspects (planet1, aspect, planet2, orb — omitting boilerplate)
  const westernAspectsClean = (westernFrame?.aspects ?? []).map((a) => {
    const ar = asRec(a);
    return {
      p1: ar?.planet1 ?? ar?.p1 ?? ar?.bodyA ?? null,
      aspect: ar?.type ?? ar?.aspect ?? ar?.aspectName ?? null,
      p2: ar?.planet2 ?? ar?.p2 ?? ar?.bodyB ?? null,
      orbDeg: asNum(ar?.orb),
    };
  });

  const classicalDossier: ClassicalDossierParityBlock = {
    availability: compiled
      ? 'available'
      : slices
      ? 'truncated_in_slice_projection'
      : 'unavailable',
    ascendant: {
      vedicD1: distillAscendantFrame(
        k01ToK07?.k02State.ascendantConditionProfile.vedicD1 ??
          sliceAscendant?.ascendant ??
          asRec(sliceOverview?.anchors)?.ascendant
      ),
      d9Navamsa: distillAscendantFrame(k01ToK07?.k02State.ascendantConditionProfile.d9Navamsa),
      bhavaChalit: distillAscendantFrame(bhavaChalit?.ascendant),
      kpCusp1: distillAscendantFrame(
        k01ToK07?.k02State.ascendantConditionProfile.kpCusp1 ?? kpFrame?.cusps?.[0]
      ),
      westernAscendant: distillAscendantFrame(
        k01ToK07?.k02State.ascendantConditionProfile.westernAscendant ??
          westernFrame?.angles?.ascendant ??
          westernFrame?.anglesDetails?.ascendant
      ),
      specialConditionFlags: {
        sandhiAndTimeSensitivity:
          k01ToK07?.k02State.ascendantConditionProfile.sandhiAndTimeSensitivity ?? null,
      },
    },
    planetsAll9,
    housesAll12,
    ashtakavarga:
      savArrClean.length > 0 || Object.keys(bavByClassicalPlanet).length > 0
        ? {
            savBySignIndex: savArrClean,
            savTotal:
              savArrClean.length === 12
                ? savArrClean.reduce((acc, v) => acc + v, 0)
                : null,
            bavByClassicalPlanet,
            reductionsAndPinda: {
              available: Boolean(avReductionsMod?.valid),
              savAfterTrikonaShodhana: asArr<number>(avReductionsMod?.savAfterTrikonaShodhana),
              savAfterTrikonaTotal: asNum(avReductionsMod?.savAfterTrikonaTotal),
              perPlanet: avPerPlanetDistilled,
            },
          }
        : null,
    vargas: {
      availableDivisions: vargasRaw?.divisionsReturned ?? Object.keys(chartsByDivision),
      chartsByDivision,
      crossVargaConsistencyMatrix: crossVargaMatrix,
      vimshopakaSummary: vimshopakaMod
        ? {
            strongest: vimshopakaMod.strongestPlanet ?? null,
            weakest: vimshopakaMod.weakestPlanet ?? null,
            byPlanetScores: asRec(vimshopakaMod.byPlanet)
              ? Object.fromEntries(
                  Object.entries(asRec(vimshopakaMod.byPlanet)!).map(([pl, v]) => {
                    const vr = asRec(v);
                    return [pl, { score: vr?.shodashvargaScore ?? null, tier: vr?.tier ?? null }];
                  })
                )
              : null,
          }
        : sliceVargas?.vimshopakaSummary ?? null,
      pushkaraNavamshaAudit:
        Object.entries(asRec(sliceVargas?.pushkaraByPlanet) ?? {}).map(([k, v]) => ({
          planet: k,
          ...(asRec(v) ?? {}),
        })) || [],
    },
    kpSystem: {
      available: kpAvailable,
      cusps12:
        kpCuspsClean.length > 0
          ? kpCuspsClean
          : sliceHouseList.map((h) => ({ houseNumber: h.houseNumber, ...asRec(h.cuspDetails) })),
      planetSignificators: kpFrame?.planetSignificators ?? [],
      houseSignificators: kpFrame?.houseSignificators ?? [],
      rulingPlanets: kpExt?.rulingPlanets ?? null,
      ascendantSub: kpExt?.ascSub ?? null,
      fortuna: kpExt?.fortuna ?? null,
      planetCuspalPositions: kpExt?.planetCuspalPosition ?? null,
    },
    jaimini: jaiminiExt
      ? {
          available: true,
          charaKarakas: asRec(jaiminiExt.karakas)?.chara ?? jaiminiExt.karakas ?? null,
          arudhaPadas: jaiminiExt.padas ?? null,
          upapada: jaiminiExt.upapada ?? null,
          atmakarakaNavamsa: jaiminiExt.atmakarakaNavamsa ?? null,
          argalaAnalysis: jaiminiExt.argalaAnalysis ?? null,
          rasiDrishti: jaiminiExt.drishtiRasi ?? null,
          grahaDrishti: jaiminiExt.drishtiGraha ?? null,
          jaiminiYogas: jaiminiExt.yogas ?? null,
        }
      : {
          available: false,
          charaKarakas: null,
          arudhaPadas: null,
          upapada: null,
          atmakarakaNavamsa: null,
          argalaAnalysis: null,
          rasiDrishti: null,
          grahaDrishti: null,
          jaiminiYogas: null,
          unavailableReason: slices
            ? 'Persisted 16-slice export omits Jaimini Karakas/Arudhas/Argala.'
            : 'Jaimini extended dataset not included in source chart payload.',
        },
    vimshottariTimeline: vimDasha
      ? {
          available: true,
          birthBalance: vimDasha.birth_balance ?? null,
          levelsObserved: asArr<string>(vimDasha.levelsObserved),
          maxDepthObserved: asNum(vimDasha.maxDepthObserved),
          mahadashas: mahadashasClean,
          antardashaWindowCount: Array.isArray(vimDasha.natalTimeline)
            ? vimDasha.natalTimeline.length
            : null,
          natalTimelineSummary: Array.isArray(vimDasha.natalTimeline)
            ? (vimDasha.natalTimeline as Array<Record<string, unknown>>).map((ad) => ({
                md: ad.mahadashaLord ?? ad.mdLord ?? ad.parentLord ?? null,
                ad: ad.antardashaLord ?? ad.lord ?? null,
                start: ad.start_date ?? ad.startDate ?? null,
                end: ad.end_date ?? ad.endDate ?? null,
              }))
            : null,
        }
      : {
          available: false,
          birthBalance: null,
          levelsObserved: [],
          maxDepthObserved: null,
          mahadashas: [],
          antardashaWindowCount: null,
          natalTimelineSummary: null,
        },
    structuralSummaries: {
      elementalModalityDistribution:
        sliceOverview?.chartStructureProfile ?? sliceStructural?.chartStructureProfile ?? null,
      westernChartTelemetry: westernFrame
        ? {
            ascendant: distillAscendantFrame(
              westernFrame.angles?.ascendant ?? westernFrame.anglesDetails?.ascendant
            ),
            midheaven: distillAscendantFrame(
              westernFrame.angles?.midheaven ?? westernFrame.anglesDetails?.midheaven
            ),
            aspectsCount: westernAspectsClean.length,
            aspects: westernAspectsClean,
          }
        : null,
      specialPoints: providerExt.specialPoints ?? null,
    },
  };

  // --------------------------------------------------------------------------
  // Epistemic Foundation & Distilled Birth-Time Sensitivity Block
  // --------------------------------------------------------------------------
  const birthInput =
    compiled?.canonicalBirthInstant?.input ??
    k01ToK07?.k01Repository?.sourceChart?.canonicalBirthInstant?.input ??
    null;
  const tzInfo =
    compiled?.canonicalBirthInstant?.timezone ??
    k01ToK07?.k01Repository?.sourceChart?.canonicalBirthInstant?.timezone ??
    null;
  const utcInfo =
    compiled?.canonicalBirthInstant?.utc ??
    k01ToK07?.k01Repository?.sourceChart?.canonicalBirthInstant?.utc ??
    null;
  const astroInfo =
    compiled?.canonicalBirthInstant?.astronomy ??
    k01ToK07?.k01Repository?.sourceChart?.canonicalBirthInstant?.astronomy ??
    null;

  const q08Block = q07q08?.expandedForensic?.q08DependabilityAndScenarios ?? null;
  const boundaryMapRaw =
    q08Block?.boundarySensitivityMap ??
    asRec(asRec(sliceDependability?.boundarySensitivityMap)?.boundarySensitivityMap);
  const robustCoreRaw =
    q08Block?.robustNatalCore ??
    asRec(asRec(sliceDependability?.robustNatalCore)?.robustNatalCore);

  // Distill only close/exposed boundaries (<= 2.0° or explicitly exposed) while retaining full counts
  const rawBoundaryEntries = asArr<Record<string, unknown>>(boundaryMapRaw?.entries);
  const criticalBoundaryEntries = rawBoundaryEntries
    .filter((e) => {
      const dist = asNum(e.circularDistanceDeg);
      return (
        e.classification === 'boundary_exposed' ||
        (dist !== null && dist <= 2.0)
      );
    })
    .map((e) => ({
      subject: e.subject,
      boundaryDomain: e.boundaryDomain,
      currentValue: e.currentValue,
      nearestBoundaryDeg: e.nearestBoundaryDeg,
      circularDistanceDeg: e.circularDistanceDeg,
      classification: e.classification,
    }));

  const distillCoreBucket = (items: unknown[]) =>
    items.map((item) => {
      const r = asRec(item);
      if (!r) return item;
      return {
        ref: r.propositionId,
        subject: stripEntityPrefix(asStr(r.subjectEntityId)),
        title: r.title,
        statement: r.statement,
        dependabilityClass: r.dependabilityClass,
      };
    });

  const q08ScenariosDistilled = asArr<Record<string, unknown>>(
    q08Block?.scenarioGeneration?.scenarios ??
      asRec(sliceDependability?.stressTestingResults)?.scenarioDeltas
  ).map((sc) => {
    const snap = asRec(sc.snapshot);
    return {
      scenarioId: sc.scenarioId,
      label: sc.label,
      kind: sc.kind,
      timeDeltaMinutes: sc.timeDeltaMinutes ?? 0,
      lahiriAscendant: snap ? `${snap.lahiriAscendantSign ?? '?'} (${snap.lahiriAscendantDeg ?? '?'}°)` : null,
      notes: sc.notes ?? [],
    };
  });

  const k06ScenariosDistilled = asArr<Record<string, unknown>>(
    k01ToK07?.k06Structural?.natalStructuralSignature?.robustnessProfile?.sensitivity?.scenarios
  ).map((sc) => ({
    scenarioId: sc.scenarioId,
    label: sc.label,
    signOrHouseChanges: asArr(sc.signOrHouseFlips ?? sc.structuralChanges ?? sc.deltas),
    astronomicalDeltasCount: asArr(sc.astronomicalChanges).length,
  }));

  const omissionsInfo = collectOmissionsAndLimitations({
    origin: evidenceOrigin,
    bundle,
    slicesExport: input.persistedSlicesExport,
    jaiminiAvailable: classicalDossier.jaimini.available,
    shadbalaSubcomponentsCount,
    bhavabalaSource: bhavabalaSourceFound,
    hasK10: Boolean(k10Bundle),
  });

  const bridgeReport = bundle?.bridge.bridgeReport ?? asRec(sliceDependability?.bridgeProvenance);

  const epistemicFoundation: NatalAnalyticalDigest['epistemicFoundation'] = {
    identity: {
      profileId: bundle?.profileId ?? input.profileMeta?.profileId ?? asStr(sliceMeta?.profileId),
      profileName:
        birthInput?.name ?? input.profileMeta?.profileName ?? asStr(sliceMeta?.profileName),
      birthDate:
        birthInput?.birthDate ?? input.profileMeta?.birthDate ?? asStr(sliceMeta?.birthDate),
      birthTime:
        birthInput?.birthTime ?? input.profileMeta?.birthTime ?? asStr(sliceMeta?.birthTime),
      utcIso: utcInfo?.iso ?? null,
      julianDayUt: utcInfo?.julianDayUt ?? null,
      ianaTimezone: tzInfo?.ianaTimezone ?? input.profileMeta?.ianaTimezone ?? null,
      historicalUtcOffsetHours: tzInfo?.historicalUtcOffsetHours ?? null,
      coordinates: {
        latitude: birthInput?.latitude ?? input.profileMeta?.latitude ?? null,
        longitude: birthInput?.longitude ?? input.profileMeta?.longitude ?? null,
      },
      locationLabel:
        birthInput
          ? [birthInput.city, birthInput.state, birthInput.country].filter(Boolean).join(', ') || null
          : input.profileMeta?.locationLabel ?? null,
      birthTimePrecision: birthInput?.birthTimePrecision ?? null,
      birthTimeUncertaintyMinutes: birthInput?.birthTimeUncertaintyMinutes ?? null,
    },
    traditionAndConventions: {
      tradition: 'vedic_sidereal',
      ayanamsa: asStr(bridgeReport?.ayanamsa) ?? asStr(sliceMeta?.ayanamsa) ?? 'lahiri',
      ayanamsaDegrees: astroInfo?.lahiriAyanamsaApproxDeg ?? null,
      nodeConvention:
        asStr(bridgeReport?.nodeConvention) ??
        asStr(sliceMeta?.nodeConvention) ??
        birthInput?.nodeConvention ??
        null,
      primaryHouseSystem: 'whole_sign',
      supportedHouseFrames: ['whole_sign', 'sripati_bhava_chalit', 'kp_placidus'],
      frameSeparationEnforced: true,
      calculationConventions: distillConventions(layerB?.calculationConventions),
    },
    provenance: {
      evidenceOrigin,
      bridgeStatus: asStr(bridgeReport?.bridgeStatus) ?? asStr(sliceMeta?.bridgeStatus),
      canonicalStrengthStatus:
        asStr(bridgeReport?.canonicalStrengthStatus) ??
        asStr(sliceMeta?.canonicalStrengthStatus),
      prunedForProductionLean: bundle?.prunedForProductionLean ?? null,
      datasetCompletenessSummary:
        compiled?.manifest?.comprehensiveFoundationalCompleteness ??
        sliceDependability?.datasetManifestSummary ??
        null,
      externalValidationBlockers: compiled?.externalValidationBlockers ?? [],
    },
    birthTimeAndBoundarySensitivity: {
      birthDataIntegrityProfile:
        q08Block?.birthDataIntegrityProfile ??
        sliceDependability?.birthDataIntegrityProfile ??
        null,
      dependabilitySummary:
        q07q08?.normalizedCanonical?.dependabilityAndLineageSummary ??
        sliceOverview?.dependabilitySummary ??
        null,
      boundarySensitivityMap: boundaryMapRaw
        ? {
            countsByClassification:
              (boundaryMapRaw.countsByClassification as Record<string, number>) ?? {},
            exposedSubjects: asArr(boundaryMapRaw.exposedSubjects),
            unboundedSubjects: asArr(boundaryMapRaw.unboundedSubjects),
            entries: criticalBoundaryEntries,
          }
        : null,
      q08SensitivityScenarios: q08ScenariosDistilled,
      k06SensitivityScenarios: k06ScenariosDistilled,
      sandhiBoundaryEntities:
        k01ToK07?.k06Structural?.natalStructuralSignature?.robustnessProfile?.sensitivity
          ?.sandhiBoundaryEntities ?? [],
      robustNatalCoreSummary: robustCoreRaw
        ? {
            countsByBucket: (robustCoreRaw.countsByBucket as Record<string, number>) ?? {},
            bucketA_robust_core: distillCoreBucket(asArr(robustCoreRaw.bucketA_robust_core)),
            bucketB_stable_and_conditional: distillCoreBucket(
              asArr(robustCoreRaw.bucketB_stable_and_conditional)
            ),
            bucketC_sensitive: distillCoreBucket(asArr(robustCoreRaw.bucketC_sensitive)),
            bucketD_indeterminate: distillCoreBucket(asArr(robustCoreRaw.bucketD_indeterminate)),
          }
        : null,
      methodologicalVsComputationalRecords: q08Block?.methodologicalVsComputational
        ? [q08Block.methodologicalVsComputational]
        : asArr(
            asRec(
              asRec(sliceDependability?.methodologicalStabilityExplorer)?.methodologicalVsComputational
            )?.records
          ),
      q03AscendantCondition:
        q03?.expandedForensic?.foundationalStructuralProfile
          ? distillQ03AscendantCondition(
              q03.expandedForensic.foundationalStructuralProfile,
              q03.normalizedCanonical
            )
          : sliceAscendant
          ? {
              positionalCondition: sliceAscendant.positionalCondition,
              lagneshCondition: sliceAscendant.lagneshCondition,
              firstHouseStructuralCondition: sliceAscendant.firstHouseStructuralCondition,
              ascendantLagneshAlignment: sliceAscendant.ascendantLagneshAlignment,
              activeFingerprintIds: sliceAscendant.activeFingerprintIds,
            }
          : null,
    },
    omissionsAndLimitations: {
      structuredOmissions: omissionsInfo.structuredOmissions,
      limitations: omissionsInfo.limitations,
      bridgeCaveats: asArr<string>(bridgeReport?.caveats),
    },
    epistemicLocks: {
      compositeAuthorized: false,
      canonicalEventProbability: null,
      empiricalStatus: 'not_validated',
      rahuKetuShadbalaBavStrictlyNull: true,
      nonSubtractionEnforced: true,
      zeroNodeBuiltins: true,
      zeroLlmCalls: true,
    },
  };

  // --------------------------------------------------------------------------
  // Block 2: Distilled Planetary Intelligence (All 9 Grahas)
  // --------------------------------------------------------------------------
  const pmlEntriesAll =
    k01ToK07?.k05Interaction?.pml?.entries ?? asArr<Record<string, unknown>>(sliceModifications?.pmlEntries);
  const k08AllResp =
    k08?.planetaryResponsibilityProfiles ??
    asArr<Record<string, unknown>>(sliceDeliverability?.planetaryResponsibilities);
  const neechaAuditsAll = (
    k01ToK07?.k05Interaction?.neechaBhangaAudit ??
    asArr<Record<string, unknown>>(sliceModifications?.neechaBhangaAudit)
  ).map(distillNeechaBhangaAudit);

  const byPlanet = {} as Record<PlanetaryStateSubjectName, PlanetaryIntelligenceEntry>;
  for (const planet of ALL_9_GRAHAS) {
    const isClassical = CLASSICAL_7_PLANETS.has(planet);
    const entityRef = `planet:${planet}`;
    const k03Ori = k01ToK07?.k03Authority.functionalOrientationProfiles?.[planet] ?? null;
    const k03Cears = (k01ToK07?.k03Authority.cearRecords ?? []).filter(
      (c) => c.subject.id === planet || c.subject.id === entityRef || c.subject.name === planet
    );
    const q04Vec = q04?.normalizedCanonical.vectorsBySubject[planet] ?? null;
    const q04Forensic = q04?.expandedForensic?.planetaryAuthorityProfiles?.[planet] ?? null;
    const q02Forensic = isClassical
      ? q02?.expandedForensic?.planetaryHealthProfiles?.[
          planet as (typeof Q02_CLASSICAL_PLANETS)[number]
        ] ?? null
      : q02?.expandedForensic?.nodalConditionProfiles?.[planet as 'Rahu' | 'Ketu'] ?? null;
    const q02Compact = isClassical
      ? q02?.normalizedCanonical?.classicalPlanetsCompact?.[
          planet as (typeof Q02_CLASSICAL_PLANETS)[number]
        ] ?? null
      : q02?.normalizedCanonical?.nodalProfilesCompact?.[planet as 'Rahu' | 'Ketu'] ?? null;
    const q07Mixed =
      q07q08?.expandedForensic?.q07WithOverlay?.mixedConditionResolution?.bySubject?.[planet] ?? null;

    const sliceP =
      (isClassical
        ? sliceClassicalList.find((r) => r.planet === planet)
        : sliceNodeList.find((r) => r.planet === planet)) ?? null;

    const planetPmls = pmlEntriesAll
      .filter((entry) => {
        const eRec = asRec(entry);
        const tid = asStr(asRec(eRec?.targetEntity)?.id) ?? asStr(eRec?.targetEntityId) ?? '';
        return tid === planet || tid === entityRef;
      })
      .map(distillPmlEntry);

    const rawStateTransition =
      k01ToK07?.k05Interaction?.stateTransitions?.byEntityId?.[entityRef] ??
      k01ToK07?.k05Interaction?.stateTransitions?.byEntityId?.[planet] ??
      null;
    const stateTransition = distillPlanetStateTransition(rawStateTransition);

    const k08Resp = k08AllResp.filter((r) => {
      const rec = asRec(r);
      return rec?.subject === planet || rec?.subject === entityRef;
    });
    const statusSet = Array.from(
      new Set(
        k08Resp
          .map((r) => asStr(asRec(r)?.deliverabilityStatus))
          .filter((x): x is string => Boolean(x))
      )
    );

    const planetNb =
      neechaAuditsAll.find((nb) => {
        const rec = asRec(nb);
        return rec?.subject === planet || rec?.entityId === entityRef || rec?.entityId === planet;
      }) ?? null;

    const residualConstraints: string[] = [];
    for (const r of k08Resp) {
      const oc = asRec(asRec(r)?.operatingConstraints);
      for (const rc of asArr<string>(oc?.residualConstraints)) {
        if (!residualConstraints.includes(rc)) residualConstraints.push(rc);
      }
    }

    const q02DimsRaw =
      (q02Forensic as { dimensionRecords?: unknown[]; dimensions?: unknown[] } | null)
        ?.dimensionRecords ??
      (q02Compact as { dimensionRecordsCompact?: unknown[]; dimensionsCompact?: unknown[] } | null)
        ?.dimensionRecordsCompact ??
      (q02Compact as { dimensionsCompact?: unknown[] } | null)?.dimensionsCompact ??
      asArr(sliceP?.phiDimensions ?? sliceP?.dimensions);

    byPlanet[planet] = {
      planet,
      entityRef,
      isClassicalPlanet: isClassical,
      shadbalaApplicable: isClassical,
      ashtakavargaApplicable: isClassical,
      authorityK03AndQ04: {
        k03FunctionalOrientation: k03Ori ?? sliceP?.functionalOrientation ?? null,
        k03HighestAuthority:
          k03Cears.length > 0
            ? k03Cears.map((c) => c.authorityClassification).sort()[0]
            : null,
        k03LowestAuthority:
          k03Cears.length > 0
            ? k03Cears.map((c) => c.authorityClassification).sort().slice(-1)[0]
            : null,
        cearCount: k03Cears.length > 0 ? k03Cears.length : null,
        q04AuthorityVector: q04Vec
          ? {
              axes: asRec(q04Vec)?.dimensionVector ?? q04Vec,
            }
          : sliceP?.paiVector ?? null,
        q04ActiveFingerprints:
          q04Forensic?.authorityFingerprints?.activeFingerprintIds ?? [],
      },
      operatingHealthQ02AndQ07: {
        trustCeiling:
          (q02Compact as { trustCeiling?: string; reliabilityCeiling?: string } | null)?.trustCeiling ??
          (q02Compact as { reliabilityCeiling?: string } | null)?.reliabilityCeiling ??
          asStr(sliceP?.trustCeiling ?? sliceP?.reliabilityCeiling),
        q02Dimensions: asArr(q02DimsRaw).map(distillQ02Dimension),
        q02ActiveFingerprints:
          (q02Compact as { fingerprintsCompact?: unknown[] } | null)?.fingerprintsCompact ??
          asArr(sliceP?.fingerprints),
        q02CompetingChannelBalance:
          (q02Compact as { modificationsAndChannelsCompact?: unknown } | null)
            ?.modificationsAndChannelsCompact ??
          sliceP?.competingInfluences ??
          null,
        q02StrictVsComprehensiveDelta:
          isClassical
            ? q02?.expandedForensic?.dualViewsAndDependability?.strictNonProvisionalSummary
                ?.strictVsComprehensiveDeltaCountByPlanet?.[
                planet as (typeof Q02_CLASSICAL_PLANETS)[number]
              ] ?? null
            : null,
        q07MixedConditionProfile: q07Mixed,
      },
      modificationsK05: {
        stateTransition,
        pmlEntries: planetPmls,
        residualConstraints,
        neechaBhangaAudit: planetNb,
      },
      deliverabilityK08: {
        overallStatuses: statusSet,
        perResponsibilityProfiles: k08Resp.map((r) =>
          distillK08Responsibility(r, pathwayLabelById)
        ),
        truncatedInSource: !k08 && Boolean(slices) && k08Resp.length === 0,
      },
    };
  }

  // --------------------------------------------------------------------------
  // Block 3: Distilled Structural & Relational Intelligence (K04 + K06 S01-S16)
  // --------------------------------------------------------------------------
  const k04 = k01ToK07?.k04Relational ?? null;
  const k06 = k01ToK07?.k06Structural ?? null;
  const nss = k06?.natalStructuralSignature ?? null;
  const sliceRel = asRec(sliceDispositors?.relationalSummary ?? slicePlanets?.relationalSummary);
  const sliceD1Disp = asRec(sliceDispositors?.d1Dispositor);

  // Distill Dispositor Architecture into explicit structural findings
  const rawBasins = asArr<Record<string, unknown>>(
    k04?.dispositorAnalysis?.primaryD1Frame?.terminalBasins ?? sliceD1Disp?.terminalBasins
  );
  const rawSubjectProfiles =
    k04?.dispositorAnalysis?.primaryD1Frame?.subjectProfiles ?? sliceD1Disp?.subjectDependencies;
  const rawBottlenecks = asArr<Record<string, unknown>>(
    nss?.vulnerabilityProfile?.bottlenecks ?? sliceStructural?.bottlenecks
  );
  const rawCritDeps = asArr<Record<string, unknown>>(
    nss?.criticalityProfile ?? sliceStructural?.criticalityProfile
  );
  const d1DciSummary =
    nss?.dependencyArchitecture?.d1DciSummary ??
    (sliceD1Disp
      ? { dci: sliceD1Disp.dci, hasSingleFinalDispositor: sliceD1Disp.hasSingleFinalDispositor }
      : null);

  const cycleBasins = rawBasins.filter((b) => b.terminalKind === 'cycle');
  const fixedBasins = rawBasins.filter((b) => b.terminalKind === 'self_rulership' || b.terminalKind === 'fixed_point');
  const architectureType =
    rawBasins.length === 0
      ? 'unavailable'
      : cycleBasins.length === 1 && fixedBasins.length === 0
      ? 'centralized_cyclic_dispositor_network'
      : fixedBasins.length === 1 && rawBasins.length === 1
      ? 'single_final_dispositor'
      : 'distributed_multi_basin_network';

  const dispositorDeductions: string[] = [];
  for (const b of rawBasins) {
    const members = asArr<string>(b.sinkMembers).map(stripEntityPrefix);
    const assigned = asArr<string>(b.assignedEntities).map(stripEntityPrefix);
    if (b.terminalKind === 'cycle') {
      dispositorDeductions.push(
        `Closed cyclic dispositor network (${members.join(', ')}) governs ${assigned.length}/9 planets (${assigned.join(', ')}), creating collective structural dependency rather than a single final dispositor; cycle transmission remains unresolved under the computational zero-amplification safeguard.`
      );
    } else {
      dispositorDeductions.push(
        `Terminal dispositor basin (${members.join(', ')}, kind=${String(b.terminalKind)}) anchors ${assigned.length} planet(s) (${assigned.join(', ')}).`
      );
    }
  }
  const cyclicCriticalTargets = Array.from(
    new Set(rawCritDeps.map((c) => stripEntityPrefix(asStr(c.criticalTargetEntityId))))
  ).filter(Boolean);
  if (cyclicCriticalTargets.length > 0) {
    const unresolvedBtns = Array.from(
      new Set(
        rawBottlenecks
          .filter((bt) => bt.executionStatus === 'unresolved')
          .map((bt) => stripEntityPrefix(asStr(bt.limitingNodeEntityId)))
          .filter(Boolean)
      )
    );
    if (unresolvedBtns.length > 0) {
      dispositorDeductions.push(
        `${cyclicCriticalTargets.join(', ')} act as concentrated structural dependencies within the network; ${unresolvedBtns.join(', ')} remain unresolved rather than established functional constraints under the cycle safeguard.`
      );
    }
  }

  if (dispositorDeductions.length === 0 && sliceD1Disp) {
    const members = asArr<string>(sliceD1Disp.terminalBasinMembers ?? sliceD1Disp.cycleMembers).map(stripEntityPrefix);
    const hasSingle = sliceD1Disp.hasSingleFinalDispositor;
    if (members.length > 0) {
      dispositorDeductions.push(
        hasSingle
          ? `Single final dispositor anchor (${members.join(', ')}) from persisted slice summary.`
          : `Cyclic/collective dispositor network (${members.join(', ')}) from persisted slice summary (no single final dispositor).`
      );
    } else {
      dispositorDeductions.push(
        `Persisted slice dispositor summary preserved (hasSingleFinalDispositor=${String(hasSingle ?? 'unknown')}).`
      );
    }
  }

  const rawSubjectProfilesRec = asRec(rawSubjectProfiles);
  const chainsDistilled = rawSubjectProfilesRec
    ? Object.fromEntries(
        Object.entries(rawSubjectProfilesRec).map(([subj, val]) => {
          const v = asRec(val);
          const props = asRec(v?.properties);
          const depth = asRec(props?.depth ?? v?.depth);
          const qual = asRec(props?.quality);
          const red = asRec(props?.redundancy);
          return [
            stripEntityPrefix(subj),
            {
              directDispositor: stripEntityPrefix(asStr(v?.directDispositorSubject ?? v?.directDispositor)),
              terminalKind: depth?.terminalKind ?? v?.terminalKind ?? null,
              hopsToBasin: depth?.hopsToTerminalBasin ?? v?.hopsToTerminalBasin ?? null,
              chainPath: asArr<string>(depth?.chainPathEntityIds ?? v?.chainPathEntityIds).map(stripEntityPrefix),
              sccMembers: asArr<string>(v?.sccMembers).map(stripEntityPrefix),
              dispositorQuality: qual?.qualitativeSummary ?? null,
              inParivartana: red?.inParivartana ?? null,
            },
          ];
        })
      )
    : Array.isArray(rawSubjectProfiles)
    ? Object.fromEntries(
        asArr<Record<string, unknown>>(rawSubjectProfiles).map((v) => {
          const subj = stripEntityPrefix(asStr(v.subject ?? v.entityId ?? v.planet) ?? 'unknown');
          const props = asRec(v.properties);
          const depth = asRec(props?.depth ?? v.depth);
          const qual = asRec(props?.quality);
          const red = asRec(props?.redundancy);
          return [
            subj,
            {
              directDispositor: stripEntityPrefix(asStr(v.directDispositorSubject ?? v.directDispositor)),
              terminalKind: depth?.terminalKind ?? v.terminalKind ?? null,
              hopsToBasin: depth?.hopsToTerminalBasin ?? v.hopsToTerminalBasin ?? null,
              chainPath: asArr<string>(depth?.chainPathEntityIds ?? v.chainPathEntityIds).map(stripEntityPrefix),
              sccMembers: asArr<string>(v.sccMembers).map(stripEntityPrefix),
              dispositorQuality: qual?.qualitativeSummary ?? null,
              inParivartana: red?.inParivartana ?? null,
            },
          ];
        })
      )
    : null;

  const distilledBasins = rawBasins.map((b) => ({
    basinId: b.basinId,
    terminalKind: b.terminalKind,
    sinkMembers: asArr<string>(b.sinkMembers).map(stripEntityPrefix),
    assignedCount: b.assignedCount ?? asArr(b.assignedEntities).length,
    assignedEntities: asArr<string>(b.assignedEntities).map(stripEntityPrefix),
  }));

  const vedicAspectEdgesDistilled = (k04?.nig?.edges ?? [])
    .filter(
      (e) =>
        e.chartFrame === 'vedic_lahiri' &&
        (e.family === 'aspect' || e.relationshipType.includes('drishti'))
    )
    .map((e) => ({
      from: stripEntityPrefix(e.sourceEntityId),
      to: stripEntityPrefix(e.targetEntityId),
      aspectType: e.relationshipType,
      status: e.qualificationStatus,
    }));

  const structuralAndRelational: NatalAnalyticalDigest['structuralAndRelational'] = {
    availability: k04 && k06 ? 'available' : slices ? 'truncated_in_slice_projection' : 'unavailable',
    dispositorArchitecture: {
      architectureType,
      structuralDeductions: dispositorDeductions,
      chainsBySubject: chainsDistilled,
      terminalBasins: distilledBasins,
      parivartanaExchanges:
        k04?.dispositorAnalysis?.primaryD1Frame?.mutualDispositorPairs ??
        asArr(sliceD1Disp?.mutualDispositorPairs),
      tarjanCollectiveCores: asArr<Record<string, unknown>>(
        nss?.dependencyArchitecture?.collectivePlanetaryCores ?? sliceStructural?.collectivePlanetaryCores
      ).map((core) => ({
        sccId: core.sccId ?? null,
        members: asArr<string>(core.members ?? core.memberEntityIds).map(stripEntityPrefix),
        safeguard: core.safeguardApplied ?? core.cycleSafeguardApplied ?? null,
      })),
      d1DciSummary,
    },
    authorityConcentrationS02:
      nss?.authorityDistribution ?? asArr(sliceStructural?.authorityConcentration),
    panchadhaMaitri:
      asArr(localModules?.panchadhaMaitri?.data?.pairs ?? localModules?.panchadhaMaitri?.data) ||
      asArr(sliceRel?.panchadhaMaitriPairs),
    grahaDrishtiAndConjunctions: {
      aspectEdges:
        vedicAspectEdgesDistilled.length > 0
          ? vedicAspectEdgesDistilled
          : asArr(sliceRel?.grahaDrishtiEdges),
      tightConjunctions:
        k01ToK07?.k05Interaction?.focusedConsumption?.tightConjunctions ?? [],
      nigSummary: {
        nodeCount: k04?.nig?.nodes?.length ?? k01ToK07?.manifest?.summaryCounts?.nigNodeCount ?? null,
        edgeCount: k04?.nig?.edges?.length ?? k01ToK07?.manifest?.summaryCounts?.nigEdgeCount ?? null,
        projectionsCount: k04?.nig?.projections ? Object.keys(k04.nig.projections).length : null,
      },
      p08PlanetaryFootprints:
        k04?.p08InfluenceFootprint?.subjectFootprints
          ? Object.values(k04.p08InfluenceFootprint.subjectFootprints).map(
              distillP08FootprintSummary
            )
          : asArr(sliceRel?.planetHouseFootprintMatrix),
    },
    criticalDependenciesS03: rawCritDeps.map((c) => ({
      subject: stripEntityPrefix(asStr(c.subjectEntityId)),
      criticalTarget: stripEntityPrefix(asStr(c.criticalTargetEntityId)),
      dependencyClass: c.dependencyClass,
      counterfactualReachabilityDrop: c.counterfactualReachabilityDrop,
      isMandatoryDominator: c.isMandatoryDominator,
      alternativeDisjointPaths: c.alternativeDisjointPaths,
      targetConditionStatus: c.targetConditionStatus ?? null,
    })),
    bottlenecksS04: rawBottlenecks.map((bt) => ({
      limitingNode: stripEntityPrefix(asStr(bt.limitingNodeEntityId)),
      targetEntity: stripEntityPrefix(asStr(bt.targetEntityId)),
      bottleneckType: bt.bottleneckType,
      structuralDependencyLabel: neutralizeCiToken(bt.bottleneckType),
      executionStatus: bt.executionStatus,
      limitingFactor: bt.limitingFactor,
      downstreamExposure: asArr<string>(bt.downstreamExposure).map(stripEntityPrefix),
    })),
    resilienceAndRedundancyS05S06: {
      domainResilience:
        nss?.resilienceProfile?.domainResilience ?? asArr(sliceStructural?.resilienceRecords),
      redundancyPathways:
        nss?.resilienceProfile?.redundancyPathways ?? asArr(sliceStructural?.alternativePathways),
    },
    foundationalIntegrityS07: nss?.foundationalProfile ?? null,
    houseArchitectureS08: {
      houseStructuralRecords: asArr<Record<string, unknown>>(
        nss?.houseArchitecture?.houseRecords ??
          asRec(sliceStructural?.houseInterconnectionSummary)?.houseRecords
      ).map((hr) => {
        const facetsRaw = asRec(hr.facets);
        const facetsDistilled = facetsRaw
          ? Object.fromEntries(
              Object.entries(facetsRaw).map(([fk, fv]) => {
                const fr = asRec(fv);
                if (!fr) return [fk, fv];
                const { evidenceRefs: _drop, sourceEvidenceIds: _drop2, ...keep } = fr;
                return [fk, keep];
              })
            )
          : null;
        return {
          house: hr.houseNumber,
          sign: hr.signName,
          bhavesha: hr.bhaveshaSubject,
          occupants: asArr<string>(hr.occupants).map(stripEntityPrefix),
          aspectingPlanets: asArr<string>(hr.aspectingPlanets).map(stripEntityPrefix),
          facets: facetsDistilled,
        };
      }),
      houseInterconnectionMatrixSummary:
        nss?.houseArchitecture?.houseInterconnectionMatrix ??
        sliceStructural?.houseInterconnectionSummary ??
        null,
    },
    reinforcementsAndConstraintsS10S11: {
      reinforcements: nss?.robustnessProfile?.reinforcementRecords ?? [],
      constraints: nss?.vulnerabilityProfile?.constraints ?? [],
    },
    balanceAndPolarisationS12: nss?.robustnessProfile?.structuralBalanceProfiles ?? [],
    crossVargaArchitectureS13: nss?.divisionalArchitecture
      ? {
          framesEvaluated: nss.divisionalArchitecture.framesEvaluated,
          divisionalContrasts: nss.divisionalArchitecture.divisionalContrasts,
          equalVargaVotingForbidden: nss.divisionalArchitecture.equalVargaVotingForbidden,
        }
      : null,
    lifeDomainInterdependenceS14: nss?.domainArchitecture ?? null,
    emergentPatternsS16:
      nss?.robustnessProfile?.emergentPatterns ?? asArr(sliceStructural?.emergentPatterns),
    structuralFindings: (k06?.findings ?? asArr(sliceStructural?.structuralFindings)).map(
      distillStructuralFinding
    ),
  };

  // --------------------------------------------------------------------------
  // Block 4: Distilled Modification Intelligence (K05 + Q05/Q06)
  // --------------------------------------------------------------------------
  const k05 = k01ToK07?.k05Interaction ?? null;
  const q05q06Exp = q05q06?.expandedForensic ?? null;
  const allConfigs = q05q06Exp?.configurations ?? [];
  const yogaConfigs = allConfigs.filter((c) => c.polarClass === 'yoga');
  const doshaConfigs = allConfigs.filter((c) => c.polarClass === 'dosha');

  const qualifiedOrConditionalYogas =
    yogaConfigs.length > 0
      ? yogaConfigs
          .filter((y) => y.qualificationState !== 'not_qualified')
          .map((y) => {
            const yp = asRec(q05q06Exp?.yogaProfiles?.[y.configurationId]);
            return {
              ref: y.configurationId,
              name: y.name,
              category: y.configurationFamily,
              chartFrame: y.chartFrame,
              qualificationState: y.qualificationState,
              purityClass: y.purityClass,
              conditionCoverageRatio: y.conditionCoverageRatio,
              dependabilityCeiling: y.dependability.overallDependabilityCeiling,
              participants: y.participants,
              definingConditions: y.definingConditions,
              structuralSignificance: y.structuralSignificance,
              completeness: yp?.completeness ?? null,
              reinforcementSummary: yp?.reinforcementSummary ?? null,
              residualSummary: yp?.residualSummary ?? null,
              activeFingerprints:
                q05q06?.normalizedCanonical?.yogaVectorsByConfigId?.[y.configurationId]
                  ?.activeFingerprints ?? [],
              limitations: y.limitations,
            };
          })
      : asArr(sliceYogasDoshas?.yogas);

  const suppressedOrFailedYogas = yogaConfigs
    .filter((y) => y.qualificationState === 'not_qualified')
    .map((y) => ({
      ref: y.configurationId,
      name: y.name,
      category: y.configurationFamily,
      qualificationState: y.qualificationState,
      definingConditions: y.definingConditions,
      limitations: y.limitations,
    }));

  const evaluatedDoshas =
    doshaConfigs.length > 0
      ? doshaConfigs.map((d) => {
          const prof = q05q06Exp?.doshaProfiles?.[d.configurationId];
          const vec = q05q06?.normalizedCanonical?.doshaVectorsByConfigId?.[d.configurationId];
          return {
            ref: d.configurationId,
            name: d.name,
            category: d.configurationFamily,
            chartFrame: d.chartFrame,
            qualificationState: d.qualificationState,
            purityClass: d.purityClass,
            dependabilityCeiling: d.dependability.overallDependabilityCeiling,
            participants: d.participants,
            originalCondition: prof?.originalCondition ?? vec?.originalConditionSummary ?? null,
            i05MitigationCancellation: prof?.mitigationCancellationTransformation ?? null,
            i06IndependentCompensation: prof?.independentCompensation ?? null,
            residualCondition: prof?.residualCondition ?? vec?.residualStatus ?? null,
            activeFingerprints: vec?.activeFingerprints ?? [],
            limitations: d.limitations,
          };
        })
      : asArr(sliceYogasDoshas?.doshas);

  // Distill I01 evaluations: retain complete notable non-trivial records (false, indeterminate, provisional-capped, high-strength blocked) + summary of true checks
  const rawI01Evals = k05?.qualificationRecords?.evaluations ?? [];
  const distilledI01Evals = rawI01Evals
    .filter(
      (e) =>
        e.combinedResult !== true ||
        e.provisionalCapped ||
        e.highStrengthOverrideBlocked ||
        e.limitations.length > 0 ||
        e.unresolvedPrerequisites.length > 0
    )
    .map((e) => ({
      ref: e.qualificationId,
      target: asStr(asRec(e.targetEntity)?.name) ?? asStr(asRec(e.targetEntity)?.id),
      targetProperty: e.targetProperty,
      formulaKind: e.formulaKind,
      result: e.combinedResult,
      trustCeiling: e.trustCeiling,
      provisionalCapped: e.provisionalCapped,
      highStrengthOverrideBlocked: e.highStrengthOverrideBlocked,
      highStrengthBlockedReason: e.highStrengthBlockedReason ?? null,
      unresolvedPrerequisites: e.unresolvedPrerequisites,
      limitations: collapseTaintedEvidenceLimitations(e.limitations),
    }));

  const rawStateTransitions = k05?.stateTransitions ?? null;
  const nonPlanetStateTransitions = rawStateTransitions?.byEntityId
    ? Object.fromEntries(
        Object.entries(rawStateTransitions.byEntityId)
          .filter(([eid, st]) => {
            if (eid.startsWith('planet:')) return false;
            const d = asRec(distillPlanetStateTransition(st));
            return (
              Number(d?.modificationsAppliedCount ?? 0) > 0 ||
              asArr(d?.propertyStates).length > 0
            );
          })
          .map(([eid, st]) => [stripEntityPrefix(eid), distillPlanetStateTransition(st)])
      )
    : null;

  const degSensRaw = asRec(k05?.degreeSensitivityRecords);
  const degSensDistilled = degSensRaw
    ? {
        pairInteractions: asArr<Record<string, unknown>>(degSensRaw.pairInteractions).map((p) => ({
          kind: p.interactionKind,
          frame: p.frame,
          entityA: asStr(asRec(p.entityA)?.name) ?? p.entityA,
          entityB: asStr(asRec(p.entityB)?.name) ?? p.entityB,
          orbDeg: p.shortestCircularArcDeg ?? p.orbDeg ?? null,
          proximityBand: p.proximityBand ?? null,
        })),
        cuspalOrSandhiSensitivities: asArr(
          degSensRaw.cuspalSensitivities ?? degSensRaw.sandhiSensitivities
        ),
      }
    : null;

  const modificationIntelligence: NatalAnalyticalDigest['modificationIntelligence'] = {
    availability: k05 ? 'available' : slices ? 'truncated_in_slice_projection' : 'unavailable',
    i01QualificationSummary: {
      trueCount:
        k01ToK07?.manifest?.summaryCounts?.k05I01TrueCount ??
        rawI01Evals.filter((e) => e.combinedResult === true).length,
      falseCount:
        k01ToK07?.manifest?.summaryCounts?.k05I01FalseCount ??
        rawI01Evals.filter((e) => e.combinedResult === false).length,
      indeterminateCount:
        k01ToK07?.manifest?.summaryCounts?.k05I01IndeterminateCount ??
        rawI01Evals.filter((e) => e.combinedResult === 'indeterminate').length,
      evaluations: distilledI01Evals,
    },
    yogas: {
      qualifiedOrConditional: qualifiedOrConditionalYogas,
      suppressedOrFailed: suppressedOrFailedYogas,
      providerReportedUnverified:
        q05q06Exp?.coverageInventory?.entries.filter(
          (e) => e.coverageCategory === 'provider_detected_locally_unverified'
        ) ?? [],
      coverageSummary:
        q05q06Exp?.coverageInventory ??
        q05q06?.normalizedCanonical?.coverageSummary ??
        sliceYogasDoshas?.coverageSummary ??
        null,
    },
    doshas: {
      evaluatedDoshas,
      doshaHighlights: q05q06?.focusedConsumption?.doshaConditionHighlights ?? [],
    },
    neechaBhangaAudits: neechaAuditsAll,
    interactionMechanismsK05: {
      pmlEntriesCount: pmlEntriesAll.length,
      stateTransitions: rawStateTransitions
        ? {
            planetEntitiesDelegatedToByPlanet: true,
            nonPlanetEntities: nonPlanetStateTransitions,
          }
        : null,
      degreeSensitivity: degSensDistilled,
      independentContributionsI02: (k05?.independentContributionRecords ?? []).map((r) =>
        distillK05Record(r, 'I02_independent_contribution')
      ),
      reinforcementsI03: (k05?.reinforcementRecords ?? []).map((r) =>
        distillK05Record(r, 'I03_reinforcement')
      ),
      attenuationsI04: (k05?.attenuationRecords ?? []).map((r) =>
        distillK05Record(r, 'I04_attenuation')
      ),
      cancellationVsCompensationI05I06: (k05?.cancellationVsCompensationRecords ?? []).map((r) =>
        distillK05Record(r, 'I05_I06_cancellation_vs_compensation')
      ),
      transformationsI07: (k05?.transformationRecords ?? []).map((r) =>
        distillK05Record(r, 'I07_transformation')
      ),
      limitationsI08: (k05?.limitationRecords ?? []).map((r) =>
        distillK05Record(r, 'I08_limitation_cap')
      ),
      conditionalActivationsI09: (k05?.conditionalActivationRecords ?? []).map((r) =>
        distillK05Record(r, 'I09_conditional_activation')
      ),
      dependencyTransmissionsI10: (k05?.dependencyTransmissionRecords?.transmissions ?? []).map(
        (r) => distillK05Record(r, 'I10_dependency_transmission')
      ),
      synergiesI11: (k05?.synergyRecords ?? []).map((r) =>
        distillK05Record(r, 'I11_synergy')
      ),
      saturationsI12: (k05?.saturationRecords ?? []).map((r) =>
        distillK05Record(r, 'I12_saturation')
      ),
      competitionProfilesI13: (k05?.competitionProfiles ?? []).map((r) =>
        distillK05Record(r, 'I13_competition_profile')
      ),
      emergentConfigurationsI14: (k05?.emergentConfigurations ?? []).map((r) =>
        distillK05Record(r, 'I14_emergent_configuration')
      ),
      unresolvedRequirements:
        k05?.unresolvedRequirements ?? asArr(sliceModifications?.unresolvedRequirements),
    },
    yogaDoshaCoexistence:
      q05q06Exp?.coexistenceSummary ??
      q05q06?.normalizedCanonical?.coexistenceInteractions ??
      sliceYogasDoshas?.coexistenceInteractions ??
      null,
  };

  // --------------------------------------------------------------------------
  // Block 5: Distilled Conflict & Reconciliation Intelligence (K07)
  // --------------------------------------------------------------------------
  const k07 = k01ToK07?.k07Conflict ?? null;
  const rawCirs = k07?.cirRecords ?? asArr<Record<string, unknown>>(sliceConflicts?.cirRecords);
  const rawRers =
    k07?.reconciliationExecutionRecords ??
    asArr<Record<string, unknown>>(sliceConflicts?.reconciliationRecords);

  const rerByConflictId = new Map<string, Record<string, unknown>>();
  for (const r of rawRers) {
    const rr = asRec(r);
    const cref = asStr(rr?.conflictRef);
    if (cref && rr) rerByConflictId.set(cref, rr);
  }

  const distilledCirPairs = rawCirs.map((c) =>
    distillConflictAndReconciliationPair(c, rerByConflictId)
  );
  const distilledRerSummary = rawRers.map((r) => {
    const rr = asRec(r);
    if (!rr) return r;
    const resState = asRec(rr.residualState);
    return {
      ref: rr.id ?? null,
      conflictRef: rr.conflictRef ?? null,
      mechanismId: rr.mechanismId ?? null,
      mechanismName: rr.mechanismName ?? null,
      outcomeKind: rr.mechanismOutcomeKind ?? null,
      intentionalNonResolution: rr.intentionalNonResolution ?? null,
      residualConstraint: asRec(resState?.residualConstraint)?.label ?? null,
      rationale: rr.rationale ?? null,
    };
  });

  const conflictAndReconciliation: NatalAnalyticalDigest['conflictAndReconciliation'] = {
    availability: k07 ? 'available' : slices ? 'truncated_in_slice_projection' : 'unavailable',
    summaryCounts:
      (k07?.countsSummary as Record<string, number> | undefined) ??
      (sliceConflicts
        ? {
            totalCirs: asNum(sliceConflicts.totalCirs) ?? rawCirs.length,
            totalRers: rawRers.length,
            conflictResolutionMatrixCount:
              asNum(sliceConflicts.conflictResolutionMatrixCount) ?? 0,
          }
        : null),
    conflictsCIRs: distilledCirPairs,
    reconciliationsRERs: distilledRerSummary,
    conflictDependencyLinks: (k07?.conflictDependencyGraph?.links ?? []).map((l) => {
      const lr = asRec(l);
      return lr
        ? {
            fromConflictId: lr.sourceConflictId ?? lr.fromConflictId ?? null,
            toConflictId: lr.targetConflictId ?? lr.toConflictId ?? null,
            relationship: lr.dependencyType ?? lr.relationship ?? null,
          }
        : l;
    }),
    unreconcilableComputationalDiscrepancies:
      k07?.unreconcilableComputationalDiscrepancies ?? [],
    issueRegisterFindingsSummary: k07?.issueRegisterFindingsSummary ?? [],
    conflictResolutionMatrix: (
      k07?.conflictResolutionMatrix ?? asArr(sliceConflicts?.conflictResolutionMatrix)
    ).map((m) => {
      const mr = asRec(m);
      return mr
        ? {
            conflictId: mr.conflictId,
            structuralProminence: mr.structuralProminence,
            resolvabilityBand: mr.resolvabilityBand,
            matrixCell: mr.matrixCell,
            recommendedMechanismId: mr.recommendedMechanismId,
            rationale: mr.rationale,
          }
        : m;
    }),
    competingMathProfiles: k07?.competingMathProfiles ?? [],
    nonCollapseNotice:
      'Both poles of every K07 conflict remain explicitly preserved; opposing channels are never collapsed into a single net score.',
  };

  // --------------------------------------------------------------------------
  // Block 6: Distilled House & Life-Domain Intelligence (K06, Q07, K08 — ALL 9)
  // --------------------------------------------------------------------------
  const housesFunctionalDeliverability: Record<number, unknown> = {};
  for (let h = 1; h <= 12; h++) {
    const k08H = k08?.houseDeliverabilityProfiles[h] ?? null;
    const q07H =
      q07q08?.expandedForensic?.q07WithOverlay?.houseProfiles?.byHouse?.[
        h as keyof typeof q07q08.expandedForensic.q07WithOverlay.houseProfiles.byHouse
      ] ?? null;
    const sliceH = sliceHouseList.find((row) => Number(row.houseNumber) === h) ?? null;
    housesFunctionalDeliverability[h] = k08H
      ? {
          houseNumber: h,
          sign: k08H.wholeSignName,
          bhavesha: k08H.bhaveshaSubject,
          deliverabilityStatus: k08H.deliverabilityStatus,
          frames: k08H.framesPreserved,
          dimensions: k08H.dimensions,
          supportingChannels: asArr<string>(k08H.supportingChannels).map(
            (id) => pathwayLabelById.get(id) ?? id
          ),
          constrainingChannels: asArr<string>(k08H.constrainingChannels).map(
            (id) => pathwayLabelById.get(id) ?? id
          ),
          residualConstraints: k08H.residualConstraints,
          q07Channels: q07H?.channels ?? null,
        }
      : {
          houseNumber: h,
          sliceSummary: sliceH ?? null,
        };
  }

  const domainsAll9 = {} as Record<K08DomainId, unknown>;
  const sliceDomainsList = asArr<Record<string, unknown>>(sliceDomains?.domains);
  for (const dom of K08_DOMAIN_IDS) {
    const k08Dom = k08?.domainDeliverability[dom] ?? null;
    const sliceDom = sliceDomainsList.find((d) => d.domainId === dom) ?? null;
    if (k08Dom) {
      const domHouses = Array.from(
        new Set(k08Dom.subfunctions.flatMap((s) => s.primaryHouses ?? []))
      ).sort((a, b) => a - b);
      const domSigs = Array.from(
        new Set(k08Dom.subfunctions.flatMap((s) => s.significatorEntities ?? []))
      );
      domainsAll9[dom] = {
        domain: dom,
        functionalDeliverabilitySummary: k08Dom.functionalDeliverabilitySummary,
        primaryHouses: domHouses,
        primarySignificators: domSigs,
        structuralResilienceNote: k08Dom.structuralResilienceNote,
        k06OverlapDomains: k08Dom.k06OverlapDomains ?? [],
        criticalDependencies: (k08Dom.criticalDependencyRefs ?? []).map(stripEntityPrefix),
        subfunctions: k08Dom.subfunctions.map((s) => ({
          subfunctionId: s.subfunctionId,
          label: s.label,
          deliverabilityStatus: s.deliverabilityStatus,
          primaryHouses: s.primaryHouses,
          significators: s.significatorEntities,
          supportingPathways: (s.supportingPathwayRefs ?? []).map((id) => pathwayLabelById.get(id) ?? id),
          constrainingPathways: (s.constrainingPathwayRefs ?? []).map((id) => pathwayLabelById.get(id) ?? id),
          alternativePathways: (s.alternativePathwayRefs ?? []).map((id) => pathwayLabelById.get(id) ?? id),
          prerequisites: (s.prerequisiteRefs ?? []).map((id) => prereqLabelById.get(id) ?? id),
        })),
      };
    } else {
      domainsAll9[dom] = sliceDom ?? null;
    }
  }

  const fullPathways =
    k08?.functionalExpressionPathways ?? asArr(sliceDeliverability?.expressionPathways);

  const activeDomainPlanetMatrix = (
    k08?.domainPlanetMatrix ?? asArr<Record<string, unknown>>(sliceDomains?.domainPlanetMatrix)
  )
    .filter((row) => asRec(row)?.deliverabilityStatus !== 'not_applicable')
    .map((row) => {
      const r = asRec(row);
      return r
        ? {
            planet: r.planet,
            domain: r.domain,
            orientationTag: r.orientationTag,
            deliverabilityStatus: r.deliverabilityStatus,
            prerequisitesCount: asArr(r.prerequisiteRefs).length,
          }
        : row;
    });

  const potentialMatrixDistilled = (
    k08?.potentialDeliverabilityMatrix ??
    asArr<Record<string, unknown>>(sliceDeliverability?.potentialDeliverabilityMatrix)
  ).map((row) => {
    const r = asRec(row);
    return r
      ? {
          entityRef: stripEntityPrefix(asStr(r.entityRef ?? r.subjectRef)),
          label: r.label ?? r.name ?? null,
          potentialClass: r.potentialClass ?? r.structuralPotential ?? null,
          deliverabilityStatus: r.deliverabilityStatus ?? null,
          gapNote: r.gapNote ?? r.divergenceNote ?? null,
        }
      : row;
  });

  const houseAndLifeDomainIntelligence: NatalAnalyticalDigest['houseAndLifeDomainIntelligence'] = {
    availability: k08 ? 'available' : slices ? 'truncated_in_slice_projection' : 'unavailable',
    housesFunctionalDeliverability,
    domainsAll9,
    domainPlanetMatrix: activeDomainPlanetMatrix,
    potentialDeliverabilityMatrix: potentialMatrixDistilled,
    causalPathwaysAndPrerequisites: {
      expressionPathways: fullPathways.map(distillK08Pathway),
      expressionPathwaysTruncated: !k08 && Boolean(slices),
      prerequisiteLedgerRecords: (
        k08?.prerequisiteLedger?.records ??
        asArr(asRec(sliceDeliverability?.prerequisiteLedger)?.records)
      ).map((pr) => {
        const p = asRec(pr);
        return p
          ? {
              ref: p.id,
              target: p.targetRef,
              pathwayRef: stripEntityPrefix(asStr(p.pathwayRef)),
              label: p.label,
              componentRole: p.componentRole,
              qualificationStatus: p.qualificationStatus,
              limitationType: p.limitationType,
              blockingDetails: p.modificationRefs ?? [],
            }
          : pr;
      }),
      bottlenecks: k08?.bottlenecks ?? asArr(sliceDeliverability?.bottlenecks),
      pathwayOverlaps: k08?.pathwayOverlaps ?? asArr(sliceDeliverability?.pathwayOverlaps),
      dependencyConcentrations:
        k08?.dependencyConcentrations ?? asArr(sliceDeliverability?.dependencyConcentrations),
      stressTestScenarios:
        k08?.stressTestScenarios ?? asArr(sliceDeliverability?.stressTestScenarios),
    },
    natalDeliverabilitySignature: distillNatalDeliverabilitySignature(
      k08?.natalDeliverabilitySignature
    ),
  };

  // --------------------------------------------------------------------------
  // Block 7 Formatting: Natal K10 Adjudication (All 9 Domains + CDRs + Lagna)
  // --------------------------------------------------------------------------
  const domainVerdictsAll9 = {} as NatalAnalyticalDigest['natalK10Adjudication']['domainVerdictsAll9'];
  for (const dom of K08_DOMAIN_IDS) {
    domainVerdictsAll9[dom] = null;
  }
  const configurationAndLagnaVerdicts: unknown[] = [];

  if (k10Bundle) {
    for (const res of k10Bundle.propositionResults) {
      const dom = res.proposition.domain;
      if (
        res.proposition.propositionKind === 'domain_deliverability' &&
        (K08_DOMAIN_IDS as readonly string[]).includes(dom)
      ) {
        domainVerdictsAll9[dom as K08DomainId] = summarizeK10Result(res);
      } else {
        configurationAndLagnaVerdicts.push(summarizeK10Result(res));
      }
    }
  }

  const totalExecMs = Number((nowMs() - tStart).toFixed(3));
  const k10DomainsCovered = K08_DOMAIN_IDS.filter((d) => domainVerdictsAll9[d] !== null).length;

  return {
    schemaVersion: ANALYTICAL_DIGEST_SCHEMA_VERSION,
    digestKind: 'natal_analytical_digest',
    generatedAtUtc: new Date().toISOString(),
    sourceInputFingerprint:
      k01ToK07?.sourceInputFingerprint ??
      compiled?.canonicalBirthInstant?.inputFingerprint ??
      null,
    natalCacheIdentityHash:
      bundle?.natalCacheIdentityHash ?? asStr(sliceMeta?.natalCacheIdentityHash),
    epistemicFoundation: stripDigestBookkeeping(epistemicFoundation),
    classicalDossier,
    planetaryIntelligence: stripDigestBookkeeping({
      byPlanet,
      summaryNotes: [
        'All 9 grahas preserved separately; Rahu & Ketu keep null for Shadbala & Ashtakavarga (never zero).',
        'Authority (K03/Q04), Operating Health (Q02/Q07), Modifications (K05), and Deliverability (K08) remain separated without composite scalar collapse.',
      ],
    }),
    structuralAndRelational: stripDigestBookkeeping(structuralAndRelational),
    modificationIntelligence: stripDigestBookkeeping(modificationIntelligence),
    conflictAndReconciliation: stripDigestBookkeeping(conflictAndReconciliation),
    houseAndLifeDomainIntelligence: stripDigestBookkeeping(houseAndLifeDomainIntelligence),
    natalK10Adjudication: {
      source: k10Source,
      engineVersion: k10Bundle?.engineVersion ?? null,
      k10Hash: k10Bundle?.k10Hash ?? null,
      r09RulesExecutedCount: k10Bundle?.r09RulesExecuted.length ?? null,
      summaryCounts: (k10Bundle?.summaryCounts as Record<string, number> | undefined) ?? null,
      domainVerdictsAll9,
      configurationAndLagnaVerdicts,
      ...(k10Source === 'unavailable'
        ? {
            unavailableReason:
              'Natal K10 requires complete K01-K07, Q07-Q08, and K08 bundles; absent in persisted slice fallback.',
          }
        : {}),
    },
    extractionMetrics: {
      executionTimeMs: totalExecMs,
      k10AdjudicationTimeMs: k10TimeMs,
      countsSummary: {
        planetsExtracted: planetsAll9.length,
        housesExtracted: housesAll12.length,
        vargaDivisionsExtracted: classicalDossier.vargas?.availableDivisions.length ?? 0,
        k05PmlCount: pmlEntriesAll.length,
        k07CirsCount: rawCirs.length,
        k07RersCount: rawRers.length,
        k08PathwaysCount: fullPathways.length,
        k08PrerequisitesCount:
          houseAndLifeDomainIntelligence.causalPathwaysAndPrerequisites.prerequisiteLedgerRecords
            .length,
        k10PropositionsAdjudicated: k10Bundle?.propositionResults.length ?? 0,
        k10DomainsCovered,
      },
    },
  };
}
