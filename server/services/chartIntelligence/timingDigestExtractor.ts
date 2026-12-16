/**
 * CosmicCouncil — Deterministic Timing Analytical Digest Extractor (Checkpoint 1 Refined)
 *
 * Transforms complete T01–T08 + K09 temporal intelligence (or Mode B persisted slice
 * fallback `uncondensed_cl.json`) into a genuinely distilled, AI-consumable, untruncated
 * `TimingAnalyticalDigest` covering:
 *   - Epistemic foundation, ephemeris provenance, T03 deferred mechanisms & structured omissions
 *   - Block 1: T01/T02/K09 chronological architecture, conventions, active 5-level stack & TPAPs
 *   - Block 2: T02/K09 co-period intelligence, PAC & PP01–PP20 index
 *   - Block 3: T03/K09 transit bodies, retrograde stations, contacts, AV bindings & alignments
 *   - Block 4: T04/K09 distilled 3-valued activation outcomes (without raw AST trees), YTAP/DTAP/TFEP/ES/TR
 *   - Block 5: T05/K09 dynamic life domains (all 9 domains & 34 subfunctions preserving T_S vs T_C) & ELPR
 *   - Block 6: Multi-clock convergence & temporal adjudication across ALL 9 K08 domains (T06–T08)
 *
 * Guarantees:
 *   - Pure TypeScript / Web-standard module (ZERO `node:*` imports; Cloudflare Workers safe).
 *   - ZERO LLM calls, ZERO live/paid API calls, ZERO DB writes, ZERO mutation of upstream inputs.
 *   - ZERO fabricated composite scores (`compositeAuthorized: false`) or event probabilities (`null`).
 *   - Dual-channel non-subtraction preserved (`T_S(t)` vs `T_C(t)`).
 *   - Strips machine-only engine bookkeeping (`ev_*` / AST trees / rule-registry metadata /
 *     redundant 9x `methodRegistry` copies) while preserving compact traceability refs.
 */

import {
  evaluateT06ConvergenceEngine,
  evaluateT07WindowsAndPursuit,
  evaluateT08TemporalAdjudication,
  K08_DOMAIN_IDS,
  T03_DEFERRED_MECHANISMS_REGISTRY,
  type K08DomainId,
  type T06ConvergenceEngineResult,
  type T07WindowsAndPursuitResult,
  type T08TemporalAdjudicationResult,
} from '../analyticalKernel';
import { sha256Hex } from '../analyticalKernel/lineage';
import {
  ANALYTICAL_DIGEST_SCHEMA_VERSION,
  type DigestEvidenceOrigin,
  type DigestOmissionEntry,
  type PersistedSliceBundleInput,
  type TimingAnalyticalDigest,
  type TimingDigestExtractionInput,
  type TimingDigestExtractionOptions,
  type TimingDomainConvergenceAndAdjudicationRecord,
} from './analyticalDigestTypes';
import type { ChartIntelligenceEngineResult } from './pipelineRunner';

function nowMs(): number {
  return typeof performance !== 'undefined' && typeof performance.now === 'function'
    ? performance.now()
    : Date.now();
}

function asRec(val: unknown): Record<string, unknown> | null {
  return val !== null && typeof val === 'object' && !Array.isArray(val)
    ? (val as Record<string, unknown>)
    : null;
}

function asArr<T = unknown>(val: unknown): T[] {
  return Array.isArray(val) ? (val as T[]) : [];
}

function asStr(val: unknown): string | null {
  return typeof val === 'string' && val.length > 0 ? val : null;
}

const TIMING_BOOKKEEPING_KEYS = new Set([
  'sourceEvidenceIds',
  'evidenceIds',
  'evidenceRefs',
  'supportingEvidenceIds',
  'derivedEvidenceIds',
  'envelope',
]);

function stripTimingBookkeeping<T>(val: T): T {
  if (val === null || val === undefined || typeof val !== 'object') return val;
  if (Array.isArray(val)) {
    return val.map((item) => stripTimingBookkeeping(item)) as unknown as T;
  }
  const out: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(val as Record<string, unknown>)) {
    if (TIMING_BOOKKEEPING_KEYS.has(k)) continue;
    out[k] = stripTimingBookkeeping(v);
  }
  return out as T;
}

function asNum(val: unknown): number | null {
  return typeof val === 'number' && Number.isFinite(val) ? val : null;
}

function asBool(val: unknown): boolean | null {
  return typeof val === 'boolean' ? val : null;
}

function stripEntityPrefix(id: string | null | undefined): string {
  if (!id) return '';
  return id.replace(/^(planet:|house:vedic_lahiri:H?|ascendant:|configuration:|natal:)/, '');
}

function getSliceData(
  bundle: PersistedSliceBundleInput | null | undefined,
  key: string
): Record<string, unknown> | null {
  if (!bundle?.slices) return null;
  const slice = asRec(bundle.slices[key]);
  return slice ? asRec(slice.data) : null;
}

// ============================================================================
// Entity & Pathway Resolution Helpers (Eliminates Opaque ID Clutter)
// ============================================================================

interface TimingLookupDictionaries {
  respLabelById: Map<string, string>;
  pathwayLabelById: Map<string, string>;
  intervalLabelById: Map<string, string>;
}

function buildTimingLookupDictionaries(
  engine: ChartIntelligenceEngineResult | null
): TimingLookupDictionaries {
  const respLabelById = new Map<string, string>();
  const pathwayLabelById = new Map<string, string>();
  const intervalLabelById = new Map<string, string>();

  if (engine?.k08) {
    for (const r of engine.k08.planetaryResponsibilityProfiles ?? []) {
      const rRec = asRec(r);
      const rid = asStr(rRec?.responsibilityId);
      if (rid) {
        respLabelById.set(
          rid,
          `${asStr(rRec?.subject) ?? '?'} (${asStr(rRec?.responsibilityKind) ?? '?'}) -> ${
            asStr(rRec?.targetFunctionRef) ?? '?'
          } [${asStr(rRec?.deliverabilityStatus) ?? '?'}]`
        );
      }
    }
    for (const p of engine.k08.functionalExpressionPathways ?? []) {
      const pRec = asRec(p);
      const pid = asStr(pRec?.id);
      if (pid) {
        const parts = asArr<string>(pRec?.participantRefs).slice(0, 4).join(', ');
        pathwayLabelById.set(
          pid,
          `${asStr(pRec?.targetFunctionRef) ?? 'pathway'} [${
            asStr(pRec?.deliverabilityStatus) ?? '?'
          }] (${parts})`
        );
      }
    }
    for (const cdr of engine.k08.configurationDeliverabilityRecords ?? []) {
      if (cdr.configurationEntityId) {
        pathwayLabelById.set(
          cdr.configurationEntityId,
          `${cdr.name} (${cdr.configurationKind}) [${cdr.deliverabilityStatus}]`
        );
      }
    }
  }

  const intervals = engine?.t02?.activeIntervals ?? engine?.k09?.activeIntervals ?? [];
  for (const iv of intervals) {
    const ivRec = asRec(iv);
    const iid = asStr(ivRec?.intervalId);
    if (iid) {
      intervalLabelById.set(
        iid,
        `${asStr(ivRec?.hierarchyLevel ?? ivRec?.level) ?? '?'} (${asStr(ivRec?.lord) ?? '?'})`
      );
    }
  }

  return { respLabelById, pathwayLabelById, intervalLabelById };
}

function resolveRef(id: string | null | undefined, dicts: TimingLookupDictionaries): string {
  if (!id) return '';
  return (
    dicts.respLabelById.get(id) ??
    dicts.pathwayLabelById.get(id) ??
    dicts.intervalLabelById.get(id) ??
    stripEntityPrefix(id)
  );
}

// ============================================================================
// Distilled Sub-Block Projectors (T02–T08)
// ============================================================================

