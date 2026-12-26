/**
 * CosmicCouncil — Signature Dossier Semantic Contract & Editorial Doctrine
 *
 * Pure Web/Node-compatible module (ZERO `node:*` imports) shared by:
 * - Browser reader & PDF exporter
 * - Instant Clarity report worker (`server/workers/reportWorker.ts`)
 * - Report translator (`server/services/reportTranslation.ts`)
 *
 * Governs presentation structure ONLY — never analytical discovery,
 * planetary calculations, or database mutation.
 *
 * Semantic fence grammar (Markdown-safe, readable even in raw viewers):
 *
 *   :::chapter id="ch-01" number="01" title="Core Marriage Architecture" subtitle="D1, D9 & the Seventh House"
 *   ## Chapter 01 · Core Marriage Architecture
 *
 *   :::timing label="Venus Antardasha" tier="antardasha" start="2026-04-12" end="2028-12-13" sub_label="Optional" sub_start="2026-07-01" sub_end="2026-10-15"
 *   Optional concise timing note.
 *   :::/timing
 *
 *   :::reading headline="A bespoke subject headline for this reader"
 *   Substantial, warm, self-contained personal interpretation with zero assumed astrology jargon.
 *   :::/reading
 *
 *   :::foundations title="The astrological foundations"
 *   Full, uncompromising technical investigation with supporting & competing evidence.
 *   :::/foundations
 *
 *   :::callout title="Understanding the scope" tone="note"
 *   Optional calm note or practical guidance.
 *   :::/callout
 *   :::/chapter
 */

export const SIGNATURE_DOSSIER_FENCE_NAMES = [
  'chapter',
  'reading',
  'foundations',
  'timing',
  'callout',
] as const;

export type SignatureDossierFenceName = (typeof SIGNATURE_DOSSIER_FENCE_NAMES)[number];

export type DossierTimingTier =
  | 'mahadasha'
  | 'antardasha'
  | 'pratyantardasha'
  | 'highlight';

export type DossierCalloutTone = 'note' | 'guidance' | 'caution' | 'highlight';

export interface DossierTimingBlock {
  label: string;
  startIso: string | null;
  endIso: string | null;
  subLabel: string | null;
  subStartIso: string | null;
  subEndIso: string | null;
  tier: DossierTimingTier;
  note: string;
}

export interface DossierCalloutBlock {
  title: string | null;
  tone: DossierCalloutTone;
  body: string;
}

export interface DossierReadingLayer {
  headline: string | null;
  body: string;
}

export interface DossierFoundationsLayer {
  title: string | null;
  body: string;
}

export interface DossierChapter {
  id: string;
  number: string | null;
  title: string;
  subtitle: string | null;
  reading: DossierReadingLayer | null;
  foundations: DossierFoundationsLayer | null;
  timings: DossierTimingBlock[];
  callouts: DossierCalloutBlock[];
  /** Preserved chapter prose outside structured reading/foundations/timing/callout blocks, or full section text for legacy unstructured reports. */
  body: string;
  /** Any extra reading/foundations blocks if a chapter emits more than one. */
  extraSections: Array<{ heading: string; body: string }>;
  /** True if one or more fences inside this chapter were unclosed/malformed (all text still preserved). */
  malformed?: boolean;
}

export interface DossierIndexEntry {
  id: string;
  number: string | null;
  title: string;
  subtitle?: string;
}

export interface ParsedSignatureDossier {
  isStructured: boolean;
  preamble: string;
  chapters: DossierChapter[];
  closing: string;
  hasLegacySimpleReadingTags: boolean;
  strippedRawMarkerCount: number;
}

export type EditorialLeakCategory =
  | 'internal_code'
  | 'engineering_jargon'
  | 'mechanical_label'
  | 'raw_marker';

export interface EditorialLeakWarning {
  category: EditorialLeakCategory;
  token: string;
  message: string;
  count: number;
  sampleExcerpt: string;
}

const LEGACY_SIMPLE_READING_MARKER_RE = /<<<\s*(?:END_)?SIMPLE_READING\s*>>>/gi;
const STRAY_TRIPLE_ANGLE_MARKER_RE = /<<<\s*(?:END_)?[A-Z][A-Z0-9_]{1,40}\s*>>>/g;

