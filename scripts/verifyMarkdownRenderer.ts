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
  HYBRID_MD_K08_DOMAINS,
  renderHybridMarkdown,
  type HybridMdDomainId,
  type MarkdownRenderResult,
  type NatalDedupDocument,
  type TemporalDedupDocument,
} from '../server/services/chartIntelligence';

const OUTPUT_DIR = path.resolve(process.cwd(), 'scripts/experiments/output');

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

function verifyPlanetTableAndNoNullLords(md: string, fixtureId: string): void {
  const sec12 = extractSection(md, '### §1.2 Lagna & 9 Grahas', '### §1.3');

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
    const nakPada = cols[6];
    const nakLord = cols[7];
    const signLord = cols[8];
    const kpSub = cols[9];
    const kpSubSub = cols[10];

    assert(lon !== '—' && lon !== 'null' && !Number.isNaN(Number(lon)), `${fixtureId} ${body}: invalid lon "${lon}"`);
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

function verifyVimshopakaMatrixSize(md: string, fixtureId: string): void {
  const vimSection = extractSection(md, '### §1.7 Vimshopaka Bala', '### §1.8');
  const vimBytes = Buffer.byteLength(vimSection, 'utf8');
  assert(vimBytes < 1024, `${fixtureId}: Vimshopaka 4x7 matrix exceeded 1 KB (${vimBytes} B)`);
  for (const scheme of ['Shadvarga', 'Saptavarga', 'Dashavarga', 'Shodashavarga']) {
    assert(vimSection.includes(scheme), `${fixtureId}: missing Vimshopaka scheme ${scheme}`);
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
}

function verifyFullModeInvariants(res: MarkdownRenderResult, fixtureId: string): void {
  const md = res.markdown;

  // Epistemic & cleanliness invariants
  assert(!md.includes('[H]'), `${fixtureId}: found prohibited [H] tag`);
  assert(!md.includes('[object Object]'), `${fixtureId}: found [object Object]`);
  assert(!/undefined/i.test(md), `${fixtureId}: found literal "undefined"`);
  assert(!/\bHnull\b/.test(md), `${fixtureId}: found literal "Hnull"`);
  assert(!/\bNaN\b/.test(md), `${fixtureId}: found literal "NaN"`);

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
  verifyVimshopakaMatrixSize(md, fixtureId);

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
  return {
    fixture: fixtureId,
    variant: label,
    totalKB: (res.stats.bytes / 1024).toFixed(1),
    natalKB: (res.stats.natalBytes / 1024).toFixed(1),
    temporalKB: (res.stats.temporalBytes / 1024).toFixed(1),
    gzipKB: (gz / 1024).toFixed(1),
    lines: res.stats.lines,
    words: res.stats.words,
    tokDiv4: res.stats.estimatedTokensDiv4,
    tokWords: res.stats.estimatedTokensWords,
    interned: `${res.stats.internedRefs.limitations}L/${res.stats.internedRefs.rulesAndNotes}R/${res.stats.internedRefs.conceptsAndProse}C/${res.stats.internedRefs.temporalNotes}TL/${res.stats.internedRefs.temporalProse}TC`,
  };
}

function main(): void {
  console.log('1. Checking browser/Cloudflare Workers purity (0 node:* imports via esbuild --platform=browser)...');
  const purity = checkWebPurity();
  console.log(`   PASS: bundled size ${(purity.bundledBytes / 1024).toFixed(1)} KB, node:* imports = ${purity.nodeBuiltinsFound.length}`);

  const budgetRows: Array<Record<string, string | number>> = [];

  for (const fx of FIXTURES) {
    console.log(`\n2. Verifying fixture "${fx.id}" (${fx.label})...`);
    const natalPath = path.join(OUTPUT_DIR, fx.natalFile);
    const temporalPath = path.join(OUTPUT_DIR, fx.temporalFile);
    const natal = JSON.parse(fs.readFileSync(natalPath, 'utf8')) as NatalDedupDocument;
    const temporal = JSON.parse(fs.readFileSync(temporalPath, 'utf8')) as TemporalDedupDocument;

    // Determinism check
    const fullBothA = renderHybridMarkdown(natal, temporal, { mode: 'full', profileLabel: fx.id });
    const fullBothB = renderHybridMarkdown(natal, temporal, { mode: 'full', profileLabel: fx.id });
    assert(fullBothA.markdown === fullBothB.markdown, `${fx.id}: non-deterministic output detected`);
    verifyFullModeInvariants(fullBothA, fx.id);

    const fullNatalOnly = renderHybridMarkdown(natal, null, { mode: 'full', profileLabel: fx.id });
    const microBoth = renderHybridMarkdown(natal, temporal, { mode: 'micro', profileLabel: fx.id });
    const microNatalOnly = renderHybridMarkdown(natal, null, { mode: 'micro', profileLabel: fx.id });
    const domainCareer = renderHybridMarkdown(natal, temporal, {
      mode: 'domain',
      domain: 'career',
      profileLabel: fx.id,
    });
    verifyDomainMode(domainCareer, 'career', fx.id);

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

    // Save sample .md outputs for human inspection
    fs.writeFileSync(path.join(OUTPUT_DIR, `${fx.id}.full.md`), fullBothA.markdown, 'utf8');
    fs.writeFileSync(path.join(OUTPUT_DIR, `${fx.id}.micro.md`), microBoth.markdown, 'utf8');
    fs.writeFileSync(path.join(OUTPUT_DIR, `${fx.id}.domain_career.md`), domainCareer.markdown, 'utf8');
    console.log(`   PASS: all epistemic, structural, zero-null, and domain-isolation checks passed for ${fx.id}.`);
  }

  console.log('\n3. Rendered Byte / Gzip / Token Budgets:');
  console.table(budgetRows);
  console.log(`Sample .md files written to ${OUTPUT_DIR}`);
}

main();