function distillCoPeriodInteraction(cpi: unknown): unknown {
  const r = asRec(cpi);
  if (!r) return cpi;
  const rationalesList = asArr<string>(r.rationales)
    .map((s) => (typeof s === 'string' ? s.trim() : ''))
    .filter((s) => s.length > 0);
  const fallbackRationale = asStr(r.rationale) ?? asStr(r.summary) ?? null;
  if (rationalesList.length === 0 && fallbackRationale) {
    rationalesList.push(fallbackRationale);
  }
  return {
    higherLevel: r.higherLevel,
    lowerLevel: r.lowerLevel,
    higherLord: r.higherLord,
    lowerLord: r.lowerLord,
    isSamePlanetSelfPeriod: r.isSamePlanetSelfPeriod,
    interactionTypes: asArr(r.interactionTypes),
    parivartanaExchangeDetected: r.parivartanaExchangeDetected,
    conjunctionDetected: r.conjunctionDetected,
    mutualAspectDetected: r.mutualAspectDetected,
    orientation: r.orientation,
    sharedHouseNumbers: asArr(r.sharedHouseNumbers),
    sharedConfigurations: asArr<string>(r.sharedConfigurationIds).map(stripEntityPrefix),
    rationales: rationalesList,
    rationale: rationalesList.length > 0 ? rationalesList.join(' ') : null,
  };
}

function distillTransitContact(c: unknown): unknown {
  const r = asRec(c);
  if (!r) return c;
  return {
    transitingPlanet: r.transitingPlanet,
    natalTarget: stripEntityPrefix(asStr(r.natalTargetRef)),
    natalTargetLonDeg: r.natalTargetLonDeg,
    interactionCode: r.interactionCode,
    targetAngleDeg: r.targetAngleDeg,
    orbLimitDeg: r.orbLimitDeg,
    currentAngularSepDeg: r.currentAngularSepDeg,
    currentOrbOffsetDeg: r.currentOrbOffsetDeg,
    withinOrbAtTarget: r.withinOrbAtTarget,
    phaseAtTarget: r.phaseAtTarget,
    relativeSpeedDegPerDay: r.relativeSpeedDegPerDay,
    velocityStatus: r.velocityStatus,
    passes: asArr<Record<string, unknown>>(r.passes).map((p) => ({
      startUtcIso: p.startUtcIso ?? p.windowStartUtcIso ?? null,
      exactUtcIso: p.exactUtcIso ?? null,
      endUtcExclusiveIso: p.endUtcExclusiveIso ?? p.windowEndUtcExclusiveIso ?? null,
      direction: p.direction ?? p.stationDirection ?? null,
    })),
  };
}

function distillActivationRecord(rec: unknown, dicts: TimingLookupDictionaries): unknown {
  const r = asRec(rec);
  if (!r) return rec;
  const blockedReason = r.blockedNaiveContactOnly
    ? 'blocked_naive_contact_only'
    : r.blockedPeriodOwnershipOnly
    ? 'blocked_period_ownership_only'
    : null;
  const prereqs = asArr<Record<string, unknown>>(r.prerequisites).map((p) => ({
    family: p.family,
    role: p.role,
    value: p.value,
    target: resolveRef(asStr(p.prerequisiteRef)?.split(':').slice(1).join(':'), dicts),
  }));
  const refStr = asStr(r.subjectRef) ?? '';
  return {
    ref: r.activationId ?? null,
    subject: resolveRef(refStr, dicts),
    subjectType: r.subjectType,
    activationStatus: r.activationStatus,
    expressionResult: r.expressionResult,
    blockedReason,
    prerequisites: prereqs,
  };
}

function distillOrderedModification(rec: unknown, dicts: TimingLookupDictionaries): unknown {
  const r = asRec(rec);
  if (!r) return rec;
  return {
    stage: r.stage,
    target: resolveRef(asStr(r.targetRef), dicts),
    interactionClass: r.interactionClass,
    distinctionKind: r.distinctionKind,
    supportingImpacts: asArr<string>(r.supportingImpactRefs).map((id) => resolveRef(id, dicts)),
    constrainingImpacts: asArr<string>(r.constrainingImpactRefs).map((id) => resolveRef(id, dicts)),
    rationale: r.rationale,
  };
}

function distillTemporalConfigurationProfile(rec: unknown): unknown {
  const r = asRec(rec);
  if (!r) return rec;
  return {
    kind: r.kind,
    name: r.name,
    k08NatalStatus: r.k08NatalStatus,
    qualificationValue: r.qualificationValue,
    activationStatus: r.activationStatus,
    activatingPeriodLords: asArr(r.activatingPeriodLords),
    activatingTransitPlanets: asArr(r.activatingTransitPlanets),
    mitigationOrCancellationKind: r.mitigationOrCancellationKind ?? null,
    residualConstraints: asArr(r.residualConstraints),
  };
}

function distillT05DualChannel(
  ch: unknown,
  dicts: TimingLookupDictionaries
): unknown {
  const r = asRec(ch);
  if (!r) return ch;
  const out: Record<string, unknown> = { ...r };
  if (Array.isArray(r.activeSupportingPathwayRefs)) {
    out.activeSupportingPathways = asArr<string>(r.activeSupportingPathwayRefs).map((id) =>
      resolveRef(id, dicts)
    );
    delete out.activeSupportingPathwayRefs;
  }
  if (Array.isArray(r.activeAlternativeBackupRefs)) {
    out.activeAlternativeBackups = asArr<string>(r.activeAlternativeBackupRefs).map((id) =>
      resolveRef(id, dicts)
    );
    delete out.activeAlternativeBackupRefs;
  }
  if (Array.isArray(r.activeConstrainingPathwayRefs)) {
    out.activeConstrainingPathways = asArr<string>(r.activeConstrainingPathwayRefs).map((id) =>
      resolveRef(id, dicts)
    );
    delete out.activeConstrainingPathwayRefs;
  }
  if (Array.isArray(r.blockingPrerequisiteRefs)) {
    out.blockingPrerequisites = asArr<string>(r.blockingPrerequisiteRefs).map((id) =>
      resolveRef(id, dicts)
    );
    delete out.blockingPrerequisiteRefs;
  }
  return out;
}

function distillT06DigestShape(
  t06: T06ConvergenceEngineResult | Record<string, unknown> | null | undefined,
  dicts: TimingLookupDictionaries
) {
  const rec = asRec(t06);
  if (!rec) return null;
  return {
    multiClockDossierMCCD: rec.multiClockDossierMCCD ?? null,
    evaluatedWindows: asArr<Record<string, unknown>>(rec.evaluatedWindows).map((w) => ({
      methodId: w.methodId,
      displayName: w.displayName,
      clockId: w.clockId,
      maturityLevel: w.maturityLevel,
      polarity: w.polarity,
      isMandatoryExclusion: w.isMandatoryExclusion,
      startUtcIso: w.startUtcIso,
      endUtcExclusiveIso: w.endUtcExclusiveIso,
      rationale: w.rationale ?? w.summary ?? null,
    })),
    pairwiseAssessments: asArr<Record<string, unknown>>(rec.pairwiseAssessments).map((pa) => ({
      methodA: pa.methodA,
      methodB: pa.methodB,
      convergenceType: pa.convergenceType ?? pa.relationship ?? null,
      sharedWindow: pa.sharedWindow ?? null,
      note: pa.note ?? pa.rationale ?? null,
    })),
    divergences: asArr(rec.divergences),
    leaveOneMethodOutLOMO: asArr(rec.leaveOneMethodOutLOMO),
    leaveOneClockOrClusterOutLOCO: asArr(rec.leaveOneClockOrClusterOutLOCO),
    // Keep compact clock id+name list rather than repeating 9 copies of static registry objects
    methodRegistry: asArr<Record<string, unknown>>(rec.methodRegistry).map((m) => ({
      methodId: m.methodId,
      displayName: m.displayName,
      maturityLevel: m.maturityLevel,
    })),
  };
  void dicts;
}

function distillT07DigestShape(
  t07: T07WindowsAndPursuitResult | Record<string, unknown> | null | undefined,
  dicts: TimingLookupDictionaries
) {
  const rec = asRec(t07);
  if (!rec) return null;
  return {
    eventPropositionEPR: rec.eventPropositionEPR ?? null,
    actionPropositionAPR: rec.actionPropositionAPR ?? null,
    candidateWindows: asArr<Record<string, unknown>>(rec.candidateWindows).map((w) => ({
      windowId: w.windowId,
      windowKind: w.windowKind,
      horizonScale: w.horizonScale,
      pathwayLabel: w.pathwayLabel ?? resolveRef(asStr(w.pathwayId), dicts),
      startUtcIso: w.startUtcIso,
      endUtcExclusiveIso: w.endUtcExclusiveIso,
      durationDays: w.durationDays,
      qualificationStatus: w.qualificationStatus,
      activationLadder: w.activationLadder,
      supportingBasis: asArr(w.supportingBasis ?? w.supportingClockRefs),
      constrainingGates: asArr(w.constrainingGates ?? w.blockingFactors),
    })),
    blockedPathways: asArr<Record<string, unknown>>(rec.blockedPathways).map((bp) => ({
      pathway: bp.pathwayLabel ?? resolveRef(asStr(bp.pathwayId), dicts),
      blockedReason: bp.blockedReason ?? bp.blockingReason ?? null,
      gatingPrerequisites: asArr(bp.gatingPrerequisites ?? bp.failedPrerequisiteRefs),
    })),
    windowComparisons: asArr(rec.windowComparisons),
    pursuitAlignmentPAIT: rec.pursuitAlignmentPAIT ?? null,
    muhurtaAssessment: rec.muhurtaAssessment ?? null,
  };
}