const ISO_DATE_RE = /^\d{4}-\d{2}-\d{2}$/;
const FENCE_OPEN_RE = /^:::(chapter|reading|foundations|timing|callout)(?:\s+(.*))?$/i;
const FENCE_CLOSE_NAMED_RE = /^:::\/(chapter|reading|foundations|timing|callout)\s*$/i;
const FENCE_CLOSE_BARE_RE = /^:::\s*$/;
const MARKDOWN_HEADING_RE = /^(#{1,3})\s+(.+?)\s*$/;
const CHAPTER_HEADING_PREFIX_RE = /^chapter\s+(\d{1,3})\s*[·:\-—]\s*(.+)$/i;

const ATTR_PAIR_RE = /([a-zA-Z_][a-zA-Z0-9_]*)\s*=\s*(?:"((?:\\.|[^"\\])*)"|'((?:\\.|[^'\\])*)'|([^\s"']+))/g;

const DOSSIER_FORMAT_SLUG_RE = /(?:dossier|elegant|signature)/i;

function normalizeIsoDate(value: string | undefined | null): string | null {
  if (!value) return null;
  const trimmed = value.trim();
  if (!ISO_DATE_RE.test(trimmed)) return null;
  const [y, m, d] = trimmed.split('-').map(Number);
  if (m < 1 || m > 12 || d < 1 || d > 31) return null;
  const check = new Date(Date.UTC(y, m - 1, d));
  if (
    check.getUTCFullYear() !== y ||
    check.getUTCMonth() !== m - 1 ||
    check.getUTCDate() !== d
  ) {
    return null;
  }
  return trimmed;
}

function normalizeTimingTier(value: string | undefined | null): DossierTimingTier {
  const lower = (value || '').trim().toLowerCase();
  if (lower === 'mahadasha' || lower === 'md') return 'mahadasha';
  if (lower === 'antardasha' || lower === 'ad' || lower === 'bhukti') return 'antardasha';
  if (lower === 'pratyantardasha' || lower === 'pd') return 'pratyantardasha';
  return 'highlight';
}

function normalizeCalloutTone(value: string | undefined | null): DossierCalloutTone {
  const lower = (value || '').trim().toLowerCase();
  if (lower === 'guidance' || lower === 'practice' || lower === 'action') return 'guidance';
  if (lower === 'caution' || lower === 'warning' || lower === 'scope') return 'caution';
  if (lower === 'highlight' || lower === 'key') return 'highlight';
  return 'note';
}

function parseFenceAttributes(rawAttrs: string | undefined): Record<string, string> {
  const attrs: Record<string, string> = {};
  if (!rawAttrs) return attrs;
  let match: RegExpExecArray | null;
  ATTR_PAIR_RE.lastIndex = 0;
  while ((match = ATTR_PAIR_RE.exec(rawAttrs)) !== null) {
    const key = match[1].toLowerCase();
    const val = (match[2] ?? match[3] ?? match[4] ?? '').replace(/\\"/g, '"').replace(/\\'/g, "'").trim();
    attrs[key] = val;
  }
  return attrs;
}

function slugifyHeadingId(text: string, fallbackIdx: number): string {
  const cleaned = text
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 64);
  return cleaned || `section-${fallbackIdx + 1}`;
}

function cleanBlockLines(lines: string[]): string {
  return lines.join('\n').replace(/^\n+/, '').replace(/\n+$/, '').trim();
}

function isDuplicateChapterTitleHeading(line: string, chapter: DossierChapter): boolean {
  const m = MARKDOWN_HEADING_RE.exec(line.trim());
  if (!m) return false;
  const headingText = m[2].trim();
  if (headingText.toLowerCase() === chapter.title.trim().toLowerCase()) return true;
  const prefixed = CHAPTER_HEADING_PREFIX_RE.exec(headingText);
  if (prefixed && prefixed[2].trim().toLowerCase() === chapter.title.trim().toLowerCase()) {
    return true;
  }
  return false;
}

