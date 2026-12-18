/**
 * CosmicCouncil Shared Orchestration Runtime — 14-Collection ISR State Manager
 *
 * Maintains structured InvestigationStateRecord (ISR) cleanly separated from prose.
 * Phase 1 Upgrades:
 * - Genuinely methodology-isolated evidence slice filtering for O07 blind lenses
 * - Relevance-ranked, proposition-aware bucketed evidence synthesis (replaces FIFO slice(0, 14))
 * - Explicit Investigation Coverage & Limitations disclosure block
 * - Explicit Epistemic Verdict Guard enforcing downgraded/conditional/insufficient K10 verdicts
 * - Interpretive framing heuristics surfaced cleanly as guidance (never computed findings)
 *
 * Pure Web-standard TypeScript (ZERO `node:*` imports; Cloudflare Workers safe).
 */

import { sha256Hex } from '../analyticalKernel/lineage';
import type { K10AdjudicationBundle, K10Proposition } from '../analyticalKernel/k10Types';
import { isRegisteredAnalyticalToolId } from '../analyticalToolkit/toolIds';
import type {
  AnalyticalFinding,
  AnalyticalToolResponse,
  EntityRef,
  RetrievalDepth,
} from '../analyticalToolkit/types';
import type {
  AuthorizedEntityCitation,
  BlindLensEvidenceFilter,
  InvestigationFrontierItem,
  InvestigationStateRecord,
  OrchestrationBudgetState,
  OrchestrationDependabilityProfile,
  TaskFramingAndPlan,
  TemporalScopeKind,
} from './types';

export function resolveBirthTimePrecision(
  birthTime?: string | null,
  accuracy?: string | null
): OrchestrationDependabilityProfile['birthTimePrecision'] {
  if (!birthTime || !String(birthTime).trim()) return 'missing';
  const acc = String(accuracy || '').trim().toLowerCase();
  if (acc === 'sunrise_unknown' || acc === 'unknown') return 'unknown_sunrise';
  if (acc === 'approximate' || acc === 'approx' || acc === 'uncertain') return 'approximate';
  return 'exact';
}

export function createInitialISR(params: {
  profileId: string;
  referenceDateIso: string;
  plan: TaskFramingAndPlan;
  birthTime?: string | null;
  birthTimeAccuracy?: string | null;
  hasLegacyChart: boolean;
}): InvestigationStateRecord {
  const precision = resolveBirthTimePrecision(params.birthTime, params.birthTimeAccuracy);
  const sensitivityRisk = precision !== 'exact';
  const isrId = `isr_${sha256Hex(`${params.profileId}|${params.referenceDateIso}|${Date.now()}`).slice(0, 16)}`;

  const frontier: InvestigationFrontierItem[] = params.plan.plannedTools.map((t, idx) => ({
    id: `fr_${idx + 1}_${t.toolId}`,
    label: `${t.toolId} (${t.retrievalDepth})`,
    status: 'frontier',
    recommendedToolId: t.toolId,
    recommendedDepth: t.retrievalDepth,
    reason: t.reason,
    marginalValueEstimate: Math.max(0.25, Number((0.92 - idx * 0.07).toFixed(2))),
  }));

  const disclosures: string[] = [];
  if (sensitivityRisk) {
    disclosures.push(
      `Birth time precision is "${precision}" — Ascendant degree, cusp-sensitive KP sub-lords, and borderline divisional claims carry precision ceilings.`
    );
  }

  return {
    isrId,
    profileId: params.profileId,
    chartVersion: 'pending',
    referenceDateIso: params.referenceDateIso,
    analyticalObjectives: [...params.plan.objectives],
    propositions: [...params.plan.propositions],
    establishedFindings: [],
    candidateHypotheses: [],
    evidenceInventory: {
      evidenceIds: [],
      ruleRefs: [],
      authorizedEntityRefs: [],
      snapshotBridgeStatus: 'not_run',
      legacyFallbackActive: false,
      provenanceNotes: params.hasLegacyChart ? [] : ['No compiled natal chart attached yet.'],
    },
    dependabilityProfile: {
      birthTimePrecision: precision,
      sensitivityRiskDowngrade: sensitivityRisk,
      bridgeStatus: 'not_run',
      legacyFallbackUsed: false,
      provenanceLabel: 'pending_gateway_evaluation',
      trustCeiling: sensitivityRisk ? 'provisional' : 'usable',
      provisionalTags: sensitivityRisk ? [`birth_time:${precision}`] : [],
      disclosures,
    },
    contradictionLedger: [],
    dependencyMap: [],
    investigationFrontier: frontier,
    excludedEvidence: [],
    completedInvestigations: [],
    remainingBudget: { ...params.plan.budget },
    sufficiencyStatus: {
      sufficientForAnswer: params.plan.isConversationalZeroTool,
      mavStopped: false,
      mavStoppedReason: params.plan.isConversationalZeroTool ? 'conversational_d0_zero_tools' : 'pending',
      missingInputFlags: [],
      unresolvedGapRequests: [],
      k10SummaryCounts: null,
      requirementCoverage: [],
      coverageRatio: params.plan.isConversationalZeroTool ? 1 : 0,
    },
    adjudicationStatus: {
      refineExecuted: false,
      refineMandatory: params.plan.budget.refineRequired,
      llmCounterAnalysisExecuted: false,
      boundedFollowUpExecuted: false,
      verdicts: [],
      overturnedUnsupportedCount: 0,
      constrainedOrConditionalCount: 0,
      contradictionsPreservedCount: 0,
      challengesRaisedCount: 0,
    },
  };
}

function isCoreStubFinding(f: AnalyticalFinding): boolean {
  if (f.id.includes('__core_stub__') || f.observation.includes('__core_stub__')) return true;
  if (f.evidenceRefs.length > 0 && f.evidenceRefs.every((e) => e.includes('__core_stub__'))) return true;
  return false;
}

const IGNORED_DATA_KEYS = new Set([
  'retrievalDepth',
  'profileId',
  'schemaVersion',
  'aiLensSlot',
  'canonicalCompositesAuthorized',
  'probabilityAuthorized',
  'canonicalEventProbability',
  'julianDayUt',
  'ianaTimezone',
  'targetUtcIso',
  'convention',
  'channelIsolationPreserved',
]);

function formatCompactScalar(val: unknown, maxLen = 140): string {
  if (val === null || val === undefined) return '';
  if (typeof val === 'string') {
    const cleaned = val.replace(/\s+/g, ' ').trim();
    if (!cleaned || cleaned.includes('__core_stub__')) return '';
    return cleaned.length > maxLen ? `${cleaned.slice(0, maxLen - 1)}…` : cleaned;
  }
  if (typeof val === 'number') {
    return Number.isFinite(val) ? String(Number(val.toFixed(3))) : '';
  }
  if (typeof val === 'boolean') return val ? 'true' : 'false';
  return '';
}

