import {
  buildNativeLanguageEditorialDoctrine,
  resolveLanguageMeta,
} from '../../lib/languageCatalog';
import { SIGNATURE_DOSSIER_FENCE_NAMES } from '../../lib/signatureDossier';
import {
  createOpenRouterCompletion,
  getUtilityModelAsync,
} from './openrouter';

const DEFAULT_MAX_CHUNK_CHARS = 3800;

const FENCE_NAME_GROUP = SIGNATURE_DOSSIER_FENCE_NAMES.join('|');
const DOSSIER_FENCE_OPEN_RE = new RegExp(`^:::(${FENCE_NAME_GROUP})(?:\\s+.*)?$`, 'i');
const DOSSIER_FENCE_CLOSE_NAMED_RE = new RegExp(`^:::/(${FENCE_NAME_GROUP})\\s*$`, 'i');
const DOSSIER_FENCE_CLOSE_BARE_RE = /^:::\s*$/;

function splitOversizedParagraphs(text: string, maxChars: number): string[] {
  const paragraphs = text.split(/\n{2,}/);
  const out: string[] = [];
  let sub = '';

  for (const para of paragraphs) {
    if (!para.trim()) continue;
    if (sub && sub.length + para.length + 2 > maxChars) {
      out.push(sub.trim());
      sub = para;
    } else {
      sub = sub ? `${sub}\n\n${para}` : para;
    }
  }
  if (sub.trim()) {
    if (sub.length > maxChars * 1.5) {
      // Split on line boundaries before resorting to hard slicing so fence lines are never cut mid-marker.
      const lines = sub.split('\n');
      let lineBuf = '';
      for (const line of lines) {
        if (lineBuf && lineBuf.length + line.length + 1 > maxChars) {
          out.push(lineBuf.trim());
          lineBuf = line;
        } else {
          lineBuf = lineBuf ? `${lineBuf}\n${line}` : line;
        }
      }
      if (lineBuf.trim()) {
        if (lineBuf.length > maxChars * 1.5) {
          for (let i = 0; i < lineBuf.length; i += maxChars) {
            const slice = lineBuf.slice(i, i + maxChars).trim();
            if (slice) out.push(slice);
          }
        } else {
          out.push(lineBuf.trim());
        }
      }
    } else {
      out.push(sub.trim());
    }
  }
  return out;
}

/**
 * Splits a Markdown report into safe section- and semantic-fence-aware chunks so long dossiers
 * never truncate silently or split open/close `:::chapter`, `:::reading`, `:::foundations`,
 * `:::timing`, or `:::callout` fences unnecessarily when translated.
 */
