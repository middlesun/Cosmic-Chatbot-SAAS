/**
 * Offline verification suite for Phase 1 Signature Dossier contract:
 *   1. Multi-chapter two-layer parsing, timing metadata, callouts, malformed/unclosed recovery (zero lost text).
 *   2. Legacy unstructured reports: isStructured=false, safe stripping of <<<SIMPLE_READING>>> markers, clickable Index.
 *   3. buildAdaptiveCiSystemPrompt: disableDualReading=true emits zero <<<SIMPLE_READING>>>; default/ChatBot path emits it verbatim.
 *   4. shouldApplySignatureDossierFormat: default/missing/dossier slugs apply; custom non-dossier Admin override preserved.
 *   5. detectEditorialLeakWarnings: flags internal codes/jargon without mutating prose or flagging classical Jyotisha terms.
 *   6. splitMarkdownIntoTranslationChunks: keeps semantic fences intact on long two-layer reports & round-trips cleanly.
 *   7. Long 6-chapter two-layer capacity check (~12k–16k+ output tokens) across defaults, model caps & escalation.
 *   8. Static purity check: 0 `node:*` imports and 0 bare Node built-in imports in `lib/signatureDossier.ts`.
 *
 * Run: npx tsx scripts/verifySignatureDossier.ts
 */

import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {
  buildDossierIndex,
  detectEditorialLeakWarnings,
  parseSignatureDossier,
  shouldApplySignatureDossierFormat,
  SIGNATURE_DOSSIER_FORMAT_INSTRUCTIONS,
} from '../lib/signatureDossier';
import {
  clampTokenBudgetToModel,
  DEFAULT_COMPREHENSIVE_SYNTHESIS_MAX_TOKENS,
  DEFAULT_EDITORIAL_SYNTHESIS_MAX_TOKENS,
  DEFAULT_PRIMARY_SYNTHESIS_MAX_TOKENS,
  SYNTHESIS_ADAPTIVE_CEILING,
} from '../lib/instantClaritySchema';
import { computeEscalatedSynthesisMaxTokens } from '../server/services/instantClarityVerification';
import { splitMarkdownIntoTranslationChunks } from '../server/services/reportTranslation';
import { buildAdaptiveCiSystemPrompt } from '../server/services/adaptiveCiConsultation';
import { DEFAULT_ADAPTIVE_CI_CONFIG } from '../server/services/platformSettings';

let passed = 0;
let failed = 0;

function runTest(name: string, fn: () => void): void {
  try {
    fn();
    passed += 1;
    console.log(`  PASS  ${name}`);
  } catch (err) {
    failed += 1;
    console.error(`  FAIL  ${name}`);
    console.error(`        ${err instanceof Error ? err.message : String(err)}`);
  }
}

function makeRichChapter(num: number, title: string, readingParas: number, foundationParas: number): string {
  const nn = String(num).padStart(2, '0');
  const readingBody = Array.from({ length: readingParas }, (_, idx) =>
    `Personal paragraph ${idx + 1} for ${title}: Relationships often mature when your inner readiness meets steady real-world timing. Notice how expectations soften into clearer commitments when patience, honesty, and mutual respect guide each choice rather than urgency or comparison.`
  ).join('\n\n');
  const foundationsBody = Array.from({ length: foundationParas }, (_, idx) =>
    `Technical paragraph ${idx + 1} for ${title}: Examining whole-sign House 7, Navamsa (D9) Venus and Mars placements, Darakaraka dignity, Vimshottari Mahadasha and Antardasha intervals, Shadbala basis, Sarvashtakavarga distribution, and directional Graha Drishti reveals both supportive alignment and competing constraints across the chart.`
  ).join('\n\n');

  const timingBlock =
    num === 2
      ? `:::timing label="Venus Antardasha" tier="antardasha" start="2026-04-12" end="2028-12-13" sub_label="Mercury Pratyantardasha" sub_start="2026-09-01" sub_end="2026-12-20"\nA notable relational activation phase within the broader Jupiter Mahadasha.\n:::/timing\n\n`
      : '';

  return [
    `:::chapter id="ch-${nn}" number="${nn}" title="${title}" subtitle="Exploratory lens ${nn}"`,
    `## Chapter ${nn} · ${title}`,
    '',
    timingBlock + `:::reading headline="A bespoke headline for ${title}"`,
    readingBody,
    `:::/reading`,
    '',
    `:::foundations title="The astrological foundations"`,
    foundationsBody,
    `:::/foundations`,
    '',
    `:::callout title="Reflection for this chapter" tone="guidance"`,
    `Stay grounded in direct communication and real-world compatibility.`,
    `:::/callout`,
    `:::/chapter`,
  ].join('\n');
}

