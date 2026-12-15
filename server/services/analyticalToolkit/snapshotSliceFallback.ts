/**
 * CosmicCouncil Analytical Toolkit — Persisted Snapshot-Slice Fallback Adapter (OPS-008)
 *
 * On cold Cloudflare Workers Free isolates (`CLOUDFLARE_WORKER=1`), `supabaseToolkitRepo`
 * rehydrates a slim `NatalTemporalCore` (`natalBundle.isCoreRehydrated === true`) to stay
 * within strict CPU limits without running the synchronous natal pipeline.
 *
 * However, `NatalTemporalCore` omits full `q01/q02/q04/q05q06` graphs and pads unretained
 * `k01/k03/k07` arrays with `__core_stub__`. Meanwhile, full pre-computed Chart Intelligence
 * slices (`overview`, `planets`, `houses`, `vargas`, `yogas_doshas`, `domains`, `conflicts`,
 * `structural`, `deliverability`, `dependability`, etc.) are ALREADY persisted in
 * `profile_analytical_snapshots`.
 *
 * This adapter converts those persisted pre-computed slices into honest, grounded
 * `AnalyticalFinding[]` + frozen `EntityRef[]` with explicit `persisted_slice_backed`
 * provisional disclosures — ZERO new DB tables, ZERO migrations, ZERO `__core_stub__` noise,
 * and ZERO synchronous natal pipeline recomputation.
 *
 * Pure Web-standard TypeScript (ZERO `node:*` imports; Cloudflare Workers safe).
 */

import { classifyChartIntelligenceOutput } from '../analyticalKernel/dev08aGovernanceRegistry';
import type { ChartIntelligenceHouseFrame } from '../chartIntelligence/types';
import type { AdapterExecutionOutput } from './retrievalAdapters';
import {
  buildFrozenEntityRef,
  parseEntityRefUri,
  type AnalyticalFinding,
  type AnalyticalToolCapabilitySpec,
  type AnalyticalToolRequest,
  type EntityRef,
  type ExplorerPillarId,
  type PersistedLineageEntryLoadResult,
  type PersistedNatalSliceLoadResult,
  type RetrievalDepth,
  type SnapshotBundle,
  type VerificationMetadata,
} from './types';

function asRecord(val: unknown): Record<string, unknown> | null {
  return val && typeof val === 'object' && !Array.isArray(val)
    ? (val as Record<string, unknown>)
    : null;
}

function asArray(val: unknown): unknown[] {
  return Array.isArray(val) ? val : [];
}

function safeStr(val: unknown, max = 220): string {
  if (typeof val === 'string') {
    const trimmed = val.trim();
    if (!trimmed || trimmed.includes('__core_stub__')) return '';
    return trimmed.slice(0, max);
  }
  if (typeof val === 'number' && Number.isFinite(val)) return String(val);
  if (typeof val === 'boolean') return String(val);
  return '';
}

function containsStubToken(val: unknown): boolean {
  if (typeof val === 'string') return val.includes('__core_stub__');
  if (Array.isArray(val)) return val.some(containsStubToken);
  if (val && typeof val === 'object') {
    return Object.values(val as Record<string, unknown>).some(containsStubToken);
  }
  return false;
}

function mapSliceToPillar(sliceKey: string): ExplorerPillarId {
  switch (sliceKey) {
    case 'planets':
      return 'planets';
    case 'ascendant':
      return 'ascendant';
    case 'houses':
      return 'houses';
    case 'vargas':
      return 'divisional';
    case 'relational':
      return 'relational';
    case 'structural':
    case 'dispositors':
      return 'structural';
    case 'yogas_doshas':
    case 'modifications':
      return 'yogas';
    case 'domains':
    case 'deliverability':
      return 'domains';
    case 'temporal':
      return 'timing';
    case 'evidence':
      return 'evidence';
    default:
      return 'overview';
  }
}

function resolveChartFrameLabel(
  spec: AnalyticalToolCapabilitySpec,
  houseFrame: ChartIntelligenceHouseFrame
): string {
  if (spec.toolId === 'investigateKP' || spec.toolId === 'getKPData') return 'kp_placidus';
  if (houseFrame === 'placidus') return 'kp_placidus';
  if (houseFrame === 'sripati') return 'bhava_chalit';
  return 'vedic_lahiri';
}

