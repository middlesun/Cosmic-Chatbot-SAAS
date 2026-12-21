/**
 * CosmicCouncil — Pure Web-Standard Canonical Dedup Form A Extractor (Phase 2)
 *
 * Moves the canonical `Dedup Form A` extraction logic (originally verified in
 * `scripts/experiments/buildFullCiDeduplicated.ts`) into a pure Web-Standard module
 * (`0 node:*` imports; Cloudflare Workers safe) producing:
 *   1. `NatalDedupDocument` (`full_natal_intelligence.v1`)
 *   2. `TemporalDedupDocument` (`full_temporal_intelligence.v1`)
 *
 * Memory & Zero-Cloning Discipline:
 *   - Produces Dedup Form A directly from shared `productionLean` computational objects
 *     without `structuredClone` duplication or Pass A comparison copies.
 *   - Runs complete Natal `K10` adjudication (`Lagna` + all 9 grahas + all 9 domains + all CDR configs)
 *     and sequential per-domain `T06–T08` convergence/adjudication (reusing `tempEngine.t06–t08` for
 *     `career` and releasing each domain's transient T06–T08 objects immediately after extraction).
 *   - Strictly preserves all §0 invariants (`canonicalComposite*: null`, `canonicalEventProbability: null`,
 *     Rahu/Ketu `null` Shadbala & BAV, `I01` non-subtraction, `empiricalStatus: 'not_validated'`).
 */

import {
  evaluateT06ConvergenceEngine,
  evaluateT07WindowsAndPursuit,
  evaluateT08TemporalAdjudication,
  K08_DOMAIN_IDS,
  Q02_CLASSICAL_PLANETS,
  Q02_LUNAR_NODES,
  Q03_DIMENSION_IDS,
  Q03_DIMENSION_TO_VECTOR_SYMBOL,
  Q04_DIMENSION_IDS,
  Q04_DIMENSION_TO_VECTOR_SYMBOL,
  Q05_DIMENSION_IDS,
  Q06_DIMENSION_IDS,
  type AnalyticalKernelK01ToK07Bundle,
  type K08CompleteDeliverabilityResult,
  type K08DomainId,
  type K10Proposition,
} from '../analyticalKernel';
import { evaluateK10Adjudication } from '../analyticalKernel/k10RefineEngine';
import { Q05_DIMENSION_KEYS, Q06_DIMENSION_KEYS } from '../analyticalKernel/q05q06Types';
import { extractForwardTransitMilestones } from '../analyticalKernel/transitEphemerisSeries';
import { circularContainsLon } from '../v2Engine/verifier';
import {
  bhavatBhavamHouse,
  getBadhakaHouseFromSign,
  inclusiveHouseOffset,
} from './neutralTerminology';
import type {
  NatalDedupBirthInstant,
  NatalDedupDocument,
  TemporalDedupDocument,
} from './dedupTypes';
import type {
  ChartIntelligenceEngineResult,
  ChartIntelligenceNatalBundle,
} from './pipelineRunner';

const ALL_9_GRAHAS = [...Q02_CLASSICAL_PLANETS, ...Q02_LUNAR_NODES] as const;

type Rec = Record<string, unknown>;

function asRec(v: unknown): Rec | null {
  return v && typeof v === 'object' && !Array.isArray(v) ? (v as Rec) : null;
}

function asArr<T = unknown>(v: unknown): T[] {
  return Array.isArray(v) ? (v as T[]) : [];
}

function roundNum(n: unknown, dp = 4): number | null {
  if (typeof n !== 'number' || !Number.isFinite(n)) return null;
  const f = 10 ** dp;
  return Math.round(n * f) / f;
}

const ALL_9_GRAHAS_SET = new Set<string>(ALL_9_GRAHAS);

const ASTROWAY_GRAHA_ID_TO_NAME: Record<number, string> = {
  0: 'Sun',
  1: 'Moon',
  2: 'Mercury',
  3: 'Venus',
  4: 'Mars',
  5: 'Jupiter',
  6: 'Saturn',
  11: 'Rahu',
  100: 'Ketu',
};

const CANONICAL_SIGN_NAMES = [
  'Aries',
  'Taurus',
  'Gemini',
  'Cancer',
  'Leo',
  'Virgo',
  'Libra',
  'Scorpio',
  'Sagittarius',
  'Capricorn',
  'Aquarius',
  'Pisces',
] as const;

const BPHS_MIN_RUPAS_BY_PLANET: Record<string, number> = {
  Sun: 6.5,
  Moon: 6.0,
  Mars: 5.0,
  Mercury: 7.0,
  Jupiter: 6.5,
  Venus: 5.5,
  Saturn: 5.0,
};

function normalizeLordName(...candidates: unknown[]): string | null {
  for (const c of candidates) {
    if (typeof c === 'string') {
      const trimmed = stripPrefix(c).trim();
      if (trimmed && ALL_9_GRAHAS_SET.has(trimmed)) return trimmed;
    } else if (typeof c === 'number' && Number.isFinite(c)) {
      const mapped = ASTROWAY_GRAHA_ID_TO_NAME[c];
      if (mapped) return mapped;
    }
  }
  return null;
}

function normalizeSignName(val: unknown, fallback?: unknown): string | null {
  for (const c of [fallback, val]) {
    if (typeof c === 'string' && c.trim() && !/^\d+$/.test(c.trim())) return c.trim();
    if (typeof c === 'number' && Number.isInteger(c) && c >= 0 && c < 12) {
      return CANONICAL_SIGN_NAMES[c];
    }
  }
  return null;
}

function normalizeSignIndex(idxCandidate: unknown, signNameCandidate: unknown): number | null {
  if (typeof idxCandidate === 'number' && Number.isInteger(idxCandidate) && idxCandidate >= 0 && idxCandidate < 12) {
    return idxCandidate;
  }
  if (typeof signNameCandidate === 'string') {
    const idx = CANONICAL_SIGN_NAMES.indexOf(signNameCandidate.trim() as (typeof CANONICAL_SIGN_NAMES)[number]);
    if (idx >= 0) return idx;
  }
  return null;
}

function stripPrefix(id: unknown): string {
  if (typeof id !== 'string') return '';
  return id.replace(/^(planet:|house:vedic_lahiri:|house:|ascendant:|configuration:|config:|domain:)/, '');
}

/**
 * Shared interning catalog for repeated long strings (caveats, limitations, rules/notices,
 * findings, observation phrases, and static method definitions).
 */
class RefCatalog {
  private readonly items: string[] = [];
  private readonly indexByVal = new Map<string, string>();
  constructor(private readonly prefix: string) {}

  intern(raw: unknown): string | null {
    if (typeof raw !== 'string') return null;
    const s = raw.trim();
    if (!s) return null;
    const hit = this.indexByVal.get(s);
    if (hit) return hit;
    const id = `${this.prefix}${this.items.length + 1}`;
    this.items.push(s);
    this.indexByVal.set(s, id);
    return id;
  }

  internMany(list: unknown): string[] {
    const out: string[] = [];
    const seen = new Set<string>();
    for (const item of asArr(list)) {
      const ref = this.intern(item);
      if (ref && !seen.has(ref)) {
        seen.add(ref);
        out.push(ref);
      }
    }
    return out;
  }

  toObject(): Record<string, string> {
    const obj: Record<string, string> = {};
    for (let i = 0; i < this.items.length; i++) {
      obj[`${this.prefix}${i + 1}`] = this.items[i];
    }
    return obj;
  }
}

function diffObjects(base: unknown, target: unknown): unknown {
  if (JSON.stringify(base) === JSON.stringify(target)) return undefined;
  if (
    base === null ||
    target === null ||
    typeof base !== 'object' ||
    typeof target !== 'object' ||
    Array.isArray(base) ||
    Array.isArray(target)
  ) {
    return target;
  }
  const b = base as Rec;
  const t = target as Rec;
  const out: Rec = {};
  for (const [k, tv] of Object.entries(t)) {
    const d = diffObjects(b[k], tv);
    if (d !== undefined) out[k] = d;
  }
  return Object.keys(out).length > 0 ? out : undefined;
}

function normalizeEntityField(val: unknown): unknown {
  const r = asRec(val);
  if (
    r &&
    typeof r.id === 'string' &&
    typeof r.type === 'string' &&
    typeof r.name === 'string' &&
    Object.keys(r).length <= 3
  ) {
    return stripPrefix(r.id) || r.name;
  }
  return undefined;
}

/**
 * Removes engine bookkeeping keys recursively without discarding astrological semantics.
 */
function stripBookkeepingObject(val: unknown, textCat?: RefCatalog): unknown {
  if (val === null || val === undefined) return undefined;
  if (Array.isArray(val)) {
    const mapped = val
      .map((x) => stripBookkeepingObject(x, textCat))
      .filter((x) => x !== undefined);
    return mapped.length > 0 ? mapped : undefined;
  }
  if (typeof val !== 'object') {
    if (typeof val === 'number') return roundNum(val, 4);
    return val;
  }

  const r = val as Rec;
  const out: Rec = {};
  for (const [k, v] of Object.entries(r)) {
    if (
      k === 'evidenceId' ||
      k === 'candidateEvidenceIds' ||
      k === 'appliedToEvidenceIds' ||
      k === 'evidenceIds' ||
      k === 'sourceEvidenceIds' ||
      k === 'evidenceRefs' ||
      k === 'supportingEvidenceIds' ||
      k === 'constrainingEvidenceIds' ||
      k === 'contradictoryEvidenceIds' ||
      k === 'originatingEvidenceIds' ||
      k === 'originalEvidenceIds' ||
      k === 'qualifyingEvidenceIds' ||
      k === 'ruleRefs' ||
      k === 'ruleRef' ||
      k === 'ruleVersion' ||
      k === 'r05RulesExecuted' ||
      k === 'r06RulesReferenced' ||
      k === 'r01RulesReferenced' ||
      k === 'r03RulesReferenced' ||
      k === 'envelope' ||
      k === 'schemaVersion' ||
      k === 'engineVersion' ||
      k === 'pipelineVersion' ||
      k === 'registryVersion' ||
      k === 'sourceInputFingerprint' ||
      k === 'chartVersion' ||
      k === 'chartId' ||
      k === 'chartIdHash' ||
      k === 'baselineClonesImmutable' ||
      k === 'upstreamImmutabilityVerified' ||
      k === 'upstreamPreHash' ||
      k === 'upstreamPostHash' ||
      k === 'projectionIndex' ||
      k === 'backendProjections' ||
      k === 'registriesSnapshot' ||
      k === 'registrySnapshot' ||
      k === 'empiricalStatus' ||
      k === 'compositeAuthorized' ||
      k === 'canonicalCompositePhi' ||
      k === 'canonicalCompositeNci' ||
      k === 'canonicalCompositeAhi' ||
      k === 'canonicalCompositePai' ||
      k === 'canonicalCompositeYsi' ||
      k === 'canonicalCompositeDsi' ||
      k === 'canonicalCompositeHouse' ||
      k === 'canonicalUniversalDeliverabilityScore' ||
      k === 'canonicalUniversalActivationScore' ||
      k === 'canonicalUniversalDomainScore' ||
      k === 'canonicalEventProbability' ||
      k === 'probabilityAuthorized' ||
      k === 'scalarNetScoreAuthorized' ||
      k === 'pdaProductCollapseAuthorized' ||
      k === 'independentFromTemporalDasha' ||
      k === 'generatedAtUtc' ||
      k === 'computedAtUtc' ||
      k.endsWith('EvidenceIds') ||
      k.endsWith('EvidenceId')
    ) {
      continue;
    }
    if (k === 'entityRef' && typeof r.entityId === 'string') {
      continue;
    }
    if ((k === 'targetEntity' || k === 'sourceEntity') && asRec(v)) {
      const compactEnt = normalizeEntityField(v);
      if (compactEnt !== undefined) {
        out[k === 'targetEntity' ? 'target' : 'source'] = compactEnt;
        continue;
      }
    }
    if (
      (k === 'limitations' ||
        k === 'disclaimers' ||
        k === 'epistemicNotices' ||
        k === 'caveats') &&
      textCat
    ) {
      const refs = textCat.internMany(v);
      if (refs.length > 0) out[`${k}Refs`] = refs;
      continue;
    }
    const cleaned = stripBookkeepingObject(v, textCat);
    if (cleaned !== undefined) {
      out[k] = cleaned;
    }
  }
  return Object.keys(out).length > 0 ? out : undefined;
}

/**
 * Lossless two-pass interner for repeated prose strings (>= 26 chars containing whitespace,
 * occurring >= 2 times). Unique strings stay inline; machine IDs/enums/dates are never touched.
 */
function internRepeatedProse(
  root: Rec,
  prefix = 'S',
  minLen = 26
): Record<string, string> {
  const counts = new Map<string, number>();
  const skipTopKeys = new Set(['sharedCatalogs']);

  const countWalk = (node: unknown, topKey?: string) => {
    if (topKey && skipTopKeys.has(topKey)) return;
    if (typeof node === 'string') {
      if (node.length >= minLen && /\s/.test(node)) {
        counts.set(node, (counts.get(node) ?? 0) + 1);
      }
      return;
    }
    if (Array.isArray(node)) {
      for (const item of node) countWalk(item);
      return;
    }
    if (node && typeof node === 'object') {
      for (const [k, v] of Object.entries(node as Rec)) {
        countWalk(v, topKey === undefined ? k : '');
      }
    }
  };
  countWalk(root);

  const cat = new RefCatalog(prefix);
  const repeated = Array.from(counts.entries())
    .filter(([str, cnt]) => cnt >= 2 && str.length * (cnt - 1) > 16)
    .sort((a, b) => b[1] * b[0].length - a[1] * a[0].length);
  for (const [str] of repeated) {
    cat.intern(str);
  }
  const mapLookup = new Map<string, string>();
  for (const [id, str] of Object.entries(cat.toObject())) {
    mapLookup.set(str, id);
  }

  const replaceWalk = (node: unknown, topKey?: string): unknown => {
    if (topKey && skipTopKeys.has(topKey)) return node;
    if (typeof node === 'string') {
      return mapLookup.get(node) ?? node;
    }
    if (Array.isArray(node)) {
      for (let i = 0; i < node.length; i++) {
        node[i] = replaceWalk(node[i]);
      }
      return node;
    }
    if (node && typeof node === 'object') {
      const r = node as Rec;
      for (const k of Object.keys(r)) {
        r[k] = replaceWalk(r[k], topKey === undefined ? k : '');
      }
      return r;
    }
    return node;
  };

  for (const k of Object.keys(root)) {
    if (!skipTopKeys.has(k)) {
      root[k] = replaceWalk(root[k], k);
    }
  }
  return cat.toObject();
}

/**
 * Builds complete natal K10 propositions (Lagna anchor + all 9 planets + all 9 domains + all CDR configs).
 */
