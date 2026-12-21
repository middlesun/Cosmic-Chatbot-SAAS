/**
 * Standalone Offline Experiment: Complete Full Chart Intelligence
 * (Full Natal Intelligence + Full Temporal Intelligence)
 *
 * Purpose:
 *   1. Sources directly from the authoritative computational engines
 *      (V2 `compiledChart.layerBMaster`, `K01–K10`, `Q01–Q08`, `K09`, `T01–T08` across all 9 domains)
 *      — NEVER from `NatalAnalyticalDigest` or persisted 16-slice exports.
 *   2. Restores every consequential astrological dataset omitted from `uncondensed_cl.json`
 *      (`K10` full adjudication, all 9 domains `T06–T08`, 60-rupa Shadbala + Ishta/Kashta + Bhavabala
 *      subcomponents, Pushkara/Mrityu Bhaga/Avasthas, Ashtakavarga 7x12 + reductions, all 16–17 Vargas
 *      + Vimshopaka 4 schemes, Panchadha Maitri, complete Vimshottari Mahadasha/Antardasha timeline,
 *      `K06` `structuralFindings` + fixed `tarjanCollectiveCores`, `K05` `configurationIntegrityRecords` +
 *      I02–I14/stateTransitions/degreeSensitivity, `K07` `conflictResolutionMatrix`, untruncated `K08`
 *      pathways & responsibilities, `T01` ATIG summary & boundaryEvents, and AstroWay extended datasets).
 *   3. Separately measures:
 *      - Raw engine baseline (`bundleFull + k10Full + k09 + t01..t05 + t06..t08 x 9`)
 *      - Existing 16-slice export (`uncondensed_cl` equivalent)
 *      - Existing `NatalAnalyticalDigest` + `TimingAnalyticalDigest`
 *      - Pass A: Pure structural deduplication & internal bookkeeping stripping (verbose keys kept)
 *      - Pass B: Deduplication + lossless canonical compact representation (saved to disk in full)
 *   4. Strictly offline, ZERO paid APIs, ZERO LLM calls, ZERO edits to production code/schemas.
 *
 * Run:
 *   npx tsx scripts/experiments/buildFullCiDeduplicated.ts
 */

import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';
import {
  buildAnalyticalKernelK03K04Bundle,
  evaluateDev07K08K09Pipeline,
  evaluateK05ToK07FromK04Bundle,
  evaluateQ01FromK07Bundle,
  evaluateQ02FromQ01AndK07,
  evaluateQ03Q04CombinedPackage,
  evaluateQ05Q06CombinedPackage,
  evaluateQ07Q08CombinedPackage,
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
} from '../../server/services/analyticalKernel';
import { evaluateK10Adjudication } from '../../server/services/analyticalKernel/k10RefineEngine';
import {
  buildAllNatalSlicesMap,
  CHART_INTELLIGENCE_BUNDLE_VERSION,
  projectChartIntelligenceSlice,
  runChartIntelligenceNatalPipeline,
  runChartIntelligenceTemporalStage,
  type ChartIntelligenceEngineResult,
  type ChartIntelligenceNatalBundle,
} from '../../server/services/chartIntelligence';
import { assembleChartDigests } from '../../server/services/workingNotes/digestAssembler';
import { getBenchmarkFixtureEntry } from '../../server/services/workingNotes/fixtureRegistry';
import {
  compileV2FoundationalChart,
  prepareLayerCAnalyticalInput,
  resolveCanonicalBirthInstant,
} from '../../server/services/v2Engine';

const TARGET_DATE_ISO = '2026-12-15';
const TARGET_UTC_ISO = `${TARGET_DATE_ISO}T12:00:00.000Z`;
const OUT_DIR = path.resolve(process.cwd(), 'scripts/experiments/output');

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

function utf8Bytes(v: unknown): number {
  return Buffer.byteLength(JSON.stringify(v), 'utf8');
}

function gzipBytes(v: unknown): number {
  return zlib.gzipSync(Buffer.from(JSON.stringify(v), 'utf8')).length;
}

function estimateTokens(bytes: number) {
  return {
    conservative_3_2_bpt: Math.round(bytes / 3.2),
    midpoint_3_5_bpt: Math.round(bytes / 3.5),
    charsDiv4_4_0_bpt: Math.round(bytes / 4.0),
    tokenizerNote: 'ESTIMATE_ONLY_NO_LOCAL_BPE_TOKENIZER',
  };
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

  size(): number {
    return this.items.length;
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
    const mapped = val.map((x) => stripBookkeepingObject(x, textCat)).filter((x) => x !== undefined);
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
    if ((k === 'limitations' || k === 'disclaimers' || k === 'epistemicNotices' || k === 'caveats') && textCat) {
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
function internRepeatedProse(root: Rec, prefix = 'S', minLen = 26): Record<string, string> {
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
  // Deterministic frequency-first interning so highest-frequency boilerplate gets shortest IDs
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
      return node.map((item) => replaceWalk(item));
    }
    if (node && typeof node === 'object') {
      const r = node as Rec;
      const out: Rec = {};
      for (const [k, v] of Object.entries(r)) {
        out[k] = replaceWalk(v, topKey === undefined ? k : '');
      }
      return out;
    }
    return node;
  };

  for (const [k, v] of Object.entries(root)) {
    if (!skipTopKeys.has(k)) {
      root[k] = replaceWalk(v, k);
    }
  }
  return cat.toObject();
}

/**
 * Computes full natal K10 propositions (Lagna anchor + all 9 domains + all CDR configs + all 9 planets)
 * so K10 is genuinely complete rather than restricted to 3 domains / 6 configs.
 */
function buildFullCharterK10Propositions(
  k01ToK07: AnalyticalKernelK01ToK07Bundle,
  k08: K08CompleteDeliverabilityResult
): K10Proposition[] {
  const props: K10Proposition[] = [];

  // 1. Lagna foundational proposition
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

  // 2. All 9 planetary functional delivery propositions
  for (const graha of ALL_9_GRAHAS) {
    const resps = k08.responsibilityProfilesByPlanet[graha] ?? [];
    const governed = Array.from(
      new Set(resps.map((r) => r.governedHouseNumber).filter((n): n is number => typeof n === 'number'))
    );
    const fnRefs = Array.from(new Set(resps.map((r) => r.targetFunctionRef)));
    const allConstrained = resps.length > 0 && resps.every((r) => r.deliverabilityStatus === 'constrained');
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

  // 3. ALL 9 life domain propositions (not just 3)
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
      initialProposedVerdict: profile.functionalDeliverabilitySummary === 'supported' ? 'established' : 'conditional',
      temporalExtensionSlot: null,
    });
  }

  // 4. ALL active/qualified/conditional Configuration Deliverability Records (no slice(0,6) truncation)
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
      initialProposedVerdict: cdr.formationValidity === 'qualified' ? 'established' : 'conditional',
      temporalExtensionSlot: null,
    });
  }

  return props;
}

function resolveFixtureEngine(fixtureKey: 'freeastroapi_chris4_v2' | 'astroway_chris4') {
  const entry = getBenchmarkFixtureEntry(fixtureKey);
  if (!entry) throw new Error(`Missing fixture ${fixtureKey}`);

  const t0 = performance.now();
  let natalBundle: ChartIntelligenceNatalBundle;
  if (entry.executionKind === 'saved_profile_bridge') {
    natalBundle = runChartIntelligenceNatalPipeline(entry.bridgeInput, {
      productionLean: false,
      laboratoryActive: true,
    });
  } else {
    const instant = resolveCanonicalBirthInstant(entry.canonicalInput);
    const compiled = compileV2FoundationalChart({
      instant,
      astroWayRaw: entry.layerA,
      options: {
        targetDateIso: TARGET_DATE_ISO,
        includeLocalModules: true,
        preferLocalAshtakavarga: true,
      },
    });
    const layerCInput = prepareLayerCAnalyticalInput(compiled);
    const k01ToK04 = buildAnalyticalKernelK03K04Bundle(layerCInput, {
      productionLean: false,
      laboratoryActive: true,
    });
    const k01ToK07 = evaluateK05ToK07FromK04Bundle(k01ToK04, {
      productionLean: false,
      laboratoryActive: true,
    });
    const q01 = evaluateQ01FromK07Bundle(k01ToK07, {
      productionLean: false,
      laboratoryActive: true,
    });
    const q02 = evaluateQ02FromQ01AndK07({
      k01ToK07Bundle: k01ToK07,
      q01Output: q01,
      productionLean: false,
      laboratoryActive: true,
    });
    const q03q04 = evaluateQ03Q04CombinedPackage(k01ToK07, q02, {
      q03Options: { productionLean: false, laboratoryActive: true },
      q04Options: { productionLean: false, laboratoryActive: true },
    });
    const q05q06 = evaluateQ05Q06CombinedPackage(
      k01ToK07,
      q02,
      q03q04.q03.diagnostic,
      q03q04.q04.diagnostic,
      { productionLean: false, laboratoryActive: true }
    );
    const q07q08 = evaluateQ07Q08CombinedPackage({
      k01ToK07Bundle: k01ToK07,
      q02Output: q02,
      q01Output: q01,
      q03Output: q03q04.q03.diagnostic,
      q04Output: q03q04.q04.diagnostic,
      q05q06Output: q05q06,
      options: { birthInstant: instant, productionLean: false, laboratoryActive: true },
    });
    const k08k09 = evaluateDev07K08K09Pipeline({
      k01ToK07Bundle: k01ToK07,
      q07q08Output: q07q08,
      options: { referenceDateIso: TARGET_DATE_ISO, productionLean: false, laboratoryActive: true },
    });

    natalBundle = {
      engineBundleVersion: CHART_INTELLIGENCE_BUNDLE_VERSION,
      profileId: fixtureKey,
      profileUpdatedAt: entry.capturedAtUtc,
      natalCacheIdentityHash: `bench_${fixtureKey}`,
      bridge: {
        bridgeReport: {
          bridgeStatus: 'full_canonical',
          sourceFormat: 'astroway_layer_a',
          ayanamsa: 'lahiri',
          ayanamsaDeg: compiled.layerBMaster.frames.vedicLahiri.data?.ayanamshaValueDegrees ?? null,
          nodeConvention:
            (compiled.layerBMaster.frames.vedicLahiri.data?.nodeType as 'mean' | 'true') ?? 'mean',
          canonicalStrengthStatus:
            (compiled.layerBMaster.canonicalStrength?.selectionPolicy as any)?.status ?? 'provider',
          houseFrameSupport: { wholeSign: true, sripati: true, placidusKp: true },
          missingInputs: [],
          caveats: [],
          datasetAvailability: {},
        } as unknown as ChartIntelligenceNatalBundle['bridge']['bridgeReport'],
        instant,
        compiledFoundationalChart: compiled,
      },
      compiledChart: compiled,
      layerCInput,
      k01ToK07,
      q01,
      q02,
      q03: q03q04.q03.diagnostic,
      q04: q03q04.q04.diagnostic,
      q05q06,
      q07q08,
      k08: k08k09.k08Deliverability,
      computedAtUtc: TARGET_UTC_ISO,
    };
  }
  const natalEngineMs = Number((performance.now() - t0).toFixed(2));

  const t1 = performance.now();
  const tempEngine = runChartIntelligenceTemporalStage(natalBundle, {
    targetDateIso: TARGET_DATE_ISO,
    targetUtcIso: TARGET_UTC_ISO,
    productionLean: false,
    laboratoryActive: true,
  });
  const tempStageMs = Number((performance.now() - t1).toFixed(2));

  // Full K10 Adjudication (all 9 domains, all 9 planets, Lagna, all CDR configs)
  const t2 = performance.now();
  const fullK10Props = buildFullCharterK10Propositions(natalBundle.k01ToK07!, natalBundle.k08!);
  const k10Full = evaluateK10Adjudication({
    k01ToK07: natalBundle.k01ToK07!,
    q07q08: natalBundle.q07q08!,
    k08Deliverability: natalBundle.k08!,
    propositions: fullK10Props,
    maxFollowUpGapsPerProposition: 4,
  });
  const k10FullMs = Number((performance.now() - t2).toFixed(2));

  // Full T06–T08 across all 9 domains
  const t3 = performance.now();
  const t06ToT08All9: Record<K08DomainId, { t06: any; t07: any; t08: any }> = {} as any;
  for (const dom of K08_DOMAIN_IDS) {
    const t06 = evaluateT06ConvergenceEngine({
      k01ToK07: natalBundle.k01ToK07!,
      k08Complete: natalBundle.k08!,
      k09Chronology: tempEngine.k09!,
      t01Foundation: tempEngine.t01!,
      t02Period: tempEngine.t02!,
      t03Transit: tempEngine.t03!,
      t04Activation: tempEngine.t04!,
      t05Dynamic: tempEngine.t05!,
      domainId: dom,
      propositionRef: `domain:${dom}`,
    });
    const t07 = evaluateT07WindowsAndPursuit({
      k01ToK07: natalBundle.k01ToK07!,
      k08Complete: natalBundle.k08!,
      t01Foundation: tempEngine.t01!,
      t02Period: tempEngine.t02!,
      t03Transit: tempEngine.t03!,
      t04Activation: tempEngine.t04!,
      t05Dynamic: tempEngine.t05!,
      t06Convergence: t06,
      domainId: dom,
      propositionRef: `domain:${dom}`,
    });
    const t08 = evaluateT08TemporalAdjudication({
      k01ToK07: natalBundle.k01ToK07!,
      q07q08: natalBundle.q07q08!,
      k08Complete: natalBundle.k08!,
      k09Chronology: tempEngine.k09!,
      t01Foundation: tempEngine.t01!,
      t02Period: tempEngine.t02!,
      t03Transit: tempEngine.t03!,
      t04Activation: tempEngine.t04!,
      t05Dynamic: tempEngine.t05!,
      t06Convergence: t06,
      t07Windows: t07,
      domainId: dom,
      propositionRef: `prop_temporal:${dom}`,
      asOfEvaluationDateIso: TARGET_DATE_ISO,
      evaluationMode: 'blind_predictive',
    });
    t06ToT08All9[dom] = { t06, t07, t08 };
  }
  const t06ToT08All9Ms = Number((performance.now() - t3).toFixed(2));

  return {
    natalBundle,
    tempEngine,
    k10Full,
    t06ToT08All9,
    timings: { natalEngineMs, tempStageMs, k10FullMs, t06ToT08All9Ms },
  };
}