function summarizeRecordInline(obj: Record<string, unknown>, maxChars = 220): string {
  const parts: string[] = [];
  for (const [k, v] of Object.entries(obj)) {
    if (IGNORED_DATA_KEYS.has(k) || k.endsWith('Id') || k === 'eprId') continue;
    const s = formatCompactScalar(v, 90);
    if (s) {
      parts.push(`${k}=${s}`);
    } else if (Array.isArray(v) && v.length > 0 && v.length <= 6 && v.every((x) => typeof x === 'string' || typeof x === 'number')) {
      const joined = v.filter((x) => !String(x).includes('__core_stub__')).join(', ');
      if (joined) parts.push(`${k}=[${joined.slice(0, 70)}]`);
    }
    if (parts.join('; ').length >= maxChars) break;
  }
  const out = parts.join('; ');
  return out.length > maxChars ? `${out.slice(0, maxChars - 1)}…` : out;
}

function inferToolMethodologyAndFrame(toolResponse: AnalyticalToolResponse): {
  methodologyRef: string;
  chartFrame: string;
  defaultDirection: AnalyticalFinding['direction'];
} {
  const id = toolResponse.toolId;
  if (/KP|Placidus|SubLord|Stellar/i.test(id)) {
    return { methodologyRef: 'kp_placidus', chartFrame: 'kp_cuspal', defaultDirection: 'neutral' };
  }
  if (/Jaimini|Karaka/i.test(id)) {
    return { methodologyRef: 'jaimini', chartFrame: 'jaimini_karaka', defaultDirection: 'neutral' };
  }
  if (
    toolResponse.family === 'AT06' ||
    /Period|Transit|Window|Timing|Phase|Temporal|Pursuit|Historical|Retrospective/i.test(id)
  ) {
    return { methodologyRef: 'vimshottari_temporal', chartFrame: 'temporal', defaultDirection: 'modifying' };
  }
  if (/Reliability|Sensitivity|Integrity|Audit/i.test(id)) {
    return { methodologyRef: 'q08_reliability', chartFrame: 'reliability', defaultDirection: 'modifying' };
  }
  if (/Constraint|Conflict|Bottleneck|Contradict|Challenge|Dosha|Cancellation/i.test(id)) {
    return { methodologyRef: 'k07_constraints', chartFrame: 'd1_rashi', defaultDirection: 'constraining' };
  }
  if (/Divisional|Varga/i.test(id)) {
    return { methodologyRef: 'parashari_varga', chartFrame: 'varga', defaultDirection: 'neutral' };
  }
  if (/Ashtakavarga/i.test(id)) {
    return { methodologyRef: 'ashtakavarga', chartFrame: 'd1_rashi', defaultDirection: 'neutral' };
  }
  return { methodologyRef: 'parashari', chartFrame: 'd1_rashi', defaultDirection: 'neutral' };
}

/**
 * Projects structured, zero-hallucination AnalyticalFinding summaries from `toolResponse.data`
 * whenever an AT01–AT08 adapter returns `ok: true` with `findings: []` (standard for 77/82
 * retrieval/analytical adapters). Never invents positions and strips any `__core_stub__` strings.
 */
