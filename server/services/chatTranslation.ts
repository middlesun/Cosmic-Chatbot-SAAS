import {
  buildNativeLanguageEditorialDoctrine,
  resolveLanguageMeta,
} from '../../lib/languageCatalog';
import { splitMarkdownIntoTranslationChunks } from './reportTranslation';
import {
  createOpenRouterCompletion,
  getUtilityModelAsync,
} from './openrouter';

export interface ChatTranslationUsage {
  promptTokens: number;
  completionTokens: number;
  totalTokens: number;
  actualCostUsd: number | null;
  latencyMs: number;
  cachedTokens: number;
  reasoningTokens: number;
}

export interface TranslateChatMessageResult {
  translatedContent: string;
  languageSlug: string;
  languageCode: string;
  languageName: string;
  dir: 'ltr' | 'rtl';
  modelUsed: string;
  chunksTranslated: number;
  usage: ChatTranslationUsage;
}

/**
 * Pure zero-credit translation for chat messages (Council, Consultants, and Instant Clarity
 * follow-up threads). Never invokes the JEV router, CI/TI engine, consultation pipeline,
 * or credit deduction.
 *
 * Preserves Markdown formatting, dates, degrees, numbers, companion `[[BUBBLE]]` delimiters,
 * inline `[[TIMING_BAR:...]]` tokens, and epistemic qualifiers.
 */
export async function translateChatMessageContent(params: {
  sourceContent: string;
  targetLanguageSlugOrCode: string;
  sourceLanguageSlugOrCode?: string | null;
}): Promise<TranslateChatMessageResult> {
  const targetMeta = resolveLanguageMeta(params.targetLanguageSlugOrCode);
  if (!targetMeta) {
    throw new Error('Unsupported target language.');
  }

  const rawSource = String(params.sourceContent || '').trim();
  if (!rawSource) {
    throw new Error('Message content is empty and cannot be translated.');
  }

  const chunks = splitMarkdownIntoTranslationChunks(rawSource, 3600);
  if (chunks.length === 0) {
    throw new Error('Message content is empty and cannot be translated.');
  }

  const modelUsed = await getUtilityModelAsync();
  const doctrine = buildNativeLanguageEditorialDoctrine(targetMeta.slug);

  const systemPrompt = [
    `You are CosmicCouncil's editorial translator for live consultations.`,
    doctrine,
    `STRICT TRANSLATION RULES:`,
    `- Translate the provided chat message faithfully into ${targetMeta.englishName} (${targetMeta.nativeName}).`,
    `- Preserve exact Markdown formatting: headings, bullet lists, numbered lists, bold/italic emphasis, blockquotes, horizontal rules, and tables.`,
    `- Preserve inline structural tokens EXACTLY verbatim if present: [[BUBBLE]], [[TIMING_BAR:...]], and any [[...]] markers.`,
    `- Keep ALL numbers, dates, date ranges, degrees (e.g., 14°22'), house numbers, percentages, and technical identifiers EXACTLY intact.`,
    `- Do NOT summarize, omit paragraphs, add greetings/meta-commentary, add disclaimers, or wrap the output in triple-backtick code fences.`,
    `- Output ONLY the translated message text.`,
  ].join('\n\n');

  const translatedChunks: string[] = [];
  let promptTokens = 0;
  let completionTokens = 0;
  let totalTokens = 0;
  let cachedTokens = 0;
  let reasoningTokens = 0;
  let latencyMs = 0;
  let actualCostUsd: number | null = null;

  for (let i = 0; i < chunks.length; i += 1) {
    const chunk = chunks[i];
    const sectionPrefix =
      chunks.length > 1 ? `Part ${i + 1} of ${chunks.length}:\n\n` : '';

    const completion = await createOpenRouterCompletion({
      model: modelUsed,
      system: systemPrompt,
      messages: [{ role: 'user', content: `${sectionPrefix}${chunk}` }],
      temperature: 0.2,
      maxTokens: 3200,
    });

    const cleaned = String(completion.text || '')
      .replace(/^```(?:markdown|md)?\s*\n/i, '')
      .replace(/\n```\s*$/, '')
      .trim();

    if (!cleaned) {
      throw new Error(`Translation returned empty output for part ${i + 1} of ${chunks.length}.`);
    }

    translatedChunks.push(cleaned);
    const u = completion.usage;
    if (u) {
      promptTokens += u.promptTokens || 0;
      completionTokens += u.completionTokens || 0;
      totalTokens += u.totalTokens || 0;
      cachedTokens += u.cachedTokens || 0;
      reasoningTokens += u.reasoningTokens || 0;
      latencyMs += u.latencyMs || 0;
      if (typeof u.actualCostUsd === 'number' && Number.isFinite(u.actualCostUsd)) {
        actualCostUsd = (actualCostUsd ?? 0) + u.actualCostUsd;
      }
    }
  }

  const translatedContent = translatedChunks.join('\n\n').trim();
  if (!translatedContent) {
    throw new Error('Translation produced empty content.');
  }

  return {
    translatedContent,
    languageSlug: targetMeta.slug,
    languageCode: targetMeta.code,
    languageName: targetMeta.englishName,
    dir: targetMeta.dir,
    modelUsed,
    chunksTranslated: translatedChunks.length,
    usage: {
      promptTokens,
      completionTokens,
      totalTokens,
      actualCostUsd,
      latencyMs,
      cachedTokens,
      reasoningTokens,
    },
  };
}