console.log('\n[verifySignatureDossier] Running Phase 1 offline acceptance suite...\n');

// Test 1: Multi-chapter structured dossier parsing + timing metadata + malformed fence safety
runTest('1a. parseSignatureDossier parses multi-chapter two-layer output with timing & callout', () => {
  const doc = [
    '# Marriage Prospects & Timing (Vedic Sidereal)',
    '',
    'This overview introduces the core arc of your consultation calmly and clearly.',
    '',
    makeRichChapter(1, 'Core Marriage Architecture', 2, 2),
    '',
    makeRichChapter(2, 'Understanding the Timing', 2, 2),
    '',
    'Thank you for reading this CosmicCouncil dossier.',
  ].join('\n');

  const parsed = parseSignatureDossier(doc);
  assert.equal(parsed.isStructured, true);
  assert.equal(parsed.chapters.length, 2);
  assert.equal(parsed.hasLegacySimpleReadingTags, false);
  assert.equal(parsed.strippedRawMarkerCount, 0);
  assert.match(parsed.preamble, /Marriage Prospects & Timing/);
  assert.match(parsed.closing, /Thank you for reading/);

  const ch2 = parsed.chapters[1];
  assert.equal(ch2.id, 'ch-02');
  assert.equal(ch2.number, '02');
  assert.equal(ch2.title, 'Understanding the Timing');
  assert.equal(ch2.subtitle, 'Exploratory lens 02');
  assert.equal(ch2.reading?.headline, 'A bespoke headline for Understanding the Timing');
  assert.ok((ch2.reading?.body.length ?? 0) > 200);
  assert.equal(ch2.foundations?.title, 'The astrological foundations');
  assert.ok((ch2.foundations?.body.length ?? 0) > 200);
  assert.equal(ch2.timings.length, 1);
  assert.equal(ch2.timings[0].tier, 'antardasha');
  assert.equal(ch2.timings[0].startIso, '2026-04-12');
  assert.equal(ch2.timings[0].endIso, '2028-12-13');
  assert.equal(ch2.timings[0].subLabel, 'Mercury Pratyantardasha');
  assert.equal(ch2.timings[0].subStartIso, '2026-09-01');
  assert.equal(ch2.timings[0].subEndIso, '2026-12-20');
  assert.equal(ch2.callouts.length, 1);
  assert.equal(ch2.callouts[0].tone, 'guidance');
  assert.equal(ch2.malformed, undefined);

  const index = buildDossierIndex(parsed);
  assert.deepEqual(index, [
    { id: 'ch-01', number: '01', title: 'Core Marriage Architecture', subtitle: 'Exploratory lens 01' },
    { id: 'ch-02', number: '02', title: 'Understanding the Timing', subtitle: 'Exploratory lens 02' },
  ]);
});