export function splitMarkdownIntoTranslationChunks(
  markdown: string,
  maxChars = DEFAULT_MAX_CHUNK_CHARS
): string[] {
  const normalized = String(markdown || '').replace(/\r\n/g, '\n').trim();
  if (!normalized) return [];
  if (normalized.length <= maxChars) return [normalized];

  const lines = normalized.split('\n');
  const hasDossierFences = /^:::(?:chapter|reading|foundations|timing|callout)\b/im.test(
    normalized
  );

  // Split top-level units: either `:::chapter ... :::/chapter` (when fences exist) or heading sections.
  const sections: string[] = [];
  let buffer: string[] = [];
  const stack: string[] = [];

  for (const line of lines) {
    const trimmed = line.trim();
    const openMatch = DOSSIER_FENCE_OPEN_RE.exec(trimmed);
    const closeNamedMatch = DOSSIER_FENCE_CLOSE_NAMED_RE.exec(trimmed);
    const isBareClose = DOSSIER_FENCE_CLOSE_BARE_RE.test(trimmed);

    if (openMatch) {
      const name = openMatch[1].toLowerCase();
      // Start a fresh top-level section when a new chapter begins at depth 0.
      if (name === 'chapter' && stack.length === 0 && buffer.length > 0) {
        sections.push(buffer.join('\n').trim());
        buffer = [];
      }
      stack.push(name);
      buffer.push(line);
      continue;
    }

    if (closeNamedMatch) {
      const name = closeNamedMatch[1].toLowerCase();
      buffer.push(line);
      const lastIdx = stack.lastIndexOf(name);
      if (lastIdx !== -1) {
        stack.splice(lastIdx, stack.length - lastIdx);
      }
      if (stack.length === 0 && name === 'chapter') {
        sections.push(buffer.join('\n').trim());
        buffer = [];
      }
      continue;
    }

    if (isBareClose) {
      buffer.push(line);
      const popped = stack.pop();
      if (stack.length === 0 && popped === 'chapter') {
        sections.push(buffer.join('\n').trim());
        buffer = [];
      }
      continue;
    }

    if (stack.length === 0 && /^#{1,3}\s+/.test(trimmed) && buffer.length > 0 && !hasDossierFences) {
      sections.push(buffer.join('\n').trim());
      buffer = [line];
      continue;
    }

    buffer.push(line);
  }
  if (buffer.length > 0) {
    sections.push(buffer.join('\n').trim());
  }

  // Split an oversized `:::chapter ... :::/chapter` section between closed inner sub-blocks
  // while keeping the outer chapter open/close lines balanced across the resulting sub-chunks.
  const splitOversizedSection = (section: string): string[] => {
    const secLines = section.split('\n');
    const firstTrimmed = secLines[0]?.trim() || '';
    const lastTrimmed = secLines[secLines.length - 1]?.trim() || '';
    const firstOpen = DOSSIER_FENCE_OPEN_RE.exec(firstTrimmed);
    const hasChapterWrap =
      Boolean(firstOpen && firstOpen[1].toLowerCase() === 'chapter') &&
      (DOSSIER_FENCE_CLOSE_NAMED_RE.test(lastTrimmed) &&
        /chapter/i.test(lastTrimmed));

    if (!hasChapterWrap) {
      return splitOversizedParagraphs(section, maxChars);
    }

    const openLine = secLines[0];
    const closeLine = secLines[secLines.length - 1];
    const innerLines = secLines.slice(1, -1);

    // Group inner content into atomic sub-blocks (`:::reading ... :::/reading`, etc.) or loose prose.
    const innerBlocks: string[] = [];
    let blk: string[] = [];
    let innerDepth = 0;

    for (const line of innerLines) {
      const trimmed = line.trim();
      const innerOpen = DOSSIER_FENCE_OPEN_RE.exec(trimmed);
      const innerCloseNamed = DOSSIER_FENCE_CLOSE_NAMED_RE.exec(trimmed);
      const innerCloseBare = DOSSIER_FENCE_CLOSE_BARE_RE.test(trimmed);

      if (innerOpen) {
        if (innerDepth === 0 && blk.some((l) => l.trim().length > 0)) {
          innerBlocks.push(blk.join('\n').trim());
          blk = [];
        }
        innerDepth += 1;
        blk.push(line);
        continue;
      }

      if (innerCloseNamed || innerCloseBare) {
        blk.push(line);
        if (innerDepth > 0) innerDepth -= 1;
        if (innerDepth === 0) {
          innerBlocks.push(blk.join('\n').trim());
          blk = [];
        }
        continue;
      }

      blk.push(line);
    }
    if (blk.some((l) => l.trim().length > 0)) {
      innerBlocks.push(blk.join('\n').trim());
    }

    const wrapOverhead = openLine.length + closeLine.length + 4;
    const innerBudget = Math.max(800, maxChars - wrapOverhead);
    const out: string[] = [];
    let cur = '';

    const pushWrapped = (body: string, isFirst: boolean, isLast: boolean) => {
      const parts: string[] = [];
      if (isFirst) parts.push(openLine);
      parts.push(body);
      if (isLast) parts.push(closeLine);
      out.push(parts.join('\n\n').trim());
    };

    const grouped: string[] = [];
    for (const block of innerBlocks) {
      if (!block) continue;
      if (block.length > innerBudget) {
        if (cur.trim()) {
          grouped.push(cur.trim());
          cur = '';
        }
        // Keep a single oversized sub-block's own fence open/close markers balanced if present.
        const bLines = block.split('\n');
        const bOpen = DOSSIER_FENCE_OPEN_RE.exec(bLines[0]?.trim() || '');
        const bClose =
          DOSSIER_FENCE_CLOSE_NAMED_RE.exec(bLines[bLines.length - 1]?.trim() || '') ||
          (DOSSIER_FENCE_CLOSE_BARE_RE.test(bLines[bLines.length - 1]?.trim() || '') ? [':::'] : null);
        if (bOpen && bClose && bLines.length > 2) {
          const innerPieces = splitOversizedParagraphs(
            bLines.slice(1, -1).join('\n'),
            Math.max(600, innerBudget - bLines[0].length - bLines[bLines.length - 1].length - 4)
          );
          innerPieces.forEach((piece, idx) => {
            const pParts: string[] = [];
            if (idx === 0) pParts.push(bLines[0]);
            pParts.push(piece);
            if (idx === innerPieces.length - 1) pParts.push(bLines[bLines.length - 1]);
            grouped.push(pParts.join('\n').trim());
          });
        } else {
          grouped.push(...splitOversizedParagraphs(block, innerBudget));
        }
        continue;
      }

      if (cur && cur.length + block.length + 2 > innerBudget) {
        grouped.push(cur.trim());
        cur = block;
      } else {
        cur = cur ? `${cur}\n\n${block}` : block;
      }
    }
    if (cur.trim()) {
      grouped.push(cur.trim());
    }

    if (grouped.length === 0) {
      return [section];
    }

    grouped.forEach((g, idx) => {
      pushWrapped(g, idx === 0, idx === grouped.length - 1);
    });
    return out;
  };

  // Pack top-level sections up to maxChars; split oversized sections cleanly.
  const chunks: string[] = [];
  let current = '';

  const flush = () => {
    if (current.trim()) {
      chunks.push(current.trim());
      current = '';
    }
  };

  for (const section of sections) {
    if (!section) continue;
    if (section.length > maxChars) {
      flush();
      chunks.push(...splitOversizedSection(section));
      continue;
    }

    if (current && current.length + section.length + 2 > maxChars) {
      flush();
      current = section;
    } else {
      current = current ? `${current}\n\n${section}` : section;
    }
  }
  flush();

  return chunks;
}