function summarizeRecordBriefly(rec: Record<string, unknown>): string {
  const parts: string[] = [];
  const preferredKeys = [
    'title',
    'label',
    'name',
    'displayLabel',
    'planet',
    'subject',
    'domain',
    'domainId',
    'house',
    'houseNumber',
    'sign',
    'rashi',
    'nakshatra',
    'division',
    'varga',
    'lord',
    'status',
    'qualificationStatus',
    'state',
    'verdict',
    'summary',
    'description',
    'rationale',
    'headline',
    'note',
    'degree',
    'savBindus',
    'bavBindus',
    'dignity',
    'karaka',
    'subLord',
    'starLord',
    'supportScore',
    'constraintScore',
    'supportTier',
    'constraintTier',
  ];
  const used = new Set<string>();
  for (const key of preferredKeys) {
    if (!(key in rec)) continue;
    const raw = rec[key];
    if (typeof raw === 'string' || typeof raw === 'number' || typeof raw === 'boolean') {
      const s = safeStr(raw, 110);
      if (s) {
        parts.push(`${key}=${s}`);
        used.add(key);
      }
    }
    if (parts.length >= 6) break;
  }
  if (parts.length === 0) {
    for (const [k, v] of Object.entries(rec)) {
      if (used.has(k) || k.startsWith('_')) continue;
      const s = safeStr(v, 90);
      if (s) {
        parts.push(`${k}=${s}`);
        if (parts.length >= 5) break;
      }
    }
  }
  return parts.join(', ');
}

function matchesRequestFilter(
  rec: Record<string, unknown>,
  request: AnalyticalToolRequest
): boolean {
  const blob = JSON.stringify(rec).toLowerCase();
  if (request.subject) {
    if (blob.includes(request.subject.toLowerCase())) return true;
  }
  if (request.subjects && request.subjects.length > 0) {
    if (request.subjects.some((s) => blob.includes(s.toLowerCase()))) return true;
  }
  if (typeof request.targetHouse === 'number') {
    const h = request.targetHouse;
    if (
      rec.house === h ||
      rec.houseNumber === h ||
      rec.bhava === h ||
      rec.cusp === h ||
      blob.includes(`"house":${h}`) ||
      blob.includes(`"housenumber":${h}`)
    ) {
      return true;
    }
  }
  if (request.targetHouses && request.targetHouses.length > 0) {
    for (const h of request.targetHouses) {
      if (
        rec.house === h ||
        rec.houseNumber === h ||
        rec.bhava === h ||
        blob.includes(`"house":${h}`)
      ) {
        return true;
      }
    }
  }
  if (request.domainId) {
    if (blob.includes(request.domainId.toLowerCase())) return true;
  }
  if (request.division) {
    if (blob.includes(request.division.toLowerCase())) return true;
  }
  const hasAnyFilter = Boolean(
    request.subject ||
      (request.subjects && request.subjects.length > 0) ||
      typeof request.targetHouse === 'number' ||
      (request.targetHouses && request.targetHouses.length > 0) ||
      request.domainId ||
      request.division
  );
  return !hasAnyFilter;
}

const KNOWN_PLANETS = new Set([
  'sun',
  'moon',
  'mars',
  'mercury',
  'jupiter',
  'venus',
  'saturn',
  'rahu',
  'ketu',
]);

