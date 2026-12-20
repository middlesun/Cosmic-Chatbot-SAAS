/**
 * CosmicCouncil — Pure Deterministic Hybrid Markdown Consultation Sheet Renderer (Phase 1)
 *
 * Transforms Canonical Dedup Form A JSON (`NatalDedupDocument` + optional `TemporalDedupDocument`)
 * into three lossless/scoped Hybrid Markdown Consultation Sheets:
 *   1. `full`   — Flagship Portable Chart Intelligence `.md` (~110–145 KB Natal + ~45–65 KB Temporal)
 *   2. `micro`  — Fast Consultation Sheet `.md` (~35–55 KB Natal + ~15–25 KB Temporal)
 *   3. `domain` — Targeted Domain Slice `.md` (Natal bedrock + single K08 domain + K10 + T06–T08)
 *
 * Strict Non-Negotiable Constraints:
 *  - Pure Web-Standard TypeScript (`0 node:*` imports; Cloudflare Workers safe).
 *  - ZERO `[H]` AI-written guesses or fabricated interpretations.
 *  - ZERO fabricated probabilities (`canonicalEventProbability: null`), zero composite scores
 *    (`compositeAuthorized: false`), `I01` non-subtraction (`S` vs `C`, `T_S` vs `T_C`),
 *    Rahu/Ketu Shadbala & BAV strictly `null` (never `0`), explicit `empiricalStatus: 'not_validated'`.
 *  - Strict tradition isolation (Vedic Sidereal strictly separated from Western Tropical).
 *  - Populated `nakshatraLord` & `kpSubLord` (zero nulls) and exact per-planet minimum Shadbala
 *    thresholds (zero Sun-ref leakage).
 */

import {
  computeVimshottariTimeline,
  getNakshatraAndSubs,
  getNaturalSignRelationship,
  normalizeDeg,
  SIGN_ABBR,
  SIGN_LORDS,
  SIGNS,
  VIMSHOTTARI_ORDER,
} from '../jyotishMath';
import {
  BPHS_CLASSICAL_MIN_RUPAS,
  MODERN_SOFTWARE_MIN_RUPAS,
} from '../v2Engine/canonicalStrength/associated/minimumStrength';
import {
  VIMSHOTAKA_SCHEME_WEIGHTS,
  VIMSHOPAKA_DIGNITY_POINTS,
  type VimshopakaSchemeName,
} from '../v2Engine/localVedicMath';
import type { Classical7Planet } from '../v2Engine/localAshtakavarga';
import {
  HYBRID_MD_K08_DOMAINS,
  type DedupRecord,
  type HybridMdDomainId,
  type MarkdownRenderMode,
  type MarkdownRenderOptions,
  type MarkdownRenderResult,
  type NatalDedupDocument,
  type TemporalDedupDocument,
} from './dedupTypes';