function synthesizeFindingsFromToolData(toolResponse: AnalyticalToolResponse): AnalyticalFinding[] {
  if (!toolResponse.ok || !toolResponse.data || typeof toolResponse.data !== 'object') return [];
  const data = toolResponse.data as Record<string, unknown>;
  const { methodologyRef, chartFrame, defaultDirection } = inferToolMethodologyAndFrame(toolResponse);
  const cleanEvIds = (toolResponse.verification.evidenceIds ?? [])
    .filter((id) => typeof id === 'string' && !id.includes('__core_stub__'))
    .slice(0, 12);
  const cleanRuleRefs = (toolResponse.verification.ruleRefs ?? []).slice(0, 8);
  const trustCeiling =
    toolResponse.verification.trustCeiling === 'unavailable'
      ? 'provisional'
      : toolResponse.verification.trustCeiling;
  const outputCategory = toolResponse.verification.outputCategory;
  const isProvisional = Boolean(
    toolResponse.verification.provisional || toolResponse.status === 'partial'
  );
  const baseQual: AnalyticalFinding['qualificationStatus'] =
    toolResponse.status === 'partial'
      ? 'conditional'
      : isProvisional
      ? 'qualified_with_caveats'
      : 'qualified';
  const baseLims = toolResponse.limitations.filter((l) => !l.includes('__core_stub__')).slice(0, 3);
  const propRef =
    typeof data.domain === 'string'
      ? `domain:${data.domain}`
      : typeof data.propositionRef === 'string'
      ? data.propositionRef
      : toolResponse.toolId;

  const out: AnalyticalFinding[] = [];
  const push = (
    suffix: string,
    observation: string,
    analyticalClaim: string,
    direction: AnalyticalFinding['direction'] = defaultDirection,
    qualificationStatus: AnalyticalFinding['qualificationStatus'] = baseQual
  ) => {
    if (out.length >= 4) return;
    const obs = observation.replace(/\s+/g, ' ').trim();
    const claim = analyticalClaim.replace(/\s+/g, ' ').trim();
    if (!obs || !claim || obs.includes('__core_stub__') || claim.includes('__core_stub__')) return;
    out.push({
      id: `data_${toolResponse.toolId}_${toolResponse.retrievalDepth}_${suffix}`,
      propositionRef: propRef,
      methodologyRef,
      chartFrame,
      observation: obs.slice(0, 260),
      analyticalClaim: claim.slice(0, 300),
      direction,
      qualificationStatus,
      evidenceRefs: cleanEvIds,
      ruleRefs: cleanRuleRefs,
      prerequisiteRefs: [],
      contradictionRefs: [],
      limitations: baseLims,
      followUpQuestions: [],
      trustCeiling,
      outputCategory,
      isProvisional,
    });
  };

  // 1. Chart overview baseline
  if (typeof data.ascendantSign === 'string' || typeof data.moonSign === 'string') {
    const bits = [
      data.ascendantSign ? `Ascendant in ${data.ascendantSign}` : '',
      data.sunSign ? `Sun in ${data.sunSign}` : '',
      data.moonSign ? `Moon in ${data.moonSign}` : '',
      data.moonNakshatra ? `Moon Nakshatra ${data.moonNakshatra}` : '',
    ].filter(Boolean);
    if (bits.length > 0) {
      push(
        'overview',
        `Natal chart baseline: ${bits.join(', ')}.`,
        `Bridge status ${String(data.bridgeStatus || 'computed')} establishes primary Sidereal Lahiri anchors (${bits.join(', ')}).`,
        'supporting'
      );
    }
  }

  // 2. Domain intelligence summaries & subfunctions (AT05)
  if (Array.isArray(data.domainSummaries) && data.domainSummaries.length > 0) {
    for (let i = 0; i < Math.min(2, data.domainSummaries.length); i += 1) {
      const ds = data.domainSummaries[i] as Record<string, unknown>;
      if (!ds || typeof ds !== 'object') continue;
      const dom = String(ds.domain || 'domain');
      const status = String(ds.deliverabilityStatus || 'conditional');
      const dir: AnalyticalFinding['direction'] =
        /strong|supported|delivered|high/i.test(status)
          ? 'supporting'
          : /blocked|constrained|weak|denied/i.test(status)
          ? 'constraining'
          : 'modifying';
      push(
        `dom_${dom}_${i}`,
        `Domain "${dom}" deliverability=${status} (${Number(ds.subfunctionsCount ?? 0)} subfunctions evaluated).`,
        `${dom} baseline delivers at "${status}" status per K08 channel evaluation.`,
        dir,
        status === 'conditional' || status === 'mixed' ? 'conditional' : baseQual
      );
    }
  }
  if (Array.isArray(data.subfunctionSnapshots) && data.subfunctionSnapshots.length > 0) {
    const snap = data.subfunctionSnapshots[0] as Record<string, unknown>;
    const subs = Array.isArray(snap?.subfunctions) ? (snap.subfunctions as Record<string, unknown>[]) : [];
    for (let i = 0; i < Math.min(2, subs.length); i += 1) {
      const sf = subs[i];
      if (!sf || typeof sf !== 'object') continue;
      push(
        `subfn_${i}`,
        `Subfunction ${String(sf.label || sf.subfunctionId)}: ${String(sf.deliverabilityStatus || 'conditional')}.`,
        `${String(sf.supportChannelSummary || 'Supporting channels assessed')}; ${String(sf.constraintChannelSummary || 'Constraining channels assessed')}.`,
        'modifying',
        'conditional'
      );
    }
  }

  // 3. House intelligence (AT02)
  if (typeof data.houseNumber === 'number' && (typeof data.sign === 'string' || typeof data.lord === 'string')) {
    const k08h = (data.k08HouseDeliverability as Record<string, unknown> | undefined) ?? {};
    const frames = (k08h.framesPreserved as Record<string, unknown> | undefined) ?? {};
    const lordHouse =
      typeof frames.wholeSignLordPlacedInHouse === 'number'
        ? ` placed in House ${frames.wholeSignLordPlacedInHouse}`
        : '';
    const deliv = String(data.deliverabilityStatus || 'mixed');
    push(
      `h${data.houseNumber}`,
      `House ${data.houseNumber} (${String(data.sign || '')}) ruled by ${String(data.lord || 'lord')}${lordHouse}.`,
      `House ${data.houseNumber} deliverability=${deliv} (${String(data.requestedHouseFrame || 'whole_sign')} frame).`,
      /blocked|constrained/i.test(deliv) ? 'constraining' : /supported|strong/i.test(deliv) ? 'supporting' : 'modifying',
      deliv === 'mixed' || deliv === 'conditional' ? 'conditional' : baseQual
    );
  }

  // 4. KP availability / cuspal sub-lords (AT07)
  if (typeof data.kpAvailable === 'boolean') {
    if (!data.kpAvailable) {
      push(
        'kp_unavailable',
        `KP Placidus cuspal sub-lords unavailable for this profile.`,
        String(data.reason || 'KP cuspal sub-lord data requires verified Placidus cusps; omitted without fabrication.'),
        'unresolved',
        'provisional_only'
      );
    } else {
      const summary = summarizeRecordInline(data, 220);
      push(
        'kp_avail',
        `KP Placidus cuspal sub-lord verification active.`,
        summary || 'Verified KP Placidus cuspal sub-lords and stellar significators available.',
        'supporting'
      );
    }
  }

  // 5. Jaimini Chara Karakas (AT07)
  if (Array.isArray(data.charaKarakas) && data.charaKarakas.length > 0) {
    const items = (data.charaKarakas as Record<string, unknown>[])
      .slice(0, 7)
      .map((ck) => `${String(ck.karaka || '')}:${String(ck.planet || '')}(${String(ck.sign || '')})`)
      .filter((s) => s.length > 3);
    if (items.length > 0) {
      push(
        'jaimini_karakas',
        `Jaimini Chara Karakas (${String(data.karakaScheme || '7_karakas')}): ${items.join(', ')}.`,
        `Atmakaraka & Amatyakaraka anchor Jaimini vocational/dharma testimony without extrapolating Chara Dasha dates.`,
        'supporting'
      );
    }
  }

  // 6. Temporal periods & candidate windows (AT06)
  if (typeof data.validCandidateWindowsCount === 'number') {
    const cw = Array.isArray(data.candidateWindows)
      ? (data.candidateWindows as Record<string, unknown>[])
      : Array.isArray(data.windows)
      ? (data.windows as Record<string, unknown>[])
      : [];
    const firstWin = cw[0] ? summarizeRecordInline(cw[0], 140) : '';
    push(
      'cand_windows',
      `Forward timing search (${String(data.domain || 'general')}): ${data.validCandidateWindowsCount} candidate window(s), ladder=${String(data.ladderLevel || 'conditional')}.`,
      firstWin
        ? `Lead candidate window: ${firstWin} (blocked pathways=${Number(data.blockedPathwaysCount ?? 0)}).`
        : `Prerequisites satisfied=${String(data.mandatoryPrerequisitesSatisfied ?? 'checked')}; blocked pathways=${Number(data.blockedPathwaysCount ?? 0)}.`,
      data.validCandidateWindowsCount > 0 ? 'supporting' : 'constraining',
      'conditional'
    );
  }
  const activePeriodObj =
    (data.activePeriods as Record<string, unknown> | undefined) ??
    (data.activeStack as Record<string, unknown> | undefined) ??
    (data.vimshottari as Record<string, unknown> | undefined) ??
    (data.currentDasha as Record<string, unknown> | undefined);
  if (activePeriodObj && typeof activePeriodObj === 'object') {
    const md = activePeriodObj.mahadasha ? String(activePeriodObj.mahadasha) : '';
    const ad = activePeriodObj.antardasha ? String(activePeriodObj.antardasha) : '';
    const pd = activePeriodObj.pratyantardasha ? String(activePeriodObj.pratyantardasha) : '';
    const stackLabel = [md ? `MD=${md}` : '', ad ? `AD=${ad}` : '', pd ? `PD=${pd}` : '']
      .filter(Boolean)
      .join(' / ');
    const intervals = Array.isArray(data.activeIntervals)
      ? (data.activeIntervals as Array<Record<string, unknown>>)
          .slice(0, 3)
          .map((iv) =>
            `${String(iv.hierarchyLevel ?? iv.level ?? '')}=${String(iv.lord ?? '')}[${String(iv.startUtc ?? '').slice(0, 10)}..${String(iv.endUtcExclusive ?? '').slice(0, 10)})`
          )
          .filter(Boolean)
          .join('; ')
      : '';
    const conv = data.convention && typeof data.convention === 'object'
      ? `basis=${String((data.convention as Record<string, unknown>).yearLengthBasisDays ?? '')}d`
      : '';
    const summary =
      [stackLabel, intervals, conv].filter(Boolean).join('; ') ||
      summarizeRecordInline(activePeriodObj, 220);
    if (summary) {
      push(
        'active_periods',
        `Active Vimshottari period snapshot (${String(data.referenceDateIso || toolResponse.referenceDateIso)}).`,
        summary,
        'modifying'
      );
    }
  }

  // 7. Constraint / conflict channels (AT04 / AT05)
  if (Array.isArray(data.constraintChannels) && data.constraintChannels.length > 0) {
    const cc = data.constraintChannels[0] as Record<string, unknown>;
    const refsCount = Array.isArray(cc?.constrainingArchitectureRefs)
      ? cc.constrainingArchitectureRefs.length
      : 0;
    push(
      'constraints',
      `Domain "${String(cc?.domain || 'general')}" has ${refsCount} isolated constraining architecture ref(s).`,
      summarizeRecordInline(cc, 220) || `K08 constraining channel isolated separately from supporting pathways (${refsCount} refs).`,
      'constraining',
      'conditional'
    );
  }

  // 8. Generic deterministic compact fallback for any remaining tool payload
  if (out.length === 0) {
    const topInline = summarizeRecordInline(data, 240);
    const arrayKeyHints: string[] = [];
    for (const [k, v] of Object.entries(data)) {
      if (Array.isArray(v) && v.length > 0) {
        const first = v[0];
        if (first && typeof first === 'object' && !Array.isArray(first)) {
          const itemLine = summarizeRecordInline(first as Record<string, unknown>, 120);
          if (itemLine) arrayKeyHints.push(`${k}[${v.length}]: ${itemLine}`);
        } else if (typeof first === 'string' || typeof first === 'number') {
          arrayKeyHints.push(`${k}[${v.length}]: ${v.slice(0, 4).join(', ')}`);
        }
        if (arrayKeyHints.length >= 2) break;
      }
    }
    const obs = topInline || `${toolResponse.toolId} (${toolResponse.family}) returned verified ${toolResponse.status} output.`;
    const claim =
      arrayKeyHints.join(' | ') ||
      topInline ||
      `${toolResponse.toolId} completed at depth ${toolResponse.retrievalDepth} with ${cleanEvIds.length} evidence ref(s).`;
    push('summary', `${toolResponse.toolId}: ${obs}`, claim, defaultDirection);
  }

  return out;
}

