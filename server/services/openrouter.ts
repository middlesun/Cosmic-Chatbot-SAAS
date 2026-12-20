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

export type OpenRouterReasoningEffort = 'auto' | 'low' | 'medium' | 'high';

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

function parseNonNegativeInt(raw: unknown): number | null {
  if (typeof raw === 'number' && Number.isFinite(raw) && raw >= 0) {
    return Math.round(raw);
  }
  return null;
}

function extractReasoningTokensFromUsage(usage: unknown): number | null {
  if (!usage || typeof usage !== 'object' || Array.isArray(usage)) return null;
  const u = usage as Record<string, unknown>;
  const completionDetails =
    u.completion_tokens_details &&
    typeof u.completion_tokens_details === 'object' &&
    !Array.isArray(u.completion_tokens_details)
      ? (u.completion_tokens_details as Record<string, unknown>)
      : null;
  const outputDetails =
    u.output_tokens_details &&
    typeof u.output_tokens_details === 'object' &&
    !Array.isArray(u.output_tokens_details)
      ? (u.output_tokens_details as Record<string, unknown>)
      : null;

  return (
    parseNonNegativeInt(completionDetails?.reasoning_tokens) ??
    parseNonNegativeInt(outputDetails?.reasoning_tokens) ??
    parseNonNegativeInt(u.reasoning_tokens)
  );
}

function extractCachedTokensFromUsage(usage: unknown): number | null {
  if (!usage || typeof usage !== 'object' || Array.isArray(usage)) return null;
  const u = usage as Record<string, unknown>;
  const promptDetails =
    u.prompt_tokens_details &&
    typeof u.prompt_tokens_details === 'object' &&
    !Array.isArray(u.prompt_tokens_details)
      ? (u.prompt_tokens_details as Record<string, unknown>)
      : null;
  const inputDetails =
    u.input_tokens_details &&
    typeof u.input_tokens_details === 'object' &&
    !Array.isArray(u.input_tokens_details)
      ? (u.input_tokens_details as Record<string, unknown>)
      : null;

  return (
    parseNonNegativeInt(promptDetails?.cached_tokens) ??
    parseNonNegativeInt(inputDetails?.cached_tokens) ??
    parseNonNegativeInt(u.cache_read_input_tokens) ??
    parseNonNegativeInt(u.cached_tokens)
  );
}

function countReasoningPayloadChars(raw: unknown): number {
  if (typeof raw === 'string') return raw.length;
  if (Array.isArray(raw)) {
    let total = 0;
    for (const item of raw) {
      total += countReasoningPayloadChars(item);
    }
    return total;
  }
  if (raw && typeof raw === 'object') {
    const obj = raw as Record<string, unknown>;
    let total = 0;
    for (const key of ['text', 'reasoning', 'reasoning_content', 'summary', 'content']) {
      if (obj[key] !== undefined && obj[key] !== null) {
        total += countReasoningPayloadChars(obj[key]);
      }
    }
    return total;
  }
  return 0;
}

const MANDATORY_REASONING_MODEL_REGEX = /deepseek\/deepseek-r1|openai\/o[134](?:\b|-)|qwen\/qwq/i;
const HYBRID_REASONING_MODEL_REGEX =
  /deepseek\/|gemini-2\.5|gemini-3|openai\/gpt-5|qwen|anthropic\/claude-(?:3\.7|4|sonnet-4|opus-4|haiku-4)|x-ai\/grok|z-ai\/glm|minimax/i;
const KNOWN_NON_REASONING_MODEL_REGEX =
  /openai\/gpt-(?:3\.5|4(?:o|\b|-|\.))|anthropic\/claude-3(?:[.-]5)?-(?:haiku|sonnet|opus)|google\/gemini-(?:1\.5|2\.0)|meta-llama\/llama-[23]/i;

function resolveReasoningConfigInternal(
  modelId: string,
  disableReasoning?: boolean,
  reasoningEffort?: OpenRouterReasoningEffort
): {
  payload: Record<string, unknown> | undefined;
  proactiveOmittedReason: string | null;
} {
  const id = String(modelId || '').trim().toLowerCase();
  if (!id) {
    return { payload: undefined, proactiveOmittedReason: null };
  }

  if (disableReasoning) {
    // Mandatory-reasoning models reject effort: 'none' -> cap cleanly to 'low' instead of burning full budget
    if (MANDATORY_REASONING_MODEL_REGEX.test(id)) {
      return { payload: { effort: 'low' }, proactiveOmittedReason: null };
    }
    if (HYBRID_REASONING_MODEL_REGEX.test(id)) {
      return { payload: { effort: 'none' }, proactiveOmittedReason: null };
    }
    return { payload: undefined, proactiveOmittedReason: null };
  }

  if (reasoningEffort === 'auto') {
    if (
      KNOWN_NON_REASONING_MODEL_REGEX.test(id) &&
      !MANDATORY_REASONING_MODEL_REGEX.test(id) &&
      !HYBRID_REASONING_MODEL_REGEX.test(id)
    ) {
      return {
        payload: undefined,
        proactiveOmittedReason: `Model "${modelId}" does not support configurable reasoning; omitted reasoning parameter.`,
      };
    }
    return { payload: { enabled: true }, proactiveOmittedReason: null };
  }

  if (
    reasoningEffort === 'low' ||
    reasoningEffort === 'medium' ||
    reasoningEffort === 'high'
  ) {
    if (
      KNOWN_NON_REASONING_MODEL_REGEX.test(id) &&
      !MANDATORY_REASONING_MODEL_REGEX.test(id) &&
      !HYBRID_REASONING_MODEL_REGEX.test(id)
    ) {
      return {
        payload: undefined,
        proactiveOmittedReason: `Model "${modelId}" does not support configurable reasoning effort; omitted reasoning parameter.`,
      };
    }
    return { payload: { effort: reasoningEffort }, proactiveOmittedReason: null };
  }

  return { payload: undefined, proactiveOmittedReason: null };
}

