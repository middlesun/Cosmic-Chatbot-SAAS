import assert from 'node:assert/strict';
import zlib from 'node:zlib';
import { PDFArray, PDFDict, PDFDocument, PDFName, PDFRawStream, PDFString } from 'pdf-lib';
import {
  PDF_FOOTER_LINK_URL,
  PdfUnsupportedScriptError,
  detectUnsupportedPdfScript,
  generateReportPdfBuffer,
} from '../server/services/pdfGenerator';

function decodePdfStreamText(rawStream: string): string {
  const parts: string[] = [rawStream];
  // Decode PDF hex strings <...> produced by pdf-lib StandardFonts
  const hexMatches = rawStream.match(/<[0-9A-Fa-f]{2,}>/g) || [];
  for (const hm of hexMatches) {
    const hex = hm.slice(1, -1);
    if (hex.length % 2 === 0) {
      parts.push(Buffer.from(hex, 'hex').toString('latin1'));
    }
  }
  return parts.join('\n');
}

function extractPdfTextAndStreams(pdfDoc: PDFDocument): string {
  const chunks: string[] = [];
  for (const [, obj] of pdfDoc.context.enumerateIndirectObjects()) {
    if (obj instanceof PDFRawStream) {
      const raw = obj.getContents();
      const filter = obj.dict.get(PDFName.of('Filter'));
      const isFlate =
        filter?.toString() === '/FlateDecode' ||
        (filter instanceof PDFArray &&
          filter.asArray().some((item) => item.toString() === '/FlateDecode'));
      if (isFlate) {
        try {
          chunks.push(decodePdfStreamText(zlib.inflateSync(Buffer.from(raw)).toString('latin1')));
          continue;
        } catch {
          // fall through to raw decode
        }
      }
      chunks.push(decodePdfStreamText(Buffer.from(raw).toString('latin1')));
    }
  }
  return chunks.join('\n');
}

function collectPageAnnotations(pdfDoc: PDFDocument, pageIndex: number): PDFDict[] {
  const page = pdfDoc.getPages()[pageIndex];
  const annots = page.node.get(PDFName.of('Annots'));
  if (!(annots instanceof PDFArray)) return [];
  const results: PDFDict[] = [];
  for (const item of annots.asArray()) {
    const resolved = pdfDoc.context.lookup(item);
    if (resolved instanceof PDFDict) results.push(resolved);
  }
  return results;
}

