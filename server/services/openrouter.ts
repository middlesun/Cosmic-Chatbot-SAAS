import { DEFAULT_OPENROUTER_MODEL } from './enginePromptDefaults';
import { getResolvedOpenRouterRuntime } from './platformSettings';

export class OpenRouterHttpError extends Error {
  status: number;
  rawDetail: string;
  model?: string;
  normalizedErrorCode?: string | null;
  timedOut?: boolean;
  retryCount?: number;
  upstreamRequestId?: string | null;

  constructor(
    message: string,
    status: number,
    rawDetail: string,
    model?: string,
    meta?: {
      normalizedErrorCode?: string | null;
      timedOut?: boolean;
      retryCount?: number;
      upstreamRequestId?: string | null;
    }
  ) {
    super(message);
    this.name = 'OpenRouterHttpError';
    this.status = status;
    this.rawDetail = rawDetail;
    this.model = model;
    this.normalizedErrorCode = meta?.normalizedErrorCode ?? null;
    this.timedOut = meta?.timedOut ?? false;
    this.retryCount = meta?.retryCount ?? 0;
    this.upstreamRequestId = meta?.upstreamRequestId ?? null;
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
      error: redactOpenRouterError(
        err instanceof Error ? err.message : 'OpenRouter connectivity check failed'
      ),
    };
  }
}

export function redactOpenRouterError(raw: string): string {
  return String(raw || '')
    .replace(/sk-or-[A-Za-z0-9_-]{6,}/gi, '[REDACTED_KEY]')
    .replace(/Bearer\s+[A-Za-z0-9._-]{8,}/gi, 'Bearer [REDACTED]')
    .replace(/((?:api[_-]?key|authorization)\s*[:=]\s*)["']?[^"'\s,;]+["']?/gi, '$1[REDACTED]')
    .slice(0, 320);
}

export type ReasoningCompatibilityStatus =
  | 'not_tested'
  | 'accepted'
  | 'rejected'
  | 'fallback_applied';

export interface OpenRouterModelTestResult {
  ok: boolean;
  modelUsed: string;
  testedAt: string;
  connectivity: {
    ok: boolean;
    status: number | null;
    latencyMs: number;
    keySource: 'override' | 'database' | 'env' | 'none';
    replyPreview?: string;
    error?: string;
  };
  reasoningCompatibility: {
    status: ReasoningCompatibilityStatus;
    requestedEffort: string | null;
    requestedPayload: Record<string, unknown> | null;
    sentPayload: Record<string, unknown> | null;
    detail: string;
  };
}