function extractEntityRefsFromRecord(params: {
  rec: Record<string, unknown>;
  snapshot: SnapshotBundle;
  spec: AnalyticalToolCapabilitySpec;
  out: Map<string, EntityRef>;
}): void {
  const { rec, snapshot, spec, out } = params;
  const pillarId = mapSliceToPillar(spec.targetSliceKey);

  const planetRaw = safeStr(rec.planet ?? rec.subject ?? rec.name, 30);
  if (planetRaw && KNOWN_PLANETS.has(planetRaw.toLowerCase())) {
    const cap = planetRaw[0].toUpperCase() + planetRaw.slice(1).toLowerCase();
    const ref = buildFrozenEntityRef({
      kind: 'planet',
      entityId: cap,
      profileId: snapshot.profileId,
      chartVersion: snapshot.chartVersion,
      pillarId: 'planets',
      viewId: 'planets',
      sliceKey: spec.targetSliceKey,
      displayLabel: cap,
    });
    out.set(ref.canonicalUri, ref);
  }

  const houseVal = Number(rec.houseNumber ?? rec.house ?? rec.bhava ?? rec.cusp);
  if (Number.isInteger(houseVal) && houseVal >= 1 && houseVal <= 12) {
    const ref = buildFrozenEntityRef({
      kind: 'house',
      entityId: String(houseVal),
      profileId: snapshot.profileId,
      chartVersion: snapshot.chartVersion,
      pillarId: 'houses',
      viewId: 'houses',
      sliceKey: spec.targetSliceKey,
      displayLabel: `House ${houseVal}`,
    });
    out.set(ref.canonicalUri, ref);
  }

  const domainRaw = safeStr(rec.domainId ?? rec.domain, 40).toLowerCase();
  if (
    domainRaw &&
    [
      'wealth',
      'career',
      'relationships',
      'education',
      'family',
      'creativity',
      'residence',
      'social_influence',
      'spirituality',
    ].includes(domainRaw)
  ) {
    const ref = buildFrozenEntityRef({
      kind: 'domain',
      entityId: domainRaw,
      profileId: snapshot.profileId,
      chartVersion: snapshot.chartVersion,
      pillarId: 'domains',
      viewId: 'domains',
      sliceKey: spec.targetSliceKey,
      displayLabel: domainRaw[0].toUpperCase() + domainRaw.slice(1),
    });
    out.set(ref.canonicalUri, ref);
  }

  const divRaw = safeStr(rec.division ?? rec.varga ?? rec.code, 10).toUpperCase();
  if (/^D(?:1|2|3|4|7|9|10|12|20|24|30|60)$/.test(divRaw)) {
    const ref = buildFrozenEntityRef({
      kind: 'varga',
      entityId: divRaw,
      profileId: snapshot.profileId,
      chartVersion: snapshot.chartVersion,
      pillarId: 'divisional',
      viewId: 'divisional',
      sliceKey: spec.targetSliceKey,
      displayLabel: divRaw,
    });
    out.set(ref.canonicalUri, ref);
  }

  if (spec.targetSliceKey === 'ascendant' || rec.ascendantSign || rec.lagnaSign) {
    const ref = buildFrozenEntityRef({
      kind: 'ascendant',
      entityId: 'Ascendant',
      profileId: snapshot.profileId,
      chartVersion: snapshot.chartVersion,
      pillarId,
      viewId: 'ascendant',
      sliceKey: spec.targetSliceKey,
      displayLabel: 'Ascendant',
    });
    out.set(ref.canonicalUri, ref);
  }
}

