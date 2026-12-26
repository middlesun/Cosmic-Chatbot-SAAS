import {
  PDFArray,
  PDFDocument,
  PDFName,
  PDFNumber,
  PDFString,
  StandardFonts,
  rgb,
  type PDFFont,
  type PDFImage,
  type PDFPage,
} from 'pdf-lib';
import {
  buildDossierIndex,
  parseSignatureDossier,
  stripRawFormattingMarkers,
  type DossierCalloutBlock,
  type DossierChapter,
  type DossierTimingBlock,
} from '../../lib/signatureDossier';
import { getSupabaseImageUrl, type MigratedSrcImageFilename } from '../../lib/supabaseAssets';

/**
 * CosmicCouncil — Signature Dossier PDF Generator
 *
 * Typography rationale:
 * - No local licensed, subsetted Recoleta `.ttf`/`.otf` asset exists in the repo, and
 *   `@pdf-lib/fontkit` is not installed. Bundling full external fonts would bloat the
 *   Cloudflare Workers (`workerd`) bundle and threaten the 128 MB isolate memory ceiling.
 * - We therefore use a refined editorial `StandardFonts` pairing (`TimesRomanBold` /
 *   `TimesRomanItalic` / `TimesRoman` for display, chapter titles & bespoke headlines;
 *   `Helvetica` / `HelveticaBold` / `HelveticaOblique` for clean modern body copy & UI
 *   metadata) with generous sizing (10.5pt body / 15.5pt leading) and Aged Brass hairlines.
 *
 * Domain note:
 * - Per explicit product instruction, footer URI hyperlink annotations point to
 *   `https://cosmiccouncil.chat` (canonical codebase config also references
 *   `cosmiccouncil.pro`; domain consolidation remains a founder decision).
 */

export const PDF_FOOTER_LINK_LABEL = 'CosmicCouncil';
export const PDF_FOOTER_LINK_URL = 'https://cosmiccouncil.chat';

const MAX_REMOTE_ARTWORK_BYTES = 700_000;
const REMOTE_ARTWORK_TIMEOUT_MS = 2500;

export interface ReportPdfInput {
  orderId: string;
  reportTitle: string;
  category: string;
  profileName: string;
  birthSummary: string;
  generatedAt: string;
  finalMarkdown: string;
  /** Optional explicit zodiac/system subtitle (defaults honestly based on category). */
  traditionLabel?: string;
  /** Optional language code for translated PDFs (e.g., 'es', 'fr', 'de'). */
  languageCode?: string;
  /** Optional human language label (e.g., 'Spanish'). */
  languageName?: string;
  /** Optional pre-fetched JPEG/PNG bytes for the cover backdrop. */
  coverImageBytes?: Uint8Array;
  /** Set true to skip remote cover artwork fetch (useful for offline tests). */
  disableRemoteArtwork?: boolean;
  /** Optional override for current ISO date YYYY-MM-DD (deterministic timing tests). */
  todayIso?: string;
}

export interface PdfScriptSupportResult {
  supported: boolean;
  detectedScripts: string[];
  nonLatinCount: number;
  message?: string;
}

const NON_LATIN_SCRIPT_PATTERNS: ReadonlyArray<{ name: string; regex: RegExp }> = [
  { name: 'Devanagari', regex: /[\u0900-\u097F]/g },
  { name: 'Bengali', regex: /[\u0980-\u09FF]/g },
  { name: 'Gurmukhi', regex: /[\u0A00-\u0A7F]/g },
  { name: 'Gujarati', regex: /[\u0A80-\u0AFF]/g },
  { name: 'Odia', regex: /[\u0B00-\u0B7F]/g },
  { name: 'Tamil', regex: /[\u0B80-\u0BFF]/g },
  { name: 'Telugu', regex: /[\u0C00-\u0C7F]/g },
  { name: 'Kannada', regex: /[\u0C80-\u0CFF]/g },
  { name: 'Malayalam', regex: /[\u0D00-\u0D7F]/g },
  { name: 'Thai', regex: /[\u0E00-\u0E7F]/g },
  { name: 'Arabic', regex: /[\u0600-\u06FF\u0750-\u077F\u08A0-\u08FF]/g },
  { name: 'Hebrew', regex: /[\u0590-\u05FF]/g },
  { name: 'Cyrillic', regex: /[\u0400-\u04FF]/g },
  { name: 'Greek', regex: /[\u0370-\u03FF]/g },
  { name: 'CJK', regex: /[\u4E00-\u9FFF\u3400-\u4DBF]/g },
  { name: 'Japanese', regex: /[\u3040-\u30FF]/g },
  { name: 'Hangul', regex: /[\uAC00-\uD7AF\u1100-\u11FF]/g },
];

/**
 * Detects whether markdown contains significant non-Latin script text that pdf-lib
 * StandardFonts (WinAnsi encoding) cannot render without blank/tofu glyphs.
 * Transliterated Sanskrit/IAST Latin diacritics are NOT flagged — they transliterate cleanly.
 */
export function detectUnsupportedPdfScript(text: string): PdfScriptSupportResult {
  const sample = stripRawFormattingMarkers(text || '').cleaned;
  if (!sample) {
    return { supported: true, detectedScripts: [], nonLatinCount: 0 };
  }

  let totalNonLatin = 0;
  const detectedScripts: string[] = [];

  for (const entry of NON_LATIN_SCRIPT_PATTERNS) {
    const matches = sample.match(entry.regex);
    if (matches && matches.length > 0) {
      totalNonLatin += matches.length;
      if (matches.length >= 4) {
        detectedScripts.push(entry.name);
      }
    }
  }

  const latinLetters = (sample.match(/[A-Za-z\u00C0-\u024F]/g) || []).length;
  const totalLetters = latinLetters + totalNonLatin;
  const ratio = totalLetters > 0 ? totalNonLatin / totalLetters : 0;

  // Reject genuine non-Latin editions while tolerating occasional isolated symbols/glyphs
  // inside predominantly English/Latin dossiers.
  if (totalNonLatin >= 16 || (totalNonLatin >= 6 && ratio >= 0.08)) {
    const scriptLabel =
      detectedScripts.length > 0 ? detectedScripts.slice(0, 3).join(', ') : 'non-Latin';
    return {
      supported: false,
      detectedScripts,
      nonLatinCount: totalNonLatin,
      message: `PDF download currently supports Latin-script editions only. This edition uses ${scriptLabel} script, which cannot be faithfully rendered with our lightweight PDF fonts. Please read or print this language edition in the web reader, or download the English PDF.`,
    };
  }

  return { supported: true, detectedScripts: [], nonLatinCount: totalNonLatin };
}

export class PdfUnsupportedScriptError extends Error {
  readonly code = 'PDF_SCRIPT_UNSUPPORTED';
  readonly detectedScripts: string[];

  constructor(result: PdfScriptSupportResult) {
    super(
      result.message ||
        'PDF download currently supports Latin-script editions only. Please use the web reader for this language.'
    );
    this.name = 'PdfUnsupportedScriptError';
    this.detectedScripts = result.detectedScripts;
  }
}

/**
 * Deterministic Life Portrait cover artwork lookup matching the web reader.
 */
const RELATIONSHIP_ARTWORK: readonly MigratedSrcImageFilename[] = [
  'lp_wash_dusk_romantic_1797859230252.jpg',
  'lp_wash_plum_romantic_1797859228906.jpg',
  'lp_venus_v3_1797538049360.jpg',
  'lp_moon_v3_1797537805119.jpg',
];
const CAREER_ARTWORK: readonly MigratedSrcImageFilename[] = [
  'lp_sun_v3_1797537802444.jpg',
  'lp_saturn_v3_1797538473063.jpg',
  'lp_mars_v3_1797537804885.jpg',
];
const WEALTH_ARTWORK: readonly MigratedSrcImageFilename[] = [
  'lp_jupiter_v3_1797538050258.jpg',
  'lp_mercury_v3_1797538048082.jpg',
];
const FAMILY_ARTWORK: readonly MigratedSrcImageFilename[] = [
  'lp_moon_v3_1797537805119.jpg',
  'lp_jupiter_v3_1797538050258.jpg',
  'lp_wash_teal_romantic_1797859227770.jpg',
];
const GENERAL_ARTWORK: readonly MigratedSrcImageFilename[] = [
  'lp_sun_v4_1797538472054.jpg',
  'lp_saturn_v3_1797538473063.jpg',
  'lp_rahu_v3_1797538474240.jpg',
  'lp_ketu_v3_1797538473423.jpg',
  'lp_wash_indigo_romantic_1797859227267.jpg',
];

