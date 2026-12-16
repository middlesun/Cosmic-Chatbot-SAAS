import { DEFAULT_OPENROUTER_MODEL } from './enginePromptDefaults';
import { getResolvedOpenRouterRuntime } from './platformSettings';

export class OpenRouterHttpError extends Error {
  status: number;
  rawDetail: string;
  model?: string;

  constructor(message: string, status: number, rawDetail: string, model?: string) {
    super(message);
    this.name = 'OpenRouterHttpError';
    this.status = status;
    this.rawDetail = rawDetail;
    this.model = model;
  }
}

export type OpenRouterContentPart =
  | { type: 'text'; text: string }
  | { type: 'image_url'; image_url: { url: string } }
  | { type: 'file'; file: { filename: string; file_data: string } };

export interface OpenRouterMessage {
  role: 'system' | 'user' | 'assistant';
  content: string | OpenRouterContentPart[];
}

const OPENROUTER_API_URL = 'https://openrouter.ai/api/v1/chat/completions';

export function isOpenRouterConfigured(): boolean {
  return Boolean(process.env.OPENROUTER_API_KEY);
}

export async function isOpenRouterConfiguredAsync(): Promise<boolean> {
  const runtime = await getResolvedOpenRouterRuntime();
  return Boolean(runtime.apiKey);
}

export function getOpenRouterApiKey(): string {
  const key = process.env.OPENROUTER_API_KEY;
  if (!key) {
    throw new Error('OPENROUTER_API_KEY is not configured on the server.');
  }
  return key;
}

export function getConsultationModel(): string {
  return process.env.OPENROUTER_CONSULTATION_MODEL || DEFAULT_OPENROUTER_MODEL;
}

export function getUtilityModel(): string {
  return process.env.OPENROUTER_UTILITY_MODEL || DEFAULT_OPENROUTER_MODEL;
}

export async function getConsultationModelAsync(): Promise<string> {
  const runtime = await getResolvedOpenRouterRuntime();
  return runtime.consultationModel;
}

export async function getUtilityModelAsync(): Promise<string> {
  const runtime = await getResolvedOpenRouterRuntime();
  return runtime.utilityModel;
}

export function buildOpenRouterHeaders(apiKey: string): Record<string, string> {
  return {
    Authorization: `Bearer ${apiKey}`,
    'Content-Type': 'application/json',
    'HTTP-Referer': process.env.APP_URL || 'https://cosmiccouncil.pro',
    'X-Title': 'Cosmic Council PRO',
  };
}

export async function testOpenRouterConnection(params?: {
  overrideApiKey?: string | null;
  model?: string | null;
}): Promise<{
  ok: boolean;
  modelUsed: string;
  keySource: 'override' | 'database' | 'env' | 'none';
  latencyMs: number;
  replyPreview?: string;
  error?: string;
}> {
  const runtime = await getResolvedOpenRouterRuntime();
  const key = (params?.overrideApiKey || '').trim() || runtime.apiKey;
  const keySource = (params?.overrideApiKey || '').trim() ? 'override' : runtime.keySource;
  const model = (params?.model || '').trim() || runtime.utilityModel || getUtilityModel();

  if (!key) {
    return {
      ok: false,
      modelUsed: model,
      keySource: 'none',
      latencyMs: 0,
      error: 'No OpenRouter API key configured (neither database override nor environment variable).',
    };
  }

  const startedAt = Date.now();
  try {
    const response = await fetch(OPENROUTER_API_URL, {
      method: 'POST',
      headers: buildOpenRouterHeaders(key),
      body: JSON.stringify({
        model,
        messages: [{ role: 'user', content: 'Respond with exactly one word: OK' }],
        max_tokens: 16,
        temperature: 0,
        stream: false,
      }),
    });

    const latencyMs = Date.now() - startedAt;
    if (!response.ok) {
      const errText = await response.text().catch(() => '');
      return {
        ok: false,
        modelUsed: model,
        keySource,
        latencyMs,
        error: `OpenRouter returned HTTP ${response.status}: ${errText.slice(0, 220)}`,
      };
    }

    const json = (await response.json()) as {
      choices?: Array<{ message?: { content?: unknown } }>;
      error?: { message?: string };
    };
    if (json.error?.message) {
      return {
        ok: false,
        modelUsed: model,
        keySource,
        latencyMs,
        error: json.error.message,
      };
    }

    const replyPreview = extractMessageText(json.choices?.[0]?.message?.content).trim().slice(0, 80);
    return {
      ok: true,
      modelUsed: model,
      keySource,
      latencyMs,
      replyPreview: replyPreview || 'OK',
    };
  } catch (err) {
    return {
      ok: false,
      modelUsed: model,
      keySource,
      latencyMs: Date.now() - startedAt,
      error: err instanceof Error ? err.message : 'OpenRouter connectivity check failed',
    };
  }
}

