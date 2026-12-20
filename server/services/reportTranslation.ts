import {
  buildNativeLanguageEditorialDoctrine,
  resolveLanguageMeta,
} from '../../lib/languageCatalog';
import {
  createOpenRouterCompletion,
  getUtilityModelAsync,
} from './openrouter';

const DEFAULT_MAX_CHUNK_CHARS = 3800;

/**
 * Splits a Markdown report into safe section-aware chunks so long dossiers never truncate
 * silently when translated into Indic, CJK, Arabic, or European languages.
 */
export function splitMarkdownIntoTranslationChunks(
  markdown: string,
  maxChars = DEFAULT_MAX_CHUNK_CHARS
): string[] {
  const normalized = String(markdown || '').replace(/\r\n/g, '\n').trim();
  if (!normalized) return [];
  if (normalized.length <= maxChars) return [normalized];

  // Split at heading boundaries (## or ###) while keeping headings attached to their body.
  const sections: string[] = [];
  const lines = normalized.split('\n');
  let buffer: string[] = [];

  for (const line of lines) {
    if (/^#{1,3}\s+/.test(line) && buffer.length > 0) {
      sections.push(buffer.join('\n').trim());
      buffer = [line];
    } else {
      buffer.push(line);
    }
  }
  if (buffer.length > 0) {
    sections.push(buffer.join('\n').trim());
  }

  // Pack sections up to maxChars; split oversized sections on paragraph boundaries.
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
      const paragraphs = section.split(/\n{2,}/);
      let sub = '';
      for (const para of paragraphs) {
        if (!para.trim()) continue;
        if (sub && sub.length + para.length + 2 > maxChars) {
          chunks.push(sub.trim());
          sub = para;
        } else {
          sub = sub ? `${sub}\n\n${para}` : para;
        }
      }
      if (sub.trim()) {
        // Hard-slice extreme single-paragraph edge cases only as last resort.
        if (sub.length > maxChars * 1.5) {
          for (let i = 0; i < sub.length; i += maxChars) {
            const slice = sub.slice(i, i + maxChars).trim();
            if (slice) chunks.push(slice);
          }
        } else {
          chunks.push(sub.trim());
        }
      }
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
    `- Keep ALL numbers, dates, date ranges, degrees (e.g., 14°22'), house numbers, percentages, and technical identifiers EXACTLY intact.`,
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