export function addToolResponseToISR(params: {
  isr: InvestigationStateRecord;
  toolResponse: AnalyticalToolResponse;
  reason: string;
  stepIndex: number;
  toolArgs?: Record<string, unknown>;
}): void {
  const { isr, toolResponse, reason, stepIndex, toolArgs } = params;
  if (toolResponse.chartVersion && toolResponse.chartVersion !== 'unresolved') {
    isr.chartVersion = toolResponse.chartVersion;
  }

  const normalizeFindingSignature = (f: AnalyticalFinding): string =>
    `${f.direction}|${f.observation.replace(/\s+/g, ' ').trim().toLowerCase()}|${f.analyticalClaim.replace(/\s+/g, ' ').trim().toLowerCase()}`;
  const existingFindingIds = new Set(isr.establishedFindings.map((f) => f.id));
  const existingFindingSignatures = new Set(
    isr.establishedFindings.map((f) => normalizeFindingSignature(f))
  );
  const incomingFindings =
    toolResponse.findings.length > 0
      ? toolResponse.findings
      : synthesizeFindingsFromToolData(toolResponse);
  let addedFindings = 0;
  for (const f of incomingFindings) {
    if (isCoreStubFinding(f)) continue;
    const sig = normalizeFindingSignature(f);
    if (!existingFindingIds.has(f.id) && !existingFindingSignatures.has(sig)) {
      existingFindingIds.add(f.id);
      existingFindingSignatures.add(sig);
      isr.establishedFindings.push(f);
      addedFindings += 1;
    }
  }

  const evIdSet = new Set(isr.evidenceInventory.evidenceIds);
  for (const id of toolResponse.verification.evidenceIds) {
    if (!id.includes('__core_stub__')) evIdSet.add(id);
  }
  isr.evidenceInventory.evidenceIds = Array.from(evIdSet);

  const ruleSet = new Set(isr.evidenceInventory.ruleRefs);
  for (const r of toolResponse.verification.ruleRefs) ruleSet.add(r);
  isr.evidenceInventory.ruleRefs = Array.from(ruleSet);

  const refMap = new Map<string, EntityRef>();
  for (const existing of isr.evidenceInventory.authorizedEntityRefs) {
    refMap.set(existing.canonicalUri, existing);
  }
  for (const nextRef of toolResponse.entityRefs) {
    refMap.set(nextRef.canonicalUri, nextRef);
  }
  isr.evidenceInventory.authorizedEntityRefs = Array.from(refMap.values());

  isr.evidenceInventory.snapshotBridgeStatus = toolResponse.verification.bridgeStatus;
  if (toolResponse.trace.fallbackUsed) {
    isr.evidenceInventory.legacyFallbackActive = true;
    isr.dependabilityProfile.legacyFallbackUsed = true;
  }
  isr.dependabilityProfile.bridgeStatus = toolResponse.verification.bridgeStatus;
  isr.dependabilityProfile.provenanceLabel =
    toolResponse.trace.cacheTier === 'persisted_dedup_hit'
      ? 'v2_persisted_dedup_form_a'
      : toolResponse.trace.cacheTier === 'persisted_slice_hit'
      ? 'v2_persisted_snapshot_slice'
      : toolResponse.verification.bridgeStatus === 'snapshot_pending'
      ? 'snapshot_pending_async_preparation'
      : toolResponse.verification.bridgeStatus === 'full_canonical' && !toolResponse.trace.fallbackUsed
      ? 'v2_bridged_canonical'
      : toolResponse.trace.fallbackUsed
      ? 'explicit_legacy_fallback_partial_v2'
      : `bridge_${toolResponse.verification.bridgeStatus}`;

  for (const tag of toolResponse.verification.provisionalTags) {
    if (!isr.dependabilityProfile.provisionalTags.includes(tag)) {
      isr.dependabilityProfile.provisionalTags.push(tag);
    }
  }
  if (toolResponse.verification.provisional && isr.dependabilityProfile.trustCeiling === 'usable') {
    isr.dependabilityProfile.trustCeiling = 'provisional';
  }
  for (const lim of toolResponse.limitations) {
    if (lim && !isr.dependabilityProfile.disclosures.includes(lim)) {
      isr.dependabilityProfile.disclosures.push(lim);
    }
  }

  if (!toolResponse.ok || toolResponse.status === 'unavailable' || toolResponse.status === 'failed') {
    isr.excludedEvidence.push({
      source: `${toolResponse.toolId}@${toolResponse.retrievalDepth}`,
      reason: toolResponse.error?.message || toolResponse.limitations[0] || `status=${toolResponse.status}`,
      status: toolResponse.status,
    });
  }

  isr.completedInvestigations.push({
    stepIndex,
    toolId: toolResponse.toolId,
    retrievalDepth: toolResponse.retrievalDepth,
    status: toolResponse.status,
    ok: toolResponse.ok,
    cacheTier: toolResponse.trace.cacheTier,
    latencyMs: toolResponse.trace.latencyMs,
    findingsAdded: addedFindings,
    limitations: [...toolResponse.limitations],
    reason,
    ...(toolArgs ? { toolArgs } : {}),
  });

  // Update matching frontier entry and append high-value follow-ups
  for (const item of isr.investigationFrontier) {
    if (item.recommendedToolId === toolResponse.toolId && item.status === 'frontier') {
      item.status = toolResponse.ok && addedFindings > 0 ? 'established' : 'closed';
    }
  }

  const seenFrontierTools = new Set(
    isr.investigationFrontier.map((f) => `${f.recommendedToolId}:${f.recommendedDepth}`)
  );
  for (const hint of toolResponse.availableFollowUps.slice(0, 3)) {
    const key = `${hint.recommendedToolId}:${hint.recommendedDepth}`;
    if (!seenFrontierTools.has(key)) {
      seenFrontierTools.add(key);
      isr.investigationFrontier.push({
        id: `fr_fu_${isr.investigationFrontier.length + 1}_${hint.recommendedToolId}`,
        label: `${hint.recommendedToolId} (${hint.recommendedDepth})`,
        status: 'frontier',
        recommendedToolId: hint.recommendedToolId,
        recommendedDepth: hint.recommendedDepth as RetrievalDepth,
        reason: hint.reason,
        marginalValueEstimate:
          toolResponse.status === 'partial' || hint.axis === 'temporal' || hint.axis === 'comparative'
            ? 0.72
            : 0.58,
      });
    }
  }

  isr.remainingBudget.toolsUsed += 1;
  isr.remainingBudget.toolsRemaining = Math.max(
    0,
    isr.remainingBudget.toolCeiling - isr.remainingBudget.toolsUsed
  );
}