function stableStringHash(input: string): number {
  let hash = 2166136261;
  for (let i = 0; i < input.length; i++) {
    hash ^= input.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  return Math.abs(hash >>> 0);
}

function resolveCoverArtworkUrl(category: string, reportTitle: string, orderId: string): string {
  const combined = `${category} ${reportTitle}`.toLowerCase();
  let pool: readonly MigratedSrcImageFilename[] = GENERAL_ARTWORK;
  if (/marriage|married|love|relationship|partner|spouse|compatib|synastry/.test(combined)) {
    pool = RELATIONSHIP_ARTWORK;
  } else if (/career|business|profession|calling|work|leadership|authority|vocation/.test(combined)) {
    pool = CAREER_ARTWORK;
  } else if (/wealth|finance|financial|money|prosperity|cashflow/.test(combined)) {
    pool = WEALTH_ARTWORK;
  } else if (/child|parent|family|wellbeing|health/.test(combined)) {
    pool = FAMILY_ARTWORK;
  }
  const key = `${category}|${reportTitle}|${orderId}`;
  return getSupabaseImageUrl(pool[stableStringHash(key) % pool.length]);
}

async function fetchBoundedCoverArtwork(url: string): Promise<Uint8Array | null> {
  if (typeof fetch !== 'function') return null;
  const controller = typeof AbortController !== 'undefined' ? new AbortController() : null;
  const timer = controller
    ? setTimeout(() => {
        try {
          controller.abort();
        } catch {
          // ignore abort errors
        }
      }, REMOTE_ARTWORK_TIMEOUT_MS)
    : null;

  try {
    const response = await fetch(url, {
      signal: controller?.signal,
    });
    if (!response.ok) return null;
    const lenHeader = Number(response.headers.get('content-length') || '0');
    if (lenHeader > MAX_REMOTE_ARTWORK_BYTES) return null;
    const buf = new Uint8Array(await response.arrayBuffer());
    if (buf.byteLength === 0 || buf.byteLength > MAX_REMOTE_ARTWORK_BYTES) return null;
    return buf;
  } catch {
    return null;
  } finally {
    if (timer) clearTimeout(timer);
  }
}

async function embedCoverImageSafely(
  pdfDoc: PDFDocument,
  bytes: Uint8Array
): Promise<PDFImage | null> {
  try {
    // Check magic bytes so content-type mismatches never crash embedding
    const isJpeg = bytes.length >= 3 && bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff;
    const isPng =
      bytes.length >= 8 &&
      bytes[0] === 0x89 &&
      bytes[1] === 0x50 &&
      bytes[2] === 0x4e &&
      bytes[3] === 0x47;
    if (isJpeg) return await pdfDoc.embedJpg(bytes);
    if (isPng) return await pdfDoc.embedPng(bytes);
    return null;
  } catch {
    return null;
  }
}

/**
 * Normalizes punctuation and IAST Sanskrit / Latin-extended diacritics so StandardFonts
 * (WinAnsi) render clean readable text with zero crashes in Node or Cloudflare Workers.
 */
function toWinAnsiSafe(text: string): string {
  const normalized = String(text || '')
    .replace(/[\u2018\u2019\u201B\u2032]/g, "'")
    .replace(/[\u201C\u201D\u2033]/g, '"')
    .replace(/[\u2013\u2014\u2212]/g, '-')
    .replace(/\u2026/g, '...')
    .replace(/[\u2022\u2023\u25E6\u2043]/g, '-')
    .replace(/\u2192/g, '->')
    .replace(/\u2190/g, '<-')
    .replace(/\u2194/g, '<->')
    .replace(/\u00A0/g, ' ')
    .replace(/\u200B|\u200C|\u200D|\uFEFF/g, '')
    // IAST Sanskrit / Latin-extended transliteration map -> ASCII fallback only outside WinAnsi
    .replace(/[āăą]/g, 'a')
    .replace(/[ĀĂĄ]/g, 'A')
    .replace(/[īĭį]/g, 'i')
    .replace(/[ĪĬĮ]/g, 'I')
    .replace(/[ūŭů]/g, 'u')
    .replace(/[ŪŬŮ]/g, 'U')
    .replace(/[ēĕėę]/g, 'e')
    .replace(/[ĒĔĖĘ]/g, 'E')
    .replace(/[ōŏő]/g, 'o')
    .replace(/[ŌŎŐ]/g, 'O')
    .replace(/[śşš]/g, 's')
    .replace(/[ŚŞŠ]/g, 'S')
    .replace(/[ṣ]/g, 's')
    .replace(/[Ṣ]/g, 'S')
    .replace(/[ṇńň]/g, 'n')
    .replace(/[ṆŃŇ]/g, 'N')
    .replace(/[ṭţť]/g, 't')
    .replace(/[ṬŢŤ]/g, 'T')
    .replace(/[ḍď]/g, 'd')
    .replace(/[ḌĎ]/g, 'D')
    .replace(/[ṛṝŕř]/g, 'r')
    .replace(/[ṚṜŔŘ]/g, 'R')
    .replace(/[ḷḹł]/g, 'l')
    .replace(/[ŁḶḸ]/g, 'L')
    .replace(/[ṃṁ]/g, 'm')
    .replace(/[ṂṀ]/g, 'M')
    .replace(/[ḥ]/g, 'h')
    .replace(/[Ḥ]/g, 'H')
    .replace(/[ṅ]/g, 'n')
    .replace(/[Ṅ]/g, 'N')
    .replace(/[ćč]/g, 'c')
    .replace(/[ĆČ]/g, 'C')
    .replace(/[źżž]/g, 'z')
    .replace(/[ŹŻŽ]/g, 'Z')
    .replace(/[^\x20-\x7E\xA0-\xFF]/g, '');
  return normalized;
}

function stripInlineMarkdown(text: string): string {
  return text
    .replace(/\*\*(.+?)\*\*/g, '$1')
    .replace(/__(.+?)__/g, '$1')
    .replace(/(^|[\s(])\*(?!\s)(.+?)(?<!\s)\*(?=[\s).,;:!?]|$)/g, '$1$2')
    .replace(/`([^`]+)`/g, '$1')
    .replace(/\[([^\]]+)\]\([^)]+\)/g, '$1')
    .replace(/\s+/g, ' ')
    .trim();
}

function sanitizeCustomerLabel(text: string): string {
  return text
    .replace(/\bcosmic\s+council\s+pro\b/gi, 'CosmicCouncil')
    .replace(/\bmulti[- ]?pass\s+sidereal\s+lahiri\s+synthesis\b/gi, 'Vedic Astrology · Sidereal Zodiac')
    .replace(/\s+/g, ' ')
    .trim();
}

function cleanCategoryEyebrow(rawCategory: string): string {
  const cleaned = sanitizeCustomerLabel(rawCategory || 'Signature Dossier');
  // Strip redundant appended "· Vedic Astrology (Sidereal)" so eyebrow stays crisp
  const primary = cleaned.split(/\s*[·|]\s*/)[0]?.trim();
  return primary || 'Signature Dossier';
}

function resolveTraditionSubtitle(input: ReportPdfInput): string {
  if (input.traditionLabel && input.traditionLabel.trim()) {
    return sanitizeCustomerLabel(input.traditionLabel.trim());
  }
  const combined = `${input.category || ''} ${input.reportTitle || ''}`.toLowerCase();
  if (/western|tropical/.test(combined)) {
    return 'Western Astrology · Tropical Zodiac';
  }
  return 'Vedic Astrology · Sidereal Zodiac';
}

function formatIsoDateShort(iso: string | null): string | null {
  if (!iso || !/^\d{4}-\d{2}-\d{2}$/.test(iso)) return null;
  const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  const [y, m, d] = iso.split('-').map(Number);
  if (m < 1 || m > 12 || d < 1 || d > 31) return null;
  return `${d} ${months[m - 1]} ${y}`;
}

function formatTimingTierLabel(tier: DossierTimingBlock['tier']): string {
  switch (tier) {
    case 'mahadasha':
      return 'MAJOR CHAPTER';
    case 'antardasha':
      return 'ACTIVE SUB-CHAPTER';
    case 'pratyantardasha':
      return 'FOCUSED PHASE';
    default:
      return 'TIMING WINDOW';
  }
}

function parseUtcMidnightMs(iso: string | null): number | null {
  if (!iso || !/^\d{4}-\d{2}-\d{2}$/.test(iso)) return null;
  const [y, m, d] = iso.split('-').map(Number);
  const ms = Date.UTC(y, m - 1, d);
  return Number.isFinite(ms) ? ms : null;
}

function formatPaddedPagePair(pageNum: number, totalPages: number): string {
  const padWidth = totalPages >= 100 ? 3 : 2;
  return `${String(pageNum).padStart(padWidth, '0')} / ${String(totalPages).padStart(padWidth, '0')}`;
}

function formatPaddedPageNumber(pageNum: number, totalPages: number): string {
  const padWidth = totalPages >= 100 ? 3 : 2;
  return String(pageNum).padStart(padWidth, '0');
}

type FontStyle = 'normal' | 'bold' | 'italic';

interface StyledWord {
  text: string;
  style: FontStyle;
}

function parseInlineRuns(raw: string): StyledWord[] {
  const safeInput = stripRawFormattingMarkers(raw || '').cleaned
    .replace(/`([^`]+)`/g, '$1')
    .replace(/\[([^\]]+)\]\([^)]+\)/g, '$1');

  const words: StyledWord[] = [];
  const tokenRegex = /(\*\*[^*]+\*\*|__[^_]+__|\*(?!\s)[^*\n]+?(?<!\s)\*)/g;
  let lastIndex = 0;

  const pushSegment = (segment: string, style: FontStyle) => {
    const clean = toWinAnsiSafe(segment);
    for (const part of clean.split(/\s+/)) {
      if (part) words.push({ text: part, style });
    }
  };

  let match: RegExpExecArray | null;
  while ((match = tokenRegex.exec(safeInput)) !== null) {
    if (match.index > lastIndex) {
      pushSegment(safeInput.slice(lastIndex, match.index), 'normal');
    }
    const token = match[0];
    if ((token.startsWith('**') && token.endsWith('**')) || (token.startsWith('__') && token.endsWith('__'))) {
      pushSegment(token.slice(2, -2), 'bold');
    } else if (token.startsWith('*') && token.endsWith('*')) {
      pushSegment(token.slice(1, -1), 'italic');
    } else {
      pushSegment(token, 'normal');
    }
    lastIndex = match.index + token.length;
  }

  if (lastIndex < safeInput.length) {
    pushSegment(safeInput.slice(lastIndex), 'normal');
  }
  return words;
}