export function adaptPersistedSliceToToolResult(params: {
  spec: AnalyticalToolCapabilitySpec;
  request: AnalyticalToolRequest;
  snapshot: SnapshotBundle;
  depth: RetrievalDepth;
  houseFrame: ChartIntelligenceHouseFrame;
  slice: PersistedNatalSliceLoadResult;
}): AdapterExecutionOutput {
  const { spec, request, snapshot, depth, houseFrame, slice } = params;
  const dataObj = asRecord(slice.data) ?? {};
  const epistemicObj = asRecord(slice.epistemic) ?? {};
  const chartFrame = resolveChartFrameLabel(spec, houseFrame);
  const findings: AnalyticalFinding[] = [];
  const refMap = new Map<string, EntityRef>();
  const evidenceIds: string[] = [];

  if (
    epistemicObj.measurementState === 'unavailable' ||
    epistemicObj.trustCeiling === 'unavailable' ||
    dataObj.insufficientInputs === true ||
    dataObj.available === false
  ) {
    const unavailClassified = classifyChartIntelligenceOutput({
      measurementState: 'unavailable',
      trustCeiling: 'unavailable',
    });
    return {
      status: 'unavailable',
      data: null,
      findings: [],
      entityRefs: [],
      availableFollowUps: [],
      limitations: [
        `Persisted slice "${slice.sliceKey}" (${houseFrame}) recorded insufficient/unavailable inputs for "${spec.toolId}".`,
        ...snapshot.bridgeDisclosures.filter((d) => !d.includes('__core_stub__')),
      ],
      verification: {
        outputCategory: unavailClassified.category,
        outputCategoryLabel: unavailClassified.spec.displayLabel,
        consumerAllowed: unavailClassified.spec.consumerAllowed,
        trustCeiling: 'unavailable',
        provisional: false,
        provisionalTags: ['persisted_slice_unavailable'],
        canonicalCompositesAuthorized: false,
        empiricalStatus: 'not_validated',
        bridgeStatus: snapshot.bridgeStatus,
        evidenceIds: [],
        ruleRefs: ['OPS-008:persisted_slice_backed'],
        epistemicNotices: [
          'Canonical scalar composites remain unauthorized (compositeAuthorized: false; empiricalStatus: not_validated).',
          `Persisted snapshot slice "${slice.sliceKey}" is unavailable/insufficient; failing closed.`,
        ],
      },
      evidenceRefsCount: 0,
      ruleRefsCount: 1,
    };
  }

  const maxFindings = depth === 'R0' ? 2 : depth === 'R1' ? 5 : depth === 'R2' ? 9 : 12;

  const classified = classifyChartIntelligenceOutput({
    measurementState: 'provisional',
    trustCeiling: 'provisional',
  });

  const pushFinding = (
    idxKey: string,
    observation: string,
    analyticalClaim: string,
    direction: AnalyticalFinding['direction'] = 'neutral'
  ) => {
    if (!observation || !analyticalClaim) return;
    if (observation.includes('__core_stub__') || analyticalClaim.includes('__core_stub__')) return;
    const id = `pslice_${spec.toolId}_${slice.sliceKey}_${idxKey}`;
    const evId = `slice:${slice.sliceKey}:${houseFrame}:${idxKey}`;
    evidenceIds.push(evId);
    findings.push({
      id,
      propositionRef: request.propositionRef || spec.targetSliceKey,
      methodologyRef: String(request.methodology || spec.family.toLowerCase()),
      chartFrame,
      observation: observation.slice(0, 180),
      analyticalClaim: analyticalClaim.slice(0, 320),
      direction,
      qualificationStatus: 'provisional_only',
      evidenceRefs: [evId],
      ruleRefs: ['OPS-008:persisted_slice_backed'],
      prerequisiteRefs: [],
      contradictionRefs: [],
      limitations: [
        `Derived from pre-computed persisted snapshot slice "${slice.sliceKey}" (${houseFrame}) on cold isolate; raw in-memory kernel sub-arrays unavailable without full natal snapshot.`,
      ],
      followUpQuestions: [],
      trustCeiling: 'provisional',
      outputCategory: classified.category,
      isProvisional: true,
    });
  };

  // Extract entity refs from top-level fields first
  extractEntityRefsFromRecord({ rec: dataObj, snapshot, spec, out: refMap });

  // Always check scalar top-level highlights (overview/ascendant/dependability headers)
  const topSummary = summarizeRecordBriefly(dataObj);
  if (topSummary && findings.length < maxFindings) {
    pushFinding(
      'header',
      `${spec.toolId} (${slice.sliceKey} persisted slice summary)`,
      topSummary,
      'neutral'
    );
  }

  // Walk direct object and array collections inside `slice.data`
  const prioritizedMatches: Array<{ key: string; rec: Record<string, unknown>; matched: boolean }> = [];
  for (const [key, val] of Object.entries(dataObj)) {
    if (key.startsWith('_') || containsStubToken(val)) continue;
    if (Array.isArray(val)) {
      for (const item of val) {
        const rec = asRecord(item);
        if (!rec) continue;
        prioritizedMatches.push({
          key,
          rec,
          matched: matchesRequestFilter(rec, request),
        });
      }
    } else {
      const nested = asRecord(val);
      if (nested) {
        // Check if nested holds child arrays or is itself a single record (e.g., domains map)
        const nestedKeys = Object.keys(nested);
        const childRecords = nestedKeys
          .map((nk) => ({ nk, nr: asRecord(nested[nk]) }))
          .filter((x): x is { nk: string; nr: Record<string, unknown> } => Boolean(x.nr));
        if (childRecords.length > 0 && childRecords.length <= 24) {
          for (const { nk, nr } of childRecords) {
            const enriched = { _key: nk, ...nr };
            prioritizedMatches.push({
              key: `${key}.${nk}`,
              rec: enriched,
              matched: matchesRequestFilter(enriched, request),
            });
          }
        } else {
          prioritizedMatches.push({
            key,
            rec: nested,
            matched: matchesRequestFilter(nested, request),
          });
        }
      }
    }
  }

  // Strictly prefer filter-matching items when caller asked for a specific subject/house/domain/division
  const matchedOnly = prioritizedMatches.filter((m) => m.matched);
  const chosen = matchedOnly.length > 0 ? matchedOnly : prioritizedMatches;

  let itemCounter = 0;
  for (const entry of chosen) {
    if (findings.length >= maxFindings) break;
    const summary = summarizeRecordBriefly(entry.rec);
    if (!summary) continue;
    itemCounter += 1;
    extractEntityRefsFromRecord({ rec: entry.rec, snapshot, spec, out: refMap });

    const dirRaw = safeStr(entry.rec.direction ?? entry.rec.polarity, 30).toLowerCase();
    const isConstraintKey = /conflict|dosha|constraint|bottleneck|risk|afflict|challenge|warning/i.test(
      `${entry.key} ${summary}`
    );
    const direction: AnalyticalFinding['direction'] =
      dirRaw === 'supporting'
        ? 'supporting'
        : dirRaw === 'constraining' || isConstraintKey
        ? 'constraining'
        : dirRaw === 'modifying'
        ? 'modifying'
        : 'neutral';

    const label =
      safeStr(
        entry.rec.title ??
          entry.rec.label ??
          entry.rec.displayLabel ??
          entry.rec.name ??
          entry.rec.planet ??
          entry.rec.domainId ??
          entry.rec._key,
        80
      ) || entry.key;

    pushFinding(`${itemCounter}`, `${slice.sliceKey} · ${label}`, summary, direction);
  }

  // Add explicit entityRef if caller queried a specific valid house/subject/domain/division
  if (request.subject && KNOWN_PLANETS.has(request.subject.toLowerCase())) {
    const cap = request.subject[0].toUpperCase() + request.subject.slice(1).toLowerCase();
    const ref = buildFrozenEntityRef({
      kind: 'planet',
      entityId: cap,
      profileId: snapshot.profileId,
      chartVersion: snapshot.chartVersion,
      pillarId: 'planets',
      viewId: 'planets',
      sliceKey: spec.targetSliceKey,
      displayLabel: cap,
    });
    refMap.set(ref.canonicalUri, ref);
  }
  if (typeof request.targetHouse === 'number' && request.targetHouse >= 1 && request.targetHouse <= 12) {
    const ref = buildFrozenEntityRef({
      kind: 'house',
      entityId: String(request.targetHouse),
      profileId: snapshot.profileId,
      chartVersion: snapshot.chartVersion,
      pillarId: 'houses',
      viewId: 'houses',
      sliceKey: spec.targetSliceKey,
      displayLabel: `House ${request.targetHouse}`,
    });
    refMap.set(ref.canonicalUri, ref);
  }

  const limitations: string[] = [
    `Served from pre-computed persisted analytical snapshot slice "${slice.sliceKey}" (${houseFrame}) on cold isolate without synchronous natal pipeline recomputation (source=${slice.cacheTier}).`,
    ...(findings.length === 0
      ? [`Persisted slice "${slice.sliceKey}" did not contain structured items for "${spec.toolId}".`]
      : []),
    ...snapshot.bridgeDisclosures.filter((d) => !d.includes('__core_stub__')),
  ];

  const verification: VerificationMetadata = {
    outputCategory: classified.category,
    outputCategoryLabel: classified.spec.displayLabel,
    consumerAllowed: classified.spec.consumerAllowed,
    trustCeiling: findings.length > 0 ? 'provisional' : 'unavailable',
    provisional: true,
    provisionalTags: ['persisted_slice_backed', 'cold_isolate_core_rehydrated'],
    canonicalCompositesAuthorized: false,
    empiricalStatus: 'not_validated',
    bridgeStatus: snapshot.bridgeStatus,
    evidenceIds,
    ruleRefs: ['OPS-008:persisted_slice_backed'],
    epistemicNotices: [
      'Canonical scalar composites remain unauthorized (compositeAuthorized: false; empiricalStatus: not_validated).',
      'Persisted snapshot slice projection used on cold isolate to avoid synchronous natal recomputation and exclude stubbed core records.',
    ],
  };

  const hasData = findings.length > 0;
  const previewItems = chosen.slice(0, 6).map((entry) => ({
    key: entry.key,
    summary: summarizeRecordBriefly(entry.rec),
  }));
  const extendedItems = chosen.slice(0, 18).map((entry) => ({
    key: entry.key,
    summary: summarizeRecordBriefly(entry.rec),
  }));
  const shapedData: Record<string, unknown> = {
    source: 'persisted_snapshot_slice',
    sliceKey: slice.sliceKey,
    houseFrame: slice.houseFrame,
    cacheTier: slice.cacheTier,
    retrievalDepth: depth,
    itemCount: asArray(chosen).length,
    topKeys: Object.keys(dataObj).slice(0, 12),
    ...(depth === 'R1' || depth === 'R2' || depth === 'R3'
      ? { epistemic: slice.epistemic, previewItems }
      : {}),
    ...(depth === 'R2' || depth === 'R3' ? { extendedItems } : {}),
    ...(depth === 'R3' ? { sliceData: dataObj } : {}),
  };

  return {
    status: hasData ? 'partial' : 'unavailable',
    data: hasData ? shapedData : null,
    findings,
    entityRefs: Array.from(refMap.values()),
    availableFollowUps: [],
    limitations,
    verification,
    evidenceRefsCount: evidenceIds.length,
    ruleRefsCount: 1,
  };
}