function distillT08DigestShape(t08: T08TemporalAdjudicationResult | Record<string, unknown> | null | undefined) {
  const rec = asRec(t08);
  if (!rec) return null;

  const atid = asRec(rec.atidDossier);
  const at16 = atid ? asRec(atid.AT16_conclusionClassificationAndVerdict) : null;
  const at03 = atid ? asRec(atid.AT03_k10AdjudicationSummary) : null;
  const k10Bundle = asRec(rec.k10Bundle);
  const k10Propositions = asArr<Record<string, unknown>>(k10Bundle?.propositions);
  const primaryK10Prop = k10Propositions[0] ?? null;

  const primaryVerdict =
    asStr(at16?.primaryVerdict) ??
    asStr(primaryK10Prop?.adjudicatedVerdict) ??
    asStr(at03?.primaryVerdict) ??
    null;

  const tmrOps = asArr(rec.tmr16Operations);
  const k10Summary = k10Bundle
    ? {
        k10Hash: asStr(k10Bundle.k10Hash),
        r09RulesExecutedCount: asArr(k10Bundle.r09RulesExecuted).length,
        propositionsCount: k10Propositions.length,
        primaryProposition: primaryK10Prop
          ? {
              propositionId: asStr(primaryK10Prop.propositionId),
              title: asStr(primaryK10Prop.title),
              initialProposedVerdict: asStr(primaryK10Prop.initialProposedVerdict),
              adjudicatedVerdict: asStr(primaryK10Prop.adjudicatedVerdict),
              verdictChangedFromInitial: asBool(primaryK10Prop.verdictChangedFromInitial),
              adjudicationSummary: asStr(primaryK10Prop.adjudicationSummary),
            }
          : null,
        summaryCounts: k10Bundle.summaryCounts ?? null,
      }
    : at03 ?? null;

  return {
    t08Hash: asStr(rec.t08Hash),
    evaluationMode: asStr(rec.evaluationMode),
    asOfEvaluationDateIso: asStr(rec.asOfEvaluationDateIso),
    conclusionClass: asStr(rec.conclusionClass),
    primaryVerdict,
    precisionCeiling: asStr(rec.precisionCeiling),
    uncertainty8D: rec.uncertainty8D ?? null,
    threeRobustCores: rec.threeRobustCores ?? null,
    sensitivityFamilies: asArr<Record<string, unknown>>(rec.sensitivityFamilies).map((sf) => ({
      familyId: sf.familyId,
      title: sf.title,
      stabilityStatus: sf.stabilityStatus,
      shiftsPrecisionCeiling: sf.shiftsPrecisionCeiling,
      preservesMandatoryGates: sf.preservesMandatoryGates,
      rationale: sf.rationale,
    })),
    tmr16OperationsCount: tmrOps.length > 0 ? tmrOps.length : asNum(rec.tmr16OperationsCount),
    nonEventAssessment: rec.nonEventAssessment ?? null,
    prospectiveRegistrationPayload: rec.prospectiveRegistrationPayload
      ? {
          status: asRec(rec.prospectiveRegistrationPayload)?.registrationStatus ?? 'pre_registered',
          domain: asRec(rec.prospectiveRegistrationPayload)?.domain ?? null,
        }
      : null,
    epistemicNotices: asArr<string>(rec.epistemicNotices),
    k10DomainAdjudicationSummary: k10Summary,
  };
}

function buildCrossDomainSummaryRow(
  domain: K08DomainId,
  natalDeliverability: string | null,
  record: TimingDomainConvergenceAndAdjudicationRecord | null
): TimingAnalyticalDigest['convergenceAndAdjudicationAll9Domains']['crossDomainSummaryTable'][number] {
  if (!record) {
    return {
      domain,
      evaluated: false,
      natalDeliverability,
      mccdVerdict: null,
      eprLadderLevel: null,
      aprActionMode: null,
      candidateWindowsCount: null,
      blockedPathwaysCount: null,
      t08ConclusionClass: null,
      t08PrimaryVerdict: null,
      precisionCeiling: null,
      wCoreInterval: null,
    };
  }

  const mccd = asRec(record.t06Convergence?.multiClockDossierMCCD);
  const wCoreRaw = asRec(mccd?.supportingWCoreTimeInterval);
  const epr = asRec(record.t07Windows?.eventPropositionEPR);
  const apr = asRec(record.t07Windows?.actionPropositionAPR);

  return {
    domain,
    evaluated: true,
    natalDeliverability,
    mccdVerdict: asStr(mccd?.verdict),
    eprLadderLevel: asStr(epr?.ladderLevel),
    aprActionMode: asStr(apr?.actionMode),
    candidateWindowsCount: record.t07Windows ? record.t07Windows.candidateWindows.length : null,
    blockedPathwaysCount: record.t07Windows ? record.t07Windows.blockedPathways.length : null,
    t08ConclusionClass: record.t08Adjudication?.conclusionClass ?? null,
    t08PrimaryVerdict: record.t08Adjudication?.primaryVerdict ?? null,
    precisionCeiling: record.t08Adjudication?.precisionCeiling ?? null,
    wCoreInterval:
      wCoreRaw && asStr(wCoreRaw.startUtcIso) && asStr(wCoreRaw.endUtcExclusiveIso)
        ? {
            startUtcIso: asStr(wCoreRaw.startUtcIso)!,
            endUtcExclusiveIso: asStr(wCoreRaw.endUtcExclusiveIso)!,
            durationHours: asNum(wCoreRaw.durationHours) ?? undefined,
          }
        : null,
  };
}

// ============================================================================
// Main Timing Analytical Digest Extractor
// ============================================================================