/**
 * Removes ONLY raw formatting markers (e.g., `<<<SIMPLE_READING>>>`,
 * `<<<END_SIMPLE_READING>>>`, and stray `<<<...>>>` tags) at render time.
 * Never deletes surrounding prose or mutates saved DB records.
 */
export function stripRawFormattingMarkers(markdown: string): {
  cleaned: string;
  hasLegacySimpleReadingTags: boolean;
  strippedRawMarkerCount: number;
} {
  const source = String(markdown || '').replace(/\r\n/g, '\n');
  if (!source) {
    return {
      cleaned: '',
      hasLegacySimpleReadingTags: false,
      strippedRawMarkerCount: 0,
    };
  }

  let hasLegacySimpleReadingTags = false;
  let strippedRawMarkerCount = 0;

  let cleaned = source.replace(LEGACY_SIMPLE_READING_MARKER_RE, () => {
    hasLegacySimpleReadingTags = true;
    strippedRawMarkerCount += 1;
    return '';
  });

  cleaned = cleaned.replace(STRAY_TRIPLE_ANGLE_MARKER_RE, () => {
    strippedRawMarkerCount += 1;
    return '';
  });

  if (strippedRawMarkerCount > 0) {
    cleaned = cleaned.replace(/\n{3,}/g, '\n\n').trim();
  }

  return {
    cleaned,
    hasLegacySimpleReadingTags,
    strippedRawMarkerCount,
  };
}

/**
 * Decides whether `SIGNATURE_DOSSIER_FORMAT_INSTRUCTIONS` should be appended for a
 * Vedic Instant Clarity synthesis pass.
 *
 * - Default/missing/empty Admin output format → `true` (apply Signature Dossier contract).
 * - Admin output format slug matching dossier/elegant/signature → `true` (reinforce contract).
 * - Explicit Admin non-dossier custom format with a resolved body → `false` (preserve Admin override).
 */
export function shouldApplySignatureDossierFormat(opts: {
  outputFormatSlug?: string | null;
  outputFormatBody?: string | null;
}): boolean {
  const slug = typeof opts.outputFormatSlug === 'string' ? opts.outputFormatSlug.trim() : '';
  const body = typeof opts.outputFormatBody === 'string' ? opts.outputFormatBody.trim() : '';
  if (!slug || !body) return true;
  if (DOSSIER_FORMAT_SLUG_RE.test(slug)) return true;
  return false;
}

function parseLegacyUnstructuredMarkdown(
  cleaned: string,
  hasLegacySimpleReadingTags: boolean,
  strippedRawMarkerCount: number
): ParsedSignatureDossier {
  const lines = cleaned.split('\n');
  const preambleLines: string[] = [];
  const chapters: DossierChapter[] = [];
  const usedIds = new Set<string>();

  let currentChapter: DossierChapter | null = null;
  let currentLines: string[] = [];

  const uniqueId = (base: string): string => {
    let candidate = base;
    let suffix = 2;
    while (usedIds.has(candidate)) {
      candidate = `${base}-${suffix++}`;
    }
    usedIds.add(candidate);
    return candidate;
  };

  const flushChapter = () => {
    if (!currentChapter) return;
    currentChapter.body = cleanBlockLines(currentLines);
    chapters.push(currentChapter);
    currentChapter = null;
    currentLines = [];
  };

  for (const line of lines) {
    const match = MARKDOWN_HEADING_RE.exec(line.trim());
    // Group legacy reports by `##` headings; if no `##` headings exist yet, also accept `###`.
    const isMajorHeading = match && match[1].length === 2;
    if (isMajorHeading && match) {
      flushChapter();
      const rawTitle = match[2].trim();
      const chMatch = CHAPTER_HEADING_PREFIX_RE.exec(rawTitle);
      const number = chMatch ? chMatch[1].padStart(2, '0') : null;
      const title = chMatch ? chMatch[2].trim() : rawTitle;
      currentChapter = {
        id: uniqueId(slugifyHeadingId(title, chapters.length)),
        number,
        title,
        subtitle: null,
        reading: null,
        foundations: null,
        timings: [],
        callouts: [],
        body: '',
        extraSections: [],
      };
      continue;
    }

    if (currentChapter) {
      currentLines.push(line);
    } else {
      preambleLines.push(line);
    }
  }
  flushChapter();

  // Fallback for legacy reports that only used `###` headings.
  if (chapters.length === 0) {
    const h3Preamble: string[] = [];
    let activeH3: DossierChapter | null = null;
    let activeH3Lines: string[] = [];

    const flushH3 = () => {
      if (!activeH3) return;
      activeH3.body = cleanBlockLines(activeH3Lines);
      chapters.push(activeH3);
      activeH3 = null;
      activeH3Lines = [];
    };

    for (const line of lines) {
      const match = MARKDOWN_HEADING_RE.exec(line.trim());
      if (match && match[1].length === 3) {
        flushH3();
        const rawTitle = match[2].trim();
        activeH3 = {
          id: uniqueId(slugifyHeadingId(rawTitle, chapters.length)),
          number: null,
          title: rawTitle,
          subtitle: null,
          reading: null,
          foundations: null,
          timings: [],
          callouts: [],
          body: '',
          extraSections: [],
        };
        continue;
      }
      if (activeH3) {
        activeH3Lines.push(line);
      } else {
        h3Preamble.push(line);
      }
    }
    flushH3();

    if (chapters.length > 0) {
      return {
        isStructured: false,
        preamble: cleanBlockLines(h3Preamble),
        chapters,
        closing: '',
        hasLegacySimpleReadingTags,
        strippedRawMarkerCount,
      };
    }
  }

  return {
    isStructured: false,
    preamble: cleanBlockLines(preambleLines),
    chapters,
    closing: '',
    hasLegacySimpleReadingTags,
    strippedRawMarkerCount,
  };
}