export function mergeAdjudicationIntoISR(params: {
  isr: InvestigationStateRecord;
  k10Bundle: K10AdjudicationBundle | null;
  llmCounterAnalysisExecuted: boolean;
  boundedFollowUpExecuted: boolean;
}): void {
  const { isr, k10Bundle, llmCounterAnalysisExecuted, boundedFollowUpExecuted } = params;
  isr.adjudicationStatus.llmCounterAnalysisExecuted = llmCounterAnalysisExecuted;
  isr.adjudicationStatus.boundedFollowUpExecuted = boundedFollowUpExecuted;

  if (!k10Bundle) return;

  isr.adjudicationStatus.refineExecuted = true;
  isr.adjudicationStatus.overturnedUnsupportedCount =
    k10Bundle.summaryCounts.verdictsOverturnedUnsupported;
  isr.adjudicationStatus.constrainedOrConditionalCount =
    k10Bundle.summaryCounts.verdictsConstrainedOrConditional;
  isr.adjudicationStatus.contradictionsPreservedCount =
    k10Bundle.summaryCounts.totalContradictionsPreserved;
  isr.adjudicationStatus.challengesRaisedCount =
    k10Bundle.summaryCounts.totalCounterChallengesRaised;
  isr.sufficiencyStatus.k10SummaryCounts = { ...k10Bundle.summaryCounts };

  const existingVerdictIds = new Set<string>();
  isr.adjudicationStatus.verdicts = [];
  isr.candidateHypotheses = [];
  isr.contradictionLedger = [];
  isr.dependencyMap = [];
  isr.sufficiencyStatus.unresolvedGapRequests = [];
  const missingFlags = new Set(isr.sufficiencyStatus.missingInputFlags);

  for (const res of k10Bundle.propositionResults) {
    if (!existingVerdictIds.has(res.proposition.propositionId)) {
      existingVerdictIds.add(res.proposition.propositionId);
      isr.adjudicationStatus.verdicts.push({
        propositionId: res.proposition.propositionId,
        title: res.proposition.title,
        initialVerdict: res.verdict.initialProposedVerdict,
        adjudicatedVerdict: res.verdict.adjudicatedVerdict,
        verdictChanged: res.verdict.verdictChangedFromInitial,
        constraints: [...res.verdict.constraintsAndBottlenecks],
        limitations: [...res.verdict.limitations],
      });
    }
    isr.candidateHypotheses.push(...res.hypotheses.slice(0, 4));
    isr.contradictionLedger.push(...res.contradictions.slice(0, 4));
    isr.dependencyMap.push(...res.prerequisiteNodes.slice(0, 6));
    for (const m of res.sufficiencyLedger.missingRequiredInputs) {
      missingFlags.add(m);
    }
    for (const gap of res.verdict.followUpGapRequests.slice(0, 2)) {
      const safeToolId =
        gap.recommendedToolOrData && isRegisteredAnalyticalToolId(gap.recommendedToolOrData)
          ? gap.recommendedToolOrData
          : 'getChartReliability';
      isr.sufficiencyStatus.unresolvedGapRequests.push({
        propositionId: res.proposition.propositionId,
        gapDescription: gap.rationale,
        recommendedToolId: safeToolId,
        recommendedDepth: 'R2',
      });
    }
  }
  isr.sufficiencyStatus.missingInputFlags = Array.from(missingFlags);
  isr.sufficiencyStatus.sufficientForAnswer =
    isr.sufficiencyStatus.unresolvedGapRequests.length === 0 &&
    k10Bundle.summaryCounts.verdictsInsufficientEvidence < k10Bundle.summaryCounts.propositionsAdjudicated;
}