function pickStyledFont(
  style: FontStyle,
  normal: PDFFont,
  bold: PDFFont,
  italic: PDFFont
): PDFFont {
  if (style === 'bold') return bold;
  if (style === 'italic') return italic;
  return normal;
}

function wrapStyledWords(
  words: StyledWord[],
  normal: PDFFont,
  bold: PDFFont,
  italic: PDFFont,
  fontSize: number,
  maxWidth: number
): StyledWord[][] {
  if (words.length === 0) return [];
  const spaceW = normal.widthOfTextAtSize(' ', fontSize);
  const lines: StyledWord[][] = [];
  let current: StyledWord[] = [];
  let currentW = 0;

  for (const word of words) {
    const f = pickStyledFont(word.style, normal, bold, italic);
    const w = f.widthOfTextAtSize(word.text, fontSize);
    if (current.length === 0) {
      current.push(word);
      currentW = w;
    } else if (currentW + spaceW + w <= maxWidth) {
      current.push(word);
      currentW += spaceW + w;
    } else {
      lines.push(current);
      current = [word];
      currentW = w;
    }
  }
  if (current.length > 0) lines.push(current);
  return lines;
}

function wrapPlainLines(
  text: string,
  font: PDFFont,
  fontSize: number,
  maxWidth: number
): string[] {
  const safe = toWinAnsiSafe(text);
  const words = safe.split(/\s+/).filter(Boolean);
  if (words.length === 0) return [];
  const lines: string[] = [];
  let current = words[0];
  for (let i = 1; i < words.length; i++) {
    const candidate = `${current} ${words[i]}`;
    if (font.widthOfTextAtSize(candidate, fontSize) <= maxWidth) {
      current = candidate;
    } else {
      lines.push(current);
      current = words[i];
    }
  }
  lines.push(current);
  return lines;
}

/**
 * Rounded rectangle SVG path centered inside PDF coordinate space (drawn with bottom-left origin).
 * `drawSvgPath` expects y-down coordinates relative to its `(x, y)` top-left anchor.
 */
function buildRoundedRectSvgPath(width: number, height: number, radius: number): string {
  const r = Math.max(0, Math.min(radius, width / 2, height / 2));
  return [
    `M ${r} 0`,
    `L ${width - r} 0`,
    `Q ${width} 0 ${width} ${r}`,
    `L ${width} ${height - r}`,
    `Q ${width} ${height} ${width - r} ${height}`,
    `L ${r} ${height}`,
    `Q 0 ${height} 0 ${height - r}`,
    `L 0 ${r}`,
    `Q 0 0 ${r} 0`,
    'Z',
  ].join(' ');
}

function appendAnnotation(pdfDoc: PDFDocument, page: PDFPage, annotDict: Record<string, unknown>): void {
  const ref = pdfDoc.context.register(pdfDoc.context.obj(annotDict));
  const existing = page.node.get(PDFName.of('Annots'));
  if (existing instanceof PDFArray) {
    existing.push(ref);
  } else {
    page.node.set(PDFName.of('Annots'), pdfDoc.context.obj([ref]));
  }
}

function addUriLinkAnnotation(
  pdfDoc: PDFDocument,
  page: PDFPage,
  rect: [number, number, number, number],
  uri: string
): void {
  appendAnnotation(pdfDoc, page, {
    Type: 'Annot',
    Subtype: 'Link',
    Rect: rect,
    Border: [0, 0, 0],
    A: {
      Type: 'Action',
      S: 'URI',
      URI: PDFString.of(uri),
    },
  });
}

function addInternalGoToAnnotation(
  pdfDoc: PDFDocument,
  sourcePage: PDFPage,
  rect: [number, number, number, number],
  targetPage: PDFPage,
  targetTopY: number
): void {
  const dest = PDFArray.withContext(pdfDoc.context);
  dest.push(targetPage.ref);
  dest.push(PDFName.of('XYZ'));
  dest.push(pdfDoc.context.obj(null));
  dest.push(PDFNumber.of(Math.round(targetTopY)));
  dest.push(pdfDoc.context.obj(null));

  appendAnnotation(pdfDoc, sourcePage, {
    Type: 'Annot',
    Subtype: 'Link',
    Rect: rect,
    Border: [0, 0, 0],
    Dest: dest,
  });
}

/**
 * Removes a leading H1 from preamble if it duplicates the cover report title.
 */