/**
 * Fault-tolerant semantic dossier parser.
 *
 * Guarantees:
 * - Zero dropped prose, even on unclosed or malformed fences.
 * - Backward compatible with legacy unstructured reports (`isStructured: false`).
 * - Defensively strips ONLY raw formatting markers (`<<<SIMPLE_READING>>>`, etc.) without mutating DB content.
 */
export function parseSignatureDossier(markdown: string): ParsedSignatureDossier {
  const { cleaned, hasLegacySimpleReadingTags, strippedRawMarkerCount } =
    stripRawFormattingMarkers(markdown);

  if (!cleaned) {
    return {
      isStructured: false,
      preamble: '',
      chapters: [],
      closing: '',
      hasLegacySimpleReadingTags,
      strippedRawMarkerCount,
    };
  }

  const hasSemanticFence = /^:::(?:chapter|reading|foundations|timing|callout)\b/im.test(
    cleaned
  );
  if (!hasSemanticFence) {
    return parseLegacyUnstructuredMarkdown(
      cleaned,
      hasLegacySimpleReadingTags,
      strippedRawMarkerCount
    );
  }

  const lines = cleaned.split('\n');
  const preambleLines: string[] = [];
  const closingLines: string[] = [];
  const chapters: DossierChapter[] = [];
  const usedIds = new Set<string>();

  const uniqueId = (base: string): string => {
    let candidate = base;
    let suffix = 2;
    while (usedIds.has(candidate)) {
      candidate = `${base}-${suffix++}`;
    }
    usedIds.add(candidate);
    return candidate;
  };

  let activeChapter: DossierChapter | null = null;
  let chapterBodyLines: string[] = [];
  let sawAnyChapterClosed = false;

  type ActiveSubBlock = {
    kind: 'reading' | 'foundations' | 'timing' | 'callout';
    attrs: Record<string, string>;
    lines: string[];
  };
  let activeSub: ActiveSubBlock | null = null;

  const ensureChapter = (): DossierChapter => {
    if (!activeChapter) {
      const idx = chapters.length;
      activeChapter = {
        id: uniqueId(`chapter-${String(idx + 1).padStart(2, '0')}`),
        number: String(idx + 1).padStart(2, '0'),
        title: `Section ${idx + 1}`,
        subtitle: null,
        reading: null,
        foundations: null,
        timings: [],
        callouts: [],
        body: '',
        extraSections: [],
        malformed: true,
      };
    }
    return activeChapter;
  };

  const finalizeSubBlock = (explicitClose: boolean) => {
    if (!activeSub) return;
    const ch = ensureChapter();
    if (!explicitClose) {
      ch.malformed = true;
    }
    const content = cleanBlockLines(activeSub.lines);
    const attrs = activeSub.attrs;

    if (activeSub.kind === 'reading') {
      const headline = attrs.headline || attrs.title || null;
      if (!ch.reading) {
        ch.reading = { headline, body: content };
      } else if (content) {
        ch.extraSections.push({
          heading: headline || 'Further perspective',
          body: content,
        });
      }
    } else if (activeSub.kind === 'foundations') {
      const title = attrs.title || attrs.heading || 'The astrological foundations';
      if (!ch.foundations) {
        ch.foundations = { title, body: content };
      } else if (content) {
        ch.extraSections.push({
          heading: title,
          body: content,
        });
      }
    } else if (activeSub.kind === 'timing') {
      const label = attrs.label || attrs.title || 'Active period';
      ch.timings.push({
        label,
        startIso: normalizeIsoDate(attrs.start || attrs.startiso || attrs.start_iso),
        endIso: normalizeIsoDate(attrs.end || attrs.endiso || attrs.end_iso),
        subLabel: attrs.sub_label || attrs.sublabel || attrs.sub || null,
        subStartIso: normalizeIsoDate(
          attrs.sub_start || attrs.substart || attrs.sub_start_iso || attrs.substartiso
        ),
        subEndIso: normalizeIsoDate(
          attrs.sub_end || attrs.subend || attrs.sub_end_iso || attrs.subendiso
        ),
        tier: normalizeTimingTier(attrs.tier),
        note: content,
      });
    } else if (activeSub.kind === 'callout') {
      if (content || attrs.title) {
        ch.callouts.push({
          title: attrs.title || null,
          tone: normalizeCalloutTone(attrs.tone),
          body: content,
        });
      }
    }

    activeSub = null;
  };

  const finalizeChapter = (explicitClose: boolean) => {
    if (activeSub) {
      finalizeSubBlock(false);
    }
    if (!activeChapter) return;
    if (!explicitClose) {
      activeChapter.malformed = true;
    }
    const filteredBodyLines = chapterBodyLines.filter((l, idx) => {
      if (idx === 0 && isDuplicateChapterTitleHeading(l, activeChapter!)) return false;
      return true;
    });
    activeChapter.body = cleanBlockLines(filteredBodyLines);
    chapters.push(activeChapter);
    activeChapter = null;
    chapterBodyLines = [];
    if (explicitClose) {
      sawAnyChapterClosed = true;
    }
  };

  for (const line of lines) {
    const trimmed = line.trim();

    const openMatch = FENCE_OPEN_RE.exec(trimmed);
    if (openMatch) {
      const kind = openMatch[1].toLowerCase() as SignatureDossierFenceName;
      const attrs = parseFenceAttributes(openMatch[2]);

      if (kind === 'chapter') {
        if (activeChapter) {
          finalizeChapter(false);
        }
        const nextNum =
          attrs.number ||
          attrs.num ||
          String(chapters.length + 1).padStart(2, '0');
        const title = attrs.title || `Chapter ${nextNum}`;
        const rawId = attrs.id || `ch-${nextNum}-${slugifyHeadingId(title, chapters.length)}`;
        activeChapter = {
          id: uniqueId(rawId.toLowerCase().replace(/[^a-z0-9\-_]+/g, '-').replace(/^-+|-+$/g, '') || `chapter-${nextNum}`),
          number: nextNum ? String(nextNum).trim() : null,
          title: title.trim(),
          subtitle: attrs.subtitle ? attrs.subtitle.trim() : null,
          reading: null,
          foundations: null,
          timings: [],
          callouts: [],
          body: '',
          extraSections: [],
        };
        chapterBodyLines = [];
        sawAnyChapterClosed = false;
        continue;
      }

      // Opening a sub-block closes any previously open sub-block gracefully (zero lost text).
      if (activeSub) {
        finalizeSubBlock(false);
      }
      ensureChapter();
      activeSub = {
        kind,
        attrs,
        lines: [],
      };
      continue;
    }

    const closeNamedMatch = FENCE_CLOSE_NAMED_RE.exec(trimmed);
    if (closeNamedMatch) {
      const kind = closeNamedMatch[1].toLowerCase() as SignatureDossierFenceName;
      if (kind === 'chapter') {
        finalizeChapter(true);
      } else if (activeSub && activeSub.kind === kind) {
        finalizeSubBlock(true);
      } else if (activeSub) {
        // Mismatched named close — still close active sub-block without losing text.
        finalizeSubBlock(false);
      } else if (activeChapter) {
        activeChapter.malformed = true;
      }
      continue;
    }

    if (FENCE_CLOSE_BARE_RE.test(trimmed)) {
      if (activeSub) {
        finalizeSubBlock(true);
      } else if (activeChapter) {
        finalizeChapter(true);
      }
      continue;
    }

    if (activeSub) {
      activeSub.lines.push(line);
    } else if (activeChapter) {
      // Avoid duplicating a lone leading heading line identical to the chapter title.
      if (
        chapterBodyLines.length === 0 &&
        trimmed.length > 0 &&
        isDuplicateChapterTitleHeading(trimmed, activeChapter)
      ) {
        continue;
      }
      chapterBodyLines.push(line);
    } else if (chapters.length === 0 && !sawAnyChapterClosed) {
      preambleLines.push(line);
    } else {
      closingLines.push(line);
    }
  }

  // Flush any trailing open fences cleanly (zero lost text).
  if (activeSub) {
    finalizeSubBlock(false);
  }
  if (activeChapter) {
    finalizeChapter(false);
  }

  return {
    isStructured: true,
    preamble: cleanBlockLines(preambleLines),
    chapters,
    closing: cleanBlockLines(closingLines),
    hasLegacySimpleReadingTags,
    strippedRawMarkerCount,
  };
}