export interface TranslateReportResult {
  translatedMarkdown: string;
  modelUsed: string;
  chunksTranslated: number;
}

/**
 * Translates a completed report's Markdown body into a target language using the
 * Universal Native-Language Editorial Doctrine. Preserves Markdown structure, tables,
 * exact dates, degrees, numbers, and epistemic qualifiers. Always charges 0 credits.
 */
export async function translateReportMarkdown(params: {
  sourceMarkdown: string;
  languageSlugOrCode: string;
  reportTitle?: string | null;
}): Promise<TranslateReportResult> {
  const meta = resolveLanguageMeta(params.languageSlugOrCode);
  if (!meta || meta.code === 'en') {
    throw new Error('Target language must be a supported non-English language.');
  }

  const chunks = splitMarkdownIntoTranslationChunks(params.sourceMarkdown);
  if (chunks.length === 0) {
    throw new Error('Report content is empty and cannot be translated.');
  }

  const modelUsed = await getUtilityModelAsync();
  const doctrine = buildNativeLanguageEditorialDoctrine(meta.slug);

  const systemPrompt = [
    `You are CosmicCouncil's senior editorial translator.`,
    doctrine,
    `STRICT TRANSLATION RULES:`,
    `- Translate the provided Markdown excerpt faithfully into ${meta.englishName} (${meta.nativeName}).`,
    `- Preserve exact Markdown formatting: heading levels (#, ##, ###), bullet lists, numbered lists, bold/italic emphasis, blockquotes, horizontal rules (---), and Markdown tables.`,
    `- Preserve ALL semantic dossier fence lines VERBATIM on their own lines: \`:::chapter\`, \`:::/chapter\`, \`:::reading\`, \`:::/reading\`, \`:::foundations\`, \`:::/foundations\`, \`:::timing\`, \`:::/timing\`, \`:::callout\`, \`:::/callout\`, and standalone \`:::\`. Never rename, drop, merge, or translate fence directive names or attribute keys.`,
    `- Keep ALL \`id="..."\`, \`number="..."\`, \`tier="..."\`, \`tone="..."\`, and ALL ISO dates (\`YYYY-MM-DD\`) in fence attributes and prose EXACTLY intact verbatim. Translate human-readable attribute values (\`title="..."\`, \`subtitle="..."\`, \`headline="..."\`, \`label="..."\`, \`sub_label="..."\`) naturally while preserving the attribute keys and quotes.`,
    `- Keep ALL numbers, dates, date ranges, degrees (e.g., 14°22'), house numbers, percentages, and technical identifiers EXACTLY intact.`,
    `- Do NOT emit \`<<<SIMPLE_READING>>>\` or \`<<<END_SIMPLE_READING>>>\` markers.`,
    `- Do NOT summarize, skip paragraphs, add introductions, add disclaimers, or wrap the output in triple-backtick code fences.`,
    `- Output ONLY the translated Markdown.`,
  ].join('\n\n');

  const translatedChunks: string[] = [];

  for (let i = 0; i < chunks.length; i++) {
    const chunk = chunks[i];
    const headerNote =
      chunks.length > 1
        ? `Section ${i + 1} of ${chunks.length}${params.reportTitle ? ` · Report: ${params.reportTitle}` : ''}\n\n`
        : '';

    const completion = await createOpenRouterCompletion({
      model: modelUsed,
      system: systemPrompt,
      messages: [{ role: 'user', content: `${headerNote}${chunk}` }],
      temperature: 0.2,
      maxTokens: 4000,
    });

    const cleaned = String(completion.text || '')
      .replace(/^```(?:markdown|md)?\s*\n/i, '')
      .replace(/\n```\s*$/, '')
      .trim();

    if (!cleaned) {
      throw new Error(`Translation returned empty output for section ${i + 1} of ${chunks.length}.`);
    }

    translatedChunks.push(cleaned);
  }

  const translatedMarkdown = translatedChunks.join('\n\n').trim();
  if (!translatedMarkdown) {
    throw new Error('Translation produced empty content.');
  }

  return {
    translatedMarkdown,
    modelUsed,
    chunksTranslated: translatedChunks.length,
  };
}
