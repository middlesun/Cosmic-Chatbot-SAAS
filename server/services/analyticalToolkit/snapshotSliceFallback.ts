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
      analyticalClaim: analyticalClaim.slice(0, 560),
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

  const addPlanetEntityRef = (name: string) => {
    const clean = name.trim();
    if (!clean || !KNOWN_PLANETS.has(clean.toLowerCase())) return;
    const cap = clean[0].toUpperCase() + clean.slice(1).toLowerCase();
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
  };

  const addHouseEntityRef = (num: unknown) => {
    const h = Number(num);
    if (!Number.isInteger(h) || h < 1 || h > 12) return;
    const ref = buildFrozenEntityRef({
      kind: 'house',
      entityId: String(h),
      profileId: snapshot.profileId,
      chartVersion: snapshot.chartVersion,
      pillarId: 'houses',
      viewId: 'houses',
      sliceKey: spec.targetSliceKey,
      displayLabel: `House ${h}`,
    });
    refMap.set(ref.canonicalUri, ref);
  };

  const addDomainEntityRef = (dom: unknown) => {
    const raw = safeStr(dom, 40).toLowerCase();
    if (!raw) return;
    const ref = buildFrozenEntityRef({
      kind: 'domain',
      entityId: raw,
      profileId: snapshot.profileId,
      chartVersion: snapshot.chartVersion,
      pillarId: 'domains',
      viewId: 'domains',
      sliceKey: spec.targetSliceKey,
      displayLabel: raw[0].toUpperCase() + raw.slice(1),
    });
    refMap.set(ref.canonicalUri, ref);
  };

  const addVargaEntityRef = (div: unknown) => {
    const divRaw = safeStr(div, 10).toUpperCase();
    if (!/^D(?:1|2|3|4|7|9|10|12|20|24|30|60)$/.test(divRaw)) return;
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
    refMap.set(ref.canonicalUri, ref);
  };

  const formatNum = (val: unknown, digits = 2): string | null =>
    typeof val === 'number' && Number.isFinite(val) ? val.toFixed(digits) : null;

  const extractListNames = (val: unknown, max = 6): string =>
    asArray(val)
      .slice(0, max)
      .map((v) => {
        if (typeof v === 'string' || typeof v === 'number') return safeStr(v, 50);
        const r = asRecord(v);
        return r ? safeStr(r.label ?? r.name ?? r.planet ?? r.title ?? r.id ?? r.ref, 60) : '';
      })
      .filter(Boolean)
      .join(', ');

  // Extract entity refs from top-level fields first
  extractEntityRefsFromRecord({ rec: dataObj, snapshot, spec, out: refMap });

  let handledBySliceExtractor = false;
  const domainQuery = safeStr(request.domainId, 40).toLowerCase();
  const subjectQuery = safeStr(request.subject, 30).toLowerCase();
  const subjectsQuery = new Set(
    (request.subjects ?? []).map((s) => safeStr(s, 30).toLowerCase()).filter(Boolean)
  );
  if (subjectQuery) subjectsQuery.add(subjectQuery);
  const requestedHouses = new Set<number>();
  if (typeof request.targetHouse === 'number' && request.targetHouse >= 1 && request.targetHouse <= 12) {
    requestedHouses.add(request.targetHouse);
  }
  for (const h of request.targetHouses ?? []) {
    if (typeof h === 'number' && h >= 1 && h <= 12) requestedHouses.add(h);
  }
  const requestedDivision = safeStr(request.division ?? request.params?.division, 12).toUpperCase();

  // ── 1. Dedicated `overview` Slice Extractor ────────────────────────────────────────────────
  if (slice.sliceKey === 'overview') {
    const anchors = asRecord(dataObj.anchors);
    const shadbalaRankings = asArray(dataObj.shadbalaRankings)
      .map((x) => asRecord(x))
      .filter((x): x is Record<string, unknown> => Boolean(x));
    const governanceHubs = asArray(dataObj.structuralGovernanceHubs)
      .map((x) => asRecord(x))
      .filter((x): x is Record<string, unknown> => Boolean(x));
    const houseExtremes = asRecord(dataObj.houseExtremes);
    const qualifiedYogas = asArray(dataObj.qualifiedYogasPreview)
      .map((x) => asRecord(x))
      .filter((x): x is Record<string, unknown> => Boolean(x));
    const doshaHighlights = asArray(dataObj.doshaHighlightsPreview)
      .map((x) => asRecord(x))
      .filter((x): x is Record<string, unknown> => Boolean(x));
    const d1VsD9 = asArray(dataObj.d1VsD9Contrasts)
      .map((x) => asRecord(x))
      .filter((x): x is Record<string, unknown> => Boolean(x));
    const rankedDiscoveries = asArray(dataObj.rankedDiscoveries)
      .map((x) => asRecord(x))
      .filter((x): x is Record<string, unknown> => Boolean(x));
    const activeDasha = asRecord(dataObj.activeDashaStack);

    if (
      anchors ||
      shadbalaRankings.length > 0 ||
      governanceHubs.length > 0 ||
      houseExtremes ||
      rankedDiscoveries.length > 0
    ) {
      handledBySliceExtractor = true;

      // Finding 1: Primary Chart Anchors (Lagna, Sun, Moon + frame + KP availability)
      if (anchors && findings.length < maxFindings) {
        const asc = asRecord(anchors.ascendant);
        const sun = asRecord(anchors.sun);
        const moon = asRecord(anchors.moon);
        const ascText = asc
          ? `Lagna ${safeStr(asc.sign, 20)} ${safeStr(asc.dms, 16) || (formatNum(asc.degreeInSign) ? `${formatNum(asc.degreeInSign)}°` : '')} (${safeStr(asc.nakshatra, 24)}, Lagnesh=${safeStr(asc.lagnesh, 16)})`
          : '';
        const sunText = sun
          ? `Sun ${safeStr(sun.sign, 20)} H${safeStr(sun.house, 4)} ${safeStr(sun.nakshatra, 20)} (${safeStr(sun.dignity, 20) || 'dignity n/a'})`
          : '';
        const moonText = moon
          ? `Moon ${safeStr(moon.sign, 20)} H${safeStr(moon.house, 4)} ${safeStr(moon.nakshatra, 20)}${moon.pada ? ` P${safeStr(moon.pada, 2)}` : ''} (${safeStr(moon.dignity, 20) || 'dignity n/a'})`
          : '';
        const anchorSummary = [
          ascText,
          sunText,
          moonText,
          `frame=${houseFrame}`,
          `kp=${dataObj.kpAvailable === true ? 'yes' : 'no'}`,
        ]
          .filter(Boolean)
          .join('; ');
        if (asc?.lagnesh) addPlanetEntityRef(safeStr(asc.lagnesh, 20));
        addPlanetEntityRef('Sun');
        addPlanetEntityRef('Moon');
        const ascRef = buildFrozenEntityRef({
          kind: 'ascendant',
          entityId: 'Ascendant',
          profileId: snapshot.profileId,
          chartVersion: snapshot.chartVersion,
          pillarId: 'ascendant',
          viewId: 'ascendant',
          sliceKey: spec.targetSliceKey,
          displayLabel: 'Ascendant',
        });
        refMap.set(ascRef.canonicalUri, ascRef);
        pushFinding(
          'anchors',
          `overview · Primary Chart Anchors (${houseFrame})`,
          anchorSummary,
          'supporting'
        );
      }

      // Finding 2 & 3: Shadbala Rankings (Strongest vs Weakest, BPHS ratios, Rupas)
      if (shadbalaRankings.length > 0 && findings.length < maxFindings) {
        const formatSb = (r: Record<string, unknown>) => {
          const p = safeStr(r.planet, 16);
          const rupas = formatNum(r.totalRupas, 2);
          const ratio = formatNum(r.bphsUncappedRatio, 2);
          const h = safeStr(r.house, 4);
          const dig = safeStr(r.dignity, 18);
          const flags = [
            r.isRetrograde ? 'R' : '',
            r.isCombust ? 'C' : '',
            r.meetsMinimum === false ? 'below-min' : '',
          ]
            .filter(Boolean)
            .join('/');
          addPlanetEntityRef(p);
          return `${p}(${rupas ?? '?'}R/${ratio ?? '?'}x H${h}${dig ? ` ${dig}` : ''}${flags ? ` [${flags}]` : ''})`;
        };

        const sorted = [...shadbalaRankings].sort(
          (a, b) => Number(b.bphsUncappedRatio ?? 0) - Number(a.bphsUncappedRatio ?? 0)
        );
        if (maxFindings >= 6 && sorted.length >= 4) {
          const topList = sorted.slice(0, 3).map(formatSb).join(', ');
          const lowList = sorted.slice(-3).reverse().map(formatSb).join(', ');
          pushFinding(
            'shadbala_strongest',
            'overview · Strongest Shadbala Leaders (BPHS Ratio & Rupas)',
            topList,
            'supporting'
          );
          if (findings.length < maxFindings) {
            pushFinding(
              'shadbala_weakest',
              'overview · Lowest Shadbala & Constrained Planets',
              lowList,
              'constraining'
            );
          }
        } else {
          const allSummary = sorted.map(formatSb).join('; ');
          pushFinding(
            'shadbala_rankings',
            'overview · Shadbala Capacity Rankings (Rupas / BPHS Ratio)',
            allSummary,
            'neutral'
          );
        }
      }

      // Finding 4: House SAV Extremes & Structural Governance Hubs
      if ((houseExtremes || governanceHubs.length > 0) && findings.length < maxFindings) {
        const bits: string[] = [];
        if (houseExtremes) {
          const strong = asRecord(houseExtremes.strongestSavHouse);
          const weak = asRecord(houseExtremes.weakestSavHouse);
          const savArr = asArray(houseExtremes.savByHouse)
            .map((x) => asRecord(x))
            .filter((x): x is Record<string, unknown> => Boolean(x));
          if (strong) {
            addHouseEntityRef(strong.houseNumber);
            bits.push(`Strongest SAV: H${safeStr(strong.houseNumber, 2)} (${safeStr(strong.savBindus, 4)} bindus, ${safeStr(strong.sign, 16)})`);
          }
          if (weak) {
            addHouseEntityRef(weak.houseNumber);
            bits.push(`Weakest SAV: H${safeStr(weak.houseNumber, 2)} (${safeStr(weak.savBindus, 4)} bindus, ${safeStr(weak.sign, 16)})`);
          }
          const focusSav = savArr
            .filter((s) => [1, 2, 7, 10, 11].includes(Number(s.houseNumber)))
            .map((s) => `H${safeStr(s.houseNumber, 2)}=${safeStr(s.savBindus, 3)}`)
            .join('/');
          if (focusSav) bits.push(`Key SAV(${focusSav})`);
        }
        if (governanceHubs.length > 0) {
          const hubStr = governanceHubs
            .slice(0, 4)
            .map((hub) => {
              const p = safeStr(hub.planet, 16);
              addPlanetEntityRef(p);
              const tags = [
                hub.isLagnesh ? 'Lagnesh' : '',
                hub.isYogakaraka ? 'Yogakaraka' : '',
                hub.isConditionalMaraka ? 'Maraka' : '',
              ]
                .filter(Boolean)
                .join('/');
              const houses = asArray(hub.governedHouses).join(',');
              return `${p}[${tags || safeStr(hub.role, 24)} H${houses}]`;
            })
            .join(', ');
          bits.push(`Hubs: ${hubStr}`);
        }
        if (bits.length > 0) {
          pushFinding(
            'sav_and_hubs',
            'overview · SAV House Extremes & Structural Governance Hubs',
            bits.join('; '),
            'supporting'
          );
        }
      }

      // Finding 5: Yogas, Doshas & D1-vs-D9 Contrasts
      if (
        (qualifiedYogas.length > 0 || doshaHighlights.length > 0 || d1VsD9.length > 0) &&
        findings.length < maxFindings
      ) {
        const yStr = qualifiedYogas
          .slice(0, 3)
          .map((y) => `${safeStr(y.name, 40)}(${safeStr(y.qualificationState, 20)})`)
          .join(', ');
        const dStr = doshaHighlights
          .slice(0, 2)
          .map((d) => `${safeStr(d.name, 40)}(${safeStr(d.residualStatus, 24)})`)
          .join(', ');
        const vStr = d1VsD9
          .filter((c) => c.isVargottama || (c.d1Dignity && c.d9Dignity && c.d1Dignity !== c.d9Dignity))
          .slice(0, 3)
          .map((c) => {
            addPlanetEntityRef(safeStr(c.planet, 16));
            return c.isVargottama
              ? `${safeStr(c.planet, 14)} Vargottama(${safeStr(c.d1Sign, 14)})`
              : `${safeStr(c.planet, 14)} D1:${safeStr(c.d1Dignity ?? c.d1Sign, 16)}->D9:${safeStr(c.d9Dignity ?? c.d9Sign, 16)}`;
          })
          .join(', ');
        const combined = [
          yStr ? `Yogas: ${yStr}` : '',
          dStr ? `Doshas: ${dStr}` : '',
          vStr ? `D1/D9: ${vStr}` : '',
        ]
          .filter(Boolean)
          .join(' | ');
        if (combined) {
          pushFinding(
            'yogas_doshas_vargas',
            'overview · Key Yogas, Dosha Mitigations & D1-vs-D9 Contrasts',
            combined,
            doshaHighlights.length > 0 && qualifiedYogas.length === 0 ? 'constraining' : 'modifying'
          );
        }
      }

      // Finding 6: Active Dasha Stack & Ranked Discoveries (at R1+)
      if ((activeDasha || rankedDiscoveries.length > 0) && findings.length < maxFindings) {
        const dashaBits = activeDasha
          ? `Active Dasha: MD=${safeStr(activeDasha.mahadasha, 16)} / AD=${safeStr(activeDasha.antardasha, 16)}${activeDasha.pratyantardasha ? ` / PD=${safeStr(activeDasha.pratyantardasha, 16)}` : ''}`
          : '';
        const discBits = rankedDiscoveries
          .slice(0, 2)
          .map((d) => `${safeStr(d.title, 70)} — ${safeStr(d.detail, 90)}`)
          .join(' | ');
        const msg = [dashaBits, discBits].filter(Boolean).join('; ');
        if (msg) {
          pushFinding(
            'dasha_discoveries',
            'overview · Active Dasha Stack & Structural Highlights',
            msg,
            'neutral'
          );
        }
      }
    }
  }

  // ── 2. Dedicated `domains` Slice Extractor (separates `getDomainIntelligence` vs `getDomainConstraints`) ──
  if (slice.sliceKey === 'domains') {
    const rawDomains = asArray(dataObj.domains)
      .map((x) => asRecord(x))
      .filter((x): x is Record<string, unknown> => Boolean(x));
    if (rawDomains.length > 0) {
      handledBySliceExtractor = true;
      const isConstraintTool =
        spec.toolId === 'getDomainConstraints' ||
        spec.toolId === 'getStructuralBottlenecks';

      const filteredDomains = domainQuery
        ? rawDomains.filter((d) => safeStr(d.domainId, 40).toLowerCase() === domainQuery)
        : rawDomains.filter((d) =>
            ['career', 'wealth', 'relationships', 'education'].includes(
              safeStr(d.domainId, 40).toLowerCase()
            )
          );
      const targetDomains = filteredDomains.length > 0 ? filteredDomains : rawDomains;

      for (const dom of targetDomains) {
        if (findings.length >= maxFindings) break;
        const domId = safeStr(dom.domainId, 40);
        const title = safeStr(dom.title, 60) || domId;
        addDomainEntityRef(domId);

        const delivStatus = safeStr(dom.natalDeliverabilityStatus, 40) || 'indeterminate';
        const resilience = safeStr(dom.structuralResilienceNote, 180);
        const supportRefs = asArray(dom.supportingArchitectureRefs);
        const constraintRefs = asArray(dom.constrainingArchitectureRefs);
        const criticalDeps = asArray(dom.criticalDependencyRefs);
        const subfunctions = asArray(dom.subfunctions)
          .map((x) => asRecord(x))
          .filter((x): x is Record<string, unknown> => Boolean(x));
        const temporalOverlay = asRecord(dom.temporalOverlay);
        const t05Dual = asRecord(dom.t05DualChannel);

        if (isConstraintTool) {
          // Constraint / bottleneck extraction ONLY (never duplicates getDomainIntelligence!)
          const cRefText = extractListNames(constraintRefs, 4);
          const depText = extractListNames(criticalDeps, 4);
          const activeConstraintSigs = temporalOverlay
            ? extractListNames(temporalOverlay.activeConstraintSignals, 3)
            : '';
          const tcSummary = t05Dual ? safeStr(t05Dual.constraintChannelTC, 140) : '';
          const claim = [
            constraintRefs.length > 0 ? `Constraints(${constraintRefs.length}): ${cRefText || 'present'}` : 'No primary structural constraint refs',
            criticalDeps.length > 0 ? `Dependencies(${criticalDeps.length}): ${depText || 'gated'}` : '',
            activeConstraintSigs ? `Active T_C: ${activeConstraintSigs}` : '',
            tcSummary ? `T05 C-channel: ${tcSummary}` : '',
            resilience ? `Resilience: ${resilience}` : '',
          ]
            .filter(Boolean)
            .join('; ');
          pushFinding(
            `constraint_${domId}`,
            `domain_constraints · ${title} (${delivStatus})`,
            claim,
            'constraining'
          );

          for (const sf of subfunctions) {
            if (findings.length >= maxFindings) break;
            const sfLabel = safeStr(sf.label, 60);
            const cSum = safeStr(sf.constraintChannelSummary, 160);
            const sfStatus = safeStr(sf.deliverabilityStatus, 30);
            if (!cSum && !/constraint|blocked|conditional|mixed/i.test(sfStatus)) continue;
            const sfHouses = asArray(sf.primaryHouses).join(',');
            pushFinding(
              `constraint_${domId}_${safeStr(sf.subfunctionId, 24) || findings.length}`,
              `domain_constraints · ${title} → ${sfLabel} (H${sfHouses})`,
              `Status=${sfStatus}${cSum ? `; Constraint: ${cSum}` : ''}${sf.dynamicStatus ? `; Dynamic=${safeStr(sf.dynamicStatus, 30)}` : ''}`,
              'constraining'
            );
          }
        } else {
          // Supporting & Structural Domain Promise
          const sRefText = extractListNames(supportRefs, 4);
          const activeSupportSigs = temporalOverlay
            ? extractListNames(temporalOverlay.activeSupportSignals, 3)
            : '';
          const dynQual = temporalOverlay
            ? safeStr(temporalOverlay.dynamicTemporalQualification, 40)
            : '';
          const tsSummary = t05Dual ? safeStr(t05Dual.supportChannelTS, 140) : '';
          const domDir: AnalyticalFinding['direction'] = /strong|support|deliver|high/i.test(delivStatus)
            ? 'supporting'
            : /blocked|constrained|denied/i.test(delivStatus)
            ? 'constraining'
            : 'modifying';

          const claim = [
            `Deliverability=${delivStatus}`,
            supportRefs.length > 0 ? `Supporting refs(${supportRefs.length}): ${sRefText || 'present'}` : '',
            dynQual ? `Temporal=${dynQual}` : '',
            activeSupportSigs ? `T_S signals: ${activeSupportSigs}` : '',
            tsSummary ? `T05 S-channel: ${tsSummary}` : '',
            resilience ? `Note: ${resilience}` : '',
          ]
            .filter(Boolean)
            .join('; ');
          pushFinding(
            `domain_${domId}`,
            `domains · ${title} (${domId})`,
            claim,
            domDir
          );

          for (const sf of subfunctions) {
            if (findings.length >= maxFindings) break;
            const sfLabel = safeStr(sf.label, 60);
            const sfStatus = safeStr(sf.deliverabilityStatus, 30);
            const sfHouses = asArray(sf.primaryHouses).join(',');
            const sSum = safeStr(sf.supportChannelSummary, 140);
            const cSum = safeStr(sf.constraintChannelSummary, 100);
            const sfDir: AnalyticalFinding['direction'] = /strong|support|deliver/i.test(sfStatus)
              ? 'supporting'
              : /blocked|constrained/i.test(sfStatus)
              ? 'constraining'
              : 'modifying';
            pushFinding(
              `domain_${domId}_${safeStr(sf.subfunctionId, 24) || findings.length}`,
              `domains · ${title} → ${sfLabel} (H${sfHouses})`,
              `Status=${sfStatus}${sSum ? `; Support: ${sSum}` : ''}${cSum ? `; Caution: ${cSum}` : ''}${sf.dynamicStatus ? `; Dynamic=${safeStr(sf.dynamicStatus, 30)}` : ''}`,
              sfDir
            );
          }
        }
      }
    }
  }

  // ── 3. Dedicated `houses` Slice Extractor (Bhavesha, SAV, Bhavabala, KP sub-lord, occupants, aspects) ──
  if (slice.sliceKey === 'houses') {
    const rawHouses = asArray(dataObj.houses)
      .map((x) => asRecord(x))
      .filter((x): x is Record<string, unknown> => Boolean(x));
    if (rawHouses.length > 0) {
      handledBySliceExtractor = true;
      const isKpTool = spec.toolId === 'investigateKP' || spec.toolId === 'getKPData';
      const defaultPriorityOrder = [10, 1, 2, 11, 9, 7, 5, 4, 6, 8, 12, 3];
      const selectedHouses =
        requestedHouses.size > 0
          ? rawHouses.filter((h) => requestedHouses.has(Number(h.houseNumber)))
          : [...rawHouses].sort(
              (a, b) =>
                defaultPriorityOrder.indexOf(Number(a.houseNumber)) -
                defaultPriorityOrder.indexOf(Number(b.houseNumber))
            );

      for (const h of selectedHouses) {
        if (findings.length >= maxFindings) break;
        const hNum = Number(h.houseNumber);
        addHouseEntityRef(hNum);
        const lord = safeStr(h.bhaveshaSubject, 20);
        if (lord) addPlanetEntityRef(lord);
        const sign = safeStr(h.activeFrameSign ?? h.wholeSignName, 24);
        const lordHouse = safeStr(h.bhaveshaPlacedInHouse, 4);
        const lordRupas = formatNum(h.bhaveshaTotalRupas, 2);
        const lordRatio = formatNum(h.bhaveshaCapacityRatio, 2);
        const sav = safeStr(h.savBindus, 4);
        const bbVirupas = formatNum(h.bhavabalaVirupas, 1);
        const bbRupas = formatNum(h.bhavabalaRupas, 2);
        const occ = asArray(h.activeOccupants).length > 0
          ? asArray(h.activeOccupants).map((p) => safeStr(p, 16)).filter(Boolean)
          : asArray(h.wholeSignOccupants).map((p) => safeStr(p, 16)).filter(Boolean);
        for (const p of occ) addPlanetEntityRef(p);
        const asp = asArray(h.aspectingPlanets).map((p) => safeStr(p, 16)).filter(Boolean);
        for (const p of asp) addPlanetEntityRef(p);
        const cusp = asRecord(h.cuspDetails);
        const kpStar = cusp ? safeStr(cusp.kpStarLord, 16) : '';
        const kpSub = cusp ? safeStr(cusp.kpSubLord, 16) : '';
        const deliv = safeStr(h.deliverabilityStatus, 32) || 'indeterminate';

        const claimParts = isKpTool
          ? [
              cusp?.kpSign ? `KP Cusp=${safeStr(cusp.kpSign, 20)} ${formatNum(cusp.kpLongitudeDeg, 2) ?? ''}°` : '',
              kpStar ? `StarLord=${kpStar}` : '',
              kpSub ? `SubLord=${kpSub}` : '',
              occ.length > 0 ? `KP Occupants=${occ.join(',')}` : 'KP Occupants=None',
              lord ? `RashiLord=${lord} in H${lordHouse || '?'}` : '',
            ]
          : [
              lord
                ? `Bhavesha=${lord} in H${lordHouse || '?'}${lordRupas ? ` (${lordRupas}R/${lordRatio ?? '?'}x BPHS)` : ''}`
                : '',
              sav ? `SAV=${sav}` : '',
              bbVirupas ? `Bhavabala=${bbVirupas}v${bbRupas ? ` (${bbRupas}R)` : ''}` : '',
              `Occupants=${occ.length > 0 ? occ.join(',') : 'None'}`,
              asp.length > 0 ? `Aspects=${asp.join(',')}` : '',
              kpSub ? `KP Sub=${kpSub}${kpStar ? `/Star=${kpStar}` : ''}` : '',
              `Deliverability=${deliv}`,
            ];

        const hDir: AnalyticalFinding['direction'] = /strong|support|deliver/i.test(deliv)
          ? 'supporting'
          : /blocked|constrained|weak/i.test(deliv)
          ? 'constraining'
          : 'modifying';

        pushFinding(
          `house_${hNum}`,
          `House ${hNum} (${sign || 'Sign'}, ${houseFrame}) — Lord ${lord || '?'}`,
          claimParts.filter(Boolean).join('; '),
          hDir
        );

        if (findings.length < maxFindings && (requestedHouses.size > 0 || depth === 'R2' || depth === 'R3')) {
          const supp = extractListNames(h.supportingChannels, 3);
          const cons = extractListNames(h.constrainingChannels, 3);
          const res = extractListNames(h.residualConstraints, 3);
          if (supp || cons || res) {
            pushFinding(
              `house_${hNum}_channels`,
              `House ${hNum} Supporting vs Constraining Channels`,
              [
                supp ? `Support: ${supp}` : '',
                cons ? `Constraints: ${cons}` : '',
                res ? `Residual: ${res}` : '',
              ]
                .filter(Boolean)
                .join(' | '),
              cons && !supp ? 'constraining' : 'modifying'
            );
          }
        }
      }
    }
  }

  // ── 4. Dedicated `vargas` Slice Extractor (D10, D9, D1-vs-D9 comparisons & Pushkara) ──
  if (slice.sliceKey === 'vargas') {
    const rawDivisions = asArray(dataObj.divisions)
      .map((x) => asRecord(x))
      .filter((x): x is Record<string, unknown> => Boolean(x));
    const comparisons = asArray(dataObj.d1VsD9Comparisons)
      .map((x) => asRecord(x))
      .filter((x): x is Record<string, unknown> => Boolean(x));

    if (rawDivisions.length > 0 || comparisons.length > 0) {
      handledBySliceExtractor = true;
      const priorityDivs = requestedDivision
        ? [requestedDivision, 'D9', 'D10', 'D1']
        : ['D10', 'D9', 'D2', 'D7', 'D1'];
      const sortedDivs = [...rawDivisions].sort((a, b) => {
        const da = safeStr(a.division, 10).toUpperCase();
        const db = safeStr(b.division, 10).toUpperCase();
        const ia = priorityDivs.indexOf(da);
        const ib = priorityDivs.indexOf(db);
        return (ia === -1 ? 99 : ia) - (ib === -1 ? 99 : ib);
      });
      const chosenDivs = requestedDivision
        ? sortedDivs.filter((d) => safeStr(d.division, 10).toUpperCase() === requestedDivision)
        : sortedDivs.slice(0, maxFindings >= 6 ? 4 : 2);

      for (const div of chosenDivs.length > 0 ? chosenDivs : sortedDivs.slice(0, 2)) {
        if (findings.length >= maxFindings) break;
        const divName = safeStr(div.division, 12).toUpperCase() || 'D?';
        addVargaEntityRef(divName);
        const ascSign = safeStr(div.ascendantSign, 24) || 'unknown';
        const placements = asArray(div.placements)
          .map((x) => asRecord(x))
          .filter((x): x is Record<string, unknown> => Boolean(x));
        const plSummary = placements
          .map((pl) => {
            const pName = safeStr(pl.name ?? pl.planet, 16);
            if (pName) addPlanetEntityRef(pName);
            const sign = safeStr(pl.sign, 16);
            const h = safeStr(pl.house, 4);
            const dig = safeStr(pl.dignity, 16);
            const pk = pl.isPushkaraNavamsha ? ' Pushkara' : '';
            return `${pName}:${sign || '?'}${h ? ` H${h}` : ''}${dig ? `(${dig})` : ''}${pk}`;
          })
          .filter(Boolean)
          .join('; ');
        pushFinding(
          `varga_${divName}`,
          `${divName} Divisional Chart — Ascendant ${ascSign}`,
          plSummary || `${divName} Ascendant=${ascSign} (no detailed planet placements recorded).`,
          'neutral'
        );
      }

      if (comparisons.length > 0 && findings.length < maxFindings) {
        const filteredCmp =
          subjectsQuery.size > 0
            ? comparisons.filter((c) => subjectsQuery.has(safeStr(c.planet, 20).toLowerCase()))
            : comparisons;
        const targetCmp = filteredCmp.length > 0 ? filteredCmp : comparisons;
        const cmpSummary = targetCmp
          .slice(0, 9)
          .map((c) => {
            const p = safeStr(c.planet, 14);
            addPlanetEntityRef(p);
            const varg = c.isVargottama ? ' [Vargottama]' : '';
            const pk = c.isPushkaraNavamsha ? ' [Pushkara]' : '';
            const vim =
              typeof c.vimshopakaRatio === 'number'
                ? ` Vim=${Math.round(c.vimshopakaRatio * 100)}%`
                : '';
            return `${p}: D1=${safeStr(c.d1Sign, 12)}(${safeStr(c.d1Dignity, 12) || '-'}) vs D9=${safeStr(c.d9Sign, 12)}(${safeStr(c.d9Dignity, 12) || '-'})${varg}${pk}${vim}`;
          })
          .join('; ');
        if (cmpSummary) {
          addVargaEntityRef('D9');
          pushFinding(
            'vargas_d1_d9_contrast',
            'D1 vs D9 Navamsa Corroboration & Vimshopaka Summary',
            cmpSummary,
            'modifying'
          );
        }
      }
    }
  }

  // ── 5. Dedicated `planets` Slice Extractor (Positions, Shadbala 6-fold, Authority, Footprint) ──
  if (slice.sliceKey === 'planets') {
    const classical = asArray(dataObj.classicalPlanets)
      .map((x) => asRecord(x))
      .filter((x): x is Record<string, unknown> => Boolean(x));
    const nodes = asArray(dataObj.lunarNodes)
      .map((x) => asRecord(x))
      .filter((x): x is Record<string, unknown> => Boolean(x));
    if (classical.length > 0 || nodes.length > 0) {
      handledBySliceExtractor = true;
      const allBodies = [...classical, ...nodes];
      const matched =
        subjectsQuery.size > 0
          ? allBodies.filter((b) =>
              subjectsQuery.has(safeStr(b.planet ?? b.node ?? b.name, 20).toLowerCase())
            )
          : allBodies;
      const chosenBodies = matched.length > 0 ? matched : allBodies;

      for (const body of chosenBodies) {
        if (findings.length >= maxFindings) break;
        const pName = safeStr(body.planet ?? body.node ?? body.name, 20);
        addPlanetEntityRef(pName);
        const pos = asRecord(body.positions);
        const sb = asRecord(body.shadbala);
        const sb6 = asRecord(body.shadbalaSixFold);
        const av = asRecord(body.ashtakavargaAndVimshopaka);
        const ori = asRecord(body.functionalOrientation);
        const fp = asRecord(body.houseFootprint);

        const isNode = pName.toLowerCase() === 'rahu' || pName.toLowerCase() === 'ketu';
        const sign = pos ? safeStr(pos.sign, 18) : safeStr(body.sign, 18);
        const hNum = pos ? safeStr(pos.activeFrameHouse ?? pos.d1House, 4) : safeStr(body.house, 4);
        if (hNum) addHouseEntityRef(hNum);
        const nak = pos ? safeStr(pos.nakshatra, 24) : safeStr(body.nakshatra, 24);
        const dms = pos ? safeStr(pos.dms, 16) : '';
        const dig = pos ? safeStr(pos.d1Dignity, 20) : '';
        const kpSub = pos ? safeStr(pos.kpSubLord, 16) : '';
        const d9 = pos ? safeStr(pos.d9Sign, 16) : '';
        const d9Dig = pos ? safeStr(pos.d9Dignity, 16) : '';

        const coreClaim = [
          `${sign || '?'}${dms ? ` ${dms}` : ''} H${hNum || '?'}`,
          nak ? `Nak=${nak}${pos?.pada ? ` P${safeStr(pos.pada, 2)}` : ''}` : '',
          dig ? `D1=${dig}` : '',
          d9 ? `D9=${d9}${d9Dig ? `(${d9Dig})` : ''}${pos?.isVargottama ? '[Vargottama]' : ''}` : '',
          kpSub ? `KP Sub=${kpSub}` : '',
          !isNode && sb
            ? `Shadbala=${formatNum(sb.totalRupas, 2) ?? '?'}R (${formatNum(sb.bphsUncappedRatio, 2) ?? '?'}x BPHS, min=${formatNum(sb.bphsMinRupas, 2) ?? '?'})`
            : isNode
            ? 'Rahu/Ketu Shadbala=null (classical exclusion)'
            : '',
          !isNode && av?.bavNatalSignBindus != null ? `BAV=${safeStr(av.bavNatalSignBindus, 2)}/8` : '',
          ori
            ? `Role=${safeStr(ori.role, 24) || 'planet'}(rules H${asArray(ori.governedHouses).join(',') || 'none'}${ori.isYogakaraka ? ', Yogakaraka' : ''})`
            : '',
        ]
          .filter(Boolean)
          .join('; ');

        const pDir: AnalyticalFinding['direction'] =
          sb && sb.meetsMinimum === false
            ? 'constraining'
            : sb && Number(sb.bphsUncappedRatio ?? 0) >= 1.15
            ? 'supporting'
            : 'modifying';

        pushFinding(
          `planet_${pName.toLowerCase()}`,
          `${pName} (${houseFrame}) — ${sign || 'Placement'} H${hNum || '?'}`,
          coreClaim,
          pDir
        );

        if (findings.length < maxFindings && (subjectsQuery.size > 0 || depth === 'R2' || depth === 'R3')) {
          const extraBits = [
            sb6
              ? `6-fold: Sthana=${formatNum(sb6.sthanaBala, 0)}, Dig=${formatNum(sb6.digBala, 0)}, Kala=${formatNum(sb6.kalaBala, 0)}, Cheshta=${formatNum(sb6.cheshtaBala, 0)}, Naisargika=${formatNum(sb6.naisargikaBala, 0)}, Drik=${formatNum(sb6.drikBala, 0)}`
              : '',
            fp
              ? `Footprint: occ=H${asArray(fp.occupiedHouses).join(',') || '-'}, gov=H${asArray(fp.governedHouses).join(',') || '-'}, asp=H${asArray(fp.aspectedHouses).join(',') || '-'}`
              : '',
          ]
            .filter(Boolean)
            .join(' | ');
          if (extraBits) {
            pushFinding(
              `planet_${pName.toLowerCase()}_detail`,
              `${pName} Shadbala Six-Fold & House Footprint`,
              extraBits,
              'neutral'
            );
          }
        }
      }
    }
  }

  // ── 6. Dedicated `yogas_doshas`, `modifications`, `conflicts`, `deliverability` Extractors ──
  if (slice.sliceKey === 'yogas_doshas') {
    const rawYogas = asArray(dataObj.yogas)
      .map((x) => asRecord(x))
      .filter((x): x is Record<string, unknown> => Boolean(x));
    const rawDoshas = asArray(dataObj.doshas)
      .map((x) => asRecord(x))
      .filter((x): x is Record<string, unknown> => Boolean(x));
    if (rawYogas.length > 0 || rawDoshas.length > 0) {
      handledBySliceExtractor = true;
      const qualYogas = rawYogas.filter(
        (y) => !/false|absent|not_formed|unqualified/i.test(safeStr(y.qualificationState, 30))
      );
      const qualDoshas = rawDoshas.filter(
        (d) => !/false|absent|not_formed|unqualified/i.test(safeStr(d.qualificationState, 30))
      );
      for (const y of (qualYogas.length > 0 ? qualYogas : rawYogas).slice(0, Math.ceil(maxFindings * 0.6))) {
        if (findings.length >= maxFindings) break;
        const name = safeStr(y.name, 70);
        const parts = asArray(y.participants).map((p) => safeStr(p, 20)).filter(Boolean);
        for (const p of parts) addPlanetEntityRef(p);
        pushFinding(
          `yoga_${findings.length}`,
          `Yoga · ${name} (${safeStr(y.qualificationState, 24)})`,
          `Category=${safeStr(y.category, 30)}; Purity=${safeStr(y.purityClass, 24)}; Participants=${parts.join(',') || 'n/a'}${y.structuralSignificance ? `; ${safeStr(y.structuralSignificance, 120)}` : ''}`,
          'supporting'
        );
      }
      for (const d of qualDoshas.length > 0 ? qualDoshas : rawDoshas) {
        if (findings.length >= maxFindings) break;
        const name = safeStr(d.name, 70);
        const parts = asArray(d.participants).map((p) => safeStr(p, 20)).filter(Boolean);
        for (const p of parts) addPlanetEntityRef(p);
        pushFinding(
          `dosha_${findings.length}`,
          `Dosha · ${name} (${safeStr(d.residualStatus, 24)})`,
          `Original=${safeStr(d.originalConditionSummary, 100) || safeStr(d.qualificationState, 24)}; CancellationApplied=${String(Boolean(d.qualifiedCancellationApplied))}; IndependentComp=${String(Boolean(d.hasIndependentCompensation))}`,
          'constraining'
        );
      }
    }
  }

  if (slice.sliceKey === 'conflicts') {
    const cirs = asArray(dataObj.cirRecords)
      .map((x) => asRecord(x))
      .filter((x): x is Record<string, unknown> => Boolean(x));
    if (cirs.length > 0) {
      handledBySliceExtractor = true;
      for (const c of cirs) {
        if (findings.length >= maxFindings) break;
        pushFinding(
          `cir_${findings.length}`,
          `Conflict (${safeStr(c.familyId, 16)} · ${safeStr(c.relationshipClass, 30)})`,
          `PoleA: ${safeStr(c.poleA, 110)} vs PoleB: ${safeStr(c.poleB, 110)} (unresolved=${String(Boolean(c.unresolved))})`,
          'constraining'
        );
      }
    }
  }

  if (slice.sliceKey === 'modifications') {
    const pml = asArray(dataObj.pmlEntries)
      .map((x) => asRecord(x))
      .filter((x): x is Record<string, unknown> => Boolean(x));
    if (pml.length > 0) {
      handledBySliceExtractor = true;
      for (const m of pml) {
        if (findings.length >= maxFindings) break;
        const app = asRecord(m.appliedModification);
        pushFinding(
          `pml_${findings.length}`,
          `Modification (${safeStr(m.mechanism, 10)}) · ${safeStr(m.targetEntityId, 40)}`,
          `${safeStr(m.originalState, 40)} -> ${safeStr(m.resultingState, 40)}; ${app ? safeStr(app.summary, 140) : ''}`,
          'modifying'
        );
      }
    }
  }

  if (slice.sliceKey === 'deliverability') {
    const bottlenecks = asArray(dataObj.bottlenecks)
      .map((x) => asRecord(x))
      .filter((x): x is Record<string, unknown> => Boolean(x));
    const resp = asArray(dataObj.planetaryResponsibilities)
      .map((x) => asRecord(x))
      .filter((x): x is Record<string, unknown> => Boolean(x));
    const pathways = asArray(dataObj.expressionPathways)
      .map((x) => asRecord(x))
      .filter((x): x is Record<string, unknown> => Boolean(x));
    if (bottlenecks.length > 0 || resp.length > 0 || pathways.length > 0) {
      handledBySliceExtractor = true;
      const preferBottlenecks = spec.toolId === 'getStructuralBottlenecks';
      const primaryList = preferBottlenecks ? bottlenecks : resp;
      for (const item of primaryList) {
        if (findings.length >= maxFindings) break;
        const summary = summarizeRecordBriefly(item);
        if (!summary) continue;
        extractEntityRefsFromRecord({ rec: item, snapshot, spec, out: refMap });
        pushFinding(
          `deliv_${findings.length}`,
          `${spec.toolId} · ${safeStr(item.subject ?? item.targetFunctionRef ?? item.bottleneckId ?? 'pathway', 60)}`,
          summary,
          preferBottlenecks ? 'constraining' : 'modifying'
        );
      }
      for (const ep of pathways) {
        if (findings.length >= maxFindings) break;
        const summary = summarizeRecordBriefly(ep);
        if (!summary) continue;
        pushFinding(
          `ep_${findings.length}`,
          `deliverability · ${safeStr(ep.targetFunctionRef ?? ep.architectureKind ?? ep.id, 60)}`,
          summary,
          'modifying'
        );
      }
    }
  }

  // ── Generic Fallback for Remaining Slices (`ascendant`, `structural`, `dispositors`, `dependability`) ──
  const prioritizedMatches: Array<{ key: string; rec: Record<string, unknown>; matched: boolean }> = [];
  if (!handledBySliceExtractor) {
    const topSummary = summarizeRecordBriefly(dataObj);
    if (topSummary && findings.length < maxFindings) {
      pushFinding(
        'header',
        `${spec.toolId} (${slice.sliceKey} persisted slice summary)`,
        topSummary,
        'neutral'
      );
    }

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
  }

  // Add explicit entityRef if caller queried a specific valid house/subject/domain/division
  if (request.subject && KNOWN_PLANETS.has(request.subject.toLowerCase())) {
    addPlanetEntityRef(request.subject);
  }
  if (typeof request.targetHouse === 'number' && request.targetHouse >= 1 && request.targetHouse <= 12) {
    addHouseEntityRef(request.targetHouse);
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
  const findingItems = findings.map((f) => ({
    key: f.id,
    summary: `${f.observation}: ${f.analyticalClaim}`,
  }));
  const previewItems = findingItems.slice(0, 6);
  const extendedItems = findingItems.slice(0, 18);
  const shapedData: Record<string, unknown> = {
    source: 'persisted_snapshot_slice',
    sliceKey: slice.sliceKey,
    houseFrame: slice.houseFrame,
    cacheTier: slice.cacheTier,
    retrievalDepth: depth,
    itemCount: findings.length,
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