/**
 * Produces an ordered, clickable dossier Index for both structured and legacy reports.
 */
export function buildDossierIndex(parsed: ParsedSignatureDossier): DossierIndexEntry[] {
  return parsed.chapters.map((ch) => ({
    id: ch.id,
    number: ch.number,
    title: ch.title,
    ...(ch.subtitle ? { subtitle: ch.subtitle } : {}),
  }));
}

interface LeakPatternSpec {
  category: EditorialLeakCategory;
  token: string;
  regex: RegExp;
  message: string;
}

const EDITORIAL_LEAK_PATTERNS: readonly LeakPatternSpec[] = [
  {
    category: 'internal_code',
    token: 'K01–K10',
    regex: /\bK(?:0[1-9]|10)\b/g,
    message: 'Internal analytical kernel identifier leaked into user-facing prose.',
  },
  {
    category: 'internal_code',
    token: 'Q01–Q08',
    regex: /\bQ0[1-8]\b/g,
    message: 'Internal quantitative module identifier leaked into user-facing prose.',
  },
  {
    category: 'internal_code',
    token: 'T01–T08',
    regex: /\bT0[1-8]\b/g,
    message: 'Internal temporal engine identifier leaked into user-facing prose.',
  },
  {
    category: 'internal_code',
    token: 'AT01–AT08',
    regex: /\bAT0[1-8]\b/g,
    message: 'Internal analytical toolkit identifier leaked into user-facing prose.',
  },
  {
    category: 'internal_code',
    token: 'LOCO',
    regex: /\bLOCO\b/g,
    message: 'Internal leave-one-chart-out code leaked into user-facing prose.',
  },
  {
    category: 'internal_code',
    token: 'LOMO',
    regex: /\bLOMO\b/g,
    message: 'Internal leave-one-method-out code leaked into user-facing prose.',
  },
  {
    category: 'engineering_jargon',
    token: 'temporal engine',
    regex: /\btemporal engine\b/gi,
    message: 'Internal engineering term "temporal engine" leaked; prefer calm editorial phrasing.',
  },
  {
    category: 'engineering_jargon',
    token: 'fallback ephemeris',
    regex: /\bfallback ephemeris\b/gi,
    message: 'Internal engineering term "fallback ephemeris" leaked; describe data limits naturally.',
  },
  {
    category: 'engineering_jargon',
    token: 'deliverability rating',
    regex: /\bdeliverability rating\b/gi,
    message: 'Mechanical phrase "deliverability rating" leaked into user-facing prose.',
  },
  {
    category: 'engineering_jargon',
    token: 'cross-clock survival',
    regex: /\bcross-clock survival\b/gi,
    message: 'Mechanical phrase "cross-clock survival" leaked into user-facing prose.',
  },
  {
    category: 'mechanical_label',
    token: 'Timing headline:',
    regex: /\bTiming headline:/gi,
    message: 'Mechanical label "Timing headline:" leaked; use natural chapter/timing prose.',
  },
  {
    category: 'raw_marker',
    token: '<<<SIMPLE_READING>>>',
    regex: /<<<\s*(?:END_)?SIMPLE_READING\s*>>>/gi,
    message: 'Legacy ChatBot Dual-Reading marker leaked into Instant Clarity output.',
  },
  {
    category: 'raw_marker',
    token: '<<<...>>>',
    regex: /<<<\s*(?:END_)?[A-Z][A-Z0-9_]{1,40}\s*>>>/g,
    message: 'Raw internal delimiter marker leaked into report output.',
  },
];

