/**
 * Shared weighted-token chat billing calculation and pricing snapshot helpers.
 * Pure TypeScript (zero Node imports) so both server-side runtime metering and
 * the Admin live Effective Pricing Preview execute the exact same formula.
 *
 * CRITICAL COMMERCIAL RULE:
 * Runtime customer charging uses weighted input/output token billing (`token_weights`),
 * NOT `actual_cost_usd × 50`. The ~50× API cost ratio is a calibration benchmark used
 * to keep customer charges predictable across model upgrades and prompt caching.
 */

export interface ChatBillingWeights {
  output_token_weight: number;
  input_token_weight: number;
  min_credits_per_reply: number;
  max_credits_per_reply: number;
  /** Prospective global scale factor applied to weighted token output (default 1.0). */
  global_multiplier?: number;
  /** Multiplier applied when Deep Audit mode is enabled (default 2.0). */
  deep_audit_multiplier?: number;
  /** Optional per-model multiplier overrides keyed by exact OpenRouter model ID. */
  model_multipliers?: Record<string, number>;
}

export interface ChatPricingSnapshot {
  billing_mode: 'token_weights';
  input_weight: number;
  output_weight: number;
  global_multiplier: number;
  model_multiplier_applied: number;
  model_id: string | null;
  min_units: number;
  max_units: number;
  deep_audit_applied: boolean;
  deep_audit_multiplier: number;
}

export interface WeightedChatTurnResult {
  units: number;
  snapshot: ChatPricingSnapshot;
}

export interface ChatCostScenario {
  key: 'short' | 'standard' | 'context_heavy' | 'deep_audit';
  label: string;
  description: string;
  tokensIn: number;
  tokensOut: number;
  deepAudit: boolean;
}

export const CHAT_PREVIEW_SCENARIOS: ChatCostScenario[] = [
  {
    key: 'short',
    label: 'Short follow-up',
    description: '1,200 in · 350 out',
    tokensIn: 1200,
    tokensOut: 350,
    deepAudit: false,
  },
  {
    key: 'standard',
    label: 'Standard reply',
    description: '2,200 in · 900 out',
    tokensIn: 2200,
    tokensOut: 900,
    deepAudit: false,
  },
  {
    key: 'context_heavy',
    label: 'Context-heavy turn',
    description: '12,000 in · 1,600 out',
    tokensIn: 12000,
    tokensOut: 1600,
    deepAudit: false,
  },
  {
    key: 'deep_audit',
    label: 'Deep audit turn',
    description: '15,000 in · 2,400 out',
    tokensIn: 15000,
    tokensOut: 2400,
    deepAudit: true,
  },
];

function positiveFiniteOr(value: unknown, fallback: number): number {
  return typeof value === 'number' && Number.isFinite(value) && value > 0
    ? value
    : fallback;
}

function nonNegativeFiniteOr(value: unknown, fallback: number): number {
  return typeof value === 'number' && Number.isFinite(value) && value >= 0
    ? value
    : fallback;
}

export function normalizeModelMultipliers(raw: unknown): Record<string, number> {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return {};
  const result: Record<string, number> = {};
  for (const [key, val] of Object.entries(raw as Record<string, unknown>)) {
    const modelId = String(key || '').trim();
    const num = Number(val);
    if (modelId && Number.isFinite(num) && num > 0 && num <= 100) {
      result[modelId] = Number(num.toFixed(4));
    }
  }
  return result;
}

export function resolveModelMultiplier(
  modelId: string | null | undefined,
  modelMultipliers?: Record<string, number>
): number {
  if (!modelId || !modelMultipliers) return 1.0;
  const trimmed = modelId.trim();
  const exact = modelMultipliers[trimmed];
  if (typeof exact === 'number' && Number.isFinite(exact) && exact > 0) {
    return exact;
  }
  const lower = trimmed.toLowerCase();
  for (const [key, val] of Object.entries(modelMultipliers)) {
    if (key.toLowerCase() === lower && typeof val === 'number' && Number.isFinite(val) && val > 0) {
      return val;
    }
  }
  return 1.0;
}