function extractMessageText(content: unknown): string {
  if (typeof content === 'string') return content;
  if (Array.isArray(content)) {
    return content
      .map((part) => {
        if (typeof part === 'string') return part;
        if (part && typeof part === 'object' && 'text' in part) {
          return String((part as { text?: unknown }).text || '');
        }
        return '';
      })
      .join('');
  }
  return '';
}

export function safeExtractJson<T = unknown>(rawText: string, fallback: T): T {
  try {
    const trimmed = rawText.trim();
    const unfenced = trimmed
      .replace(/^```(?:json)?\s*/i, '')
      .replace(/\s*```$/i, '')
      .trim();
    return JSON.parse(unfenced) as T;
  } catch {
    return fallback;
  }
}

export interface OpenRouterUsageTelemetry {
  promptTokens: number;
  completionTokens: number;
  totalTokens: number;
  actualCostUsd: number | null;
  latencyMs: number;
}

function parseFiniteCostUsd(raw: unknown): number | null {
  if (typeof raw === 'number' && Number.isFinite(raw)) {
    return raw;
  }
  if (typeof raw === 'string' && raw.trim() !== '') {
    const parsed = Number(raw.trim());
    if (Number.isFinite(parsed)) {
      return parsed;
    }
  }
  return null;
}

export function resolveReasoningPayloadForModel(
  modelId: string,
  disableReasoning?: boolean
): Record<string, unknown> | undefined {
  if (!disableReasoning) return undefined;
  const id = String(modelId || '').trim().toLowerCase();
  if (!id) return undefined;

  // Mandatory-reasoning models reject effort: 'none' -> cap cleanly to 'low' instead of burning full budget
  if (/deepseek\/deepseek-r1|openai\/o[134](?:\b|-)|qwen\/qwq/i.test(id)) {
    return { effort: 'low' };
  }

  // Hybrid / configurable reasoning families (DeepSeek v3/v4/flash, Gemini 2.5/3, GPT-5, Qwen3, Claude 3.7+/4, Grok, GLM, MiniMax)
  if (
    /deepseek\/|gemini-2\.5|gemini-3|openai\/gpt-5|qwen|anthropic\/claude-(?:3\.7|4|sonnet-4|opus-4|haiku-4)|x-ai\/grok|z-ai\/glm|minimax/i.test(
      id
    )
  ) {
    return { effort: 'none' };
  }

  return undefined;
}