export function buildAuthorizedCitationsFromEntityRefs(
  entityRefs: readonly EntityRef[]
): AuthorizedEntityCitation[] {
  const seen = new Set<string>();
  const citations: AuthorizedEntityCitation[] = [];
  for (const ref of entityRefs) {
    if (!ref?.canonicalUri || seen.has(ref.canonicalUri)) continue;
    seen.add(ref.canonicalUri);
    citations.push({
      uri: ref.canonicalUri,
      kind: ref.kind,
      entityId: ref.entityId,
      displayLabel: ref.displayLabel || ref.canonicalUri,
      pillarId: ref.pillarId,
      viewId: ref.viewId,
      sliceKey: ref.sliceKey,
      profileId: ref.profileId,
      chartVersion: ref.chartVersion,
    });
  }
  return citations.slice(0, 16);
}

function classifyFindingBucket(
  f: AnalyticalFinding
): 'primary_deliverability' | 'constraint_conflict' | 'temporal' | 'methodology' | 'reliability' {
  const tag = `${f.methodologyRef} ${f.chartFrame} ${f.id} ${f.observation}`.toLowerCase();
  if (
    /\b(?:reliability|sensitivity|birth[\s_-]?time|q08|cusp\s+proximity|robustness|uncertainty|provisional\s+bound)\b/.test(
      tag
    )
  ) {
    return 'reliability';
  }
  if (
    /\b(?:dasha|antardasha|pratyantardasha|vimshottari|transit|gochar|window|convergence|life[\s_-]?phase|temporal|period[\s_-]?lord|retrospective|historical|bitemporal|t0[1-8]|at06|episode|pursuit)\b/.test(
      tag
    )
  ) {
    return 'temporal';
  }
  if (
    f.direction === 'constraining' ||
    f.direction === 'unresolved' ||
    f.contradictionRefs.length > 0 ||
    /\b(?:conflict|contradict|bottleneck|dosha|afflict|constraint|failed|debil|combust|maraka|k07|cf\d{2})\b/.test(tag)
  ) {
    return 'constraint_conflict';
  }
  if (
    /\b(?:kp|placidus|sub[\s_-]?lord|jaimini|karaka|karakamsa|ashtakavarga|sav|bav|bindu|nakshatra|stellar|varga|divisional|d[23479]\b|d10\b|d12\b|d20\b|d24\b|d30\b|d60\b|classical[\s_-]?rule|at07)\b/.test(
      tag
    )
  ) {
    return 'methodology';
  }
  return 'primary_deliverability';
}

/**
 * Genuinely methodology-isolated evidence slicer for O07 Blind Parallel Lenses.
 * Ensures each lens reasons over its own frame/tradition slice instead of echoing identical dumps.
 */
export function filterFindingsForBlindLens(
  findings: readonly AnalyticalFinding[],
  filter?: BlindLensEvidenceFilter
): AnalyticalFinding[] {
  if (!filter) return findings.slice(0, 14);
  if (filter === 'western_all') {
    // STRICT TRADITION GUARD: never pass Vedic AT01–AT08 findings into a Western lens!
    return [];
  }

  const matches = findings.filter((f) => {
    const tag = `${f.methodologyRef} ${f.chartFrame} ${f.id} ${f.observation} ${f.analyticalClaim}`.toLowerCase();
    const isKp = /\b(?:kp|krishnamurti|placidus|sub[\s_-]?lord|cuspal|abcd\s+significator|stellar|nakshatra\s+lord)\b/.test(
      tag
    );
    const isJaimini = /\b(?:jaimini|chara\s+karaka|atmakaraka|amatyakaraka|darakaraka|putrakaraka|karakamsa|swamsa|rashi\s+drishti)\b/.test(
      tag
    );
    const isTemporal = classifyFindingBucket(f) === 'temporal';
    const isReliability = classifyFindingBucket(f) === 'reliability';
    const isConstraint = classifyFindingBucket(f) === 'constraint_conflict';

    switch (filter) {
      case 'kp':
        return isKp || isReliability;
      case 'jaimini':
        return isJaimini || /\b(?:d9|navamsa)\b/.test(tag);
      case 'temporal':
        return isTemporal || isReliability;
      case 'contrarian':
        return isConstraint || isReliability || f.limitations.length > 0 || f.isProvisional;
      case 'parashari':
      default:
        return !isKp && !isJaimini && !isTemporal;
    }
  });

  return matches.slice(0, 12);
}

/**
 * Relevance-ranked, proposition-aware bucketed evidence selector (replaces FIFO slice(0, 14)).
 * Preserves primary deliverability, constraints/contradictions, temporal clocks, methodology
 * corroboration, and reliability caveats proportionally up to `maxFindings` (default 22).
 */