async function run() {
  let passed = 0;
  const check = async (name: string, fn: () => Promise<void> | void) => {
    await fn();
    passed++;
    console.log(`PASS: ${name}`);
  };

  // 1. Structured multi-chapter two-layer dossier PDF
  const structuredMarkdown = `# Marriage & Partnership Timing

A concise opening note on approaching partnership themes with *patience* and **grounded agency**.

:::chapter id="chapter-timing" number="01" title="Relationship Timing & Windows" subtitle="Key seasons ahead"
:::reading headline="A steadier season for mutual commitment"
Across the next few years, your relationship themes move toward greater **consistency** and emotional honesty. Rather than forcing rapid decisions, steady effort builds lasting trust.

> Good timing supports wise choices; it never replaces real-world dialogue.

- Prioritize clear expectations in early conversations.
- Allow shared routines to prove reliability over time.
:::/reading
:::timing label="Jupiter Mahadasha" tier="mahadasha" start="2020-01-01" end="2036-01-01" sub_label="Venus Antardasha" sub_start="2025-06-01" sub_end="2028-02-01"
A supportive long-term backdrop for partnership maturity and shared values.
:::/timing
:::foundations title="Dasha & Seventh House Analysis"
The classical **Navamsa (D9)** and seventh-house lord placements show constructive support alongside Saturnine discipline. Note traditional terms such as Mahādaśā, Navāṁśa, Ṣaḍbala, and Śani transliterate cleanly.

| Period | Primary Theme | Practical Focus |
| --- | --- | --- |
| 2025-2026 | Emotional clarity | Shared expectations |
| 2026-2028 | Deeper commitment | Long-term planning |
:::/foundations
:::callout title="Practical reflection" tone="guidance"
Real-world communication, safety, and mutual respect always outweigh astrological timing notes.
:::/callout
:::/chapter

:::chapter id="chapter-patterns" number="02" title="Emotional Patterns & Compatibility"
:::reading headline="How closeness becomes durable"
Partnership thrives when warmth is matched by dependable follow-through and unhurried listening.
:::/reading
:::timing label="Missing date note" tier="highlight"
Qualitative timing reflection without fabricated dates.
:::/timing
:::foundations title="Moon, Venus & Relational Foundations"
Moon and Venus relationships highlight a preference for calm domestic rhythm and intellectual rapport.
:::/foundations
:::/chapter`;

  let structuredBuf: Buffer = Buffer.alloc(0);
  let structuredDoc!: PDFDocument;
  let structuredStreams = '';

  await check('Generates valid multi-page structured two-layer PDF', async () => {
    structuredBuf = await generateReportPdfBuffer({
      orderId: 'ord-phase3-test-1234',
      reportTitle: 'Marriage & Partnership Timing',
      category: 'Relationships · Vedic Astrology (Sidereal)',
      profileName: 'Aarav Sharma',
      birthSummary: '1992-05-14 08:30 · Mumbai, India',
      generatedAt: '2026-12-25T12:00:00.000Z',
      finalMarkdown: structuredMarkdown,
      disableRemoteArtwork: true,
      todayIso: '2026-12-25',
    });
    assert.ok(structuredBuf.byteLength > 4000, 'PDF buffer should be non-trivial');
    assert.equal(structuredBuf.subarray(0, 5).toString('ascii'), '%PDF-');
    structuredDoc = await PDFDocument.load(structuredBuf);
    assert.ok(structuredDoc.getPageCount() >= 2, 'Expected cover+Index page plus interior chapter pages');
    structuredStreams = extractPdfTextAndStreams(structuredDoc);
  });

  await check('PDF metadata and copy exclude legacy PRO / Multi-Pass / SIMPLE_READING strings', () => {
    assert.equal(structuredDoc.getAuthor(), 'CosmicCouncil');
    assert.equal(structuredDoc.getCreator(), 'CosmicCouncil');
    assert.ok(!/cosmic\s+council\s+pro/i.test(structuredStreams), 'Must not contain Cosmic Council PRO');
    assert.ok(!/multi[- ]?pass/i.test(structuredStreams), 'Must not expose Multi-Pass strategy');
    assert.ok(!structuredStreams.includes('<<<SIMPLE_READING>>>'), 'Must not leak SIMPLE_READING tag');
    assert.ok(!structuredStreams.includes('END_SIMPLE_READING'), 'Must not leak END_SIMPLE_READING tag');
  });

  await check('Includes truthful tradition subtitle and zero-padded XX / YY interior footer', () => {
    const total = structuredDoc.getPageCount();
    const pad = total >= 100 ? 3 : 2;
    const expectedPage2 = `${String(2).padStart(pad, '0')} / ${String(total).padStart(pad, '0')}`;
    assert.ok(structuredStreams.includes('Vedic Astrology'), 'Missing truthful tradition subtitle');
    assert.ok(structuredStreams.includes('Sidereal Zodiac'), 'Missing Sidereal Zodiac subtitle');
    assert.ok(
      structuredStreams.includes(expectedPage2),
      `Expected zero-padded footer "${expectedPage2}" in PDF streams`
    );
    assert.ok(
      structuredStreams.includes('You are here'),
      'Expected You are here marker on active timing bar'
    );
  });

  await check('Includes real clickable URI annotations pointing to https://cosmiccouncil.chat on every page', () => {
    for (let i = 0; i < structuredDoc.getPageCount(); i++) {
      const annots = collectPageAnnotations(structuredDoc, i);
      const uriHits = annots.filter((dict) => {
        const action = dict.get(PDFName.of('A'));
        if (!(action instanceof PDFDict)) return false;
        const s = action.get(PDFName.of('S'));
        const uri = action.get(PDFName.of('URI'));
        return (
          s?.toString() === '/URI' &&
          uri instanceof PDFString &&
          uri.decodeText() === PDF_FOOTER_LINK_URL
        );
      });
      assert.ok(
        uriHits.length >= 1,
        `Page ${i + 1} missing clickable URI link annotation to ${PDF_FOOTER_LINK_URL}`
      );
    }
  });

  await check('Includes clickable internal GoTo Index links on Cover Page', () => {
    const coverAnnots = collectPageAnnotations(structuredDoc, 0);
    const goToCount = coverAnnots.filter((dict) => dict.get(PDFName.of('Dest')) instanceof PDFArray).length;
    assert.equal(goToCount, 2, 'Expected 2 clickable internal Index links for 2 chapters');
  });

  await check('Contains vector shading/path operators for parchment cards and timing bars', () => {
    assert.ok(structuredStreams.includes(' re'), 'Expected vector rectangle drawing commands');
    assert.ok(structuredStreams.includes(' c'), 'Expected curved path/circle drawing commands');
  });

  // 2. Legacy unstructured report with stray <<<SIMPLE_READING>>> markers
  await check('Legacy unstructured report renders cleanly with zero stray markers', async () => {
    const legacyMd = `<<<SIMPLE_READING>>>
Legacy opening interpretation that should render cleanly without raw tags.
<<<END_SIMPLE_READING>>>

## Overview
A grounded legacy summary section with **bold emphasis**.

## Next Twelve Months
A second legacy section containing <<<STRAY_CUSTOM_TAG>>> that must be stripped defensively.

| Window | Notes |
| --- | --- |
| Q1 | Steady progress |`;

    const buf = await generateReportPdfBuffer({
      orderId: 'ord-legacy-5678',
      reportTitle: 'Career Guidance Report',
      category: 'Career',
      profileName: 'Maya Patel',
      birthSummary: '1990-11-03 14:15 · London, UK',
      generatedAt: '2026-12-20T09:00:00.000Z',
      finalMarkdown: legacyMd,
      disableRemoteArtwork: true,
    });
    const doc = await PDFDocument.load(buf);
    const streams = extractPdfTextAndStreams(doc);
    assert.ok(doc.getPageCount() >= 2);
    assert.ok(!streams.includes('SIMPLE_READING'));
    assert.ok(!streams.includes('STRAY_CUSTOM_TAG'));
    assert.ok(!/cosmic\s+council\s+pro/i.test(streams));
    assert.ok(!/multi[- ]?pass/i.test(streams));
  });

  // 3. Translated Latin-script compatibility (Spanish/French/German accents)
  await check('Latin-script translated report (Spanish/French/German accents) is accepted and generates PDF', async () => {
    const latinMd = `:::chapter id="resumen" number="01" title="El Próximo Año"
:::reading headline="Un corazón más sereno"
Durante este año, tu intuición y tus decisiones prácticas trabajan con mayor armonía. Café, élan, Übung y Straße también se renderizan correctamente.
:::/reading
:::foundations title="Fundamentos astrológicos"
Los períodos planetarios favorecen la constancia y la claridad emocional.
:::/foundations
:::/chapter`;
    const checkRes = detectUnsupportedPdfScript(latinMd);
    assert.equal(checkRes.supported, true);
    const buf = await generateReportPdfBuffer({
      orderId: 'ord-es-9999',
      reportTitle: 'Informe de Relaciones',
      category: 'Relationships',
      profileName: 'Elena Ruiz',
      birthSummary: '1994-03-19 10:00 · Madrid, Spain',
      generatedAt: '2026-12-25T10:00:00.000Z',
      finalMarkdown: latinMd,
      languageCode: 'es',
      languageName: 'Spanish',
      disableRemoteArtwork: true,
    });
    assert.ok(buf.byteLength > 3000);
    const doc = await PDFDocument.load(buf);
    assert.ok(doc.getPageCount() >= 2);
  });

  // 4. Non-Latin script safety (Devanagari, Arabic, CJK)
  await check('Non-Latin scripts are honestly flagged and rejected instead of emitting tofu glyphs', async () => {
    const hindi = 'यह आपके आने वाले वर्ष का विस्तृत ज्योतिषीय विश्लेषण है और इसमें कई महत्वपूर्ण चरण शामिल हैं।';
    const arabic = 'هذا تحليل فلكي مفصل للعام القادم يتضمن العديد من المراحل المهمة للعلاقات والعمل.';
    const cjk = '这是您未来一年的详细占星分析报告，涵盖感情、事业以及重要的人生时间窗口。';

    const hiRes = detectUnsupportedPdfScript(hindi);
    assert.equal(hiRes.supported, false);
    assert.ok(hiRes.detectedScripts.includes('Devanagari'));

    const arRes = detectUnsupportedPdfScript(arabic);
    assert.equal(arRes.supported, false);
    assert.ok(arRes.detectedScripts.includes('Arabic'));

    const cjkRes = detectUnsupportedPdfScript(cjk);
    assert.equal(cjkRes.supported, false);
    assert.ok(cjkRes.detectedScripts.includes('CJK'));

    await assert.rejects(
      () =>
        generateReportPdfBuffer({
          orderId: 'ord-hi-0001',
          reportTitle: 'Marriage Report',
          category: 'Relationships',
          profileName: 'Riya',
          birthSummary: '1995-07-02 06:00 · Delhi, India',
          generatedAt: '2026-12-25T10:00:00.000Z',
          finalMarkdown: hindi,
          disableRemoteArtwork: true,
        }),
      (err: unknown) => err instanceof PdfUnsupportedScriptError && err.code === 'PDF_SCRIPT_UNSUPPORTED'
    );
  });

  // 5. Invalid cover artwork bytes never crash PDF generation
  await check('Gracefully falls back to solid Warm Obsidian cover if artwork bytes are invalid', async () => {
    const buf = await generateReportPdfBuffer({
      orderId: 'ord-badimg-0002',
      reportTitle: 'Annual Forecast',
      category: 'General',
      profileName: 'Dev',
      birthSummary: '1991-01-20 12:00 · Bengaluru, India',
      generatedAt: '2026-12-25T10:00:00.000Z',
      finalMarkdown: '## Overview\n\nValid body text even with broken artwork bytes.',
      coverImageBytes: new Uint8Array([1, 2, 3, 4, 5]),
    });
    const doc = await PDFDocument.load(buf);
    assert.ok(doc.getPageCount() >= 2);
  });

  console.log(`\nVERIFY_SIGNATURE_DOSSIER_PDF: ${passed} passed, 0 failed`);
}

run().catch((err) => {
  console.error('VERIFY_SIGNATURE_DOSSIER_PDF FAILED:', err);
  process.exit(1);
});