export function resolveReasoningPayloadForModel(
  modelId: string,
  disableReasoning?: boolean,
  reasoningEffort?: OpenRouterReasoningEffort
): Record<string, unknown> | undefined {
  return resolveReasoningConfigInternal(modelId, disableReasoning, reasoningEffort).payload;
}

export async function createOpenRouterCompletion(params: {
  model?: string;
  system?: string;
  messages: OpenRouterMessage[];
  temperature?: number;
  maxTokens?: number;
  jsonMode?: boolean;
  disableReasoning?: boolean;
  reasoningEffort?: OpenRouterReasoningEffort;
  abortSignal?: AbortSignal;
}): Promise<{
  text: string;
  tokensIn: number;
  tokensOut: number;
  usage: OpenRouterUsageTelemetry;
  finishReason: string | null;
  nativeFinishReason: string | null;
  reasoningTokens: number | null;
  reasoningChars: number;
  visibleOutputChars: number;
  reasoningRequested: Record<string, unknown> | null;
  reasoningFallbackApplied: boolean;
  reasoningFallbackReason: string | null;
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
  const reasoningResolution = resolveReasoningConfigInternal(
    selectedModel,
    params.disableReasoning,
    params.reasoningEffort
  );
  const reasoningRequested = reasoningResolution.payload
    ? { ...reasoningResolution.payload }
    : !params.disableReasoning && params.reasoningEffort
      ? { effort: params.reasoningEffort }
      : null;
  let reasoningFallbackApplied = Boolean(reasoningResolution.proactiveOmittedReason);
  let reasoningFallbackReason: string | null = reasoningResolution.proactiveOmittedReason;

  if (reasoningResolution.payload) {
    bodyPayload.reasoning = reasoningResolution.payload;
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
    const reasoningWasExplicitlyEnabled = !params.disableReasoning && Boolean(params.reasoningEffort);
    if (!reasoningWasExplicitlyEnabled && /reasoning|effort|exclude|enabled|unsupported parameter/i.test(errPreview)) {
      delete bodyPayload.reasoning;
      reasoningFallbackApplied = true;
      reasoningFallbackReason =
        'Provider rejected requested reasoning-disable parameter (HTTP 400); retried without reasoning configuration.';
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
    choices?: Array<{
      message?: {
        content?: unknown;
        reasoning?: unknown;
        reasoning_content?: unknown;
        reasoning_details?: unknown;
      };
      finish_reason?: string | null;
      native_finish_reason?: string | null;
    }>;
    native_finish_reason?: string | null;
    usage?: {
      prompt_tokens?: number;
      completion_tokens?: number;
      total_tokens?: number;
      reasoning_tokens?: number;
      completion_tokens_details?: { reasoning_tokens?: number };
      output_tokens_details?: { reasoning_tokens?: number };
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

  const choice = json.choices?.[0];
  const text = extractMessageText(choice?.message?.content);
  const finishReason =
    typeof choice?.finish_reason === 'string' && choice.finish_reason.trim()
      ? choice.finish_reason.trim()
      : null;
  const nativeFinishReason =
    typeof choice?.native_finish_reason === 'string' && choice.native_finish_reason.trim()
      ? choice.native_finish_reason.trim()
      : typeof json.native_finish_reason === 'string' && json.native_finish_reason.trim()
        ? json.native_finish_reason.trim()
        : null;
  const reasoningChars =
    countReasoningPayloadChars(choice?.message?.reasoning) +
    countReasoningPayloadChars(choice?.message?.reasoning_content) +
    countReasoningPayloadChars(choice?.message?.reasoning_details);
  const reasoningTokens = extractReasoningTokensFromUsage(json.usage);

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
    finishReason,
    nativeFinishReason,
    reasoningTokens,
    reasoningChars,
    visibleOutputChars: text.length,
    reasoningRequested,
    reasoningFallbackApplied,
    reasoningFallbackReason,
  };
}

export async function streamOpenRouterCompletion(params: {
  model?: string;
  system?: string;
  messages: OpenRouterMessage[];
  temperature?: number;
  maxTokens?: number;
  disableReasoning?: boolean;
  reasoningEffort?: OpenRouterReasoningEffort;
  abortSignal?: AbortSignal;
  onChunk: (chunkText: string) => void;
}): Promise<{
  fullText: string;
  tokensIn: number;
  tokensOut: number;
  aborted: boolean;
  finishReason: string | null;
  nativeFinishReason: string | null;
  reasoningTokens: number | null;
  cachedTokens?: number | null;
  reasoningChars: number;
  visibleOutputChars: number;
  actualCostUsd: number | null;
  latencyMs: number;
  reasoningRequested: Record<string, unknown> | null;
  reasoningFallbackApplied: boolean;
  reasoningFallbackReason: string | null;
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
  const streamReasoningResolution = resolveReasoningConfigInternal(
    selectedStreamModel,
    params.disableReasoning,
    params.reasoningEffort
  );
  const reasoningRequested = streamReasoningResolution.payload
    ? { ...streamReasoningResolution.payload }
    : !params.disableReasoning && params.reasoningEffort
      ? { effort: params.reasoningEffort }
      : null;
  let reasoningFallbackApplied = Boolean(streamReasoningResolution.proactiveOmittedReason);
  let reasoningFallbackReason: string | null = streamReasoningResolution.proactiveOmittedReason;

  if (streamReasoningResolution.payload) {
    bodyPayload.reasoning = streamReasoningResolution.payload;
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
    const reasoningWasExplicitlyEnabled = !params.disableReasoning && Boolean(params.reasoningEffort);
    if (!reasoningWasExplicitlyEnabled && /reasoning|effort|exclude|enabled|unsupported parameter/i.test(errPreview)) {
      delete bodyPayload.reasoning;
      reasoningFallbackApplied = true;
      reasoningFallbackReason =
        'Provider rejected requested reasoning-disable parameter (HTTP 400); retried without reasoning configuration.';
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
  let reasoningTokens: number | null = null;
  let cachedTokens: number | null = null;
  let reasoningChars = 0;
  let actualCostUsd: number | null = null;
  let aborted = false;
  let finishReason: string | null = null;
  let nativeFinishReason: string | null = null;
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
          delta?: {
            content?: unknown;
            reasoning?: unknown;
            reasoning_content?: unknown;
            reasoning_details?: unknown;
          };
          finish_reason?: string | null;
          native_finish_reason?: string | null;
        }>;
        native_finish_reason?: string | null;
        usage?: {
          prompt_tokens?: number;
          completion_tokens?: number;
          reasoning_tokens?: number;
          cached_tokens?: number;
          cache_read_input_tokens?: number;
          prompt_tokens_details?: { cached_tokens?: number };
          input_tokens_details?: { cached_tokens?: number };
          completion_tokens_details?: { reasoning_tokens?: number };
          output_tokens_details?: { reasoning_tokens?: number };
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
      if (typeof choice?.finish_reason === 'string' && choice.finish_reason.trim()) {
        finishReason = choice.finish_reason.trim();
      }
      const chunkNativeFinish =
        typeof choice?.native_finish_reason === 'string' && choice.native_finish_reason.trim()
          ? choice.native_finish_reason.trim()
          : typeof parsed.native_finish_reason === 'string' && parsed.native_finish_reason.trim()
            ? parsed.native_finish_reason.trim()
            : null;
      if (chunkNativeFinish) {
        nativeFinishReason = chunkNativeFinish;
      }

      // Count reasoning chars safely without retaining or emitting raw reasoning content
      const deltaObj = choice?.delta;
      if (deltaObj) {
        reasoningChars +=
          countReasoningPayloadChars(deltaObj.reasoning) +
          countReasoningPayloadChars(deltaObj.reasoning_content) +
          countReasoningPayloadChars(deltaObj.reasoning_details);
      }

      const deltaText = extractMessageText(deltaObj?.content);
      if (deltaText.length > 0) {
        fullText += deltaText;
        params.onChunk(deltaText);
      }

      if (parsed.usage) {
        tokensIn = parsed.usage.prompt_tokens ?? tokensIn;
        tokensOut = parsed.usage.completion_tokens ?? tokensOut;
        const parsedReasoningTok = extractReasoningTokensFromUsage(parsed.usage);
        if (parsedReasoningTok !== null) {
          reasoningTokens = parsedReasoningTok;
        }
        const parsedCachedTok = extractCachedTokensFromUsage(parsed.usage);
        if (parsedCachedTok !== null) {
          cachedTokens = parsedCachedTok;
        }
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
    nativeFinishReason,
    reasoningTokens,
    cachedTokens,
    reasoningChars,
    visibleOutputChars: fullText.length,
    actualCostUsd,
    latencyMs: Math.max(0, Date.now() - startedAt),
    reasoningRequested,
    reasoningFallbackApplied,
    reasoningFallbackReason,
  };
}