runTest('1b. parseSignatureDossier rejects invalid/fabricated dates and recovers malformed fences with zero lost text', () => {
  const malformedDoc = [
    ':::chapter id="ch-01" number="01" title="Incomplete Chapter"',
    ':::timing label="Bad Dates" tier="antardasha" start="2028-02-30" end="late 2028"',
    'Timing note preserved safely.',
    ':::/timing',
    ':::reading headline="Still preserved"',
    'Crucial personal paragraph that must NEVER be lost even without a closing fence.',
    ':::foundations',
    'Crucial technical paragraph with Navamsa Venus in Libra that must NEVER be lost.',
    ':::chapter id="ch-02" number="02" title="Next Chapter"',
    'Loose prose inside chapter two.',
  ].join('\n');

  const parsed = parseSignatureDossier(malformedDoc);
  assert.equal(parsed.isStructured, true);
  assert.equal(parsed.chapters.length, 2);
  assert.equal(parsed.chapters[0].malformed, true);
  assert.equal(parsed.chapters[0].timings[0].startIso, null);
  assert.equal(parsed.chapters[0].timings[0].endIso, null);
  assert.match(parsed.chapters[0].timings[0].note, /Timing note preserved safely/);
  assert.match(parsed.chapters[0].reading?.body || '', /Crucial personal paragraph/);
  assert.match(parsed.chapters[0].foundations?.body || '', /Navamsa Venus in Libra/);
  assert.equal(parsed.chapters[1].malformed, true);
  assert.match(parsed.chapters[1].body, /Loose prose inside chapter two/);
});

// Test 2: Legacy unstructured reports + stray <<<SIMPLE_READING>>> marker stripping
runTest('2. Legacy report parses with isStructured=false, strips raw markers safely, and builds Index', () => {
  const legacyDoc = [
    '# Classic Marriage Report',
    '',
    'Opening framing sentence.',
    '',
    '## Core Themes',
    'Detailed analysis of the seventh house and Jupiter aspect.',
    '',
    '## Timing Windows',
    'Venus Antardasha unfolds gradually over the cycle.',
    '',
    '<<<SIMPLE_READING>>>',
    'Warm everyday prose that must stay intact after stripping raw marker tags.',
    '<<<END_SIMPLE_READING>>>',
    '<<<STRAY_MARKER>>>',
  ].join('\n');

  const parsed = parseSignatureDossier(legacyDoc);
  assert.equal(parsed.isStructured, false);
  assert.equal(parsed.hasLegacySimpleReadingTags, true);
  assert.equal(parsed.strippedRawMarkerCount, 3);
  assert.equal(parsed.chapters.length, 2);
  assert.ok(!JSON.stringify(parsed).includes('<<<SIMPLE_READING>>>'));
  assert.ok(!JSON.stringify(parsed).includes('<<<END_SIMPLE_READING>>>'));
  assert.ok(!JSON.stringify(parsed).includes('<<<STRAY_MARKER>>>'));
  // Ensure prose inside the stripped tags was NOT deleted!
  assert.match(parsed.chapters[1].body, /Warm everyday prose that must stay intact/);

  const index = buildDossierIndex(parsed);
  assert.equal(index.length, 2);
  assert.equal(index[0].title, 'Core Themes');
  assert.equal(index[1].title, 'Timing Windows');
});