function extractExcerpt(source: string, index: number, matchLen: number): string {
  const start = Math.max(0, index - 36);
  const end = Math.min(source.length, index + matchLen + 36);
  return source.slice(start, end).replace(/\s+/g, ' ').trim();
}

/**
 * Deterministic editorial-leak detector.
 *
 * Strictly DETECTION ONLY — never mutates, deletes, or rewrites prose.
 * Preserves all legitimate classical Jyotisha terms (Shadbala, Navamsa,
 * Darakaraka, Antardasha, Ashtakavarga, Vimshottari, Nakshatra, etc.).
 */
export function detectEditorialLeakWarnings(markdown: string): EditorialLeakWarning[] {
  const source = String(markdown || '');
  if (!source) return [];

  const warnings: EditorialLeakWarning[] = [];

  for (const spec of EDITORIAL_LEAK_PATTERNS) {
    spec.regex.lastIndex = 0;
    let count = 0;
    let firstIndex = -1;
    let firstLen = 0;
    let match: RegExpExecArray | null;

    while ((match = spec.regex.exec(source)) !== null) {
      count += 1;
      if (firstIndex === -1) {
        firstIndex = match.index;
        firstLen = match[0].length;
      }
      if (match[0].length === 0) break;
    }

    if (count > 0) {
      warnings.push({
        category: spec.category,
        token: spec.token,
        message: spec.message,
        count,
        sampleExcerpt: extractExcerpt(source, firstIndex, firstLen),
      });
    }
  }

  return warnings;
}