function stripDuplicateLeadingTitle(preamble: string, reportTitle: string): string {
  const norm = (s: string) =>
    stripInlineMarkdown(s)
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, ' ')
      .trim();
  const titleNorm = norm(reportTitle);
  const lines = preamble.replace(/\r\n/g, '\n').split('\n');
  let i = 0;
  while (i < lines.length && !lines[i].trim()) i++;
  if (i < lines.length && /^#\s+/.test(lines[i].trim())) {
    const headingNorm = norm(lines[i].trim().replace(/^#\s+/, ''));
    if (
      headingNorm &&
      titleNorm &&
      (headingNorm === titleNorm ||
        headingNorm.includes(titleNorm) ||
        titleNorm.includes(headingNorm))
    ) {
      lines.splice(i, 1);
      while (i < lines.length && !lines[i].trim()) lines.splice(i, 1);
      return lines.join('\n').trim();
    }
  }
  return preamble.trim();
}

type MdBlock =
  | { kind: 'hr' }
  | { kind: 'heading'; level: 1 | 2 | 3 | 4; text: string }
  | { kind: 'quote'; text: string }
  | { kind: 'list_item'; marker: string; text: string }
  | { kind: 'table'; headers: string[]; rows: string[][] }
  | { kind: 'paragraph'; text: string };

function parseMarkdownBlocks(raw: string): MdBlock[] {
  const cleaned = stripRawFormattingMarkers(raw || '').cleaned;
  const lines = cleaned.replace(/\r\n/g, '\n').split('\n');
  const blocks: MdBlock[] = [];
  let i = 0;

  while (i < lines.length) {
    const line = lines[i].trim();
    if (!line) {
      i++;
      continue;
    }

    if (line === '---' || line === '***' || line === '___') {
      blocks.push({ kind: 'hr' });
      i++;
      continue;
    }

    const headingMatch = line.match(/^(#{1,4})\s+(.+)$/);
    if (headingMatch) {
      blocks.push({
        kind: 'heading',
        level: headingMatch[1].length as 1 | 2 | 3 | 4,
        text: stripInlineMarkdown(headingMatch[2]),
      });
      i++;
      continue;
    }

    if (line.startsWith('>')) {
      const qLines: string[] = [];
      while (i < lines.length && lines[i].trim().startsWith('>')) {
        qLines.push(lines[i].trim().replace(/^>\s?/, ''));
        i++;
      }
      blocks.push({ kind: 'quote', text: qLines.join(' ').trim() });
      continue;
    }

    if (line.startsWith('|')) {
      const rawTable: string[] = [];
      while (i < lines.length && lines[i].trim().startsWith('|')) {
        rawTable.push(lines[i].trim());
        i++;
      }
      const parsedRows = rawTable
        .filter((r) => !/^\|[\s:|-]+\|$/.test(r))
        .map((r) =>
          r
            .split('|')
            .slice(1, r.endsWith('|') ? -1 : undefined)
            .map((c) => stripInlineMarkdown(c))
        )
        .filter((cells) => cells.length > 0);
      if (parsedRows.length > 0) {
        blocks.push({
          kind: 'table',
          headers: parsedRows[0],
          rows: parsedRows.slice(1),
        });
      }
      continue;
    }

    const orderedMatch = line.match(/^(\d+\.)\s+(.+)$/);
    if (orderedMatch) {
      blocks.push({ kind: 'list_item', marker: orderedMatch[1], text: orderedMatch[2] });
      i++;
      continue;
    }

    if (line.startsWith('- ') || line.startsWith('* ')) {
      blocks.push({ kind: 'list_item', marker: '-', text: line.slice(2) });
      i++;
      continue;
    }

    // Group contiguous prose lines into one paragraph
    const paraLines: string[] = [line];
    i++;
    while (i < lines.length) {
      const next = lines[i].trim();
      if (
        !next ||
        next === '---' ||
        next === '***' ||
        next === '___' ||
        /^#{1,4}\s+/.test(next) ||
        next.startsWith('>') ||
        next.startsWith('|') ||
        next.startsWith('- ') ||
        next.startsWith('* ') ||
        /^\d+\.\s+/.test(next)
      ) {
        break;
      }
      paraLines.push(next);
      i++;
    }
    blocks.push({ kind: 'paragraph', text: paraLines.join(' ') });
  }

  return blocks;
}

export async function generateReportPdfBuffer(input: ReportPdfInput): Promise<Buffer> {
  const scriptCheck = detectUnsupportedPdfScript(input.finalMarkdown);
  if (!scriptCheck.supported) {
    throw new PdfUnsupportedScriptError(scriptCheck);
  }

  const pdfDoc = await PDFDocument.create();
  const cleanTitle = sanitizeCustomerLabel(input.reportTitle || 'Signature Dossier');
  const cleanCategory = cleanCategoryEyebrow(input.category || 'Signature Dossier');
  const traditionSubtitle = resolveTraditionSubtitle(input);

  pdfDoc.setTitle(toWinAnsiSafe(`${cleanTitle} - ${input.profileName}`));
  pdfDoc.setAuthor(PDF_FOOTER_LINK_LABEL);
  pdfDoc.setCreator(PDF_FOOTER_LINK_LABEL);
  pdfDoc.setProducer(PDF_FOOTER_LINK_LABEL);
  pdfDoc.setSubject(toWinAnsiSafe(`${traditionSubtitle} · ${cleanCategory}`));

  const helvetica = await pdfDoc.embedFont(StandardFonts.Helvetica);
  const helveticaBold = await pdfDoc.embedFont(StandardFonts.HelveticaBold);
  const helveticaOblique = await pdfDoc.embedFont(StandardFonts.HelveticaOblique);
  const timesBold = await pdfDoc.embedFont(StandardFonts.TimesRomanBold);
  const timesItalic = await pdfDoc.embedFont(StandardFonts.TimesRomanItalic);

  // A4 dimensions in PDF points: 595.28 x 841.89
  const pageWidth = 595.28;
  const pageHeight = 841.89;
  const marginX = 52;
  const topMargin = 56;
  const bottomMargin = 58;
  const contentWidth = pageWidth - marginX * 2;
  const todayIso = input.todayIso || new Date().toISOString().slice(0, 10);

  // CosmicCouncil Locked Palette — Warm Obsidian × Aged Brass × Warm Ivory
  const colObsidian = rgb(0x25 / 255, 0x22 / 255, 0x1e / 255);
  const colObsidianSoft = rgb(0x2f / 255, 0x2b / 255, 0x26 / 255);
  const colBrass = rgb(0xb8 / 255, 0x96 / 255, 0x5a / 255);
  const colBrassSoft = rgb(0xd4 / 255, 0xbc / 255, 0x8b / 255);
  const colBrassDark = rgb(0x7c / 255, 0x62 / 255, 0x36 / 255);
  const colIvory = rgb(0xf4 / 255, 0xef / 255, 0xe6 / 255);
  const colTaupe = rgb(0xd4 / 255, 0xcb / 255, 0xbc / 255);
  const colUmber = rgb(0x3d / 255, 0x38 / 255, 0x30 / 255);
  const colBody = rgb(0x33 / 255, 0x2e / 255, 0x27 / 255);
  const colWarmEarth = rgb(0x5c / 255, 0x54 / 255, 0x49 / 255);
  const colMuted = rgb(0x6e / 255, 0x66 / 255, 0x5b / 255);
  const colRule = rgb(0xe2 / 255, 0xda / 255, 0xd0 / 255);
  const colParchment = rgb(0xf7 / 255, 0xf1 / 255, 0xe5 / 255);
  const colParchmentBorder = rgb(0xdf / 255, 0xd5 / 255, 0xc3 / 255);
  const colTrack = rgb(0xe8 / 255, 0xe0 / 255, 0xd1 / 255);
  const colTableHead = rgb(0xef / 255, 0xea / 255, 0xe0 / 255);
  const colPageWash = rgb(0xfd / 255, 0xfb / 255, 0xf7 / 255);

  const parsedDossier = parseSignatureDossier(input.finalMarkdown);
  const preambleCleaned = stripDuplicateLeadingTitle(parsedDossier.preamble, cleanTitle);
  const dossierIndex = buildDossierIndex(parsedDossier);

  // Optional bounded cover artwork (never fails PDF generation)
  let coverImage: PDFImage | null = null;
  if (input.coverImageBytes && input.coverImageBytes.byteLength > 0) {
    coverImage = await embedCoverImageSafely(pdfDoc, input.coverImageBytes);
  } else if (!input.disableRemoteArtwork) {
    const artworkUrl = resolveCoverArtworkUrl(cleanCategory, cleanTitle, input.orderId);
    const bytes = await fetchBoundedCoverArtwork(artworkUrl);
    if (bytes) {
      coverImage = await embedCoverImageSafely(pdfDoc, bytes);
    }
  }

  // Track chapter landing page + y-coordinate for internal Index links & right-aligned page numbers
  const chapterAnchors = new Map<string, { page: PDFPage; pageIndex: number; topY: number }>();

  const paintPageBackground = (target: PDFPage) => {
    target.drawRectangle({
      x: 0,
      y: 0,
      width: pageWidth,
      height: pageHeight,
      color: colPageWash,
    });
  };

  // --- PAGE 1: Atmospheric Warm Obsidian Cover + Compact Index ---
  const coverPage = pdfDoc.addPage([pageWidth, pageHeight]);
  paintPageBackground(coverPage);

  const coverBandHeight = 312;
  const coverBandY = pageHeight - coverBandHeight;

  coverPage.drawRectangle({
    x: 0,
    y: coverBandY,
    width: pageWidth,
    height: coverBandHeight,
    color: colObsidian,
  });

  // Subtle right-side atmospheric artwork + seamless horizontal scrim
  if (coverImage) {
    const artX = pageWidth * 0.56;
    const artW = pageWidth - artX;
    const imgDims = coverImage.scale(1);
    const scale = Math.max(artW / imgDims.width, coverBandHeight / imgDims.height);
    const drawW = imgDims.width * scale;
    const drawH = imgDims.height * scale;
    const offsetX = artX + (artW - drawW) / 2;
    const offsetY = coverBandY + (coverBandHeight - drawH) / 2;

    coverPage.drawImage(coverImage, {
      x: offsetX,
      y: offsetY,
      width: drawW,
      height: drawH,
      opacity: 0.34,
    });
    // Mask any left spillover onto the text zone
    coverPage.drawRectangle({
      x: 0,
      y: coverBandY,
      width: artX,
      height: coverBandHeight,
      color: colObsidian,
    });
    // Warm umber sepia tint overlay
    coverPage.drawRectangle({
      x: artX,
      y: coverBandY,
      width: artW,
      height: coverBandHeight,
      color: rgb(0x3b / 255, 0x2e / 255, 0x1e / 255),
      opacity: 0.38,
    });
    // Stepped horizontal fade from solid Warm Obsidian on left into artwork on right
    const steps = 10;
    const fadeW = artW * 0.58;
    for (let s = 0; s < steps; s++) {
      const opacity = 1 - (s / steps) * 0.92;
      coverPage.drawRectangle({
        x: artX + (fadeW / steps) * s,
        y: coverBandY,
        width: fadeW / steps + 0.5,
        height: coverBandHeight,
        color: colObsidian,
        opacity,
      });
    }
    // Gentle top/bottom vignette
    coverPage.drawRectangle({
      x: artX,
      y: coverBandY,
      width: artW,
      height: 44,
      color: colObsidian,
      opacity: 0.55,
    });
    coverPage.drawRectangle({
      x: artX,
      y: pageHeight - 44,
      width: artW,
      height: 44,
      color: colObsidian,
      opacity: 0.45,
    });
  } else {
    // Subtle architectural obsidian sheen when offline or without artwork
    coverPage.drawRectangle({
      x: pageWidth * 0.58,
      y: coverBandY,
      width: pageWidth * 0.42,
      height: coverBandHeight,
      color: colObsidianSoft,
      opacity: 0.55,
    });
  }

  // Thin Aged Brass rule across bottom edge of cover band
  coverPage.drawRectangle({
    x: 0,
    y: coverBandY,
    width: pageWidth,
    height: 1.5,
    color: colBrass,
    opacity: 0.72,
  });

  // Cover Eyebrow (ZERO "PRO")
  coverPage.drawText(toWinAnsiSafe(`COSMICCOUNCIL  ·  ${cleanCategory.toUpperCase()}`), {
    x: marginX,
    y: pageHeight - 62,
    size: 8.5,
    font: helveticaBold,
    color: colBrass,
  });

  // Decorative short brass rule
  coverPage.drawLine({
    start: { x: marginX, y: pageHeight - 78 },
    end: { x: marginX + 38, y: pageHeight - 78 },
    thickness: 1.1,
    color: colBrass,
  });

  // Report Title (single authoritative cover occurrence — never duplicated)
  const coverTextWidth = contentWidth * (coverImage ? 0.68 : 0.88);
  const titleLines = wrapPlainLines(cleanTitle, timesBold, 27, coverTextWidth).slice(0, 3);
  let coverTitleY = pageHeight - 116;
  for (const tLine of titleLines) {
    coverPage.drawText(tLine, {
      x: marginX,
      y: coverTitleY,
      size: 27,
      font: timesBold,
      color: colIvory,
    });
    coverTitleY -= 32;
  }

  // Truthful Tradition Subtitle (NO "Multi-Pass", NO "unified", NO internal codes)
  const subText = input.languageName && input.languageCode && input.languageCode !== 'en'
    ? `${traditionSubtitle}  ·  ${input.languageName} Edition`
    : traditionSubtitle;
  coverPage.drawText(toWinAnsiSafe(subText), {
    x: marginX,
    y: Math.max(coverBandY + 86, coverTitleY - 4),
    size: 10.5,
    font: timesItalic,
    color: colBrassSoft,
  });

  // Cover recipient & date metadata
  const preparedDateObj = new Date(input.generatedAt);
  const compiledDate = Number.isFinite(preparedDateObj.getTime())
    ? preparedDateObj.toLocaleDateString('en-US', {
        year: 'numeric',
        month: 'long',
        day: 'numeric',
      })
    : input.generatedAt;

  coverPage.drawText(toWinAnsiSafe(`Prepared for ${input.profileName}`), {
    x: marginX,
    y: coverBandY + 52,
    size: 10.5,
    font: helveticaBold,
    color: colIvory,
  });

  if (input.birthSummary) {
    const birthLine = wrapPlainLines(input.birthSummary, helvetica, 8.5, coverTextWidth).slice(0, 1)[0];
    if (birthLine) {
      coverPage.drawText(birthLine, {
        x: marginX,
        y: coverBandY + 37,
        size: 8.5,
        font: helvetica,
        color: colTaupe,
      });
    }
  }

  coverPage.drawText(
    toWinAnsiSafe(`Prepared on ${compiledDate}  ·  Ref ${input.orderId.slice(0, 8)}`),
    {
      x: marginX,
      y: coverBandY + 20,
      size: 8,
      font: helvetica,
      color: colTaupe,
    }
  );

  // Reserve slots for Cover Index rows (drawn now, page numbers & GoTo links patched after layout!)
  interface IndexSlot {
    chapterId: string;
    rowY: number;
    rowH: number;
    titleRightX: number;
  }
  const indexSlots: IndexSlot[] = [];

  let coverCursorY = coverBandY - 44;

  // Brief preamble snippet on cover ONLY if there are no chapters (ultra-short legacy doc)
  if (dossierIndex.length > 0) {
    coverPage.drawText('INDEX', {
      x: marginX,
      y: coverCursorY,
      size: 8.5,
      font: helveticaBold,
      color: colBrassDark,
    });
    coverCursorY -= 10;
    coverPage.drawLine({
      start: { x: marginX, y: coverCursorY },
      end: { x: pageWidth - marginX, y: coverCursorY },
      thickness: 0.75,
      color: colBrass,
      opacity: 0.55,
    });
    coverCursorY -= 24;

    const maxIndexOnCover = Math.min(dossierIndex.length, 16);
    for (let idx = 0; idx < maxIndexOnCover; idx++) {
      const entry = dossierIndex[idx];
      if (coverCursorY < bottomMargin + 40) break;

      const numLabel = entry.number || String(idx + 1).padStart(2, '0');
      coverPage.drawText(toWinAnsiSafe(numLabel), {
        x: marginX,
        y: coverCursorY,
        size: 9.5,
        font: helveticaBold,
        color: colBrassDark,
      });

      const titleX = marginX + 28;
      const maxIdxTitleW = contentWidth - 72;
      const titleLine = wrapPlainLines(entry.title, timesBold, 11.5, maxIdxTitleW)[0] || entry.title;
      coverPage.drawText(titleLine, {
        x: titleX,
        y: coverCursorY,
        size: 11.5,
        font: timesBold,
        color: colUmber,
      });
      const titleW = timesBold.widthOfTextAtSize(titleLine, 11.5);

      coverPage.drawLine({
        start: { x: marginX, y: coverCursorY - 8 },
        end: { x: pageWidth - marginX, y: coverCursorY - 8 },
        thickness: 0.4,
        color: colRule,
      });

      indexSlots.push({
        chapterId: entry.id,
        rowY: coverCursorY,
        rowH: 20,
        titleRightX: titleX + titleW + 8,
      });

      coverCursorY -= 27;
    }

    if (dossierIndex.length > maxIndexOnCover) {
      coverPage.drawText(
        toWinAnsiSafe(`+ ${dossierIndex.length - maxIndexOnCover} additional sections inside`),
        {
          x: marginX,
          y: coverCursorY,
          size: 8.5,
          font: helveticaOblique,
          color: colMuted,
        }
      );
    }
  }

  // Gentle reading note near bottom of cover page
  coverPage.drawText(
    toWinAnsiSafe(
      'This publication blends warm personal interpretation with full classical astrological reasoning.'
    ),
    {
      x: marginX,
      y: bottomMargin + 10,
      size: 8.5,
      font: timesItalic,
      color: colMuted,
    }
  );

  // --- INTERIOR PAGES ENGINE ---
  let page: PDFPage = coverPage;
  let cursorY = coverCursorY;

  const startNewPage = () => {
    page = pdfDoc.addPage([pageWidth, pageHeight]);
    paintPageBackground(page);
    cursorY = pageHeight - topMargin;
  };

  // Start dossier body cleanly on Page 2 when there is an Index
  if (dossierIndex.length > 0) {
    startNewPage();
  } else {
    cursorY = coverBandY - 42;
  }

  const ensureRoom = (neededHeight: number) => {
    if (cursorY - neededHeight < bottomMargin) {
      startNewPage();
    }
  };

  const BODY_SIZE = 10.5;
  const BODY_LEADING = 15.5; // ~1.48× leading
  const usablePageHeight = pageHeight - topMargin - bottomMargin;

  const drawStyledParagraph = (
    text: string,
    opts: {
      x?: number;
      width?: number;
      fontSize?: number;
      lineHeight?: number;
      color?: ReturnType<typeof rgb>;
      normalFont?: PDFFont;
      boldFont?: PDFFont;
      italicFont?: PDFFont;
      bottomGap?: number;
      allowBreak?: boolean;
    } = {}
  ) => {
    const x = opts.x ?? marginX;
    const width = opts.width ?? contentWidth;
    const fontSize = opts.fontSize ?? BODY_SIZE;
    const lineHeight = opts.lineHeight ?? BODY_LEADING;
    const color = opts.color ?? colBody;
    const normalF = opts.normalFont ?? helvetica;
    const boldF = opts.boldFont ?? helveticaBold;
    const italicF = opts.italicFont ?? helveticaOblique;

    const words = parseInlineRuns(text);
    const lines = wrapStyledWords(words, normalF, boldF, italicF, fontSize, width);
    if (lines.length === 0) return;

    if (opts.allowBreak === false) {
      ensureRoom(lines.length * lineHeight);
    }

    const spaceW = normalF.widthOfTextAtSize(' ', fontSize);
    for (const line of lines) {
      ensureRoom(lineHeight);
      let drawX = x;
      for (const word of line) {
        const f = pickStyledFont(word.style, normalF, boldF, italicF);
        page.drawText(word.text, {
          x: drawX,
          y: cursorY,
          size: fontSize,
          font: f,
          color,
        });
        drawX += f.widthOfTextAtSize(word.text, fontSize) + spaceW;
      }
      cursorY -= lineHeight;
    }
    cursorY -= opts.bottomGap ?? 8;
  };

  const measureTableRowHeight = (
    cells: string[],
    colWidths: number[],
    fontSize: number,
    lineHeight: number,
    padY: number,
    font: PDFFont
  ): { height: number; wrapped: string[][] } => {
    let maxLines = 1;
    const wrapped = cells.map((cell, idx) => {
      const innerW = Math.max(24, (colWidths[idx] || 60) - 12);
      const lines = wrapPlainLines(cell || '', font, fontSize, innerW);
      if (lines.length > maxLines) maxLines = lines.length;
      return lines;
    });
    return {
      height: maxLines * lineHeight + padY * 2,
      wrapped,
    };
  };

  const drawTableBlock = (headers: string[], rows: string[][], x: number, width: number) => {
    const colCount = Math.max(
      headers.length,
      ...rows.map((r) => r.length),
      1
    );
    const normHeaders = Array.from({ length: colCount }, (_, i) => headers[i] || '');
    const normRows = rows.map((r) => Array.from({ length: colCount }, (_, i) => r[i] || ''));

    // Distribute column widths gently weighted by content length
    const weights = Array.from({ length: colCount }, (_, colIdx) => {
      let maxLen = normHeaders[colIdx].length;
      for (const r of normRows.slice(0, 12)) {
        if (r[colIdx].length > maxLen) maxLen = r[colIdx].length;
      }
      return Math.max(8, Math.min(42, maxLen));
    });
    const weightSum = weights.reduce((a, b) => a + b, 0) || colCount;
    const colWidths = weights.map((w) => (w / weightSum) * width);

    const fontSize = 8.8;
    const lineHeight = 12.2;
    const padY = 6;

    const headMeasure = measureTableRowHeight(
      normHeaders,
      colWidths,
      fontSize,
      lineHeight,
      padY,
      helveticaBold
    );
    const firstRowH =
      normRows.length > 0
        ? measureTableRowHeight(normRows[0], colWidths, fontSize, lineHeight, padY, helvetica).height
        : 0;

    // Keep table header with its first data row
    ensureRoom(headMeasure.height + firstRowH + 8);

    const drawHeaderRow = () => {
      const topY = cursorY + 4;
      page.drawRectangle({
        x,
        y: topY - headMeasure.height,
        width,
        height: headMeasure.height,
        color: colTableHead,
      });
      page.drawLine({
        start: { x, y: topY - headMeasure.height },
        end: { x: x + width, y: topY - headMeasure.height },
        thickness: 0.65,
        color: colParchmentBorder,
      });

      let cx = x;
      headMeasure.wrapped.forEach((cellLines, cIdx) => {
        let cy = topY - padY - fontSize + 1;
        for (const ln of cellLines) {
          page.drawText(ln, {
            x: cx + 6,
            y: cy,
            size: fontSize,
            font: helveticaBold,
            color: colUmber,
          });
          cy -= lineHeight;
        }
        cx += colWidths[cIdx];
      });
      cursorY = topY - headMeasure.height;
    };

    drawHeaderRow();

    for (let rIdx = 0; rIdx < normRows.length; rIdx++) {
      const rowMeasure = measureTableRowHeight(
        normRows[rIdx],
        colWidths,
        fontSize,
        lineHeight,
        padY,
        helvetica
      );
      if (cursorY - rowMeasure.height < bottomMargin) {
        startNewPage();
        drawHeaderRow();
      }

      const rowTopY = cursorY;
      if (rIdx % 2 === 1) {
        page.drawRectangle({
          x,
          y: rowTopY - rowMeasure.height,
          width,
          height: rowMeasure.height,
          color: rgb(0xf8 / 255, 0xf4 / 255, 0xec / 255),
        });
      }

      let cx = x;
      rowMeasure.wrapped.forEach((cellLines, cIdx) => {
        let cy = rowTopY - padY - fontSize + 1;
        for (const ln of cellLines) {
          page.drawText(ln, {
            x: cx + 6,
            y: cy,
            size: fontSize,
            font: helvetica,
            color: colBody,
          });
          cy -= lineHeight;
        }
        cx += colWidths[cIdx];
      });

      page.drawLine({
        start: { x, y: rowTopY - rowMeasure.height },
        end: { x: x + width, y: rowTopY - rowMeasure.height },
        thickness: 0.4,
        color: colRule,
      });

      cursorY = rowTopY - rowMeasure.height;
    }

    cursorY -= 12;
  };

  /**
   * Renders a vector horizontal timing bar using pure pdf-lib rectangles & circles.
   * Never fabricates ranges if ISO dates are missing or inverted.
   */
  const drawTimingBarVector = (timing: DossierTimingBlock, x: number, width: number) => {
    const startMs = parseUtcMidnightMs(timing.startIso);
    const endMs = parseUtcMidnightMs(timing.endIso);
    const hasExactRange = startMs !== null && endMs !== null && endMs > startMs;

    const startLabel = formatIsoDateShort(timing.startIso);
    const endLabel = formatIsoDateShort(timing.endIso);
    const subStartLabel = formatIsoDateShort(timing.subStartIso);
    const subEndLabel = formatIsoDateShort(timing.subEndIso);

    const padX = 12;
    const innerW = width - padX * 2;
    const noteLines = timing.note ? wrapPlainLines(timing.note, helvetica, 8.8, innerW) : [];
    const subMetaText = timing.subLabel
      ? `${timing.subLabel}${subStartLabel && subEndLabel ? ` (${subStartLabel} - ${subEndLabel})` : ''}`
      : '';

    const todayMs = parseUtcMidnightMs(todayIso);
    const isTodayInside =
      hasExactRange && todayMs !== null && todayMs >= (startMs as number) && todayMs <= (endMs as number);

    let boxH = 12 + 12 + 15; // top pad + eyebrow + label
    if (hasExactRange) {
      boxH += 8 + 7 + 14; // gap + bar + legend row
    }
    if (noteLines.length > 0) {
      boxH += 5 + noteLines.length * 12;
    }
    boxH += 10;

    // Atomic: never split a timing bar across pages
    ensureRoom(boxH + 8);

    const boxTopY = cursorY + 4;
    const boxBottomY = boxTopY - boxH;
    page.drawSvgPath(buildRoundedRectSvgPath(width, boxH, 8), {
      x,
      y: boxTopY,
      color: rgb(0xfc / 255, 0xf9 / 255, 0xf4 / 255),
      borderColor: colParchmentBorder,
      borderWidth: 0.65,
    });

    // Tier eyebrow
    let ty = boxTopY - 14;
    page.drawText(formatTimingTierLabel(timing.tier), {
      x: x + padX,
      y: ty,
      size: 7.2,
      font: helveticaBold,
      color: colBrassDark,
    });

    // Exact date range on right
    if (startLabel || endLabel) {
      const dateStr = toWinAnsiSafe(`${startLabel || 'Start'}${endLabel ? ` - ${endLabel}` : ''}`);
      const dateW = helvetica.widthOfTextAtSize(dateStr, 8);
      page.drawText(dateStr, {
        x: x + width - padX - dateW,
        y: ty,
        size: 8,
        font: helvetica,
        color: colMuted,
      });
    }

    // Period label
    ty -= 14;
    const periodLine = wrapPlainLines(timing.label, helveticaBold, 10, innerW)[0] || timing.label;
    page.drawText(periodLine, {
      x: x + padX,
      y: ty,
      size: 10,
      font: helveticaBold,
      color: colUmber,
    });

    if (hasExactRange && startMs !== null && endMs !== null) {
      const span = endMs - startMs;
      const trackY = ty - 14;
      const trackH = 6;
      const trackX = x + padX;

      // Track base
      page.drawRectangle({
        x: trackX,
        y: trackY,
        width: innerW,
        height: trackH,
        color: colTrack,
      });
      // Soft ambient brass band across main period
      page.drawRectangle({
        x: trackX,
        y: trackY,
        width: innerW,
        height: trackH,
        color: colBrassSoft,
        opacity: 0.45,
      });

      // Highlighted sub-window (e.g. Antardasha)
      const subStartMs = parseUtcMidnightMs(timing.subStartIso);
      const subEndMs = parseUtcMidnightMs(timing.subEndIso);
      if (subStartMs !== null && subEndMs !== null && subEndMs > subStartMs) {
        const cs = Math.max(startMs, Math.min(endMs, subStartMs));
        const ce = Math.max(startMs, Math.min(endMs, subEndMs));
        if (ce > cs) {
          const sx = trackX + ((cs - startMs) / span) * innerW;
          const sw = Math.max(4, ((ce - cs) / span) * innerW);
          page.drawRectangle({
            x: sx,
            y: trackY,
            width: sw,
            height: trackH,
            color: colBrass,
          });
        }
      }

      // Small Aged Brass "You are here" dot if current date is inside range
      if (isTodayInside && todayMs !== null) {
        const dotX = trackX + ((todayMs - startMs) / span) * innerW;
        const dotY = trackY + trackH / 2;
        page.drawCircle({
          x: dotX,
          y: dotY,
          size: 4.8,
          color: colIvory,
        });
        page.drawCircle({
          x: dotX,
          y: dotY,
          size: 3.1,
          color: colBrass,
        });
      }

      ty = trackY - 12;
      let legendX = x + padX;
      if (isTodayInside) {
        page.drawCircle({
          x: legendX + 2.5,
          y: ty + 2.5,
          size: 2.3,
          color: colBrass,
        });
        page.drawText('You are here', {
          x: legendX + 8,
          y: ty,
          size: 7.5,
          font: helveticaBold,
          color: colBrassDark,
        });
        legendX += helveticaBold.widthOfTextAtSize('You are here', 7.5) + 18;
      }
      if (subMetaText) {
        const clipped = wrapPlainLines(subMetaText, helvetica, 7.5, innerW - (legendX - (x + padX)))[0];
        if (clipped) {
          page.drawText(clipped, {
            x: legendX,
            y: ty,
            size: 7.5,
            font: helvetica,
            color: colWarmEarth,
          });
        }
      }
    }

    if (noteLines.length > 0) {
      ty -= 13;
      for (const nLine of noteLines) {
        page.drawText(nLine, {
          x: x + padX,
          y: ty,
          size: 8.8,
          font: helvetica,
          color: colWarmEarth,
        });
        ty -= 12;
      }
    }

    cursorY = boxBottomY - 12;
  };

  const drawCalloutCard = (callout: DossierCalloutBlock, x: number, width: number) => {
    const bgColor =
      callout.tone === 'caution'
        ? rgb(0xfa / 255, 0xf1 / 255, 0xef / 255)
        : callout.tone === 'guidance'
        ? rgb(0xf3 / 255, 0xf7 / 255, 0xf4 / 255)
        : callout.tone === 'highlight'
        ? colParchment
        : rgb(0xf4 / 255, 0xef / 255, 0xe6 / 255);

    const accentColor =
      callout.tone === 'caution'
        ? rgb(0x7a / 255, 0x3e / 255, 0x36 / 255)
        : callout.tone === 'guidance'
        ? rgb(0x2d / 255, 0x6a / 255, 0x4f / 255)
        : colBrassDark;

    const padX = 14;
    const innerW = width - padX * 2;
    const bodyLines = wrapStyledWords(
      parseInlineRuns(callout.body || ''),
      helvetica,
      helveticaBold,
      helveticaOblique,
      9.4,
      innerW
    );
    const titleH = callout.title ? 16 : 0;
    const boxH = 12 + titleH + bodyLines.length * 13.4 + 10;

    if (boxH < usablePageHeight * 0.6) {
      ensureRoom(boxH + 8);
    }

    const boxTopY = cursorY + 4;
    page.drawSvgPath(buildRoundedRectSvgPath(width, Math.min(boxH, Math.max(40, boxTopY - bottomMargin)), 8), {
      x,
      y: boxTopY,
      color: bgColor,
      borderColor: colParchmentBorder,
      borderWidth: 0.6,
    });

    cursorY = boxTopY - 14;
    if (callout.title) {
      page.drawText(toWinAnsiSafe(callout.title), {
        x: x + padX,
        y: cursorY,
        size: 8.8,
        font: helveticaBold,
        color: accentColor,
      });
      cursorY -= 15;
    }

    drawStyledParagraph(callout.body || '', {
      x: x + padX,
      width: innerW,
      fontSize: 9.4,
      lineHeight: 13.4,
      color: colWarmEarth,
      bottomGap: 10,
    });

    cursorY = Math.min(cursorY, boxTopY - boxH) - 6;
  };

  const renderMarkdownBlocks = (
    rawMarkdown: string,
    opts: { x?: number; width?: number; fontSize?: number; lineHeight?: number } = {}
  ) => {
    const x = opts.x ?? marginX;
    const width = opts.width ?? contentWidth;
    const fontSize = opts.fontSize ?? BODY_SIZE;
    const lineHeight = opts.lineHeight ?? BODY_LEADING;
    const blocks = parseMarkdownBlocks(rawMarkdown);

    for (const block of blocks) {
      if (block.kind === 'hr') {
        ensureRoom(24);
        cursorY -= 6;
        page.drawLine({
          start: { x, y: cursorY },
          end: { x: x + width, y: cursorY },
          thickness: 0.6,
          color: colRule,
        });
        cursorY -= 14;
        continue;
      }

      if (block.kind === 'heading') {
        const size = block.level === 1 ? 16 : block.level === 2 ? 13.5 : block.level === 3 ? 11.3 : 10.5;
        const lh = size * 1.32;
        const hFont = block.level <= 2 ? timesBold : helveticaBold;
        const hLines = wrapPlainLines(block.text, hFont, size, width);
        // Keep-with-next: never strand a heading at the bottom of a page
        ensureRoom(hLines.length * lh + 52);
        cursorY -= block.level <= 2 ? 8 : 5;
        for (const hLine of hLines) {
          page.drawText(hLine, {
            x,
            y: cursorY,
            size,
            font: hFont,
            color: block.level <= 2 ? colUmber : colWarmEarth,
          });
          cursorY -= lh;
        }
        if (block.level <= 2) {
          page.drawLine({
            start: { x, y: cursorY + 4 },
            end: { x: x + Math.min(48, width), y: cursorY + 4 },
            thickness: 0.7,
            color: colBrass,
            opacity: 0.7,
          });
        }
        cursorY -= 6;
        continue;
      }

      if (block.kind === 'quote') {
        const quoteW = width - 18;
        const lines = wrapStyledWords(
          parseInlineRuns(block.text),
          timesItalic,
          timesBold,
          timesItalic,
          fontSize,
          quoteW
        );
        ensureRoom(Math.min(lines.length * lineHeight, 48));
        const qStartY = cursorY + 8;
        const qStartPage = page;
        drawStyledParagraph(block.text, {
          x: x + 14,
          width: quoteW,
          fontSize,
          lineHeight,
          normalFont: timesItalic,
          boldFont: timesBold,
          italicFont: timesItalic,
          color: colWarmEarth,
          bottomGap: 9,
        });
        if (page === qStartPage) {
          page.drawLine({
            start: { x: x + 3, y: qStartY },
            end: { x: x + 3, y: cursorY + 14 },
            thickness: 1.8,
            color: colBrass,
          });
        }
        continue;
      }

      if (block.kind === 'list_item') {
        ensureRoom(lineHeight * 1.4);
        page.drawText(toWinAnsiSafe(block.marker), {
          x: x + 3,
          y: cursorY,
          size: fontSize - 0.5,
          font: helveticaBold,
          color: colBrassDark,
        });
        drawStyledParagraph(block.text, {
          x: x + 19,
          width: width - 19,
          fontSize,
          lineHeight,
          color: colBody,
          bottomGap: 5,
        });
        continue;
      }

      if (block.kind === 'table') {
        drawTableBlock(block.headers, block.rows, x, width);
        continue;
      }

      drawStyledParagraph(block.text, {
        x,
        width,
        fontSize,
        lineHeight,
        color: colBody,
        bottomGap: 8.5,
      });
    }
  };

  /**
   * Renders a softly shaded Personal Interpretation container (#F7F1E5, subtle border)
   * with NO generic "Essence"/"Simple Reading"/"Summary" label — only the bespoke headline.
   * Keeps the entire card together if it fits within ~65% of a page; gracefully splits in
   * chunked parchment panels when very long so nothing ever overflows or vanishes.
   */
  const renderPersonalInterpretationCard = (chapter: DossierChapter) => {
    const padX = 18;
    const padTop = 18;
    const padBottom = 16;
    const innerW = contentWidth - padX * 2;
    const readingHeadline = chapter.reading?.headline
      ? stripInlineMarkdown(chapter.reading.headline)
      : null;
    const readingBody = chapter.reading?.body || '';
    const hasTimings = chapter.timings.length > 0;

    if (!readingHeadline && !readingBody && !hasTimings) return;

    // Accurate height estimate so compact/medium interpretation cards stay fully enclosed
    const headlineLines = readingHeadline
      ? wrapPlainLines(readingHeadline, timesBold, 14.5, innerW)
      : [];
    const blocks = readingBody ? parseMarkdownBlocks(readingBody) : [];
    let estH = padTop + padBottom + headlineLines.length * 19.5 + (headlineLines.length > 0 ? 6 : 0);
    for (const timing of chapter.timings) {
      const startMs = parseUtcMidnightMs(timing.startIso);
      const endMs = parseUtcMidnightMs(timing.endIso);
      const hasRange = startMs !== null && endMs !== null && endMs > startMs;
      const noteLineCount = timing.note
        ? wrapPlainLines(timing.note, helvetica, 8.8, innerW - 24).length
        : 0;
      estH +=
        49 +
        (hasRange ? 29 : 0) +
        (noteLineCount > 0 ? 5 + noteLineCount * 12 : 0) +
        12;
    }
    for (const blk of blocks) {
      if (blk.kind === 'paragraph') {
        estH +=
          wrapStyledWords(parseInlineRuns(blk.text), helvetica, helveticaBold, helveticaOblique, BODY_SIZE, innerW)
            .length *
            BODY_LEADING +
          8.5;
      } else if (blk.kind === 'list_item') {
        estH +=
          wrapStyledWords(parseInlineRuns(blk.text), helvetica, helveticaBold, helveticaOblique, BODY_SIZE, innerW - 19)
            .length *
            BODY_LEADING +
          5;
      } else if (blk.kind === 'heading') {
        const size = blk.level === 1 ? 16 : blk.level === 2 ? 13.5 : blk.level === 3 ? 11.3 : 10.5;
        const hFont = blk.level <= 2 ? timesBold : helveticaBold;
        estH +=
          wrapPlainLines(blk.text, hFont, size, innerW).length * (size * 1.32) +
          (blk.level <= 2 ? 14 : 11);
      } else if (blk.kind === 'quote') {
        estH +=
          wrapStyledWords(parseInlineRuns(blk.text), timesItalic, timesBold, timesItalic, BODY_SIZE, innerW - 18)
            .length *
            BODY_LEADING +
          10;
      } else if (blk.kind === 'table') {
        estH += (blk.rows.length + 1) * 26 + 16;
      } else {
        estH += 20;
      }
    }
    estH += 8; // gentle visual buffer below last line

    const fitsOnOnePage = estH <= usablePageHeight * 0.88;
    if (fitsOnOnePage && cursorY - estH < bottomMargin) {
      startNewPage();
    } else if (!fitsOnOnePage) {
      ensureRoom(96);
    }

    // Draw background parchment card per page segment cleanly
    const drawSegmentBox = (targetPage: PDFPage, topY: number, bottomY: number) => {
      const h = Math.max(24, topY - bottomY);
      targetPage.drawSvgPath(buildRoundedRectSvgPath(contentWidth, h, 12), {
        x: marginX,
        y: topY,
        color: colParchment,
        borderColor: colParchmentBorder,
        borderWidth: 0.75,
      });
    };

    // Simple two-pass visual trick: if fits on one page, paint rounded rect behind BEFORE drawing text!
    if (fitsOnOnePage) {
      const cardTopY = cursorY + 4;
      const cardBottomY = cardTopY - estH;
      // Reserve an extra safety buffer for tall paragraphs
      const clampedBottom = Math.max(bottomMargin + 2, cardBottomY);
      drawSegmentBox(page, cardTopY, clampedBottom);

      cursorY = cardTopY - padTop;
      if (headlineLines.length > 0) {
        for (const hLine of headlineLines) {
          page.drawText(hLine, {
            x: marginX + padX,
            y: cursorY,
            size: 14.5,
            font: timesBold,
            color: colUmber,
          });
          cursorY -= 19.5;
        }
        cursorY -= 6;
      }

      for (const timing of chapter.timings) {
        drawTimingBarVector(timing, marginX + padX, innerW);
      }

      if (readingBody) {
        renderMarkdownBlocks(readingBody, {
          x: marginX + padX,
          width: innerW,
          fontSize: BODY_SIZE,
          lineHeight: BODY_LEADING,
        });
      }

      cursorY = Math.min(cursorY, clampedBottom) - 16;
    } else {
      // Multi-page long interpretation: use a warm brass accent rail & light inset styling
      // so text breaks naturally without clipped boxes
      const startRuleY = cursorY + 2;
      const startPg = page;
      cursorY -= 6;

      if (headlineLines.length > 0) {
        ensureRoom(headlineLines.length * 19.5 + 44);
        for (const hLine of headlineLines) {
          page.drawText(hLine, {
            x: marginX + padX,
            y: cursorY,
            size: 14.5,
            font: timesBold,
            color: colUmber,
          });
          cursorY -= 19.5;
        }
        cursorY -= 6;
      }

      for (const timing of chapter.timings) {
        drawTimingBarVector(timing, marginX + padX, innerW);
      }

      if (readingBody) {
        renderMarkdownBlocks(readingBody, {
          x: marginX + padX,
          width: innerW,
          fontSize: BODY_SIZE,
          lineHeight: BODY_LEADING,
        });
      }

      if (page === startPg) {
        page.drawLine({
          start: { x: marginX + 3, y: startRuleY },
          end: { x: marginX + 3, y: cursorY + 8 },
          thickness: 2,
          color: colBrass,
        });
      }
      cursorY -= 10;
    }
  };

  // Preamble (if present after deduplicating cover title)
  if (preambleCleaned) {
    renderMarkdownBlocks(preambleCleaned);
    cursorY -= 8;
  }

  // Render Chapters
  for (let idx = 0; idx < parsedDossier.chapters.length; idx++) {
    const chapter = parsedDossier.chapters[idx];
    const hasStructuredLayers = Boolean(
      chapter.reading ||
        chapter.foundations ||
        chapter.timings.length > 0 ||
        chapter.callouts.length > 0
    );

    if (idx > 0) {
      cursorY -= 10;
    }

    // Keep-with-next: ensure chapter eyebrow + title + opening content fit on page
    const chTitleLines = wrapPlainLines(chapter.title, timesBold, 19, contentWidth);
    const neededHeaderH = 14 + chTitleLines.length * 24 + 14 + 78;
    ensureRoom(neededHeaderH);

    // Record exact anchor for Cover Index page numbers + clickable GoTo link
    const chapterPageIndex = pdfDoc.getPages().indexOf(page);
    chapterAnchors.set(chapter.id, {
      page,
      pageIndex: chapterPageIndex >= 0 ? chapterPageIndex : pdfDoc.getPages().length - 1,
      topY: Math.min(pageHeight - 24, cursorY + 24),
    });

    // Subtle divider rule before chapter (except very top of page)
    if (cursorY < pageHeight - topMargin - 12) {
      page.drawLine({
        start: { x: marginX, y: cursorY + 12 },
        end: { x: pageWidth - marginX, y: cursorY + 12 },
        thickness: 0.6,
        color: colRule,
      });
      cursorY -= 6;
    }

    if (parsedDossier.isStructured) {
      const chNumLabel = chapter.number
        ? `CHAPTER ${chapter.number.toUpperCase()}`
        : `CHAPTER ${String(idx + 1).padStart(2, '0')}`;
      const eyebrowText = chapter.subtitle
        ? `${chNumLabel}  ·  ${chapter.subtitle}`
        : chNumLabel;
      page.drawText(toWinAnsiSafe(eyebrowText), {
        x: marginX,
        y: cursorY,
        size: 8,
        font: helveticaBold,
        color: colBrassDark,
      });
      cursorY -= 20;
    }

    for (const line of chTitleLines) {
      page.drawText(line, {
        x: marginX,
        y: cursorY,
        size: 19,
        font: timesBold,
        color: colUmber,
      });
      cursorY -= 24;
    }

    // Short Aged Brass accent rule under chapter title
    page.drawLine({
      start: { x: marginX, y: cursorY + 8 },
      end: { x: marginX + 36, y: cursorY + 8 },
      thickness: 1.1,
      color: colBrass,
    });
    cursorY -= 12;

    if (parsedDossier.isStructured && hasStructuredLayers) {
      // Layer 1: Personal Interpretation shaded parchment card (no generic label)
      renderPersonalInterpretationCard(chapter);

      // Loose chapter body outside structured blocks — never dropped
      if (chapter.body) {
        renderMarkdownBlocks(chapter.body);
      }

      // Layer 2: Astrological Foundations (complete, uncompromising)
      if (chapter.foundations?.body) {
        ensureRoom(68);
        cursorY -= 6;
        const foundTitle = stripInlineMarkdown(
          chapter.foundations.title || 'The astrological foundations'
        );
        page.drawText(toWinAnsiSafe(foundTitle), {
          x: marginX,
          y: cursorY,
          size: 13.5,
          font: timesBold,
          color: colUmber,
        });
        cursorY -= 8;
        page.drawLine({
          start: { x: marginX, y: cursorY },
          end: { x: pageWidth - marginX, y: cursorY },
          thickness: 0.65,
          color: colParchmentBorder,
        });
        cursorY -= 18;
        renderMarkdownBlocks(chapter.foundations.body);
      }

      for (const extra of chapter.extraSections) {
        ensureRoom(52);
        cursorY -= 4;
        page.drawText(toWinAnsiSafe(stripInlineMarkdown(extra.heading)), {
          x: marginX,
          y: cursorY,
          size: 12.2,
          font: helveticaBold,
          color: colUmber,
        });
        cursorY -= 18;
        renderMarkdownBlocks(extra.body);
      }

      for (const callout of chapter.callouts) {
        drawCalloutCard(callout, marginX, contentWidth);
      }
    } else if (chapter.body) {
      renderMarkdownBlocks(chapter.body);
    }
  }

  // Closing prose
  if (parsedDossier.closing) {
    cursorY -= 10;
    renderMarkdownBlocks(parsedDossier.closing);
  }

  // --- PATCH COVER INDEX PAGE NUMBERS & CLICKABLE INTERNAL LINKS ---
  const allPages = pdfDoc.getPages();
  const totalPages = allPages.length;

  for (const slot of indexSlots) {
    const anchor = chapterAnchors.get(slot.chapterId);
    if (!anchor) continue;
    const pageNumStr = formatPaddedPageNumber(anchor.pageIndex + 1, totalPages);
    const numW = helveticaBold.widthOfTextAtSize(pageNumStr, 9.5);
    const numX = pageWidth - marginX - numW;

    coverPage.drawText(pageNumStr, {
      x: numX,
      y: slot.rowY,
      size: 9.5,
      font: helveticaBold,
      color: colMuted,
    });

    // Clickable internal jump link covering the entire index row
    addInternalGoToAnnotation(
      pdfDoc,
      coverPage,
      [marginX, slot.rowY - 6, pageWidth - marginX, slot.rowY + 13],
      anchor.page,
      anchor.topY
    );
  }

  // --- UNDERSTATED HYPERLINKED RUNNING FOOTER ON ALL INTERIOR PAGES ---
  // Left: clickable "CosmicCouncil" -> https://cosmiccouncil.chat
  // Right: discreet zero-padded "XX / YY"
  // NO repeated profile name, NO "PRO", NO marketing tagline.
  const footerFontSize = 8.2;
  const footerY = 27;
  const footerRuleY = 40;
  const brandLinkW = helveticaBold.widthOfTextAtSize(PDF_FOOTER_LINK_LABEL, footerFontSize);

  allPages.forEach((p, idx) => {
    if (idx === 0) {
      // Quiet clickable CosmicCouncil link on cover bottom right (no page number clutter)
      const cx = pageWidth - marginX - brandLinkW;
      p.drawText(PDF_FOOTER_LINK_LABEL, {
        x: cx,
        y: footerY,
        size: footerFontSize,
        font: helveticaBold,
        color: colBrassDark,
      });
      addUriLinkAnnotation(
        pdfDoc,
        p,
        [cx - 1, footerY - 2, cx + brandLinkW + 1, footerY + footerFontSize + 2],
        PDF_FOOTER_LINK_URL
      );
      return;
    }

    p.drawLine({
      start: { x: marginX, y: footerRuleY },
      end: { x: pageWidth - marginX, y: footerRuleY },
      thickness: 0.45,
      color: colRule,
    });

    // Left: clickable CosmicCouncil link
    p.drawText(PDF_FOOTER_LINK_LABEL, {
      x: marginX,
      y: footerY,
      size: footerFontSize,
      font: helveticaBold,
      color: colBrassDark,
    });
    addUriLinkAnnotation(
      pdfDoc,
      p,
      [marginX - 1, footerY - 2, marginX + brandLinkW + 1, footerY + footerFontSize + 2],
      PDF_FOOTER_LINK_URL
    );

    // Right: discreet zero-padded XX / YY
    const pagePair = formatPaddedPagePair(idx + 1, totalPages);
    const pairW = helvetica.widthOfTextAtSize(pagePair, footerFontSize);
    p.drawText(pagePair, {
      x: pageWidth - marginX - pairW,
      y: footerY,
      size: footerFontSize,
      font: helvetica,
      color: colMuted,
    });
  });

  const bytes = await pdfDoc.save();
  return Buffer.from(bytes);
}