const ALL_9_GRAHAS = [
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

const CLASSICAL_7: readonly Classical7Planet[] = [
  'Sun',
  'Moon',
  'Mars',
  'Mercury',
  'Jupiter',
  'Venus',
  'Saturn',
];

const PLANET_ABBR: Record<string, string> = {
  Ascendant: 'Asc',
  Sun: 'Su',
  Moon: 'Mo',
  Mars: 'Ma',
  Mercury: 'Me',
  Jupiter: 'Ju',
  Venus: 'Ve',
  Saturn: 'Sa',
  Rahu: 'Ra',
  Ketu: 'Ke',
};

const MOOLATRIKONA_BANDS: Record<
  Classical7Planet,
  { signIndex: number; minDeg: number; maxDeg: number }
> = {
  Sun: { signIndex: 4, minDeg: 0, maxDeg: 20 },
  Moon: { signIndex: 1, minDeg: 3, maxDeg: 30 },
  Mars: { signIndex: 0, minDeg: 0, maxDeg: 12 },
  Mercury: { signIndex: 5, minDeg: 15, maxDeg: 20 },
  Jupiter: { signIndex: 8, minDeg: 0, maxDeg: 10 },
  Venus: { signIndex: 6, minDeg: 0, maxDeg: 15 },
  Saturn: { signIndex: 10, minDeg: 0, maxDeg: 20 },
};

const OWN_SIGNS: Record<Classical7Planet, readonly number[]> = {
  Sun: [4],
  Moon: [3],
  Mars: [0, 7],
  Mercury: [2, 5],
  Jupiter: [8, 11],
  Venus: [1, 6],
  Saturn: [9, 10],
};

const VARGA_ORDER = [
  'D1',
  'D2',
  'D3',
  'D4',
  'D5',
  'D7',
  'D9',
  'D10',
  'D12',
  'D16',
  'D20',
  'D24',
  'D27',
  'D30',
  'D40',
  'D45',
  'D60',
] as const;

const utf8Encoder = new TextEncoder();

function byteLength(text: string): number {
  return utf8Encoder.encode(text).length;
}

function asRec(val: unknown): DedupRecord | null {
  return val && typeof val === 'object' && !Array.isArray(val) ? (val as DedupRecord) : null;
}

function asArr<T = unknown>(val: unknown): T[] {
  return Array.isArray(val) ? (val as T[]) : [];
}

function fmtNum(val: unknown, dp = 2): string {
  if (typeof val !== 'number' || !Number.isFinite(val)) return '—';
  const factor = 10 ** dp;
  const rounded = Math.round(val * factor) / factor;
  // Strip trailing unnecessary zeros cleanly when dp > 2, keep tidy fixed up to dp
  const s = rounded.toFixed(dp);
  return dp > 2 ? s.replace(/\.?0+$/, (m) => (m.startsWith('.') ? '' : m)) : s;
}

function escCell(val: unknown): string {
  if (val === null || val === undefined) return '—';
  const s = String(val)
    .replace(/\|/g, '\\|')
    .replace(/\r?\n+/g, ' ')
    .trim();
  return s.length > 0 ? s : '—';
}

function shortDate(iso: unknown): string {
  if (typeof iso !== 'string' || !iso.trim()) return '—';
  const s = iso.trim();
  if (/^\d{4}-\d{2}-\d{2}T/.test(s)) return s.slice(0, 16) + 'Z';
  return s;
}

function signAbbr(signName: unknown): string {
  if (typeof signName !== 'string') return '—';
  const idx = SIGNS.findIndex((s) => s.toLowerCase() === signName.trim().toLowerCase());
  return idx >= 0 ? SIGN_ABBR[idx] : signName;
}

function signIndexFromName(signName: unknown): number | null {
  if (typeof signName !== 'string') return null;
  const idx = SIGNS.findIndex((s) => s.toLowerCase() === signName.trim().toLowerCase());
  return idx >= 0 ? idx : null;
}

function isCanonicalPlanetName(val: unknown): val is string {
  return typeof val === 'string' && (ALL_9_GRAHAS as readonly string[]).includes(val.trim());
}

/**
 * Frequency-aware Interned Dictionary Collector for [L01], [R01], [C01] (or [TL01], [TC01]).
 * - Limitations (`L*`/`TL*`), Rules (`R*`), and known repeated boilerplate (`Tarjan SCC`, `R03_*`,
 *   `unbounded_unknown_uncertainty`, `infinite recursion`) stay interned in the dictionary.
 * - Prose used >= 2 times stays interned once and referenced by ID everywhere.
 * - Single-use prose (`[Cxx]`/`[TCxx]` used once) is cleanly inlined directly at its call site so
 *   zero dictionary wrapper overhead is wasted and single-use table cells remain directly legible.
 */
class InternedDictionary {
  private readonly rawCatalogs: Record<string, string> = {};
  private readonly textToToken = new Map<string, { token: string; outPrefix: string; alwaysKeep: boolean }>();
  private readonly tokenMeta = new Map<string, { outPrefix: string; text: string; alwaysKeep: boolean; count: number }>();
  private seq = 0;

  constructor(
    private readonly prefixMap: Record<string, string>,
    catalogs: Array<{ sourcePrefix: string; entries?: Record<string, string> | null }>
  ) {
    for (const { sourcePrefix, entries } of catalogs) {
      if (!entries) continue;
      for (const [rawId, text] of Object.entries(entries)) {
        if (typeof text === 'string' && text.trim()) {
          const cleanText = text.trim();
          this.rawCatalogs[rawId] = cleanText;
          if (!rawId.startsWith(sourcePrefix)) {
            this.rawCatalogs[`${sourcePrefix}:${rawId}`] = cleanText;
          }
        }
      }
    }
  }

  private allocateToken(kind: string, text: string, forceKeep = false): string {
    const outPrefix = this.prefixMap[kind] ?? kind;
    const isStructuralKeep =
      forceKeep ||
      outPrefix === 'L' ||
      outPrefix === 'R' ||
      outPrefix === 'TL' ||
      text.includes('Tarjan SCC') ||
      text.includes('R03_') ||
      text.includes('unbounded_unknown_uncertainty') ||
      text.includes('infinite recursion & PHI propagation');

    const existing = this.textToToken.get(text);
    if (existing) {
      const meta = this.tokenMeta.get(existing.token)!;
      meta.count += 1;
      if (isStructuralKeep) meta.alwaysKeep = true;
      return existing.token;
    }

    this.seq += 1;
    const token = `@@IDREF_${outPrefix}_${this.seq}@@`;
    this.textToToken.set(text, { token, outPrefix, alwaysKeep: isStructuralKeep });
    this.tokenMeta.set(token, { outPrefix, text, alwaysKeep: isStructuralKeep, count: 1 });
    return token;
  }

  /**
   * Resolves a catalog key (`L1`, `N6`, `S12`, `TL1`, `TS80`) OR an inline string.
   */
  ref(val: unknown, fallbackKind = 'C', internThreshold = 68): string {
    if (typeof val !== 'string') return '—';
    const trimmed = val.trim();
    if (!trimmed) return '—';

    const catalogText = this.rawCatalogs[trimmed];
    if (catalogText) {
      const kind = trimmed.startsWith('TL')
        ? 'TL'
        : trimmed.startsWith('TS')
          ? 'TS'
          : trimmed.startsWith('L')
            ? 'L'
            : trimmed.startsWith('N')
              ? 'R'
              : trimmed.startsWith('S')
                ? 'C'
                : fallbackKind;
      return this.allocateToken(kind, this.resolveNestedRefs(catalogText), kind === 'L' || kind === 'R' || kind === 'TL');
    }

    const isBoilerplate =
      trimmed.includes('Tarjan SCC') ||
      trimmed.includes('R03_') ||
      trimmed.includes('unbounded_unknown_uncertainty') ||
      trimmed.includes('infinite recursion & PHI propagation');

    if (trimmed.length >= internThreshold || isBoilerplate) {
      return this.allocateToken(fallbackKind, this.resolveNestedRefs(trimmed), isBoilerplate);
    }
    return trimmed;
  }

  refList(list: unknown, fallbackKind = 'L'): string {
    const arr = asArr(list);
    if (arr.length === 0) return '—';
    return arr.map((item) => this.ref(item, fallbackKind)).join(', ');
  }

  private resolveNestedRefs(text: string): string {
    if (this.rawCatalogs[text]) return this.rawCatalogs[text];
    return text;
  }

  /**
   * Materializes dense `[L01]`, `[R01]`, `[C01]` (or `[TL01]`, `[TC01]`) codes across all sections,
   * inlining single-use non-structural prose directly at its call site.
   */
  finalize(sections: string[]): {
    resolvedSections: string[];
    entriesByPrefix: Record<string, Array<{ code: string; text: string }>>;
    counts: Record<string, number>;
  } {
    const codeByToken = new Map<string, string>();
    const entriesByPrefix: Record<string, Array<{ code: string; text: string }>> = {};
    const counters: Record<string, number> = {};

    for (const [token, meta] of this.tokenMeta.entries()) {
      const shouldKeep = meta.alwaysKeep || meta.count >= 2;
      if (!shouldKeep) continue;
      const nextNum = (counters[meta.outPrefix] ?? 0) + 1;
      counters[meta.outPrefix] = nextNum;
      const code = `[${meta.outPrefix}${String(nextNum).padStart(2, '0')}]`;
      codeByToken.set(token, code);
      if (!entriesByPrefix[meta.outPrefix]) entriesByPrefix[meta.outPrefix] = [];
      entriesByPrefix[meta.outPrefix].push({ code, text: meta.text });
    }

    const tokenRe = /@@IDREF_[A-Z]+_\d+@@/g;
    const resolvedSections = sections.map((sec) =>
      sec
        .split('\n')
        .map((line) => {
          if (!line.includes('@@IDREF_')) return line;
          const isTableRow = line.trimStart().startsWith('|');
          return line.replace(tokenRe, (tok) => {
            const kept = codeByToken.get(tok);
            if (kept) return kept;
            const meta = this.tokenMeta.get(tok);
            if (!meta) return '—';
            return isTableRow ? escCell(meta.text) : meta.text.replace(/\r?\n+/g, ' ');
          });
        })
        .join('\n')
    );

    return { resolvedSections, entriesByPrefix, counts: counters };
  }
}

interface ResolvedBodyPlacement {
  body: string;
  lon: number | null;
  sign: string;
  signIdx: number | null;
  degInSign: number | null;
  d1HouseWS: number | null;
  chalitHouse: number | null;
  kpHouse: number | null;
  nakshatra: string;
  pada: number | null;
  nakshatraLord: string;
  signLord: string;
  kpSubLord: string;
  kpSubSubLord: string;
}

function resolveBodyPlacement(
  body: string,
  coords: DedupRecord | null,
  d1VargaPlacement: unknown
): ResolvedBodyPlacement {
  const arrPl = Array.isArray(d1VargaPlacement) ? d1VargaPlacement : null;
  const sign =
    (typeof coords?.d1Sign === 'string' && coords.d1Sign) ||
    (typeof coords?.sign === 'string' && coords.sign) ||
    (arrPl && typeof arrPl[0] === 'string' ? arrPl[0] : '—');
  const signIdx =
    typeof coords?.d1SignIdx === 'number'
      ? coords.d1SignIdx
      : typeof coords?.signIdx === 'number'
        ? coords.signIdx
        : arrPl && typeof arrPl[1] === 'number'
          ? arrPl[1]
          : signIndexFromName(sign);

  const degInSignRaw =
    typeof coords?.degInSign === 'number'
      ? coords.degInSign
      : arrPl && typeof arrPl[2] === 'number'
        ? arrPl[2]
        : null;

  let lon: number | null =
    typeof coords?.d1Lon === 'number'
      ? normalizeDeg(coords.d1Lon)
      : typeof coords?.lonDeg === 'number'
        ? normalizeDeg(coords.lonDeg)
        : null;

  if (lon === null && signIdx !== null && degInSignRaw !== null) {
    lon = normalizeDeg(signIdx * 30 + degInSignRaw);
  }
  const degInSign =
    degInSignRaw !== null ? degInSignRaw : lon !== null ? lon % 30 : null;

  const derived = lon !== null ? getNakshatraAndSubs(lon) : null;

  const nakshatra =
    (typeof coords?.nakshatra === 'string' && coords.nakshatra.trim()) ||
    derived?.nakshatra ||
    '—';
  const pada =
    typeof coords?.pada === 'number' && Number.isFinite(coords.pada)
      ? coords.pada
      : derived?.pada ?? null;

  const nakshatraLord = isCanonicalPlanetName(coords?.nakshatraLord)
    ? coords!.nakshatraLord
    : isCanonicalPlanetName(coords?.starLord)
      ? (coords!.starLord as string)
      : derived?.nakshatraLord || '—';

  const signLord = isCanonicalPlanetName(coords?.signLord)
    ? coords!.signLord
    : signIdx !== null
      ? SIGN_LORDS[signIdx]
      : '—';

  const kpSubLord = isCanonicalPlanetName(coords?.kpSubLord)
    ? coords!.kpSubLord
    : isCanonicalPlanetName(coords?.subLord)
      ? (coords!.subLord as string)
      : derived?.subLord || '—';

  const kpSubSubLord = isCanonicalPlanetName(coords?.kpSubSubLord)
    ? coords!.kpSubSubLord
    : derived?.subSubLord || '—';

  return {
    body,
    lon,
    sign,
    signIdx,
    degInSign,
    d1HouseWS: typeof coords?.d1HouseWS === 'number' ? coords.d1HouseWS : null,
    chalitHouse: typeof coords?.bhavaChalitHouse === 'number' ? coords.bhavaChalitHouse : null,
    kpHouse: typeof coords?.kpHouse === 'number' ? coords.kpHouse : null,
    nakshatra,
    pada,
    nakshatraLord,
    signLord,
    kpSubLord,
    kpSubSubLord,
  };
}

function computeVimshopaka4x7FromVargas(
  natal: NatalDedupDocument
): Record<
  Classical7Planet,
  Record<VimshopakaSchemeName, number | null> & { highestScheme: string | null; sourceTag: string }
> {
  const vargasByDiv = natal.chartFoundation.vargas?.byDivision ?? {};
  const pmMatrix = asRec(natal.relationalAndStructural.panchadhaMaitri?.matrix);
  const planetsRec = natal.chartFoundation.planets ?? {};

  const out = {} as Record<
    Classical7Planet,
    Record<VimshopakaSchemeName, number | null> & { highestScheme: string | null; sourceTag: string }
  >;

  const schemes: VimshopakaSchemeName[] = ['shadvarga', 'saptavarga', 'dashavarga', 'shodashavarga'];

  for (const pl of CLASSICAL_7) {
    const pRec = asRec(planetsRec[pl]);
    const vimRec = asRec(pRec?.vimshopaka);
    const storedFour = asRec(vimRec?.fourSchemes);

    // First try precomputed fourSchemes if present
    let hasAllStored = true;
    const row: Record<VimshopakaSchemeName, number | null> = {
      shadvarga: null,
      saptavarga: null,
      dashavarga: null,
      shodashavarga: null,
    };

    for (const sch of schemes) {
      const sObj = asRec(storedFour?.[sch]);
      if (typeof sObj?.scoreOutOf20 === 'number') {
        row[sch] = sObj.scoreOutOf20;
      } else {
        hasAllStored = false;
      }
    }

    let sourceTag = '[S]';
    if (!hasAllStored && pmMatrix) {
      sourceTag = '[D]';
      const coords = asRec(pRec?.coords);
      const d1Pl = asRec(vargasByDiv.D1)?.placements as DedupRecord | undefined;
      const resolvedD1 = resolveBodyPlacement(pl, coords, d1Pl?.[pl]);

      for (const sch of schemes) {
        if (row[sch] !== null) continue;
        const weights = VIMSHOTAKA_SCHEME_WEIGHTS[sch];
        let sum = 0;
        let complete = true;

        for (const [div, weight] of Object.entries(weights)) {
          const divChart = asRec(vargasByDiv[div]);
          const placements = asRec(divChart?.placements);
          const entry = placements?.[pl];
          if (!Array.isArray(entry)) {
            complete = false;
            break;
          }
          const sIdx =
            typeof entry[1] === 'number' ? entry[1] : signIndexFromName(entry[0]);
          if (sIdx === null) {
            complete = false;
            break;
          }
          const degInSign =
            typeof entry[2] === 'number'
              ? entry[2]
              : div === 'D1'
                ? resolvedD1.degInSign
                : null;
          const lord = SIGN_LORDS[sIdx] as Classical7Planet;
          const moola = MOOLATRIKONA_BANDS[pl];
          let cat: string;
          if (
            div === 'D1' &&
            sIdx === moola.signIndex &&
            (degInSign === null || (degInSign >= moola.minDeg && degInSign < moola.maxDeg))
          ) {
            cat = 'Moolatrikona';
          } else if (OWN_SIGNS[pl].includes(sIdx) || lord === pl) {
            cat = 'Own Sign';
          } else {
            const pmCell = asArr(asRec(pmMatrix[pl])?.[lord]);
            const rel = typeof pmCell[0] === 'string' ? pmCell[0] : 'Sama';
            cat = rel === 'Self' ? 'Own Sign' : rel;
          }
          const pts = VIMSHOPAKA_DIGNITY_POINTS[cat] ?? 10;
          sum += (weight * pts) / 20;
        }
        row[sch] = complete ? Number(sum.toFixed(2)) : null;
      }
    }

    let highest: string | null =
      typeof vimRec?.highestScheme === 'string' ? vimRec.highestScheme : null;
    if (!highest) {
      let bestVal = -1;
      for (const sch of schemes) {
        const v = row[sch];
        if (v !== null && v > bestVal) {
          bestVal = v;
          highest = sch;
        }
      }
    }

    out[pl] = {
      ...row,
      highestScheme: highest,
      sourceTag,
    };
  }

  return out;
}

interface VimshottariRenderedMd {
  lord: string;
  start: string;
  end: string;
  derived: boolean;
  antardashas: Array<{ lord: string; start: string; end: string; derived: boolean }>;
}

function buildRenderedVimshottari(natal: NatalDedupDocument): {
  system: string;
  birthNakshatraLabel: string;
  birthBalanceLabel: string;
  mahadashas: VimshottariRenderedMd[];
  sourceTag: string;
} {
  const vim = asRec(natal.chartFoundation.vimshottariFullTimeline);
  const bi = natal.epistemicAndConventions.birthInstant;
  const moonRec = asRec(natal.chartFoundation.planets?.Moon);
  const d1Pl = asRec(asRec(natal.chartFoundation.vargas?.byDivision?.D1)?.placements);
  const moonPlaced = resolveBodyPlacement('Moon', asRec(moonRec?.coords), d1Pl?.Moon);

  const rawMds = asArr<DedupRecord>(vim?.mahadashas);
  const hasValidProviderMds =
    rawMds.length > 0 &&
    rawMds.every((m) => typeof m.start === 'string' && typeof m.end === 'string');

  const computedFallback =
    moonPlaced.lon !== null
      ? computeVimshottariTimeline(
          moonPlaced.lon,
          bi.birthDate,
          bi.birthTime || '00:00:00',
          bi.historicalUtcOffsetHours ?? 0
        )
      : null;

  const mahadashas: VimshottariRenderedMd[] = [];
  let anyDerived = false;

  if (hasValidProviderMds) {
    for (const md of rawMds) {
      const lord = String(md.lord ?? '—');
      const start = String(md.start);
      const end = String(md.end);
      const rawAds = asArr<unknown[]>(md.antardashas);
      let antardashas: Array<{ lord: string; start: string; end: string; derived: boolean }> = [];

      if (rawAds.length > 0) {
        antardashas = rawAds.map((a) => ({
          lord: String(a[0] ?? '—'),
          start: String(a[1] ?? '—'),
          end: String(a[2] ?? '—'),
          derived: false,
        }));
      } else {
        // Deterministically subdivide [md.start, md.end] across the 9 Vimshottari ADs
        anyDerived = true;
        const startIdx = VIMSHOTTARI_ORDER.findIndex((x) => x.lord === lord);
        const sMs = Date.parse(`${start.slice(0, 10)}T00:00:00.000Z`);
        const eMs = Date.parse(`${end.slice(0, 10)}T00:00:00.000Z`);
        if (startIdx >= 0 && Number.isFinite(sMs) && Number.isFinite(eMs) && eMs > sMs) {
          // For the very first birth MD (which may be truncated by balance), compute from theoretical MD full duration backwards from eMs
          const mdYears = VIMSHOTTARI_ORDER[startIdx].years;
          const MS_PER_YEAR = 365.2425 * 86400000;
          const theoreticalFullMs = mdYears * MS_PER_YEAR;
          const theoreticalStartMs = eMs - theoreticalFullMs;
          // Use theoreticalStartMs if actual span is shorter than 95% of full MD (first partial MD)
          const useStartMs =
            eMs - sMs < theoreticalFullMs * 0.96 ? theoreticalStartMs : sMs;
          const spanMs = eMs - useStartMs;
          let cur = useStartMs;
          for (let j = 0; j < 9; j++) {
            const adEntry = VIMSHOTTARI_ORDER[(startIdx + j) % 9];
            const adEnd = j === 8 ? eMs : cur + (adEntry.years / 120) * spanMs;
            if (adEnd >= sMs) {
              antardashas.push({
                lord: adEntry.lord,
                start: new Date(Math.max(cur, sMs)).toISOString().slice(0, 10),
                end: new Date(adEnd).toISOString().slice(0, 10),
                derived: true,
              });
            }
            cur = adEnd;
          }
        }
      }
      mahadashas.push({ lord, start, end, derived: false, antardashas });
    }
  } else if (computedFallback) {
    anyDerived = true;
    for (const md of computedFallback.timeline) {
      mahadashas.push({
        lord: md.lord,
        start: md.startDate,
        end: md.endDate,
        derived: true,
        antardashas: (md.children ?? []).map((ad) => ({
          lord: ad.lord,
          start: ad.startDate,
          end: ad.endDate,
          derived: true,
        })),
      });
    }
  }

  const bn = asRec(vim?.birthNakshatra);
  const bb = asRec(vim?.birthBalance);
  const birthNakshatraLabel = bn?.name
    ? `${bn.name} Pada ${bn.pada ?? moonPlaced.pada ?? '?'} (${bn.ruler ?? moonPlaced.nakshatraLord})`
    : `${moonPlaced.nakshatra} Pada ${moonPlaced.pada ?? '?'} (${moonPlaced.nakshatraLord})`;

  let birthBalanceLabel = '—';
  if (bb && typeof bb.remaining_years === 'number') {
    birthBalanceLabel = `${bb.lord ?? moonPlaced.nakshatraLord}: ${fmtNum(bb.remaining_years, 3)}y remaining (elapsed ${fmtNum(bb.elapsed_years, 3)}y / ${bb.full_duration_years ?? '?'}y)`;
  } else if (mahadashas.length > 0) {
    const m0 = mahadashas[0];
    birthBalanceLabel = `${m0.lord}: ${m0.start}..${m0.end} ${m0.derived ? '[D]' : '[S]'}`;
  }

  return {
    system: String(vim?.system ?? 'Vimshottari'),
    birthNakshatraLabel,
    birthBalanceLabel,
    mahadashas,
    sourceTag: anyDerived ? '[D]' : '[S]',
  };
}

function formatPanchang(panchang: DedupRecord | null): string[] {
  if (!panchang) return ['- Panchang: [U] unavailable'];
  const lines: string[] = [];
  const vara = asRec(panchang.vara);
  const varaStr = vara
    ? `${vara.name ?? '—'} (Ruler: ${vara.ruler ?? '—'})`
    : String(panchang.vara ?? '—');
  const tithi = asRec(panchang.tithi);
  const tithiStr = tithi
    ? `${tithi.name ?? '—'} (${tithi.paksha ?? '—'}, #${tithi.number ?? '—'}${typeof tithi.percentComplete === 'number' ? `, ${fmtNum(tithi.percentComplete * 100, 1)}%` : ''})`
    : String(panchang.tithi ?? '—');
  const yoga = asRec(panchang.yoga);
  const yogaStr = yoga ? `${yoga.name ?? '—'} (#${yoga.number ?? '—'})` : String(panchang.yoga ?? '—');
  const nak = asRec(panchang.nakshatra);
  const nakStr = nak
    ? `${nak.name ?? '—'} (Pada ${panchang.pada ?? nak.pada ?? '—'}, Ruler: ${nak.ruler ?? '—'})`
    : `${panchang.nakshatra ?? '—'}${panchang.pada ? ` (Pada ${panchang.pada})` : ''}`;
  const karana = asRec(panchang.karana) ?? (asArr<DedupRecord>(panchang.karanas)[0] ?? null);
  const karanaStr = karana ? `${karana.name ?? '—'}` : String(panchang.karana ?? '—');

  lines.push(
    `- **Vara:** ${varaStr} | **Tithi:** ${tithiStr} | **Nakshatra:** ${nakStr} | **Yoga:** ${yogaStr} | **Karana:** ${karanaStr}`
  );

  const avk = asRec(panchang.avakhada);
  if (avk) {
    lines.push(
      `- **Avakhada:** Gana=${avk.gana ?? '—'} | Nadi=${avk.nadi ?? '—'} | Yoni=${avk.yoni ?? '—'} | Varna=${avk.varna ?? '—'} | Tatva=${avk.tatva ?? '—'} | Vashya=${avk.vashya ?? '—'} | Paya=${avk.paya ?? '—'} | Namakshar=${avk.namakshar ?? '—'}`
    );
  }
  const sunrise = panchang.sunrise ?? asRec(panchang.sunTimes)?.sunrise;
  const sunset = panchang.sunset ?? asRec(panchang.sunTimes)?.sunset;
  const abhijit = asRec(panchang.abhijitMuhurat);
  const rahuKalam = asRec(panchang.rahuKalam);
  const gulika = asRec(panchang.gulika);
  const extraParts: string[] = [];
  if (sunrise || sunset) extraParts.push(`Sunrise=${sunrise ?? '—'}, Sunset=${sunset ?? '—'}`);
  if (abhijit) extraParts.push(`Abhijit=${abhijit.startTime ?? '—'}..${abhijit.endTime ?? '—'}`);
  if (rahuKalam) extraParts.push(`RahuKalam=${rahuKalam.startTime ?? '—'}..${rahuKalam.endTime ?? '—'}`);
  if (gulika) extraParts.push(`Gulika=${gulika.startTime ?? '—'}..${gulika.endTime ?? '—'}`);
  if (extraParts.length > 0) lines.push(`- **Day Windows:** ${extraParts.join(' | ')}`);
  return lines;
}

function renderSection0(
  natal: NatalDedupDocument,
  temporal: TemporalDedupDocument | null,
  options: MarkdownRenderOptions
): string {
  const ec = natal.epistemicAndConventions;
  const bi = ec.birthInstant;
  const conv = asRec(ec.conventions) ?? {};
  const aya = asRec(conv.ayanamsa) ?? {};
  const nodeConv = asRec(conv.nodeConvention) ?? {};
  const houseSys = asRec(conv.houseSystems) ?? {};
  const dashaLen = asRec(conv.dashaYearLength) ?? {};
  const shadbalaMeth = asRec(conv.shadbalaMethodology) ?? {};
  const ds = asRec(ec.datasetManifestSummary) ?? {};
  const counts = asRec(ds.countsByStatus) ?? {};
  const missingKeys = asArr<string>(ds.missingOrUnresolvedKeys);
  const titleLabel = options.profileLabel || ec.profileId;
  const scopeTag =
    options.mode === 'domain'
      ? `DOMAIN_SLICE (${options.domain})`
      : options.mode === 'micro'
        ? 'MICRO_CONSULTATION_SHEET'
        : 'FULL_PORTABLE_INTELLIGENCE';

  const lines: string[] = [
    `# CosmicCouncil — Vedic Chart Intelligence (${scopeTag})`,
    ``,
    `## §0 Epistemic & Engine Contract`,
    `- **Profile:** \`${titleLabel}\` | **Natal Hash:** \`${ec.natalCacheIdentityHash.slice(0, 16)}\` | **Bundle:** \`${ec.engineBundleVersion}\` | **Schema:** \`${ec.schemaVersion}\``,
    `- **Birth Instant:** \`${bi.birthDate} ${bi.birthTime}\` (${bi.city}${bi.state ? `, ${bi.state}` : ''}, ${bi.country}; \`${fmtNum(bi.latitude, 4)}, ${fmtNum(bi.longitude, 4)}\`; TZ \`${bi.ianaTimezone}\` UTC${bi.historicalUtcOffsetHours >= 0 ? '+' : ''}${bi.historicalUtcOffsetHours}, DST=${bi.isDst}) | **UTC:** \`${bi.utcIso}\` | **JD:** \`${fmtNum(bi.julianDayUt, 6)}\``,
    `- **Birth-Time Precision:** \`${bi.birthTimePrecision}\` (uncertainty: \`${bi.birthTimeUncertaintyMinutes ?? 'none'}\` min) | **Bridge:** \`${conv.bridgeStatus ?? '—'}\` | **Strength Status:** \`${conv.canonicalStrengthStatus ?? '—'}\` | **Completeness:** \`${fmtNum(ds.completenessRatio, 4)}\` (avail=${counts.available ?? 0}, int_ver=${counts.internally_verified ?? 0}, prov=${counts.provisional ?? 0}, unavail=${counts.unavailable ?? 0})`,
    `- **Conventions:** Tradition=\`vedic_sidereal\` (strictly isolated from Western/Hellenistic); Ayanamsa=\`${aya.vedic ?? 'lahiri'}\` (${fmtNum(aya.vedicValueDegrees, 6)}°) / KP=\`${aya.kp ?? 'KP'}\` (${fmtNum(aya.kpValueDegrees, 6)}°); Nodes=req:\`${nodeConv.requested ?? '—'}\`/vedic:\`${nodeConv.vedicObserved ?? '—'}\`/kp:\`${nodeConv.kpObserved ?? '—'}\`; Houses=Parashari:\`${houseSys.parashari ?? 'whole_sign'}\`, Sripati:\`${houseSys.bhavaChalit ?? 'sripati'}\`, KP:\`${houseSys.kp ?? 'placidus'}\`; Vimshottari Year=\`${dashaLen.vimshottari ?? '—'}\`; Shadbala=\`${shadbalaMeth.provider ?? '—'}\` (${shadbalaMeth.minimumStrengthThresholdStandard ?? '—'})`,
    `- **Dataset Gaps [U]:** ${missingKeys.length > 0 ? missingKeys.join(', ') : 'none'}`,
    `- **Evidence Tag Legend:** \`[S]\` Authoritative / Strong deterministic provider or kernel output | \`[D]\` Deterministically derived local computation or conditional finding | \`[U]\` Unavailable, provisional, or empirically unvalidated (never treat \`[U]\` as a negative finding).`,
    `- **Non-Negotiable LLM Epistemic Locks:**`,
    `  1. **Zero Fabricated Probabilities:** \`canonicalEventProbability: null\`, \`probabilityAuthorized: false\`. Never invent % likelihoods.`,
    `  2. **Zero Collapsed Scalar Scores:** \`compositeAuthorized: false\` (\`canonicalComposite*\` & \`canonicalUniversal*\` are all \`null\`). Never synthesize overall chart/life/domain scores.`,
    `  3. **Empirical Status:** \`empiricalStatus: "not_validated"\`. Deterministic astronomical/kernel logic is NOT empirical predictive validation.`,
    `  4. **I01 Dual-Channel Non-Subtraction:** Keep Support (\`S\` / \`T_S\`) and Constraint (\`C\` / \`T_C\`) strictly separate; never subtract into a net score.`,
    `  5. **Nodal Null Isolation:** Rahu & Ketu classical 7-planet Shadbala and Ashtakavarga BAV are strictly \`null\` (never \`0\`).`,
    `  6. **Tradition Isolation:** Never merge Vedic Sidereal \`K/Q/T/AT\` outputs with Western Tropical/Hellenistic data.`,
  ];

  if (temporal) {
    lines.push(
      `- **Attached Temporal Context:** Target Date \`${temporal.epistemicAndNatalReference.targetDateIso}\` (\`${temporal.epistemicAndNatalReference.targetUtcIso}\`) | Temporal Hash \`${temporal.epistemicAndNatalReference.temporalCacheIdentityHash.slice(0, 16)}\``
    );
  }
  lines.push('');
  return lines.join('\n');
}

function formatKvInline(raw: unknown, maxPairs = 12): string {
  const rec = asRec(raw);
  if (!rec) {
    if (raw === null || raw === undefined) return '—';
    return String(raw);
  }
  const parts: string[] = [];
  for (const [k, v] of Object.entries(rec)) {
    if (v === undefined) continue;
    if (v && typeof v === 'object' && !Array.isArray(v)) {
      const subParts = Object.entries(v as Record<string, unknown>)
        .filter(([, sv]) => sv !== undefined)
        .map(([sk, sv]) => `${sk}=${sv === null ? 'null' : String(sv)}`);
      parts.push(`${k}(${subParts.join(', ')})`);
    } else if (Array.isArray(v)) {
      parts.push(`${k}=[${v.slice(0, 6).map((x) => String(x)).join(', ')}${v.length > 6 ? ', …' : ''}]`);
    } else {
      parts.push(`${k}=${v === null ? 'null' : String(v)}`);
    }
    if (parts.length >= maxPairs) break;
  }
  return parts.length > 0 ? parts.join(' | ') : '—';
}

function renderSection1Bedrock(
  natal: NatalDedupDocument,
  dict: InternedDictionary,
  options: MarkdownRenderOptions
): string {
  const cf = natal.chartFoundation;
  const dp = options.coordDecimals ?? 4;
  const d1VargaPl = asRec(asRec(cf.vargas?.byDivision?.D1)?.placements);
  const lines: string[] = ['## §1 Astronomical & Classical Bedrock (Vedic Sidereal)'];

  // 1.1 Panchang & Sade Sati
  lines.push('', '### §1.1 Panchang & Birth Context [S]');
  lines.push(...formatPanchang(cf.panchang));
  if (cf.sadeSatiNatal) {
    lines.push(`- **Natal Sade Sati:** ${formatKvInline(cf.sadeSatiNatal)}`);
  }

  // 1.2 Ascendants & 9 Grahas
  lines.push('', '### §1.2 Lagna & 9 Grahas Master Table [S/D]');
  const ascV = asRec(cf.ascendantsByFrame?.vedicD1);
  const ascKp = asRec(cf.ascendantsByFrame?.kpPlacidus);
  const ascBhava = asRec(cf.ascendantsByFrame?.bhavaChalit);
  const ascLon =
    typeof ascV?.lonDeg === 'number' ? normalizeDeg(ascV.lonDeg) : null;
  const ascSub = ascLon !== null ? getNakshatraAndSubs(ascLon) : null;
  const ascSign = String(ascV?.sign ?? '—');
  const ascSignIdx =
    typeof ascV?.signIdx === 'number' ? ascV.signIdx : signIndexFromName(ascSign);
  const ascNak = String(ascV?.nakshatra ?? ascSub?.nakshatra ?? '—');
  const ascPada = ascV?.pada ?? ascSub?.pada ?? '—';
  const ascNakLord = isCanonicalPlanetName(ascV?.nakshatraLord)
    ? ascV!.nakshatraLord
    : ascSub?.nakshatraLord ?? '—';
  const ascKpSub = isCanonicalPlanetName(ascKp?.subLord)
    ? ascKp!.subLord
    : ascSub?.subLord ?? '—';
  const ascKpSubSub = ascSub?.subSubLord ?? '—';
  const ascSignLord = ascSignIdx !== null ? SIGN_LORDS[ascSignIdx] : '—';

  lines.push(
    `- **Lagna (D1 Whole-Sign):** ${ascSign} ${fmtNum(ascV?.degInSign ?? (ascLon !== null ? ascLon % 30 : null), dp)}° (Lon ${fmtNum(ascLon, dp)}°; Nakshatra: ${ascNak} P${ascPada}, NakLord: ${ascNakLord}, SignLord: ${ascSignLord}, KP Sub: ${ascKpSub}/${ascKpSubSub}) | **Bhava Chalit Asc:** ${ascBhava?.sign ?? '—'} | **KP Asc:** ${ascKp?.sign ?? '—'} ${fmtNum(ascKp?.lonDeg, dp)}°`
  );
  lines.push('');
  lines.push(
    '| Body | Lon° | Sign (Deg°) | H_WS | H_Ch | H_KP | Nakshatra (Pada) | NakLord | SignLord | KP Sub | SubSub | D1 Dignity | D9 Sign (Dignity) | Varg | Cond Flags |'
  );
  lines.push(
    '| :--- | ---: | :--- | ---: | ---: | ---: | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :---: | :--- |'
  );

  for (const graha of ALL_9_GRAHAS) {
    const pRec = asRec(cf.planets?.[graha]);
    const coords = asRec(pRec?.coords);
    const op = asRec(pRec?.operatingAndSpecialVedic);
    const placed = resolveBodyPlacement(graha, coords, d1VargaPl?.[graha]);
    const flags: string[] = [];
    if (op?.isRetrograde) flags.push('R');
    if (op?.isCombust) flags.push(`Comb(${fmtNum(op.sunSeparationDeg, 1)}°)`);
    if (op?.inPlanetaryWar) flags.push('War');
    if (op?.isGandanta) flags.push('Gandanta');
    if (op?.isSandhi) flags.push('Sandhi');
    if (op?.isPushkaraNavamsha) flags.push(`PushkNav${op.pushkaraPada ? `(P${op.pushkaraPada})` : ''}`);
    if (op?.isPushkaraBhaga) flags.push('PushkBhaga');
    if (op?.isMrityuBhaga) flags.push('MrityuBhaga');

    const d9Str = coords?.d9Sign
      ? `${signAbbr(coords.d9Sign)}${coords.d9Dignity ? ` (${coords.d9Dignity})` : ''}`
      : '—';

    lines.push(
      `| ${graha} | ${fmtNum(placed.lon, dp)} | ${signAbbr(placed.sign)} ${fmtNum(placed.degInSign, 2)}° | ${placed.d1HouseWS ?? '—'} | ${placed.chalitHouse ?? '—'} | ${placed.kpHouse ?? '—'} | ${placed.nakshatra} (${placed.pada ?? '—'}) | ${placed.nakshatraLord} | ${placed.signLord} | ${placed.kpSubLord} | ${placed.kpSubSubLord} | ${escCell(coords?.d1Dignity)} | ${escCell(d9Str)} | ${coords?.isVargottama ? 'Yes' : 'No'} | ${flags.length > 0 ? flags.join(', ') : '—'} |`
    );
  }

  // 1.3 Houses (Whole-Sign + Sripati Bhava Chalit + KP Placidus + Bhavabala + K08)
  lines.push('', '### §1.3 Houses — Whole-Sign, Sripati Bhava Chalit, KP Cusps & Bhavabala [S/D]');
  lines.push(
    '| H | WS Sign | Lord (->H) | WS Occ | Sripati (Sign/Mid/Span & Shifts) | KP Cusp (Deg / Sign / Star / Sub) | KP Shifts | SAV | Bhavabala V (R) [Adh/Dig/Dri] | K08 Status (Ori) |'
  );
  lines.push(
    '| -: | :--- | :--- | :--- | :--- | :--- | :--- | -: | :--- | :--- |'
  );

  for (const hRec of asArr<DedupRecord>(cf.houses)) {
    const h = Number(hRec.house ?? 0);
    const wsOcc = asArr<string>(hRec.occupantsWholeSign).map((s) =>
      s.replace(/^planet:/, '')
    );
    const sr = asRec(hRec.sripati);
    const srShifts = asArr<string>(sr?.shiftedOccupants).map((s) => s.replace(/^planet:/, ''));
    const kp = asRec(hRec.kpPlacidus);
    const kpCuspDeg = typeof kp?.cuspDeg === 'number' ? kp.cuspDeg : null;
    const kpDerived = kpCuspDeg !== null ? getNakshatraAndSubs(kpCuspDeg) : null;
    const kpStar = isCanonicalPlanetName(kp?.starLord)
      ? kp!.starLord
      : kpDerived?.nakshatraLord ?? '—';
    const kpSub = isCanonicalPlanetName(kp?.subLord)
      ? kp!.subLord
      : kpDerived?.subLord ?? '—';
    const kpShifts = asArr<string>(kp?.shiftedOccupants).map((s) => s.replace(/^planet:/, ''));

    const bb = asRec(hRec.bhavabala);
    const k08H = asRec(hRec.k08Deliverability);
    const srStr =
      sr?.midpointDeg != null
        ? `${signAbbr(sr.sign)} ${fmtNum(sr.midpointDeg, 2)}° [${fmtNum(sr.startDeg, 1)}..${fmtNum(sr.endDeg, 1)}]${srShifts.length ? ` shift:${srShifts.join(',')}` : ''}`
        : `${signAbbr(sr?.sign)}${srShifts.length ? ` shift:${srShifts.join(',')}` : ' (whole-sign ref)'}`;
    const kpStr = `${fmtNum(kpCuspDeg, 2)}° ${signAbbr(kp?.sign)} (${kpStar}/${kpSub})`;
    const bbV = bb?.totalVirupas != null ? fmtNum(bb.totalVirupas, 1) : '—';
    const bbR =
      bb?.totalRupas != null
        ? fmtNum(bb.totalRupas, 2)
        : typeof bb?.totalVirupas === 'number'
          ? fmtNum(bb.totalVirupas / 60, 2)
          : '—';
    const bbBreak = `[${fmtNum(bb?.bhavadhipatiVirupas, 1)}/${fmtNum(bb?.bhavaDigbalaVirupas, 1)}/${fmtNum(bb?.bhavaDrishtiVirupas, 1)}]`;

    lines.push(
      `| ${h} | ${signAbbr(hRec.wholeSign)} | ${hRec.lord ?? '—'} (H${hRec.lordPlacedD1House ?? '?'}) | ${wsOcc.length ? wsOcc.join(', ') : '—'} | ${escCell(srStr)} | ${escCell(kpStr)} | ${kpShifts.length ? kpShifts.join(', ') : '—'} | ${hRec.savBindus ?? '—'} | ${bbV}V (${bbR}R) ${bbBreak} | ${k08H ? `${k08H.status} (${k08H.orientation})` : '—'} |`
    );
  }

  // 1.4 16/17-Varga Compact Grid (D1..D60)
  const vargasByDiv = cf.vargas?.byDivision ?? {};
  const orderedDivs = [
    ...VARGA_ORDER.filter((d) => Boolean(vargasByDiv[d])),
    ...Object.keys(vargasByDiv).filter((d) => !(VARGA_ORDER as readonly string[]).includes(d)),
  ];
  lines.push('', `### §1.4 Divisional Charts Matrix (${orderedDivs.length} Vargas D1–D60) [S]`);
  lines.push('| Div | Asc | Su | Mo | Ma | Me | Ju | Ve | Sa | Ra | Ke |');
  lines.push('| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |');
  for (const div of orderedDivs) {
    const dc = asRec(vargasByDiv[div]);
    if (!dc) continue;
    const pls = asRec(dc.placements) ?? {};
    const cells = ALL_9_GRAHAS.map((g) => {
      const e = pls[g];
      if (!Array.isArray(e)) return '—';
      const sAbbr = signAbbr(e[0]);
      const h = e[3] != null ? ` H${e[3]}` : '';
      const deg = div === 'D1' && typeof e[2] === 'number' ? ` ${fmtNum(e[2], 1)}°` : '';
      const dig = typeof e[4] === 'string' && e[4] && e[4] !== 'Neutral' ? `(${e[4].slice(0, 3)})` : '';
      return `${sAbbr}${deg}${h}${dig}`;
    });
    lines.push(`| **${div}** | ${signAbbr(dc.ascSign)} | ${cells.join(' | ')} |`);
  }

  // 1.5 Ashtakavarga 7x12 + SAV + Reductions
  const av = asRec(cf.ashtakavarga);
  const bav = asRec(av?.bav7x12ByPlanet);
  const sav = asArr<number>(av?.sav12BySignIndex);
  lines.push('', `### §1.5 Ashtakavarga 7×12 BAV + SAV + Shodhana Reductions [S/D]`);
  lines.push(`- **Source:** \`${av?.source ?? '—'}\` | **Nodal Invariant:** Rahu & Ketu BAV = \`null\` (strictly_null_never_zero)`);
  if (bav && sav.length === 12) {
    lines.push(`| Planet | ${SIGN_ABBR.join(' | ')} | Total |`);
    lines.push(`| :--- | ${SIGN_ABBR.map(() => '---:').join(' | ')} | ---: |`);
    for (const pl of CLASSICAL_7) {
      const arr = asArr<number>(bav[pl]);
      const tot = arr.reduce((a, b) => a + Number(b || 0), 0);
      lines.push(`| ${pl} | ${arr.join(' | ')} | ${tot} |`);
    }
    const savTot = sav.reduce((a, b) => a + Number(b || 0), 0);
    lines.push(`| **SAV** | ${sav.map((x) => `**${x}**`).join(' | ')} | **${savTot}** |`);
    lines.push(`| Rahu/Ketu | ${SIGN_ABBR.map(() => 'null').join(' | ')} | null |`);
  }

  const avRed = asRec(av?.reductionsTrikonaEkadhipatyaPinda);
  const perPlRed = asRec(avRed?.perPlanet);
  if (perPlRed) {
    lines.push('', '**Ashtakavarga Shodhana & Pinda Reductions [D]:**');
    lines.push('| Planet | After Trikona Shodhana (Ari..Pis) | After Ekadhipatya Shodhana (Ari..Pis) | Rashi Pinda | Graha Pinda | Shodhya Pinda |');
    lines.push('| :--- | :--- | :--- | ---: | ---: | ---: |');
    for (const pl of CLASSICAL_7) {
      const r = asRec(perPlRed[pl]);
      if (!r) continue;
      lines.push(
        `| ${pl} | [${asArr(r.afterTrikonaShodhana).join(',')}] | [${asArr(r.afterEkadhipatyaShodhana).join(',')}] | ${r.rasiPinda ?? '—'} | ${r.grahaPinda ?? '—'} | ${r.shodhyaPinda ?? '—'} |`
      );
    }
  }

  // 1.6 Shadbala + Per-Planet Minimum Strength Refs + Ishta/Kashta + 3 Avasthas
  lines.push('', '### §1.6 Shadbala, Per-Planet Minimum Thresholds, Ishta/Kashta & 3 Avasthas [S/D/U]');
  lines.push(
    '- **Threshold Standards:** `BPHS`: Su=6.5, Mo=6.0, Ma=5.0, Me=7.0, Ju=6.5, Ve=5.5, Sa=5.0 | `Modern`: Su=5.0, Mo=6.0, Ma=5.0, Me=7.0, Ju=6.5, Ve=5.5, Sa=5.0 | Rahu/Ketu Shadbala=`null`.'
  );
  lines.push(
    '| Graha | Src/Status | Total V (Rupas) | BPHS Min / Ratio | Mod Min / Ratio | Sthana | Dig | Kala | Cheshta | Naisarg | Drik | Ishta/Kashta | Baladi | Jagradadi | Deeptadi |'
  );
  lines.push(
    '| :--- | :--- | :--- | :--- | :--- | ---: | ---: | ---: | ---: | ---: | ---: | :--- | :--- | :--- | :--- |'
  );

  const subCompRows: string[] = [];
  const discrepancyRows: string[] = [];
  for (const graha of ALL_9_GRAHAS) {
    const pRec = asRec(cf.planets?.[graha]);
    const op = asRec(pRec?.operatingAndSpecialVedic);
    const advAv = asRec(op?.advancedAvasthas);
    const baladiStr = advAv?.baladiAvastha
      ? `${advAv.baladiAvastha}${advAv.baladiStrengthPercent != null ? ` (${advAv.baladiStrengthPercent}%)` : ''}`
      : String(op?.baladiAvastha ?? '—');
    const jagStr = String(advAv?.jagradadiAvastha ?? '—');
    const deepStr = String(advAv?.deeptadiAvastha ?? '—');

    if (graha === 'Rahu' || graha === 'Ketu') {
      lines.push(
        `| ${graha} | nodal_null [S] | null (node) | null | null | null | null | null | null | null | null | null | ${baladiStr} | ${jagStr} | ${deepStr} |`
      );
      continue;
    }

    const sb = asRec(pRec?.shadbala);
    const six = asRec(sb?.sixFoldVirupas);
    const totalV = typeof sb?.totalVirupas === 'number' ? sb.totalVirupas : null;
    const providerR = typeof sb?.totalRupas === 'number' ? sb.totalRupas : null;
    const effR = providerR ?? (totalV !== null ? totalV / 60 : null);
    const rLabel =
      providerR !== null
        ? `${fmtNum(providerR, 3)}R`
        : effR !== null
          ? `${fmtNum(effR, 3)}R [D]`
          : '— [U]';

    // Exact per-planet lookup (zero Sun-ref leakage!)
    const bphsMin =
      typeof sb?.bphsMinRupas === 'number'
        ? sb.bphsMinRupas
        : BPHS_CLASSICAL_MIN_RUPAS[graha];
    const modMin =
      typeof sb?.modernMinRupas === 'number'
        ? sb.modernMinRupas
        : MODERN_SOFTWARE_MIN_RUPAS[graha];
    const bphsRatio =
      typeof sb?.bphsUncappedRatio === 'number'
        ? sb.bphsUncappedRatio
        : effR !== null
          ? effR / bphsMin
          : null;
    const modRatio =
      typeof sb?.modernUncappedRatio === 'number'
        ? sb.modernUncappedRatio
        : effR !== null
          ? effR / modMin
          : null;

    // Provider-total vs 6-component sum check (retain BOTH values with provenance)
    const sixVals = [six?.sthana, six?.dig, six?.kala, six?.cheshta, six?.naisargika, six?.drik];
    const allSixNum = sixVals.every((v): v is number => typeof v === 'number' && Number.isFinite(v));
    const sum6V =
      typeof sb?.componentSumVirupas === 'number'
        ? sb.componentSumVirupas
        : allSixNum
          ? Number(sixVals.reduce((acc, v) => acc + v, 0).toFixed(2))
          : null;
    const sum6R =
      typeof sb?.componentSumRupas === 'number'
        ? sb.componentSumRupas
        : sum6V !== null
          ? Number((sum6V / 60).toFixed(3))
          : null;
    const effProvV = totalV !== null ? totalV : providerR !== null ? providerR * 60 : null;
    const diffV =
      typeof sb?.providerVsComponentDiffVirupas === 'number'
        ? sb.providerVsComponentDiffVirupas
        : sum6V !== null && effProvV !== null
          ? Number((sum6V - effProvV).toFixed(2))
          : null;
    const hasDiscrepancy =
      Boolean(sb?.discrepancyDetected) || (diffV !== null && Math.abs(diffV) > 1.0);
    const provPass = effR !== null ? effR >= bphsMin : null;
    const sumPass = sum6R !== null ? sum6R >= bphsMin : null;
    const passLowFlip =
      Boolean(sb?.passLowFlip) ||
      (provPass !== null && sumPass !== null && provPass !== sumPass);

    if (hasDiscrepancy && effProvV !== null && sum6V !== null && sum6R !== null && diffV !== null) {
      const sumRatio = sum6R / bphsMin;
      const flipFlag = passLowFlip ? ' **PASS/LOW FLIP**' : '';
      discrepancyRows.push(
        `- **${graha}:** provider=\`${fmtNum(effProvV, 2)}V\` (\`${fmtNum(effR, 3)}R\`, BPHS \`${fmtNum(bphsRatio, 3)} ${provPass ? 'PASS' : 'LOW'}\`) vs sum6=\`${fmtNum(sum6V, 2)}V\` (\`${fmtNum(sum6R, 3)}R\`, BPHS \`${fmtNum(sumRatio, 3)} ${sumPass ? 'PASS' : 'LOW'}\`), diff=\`${diffV >= 0 ? '+' : ''}${fmtNum(diffV, 2)}V\`${flipFlag}`
      );
    }

    const totalCell = `${totalV !== null ? `${fmtNum(totalV, 2)}V` : '—'} (${rLabel})${hasDiscrepancy ? ' [!=sum6]' : ''}`;
    const bphsCell = `${fmtNum(bphsMin, 1)}R / ${bphsRatio !== null ? `${fmtNum(bphsRatio, 3)} (${effR !== null && effR >= bphsMin ? 'PASS' : 'LOW'})` : '—'}`;
    const modCell = `${fmtNum(modMin, 1)}R / ${modRatio !== null ? `${fmtNum(modRatio, 3)} (${effR !== null && effR >= modMin ? 'PASS' : 'LOW'})` : '—'}`;

    const ik = asRec(sb?.ishtaKashta);
    const ikCell =
      ik && (ik.ishtaPhala != null || ik.kashtaPhala != null)
        ? `${fmtNum(ik.ishtaPhala, 2)} / ${fmtNum(ik.kashtaPhala, 2)}`
        : '— [U]';

    lines.push(
      `| ${graha} | ${sb?.source ?? '—'}/${sb?.status ?? '—'} | ${totalCell} | ${bphsCell} | ${modCell} | ${fmtNum(six?.sthana, 2)} | ${fmtNum(six?.dig, 2)} | ${fmtNum(six?.kala, 2)} | ${fmtNum(six?.cheshta, 2)} | ${fmtNum(six?.naisargika, 2)} | ${fmtNum(six?.drik, 2)} | ${ikCell} | ${baladiStr} | ${jagStr} | ${deepStr} |`
    );

    if (options.mode === 'full') {
      const provSub = asRec(sb?.providerSubcomponentsNormalized);
      const canonSub = asRec(sb?.canonicalSubcomponentsVirupas);
      if (provSub) {
        const st = asRec(provSub.sthana);
        const ka = asRec(provSub.kala);
        const parts: string[] = [];
        if (st) {
          parts.push(
            `Sthana(Uccha=${fmtNum(st.ucchabala, 2)}, Saptavargaja=${fmtNum(st.saptavargaja, 2)}, Ojayugma=${fmtNum(st.ojhayugmarasyamsa, 2)}, Kendradi=${fmtNum(st.kendradi, 2)}, Drekkana=${fmtNum(st.drekkana, 2)})`
          );
        }
        if (ka) {
          parts.push(
            `Kala(Natonnata=${fmtNum(ka.nathonnatha, 2)}, Paksha=${fmtNum(ka.paksha, 2)}, Tribhaga=${fmtNum(ka.tribhaga, 2)}, AbdaMasaVaraHora=${fmtNum(ka.abdaMasaVaraHora, 2)}, Ayana=${fmtNum(ka.ayana, 2)}, Yuddha=${fmtNum(ka.yuddha, 2)})`
          );
        }
        if (parts.length > 0) subCompRows.push(`- **${graha} Subcomponents:** ${parts.join(' | ')}`);
      } else if (canonSub) {
        const entries = Object.entries(canonSub)
          .map(([k, v]) => `${k}=${fmtNum(v, 2)}`)
          .join(', ');
        if (entries) subCompRows.push(`- **${graha} Canonical Subcomponents (V):** ${entries}`);
      }
    }
  }
  if (discrepancyRows.length > 0) {
    lines.push(
      '',
      '**Shadbala Provider-Total vs 6-Component Sum Discrepancy [U — both retained]:**',
      ...discrepancyRows
    );
  }
  if (subCompRows.length > 0) {
    lines.push('', '**Shadbala Subcomponents [S/D]:**', ...subCompRows);
  }

  // 1.7 Compact 4x7 Vimshopaka Score Matrix (< 1 KB)
  const vimMatrix = computeVimshopaka4x7FromVargas(natal);
  lines.push('', '### §1.7 Vimshopaka Bala 4×7 Matrix (Out of 20.0) [S/D]');
  lines.push('| Planet | Shadvarga (6) | Saptavarga (7) | Dashavarga (10) | Shodashavarga (16) | Highest Scheme | Source |');
  lines.push('| :--- | ---: | ---: | ---: | ---: | :--- | :---: |');
  for (const pl of CLASSICAL_7) {
    const row = vimMatrix[pl];
    lines.push(
      `| ${pl} | ${fmtNum(row.shadvarga, 2)} | ${fmtNum(row.saptavarga, 2)} | ${fmtNum(row.dashavarga, 2)} | ${fmtNum(row.shodashavarga, 2)} | ${row.highestScheme ?? '—'} | ${row.sourceTag} |`
    );
  }

  // 1.8 Full Birth-to-100+ Vimshottari Mahadasha / Antardasha Timeline
  const vim = buildRenderedVimshottari(natal);
  lines.push('', `### §1.8 Vimshottari Dasha Timeline (Birth–100+ Years) ${vim.sourceTag}`);
  lines.push(
    `- **System:** ${vim.system} | **Birth Nakshatra:** ${vim.birthNakshatraLabel} | **Birth Balance:** ${vim.birthBalanceLabel}`
  );
  if (vim.mahadashas.length === 0) {
    lines.push('- Timeline unavailable `[U]`.');
  } else {
    for (const md of vim.mahadashas) {
      const adParts = md.antardashas.map(
        (ad) => `${PLANET_ABBR[ad.lord] ?? ad.lord} ${ad.start}..${ad.end}`
      );
      lines.push(
        `- **${md.lord} MD** (\`${md.start}..${md.end}\`${md.derived ? ' [D]' : ''}): ${adParts.length > 0 ? adParts.join(' | ') : 'ADs unavailable [U]'}`
      );
    }
  }

  // 1.9 Extended & Strictly Isolated Multi-Tradition Datasets (full / domain)
  if (options.mode !== 'micro') {
    lines.push('', '### §1.9 Extended Sidereal & Strictly Isolated Tradition Modules');
    const kpSig = asRec(cf.kpSignificatorsAndRulingPlanets);
    const rp = asRec(kpSig?.rulingPlanets);
    if (rp) {
      lines.push(
        `- **KP Ruling Planets [S]:** ${Object.entries(rp).map(([k, v]) => `${k}=${v ?? '—'}`).join(', ')}`
      );
    }

    const ext = asRec(cf.extendedProviderDatasets);
    const jaimini = asRec(ext?.jaimini);
    if (jaimini && jaimini.status !== 'unavailable_on_provider') {
      const karakas = asArr<DedupRecord>(asRec(jaimini.karakas)?.chara);
      const karakaStr = karakas
        .map((k) => `${k.role}=${k.grahaName}(${signAbbr(k.signName)} ${fmtNum(k.longitudeInSign, 2)}°)`)
        .join(', ');
      const padas = asRec(jaimini.padas);
      const padaStr = padas
        ? Object.entries(padas)
            .slice(0, 14)
            .map(([k, v]) => {
              const vr = asRec(v);
              return `${k}=${signAbbr(vr?.signName ?? vr?.sign ?? v)}`;
            })
            .join(', ')
        : '—';
      lines.push(`- **Jaimini System [S]:** Karakas: ${karakaStr || '—'} | Arudhas: ${padaStr}`);
    } else {
      lines.push(`- **Jaimini System:** \`unavailable_on_provider\` [U]`);
    }

    const upa = asRec(ext?.upagrahas);
    if (upa && upa.status !== 'unavailable_on_provider') {
      const sunBased = asRec(upa.sunBased);
      const timeBased = asRec(upa.timeBased);
      const items: string[] = [];
      for (const src of [sunBased, timeBased]) {
        if (!src) continue;
        for (const [k, v] of Object.entries(src)) {
          const r = asRec(v);
          if (r) items.push(`${k}=${signAbbr(r.signName ?? r.sign)} ${fmtNum(r.degreeInSign ?? r.longitudeInSign, 2)}°`);
        }
      }
      lines.push(`- **Upagrahas [S]:** ${items.length > 0 ? items.join(' | ') : 'present'}`);
    }

    // Strict tradition isolation: omit Western Tropical & Hellenistic telemetry from Vedic Sidereal exports
  }

  lines.push('');
  return lines.join('\n');
}

function renderSection2And3Body(
  natal: NatalDedupDocument,
  dict: InternedDictionary,
  options: MarkdownRenderOptions
): { section2Body: string; section3Body: string } {
  const rs = natal.relationalAndStructural;
  const cm = natal.configurationsAndModifications;
  const cr = natal.conflictsAndReconciliation;
  const dd = natal.deliverabilityAndDomains;
  const k10 = natal.natalK10Complete;
  const ec = natal.epistemicAndConventions;

  const isMicro = options.mode === 'micro';
  const targetDomain = options.mode === 'domain' ? options.domain! : null;

  const s2: string[] = [];

  // §2.1 Lagna Profile (Q03 AHI)
  const q03 = asRec(natal.chartFoundation.lagnaProfileQ03);
  s2.push('### §2.1 Ascendant Structural Profile (`Q03` `AHI`) [S/D]');
  if (q03) {
    const ahi = asArr<DedupRecord>(q03.ahiVector);
    s2.push(
      `- **Lagnesh:** \`${q03.lagnesh ?? '—'}\` | **Active Fingerprints:** ${asArr<string>(q03.activeFingerprints).join(', ') || '—'}`
    );
    if (ahi.length > 0) {
      s2.push('| AHI Dim | Sym | State | Val | Ceiling |');
      s2.push('| :--- | :---: | :--- | ---: | :--- |');
      for (const d of ahi) {
        s2.push(`| ${d.id} | ${d.sym} | ${d.state} | ${d.val ?? 'null'} | ${d.ceil} |`);
      }
    }
    if (!isMicro) {
      const kendra = asRec(q03.kendraNetwork);
      const trik = asRec(q03.trikonaNetwork);
      const moonF = asRec(q03.moonFoundation);
      const sunF = asRec(q03.sunFoundation);
      s2.push(
        `- **Foundations:** Kendra=${kendra?.overallCondition ?? kendra?.status ?? '—'} | Trikona=${trik?.overallCondition ?? trik?.status ?? '—'} | Moon=${moonF?.overallCondition ?? moonF?.status ?? '—'} | Sun=${sunF?.overallCondition ?? sunF?.status ?? '—'}`
      );
    }
  }

  // §2.2 Q02 Planetary Health (PHI/NCI) & Q04 Authority (PAI)
  s2.push('', '### §2.2 Quantitative Planetary Vectors (`Q02` `PHI`/`NCI` & `Q04` `PAI`) [S/D]');
  s2.push(
    '| Graha | Q02 Ceil | PHI/NCI Vector (key=val[state]) | Q04 PAI Vector (sym=val[state]) | K03 Role & Governed |'
  );
  s2.push('| :--- | :--- | :--- | :--- | :--- |');
  for (const graha of ALL_9_GRAHAS) {
    const pRec = asRec(natal.chartFoundation.planets?.[graha]);
    const hQ02 = asRec(pRec?.analyticalHealthQ02);
    const fQ04 = asRec(pRec?.functionalAuthorityK03AndQ04);
    const phiObj = asRec(hQ02?.phiOrNciVector) ?? {};
    const paiObj = asRec(fQ04?.paiVector) ?? {};

    const phiItems = Object.entries(phiObj).map(([id, v]) => {
      const vr = asRec(v);
      return `${id}:${vr?.val ?? 'null'}(${String(vr?.state ?? '?').slice(0, 4)})`;
    });
    const paiItems = Object.entries(paiObj).map(([, v]) => {
      const vr = asRec(v);
      return `${vr?.sym ?? '?'}:${vr?.val ?? 'null'}(${String(vr?.state ?? '?').slice(0, 4)})`;
    });
    const gov = asArr<number>(fQ04?.governedHouses).join(',');
    const tags: string[] = [];
    if (fQ04?.isYogakaraka) tags.push('YK');
    if (fQ04?.isConditionalMaraka) tags.push('Maraka');
    if (fQ04?.isBadhaka) tags.push('Badhaka');
    s2.push(
      `| ${graha} | ${hQ02?.trustCeiling ?? '—'} | ${phiItems.join('; ')} | ${paiItems.join('; ')} | ${fQ04?.role ?? '—'} [H${gov || '—'}]${tags.length ? ` (${tags.join(',')})` : ''} |`
    );
  }

  // §2.3 Panchadha Maitri (7x7), Conjunctions & Drishti
  if (!targetDomain) {
    s2.push('', '### §2.3 Panchadha Maitri (7×7 Compound Friendship), Conjunctions & Drishti [S]');
    const pmMat = asRec(asRec(rs.panchadhaMaitri)?.matrix);
    if (pmMat) {
      s2.push(`| From \\ To | ${CLASSICAL_7.map((p) => PLANET_ABBR[p]).join(' | ')} |`);
      s2.push(`| :--- | ${CLASSICAL_7.map(() => ':---').join(' | ')} |`);
      for (const src of CLASSICAL_7) {
        const row = asRec(pmMat[src]);
        const cells = CLASSICAL_7.map((tgt) => {
          const c = asArr(row?.[tgt]);
          const rel = String(c[0] ?? '—');
          return rel === 'Self' ? 'Self' : `${rel.replace('Adhi ', 'A.')}(${c[1] ?? '?'})`;
        });
        s2.push(`| **${src}** | ${cells.join(' | ')} |`);
      }
    }
    const gdc = asRec(rs.grahaDrishtiAndConjunctions);
    const conj = asArr<unknown[]>(gdc?.d1Conjunctions);
    const drishti = asArr<unknown[]>(gdc?.drishtiEdges);
    const ascIdxConj = signIndexFromName(asRec(natal.chartFoundation.ascendantsByFrame?.vedicD1)?.sign);
    s2.push(
      `- **D1 Conjunctions (${conj.length}):** ${conj
        .map((c) => {
          const sIdx = signIndexFromName(c[2]);
          const hNum = c[3] ?? (ascIdxConj !== null && sIdx !== null ? ((sIdx - ascIdxConj + 12) % 12) + 1 : null);
          return `${c[0]}+${c[1]} (${signAbbr(c[2])}${hNum ? ` H${hNum}` : ''})`;
        })
        .join('; ') || 'none'}`
    );
    if (!isMicro) {
      s2.push(
        `- **Parashari Drishti Edges (${drishti.length}):** ${drishti.map((d) => `${d[0]}->${String(d[1]).replace(/^planet:|^house:vedic_lahiri:/, '')}[${d[3]}]`).join('; ')}`
      );
    }
  }

  // §2.4 Dispositor Chains & Tarjan SCC Collective Cores
  const disp = asRec(rs.dispositorArchitecture);
  const d1Disp = asRec(disp?.d1Summary);
  const d9Disp = asRec(disp?.d9Summary);
  const k06 = asRec(rs.k06StructuralArchitecture);
  s2.push('', '### §2.4 D1 & D9 Dispositor Chains, Mutual Exchanges & Tarjan SCC Cores (`K04`/`K06`) [S]');
  if (d1Disp) {
    s2.push(
      `- **D1 Dispositors:** DCI=\`${fmtNum(d1Disp.dci, 4)}\` | SingleFinal=\`${d1Disp.hasSingleFinalDispositor}\` (${d1Disp.singleFinalDispositor || 'none'}) | MultiBasins=\`${d1Disp.multipleTerminalBasins}\` | SelfDisposited=${asArr(d1Disp.selfDisposited).join(', ') || 'none'} | MutualPairs=${JSON.stringify(d1Disp.mutualPairs ?? [])}`
    );
  }
  if (d9Disp) {
    s2.push(
      `- **D9 Dispositors:** DCI=\`${fmtNum(d9Disp.dci, 4)}\` | SingleFinal=\`${d9Disp.hasSingleFinalDispositor}\` (${d9Disp.singleFinalDispositor || 'none'}) | MutualPairs=${JSON.stringify(d9Disp.mutualPairs ?? [])}`
    );
  }
  const sccCores = asArr<DedupRecord>(k06?.collectivePlanetaryCores);
  if (sccCores.length > 0) {
    for (const c of sccCores) {
      s2.push(
        `- **Tarjan SCC \`${c.sccId}\`:** Members=[${asArr(c.members).join(', ')}] | Kind=\`${c.cycleKind ?? '—'}\` | TerminalBasin=\`${c.isTerminalBasin}\`${c.notes ? ` | Note: ${dict.ref(c.notes, 'C')}` : ''}`
      );
    }
  }
  s2.push('| Graha | D1 Direct | D1 Chain | Hops | SCC | D9 Direct |');
  s2.push('| :--- | :--- | :--- | ---: | :--- | :--- |');
  for (const graha of ALL_9_GRAHAS) {
    const ds = asRec(asRec(natal.chartFoundation.planets?.[graha])?.dispositorSummary);
    s2.push(
      `| ${graha} | ${ds?.d1Direct ?? '—'} | ${asArr(ds?.d1Chain).join('->') || '—'} | ${ds?.d1HopsToBasin ?? '—'} | ${ds?.d1SccId ?? '—'} | ${ds?.d9Direct ?? '—'} |`
    );
  }

  // §2.5 K06 Structural Findings & HIM (full mode)
  if (!isMicro && !targetDomain && k06) {
    const findings = asArr<DedupRecord>(k06.structuralFindingsRestored);
    s2.push('', `### §2.5 \`K06\` Structural Architecture & Findings (${findings.length}) [S/D]`);
    const him = asRec(k06.houseInterconnectionMatrixNonZero);
    const topH = asArr<DedupRecord>(him?.topConnectedHouses);
    if (topH.length > 0) {
      s2.push(
        `- **Top Connected Houses (HIM non-zero=${him?.nonZeroCellsCount ?? 0}):** ${topH.map((h) => `H${h.houseNumber ?? h.house ?? '?'}(${h.connectedHouseCount ?? h.totalConnections ?? h.connectionCount ?? '?'})`).join(', ')}`
      );
    }
    s2.push('| ID | Dim | Type | Entities | Metrics | Observation |');
    s2.push('| :--- | :--- | :--- | :--- | :--- | :--- |');
    for (const f of findings) {
      const mStr = asArr<DedupRecord>(f.measurements)
        .map((m) => `${m.metric}=${m.val}`)
        .join(', ');
      const limRefs = dict.refList(f.limitationRefs, 'L');
      const obs = dict.ref(f.observation, 'C');
      s2.push(
        `| ${escCell(f.id)} | ${escCell(f.dim)} | ${escCell(f.type)} | ${escCell(asArr(f.entities).join(','))} | ${escCell(mStr)} | ${escCell(obs)}${limRefs !== '—' ? ` ${limRefs}` : ''} |`
      );
    }
  }

  // §2.6 Q08 Birth-Time Sensitivity & Buckets A-D
  const q08 = asRec(rs.q08BirthTimeSensitivity);
  const q08Ov = asRec(ec.q08DependabilityOverview);
  const buckets = asRec(q08?.robustNatalCoreBuckets);
  const countsB = asRec(buckets?.countsByBucket) ?? {};
  s2.push('', '### §2.6 `Q08` Birth-Time Sensitivity & Robust Natal Core Buckets A–D [S/D]');
  const integrity = asRec(q08Ov?.birthDataIntegrityProfile);
  const linStats = asRec(q08Ov?.lineageTrustStats);
  s2.push(
    `- **Integrity & Lineage:** PlausibleWindow=\`${JSON.stringify(integrity?.plausibleTimeInterval ?? integrity?.plausibleTimeWindow ?? null)}\` | ProvisionalRoots=${linStats?.provisionalRootsCount ?? '—'} | Downgraded=${linStats?.downgradedFindingsCount ?? '—'} | Independent=${linStats?.unaffectedIndependentCount ?? '—'}`
  );
  s2.push(
    `- **Bucket Counts:** A(Robust)=${countsB.A_robust_core ?? 0} | B(Conditional)=${countsB.B_stable_and_conditional ?? 0} | C(Sensitive)=${countsB.C_sensitive ?? 0} | D(Indeterminate)=${countsB.D_indeterminate ?? 0}`
  );

  const bEntries = asArr<DedupRecord>(q08?.boundarySensitivityEntries);
  const bFiltered = isMicro
    ? bEntries.filter(
        (b) =>
          (typeof b.distDeg === 'number' && b.distDeg <= 2.5) ||
          String(b.class ?? '').includes('sensitive') ||
          String(b.class ?? '').includes('flip')
      )
    : bEntries;
  if (bFiltered.length > 0) {
    if (isMicro) {
      s2.push(`- **Near-Boundary / Sensitive Positions (${bFiltered.length}/${bEntries.length} within 2.5°):**`);
    }
    s2.push('| Subject | Domain | Value | Lon° | Boundary° | Dist° | Margin° | Class |');
    s2.push('| :--- | :--- | :--- | ---: | ---: | ---: | ---: | :--- |');
    for (const b of bFiltered) {
      s2.push(
        `| ${escCell(b.subject)} | ${escCell(b.domain)} | ${escCell(b.val)} | ${fmtNum(b.lonDeg, 3)} | ${fmtNum(b.boundaryDeg, 2)} | ${fmtNum(b.distDeg, 3)} | ${fmtNum(b.marginDeg, 3)} | ${escCell(b.class)} |`
      );
    }
  } else if (isMicro && bEntries.length > 0) {
    s2.push(`- **Boundary Sensitivity:** All ${bEntries.length} sign/nakshatra/navamsa boundaries >2.5° from cusp edges [S].`);
  }

  if (!isMicro) {
    const scenarios = asArr<DedupRecord>(q08?.scenariosEvaluated);
    if (scenarios.length > 0) {
      s2.push(
        `- **Q08 Perturbation Scenarios (${scenarios.length}):** ${scenarios.map((sc) => `${sc.scenarioId}(Δ=${sc.deltaMinutes}m${sc.changedVsBaseline ? `, changed:${Object.keys(asRec(sc.changedVsBaseline) ?? {}).join('/')}` : ', baseline'})`).join(' | ')}`
      );
    }
  }

  for (const [bKey, bLabel] of [
    ['bucketA_robust', 'Bucket A (Robust Core)'],
    ['bucketB_conditional', 'Bucket B (Stable & Conditional)'],
    ['bucketC_sensitive', 'Bucket C (Birth-Time Sensitive)'],
    ['bucketD_indeterminate', 'Bucket D (Indeterminate)'],
  ] as const) {
    const items = asArr<DedupRecord>(buckets?.[bKey]).filter((p) =>
      targetDomain ? p.dom === targetDomain || p.dom === 'general' : true
    );
    if (items.length === 0) continue;
    if (isMicro) {
      s2.push(`- **${bLabel} (${items.length}):** ${items.map((p) => `${p.id}(${p.subj || p.dom})`).join(', ')}`);
    } else {
      s2.push(
        `- **${bLabel} (${items.length}):** ${items.map((p) => `\`${p.id}\` [${p.dom}/${p.subj || '—'}]: ${dict.ref(p.title, 'C')}`).join(' | ')}`
      );
    }
  }

  // §2.7 Yogas & Doshas
  const yogas = asArr<DedupRecord>(cm.yogas);
  const doshas = asArr<DedupRecord>(cm.doshas);
  s2.push('', `### §2.7 Yogas (${yogas.length}) & Doshas (${doshas.length}) [S/D]`);
  if (yogas.length > 0) {
    s2.push('| Yoga | Family | Qual (Strict) | Purity | Cov | Participants | Summary |');
    s2.push('| :--- | :--- | :--- | :--- | ---: | :--- | :--- |');
    for (const y of yogas) {
      const parts = asArr<DedupRecord>(y.participants)
        .map((p) => String(p.id ?? ''))
        .join(', ');
      const lim = dict.refList(y.limitationRefs, 'L');
      const sum = dict.ref(y.reinforcementSummary ?? y.residualSummary ?? y.structuralSig, 'C');
      s2.push(
        `| ${escCell(y.name)} | ${escCell(y.family)} | ${y.qualState} (${y.strictQualState}) | ${escCell(y.purity)} | ${fmtNum(y.coverageRatio, 2)} | ${escCell(parts)} | ${escCell(sum)}${lim !== '—' ? ` ${lim}` : ''} |`
      );
    }
  }
  if (doshas.length > 0) {
    s2.push('| Dosha | Qual (Strict) | Residual | I05 Cancel | I06 Comp | Participants | Condition / Residual |');
    s2.push('| :--- | :--- | :--- | :---: | :---: | :--- | :--- |');
    for (const d of doshas) {
      const parts = asArr<DedupRecord>(d.participants)
        .map((p) => String(p.id ?? ''))
        .join(', ');
      const cond = dict.ref(d.residualCondition ?? d.originalCondition, 'C');
      s2.push(
        `| ${escCell(d.name)} | ${d.qualState} (${d.strictQualState}) | ${escCell(d.residualStatus)} | ${d.qualifiedCancellationApplied ? 'Yes' : 'No'} | ${d.hasIndependentCompensation ? 'Yes' : 'No'} | ${escCell(parts)} | ${escCell(cond)} |`
      );
    }
  } else {
    s2.push('- **Doshas:** 0 active classical doshas detected in this configuration set.');
  }

  // §2.8 K05 Modifications & Neecha Bhanga
  const pml = asArr<DedupRecord>(cm.k05PmlEntries);
  const cCirs = asArr<DedupRecord>(cm.k05ConfigurationIntegrityRecordsRestored);
  s2.push('', `### §2.8 \`K05\` Modifications (PML=${pml.length}, Config CIRs=${cCirs.length}) [S/D]`);
  if (cm.k05NeechaBhangaAudit) {
    const nbArr = Array.isArray(cm.k05NeechaBhangaAudit)
      ? asArr<DedupRecord>(cm.k05NeechaBhangaAudit)
      : [asRec(cm.k05NeechaBhangaAudit)].filter((x): x is DedupRecord => Boolean(x));
    for (const nb of nbArr) {
      const rules = asArr<DedupRecord>(nb.ruleEvaluations)
        .map((r) => `${String(r.ruleCode ?? '').split('_')[0]}=${r.satisfied ? 'Y' : 'N'}`)
        .join(',');
      s2.push(
        `- **Neecha Bhanga Audit (${nb.subject ?? nb.entityId ?? '—'}):** D1 ${signAbbr(nb.d1Sign)} -> D9 ${signAbbr(nb.d9Sign)} | Rules [${rules}] (${nb.qualifyingRuleCount ?? 0}/4) | NB=\`${nb.neechaBhangaQualifies}\`, NBRY=\`${nb.neechaBhangaRajaYogaQualifies}\`, OrigD1DebilPreserved=\`${nb.originalD1DebilitationPreserved}\``
      );
    }
  }
  if (cCirs.length > 0) {
    if (isMicro) {
      s2.push(
        `- **Config CIRs (${cCirs.length}):** ${cCirs.map((c) => `${c.name ?? c.configurationEntityId ?? '—'}(${asRec(c.integrity)?.status ?? c.executionStatus ?? '—'})`).join(', ')}`
      );
    } else {
      s2.push('', '| Config Entity | Frame | Qual | Potency | Purity | Integrity | Notes |');
      s2.push('| :--- | :--- | :---: | :--- | :--- | :--- | :--- |');
      for (const cir of cCirs) {
        const qual = asRec(cir.qualification);
        const pot = asRec(cir.potency);
        const pur = asRec(cir.purity);
        const integ = asRec(cir.integrity);
        const ss = asRec(cir.structuralSignificance);
        const notes = [
          pot?.calibrationNote ? dict.ref(pot.calibrationNote, 'C') : '',
          pur?.note ? dict.ref(pur.note, 'C') : '',
          integ?.note ? dict.ref(integ.note, 'C') : '',
          ss?.rolesSummary ? dict.ref(ss.rolesSummary, 'C') : '',
        ]
          .filter(Boolean)
          .join('; ');
        s2.push(
          `| ${escCell(cir.configurationEntityId ?? cir.name ?? cir.id)} | ${escCell(cir.chartFrame)} | ${qual?.result === true ? 'Y' : qual?.result === false ? 'N' : escCell(cir.executionStatus)} | ${escCell(pot?.status)} | ${escCell(pur?.status)} | ${escCell(integ?.status)} | ${escCell(notes || '—')} |`
        );
      }
    }
  }
  if (!isMicro && pml.length > 0) {
    const filteredPml = targetDomain
      ? pml.filter((e) => {
          const tgt = String(e.target ?? '');
          return !tgt.startsWith('domain:') || tgt.includes(targetDomain);
        })
      : pml;
    s2.push('| ID | Mech | Target | Prop | Orig -> Res | Summary |');
    s2.push('| :--- | :--- | :--- | :--- | :--- | :--- |');
    for (const e of filteredPml) {
      const sum = dict.ref(e.summary, 'C');
      s2.push(
        `| ${escCell(e.id)} | ${escCell(e.mech)} | ${escCell(e.target)} | ${escCell(e.prop)} | ${escCell(e.origClass ?? e.origStatus)} -> ${escCell(e.resClass ?? e.resStatus)} | ${escCell(sum)} |`
      );
    }
  }

  // =========================================================================
  // §3 Conflict Ledger, 9-Domain Deliverability & K10 Adjudication
  // =========================================================================
  const s3: string[] = ['## §3 Conflict Ledger (`K07`), Domain Deliverability (`K08`) & Adjudication (`K10`)'];

  // §3.1 K07 Conflicts
  const cirs = asArr<DedupRecord>(cr.cirRecords);
  const filteredCirs = targetDomain
    ? cirs.filter((c) => {
        const prop = String(c.prop ?? '');
        return !prop.startsWith('domain:') || prop.includes(targetDomain);
      })
    : isMicro
      ? cirs.filter((c) => !String(c.prop ?? '').startsWith('configuration:'))
      : cirs;
  s3.push('', `### §3.1 \`K07\` Contradiction & Reconciliation Ledger (${filteredCirs.length}/${cirs.length} CIRs) [S/D]`);
  s3.push(`- **4-Axis Distribution:** ${formatKvInline(cr.fourAxisStatusDistribution ?? {})}`);
  if (isMicro && cirs.length > filteredCirs.length) {
    const cfgCount = cirs.length - filteredCirs.length;
    s3.push(`- **Configuration-Level CIRs (${cfgCount}):** compact-omitted in micro sheet (retained in \`full\` mode).`);
  }
  if (filteredCirs.length > 0) {
    s3.push('| CIR ID | Family | Class | Prop | Subjects | Pole A vs Pole B | Sig | Status |');
    s3.push('| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |');
    for (const c of filteredCirs) {
      const poleA = dict.ref(c.poleA, 'C');
      const poleB = dict.ref(c.poleB, 'C');
      s3.push(
        `| ${escCell(c.id)} | ${escCell(c.family)} | ${escCell(c.relClass)} | ${escCell(c.prop)} | ${escCell(asArr(c.subjects).join(', '))} | A: ${escCell(poleA)} // B: ${escCell(poleB)} | ${escCell(c.significance)} | ${escCell(c.status)} |`
      );
    }
  }
  if (!isMicro && !targetDomain) {
    const recRecs = asArr<DedupRecord>(cr.reconciliationRecords);
    if (recRecs.length > 0) {
      s3.push(`- **Reconciliation Executions (${recRecs.length}):** ${recRecs.map((r) => `${r.cirRef}:${r.mechName}=${r.status} (${dict.ref(r.rationale, 'C')})`).join(' | ')}`);
    }
  }

  // §3.2 K08 Domains (all 9 in full/micro, 1 in domain)
  const domainsToRender: HybridMdDomainId[] = targetDomain
    ? [targetDomain]
    : [...HYBRID_MD_K08_DOMAINS];
  s3.push('', `### §3.2 \`K08\` Life Domains Deliverability (${domainsToRender.length} Domain${domainsToRender.length > 1 ? 's' : ''} — Dual-Channel \`S\` vs \`C\`) [S/D]`);
  if (isMicro) {
    s3.push('| Domain | Status | Critical Deps | Subfunctions (Status / Support vs Constraint) | Resilience |');
    s3.push('| :--- | :--- | :--- | :--- | :--- |');
    for (const dom of domainsToRender) {
      const dObj = asRec(dd.domainDeliverabilityAll9?.[dom]);
      if (!dObj) continue;
      const sfs = asArr<DedupRecord>(dObj.subfunctions);
      const sfSum = sfs
        .map((sf) => `${sf.id ?? sf.label}[${sf.status}/${sf.possibility}]: S(${dict.ref(sf.support, 'C')}) vs C(${dict.ref(sf.constraint, 'C')})`)
        .join('; ');
      s3.push(
        `| **${dom}** | ${escCell(dObj.status)} | ${escCell(asArr(dObj.criticalDepRefs).join(','))} | ${escCell(sfSum)} | ${escCell(dict.ref(dObj.resilienceNote, 'C'))} |`
      );
    }
  } else {
    for (const dom of domainsToRender) {
      const dObj = asRec(dd.domainDeliverabilityAll9?.[dom]);
      if (!dObj) continue;
      s3.push(
        `#### Domain: \`${dom}\` — Status: \`${dObj.status ?? '—'}\``,
        `- **Resilience:** ${dict.ref(dObj.resilienceNote, 'C')} | **K06 Overlaps:** ${asArr(dObj.k06OverlapDomains).join(', ') || 'none'} | **Critical Deps:** ${asArr(dObj.criticalDepRefs).join(', ') || 'none'}`,
        `- **Support Refs:** ${asArr(dObj.supportingRefs).join(', ') || 'none'} | **Constraint Refs:** ${asArr(dObj.constrainingRefs).join(', ') || 'none'}`
      );
      const sfs = asArr<DedupRecord>(dObj.subfunctions);
      if (sfs.length > 0) {
        s3.push('| Subfunction | Houses | Status | Possibility | Support Channel (`S`) | Constraint Channel (`C`) | Disclaimers |');
        s3.push('| :--- | :--- | :--- | :--- | :--- | :--- | :--- |');
        for (const sf of sfs) {
          const disc = dict.refList(sf.disclaimerRefs, 'L');
          s3.push(
            `| ${escCell(sf.label ?? sf.id)} | ${escCell(asArr(sf.houses).join(','))} | ${escCell(sf.status)} | ${escCell(sf.possibility)} | ${escCell(dict.ref(sf.support, 'C'))} | ${escCell(dict.ref(sf.constraint, 'C'))} | ${escCell(disc)} |`
          );
        }
      }
      s3.push('');
    }
  }

  // §3.3 K08 Functional Expression Pathways (untruncated in full; domain-filtered in domain)
  const pathways = asArr<DedupRecord>(dd.allFunctionalExpressionPathwaysUntruncated);
  const resps = asArr<DedupRecord>(dd.planetaryResponsibilities);
  if (!isMicro) {
    const activeFeps = targetDomain
      ? pathways.filter((p) => String(p.prop ?? '').includes(targetDomain) || String(p.targetFn ?? '').includes(targetDomain))
      : pathways;
    s3.push(`### §3.3 \`K08\` Functional Expression Pathways (${activeFeps.length}/${pathways.length} Untruncated) & Responsibilities (${resps.length}) [S/D]`);
    if (activeFeps.length > 0) {
      s3.push('| FEP ID | Target Fn | Method | Kind | Qual / Deliv | Participants | Mandatory | Shared Deps |');
      s3.push('| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |');
      for (const fep of activeFeps) {
        s3.push(
          `| ${escCell(fep.id)} | ${escCell(fep.targetFn)} | ${escCell(fep.method)} | ${escCell(fep.archKind)} | ${fep.qualStatus}/${fep.delivStatus} | ${escCell(asArr(fep.participants).join(','))} | ${escCell(asArr(fep.mandatory).join(','))} | ${escCell(asArr(fep.sharedDeps).join(','))} |`
        );
      }
    }
    if (!targetDomain && resps.length > 0) {
      s3.push('', '**Planetary Responsibilities Summary:**');
      s3.push('| ID | Subject | House | Target Fn | Orient | Status | D9 Corrob | Constraints |');
      s3.push('| :--- | :--- | ---: | :--- | :--- | :--- | :--- | :--- |');
      for (const r of resps) {
        s3.push(
          `| ${escCell(r.id)} | ${escCell(r.subject)} | ${r.house ?? '—'} | ${escCell(r.targetFn)} | ${escCell(r.orientation)} | ${escCell(r.status)} | ${escCell(r.d9Corrob)} | ${escCell(asArr(r.constraints).join(', '))} |`
        );
      }
    }
  }

  // §3.4 K10 Adjudication & REFINE
  const allProps = asArr<DedupRecord>(k10.propositions);
  const k10Props = targetDomain
    ? allProps.filter(
        (p) =>
          p.dom === targetDomain ||
          p.id === 'prop_lagna_foundation' ||
          String(p.id).startsWith('prop_planet:')
      )
    : allProps;
  s3.push('', `### §3.4 \`K10\` Complete Adjudication & \`REFINE\` Verdicts (${k10Props.length}/${allProps.length} Propositions) [S/D]`);
  s3.push(`- **K10 Hash:** \`${k10.k10Hash?.slice(0, 16) ?? '—'}\` | **Summary Counts:** \`${JSON.stringify(k10.summaryCounts ?? {})}\``);
  if (isMicro) {
    const coreProps = k10Props.filter((p) => !String(p.id).startsWith('prop_config:'));
    const cfgProps = k10Props.filter((p) => String(p.id).startsWith('prop_config:'));
    s3.push('| Prop ID | Dom | Init -> Adj | Suff | Lineage (S/C/M) | Verdict Summary |');
    s3.push('| :--- | :--- | :--- | :--- | :--- | :--- |');
    for (const p of coreProps) {
      const ld = asRec(p.lineageDedup);
      s3.push(
        `| ${escCell(p.id)} | ${escCell(p.dom)} | ${p.initVerdict} -> **${p.adjVerdict}**${p.changedByRefine ? ' (Δ)' : ''} | ${escCell(p.sufficiencyTier)} | ${ld ? `${ld.indepSupport ?? 0}S/${ld.indepConstraint ?? 0}C/${ld.indepMod ?? 0}M` : '—'} | ${escCell(dict.ref(p.summary, 'C'))} |`
      );
    }
    if (cfgProps.length > 0) {
      s3.push(
        `- **Configuration \`K10\` Verdicts (${cfgProps.length}):** ${cfgProps
          .map((p) => `${String(p.id).replace('prop_config:configuration:', '')}=${p.adjVerdict}(${p.sufficiencyTier})`)
          .join(' | ')}`
      );
    }
  } else {
    s3.push('| Prop ID | Dom | Title | Init -> Adj | Changed | Sufficiency | Lineage (Indep S/C/M, Dedup) | Challenges & Gaps | Summary |');
    s3.push('| :--- | :--- | :--- | :--- | :---: | :--- | :--- | :--- | :--- |');
    for (const p of k10Props) {
      const ld = asRec(p.lineageDedup);
      const chs = asArr<DedupRecord>(p.challenges);
      const gaps = asArr<DedupRecord>(p.followUpGaps);
      const cgStr = [
        chs.length ? `Ch(${chs.length}): ${chs.map((c) => `${c.cat}[${c.outcome}]`).join(',')}` : '',
        gaps.length ? `Gap(${gaps.length}): ${gaps.map((g) => `${g.kind}(${g.prio}):${dict.ref(g.rationale, 'C')}`).join('; ')}` : '',
      ]
        .filter(Boolean)
        .join(' | ');
      s3.push(
        `| ${escCell(p.id)} | ${escCell(p.dom)} | ${escCell(dict.ref(p.title, 'C'))} | ${p.initVerdict} -> **${p.adjVerdict}** | ${p.changedByRefine ? 'Yes' : 'No'} | ${escCell(p.sufficiencyTier)} | ${ld ? `${ld.indepSupport ?? 0}S/${ld.indepConstraint ?? 0}C/${ld.indepMod ?? 0}M (-${ld.collapsed ?? 0})` : '—'} | ${escCell(cgStr)} | ${escCell(dict.ref(p.summary, 'C'))} |`
      );
    }
  }

  if (!isMicro && k10.k10FindingCatalog) {
    const referencedFindingIds = new Set<string>();
    for (const p of k10Props) {
      for (const fid of asArr<string>(p.findingIds)) referencedFindingIds.add(fid);
    }
    const fEntries = Object.entries(k10.k10FindingCatalog).filter(([id]) =>
      referencedFindingIds.size > 0 ? referencedFindingIds.has(id) : true
    );
    if (fEntries.length > 0) {
      s3.push('', `**\`K10\` Grounded Finding Catalog (${fEntries.length} Referenced Findings):**`);
      s3.push('| Finding ID | Source | Pol | Subject | Trust | Observation |');
      s3.push('| :--- | :--- | :--- | :--- | :--- | :--- |');
      for (const [fid, fRaw] of fEntries) {
        const f = asRec(fRaw);
        if (!f) continue;
        s3.push(
          `| ${escCell(fid)} | ${escCell(f.src)} | ${escCell(f.pol)} | ${escCell(f.subj)} | ${escCell(f.trust)} | ${escCell(dict.ref(f.obs, 'C'))} |`
        );
      }
    }
  }

  s3.push('');

  return {
    section2Body: `## §2 Quantitative Vectors, Networks, Configurations & Birth-Time Resilience\n\n@@NATAL_DICT_PLACEHOLDER@@\n${s2.join('\n')}\n`,
    section3Body: s3.join('\n'),
  };
}

function renderSection4Temporal(
  temporal: TemporalDedupDocument,
  options: MarkdownRenderOptions
): { markdown: string; counts: Record<string, number> } {
  const tDict = new InternedDictionary(
    { TL: 'TL', TS: 'TC', L: 'TL', C: 'TC' },
    [
      { sourcePrefix: 'TL', entries: temporal.sharedCatalogs?.limitationsNotesAndNotices },
      { sourcePrefix: 'TS', entries: temporal.sharedCatalogs?.repeatedProse },
    ]
  );

  const isMicro = options.mode === 'micro';
  const targetDomain = options.mode === 'domain' ? options.domain! : null;

  const ep = temporal.epistemicAndNatalReference;
  const prov = asRec(ep.provenanceAndEphemeris) ?? {};
  const ch = temporal.chronologyAndPeriodsT01T02K09;
  const tr = temporal.transitsT03K09;
  const ac = temporal.activationT04K09;
  const dd = temporal.dynamicDomainsT05K09;
  const mc = temporal.multiClockConvergenceAndAdjudicationAll9DomainsT06ToT08;

  const body: string[] = [];

  // §4.1 Chronology, Active Stack, Transitions, Co-Periods & Period-Lord Dossiers
  const tb = asRec(ch.timebase) ?? {};
  const hc = asRec(tb.horizonContract) ?? {};
  const stack = asRec(ch.activeStack) ?? {};
  const intervals = asArr<DedupRecord>(ch.activeIntervals);
  const transitions = asArr<DedupRecord>(ch.upcomingTransitions);
  const boundaries = asArr<DedupRecord>(ch.boundaryEventsRestored);
  const cpis = asArr<DedupRecord>(ch.coPeriodInteractions);
  const dossiers = asArr<DedupRecord>(ch.periodLordDossiers);
  const tpaps = asArr<DedupRecord>(ch.tpapProfiles);

  body.push('### §4.1 Active Dasha Stack, Co-Periods, Transitions & Period-Lord Dossiers (`T01`/`T02`/`K09`) [S/D]');
  body.push(
    `- **Horizon:** \`[${shortDate(hc.startUtcIso)}, ${shortDate(hc.endUtcExclusiveIso)})\` (half-open=${hc.halfOpenBoundary}; yearBasis=${hc.yearLengthBasisDays ?? '—'}d) | **PAC:** \`${ch.pac ?? '—'}\` | **ATIG:** \`${JSON.stringify(asRec(ch.atigSummaryRestored)?.nodeCountByLayer ?? {})}\``
  );
  body.push(
    `- **Active Stack:** MD=**${stack.mahadasha ?? '—'}** > AD=**${stack.antardasha ?? '—'}** > PD=**${stack.pratyantardasha ?? '—'}** > SD=**${stack.sookshma ?? '—'}** > Prana=**${stack.prana ?? '—'}**`
  );
  if (intervals.length > 0) {
    body.push('| Level | Lord | Start UTC | End Excl UTC | Progress |');
    body.push('| :--- | :--- | :--- | :--- | ---: |');
    for (const iv of intervals) {
      body.push(
        `| ${iv.level} | **${iv.lord}** | ${shortDate(iv.start)} | ${shortDate(iv.endExcl)} | ${typeof iv.progress === 'number' ? `${fmtNum(iv.progress * 100, 2)}%` : '—'} |`
      );
    }
  }
  if (transitions.length > 0) {
    body.push(
      `- **Upcoming Transitions:** ${transitions
        .map(
          (t) =>
            `${t.hierarchyLevel ?? t.level ?? '—'}: ${t.fromLord}->${t.toLord} @ \`${shortDate(t.transitionUtc ?? t.transitionUtcIso ?? t.dateUtcIso ?? t.transitionDate)}\` (${fmtNum(t.daysFromTargetInstant, 1)}d${t.within90Days ? ' <90d' : ''}${t.functionalShiftSummary ? `: ${tDict.ref(t.functionalShiftSummary, 'TS')}` : ''})`
        )
        .join(' | ')}`
    );
  }
  if (!isMicro && boundaries.length > 0) {
    body.push(
      `- **Boundary Events:** ${boundaries.map((b) => `${b.code}(${b.subjectRef} @ ${shortDate(b.instantUtcIso)}: ${tDict.ref(b.description, 'TS')})`).join(' | ')}`
    );
  }
  if (dossiers.length > 0) {
    body.push('', '**Period-Lord Natal Dossiers:**');
    for (const d of dossiers) {
      const auths = asArr<DedupRecord>(d.temporalAuthority);
      const authStr = auths
        .map((a) => {
          const codes = asArr<string>(a.authorityCodes).map((c) => c.split('_')[0]).join(',');
          const hs = asArr<number>(a.activatedHouseNumbers).join(',');
          return `${a.hierarchyLevel}:[${codes}] H${hs || '—'}(${a.functionalRole}${a.isConditionalMaraka ? ',Maraka' : ''})`;
        })
        .join(' ; ');
      body.push(
        `- **${d.planet}** (levels: ${asArr(d.activeAtLevels).join(',')}): ${authStr || '—'} | residual=${tDict.refList(d.residualConstraintRefs, 'TL')}`
      );
    }
  }
  if (cpis.length > 0) {
    body.push('', '**Co-Period Interactions:**');
    for (const c of cpis) {
      body.push(
        `- **${c.high}->${c.low}** (${c.highLord}/${c.lowLord}${c.selfPeriod ? ' SELF' : ''}): types=[${asArr(c.types).join(',')}] | orient=\`${c.orientation}\` | houses=[${asArr(c.sharedHouses).join(',')}] | configs=[${asArr(c.sharedConfigs).join(',')}]`
      );
    }
  }
  if (!isMicro && tpaps.length > 0) {
    body.push('', `**TPAP Profiles (${tpaps.length}):** ${tpaps.map((tp) => `${tp.planet}(levels=${asArr(tp.activeLevels).join('/')}, resps=${asArr(tp.respDelivs).length}, dedupMechs=${tp.dedupDistinctMechCount})`).join(' | ')}`);
  }

  // §4.2 Transits (T03) — Semantically explicit reference frames, dignity framework,
  // directed whole-sign Parashari drishti vs degree-orb proximity, and forward milestones.
  const periodTagsByPlanet = new Map<string, string[]>();
  const addPeriodTag = (planet: unknown, tag: string) => {
    const p = String(planet ?? '').trim();
    if (!p || p === '—') return;
    const arr = periodTagsByPlanet.get(p) ?? [];
    if (!arr.includes(tag)) arr.push(tag);
    periodTagsByPlanet.set(p, arr);
  };
  addPeriodTag(stack.mahadasha, 'MD');
  addPeriodTag(stack.antardasha, 'AD');
  addPeriodTag(stack.pratyantardasha, 'PD');
  const formatPeriodBadge = (planet: unknown): string => {
    const tags = periodTagsByPlanet.get(String(planet ?? '').trim());
    return tags && tags.length > 0 ? ` [${tags.join('/')}]` : '';
  };

  const bodies = asArr<DedupRecord>(tr.bodiesAtTarget);
  const avBindings = asArr<DedupRecord>(tr.ashtakavargaBindings);
  // Strict tradition isolation guard: never emit Western TNI04 geometric contacts in Vedic §4.2
  const contacts = asArr<DedupRecord>(tr.contacts).filter(
    (c) => c.tradition !== 'western_geometric' && c.code !== 'TNI04_major_western_aspect'
  );
  const contactsToRender = isMicro
    ? contacts.filter(
        (c) =>
          c.wholeSignDrishtiActive === true ||
          c.withinOrb === true ||
          c.phase === 'exact' ||
          (c.phase === 'applying' && typeof c.orbOffsetDeg === 'number' && c.orbOffsetDeg <= 12)
      )
    : contacts;
  const natalRefRec = asRec(ep.natalReference);
  const natalAscIdx = signIndexFromName(natalRefRec?.ascendantSign ?? natalRefRec?.lagnaSign);
  const savArr = asArr<number>(asRec(tr.natalAshtakavargaRef)?.sav12BySignIndex);

  body.push('', `### §4.2 Gochar Positions, Transit Dignity, Parashari Contacts & Forward Horizon (\`T03\`) [S/D]`);
  if (bodies.length > 0) {
    body.push('| Transiting Body | Lon° | Sign (Deg°) | H_WS | Dignity / Natural Maitri | Nakshatra (P) | Retro | Speed°/d | BAV / SAV @ Transit |');
    body.push('| :--- | ---: | :--- | ---: | :--- | :--- | :---: | ---: | :--- |');
    const avMap = new Map<string, DedupRecord>();
    for (const b of avBindings) avMap.set(String(b.planet), b);
    for (const b of bodies) {
      const pName = String(b.planet ?? b.name ?? '—');
      const lon = typeof b.longitudeDeg === 'number' ? b.longitudeDeg : typeof b.longitude === 'number' ? b.longitude : null;
      const nak = lon !== null ? getNakshatraAndSubs(lon) : null;
      const signIdx =
        typeof b.signIndex === 'number'
          ? b.signIndex
          : lon !== null
            ? Math.floor(normalizeDeg(lon) / 30) % 12
            : signIndexFromName(b.signName ?? b.sign);
      const signLabel =
        signIdx !== null ? SIGN_ABBR[signIdx] : signAbbr(b.signName ?? b.sign);
      const digLabel =
        signIdx !== null ? getNaturalSignRelationship(pName, signIdx).displayLabel : '—';
      const wsHouse =
        b.natalWholeSignHouse ??
        b.house ??
        (natalAscIdx !== null && signIdx !== null ? ((signIdx - natalAscIdx + 12) % 12) + 1 : '—');
      const avB = avMap.get(pName);
      const avStr =
        pName === 'Rahu' || pName === 'Ketu'
          ? 'null (node)'
          : avB
            ? `BAV=${avB.bav ?? '—'} / SAV=${avB.sav ?? (signIdx !== null && savArr[signIdx] != null ? savArr[signIdx] : '—')}`
            : '—';
      body.push(
        `| **Tr:${pName}**${formatPeriodBadge(pName)} | ${fmtNum(lon, 2)} | ${signLabel} ${fmtNum(b.degreeInSign ?? (lon !== null ? lon % 30 : null), 2)}° | H${wsHouse} | ${digLabel} | ${nak ? `${nak.nakshatra} (${nak.pada})` : '—'} | ${b.isRetrograde ? 'R' : 'D'} | ${fmtNum(b.speedDegPerDay ?? b.speed, 3)} | ${avStr} |`
      );
    }
  }
  if (contactsToRender.length > 0) {
    body.push(
      '',
      `**Parashari Transit→Natal Contacts (${contactsToRender.length}${isMicro ? ` active/whole-sign/applying of ${contacts.length}` : ''}):** _Whole-sign Graha Drishti (Mars 4/7/8, Jupiter 5/7/9, Saturn 3/7/10, others 7) is evaluated independently of degree-orb proximity; personal significance remains subject to full-chart adjudication._`
    );
    body.push('| Source (Transit) | Target (Natal) | Relationship (Doctrine) | Whole-Sign | Degree Orb (Proximity) | Phase | Passes / Span |');
    body.push('| :--- | :--- | :--- | :---: | :--- | :--- | :--- |');
    for (const c of contactsToRender) {
      const targetName = String(c.natalTarget ?? '—').replace(/^natal:/, '');
      const resolvedAspectLabel =
        typeof c.aspectLabel === 'string' && c.aspectLabel.trim()
          ? c.aspectLabel.trim()
          : null;
      const isWholeSignActiveNow = c.wholeSignDrishtiActive === true;
      let relLabel: string;
      if (c.aspectDoctrine === 'parashari_conjunction') {
        relLabel = isWholeSignActiveNow
          ? 'Conjunction (same sign)'
          : 'Future conjunction pass (0°, not same sign now)';
      } else if (c.aspectDoctrine === 'parashari_whole_sign_drishti' && !isWholeSignActiveNow) {
        relLabel = `Cross-sign orb approach (${c.targetDeg ?? '—'}° forward, not whole-sign)`;
      } else if (resolvedAspectLabel && !/^\[?T[A-Z]{1,2}\d+\]?$/i.test(resolvedAspectLabel.trim())) {
        relLabel = resolvedAspectLabel;
      } else if (isWholeSignActiveNow && typeof c.wholeSignHouseOffset === 'number') {
        relLabel =
          c.wholeSignHouseOffset === 7
            ? '7th-house aspect (Parashari)'
            : `${c.wholeSignHouseOffset}th-house special aspect (Parashari)`;
      } else {
        relLabel = `Transit contact (${c.targetDeg ?? '—'}° forward)`;
      }
      const wsFlag =
        c.aspectDoctrine === 'parashari_conjunction'
          ? isWholeSignActiveNow
            ? 'Same sign'
            : 'No (future)'
          : isWholeSignActiveNow
            ? `Yes (H+${c.wholeSignHouseOffset ?? '?'})`
            : 'No';
      const orbStr = `${c.withinOrb ? 'In orb' : 'Wide'} (Δ=${fmtNum(c.orbOffsetDeg, 2)}°/${c.orbLimitDeg ?? '—'}°)`;
      const passArr = asArr<DedupRecord>(c.passes);
      const pers = asRec(c.persistence);
      const futurePassStr = passArr
        .slice(0, isMicro ? 2 : 4)
        .map((p) => {
          const dt = shortDate(p.exact ?? p.start);
          const kind = p.contactKind === 'root_crossing' ? 'exact' : p.contactKind === 'non_crossing_closest_approach' ? 'closest' : 'sample';
          return `${dt}(${kind}${p.retro ? ',Rx' : ''})`;
        })
        .join(', ');
      const spanDays =
        pers && typeof pers.durationHoursInOrb === 'number' && pers.durationHoursInOrb > 0
          ? `${(pers.durationHoursInOrb / 24).toFixed(0)}d`
          : null;
      const passCell = [
        futurePassStr || '—',
        spanDays ? `inOrb=${spanDays}` : '',
      ]
        .filter(Boolean)
        .join(' · ');
      body.push(
        `| Tr:${escCell(c.trPlanet)}${formatPeriodBadge(c.trPlanet)} | Natal ${escCell(targetName)}${formatPeriodBadge(targetName)} | ${escCell(relLabel)} | ${wsFlag} | ${orbStr} | ${escCell(c.phase)} | ${escCell(passCell)} |`
      );
    }
  }

  // Forward Transit Milestones (strictly separated Stations vs Sign Ingresses)
  const fm = asRec(tr.forwardMilestones);
  if (fm) {
    const stations = asArr<DedupRecord>(fm.stations);
    const ingresses = asArr<DedupRecord>(fm.ingresses);
    const maxStations = isMicro ? 10 : 20;
    const maxIngresses = isMicro ? 12 : 28;
    const stationsToShow = isMicro
      ? stations.filter((s) => s.horizonBucket !== 'multi_year' || ['Jupiter', 'Saturn'].includes(String(s.planet))).slice(0, maxStations)
      : stations.slice(0, maxStations);
    const ingressesToShow = isMicro
      ? ingresses.filter((ig) => ['Jupiter', 'Saturn', 'Rahu', 'Ketu', 'Mars', 'Venus', 'Mercury'].includes(String(ig.planet))).slice(0, maxIngresses)
      : ingresses.slice(0, maxIngresses);

    body.push(
      '',
      `**Forward Transit Horizon (\`${fm.anchorDateIso ?? ep.targetDateIso}\` → \`${fm.horizonEndDateIso ?? '—'}\`, ${fm.sampleCount ?? 0} shared samples):** _${fm.precisionDisclosure ?? 'Deterministic local approximation; astronomical dates ≠ predictive certainty.'}_`
    );
    if (stationsToShow.length > 0) {
      body.push(
        '- **Upcoming Stations (`SRx` = turns retrograde, `SDir` = turns direct — NOT sign ingresses):** ' +
          stationsToShow
            .map(
              (s) =>
                `Tr:${s.planet} **${s.stationType}** ~${s.approxDateIso} (±${s.resolutionDays ?? '?'}d, ${s.sign} ${s.degreeInSign ?? '?'}°)`
            )
            .join(' | ')
      );
    } else {
      body.push('- **Upcoming Stations (`SRx`/`SDir`):** None detected in current sampled horizon.');
    }
    if (ingressesToShow.length > 0) {
      body.push(
        '- **Upcoming Sign Ingresses (sign boundary crossings ONLY — NOT retrograde/direct stations):** ' +
          ingressesToShow
            .map(
              (ig) =>
                `Tr:${ig.planet} ${ig.fromSign}→${ig.toSign} (${ig.direction}) ~${ig.approxDateIso} (±${ig.resolutionDays ?? '?'}d)`
            )
            .join(' | ')
      );
    }
  }

  // §4.3 T04 Activation Engine + YTAP/DTAP
  const acts = asArr<DedupRecord>(ac.activationRecords);
  const actsToRender = isMicro ? acts.filter((a) => a.status === 'qualified' || a.expr === 'true') : acts;
  const ytap = asArr<DedupRecord>(ac.ytap);
  const dtap = asArr<DedupRecord>(ac.dtap);
  const tfep = asArr<DedupRecord>(ac.tfep);

  body.push('', `### §4.3 \`T04\` Activation Engine, \`YTAP\`/\`DTAP\` & \`TFEP\` (${actsToRender.length}/${acts.length} Records) [S/D]`);
  const dg = asRec(ac.dependencyGraphSummary);
  if (dg) {
    body.push(
      `- **Activation Dependency Graph:** nodes=${dg.nodeCount}, edges=${dg.edgeCount}, cyclicNonAmpEnforced=\`${dg.cyclicNonAmpEnforced}\`, SCCs=${JSON.stringify(dg.sccComponents ?? [])}`
    );
  }
  if (ytap.length > 0) {
    body.push(
      `- **YTAP (${ytap.length}):** ${ytap.map((y) => `${y.yogaName ?? tDict.ref(y.name, 'TS') ?? y.configurationEntityId ?? y.configurationId ?? '—'}=${y.activationStatus ?? y.status ?? '—'}`).join(' | ')}`
    );
  }
  if (dtap.length > 0) {
    body.push(
      `- **DTAP (${dtap.length}):** ${dtap.map((d) => `${d.doshaName ?? tDict.ref(d.name, 'TS') ?? d.configurationEntityId ?? d.configurationId ?? '—'}=${d.activationStatus ?? d.status ?? '—'}`).join(' | ')}`
    );
  }
  if (actsToRender.length > 0 && !isMicro) {
    body.push('| Subject | Type | Status | Expr | Blocked (Naive/Period) | Prereqs (AP01..07) |');
    body.push('| :--- | :--- | :--- | :--- | :---: | :--- |');
    for (const a of actsToRender) {
      const pr = asRec(a.prereqs) ?? {};
      const prStr = Object.entries(pr).map(([k, v]) => `${k}:${v}`).join(',');
      body.push(
        `| ${escCell(a.subj)} | ${escCell(a.type)} | ${escCell(a.status)} | ${escCell(a.expr)} | ${a.blockedNaive ? 'Y' : 'N'}/${a.blockedPeriodOnly ? 'Y' : 'N'} | ${escCell(prStr)} |`
      );
    }
  }
  if (tfep.length > 0) {
    const tfepFiltered = targetDomain
      ? tfep.filter((p) => String(p.target ?? '').includes(targetDomain))
      : tfep;
    if (tfepFiltered.length > 0) {
      const namedTfeps = tfepFiltered.filter((p) => typeof p.target === 'string' && p.target.trim().length > 0);
      if (namedTfeps.length > 0) {
        body.push(
          `- **TFEP (${namedTfeps.length}/${tfepFiltered.length}):** ${namedTfeps.map((p) => `${p.target}[${p.ori ?? '—'}/${p.status}](${tDict.ref(p.note, 'TS')})`).join(' | ')}`
        );
      } else {
        const statusCounts: Record<string, number> = {};
        for (const p of tfepFiltered) {
          const st = String(p.status ?? 'unknown');
          statusCounts[st] = (statusCounts[st] ?? 0) + 1;
        }
        body.push(
          `- **TFEP Status Summary (${tfepFiltered.length} pathways):** ${Object.entries(statusCounts).map(([k, v]) => `${k}=${v}`).join(', ')}`
        );
      }
    }
  }
  if (!isMicro && !targetDomain) {
    const esList = asArr<DedupRecord>(ac.emergentStructuresES);
    if (esList.length > 0) {
      body.push(
        `- **Emergent Structures ES (${esList.length}):** ${esList.map((e) => `${e.label}(${e.orientation}, cf=${e.counterfactualVerified}, [${asArr(e.participatingEntityRefs).join(',')}])`).join(' | ')}`
      );
    }
    const trList = asArr<DedupRecord>(ac.residualRecordsTR);
    if (trList.length > 0) {
      body.push(
        `- **Temporal Residual Records TR (${trList.length}):** ${trList.map((r) => `${r.code}(${r.targetRef}): cons=[${tDict.refList(r.remainingConstraintRefs, 'TL')}], ${tDict.ref(r.summary, 'TS')}`).join(' | ')}`
      );
    }
  }

  // §4.4 T05 Dynamic Domains
  const domsObj = asRec(dd.domainsAll9) ?? {};
  const domList: HybridMdDomainId[] = targetDomain ? [targetDomain] : [...HYBRID_MD_K08_DOMAINS];
  body.push('', `### §4.4 \`T05\` Dynamic Domains — Dual-Channel \`T_S\` vs \`T_C\` (${domList.length} Domain${domList.length > 1 ? 's' : ''}) [S/D]`);
  body.push('| Domain | Natal Base | Dynamic Qual | DD Codes | Support Channel (`T_S`) | Constraint Channel (`T_C`) |');
  body.push('| :--- | :--- | :--- | :--- | :--- | :--- |');
  for (const dom of domList) {
    const d = asRec(domsObj[dom]);
    if (!d) continue;
    const ts = asRec(d.supportChannelTS);
    const tc = asRec(d.constraintChannelTC);
    const tsStr = ts ? `${ts.level ?? ts.status ?? ts.summary ?? formatKvInline(ts, 4)}` : '—';
    const tcStr = tc ? `${tc.level ?? tc.status ?? tc.summary ?? formatKvInline(tc, 4)}` : '—';
    body.push(
      `| **${dom}** | ${escCell(d.natalBaseline)} | ${escCell(d.dynamicQualification)} | ${escCell(asArr(d.ddCodes).join(', '))} | ${escCell(tDict.ref(tsStr, 'TS'))} | ${escCell(tDict.ref(tcStr, 'TS'))} |`
    );
  }
  if (!isMicro) {
    const cdi = asArr<DedupRecord>(dd.crossDomainInteractions).filter((x) =>
      targetDomain ? x.domainA === targetDomain || x.domainB === targetDomain : true
    );
    if (cdi.length > 0) {
      body.push(
        '',
        `**T05 Cross-Domain Interactions (${cdi.length}, doubleCountingPrevented=true):** ${cdi.map((x) => `${x.domainA}<->${x.domainB}(J=${fmtNum(x.sharedEvidenceJaccard, 2)}, ${x.couplingType})`).join(' | ')}`
      );
    }
  }
  if (!isMicro && targetDomain) {
    const td = asRec(domsObj[targetDomain]);
    const sfs = asArr<DedupRecord>(td?.subfunctions);
    if (sfs.length > 0) {
      body.push('', `**${targetDomain} Dynamic Subfunctions:**`);
      for (const sf of sfs) {
        body.push(
          `- \`${sf.id}\` (${sf.label}): status=\`${sf.dynStatus}\` | codes=[${asArr(sf.dfCodes).join(',')}] | supp=${asArr(sf.suppPathwayIds).length} | cons=${asArr(sf.consPathwayIds).length}`
        );
      }
    }
  }

  // §4.5 T06-T08 Multi-Clock Convergence & Adjudication
  body.push('', '### §4.5 `T06–T08` Multi-Clock Convergence & Temporal Adjudication [S/D]');
  const summaryRows = asArr<DedupRecord>(mc.crossDomainSummaryTable).filter((r) =>
    targetDomain ? r.domain === targetDomain : true
  );
  if (summaryRows.length > 0) {
    body.push('| Domain | MCCD Verdict | EPR Ladder | APR Mode | Win / Blk | T08 Class | Verdict | Resolution Cap | W_core |');
    body.push('| :--- | :--- | :--- | :--- | :---: | :--- | :--- | :--- | :--- |');
    for (const r of summaryRows) {
      const wc = asRec(r.wCore);
      const wcStr = wc ? `${shortDate(wc.startUtcIso)}..${shortDate(wc.endUtcExclusiveIso)}` : '—';
      body.push(
        `| **${r.domain}** | ${escCell(r.mccdVerdict)} | ${escCell(r.eprLadder)} | ${escCell(r.aprMode)} | ${r.candidateWindows ?? 0}/${r.blockedPathways ?? 0} | ${escCell(r.t08Class)} | **${escCell(r.t08Verdict)}** | ${escCell(r.precisionCeiling)} | ${wcStr} |`
      );
    }
  }

  if (!isMicro) {
    // Emit T06 method catalog once
    const mCat = mc.t06MethodCatalogOnce ?? {};
    body.push(
      '',
      `**T06 Method Catalog (${Object.keys(mCat).length}):** ${Object.entries(mCat)
        .map(([id, v]) => {
          const r = asRec(v);
          return `${id}(${r?.clockId ?? '?'}, ${r?.maturityLevel ?? '?'})`;
        })
        .join(' | ')}`
    );

    // Emit shared T06/T08 baseline once when domains share identical evaluatedWindows / ablation / sensitivity
    const byDomain = mc.byDomain ?? {};
    const firstDomObj = asRec(byDomain[domList[0]]);
    const refT06 = asRec(firstDomObj?.t06Convergence);
    const refT08 = asRec(firstDomObj?.t08Adjudication);
    const refWindowsSig = JSON.stringify(refT06?.evaluatedWindows ?? []);
    const refAblSig = JSON.stringify(refT08?.baselineAndAblation ?? {});
    const refSensSig = JSON.stringify(refT08?.sensitivityFamilies ?? []);

    const evalWins = asArr<DedupRecord>(refT06?.evaluatedWindows);
    if (evalWins.length > 0) {
      body.push('', `**Shared T06 Evaluated Clock Windows (${evalWins.length}):**`);
      body.push('| Method | Polarity | Excl | Start | End Excl | Rationale |');
      body.push('| :--- | :--- | :---: | :--- | :--- | :--- |');
      for (const w of evalWins) {
        body.push(
          `| ${escCell(w.methodId)} | ${escCell(w.polarity)} | ${w.mandatoryExcl ? 'Y' : 'N'} | ${shortDate(w.start)} | ${shortDate(w.endExcl)} | ${escCell(tDict.ref(w.rationale, 'TS'))} |`
        );
      }
    }

    const refSens = asArr<DedupRecord>(refT08?.sensitivityFamilies);
    if (refSens.length > 0) {
      body.push(
        '',
        `**Shared T08 Sensitivity Families (8):** ${refSens.map((sf) => `${sf.id}=${sf.status}(shift:${sf.shiftsCeiling},gates:${sf.preservesGates}; ${tDict.ref(sf.rationale, 'TS')})`).join(' | ')}`
      );
    }

    const refBa = asRec(refT08?.baselineAndAblation);
    if (refBa) {
      const abl = asArr<DedupRecord>(refBa.ablationSuiteAtoF);
      body.push(
        `**Shared T08 Ablation (A–F):** lomoSurvived=\`${refBa.lomoSurvived}\`, locoSurvived=\`${refBa.locoSurvived}\`, sharpnessST=\`${refBa.chronologicalSharpnessST}\` | ${abl.map((a) => `${a.ablationId}(win=${a.survivingWindowCount}, ceil=${a.precisionCeiling}, overclaim=${a.wouldOverclaimWithoutGate})`).join(' | ')}`
      );
    }
    const refUnc = asRec(refT08?.uncertainty8D) ?? {};
    const refUncSig = JSON.stringify(refUnc);
    if (Object.keys(refUnc).length > 0) {
      body.push(
        `**Shared T08 Uncertainty 8D:** ${Object.entries(refUnc).map(([k, v]) => `${k.replace('Uncertainty', '')}=${v}`).join(', ')}`
      );
    }

    for (const dom of domList) {
      const dObj = asRec(byDomain[dom]);
      if (!dObj) continue;
      const t06 = asRec(dObj.t06Convergence);
      const t07 = asRec(dObj.t07WindowsAndPursuit);
      const t08 = asRec(dObj.t08Adjudication);
      const mccd = asRec(t06?.mccd);
      const k10s = asRec(t08?.k10Summary);
      const cWins = asArr<DedupRecord>(t07?.candidateWindows);
      const bPaths = asArr<DedupRecord>(t07?.blockedPathways);

      body.push('', `#### Temporal Domain \`${dom}\` (\`T06–T08\`)`);
      body.push(
        `- **MCCD:** indep=${mccd?.independentConfirmationAchieved}, clocks=${mccd?.uniqueSupportingClockCount}, lineages=${mccd?.uniqueSupportingLineageCount} | LOMO=${tDict.ref(mccd?.lomoSummary, 'TS')} | LOCO=${tDict.ref(mccd?.locoSummary, 'TS')}`
      );
      if (cWins.length > 0) {
        body.push(
          `- **Candidate Windows (${cWins.length}):** ${cWins.map((w) => `${w.id}(${w.scale}/${w.pathway}: ${shortDate(w.start)}..${shortDate(w.endExcl)}, ${fmtNum(w.days, 1)}d, ${w.status}, ${w.ladder})`).join(' | ')}`
        );
      }
      if (bPaths.length > 0) {
        body.push(`- **Blocked Pathways (${bPaths.length}):** ${bPaths.map((bp) => `${bp.pathway}:${bp.reason}`).join(' | ')}`);
      }
      if (JSON.stringify(t06?.evaluatedWindows ?? []) !== refWindowsSig) {
        body.push(`- **Domain-Specific Evaluated Windows:** ${asArr<DedupRecord>(t06?.evaluatedWindows).map((w) => `${w.methodId}:${w.polarity}`).join(', ')}`);
      }
      if (JSON.stringify(t08?.sensitivityFamilies ?? []) !== refSensSig) {
        body.push(`- **Domain-Specific Sensitivity:** ${asArr<DedupRecord>(t08?.sensitivityFamilies).map((sf) => `${sf.id}=${sf.status}`).join(', ')}`);
      }
      if (JSON.stringify(t08?.baselineAndAblation ?? {}) !== refAblSig) {
        const ba = asRec(t08?.baselineAndAblation);
        body.push(`- **Domain-Specific Ablation:** lomo=${ba?.lomoSurvived}, loco=${ba?.locoSurvived}`);
      }
      if (JSON.stringify(t08?.uncertainty8D ?? {}) !== refUncSig) {
        const du = asRec(t08?.uncertainty8D) ?? {};
        body.push(`- **Domain-Specific T08 Uncertainty 8D:** ${Object.entries(du).map(([k, v]) => `${k.replace('Uncertainty', '')}=${v}`).join(', ')}`);
      }
      body.push(`- **Notices:** ${tDict.refList(t08?.epistemicNoticeRefs, 'TL')}`);
      if (k10s) {
        const gaps = asArr<DedupRecord>(k10s.gaps);
        body.push(
          `- **K10 Temporal Verdict:** ${k10s.init} -> **${k10s.fin}** (changed=${k10s.changed}, tier=${k10s.sufficiencyTier}) — ${tDict.ref(k10s.summary, 'TS')}${gaps.length ? ` | Gaps: ${gaps.map((g) => `${g.kind}(${g.prio}):${tDict.ref(g.rationale, 'TS')}`).join('; ')}` : ''}`
        );
      }
    }
  }

  const tHeaderLine = [
    '## §4 Temporal Intelligence Module (`T01–T08`, `K09`)',
    '',
    '### §4.0 Temporal Epistemic Locks, Ephemeris Provenance & Temporal Dictionary',
    `- **Target Date:** \`${ep.targetDateIso}\` (\`${ep.targetUtcIso}\`) | **Provenance:** \`${prov.ephemerisProvenance ?? '—'}\` / \`${prov.precisionClass ?? '—'}\` (${prov.providerSource ?? '—'}) | **Input Limited:** \`${prov.inputLimited}\` (${tDict.refList(prov.inputLimitedReasons, 'TL')})`,
    `- **Temporal Epistemic Locks:** \`canonicalUniversalActivationScore: null\`, \`canonicalUniversalDomainScore: null\`, \`canonicalConvergenceScore: null\`, \`canonicalEventProbability: null\`, \`empiricalStatus: "not_validated"\`, \`natalNonCreationEnforced: true\`.`,
  ].join('\n');

  const rawBody = body.join('\n');
  const fin = tDict.finalize([tHeaderLine, rawBody]);
  const dictLines: string[] = [];
  const tlEntries = fin.entriesByPrefix.TL ?? [];
  const tcEntries = fin.entriesByPrefix.TC ?? [];
  for (const e of tlEntries) dictLines.push(`- **${e.code}** *(Temporal Notice)*: ${e.text}`);
  for (const e of tcEntries) dictLines.push(`- **${e.code}** *(Temporal Prose)*: ${e.text}`);
  dictLines.push('');

  return {
    markdown: `${fin.resolvedSections[0]}\n${dictLines.join('\n')}\n${fin.resolvedSections[1]}\n`,
    counts: fin.counts,
  };
}