// Test 3: buildAdaptiveCiSystemPrompt Dual Reading opt-out vs default ChatBot path
runTest('3. buildAdaptiveCiSystemPrompt disables Dual Reading only when disableDualReading=true', () => {
  const baseParams = {
    adaptiveConfig: DEFAULT_ADAPTIVE_CI_CONFIG,
    masterPrompt: {
      status: 'found' as const,
      slug: 'jyotish_master',
      displayName: 'Jyotish Master',
      promptBody: 'Authoritative Vedic methodology.',
      source: 'db' as const,
      version: 1,
      contentHash: 'hash1',
    },
    generalCartridge: {
      status: 'found' as const,
      slug: 'aci_general',
      displayName: 'General',
      promptBody: 'General framing.',
      source: 'db' as const,
      version: 1,
      contentHash: 'hash2',
    },
    specialistCartridges: [],
    outputFormatPrompt: {
      status: 'found' as const,
      slug: 'signature_dossier_default',
      displayName: 'Signature Dossier Default',
      promptBody: SIGNATURE_DOSSIER_FORMAT_INSTRUCTIONS,
      source: 'override' as const,
      version: 1,
      contentHash: 'sig1',
    },
    outputFormatSource: 'global_default' as const,
    natalMarkdown: '## Natal Chart\nSun in Scorpio.',
    profile: {
      id: 'prof-1',
      name: 'Test Reader',
      short_name: 'Test',
      is_default: true,
      birth_date: '1992-05-10',
      birth_time: '08:30',
      birth_city: 'Pune',
      birth_state: 'MH',
      birth_country: 'India',
      latitude: 18.52,
      longitude: 73.85,
      timezone_offset: 5.5,
      is_activated: true,
      updated_at: null,
      chart_json: null,
      chart_text_context: null,
      profile_memory_summary: null,
    },
    languageSlug: 'English',
    outputSlug: 'detailed',
    responseLength: 'detailed' as const,
    toneMode: 'friendly' as const,
    effectiveFluency: 'guided_bridge' as const,
    legacyIntent: 'TIMING' as const,
    targetDateIso: '2026-12-25',
    turnCount: 1,
  };

  // Default / ChatBot path MUST preserve Dual Reading verbatim.
  const chatBotBuilt = buildAdaptiveCiSystemPrompt(baseParams);
  assert.match(chatBotBuilt.systemPrompt, /<<<SIMPLE_READING>>>/);
  assert.match(chatBotBuilt.systemPrompt, /<<<END_SIMPLE_READING>>>/);
  assert.ok(chatBotBuilt.components.some((c) => c.key === 'aci_dual_reading_layer'));

  // Instant Clarity path MUST suppress Dual Reading completely.
  const icBuilt = buildAdaptiveCiSystemPrompt({
    ...baseParams,
    disableDualReading: true,
  });
  assert.equal(icBuilt.systemPrompt.includes('DUAL READING OUTPUT LAYER'), false);
  assert.equal(
    icBuilt.components.some((c) => c.key === 'aci_dual_reading_layer'),
    false
  );
  // Note: SIGNATURE_DOSSIER_FORMAT_INSTRUCTIONS intentionally contains a single prohibition line mentioning <<<SIMPLE_READING>>>;
  // verify specifically with empty output format that ZERO dual-reading instruction leaks from buildAdaptiveCiSystemPrompt.
  const icNoFormat = buildAdaptiveCiSystemPrompt({
    ...baseParams,
    outputFormatPrompt: {
      status: 'missing',
      slug: null,
      displayName: null,
      promptBody: '',
      source: 'db',
      version: null,
      contentHash: null,
    },
    disableDualReading: true,
  });
  assert.equal(icNoFormat.systemPrompt.includes('<<<SIMPLE_READING>>>'), false);
  assert.equal(icNoFormat.systemPrompt.includes('<<<END_SIMPLE_READING>>>'), false);
  assert.ok(
    icNoFormat.disabledOrBypassedModules.some((m) => m.includes('aci_dual_reading_layer'))
  );
});

// Test 4: shouldApplySignatureDossierFormat respects Admin overrides
runTest('4. shouldApplySignatureDossierFormat applies by default and preserves custom Admin non-dossier overrides', () => {
  assert.equal(shouldApplySignatureDossierFormat({ outputFormatSlug: null, outputFormatBody: null }), true);
  assert.equal(shouldApplySignatureDossierFormat({ outputFormatSlug: 'elegant_structured_dossier', outputFormatBody: 'Custom prose guidance.' }), true);
  assert.equal(shouldApplySignatureDossierFormat({ outputFormatSlug: 'custom_brief', outputFormatBody: '' }), true);
  assert.equal(shouldApplySignatureDossierFormat({ outputFormatSlug: 'compact_executive_memo', outputFormatBody: 'Deliver 5 crisp bullet points.' }), false);
});