export function selectRankedFindingsForSynthesis(
  findings: readonly AnalyticalFinding[],
  propositions: readonly K10Proposition[],
  maxFindings = 22
): AnalyticalFinding[] {
  if (findings.length <= maxFindings) return [...findings];

  const targetHouses = new Set<number>();
  const targetSubjects = new Set<string>();
  const domainTokens = new Set<string>();
  for (const p of propositions) {
    for (const h of p.targetHouses) targetHouses.add(h);
    for (const s of p.targetSubjects) targetSubjects.add(s.toLowerCase());
    if (p.domain) domainTokens.add(p.domain.toLowerCase());
  }

  const scoreFinding = (f: AnalyticalFinding): number => {
    let score = 0;
    const text = `${f.observation} ${f.analyticalClaim} ${f.propositionRef}`.toLowerCase();
    for (const s of targetSubjects) {
      if (text.includes(s)) score += 3;
    }
    for (const h of targetHouses) {
      if (
        new RegExp(
          `(?:\\b(?:house\\s+${h}|${h}(?:st|nd|rd|th)|h${h})\\b|house(?:number)?=${h}\\b|houses\\s*[·:]\\s*${h}\\b)`,
          'i'
        ).test(text)
      ) {
        score += 2.5;
      }
    }
    for (const d of domainTokens) {
      if (d !== 'general' && text.includes(d)) score += 2;
    }
    if (f.direction === 'constraining' || f.direction === 'unresolved') score += 2;
    if (f.contradictionRefs.length > 0) score += 2;
    if (f.qualificationStatus === 'failed' || f.qualificationStatus === 'conditional') score += 1.5;
    if (f.evidenceRefs.length > 0) score += Math.min(2, f.evidenceRefs.length * 0.25);
    if (f.limitations.length > 0) score += 0.5;
    return score;
  };

  const buckets: Record<ReturnType<typeof classifyFindingBucket>, Array<{ f: AnalyticalFinding; score: number; idx: number }>> = {
    primary_deliverability: [],
    constraint_conflict: [],
    temporal: [],
    methodology: [],
    reliability: [],
  };

  findings.forEach((f, idx) => {
    buckets[classifyFindingBucket(f)].push({ f, score: scoreFinding(f), idx });
  });

  for (const key of Object.keys(buckets) as Array<keyof typeof buckets>) {
    buckets[key].sort((a, b) => b.score - a.score || a.idx - b.idx);
  }

  const quotas: ReadonlyArray<[keyof typeof buckets, number]> = [
    ['primary_deliverability', 7],
    ['constraint_conflict', 5],
    ['temporal', 5],
    ['methodology', 3],
    ['reliability', 2],
  ];

  const picked: AnalyticalFinding[] = [];
  const pickedIds = new Set<string>();

  for (const [bucketKey, quota] of quotas) {
    for (const entry of buckets[bucketKey].slice(0, quota)) {
      if (!pickedIds.has(entry.f.id)) {
        pickedIds.add(entry.f.id);
        picked.push(entry.f);
      }
    }
  }

  if (picked.length < maxFindings) {
    const leftovers = Object.values(buckets)
      .flat()
      .filter((e) => !pickedIds.has(e.f.id))
      .sort((a, b) => b.score - a.score || a.idx - b.idx);
    for (const entry of leftovers) {
      if (picked.length >= maxFindings) break;
      pickedIds.add(entry.f.id);
      picked.push(entry.f);
    }
  }

  return picked;
}

/**
 * Curated synthesis-only epistemic brief derived from ISR without exposing
 * raw ISR schema, internal JSON dumps, or K01–K10 identifiers.
 */