export async function createOpenRouterCompletion(params: {
  model?: string;
  system?: string;
  messages: OpenRouterMessage[];
  temperature?: number;
  maxTokens?: number;
  jsonMode?: boolean;
  disableReasoning?: boolean;
  abortSignal?: AbortSignal;
}): Promise<{
  text: string;
  tokensIn: number;
  tokensOut: number;
  usage: OpenRouterUsageTelemetry;
}> {
  const runtime = await getResolvedOpenRouterRuntime();
  if (!runtime.apiKey) {
    throw new Error('OPENROUTER_API_KEY is not configured on the server.');
  }

  const fullMessages: OpenRouterMessage[] = [];
  if (params.system?.trim()) {
    fullMessages.push({ role: 'system', content: params.system.trim() });
  }
  fullMessages.push(...params.messages);

  const selectedModel = params.model || runtime.utilityModel || getUtilityModel();
  const bodyPayload: Record<string, unknown> = {
    model: selectedModel,
    messages: fullMessages,
    temperature: params.temperature ?? 0.4,
    stream: false,
  };

  if (params.maxTokens) {
    bodyPayload.max_tokens = params.maxTokens;
  }
  if (params.jsonMode) {
    bodyPayload.response_format = { type: 'json_object' };
  }
  const reasoningCfg = resolveReasoningPayloadForModel(selectedModel, params.disableReasoning);
  if (reasoningCfg) {
    bodyPayload.reasoning = reasoningCfg;
  }

  const startedAt = Date.now();
  let response = await fetch(OPENROUTER_API_URL, {
    method: 'POST',
    headers: buildOpenRouterHeaders(runtime.apiKey),
    body: JSON.stringify(bodyPayload),
    signal: params.abortSignal,
  });

  if (!response.ok && response.status === 400 && bodyPayload.reasoning) {
    const errPreview = await response.text().catch(() => '');
    if (/reasoning|effort|exclude|enabled|unsupported parameter/i.test(errPreview)) {
      delete bodyPayload.reasoning;
      response = await fetch(OPENROUTER_API_URL, {
        method: 'POST',
        headers: buildOpenRouterHeaders(runtime.apiKey),
        body: JSON.stringify(bodyPayload),
        signal: params.abortSignal,
      });
    } else {
      throw new OpenRouterHttpError(
        `OpenRouter API error (${response.status}): ${errPreview.slice(0, 260)}`,
        response.status,
        errPreview,
        selectedModel
      );
    }
  }

  if (!response.ok) {
    const errText = await response.text().catch(() => '');
    throw new OpenRouterHttpError(
      `OpenRouter API error (${response.status}): ${errText.slice(0, 260)}`,
      response.status,
      errText,
      selectedModel
    );
  }

  const json = (await response.json()) as {
    choices?: Array<{ message?: { content?: unknown } }>;
    usage?: {
      prompt_tokens?: number;
      completion_tokens?: number;
      total_tokens?: number;
      cost?: number | string | null;
      total_cost?: number | string | null;
    };
    total_cost?: number | string | null;
    error?: { message?: string };
  };
  const latencyMs = Math.max(0, Date.now() - startedAt);

  if (json.error?.message) {
    throw new Error(`OpenRouter error: ${json.error.message}`);
  }

  const text = extractMessageText(json.choices?.[0]?.message?.content);
  const promptTokens =
    typeof json.usage?.prompt_tokens === 'number' && Number.isFinite(json.usage.prompt_tokens)
      ? json.usage.prompt_tokens
      : 0;
  const completionTokens =
    typeof json.usage?.completion_tokens === 'number' &&
    Number.isFinite(json.usage.completion_tokens)
      ? json.usage.completion_tokens
      : 0;
  const totalTokens =
    typeof json.usage?.total_tokens === 'number' && Number.isFinite(json.usage.total_tokens)
      ? json.usage.total_tokens
      : promptTokens + completionTokens;
  const actualCostUsd = parseFiniteCostUsd(
    json.usage?.cost ?? json.usage?.total_cost ?? json.total_cost
  );

  return {
    text,
    tokensIn: promptTokens,
    tokensOut: completionTokens,
    usage: {
      promptTokens,
      completionTokens,
      totalTokens,
      actualCostUsd,
      latencyMs,
    },
  };
}