export function buildFullCharterK10Propositions(
  k01ToK07: AnalyticalKernelK01ToK07Bundle,
  k08: K08CompleteDeliverabilityResult
): K10Proposition[] {
  const props: K10Proposition[] = [];

  const lagnaSign = k01ToK07.k02State.ascendantConditionProfile.vedicD1.sign ?? 'Unknown';
  props.push({
    propositionId: 'prop_lagna_foundation',
    title: `Ascendant (${lagnaSign}) & Lagnesha foundational promise`,
    statement: `The natal Ascendant (${lagnaSign}) and Lagna Lord anchor structural chart deliverability.`,
    propositionKind: 'planetary_function_delivery',
    domain: 'general',
    targetSubjects: ['Ascendant'],
    targetHouses: [1],
    targetFunctionRefs: ['H1:foundation_vitality_self'],
    targetConfigurationIds: [],
    methodologyScope: ['vedic_parashari', 'cross_tradition'],
    initialProposedVerdict: 'established',
    temporalExtensionSlot: null,
  });

  for (const graha of ALL_9_GRAHAS) {
    const resps = k08.responsibilityProfilesByPlanet[graha] ?? [];
    const governed = Array.from(
      new Set(
        resps
          .map((r) => r.governedHouseNumber)
          .filter((n): n is number => typeof n === 'number')
      )
    );
    const fnRefs = Array.from(new Set(resps.map((r) => r.targetFunctionRef)));
    const allConstrained =
      resps.length > 0 && resps.every((r) => r.deliverabilityStatus === 'constrained');
    props.push({
      propositionId: `prop_planet:${graha}`,
      title: `${graha} natal functional delivery`,
      statement: `${graha} delivers its governed houses and karakatwa functions under natal K03/K05/K08 conditions.`,
      propositionKind: 'planetary_function_delivery',
      domain: 'general',
      targetSubjects: [graha],
      targetHouses: governed,
      targetFunctionRefs: fnRefs,
      targetConfigurationIds: [],
      methodologyScope: ['vedic_parashari'],
      initialProposedVerdict: allConstrained ? 'conditional' : 'established',
      temporalExtensionSlot: null,
    });
  }

  for (const dom of K08_DOMAIN_IDS) {
    const profile = k08.domainDeliverability[dom];
    props.push({
      propositionId: `prop_domain:${dom}`,
      title: `${dom} natal functional deliverability`,
      statement: `Natal chart pathways sustainably support ${dom} domain expression.`,
      propositionKind: 'domain_deliverability',
      domain: dom,
      targetSubjects: [],
      targetHouses: [],
      targetFunctionRefs: profile.subfunctions.map((s) => s.subfunctionId),
      targetConfigurationIds: [],
      methodologyScope: ['vedic_parashari', 'kp', 'cross_tradition'],
      initialProposedVerdict:
        profile.functionalDeliverabilitySummary === 'supported'
          ? 'established'
          : 'conditional',
      temporalExtensionSlot: null,
    });
  }

  const sortedCdrs = [...k08.configurationDeliverabilityRecords].sort((a, b) =>
    a.configurationEntityId.localeCompare(b.configurationEntityId)
  );
  for (const cdr of sortedCdrs) {
    const subjects = cdr.roleSpecificIntegrity
      .map((r) => r.participantSubject)
      .filter((s): s is (typeof ALL_9_GRAHAS)[number] | 'Ascendant' =>
        [...ALL_9_GRAHAS, 'Ascendant'].includes(s)
      );
    props.push({
      propositionId: `prop_config:${cdr.configurationEntityId}`,
      title: `${cdr.name} (${cdr.configurationKind})`,
      statement: `Configuration "${cdr.name}" structurally delivers its natal function.`,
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

  return props;
}

function buildCompletePlanetStrength(
  planet: string,
  lb: NonNullable<ChartIntelligenceNatalBundle['compiledChart']>['layerBMaster'],
  q02Compact: Rec | null,
  vedicP: Rec | null
) {
  if (planet === 'Rahu' || planet === 'Ketu') {
    return {
      shadbala: null,
      ashtakavargaBav: null,
      vimshopaka: null,
      nodalInvariant: 'strictly_null_for_lunar_nodes',
    };
  }

  const cs = lb.canonicalStrength;
  const csFocused = asRec(cs?.focused_consumption?.planetStrengths?.[planet]);
  const csRecs = cs?.normalized_canonical?.recordsById ?? {};
  const sbRecon =
    lb.shadbalaReconciliation?.data?.perPlanet?.find((r) => String(r.planet) === planet) ??
    null;
  const sbSrc = asRec(sbRecon?.provider ?? sbRecon?.legacyLocal);
  const subNorm = asRec(
    asRec(
      (lb.providerExtendedDatasets as Rec | undefined)?.shadbalaSubcomponentsNormalized
    )?.byPlanet
  )?.[planet] as Rec | undefined;

  const subcomponents: Record<string, number | null> = {};
  for (const [recId, rec] of Object.entries(csRecs)) {
    if (!recId.includes(`:${planet}:`)) continue;
    const recObj = rec as unknown as Rec;
    const rawVal = asRec(recObj.rawResult);
    if (
      recId.startsWith('shadbala_sthana:') ||
      recId.startsWith('shadbala_dig:') ||
      recId.startsWith('shadbala_kala:') ||
      recId.startsWith('shadbala_cheshta:') ||
      recId.startsWith('shadbala_naisargika:') ||
      recId.startsWith('shadbala_drik:')
    ) {
      const parts = recId.split(':');
      const key = `${parts[0].replace('shadbala_', '')}.${parts[1]}`;
      const val =
        typeof rawVal?.virupas === 'number'
          ? rawVal.virupas
          : typeof rawVal?.value === 'number'
            ? rawVal.value
            : typeof recObj.value === 'number'
              ? (recObj.value as number)
              : null;
      if (val !== null) subcomponents[key] = roundNum(val, 2);
    }
  }

  const sb = asRec(q02Compact?.shadbalaBphsVsModern) ?? {};
  const ishtaGeometricRec = Object.entries(csRecs).find(([id]) =>
    id.startsWith(`ishta_kashta:phala:${planet}:`)
  )?.[1] as unknown as Rec | undefined;
  const ishtaAdditive = asRec(csFocused?.ishtaKashtaAdditiveVsGeometric);

  const vimMod = asRec(asRec(lb.localModules?.vimshopakaBala?.data?.byPlanet)?.[planet]);
  const schemes: Record<string, unknown> = {};
  for (const schKey of ['shadvarga', 'saptavarga', 'dashavarga', 'shodashvarga']) {
    const s = asRec(vimMod?.[schKey] ?? asRec(vimMod?.schemes)?.[schKey]);
    if (s) {
      schemes[schKey] = {
        scoreOutOf20: roundNum(s.scoreOutOf20 ?? s.score, 3),
        ratio: roundNum(
          s.ratio ?? (typeof s.score === 'number' ? s.score / 20 : null),
          4
        ),
        tier: s.strengthTier ?? s.tier ?? null,
      };
    }
  }

  const bavVim = asRec(q02Compact?.bavAndVimshopaka);
  const vimRatio = bavVim?.vimshopakaRatio;

  const totalRupasVal = roundNum(sb.totalRupas ?? csFocused?.shadbalaTotalRupas ?? sbSrc?.totalRupas, 3);
  const totalVirupasVal = roundNum(csFocused?.shadbalaTotalVirupas ?? sbSrc?.totalVirupas, 2);
  const bphsMinVal = roundNum(
    sb.bphsMinRupas ?? csFocused?.shadbalaBphsMinimumRupas ?? BPHS_MIN_RUPAS_BY_PLANET[planet],
    2
  );
  const sixFoldVirupas = {
    sthana: roundNum(sbSrc?.sthanaBala ?? csFocused?.sthanaBalaVirupas, 2),
    dig: roundNum(sbSrc?.digBala ?? csFocused?.digBalaVirupas, 2),
    kala: roundNum(sbSrc?.kalaBala ?? csFocused?.kalaBalaVirupas, 2),
    cheshta: roundNum(
      sbSrc?.cheshtaBala ?? sbSrc?.chestaBala ?? csFocused?.cheshtaBalaVirupas,
      2
    ),
    naisargika: roundNum(sbSrc?.naisargikaBala ?? csFocused?.naisargikaBalaVirupas, 2),
    drik: roundNum(sbSrc?.drikBala ?? csFocused?.drikBalaVirupas, 2),
  };
  const sixVals = [
    sixFoldVirupas.sthana,
    sixFoldVirupas.dig,
    sixFoldVirupas.kala,
    sixFoldVirupas.cheshta,
    sixFoldVirupas.naisargika,
    sixFoldVirupas.drik,
  ];
  const allSixPresent = sixVals.every((v): v is number => typeof v === 'number' && Number.isFinite(v));
  const componentSumVirupas = allSixPresent
    ? roundNum(sixVals.reduce((acc, v) => acc + v, 0), 2)
    : null;
  const componentSumRupas = componentSumVirupas !== null ? roundNum(componentSumVirupas / 60, 3) : null;
  const componentSumBphsRatio =
    componentSumRupas !== null && bphsMinVal !== null && bphsMinVal > 0
      ? roundNum(componentSumRupas / bphsMinVal, 4)
      : null;
  const effectiveProviderVirupas =
    totalVirupasVal !== null ? totalVirupasVal : totalRupasVal !== null ? totalRupasVal * 60 : null;
  const providerVsComponentDiffVirupas =
    componentSumVirupas !== null && effectiveProviderVirupas !== null
      ? roundNum(componentSumVirupas - effectiveProviderVirupas, 2)
      : null;
  const discrepancyDetected =
    providerVsComponentDiffVirupas !== null && Math.abs(providerVsComponentDiffVirupas) > 1.0;
  const providerPassBphs =
    totalRupasVal !== null && bphsMinVal !== null ? totalRupasVal >= bphsMinVal : null;
  const componentSumPassBphs =
    componentSumRupas !== null && bphsMinVal !== null ? componentSumRupas >= bphsMinVal : null;
  const passLowFlip =
    providerPassBphs !== null && componentSumPassBphs !== null
      ? providerPassBphs !== componentSumPassBphs
      : false;
  const provenanceNote =
    discrepancyDetected && effectiveProviderVirupas !== null && componentSumVirupas !== null
      ? `Provider-reported total (${roundNum(effectiveProviderVirupas, 2)}V / ${totalRupasVal}R, BPHS ${providerPassBphs ? 'PASS' : 'LOW'}) differs from 6-component sum (${componentSumVirupas}V / ${componentSumRupas}R, BPHS ${componentSumPassBphs ? 'PASS' : 'LOW'}) by ${providerVsComponentDiffVirupas! >= 0 ? '+' : ''}${providerVsComponentDiffVirupas}V${passLowFlip ? ' — PASS/LOW FLIP' : ''}. Both values retained with provenance.`
      : null;

  const measurementStatus =
    effectiveProviderVirupas === null && componentSumVirupas === null
      ? 'unavailable'
      : passLowFlip
        ? 'disputed_pass_low_flip'
        : discrepancyDetected
          ? 'discrepancy_detected'
          : effectiveProviderVirupas !== null && componentSumVirupas !== null
            ? 'consistent'
            : 'single_basis_only';
  const basisNote =
    passLowFlip && effectiveProviderVirupas !== null && componentSumVirupas !== null
      ? `DISPUTED/INDETERMINATE: provider_total (${roundNum(effectiveProviderVirupas, 2)}V / ${totalRupasVal}R, BPHS ${providerPassBphs ? 'PASS' : 'LOW'}) vs sum6_components (${componentSumVirupas}V / ${componentSumRupas}R, BPHS ${componentSumPassBphs ? 'PASS' : 'LOW'}) — PASS/LOW flip.`
      : discrepancyDetected && effectiveProviderVirupas !== null && componentSumVirupas !== null
        ? `Provider total (${roundNum(effectiveProviderVirupas, 2)}V) differs from sum6_components (${componentSumVirupas}V) by ${providerVsComponentDiffVirupas! >= 0 ? '+' : ''}${providerVsComponentDiffVirupas}V (no PASS/LOW flip).`
        : null;

  // Deterministic numeric argmax across the 4 Vimshopaka schemes (never confuse selection policy with argmax)
  let computedHighestScheme: string | null = null;
  let computedHighestScore: number | null = null;
  let computedHighestTies: string[] = [];
  for (const schKey of ['shadvarga', 'saptavarga', 'dashavarga', 'shodashavarga']) {
    const sObj = asRec(schemes[schKey]);
    const val = typeof sObj?.scoreOutOf20 === 'number' ? sObj.scoreOutOf20 : null;
    if (val === null) continue;
    if (computedHighestScore === null || val > computedHighestScore + 1e-6) {
      computedHighestScore = val;
      computedHighestScheme = schKey;
      computedHighestTies = [schKey];
    } else if (Math.abs(val - computedHighestScore) <= 1e-6) {
      computedHighestTies.push(schKey);
    }
  }
  const selectedVimScheme =
    (bavVim?.selectedVimshopakaScheme as string | null | undefined) ?? null;
  const highestVimScheme =
    computedHighestScheme ?? (bavVim?.highestVimshopakaScheme as string | null | undefined) ?? null;

  return {
    shadbala: {
      source: sbRecon?.provider ? 'provider' : 'canonical_local',
      status:
        csFocused?.shadbalaStatus ?? (sb.totalRupas != null ? 'AVAILABLE' : 'UNAVAILABLE'),
      totalRupas: totalRupasVal,
      totalVirupas: totalVirupasVal,
      bphsMinRupas: bphsMinVal,
      bphsUncappedRatio: roundNum(sb.bphsUncappedRatio ?? csFocused?.shadbalaBphsRatio, 4),
      modernMinRupas: roundNum(sb.modernMinRupas, 2),
      modernUncappedRatio: roundNum(sb.modernUncappedRatio, 4),
      sixFoldVirupas,
      componentSumVirupas,
      componentSumRupas,
      componentSumBphsRatio,
      providerVsComponentDiffVirupas,
      discrepancyDetected,
      passLowFlip,
      measurementStatus,
      basisNote,
      provenanceNote,
      canonicalSubcomponentsVirupas:
        Object.keys(subcomponents).length > 0 ? subcomponents : null,
      providerSubcomponentsNormalized: subNorm ?? null,
      ishtaKashta: {
        ishtaPhala: roundNum(
          csFocused?.ishtaPhala ??
            asRec(ishtaGeometricRec?.rawResult)?.ishtaPhala ??
            vedicP?.ishtaPhala,
          2
        ),
        kashtaPhala: roundNum(
          csFocused?.kashtaPhala ??
            asRec(ishtaGeometricRec?.rawResult)?.kashtaPhala ??
            vedicP?.kashtaPhala,
          2
        ),
        geometricVsAdditiveNote: ishtaAdditive ?? null,
      },
    },
    ashtakavargaBav: {
      natalSignBindus: bavVim?.bavNatalSignBindus ?? null,
      note: 'Full 7x12 BAV grid stored once in chartFoundation.ashtakavarga',
    },
    vimshopaka: {
      primaryShodashvargaScore: roundNum(
        vimMod?.shodashvargaScore ?? (typeof vimRatio === 'number' ? vimRatio * 20 : null),
        3
      ),
      primaryRatio: roundNum(vimRatio, 4),
      selectedScheme: selectedVimScheme,
      highestScheme: highestVimScheme,
      highestScoreOutOf20:
        computedHighestScore ??
        roundNum(bavVim?.highestVimshopakaScoreOutOf20, 3) ??
        null,
      highestSchemeTiedSchemes:
        computedHighestTies.length > 0
          ? computedHighestTies
          : asArr<string>(bavVim?.highestVimshopakaTiedSchemes),
      fourSchemes: Object.keys(schemes).length > 0 ? schemes : vimMod,
    },
  };
}

function buildVimshottariTimeline(vedicData: Rec | null, ped: Rec | null) {
  const vim = asRec(vedicData?.vimshottariDasha);
  if (!vim) return null;
  const mahadashas = asArr<Rec>(vim.mahadashas).map((md) => {
    const antars = asArr<Rec>(md.antardashas ?? md.subPeriods ?? md.periods).map(
      (ad) => [
        ad.lord ?? ad.planet ?? null,
        ad.startDate ?? ad.start ?? ad.startIso ?? null,
        ad.endDate ?? ad.end ?? ad.endIso ?? null,
      ]
    );
    return {
      lord: md.lord ?? md.planet ?? null,
      start: md.startDate ?? md.start ?? md.startIso ?? null,
      end: md.endDate ?? md.end ?? md.endIso ?? null,
      antardashaSchema: '[lord, start, end]',
      antardashas: antars,
    };
  });
  return {
    system: vim.system ?? 'vimshottari',
    ayanamsa: vim.ayanamsa ?? null,
    birthNakshatra: vim.nakshatra ?? null,
    birthBalance: vim.birth_balance ?? vim.initial ?? null,
    mahadashasCount: mahadashas.length,
    mahadashas,
    advancedDashas: ped?.advancedDashas ? stripBookkeepingObject(ped.advancedDashas) : null,
  };
}

/**
 * Builds canonical `Dedup Form A` Natal JSON (`NatalDedupDocument`) directly from shared
 * `ChartIntelligenceNatalBundle` structures (works cleanly under both `productionLean: true`
 * and `laboratoryActive: true`, zero `node:*` imports, zero `structuredClone`).
 */
export function buildNatalDedupDocument(
  natalBundle: ChartIntelligenceNatalBundle
): NatalDedupDocument {
  const compiled = natalBundle.compiledChart;
  const k01ToK07 = natalBundle.k01ToK07;
  const q02 = natalBundle.q02;
  const q03 = natalBundle.q03;
  const q04 = natalBundle.q04;
  const q05q06 = natalBundle.q05q06;
  const q07q08 = natalBundle.q07q08;
  const k08 = natalBundle.k08;

  if (!compiled || !k01ToK07 || !q02 || !q03 || !q04 || !q05q06 || !q07q08 || !k08) {
    throw new Error(
      `buildNatalDedupDocument: incomplete ChartIntelligenceNatalBundle for profile "${natalBundle.profileId}" (bridgeStatus=${natalBundle.bridge?.bridgeReport?.bridgeStatus ?? 'unknown'})`
    );
  }

  // Run full charter K10 adjudication and immediately release raw k10Full after extracting
  const fullK10Props = buildFullCharterK10Propositions(k01ToK07, k08);
  const k10Full = evaluateK10Adjudication({
    k01ToK07,
    q07q08,
    k08Deliverability: k08,
    propositions: fullK10Props,
    maxFollowUpGapsPerProposition: 4,
  });

  const lb = compiled.layerBMaster;
  const vedicData = asRec(lb.frames.vedicLahiri.data);
  const bhavaData = asRec(lb.frames.bhavaChalit.data);
  const kpData = asRec(lb.frames.kpPlacidus.data);
  const westernData = asRec(lb.frames.westernTropical.data);
  const ped = asRec(lb.providerExtendedDatasets);
  const localMod = asRec(lb.localModules);

  const limCat = new RefCatalog('L');
  const noteCat = new RefCatalog('N');

  const vedicPlanets = asArr<Rec>(vedicData?.planets);
  const bhavaPlanets = asArr<Rec>(bhavaData?.planets);
  const kpPlanets = asArr<Rec>(kpData?.planets);
  const westernPlanets = asArr<Rec>(westernData?.planets);
  const csPlanetsFocused = asRec(lb.canonicalStrength?.focused_consumption?.planetStrengths);
  const csHousesFocused = asRec(lb.canonicalStrength?.focused_consumption?.houseStrengths);
  const localCondByPlanet = asRec(
    asRec((localMod?.localVedicConditions as Rec | undefined)?.data)?.byPlanet
  );
  const advAvasthaByPlanet = asRec(
    asRec((localMod?.advancedAvasthas as Rec | undefined)?.data)?.byPlanet
  );
  const dispProfilesD1 =
    k01ToK07.k04Relational.dispositorAnalysis?.primaryD1Frame?.subjectProfiles ?? {};
  const dispProfilesD9 =
    k01ToK07.k04Relational.dispositorAnalysis?.frames?.['vedic_lahiri:D9']?.subjectProfiles ?? {};
  const d1ShadbalaCheck = q02.normalizedCanonical;

  const instant = natalBundle.bridge.instant;
  const birthInstant: NatalDedupBirthInstant = {
    birthDate: instant.input.birthDate,
    birthTime: instant.input.birthTime,
    birthTimePrecision: instant.input.birthTimePrecision,
    birthTimeUncertaintyMinutes: instant.input.birthTimeUncertaintyMinutes ?? null,
    city: instant.input.city,
    state: instant.input.state ?? null,
    country: instant.input.country,
    latitude: instant.input.latitude,
    longitude: instant.input.longitude,
    ianaTimezone: instant.timezone.ianaTimezone,
    historicalUtcOffsetHours: instant.timezone.historicalUtcOffsetHours,
    isDst: instant.timezone.isDst,
    utcIso: instant.utc.iso,
    julianDayUt: roundNum(
      (instant as unknown as Rec).julianDayUt ?? instant.utc?.julianDayUt,
      6
    ),
  };

  const epistemicAndConventions: NatalDedupDocument['epistemicAndConventions'] = {
    schemaVersion: 'full_natal_intelligence.v1',
    profileId: natalBundle.profileId,
    natalCacheIdentityHash: natalBundle.natalCacheIdentityHash,
    engineBundleVersion: natalBundle.engineBundleVersion,
    birthInstant,
    conventions: {
      ...(lb.calculationConventions as unknown as Rec),
      bridgeStatus: natalBundle.bridge.bridgeReport.bridgeStatus,
      canonicalStrengthStatus: natalBundle.bridge.bridgeReport.canonicalStrengthStatus,
      houseFrameSupport: natalBundle.bridge.bridgeReport.houseFrameSupport,
      caveatRefs: limCat.internMany(natalBundle.bridge.bridgeReport.caveats),
    },
    epistemicLocksOnce: {
      canonicalEventProbability: null,
      probabilityAuthorized: false,
      compositeAuthorized: false,
      canonicalCompositePhi: null,
      canonicalCompositeNci: null,
      canonicalCompositeAhi: null,
      canonicalCompositePai: null,
      canonicalCompositeYsi: null,
      canonicalCompositeDsi: null,
      canonicalCompositeHouse: null,
      canonicalUniversalDeliverabilityScore: null,
      empiricalStatus: 'not_validated',
      independentFromTemporalDasha: true,
      rahuKetuShadbalaAndBavInvariant: 'strictly_null_never_zero',
    },
    datasetManifestSummary: {
      minimumReady: compiled.manifest?.minimumChartReadiness?.ready ?? null,
      comprehensiveReady: compiled.manifest?.comprehensiveFoundationalCompleteness?.ready ?? null,
      completenessRatio: roundNum(
        compiled.manifest?.comprehensiveFoundationalCompleteness?.completenessRatio,
        4
      ),
      missingOrUnresolvedKeys:
        compiled.manifest?.comprehensiveFoundationalCompleteness?.missingOrUnresolvedKeys ?? [],
      unavailableKeys:
        compiled.manifest?.comprehensiveFoundationalCompleteness?.unavailableKeys ??
        (compiled.manifest?.entries ?? [])
          .filter((e) => e.tier === 'comprehensive_foundational_completeness' && e.canonicalStatus === 'unavailable')
          .map((e) => e.key),
      provisionalKeys:
        compiled.manifest?.comprehensiveFoundationalCompleteness?.provisionalKeys ??
        (compiled.manifest?.entries ?? [])
          .filter((e) => e.tier === 'comprehensive_foundational_completeness' && e.canonicalStatus === 'provisional')
          .map((e) => e.key),
      incompatibleKeys:
        compiled.manifest?.comprehensiveFoundationalCompleteness?.incompatibleKeys ??
        (compiled.manifest?.entries ?? [])
          .filter((e) => e.tier === 'comprehensive_foundational_completeness' && e.canonicalStatus === 'incompatible')
          .map((e) => e.key),
      countsByStatus: compiled.manifest?.countsByStatus ?? null,
      providerRemainingClassicalGaps: lb.remainingClassicalGaps ?? [],
    },
    q08DependabilityOverview: {
      birthDataIntegrityProfile: stripBookkeepingObject(
        q07q08.q08DependabilityAndScenarios.birthDataIntegrityProfile,
        limCat
      ),
      dependabilitySummary: q07q08.normalizedCanonical.dependabilityAndLineageSummary,
      lineageTrustStats: {
        carryForwardRequirementId:
          q07q08.q08DependabilityAndScenarios.evidenceLineageDependability
            ?.carryForwardRequirementId ?? 'Q02-R05',
        provisionalRootsCount:
          q07q08.q08DependabilityAndScenarios.evidenceLineageDependability?.provisionalRootEvidenceIds
            ?.length ?? 0,
        downgradedFindingsCount:
          q07q08.q08DependabilityAndScenarios.evidenceLineageDependability
            ?.downgradedDependentFindingIds?.length ?? 0,
        unaffectedIndependentCount:
          q07q08.q08DependabilityAndScenarios.evidenceLineageDependability
            ?.unaffectedIndependentFindingIds?.length ?? 0,
        independentD1LongitudesUsable: true,
        globalTaintBlocked: true,
      },
      methodologicalVsComputational: stripBookkeepingObject(
        q07q08.q08DependabilityAndScenarios.methodologicalVsComputational,
        limCat
      ),
      dualViewsPolicyComparison: (() => {
        const dv = q07q08.q08DependabilityAndScenarios.dualViews;
        if (!dv) return null;
        const compactProp = (p: Rec) => ({
          id: p.propositionId,
          title: p.title,
          dom: p.domain,
          fam: p.indexFamily,
          subj: stripPrefix(p.subjectEntityId),
          stmt: p.statement,
          bucket: p.bucket,
          cls: p.dependabilityClass,
          cov: p.coverageLevel,
          dims: Object.fromEntries(
            Object.entries(asRec(p.sevenDimDependability) ?? {}).map(([dk, dvItem]) => {
              const dr = asRec(dvItem);
              return [
                dk,
                {
                  status: dr?.status ?? null,
                  ...(dr?.score != null ? { score: dr.score } : {}),
                  reason: dr?.reason ?? null,
                },
              ];
            })
          ),
        });
        const compProps = asArr<Rec>(dv.comprehensiveView?.propositions).map(compactProp);
        const compById = Object.fromEntries(compProps.map((p) => [p.id, p]));
        const robProps = asArr<Rec>(dv.robustView?.propositions).map(compactProp);
        const robDiffs: Record<string, unknown> = {};
        for (const rp of robProps) {
          const d = diffObjects(compById[rp.id as string], rp);
          if (d !== undefined) robDiffs[rp.id as string] = d;
        }
        return {
          autoOverrideBlocked: dv.autoOverrideBlocked,
          divergences: stripBookkeepingObject(dv.divergences, limCat),
          comprehensiveView: {
            inclusionPolicy: dv.comprehensiveView?.inclusionPolicy ?? null,
            commonMethodology: dv.comprehensiveView?.propositions?.[0]?.methodology ?? null,
            propositionsCount: compProps.length,
            propositions: compProps,
          },
          robustView: {
            inclusionPolicy: dv.robustView?.inclusionPolicy ?? null,
            withheldFromPrimaryClaimIds: dv.robustView?.withheldFromPrimaryClaimIds ?? [],
            propositionIds: robProps.map((p) => p.id),
            diffsVsComprehensive: Object.keys(robDiffs).length > 0 ? robDiffs : null,
          },
        };
      })(),
    },
  };

  // Chart Foundation
  const ascVedic = asRec(vedicData?.ascendant);
  const ascBhava = asRec(bhavaData?.ascendant);
  const ascKp = asRec(kpData?.ascendant);
  const ascWest = asRec(
    asRec(westernData?.anglesDetails)?.Ascendant ?? asRec(westernData?.angles)?.Ascendant
  );

  // Build validated 12-cusp Placidus array once for KP house fallback (AUD-15)
  const kpCusps12: number[] = [];
  const rawKpCusps = asArr<Rec>(kpData?.cusps);
  for (let h = 1; h <= 12; h++) {
    const kh = rawKpCusps.find((x) => Number(x.house ?? x.houseNumber) === h);
    const cDeg = kh?.longitude ?? kh?.cusp_degree ?? kh?.absolute_degree;
    if (typeof cDeg === 'number' && Number.isFinite(cDeg)) {
      kpCusps12.push(cDeg);
    }
  }
  const vedicAyaDeg = (lb.calculationConventions as unknown as Rec)?.ayanamsa
    ? Number(asRec((lb.calculationConventions as unknown as Rec).ayanamsa)?.vedicValueDegrees)
    : Number.NaN;
  const kpAyaDeg = (lb.calculationConventions as unknown as Rec)?.ayanamsa
    ? Number(asRec((lb.calculationConventions as unknown as Rec).ayanamsa)?.kpValueDegrees)
    : Number.NaN;
  const kpAyaOffset =
    Number.isFinite(vedicAyaDeg) && Number.isFinite(kpAyaDeg) ? vedicAyaDeg - kpAyaDeg : 0;
  const findKpHouseFromCusps = (lonDeg: unknown): number | null => {
    if (kpCusps12.length !== 12 || typeof lonDeg !== 'number' || !Number.isFinite(lonDeg)) {
      return null;
    }
    const targetLon = lonDeg + kpAyaOffset;
    for (let i = 0; i < 12; i++) {
      if (circularContainsLon(kpCusps12[i], kpCusps12[(i + 1) % 12], targetLon)) {
        return i + 1;
      }
    }
    return null;
  };
  const kpShiftedByHouse = new Map<number, string[]>();

  const planets: Record<string, Rec> = {};
  for (const graha of ALL_9_GRAHAS) {
    const vp = vedicPlanets.find((p) => String(p.name) === graha) ?? null;
    const bp = bhavaPlanets.find((p) => String(p.name) === graha) ?? null;
    const kp = kpPlanets.find((p) => String(p.name) === graha) ?? null;
    const wp = westernPlanets.find((p) => String(p.name) === graha) ?? null;
    const isClassical = graha !== 'Rahu' && graha !== 'Ketu';
    const q02c = isClassical ? d1ShadbalaCheck.classicalPlanetsCompact[graha] : null;
    const nciC = !isClassical ? d1ShadbalaCheck.nodalProfilesCompact[graha] : null;
    const q02f = isClassical
      ? q02.expandedForensic.planetaryHealthProfiles[graha]
      : q02.expandedForensic.nodalConditionProfiles[graha];
    const q04v = q04.normalizedCanonical.vectorsBySubject[graha];
    const q04f = q04.expandedForensic.planetaryAuthorityProfiles[graha];
    const k03Ori = k01ToK07.k03Authority.functionalOrientationProfiles?.[graha] ?? null;
    const lc = asRec(localCondByPlanet?.[graha]);
    const aa = asRec(advAvasthaByPlanet?.[graha]);
    const d1Disp = dispProfilesD1[graha];
    const d9Disp = dispProfilesD9[graha];

    const phiVector = q02c
      ? Object.fromEntries(
          q02c.dimensionRecordsCompact.map((d) => [
            d.dimensionId,
            {
              key: d.dimensionKey,
              state: d.measurementState,
              val: roundNum(d.scalarValue, 4),
              ceil: d.trustCeiling,
            },
          ])
        )
      : nciC
        ? Object.fromEntries(
            nciC.dimensionsCompact.map((d) => [
              d.dimensionId,
              {
                key: d.dimensionKey,
                state: d.measurementState,
                val: roundNum(d.scalarValue, 4),
                ceil: (d as unknown as Rec).trustCeiling ?? null,
              },
            ])
          )
        : null;

    const paiVector = q04v
      ? Object.fromEntries(
          Q04_DIMENSION_IDS.map((dimId) => {
            const slot = q04v[Q04_DIMENSION_TO_VECTOR_SYMBOL[dimId]];
            return [
              dimId,
              {
                sym: Q04_DIMENSION_TO_VECTOR_SYMBOL[dimId],
                state: slot?.measurementState ?? 'missing',
                val: roundNum(slot?.scalarValue, 4),
                ceil: slot?.trustCeiling ?? 'provisional',
              },
            ];
          })
        )
      : null;

    const strength = buildCompletePlanetStrength(
      graha,
      lb,
      q02c as unknown as Rec | null,
      vp
    );
    const p08Fp = k01ToK07.k04Relational.p08InfluenceFootprint?.subjectFootprints[graha];

    const vpLonRaw =
      vp?.longitude ?? vp?.fullDegree ?? vp?.absolute_degree ?? vp?.degree;
    const vpSign = vp?.sign ?? q02c?.positionalAndDivisionalCompact?.d1Sign ?? null;
    const vpDegInSignRaw =
      vp?.degreeInSign ??
      vp?.degree_in_sign ??
      vp?.normDegree ??
      (typeof vpLonRaw === 'number' ? vpLonRaw % 30 : null);

    planets[graha] = {
      kind: isClassical ? 'classical_planet' : 'lunar_node',
      coords: {
        d1Lon: roundNum(vpLonRaw, 4),
        d1Sign: vpSign,
        d1SignIdx: normalizeSignIndex(vp?.signIndex ?? vp?.sign_index, vpSign),
        degInSign: roundNum(vpDegInSignRaw, 4),
        d1HouseWS: vp?.house ?? q02c?.positionalAndDivisionalCompact?.d1House ?? null,
        bhavaChalitHouse:
          bp?.house ??
          bp?.chalitHouse ??
          q02c?.positionalAndDivisionalCompact?.bhavaChalitHouse ??
          null,
        kpHouse: (() => {
          const provOrQ02 =
            kp?.house ??
            kp?.kp_house ??
            kp?.kpHouse ??
            q02c?.positionalAndDivisionalCompact?.kpHouse ??
            null;
          const resolvedKpH =
            typeof provOrQ02 === 'number' && Number.isInteger(provOrQ02)
              ? provOrQ02
              : findKpHouseFromCusps(vpLonRaw);
          const wsH = vp?.house ?? q02c?.positionalAndDivisionalCompact?.d1House ?? null;
          if (typeof resolvedKpH === 'number' && typeof wsH === 'number' && resolvedKpH !== wsH) {
            const list = kpShiftedByHouse.get(resolvedKpH) ?? [];
            if (!list.includes(graha)) list.push(graha);
            kpShiftedByHouse.set(resolvedKpH, list);
          }
          return resolvedKpH;
        })(),
        kpHouseSource:
          typeof (
            kp?.house ??
            kp?.kp_house ??
            kp?.kpHouse ??
            q02c?.positionalAndDivisionalCompact?.kpHouse
          ) === 'number'
            ? 'provider'
            : findKpHouseFromCusps(vpLonRaw) !== null
              ? 'cusp_derived'
              : 'unavailable',
        nakshatra: vp?.nakshatra ?? null,
        pada: vp?.pada ?? null,
        nakshatraLord: normalizeLordName(
          vp?.nakshatraLord,
          vp?.nakshatra_lord,
          kp?.star_lord,
          kp?.starLordName,
          kp?.starLord
        ),
        signLord: normalizeLordName(
          vp?.signLord,
          vp?.sign_lord,
          d1Disp?.directDispositorSubject,
          kp?.sign_lord,
          kp?.signLordName,
          kp?.signLord
        ),
        kpSubLord: normalizeLordName(kp?.sub_lord, kp?.subName, kp?.subLord),
        kpSubSubLord: normalizeLordName(kp?.sub_sub_lord, kp?.subSubName, kp?.subSubLord),
        d1Dignity: q02c?.positionalAndDivisionalCompact?.d1DignityLabel ?? vp?.dignity ?? null,
        d9Sign: q02c?.positionalAndDivisionalCompact?.d9Sign ?? null,
        d9Dignity: q02c?.positionalAndDivisionalCompact?.d9DignityLabel ?? null,
        isVargottama: q02c?.positionalAndDivisionalCompact?.isVargottama ?? null,
        divisionalClassification:
          q02c?.positionalAndDivisionalCompact?.divisionalClassification ?? null,
        western: wp
          ? {
              sign: wp.sign ?? null,
              house: wp.house ?? null,
              degInSign: roundNum(
                wp.degreeInSign ??
                  wp.degree_in_sign ??
                  wp.normDegree ??
                  (typeof (wp.longitude ?? wp.absolute_degree) === 'number'
                    ? Number(wp.longitude ?? wp.absolute_degree) % 30
                    : null),
                4
              ),
              dignity: wp.dignity ?? null,
            }
          : null,
      },
      operatingAndSpecialVedic: {
        isRetrograde: Boolean(
          vp?.isRetrograde ?? vp?.is_retrograde ?? q02c?.operatingCompact?.isRetrograde
        ),
        isCombust: Boolean(q02c?.operatingCompact?.isCombust ?? vp?.isCombust),
        combustionStatus: q02c?.operatingCompact?.combustionStatus ?? null,
        sunSeparationDeg: roundNum(
          (q02c?.operatingCompact as unknown as Rec | undefined)?.sunSeparationDeg ??
            lc?.sunSeparationDeg ??
            (csPlanetsFocused?.[graha] as Rec | undefined)?.sunSeparationDeg,
          3
        ),
        inPlanetaryWar: Boolean(lc?.inPlanetaryWar ?? vp?.inPlanetaryWar),
        isGandanta: Boolean(
          q02c?.positionalAndDivisionalCompact?.isGandanta ?? vp?.isGandanta ?? lc?.isGandanta
        ),
        isSandhi: Boolean(lc?.isSandhi ?? vp?.isSandhi),
        isPushkaraNavamsha: Boolean(vp?.isPushkaraNavamsha ?? lc?.isPushkaraNavamsha),
        pushkaraPada: vp?.pushkaraPada ?? lc?.pushkaraPada ?? null,
        isPushkaraBhaga: Boolean(vp?.isPushkaraBhaga ?? lc?.isPushkaraBhaga),
        isMrityuBhaga: Boolean(vp?.isMrityuBhaga ?? lc?.isMrityuBhaga),
        mrityuBhagaDegree: roundNum(vp?.mrityuBhagaDegree ?? lc?.mrityuBhagaDegree, 2),
        baladiAvastha: q02c?.operatingCompact?.baladiAvastha ?? aa?.baladiAvastha ?? null,
        advancedAvasthas: aa ?? null,
        ...(graha === 'Rahu' || graha === 'Ketu'
          ? { meanVsTrueSensitivity: nciC?.qs02MeanVsTrueSensitivity ?? null }
          : {}),
      },
      ...strength,
      functionalAuthorityK03AndQ04: {
        role: k03Ori?.role ?? null,
        governedHouses: k03Ori?.directHouseLordships?.ruledHouses ?? [],
        isYogakaraka: Boolean(k03Ori?.yogakaraka),
        isConditionalMaraka: Boolean(k03Ori?.conditionalMaraka),
        isBadhaka: Boolean(
          k03Ori?.directHouseLordships?.badhakaNote ??
            (k03Ori as unknown as Rec | null)?.badhaka
        ),
        badhakaNote: k03Ori?.directHouseLordships?.badhakaNote ?? null,
        badhakaHouse: k03Ori?.directHouseLordships?.badhakaNote
          ? getBadhakaHouseFromSign(
              typeof k03Ori?.lagnaSign === 'string'
                ? k03Ori.lagnaSign
                : typeof ascVedic?.sign === 'string'
                  ? ascVedic.sign
                  : null
            )
          : null,
        paiVector,
        structuralCentrality: q04f?.structuralCentrality?.degreeMeasurements ?? null,
        k03CearCount: k01ToK07.k03Authority.cearRecords.filter(
          (c) =>
            String(c.subject?.id ?? c.subject) === `planet:${graha}` ||
            String(c.subject?.name ?? c.subject) === graha
        ).length,
      },
      analyticalHealthQ02: {
        trustCeiling: q02c?.trustCeiling ?? nciC?.reliabilityCeiling ?? 'provisional',
        phiOrNciVector: phiVector,
        competingMode: q02c?.modificationsAndChannelsCompact?.competingMode ?? null,
        supportingChannelsCount: q02c?.modificationsAndChannelsCompact?.supportingCount ?? null,
        constrainingChannelsCount:
          q02c?.modificationsAndChannelsCompact?.constrainingCount ?? null,
        fingerprints: q02c?.fingerprintsCompact ?? null,
        strictVsComprehensiveDeltaCount:
          q02.expandedForensic.dualViewsAndDependability.strictNonProvisionalSummary
            .strictVsComprehensiveDeltaCountByPlanet?.[graha] ?? 0,
        k06OverlayTags: q02c?.k06OverlayTags ?? nciC?.k06OverlayTags ?? [],
        k07LinkedCirsCount:
          q02c?.k07ConflictSummary?.totalLinkedCirs ?? nciC?.k07LinkedCirsCount ?? 0,
        contributionTracesSummary:
          isClassical && (q02f as unknown as Rec | undefined)?.contributionTraces
            ? stripBookkeepingObject(
                (q02f as unknown as Rec).contributionTraces,
                limCat
              )
            : null,
      },
      dispositorSummary: {
        d1Direct: d1Disp?.directDispositorSubject ?? null,
        d1Chain: d1Disp?.properties?.depth?.chainPathEntityIds?.map(stripPrefix) ?? [],
        d1HopsToBasin: d1Disp?.properties?.depth?.hopsToTerminalBasin ?? null,
        d1SccId: d1Disp?.sccId ?? null,
        d1SccMembers: d1Disp?.sccMembers?.map(stripPrefix) ?? [],
        d1TerminalBasinKind: d1Disp?.properties?.concentration?.terminalBasinKind ?? null,
        d9Direct: d9Disp?.directDispositorSubject ?? null,
        d9Chain: d9Disp?.properties?.depth?.chainPathEntityIds?.map(stripPrefix) ?? [],
        d9HopsToBasin: d9Disp?.properties?.depth?.hopsToTerminalBasin ?? null,
        d9SccId: d9Disp?.sccId ?? null,
        d9SccMembers: d9Disp?.sccMembers?.map(stripPrefix) ?? [],
        d9TerminalBasinKind: d9Disp?.properties?.concentration?.terminalBasinKind ?? null,
      },
      influenceFootprintP08: p08Fp
        ? {
            occupiedHousesD1: p08Fp.semanticCountBreakdown?.d1Lahiri
              ? p08Fp.directOccupancy
                  .filter((o) => o.chartFrame === 'vedic_lahiri')
                  .map((o) => asRec(o.attributes)?.house)
                  .filter(Boolean)
              : [],
            governedHouses: p08Fp.governance.map((g) => g.counterpartyLabel),
            associatedPlanets: p08Fp.directAssociation.map((a) => a.counterpartyLabel),
            aspectsCast: p08Fp.aspects
              .filter((a) => a.directionRole === 'outgoing')
              .map((a) => `${a.relationshipType}->${a.counterpartyLabel}`),
            aspectsReceived: p08Fp.aspects
              .filter((a) => a.directionRole === 'incoming')
              .map((a) => `${a.relationshipType}<-${a.counterpartyLabel}`),
            d1UniqueConnectedCount: p08Fp.semanticCountBreakdown.d1Lahiri.uniqueConnectedEntityCount,
            indirectReachabilityCount: p08Fp.counts.qualifiedIndirectRelationships,
            indirectRelationships: p08Fp.qualifiedIndirectRelationships.records.map((r) => {
              const rr = r as unknown as Rec;
              return {
                kind: rr.relationshipKind ?? rr.kind ?? null,
                via: asArr<string>(rr.intermediaryEntityIds).map(stripPrefix),
                target: stripPrefix(rr.targetEntityId ?? rr.target),
                summary: rr.summary ?? null,
              };
            }),
          }
        : null,
    };
  }

  const savArr = asArr<number>(asRec(vedicData?.ashtakavarga)?.sarvashtakavarga);
  const ascSignIdx = Number(ascVedic?.signIndex ?? 0);
  const bbExtHouses = asArr<Rec>(ped?.bhavabala ? (ped.bhavabala as Rec).houses : []);
  const k06HouseRecs =
    k01ToK07.k06Structural.natalStructuralSignature?.houseArchitecture?.houseRecords ?? {};

  const houses = Array.from({ length: 12 }, (_, idx) => {
    const h = idx + 1;
    const vh =
      asArr<Rec>(vedicData?.houses).find((x) => Number(x.house ?? x.houseNumber) === h) ?? null;
    const bh =
      asArr<Rec>(bhavaData?.houses).find((x) => Number(x.house ?? x.houseNumber) === h) ?? null;
    const kh =
      asArr<Rec>(kpData?.cusps).find((x) => Number(x.house ?? x.houseNumber) === h) ?? null;
    const q07h = q07q08.normalizedCanonical.houseSummaryByNumber[h];
    const k08h = k08.houseDeliverabilityProfiles[h];
    const k06h = Array.isArray(k06HouseRecs)
      ? (k06HouseRecs.find((r) => Number(asRec(r)?.houseNumber) === h) as Rec | undefined) ?? null
      : (asRec(asRec(k06HouseRecs)?.[String(h)]) ?? null);
    const csH = asRec(csHousesFocused?.[String(h)]);
    const bbExt = bbExtHouses.find((x) => Number(x.house ?? x.houseNumber) === h) ?? null;
    const sav = q07h?.savBindus ?? savArr[(ascSignIdx + idx) % 12] ?? null;

    const rawOccList = Array.isArray(k06h?.occupants)
      ? (k06h!.occupants as unknown[])
      : vedicPlanets
          .filter((p) => Number(p.house) === h && ALL_9_GRAHAS_SET.has(String(p.name)))
          .map((p) => String(p.name));
    const occupantsWholeSign = rawOccList
      .map((s) => stripPrefix(String(s)).trim())
      .filter((s) => ALL_9_GRAHAS_SET.has(s));

    const aspectingPlanets = asArr<unknown>(k06h?.aspectingPlanets)
      .map((s) => stripPrefix(String(s)).trim())
      .filter((s) => ALL_9_GRAHAS_SET.has(s));

    return {
      house: h,
      wholeSign: k08h?.wholeSignName ?? vh?.sign ?? null,
      lord: k08h?.bhaveshaSubject ?? q07h?.lordPlanet ?? null,
      lordPlacedD1House: k08h?.framesPreserved?.wholeSignLordPlacedInHouse ?? null,
      occupantsWholeSign,
      sripati: {
        sign: bh?.sign ?? null,
        midpointDeg: roundNum(bh?.midpointLongitude ?? bh?.cuspLongitude, 4),
        startDeg: roundNum(bh?.startLongitude ?? bh?.sandhiStartLongitude, 4),
        endDeg: roundNum(bh?.endLongitude ?? bh?.sandhiEndLongitude, 4),
        shiftedOccupants: k08h?.framesPreserved?.sripatiShiftedOccupants ?? [],
      },
      kpPlacidus: {
        cuspDeg: roundNum(kh?.longitude ?? kh?.cusp_degree ?? kh?.absolute_degree, 4),
        sign: normalizeSignName(kh?.sign, kh?.signName),
        signLord: normalizeLordName(kh?.sign_lord, kh?.signLordName, kh?.signLord),
        starLord: normalizeLordName(kh?.star_lord, kh?.starLordName, kh?.starLord),
        subLord:
          normalizeLordName(kh?.sub_lord, kh?.subName, kh?.subLord) ??
          normalizeLordName(k08h?.framesPreserved?.kpCuspalSubLord),
        subSubLord: normalizeLordName(kh?.sub_sub_lord, kh?.subSubName, kh?.subSubLord),
        shiftedOccupants:
          (k08h?.framesPreserved?.kpShiftedOccupants?.length ?? 0) > 0
            ? k08h!.framesPreserved.kpShiftedOccupants
            : kpShiftedByHouse.get(h) ?? [],
      },
      savBindus: sav,
      bhavabala: {
        totalVirupas: roundNum(
          k08h?.dimensions?.bhavabalaVirupas ??
            q07h?.bhavabalaTotalVirupas ??
            csH?.bhavabalaTotalVirupas,
          2
        ),
        totalRupas: roundNum(csH?.bhavabalaTotalRupas ?? bbExt?.totalRupas, 3),
        bhavadhipatiVirupas: roundNum(
          csH?.bhavadhipatiBalaVirupas ?? bbExt?.bhavadhipatiBala,
          2
        ),
        bhavaDigbalaVirupas: roundNum(csH?.bhavaDigBalaVirupas ?? bbExt?.bhavaDigBala, 2),
        bhavaDrishtiVirupas: roundNum(csH?.bhavaDrishtiBalaVirupas ?? bbExt?.bhavaDrishtiBala, 2),
      },
      aspectingPlanets,
      k08Deliverability: k08h
        ? {
            status: k08h.deliverabilityStatus,
            orientation: k08h.orientation,
            dimensions: stripBookkeepingObject(k08h.dimensions, limCat),
            supportingPathwayRefs: k08h.supportingChannels.map((c) => {
              const cr = c as unknown as Rec;
              return cr.pathwayId ?? cr.id ?? cr.summary;
            }),
            constrainingPathwayRefs: k08h.constrainingChannels.map((c) => {
              const cr = c as unknown as Rec;
              return cr.pathwayId ?? cr.id ?? cr.summary;
            }),
            residualConstraints: noteCat.internMany(k08h.residualConstraints),
            connectedHouses: k08h.connectedHouseNumbers,
          }
        : null,
    };
  });

  const vargasRaw = asRec(vedicData?.vargas);
  const vargaCharts = asRec(vargasRaw?.chartsByDivision) ?? {};
  const vargaPlacementSchema = '[sign, signIdx?, degInSign?, house?, dignity?]';
  const vargasGrid: Record<string, unknown> = {};
  for (const [div, chart] of Object.entries(vargaCharts)) {
    const cr = asRec(chart);
    if (!cr) continue;
    const asc = asRec(cr.ascendant);
    const list = asArr<Rec>(cr.placements ?? cr.planets);
    const placements: Record<string, unknown[]> = {};
    for (const pl of list) {
      const name = String(pl.name ?? pl.planet ?? '').trim();
      if (!name || name === 'Ascendant') continue;
      placements[name] = [
        pl.sign ?? null,
        pl.signIndex ?? pl.sign_index ?? null,
        roundNum(
          pl.degreeInSign ??
            pl.degree ??
            (typeof pl.longitude === 'number' ? pl.longitude % 30 : null),
          3
        ),
        pl.house ?? null,
        pl.dignity ?? null,
      ];
    }
    vargasGrid[div] = {
      ascSign: cr.ascendantSign ?? asc?.sign ?? null,
      ascSignIdx: cr.ascendantSignIndex ?? asc?.signIndex ?? asc?.sign_index ?? null,
      placements,
    };
  }

  const bavSrc = asRec(
    asRec(vedicData?.ashtakavarga)?.bhinnashtakavarga ??
      asRec((localMod?.localAshtakavarga as Rec | undefined)?.data)?.bhinnashtakavarga
  );
  const avReductions = asRec((localMod?.ashtakavargaReductions as Rec | undefined)?.data);
  const ashtakavargaComplete: Rec = {
    source:
      (lb.localModules?.localAshtakavarga as unknown as Rec | undefined)?.source ??
      'local_or_provider',
    sav12BySignIndex: savArr,
    bav7x12ByPlanet: bavSrc
      ? Object.fromEntries(
          Q02_CLASSICAL_PLANETS.filter((p) => bavSrc[p] != null).map((p) => [
            p,
            Array.isArray(bavSrc[p]) ? bavSrc[p] : (asRec(bavSrc[p])?.bindus ?? bavSrc[p]),
          ])
        )
      : null,
    reductionsTrikonaEkadhipatyaPinda: avReductions
      ? stripBookkeepingObject(avReductions, limCat)
      : null,
  };

  const jaiminiRaw = asRec(ped?.jaimini);
  const upagrahasRaw = asRec(ped?.upagrahas);
  const kpExtRaw = asRec(ped?.kpExtended);
  const westHellRaw = asRec(ped?.westernAndHellenistic);
  const sidExtrasRaw = asRec(ped?.siderealChartExtras);

  const chartFoundation: NatalDedupDocument['chartFoundation'] = {
    panchang: asRec(vedicData?.panchang),
    sadeSatiNatal: asRec(vedicData?.sadeSati),
    ascendantsByFrame: {
      vedicD1: ascVedic
        ? {
            sign: normalizeSignName(ascVedic.sign, ascVedic.signName),
            signIdx: normalizeSignIndex(
              ascVedic.signIndex ?? ascVedic.sign_index,
              ascVedic.sign ?? ascVedic.signName
            ),
            lonDeg: roundNum(ascVedic.longitude ?? ascVedic.absolute_degree ?? ascVedic.degree, 4),
            degInSign: roundNum(
              ascVedic.degreeInSign ??
                ascVedic.degree_in_sign ??
                (typeof (ascVedic.longitude ?? ascVedic.absolute_degree ?? ascVedic.degree) === 'number'
                  ? Number(ascVedic.longitude ?? ascVedic.absolute_degree ?? ascVedic.degree) % 30
                  : null),
              4
            ),
            dms: ascVedic.dms ?? null,
            nakshatra: ascVedic.nakshatra ?? null,
            pada: ascVedic.pada ?? null,
            nakshatraLord: normalizeLordName(ascVedic.nakshatraLord, ascVedic.nakshatra_lord),
          }
        : null,
      bhavaChalit: ascBhava
        ? {
            sign: normalizeSignName(ascBhava.sign, ascBhava.signName),
            lonDeg: roundNum(ascBhava.longitude ?? ascBhava.absolute_degree ?? ascBhava.degree, 4),
          }
        : null,
      kpPlacidus: ascKp
        ? {
            sign: normalizeSignName(ascKp.sign, ascKp.signName),
            lonDeg: roundNum(ascKp.longitude ?? ascKp.degree ?? ascKp.absolute_degree, 4),
            starLord: normalizeLordName(ascKp.star_lord, ascKp.starLordName, ascKp.starLord),
            subLord: normalizeLordName(ascKp.sub_lord, ascKp.subName, ascKp.subLord),
          }
        : null,
      westernTropical: ascWest
        ? { sign: ascWest.sign ?? null, lonDeg: roundNum(ascWest.longitude ?? ascWest.abs_pos, 4) }
        : null,
    },
    lagnaProfileQ03: asRec(
      stripBookkeepingObject(
        {
          lagnesh: q03.focusedConsumption.lagneshPlanet,
          ahiVector: Q03_DIMENSION_IDS.map((dimId) => {
            const s = q03.normalizedCanonical.dimensionVector[Q03_DIMENSION_TO_VECTOR_SYMBOL[dimId]];
            return {
              id: dimId,
              sym: Q03_DIMENSION_TO_VECTOR_SYMBOL[dimId],
              state: s?.measurementState ?? 'missing',
              val: roundNum(s?.scalarValue, 4),
              ceil: s?.trustCeiling ?? 'provisional',
            };
          }),
          positionalCondition:
            q03.expandedForensic.foundationalStructuralProfile.ascendantPositionalCondition,
          lagneshCondition:
            q03.expandedForensic.foundationalStructuralProfile.lagneshIdentityAndHealthRefs,
          firstHouseCondition:
            q03.expandedForensic.foundationalStructuralProfile.firstHouseStructuralCondition,
          alignment:
            q03.expandedForensic.foundationalStructuralProfile.ascendantLagneshAlignment,
          kendraNetwork: q03.expandedForensic.foundationalStructuralProfile.kendraNetwork,
          trikonaNetwork: q03.expandedForensic.foundationalStructuralProfile.trikonaNetwork,
          moonFoundation: q03.expandedForensic.foundationalStructuralProfile.moonReferenceFoundation,
          sunFoundation: q03.expandedForensic.foundationalStructuralProfile.sunReferenceFoundation,
          activeFingerprints: q03.focusedConsumption.activeFingerprintIds,
        },
        limCat
      )
    ),
    planets,
    houses,
    derivedHouseReference: (() => {
      const moonCoords = asRec(planets.Moon?.coords);
      const moonSignIdx =
        typeof moonCoords?.d1SignIdx === 'number' ? moonCoords.d1SignIdx : null;
      return ALL_9_GRAHAS.map((graha) => {
        const pCoords = asRec(planets[graha]?.coords);
        const fQ04 = asRec(planets[graha]?.functionalAuthorityK03AndQ04);
        const sIdx = typeof pCoords?.d1SignIdx === 'number' ? pCoords.d1SignIdx : null;
        const hLagna =
          typeof pCoords?.d1HouseWS === 'number'
            ? pCoords.d1HouseWS
            : inclusiveHouseOffset(ascSignIdx, sIdx);
        const hMoon = inclusiveHouseOffset(moonSignIdx, sIdx);
        const ruled = asArr<number>(fQ04?.governedHouses);
        return {
          body: graha,
          sign: pCoords?.sign ?? null,
          hLagna,
          hMoon,
          ruled,
          placementFromOwnHouses:
            hLagna !== null
              ? ruled.map((rh) => ({
                  fromH: rh,
                  offset: ((hLagna - rh + 12) % 12) + 1,
                }))
              : [],
          bhavatBhavam: ruled.map((rh) => ({
            fromH: rh,
            toH: bhavatBhavamHouse(rh),
          })),
        };
      });
    })(),
    ashtakavarga: ashtakavargaComplete,
    vargas: {
      divisionsCount: Object.keys(vargasGrid).length,
      placementSchema: vargaPlacementSchema,
      byDivision: vargasGrid as Record<string, Rec>,
    },
    kpSignificatorsAndRulingPlanets: {
      planets: kpPlanets.map((p) => ({
        planet: p.name,
        house: p.house ?? p.kp_house ?? null,
        signLord: normalizeLordName(p.sign_lord, p.signLordName, p.signLord),
        starLord: normalizeLordName(p.star_lord, p.starLordName, p.starLord),
        subLord: normalizeLordName(p.sub_lord, p.subName, p.subLord),
        subSubLord: normalizeLordName(p.sub_sub_lord, p.subSubName, p.subSubLord),
      })),
      significators: asRec(kpData?.significators) ?? null,
      rulingPlanetsExtended: kpExtRaw ? stripBookkeepingObject(kpExtRaw, limCat) : null,
    },
    vimshottariFullTimeline: buildVimshottariTimeline(vedicData, ped),
    westernTropicalTelemetry: westernData
      ? {
          status: 'available',
          zodiacType: westernData.zodiacType ?? 'tropical',
          houseSystem: westernData.houseSystem ?? null,
          angles: westernData.angles ?? null,
          aspectsCount: asArr(westernData.aspects).length,
          aspectsSchema: '[p1, aspect, p2, orbDeg, exactDeg?]',
          aspects: asArr<Rec>(westernData.aspects).map((a) => [
            a.p1 ?? a.planet1 ?? a.first ?? null,
            a.aspect ?? a.type ?? null,
            a.p2 ?? a.planet2 ?? a.second ?? null,
            roundNum(a.orb ?? a.orbDeg, 3),
          ]),
          declinationAspects: asArr(westernData.declinationAspects),
          configurations: westernData.configurations ?? null,
          stelliums: westernData.stelliums ?? null,
          dominants: westernData.dominantsProfile ?? westernData.dominants ?? null,
        }
      : { status: 'unavailable_on_bridge_or_provider' },
    extendedProviderDatasets: {
      jaimini: jaiminiRaw
        ? stripBookkeepingObject(jaiminiRaw, limCat)
        : { status: 'unavailable_on_provider' },
      upagrahas: upagrahasRaw
        ? stripBookkeepingObject(upagrahasRaw, limCat)
        : { status: 'unavailable_on_provider' },
      westernAndHellenistic: westHellRaw
        ? stripBookkeepingObject(westHellRaw, limCat)
        : { status: 'unavailable_on_provider' },
      siderealChartExtras: sidExtrasRaw
        ? stripBookkeepingObject(sidExtrasRaw, limCat)
        : { status: 'unavailable_on_provider' },
    },
  };

  // Relational & Structural
  const k06Nss = k01ToK07.k06Structural.natalStructuralSignature;
  const fixedCores = (k06Nss?.dependencyArchitecture?.collectivePlanetaryCores ?? []).map((c) => {
    const cr = c as unknown as Rec;
    return {
      sccId: c.sccId,
      members:
        c.memberEntities?.length > 0
          ? c.memberEntities
          : c.sccId
            ? Object.values(dispProfilesD1)
                .filter((sp) => asRec(sp)?.sccId === c.sccId)
                .map((sp) => asRec(sp)?.subject)
            : [],
      cycleKind: cr.cycleKind ?? cr.coreKind ?? null,
      isTerminalBasin: cr.isTerminalBasin ?? null,
      notes: cr.notes ?? null,
    };
  });

  const pmMod = asRec((localMod?.panchadhaMaitri as Rec | undefined)?.data);
  const pmEdges = k01ToK07.k04Relational.nig.edges.filter(
    (e) =>
      e.chartFrame === 'vedic_lahiri' &&
      e.family === 'compatibility' &&
      e.relationshipType === 'panchadha_maitri_compound'
  );
  const panchadhaMaitriMatrix: Record<string, Record<string, unknown>> = {};
  if (pmMod?.matrix && typeof pmMod.matrix === 'object') {
    for (const [src, row] of Object.entries(asRec(pmMod.matrix) ?? {})) {
      panchadhaMaitriMatrix[src] = {};
      for (const [tgt, cell] of Object.entries(asRec(row) ?? {})) {
        const c = asRec(cell);
        panchadhaMaitriMatrix[src][tgt] = c
          ? [
              c.compoundRelation ?? c.compound,
              c.compoundScore ?? c.score ?? null,
              c.naturalRelation ?? c.natural,
              c.tatkalikaRelation ?? (c.tatkalikaIsFriend ? 'Friend' : 'Enemy'),
            ]
          : cell;
      }
    }
  } else {
    for (const e of pmEdges) {
      const s = stripPrefix(e.sourceEntityId);
      const t = stripPrefix(e.targetEntityId);
      panchadhaMaitriMatrix[s] ??= {};
      panchadhaMaitriMatrix[s][t] = [
        e.attributes?.compoundRelation ?? null,
        e.attributes?.compoundScore ?? null,
        e.attributes?.naturalRelation ?? null,
        e.attributes?.tatkalikaIsFriend ? 'Friend' : 'Enemy',
      ];
    }
  }

  const drishtiEdges = k01ToK07.k04Relational.nig.edges
    .filter(
      (e) =>
        e.chartFrame === 'vedic_lahiri' &&
        e.family === 'aspect' &&
        (e.relationshipType === 'parashari_graha_drishti' ||
          e.relationshipType === 'parashari_house_drishti')
    )
    .map((e) => [
      stripPrefix(e.sourceEntityId),
      e.targetEntityId,
      e.relationshipType === 'parashari_house_drishti' ? 'H' : 'P',
      e.attributes?.drishtiType ?? '7th_full',
      e.attributes?.sourceHouse ?? null,
      e.attributes?.targetHouse ?? null,
    ]);

  const d1Conjunctions = k01ToK07.k04Relational.nig.edges
    .filter(
      (e) =>
        e.chartFrame === 'vedic_lahiri' &&
        e.family === 'association' &&
        e.relationshipType === 'conjunct_in_d1_rashi_sign'
    )
    .map((e) => [
      stripPrefix(e.sourceEntityId),
      stripPrefix(e.targetEntityId),
      e.attributes?.sign ?? null,
      e.attributes?.house ?? null,
    ]);

  const himCells = (k06Nss?.houseArchitecture?.houseInterconnectionMatrix?.cells ?? [])
    .filter((c) => {
      const cr = c as unknown as Rec;
      return (
        Number(cr.connectionCount ?? cr.edgeCount ?? 0) > 0 ||
        asArr(cr.sharedMechanisms).length > 0
      );
    })
    .map((c) => stripBookkeepingObject(c, limCat));

  const d1Disp = k01ToK07.k04Relational.dispositorAnalysis?.primaryD1Frame;
  const d9Disp = k01ToK07.k04Relational.dispositorAnalysis?.frames?.['vedic_lahiri:D9'];

  const relationalAndStructural: NatalDedupDocument['relationalAndStructural'] = {
    dispositorArchitecture: {
      d1Summary: d1Disp
        ? {
            dci: roundNum(d1Disp.dci, 4),
            hasSingleFinalDispositor: d1Disp.hasSingleFinalDispositor,
            singleFinalDispositor: stripPrefix(d1Disp.singleFinalDispositorEntityId),
            multipleTerminalBasins: d1Disp.multipleTerminalBasinsDetected,
            selfDisposited: d1Disp.selfDispositedEntities.map(stripPrefix),
            mutualPairs: d1Disp.mutualDispositorPairs,
            closedCycles: d1Disp.closedMultiPlanetCycles,
            terminalBasins: d1Disp.terminalBasins,
          }
        : null,
      d9Summary: d9Disp
        ? {
            dci: roundNum(d9Disp.dci, 4),
            hasSingleFinalDispositor: d9Disp.hasSingleFinalDispositor,
            singleFinalDispositor: stripPrefix(d9Disp.singleFinalDispositorEntityId),
            multipleTerminalBasins: d9Disp.multipleTerminalBasinsDetected,
            selfDisposited: d9Disp.selfDispositedEntities.map(stripPrefix),
            mutualPairs: d9Disp.mutualDispositorPairs,
            closedCycles: d9Disp.closedMultiPlanetCycles,
            terminalBasins: d9Disp.terminalBasins,
          }
        : null,
      cyclicSafeguardsApplied: stripBookkeepingObject(
        k01ToK07.k05Interaction.dependencyTransmissionRecords.cyclicDispositorSafeguards,
        limCat
      ),
    },
    panchadhaMaitri: {
      schema: '[compoundRelation, compoundScore, naturalRelation, tatkalikaRelation]',
      matrix: panchadhaMaitriMatrix,
    },
    grahaDrishtiAndConjunctions: {
      drishtiSchema: '[sourcePlanet, targetRef, targetKind(P|H), drishtiType, srcHouse, tgtHouse]',
      drishtiEdges,
      conjunctionSchema: '[planetA, planetB, sign, house]',
      d1Conjunctions,
    },
    k06StructuralArchitecture: {
      collectivePlanetaryCores: fixedCores,
      authorityConcentrationS02: stripBookkeepingObject(k06Nss?.authorityDistribution, limCat),
      criticalityProfileS03: stripBookkeepingObject(k06Nss?.criticalityProfile, limCat),
      bottlenecksS04: stripBookkeepingObject(k06Nss?.vulnerabilityProfile?.bottlenecks, limCat),
      resilienceS05S06: stripBookkeepingObject(k06Nss?.resilienceProfile, limCat),
      foundationalIntegrityS07: stripBookkeepingObject(k06Nss?.foundationalProfile, limCat),
      houseInterconnectionMatrixNonZero: {
        topConnectedHouses:
          k06Nss?.houseArchitecture?.houseInterconnectionMatrix?.topConnectedHouses ?? [],
        nonZeroCellsCount: himCells.length,
        cells: himCells,
      },
      configurationArchitectureS09: stripBookkeepingObject(
        k06Nss?.configurationArchitecture,
        limCat
      ),
      reinforcementAndConstraintsS10S11: stripBookkeepingObject(
        {
          dominanceProfileS01: k06Nss?.dominanceProfile,
        },
        limCat
      ),
      divisionalArchitectureS13: stripBookkeepingObject(k06Nss?.divisionalArchitecture, limCat),
      domainArchitectureS14: stripBookkeepingObject(k06Nss?.domainArchitecture, limCat),
      robustnessAndEmergentS12S15S16: stripBookkeepingObject(k06Nss?.robustnessProfile, limCat),
      structuralFindingsRestoredCount: k01ToK07.k06Structural.findings.length,
      structuralFindingsRestored: k01ToK07.k06Structural.findings.map((f) => {
        const fr = f as unknown as Rec;
        return {
          id: fr.id,
          dim: fr.structuralDimension,
          type: fr.findingType,
          scope: fr.analyticalScope,
          entities: asArr<string>(fr.primaryEntities).map(stripPrefix),
          related: asArr<string>(fr.relatedEntities).map(stripPrefix),
          measurements: asArr<Rec>(fr.measurements).map((m) => ({
            metric: m.metric,
            val: roundNum(m.value, 4) ?? m.value,
            unit: m.unit,
            cal: m.calibrationStatus,
          })),
          observation: fr.observation ?? fr.summary ?? fr.structuralClaim ?? null,
          limitationRefs: limCat.internMany(fr.qualifications ?? fr.limitations),
        };
      }),
    },
    q08BirthTimeSensitivity: {
      boundarySensitivityEntries: (
        q07q08.q08DependabilityAndScenarios.boundarySensitivityMap?.entries ?? []
      ).map((e) => ({
        subject: e.subject,
        domain: e.boundaryDomain,
        val: e.currentValue,
        lonDeg: roundNum(e.currentLongitudeDeg, 4),
        boundaryDeg: e.nearestBoundaryDeg,
        distDeg: roundNum(e.circularDistanceDeg, 4),
        boundDeg: roundNum(e.uncertaintyBoundDeg, 4),
        marginDeg: roundNum(e.boundaryMarginDeg, 4),
        class: e.classification,
      })),
      scenariosEvaluated: (() => {
        const scenarios = q07q08.q08DependabilityAndScenarios.scenarioGeneration?.scenarios ?? [];
        const baselineSnap = scenarios[0]?.snapshot ?? null;
        return scenarios.map((s, idx) =>
          stripBookkeepingObject(
            {
              scenarioId: s.scenarioId,
              label: s.label,
              kind: s.kind,
              deltaMinutes: s.timeDeltaMinutes,
              altMethodId: s.methodologyAlternativeId,
              notes: s.notes,
              ...(idx === 0
                ? { baselineSnapshot: s.snapshot }
                : { changedVsBaseline: diffObjects(baselineSnap, s.snapshot) ?? null }),
            },
            limCat
          )
        );
      })(),
      scenarioDeltas: stripBookkeepingObject(
        q07q08.q08DependabilityAndScenarios.stressTesting?.scenarioDeltas,
        limCat
      ),
      robustNatalCoreBuckets: {
        countsByBucket: q07q08.q08DependabilityAndScenarios.robustNatalCore?.countsByBucket ?? {},
        bucketA_robust: (
          q07q08.q08DependabilityAndScenarios.robustNatalCore?.bucketA_robust_core ?? []
        ).map((p) => ({
          id: p.propositionId,
          title: p.title,
          dom: p.domain,
          fam: p.indexFamily,
          subj: stripPrefix(p.subjectEntityId),
          stmt: p.statement,
          cls: p.dependabilityClass,
        })),
        bucketB_conditional: (
          q07q08.q08DependabilityAndScenarios.robustNatalCore?.bucketB_stable_and_conditional ?? []
        ).map((p) => ({
          id: p.propositionId,
          title: p.title,
          dom: p.domain,
          fam: p.indexFamily,
          subj: stripPrefix(p.subjectEntityId),
          stmt: p.statement,
          cls: p.dependabilityClass,
        })),
        bucketC_sensitive: (
          q07q08.q08DependabilityAndScenarios.robustNatalCore?.bucketC_sensitive ?? []
        ).map((p) => ({
          id: p.propositionId,
          title: p.title,
          dom: p.domain,
          fam: p.indexFamily,
          subj: stripPrefix(p.subjectEntityId),
          stmt: p.statement,
          cls: p.dependabilityClass,
        })),
        bucketD_indeterminate: (
          q07q08.q08DependabilityAndScenarios.robustNatalCore?.bucketD_indeterminate ?? []
        ).map((p) => ({
          id: p.propositionId,
          title: p.title,
          dom: p.domain,
          fam: p.indexFamily,
          subj: stripPrefix(p.subjectEntityId),
          stmt: p.statement,
          cls: p.dependabilityClass,
        })),
      },
    },
  };

  // Configurations & Modifications
  const allConfigs = q05q06.expandedForensic.configurations ?? [];
  const yogaVecs = q05q06.normalizedCanonical.yogaVectorsByConfigId ?? {};
  const doshaVecs = q05q06.normalizedCanonical.doshaVectorsByConfigId ?? {};
  const dualRecs = q05q06.expandedForensic.dependabilityAndDualViews.recordsByConfigurationId ?? {};
  const k05 = k01ToK07.k05Interaction;

  const compactStateProp = (p: Rec) => {
    const out: Rec = {};
    if (p.applicability && p.applicability !== 'applicable') out.app = p.applicability;
    if (p.status) out.status = p.status;
    if (p.qualitativeClass != null) out.qual = p.qualitativeClass;
    if (p.numericValue != null) out.val = roundNum(p.numericValue, 4);
    if (p.unit != null) out.unit = p.unit;
    if (asArr(p.activeConditions).length > 0) out.conds = p.activeConditions;
    if (p.trustCeiling) out.ceil = p.trustCeiling;
    if (p.note) out.note = p.note;
    return out;
  };

  const compactEntityStates = Object.fromEntries(
    Object.entries(asRec(k05.stateTransitions?.byEntityId) ?? {}).map(([entId, ent]) => {
      const er = asRec(ent);
      const origProps = Object.fromEntries(
        Object.entries(asRec(asRec(er?.originalState)?.properties) ?? {}).map(([pk, pv]) => [
          pk,
          compactStateProp(asRec(pv) ?? {}),
        ])
      );
      const resProps = Object.fromEntries(
        Object.entries(asRec(asRec(er?.resultingState)?.properties) ?? {}).map(([pk, pv]) => [
          pk,
          compactStateProp(asRec(pv) ?? {}),
        ])
      );
      const changedProps = diffObjects(origProps, resProps) ?? null;
      return [
        stripPrefix(entId),
        {
          kind: er?.entityKind ?? null,
          originalProps: origProps,
          changedResultingProps: changedProps,
          appliedModificationIds: asArr<unknown>(er?.appliedModifications).map((m) => {
            const mr = asRec(m);
            return mr ? (mr.modificationId ?? mr.id ?? m) : m;
          }),
          residualConstraints: noteCat.internMany(
            asRec(er?.residualState)?.residualConstraints ?? er?.residualConstraints
          ),
        },
      ];
    })
  );

  const configurationsAndModifications: NatalDedupDocument['configurationsAndModifications'] = {
    coverageSummary: q05q06.normalizedCanonical.coverageSummary as unknown as Rec,
    yogas: allConfigs
      .filter((c) => c.polarClass === 'yoga')
      .map((c) => {
        const v = yogaVecs[c.configurationId];
        const prof = q05q06.expandedForensic.yogaProfiles[c.configurationId];
        return {
          id: c.configurationId,
          key: c.canonicalKey,
          name: c.name,
          family: c.configurationFamily,
          qualState: c.qualificationState,
          strictQualState:
            dualRecs[c.configurationId]?.strictViewQualificationState ?? c.qualificationState,
          purity: c.purityClass,
          coverageRatio: roundNum(c.conditionCoverageRatio, 3),
          trustCeiling: c.dependability.overallDependabilityCeiling,
          participants: c.participants.map((p) => {
            const pr = p as unknown as Rec;
            return { id: stripPrefix(pr.entityId ?? pr.id ?? p), role: pr.role ?? null };
          }),
          vector: v
            ? Q05_DIMENSION_IDS.map((d, idx) => {
                const slot = v.vector?.[Q05_DIMENSION_KEYS[idx]] ?? v.vector?.[d];
                return {
                  dim: d,
                  state: slot?.measurementState,
                  val: roundNum(slot?.scalarValue, 4),
                };
              })
            : [],
          activeFingerprints: v?.activeFingerprints ?? [],
          structuralSig: c.structuralSignificance ?? null,
          reinforcementSummary: prof?.reinforcementSummary ?? null,
          residualSummary: prof?.residualSummary ?? null,
          limitationRefs: limCat.internMany(c.limitations),
        };
      }),
    doshas: allConfigs
      .filter((c) => c.polarClass === 'dosha')
      .map((c) => {
        const v = doshaVecs[c.configurationId];
        const prof = q05q06.expandedForensic.doshaProfiles[c.configurationId];
        return {
          id: c.configurationId,
          key: c.canonicalKey,
          name: c.name,
          family: c.configurationFamily,
          qualState: c.qualificationState,
          strictQualState:
            dualRecs[c.configurationId]?.strictViewQualificationState ?? c.qualificationState,
          purity: c.purityClass,
          trustCeiling: c.dependability.overallDependabilityCeiling,
          participants: c.participants.map((p) => {
            const pr = p as unknown as Rec;
            return { id: stripPrefix(pr.entityId ?? pr.id ?? p), role: pr.role ?? null };
          }),
          originalCondition: v?.originalConditionSummary ?? prof?.originalCondition ?? null,
          residualStatus: v?.residualStatus ?? 'unresolved',
          qualifiedCancellationApplied: v?.qualifiedCancellationApplied ?? false,
          hasIndependentCompensation: v?.hasIndependentCompensation ?? false,
          mitigationCancellation: prof?.mitigationCancellationTransformation ?? null,
          independentCompensation: prof?.independentCompensation ?? null,
          residualCondition: prof?.residualCondition ?? null,
          vector: v
            ? Q06_DIMENSION_IDS.map((d, idx) => {
                const slot = v.vector?.[Q06_DIMENSION_KEYS[idx]] ?? v.vector?.[d];
                return {
                  dim: d,
                  state: slot?.measurementState,
                  val: roundNum(slot?.scalarValue, 4),
                };
              })
            : [],
          limitationRefs: limCat.internMany(c.limitations),
        };
      }),
    clusters: stripBookkeepingObject(q05q06.expandedForensic.clusters, limCat),
    coexistenceInteractions: stripBookkeepingObject(
      q05q06.normalizedCanonical.coexistenceInteractions,
      limCat
    ),
    k05PmlEntriesCount: k05.pml.entries.length,
    k05PmlEntries: k05.pml.entries.map((e) => {
      const er = e as unknown as Rec;
      const origState = asRec(er.originalState);
      const resState = asRec(er.resultingState);
      const appliedMod = asRec(er.appliedModification);
      const resResidual = asRec(er.residualState);
      return {
        id: er.modificationId,
        mech: er.mechanism,
        target: stripPrefix(asRec(er.targetEntity)?.id),
        prop: er.targetProperty ?? origState?.targetProperty ?? null,
        origClass: origState?.qualitativeClass ?? null,
        origStatus: origState?.status ?? null,
        resClass: resState?.qualitativeClass ?? null,
        resStatus: resState?.status ?? null,
        resConds: resState?.activeConditions ?? [],
        summary: appliedMod?.summary ?? null,
        residualConstraints: resResidual?.residualConstraints ?? [],
      };
    }),
    k05NeechaBhangaAudit: stripBookkeepingObject(k05.neechaBhangaAudit, limCat),
    k05ConfigurationIntegrityRecordsRestored: k05.configurationIntegrityRecords.map(
      (r) => stripBookkeepingObject(r, limCat) as Rec
    ),
    k05MechanismsCatalogRestored: {
      independentContributionsI02: stripBookkeepingObject(k05.independentContributionRecords, limCat),
      reinforcementsI03: stripBookkeepingObject(k05.reinforcementRecords, limCat),
      attenuationsI04: stripBookkeepingObject(k05.attenuationRecords, limCat),
      cancellationsVsCompensationsI05I06: stripBookkeepingObject(
        k05.cancellationVsCompensationRecords,
        limCat
      ),
      transformationsI07: stripBookkeepingObject(k05.transformationRecords, limCat),
      limitationsI08: stripBookkeepingObject(k05.limitationRecords, limCat),
      conditionalActivationsI09: stripBookkeepingObject(k05.conditionalActivationRecords, limCat),
      dependencyTransmissionsI10: stripBookkeepingObject(k05.dependencyTransmissionRecords, limCat),
      synergiesI11: stripBookkeepingObject(k05.synergyRecords, limCat),
      saturationsI12: stripBookkeepingObject(k05.saturationRecords, limCat),
      degreeSensitivityRecords: stripBookkeepingObject(k05.degreeSensitivityRecords, limCat),
      entityStateTransitionsByEntity: compactEntityStates,
      emergentConfigurations: stripBookkeepingObject(k05.emergentConfigurations, limCat),
      unresolvedRequirements: stripBookkeepingObject(k05.unresolvedRequirements, limCat),
    },
  };

  // Conflicts & Reconciliation
  const k07 = k01ToK07.k07Conflict;
  const conflictsAndReconciliation: NatalDedupDocument['conflictsAndReconciliation'] = {
    totalCirs: k07.cirRecords.length,
    fourAxisStatusDistribution: k07.fourAxisStatusDistribution as unknown as Rec,
    activeNcsFingerprints: Object.values(k07.natalConflictSignature?.fingerprints ?? {}).filter(
      (f) => Boolean(asRec(f)?.active)
    ) as unknown as Rec[],
    cirRecords: k07.cirRecords.map((c) => {
      const cr = c as unknown as Rec;
      const rat = asRec(cr.structuredRationale);
      const ivs = asRec(cr.intensityVsSignificance);
      return {
        id: cr.conflictId,
        family: cr.primaryConflictFamily,
        relClass: cr.relationshipClass,
        prop: cr.propositionRef,
        subjects: asArr<string>(cr.subjects).map(stripPrefix),
        poleA: rat?.sideASummary ?? null,
        poleB: rat?.sideBSummary ?? null,
        significance: ivs?.structuralSignificance ?? null,
        status: cr.reconciliationStatus,
        reconciliationRefs: cr.reconciliationRefs ?? [],
      };
    }),
    reconciliationRecords: k07.reconciliationExecutionRecords.map((r) => {
      const rr = r as unknown as Rec;
      return {
        id: rr.id,
        cirRef: rr.conflictRef,
        mechId: rr.mechanismId,
        mechName: rr.mechanismName,
        status: rr.executionStatus,
        rationale: rr.rationale,
      };
    }),
    conflictResolutionMatrixRestored: k07.conflictResolutionMatrix.map(
      (m) => stripBookkeepingObject(m, limCat) as Rec
    ),
    conflictClusters: stripBookkeepingObject(k07.conflictDependencyGraph?.clusters, limCat),
    unreconcilableDiscrepancies: stripBookkeepingObject(
      k07.unreconcilableComputationalDiscrepancies,
      limCat
    ),
    residualCandidateProbes: stripBookkeepingObject(k07.residualCandidateProbes, limCat),
  };

  // Deliverability & All 9 Domains
  const responsibilities = k08.planetaryResponsibilityProfiles.map((r) => {
    const baseConstraints = new Set(r.operatingConstraints.residualConstraints);
    const dedupConstraintRefs = r.constrainingMechanismRefs.filter((ref) => {
      if (baseConstraints.has(ref)) return false;
      if (
        ref.startsWith('lord_residual:') &&
        baseConstraints.has(ref.slice('lord_residual:'.length))
      ) {
        return false;
      }
      return true;
    });
    return {
      id: r.responsibilityId,
      subject: r.subject,
      kind: r.responsibilityKind,
      targetFn: r.targetFunctionRef,
      house: r.governedHouseNumber,
      method: r.methodology,
      orientation: r.orientation,
      status: r.deliverabilityStatus,
      constraints: r.operatingConstraints.residualConstraints,
      d9Corrob: r.divisionalCorroboration.corroborationKind ?? null,
      supportRefs: r.supportingMechanismRefs,
      constraintRefs: dedupConstraintRefs,
      altRefs: r.alternativePathwayRefs,
    };
  });

  const pathways = k08.functionalExpressionPathways.map((p) => ({
    id: p.id,
    targetFn: p.targetFunctionRef,
    prop: p.propositionRef,
    method: p.methodologyRef,
    archKind: p.architectureKind,
    orientation: p.orientation,
    qualStatus: p.qualificationStatus,
    delivStatus: p.deliverabilityStatus,
    participants: p.participantRefs.map(stripPrefix),
    mandatory: p.mandatoryComponentRefs.map(stripPrefix),
    optional: p.optionalComponentRefs.map(stripPrefix),
    alt: p.alternativeComponentRefs.map(stripPrefix),
    sharedDeps: p.sharedDependencyRefs.map(stripPrefix),
    verification: p.verificationStatus,
  }));

  const deliverabilityAndDomains: NatalDedupDocument['deliverabilityAndDomains'] = {
    activeFingerprints: (k08.natalDeliverabilitySignature?.fingerprints ?? []).filter(
      (f) => f.active
    ) as unknown as Rec[],
    prerequisiteLedger: stripBookkeepingObject(k08.prerequisiteLedger.records, limCat),
    bottlenecks: stripBookkeepingObject(k08.bottlenecks, limCat),
    responsibilitiesCount: responsibilities.length,
    planetaryResponsibilities: responsibilities,
    pathwaysCount: pathways.length,
    allFunctionalExpressionPathwaysUntruncated: pathways,
    domainDeliverabilityAll9: Object.fromEntries(
      K08_DOMAIN_IDS.map((domId) => {
        const d = k08.domainDeliverability[domId];
        return [
          domId,
          {
            status: d.functionalDeliverabilitySummary,
            resilienceNote: d.structuralResilienceNote,
            supportingRefs: d.supportingArchitectureRefs,
            constrainingRefs: d.constrainingArchitectureRefs,
            criticalDepRefs: d.criticalDependencyRefs,
            k06OverlapDomains: d.k06OverlapDomains,
            subfunctions: d.subfunctions.map((sf) => ({
              id: sf.subfunctionId,
              label: sf.label,
              houses: sf.primaryHouses,
              status: sf.deliverabilityStatus,
              possibility: sf.possibilitySupport,
              support: sf.supportChannelSummary,
              constraint: sf.constraintChannelSummary,
              disclaimerRefs: limCat.internMany(sf.disclaimers),
            })),
          },
        ];
      })
    ),
    domainPlanetMatrix: stripBookkeepingObject(k08.domainPlanetMatrix, limCat),
    potentialDeliverabilityMatrix: stripBookkeepingObject(
      k08.potentialDeliverabilityMatrix,
      limCat
    ),
    pathwayOverlaps: stripBookkeepingObject(k08.pathwayOverlaps, limCat),
    dependencyConcentrations: stripBookkeepingObject(k08.dependencyConcentrations, limCat),
    stressTestScenarios: stripBookkeepingObject(k08.stressTestScenarios, limCat),
    competingAxesPreserved: stripBookkeepingObject(
      k08.natalDeliverabilitySignature?.competingAxesPreserved,
      limCat
    ),
    residualLimitations: limCat.internMany(
      k08.natalDeliverabilitySignature?.residualLimitations
    ),
  };

  // Complete Natal K10 Adjudication
  const findingCatalog: Record<string, Rec> = {};
  const internK10Finding = (f: unknown): string => {
    const fr = f as Rec;
    const id = String(fr.id);
    if (!findingCatalog[id]) {
      findingCatalog[id] = {
        src: fr.sourceModule,
        cat: fr.outputCategory,
        pol: fr.polarity,
        subj: stripPrefix(fr.subjectRef),
        obs: fr.observation,
        trust: fr.trustCeiling,
        prov: fr.isProvisional,
      };
    }
    return id;
  };

  const natalK10Complete: NatalDedupDocument['natalK10Complete'] = {
    k10Hash: k10Full.k10Hash,
    summaryCounts: k10Full.summaryCounts as unknown as Rec,
    propositionsCount: k10Full.propositionResults.length,
    propositions: k10Full.propositionResults.map((pr) => ({
      id: pr.proposition.propositionId,
      kind: pr.proposition.propositionKind,
      dom: pr.proposition.domain,
      title: pr.proposition.title,
      initVerdict: pr.verdict.initialProposedVerdict,
      adjVerdict: pr.verdict.adjudicatedVerdict,
      changedByRefine: pr.verdict.verdictChangedFromInitial,
      sufficiencyTier: pr.sufficiencyLedger.overallSufficiencyTier,
      lineageDedup: {
        raw:
          pr.lineageDedupAudit.rawSupportingClaimCount +
          pr.lineageDedupAudit.rawConstrainingClaimCount,
        indepSupport: pr.lineageDedupAudit.independentSupportingUnitCount,
        indepConstraint: pr.lineageDedupAudit.independentConstrainingUnitCount,
        indepMod: pr.lineageDedupAudit.independentModifyingUnitCount,
        collapsed: pr.lineageDedupAudit.collapsedDuplicateCount,
        note: pr.lineageDedupAudit.summaryNote,
      },
      findingIds: pr.rawFindings.map(internK10Finding),
      failedOrConditionalPrereqs: pr.prerequisiteNodes
        .filter((p) => p.qualificationStatus !== 'satisfied')
        .map((p) => ({
          label: p.label,
          status: p.qualificationStatus,
          role: p.role,
          reason: p.blockingReason ?? null,
        })),
      contradictions: pr.contradictions.map((c) => ({
        fam: c.conflictFamily,
        sideA: c.sideAFindingRefs,
        sideB: c.sideBFindingRefs,
        authA: c.sideAHighestAuthority,
        authB: c.sideBHighestAuthority,
        outcome: c.resolutionOutcome,
        note: c.authorityDifferentialNote,
      })),
      challenges: pr.counterAnalysisChallenges.map((ch) => ({
        cat: ch.category,
        sev: ch.severity,
        outcome: ch.challengeOutcome,
        floor: ch.impactedVerdictFloor,
        rationale: ch.rationale,
      })),
      sufficiencyDimensions: Object.fromEntries(
        Object.entries(pr.sufficiencyLedger.dimensions).map(([dk, dv]) => [dk, dv.status])
      ),
      followUpGaps: pr.verdict.followUpGapRequests.map((g) => ({
        kind: g.gapKind,
        prio: g.priority,
        tool: g.recommendedToolOrData,
        rationale: g.rationale,
      })),
      summary: pr.verdict.adjudicationSummary,
    })),
    k10FindingCatalog: findingCatalog,
  };

  const fullNatalCompact: NatalDedupDocument = {
    epistemicAndConventions,
    chartFoundation,
    relationalAndStructural,
    configurationsAndModifications,
    conflictsAndReconciliation,
    deliverabilityAndDomains,
    natalK10Complete,
    sharedCatalogs: {
      limitationsAndCaveats: limCat.toObject(),
      notesAndConstraints: noteCat.toObject(),
      repeatedProse: {},
    },
  };

  fullNatalCompact.sharedCatalogs.repeatedProse = internRepeatedProse(
    fullNatalCompact as unknown as Rec,
    'S',
    26
  );

  return fullNatalCompact;
}

/**
 * Builds canonical `Dedup Form A` Temporal JSON (`TemporalDedupDocument`) directly from a
 * `ChartIntelligenceEngineResult` without duplicating Natal data and without holding all 9
 * domain `T06–T08` raw bundles simultaneously in memory.
 */
export function buildTemporalDedupDocument(
  tempEngine: ChartIntelligenceEngineResult,
  options?: { natalBundle?: ChartIntelligenceNatalBundle | null }
): TemporalDedupDocument {
  const natalSource = options?.natalBundle ?? tempEngine;
  const k01ToK07 = natalSource.k01ToK07;
  const q07q08 = natalSource.q07q08;
  const k08 = tempEngine.k08 ?? natalSource.k08;
  const t01 = tempEngine.t01;
  const t02 = tempEngine.t02;
  const t03 = tempEngine.t03;
  const t04 = tempEngine.t04;
  const t05 = tempEngine.t05;
  const k09 = tempEngine.k09;

  if (!k01ToK07 || !q07q08 || !k08 || !k09 || !t01 || !t02 || !t03 || !t04 || !t05) {
    throw new Error(
      `buildTemporalDedupDocument: incomplete ChartIntelligenceEngineResult for profile "${natalSource.profileId}" (targetDate=${tempEngine.targetDateIso})`
    );
  }

  const tLimCat = new RefCatalog('TL');
  const t06MethodCatalog: Record<string, Rec> = {};
  const crossDomainSummaryTable: Rec[] = [];
  const byDomain: Record<string, Rec> = {};

  // Evaluate T06-T08 domain-by-domain cleanly (reusing tempEngine.t06..t08 when already computed for the domain)
  for (const domId of K08_DOMAIN_IDS as readonly K08DomainId[]) {
    const reuseEngineDom = Boolean(
      tempEngine.t06 &&
        tempEngine.t07 &&
        tempEngine.t08 &&
        tempEngine.t08.domain === domId
    );

    const t06 = reuseEngineDom
      ? tempEngine.t06!
      : evaluateT06ConvergenceEngine({
          k01ToK07,
          k08Complete: k08,
          k09Chronology: k09,
          t01Foundation: t01,
          t02Period: t02,
          t03Transit: t03,
          t04Activation: t04,
          t05Dynamic: t05,
          domainId: domId,
          propositionRef: `domain:${domId}`,
        });

    const t07 = reuseEngineDom
      ? tempEngine.t07!
      : evaluateT07WindowsAndPursuit({
          k01ToK07,
          k08Complete: k08,
          t01Foundation: t01,
          t02Period: t02,
          t03Transit: t03,
          t04Activation: t04,
          t05Dynamic: t05,
          t06Convergence: t06,
          domainId: domId,
          propositionRef: `domain:${domId}`,
        });

    const t08 = reuseEngineDom
      ? tempEngine.t08!
      : evaluateT08TemporalAdjudication({
          k01ToK07,
          q07q08,
          k08Complete: k08,
          k09Chronology: k09,
          t01Foundation: t01,
          t02Period: t02,
          t03Transit: t03,
          t04Activation: t04,
          t05Dynamic: t05,
          t06Convergence: t06,
          t07Windows: t07,
          domainId: domId,
          propositionRef: `prop_temporal:${domId}`,
          asOfEvaluationDateIso: tempEngine.targetDateIso,
          evaluationMode: 'blind_predictive',
        });

    for (const m of t06.methodRegistry ?? []) {
      if (!t06MethodCatalog[m.methodId]) {
        t06MethodCatalog[m.methodId] = {
          displayName: m.displayName,
          clockId: m.clockId,
          maturityLevel: m.maturityLevel,
          lineageCluster: m.lineageClusterId ?? null,
        };
      }
    }

    crossDomainSummaryTable.push({
      domain: domId,
      mccdVerdict: t06.multiClockDossierMCCD?.verdict ?? null,
      eprLadder: t07.eventPropositionEPR?.ladderLevel ?? null,
      aprMode: t07.actionPropositionAPR?.actionMode ?? null,
      candidateWindows: t07.candidateWindows.length,
      blockedPathways: t07.blockedPathways.length,
      t08Class: t08.conclusionClass,
      t08Verdict:
        t08.atidDossier?.AT16_conclusionClassificationAndVerdict?.primaryVerdict ?? null,
      precisionCeiling: t08.precisionCeiling,
      wCore: t06.multiClockDossierMCCD?.supportingWCoreTimeInterval ?? null,
    });

    const paitRaw = t07.pursuitAlignmentPAIT as unknown as Rec | null | undefined;
    const paitClean = paitRaw
      ? {
          paitId: paitRaw.paitId,
          tenDimensions: paitRaw.tenDimensions,
          strategicWindowIds: asArr<Rec>(paitRaw.strategicWindows).map((w) => w.windowId),
          tacticalWindowIds: asArr<Rec>(paitRaw.tacticalWindows).map((w) => w.windowId),
          recommendedModes: paitRaw.recommendedPursuitModes ?? null,
          actionPosture: paitRaw.actionPostureSummary ?? null,
        }
      : null;

    const k10Prop = t08.k10Bundle?.propositionResults?.[0] ?? null;

    byDomain[domId] = {
      t06Convergence: {
        mccd: stripBookkeepingObject(t06.multiClockDossierMCCD, tLimCat),
        evaluatedWindows: t06.evaluatedWindows.map((w) => {
          const wr = w as unknown as Rec;
          return {
            methodId: wr.methodId,
            polarity: wr.polarity,
            mandatoryExcl: wr.isMandatoryExclusion,
            start: wr.startUtcIso,
            endExcl: wr.endUtcExclusiveIso,
            rationale: wr.rationale ?? wr.summary ?? null,
          };
        }),
        pairwiseAssessments: t06.pairwiseAssessments.map((pa) => {
          const pr = pa as unknown as Rec;
          return {
            a: pr.methodA,
            b: pr.methodB,
            type: pr.convergenceType ?? pr.relationship ?? null,
            sharedWindow: pr.sharedWindow ?? null,
            noteRef: tLimCat.intern(pr.note ?? pr.rationale),
          };
        }),
        divergences: stripBookkeepingObject(t06.divergences, tLimCat),
        lomo: stripBookkeepingObject(t06.leaveOneMethodOutLOMO, tLimCat),
        loco: stripBookkeepingObject(t06.leaveOneClockOrClusterOutLOCO, tLimCat),
      },
      t07WindowsAndPursuit: {
        epr: stripBookkeepingObject(t07.eventPropositionEPR, tLimCat),
        apr: stripBookkeepingObject(t07.actionPropositionAPR, tLimCat),
        candidateWindows: t07.candidateWindows.map((w) => {
          const wr = w as unknown as Rec;
          return {
            id: wr.windowId,
            kind: wr.windowKind,
            scale: wr.horizonScale,
            pathway: wr.pathwayLabel ?? wr.pathwayId,
            start: wr.startUtcIso,
            endExcl: wr.endUtcExclusiveIso,
            days: wr.durationDays,
            status: wr.qualificationStatus,
            ladder: wr.activationLadder,
            support: wr.supportingBasis ?? wr.supportingClockRefs ?? [],
            gates: wr.constrainingGates ?? wr.blockingFactors ?? [],
          };
        }),
        blockedPathways: t07.blockedPathways.map((bp) => {
          const br = bp as unknown as Rec;
          return {
            pathway: br.pathwayLabel ?? br.pathwayId,
            reason: br.blockedReason ?? br.blockingReason ?? null,
            gates: br.gatingPrerequisites ?? br.failedPrerequisiteRefs ?? [],
          };
        }),
        windowComparisons: stripBookkeepingObject(t07.windowComparisons, tLimCat),
        pait: paitClean,
        muhurtaAssessment: stripBookkeepingObject(t07.muhurtaAssessment, tLimCat),
      },
      t08Adjudication: {
        t08Hash: t08.t08Hash,
        evalMode: t08.evaluationMode,
        asOfDate: t08.asOfEvaluationDateIso,
        conclusionClass: t08.conclusionClass,
        primaryVerdict:
          t08.atidDossier?.AT16_conclusionClassificationAndVerdict?.primaryVerdict ??
          k10Prop?.verdict.adjudicatedVerdict ??
          null,
        precisionCeiling: t08.precisionCeiling,
        uncertainty8D: t08.uncertainty8D,
        threeRobustCores: stripBookkeepingObject(t08.threeRobustCores, tLimCat),
        sensitivityFamilies: t08.sensitivityFamilies.map((sf) => ({
          id: sf.familyId,
          status: sf.stabilityStatus,
          shiftsCeiling: sf.shiftsPrecisionCeiling,
          preservesGates: sf.preservesMandatoryGates,
          rationale: sf.rationale,
        })),
        nonEventAssessment: stripBookkeepingObject(t08.nonEventAssessment, tLimCat),
        baselineAndAblation: stripBookkeepingObject(t08.baselineAndAblation, tLimCat),
        tmr16OpsCount: t08.tmr16Operations?.length ?? 0,
        prospectiveReg:
          (t08.prospectiveRegistrationPayload as unknown as Rec | undefined)?.registrationStatus ??
          'pre_registered',
        epistemicNoticeRefs: tLimCat.internMany(t08.epistemicNotices),
        k10Summary: k10Prop
          ? {
              init: k10Prop.verdict.initialProposedVerdict,
              fin: k10Prop.verdict.adjudicatedVerdict,
              changed: k10Prop.verdict.verdictChangedFromInitial,
              sufficiencyTier: k10Prop.sufficiencyLedger.overallSufficiencyTier,
              summary: k10Prop.verdict.adjudicationSummary,
              gaps: k10Prop.verdict.followUpGapRequests.map((g) => ({
                kind: g.gapKind,
                prio: g.priority,
                rationale: g.rationale,
              })),
            }
          : null,
      },
    };
  }

  const t04PrereqSchema = Object.fromEntries(
    asArr<Rec>(t04.activationRecords[0]?.prerequisites).map((p) => [
      String(p.family).slice(0, 4),
      { family: p.family, role: p.role },
    ])
  );

  const fullTemporalCompact: TemporalDedupDocument = {
    epistemicAndNatalReference: {
      schemaVersion: 'full_temporal_intelligence.v1',
      targetDateIso: tempEngine.targetDateIso,
      targetUtcIso: tempEngine.targetUtcIso,
      natalReference: {
        profileId: natalSource.profileId,
        natalCacheIdentityHash: natalSource.natalCacheIdentityHash,
        bridgeStatus: natalSource.bridge.bridgeReport.bridgeStatus,
        ascendantSign: natalSource.k01ToK07.k02State.ascendantConditionProfile.vedicD1.sign ?? null,
        note: 'Zero natal placement, Shadbala, Yoga, K08 responsibility, or K10 payload duplication; resolve entity/responsibility/pathway IDs against Full Natal.',
      },
      temporalCacheIdentityHash: tempEngine.temporalCacheIdentityHash,
      provenanceAndEphemeris: (tempEngine.t01ToT08Provenance ?? {}) as unknown as Rec,
      deferredMechanismsT03: stripBookkeepingObject(t03.deferredMechanisms, tLimCat) as Rec[] | undefined,
      epistemicLocksOnce: {
        canonicalUniversalActivationScore: null,
        canonicalUniversalDomainScore: null,
        canonicalConvergenceScore: null,
        canonicalEventProbability: null,
        canonicalUniversalConfidenceScore: null,
        compositeAuthorized: false,
        probabilityAuthorized: false,
        empiricalStatus: 'not_validated',
        natalNonCreationEnforced: true,
      },
    },
    chronologyAndPeriodsT01T02K09: {
      timebase: stripBookkeepingObject(t01.timebase, tLimCat),
      atigSummaryRestored: {
        natalImmutabilityVerified: t01.atig.natalImmutabilityVerified,
        nodeCountByLayer: t01.atig.nodeCountByLayer,
        edgeCountByLayer: t01.atig.edgeCountByLayer,
        deduplicatedAliasCount: t01.atig.deduplicatedAliasCount,
      },
      boundaryEventsRestored: stripBookkeepingObject(t01.boundaryEvents, tLimCat),
      activeStack: t02.activeStack,
      activeIntervals: t02.activeIntervals.map((iv) => ({
        id: iv.intervalId,
        level: iv.hierarchyLevel,
        lord: iv.lord,
        start: iv.startUtc,
        endExcl: iv.endUtcExclusive,
        progress: roundNum(iv.progressFractionAtTarget, 4),
      })),
      upcomingTransitions: k09.transitions,
      clockRegistry: k09.clockRegistry.map((c) => {
        const cr = c as unknown as Rec;
        return {
          id: cr.clockId,
          label: cr.methodologyName ?? cr.label ?? null,
          available: Boolean(cr.available ?? cr.active),
        };
      }),
      tpapProfiles: t02.tpapProfiles.map((tp) => {
        const tpr = tp as unknown as Rec;
        return {
          id: tpr.tpapId,
          planet: tpr.planet,
          activeLevels: tpr.activeLevels,
          intervalIds: tpr.intervalIds,
          scaleRoles: tpr.scaleRoles,
          respDelivs: asArr<Rec>(tpr.perResponsibilityDeliverabilities).map((r) => ({
            respId: r.responsibilityId ?? null,
            fnRef: r.targetFunctionRef,
            kind: r.responsibilityKind,
            k08Status: r.k08Status,
          })),
          dedupDistinctMechCount: tpr.deduplicatedDistinctMechanismCount,
        };
      }),
      periodLordDossiers: k09.periodLordDossiers.map((d) => ({
        planet: d.planet,
        activeAtLevels: d.activeAtLevels,
        temporalAuthority: d.temporalAuthority,
        residualConstraintRefs: tLimCat.internMany(d.residualConstraints),
      })),
      coPeriodInteractions: t02.coPeriodInteractions.map((cpi) => {
        const cr = cpi as unknown as Rec;
        return {
          high: cr.higherLevel,
          low: cr.lowerLevel,
          highLord: cr.higherLord,
          lowLord: cr.lowerLord,
          selfPeriod: cr.isSamePlanetSelfPeriod,
          types: cr.interactionTypes,
          orientation: cr.orientation,
          sharedHouses: cr.sharedHouseNumbers,
          sharedConfigs: asArr<string>(cr.sharedConfigurationIds).map(stripPrefix),
          rationales: cr.rationales ?? (cr.rationale ? [cr.rationale] : []),
        };
      }),
      deduplicationAudit: t02.deduplicationAudit,
      pac: roundNum(t02.periodAuthorityConcentrationPac, 4),
      structuralSignatures: t02.structuralSignatures,
      structuralTurnover: t02.structuralTurnover,
      preservedResidualConstraints: tLimCat.internMany(t02.preservedResidualConstraints),
      dossierCollectionIndexPP01ToPP20: t02.dossierCollectionIndexPP01ToPP20,
    },
    transitsT03K09: {
      bodiesAtTarget: stripBookkeepingObject(t03.transitBodiesAtTarget, tLimCat),
      retrogradeEpisodes: stripBookkeepingObject(t03.retrogradeEpisodes, tLimCat),
      contacts: t03.contacts.map((c) => {
        const cr = c as unknown as Rec;
        const pers = cr.persistence as Rec | undefined;
        return {
          trPlanet: cr.transitingPlanet,
          natalTarget: stripPrefix(cr.natalTargetRef),
          natalLonDeg: roundNum(cr.natalTargetLonDeg, 4),
          code: cr.interactionCode,
          targetDeg: cr.targetAngleDeg,
          orbLimitDeg: cr.orbLimitDeg,
          sepDeg: roundNum(cr.currentAngularSepDeg, 4),
          orbOffsetDeg: roundNum(cr.currentOrbOffsetDeg, 4),
          withinOrb: cr.withinOrbAtTarget,
          phase: cr.phaseAtTarget,
          speedDegDay: roundNum(cr.relativeSpeedDegPerDay, 4),
          velStatus: cr.velocityStatus,
          tradition: cr.tradition ?? 'vedic_parashari',
          aspectDoctrine: cr.aspectDoctrine ?? null,
          wholeSignDrishtiActive: cr.wholeSignDrishtiActive === true,
          wholeSignHouseOffset: typeof cr.wholeSignHouseOffset === 'number' ? cr.wholeSignHouseOffset : null,
          directedForwardAngleDeg: typeof cr.directedForwardAngleDeg === 'number' ? cr.directedForwardAngleDeg : null,
          degreeOrbActive: cr.degreeOrbActive === true,
          aspectLabel: typeof cr.aspectLabel === 'string' ? cr.aspectLabel : null,
          multiPassCount: typeof cr.multiPassRecurrenceCount === 'number' ? cr.multiPassRecurrenceCount : 0,
          persistence: pers
            ? {
                durationHoursInOrb: roundNum(pers.durationHoursInOrb, 1),
                uninterruptedSpanHours: roundNum(pers.uninterruptedSpanHours, 1),
                gapCount: typeof pers.gapCount === 'number' ? pers.gapCount : 0,
              }
            : null,
          passes: asArr<Rec>(cr.passes).map((p) => ({
            start: p.startUtcIso ?? p.windowStartUtcIso ?? null,
            exact: p.peakUtcIso ?? p.exactUtcIso ?? null,
            end: p.endUtcExclusiveIso ?? p.windowEndUtcExclusiveIso ?? null,
            contactKind: p.contactKind ?? null,
            peakOrbDeg: roundNum(p.peakOrbOffsetDeg, 2),
            passNumber: typeof p.passNumber === 'number' ? p.passNumber : null,
            totalPasses: typeof p.totalPassesInEpisode === 'number' ? p.totalPassesInEpisode : null,
            retro: p.retrogradeDuringPass === true,
            dir: p.direction ?? p.stationDirection ?? (p.retrogradeDuringPass ? 'Rx' : 'D'),
          })),
        };
      }),
      forwardMilestones: extractForwardTransitMilestones(
        tempEngine.targetDateIso,
        t03.ephemerisSeries.nodeConvention === 'true' ? 'true' : 'mean'
      ),
      ashtakavargaBindings: t03.ashtakavargaBindings.map((b) => {
        const br = b as unknown as Rec;
        return {
          planet: br.planet,
          sign: br.transitSignName,
          bav: br.bavBindus,
          sav: br.savTotalBindus,
          contributors: asArr(br.contributorPlanetsPresent),
          status: br.dataStatus,
        };
      }),
      natalSusceptibilities: stripBookkeepingObject(t03.natalSusceptibilities, tLimCat),
      periodAlignments: stripBookkeepingObject(t03.periodAlignments, tLimCat),
    },
    activationT04K09: {
      stageOrderExecuted: t04.stageOrderExecuted,
      dependencyGraphSummary: {
        nodeCount: t04.activationDependencyGraph.nodeCount,
        edgeCount: t04.activationDependencyGraph.edgeCount,
        sccComponents: t04.activationDependencyGraph.sccComponentsDetected.map((s) =>
          s.map(stripPrefix)
        ),
        cyclicNonAmpEnforced: t04.activationDependencyGraph.cyclicNonAmplificationEnforced,
      },
      prerequisiteSchemaOnce: t04PrereqSchema,
      activationRecords: t04.activationRecords.map((r) => {
        const rr = r as unknown as Rec;
        return {
          id: rr.activationId,
          subj: stripPrefix(rr.subjectRef),
          type: rr.subjectType,
          status: rr.activationStatus,
          expr: rr.expressionResult,
          blockedNaive: Boolean(rr.blockedNaiveContactOnly),
          blockedPeriodOnly: Boolean(rr.blockedPeriodOwnershipOnly),
          prereqs: Object.fromEntries(
            asArr<Rec>(rr.prerequisites).map((p) => [String(p.family).slice(0, 4), p.value])
          ),
        };
      }),
      orderedModifications: t04.orderedInteractionsAndModifications.map((m) => {
        const mr = m as unknown as Rec;
        return {
          stage: mr.stage,
          target: stripPrefix(mr.targetRef),
          cls: mr.interactionClass,
          dist: mr.distinctionKind,
          supp: asArr<string>(mr.supportingImpactRefs).map(stripPrefix),
          cons: asArr<string>(mr.constrainingImpactRefs).map(stripPrefix),
          rationale: mr.rationale,
        };
      }),
      ytap: stripBookkeepingObject(t04.yogaTemporalProfilesYTAP, tLimCat),
      dtap: stripBookkeepingObject(t04.doshaTemporalProfilesDTAP, tLimCat),
      tfep: t04.temporalFunctionalPathwaysTFEP.map((p) => {
        const pr = p as unknown as Rec;
        return {
          target: stripPrefix(pr.targetRef ?? pr.pathwayRef),
          ori: pr.orientation ?? null,
          status: pr.activationStatus ?? null,
          suppRefs: asArr<string>(pr.supportingRefs),
          consRefs: asArr<string>(pr.constrainingRefs),
          note: pr.residualNote ?? pr.summary ?? null,
        };
      }),
      emergentStructuresES: stripBookkeepingObject(t04.emergentStructuresES, tLimCat),
      residualRecordsTR: asArr<Rec>(t04.residualRecordsTR).map((tr) => {
        const rem = asArr<string>(tr.remainingConstraintRefs);
        const unres = asArr<string>(tr.unresolvedConditions);
        const same = JSON.stringify(rem) === JSON.stringify(unres);
        return stripBookkeepingObject(
          {
            residualId: tr.residualId,
            code: tr.code,
            targetRef: stripPrefix(tr.targetRef),
            remainingSupportRefs: tr.remainingSupportRefs,
            remainingConstraintRefs: rem,
            ...(same ? { unresolvedSameAsRemaining: true } : { unresolvedConditions: unres }),
            summary: tr.summary,
          },
          tLimCat
        );
      }),
      k09ConfigActivations: stripBookkeepingObject(k09.configurationActivations, tLimCat),
      k09DepActivations: stripBookkeepingObject(k09.dependencyActivations, tLimCat),
    },
    dynamicDomainsT05K09: {
      horizonStartUtcIso: t05.horizonStartUtcIso,
      horizonEndUtcExclusiveIso: t05.horizonEndUtcExclusiveIso,
      phasesEqualRawDashaBoundaries: t05.phasesEqualRawDashaBoundaries,
      spansAcrossDashaBoundariesCount: t05.spansAcrossDashaBoundariesCount,
      splitsWithinSingleDashaCount: t05.splitsWithinSingleDashaCount,
      activeTemporalFingerprints: (k09.fingerprints ?? []).filter((f) => f.active),
      domainsAll9: Object.fromEntries(
        K08_DOMAIN_IDS.map((domId) => {
          const dp = t05.domainProfiles[domId];
          const k09d = k09.domainTemporalMatrix.domains[domId];
          return [
            domId,
            {
              natalBaseline: k08.domainDeliverability[domId].functionalDeliverabilitySummary,
              dynamicQualification: k09d?.dynamicTemporalQualification ?? null,
              ddCodes: dp.ddDescriptorCodes ?? [],
              supportChannelTS: stripBookkeepingObject(dp.temporalSupportArchitecture, tLimCat),
              constraintChannelTC: stripBookkeepingObject(dp.temporalConstraintArchitecture, tLimCat),
              emphasis: stripBookkeepingObject(dp.emphasisProfile, tLimCat),
              intensity: stripBookkeepingObject(dp.intensityProfile, tLimCat),
              momentum: stripBookkeepingObject(dp.momentumProfile, tLimCat),
              resilience: stripBookkeepingObject(dp.resilienceProfile, tLimCat),
              k09Overlay: k09d
                ? {
                    activeSupportSignals: k09d.activeSupportSignals,
                    activeConstraintSignals: k09d.activeConstraintSignals,
                    activeTransitInteractions: k09d.activeTransitInteractions,
                    subfunctionHighlights: k09d.subfunctionHighlights,
                  }
                : null,
              subfunctions: dp.dynamicFunctionalRecords.map((df) => {
                const dfr = df as unknown as Rec;
                return {
                  id: dfr.subfunctionId,
                  label: dfr.label,
                  dynStatus: dfr.dynamicStatus,
                  dfCodes: dfr.dfDescriptorCodes,
                  suppPathwayIds: dfr.activeSupportingPathwayRefs ?? [],
                  altPathwayIds: dfr.activeAlternativeBackupRefs ?? [],
                  consPathwayIds: dfr.activeConstrainingPathwayRefs ?? [],
                  blockingPrereqIds: dfr.blockingPrerequisiteRefs ?? [],
                };
              }),
            },
          ];
        })
      ),
      crossDomainInteractions: stripBookkeepingObject(t05.crossDomainInteractions, tLimCat),
      emergentPhasesELPR: stripBookkeepingObject(t05.emergentPhasesELPR, tLimCat),
      phaseTransitions: stripBookkeepingObject(t05.phaseTransitions, tLimCat),
      dynamicStructuralSignatureDTSS: stripBookkeepingObject(
        t05.dynamicStructuralSignatureDTSS,
        tLimCat
      ),
      k09ConflictReconciliationLedger: stripBookkeepingObject(
        k09.conflictReconciliationLedger,
        tLimCat
      ),
    },
    multiClockConvergenceAndAdjudicationAll9DomainsT06ToT08: {
      t06MethodCatalogOnce: t06MethodCatalog,
      crossDomainSummaryTable,
      byDomain,
    },
    sharedCatalogs: {
      limitationsNotesAndNotices: tLimCat.toObject(),
      repeatedProse: {},
    },
  };

  fullTemporalCompact.sharedCatalogs.repeatedProse = internRepeatedProse(
    fullTemporalCompact as unknown as Rec,
    'TS',
    26
  );

  return fullTemporalCompact;
}