/**
 * Permanent editorial & structural doctrine for Instant Clarity Signature Dossiers.
 * Appended ONLY from `server/workers/reportWorker.ts` when using the default /
 * Elegant Structured Dossier format (never in ChatBot or Companions).
 */
export const SIGNATURE_DOSSIER_FORMAT_INSTRUCTIONS = [
  'SIGNATURE DOSSIER EDITORIAL & PRESENTATION CONTRACT (INSTANT CLARITY)',
  '',
  'You are crafting a publication-grade CosmicCouncil Signature Dossier — calm, warm, rigorous, and deeply personal. Use the semantic dossier structure below so the reading surface renders cleanly while staying readable as plain Markdown.',
  '',
  '1. TWO EQUALLY IMPORTANT LAYERS IN EVERY SUBSTANTIVE CHAPTER:',
  '   - **Layer 1 — Personal Interpretation (`:::reading headline="..."`)**:',
  '     Write a substantial, nuanced, expressive, self-contained reading addressed warmly to the reader. Assume ZERO prior astrology knowledge. Give it a bespoke, evocative subject headline reflecting what this chapter actually means in their life — NEVER use generic labels such as "Simple Reading", "Essence", "Summary", "Plain English", or "TL;DR".',
  '   - **Layer 2 — Astrological Foundations (`:::foundations title="The astrological foundations"`)**:',
  '     Follow immediately with the full, uncompromising technical investigation: exact sidereal signs, houses, degrees, nakshatras, padas, divisional charts, lordships, aspects, yogas, dashas, transits, supporting AND competing evidence, and honest adjudication. NEVER dilute, abbreviate, or drop classical depth to make the dossier feel lighter.',
  '   - Keep both layers 100% consistent with ONE unified investigation. ZERO contradiction, ZERO new claims in one layer absent from the other, and NO arbitrary word-count caps on either layer — let genuine chart substance determine length.',
  '',
  '2. SEMANTIC FENCE FORMAT (EXACT, CLEAN, MARKDOWN-SAFE):',
  '   Open the dossier with a crisp `# Title` and brief non-mechanical `Overview` preamble before Chapter 01 (if helpful). Then structure every major section as:',
  '',
  '   :::chapter id="ch-01" number="01" title="<Exact Chapter Title>" subtitle="<Short thematic subtitle>"',
  '   ## Chapter 01 · <Exact Chapter Title>',
  '',
  '   :::timing label="<Period Name>" tier="antardasha" start="YYYY-MM-DD" end="YYYY-MM-DD"',
  '   Optional one-sentence plain-English orientation for this period (ONLY include :::timing when exact dates exist in authoritative evidence — NEVER invent dates).',
  '   :::/timing',
  '',
  '   :::reading headline="<Bespoke subject headline>"',
  '   <Substantial, warm, self-contained personal interpretation>',
  '   :::/reading',
  '',
  '   :::foundations title="The astrological foundations"',
  '   <Full, rigorous technical investigation with tables where helpful>',
  '   :::/foundations',
  '',
  '   :::callout title="<Natural optional heading>" tone="guidance"',
  '   <Optional grounded takeaway, reflection, or scope note>',
  '   :::/callout',
  '   :::/chapter',
  '',
  '   - Allowed `tier` values for `:::timing`: `mahadasha`, `antardasha`, `pratyantardasha`, `highlight`. Optional sub-period attributes: `sub_label`, `sub_start`, `sub_end`.',
  '   - Allowed `tone` values for `:::callout`: `note`, `guidance`, `caution`, `highlight`.',
  '   - Always close every opened fence explicitly (`:::/timing`, `:::/reading`, `:::/foundations`, `:::/callout`, `:::/chapter`).',
  '   - Include the `## Chapter XX · <Title>` line inside each chapter for clean raw-Markdown readability.',
  '   - Conclude with a calm closing chapter covering `Scope of the interpretation` and grounded `Key Takeaways` (using the same `:::chapter` contract, or a concise final chapter).',
  '',
  '3. VOICE, HONESTY & TERMINOLOGY DISCIPLINE:',
  '   - Prefer calm editorial section headings: `Overview`, `Understanding the timing`, `Scope of the interpretation`, `Key Takeaways`.',
  '   - NEVER expose internal engineering identifiers, audit codes, or mechanical pipeline labels in user-facing prose (never write `K01`–`K10`, `Q01`–`Q08`, `T01`–`T08`, `AT01`–`AT08`, `LOCO`, `LOMO`, `temporal engine`, `fallback ephemeris`, `deliverability rating`, `cross-clock survival`, or `Timing headline:`).',
  '   - Authentic classical Jyotisha terms (Shadbala, Navamsa, Darakaraka, Antardasha, Ashtakavarga, Nakshatra, Pada, Vimshottari, Gochar, etc.) BELONG in Astrological Foundations — explain them naturally when introduced in Personal Interpretation.',
  '   - Explain consequential missing or uncertain data naturally ONLY when it materially affects the reading — NEVER dump an inventory of unused methodologies.',
  '   - ZERO fear-mongering, ZERO fatalism, ZERO medical/legal diagnoses, ZERO guaranteed financial claims, ZERO fabricated probability percentages or composite scores, and ZERO unfalsifiable excuses (never say "if this event does not happen, blame weak Venus/Saturn").',
  '   - Do NOT invent comparative superlatives (e.g. "the single most important period of your entire life") unless you explicitly compared the full relevant horizon in authoritative evidence.',
  '   - NEVER emit `<<<SIMPLE_READING>>>`, `<<<END_SIMPLE_READING>>>`, or any third redundant summary block.',
].join('\n');