/**
 * Extracts Shadbala 6-fold + detailed subcomponents from both `canonicalStrength` & `providerExtendedDatasets`.
 */
function buildCompletePlanetStrength(
  planet: string,
  lb: NonNullable<ChartIntelligenceNatalBundle['compiledChart']>['layerBMaster'],
  q02Compact: any,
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
  const sbRecon = lb.shadbalaReconciliation?.data?.perPlanet?.find((r) => String(r.planet) === planet) ?? null;
  const sbSrc = asRec(sbRecon?.provider ?? sbRecon?.legacyLocal);
  const subNorm = asRec(asRec((lb.providerExtendedDatasets as any)?.shadbalaSubcomponentsNormalized?.byPlanet)?.[planet]);

  // Extract canonicalStrength subcomponents explicitly
  const subcomponents: Record<string, number | null> = {};
  for (const [recId, rec] of Object.entries(csRecs)) {
    if (!recId.includes(`:${planet}:`)) continue;
    const rawVal = asRec((rec as any).rawResult);
    if (recId.startsWith('shadbala_sthana:') || recId.startsWith('shadbala_dig:') || recId.startsWith('shadbala_kala:') || recId.startsWith('shadbala_cheshta:') || recId.startsWith('shadbala_naisargika:') || recId.startsWith('shadbala_drik:')) {
      const parts = recId.split(':');
      const key = `${parts[0].replace('shadbala_', '')}.${parts[1]}`;
      const val =
        typeof rawVal?.virupas === 'number'
          ? rawVal.virupas
          : typeof rawVal?.value === 'number'
            ? rawVal.value
            : typeof (rec as any).value === 'number'
              ? (rec as any).value
              : null;
      if (val !== null) subcomponents[key] = roundNum(val, 2);
    }
  }

  const sb = q02Compact?.shadbalaBphsVsModern ?? {};
  const ishtaGeometricRec = Object.entries(csRecs).find(
    ([id]) => id.startsWith(`ishta_kashta:phala:${planet}:`)
  )?.[1] as any;
  const ishtaAdditive = asRec((csFocused as any)?.ishtaKashtaAdditiveVsGeometric);

  const vimMod = asRec(asRec(lb.localModules?.vimshopakaBala?.data?.byPlanet)?.[planet]);
  const schemes: Record<string, unknown> = {};
  for (const schKey of ['shadvarga', 'saptavarga', 'dashavarga', 'shodashvarga']) {
    const s = asRec(vimMod?.[schKey] ?? asRec(vimMod?.schemes)?.[schKey]);
    if (s) {
      schemes[schKey] = {
        scoreOutOf20: roundNum(s.scoreOutOf20 ?? s.score, 3),
        ratio: roundNum(s.ratio ?? (typeof s.score === 'number' ? s.score / 20 : null), 4),
        tier: s.strengthTier ?? s.tier ?? null,
      };
    }
  }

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
    cheshta: roundNum((sbSrc as any)?.cheshtaBala ?? (sbSrc as any)?.chestaBala ?? csFocused?.cheshtaBalaVirupas, 2),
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

  return {
    shadbala: {
      source: sbRecon?.provider ? 'provider' : 'canonical_local',
      status: csFocused?.shadbalaStatus ?? (sb.totalRupas != null ? 'AVAILABLE' : 'UNAVAILABLE'),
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
      provenanceNote,
      canonicalSubcomponentsVirupas: Object.keys(subcomponents).length > 0 ? subcomponents : null,
      providerSubcomponentsNormalized: subNorm,
      ishtaKashta: {
        ishtaPhala: roundNum(csFocused?.ishtaPhala ?? asRec(ishtaGeometricRec?.rawResult)?.ishtaPhala ?? vedicP?.ishtaPhala, 2),
        kashtaPhala: roundNum(csFocused?.kashtaPhala ?? asRec(ishtaGeometricRec?.rawResult)?.kashtaPhala ?? vedicP?.kashtaPhala, 2),
        geometricVsAdditiveNote: ishtaAdditive ?? null,
      },
    },
    ashtakavargaBav: {
      natalSignBindus: q02Compact?.bavAndVimshopaka?.bavNatalSignBindus ?? null,
      note: 'Full 7x12 BAV grid stored once in chartFoundation.ashtakavarga',
    },
    vimshopaka: {
      primaryShodashvargaScore: roundNum(vimMod?.shodashvargaScore ?? (q02Compact?.bavAndVimshopaka?.vimshopakaRatio != null ? q02Compact.bavAndVimshopaka.vimshopakaRatio * 20 : null), 3),
      primaryRatio: roundNum(q02Compact?.bavAndVimshopaka?.vimshopakaRatio, 4),
      highestScheme: q02Compact?.bavAndVimshopaka?.highestVimshopakaScheme ?? null,
      fourSchemes: Object.keys(schemes).length > 0 ? schemes : vimMod,
    },
  };
}

/**
 * Slims Vimshottari Mahadasha/Antardasha timeline cleanly while preserving every period & boundary.
 */
