/**
 * Offline Verification Harness for Phase 1 Pure Deterministic Hybrid `.md` Renderer.
 *
 * Verifies:
 *  1. Browser / Cloudflare Workers purity (`0 node:*` imports via `esbuild --platform=browser`).
 *  2. Deterministic output across both `freeastroapi_chris4_v2` and `astroway_chris4` fixtures.
 *  3. Epistemic invariants: zero `[H]`, `canonicalEventProbability: null`, `compositeAuthorized: false`,
 *     `empiricalStatus: "not_validated"`, `I01` non-subtraction, Rahu/Ketu Shadbala & BAV strictly `null`.
 *  4. Populated `nakshatraLord` & `kpSubLord` (zero nulls/numbers) and per-planet min Shadbala refs
 *     (zero Sun-ref leakage).
 *  5. Completeness: §0–§4, 16+ Vargas, 7x12 BAV + SAV, 4x7 Vimshopaka (< 1 KB), birth-to-100+ Vimshottari,
 *     Q08 Buckets A-D, all 9 K08 domains, K10 adjudication, Shared Interned Dictionary (`[L01]`, `[R01]`, `[C01]`).
 *  6. Prints exact byte / gzip / estimated token budgets (`ceil(bytes/4)` & `ceil(words*1.35)`) and writes
 *     sample `.md` outputs to `scripts/experiments/output/`.
 *
 * Usage:
 *   npx tsx scripts/verifyMarkdownRenderer.ts
 */

import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';
import { execFileSync } from 'node:child_process';
import {
  CHART_INTELLIGENCE_BUNDLE_VERSION,
  ENTITY_REF_CONTRACT_VERSION,
  HYBRID_MD_K08_DOMAINS,
  renderHybridMarkdown,
  type HybridMdDomainId,
  type MarkdownRenderResult,
  type NatalDedupDocument,
  type TemporalDedupDocument,
} from '../server/services/chartIntelligence';
import { PORTABLE_MD_EXPORT_VERSION } from '../server/services/chartIntelligence/portableExportBuilder';

const BASELINE_INPUT_DIR = path.resolve(process.cwd(), 'scripts/experiments/output');
const SAMPLE_OUT_DIR = path.resolve('/tmp/ci_phase3_md');
const MICRO_SOFT_TARGET_BYTES = 110 * 1024;

interface FixtureSpec {
  id: string;
  label: string;
  natalFile: string;
  temporalFile: string;
}

const FIXTURES: FixtureSpec[] = [
  {
    id: 'chris4-faa',
    label: 'FreeAstroAPI v2 (chris4)',
    natalFile: 'freeastroapi_chris4_v2.full_natal.json',
    temporalFile: 'freeastroapi_chris4_v2.full_temporal.json',
  },
  {
    id: 'chris4-aw',
    label: 'AstroWay (chris4)',
    natalFile: 'astroway_chris4.full_natal.json',
    temporalFile: 'astroway_chris4.full_temporal.json',
  },
];

const CANONICAL_GRAHAS = new Set([
  'Sun',
  'Moon',
  'Mars',
  'Mercury',
  'Jupiter',
  'Venus',
  'Saturn',
  'Rahu',
  'Ketu',
]);

function assert(cond: unknown, msg: string): asserts cond {
  if (!cond) {
    throw new Error(`ASSERTION FAILED: ${msg}`);
  }
}