export function calculateWeightedChatTurn(params: {
  tokensIn: number;
  tokensOut: number;
  responseText?: string;
  weights?: ChatBillingWeights;
  modelId?: string | null;
  deepAudit?: boolean;
}): WeightedChatTurnResult {
  const weights = params.weights;
  const outWeight = nonNegativeFiniteOr(weights?.output_token_weight, 0.025);
  const inWeight = nonNegativeFiniteOr(weights?.input_token_weight, 0.0015);
  const baseMin = Math.round(nonNegativeFiniteOr(weights?.min_credits_per_reply, 25));
  const baseMax = Math.max(
    baseMin,
    Math.round(nonNegativeFiniteOr(weights?.max_credits_per_reply, 1500))
  );
  const globalMult = positiveFiniteOr(weights?.global_multiplier, 1.0);
  const deepAuditEnabled = Boolean(params.deepAudit);
  const configuredDeepMult = positiveFiniteOr(weights?.deep_audit_multiplier, 2.0);
  const appliedDeepMult = deepAuditEnabled ? configuredDeepMult : 1.0;
  const modelId = params.modelId?.trim() || null;
  const modelMult = resolveModelMultiplier(modelId, weights?.model_multipliers);

  const responseLen = typeof params.responseText === 'string' ? params.responseText.length : 0;
  const estimatedOut = params.tokensOut > 0 ? params.tokensOut : Math.ceil(responseLen / 4);
  const estimatedIn = params.tokensIn > 0 ? params.tokensIn : 600;

  const effectiveMin = deepAuditEnabled ? Math.round(baseMin * appliedDeepMult) : baseMin;
  const effectiveMax = deepAuditEnabled ? Math.round(baseMax * appliedDeepMult) : baseMax;
  const rawWeighted = estimatedOut * outWeight + estimatedIn * inWeight;
  const scaled = Math.ceil(rawWeighted * globalMult * modelMult * appliedDeepMult);
  const units = Math.max(effectiveMin, Math.min(scaled, effectiveMax));

  return {
    units,
    snapshot: {
      billing_mode: 'token_weights',
      input_weight: inWeight,
      output_weight: outWeight,
      global_multiplier: globalMult,
      model_multiplier_applied: modelMult,
      model_id: modelId,
      min_units: effectiveMin,
      max_units: effectiveMax,
      deep_audit_applied: deepAuditEnabled,
      deep_audit_multiplier: appliedDeepMult,
    },
  };
}

/**
 * Fallback API cost estimator used only when OpenRouter does not return an authoritative
 * `usage.cost` value. Matches existing server heuristic rates per 1M tokens.
 */
export function estimateChatApiCostUsd(
  tokensIn: number,
  tokensOut: number,
  modelId?: string | null
): number | null {
  if (!modelId || (tokensIn === 0 && tokensOut === 0)) return null;
  const lower = modelId.toLowerCase();
  const isProOrSonnet =
    lower.includes('pro') ||
    lower.includes('sonnet') ||
    lower.includes('gpt-4.1') ||
    lower.includes('opus');
  const inPer1M = isProOrSonnet ? 2.5 : 0.15;
  const outPer1M = isProOrSonnet ? 10.0 : 0.6;
  return Number(((tokensIn / 1_000_000) * inPer1M + (tokensOut / 1_000_000) * outPer1M).toFixed(6));
}

export function normalizeChatBillingWeights(
  raw: Partial<ChatBillingWeights> | undefined,
  defaults: ChatBillingWeights
): ChatBillingWeights {
  return {
    output_token_weight: nonNegativeFiniteOr(raw?.output_token_weight, defaults.output_token_weight),
    input_token_weight: nonNegativeFiniteOr(raw?.input_token_weight, defaults.input_token_weight),
    min_credits_per_reply: Math.round(
      nonNegativeFiniteOr(raw?.min_credits_per_reply, defaults.min_credits_per_reply)
    ),
    max_credits_per_reply: Math.max(
      10,
      Math.round(nonNegativeFiniteOr(raw?.max_credits_per_reply, defaults.max_credits_per_reply))
    ),
    global_multiplier: Number(
      Math.min(100, positiveFiniteOr(raw?.global_multiplier, defaults.global_multiplier ?? 1.0)).toFixed(4)
    ),
    deep_audit_multiplier: Number(
      Math.min(
        20,
        positiveFiniteOr(raw?.deep_audit_multiplier, defaults.deep_audit_multiplier ?? 2.0)
      ).toFixed(4)
    ),
    model_multipliers: normalizeModelMultipliers(raw?.model_multipliers ?? defaults.model_multipliers),
  };
}