export async function testOpenRouterModel(params: {
  model: string;
  overrideApiKey?: string | null;
  reasoningEffort?: OpenRouterReasoningEffort | 'none' | null;
  probeReasoning?: boolean;
}): Promise<OpenRouterModelTestResult> {
  const runtime = await getResolvedOpenRouterRuntime();
  const key = (params.overrideApiKey || '').trim() || runtime.apiKey;
  const keySource: 'override' | 'database' | 'env' | 'none' = (params.overrideApiKey || '').trim()
    ? 'override'
    : runtime.keySource;
  const model = String(params.model || '').trim();
  const testedAt = new Date().toISOString();

  if (!model) {
    return {
      ok: false,
      modelUsed: '',
      testedAt,
      connectivity: {
        ok: false,
        status: null,
        latencyMs: 0,
        keySource,
        error: 'Model slug is required.',
      },
      reasoningCompatibility: {
        status: 'not_tested',
        requestedEffort: null,
        requestedPayload: null,
        sentPayload: null,
        detail: 'Skipped because no model slug was provided.',
      },
    };
  }

  if (!key) {
    return {
      ok: false,
      modelUsed: model,
      testedAt,
      connectivity: {
        ok: false,
        status: null,
        latencyMs: 0,
        keySource: 'none',
        error: 'No OpenRouter API key configured (neither database override nor environment variable).',
      },
      reasoningCompatibility: {
        status: 'not_tested',
        requestedEffort: null,
        requestedPayload: null,
        sentPayload: null,
        detail: 'Skipped because no OpenRouter API key is configured.',
      },
    };
  }

  const probeReasoning = Boolean(params.probeReasoning);
  const requestedEffort: OpenRouterReasoningEffort | 'none' | null = probeReasoning
    ? params.reasoningEffort && params.reasoningEffort !== 'none'
      ? params.reasoningEffort
      : 'low'
    : params.reasoningEffort || null;

  const reasoningResolution = probeReasoning
    ? resolveReasoningConfigInternal(
        model,
        false,
        requestedEffort === 'none' ? undefined : (requestedEffort ?? 'low')
      )
    : { payload: undefined, proactiveOmittedReason: null };

  const sendMinimalProbe = async (reasoningPayload?: Record<string, unknown>) => {
    const startedAt = Date.now();
    const body: Record<string, unknown> = {
      model,
      messages: [
        {
          role: 'user',
          content: 'Reply with exactly: OK',
        },
      ],
      max_tokens: 24,
      temperature: 0,
      stream: false,
    };
    if (reasoningPayload) {
      body.reasoning = reasoningPayload;
    }
    const response = await fetch(OPENROUTER_API_URL, {
      method: 'POST',
      headers: buildOpenRouterHeaders(key),
      body: JSON.stringify(body),
    });
    const latencyMs = Math.max(0, Date.now() - startedAt);
    const rawText = await response.text().catch(() => '');
    return { response, latencyMs, rawText };
  };

  try {
    // Run the probe (including reasoning payload if explicitly requested and supported)
    const first = await sendMinimalProbe(reasoningResolution.payload);

    let connectivityOk = false;
    let connectivityStatus: number | null = first.response.status;
    let connectivityLatency = first.latencyMs;
    let replyPreview: string | undefined;
    let connectivityError: string | undefined;
    let reasoningStatus: ReasoningCompatibilityStatus = 'not_tested';
    let reasoningDetail = 'Reasoning parameter compatibility was not probed.';
    let sentPayload: Record<string, unknown> | null = reasoningResolution.payload
      ? { ...reasoningResolution.payload }
      : null;

    if (first.response.ok) {
      let json: {
        choices?: Array<{ message?: { content?: unknown } }>;
        error?: { message?: string };
      } = {};
      try {
        json = JSON.parse(first.rawText) as typeof json;
      } catch {
        json = {};
      }
      if (json.error?.message) {
        connectivityError = redactOpenRouterError(json.error.message);
        if (probeReasoning && reasoningResolution.payload) {
          reasoningStatus = 'rejected';
          reasoningDetail = `Provider returned an error with reasoning payload: ${connectivityError}`;
        }
      } else {
        connectivityOk = true;
        replyPreview =
          extractMessageText(json.choices?.[0]?.message?.content).trim().slice(0, 80) || 'OK';
        if (probeReasoning) {
          if (reasoningResolution.proactiveOmittedReason) {
            reasoningStatus = 'fallback_applied';
            reasoningDetail = reasoningResolution.proactiveOmittedReason;
            sentPayload = null;
          } else {
            reasoningStatus = 'accepted';
            reasoningDetail = `Provider accepted reasoning payload ${JSON.stringify(
              reasoningResolution.payload || {}
            )} without HTTP error.`;
          }
        }
      }
    } else {
      const redactedErr = redactOpenRouterError(
        `HTTP ${first.response.status}: ${first.rawText || first.response.statusText}`
      );
      const isReasoningParamError =
        probeReasoning &&
        Boolean(reasoningResolution.payload) &&
        first.response.status === 400 &&
        /reasoning|effort|exclude|enabled|unsupported parameter|unknown parameter/i.test(
          first.rawText
        );

      if (isReasoningParamError) {
        // Retry once WITHOUT reasoning to separate basic connectivity from reasoning compatibility
        const retry = await sendMinimalProbe(undefined);
        connectivityStatus = retry.response.status;
        connectivityLatency = retry.latencyMs;
        sentPayload = null;
        if (retry.response.ok) {
          let retryJson: {
            choices?: Array<{ message?: { content?: unknown } }>;
            error?: { message?: string };
          } = {};
          try {
            retryJson = JSON.parse(retry.rawText) as typeof retryJson;
          } catch {
            retryJson = {};
          }
          if (!retryJson.error?.message) {
            connectivityOk = true;
            replyPreview =
              extractMessageText(retryJson.choices?.[0]?.message?.content).trim().slice(0, 80) ||
              'OK';
          } else {
            connectivityError = redactOpenRouterError(retryJson.error.message);
          }
        } else {
          connectivityError = redactOpenRouterError(
            `HTTP ${retry.response.status}: ${retry.rawText || retry.response.statusText}`
          );
        }
        reasoningStatus = 'rejected';
        reasoningDetail = `Provider rejected reasoning parameter (${redactedErr}). Connectivity was verified separately without the reasoning payload.`;
      } else {
        connectivityError = redactedErr;
        if (probeReasoning) {
          reasoningStatus = reasoningResolution.proactiveOmittedReason
            ? 'fallback_applied'
            : 'not_tested';
          reasoningDetail = reasoningResolution.proactiveOmittedReason
            ? reasoningResolution.proactiveOmittedReason
            : 'Could not evaluate reasoning compatibility because the base request failed.';
        }
      }
    }

    return {
      ok: connectivityOk,
      modelUsed: model,
      testedAt,
      connectivity: {
        ok: connectivityOk,
        status: connectivityStatus,
        latencyMs: connectivityLatency,
        keySource,
        replyPreview,
        error: connectivityError,
      },
      reasoningCompatibility: {
        status: reasoningStatus,
        requestedEffort: probeReasoning ? requestedEffort : null,
        requestedPayload: probeReasoning && requestedEffort
          ? requestedEffort === 'auto'
            ? { enabled: true }
            : requestedEffort === 'none'
              ? null
              : { effort: requestedEffort }
          : null,
        sentPayload,
        detail: reasoningDetail,
      },
    };
  } catch (err) {
    return {
      ok: false,
      modelUsed: model,
      testedAt,
      connectivity: {
        ok: false,
        status: null,
        latencyMs: 0,
        keySource,
        error: redactOpenRouterError(
          err instanceof Error ? err.message : 'OpenRouter model test failed'
        ),
      },
      reasoningCompatibility: {
        status: 'not_tested',
        requestedEffort: probeReasoning ? requestedEffort : null,
        requestedPayload: null,
        sentPayload: null,
        detail: 'Could not reach OpenRouter to evaluate reasoning compatibility.',
      },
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
  cachedTokens?: number | null;
  reasoningTokens?: number | null;
  upstreamRequestId?: string | null;
  retryCount?: number;
  continuationCount?: number;
  timedOut?: boolean;
  normalizedErrorCode?: string | null;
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
  cachedTokens?: number | null;
  upstreamRequestId?: string | null;
  retryCount?: number;
  continuationCount?: number;
  timedOut?: boolean;
  normalizedErrorCode?: string | null;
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
  let retryCount = 0;

  const normalizeAbortOrThrow = (err: unknown): never => {
    const isAbort =
      Boolean(params.abortSignal?.aborted) ||
      (err instanceof Error && (err.name === 'AbortError' || err.name === 'TimeoutError'));
    if (isAbort) {
      const abortReason = params.abortSignal?.reason;
      const reasonMsg =
        abortReason instanceof Error
          ? abortReason.message
          : typeof abortReason === 'string' && abortReason.trim()
            ? abortReason.trim()
            : err instanceof Error && err.message
              ? err.message
              : 'OpenRouter request timed out or was aborted.';
      throw new OpenRouterHttpError(
        `OpenRouter request timed out: ${redactOpenRouterError(reasonMsg)}`,
        408,
        reasonMsg,
        selectedModel,
        {
          normalizedErrorCode: 'UPSTREAM_TIMEOUT',
          timedOut: true,
          retryCount,
        }
      );
    }
    throw err;
  };

  let response: Response;
  try {
    response = await fetch(OPENROUTER_API_URL, {
      method: 'POST',
      headers: buildOpenRouterHeaders(runtime.apiKey),
      body: JSON.stringify(bodyPayload),
      signal: params.abortSignal,
    });
  } catch (err) {
    normalizeAbortOrThrow(err);
    throw err;
  }

  let upstreamRequestId: string | null =
    response.headers.get('x-request-id') ||
    response.headers.get('openrouter-request-id') ||
    response.headers.get('cf-ray') ||
    null;

  if (!response.ok && response.status === 400 && bodyPayload.reasoning) {
    const errPreview = await response.text().catch(() => '');
    const reasoningWasExplicitlyEnabled = !params.disableReasoning && Boolean(params.reasoningEffort);
    if (!reasoningWasExplicitlyEnabled && /reasoning|effort|exclude|enabled|unsupported parameter/i.test(errPreview)) {
      delete bodyPayload.reasoning;
      reasoningFallbackApplied = true;
      retryCount += 1;
      reasoningFallbackReason =
        'Provider rejected requested reasoning-disable parameter (HTTP 400); retried without reasoning configuration.';
      try {
        response = await fetch(OPENROUTER_API_URL, {
          method: 'POST',
          headers: buildOpenRouterHeaders(runtime.apiKey),
          body: JSON.stringify(bodyPayload),
          signal: params.abortSignal,
        });
      } catch (err) {
        normalizeAbortOrThrow(err);
        throw err;
      }
      upstreamRequestId =
        response.headers.get('x-request-id') ||
        response.headers.get('openrouter-request-id') ||
        response.headers.get('cf-ray') ||
        upstreamRequestId;
    } else {
      throw new OpenRouterHttpError(
        `OpenRouter API error (${response.status}): ${errPreview.slice(0, 260)}`,
        response.status,
        errPreview,
        selectedModel,
        {
          normalizedErrorCode: `HTTP_${response.status}`,
          timedOut: false,
          retryCount,
          upstreamRequestId,
        }
      );
    }
  }

  if (!response.ok) {
    const errText = await response.text().catch(() => '');
    throw new OpenRouterHttpError(
      `OpenRouter API error (${response.status}): ${errText.slice(0, 260)}`,
      response.status,
      errText,
      selectedModel,
      {
        normalizedErrorCode: `HTTP_${response.status}`,
        timedOut: response.status === 408 || response.status === 504,
        retryCount,
        upstreamRequestId,
      }
    );
  }

  let json: {
    id?: string;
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
  try {
    json = (await response.json()) as typeof json;
  } catch (err) {
    normalizeAbortOrThrow(err);
    throw err;
  }
  const latencyMs = Math.max(0, Date.now() - startedAt);
  if (!upstreamRequestId && typeof json.id === 'string' && json.id.trim()) {
    upstreamRequestId = json.id.trim();
  }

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
  const cachedTokens = extractCachedTokensFromUsage(json.usage);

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
      cachedTokens,
      reasoningTokens,
      upstreamRequestId,
      retryCount,
      continuationCount: 0,
      timedOut: false,
      normalizedErrorCode: null,
    },
    finishReason,
    nativeFinishReason,
    reasoningTokens,
    cachedTokens,
    reasoningChars,
    visibleOutputChars: text.length,
    reasoningRequested,
    reasoningFallbackApplied,
    reasoningFallbackReason,
    upstreamRequestId,
    retryCount,
    continuationCount: 0,
    timedOut: false,
    normalizedErrorCode: null,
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