export function adaptPersistedLineageToToolResult(params: {
  spec: AnalyticalToolCapabilitySpec;
  request: AnalyticalToolRequest;
  snapshot: SnapshotBundle;
  depth: RetrievalDepth;
  houseFrame: ChartIntelligenceHouseFrame;
  requestedUri: string;
  lineageRes: PersistedLineageEntryLoadResult | null;
}): AdapterExecutionOutput {
  const { spec, request, snapshot, depth, requestedUri, lineageRes } = params;
  const classified = classifyChartIntelligenceOutput({
    measurementState: 'provisional',
    trustCeiling: 'provisional',
  });

  if (!lineageRes) {
    const r1Extra = depth === 'R1' || depth === 'R2' || depth === 'R3'
      ? { source: 'persisted_lineage_index' }
      : {};
    return {
      status: 'partial',
      data: {
        requestedUri,
        found: false,
        ...r1Extra,
      },
      findings: [],
      entityRefs: [],
      availableFollowUps: [],
      limitations: [
        ...snapshot.bridgeDisclosures.filter((d) => !d.includes('__core_stub__')),
        `No lineage entry found for "${requestedUri}".`,
      ],
      verification: {
        outputCategory: classified.category,
        outputCategoryLabel: classified.spec.displayLabel,
        consumerAllowed: classified.spec.consumerAllowed,
        trustCeiling: 'provisional',
        provisional: true,
        provisionalTags: ['persisted_slice_backed', 'cold_isolate_core_rehydrated'],
        canonicalCompositesAuthorized: false,
        empiricalStatus: 'not_validated',
        bridgeStatus: snapshot.bridgeStatus,
        evidenceIds: [],
        ruleRefs: ['OPS-008:persisted_slice_backed'],
        epistemicNotices: [
          'Canonical scalar composites remain unauthorized (compositeAuthorized: false; empiricalStatus: not_validated).',
          `Lineage lookup for "${requestedUri}" returned no persisted entry.`,
        ],
      },
      evidenceRefsCount: 0,
      ruleRefsCount: 0,
    };
  }

  const resolved = lineageRes.lineage;
  const evidenceIds = (resolved.evidenceObservations ?? []).map((ev) => ev.evidenceId || ev.code);
  const parsedRef = parseEntityRefUri(resolved.entityRef || requestedUri);
  const entityRefs: EntityRef[] = parsedRef
    ? [
        buildFrozenEntityRef({
          kind: parsedRef.kind,
          entityId: parsedRef.entityId,
          profileId: snapshot.profileId,
          chartVersion: snapshot.chartVersion,
          pillarId: mapSliceToPillar(spec.targetSliceKey),
          viewId: 'evidence',
          sliceKey: spec.targetSliceKey,
          displayLabel: resolved.target?.label || parsedRef.entityId,
        }),
      ]
    : [];

  const data: Record<string, unknown> = {
    source: 'persisted_lineage_index',
    cacheTier: lineageRes.cacheTier,
    entityRef: resolved.entityRef,
    target: resolved.target,
    trustCeiling: resolved.metricDefinition?.trustCeiling ?? 'provisional',
    ...(depth === 'R1' || depth === 'R2' || depth === 'R3'
      ? {
          metricDefinition: resolved.metricDefinition,
          supportingVsConstraining: resolved.supportingVsConstraining,
        }
      : {}),
    ...(depth === 'R2' || depth === 'R3'
      ? {
          evidenceObservations: resolved.evidenceObservations,
          modificationTrail: resolved.modificationTrail,
          dependabilityAndCaveats: resolved.dependabilityAndCaveats,
        }
      : {}),
    ...(depth === 'R3'
      ? {
          mathematicalScaleRules: resolved.mathematicalScaleRules,
          crossLinks: resolved.crossLinks,
        }
      : {}),
  };

  return {
    status: 'partial',
    data,
    findings: [],
    entityRefs,
    availableFollowUps: [],
    limitations: [
      `Served from persisted analytical lineage index ("${resolved.entityRef}", source=${lineageRes.cacheTier}) on cold isolate without synchronous natal recomputation.`,
      ...snapshot.bridgeDisclosures.filter((d) => !d.includes('__core_stub__')),
    ],
    verification: {
      outputCategory: classified.category,
      outputCategoryLabel: classified.spec.displayLabel,
      consumerAllowed: classified.spec.consumerAllowed,
      trustCeiling: 'provisional',
      provisional: true,
      provisionalTags: ['persisted_slice_backed', 'cold_isolate_core_rehydrated'],
      canonicalCompositesAuthorized: false,
      empiricalStatus: 'not_validated',
      bridgeStatus: snapshot.bridgeStatus,
      evidenceIds: evidenceIds.slice(0, 80),
      ruleRefs: ['OPS-008:persisted_slice_backed'],
      epistemicNotices: [
        'Canonical scalar composites remain unauthorized (compositeAuthorized: false; empiricalStatus: not_validated).',
        'Persisted lineage index projection used on cold isolate to avoid synchronous natal recomputation.',
      ],
    },
    evidenceRefsCount: resolved.evidenceObservations?.length ?? 0,
    ruleRefsCount: resolved.modificationTrail?.length ?? 0,
  };
}