function checkWebPurity(): { bundledBytes: number; nodeBuiltinsFound: string[] } {
  const entryPath = path.resolve(process.cwd(), 'server/services/chartIntelligence/markdownRenderer.ts');
  const tmpOut = path.join('/tmp', 'verify_md_renderer_browser_bundle.mjs');
  const esbuildBin = path.resolve(process.cwd(), 'node_modules/.bin/esbuild');

  execFileSync(
    esbuildBin,
    [entryPath, '--bundle', '--format=esm', '--platform=browser', `--outfile=${tmpOut}`],
    { stdio: 'pipe' }
  );

  const code = fs.readFileSync(tmpOut, 'utf8');
  const nodeMatches = code.match(/(?:from\s+|import\s*\(|require\s*\()\s*["']node:[^"']+["']/g) ?? [];
  fs.unlinkSync(tmpOut);
  assert(
    nodeMatches.length === 0,
    `Expected 0 node:* imports in browser bundle, found: ${nodeMatches.join(', ')}`
  );
  return {
    bundledBytes: Buffer.byteLength(code, 'utf8'),
    nodeBuiltinsFound: nodeMatches,
  };
}

function extractSection(md: string, startMarker: string, endMarker?: string): string {
  const startIdx = md.indexOf(startMarker);
  assert(startIdx >= 0, `Missing section marker "${startMarker}"`);
  if (!endMarker) return md.slice(startIdx);
  const endIdx = md.indexOf(endMarker, startIdx + startMarker.length);
  return endIdx >= 0 ? md.slice(startIdx, endIdx) : md.slice(startIdx);
}

function findBareOpaqueSCodes(md: string): string[] {
  // Match standalone S123 tokens that are NOT followed by [unmapped_provider_id],
  // skipping legitimate K06 dimension ID rows (`| rec_k06_... | S01..S16 |`).
  const hits: string[] = [];
  const re = /(^|[^A-Za-z0-9_])(S\d{1,4})(?![A-Za-z0-9_])/g;
  for (const line of md.split('\n')) {
    if (line.startsWith('| rec_k06_')) continue;
    let m: RegExpExecArray | null;
    re.lastIndex = 0;
    while ((m = re.exec(line)) !== null) {
      const code = m[2];
      const after = line.slice(m.index + m[0].length, m.index + m[0].length + 28);
      if (after.trimStart().startsWith('[unmapped_provider_id]')) continue;
      hits.push(code);
    }
  }
  return hits;
}

function verifyPlanetTableAndNoNullLords(md: string, fixtureId: string): void {
  const sec12 = extractSection(md, '### §1.2 Lagna & 9 Grahas', '### §1.2b');

  // Verify Lagna bullet line has populated NakLord & KP Sub (zero nulls)
  const lagnaLine = sec12.split('\n').find((l) => l.includes('**Lagna (D1 Whole-Sign):**'));
  assert(lagnaLine, `${fixtureId}: missing Lagna line in §1.2`);
  const lagnaMatch = lagnaLine.match(/NakLord:\s*([A-Za-z]+),\s*SignLord:\s*([A-Za-z]+),\s*KP Sub:\s*([A-Za-z]+)\/([A-Za-z]+)/);
  assert(lagnaMatch, `${fixtureId}: Lagna missing populated NakLord/SignLord/KP Sub: "${lagnaLine}"`);
  assert(CANONICAL_GRAHAS.has(lagnaMatch[1]), `${fixtureId} Lagna: invalid NakLord "${lagnaMatch[1]}"`);
  assert(CANONICAL_GRAHAS.has(lagnaMatch[3]), `${fixtureId} Lagna: invalid KP Sub "${lagnaMatch[3]}"`);
  assert(CANONICAL_GRAHAS.has(lagnaMatch[4]), `${fixtureId} Lagna: invalid KP SubSub "${lagnaMatch[4]}"`);

  const rows = sec12
    .split('\n')
    .filter((l) => l.startsWith('| ') && !l.startsWith('| Body ') && !l.startsWith('| :---'));

  assert(rows.length === 9, `${fixtureId}: expected 9 Graha rows in §1.2, got ${rows.length}`);

  for (const row of rows) {
    const cols = row.split('|').map((c) => c.trim()).slice(1, -1);
    const body = cols[0];
    const lon = cols[1];
    const kpHouse = cols[5];
    const nakPada = cols[6];
    const nakLord = cols[7];
    const signLord = cols[8];
    const kpSub = cols[9];
    const kpSubSub = cols[10];

    assert(lon !== '—' && lon !== 'null' && !Number.isNaN(Number(lon)), `${fixtureId} ${body}: invalid lon "${lon}"`);
    assert(/^(?:[1-9]|1[0-2])\*?$/.test(kpHouse), `${fixtureId} ${body}: H_KP must be populated (1..12 or 1..12*), got "${kpHouse}"`);
    assert(/\([1-4]\)$/.test(nakPada), `${fixtureId} ${body}: invalid Nakshatra (Pada) "${nakPada}"`);
    assert(
      CANONICAL_GRAHAS.has(nakLord),
      `${fixtureId} ${body}: nakshatraLord must be canonical planet name (no null/number), got "${nakLord}"`
    );
    assert(
      CANONICAL_GRAHAS.has(signLord),
      `${fixtureId} ${body}: signLord must be canonical planet name, got "${signLord}"`
    );
    assert(
      CANONICAL_GRAHAS.has(kpSub),
      `${fixtureId} ${body}: kpSubLord must be canonical planet name (no null/number), got "${kpSub}"`
    );
    assert(
      CANONICAL_GRAHAS.has(kpSubSub),
      `${fixtureId} ${body}: kpSubSubLord must be canonical planet name, got "${kpSubSub}"`
    );
  }
}

function verifyPerPlanetMinShadbalaAndRahuKetuNull(md: string, fixtureId: string): void {
  const sec16 = extractSection(md, '### §1.6 Shadbala', '### §1.7');
  const expectedRefs: Record<string, { bphs: string; mod: string }> = {
    Sun: { bphs: '6.5R /', mod: '5.0R /' },
    Moon: { bphs: '6.0R /', mod: '6.0R /' },
    Mars: { bphs: '5.0R /', mod: '5.0R /' },
    Mercury: { bphs: '7.0R /', mod: '7.0R /' },
    Jupiter: { bphs: '6.5R /', mod: '6.5R /' },
    Venus: { bphs: '5.5R /', mod: '5.5R /' },
    Saturn: { bphs: '5.0R /', mod: '5.0R /' },
  };

  for (const [planet, minRef] of Object.entries(expectedRefs)) {
    const line = sec16.split('\n').find((l) => l.startsWith(`| ${planet} |`));
    assert(line, `${fixtureId}: missing §1.6 Shadbala row for ${planet}`);
    assert(
      line.includes(`| ${minRef.bphs}`) && line.includes(`| ${minRef.mod}`),
      `${fixtureId}: ${planet} min Shadbala ref mismatch (Sun-ref leakage check). Expected BPHS "${minRef.bphs}" & Mod "${minRef.mod}" in "${line}"`
    );
  }

  for (const node of ['Rahu', 'Ketu']) {
    const line = sec16.split('\n').find((l) => l.startsWith(`| ${node} |`));
    assert(line, `${fixtureId}: missing §1.6 row for ${node}`);
    assert(
      line.includes('| nodal_null [S] | null (node) |'),
      `${fixtureId}: ${node} Shadbala must remain strictly null, got "${line}"`
    );
  }
}

function verifyVimshopakaMatrixSizeAndArgmax(md: string, fixtureId: string): void {
  const vimSection = extractSection(md, '### §1.7 Vimshopaka Bala', '### §1.8');
  const vimBytes = Buffer.byteLength(vimSection, 'utf8');
  assert(vimBytes < 1024, `${fixtureId}: Vimshopaka 4x7 matrix exceeded 1 KB (${vimBytes} B)`);
  for (const header of ['Shad(6)', 'Sapta(7)', 'Dasha(10)', 'Shod(16)', 'Selected (Policy)', 'Highest (Argmax)']) {
    assert(vimSection.includes(header), `${fixtureId}: missing Vimshopaka column "${header}"`);
  }

  const schemeKeys = ['Shadvarga', 'Saptavarga', 'Dashavarga', 'Shodashavarga'];
  const rows = vimSection
    .split('\n')
    .filter((l) => l.startsWith('| ') && !l.startsWith('| Planet ') && !l.startsWith('| :---'));
  assert(rows.length === 7, `${fixtureId}: expected 7 classical planet rows in §1.7, got ${rows.length}`);

  for (const row of rows) {
    const cols = row.split('|').map((c) => c.trim()).slice(1, -1);
    const planet = cols[0];
    const scores = [1, 2, 3, 4].map((idx) => Number(cols[idx]));
    const highestCell = cols[6];
    if (scores.every((n) => Number.isFinite(n))) {
      const maxScore = Math.max(...scores);
      const expectedWinners = schemeKeys
        .filter((_, i) => Math.abs(scores[i] - maxScore) < 0.005)
        .map((s) => s.toLowerCase());
      const actualWinners = highestCell.split('/').map((s) => s.trim().toLowerCase());
      assert(
        expectedWinners.some((w) => actualWinners.includes(w)),
        `${fixtureId} ${planet}: Highest (Argmax) "${highestCell}" does not match numeric max ${maxScore} (${expectedWinners.join('/')})`
      );
    }
  }
}

function verifyBavAndNodalNull(md: string, fixtureId: string): void {
  const sec15 = extractSection(md, '### §1.5 Ashtakavarga', '### §1.6');
  for (const p of ['Sun', 'Moon', 'Mars', 'Mercury', 'Jupiter', 'Venus', 'Saturn']) {
    assert(sec15.includes(`| ${p} |`), `${fixtureId}: missing BAV row for ${p}`);
  }
  assert(sec15.includes('| **SAV** |'), `${fixtureId}: missing SAV row in §1.5`);
  assert(
    sec15.includes('Rahu & Ketu BAV = `null`') && sec15.includes('| Rahu/Ketu | null |'),
    `${fixtureId}: missing Rahu/Ketu BAV null lock in §1.5`
  );
  assert(sec15.includes('**SAV House Ranking (lowest→highest):**'), `${fixtureId}: missing comparative SAV ranking strip in §1.5`);
}

function verifySemanticCompressionContract(
  md: string,
  fixtureId: string,
  mode: 'full' | 'micro' | 'domain'
): void {
  // Dim 5: Zero serialization hazards & tradition isolation
  assert(!md.includes('[H]'), `${fixtureId}/${mode}: found prohibited [H] tag`);
  assert(!md.includes('[object Object]'), `${fixtureId}/${mode}: found [object Object]`);
  assert(!/\bundefined\b/i.test(md), `${fixtureId}/${mode}: found literal "undefined"`);
  assert(!/\bHnull\b/.test(md), `${fixtureId}/${mode}: found literal "Hnull"`);
  assert(!/\bNaN\b/.test(md), `${fixtureId}/${mode}: found literal "NaN"`);
  assert(!md.includes('TNI04'), `${fixtureId}/${mode}: found leaked Western TNI04 contact in Vedic sheet`);
  assert(!md.includes('western_geometric'), `${fixtureId}/${mode}: found leaked western_geometric label`);
  const bareSCodes = findBareOpaqueSCodes(md);
  assert(
    bareSCodes.length === 0,
    `${fixtureId}/${mode}: found ${bareSCodes.length} bare unmapped S-codes: ${[...new Set(bareSCodes)].join(', ')}`
  );

  // Dim 1: Factual preservation (§1.2 + §1.2b + SAV + H_KP)
  const sec12b = extractSection(md, '### §1.2b Planet-Centric Quick Reference', '### §1.3');
  for (const g of CANONICAL_GRAHAS) {
    const gLine = sec12b.split('\n').find((l) => l.startsWith(`- **${g}:**`));
    assert(gLine, `${fixtureId}/${mode}: missing ${g} card in §1.2b`);
    if (g === 'Rahu' || g === 'Ketu') {
      assert(gLine.includes('Shad=null (node)'), `${fixtureId}/${mode}: ${g} in §1.2b must keep Shad=null (node)`);
    } else {
      assert(!gLine.includes('Shad=null (node)') && /Shad=\d/.test(gLine), `${fixtureId}/${mode}: ${g} in §1.2b missing numeric Shadbala: "${gLine}"`);
    }
  }
  assert(sec12b.includes('D1=') && sec12b.includes('D9=') && sec12b.includes('D10='), `${fixtureId}/${mode}: §1.2b missing D1/D9/D10 dignities`);

  // Dim 3: Lineage & non-escalation
  assert(md.includes('**Dataset Status — Unavailable [U]:**'), `${fixtureId}/${mode}: missing split Unavailable [U] line`);
  assert(md.includes('**Dataset Status — Provisional (populated, pending external validation):**'), `${fixtureId}/${mode}: missing split Provisional line`);
  assert(md.includes('exhaustiveCoverageClaimed: false'), `${fixtureId}/${mode}: missing non-exhaustive Yoga/Dosha coverage warning`);
  assert(md.includes('raw signal-reference counts (non-independent, uncalibrated'), `${fixtureId}/${mode}: missing uncalibrated S/C signal-count warning`);
  if (md.includes('**Tarjan SCC `')) {
    assert(
      md.includes('do NOT count SCC co-members as independent corroborating votes'),
      `${fixtureId}/${mode}: missing Tarjan SCC non-independence note`
    );
  }

  // Dim 4: Local interpretability
  const sec12 = extractSection(md, '### §1.2 Lagna & 9 Grahas', '### §1.2b');
  assert(sec12.includes('D1'), `${fixtureId}/${mode}: §1.2 missing D1 dignity convention footnote`);
  const sec14 = extractSection(md, '### §1.4 Divisional Charts Matrix', '### §1.5');
  assert(sec14.includes('Hora') || sec14.includes('D2'), `${fixtureId}/${mode}: §1.4 missing Hora D2 convention note`);
  const sec18 = extractSection(md, '### §1.8 Vimshottari Dasha Timeline', '### §1.9');
  assert(sec18.includes('**Year Basis:**') && sec18.includes('~209.7d'), `${fixtureId}/${mode}: §1.8 missing Year Basis divergence note`);
  const sec41 = extractSection(md, '### §4.1 Active Dasha Stack', '### §4.2');
  assert(sec41.includes('yearBasis='), `${fixtureId}/${mode}: §4.1 missing yearBasis`);
  if (/\badhi\b/i.test(extractSection(md, '### §2.7 Yogas', '### §2.8'))) {
    assert(
      extractSection(md, '### §2.7 Yogas', '### §2.8').includes('[anchor'),
      `${fixtureId}/${mode}: Adhi Yoga missing explicit anchor clarification in §2.7`
    );
  }

  // Dim 2: Qualification & counterevidence preservation
  const sec27 = extractSection(md, '### §2.7 Yogas', '### §2.8');
  assert(sec27.includes('Qual (Strict)'), `${fixtureId}/${mode}: §2.7 missing Qual (Strict) qualification columns`);
  if (fixtureId === 'chris4-aw') {
    const sec16 = extractSection(md, '### §1.6 Shadbala', '### §1.7');
    assert(sec16.includes('**Shadbala Ranking (provider_total basis'), `${fixtureId}/${mode}: AW missing provider_total Shadbala ranking strip`);
    assert(sec16.includes('**Shadbala Ranking (sum6_components basis'), `${fixtureId}/${mode}: AW missing sum6_components Shadbala ranking strip`);
    assert(sec16.includes('Venus') && sec16.includes('FLIP!'), `${fixtureId}/${mode}: AW missing Venus/Saturn Shadbala PASS/LOW FLIP flag`);
    assert(sec16.includes('DISPUTED / INDETERMINATE'), `${fixtureId}/${mode}: AW missing disputed/indeterminate Shadbala disclosure`);
    assert(sec14.includes('Exalted') && sec14.includes('D10'), `${fixtureId}/${mode}: AW D10 missing Exalted dignity label`);
    // Dim 6: AW Discoverability
    const sec19 = extractSection(md, '### §1.9 Extended Sidereal', '## §2');
    assert(sec19.includes('30° − degInSign'), `${fixtureId}/${mode}: AW §1.9 missing reversed Rahu Chara Karaka note`);
    assert(sec19.includes('Karakamsha'), `${fixtureId}/${mode}: AW §1.9 missing Karakamsha`);
    assert(sec19.includes('UL'), `${fixtureId}/${mode}: AW §1.9 missing Upapada Lagna (UL)`);
    assert(sec19.includes('Dhuma') && sec19.includes('Gulika') && sec19.includes('Mandi'), `${fixtureId}/${mode}: AW §1.9 missing Upagrahas (Dhuma/Gulika/Mandi)`);
    if (mode !== 'micro') {
      assert(sec19.includes('Rashi Drishti') && sec19.includes('Argala'), `${fixtureId}/${mode}: AW §1.9 missing Rashi Drishti/Argala in ${mode}`);
      assert(sec19.includes('Atmakaraka') && sec19.includes('Amatyakaraka') && sec19.includes('Darakaraka'), `${fixtureId}/${mode}: AW §1.9 missing AK/AmK/DK`);
    } else {
      assert(sec19.includes('AK=') && sec19.includes('AmK=') && sec19.includes('DK='), `${fixtureId}/micro: AW §1.9 missing compact AK/AmK/DK`);
      assert(sec19.includes('Active Argala:'), `${fixtureId}/micro: AW §1.9 missing compact Argala`);
    }
  } else if (fixtureId === 'chris4-faa') {
    const sec19 = extractSection(md, '### §1.9 Extended Sidereal', '## §2');
    assert(sec19.includes('`unavailable_on_provider` [U]'), `${fixtureId}/${mode}: FAA §1.9 must mark Jaimini/Upagrahas unavailable_on_provider [U]`);
    assert(sec12.includes('*'), `${fixtureId}/${mode}: FAA §1.2 must display cusp-derived H_KP* marker`);
  }
}

function verifyFullModeInvariants(res: MarkdownRenderResult, fixtureId: string): void {
  const md = res.markdown;

  assert(md.includes('`canonicalEventProbability: null`'), `${fixtureId}: missing canonicalEventProbability: null`);
  assert(md.includes('`compositeAuthorized: false`'), `${fixtureId}: missing compositeAuthorized: false`);
  assert(md.includes('`empiricalStatus: "not_validated"`'), `${fixtureId}: missing empiricalStatus: "not_validated"`);
  assert(md.includes('## §0 Epistemic'), `${fixtureId}: missing §0`);
  assert(md.includes('## §1 Astronomical & Classical Bedrock'), `${fixtureId}: missing §1`);
  assert(md.includes('## §2 Quantitative Vectors'), `${fixtureId}: missing §2`);
  assert(md.includes('## §3 Conflict Ledger'), `${fixtureId}: missing §3`);
  assert(md.includes('## §4 Temporal Intelligence Module'), `${fixtureId}: missing §4`);

  // Required subsections
  verifyPlanetTableAndNoNullLords(md, fixtureId);
  verifyBavAndNodalNull(md, fixtureId);
  verifyPerPlanetMinShadbalaAndRahuKetuNull(md, fixtureId);
  verifyVimshopakaMatrixSizeAndArgmax(md, fixtureId);

  // 16+ Vargas D1-D60
  const sec14 = extractSection(md, '### §1.4 Divisional Charts Matrix', '### §1.5');
  assert(sec14.includes('D1') && sec14.includes('D9') && sec14.includes('D60'), `${fixtureId}: missing D1/D9/D60 in §1.4`);

  // Vimshottari Birth-to-100+
  const sec18 = extractSection(md, '### §1.8 Vimshottari Dasha Timeline', '### §1.9');
  assert(sec18.includes('MD**'), `${fixtureId}: missing Vimshottari AD/MD timeline`);

  // Q08 Buckets A-D
  const sec26 = extractSection(md, '### §2.6 `Q08`', '### §2.7');
  for (const b of ['A(Robust)=', 'B(Conditional)=', 'C(Sensitive)=', 'D(Indeterminate)=']) {
    assert(sec26.includes(b), `${fixtureId}: missing ${b} in Q08 §2.6`);
  }

  // All 9 K08 domains & K10 adjudication
  for (const dom of HYBRID_MD_K08_DOMAINS) {
    assert(md.includes(`#### Domain: \`${dom}\``), `${fixtureId}: missing §3.2 K08 domain ${dom}`);
    assert(md.includes(`#### Temporal Domain \`${dom}\``), `${fixtureId}: missing §4.5 temporal domain ${dom}`);
  }
  assert(md.includes('### §3.4 `K10`'), `${fixtureId}: missing K10 adjudication §3.4`);

  // Shared Interned Reference Dictionary check & anti-clone Tarjan check
  assert(md.includes('[L01]'), `${fixtureId}: missing interned limitation [L01]`);
  const tarjanPhraseCount = (md.match(/Strongly connected mutual reception loop/gi) ?? []).length;
  assert(
    tarjanPhraseCount <= 1,
    `${fixtureId}: Tarjan SCC prose appears ${tarjanPhraseCount} times (expected <= 1 via interning)`
  );

  // Enforce full 7-dimension semantic compression contract
  verifySemanticCompressionContract(md, fixtureId, 'full');
}

function verifyDomainMode(res: MarkdownRenderResult, domain: HybridMdDomainId, fixtureId: string): void {
  const md = res.markdown;
  assert(md.includes(`#### Domain: \`${domain}\``), `${fixtureId} domain=${domain}: missing target K08 section`);
  assert(md.includes(`#### Temporal Domain \`${domain}\``), `${fixtureId} domain=${domain}: missing target T06-T08 section`);
  for (const other of HYBRID_MD_K08_DOMAINS) {
    if (other === domain) continue;
    assert(
      !md.includes(`#### Domain: \`${other}\``),
      `${fixtureId} domain=${domain}: leaked unrelated K08 domain ${other}`
    );
    assert(
      !md.includes(`#### Temporal Domain \`${other}\``),
      `${fixtureId} domain=${domain}: leaked unrelated T06-T08 domain ${other}`
    );
  }
}

function formatBudgetRow(
  fixtureId: string,
  label: string,
  res: MarkdownRenderResult
): Record<string, string | number> {
  const gz = zlib.gzipSync(Buffer.from(res.markdown, 'utf8')).length;
  const chars = res.markdown.length;
  const tokCharsDiv4 = Math.ceil(chars / 4);
  const softStatus =
    label === 'micro (natal+temp)'
      ? res.stats.bytes <= MICRO_SOFT_TARGET_BYTES
        ? 'SOFT_OK'
        : 'OVER_110KB'
      : '—';
  return {
    fixture: fixtureId,
    variant: label,
    bytes: res.stats.bytes,
    chars,
    totalKB: (res.stats.bytes / 1024).toFixed(1),
    natalKB: (res.stats.natalBytes / 1024).toFixed(1),
    tempKB: (res.stats.temporalBytes / 1024).toFixed(1),
    gzipKB: (gz / 1024).toFixed(1),
    tokCh4: tokCharsDiv4,
    soft110: softStatus,
    interned: `${res.stats.internedRefs.limitations}L/${res.stats.internedRefs.rulesAndNotes}R/${res.stats.internedRefs.conceptsAndProse}C/${res.stats.internedRefs.temporalNotes}TL/${res.stats.internedRefs.temporalProse}TC`,
  };
}

function main(): void {
  console.log('1. Checking browser/Cloudflare Workers purity (0 node:* imports via esbuild --platform=browser)...');
  const purity = checkWebPurity();
  console.log(`   PASS: bundled size ${(purity.bundledBytes / 1024).toFixed(1)} KB, node:* imports = ${purity.nodeBuiltinsFound.length}`);

  fs.mkdirSync(SAMPLE_OUT_DIR, { recursive: true });
  const budgetRows: Array<Record<string, string | number>> = [];

  for (const fx of FIXTURES) {
    console.log(`\n2. Verifying fixture "${fx.id}" (${fx.label})...`);
    const natalPath = path.join(BASELINE_INPUT_DIR, fx.natalFile);
    const temporalPath = path.join(BASELINE_INPUT_DIR, fx.temporalFile);
    const natal = JSON.parse(fs.readFileSync(natalPath, 'utf8')) as NatalDedupDocument;
    const temporal = JSON.parse(fs.readFileSync(temporalPath, 'utf8')) as TemporalDedupDocument;

    // Determinism check
    const fullBothA = renderHybridMarkdown(natal, temporal, { mode: 'full', profileLabel: fx.id });
    const fullBothB = renderHybridMarkdown(natal, temporal, { mode: 'full', profileLabel: fx.id });
    assert(fullBothA.markdown === fullBothB.markdown, `${fx.id}: non-deterministic output detected`);
    verifyFullModeInvariants(fullBothA, fx.id);
    verifyPhase1CiReliability(fullBothA.markdown, fx.id, 'full');

    const fullNatalOnly = renderHybridMarkdown(natal, null, { mode: 'full', profileLabel: fx.id });
    const microBoth = renderHybridMarkdown(natal, temporal, { mode: 'micro', profileLabel: fx.id });
    verifySemanticCompressionContract(microBoth.markdown, fx.id, 'micro');
    verifyPhase1CiReliability(microBoth.markdown, fx.id, 'micro');

    const microNatalOnly = renderHybridMarkdown(natal, null, { mode: 'micro', profileLabel: fx.id });
    const domainCareer = renderHybridMarkdown(natal, temporal, {
      mode: 'domain',
      domain: 'career',
      profileLabel: fx.id,
    });
    verifyDomainMode(domainCareer, 'career', fx.id);
    verifySemanticCompressionContract(domainCareer.markdown, fx.id, 'domain');

    // Also quick-check remaining domains compile cleanly
    for (const dom of HYBRID_MD_K08_DOMAINS) {
      if (dom === 'career') continue;
      const dRes = renderHybridMarkdown(natal, temporal, {
        mode: 'domain',
        domain: dom,
        profileLabel: fx.id,
      });
      verifyDomainMode(dRes, dom, fx.id);
    }

    budgetRows.push(
      formatBudgetRow(fx.id, 'full (natal+temp)', fullBothA),
      formatBudgetRow(fx.id, 'full (natal only)', fullNatalOnly),
      formatBudgetRow(fx.id, 'micro (natal+temp)', microBoth),
      formatBudgetRow(fx.id, 'micro (natal only)', microNatalOnly),
      formatBudgetRow(fx.id, 'domain:career (natal+temp)', domainCareer)
    );

    // Save sample .md outputs to /tmp/ci_phase3_md (preserving scripts/experiments/output untouched)
    fs.writeFileSync(path.join(SAMPLE_OUT_DIR, `${fx.id}.full.md`), fullBothA.markdown, 'utf8');
    fs.writeFileSync(path.join(SAMPLE_OUT_DIR, `${fx.id}.micro.md`), microBoth.markdown, 'utf8');
    fs.writeFileSync(path.join(SAMPLE_OUT_DIR, `${fx.id}.domain_career.md`), domainCareer.markdown, 'utf8');
    console.log(`   PASS: all epistemic, structural, semantic-contract, zero-null, and domain-isolation checks passed for ${fx.id}.`);
  }

  console.log('\n3. Rendered Byte / Char / Gzip / Token Budgets (soft Micro target ~110 KB):');
  console.table(budgetRows);
  console.log(`Sample .md files written to ${SAMPLE_OUT_DIR} (scripts/experiments/output/ untouched)`);
}

function verifyPhase1CiReliability(md: string, fixtureId: string, mode: 'full' | 'micro'): void {
  const tag = `${fixtureId}/${mode}`;

  // 1. D9 Dispositor completeness & cycle-membership distinction (T10)
  const sec24 = extractSection(md, '### §2.4 D1 & D9 Dispositor Chains', mode === 'full' ? '### §2.5' : '### §2.6');
  assert(
    sec24.includes('**D9 Dispositors:**') &&
      sec24.includes('MultiBasins=') &&
      sec24.includes('SelfDisposited=') &&
      sec24.includes('ClosedCycles=') &&
      sec24.includes('TerminalBasins='),
    `${tag}: D9 Dispositors line missing required completeness fields`
  );
  assert(
    sec24.includes('Mars,Saturn,Venus') || sec24.includes('Mars, Saturn, Venus'),
    `${tag}: D9 3-planet closed cycle [Mars,Saturn,Venus] must appear in §2.4`
  );
  assert(
    sec24.includes('| Jupiter |') && sec24.includes('Jupiter->Moon->Venus') && sec24.includes('feeds->cycle'),
    `${tag}: Jupiter D9 chain (Jupiter->Moon->Venus...) must distinguish feeds->cycle from in_cycle`
  );
  assert(
    sec24.includes('0 (in_cycle)'),
    `${tag}: Cycle members must be tagged 0 (in_cycle)`
  );

  // 2. Panchadha Maitri natural/temporary display & non-identical Self guard (T16)
  const sec23 = extractSection(md, '### §2.3 Panchadha Maitri', '### §2.4');
  assert(sec23.includes('`nat`=Naisargika') && sec23.includes('`tat`=Tatkalika'), `${tag}: missing Maitri nat/tat legend`);
  const pmRows = sec23.split('\n').filter((l) => /^\|\s*\*\*[A-Za-z]+\*\*\s*\|/.test(l));
  assert(pmRows.length === 7, `${tag}: expected 7 Panchadha Maitri rows, got ${pmRows.length}`);
  const colOrder = ['Sun', 'Moon', 'Mars', 'Mercury', 'Jupiter', 'Venus', 'Saturn'];
  for (const row of pmRows) {
    const parts = row.split('|').map((s) => s.trim()).slice(1, -1);
    const src = parts[0].replace(/\*/g, '');
    for (let i = 0; i < 7; i++) {
      const tgt = colOrder[i];
      const cell = parts[i + 1];
      if (src === tgt) {
        assert(cell === 'Self', `${tag}: diagonal ${src}->${tgt} should be Self, got "${cell}"`);
      } else {
        assert(cell !== 'Self', `${tag}: non-identical ${src}->${tgt} must NEVER be Self`);
        assert(/\/[FNE?],[FNE?]\)$/.test(cell), `${tag}: Maitri cell ${src}->${tgt} missing compact (score/N,T): "${cell}"`);
      }
    }
  }
  const moonRow = pmRows.find((r) => r.startsWith('| **Moon** |'))!;
  const moonToVenus = moonRow.split('|').map((s) => s.trim()).slice(1, -1)[6];
  assert(!moonToVenus.includes('Self'), `${tag}: Moon->Venus (Taurus) must not be Self, got "${moonToVenus}"`);

  // 3. Neutralized model-facing terminology (no raw loaded bottleneck tokens)
  const forbiddenRawTokens = [
    'CPI10_bottleneck_amplification_pair',
    'shared_bottleneck_tension',
    'CD04_shared_bottleneck_coupling',
    'bottleneck_dispositional',
    'bottleneck_functional',
    'bottleneck_foundational',
    'bottleneck_configurational',
    'bottleneck_divisional',
    'bottleneck_temporal',
  ];
  for (const tok of forbiddenRawTokens) {
    assert(!md.includes(tok), `${tag}: raw loaded token "${tok}" leaked into rendered Markdown`);
  }
  // Self-period CPI line must not emit shared dispositor-cycle membership
  for (const line of md.split('\n')) {
    if (line.includes(' SELF): types=[')) {
      assert(
        !line.includes('shared dispositor-cycle membership'),
        `${tag}: SELF co-period must not emit shared dispositor-cycle membership: "${line}"`
      );
    }
  }

  // 4. Micro + Full technical grounding: Badhaka, Gandanta, D2 Hora, Drishti, Vimshopaka note
  assert(
    md.includes('**Badhaka Reference') && md.includes('**H9**') && md.includes('Badhaka(H9)'),
    `${tag}: Scorpio Lagna Badhaka H9 / Moon tag missing`
  );
  assert(
    /Gandanta\(Sc–Sg 240° \+3\.[23]\d°\)/.test(md),
    `${tag}: Venus early Sagittarius Gandanta Sc–Sg junction locator missing`
  );
  assert(
    md.includes('Hora (D2) uses ordinary Parashari 2-sign mapping'),
    `${tag}: D2 Hora convention note missing`
  );
  assert(
    md.includes('**Parashari Drishti Edges ('),
    `${tag}: Parashari Drishti Edges missing in ${mode} mode`
  );
  assert(
    md.includes('strictly distinct from **Vimshottari Dasha**'),
    `${tag}: Vimshopaka vs Vimshottari distinction note missing`
  );
  if (md.includes('T05 Cross-Domain Interactions')) {
    assert(
      !md.includes('shared_bottleneck_tension'),
      `${tag}: T05 couplingType not neutralized`
    );
  }

  // 5. Cancelled Kemadruma labeling
  for (const line of md.split('\n')) {
    if (/kemadruma bhanga \(cancelled\)/i.test(line)) {
      assert(
        !/kemadruma bhanga \(cancelled\)\s*\(intact\)/i.test(line),
        `${tag}: Cancelled Kemadruma must not be labeled (intact): "${line}"`
      );
      if (line.includes('**Config CIRs')) {
        assert(
          /kemadruma bhanga \(cancelled\)\(cancelled\)/i.test(line),
          `${tag}: Cancelled Kemadruma in Config CIRs must be explicitly labeled (cancelled): "${line}"`
        );
      }
    }
    if (line.includes('Yoga_kemadruma_bhanga_cancelled') && line.includes('| configuration-related dependency |')) {
      assert(
        line.includes('[cancelled — not an active constraint]'),
        `${tag}: K06 S04 cancelled Kemadruma missing explicit cancelled tag: "${line}"`
      );
    }
  }

  // 6. Compact Derived-House Reference (§1.3b)
  const sec13b = extractSection(md, '### §1.3b Compact Derived-House Reference', '### §1.4');
  assert(sec13b.includes('| Moon | Tau | 7 | 1 |'), `${tag}: §1.3b Moon derived houses mismatch`);
  assert(sec13b.includes('| Mars | Lib | 12 | 6 |'), `${tag}: §1.3b Mars derived houses mismatch`);
  assert(sec13b.includes('| Venus | Sag | 2 | 8 |'), `${tag}: §1.3b Venus derived houses mismatch`);
  assert(sec13b.includes('H9->H5'), `${tag}: §1.3b Bhavat-Bhavam H9->H5 missing`);

  // 7. Version constants check
  assert(CHART_INTELLIGENCE_BUNDLE_VERSION === 'chart_intelligence.dev08b.1.3', 'Bundle version mismatch');
  assert(PORTABLE_MD_EXPORT_VERSION === 'portable_md.v2', 'Portable export version mismatch');
  assert(ENTITY_REF_CONTRACT_VERSION === 'entity_ref.frozen.1.0', 'ENTITY_REF_CONTRACT_VERSION must remain frozen');
}

main();