export async function streamOpenRouterCompletion(params: {
  model?: string;
  system?: string;
  messages: OpenRouterMessage[];
  temperature?: number;
  maxTokens?: number;
  disableReasoning?: boolean;
  abortSignal?: AbortSignal;
  onChunk: (chunkText: string) => void;
}): Promise<{
  fullText: string;
  tokensIn: number;
  tokensOut: number;
  aborted: boolean;
  finishReason: string | null;
  actualCostUsd: number | null;
  latencyMs: number;
}> {
  const runtime = await getResolvedOpenRouterRuntime();
  if (!runtime.apiKey) {
    throw new Error('OPENROUTER_API_KEY is not configured on the server.');
  }

  const fullMessages: OpenRouterMessage[] = [];
  if (params.system?.trim()) {
    fullMessages.push({ role: 'system', content: params.system.trim() });
  }
  fullMessages.push(...params.messages);

  const selectedStreamModel =
    params.model || runtime.consultationModel || getConsultationModel();
  const bodyPayload: Record<string, unknown> = {
    model: selectedStreamModel,
    messages: fullMessages,
    temperature: params.temperature ?? 0.45,
    stream: true,
    stream_options: { include_usage: true },
  };
  if (params.maxTokens) {
    bodyPayload.max_tokens = params.maxTokens;
  }
  const streamReasoningCfg = resolveReasoningPayloadForModel(
    selectedStreamModel,
    params.disableReasoning
  );
  if (streamReasoningCfg) {
    bodyPayload.reasoning = streamReasoningCfg;
  }

  const startedAt = Date.now();
  let response = await fetch(OPENROUTER_API_URL, {
    method: 'POST',
    headers: buildOpenRouterHeaders(runtime.apiKey),
    body: JSON.stringify(bodyPayload),
    signal: params.abortSignal,
  });

  if (!response.ok && response.status === 400 && bodyPayload.reasoning) {
    const errPreview = await response.text().catch(() => '');
    if (/reasoning|effort|exclude|enabled|unsupported parameter/i.test(errPreview)) {
      delete bodyPayload.reasoning;
      response = await fetch(OPENROUTER_API_URL, {
        method: 'POST',
        headers: buildOpenRouterHeaders(runtime.apiKey),
        body: JSON.stringify(bodyPayload),
        signal: params.abortSignal,
      });
    } else {
      throw new OpenRouterHttpError(
        `OpenRouter stream error (${response.status}): ${errPreview.slice(0, 260)}`,
        response.status,
        errPreview,
        selectedStreamModel
      );
    }
  }

  if (!response.ok) {
    const errText = await response.text().catch(() => '');
    throw new OpenRouterHttpError(
      `OpenRouter stream error (${response.status}): ${errText.slice(0, 260)}`,
      response.status,
      errText,
      selectedStreamModel
    );
  }

  if (!response.body) {
    throw new Error('OpenRouter returned an empty stream.');
  }

  const reader = response.body.getReader();
  const decoder = new TextDecoder();
  let buffer = '';
  let fullText = '';
  let tokensIn = 0;
  let tokensOut = 0;
  let actualCostUsd: number | null = null;
  let aborted = false;
  let finishReason: string | null = null;
  let seenDone = false;

  const processStreamLine = (rawLine: string) => {
    const line = rawLine.trim();
    if (!line || line.startsWith(':') || !line.startsWith('data:')) return;

    const payload = line.slice(5).trim();
    if (payload === '[DONE]') {
      seenDone = true;
      return;
    }

    try {
      const parsed = JSON.parse(payload) as {
        choices?: Array<{
          delta?: { content?: string };
          finish_reason?: string | null;
        }>;
        usage?: {
          prompt_tokens?: number;
          completion_tokens?: number;
          cost?: number | string | null;
          total_cost?: number | string | null;
        };
        total_cost?: number | string | null;
        error?: { message?: string };
      };

      if (parsed.error?.message) {
        throw new Error(parsed.error.message);
      }

      const choice = parsed.choices?.[0];
      if (typeof choice?.finish_reason === 'string' && choice.finish_reason) {
        finishReason = choice.finish_reason;
      }

      const delta = choice?.delta?.content;
      if (typeof delta === 'string' && delta.length > 0) {
        fullText += delta;
        params.onChunk(delta);
      }

      if (parsed.usage) {
        tokensIn = parsed.usage.prompt_tokens ?? tokensIn;
        tokensOut = parsed.usage.completion_tokens ?? tokensOut;
        const parsedUsageCost = parseFiniteCostUsd(
          parsed.usage.cost ?? parsed.usage.total_cost ?? parsed.total_cost
        );
        if (parsedUsageCost !== null) {
          actualCostUsd = parsedUsageCost;
        }
      } else if (parsed.total_cost !== undefined) {
        const parsedRootCost = parseFiniteCostUsd(parsed.total_cost);
        if (parsedRootCost !== null) {
          actualCostUsd = parsedRootCost;
        }
      }
    } catch (parseErr) {
      if (parseErr instanceof SyntaxError) {
        return;
      }
      throw parseErr;
    }
  };

  try {
    while (true) {
      if (params.abortSignal?.aborted) {
        aborted = true;
        break;
      }

      const { done, value } = await reader.read();
      if (done) break;

      buffer += decoder.decode(value, { stream: true });
      const lines = buffer.split('\n');
      buffer = lines.pop() || '';

      for (const rawLine of lines) {
        processStreamLine(rawLine);
        if (seenDone) break;
      }
      if (seenDone) break;
    }

    if (!aborted && !seenDone) {
      buffer += decoder.decode();
      if (buffer.trim()) {
        for (const rawLine of buffer.split('\n')) {
          processStreamLine(rawLine);
          if (seenDone) break;
        }
      }
    }
  } catch (err) {
    if (params.abortSignal?.aborted || (err as Error)?.name === 'AbortError') {
      aborted = true;
    } else {
      throw err;
    }
  }

  return {
    fullText,
    tokensIn,
    tokensOut,
    aborted,
    finishReason,
    actualCostUsd,
    latencyMs: Math.max(0, Date.now() - startedAt),
  };
}