/**
 * Pure deterministic renderer transforming Canonical Dedup Form A JSON (`NatalDedup` + optional `TemporalDedup`)
 * into a lossless/scoped Hybrid Markdown Consultation Sheet (`full | micro | domain`).
 */
export function renderHybridMarkdown(
  natal: NatalDedupDocument,
  temporal: TemporalDedupDocument | null | undefined,
  options: MarkdownRenderOptions
): MarkdownRenderResult {
  if (!natal || !natal.epistemicAndConventions || !natal.chartFoundation) {
    throw new Error('renderHybridMarkdown: invalid NatalDedupDocument');
  }

  const mode: MarkdownRenderMode = options.mode;
  if (mode !== 'full' && mode !== 'micro' && mode !== 'domain') {
    throw new Error(`renderHybridMarkdown: unsupported mode "${String(mode)}"`);
  }

  let validatedDomain: HybridMdDomainId | null = null;
  if (mode === 'domain') {
    if (!options.domain || !(HYBRID_MD_K08_DOMAINS as readonly string[]).includes(options.domain)) {
      throw new Error(
        `renderHybridMarkdown: mode "domain" requires valid domain in [${HYBRID_MD_K08_DOMAINS.join(', ')}]`
      );
    }
    validatedDomain = options.domain;
  }

  const natalDict = new InternedDictionary(
    { L: 'L', N: 'R', R: 'R', S: 'C', C: 'C' },
    [
      { sourcePrefix: 'L', entries: natal.sharedCatalogs?.limitationsAndCaveats },
      { sourcePrefix: 'N', entries: natal.sharedCatalogs?.notesAndConstraints },
      { sourcePrefix: 'S', entries: natal.sharedCatalogs?.repeatedProse },
    ]
  );

  const sec0 = renderSection0(natal, temporal ?? null, options);
  const sec1 = renderSection1Bedrock(natal, natalDict, options);
  const { section2Body, section3Body } = renderSection2And3Body(natal, natalDict, options);

  const fin = natalDict.finalize([sec0, sec1, section2Body, section3Body]);
  const dictLines: string[] = [
    '### §2.0 Shared Interned Reference Dictionary (Defined Once — Referenced by ID Below)',
  ];
  const limEntries = fin.entriesByPrefix.L ?? [];
  const ruleEntries = fin.entriesByPrefix.R ?? [];
  const conEntries = fin.entriesByPrefix.C ?? [];
  if (limEntries.length === 0 && ruleEntries.length === 0 && conEntries.length === 0) {
    dictLines.push('- No shared dictionary entries referenced in this slice.');
  } else {
    for (const e of limEntries) dictLines.push(`- **${e.code}** *(Limitation/Caveat)*: ${e.text}`);
    for (const e of ruleEntries) dictLines.push(`- **${e.code}** *(Rule/Constraint)*: ${e.text}`);
    for (const e of conEntries) dictLines.push(`- **${e.code}** *(Note/Prose)*: ${e.text}`);
  }
  const finalizedSec2 = fin.resolvedSections[2].replace('@@NATAL_DICT_PLACEHOLDER@@', dictLines.join('\n'));
  const natalMarkdown = `${fin.resolvedSections[0]}\n${fin.resolvedSections[1]}\n${finalizedSec2}\n${fin.resolvedSections[3]}`;
  const natalBytes = byteLength(natalMarkdown);

  let temporalMarkdown = '';
  let temporalCounts: Record<string, number> = {};
  if (temporal) {
    const tRes = renderSection4Temporal(temporal, options);
    temporalMarkdown = `\n${tRes.markdown}`;
    temporalCounts = tRes.counts;
  }
  const temporalBytes = byteLength(temporalMarkdown);

  const markdown = `${natalMarkdown}${temporalMarkdown}`.trimEnd() + '\n';
  const totalBytes = byteLength(markdown);
  const lines = markdown.split('\n').length;
  const words = markdown.trim().split(/\s+/).filter(Boolean).length;
  const natalCounts = fin.counts;

  return {
    markdown,
    mode,
    domain: validatedDomain,
    includesTemporal: Boolean(temporal),
    stats: {
      bytes: totalBytes,
      lines,
      words,
      estimatedTokensDiv4: Math.ceil(totalBytes / 4),
      estimatedTokensWords: Math.ceil(words * 1.35),
      natalBytes,
      temporalBytes,
      internedRefs: {
        limitations: natalCounts.L ?? 0,
        rulesAndNotes: natalCounts.R ?? 0,
        conceptsAndProse: natalCounts.C ?? 0,
        temporalNotes: temporalCounts.TL ?? 0,
        temporalProse: temporalCounts.TC ?? 0,
      },
    },
  };
}