// Test 5: detectEditorialLeakWarnings flags internal jargon without touching prose or classical Jyotisha terms
runTest('5. detectEditorialLeakWarnings flags leaks and preserves legitimate classical Jyotisha terms', () => {
  const cleanJyotisha =
    'In Navamsa, Venus acts as Darakaraka during Venus Antardasha. Shadbala, Bhavabala, Ashtakavarga, Vimshottari Mahadasha, Mula Nakshatra Pada 1, Gandanta boundary conventions, Graha Drishti, and KP Sub-Lord remain valid classical references at 01:30 UTC.';
  assert.deepEqual(detectEditorialLeakWarnings(cleanJyotisha), []);

  const leaky =
    'Kernel K08 and Q03 plus T06 with AT02 show LOCO and LOMO divergence. The temporal engine relied on a fallback ephemeris to assign a deliverability rating and cross-clock survival. Timing headline: Venus rises. <<<SIMPLE_READING>>>';
  const originalSnapshot = leaky;
  const warnings = detectEditorialLeakWarnings(leaky);
  assert.equal(leaky, originalSnapshot); // Never mutates input!

  const tokens = new Set(warnings.map((w) => w.token));
  for (const expected of [
    'K01–K10',
    'Q01–Q08',
    'T01–T08',
    'AT01–AT08',
    'LOCO',
    'LOMO',
    'temporal engine',
    'fallback ephemeris',
    'deliverability rating',
    'cross-clock survival',
    'Timing headline:',
    '<<<SIMPLE_READING>>>',
  ]) {
    assert.ok(tokens.has(expected), `Expected leak warning for "${expected}"`);
  }
});

// Test 6: Translation chunking preserves semantic fence integrity on long two-layer reports
runTest('6. splitMarkdownIntoTranslationChunks preserves semantic fence integrity on long 6-chapter dossier', () => {
  const sixChapters = [
    '# Marriage Prospects & Timing (Vedic Sidereal)',
    '',
    'A calm introductory overview before Chapter 01.',
    '',
    makeRichChapter(1, 'Relational Foundation', 4, 5),
    '',
    makeRichChapter(2, 'Understanding the Timing', 4, 5),
    '',
    makeRichChapter(3, 'Navamsa Perspectives', 4, 5),
    '',
    makeRichChapter(4, 'Communication & Shared Values', 4, 5),
    '',
    makeRichChapter(5, 'Navigating Competing Influences', 4, 5),
    '',
    makeRichChapter(6, 'Scope of the Interpretation & Key Takeaways', 4, 5),
  ].join('\n');

  const chunks = splitMarkdownIntoTranslationChunks(sixChapters, 3800);
  assert.ok(chunks.length >= 4, `Expected multi-chunk split, got ${chunks.length}`);

  // No chunk may ever cut a fence tag marker in half.
  for (const [idx, chunk] of chunks.entries()) {
    assert.ok(!/:::[a-z]{0,3}$/m.test(chunk.replace(/:::\s*$/gm, '').replace(/:::(?:chapter|reading|foundations|timing|callout)\b/gi, '')), `Chunk ${idx} has suspicious partial fence`);
    const chapterOpens = (chunk.match(/^:::chapter\b/gim) || []).length;
    const chapterCloses = (chunk.match(/^:::\/chapter\s*$/gim) || []).length;
    assert.ok(chapterOpens <= 6 && chapterCloses <= 6);
  }

  // Reassembled chunks must parse back identically into all 6 chapters with both layers intact.
  const reassembled = chunks.join('\n\n');
  const reparsed = parseSignatureDossier(reassembled);
  assert.equal(reparsed.isStructured, true);
  assert.equal(reparsed.chapters.length, 6);
  for (const ch of reparsed.chapters) {
    assert.ok(ch.reading && ch.reading.body.length > 200, `Chapter ${ch.id} lost reading layer`);
    assert.ok(ch.foundations && ch.foundations.body.length > 200, `Chapter ${ch.id} lost foundations layer`);
  }
});