function buildVimshottariTimeline(vedicData: Rec | null, ped: Rec | null) {
  const vim = asRec(vedicData?.vimshottariDasha);
  if (!vim) return null;
  const mahadashas = asArr<Rec>(vim.mahadashas).map((md) => {
    const antars = asArr<Rec>(md.antardashas ?? md.subPeriods ?? md.periods).map((ad) => [
      ad.lord ?? ad.planet ?? null,
      ad.startDate ?? ad.start ?? ad.startIso ?? null,
      ad.endDate ?? ad.end ?? ad.endIso ?? null,
    ]);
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
 * Builds Pass A (Pure Deduplication + Bookkeeping Removal with full object field names preserved)
 * AND Pass B (Deduplicated + Compact Canonical Representation, saved to disk in full).
 */
function buildDeduplicatedOutputs(
  fixtureKey: 'freeastroapi_chris4_v2' | 'astroway_chris4',
  resolved: ReturnType<typeof resolveFixtureEngine>
) {
  const tBuildStart = performance.now();
  const { natalBundle, tempEngine, k10Full, t06ToT08All9 } = resolved;
  const compiled = natalBundle.compiledChart!;
  const lb = compiled.layerBMaster;
  const k01ToK07 = natalBundle.k01ToK07!;
  const q02 = natalBundle.q02!;
  const q03 = natalBundle.q03!;
  const q04 = natalBundle.q04!;
  const q05q06 = natalBundle.q05q06!;
  const q07q08 = natalBundle.q07q08!;
  const k08 = natalBundle.k08!;
  const vedicData = asRec(lb.frames.vedicLahiri.data);
  const bhavaData = asRec(lb.frames.bhavaChalit.data);
  const kpData = asRec(lb.frames.kpPlacidus.data);
  const westernData = asRec(lb.frames.westernTropical.data);
  const ped = asRec(lb.providerExtendedDatasets);
  const localMod = asRec(lb.localModules);

  // Shared Natal Catalogs
  const limCat = new RefCatalog('L');
  const noteCat = new RefCatalog('N');

  // Record-level canonical tables for Pass B
  const vedicPlanets = asArr<Rec>(vedicData?.planets);
  const bhavaPlanets = asArr<Rec>(bhavaData?.planets);
  const kpPlanets = asArr<Rec>(kpData?.planets);
  const westernPlanets = asArr<Rec>(westernData?.planets);
  const csPlanetsFocused = asRec(lb.canonicalStrength?.focused_consumption?.planetStrengths);
  const csHousesFocused = asRec(lb.canonicalStrength?.focused_consumption?.houseStrengths);
  const localCondByPlanet = asRec(asRec((localMod?.localVedicConditions as Rec | undefined)?.data)?.byPlanet);
  const advAvasthaByPlanet = asRec(asRec((localMod?.advancedAvasthas as Rec | undefined)?.data)?.byPlanet);
  const dispProfilesD1 = k01ToK07.k04Relational.dispositorAnalysis?.primaryD1Frame?.subjectProfiles ?? {};
  const dispProfilesD9 = k01ToK07.k04Relational.dispositorAnalysis?.frames?.['vedic_lahiri:D9']?.subjectProfiles ?? {};
  const d1ShadbalaCheck = q02.normalizedCanonical;

  // =========================================================================
  // 1. Epistemic, Identity, Conventions & Restorations Manifest
  // =========================================================================
  const instant = natalBundle.bridge.instant;
  const epistemicAndConventions = {
    schemaVersion: 'full_natal_intelligence.v1',
    profileId: natalBundle.profileId,
    natalCacheIdentityHash: natalBundle.natalCacheIdentityHash,
    engineBundleVersion: natalBundle.engineBundleVersion,
    birthInstant: {
      birthDate: instant.input.birthDate,
      birthTime: instant.input.birthTime,
      birthTimePrecision: instant.input.birthTimePrecision,
      birthTimeUncertaintyMinutes: instant.input.birthTimeUncertaintyMinutes,
      city: instant.input.city,
      state: instant.input.state ?? null,
      country: instant.input.country,
      latitude: instant.input.latitude,
      longitude: instant.input.longitude,
      ianaTimezone: instant.timezone.ianaTimezone,
      historicalUtcOffsetHours: instant.timezone.historicalUtcOffsetHours,
      isDst: instant.timezone.isDst,
      utcIso: instant.utc.iso,
      julianDayUt: roundNum((instant as any).julianDayUt ?? instant.utc?.julianDayUt, 6),
    },
    conventions: {
      ...lb.calculationConventions,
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
      completenessRatio: roundNum(compiled.manifest?.comprehensiveFoundationalCompleteness?.completenessRatio, 4),
      missingOrUnresolvedKeys: compiled.manifest?.comprehensiveFoundationalCompleteness?.missingOrUnresolvedKeys ?? [],
      countsByStatus: compiled.manifest?.countsByStatus ?? null,
      providerRemainingClassicalGaps: lb.remainingClassicalGaps ?? [],
    },
    q08DependabilityOverview: {
      birthDataIntegrityProfile: stripBookkeepingObject(q07q08.q08DependabilityAndScenarios.birthDataIntegrityProfile, limCat),
      dependabilitySummary: q07q08.normalizedCanonical.dependabilityAndLineageSummary,
      lineageTrustStats: {
        carryForwardRequirementId: q07q08.q08DependabilityAndScenarios.evidenceLineageDependability?.carryForwardRequirementId ?? 'Q02-R05',
        provisionalRootsCount: q07q08.q08DependabilityAndScenarios.evidenceLineageDependability?.provisionalRootEvidenceIds?.length ?? 0,
        downgradedFindingsCount: q07q08.q08DependabilityAndScenarios.evidenceLineageDependability?.downgradedDependentFindingIds?.length ?? 0,
        unaffectedIndependentCount: q07q08.q08DependabilityAndScenarios.evidenceLineageDependability?.unaffectedIndependentFindingIds?.length ?? 0,
        independentD1LongitudesUsable: true,
        globalTaintBlocked: true,
      },
      methodologicalVsComputational: stripBookkeepingObject(q07q08.q08DependabilityAndScenarios.methodologicalVsComputational, limCat),
      dualViewsPolicyComparison: (() => {
        const dv = q07q08.q08DependabilityAndScenarios.dualViews;
        if (!dv) return null;
        const compactProp = (p: any) => ({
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
            Object.entries(asRec(p.sevenDimDependability) ?? {}).map(([dk, dvItem]: [string, any]) => [
              dk,
              { status: dvItem?.status ?? null, ...(dvItem?.score != null ? { score: dvItem.score } : {}), reason: dvItem?.reason ?? null },
            ])
          ),
        });
        const compProps = asArr<any>(dv.comprehensiveView?.propositions).map(compactProp);
        const compById = Object.fromEntries(compProps.map((p) => [p.id, p]));
        const robProps = asArr<any>(dv.robustView?.propositions).map(compactProp);
        const robDiffs: Record<string, unknown> = {};
        for (const rp of robProps) {
          const d = diffObjects(compById[rp.id], rp);
          if (d !== undefined) robDiffs[rp.id] = d;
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

  // =========================================================================
  // 2. Chart Foundation (Single Source of Truth — Normalized Classical + Multi-Frame)
  // =========================================================================
  const ascVedic = asRec(vedicData?.ascendant);
  const ascBhava = asRec(bhavaData?.ascendant);
  const ascKp = asRec(kpData?.ascendant);
  const ascWest = asRec(asRec(westernData?.anglesDetails)?.Ascendant ?? asRec(westernData?.angles)?.Ascendant);

  // Planets normalized table (ALL placement + operating + strength + Q02 + Q04 + K03 per planet ONCE)
  const planets: Record<string, unknown> = {};
  for (const graha of ALL_9_GRAHAS) {
    const vp = vedicPlanets.find((p) => String(p.name) === graha) ?? null;
    const bp = bhavaPlanets.find((p) => String(p.name) === graha) ?? null;
    const kp = kpPlanets.find((p) => String(p.name) === graha) ?? null;
    const wp = westernPlanets.find((p) => String(p.name) === graha) ?? null;
    const isClassical = graha !== 'Rahu' && graha !== 'Ketu';
    const q02c = isClassical ? d1ShadbalaCheck.classicalPlanetsCompact[graha] : null;
    const nciC = !isClassical ? d1ShadbalaCheck.nodalProfilesCompact[graha] : null;
    const q02f = isClassical ? q02.expandedForensic.planetaryHealthProfiles[graha] : q02.expandedForensic.nodalConditionProfiles[graha];
    const q04v = q04.normalizedCanonical.vectorsBySubject[graha];
    const q04f = q04.expandedForensic.planetaryAuthorityProfiles[graha];
    const k03Ori = k01ToK07.k03Authority.functionalOrientationProfiles?.[graha] ?? null;
    const lc = asRec(localCondByPlanet?.[graha]);
    const aa = asRec(advAvasthaByPlanet?.[graha]);
    const d1Disp = dispProfilesD1[graha];
    const d9Disp = dispProfilesD9[graha];

    const phiVector = q02c
      ? Object.fromEntries(
          q02c.dimensionRecordsCompact.map((d: any) => [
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
            nciC.dimensionsCompact.map((d: any) => [
              d.dimensionId,
              { key: d.dimensionKey, state: d.measurementState, val: roundNum(d.scalarValue, 4), ceil: d.trustCeiling },
            ])
          )
        : null;

    const paiVector = q04v
      ? Object.fromEntries(
          Q04_DIMENSION_IDS.map((dimId) => {
            const slot = q04v[Q04_DIMENSION_TO_VECTOR_SYMBOL[dimId]];
            return [dimId, { sym: Q04_DIMENSION_TO_VECTOR_SYMBOL[dimId], state: slot?.measurementState ?? 'missing', val: roundNum(slot?.scalarValue, 4), ceil: slot?.trustCeiling ?? 'provisional' }];
          })
        )
      : null;

    const strength = buildCompletePlanetStrength(graha, lb, q02c, vp);
    const p08Fp = k01ToK07.k04Relational.p08InfluenceFootprint?.subjectFootprints[graha];

    const vpLonRaw = vp?.longitude ?? vp?.fullDegree ?? vp?.absolute_degree ?? vp?.degree;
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
        bhavaChalitHouse: bp?.house ?? (bp as any)?.chalitHouse ?? q02c?.positionalAndDivisionalCompact?.bhavaChalitHouse ?? null,
        kpHouse: kp?.house ?? (kp as any)?.kp_house ?? (kp as any)?.kpHouse ?? q02c?.positionalAndDivisionalCompact?.kpHouse ?? null,
        nakshatra: vp?.nakshatra ?? null,
        pada: vp?.pada ?? null,
        nakshatraLord: normalizeLordName(vp?.nakshatraLord, vp?.nakshatra_lord, kp?.star_lord, kp?.starLordName, kp?.starLord),
        signLord: normalizeLordName(vp?.signLord, vp?.sign_lord, d1Disp?.directDispositorSubject, kp?.sign_lord, kp?.signLordName, kp?.signLord),
        kpSubLord: normalizeLordName(kp?.sub_lord, kp?.subName, kp?.subLord),
        kpSubSubLord: normalizeLordName(kp?.sub_sub_lord, kp?.subSubName, kp?.subSubLord),
        d1Dignity: q02c?.positionalAndDivisionalCompact?.d1DignityLabel ?? vp?.dignity ?? null,
        d9Sign: q02c?.positionalAndDivisionalCompact?.d9Sign ?? null,
        d9Dignity: q02c?.positionalAndDivisionalCompact?.d9DignityLabel ?? null,
        isVargottama: q02c?.positionalAndDivisionalCompact?.isVargottama ?? null,
        divisionalClassification: q02c?.positionalAndDivisionalCompact?.divisionalClassification ?? null,
        western: wp
          ? {
              sign: wp.sign ?? null,
              house: wp.house ?? null,
              degInSign: roundNum(wp.degreeInSign ?? wp.degree_in_sign ?? wp.normDegree ?? (typeof (wp.longitude ?? wp.absolute_degree) === 'number' ? Number(wp.longitude ?? wp.absolute_degree) % 30 : null), 4),
              dignity: wp.dignity ?? null,
            }
          : null,
      },
      operatingAndSpecialVedic: {
        isRetrograde: Boolean(vp?.isRetrograde ?? vp?.is_retrograde ?? q02c?.operatingCompact?.isRetrograde),
        isCombust: Boolean(q02c?.operatingCompact?.isCombust ?? vp?.isCombust),
        combustionStatus: q02c?.operatingCompact?.combustionStatus ?? null,
        sunSeparationDeg: roundNum((q02c?.operatingCompact as any)?.sunSeparationDeg ?? lc?.sunSeparationDeg ?? (csPlanetsFocused?.[graha] as Rec | undefined)?.sunSeparationDeg, 3),
        inPlanetaryWar: Boolean(lc?.inPlanetaryWar ?? vp?.inPlanetaryWar),
        isGandanta: Boolean(q02c?.positionalAndDivisionalCompact?.isGandanta ?? vp?.isGandanta ?? lc?.isGandanta),
        isSandhi: Boolean(lc?.isSandhi ?? vp?.isSandhi),
        isPushkaraNavamsha: Boolean(vp?.isPushkaraNavamsha ?? lc?.isPushkaraNavamsha),
        pushkaraPada: vp?.pushkaraPada ?? lc?.pushkaraPada ?? null,
        isPushkaraBhaga: Boolean(vp?.isPushkaraBhaga ?? lc?.isPushkaraBhaga),
        isMrityuBhaga: Boolean(vp?.isMrityuBhaga ?? lc?.isMrityuBhaga),
        mrityuBhagaDegree: roundNum(vp?.mrityuBhagaDegree ?? lc?.mrityuBhagaDegree, 2),
        baladiAvastha: q02c?.operatingCompact?.baladiAvastha ?? aa?.baladiAvastha ?? null,
        advancedAvasthas: aa ?? null,
        ...(graha === 'Rahu' || graha === 'Ketu' ? { meanVsTrueSensitivity: nciC?.qs02MeanVsTrueSensitivity ?? null } : {}),
      },
      ...strength,
      functionalAuthorityK03AndQ04: {
        role: k03Ori?.role ?? null,
        governedHouses: k03Ori?.directHouseLordships?.ruledHouses ?? [],
        isYogakaraka: Boolean(k03Ori?.yogakaraka),
        isConditionalMaraka: Boolean(k03Ori?.conditionalMaraka),
        isBadhaka: Boolean((k03Ori as any)?.badhaka),
        paiVector,
        structuralCentrality: q04f?.structuralCentrality?.degreeMeasurements ?? null,
        k03CearCount: k01ToK07.k03Authority.cearRecords.filter((c) => String(c.subject?.id ?? c.subject) === `planet:${graha}` || String(c.subject?.name ?? c.subject) === graha).length,
      },
      analyticalHealthQ02: {
        trustCeiling: q02c?.trustCeiling ?? nciC?.reliabilityCeiling ?? 'provisional',
        phiOrNciVector: phiVector,
        competingMode: q02c?.modificationsAndChannelsCompact?.competingMode ?? null,
        supportingChannelsCount: q02c?.modificationsAndChannelsCompact?.supportingCount ?? null,
        constrainingChannelsCount: q02c?.modificationsAndChannelsCompact?.constrainingCount ?? null,
        fingerprints: q02c?.fingerprintsCompact ?? null,
        strictVsComprehensiveDeltaCount:
          q02.expandedForensic.dualViewsAndDependability.strictNonProvisionalSummary
            .strictVsComprehensiveDeltaCountByPlanet?.[graha] ?? 0,
        k06OverlayTags: q02c?.k06OverlayTags ?? nciC?.k06OverlayTags ?? [],
        k07LinkedCirsCount: q02c?.k07ConflictSummary?.totalLinkedCirs ?? nciC?.k07LinkedCirsCount ?? 0,
        contributionTracesSummary: isClassical && (q02f as any)?.contributionTraces
          ? stripBookkeepingObject((q02f as any).contributionTraces, limCat)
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
      },
      influenceFootprintP08: p08Fp
        ? {
            occupiedHousesD1: p08Fp.semanticCountBreakdown?.d1Lahiri ? p08Fp.directOccupancy.filter((o) => o.chartFrame === 'vedic_lahiri').map((o) => asRec(o.attributes)?.house).filter(Boolean) : [],
            governedHouses: p08Fp.governance.map((g) => g.counterpartyLabel),
            associatedPlanets: p08Fp.directAssociation.map((a) => a.counterpartyLabel),
            aspectsCast: p08Fp.aspects.filter((a) => a.directionRole === 'outgoing').map((a) => `${a.relationshipType}->${a.counterpartyLabel}`),
            aspectsReceived: p08Fp.aspects.filter((a) => a.directionRole === 'incoming').map((a) => `${a.relationshipType}<-${a.counterpartyLabel}`),
            d1UniqueConnectedCount: p08Fp.semanticCountBreakdown.d1Lahiri.uniqueConnectedEntityCount,
            indirectReachabilityCount: p08Fp.counts.qualifiedIndirectRelationships,
            indirectRelationships: p08Fp.qualifiedIndirectRelationships.records.map((r: any) => ({
              kind: r.relationshipKind ?? r.kind ?? null,
              via: r.intermediaryEntityIds?.map(stripPrefix) ?? r.viaEntities ?? [],
              target: stripPrefix(r.targetEntityId ?? r.target),
              summary: r.summary ?? null,
            })),
          }
        : null,
    };
  }

  // Houses normalized 1..12 (Whole Sign + Bhava Chalit + KP Cusp + Bhavabala subcomponents + SAV + K08 house profile)
  const savArr = asArr<number>(asRec(vedicData?.ashtakavarga)?.sarvashtakavarga);
  const ascSignIdx = Number(ascVedic?.signIndex ?? 0);
  const bbExtHouses = asArr<Rec>(ped?.bhavabala ? (ped.bhavabala as Rec).houses : []);
  const k06HouseRecs = k01ToK07.k06Structural.natalStructuralSignature?.houseArchitecture?.houseRecords ?? {};

  const houses = Array.from({ length: 12 }, (_, idx) => {
    const h = idx + 1;
    const vh = asArr<Rec>(vedicData?.houses).find((x) => Number(x.house ?? x.houseNumber) === h) ?? null;
    const bh = asArr<Rec>(bhavaData?.houses).find((x) => Number(x.house ?? x.houseNumber) === h) ?? null;
    const kh = asArr<Rec>(kpData?.cusps).find((x) => Number(x.house ?? x.houseNumber) === h) ?? null;
    const q07h = q07q08.normalizedCanonical.houseSummaryByNumber[h];
    const k08h = k08.houseDeliverabilityProfiles[h];
    const k06h = Array.isArray(k06HouseRecs)
      ? (k06HouseRecs.find((r: any) => Number(r?.houseNumber) === h) ?? null)
      : ((k06HouseRecs as Rec)[String(h)] as Rec | undefined) ?? null;
    const csH = asRec(csHousesFocused?.[String(h)]);
    const bbExt = bbExtHouses.find((x) => Number(x.house ?? x.houseNumber) === h) ?? null;
    const sav = q07h?.savBindus ?? savArr[(ascSignIdx + idx) % 12] ?? null;

    const rawOccList = Array.isArray(k06h?.occupants)
      ? k06h.occupants
      : vedicPlanets.filter((p) => Number(p.house) === h && ALL_9_GRAHAS_SET.has(String(p.name))).map((p) => String(p.name));
    const occupantsWholeSign = rawOccList
      .map((s: unknown) => stripPrefix(String(s)).trim())
      .filter((s: string) => ALL_9_GRAHAS_SET.has(s));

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
        subLord: normalizeLordName(kh?.sub_lord, kh?.subName, kh?.subLord) ?? normalizeLordName(k08h?.framesPreserved?.kpCuspalSubLord),
        subSubLord: normalizeLordName(kh?.sub_sub_lord, kh?.subSubName, kh?.subSubLord),
        shiftedOccupants: k08h?.framesPreserved?.kpShiftedOccupants ?? [],
      },
      savBindus: sav,
      bhavabala: {
        totalVirupas: roundNum(k08h?.dimensions?.bhavabalaVirupas ?? q07h?.bhavabalaTotalVirupas ?? csH?.bhavabalaTotalVirupas, 2),
        totalRupas: roundNum(csH?.bhavabalaTotalRupas ?? bbExt?.totalRupas, 3),
        bhavadhipatiVirupas: roundNum(csH?.bhavadhipatiBalaVirupas ?? bbExt?.bhavadhipatiBala, 2),
        bhavaDigbalaVirupas: roundNum(csH?.bhavaDigBalaVirupas ?? bbExt?.bhavaDigBala, 2),
        bhavaDrishtiVirupas: roundNum(csH?.bhavaDrishtiBalaVirupas ?? bbExt?.bhavaDrishtiBala, 2),
      },
      aspectingPlanets,
      k08Deliverability: k08h
        ? {
            status: k08h.deliverabilityStatus,
            orientation: k08h.orientation,
            dimensions: stripBookkeepingObject(k08h.dimensions, limCat),
            supportingPathwayRefs: k08h.supportingChannels.map((c: any) => c.pathwayId ?? c.id ?? c.summary),
            constrainingPathwayRefs: k08h.constrainingChannels.map((c: any) => c.pathwayId ?? c.id ?? c.summary),
            residualConstraints: noteCat.internMany(k08h.residualConstraints),
            connectedHouses: k08h.connectedHouseNumbers,
          }
        : null,
    };
  });

  // Compact Complete Vargas Grid (all 16/17 divisions, zero duplicated planet objects)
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
        roundNum(pl.degreeInSign ?? pl.degree ?? (typeof pl.longitude === 'number' ? pl.longitude % 30 : null), 3),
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

  // Ashtakavarga 7x12 + SAV 12 + Reductions
  const bavSrc = asRec(asRec(vedicData?.ashtakavarga)?.bhinnashtakavarga ?? asRec((localMod?.localAshtakavarga as Rec | undefined)?.data)?.bhinnashtakavarga);
  const avReductions = asRec((localMod?.ashtakavargaReductions as Rec | undefined)?.data);
  const ashtakavargaComplete = {
    source: (lb.localModules?.localAshtakavarga as unknown as Rec | undefined)?.source ?? 'local_or_provider',
    sav12BySignIndex: savArr,
    bav7x12ByPlanet: bavSrc
      ? Object.fromEntries(
          Q02_CLASSICAL_PLANETS.filter((p) => bavSrc[p] != null).map((p) => [
            p,
            Array.isArray(bavSrc[p]) ? bavSrc[p] : (asRec(bavSrc[p])?.bindus ?? bavSrc[p]),
          ])
        )
      : null,
    reductionsTrikonaEkadhipatyaPinda: avReductions ? stripBookkeepingObject(avReductions, limCat) : null,
  };

  // Extended Provider Datasets (AstroWay vs FreeAstroAPI cleanly flagged)
  const jaiminiRaw = asRec(ped?.jaimini);
  const upagrahasRaw = asRec(ped?.upagrahas);
  const kpExtRaw = asRec(ped?.kpExtended);
  const westHellRaw = asRec(ped?.westernAndHellenistic);
  const sidExtrasRaw = asRec(ped?.siderealChartExtras);

  const chartFoundation = {
    panchang: vedicData?.panchang ?? null,
    sadeSatiNatal: vedicData?.sadeSati ?? null,
    ascendantsByFrame: {
      vedicD1: ascVedic
        ? {
            sign: normalizeSignName(ascVedic.sign, ascVedic.signName),
            signIdx: normalizeSignIndex(ascVedic.signIndex ?? ascVedic.sign_index, ascVedic.sign ?? ascVedic.signName),
            lonDeg: roundNum(ascVedic.longitude ?? ascVedic.absolute_degree ?? ascVedic.degree, 4),
            degInSign: roundNum(ascVedic.degreeInSign ?? ascVedic.degree_in_sign ?? (typeof (ascVedic.longitude ?? ascVedic.absolute_degree ?? ascVedic.degree) === 'number' ? Number(ascVedic.longitude ?? ascVedic.absolute_degree ?? ascVedic.degree) % 30 : null), 4),
            dms: ascVedic.dms ?? null,
            nakshatra: ascVedic.nakshatra ?? null,
            pada: ascVedic.pada ?? null,
            nakshatraLord: normalizeLordName(ascVedic.nakshatraLord, ascVedic.nakshatra_lord),
          }
        : null,
      bhavaChalit: ascBhava ? { sign: normalizeSignName(ascBhava.sign, ascBhava.signName), lonDeg: roundNum(ascBhava.longitude ?? ascBhava.absolute_degree ?? ascBhava.degree, 4) } : null,
      kpPlacidus: ascKp ? { sign: normalizeSignName(ascKp.sign, ascKp.signName), lonDeg: roundNum(ascKp.longitude ?? ascKp.degree ?? ascKp.absolute_degree, 4), starLord: normalizeLordName(ascKp.star_lord, ascKp.starLordName, ascKp.starLord), subLord: normalizeLordName(ascKp.sub_lord, ascKp.subName, ascKp.subLord) } : null,
      westernTropical: ascWest ? { sign: ascWest.sign ?? null, lonDeg: roundNum(ascWest.longitude ?? ascWest.abs_pos, 4) } : null,
    },
    lagnaProfileQ03: stripBookkeepingObject(
      {
        lagnesh: q03.focusedConsumption.lagneshPlanet,
        ahiVector: Q03_DIMENSION_IDS.map((dimId) => {
          const s = q03.normalizedCanonical.dimensionVector[Q03_DIMENSION_TO_VECTOR_SYMBOL[dimId]];
          return { id: dimId, sym: Q03_DIMENSION_TO_VECTOR_SYMBOL[dimId], state: s?.measurementState ?? 'missing', val: roundNum(s?.scalarValue, 4), ceil: s?.trustCeiling ?? 'provisional' };
        }),
        positionalCondition: q03.expandedForensic.foundationalStructuralProfile.ascendantPositionalCondition,
        lagneshCondition: q03.expandedForensic.foundationalStructuralProfile.lagneshIdentityAndHealthRefs,
        firstHouseCondition: q03.expandedForensic.foundationalStructuralProfile.firstHouseStructuralCondition,
        alignment: q03.expandedForensic.foundationalStructuralProfile.ascendantLagneshAlignment,
        kendraNetwork: q03.expandedForensic.foundationalStructuralProfile.kendraNetwork,
        trikonaNetwork: q03.expandedForensic.foundationalStructuralProfile.trikonaNetwork,
        moonFoundation: q03.expandedForensic.foundationalStructuralProfile.moonReferenceFoundation,
        sunFoundation: q03.expandedForensic.foundationalStructuralProfile.sunReferenceFoundation,
        activeFingerprints: q03.focusedConsumption.activeFingerprintIds,
      },
      limCat
    ),
    planets,
    houses,
    ashtakavarga: ashtakavargaComplete,
    vargas: {
      divisionsCount: Object.keys(vargasGrid).length,
      placementSchema: vargaPlacementSchema,
      byDivision: vargasGrid,
    },
    kpSignificatorsAndRulingPlanets: {
      planets: kpPlanets.map((p) => ({
        planet: p.name,
        house: p.house ?? (p as any).kp_house ?? null,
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
      jaimini: jaiminiRaw ? stripBookkeepingObject(jaiminiRaw, limCat) : { status: 'unavailable_on_provider' },
      upagrahas: upagrahasRaw ? stripBookkeepingObject(upagrahasRaw, limCat) : { status: 'unavailable_on_provider' },
      westernAndHellenistic: westHellRaw ? stripBookkeepingObject(westHellRaw, limCat) : { status: 'unavailable_on_provider' },
      siderealChartExtras: sidExtrasRaw ? stripBookkeepingObject(sidExtrasRaw, limCat) : { status: 'unavailable_on_provider' },
    },
  };

  // =========================================================================
  // 3. Relational & Structural Intelligence (K04 + Panchadha Maitri + K06 Complete + Q08 Scenarios)
  // =========================================================================
  // Fix tarjanCollectiveCores memberEntities emptiness bug when serializing!
  const k06Nss = k01ToK07.k06Structural.natalStructuralSignature;
  const fixedCores = (k06Nss?.dependencyArchitecture?.collectivePlanetaryCores ?? []).map((c: any) => ({
    sccId: c.sccId,
    members: c.memberEntities?.length > 0 ? c.memberEntities : (c.sccId ? Object.values(dispProfilesD1).filter((sp: any) => sp.sccId === c.sccId).map((sp: any) => sp.subject) : []),
    cycleKind: c.cycleKind ?? c.coreKind ?? null,
    isTerminalBasin: c.isTerminalBasin ?? null,
    notes: c.notes ?? null,
  }));

  // Panchadha Maitri 7x7 directly from localModules / K04 (fixing NatalDigest omission!)
  const pmMod = asRec((localMod?.panchadhaMaitri as Rec | undefined)?.data);
  const pmEdges = k01ToK07.k04Relational.nig.edges.filter(
    (e) => e.chartFrame === 'vedic_lahiri' && e.family === 'compatibility' && e.relationshipType === 'panchadha_maitri_compound'
  );
  const panchadhaMaitriMatrix: Record<string, Record<string, unknown>> = {};
  if (pmMod?.matrix && typeof pmMod.matrix === 'object') {
    for (const [src, row] of Object.entries(asRec(pmMod.matrix) ?? {})) {
      panchadhaMaitriMatrix[src] = {};
      for (const [tgt, cell] of Object.entries(asRec(row) ?? {})) {
        const c = asRec(cell);
        panchadhaMaitriMatrix[src][tgt] = c
          ? [c.compoundRelation ?? c.compound, c.compoundScore ?? c.score ?? null, c.naturalRelation ?? c.natural, c.tatkalikaRelation ?? (c.tatkalikaIsFriend ? 'Friend' : 'Enemy')]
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

  // Graha Drishti & Conjunction edges once (compact tuple array)
  const drishtiEdges = k01ToK07.k04Relational.nig.edges
    .filter((e) => e.chartFrame === 'vedic_lahiri' && e.family === 'aspect' && (e.relationshipType === 'parashari_graha_drishti' || e.relationshipType === 'parashari_house_drishti'))
    .map((e) => [stripPrefix(e.sourceEntityId), e.targetEntityId, e.relationshipType === 'parashari_house_drishti' ? 'H' : 'P', e.attributes?.drishtiType ?? '7th_full', e.attributes?.sourceHouse ?? null, e.attributes?.targetHouse ?? null]);

  const d1Conjunctions = k01ToK07.k04Relational.nig.edges
    .filter((e) => e.chartFrame === 'vedic_lahiri' && e.family === 'association' && e.relationshipType === 'conjunct_in_d1_rashi_sign')
    .map((e) => [stripPrefix(e.sourceEntityId), stripPrefix(e.targetEntityId), e.attributes?.sign ?? null, e.attributes?.house ?? null]);

  // Sparse HIM non-zero edges (instead of 144 dense cells with zeros)
  const himCells = (k06Nss?.houseArchitecture?.houseInterconnectionMatrix?.cells ?? [])
    .filter((c: any) => (c.connectionCount ?? c.edgeCount ?? 0) > 0 || (c.sharedMechanisms?.length ?? 0) > 0)
    .map((c: any) => stripBookkeepingObject(c, limCat));

  const d1Disp = k01ToK07.k04Relational.dispositorAnalysis?.primaryD1Frame;
  const d9Disp = k01ToK07.k04Relational.dispositorAnalysis?.frames?.['vedic_lahiri:D9'];

  const relationalAndStructural = {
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
            mutualPairs: d9Disp.mutualDispositorPairs,
            closedCycles: d9Disp.closedMultiPlanetCycles,
          }
        : null,
      cyclicSafeguardsApplied: stripBookkeepingObject(k01ToK07.k05Interaction.dependencyTransmissionRecords.cyclicDispositorSafeguards, limCat),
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
        topConnectedHouses: k06Nss?.houseArchitecture?.houseInterconnectionMatrix?.topConnectedHouses ?? [],
        nonZeroCellsCount: himCells.length,
        cells: himCells,
      },
      configurationArchitectureS09: stripBookkeepingObject(k06Nss?.configurationArchitecture, limCat),
      reinforcementAndConstraintsS10S11: stripBookkeepingObject(
        {
          dominanceProfileS01: k06Nss?.dominanceProfile,
        },
        limCat
      ),
      divisionalArchitectureS13: stripBookkeepingObject(k06Nss?.divisionalArchitecture, limCat),
      domainArchitectureS14: stripBookkeepingObject(k06Nss?.domainArchitecture, limCat),
      robustnessAndEmergentS12S15S16: stripBookkeepingObject(k06Nss?.robustnessProfile, limCat),
      // RESTORED: full k06.findings array (previously emptied [] in uncondensed_cl.json!)
      structuralFindingsRestoredCount: k01ToK07.k06Structural.findings.length,
      structuralFindingsRestored: k01ToK07.k06Structural.findings.map((f: any) => ({
        id: f.id,
        dim: f.structuralDimension,
        type: f.findingType,
        scope: f.analyticalScope,
        entities: asArr<string>(f.primaryEntities).map(stripPrefix),
        related: asArr<string>(f.relatedEntities).map(stripPrefix),
        measurements: asArr<Rec>(f.measurements).map((m) => ({ metric: m.metric, val: roundNum(m.value, 4) ?? m.value, unit: m.unit, cal: m.calibrationStatus })),
        observation: f.observation ?? f.summary ?? f.structuralClaim ?? null,
        limitationRefs: limCat.internMany(f.qualifications ?? f.limitations),
      })),
    },
    q08BirthTimeSensitivity: {
      boundarySensitivityEntries: (q07q08.q08DependabilityAndScenarios.boundarySensitivityMap?.entries ?? []).map((e: any) => ({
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
        return scenarios.map((s: any, idx: number) =>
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
      scenarioDeltas: stripBookkeepingObject(q07q08.q08DependabilityAndScenarios.stressTesting?.scenarioDeltas, limCat),
      robustNatalCoreBuckets: {
        countsByBucket: q07q08.q08DependabilityAndScenarios.robustNatalCore?.countsByBucket ?? {},
        bucketA_robust: (q07q08.q08DependabilityAndScenarios.robustNatalCore?.bucketA_robust_core ?? []).map((p: any) => ({
          id: p.propositionId,
          title: p.title,
          dom: p.domain,
          fam: p.indexFamily,
          subj: stripPrefix(p.subjectEntityId),
          stmt: p.statement,
          cls: p.dependabilityClass,
        })),
        bucketB_conditional: (q07q08.q08DependabilityAndScenarios.robustNatalCore?.bucketB_stable_and_conditional ?? []).map((p: any) => ({
          id: p.propositionId,
          title: p.title,
          dom: p.domain,
          fam: p.indexFamily,
          subj: stripPrefix(p.subjectEntityId),
          stmt: p.statement,
          cls: p.dependabilityClass,
        })),
        bucketC_sensitive: (q07q08.q08DependabilityAndScenarios.robustNatalCore?.bucketC_sensitive ?? []).map((p: any) => ({
          id: p.propositionId,
          title: p.title,
          dom: p.domain,
          fam: p.indexFamily,
          subj: stripPrefix(p.subjectEntityId),
          stmt: p.statement,
          cls: p.dependabilityClass,
        })),
        bucketD_indeterminate: (q07q08.q08DependabilityAndScenarios.robustNatalCore?.bucketD_indeterminate ?? []).map((p: any) => ({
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

  // =========================================================================
  // 4. Configurations (Yogas/Doshas) & Complete K05 Modifications (ALL I02–I14 + CIRs + DegreeSens)
  // =========================================================================
  const allConfigs = q05q06.expandedForensic.configurations ?? [];
  const yogaVecs = q05q06.normalizedCanonical.yogaVectorsByConfigId ?? {};
  const doshaVecs = q05q06.normalizedCanonical.doshaVectorsByConfigId ?? {};
  const dualRecs = q05q06.expandedForensic.dependabilityAndDualViews.recordsByConfigurationId ?? {};
  const k05 = k01ToK07.k05Interaction;

  const compactStateProp = (p: any) => {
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
    Object.entries(asRec(k05.stateTransitions?.byEntityId) ?? {}).map(([entId, ent]: [string, any]) => {
      const origProps = Object.fromEntries(
        Object.entries(asRec(ent?.originalState?.properties) ?? {}).map(([pk, pv]) => [pk, compactStateProp(pv)])
      );
      const resProps = Object.fromEntries(
        Object.entries(asRec(ent?.resultingState?.properties) ?? {}).map(([pk, pv]) => [pk, compactStateProp(pv)])
      );
      const changedProps = diffObjects(origProps, resProps) ?? null;
      return [
        stripPrefix(entId),
        {
          kind: ent?.entityKind ?? null,
          originalProps: origProps,
          changedResultingProps: changedProps,
          appliedModificationIds: asArr<any>(ent?.appliedModifications).map((m) => m.modificationId ?? m.id ?? m),
          residualConstraints: noteCat.internMany(ent?.residualState?.residualConstraints ?? ent?.residualConstraints),
        },
      ];
    })
  );

  const configurationsAndModifications = {
    coverageSummary: q05q06.normalizedCanonical.coverageSummary,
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
          strictQualState: dualRecs[c.configurationId]?.strictViewQualificationState ?? c.qualificationState,
          purity: c.purityClass,
          coverageRatio: roundNum(c.conditionCoverageRatio, 3),
          trustCeiling: c.dependability.overallDependabilityCeiling,
          participants: c.participants.map((p: any) => ({ id: stripPrefix(p.entityId ?? p.id ?? p), role: p.role ?? null })),
          vector: v ? Q05_DIMENSION_IDS.map((d) => ({ dim: d, state: v.vector?.[d]?.measurementState, val: roundNum(v.vector?.[d]?.scalarValue, 4) })) : [],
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
          strictQualState: dualRecs[c.configurationId]?.strictViewQualificationState ?? c.qualificationState,
          purity: c.purityClass,
          trustCeiling: c.dependability.overallDependabilityCeiling,
          participants: c.participants.map((p: any) => ({ id: stripPrefix(p.entityId ?? p.id ?? p), role: p.role ?? null })),
          originalCondition: v?.originalConditionSummary ?? prof?.originalCondition ?? null,
          residualStatus: v?.residualStatus ?? 'unresolved',
          qualifiedCancellationApplied: v?.qualifiedCancellationApplied ?? false,
          hasIndependentCompensation: v?.hasIndependentCompensation ?? false,
          mitigationCancellation: prof?.mitigationCancellationTransformation ?? null,
          independentCompensation: prof?.independentCompensation ?? null,
          residualCondition: prof?.residualCondition ?? null,
          vector: v ? Q06_DIMENSION_IDS.map((d) => ({ dim: d, state: v.vector?.[d]?.measurementState, val: roundNum(v.vector?.[d]?.scalarValue, 4) })) : [],
          limitationRefs: limCat.internMany(c.limitations),
        };
      }),
    clusters: stripBookkeepingObject(q05q06.expandedForensic.clusters, limCat),
    coexistenceInteractions: stripBookkeepingObject(q05q06.normalizedCanonical.coexistenceInteractions, limCat),
    // COMPLETE K05 RESTORATIONS (deduplicated: PML index + compact per-entity state transitions without duplicate orig/result blobs)
    k05PmlEntriesCount: k05.pml.entries.length,
    k05PmlEntries: k05.pml.entries.map((e: any) => ({
      id: e.modificationId,
      mech: e.mechanism,
      target: stripPrefix(e.targetEntity?.id),
      prop: e.targetProperty ?? e.originalState?.targetProperty ?? null,
      origClass: e.originalState?.qualitativeClass ?? null,
      origStatus: e.originalState?.status ?? null,
      resClass: e.resultingState?.qualitativeClass ?? null,
      resStatus: e.resultingState?.status ?? null,
      resConds: e.resultingState?.activeConditions ?? [],
      summary: e.appliedModification?.summary ?? null,
      residualConstraints: e.residualState?.residualConstraints ?? [],
    })),
    k05NeechaBhangaAudit: stripBookkeepingObject(k05.neechaBhangaAudit, limCat),
    k05ConfigurationIntegrityRecordsRestored: k05.configurationIntegrityRecords.map((r: any) => stripBookkeepingObject(r, limCat)),
    k05MechanismsCatalogRestored: {
      independentContributionsI02: stripBookkeepingObject(k05.independentContributionRecords, limCat),
      reinforcementsI03: stripBookkeepingObject(k05.reinforcementRecords, limCat),
      attenuationsI04: stripBookkeepingObject(k05.attenuationRecords, limCat),
      cancellationsVsCompensationsI05I06: stripBookkeepingObject(k05.cancellationVsCompensationRecords, limCat),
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

  // =========================================================================
  // 5. Conflicts & Reconciliation (K07 Complete — including Restored conflictResolutionMatrix)
  // =========================================================================
  const k07 = k01ToK07.k07Conflict;
  const conflictsAndReconciliation = {
    totalCirs: k07.cirRecords.length,
    fourAxisStatusDistribution: k07.fourAxisStatusDistribution,
    activeNcsFingerprints: Object.values(k07.natalConflictSignature?.fingerprints ?? {}).filter((f) => f.active),
    cirRecords: k07.cirRecords.map((c: any) => ({
      id: c.conflictId,
      family: c.primaryConflictFamily,
      relClass: c.relationshipClass,
      prop: c.propositionRef,
      subjects: asArr<string>(c.subjects).map(stripPrefix),
      poleA: c.structuredRationale?.sideASummary ?? null,
      poleB: c.structuredRationale?.sideBSummary ?? null,
      significance: c.intensityVsSignificance?.structuralSignificance ?? null,
      status: c.reconciliationStatus,
      reconciliationRefs: c.reconciliationRefs ?? [],
    })),
    reconciliationRecords: k07.reconciliationExecutionRecords.map((r: any) => ({
      id: r.id,
      cirRef: r.conflictRef,
      mechId: r.mechanismId,
      mechName: r.mechanismName,
      status: r.executionStatus,
      rationale: r.rationale,
    })),
    conflictResolutionMatrixRestored: k07.conflictResolutionMatrix.map((m: any) => stripBookkeepingObject(m, limCat)),
    conflictClusters: stripBookkeepingObject(k07.conflictDependencyGraph?.clusters, limCat),
    unreconcilableDiscrepancies: stripBookkeepingObject(k07.unreconcilableComputationalDiscrepancies, limCat),
    residualCandidateProbes: stripBookkeepingObject(k07.residualCandidateProbes, limCat),
  };

  // =========================================================================
  // 6. Natal Deliverability & All 9 Domains (K08 Complete — Zero Truncation)
  // =========================================================================
  const responsibilities = k08.planetaryResponsibilityProfiles.map((r) => {
    const baseConstraints = new Set(r.operatingConstraints.residualConstraints);
    const dedupConstraintRefs = r.constrainingMechanismRefs.filter((ref) => {
      if (baseConstraints.has(ref)) return false;
      if (ref.startsWith('lord_residual:') && baseConstraints.has(ref.slice('lord_residual:'.length))) return false;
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

  // ALL functional expression pathways (fixing `.slice(0, 48)`!)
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

  const deliverabilityAndDomains = {
    activeFingerprints: (k08.natalDeliverabilitySignature?.fingerprints ?? []).filter((f) => f.active),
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
    potentialDeliverabilityMatrix: stripBookkeepingObject(k08.potentialDeliverabilityMatrix, limCat),
    pathwayOverlaps: stripBookkeepingObject(k08.pathwayOverlaps, limCat),
    dependencyConcentrations: stripBookkeepingObject(k08.dependencyConcentrations, limCat),
    stressTestScenarios: stripBookkeepingObject(k08.stressTestScenarios, limCat),
    competingAxesPreserved: stripBookkeepingObject(k08.natalDeliverabilitySignature?.competingAxesPreserved, limCat),
    residualLimitations: limCat.internMany(k08.natalDeliverabilitySignature?.residualLimitations),
  };

  // =========================================================================
  // 7. Complete Natal K10 Adjudication (Deduplicated Findings Catalog + All Propositions)
  // =========================================================================
  const findingCatalog: Record<string, unknown> = {};
  const internK10Finding = (f: any): string => {
    if (!findingCatalog[f.id]) {
      findingCatalog[f.id] = {
        src: f.sourceModule,
        cat: f.outputCategory,
        pol: f.polarity,
        subj: stripPrefix(f.subjectRef),
        obs: f.observation,
        trust: f.trustCeiling,
        prov: f.isProvisional,
      };
    }
    return f.id;
  };

  const natalK10Complete = {
    k10Hash: k10Full.k10Hash,
    summaryCounts: k10Full.summaryCounts,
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
        raw: pr.lineageDedupAudit.rawSupportingClaimCount + pr.lineageDedupAudit.rawConstrainingClaimCount,
        indepSupport: pr.lineageDedupAudit.independentSupportingUnitCount,
        indepConstraint: pr.lineageDedupAudit.independentConstrainingUnitCount,
        indepMod: pr.lineageDedupAudit.independentModifyingUnitCount,
        collapsed: pr.lineageDedupAudit.collapsedDuplicateCount,
        note: pr.lineageDedupAudit.summaryNote,
      },
      findingIds: pr.rawFindings.map(internK10Finding),
      failedOrConditionalPrereqs: pr.prerequisiteNodes
        .filter((p) => p.qualificationStatus !== 'satisfied')
        .map((p) => ({ label: p.label, status: p.qualificationStatus, role: p.role, reason: p.blockingReason ?? null })),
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

  // Assemble Compact Canonical Full Natal (Pass B — Inspectable Saved Output)
  const fullNatalCompact: Rec = {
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

  // Capture Pass A (Pure Structural Deduplication without tuple-packing or repeated-prose interning) BEFORE Pass B string-interning!
  const pureDedupNatal = {
    epistemicAndConventions: structuredClone(epistemicAndConventions),
    chartFoundation: {
      ...structuredClone(chartFoundation),
      vargas: {
        divisionsCount: Object.keys(vargaCharts).length,
        byDivision: Object.fromEntries(
          Object.entries(vargaCharts).map(([div, chart]) => [
            div,
            {
              ascendantSign: asRec(chart)?.ascendantSign ?? asRec(asRec(chart)?.ascendant)?.sign ?? null,
              placements: asArr<Rec>(asRec(chart)?.placements ?? asRec(chart)?.planets)
                .filter((p) => String(p.name ?? p.planet ?? '') !== 'Ascendant')
                .map((p) => ({
                  planet: p.name ?? p.planet,
                  sign: p.sign ?? null,
                  signIndex: p.signIndex ?? p.sign_index ?? null,
                  degreeInSign: roundNum(p.degreeInSign ?? p.degree, 3),
                  house: p.house ?? null,
                  dignity: p.dignity ?? null,
                })),
            },
          ])
        ),
      },
    },
    relationalAndStructural: {
      ...structuredClone(relationalAndStructural),
      panchadhaMaitri: pmMod?.matrix ?? Object.fromEntries(
        pmEdges.map((e) => [`${stripPrefix(e.sourceEntityId)}->${stripPrefix(e.targetEntityId)}`, e.attributes])
      ),
      grahaDrishtiAndConjunctions: {
        drishtiEdges: k01ToK07.k04Relational.nig.edges
          .filter((e) => e.chartFrame === 'vedic_lahiri' && e.family === 'aspect' && (e.relationshipType === 'parashari_graha_drishti' || e.relationshipType === 'parashari_house_drishti'))
          .map((e) => ({
            source: stripPrefix(e.sourceEntityId),
            target: e.targetEntityId,
            relationshipType: e.relationshipType,
            drishtiType: e.attributes?.drishtiType ?? '7th_full',
            sourceHouse: e.attributes?.sourceHouse ?? null,
            targetHouse: e.attributes?.targetHouse ?? null,
          })),
        d1Conjunctions: k01ToK07.k04Relational.nig.edges
          .filter((e) => e.chartFrame === 'vedic_lahiri' && e.family === 'association' && e.relationshipType === 'conjunct_in_d1_rashi_sign')
          .map((e) => ({
            planetA: stripPrefix(e.sourceEntityId),
            planetB: stripPrefix(e.targetEntityId),
            sign: e.attributes?.sign ?? null,
            house: e.attributes?.house ?? null,
          })),
      },
    },
    configurationsAndModifications: structuredClone(configurationsAndModifications),
    conflictsAndReconciliation: structuredClone(conflictsAndReconciliation),
    deliverabilityAndDomains: structuredClone(deliverabilityAndDomains),
    natalK10Complete: structuredClone(natalK10Complete),
    sharedCatalogs: {
      limitationsAndCaveats: limCat.toObject(),
      notesAndConstraints: noteCat.toObject(),
    },
  };

  (fullNatalCompact.sharedCatalogs as Rec).repeatedProse = internRepeatedProse(fullNatalCompact, 'S', 26);

  // =========================================================================
  // TEMPORAL DOCUMENT (Full Temporal Intelligence — References Natal IDs, Zero Natal Duplication)
  // =========================================================================
  const tLimCat = new RefCatalog('TL');
  const t06MethodCatalog: Record<string, unknown> = {};
  for (const dom of K08_DOMAIN_IDS) {
    for (const m of t06ToT08All9[dom].t06.methodRegistry ?? []) {
      if (!t06MethodCatalog[m.methodId]) {
        t06MethodCatalog[m.methodId] = {
          displayName: m.displayName,
          clockId: m.clockId,
          maturityLevel: m.maturityLevel,
          lineageCluster: m.lineageCluster ?? null,
        };
      }
    }
  }

  const t01 = tempEngine.t01!;
  const t02 = tempEngine.t02!;
  const t03 = tempEngine.t03!;
  const t04 = tempEngine.t04!;
  const t05 = tempEngine.t05!;
  const k09 = tempEngine.k09!;

  const t04PrereqSchema = Object.fromEntries(
    asArr<Rec>(t04.activationRecords[0]?.prerequisites).map((p) => [
      String(p.family).slice(0, 4),
      { family: p.family, role: p.role },
    ])
  );

  const fullTemporalCompact: any = {
    epistemicAndNatalReference: {
      schemaVersion: 'full_temporal_intelligence.v1',
      targetDateIso: TARGET_DATE_ISO,
      targetUtcIso: TARGET_UTC_ISO,
      natalReference: {
        profileId: natalBundle.profileId,
        natalCacheIdentityHash: natalBundle.natalCacheIdentityHash,
        bridgeStatus: natalBundle.bridge.bridgeReport.bridgeStatus,
        note: 'Zero natal placement, Shadbala, Yoga, K08 responsibility, or K10 payload duplication; resolve entity/responsibility/pathway IDs against Full Natal.',
      },
      temporalCacheIdentityHash: tempEngine.temporalCacheIdentityHash,
      provenanceAndEphemeris: tempEngine.t01ToT08Provenance,
      deferredMechanismsT03: stripBookkeepingObject(t03.deferredMechanisms, tLimCat),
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
      activeIntervals: t02.activeIntervals.map((iv: any) => ({
        id: iv.intervalId,
        level: iv.hierarchyLevel,
        lord: iv.lord,
        start: iv.startUtc,
        endExcl: iv.endUtcExclusive,
        progress: roundNum(iv.progressFractionAtTarget, 4),
      })),
      upcomingTransitions: k09.transitions,
      clockRegistry: k09.clockRegistry.map((c: any) => ({ id: c.clockId, label: c.methodologyName ?? c.label ?? null, available: Boolean(c.available ?? c.active) })),
      // TPAP & PeriodLordDossiers reference Natal planet + responsibility IDs without re-copying Natal dossiers
      tpapProfiles: t02.tpapProfiles.map((tp: any) => ({
        id: tp.tpapId,
        planet: tp.planet,
        activeLevels: tp.activeLevels,
        intervalIds: tp.intervalIds,
        scaleRoles: tp.scaleRoles,
        respDelivs: asArr<Rec>(tp.perResponsibilityDeliverabilities).map((r) => ({
          respId: r.responsibilityId ?? null,
          fnRef: r.targetFunctionRef,
          kind: r.responsibilityKind,
          k08Status: r.k08Status,
        })),
        dedupDistinctMechCount: tp.deduplicatedDistinctMechanismCount,
      })),
      periodLordDossiers: k09.periodLordDossiers.map((d: any) => ({
        planet: d.planet,
        activeAtLevels: d.activeAtLevels,
        temporalAuthority: d.temporalAuthority,
        residualConstraintRefs: tLimCat.internMany(d.residualConstraints),
      })),
      coPeriodInteractions: t02.coPeriodInteractions.map((cpi: any) => ({
        high: cpi.higherLevel,
        low: cpi.lowerLevel,
        highLord: cpi.higherLord,
        lowLord: cpi.lowerLord,
        selfPeriod: cpi.isSamePlanetSelfPeriod,
        types: cpi.interactionTypes,
        orientation: cpi.orientation,
        sharedHouses: cpi.sharedHouseNumbers,
        sharedConfigs: asArr<string>(cpi.sharedConfigurationIds).map(stripPrefix),
        rationales: cpi.rationales ?? (cpi.rationale ? [cpi.rationale] : []),
      })),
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
      contacts: t03.contacts.map((c: any) => ({
        trPlanet: c.transitingPlanet,
        natalTarget: stripPrefix(c.natalTargetRef),
        natalLonDeg: roundNum(c.natalTargetLonDeg, 4),
        code: c.interactionCode,
        targetDeg: c.targetAngleDeg,
        orbLimitDeg: c.orbLimitDeg,
        sepDeg: roundNum(c.currentAngularSepDeg, 4),
        orbOffsetDeg: roundNum(c.currentOrbOffsetDeg, 4),
        withinOrb: c.withinOrbAtTarget,
        phase: c.phaseAtTarget,
        speedDegDay: roundNum(c.relativeSpeedDegPerDay, 4),
        velStatus: c.velocityStatus,
        passes: asArr<Rec>(c.passes).map((p) => ({
          start: p.startUtcIso ?? p.windowStartUtcIso ?? null,
          exact: p.exactUtcIso ?? null,
          end: p.endUtcExclusiveIso ?? p.windowEndUtcExclusiveIso ?? null,
          dir: p.direction ?? p.stationDirection ?? null,
        })),
      })),
      ashtakavargaBindings: t03.ashtakavargaBindings.map((b: any) => ({
        planet: b.planet,
        sign: b.transitSignName,
        bav: b.bavBindus,
        sav: b.savTotalBindus,
        contributors: asArr(b.contributorPlanetsPresent),
        status: b.dataStatus,
      })),
      natalSusceptibilities: stripBookkeepingObject(t03.natalSusceptibilities, tLimCat),
      periodAlignments: stripBookkeepingObject(t03.periodAlignments, tLimCat),
    },
    activationT04K09: {
      stageOrderExecuted: t04.stageOrderExecuted,
      dependencyGraphSummary: {
        nodeCount: t04.activationDependencyGraph.nodeCount,
        edgeCount: t04.activationDependencyGraph.edgeCount,
        sccComponents: t04.activationDependencyGraph.sccComponentsDetected.map((s: string[]) => s.map(stripPrefix)),
        cyclicNonAmpEnforced: t04.activationDependencyGraph.cyclicNonAmplificationEnforced,
      },
      prerequisiteSchemaOnce: t04PrereqSchema,
      activationRecords: t04.activationRecords.map((r: any) => ({
        id: r.activationId,
        subj: stripPrefix(r.subjectRef),
        type: r.subjectType,
        status: r.activationStatus,
        expr: r.expressionResult,
        blockedNaive: Boolean(r.blockedNaiveContactOnly),
        blockedPeriodOnly: Boolean(r.blockedPeriodOwnershipOnly),
        prereqs: Object.fromEntries(
          asArr<Rec>(r.prerequisites).map((p) => [String(p.family).slice(0, 4), p.value])
        ),
      })),
      orderedModifications: t04.orderedInteractionsAndModifications.map((m: any) => ({
        stage: m.stage,
        target: stripPrefix(m.targetRef),
        cls: m.interactionClass,
        dist: m.distinctionKind,
        supp: asArr<string>(m.supportingImpactRefs).map(stripPrefix),
        cons: asArr<string>(m.constrainingImpactRefs).map(stripPrefix),
        rationale: m.rationale,
      })),
      ytap: stripBookkeepingObject(t04.yogaTemporalProfilesYTAP, tLimCat),
      dtap: stripBookkeepingObject(t04.doshaTemporalProfilesDTAP, tLimCat),
      tfep: t04.temporalFunctionalPathwaysTFEP.map((p: any) => ({
        target: stripPrefix(p.targetRef ?? p.pathwayRef),
        ori: p.orientation ?? null,
        status: p.activationStatus ?? null,
        suppRefs: asArr<string>(p.supportingRefs),
        consRefs: asArr<string>(p.constrainingRefs),
        note: p.residualNote ?? p.summary ?? null,
      })),
      emergentStructuresES: stripBookkeepingObject(t04.emergentStructuresES, tLimCat),
      residualRecordsTR: asArr<any>(t04.residualRecordsTR).map((tr) => {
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
              natalBaseline: natalBundle.k08!.domainDeliverability[domId].functionalDeliverabilitySummary,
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
              subfunctions: dp.dynamicFunctionalRecords.map((df: any) => ({
                id: df.subfunctionId,
                label: df.label,
                dynStatus: df.dynamicStatus,
                dfCodes: df.dfDescriptorCodes,
                suppPathwayIds: df.activeSupportingPathwayRefs ?? [],
                altPathwayIds: df.activeAlternativeBackupRefs ?? [],
                consPathwayIds: df.activeConstrainingPathwayRefs ?? [],
                blockingPrereqIds: df.blockingPrerequisiteRefs ?? [],
              })),
            },
          ];
        })
      ),
      crossDomainInteractions: stripBookkeepingObject(t05.crossDomainInteractions, tLimCat),
      emergentPhasesELPR: stripBookkeepingObject(t05.emergentPhasesELPR, tLimCat),
      phaseTransitions: stripBookkeepingObject(t05.phaseTransitions, tLimCat),
      dynamicStructuralSignatureDTSS: stripBookkeepingObject(t05.dynamicStructuralSignatureDTSS, tLimCat),
      k09ConflictReconciliationLedger: stripBookkeepingObject(k09.conflictReconciliationLedger, tLimCat),
    },
    multiClockConvergenceAndAdjudicationAll9DomainsT06ToT08: {
      t06MethodCatalogOnce: t06MethodCatalog,
      crossDomainSummaryTable: K08_DOMAIN_IDS.map((domId) => {
        const { t06, t07, t08 } = t06ToT08All9[domId];
        return {
          domain: domId,
          mccdVerdict: t06.multiClockDossierMCCD?.verdict ?? null,
          eprLadder: t07.eventPropositionEPR?.ladderLevel ?? null,
          aprMode: t07.actionPropositionAPR?.actionMode ?? null,
          candidateWindows: t07.candidateWindows.length,
          blockedPathways: t07.blockedPathways.length,
          t08Class: t08.conclusionClass,
          t08Verdict: t08.atidDossier?.AT16_conclusionClassificationAndVerdict?.primaryVerdict ?? null,
          precisionCeiling: t08.precisionCeiling,
          wCore: t06.multiClockDossierMCCD?.supportingWCoreTimeInterval ?? null,
        };
      }),
      byDomain: Object.fromEntries(
        K08_DOMAIN_IDS.map((domId) => {
          const { t06, t07, t08 } = t06ToT08All9[domId];
          // Avoid re-duplicating full window objects inside PAIT (reference windowIds instead!)
          const paitClean = t07.pursuitAlignmentPAIT
            ? {
                paitId: t07.pursuitAlignmentPAIT.paitId,
                tenDimensions: t07.pursuitAlignmentPAIT.tenDimensions,
                strategicWindowIds: asArr<Rec>(t07.pursuitAlignmentPAIT.strategicWindows).map((w) => w.windowId),
                tacticalWindowIds: asArr<Rec>(t07.pursuitAlignmentPAIT.tacticalWindows).map((w) => w.windowId),
                recommendedModes: (t07.pursuitAlignmentPAIT as any).recommendedPursuitModes ?? null,
                actionPosture: (t07.pursuitAlignmentPAIT as any).actionPostureSummary ?? null,
              }
            : null;
          const k10Prop = t08.k10Bundle?.propositionResults?.[0] ?? null;

          return [
            domId,
            {
              t06Convergence: {
                mccd: stripBookkeepingObject(t06.multiClockDossierMCCD, tLimCat),
                evaluatedWindows: t06.evaluatedWindows.map((w: any) => ({
                  methodId: w.methodId,
                  polarity: w.polarity,
                  mandatoryExcl: w.isMandatoryExclusion,
                  start: w.startUtcIso,
                  endExcl: w.endUtcExclusiveIso,
                  rationale: w.rationale ?? w.summary ?? null,
                })),
                pairwiseAssessments: t06.pairwiseAssessments.map((pa: any) => ({
                  a: pa.methodA,
                  b: pa.methodB,
                  type: pa.convergenceType ?? pa.relationship ?? null,
                  sharedWindow: pa.sharedWindow ?? null,
                  noteRef: tLimCat.intern(pa.note ?? pa.rationale),
                })),
                divergences: stripBookkeepingObject(t06.divergences, tLimCat),
                lomo: stripBookkeepingObject(t06.leaveOneMethodOutLOMO, tLimCat),
                loco: stripBookkeepingObject(t06.leaveOneClockOrClusterOutLOCO, tLimCat),
              },
              t07WindowsAndPursuit: {
                epr: stripBookkeepingObject(t07.eventPropositionEPR, tLimCat),
                apr: stripBookkeepingObject(t07.actionPropositionAPR, tLimCat),
                candidateWindows: t07.candidateWindows.map((w: any) => ({
                  id: w.windowId,
                  kind: w.windowKind,
                  scale: w.horizonScale,
                  pathway: w.pathwayLabel ?? w.pathwayId,
                  start: w.startUtcIso,
                  endExcl: w.endUtcExclusiveIso,
                  days: w.durationDays,
                  status: w.qualificationStatus,
                  ladder: w.activationLadder,
                  support: w.supportingBasis ?? w.supportingClockRefs ?? [],
                  gates: w.constrainingGates ?? w.blockingFactors ?? [],
                })),
                blockedPathways: t07.blockedPathways.map((bp: any) => ({
                  pathway: bp.pathwayLabel ?? bp.pathwayId,
                  reason: bp.blockedReason ?? bp.blockingReason ?? null,
                  gates: bp.gatingPrerequisites ?? bp.failedPrerequisiteRefs ?? [],
                })),
                windowComparisons: stripBookkeepingObject(t07.windowComparisons, tLimCat),
                pait: paitClean,
                muhurtaAssessment: stripBookkeepingObject(t07.muhurtaAssessment, tLimCat),
              },
              t08Adjudication: {
                t08Hash: t08.t08Hash,
                evalMode: t08.evaluationMode,
                asOfDate: t08.asOfEvaluationDateIso,
                conclusionClass: t08.conclusionClass,
                primaryVerdict: t08.atidDossier?.AT16_conclusionClassificationAndVerdict?.primaryVerdict ?? k10Prop?.verdict.adjudicatedVerdict ?? null,
                precisionCeiling: t08.precisionCeiling,
                uncertainty8D: t08.uncertainty8D,
                threeRobustCores: stripBookkeepingObject(t08.threeRobustCores, tLimCat),
                sensitivityFamilies: t08.sensitivityFamilies.map((sf: any) => ({
                  id: sf.familyId,
                  status: sf.stabilityStatus,
                  shiftsCeiling: sf.shiftsPrecisionCeiling,
                  preservesGates: sf.preservesMandatoryGates,
                  rationale: sf.rationale,
                })),
                nonEventAssessment: stripBookkeepingObject(t08.nonEventAssessment, tLimCat),
                baselineAndAblation: stripBookkeepingObject(t08.baselineAndAblation, tLimCat),
                tmr16OpsCount: t08.tmr16Operations?.length ?? 0,
                prospectiveReg: t08.prospectiveRegistrationPayload?.registrationStatus ?? 'pre_registered',
                epistemicNoticeRefs: tLimCat.internMany(t08.epistemicNotices),
                k10Summary: k10Prop
                  ? {
                      init: k10Prop.verdict.initialProposedVerdict,
                      fin: k10Prop.verdict.adjudicatedVerdict,
                      changed: k10Prop.verdict.verdictChangedFromInitial,
                      sufficiencyTier: k10Prop.sufficiencyLedger.overallSufficiencyTier,
                      summary: k10Prop.verdict.adjudicationSummary,
                      gaps: k10Prop.verdict.followUpGapRequests.map((g: any) => ({ kind: g.gapKind, prio: g.priority, rationale: g.rationale })),
                    }
                  : null,
              },
            },
          ];
        })
      ),
    },
    sharedCatalogs: {
      limitationsNotesAndNotices: tLimCat.toObject(),
      repeatedProse: {},
    },
  };

  // =========================================================================
  // Build Pure Deduplication Baseline (Pass A — NO repeatedProse string interning,
  // unpacked objects instead of tuple arrays) for clean Dedup vs Representation split
  // =========================================================================
  const pureDedupTemporal = {
    ...structuredClone(fullTemporalCompact),
    sharedCatalogs: {
      limitationsNotesAndNotices: tLimCat.toObject(),
    },
    multiClockConvergenceAndAdjudicationAll9DomainsT06ToT08: {
      t06MethodCatalogOnce: t06MethodCatalog,
      crossDomainSummaryTable: fullTemporalCompact.multiClockConvergenceAndAdjudicationAll9DomainsT06ToT08.crossDomainSummaryTable,
      byDomain: Object.fromEntries(
        K08_DOMAIN_IDS.map((domId) => {
          const domObj = (fullTemporalCompact.multiClockConvergenceAndAdjudicationAll9DomainsT06ToT08.byDomain as any)[domId];
          return [
            domId,
            {
              ...structuredClone(domObj),
              t06Convergence: {
                ...structuredClone(domObj.t06Convergence),
                pairwiseAssessments: t06ToT08All9[domId].t06.pairwiseAssessments.map((pa: any) => ({
                  methodA: pa.methodA,
                  methodB: pa.methodB,
                  convergenceType: pa.convergenceType ?? pa.relationship ?? null,
                  sharedWindow: pa.sharedWindow ?? null,
                  note: pa.note ?? pa.rationale ?? null,
                })),
              },
            },
          ];
        })
      ),
    },
  };

  fullTemporalCompact.sharedCatalogs.repeatedProse = internRepeatedProse(fullTemporalCompact, 'TS', 26);

  const buildMs = Number((performance.now() - tBuildStart).toFixed(2));

  // =========================================================================
  // Automated Completeness & Fidelity Assertions
  // =========================================================================
  const parityAssertions = {
    planetsAll9Present: Object.keys((fullNatalCompact.chartFoundation as any).planets).length === 9,
    rahuKetuShadbalaStrictlyNull:
      (fullNatalCompact.chartFoundation as any).planets.Rahu.shadbala === null &&
      (fullNatalCompact.chartFoundation as any).planets.Ketu.shadbala === null,
    rahuKetuBavStrictlyNull:
      (fullNatalCompact.chartFoundation as any).planets.Rahu.ashtakavargaBav === null &&
      (fullNatalCompact.chartFoundation as any).planets.Ketu.ashtakavargaBav === null,
    housesAll12Present: (fullNatalCompact.chartFoundation as any).houses.length === 12,
    vargasMatchRawCount: Object.keys(vargaCharts).length === (fullNatalCompact.chartFoundation as any).vargas.divisionsCount,
    k06FindingsRestoredMatchRaw:
      k01ToK07.k06Structural.findings.length ===
      (fullNatalCompact.relationalAndStructural as any).k06StructuralArchitecture.structuralFindingsRestored.length,
    k05PmlMatchRaw:
      k05.pml.entries.length === (fullNatalCompact.configurationsAndModifications as any).k05PmlEntries.length,
    k05CirsRestoredMatchRaw:
      k05.configurationIntegrityRecords.length ===
      (fullNatalCompact.configurationsAndModifications as any).k05ConfigurationIntegrityRecordsRestored.length,
    k07CirsMatchRaw:
      k07.cirRecords.length === (fullNatalCompact.conflictsAndReconciliation as any).cirRecords.length,
    k07MatrixRestoredMatchRaw:
      k07.conflictResolutionMatrix.length ===
      (fullNatalCompact.conflictsAndReconciliation as any).conflictResolutionMatrixRestored.length,
    k08ResponsibilitiesMatchRaw:
      k08.planetaryResponsibilityProfiles.length ===
      (fullNatalCompact.deliverabilityAndDomains as any).planetaryResponsibilities.length,
    k08PathwaysUntruncatedMatchRaw:
      k08.functionalExpressionPathways.length ===
      (fullNatalCompact.deliverabilityAndDomains as any).allFunctionalExpressionPathwaysUntruncated.length,
    k10FullAll9DomainsAndCdrsPresent:
      (fullNatalCompact.natalK10Complete as any).propositionsCount === k10Full.propositionResults.length &&
      K08_DOMAIN_IDS.every((d) =>
        (fullNatalCompact.natalK10Complete as any).propositions.some((p: any) => p.id === `prop_domain:${d}`)
      ),
    temporalAll9DynamicDomainsPresent:
      Object.keys(fullTemporalCompact.dynamicDomainsT05K09.domainsAll9).length === 9,
    temporalAll9T06ToT08Present:
      Object.keys(fullTemporalCompact.multiClockConvergenceAndAdjudicationAll9DomainsT06ToT08.byDomain).length === 9,
    temporalZeroNatalDuplicationKeys:
      !('planets' in fullTemporalCompact) &&
      !('vargas' in fullTemporalCompact) &&
      !JSON.stringify(fullTemporalCompact.chronologyAndPeriodsT01T02K09.tpapProfiles).includes('"shadbala":'),
    limitationCatalogCount: limCat.size(),
    natalRepeatedProseCatalogCount: Object.keys((fullNatalCompact.sharedCatalogs as Rec).repeatedProse as Rec).length,
    temporalCatalogCount: tLimCat.size(),
    temporalRepeatedProseCatalogCount: Object.keys(fullTemporalCompact.sharedCatalogs.repeatedProse).length,
    k10FindingCatalogCount: Object.keys(findingCatalog).length,
  };

  for (const [k, ok] of Object.entries(parityAssertions)) {
    if (ok === false) {
      throw new Error(`Parity assertion failed for ${fixtureKey}: ${k}`);
    }
  }

  return {
    fullNatalCompact,
    fullTemporalCompact,
    pureDedupNatal,
    pureDedupTemporal,
    parityAssertions,
    buildMs,
  };
}

async function main() {
  fs.mkdirSync(OUT_DIR, { recursive: true });
  const summary: Record<string, unknown> = {
    generatedAtUtc: new Date().toISOString(),
    targetDateIso: TARGET_DATE_ISO,
    tokenizerNote: 'No local BPE tokenizer package is installed in package.json; all token figures are explicit estimates from UTF-8 bytes.',
    benchmarks: {},
  };

  for (const fixtureKey of ['freeastroapi_chris4_v2', 'astroway_chris4'] as const) {
    console.log(`\n=== Processing ${fixtureKey} ===`);
    const resolved = resolveFixtureEngine(fixtureKey);
    const out = buildDeduplicatedOutputs(fixtureKey, resolved);

    // Baseline comparisons (in-memory)
    const slices12 = buildAllNatalSlicesMap(resolved.tempEngine);
    const slices16 = {
      ...slices12,
      domains: projectChartIntelligenceSlice(resolved.tempEngine, 'domains', { houseFrame: 'whole_sign', laboratoryActive: true }),
      temporal: projectChartIntelligenceSlice(resolved.tempEngine, 'temporal', { houseFrame: 'whole_sign', laboratoryActive: true }),
      lab_models: projectChartIntelligenceSlice(resolved.tempEngine, 'lab_models', { houseFrame: 'whole_sign', laboratoryActive: true }),
      lab_refinements: projectChartIntelligenceSlice(resolved.tempEngine, 'lab_refinements', { houseFrame: 'whole_sign', laboratoryActive: true }),
    };

    const digests = await assembleChartDigests({
      chartSourceKind: 'fixture',
      fixtureKey,
      targetDateIso: TARGET_DATE_ISO,
      houseFrame: 'whole_sign',
      needTiming: true,
    });

    const rawNatalSize =
      utf8Bytes(resolved.natalBundle) + utf8Bytes(resolved.k10Full);
    const rawTemporalSize =
      utf8Bytes(resolved.tempEngine.k09) +
      utf8Bytes(resolved.tempEngine.t01) +
      utf8Bytes(resolved.tempEngine.t02) +
      utf8Bytes(resolved.tempEngine.t03) +
      utf8Bytes(resolved.tempEngine.t04) +
      utf8Bytes(resolved.tempEngine.t05) +
      utf8Bytes(resolved.t06ToT08All9);

    const slices16NatalOnlyBytes = utf8Bytes({ ...slices12, domains_natal_subset: slices16.domains });
    const slices16AllBytes = utf8Bytes(slices16);
    const digestNatalBytes = utf8Bytes(digests.natalDigest);
    const digestTimingBytes = utf8Bytes(digests.timingDigest);

    const passANatalBytes = utf8Bytes(out.pureDedupNatal);
    const passATemporalBytes = utf8Bytes(out.pureDedupTemporal);
    const passBNatalBytes = utf8Bytes(out.fullNatalCompact);
    const passBTemporalBytes = utf8Bytes(out.fullTemporalCompact);
    const passBNatalFormattedBytes = Buffer.byteLength(JSON.stringify(out.fullNatalCompact, null, 2), 'utf8');
    const passBTemporalFormattedBytes = Buffer.byteLength(JSON.stringify(out.fullTemporalCompact, null, 2), 'utf8');

    // Write full inspectable JSON files to disk
    const natalPath = path.join(OUT_DIR, `${fixtureKey}.full_natal.json`);
    const temporalPath = path.join(OUT_DIR, `${fixtureKey}.full_temporal.json`);
    fs.writeFileSync(natalPath, JSON.stringify(out.fullNatalCompact, null, 2));
    fs.writeFileSync(temporalPath, JSON.stringify(out.fullTemporalCompact, null, 2));

    // Also compute section-by-section breakdown of Pass B Full Natal & Full Temporal
    const natalBlockBytes = Object.fromEntries(
      Object.entries(out.fullNatalCompact).map(([k, v]) => [k, utf8Bytes(v)])
    );
    const temporalBlockBytes = Object.fromEntries(
      Object.entries(out.fullTemporalCompact).map(([k, v]) => [k, utf8Bytes(v)])
    );

    const report = {
      fixtureKey,
      timingsMs: {
        ...resolved.timings,
        dedupExtractorMs: out.buildMs,
      },
      sizesBytes: {
        rawEngineNatalPlusK10: rawNatalSize,
        rawEngineTemporalAll9: rawTemporalSize,
        slices16AllCompact: slices16AllBytes,
        slices12NatalCompact: utf8Bytes(slices12),
        existingNatalDigestCompact: digestNatalBytes,
        existingTimingDigestCompact: digestTimingBytes,
        passA_pureDedupNatalCompact: passANatalBytes,
        passA_pureDedupTemporalCompact: passATemporalBytes,
        passB_canonicalFullNatalCompact: passBNatalBytes,
        passB_canonicalFullNatalFormatted: passBNatalFormattedBytes,
        passB_canonicalFullNatalGzip: gzipBytes(out.fullNatalCompact),
        passB_canonicalFullTemporalCompact: passBTemporalBytes,
        passB_canonicalFullTemporalFormatted: passBTemporalFormattedBytes,
        passB_canonicalFullTemporalGzip: gzipBytes(out.fullTemporalCompact),
        passB_combinedCompact: passBNatalBytes + passBTemporalBytes,
      },
      tokenEstimates: {
        existingNatalDigest: estimateTokens(digestNatalBytes),
        existingTimingDigest: estimateTokens(digestTimingBytes),
        passA_pureDedupNatal: estimateTokens(passANatalBytes),
        passB_canonicalFullNatal: estimateTokens(passBNatalBytes),
        passA_pureDedupTemporal: estimateTokens(passATemporalBytes),
        passB_canonicalFullTemporal: estimateTokens(passBTemporalBytes),
        passB_combinedNatalPlusTemporal: estimateTokens(passBNatalBytes + passBTemporalBytes),
      },
      dedupVsRepresentationSplit: {
        natal: {
          rawToPassA_pureDedupRatio: Number((rawNatalSize / passANatalBytes).toFixed(2)),
          digestToPassA_bytesSaved: digestNatalBytes - passANatalBytes,
          passAToPassB_representationBytesSaved: passANatalBytes - passBNatalBytes,
          passAToPassB_representationPct: Number((((passANatalBytes - passBNatalBytes) / passANatalBytes) * 100).toFixed(1)),
          digestToPassB_reductionPct: Number((((digestNatalBytes - passBNatalBytes) / digestNatalBytes) * 100).toFixed(1)),
        },
        temporal: {
          rawToPassA_pureDedupRatio: Number((rawTemporalSize / passATemporalBytes).toFixed(2)),
          digestToPassA_bytesSaved: digestTimingBytes - passATemporalBytes,
          passAToPassB_representationBytesSaved: passATemporalBytes - passBTemporalBytes,
          passAToPassB_representationPct: Number((((passATemporalBytes - passBTemporalBytes) / passATemporalBytes) * 100).toFixed(1)),
          digestToPassB_reductionPct: Number((((digestTimingBytes - passBTemporalBytes) / digestTimingBytes) * 100).toFixed(1)),
        },
      },
      blockBreakdownBytes: {
        fullNatal: natalBlockBytes,
        fullTemporal: temporalBlockBytes,
      },
      parityAssertions: out.parityAssertions,
      outputFiles: {
        natalJson: path.relative(process.cwd(), natalPath),
        temporalJson: path.relative(process.cwd(), temporalPath),
      },
      _unusedRefCheck: slices16NatalOnlyBytes,
    };

    (summary.benchmarks as Rec)[fixtureKey] = report;
    console.log(JSON.stringify(report, null, 2));
  }

  const summaryPath = path.join(OUT_DIR, 'benchmark_summary.json');
  fs.writeFileSync(summaryPath, JSON.stringify(summary, null, 2));
  console.log(`\nSaved complete files + benchmark_summary.json to ${path.relative(process.cwd(), OUT_DIR)}`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