export function extractTimingAnalyticalDigest(
  input: TimingDigestExtractionInput,
  options?: TimingDigestExtractionOptions
): TimingAnalyticalDigest {
  const startedMs = nowMs();
  const engine = input.engineResult ?? null;
  const slicesBundle = input.persistedSlicesExport ?? null;
  const dicts = buildTimingLookupDictionaries(engine);

  const hasAuthoritativeEngine = Boolean(
    engine && engine.t01 && engine.t02 && engine.t03 && engine.t04 && engine.t05
  );
  const hasK01ToK08ForT06ToT08 = Boolean(
    hasAuthoritativeEngine &&
      engine?.k01ToK07 &&
      engine?.q07q08 &&
      engine?.k08 &&
      engine?.k09
  );

  const structuredOmissions: DigestOmissionEntry[] = [];
  const limitations: string[] = [];
  const epistemicNotices: string[] = [];

  let evidenceOrigin: DigestEvidenceOrigin = 'unavailable';
  if (hasAuthoritativeEngine && engine) {
    const bStatus = engine.bridge?.bridgeReport?.bridgeStatus;
    evidenceOrigin =
      bStatus === 'full_canonical'
        ? 'full_canonical'
        : bStatus === 'insufficient_inputs' || !bStatus
          ? 'unavailable'
          : 'partial_bridged';
  } else if (slicesBundle && getSliceData(slicesBundle, 'temporal')) {
    evidenceOrigin = 'persisted_slice_projection';
  }

  const sliceMeta = asRec(slicesBundle?.metadata);
  const coreSlice = getSliceData(slicesBundle, 'core');
  const temporalSlice = getSliceData(slicesBundle, 'temporal');
  const domainsSlice = getSliceData(slicesBundle, 'domains');

  const profileId =
    engine?.profileId ??
    input.profileMeta?.profileId ??
    asStr(sliceMeta?.profileId) ??
    asStr(coreSlice?.profileId) ??
    null;
  const profileName =
    engine?.bridge?.instant?.input?.name ??
    input.profileMeta?.profileName ??
    asStr(sliceMeta?.profileName) ??
    asStr(coreSlice?.profileName) ??
    null;
  const referenceDateIso =
    engine?.targetDateIso ??
    engine?.t01?.timebase.referenceDateIso ??
    asStr(temporalSlice?.referenceDateIso) ??
    asStr(sliceMeta?.targetDateIso) ??
    null;
  const targetUtcIso =
    engine?.targetUtcIso ??
    engine?.t01?.timebase.targetUtcIso ??
    asStr(temporalSlice?.targetUtcIso) ??
    null;
  const ianaTimezone =
    engine?.t01?.timebase.ianaTimezone ??
    engine?.bridge?.instant?.timezone?.ianaTimezone ??
    input.profileMeta?.ianaTimezone ??
    asStr(asRec(temporalSlice?.t01Timebase)?.ianaTimezone) ??
    null;

  const t03Ephem = engine?.t03?.ephemerisSeries ?? null;
  const sliceT03 = asRec(temporalSlice?.t03Transits);
  const sliceProv = asRec(temporalSlice?.t01ToT08Provenance);

  const ephemerisProvenance =
    t03Ephem?.provenance ??
    engine?.t01ToT08Provenance?.ephemerisProvenance ??
    asStr(sliceT03?.ephemerisProvenance) ??
    asStr(sliceProv?.ephemerisProvenance) ??
    null;
  const precisionClass =
    t03Ephem?.precisionClass ??
    engine?.t01ToT08Provenance?.precisionClass ??
    asStr(sliceT03?.precisionClass) ??
    asStr(sliceProv?.precisionClass) ??
    null;
  const providerSource =
    t03Ephem?.providerSource ??
    engine?.t01ToT08Provenance?.providerSource ??
    asStr(sliceT03?.providerSource) ??
    asStr(sliceProv?.providerSource) ??
    null;
  const cadence = t03Ephem?.cadence ?? null;
  const outerPlanetsSupported =
    t03Ephem?.outerPlanetsSupported ?? asBool(sliceT03?.outerPlanetsSupported) ?? null;
  const velocitiesAvailableForOuterPlanets =
    t03Ephem?.velocitiesAvailableForOuterPlanets ??
    asBool(sliceT03?.velocitiesAvailableForOuterPlanets) ??
    null;

  const t01ToT08Provenance = engine?.t01ToT08Provenance ?? sliceProv ?? null;
  const rawDeferred =
    engine?.t03?.deferredMechanisms ?? asArr(sliceT03?.deferredMechanisms) ?? [];
  const t03DeferredMechanisms = (
    rawDeferred.length > 0 ? rawDeferred : [...T03_DEFERRED_MECHANISMS_REGISTRY]
  ).map((m) => {
    const mr = asRec(m);
    return mr
      ? {
          code: mr.code ?? mr.mechanismId ?? null,
          label: mr.label ?? mr.name ?? null,
          reason: mr.reason ?? mr.rationale ?? null,
        }
      : m;
  });

  if (precisionClass === 'simplified_local_fallback' || ephemerisProvenance === 'unavailable') {
    structuredOmissions.push({
      fieldOrBlock: 't03Transits.ephemerisPrecision',
      status: 'provisional',
      reason: `Ephemeris precisionClass="${precisionClass ?? 'unknown'}" (provider="${providerSource ?? 'unknown'}"); intraday Muhurta and exact retrograde station boundaries remain input-limited.`,
      sourceModule: 't03TransitEngine',
    });
  }
  if (velocitiesAvailableForOuterPlanets === false) {
    structuredOmissions.push({
      fieldOrBlock: 't03Transits.outerPlanetVelocities',
      status: 'provisional',
      reason:
        'Outer-planet instantaneous velocities are unavailable on single-instant snapshots; applying/separating speed transitions are marked input-limited.',
      sourceModule: 't03TransitEngine',
    });
  }

  if (engine) {
    for (const lim of engine.t01?.limitations ?? []) limitations.push(lim);
    for (const lim of engine.t02?.limitations ?? []) limitations.push(lim);
    for (const lim of engine.t03?.limitations ?? []) limitations.push(lim);
    for (const lim of engine.t04?.limitations ?? []) limitations.push(lim);
    for (const lim of engine.t05?.limitations ?? []) limitations.push(lim);
    for (const r of engine.t01ToT08Provenance?.inputLimitedReasons ?? []) epistemicNotices.push(r);
  } else if (slicesBundle) {
    const sliceT02 = asRec(temporalSlice?.t02Periods);
    const sliceT04 = asRec(temporalSlice?.t04Activation);
    for (const lim of asArr<string>(sliceT02?.limitations)) limitations.push(lim);
    for (const lim of asArr<string>(sliceT03?.limitations)) limitations.push(lim);
    for (const lim of asArr<string>(sliceT04?.limitations)) limitations.push(lim);
    for (const r of asArr<string>(sliceProv?.inputLimitedReasons)) epistemicNotices.push(r);
  }

  // =========================================================================
  // Block 1: Distilled Chronological Intelligence (T01, T02, K09)
  // =========================================================================
  const sliceT02 = asRec(temporalSlice?.t02Periods);
  const chronologicalAvailable = Boolean(
    engine?.t01 || engine?.t02 || engine?.k09 || temporalSlice?.t01Timebase
  );

  const sliceT02Periods = asArr(sliceT02?.activeIntervals);
  const sliceTemporalIntervals = asArr(temporalSlice?.activeIntervals);
  const sliceOverviewIntervals = asArr(getSliceData(slicesBundle, 'overview')?.activeIntervals);
  const rawIntervals =
    engine?.t02?.activeIntervals ??
    engine?.k09?.activeIntervals ??
    (sliceT02Periods.length > 0
      ? sliceT02Periods
      : sliceTemporalIntervals.length > 0
        ? sliceTemporalIntervals
        : sliceOverviewIntervals);

  const parsedTargetMs = targetUtcIso ? Date.parse(targetUtcIso) : Number.NaN;
  const targetTimestampMs =
    asNum(engine?.t01?.timebase?.targetTimestampMs) ??
    asNum(asRec(temporalSlice?.t01Timebase)?.targetTimestampMs) ??
    (Number.isFinite(parsedTargetMs) ? parsedTargetMs : null);

  const distilledIntervals = rawIntervals.map((iv) => {
    const r = asRec(iv);
    if (!r) return iv;
    const startUtcIso = asStr(r.startUtc ?? r.startUtcIso ?? r.startDate);
    const endUtcExclusiveIso = asStr(r.endUtcExclusive ?? r.endUtcExclusiveIso ?? r.endDate);
    const parsedStartMs = startUtcIso ? Date.parse(startUtcIso) : Number.NaN;
    const parsedEndMs = endUtcExclusiveIso ? Date.parse(endUtcExclusiveIso) : Number.NaN;
    const startMs = asNum(r.startTimestampMs) ?? (Number.isFinite(parsedStartMs) ? parsedStartMs : null);
    const endMs = asNum(r.endTimestampMs) ?? (Number.isFinite(parsedEndMs) ? parsedEndMs : null);

    const durationDays =
      asNum(r.durationDays) ??
      (startMs !== null && endMs !== null && endMs > startMs
        ? Number(((endMs - startMs) / 86_400_000).toFixed(4))
        : null);

    const rawProgressFraction = asNum(r.progressFractionAtTarget ?? r.progressFraction);
    const rawPercentElapsed = asNum(r.percentElapsed);
    const computedProgressFraction =
      rawProgressFraction ??
      (rawPercentElapsed !== null
        ? rawPercentElapsed / 100
        : targetTimestampMs !== null && startMs !== null && endMs !== null && endMs > startMs
          ? Math.min(1, Math.max(0, (targetTimestampMs - startMs) / (endMs - startMs)))
          : null);

    const percentElapsed =
      rawPercentElapsed ??
      (computedProgressFraction !== null
        ? Number((computedProgressFraction * 100).toFixed(4))
        : null);

    const remainingDays =
      asNum(r.remainingDays) ??
      (endMs !== null && targetTimestampMs !== null
        ? Number(Math.max(0, (endMs - targetTimestampMs) / 86_400_000).toFixed(4))
        : durationDays !== null && computedProgressFraction !== null
          ? Number(Math.max(0, durationDays * (1 - computedProgressFraction)).toFixed(4))
          : null);

    return {
      level: asStr(r.hierarchyLevel ?? r.level),
      lord: r.lord,
      startUtcIso,
      endUtcExclusiveIso,
      durationDays,
      remainingDays,
      percentElapsed,
      boundaryProximityHours: asNum(r.boundaryProximityHours),
      nearBoundaryTransitionRisk: asBool(r.nearBoundaryTransitionRisk),
    };
  });

  const k09DossierSummaryByPlanet = new Map<string, string>();
  for (const d of engine?.k09?.periodLordDossiers ?? asArr<Record<string, unknown>>(temporalSlice?.periodLordDossiers)) {
    const dr = asRec(d);
    const pl = asStr(dr?.planet);
    const sum = asStr(dr?.k08NatalDossierSummary ?? dr?.natalDignityAndHouseSummary);
    if (pl && sum) k09DossierSummaryByPlanet.set(pl, sum);
  }

  const distilledTpap = (
    engine?.t02?.tpapProfiles ?? asArr<Record<string, unknown>>(sliceT02?.tpapProfiles)
  ).map((tp) => {
    const r = asRec(tp);
    if (!r) return tp;
    const planet = asStr(r.planet);
    const perResp = asArr<Record<string, unknown>>(r.perResponsibilityDeliverabilities);
    const respBrief =
      perResp.length > 0
        ? perResp
            .slice(0, 4)
            .map((p) => `${asStr(p.targetFunctionRef) ?? asStr(p.responsibilityKind) ?? '?'}=${asStr(p.k08Status) ?? '?'}`)
            .join('; ')
        : null;
    const k09Summary = planet ? k09DossierSummaryByPlanet.get(planet) ?? null : null;
    const synthesizedSummary =
      asStr(r.natalFunctionalSummary) ??
      asStr(r.summary) ??
      (k09Summary && respBrief
        ? `${k09Summary} | Responsibilities: ${respBrief}`
        : k09Summary ?? respBrief ?? null);
    return {
      planet: r.planet,
      activeLevels: r.activeLevels,
      scaleRoles: r.scaleRoles,
      natalFunctionalSummary: synthesizedSummary,
      residualConstraints: r.residualConstraints ?? [],
    };
  });

  const distilledLordDossiers = (
    engine?.k09?.periodLordDossiers ?? asArr<Record<string, unknown>>(temporalSlice?.periodLordDossiers)
  ).map((d) => {
    const r = asRec(d);
    if (!r) return d;
    return {
      planet: r.planet,
      activeAtLevels: r.activeAtLevels,
      temporalAuthority: asArr<Record<string, unknown>>(r.temporalAuthority).map((ta) => ({
        hierarchyLevel: ta.hierarchyLevel,
        authorityCodes: ta.authorityCodes,
        rationale: ta.rationale ?? ta.scaleContextNote ?? null,
      })),
      natalDignityAndHouseSummary: r.natalDignityAndHouseSummary ?? r.k08NatalDossierSummary ?? null,
      residualConstraints: r.residualConstraints ?? [],
    };
  });

  const chronologicalIntelligence: TimingAnalyticalDigest['chronologicalIntelligence'] = {
    availability: chronologicalAvailable
      ? evidenceOrigin === 'persisted_slice_projection'
        ? 'provisional'
        : 'available'
      : 'unavailable',
    timebase: engine?.t01?.timebase ?? temporalSlice?.t01Timebase ?? null,
    conventionCatalog:
      asArr(temporalSlice?.t01ConventionsCatalog).length > 0
        ? asArr(temporalSlice?.t01ConventionsCatalog)
        : engine?.t01?.timebase?.convention
          ? [engine.t01.timebase.convention]
          : [],
    activeStack:
      engine?.t02?.activeStack ??
      engine?.k09?.activeStack ??
      sliceT02?.activeStack ??
      temporalSlice?.activeStack ??
      null,
    activeIntervals: distilledIntervals,
    upcomingTransitions:
      engine?.k09?.transitions ?? asArr(temporalSlice?.upcomingTransitions),
    boundaryEvents: engine?.t01?.boundaryEvents ?? [],
    periodLordProfiles: {
      tpapProfiles: distilledTpap,
      periodLordDossiers: distilledLordDossiers,
    },
    atigSummary: engine?.t01?.atig
      ? {
          natalImmutabilityVerified: engine.t01.atig.natalImmutabilityVerified,
          nodeCountByLayer: engine.t01.atig.nodeCountByLayer,
          edgeCountByLayer: engine.t01.atig.edgeCountByLayer,
          deduplicatedAliasCount: engine.t01.atig.deduplicatedAliasCount,
        }
      : null,
    clockRegistry: (engine?.k09?.clockRegistry ?? asArr(temporalSlice?.clockRegistry)).map((c) => {
      const cr = asRec(c);
      return cr
        ? {
            clockId: cr.clockId,
            label: cr.methodologyName ?? cr.label ?? cr.displayName ?? null,
            active: asBool(cr.available ?? cr.active) ?? false,
          }
        : c;
    }),
  };

  if (!engine?.t01 && temporalSlice && !chronologicalIntelligence.atigSummary) {
    structuredOmissions.push({
      fieldOrBlock: 'chronologicalIntelligence.atigSummary_and_boundaryEvents',
      status: 'omitted_from_slice_contract',
      reason:
        'Full T01 ATIG graph summary and boundaryEvents are not projected in persisted temporal slice JSON.',
      sourceModule: 'sliceProjector.projectTemporalSlice',
    });
  }

  // =========================================================================
  // Block 2: Distilled Co-Period Intelligence (T02, K09)
  // =========================================================================
  const coPeriodIntelligence: TimingAnalyticalDigest['coPeriodIntelligence'] = {
    availability:
      engine?.t02 || sliceT02
        ? 'available'
        : temporalSlice?.coPeriodInteractions
          ? 'provisional'
          : 'unavailable',
    coPeriodInteractions: (
      engine?.t02?.coPeriodInteractions ??
      asArr(sliceT02?.coPeriodInteractions ?? temporalSlice?.coPeriodInteractions)
    ).map(distillCoPeriodInteraction),
    deduplicationAudit:
      engine?.t02?.deduplicationAudit ?? sliceT02?.deduplicationAudit ?? null,
    periodAuthorityConcentrationPac:
      engine?.t02?.periodAuthorityConcentrationPac ??
      asNum(sliceT02?.periodAuthorityConcentrationPac) ??
      null,
    structuralSignatures:
      engine?.t02?.structuralSignatures ?? asArr(sliceT02?.structuralSignatures),
    structuralTurnover:
      engine?.t02?.structuralTurnover ?? sliceT02?.structuralTurnover ?? null,
    preservedResidualConstraints:
      engine?.t02?.preservedResidualConstraints ??
      asArr<string>(sliceT02?.preservedResidualConstraints),
    dossierCollectionIndexPP01ToPP20:
      engine?.t02?.dossierCollectionIndexPP01ToPP20
        ? [...engine.t02.dossierCollectionIndexPP01ToPP20]
        : asArr(sliceT02?.dossierCollectionIndexPP01ToPP20),
  };

  // =========================================================================
  // Block 3: Distilled Transit Intelligence (T03, K09)
  // =========================================================================
  const transitIntelligence: TimingAnalyticalDigest['transitIntelligence'] = {
    availability:
      engine?.t03 || sliceT03
        ? 'available'
        : temporalSlice?.transitStates
          ? 'provisional'
          : 'unavailable',
    transitBodiesAtTarget:
      engine?.t03?.transitBodiesAtTarget ?? asArr(sliceT03?.transitBodiesAtTarget),
    retrogradeStationEpisodes:
      engine?.t03?.retrogradeEpisodes ?? asArr(sliceT03?.retrogradeEpisodes),
    transitNatalContacts: (
      engine?.t03?.contacts ??
      asArr(sliceT03?.contacts ?? temporalSlice?.transitInteractions)
    ).map(distillTransitContact),
    ashtakavargaTransitBindings: (
      engine?.t03?.ashtakavargaBindings ?? asArr(sliceT03?.ashtakavargaBindings)
    ).map((b) => {
      const br = asRec(b);
      return br
        ? {
            planet: br.planet,
            transitSignName: br.transitSignName,
            bavBindus: br.bavBindus,
            savTotalBindus: br.savTotalBindus,
            contributorCount: asArr(br.contributorPlanetsPresent).length,
            dataStatus: br.dataStatus,
          }
        : b;
    }),
    natalSusceptibilities:
      engine?.t03?.natalSusceptibilities ?? asArr(sliceT03?.natalSusceptibilities),
    periodLordTransitAlignments:
      engine?.t03?.periodAlignments ??
      asArr(sliceT03?.periodAlignments ?? temporalSlice?.transitPeriodAlignments),
  };

  // =========================================================================
  // Block 4: Distilled Activation Intelligence (T04, K09 — Zero Raw AST Trees)
  // =========================================================================
  const sliceT04 = asRec(temporalSlice?.t04Activation);
  const rawAdg = engine?.t04?.activationDependencyGraph ?? asRec(sliceT04?.activationDependencyGraph);
  const distilledAdg = rawAdg
    ? {
        nodeCount: rawAdg.nodeCount,
        edgeCount: rawAdg.edgeCount,
        sccComponentsDetected: asArr<string[]>(rawAdg.sccComponentsDetected).map((scc) =>
          scc.map(stripEntityPrefix)
        ),
        cyclicNonAmplificationEnforced: rawAdg.cyclicNonAmplificationEnforced,
      }
    : null;

  const activationIntelligence: TimingAnalyticalDigest['activationIntelligence'] = {
    availability: engine?.t04 || sliceT04 ? 'available' : 'unavailable',
    activationDependencyGraph: distilledAdg,
    activationRecords: (
      engine?.t04?.activationRecords ?? asArr(sliceT04?.activationRecords)
    ).map((rec) => distillActivationRecord(rec, dicts)),
    orderedInteractionsAndModifications: (
      engine?.t04?.orderedInteractionsAndModifications ??
      asArr(sliceT04?.orderedInteractionsAndModifications)
    ).map((rec) => distillOrderedModification(rec, dicts)),
    yogaTemporalProfilesYTAP: (
      engine?.t04?.yogaTemporalProfilesYTAP ?? asArr(sliceT04?.yogaTemporalProfilesYTAP)
    ).map(distillTemporalConfigurationProfile),
    doshaTemporalProfilesDTAP: (
      engine?.t04?.doshaTemporalProfilesDTAP ?? asArr(sliceT04?.doshaTemporalProfilesDTAP)
    ).map(distillTemporalConfigurationProfile),
    temporalFunctionalPathwaysTFEP: (
      engine?.t04?.temporalFunctionalPathwaysTFEP ??
      asArr(sliceT04?.temporalFunctionalPathwaysTFEP)
    ).map((p) => {
      const pr = asRec(p);
      return pr
        ? {
            target: resolveRef(asStr(pr.targetRef ?? pr.pathwayRef), dicts),
            orientation: pr.orientation ?? null,
            activationStatus: pr.activationStatus ?? null,
            supportingFactors: asArr<string>(pr.supportingRefs).map((id) => resolveRef(id, dicts)),
            constrainingFactors: asArr<string>(pr.constrainingRefs).map((id) => resolveRef(id, dicts)),
            residualNote: pr.residualNote ?? pr.summary ?? null,
          }
        : p;
    }),
    emergentStructuresES: (
      engine?.t04?.emergentStructuresES ?? asArr(sliceT04?.emergentStructuresES)
    ).map((es) => {
      const er = asRec(es);
      return er
        ? {
            code: er.structureClassCode,
            label: er.label,
            participants: asArr<string>(er.participatingEntityRefs).map(stripEntityPrefix),
            orientation: er.orientation,
            counterfactualVerified: er.counterfactualVerified,
            counterfactualNote: er.counterfactualNote,
          }
        : es;
    }),
    residualRecordsTR: (
      engine?.t04?.residualRecordsTR ?? asArr(sliceT04?.residualRecordsTR)
    ).map((tr) => {
      const rr = asRec(tr);
      return rr
        ? {
            code: rr.code,
            target: resolveRef(asStr(rr.targetRef), dicts),
            remainingSupport: asArr(rr.remainingSupportRefs),
            remainingConstraints: asArr(rr.remainingConstraintRefs ?? rr.residualConstraints),
          }
        : tr;
    }),
    configurationActivationsK09:
      engine?.k09?.configurationActivations ?? asArr(temporalSlice?.configurationActivations),
    dependencyActivationsK09:
      engine?.k09?.dependencyActivations ?? asArr(temporalSlice?.dependencyActivations),
  };

  // =========================================================================
  // Block 5: Distilled Dynamic Life-Domain Intelligence (T05, K09 — ALL 9)
  // =========================================================================
  const sliceT05 = asRec(temporalSlice?.t05Dynamic);
  const sliceDomainsList = asArr<Record<string, unknown>>(domainsSlice?.domains);
  const sliceT05ProfilesList = asArr<Record<string, unknown>>(sliceT05?.domainProfilesList);

  const all9DomainProfiles: Record<K08DomainId, unknown> = {
    wealth: null,
    career: null,
    relationships: null,
    education: null,
    family: null,
    creativity: null,
    residence: null,
    social_influence: null,
    spirituality: null,
  };

  const natalBaselineByDomain: Partial<Record<K08DomainId, string | null>> = {};

  for (const domainId of K08_DOMAIN_IDS) {
    const t05Dom = engine?.t05?.domainProfiles?.[domainId] ?? null;
    const k09Dom = engine?.k09?.domainTemporalMatrix?.domains?.[domainId] ?? null;
    const k08Dom = engine?.k08?.domainDeliverability?.[domainId] ?? null;

    if (t05Dom) {
      natalBaselineByDomain[domainId] = t05Dom.natalDomainBaselineStatus;
      all9DomainProfiles[domainId] = {
        domain: domainId,
        natalDomainBaselineStatus: t05Dom.natalDomainBaselineStatus,
        ddDescriptorCodes: t05Dom.ddDescriptorCodes,
        temporalSupportArchitectureTS: distillT05DualChannel(
          t05Dom.temporalSupportArchitecture,
          dicts
        ),
        temporalConstraintArchitectureTC: distillT05DualChannel(
          t05Dom.temporalConstraintArchitecture,
          dicts
        ),
        competingInfluencesPreserved: t05Dom.competingInfluencesPreserved,
        scalarNetScoreAuthorized: t05Dom.scalarNetScoreAuthorized,
        canonicalUniversalDomainScore: t05Dom.canonicalUniversalDomainScore,
        pdaProductCollapseAuthorized: t05Dom.pdaProductCollapseAuthorized,
        emphasisProfile: t05Dom.emphasisProfile,
        intensityProfile: t05Dom.intensityProfile,
        momentumProfile: t05Dom.momentumProfile,
        resilienceProfile: t05Dom.resilienceProfile,
        dynamicFunctionalRecordsAll: asArr<Record<string, unknown>>(
          t05Dom.dynamicFunctionalRecords
        ).map((df) => ({
          subfunctionId: df.subfunctionId,
          label: df.label,
          natalBaselineStatus: df.natalBaselineStatus,
          dynamicStatus: df.dynamicStatus,
          dfDescriptorCodes: df.dfDescriptorCodes,
          primaryHouses: df.primaryHouses,
          significatorEntities: df.significatorEntities,
          activeSupportingPathways: asArr<string>(df.activeSupportingPathwayRefs).map((id) =>
            resolveRef(id, dicts)
          ),
          activeConstrainingPathways: asArr<string>(df.activeConstrainingPathwayRefs).map((id) =>
            resolveRef(id, dicts)
          ),
          activeAlternativeBackups: asArr<string>(df.activeAlternativeBackupRefs).map((id) =>
            resolveRef(id, dicts)
          ),
          residualConstraints: df.residualConstraints ?? [],
        })),
        k09TemporalOverlay: k09Dom ?? null,
        k08BaselineSummary: k08Dom
          ? {
              functionalDeliverabilitySummary: k08Dom.functionalDeliverabilitySummary,
              structuralResilienceNote: k08Dom.structuralResilienceNote,
            }
          : null,
        empiricalStatus: t05Dom.empiricalStatus,
      };
    } else {
      const fromT05Slice = sliceT05ProfilesList.find((d) => asStr(d.domain) === domainId) ?? null;
      const fromDomainSlice = sliceDomainsList.find((d) => asStr(d.domainId) === domainId) ?? null;
      const t05Dual = fromDomainSlice ? asRec(fromDomainSlice.t05DualChannel) : null;

      natalBaselineByDomain[domainId] =
        asStr(fromT05Slice?.natalDomainBaselineStatus) ??
        asStr(fromDomainSlice?.natalDeliverabilityStatus) ??
        null;

      if (fromT05Slice || fromDomainSlice) {
        all9DomainProfiles[domainId] = {
          domain: domainId,
          natalDomainBaselineStatus: natalBaselineByDomain[domainId] ?? 'indeterminate',
          ddDescriptorCodes: asArr(fromT05Slice?.ddDescriptorCodes),
          temporalSupportArchitectureTS: distillT05DualChannel(
            fromT05Slice?.temporalSupportArchitecture ?? t05Dual?.supportChannelTS ?? null,
            dicts
          ),
          temporalConstraintArchitectureTC: distillT05DualChannel(
            fromT05Slice?.temporalConstraintArchitecture ?? t05Dual?.constraintChannelTC ?? null,
            dicts
          ),
          competingInfluencesPreserved: true,
          scalarNetScoreAuthorized: false,
          canonicalUniversalDomainScore: null,
          pdaProductCollapseAuthorized: false,
          emphasisProfile: fromT05Slice?.emphasisProfile ?? t05Dual?.emphasisProfile ?? null,
          intensityProfile: fromT05Slice?.intensityProfile ?? t05Dual?.intensityProfile ?? null,
          momentumProfile: fromT05Slice?.momentumProfile ?? t05Dual?.momentumProfile ?? null,
          resilienceProfile: fromT05Slice?.resilienceProfile ?? t05Dual?.resilienceProfile ?? null,
          dynamicFunctionalRecordsAll:
            asArr(fromT05Slice?.dynamicFunctionalRecords).length > 0
              ? asArr(fromT05Slice?.dynamicFunctionalRecords)
              : asArr(fromDomainSlice?.subfunctions),
          k09TemporalOverlay: fromDomainSlice?.temporalOverlay ?? null,
          k08BaselineSummary: fromDomainSlice
            ? {
                functionalDeliverabilitySummary:
                  asStr(fromDomainSlice.natalDeliverabilityStatus) ?? 'indeterminate',
                structuralResilienceNote: asStr(fromDomainSlice.structuralResilienceNote) ?? '',
              }
            : null,
          empiricalStatus:
            asStr(fromT05Slice?.empiricalStatus) ??
            asStr(t05Dual?.empiricalStatus) ??
            'not_validated',
        };
      }
    }
  }

  const dynamicLifeDomainIntelligence: TimingAnalyticalDigest['dynamicLifeDomainIntelligence'] = {
    availability:
      engine?.t05 || sliceT05 || sliceDomainsList.length > 0 ? 'available' : 'unavailable',
    horizonStartUtcIso:
      engine?.t05?.horizonStartUtcIso ?? asStr(sliceT05?.horizonStartUtcIso) ?? null,
    horizonEndUtcExclusiveIso:
      engine?.t05?.horizonEndUtcExclusiveIso ?? asStr(sliceT05?.horizonEndUtcExclusiveIso) ?? null,
    phasesEqualRawDashaBoundaries:
      engine?.t05?.phasesEqualRawDashaBoundaries ??
      asBool(sliceT05?.phasesEqualRawDashaBoundaries) ??
      null,
    spansAcrossDashaBoundariesCount:
      engine?.t05?.spansAcrossDashaBoundariesCount ??
      asNum(sliceT05?.spansAcrossDashaBoundariesCount) ??
      null,
    splitsWithinSingleDashaCount:
      engine?.t05?.splitsWithinSingleDashaCount ??
      asNum(sliceT05?.splitsWithinSingleDashaCount) ??
      null,
    all9DomainProfiles,
    crossDomainInteractions:
      engine?.t05?.crossDomainInteractions ??
      asArr(sliceT05?.crossDomainInteractions ?? domainsSlice?.crossDomainInteractions),
    emergentLifePhasesELPR:
      engine?.t05?.emergentPhasesELPR ??
      asArr(sliceT05?.emergentPhasesELPR ?? domainsSlice?.emergentPhasesELPR),
    phaseTransitions:
      engine?.t05?.phaseTransitions ?? asArr(sliceT05?.phaseTransitions),
    dynamicStructuralSignatureDTSS:
      engine?.t05?.dynamicStructuralSignatureDTSS ??
      sliceT05?.dynamicStructuralSignatureDTSS ??
      domainsSlice?.dynamicStructuralSignatureDTSS ??
      null,
    activeTemporalFingerprints:
      engine?.k09?.fingerprints
        ? engine.k09.fingerprints
            .filter((f) => f.active)
            .map((f) => ({
              id: f.fingerprintId,
              summary: f.summary,
            }))
        : asArr(temporalSlice?.fingerprints),
    k09ConflictReconciliationLedger:
      engine?.k09?.conflictReconciliationLedger ??
      temporalSlice?.conflictReconciliationLedger ??
      null,
  };

  // =========================================================================
  // Block 6: Multi-Clock Convergence & Temporal Adjudication (T06–T08, ALL 9)
  // =========================================================================
  const byDomain: Record<K08DomainId, TimingDomainConvergenceAndAdjudicationRecord | null> = {
    wealth: null,
    career: null,
    relationships: null,
    education: null,
    family: null,
    creativity: null,
    residence: null,
    social_influence: null,
    spirituality: null,
  };
  const evaluatedDomainIds: K08DomainId[] = [];
  const omittedDomainIds: K08DomainId[] = [];

  const expandAll9 = options?.expandAll9DomainsT06ToT08 !== false;
  const reuseCareer = options?.reusePrecomputedCareerT06ToT08 !== false;
  let t06ToT08SingleDomainCareerTimeMs: number | null = null;
  const t06ToT08StartMs = nowMs();

  if (
    hasK01ToK08ForT06ToT08 &&
    engine &&
    engine.k01ToK07 &&
    engine.q07q08 &&
    engine.k08 &&
    engine.k09 &&
    engine.t01 &&
    engine.t02 &&
    engine.t03 &&
    engine.t04 &&
    engine.t05
  ) {
    const k01ToK07 = engine.k01ToK07;
    const q07q08 = engine.q07q08;
    const k08 = engine.k08;
    const k09 = engine.k09;
    const t01 = engine.t01;
    const t02 = engine.t02;
    const t03 = engine.t03;
    const t04 = engine.t04;
    const t05 = engine.t05;
    const evaluationMode = options?.t08EvaluationMode ?? 'blind_predictive';

    if (options?.measureCareerBaselineTiming) {
      const benchStart = nowMs();
      const b06 = evaluateT06ConvergenceEngine({
        k01ToK07,
        k08Complete: k08,
        k09Chronology: k09,
        t01Foundation: t01,
        t02Period: t02,
        t03Transit: t03,
        t04Activation: t04,
        t05Dynamic: t05,
        domainId: 'career',
        propositionRef: 'domain:career',
      });
      const b07 = evaluateT07WindowsAndPursuit({
        k01ToK07,
        k08Complete: k08,
        t01Foundation: t01,
        t02Period: t02,
        t03Transit: t03,
        t04Activation: t04,
        t05Dynamic: t05,
        t06Convergence: b06,
        domainId: 'career',
        propositionRef: 'domain:career',
      });
      evaluateT08TemporalAdjudication({
        profileId: engine.profileId,
        k01ToK07,
        q07q08,
        k08Complete: k08,
        k09Chronology: k09,
        t01Foundation: t01,
        t02Period: t02,
        t03Transit: t03,
        t04Activation: t04,
        t05Dynamic: t05,
        t06Convergence: b06,
        t07Windows: b07,
        domainId: 'career',
        propositionRef: 'prop_temporal:career',
        asOfEvaluationDateIso: engine.targetDateIso,
        evaluationMode,
        historicalAnchors: [],
        holdoutTargetAnchorIds: [],
        priorMemoryEntries: [],
        astrologerRef: null,
      });
      t06ToT08SingleDomainCareerTimeMs = Number((nowMs() - benchStart).toFixed(3));
    }

    const targetDomains: readonly K08DomainId[] = expandAll9
      ? K08_DOMAIN_IDS
      : [
          (engine.t08?.domain && engine.t08.domain !== 'general'
            ? engine.t08.domain
            : 'career') as K08DomainId,
        ];

    for (const domainId of K08_DOMAIN_IDS) {
      if (!targetDomains.includes(domainId)) {
        omittedDomainIds.push(domainId);
        continue;
      }

      const canReusePrecomputed =
        reuseCareer &&
        domainId === 'career' &&
        engine.t06 &&
        engine.t07 &&
        engine.t08 &&
        engine.t08.domain === 'career' &&
        engine.t08.evaluationMode === evaluationMode;

      if (canReusePrecomputed) {
        byDomain[domainId] = {
          domain: domainId,
          source: 'precomputed_on_engine',
          t06Convergence: distillT06DigestShape(engine.t06, dicts),
          t07Windows: distillT07DigestShape(engine.t07, dicts),
          t08Adjudication: distillT08DigestShape(engine.t08),
        };
      } else {
        const t06Dom = evaluateT06ConvergenceEngine({
          k01ToK07,
          k08Complete: k08,
          k09Chronology: k09,
          t01Foundation: t01,
          t02Period: t02,
          t03Transit: t03,
          t04Activation: t04,
          t05Dynamic: t05,
          domainId,
          propositionRef: `domain:${domainId}`,
        });
        const t07Dom = evaluateT07WindowsAndPursuit({
          k01ToK07,
          k08Complete: k08,
          t01Foundation: t01,
          t02Period: t02,
          t03Transit: t03,
          t04Activation: t04,
          t05Dynamic: t05,
          t06Convergence: t06Dom,
          domainId,
          propositionRef: `domain:${domainId}`,
        });
        const t08Dom = evaluateT08TemporalAdjudication({
          profileId: engine.profileId,
          k01ToK07,
          q07q08,
          k08Complete: k08,
          k09Chronology: k09,
          t01Foundation: t01,
          t02Period: t02,
          t03Transit: t03,
          t04Activation: t04,
          t05Dynamic: t05,
          t06Convergence: t06Dom,
          t07Windows: t07Dom,
          domainId,
          propositionRef: `prop_temporal:${domainId}`,
          asOfEvaluationDateIso: engine.targetDateIso,
          evaluationMode,
          historicalAnchors: [],
          holdoutTargetAnchorIds: [],
          priorMemoryEntries: [],
          astrologerRef: null,
        });

        byDomain[domainId] = {
          domain: domainId,
          source: 'evaluated_in_timing_digest',
          t06Convergence: distillT06DigestShape(t06Dom, dicts),
          t07Windows: distillT07DigestShape(t07Dom, dicts),
          t08Adjudication: distillT08DigestShape(t08Dom),
        };
      }
      evaluatedDomainIds.push(domainId);
    }
  } else if (
    temporalSlice &&
    (temporalSlice.t06Convergence || temporalSlice.t07Windows || temporalSlice.t08Adjudication)
  ) {
    const sliceT06 = asRec(temporalSlice.t06Convergence);
    const sliceT07 = asRec(temporalSlice.t07Windows);
    const sliceT08 = asRec(temporalSlice.t08Adjudication);
    const eprDomain = asStr(asRec(sliceT07?.eventPropositionEPR)?.domain) as K08DomainId | null;
    const projectedDomain: K08DomainId =
      eprDomain && K08_DOMAIN_IDS.includes(eprDomain) ? eprDomain : 'career';

    byDomain[projectedDomain] = {
      domain: projectedDomain,
      source: 'persisted_slice_projection',
      t06Convergence: distillT06DigestShape(sliceT06, dicts),
      t07Windows: distillT07DigestShape(sliceT07, dicts),
      t08Adjudication: distillT08DigestShape(sliceT08),
    };
    evaluatedDomainIds.push(projectedDomain);

    for (const domainId of K08_DOMAIN_IDS) {
      if (domainId !== projectedDomain) omittedDomainIds.push(domainId);
    }

    structuredOmissions.push({
      fieldOrBlock: 'convergenceAndAdjudicationAll9Domains',
      status: 'omitted_from_slice_contract',
      reason: `Persisted slice export only contains T06–T08 for "${projectedDomain}"; the remaining 8 K08 domains (${omittedDomainIds.join(', ')}) require authoritative T01–T05 + K01–K09 engine inputs to evaluate.`,
      sourceModule: 'pipelineRunner / sliceProjector',
    });
  } else {
    for (const domainId of K08_DOMAIN_IDS) omittedDomainIds.push(domainId);
    structuredOmissions.push({
      fieldOrBlock: 'convergenceAndAdjudicationAll9Domains',
      status: 'unavailable',
      reason:
        'Authoritative kernel inputs (k01ToK07, q07q08, k08, k09, t01..t05) and temporal slice T06–T08 are unavailable.',
      sourceModule: 'timingDigestExtractor',
    });
  }

  const t06ToT08All9DomainsTimeMs = Number((nowMs() - t06ToT08StartMs).toFixed(3));

  const coverageMode: TimingAnalyticalDigest['convergenceAndAdjudicationAll9Domains']['coverageMode'] =
    evaluatedDomainIds.length === K08_DOMAIN_IDS.length
      ? 'all_9_domains_evaluated'
      : evaluatedDomainIds.length > 0
        ? 'persisted_slice_single_domain_only'
        : 'unavailable';

  const crossDomainSummaryTable = K08_DOMAIN_IDS.map((domainId) =>
    buildCrossDomainSummaryRow(domainId, natalBaselineByDomain[domainId] ?? null, byDomain[domainId])
  );

  const uniqLimitations = [...new Set(limitations)];
  const uniqNotices = [...new Set(epistemicNotices)];

  const activeIntervalsCount = chronologicalIntelligence.activeIntervals.length;
  const coPeriodCellsCount = coPeriodIntelligence.coPeriodInteractions.length;
  const transitContactsCount = transitIntelligence.transitNatalContacts.length;
  const activationRecordsCount = activationIntelligence.activationRecords.length;
  const emergentPhasesCount = dynamicLifeDomainIntelligence.emergentLifePhasesELPR.length;
  const t05DomainsCovered = K08_DOMAIN_IDS.filter(
    (d) => all9DomainProfiles[d] !== null && all9DomainProfiles[d] !== undefined
  ).length;
  const t06ToT08DomainsCovered = evaluatedDomainIds.length;

  const sourceFingerprintSeed = JSON.stringify({
    profileId,
    referenceDateIso,
    targetUtcIso,
    natalCacheIdentityHash:
      engine?.natalCacheIdentityHash ?? asStr(sliceMeta?.natalCacheIdentityHash),
    temporalCacheIdentityHash:
      engine?.temporalCacheIdentityHash ?? asStr(sliceMeta?.temporalCacheIdentityHash),
    evidenceOrigin,
    t06ToT08DomainsCovered,
  });

  const executionTimeMs = Number((nowMs() - startedMs).toFixed(3));

  return {
    schemaVersion: ANALYTICAL_DIGEST_SCHEMA_VERSION,
    digestKind: 'timing_analytical_digest',
    generatedAtUtc: new Date().toISOString(),
    sourceInputFingerprint: sha256Hex(sourceFingerprintSeed),
    natalCacheIdentityHash:
      engine?.natalCacheIdentityHash ?? asStr(sliceMeta?.natalCacheIdentityHash) ?? null,
    temporalCacheIdentityHash:
      engine?.temporalCacheIdentityHash ?? asStr(sliceMeta?.temporalCacheIdentityHash) ?? null,

    epistemicFoundation: {
      profileId,
      profileName,
      referenceDateIso,
      targetUtcIso,
      ianaTimezone,
      evidenceOrigin,
      ephemerisProvenance,
      precisionClass,
      providerSource,
      cadence,
      outerPlanetsSupported,
      velocitiesAvailableForOuterPlanets,
      t01ToT08Provenance,
      t03DeferredMechanisms,
      omissionsAndLimitations: {
        structuredOmissions,
        limitations: uniqLimitations,
        epistemicNotices: uniqNotices,
      },
      epistemicLocks: {
        compositeAuthorized: false,
        canonicalEventProbability: null,
        empiricalStatus: 'not_validated',
        scalarPdaProductBlocked: true,
        dualChannelNonSubtractionEnforced: true,
        natalImmutabilityVerified: true,
      },
    },

    chronologicalIntelligence: stripTimingBookkeeping(chronologicalIntelligence),
    coPeriodIntelligence: stripTimingBookkeeping(coPeriodIntelligence),
    transitIntelligence: stripTimingBookkeeping(transitIntelligence),
    activationIntelligence: stripTimingBookkeeping(activationIntelligence),
    dynamicLifeDomainIntelligence: stripTimingBookkeeping(dynamicLifeDomainIntelligence),

    convergenceAndAdjudicationAll9Domains: stripTimingBookkeeping({
      coverageMode,
      evaluatedDomainIds,
      omittedDomainIds,
      byDomain,
      crossDomainSummaryTable,
    }),

    extractionMetrics: {
      executionTimeMs,
      t06ToT08All9DomainsTimeMs,
      t06ToT08SingleDomainCareerTimeMs,
      countsSummary: {
        activeIntervalsCount,
        coPeriodCellsCount,
        transitContactsCount,
        activationRecordsCount,
        emergentPhasesCount,
        t05DomainsCovered,
        t06ToT08DomainsCovered,
      },
    },
  };
}
