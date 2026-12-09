/**
 * Single canonical OpenRouter model default and retired-model registry shared
 * across server runtime, admin diagnostics, and UI fallbacks.
 */

export const DEFAULT_OPENROUTER_MODEL = 'deepseek/deepseek-v4.1-flash-1017';

export const RETIRED_OPENROUTER_MODEL_IDS: readonly string[] = [
  'google/gemini-2.5-flash',
];

const RETIRED_MODEL_SET = new Set(
  RETIRED_OPENROUTER_MODEL_IDS.map((m) => m.trim().toLowerCase())
);

export function isRetiredOpenRouterModel(modelId?: string | null): boolean {
  if (typeof modelId !== 'string') return false;
  const trimmed = modelId.trim().toLowerCase();
  if (!trimmed) return false;
  return RETIRED_MODEL_SET.has(trimmed);
}