export function formatISRBriefForSynthesisWithMeta(params: {
  isr: InvestigationStateRecord;
  blindLensSummaries: Array<{ lensTitle: string; summary: string }>;
  counterCritiqueSummary?: string | null;
  framingHeuristics?: readonly string[];
  archetypeLabels?: readonly string[];
  temporalScope?: TemporalScopeKind;
  focusedLens?: string | null;
  tradition?: 'vedic' | 'western' | 'cross_tradition';
}): { brief: string; meta: import('./types').ISREvidenceBriefMeta } {
  const {
    isr,
    blindLensSummaries,
    counterCritiqueSummary,
    framingHeuristics,
    archetypeLabels,
    temporalScope,
    focusedLens,
    tradition,
  } = params;
  const lines: string[] = [];
  const totalEstablishedFindings = isr.establishedFindings.length;
  let selectedFindingIds: string[] = [];
  let lensTextTruncatedCount = 0;
  let counterCritiqueTruncated = false;

  // Strict single-tradition guard: Western turns NEVER emit Vedic establishedFindings or K10 verdicts
  if (tradition === 'western') {
    if (isr.analyticalObjectives.length > 0) {
      lines.push(`VERIFIED ANALYTICAL FOCUS: ${isr.analyticalObjectives.join(' | ')}`);
    }
    if (isr.dependabilityProfile.sensitivityRiskDowngrade) {
      lines.push(
        `CHART PRECISION NOTE: Birth time precision is "${isr.dependabilityProfile.birthTimePrecision}" — angle/house-cusp claims carry precision bounds.`
      );
    }
    if (blindLensSummaries.length > 0) {
      lines.push('TROPICAL WESTERN SPECIALIST LENS OBSERVATIONS:');
      for (const l of blindLensSummaries) {
        const trimmed = l.summary.trim();
        if (trimmed) {
          if (trimmed.length > 950) lensTextTruncatedCount += 1;
          lines.push(`[${l.lensTitle}]\n${trimmed.slice(0, 950)}`);
        }
      }
    }
    if (counterCritiqueSummary && counterCritiqueSummary.trim()) {
      const trimmedCounter = counterCritiqueSummary.trim();
      if (trimmedCounter.length > 650) counterCritiqueTruncated = true;
      lines.push(`COUNTER-CHECK CONSTRAINTS (Prevent overclaiming):\n${trimmedCounter.slice(0, 650)}`);
    }
    const brief = lines.join('\n\n');
    return {
      brief,
      meta: {
        totalEstablishedFindings: 0,
        selectedFindingsCount: 0,
        selectedFindingIds: [],
        omittedFindingsCount: 0,
        lensTextTruncatedCount,
        counterCritiqueTruncated,
        originalChars: brief.length,
        storedChars: brief.length,
        isTruncated: lensTextTruncatedCount > 0 || counterCritiqueTruncated,
      },
    };
  }

  if (isr.analyticalObjectives.length > 0) {
    const metaBits = [
      archetypeLabels && archetypeLabels.length > 0 ? `Archetypes: ${archetypeLabels.join(' + ')}` : '',
      focusedLens ? `Lens: ${focusedLens}` : '',
      temporalScope && temporalScope !== 'none' ? `Temporal Scope: ${temporalScope}` : '',
    ]
      .filter(Boolean)
      .join(' | ');
    lines.push(
      `VERIFIED ANALYTICAL FOCUS: ${isr.analyticalObjectives.join(' | ')}${metaBits ? `\n(${metaBits})` : ''}`
    );
  }

  if (isr.dependabilityProfile.sensitivityRiskDowngrade || isr.dependabilityProfile.disclosures.length > 0) {
    lines.push(
      `CHART PRECISION & LIMITATIONS (Honest epistemic boundaries — disclose naturally in plain language): ${isr.dependabilityProfile.disclosures
        .slice(0, 6)
        .join(' ; ')}`
    );
  }

  const isVedicSnapshotPending =
    isr.sufficiencyStatus.mavStoppedReason === 'snapshot_pending_async_preparation' ||
    isr.dependabilityProfile.bridgeStatus === 'snapshot_pending';

  if (isr.establishedFindings.length > 0 && !isVedicSnapshotPending) {
    const ranked = selectRankedFindingsForSynthesis(isr.establishedFindings, isr.propositions, 22);
    selectedFindingIds = ranked.map((f) => f.id);
    lines.push(
      `VERIFIED ANALYTICAL EVIDENCE POINTS (${ranked.length} of ${isr.establishedFindings.length}, relevance-ranked — use ONLY grounded placements below):`
    );
    for (const f of ranked) {
      const caveat = f.limitations.length > 0 ? ` [Caveat: ${f.limitations[0]}]` : '';
      const frameTag = f.chartFrame ? `[${f.chartFrame}] ` : '';
      lines.push(
        `- ${frameTag}(${f.direction}/${f.qualificationStatus}) ${f.observation}: ${f.analyticalClaim}${caveat}`
      );
    }
  }

  if (isr.adjudicationStatus.verdicts.length > 0 && !isVedicSnapshotPending) {
    lines.push('ADJUDICATED CONCLUSIONS & CONSTRAINTS (Authoritative after cross-check & contradiction testing):');
    const downgraded: string[] = [];
    for (const v of isr.adjudicationStatus.verdicts.slice(0, 6)) {
      const constraintNote =
        v.constraints.length > 0 ? ` — Constraints: ${v.constraints.slice(0, 3).join('; ')}` : '';
      const limNote = v.limitations.length > 0 ? ` — Limits: ${v.limitations.slice(0, 2).join('; ')}` : '';
      lines.push(
        `- ${v.title}: ${v.adjudicatedVerdict}${v.verdictChanged ? ' (adjusted during review)' : ''}${constraintNote}${limNote}`
      );
      if (
        v.adjudicatedVerdict === 'conditional' ||
        v.adjudicatedVerdict === 'constrained' ||
        v.adjudicatedVerdict === 'unsupported' ||
        v.adjudicatedVerdict === 'insufficient_evidence'
      ) {
        downgraded.push(`${v.title} -> ${v.adjudicatedVerdict}`);
      }
    }
    if (downgraded.length > 0) {
      lines.push(
        `EPISTEMIC VERDICT GUARD (MANDATORY): One or more propositions were adjudicated as conditional, constrained, unsupported, or insufficient_evidence (${downgraded.join('; ')}). Do NOT phrase these as guaranteed, certain, or unqualified affirmations; communicate exact conditions, constraints, or missing data calmly and transparently.`
      );
    }
  }

  if (isr.contradictionLedger.length > 0 && !isVedicSnapshotPending) {
    lines.push('ACTIVE CONTRADICTIONS & TENSIONS TO PRESERVE IN PLAIN LANGUAGE:');
    for (const c of isr.contradictionLedger.slice(0, 5)) {
      lines.push(`- ${c.conflictFamily}: ${c.rationale}`);
    }
  }

  const coverage = isr.sufficiencyStatus.requirementCoverage ?? [];
  const gaps = coverage.filter(
    (c) => c.status === 'partial' || c.status === 'unavailable' || c.status === 'skipped_budget'
  );
  if (gaps.length > 0 || isr.excludedEvidence.length > 0) {
    const gapLines: string[] = [];
    for (const g of gaps.slice(0, 6)) {
      gapLines.push(`- ${g.label}: ${g.status}${g.note ? ` (${g.note})` : ''}`);
    }
    for (const ex of isr.excludedEvidence.slice(0, 3)) {
      gapLines.push(`- Excluded probe (${ex.source}): ${ex.reason}`);
    }
    lines.push(
      `INVESTIGATION COVERAGE & LIMITATIONS (NEVER invent or extrapolate missing inputs listed here):\n${gapLines.join('\n')}`
    );
  }

  if (framingHeuristics && framingHeuristics.length > 0 && !isVedicSnapshotPending) {
    lines.push(
      `INTERPRETIVE FRAMING HEURISTICS (Guidance checklist ONLY — NOT computed findings or guarantees):\n${framingHeuristics
        .slice(0, 5)
        .map((h) => `- ${h}`)
        .join('\n')}`
    );
  }

  if (blindLensSummaries.length > 0 && !isVedicSnapshotPending) {
    lines.push('ISOLATED SPECIALIST LENS OBSERVATIONS:');
    for (const l of blindLensSummaries) {
      const trimmed = l.summary.trim();
      if (trimmed) {
        if (trimmed.length > 900) lensTextTruncatedCount += 1;
        lines.push(`[${l.lensTitle}]\n${trimmed.slice(0, 900)}`);
      }
    }
  }

  if (counterCritiqueSummary && counterCritiqueSummary.trim() && !isVedicSnapshotPending) {
    const trimmedCounter = counterCritiqueSummary.trim();
    if (trimmedCounter.length > 650) counterCritiqueTruncated = true;
    lines.push(
      `COUNTER-CHECK CONSTRAINTS (Prevent overclaiming):\n${trimmedCounter.slice(0, 650)}`
    );
  }

  const brief = lines.join('\n\n');
  const omittedFindingsCount = Math.max(0, totalEstablishedFindings - selectedFindingIds.length);
  return {
    brief,
    meta: {
      totalEstablishedFindings,
      selectedFindingsCount: selectedFindingIds.length,
      selectedFindingIds,
      omittedFindingsCount,
      lensTextTruncatedCount,
      counterCritiqueTruncated,
      originalChars: brief.length,
      storedChars: brief.length,
      isTruncated:
        omittedFindingsCount > 0 || lensTextTruncatedCount > 0 || counterCritiqueTruncated,
    },
  };
}

export function formatISRBriefForSynthesis(params: {
  isr: InvestigationStateRecord;
  blindLensSummaries: Array<{ lensTitle: string; summary: string }>;
  counterCritiqueSummary?: string | null;
  framingHeuristics?: readonly string[];
  archetypeLabels?: readonly string[];
  temporalScope?: TemporalScopeKind;
  focusedLens?: string | null;
  tradition?: 'vedic' | 'western' | 'cross_tradition';
}): string {
  return formatISRBriefForSynthesisWithMeta(params).brief;
}

export function stripInternalOrchestrationLeaks(text: string): string {
  return String(text || '')
    .replace(
      /\b(?:InvestigationStateRecord|isr_[0-9a-f]{8,}|k10_ledger_[0-9a-f]+|AT0[1-8]\.[a-zA-Z0-9_]+|canonicalCompositesAuthorized|__core_stub__)\b/gi,
      ''
    )
    .trim();
}

export function syncBudgetElapsed(budget: OrchestrationBudgetState): void {
  budget.elapsedMs = Math.max(0, Date.now() - budget.startedAtMs);
  budget.toolsRemaining = Math.max(0, budget.toolCeiling - budget.toolsUsed);
  budget.aiCallsRemaining = Math.max(0, budget.aiCallCeiling - budget.aiCallsUsed);
}