// Test 7: Long 6-chapter two-layer capacity & escalation audit check
runTest('7. Long 6-chapter two-layer report fits within capacity & escalation ceilings', () => {
  const longDossier = [
    '# Comprehensive Marriage Signature Dossier (Vedic Sidereal)',
    '',
    'Overview framing for a deep two-layer dossier.',
    '',
    ...Array.from({ length: 6 }, (_, i) => makeRichChapter(i + 1, `Chapter Theme ${i + 1}`, 12, 16)),
  ].join('\n');

  const approxChars = longDossier.length;
  const approxTokens = Math.ceil(approxChars / 4);
  assert.ok(approxTokens >= 10_000, `Expected >=10k simulated tokens, got ${approxTokens}`);

  // Confirm all 6 chapters and concluding chapter survive parsing cleanly.
  const parsed = parseSignatureDossier(longDossier);
  assert.equal(parsed.isStructured, true);
  assert.equal(parsed.chapters.length, 6);
  assert.equal(parsed.chapters[5].title, 'Chapter Theme 6');
  assert.equal(parsed.chapters[5].malformed, undefined);

  // Check real worker/schema budgets & escalation curves.
  assert.ok(DEFAULT_PRIMARY_SYNTHESIS_MAX_TOKENS >= 16_384);
  assert.ok(DEFAULT_COMPREHENSIVE_SYNTHESIS_MAX_TOKENS >= 24_576);
  assert.ok(DEFAULT_EDITORIAL_SYNTHESIS_MAX_TOKENS >= 16_384);
  assert.ok(SYNTHESIS_ADAPTIVE_CEILING >= 32_768);

  const deepSeekEscalated = computeEscalatedSynthesisMaxTokens(
    DEFAULT_COMPREHENSIVE_SYNTHESIS_MAX_TOKENS,
    clampTokenBudgetToModel(SYNTHESIS_ADAPTIVE_CEILING, 'deepseek/deepseek-v4.1-flash-1017', SYNTHESIS_ADAPTIVE_CEILING).effectiveTokens
  );
  assert.equal(deepSeekEscalated, 32_768);
  assert.ok(approxTokens < DEFAULT_COMPREHENSIVE_SYNTHESIS_MAX_TOKENS);

  const gpt4oClamped = clampTokenBudgetToModel(
    DEFAULT_COMPREHENSIVE_SYNTHESIS_MAX_TOKENS,
    'openai/gpt-4o',
    SYNTHESIS_ADAPTIVE_CEILING
  );
  assert.equal(gpt4oClamped.effectiveTokens, 16_384);
  assert.equal(gpt4oClamped.clampedByModel, true);

  const editorialEscalated = computeEscalatedSynthesisMaxTokens(
    DEFAULT_EDITORIAL_SYNTHESIS_MAX_TOKENS,
    SYNTHESIS_ADAPTIVE_CEILING
  );
  assert.equal(editorialEscalated, 24_576);
});

// Test 8: Static purity check (0 node:* imports inside lib/signatureDossier.ts)
runTest('8. lib/signatureDossier.ts has zero node:* or bare Node built-in imports', () => {
  const filePath = path.resolve(process.cwd(), 'lib/signatureDossier.ts');
  const src = fs.readFileSync(filePath, 'utf8');
  assert.equal(/\bfrom\s+['"]node:/.test(src), false, 'Found forbidden node:* import');
  assert.equal(/\bimport\s+['"]node:/.test(src), false, 'Found forbidden node:* side-effect import');
  assert.equal(
    /\bfrom\s+['"](?:fs|path|crypto|http|https|os|url|stream|buffer|util|child_process)['"]/.test(src),
    false,
    'Found forbidden bare Node built-in import'
  );
});

console.log(`\n[verifySignatureDossier] Completed: ${passed} passed, ${failed} failed.\n`);
if (failed > 0) {
  process.exit(1);
}