/**
 * Pure deterministic standalone Temporal-only Hybrid Markdown renderer reusing
 * `renderSection4Temporal` (persisted on `profile_temporal_snapshots.temporal_md_full_gz`
 * without duplicating the Natal markdown sheet).
 */
export function renderTemporalHybridMarkdown(
  temporal: TemporalDedupDocument,
  options: MarkdownRenderOptions
): MarkdownRenderResult {
  if (!temporal || !temporal.epistemicAndNatalReference || !temporal.chronologyAndPeriodsT01T02K09) {
    throw new Error('renderTemporalHybridMarkdown: invalid TemporalDedupDocument');
  }

  const mode: MarkdownRenderMode = options.mode;
  if (mode !== 'full' && mode !== 'micro' && mode !== 'domain') {
    throw new Error(`renderTemporalHybridMarkdown: unsupported mode "${String(mode)}"`);
  }

  let validatedDomain: HybridMdDomainId | null = null;
  if (mode === 'domain') {
    if (!options.domain || !(HYBRID_MD_K08_DOMAINS as readonly string[]).includes(options.domain)) {
      throw new Error(
        `renderTemporalHybridMarkdown: mode "domain" requires valid domain in [${HYBRID_MD_K08_DOMAINS.join(', ')}]`
      );
    }
    validatedDomain = options.domain;
  }

  const ep = temporal.epistemicAndNatalReference;
  const nRef = ep.natalReference;
  const label = options.profileLabel || String(nRef.profileId || 'profile');
  const preamble = [
    `# CosmicCouncil Temporal Intelligence Sheet (\`${mode}\`${validatedDomain ? ` · ${validatedDomain}` : ''}) — ${label}`,
    '',
    `- **Profile:** \`${nRef.profileId}\` | **Natal Hash:** \`${nRef.natalCacheIdentityHash}\` | **Temporal Hash:** \`${ep.temporalCacheIdentityHash}\` | **Target Date:** \`${ep.targetDateIso}\` | **Bridge:** \`${nRef.bridgeStatus}\``,
    `- **Reliability Tags:** \`[S]\` Established · \`[D]\` Provisional/Disputed · \`[U]\` Missing/Unavailable — resolve static Natal IDs against paired Natal sheet.`,
    '',
  ].join('\n');

  const tRes = renderSection4Temporal(temporal, options);
  const markdown = `${preamble}${tRes.markdown}`.trimEnd() + '\n';
  const totalBytes = byteLength(markdown);
  const lines = markdown.split('\n').length;
  const words = markdown.trim().split(/\s+/).filter(Boolean).length;

  return {
    markdown,
    mode,
    domain: validatedDomain,
    includesTemporal: true,
    stats: {
      bytes: totalBytes,
      lines,
      words,
      estimatedTokensDiv4: Math.ceil(totalBytes / 4),
      estimatedTokensWords: Math.ceil(words * 1.35),
      natalBytes: 0,
      temporalBytes: totalBytes,
      internedRefs: {
        limitations: 0,
        rulesAndNotes: 0,
        conceptsAndProse: 0,
        temporalNotes: tRes.counts.TL ?? 0,
        temporalProse: tRes.counts.TC ?? 0,
      },
    },
  };
}