/**
 * Defensive filter applied if a cold-isolate core-rehydrated bundle runs an in-memory adapter
 * when no persisted snapshot slice was found: strips any `__core_stub__` entries and downgrades
 * status honestly so stubs are NEVER treated as complete canonical evidence.
 */
export function scrubCoreStubAdapterOutput(
  output: AdapterExecutionOutput,
  toolId: string
): AdapterExecutionOutput {
  const hadRawFindings = output.findings.length > 0;
  const cleanFindings = output.findings.filter(
    (f) =>
      !f.id.includes('__core_stub__') &&
      !f.observation.includes('__core_stub__') &&
      !f.analyticalClaim.includes('__core_stub__') &&
      !(f.evidenceRefs.length > 0 && f.evidenceRefs.every((e) => e.includes('__core_stub__')))
  );
  const cleanEvidenceIds = output.verification.evidenceIds.filter(
    (id) => !id.includes('__core_stub__')
  );
  const dataHasStub = containsStubToken(output.data);
  const notice = `Cold-isolate core-rehydrated bundle ran "${toolId}" without a persisted natal slice; stubbed core placeholders excluded and status downgraded honestly.`;
  const nextLimitations = output.limitations.includes(notice)
    ? output.limitations
    : [...output.limitations, notice];

  const isUnavailable =
    (hadRawFindings && cleanFindings.length === 0) ||
    (!hadRawFindings && (output.data === null || dataHasStub));

  const nextStatus = isUnavailable
    ? 'unavailable'
    : output.status === 'complete'
    ? 'partial'
    : output.status;

  return {
    ...output,
    status: nextStatus,
    data: dataHasStub ? null : output.data,
    findings: cleanFindings.map((f) => ({
      ...f,
      evidenceRefs: f.evidenceRefs.filter((e) => !e.includes('__core_stub__')),
      isProvisional: true,
      trustCeiling: f.trustCeiling === 'usable' ? 'provisional' : f.trustCeiling,
    })),
    limitations: nextLimitations,
    verification: {
      ...output.verification,
      provisional: true,
      trustCeiling: nextStatus === 'unavailable' ? 'unavailable' : 'provisional',
      provisionalTags: Array.from(
        new Set([...output.verification.provisionalTags, 'core_rehydrated_no_slice_fallback'])
      ),
      evidenceIds: cleanEvidenceIds,
    },
    evidenceRefsCount: cleanEvidenceIds.length,
  };
}
