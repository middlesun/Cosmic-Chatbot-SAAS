/**
 * CosmicCouncil — Working Notes OpenRouter Execution Engine (Phase 3)
 *
 * Executes Individual Lens Tests and Sequential Working Notes Collection Tests
 * against deterministic Natal/Timing digest payloads via OpenRouter.
 *
 * Guarantees:
 *  - Pure Web-standard TypeScript (`0 node:*` imports; Cloudflare Worker safe).
 *  - Zero user credit deductions (`credits` / `deduct_user_credits` untouched).
 *  - Strict separation between system instructions and attached chart digest JSON.
 *  - Always finalizes `working_note_generation_runs` (`completed` | `failed` | `aborted`)
 *    so no orphan `running` rows remain on upstream failures or client disconnects.
 */

import { DEFAULT_OPENROUTER_MODEL } from '../../../lib/modelDefaults';
import {
  deriveScopeClassification,
  type AnalyticalLensRecord,
  type LensModelParams,
  type MandatoryEpistemicHeader,
  type WorkingNoteChartSourceKind,
  type WorkingNoteExecutionOutcome,
  type WorkingNoteExecutionTelemetry,
  type WorkingNoteHouseFrame,
  type WorkingNoteReasoningEffort,
  type WorkingNoteRunKind,
  type WorkingNoteRunRecord,
  type WorkingNoteScopeClassification,
  type WorkingNoteSourceSpec,
} from '../../../lib/workingNotesTypes';
import { isRetiredOpenRouterModel } from '../enginePromptDefaults';
import {
  createOpenRouterCompletion,
  getUtilityModelAsync,
  isOpenRouterConfiguredAsync,
  OpenRouterHttpError,
  streamOpenRouterCompletion,
  type OpenRouterMessage,
} from '../openrouter';
import {
  assembleChartDigests,
  DigestAssemblyError,
  type AssembledChartDigestsResult,
  type DigestAssemblyMode,
} from './digestAssembler';
import {
  finalizeWorkingNoteRun,
  getAnalyticalLensById,
  getAnalyticalLensesByIds,
  insertWorkingNoteRunRunning,
  sanitizeLensModelParams,
  sanitizeLensSlug,
  summarizeWorkingNoteCollection,
  validateAndNormalizeSourceSpec,
  WorkingNotesRepoError,
  type WorkingNoteCollectionSummary,
} from './repository';
import { assembleDigestSourcePayload } from './sourceSlicer';

export const CONTEXT_WARNING_TOKENS = 400_000;
export const HARD_MAX_INPUT_TOKENS = 950_000;
export const MAX_COLLECTION_LENSES = 25;

export interface LensExecutionOverride {
  name?: string;
  slug?: string;
  sourceSpec: Partial<WorkingNoteSourceSpec>;
  systemPrompt?: string;
  userPromptTemplate?: string;
  modelId?: string | null;
  modelParams?: LensModelParams;
}

export type WorkingNoteExecutionEvent =
  | {
      type: 'assembling_digest';
      chartSourceKind: WorkingNoteChartSourceKind;
      lensId?: string | null;
      lensSlug?: string;
      collectionRunId?: string | null;
    }
  | {
      type: 'source_ready';
      runId: string;
      lensId: string | null;
      lensSlug: string;
      lensName: string;
      lensVersion: number;
      scopeClassification: WorkingNoteScopeClassification;
      assembledSourceBytes: number;
      estimatedInputTokens: number;
      contextWarning: string | null;
      sourceSpecHash: string;
      assembledSourceHash: string;
      evidenceOrigin: string | null;
      cacheHit: boolean;
      natalReusedFromCache: boolean;
      modelUsed: string;
      collectionRunId?: string | null;
    }
  | {
      type: 'chunk';
      runId: string;
      lensId?: string | null;
      lensSlug?: string;
      text: string;
      collectionRunId?: string | null;
    }
  | {
      type: 'completed';
      run: WorkingNoteRunRecord;
      contextWarning: string | null;
      collectionRunId?: string | null;
    }
  | {
      type: 'lens_started';
      index: number;
      total: number;
      lensId: string;
      lensSlug: string;
      lensName: string;
      scopeClassification: WorkingNoteScopeClassification;
      collectionRunId: string;
    }
  | {
      type: 'lens_completed';
      index: number;
      total: number;
      run: WorkingNoteRunRecord;
      collectionRunId: string;
    }
    | {
      type: 'lens_failed';
      index: number;
      total: number;
      lensId: string;
      lensSlug: string;
      lensName: string;
      runId: string | null;
      run?: WorkingNoteRunRecord | null;
      error: string;
      status: 'failed' | 'aborted';
      collectionRunId: string;
    }
  | {
      type: 'collection_completed';
      collectionRunId: string;
      aborted: boolean;
      summary: WorkingNoteCollectionSummary;
      runs: WorkingNoteRunRecord[];
    };

export class WorkingNoteExecutionError extends Error {
  readonly statusCode: number;
  readonly code: string;
  readonly run: WorkingNoteRunRecord | null;

  constructor(
    statusCode: number,
    code: string,
    message: string,
    run: WorkingNoteRunRecord | null = null
  ) {
    super(message);
    this.name = 'WorkingNoteExecutionError';
    this.statusCode = statusCode;
    this.code = code;
    this.run = run;
  }
}

export interface BuildWorkingNoteMessagesParams {
  systemPrompt: string;
  userPromptTemplate: string;
  compactJson: string;
  mandatoryEpistemicHeader: MandatoryEpistemicHeader;
  chartLabel: string;
  targetDateIso: string;
  houseFrame: WorkingNoteHouseFrame | string;
  lensName: string;
  lensSlug: string;
  scopeClassification: WorkingNoteScopeClassification;
}

export interface BuiltWorkingNoteMessages {
  system: string;
  messages: OpenRouterMessage[];
  userContentLength: number;
  embeddedSourceInTemplate: boolean;
}

/**
 * Pure prompt framing helper:
 * - Isolates system instructions from chart JSON.
 * - Appends concise mandatory epistemic invariant guard honoring `mandatoryEpistemicHeader`.
 * - Renders template placeholders safely without executing arbitrary code.
 */
export function buildWorkingNoteMessages(
  params: BuildWorkingNoteMessagesParams
): BuiltWorkingNoteMessages {
  const header = params.mandatoryEpistemicHeader;
  const locks = header.epistemicLocks;
  const prov = header.provenance;

  const epistemicInvariantReminder = [
    'MANDATORY ANALYTICAL & EPISTEMIC INVARIANTS:',
    `- Chart: ${params.chartLabel} | Tradition: ${header.conventions.tradition} | Scope: ${params.scopeClassification} | House Frame: ${params.houseFrame}`,
    `- Provenance: natal=${prov.natalEvidenceOrigin ?? 'unavailable'}, timing=${prov.timingEvidenceOrigin ?? 'not_included'}, omissions=${prov.omissionCount}.`,
    `- Epistemic Locks: compositeAuthorized=${String(locks.compositeAuthorized)} (never fabricate composite/overall scalar scores), canonicalEventProbability=${String(locks.canonicalEventProbability)} (never fabricate event probability percentages), empiricalStatus='${locks.empiricalStatus}' (deterministic output is not empirical predictive validation).`,
    '- Keep Support and Constraint strictly separated (never subtract into a net scalar score) and keep Rahu/Ketu Shadbala and Ashtakavarga values strictly null.',
    '- Ground every analytical claim strictly in the attached compact JSON digest. Explicitly disclose any missing, pending, or omitted blocks rather than guessing.',
  ].join('\n');

  const trimmedSystem = String(params.systemPrompt || '').trim();
  const system = trimmedSystem
    ? `${trimmedSystem}\n\n${epistemicInvariantReminder}`
    : `You are an analytical Jyotish research assistant producing a grounded working note for CosmicCouncil.\n\n${epistemicInvariantReminder}`;

  const rawTemplate = String(params.userPromptTemplate || '').trim();
  const baseTemplate =
    rawTemplate ||
    'Produce a clear, evidence-grounded analytical working note for {{chart_label}} ({{scope_classification}}) based strictly on the attached deterministic digest JSON.';

  const replaceToken = (input: string, value: string, tokens: string[]): string => {
    let out = input;
    for (const token of tokens) {
      if (out.includes(token)) {
        out = out.split(token).join(value);
      }
    }
    return out;
  };

  let renderedUser = replaceToken(baseTemplate, params.chartLabel, [
    '{{chart_label}}',
    '{{chartLabel}}',
  ]);
  renderedUser = replaceToken(renderedUser, params.targetDateIso, [
    '{{target_date_iso}}',
    '{{targetDateIso}}',
  ]);
  renderedUser = replaceToken(renderedUser, String(params.houseFrame), [
    '{{house_frame}}',
    '{{houseFrame}}',
  ]);
  renderedUser = replaceToken(renderedUser, params.lensName, ['{{lens_name}}', '{{lensName}}']);
  renderedUser = replaceToken(renderedUser, params.scopeClassification, [
    '{{scope_classification}}',
    '{{scopeClassification}}',
  ]);

  const hasSourcePlaceholder =
    renderedUser.includes('{{source_json}}') || renderedUser.includes('{{sourceJson}}');

  if (hasSourcePlaceholder) {
    renderedUser = replaceToken(renderedUser, params.compactJson, [
      '{{source_json}}',
      '{{sourceJson}}',
    ]);
  } else {
    renderedUser = `${renderedUser}\n\n---\nATTACHED DETERMINISTIC DIGEST SOURCE (COMPACT JSON):\n\`\`\`json\n${params.compactJson}\n\`\`\``;
  }

  return {
    system,
    messages: [{ role: 'user', content: renderedUser }],
    userContentLength: renderedUser.length,
    embeddedSourceInTemplate: hasSourcePlaceholder,
  };
}

function clampModelParams(raw: LensModelParams | undefined | null): {
  temperature: number;
  maxTokens: number;
  disableReasoning: boolean;
  reasoningEffort?: WorkingNoteReasoningEffort;
} {
  const tempRaw = raw?.temperature;
  const temperature =
    typeof tempRaw === 'number' && Number.isFinite(tempRaw)
      ? Math.max(0, Math.min(2, Number(tempRaw.toFixed(3))))
      : 0.3;

  const maxTokRaw = raw?.maxTokens;
  const maxTokens =
    typeof maxTokRaw === 'number' && Number.isFinite(maxTokRaw)
      ? Math.max(128, Math.min(65536, Math.round(maxTokRaw)))
      : 4096;

  const effortRaw =
    typeof raw?.reasoningEffort === 'string' ? raw.reasoningEffort.trim().toLowerCase() : '';
  const reasoningEffort: WorkingNoteReasoningEffort | undefined =
    effortRaw === 'low' || effortRaw === 'medium' || effortRaw === 'high'
      ? effortRaw
      : undefined;

  return {
    temperature,
    maxTokens,
    disableReasoning: Boolean(raw?.disableReasoning),
    ...(reasoningEffort ? { reasoningEffort } : {}),
  };
}

function isTruncatedFinishReason(
  finishReason: string | null,
  nativeFinishReason: string | null
): boolean {
  const norm = (s: string | null): string => (s ? s.trim().toLowerCase() : '');
  const f = norm(finishReason);
  const nf = norm(nativeFinishReason);
  return (
    f === 'length' ||
    f === 'max_tokens' ||
    f === 'max_output_tokens' ||
    nf === 'length' ||
    nf === 'max_tokens' ||
    nf === 'max_output_tokens'
  );
}

interface ResolvedExecutionLens {
  lensId: string | null;
  lensSlug: string;
  lensName: string;
  lensVersion: number;
  sourceSpec: WorkingNoteSourceSpec;
  scopeClassification: WorkingNoteScopeClassification;
  systemPrompt: string;
  userPromptTemplate: string;
  modelId: string | null;
  modelParams: {
    temperature: number;
    maxTokens: number;
    disableReasoning: boolean;
    reasoningEffort?: WorkingNoteReasoningEffort;
  };
}

async function resolveExecutionLens(params: {
  lensId?: string | null;
  lensOverride?: LensExecutionOverride | null;
  preloadedLens?: AnalyticalLensRecord | null;
}): Promise<ResolvedExecutionLens> {
  let savedLens: AnalyticalLensRecord | null = params.preloadedLens ?? null;
  const requestedLensId = typeof params.lensId === 'string' ? params.lensId.trim() : '';

  if (!savedLens && requestedLensId) {
    savedLens = await getAnalyticalLensById(requestedLensId);
    if (!savedLens) {
      throw new WorkingNoteExecutionError(404, 'LENS_NOT_FOUND', 'Analytical lens not found.');
    }
  }

  if (params.lensOverride) {
    const ov = params.lensOverride;
    const normalizedSpec = validateAndNormalizeSourceSpec(ov.sourceSpec);
    const scopeClassification = deriveScopeClassification(normalizedSpec);
    const sanitizedParams = sanitizeLensModelParams(ov.modelParams);
    const clampedParams = clampModelParams(sanitizedParams);
    const rawModel =
      typeof ov.modelId === 'string'
        ? ov.modelId.trim() || null
        : ov.modelId === null
          ? null
          : savedLens?.model_id ?? null;

    if (rawModel && isRetiredOpenRouterModel(rawModel)) {
      throw new WorkingNoteExecutionError(
        400,
        'RETIRED_OPENROUTER_MODEL',
        `Model "${rawModel}" is retired on OpenRouter and cannot be executed.`
      );
    }

    const name =
      typeof ov.name === 'string' && ov.name.trim()
        ? ov.name.trim().slice(0, 160)
        : savedLens?.name ?? 'Draft Analytical Lens';
    const slug =
      sanitizeLensSlug(ov.slug) ||
      savedLens?.slug ||
      sanitizeLensSlug(name) ||
      'draft-lens';

    return {
      lensId: savedLens?.id ?? null,
      lensSlug: slug,
      lensName: name,
      lensVersion: savedLens?.version ?? 1,
      sourceSpec: normalizedSpec,
      scopeClassification,
      systemPrompt:
        typeof ov.systemPrompt === 'string'
          ? ov.systemPrompt.slice(0, 65536)
          : savedLens?.system_prompt ?? '',
      userPromptTemplate:
        typeof ov.userPromptTemplate === 'string'
          ? ov.userPromptTemplate.slice(0, 65536)
          : savedLens?.user_prompt_template ?? '',
      modelId: rawModel,
      modelParams: clampedParams,
    };
  }

  if (!savedLens) {
    throw new WorkingNoteExecutionError(
      400,
      'MISSING_LENS_OR_OVERRIDE',
      'Provide either lensId or lensOverride to execute a Working Note.'
    );
  }

  const normalizedSpec = validateAndNormalizeSourceSpec(savedLens.source_spec_json);
  const scopeClassification = deriveScopeClassification(normalizedSpec);
  if (savedLens.model_id && isRetiredOpenRouterModel(savedLens.model_id)) {
    throw new WorkingNoteExecutionError(
      400,
      'RETIRED_OPENROUTER_MODEL',
      `Model "${savedLens.model_id}" on lens "${savedLens.slug}" is retired on OpenRouter.`
    );
  }

  return {
    lensId: savedLens.id,
    lensSlug: savedLens.slug,
    lensName: savedLens.name,
    lensVersion: savedLens.version,
    sourceSpec: normalizedSpec,
    scopeClassification,
    systemPrompt: savedLens.system_prompt,
    userPromptTemplate: savedLens.user_prompt_template,
    modelId: savedLens.model_id,
    modelParams: clampModelParams(sanitizeLensModelParams(savedLens.model_params_json)),
  };
}

function buildEvidenceOriginLabel(
  scope: WorkingNoteScopeClassification,
  assembled: AssembledChartDigestsResult
): string | null {
  if (scope === 'timing_dependent') {
    const natal = assembled.evidenceOrigin.natal ?? 'unavailable';
    const timing = assembled.evidenceOrigin.timing ?? 'unavailable';
    return natal === timing ? natal : `natal:${natal}|timing:${timing}`;
  }
  return assembled.evidenceOrigin.natal;
}

export interface ExecuteSingleLensParams {
  lensId?: string | null;
  lensOverride?: LensExecutionOverride | null;
  preloadedLens?: AnalyticalLensRecord | null;
  chartSourceKind: WorkingNoteChartSourceKind;
  profileId?: string | null;
  fixtureKey?: string | null;
  uploadedDigest?: unknown;
  targetDateIso?: string | null;
  houseFrame?: WorkingNoteHouseFrame | null;
  mode?: DigestAssemblyMode | null;
  runKind?: WorkingNoteRunKind;
  collectionRunId?: string | null;
  stream?: boolean;
  actorUserId?: string | null;
  abortSignal?: AbortSignal;
  preResolvedDigests?: AssembledChartDigestsResult | null;
  onEvent?: (event: WorkingNoteExecutionEvent) => void;
}

export interface ExecuteSingleLensResult {
  run: WorkingNoteRunRecord;
  contextWarning: string | null;
  assembledSourceBytes: number;
  estimatedInputTokens: number;
  cacheHit: boolean;
  natalReusedFromCache: boolean;
}

export async function executeSingleLensRun(
  params: ExecuteSingleLensParams
): Promise<ExecuteSingleLensResult> {
  const lens = await resolveExecutionLens({
    lensId: params.lensId,
    lensOverride: params.lensOverride,
    preloadedLens: params.preloadedLens,
  });

  const openrouterReady = await isOpenRouterConfiguredAsync();
  if (!openrouterReady) {
    throw new WorkingNoteExecutionError(
      503,
      'OPENROUTER_NOT_CONFIGURED',
      'OpenRouter API key is not configured on the server.'
    );
  }

  if (params.abortSignal?.aborted) {
    throw new WorkingNoteExecutionError(499, 'EXECUTION_ABORTED', 'Execution aborted before start.');
  }

  const needTiming = lens.scopeClassification === 'timing_dependent';

  let assembled: AssembledChartDigestsResult;
  if (params.preResolvedDigests && (!needTiming || params.preResolvedDigests.timingDigest !== null)) {
    assembled = params.preResolvedDigests;
  } else {
    params.onEvent?.({
      type: 'assembling_digest',
      chartSourceKind: params.chartSourceKind,
      lensId: lens.lensId,
      lensSlug: lens.lensSlug,
      collectionRunId: params.collectionRunId ?? null,
    });
    assembled = await assembleChartDigests({
      chartSourceKind: params.chartSourceKind,
      profileId: params.profileId,
      fixtureKey: params.fixtureKey,
      uploadedDigest: params.uploadedDigest,
      targetDateIso: params.targetDateIso,
      houseFrame: params.houseFrame,
      mode: params.mode,
      needTiming,
    });
  }

  const sliced = assembleDigestSourcePayload({
    natalDigest: assembled.natalDigest,
    timingDigest: needTiming ? assembled.timingDigest : null,
    sourceSpec: lens.sourceSpec,
  });

  if (sliced.estimatedInputTokens > HARD_MAX_INPUT_TOKENS) {
    throw new WorkingNoteExecutionError(
      400,
      'CONTEXT_LIMIT_EXCEEDED',
      `Assembled digest source (~${sliced.estimatedInputTokens.toLocaleString()} tokens) exceeds hard safety ceiling (${HARD_MAX_INPUT_TOKENS.toLocaleString()} tokens). Trim selected source modules.`
    );
  }

  const contextWarning =
    sliced.estimatedInputTokens > CONTEXT_WARNING_TOKENS
      ? `Large digest payload (~${sliced.estimatedInputTokens.toLocaleString()} estimated input tokens exceeds ${CONTEXT_WARNING_TOKENS.toLocaleString()}). Expect elevated reasoning latency and token cost.`
      : null;

  const fallbackModel = (await getUtilityModelAsync().catch(() => '')) || DEFAULT_OPENROUTER_MODEL;
  const resolvedModel = lens.modelId || fallbackModel;
  if (isRetiredOpenRouterModel(resolvedModel)) {
    throw new WorkingNoteExecutionError(
      400,
      'RETIRED_OPENROUTER_MODEL',
      `Resolved OpenRouter model "${resolvedModel}" is retired and cannot be executed.`
    );
  }

  const framed = buildWorkingNoteMessages({
    systemPrompt: lens.systemPrompt,
    userPromptTemplate: lens.userPromptTemplate,
    compactJson: sliced.compactJson,
    mandatoryEpistemicHeader: sliced.mandatoryEpistemicHeader,
    chartLabel: assembled.chartLabel,
    targetDateIso: assembled.targetDateIso,
    houseFrame: assembled.houseFrame,
    lensName: lens.lensName,
    lensSlug: lens.lensSlug,
    scopeClassification: lens.scopeClassification,
  });

  const promptSnapshotJson: Record<string, unknown> = {
    schemaVersion: 'working_note_prompt_snapshot.1.0',
    systemPrompt: framed.system,
    userPromptTemplate: lens.userPromptTemplate,
    userContentLength: framed.userContentLength,
    embeddedSourceInTemplate: framed.embeddedSourceInTemplate,
    modelParams: lens.modelParams,
    contextWarning,
    sourceSpec: sliced.normalizedSourceSpec,
    perSectionStats: sliced.perSectionStats,
    mandatoryEpistemicHeader: sliced.mandatoryEpistemicHeader,
  };

  const evidenceOrigin = buildEvidenceOriginLabel(lens.scopeClassification, assembled);
  const runningRow = await insertWorkingNoteRunRunning({
    run_kind: params.runKind ?? 'experimental',
    collection_run_id: params.collectionRunId ?? null,
    lens_id: lens.lensId,
    lens_slug: lens.lensSlug,
    lens_name: lens.lensName,
    lens_version: lens.lensVersion,
    chart_source_kind: assembled.chartSourceKind,
    // Foreign key `profile_id` references public.profiles(id) — keep null for fixtures & uploads
    profile_id: assembled.chartSourceKind === 'db_profile' ? assembled.profileId : null,
    fixture_key: assembled.chartSourceKind === 'fixture' ? assembled.fixtureKey : null,
    chart_label: assembled.chartLabel,
    scope_classification: lens.scopeClassification,
    target_date_iso: needTiming ? assembled.targetDateIso : null,
    house_frame: assembled.houseFrame,
    engine_bundle_version: assembled.engineBundleVersion,
    digest_schema_version: assembled.digestSchemaVersion,
    evidence_origin: evidenceOrigin,
    natal_cache_identity_hash: assembled.natalCacheIdentityHash,
    temporal_cache_identity_hash: needTiming ? assembled.temporalCacheIdentityHash : null,
    source_spec_hash: sliced.sourceSpecHash,
    assembled_source_hash: sliced.assembledSourceHash,
    assembled_source_bytes: sliced.assembledSourceBytes,
    estimated_input_tokens: sliced.estimatedInputTokens,
    model_used: resolvedModel,
    prompt_snapshot_json: promptSnapshotJson,
    created_by: params.actorUserId ?? null,
  });

  params.onEvent?.({
    type: 'source_ready',
    runId: runningRow.id,
    lensId: lens.lensId,
    lensSlug: lens.lensSlug,
    lensName: lens.lensName,
    lensVersion: lens.lensVersion,
    scopeClassification: lens.scopeClassification,
    assembledSourceBytes: sliced.assembledSourceBytes,
    estimatedInputTokens: sliced.estimatedInputTokens,
    contextWarning,
    sourceSpecHash: sliced.sourceSpecHash,
    assembledSourceHash: sliced.assembledSourceHash,
    evidenceOrigin,
    cacheHit: assembled.cacheHit,
    natalReusedFromCache: assembled.natalReusedFromCache,
    modelUsed: resolvedModel,
    collectionRunId: params.collectionRunId ?? null,
  });

  const startedAtMs = Date.now();
  let accumulatedMarkdown = '';
  const useStreaming = params.stream !== false;

  const finalizeEvaluatedOutcome = async (outcomeInput: {
    finalOutput: string;
    aborted: boolean;
    finishReason: string | null;
    nativeFinishReason: string | null;
    reasoningTokens: number | null;
    reasoningChars: number;
    tokensIn: number;
    tokensOut: number;
    actualCostUsd: number | null;
    elapsedMs: number;
    reasoningRequested: Record<string, unknown> | null;
    reasoningFallbackApplied: boolean;
    reasoningFallbackReason: string | null;
  }): Promise<ExecuteSingleLensResult> => {
    const visibleOutputChars = outcomeInput.finalOutput.length;
    const hasVisibleOutput = outcomeInput.finalOutput.trim().length > 0;
    const truncated =
      !outcomeInput.aborted &&
      isTruncatedFinishReason(outcomeInput.finishReason, outcomeInput.nativeFinishReason);
    const providerTelemetryMissing =
      outcomeInput.finishReason === null && outcomeInput.nativeFinishReason === null;

    const buildTelemetry = (
      classification: WorkingNoteExecutionOutcome,
      usableAsWorkingNote: boolean,
      truncatedFlag: boolean
    ): WorkingNoteExecutionTelemetry => ({
      schemaVersion: 'working_note_execution_telemetry.1.0',
      outcomeClassification: classification,
      usableAsWorkingNote,
      truncated: truncatedFlag,
      finishReason: outcomeInput.finishReason,
      nativeFinishReason: outcomeInput.nativeFinishReason,
      reasoningTokens: outcomeInput.reasoningTokens,
      reasoningChars: outcomeInput.reasoningChars,
      visibleOutputChars,
      promptTokens: outcomeInput.tokensIn,
      completionTokens: outcomeInput.tokensOut,
      reasoningRequested: outcomeInput.reasoningRequested,
      reasoningFallbackApplied: outcomeInput.reasoningFallbackApplied,
      reasoningFallbackReason: outcomeInput.reasoningFallbackReason,
      providerTelemetryMissing,
    });

    const fallbackNote =
      outcomeInput.reasoningFallbackApplied && outcomeInput.reasoningFallbackReason
        ? ` [${outcomeInput.reasoningFallbackReason}]`
        : '';

    if (outcomeInput.aborted) {
      const telemetry = buildTelemetry('aborted', false, truncated);
      const abortedRun = await finalizeWorkingNoteRun(runningRow.id, {
        status: 'aborted',
        output_markdown: outcomeInput.finalOutput,
        tokens_in: outcomeInput.tokensIn,
        tokens_out: outcomeInput.tokensOut,
        actual_cost_usd: outcomeInput.actualCostUsd,
        latency_ms: outcomeInput.elapsedMs,
        error_message: `Execution aborted before completion.${fallbackNote}`,
        prompt_snapshot_json: {
          ...promptSnapshotJson,
          executionTelemetry: telemetry,
        },
      });
      throw new WorkingNoteExecutionError(
        499,
        'EXECUTION_ABORTED',
        'Working note generation was aborted.',
        abortedRun
      );
    }

    if (!hasVisibleOutput) {
      const usedReasoning =
        (outcomeInput.reasoningTokens !== null && outcomeInput.reasoningTokens > 0) ||
        outcomeInput.reasoningChars > 0;
      const classification: WorkingNoteExecutionOutcome = usedReasoning
        ? 'reasoning_exhausted'
        : 'empty_output';
      const finishLabel =
        outcomeInput.finishReason ?? outcomeInput.nativeFinishReason ?? (truncated ? 'length' : 'unknown');

      const errorMessage = usedReasoning
        ? truncated
          ? `No visible Working Note content emitted: model exhausted output budget on internal reasoning (${outcomeInput.tokensOut} completion tokens${outcomeInput.reasoningTokens !== null ? `, ${outcomeInput.reasoningTokens} reasoning tokens` : ''}, finish_reason=${finishLabel}). Lower reasoningEffort, disable reasoning, trim digest scope, or raise maxTokens.${fallbackNote}`
          : `No visible Working Note content emitted despite internal reasoning (${outcomeInput.reasoningTokens !== null ? `${outcomeInput.reasoningTokens} reasoning tokens, ` : ''}${outcomeInput.reasoningChars} reasoning chars, finish_reason=${finishLabel}).${fallbackNote}`
        : `Model returned empty visible output (finish_reason=${finishLabel}, completion_tokens=${outcomeInput.tokensOut}).${fallbackNote}`;

      const telemetry = buildTelemetry(classification, false, truncated);
      const failedRun = await finalizeWorkingNoteRun(runningRow.id, {
        status: 'failed',
        output_markdown: outcomeInput.finalOutput,
        tokens_in: outcomeInput.tokensIn,
        tokens_out: outcomeInput.tokensOut,
        actual_cost_usd: outcomeInput.actualCostUsd,
        latency_ms: outcomeInput.elapsedMs,
        error_message: errorMessage,
        prompt_snapshot_json: {
          ...promptSnapshotJson,
          executionTelemetry: telemetry,
        },
      });

      throw new WorkingNoteExecutionError(
        502,
        usedReasoning ? 'WORKING_NOTE_REASONING_EXHAUSTED' : 'WORKING_NOTE_EMPTY_OUTPUT',
        errorMessage,
        failedRun
      );
    }

    if (truncated) {
      const finishLabel =
        outcomeInput.finishReason ?? outcomeInput.nativeFinishReason ?? 'length';
      const errorMessage = `Output truncated before completion (finish_reason=${finishLabel}, tokens_out=${outcomeInput.tokensOut}${outcomeInput.reasoningTokens !== null ? `, reasoning_tokens=${outcomeInput.reasoningTokens}` : ''}, visible_chars=${visibleOutputChars}). Partial output preserved for inspection only; not usable as a complete Working Note.${fallbackNote}`;
      const telemetry = buildTelemetry('truncated', false, true);
      const truncatedRun = await finalizeWorkingNoteRun(runningRow.id, {
        status: 'failed',
        output_markdown: outcomeInput.finalOutput,
        tokens_in: outcomeInput.tokensIn,
        tokens_out: outcomeInput.tokensOut,
        actual_cost_usd: outcomeInput.actualCostUsd,
        latency_ms: outcomeInput.elapsedMs,
        error_message: errorMessage,
        prompt_snapshot_json: {
          ...promptSnapshotJson,
          executionTelemetry: telemetry,
        },
      });

      throw new WorkingNoteExecutionError(
        422,
        'WORKING_NOTE_TRUNCATED',
        errorMessage,
        truncatedRun
      );
    }

    const telemetry = buildTelemetry('completed', true, false);
    const completedRun = await finalizeWorkingNoteRun(runningRow.id, {
      status: 'completed',
      output_markdown: outcomeInput.finalOutput,
      tokens_in: outcomeInput.tokensIn,
      tokens_out: outcomeInput.tokensOut,
      actual_cost_usd: outcomeInput.actualCostUsd,
      latency_ms: outcomeInput.elapsedMs,
      error_message: null,
      prompt_snapshot_json: {
        ...promptSnapshotJson,
        executionTelemetry: telemetry,
      },
    });

    params.onEvent?.({
      type: 'completed',
      run: completedRun,
      contextWarning,
      collectionRunId: params.collectionRunId ?? null,
    });

    return {
      run: completedRun,
      contextWarning,
      assembledSourceBytes: sliced.assembledSourceBytes,
      estimatedInputTokens: sliced.estimatedInputTokens,
      cacheHit: assembled.cacheHit,
      natalReusedFromCache: assembled.natalReusedFromCache,
    };
  };

  try {
    if (useStreaming) {
      const streamRes = await streamOpenRouterCompletion({
        model: resolvedModel,
        system: framed.system,
        messages: framed.messages,
        temperature: lens.modelParams.temperature,
        maxTokens: lens.modelParams.maxTokens,
        disableReasoning: lens.modelParams.disableReasoning,
        reasoningEffort: lens.modelParams.reasoningEffort,
        abortSignal: params.abortSignal,
        onChunk: (chunkText) => {
          accumulatedMarkdown += chunkText;
          params.onEvent?.({
            type: 'chunk',
            runId: runningRow.id,
            lensId: lens.lensId,
            lensSlug: lens.lensSlug,
            text: chunkText,
            collectionRunId: params.collectionRunId ?? null,
          });
        },
      });

      const finalOutput = streamRes.fullText || accumulatedMarkdown;
      const elapsedMs = streamRes.latencyMs || Math.max(0, Date.now() - startedAtMs);

      return await finalizeEvaluatedOutcome({
        finalOutput,
        aborted: Boolean(streamRes.aborted || params.abortSignal?.aborted),
        finishReason: streamRes.finishReason,
        nativeFinishReason: streamRes.nativeFinishReason,
        reasoningTokens: streamRes.reasoningTokens,
        reasoningChars: streamRes.reasoningChars,
        tokensIn: streamRes.tokensIn,
        tokensOut: streamRes.tokensOut,
        actualCostUsd: streamRes.actualCostUsd,
        elapsedMs,
        reasoningRequested: streamRes.reasoningRequested,
        reasoningFallbackApplied: streamRes.reasoningFallbackApplied,
        reasoningFallbackReason: streamRes.reasoningFallbackReason,
      });
    }

    // Non-streaming fallback path (when stream === false)
    const compRes = await createOpenRouterCompletion({
      model: resolvedModel,
      system: framed.system,
      messages: framed.messages,
      temperature: lens.modelParams.temperature,
      maxTokens: lens.modelParams.maxTokens,
      disableReasoning: lens.modelParams.disableReasoning,
      reasoningEffort: lens.modelParams.reasoningEffort,
      abortSignal: params.abortSignal,
    });

    return await finalizeEvaluatedOutcome({
      finalOutput: compRes.text,
      aborted: Boolean(params.abortSignal?.aborted),
      finishReason: compRes.finishReason,
      nativeFinishReason: compRes.nativeFinishReason,
      reasoningTokens: compRes.reasoningTokens,
      reasoningChars: compRes.reasoningChars,
      tokensIn: compRes.tokensIn,
      tokensOut: compRes.tokensOut,
      actualCostUsd: compRes.usage.actualCostUsd,
      elapsedMs: compRes.usage.latencyMs || Math.max(0, Date.now() - startedAtMs),
      reasoningRequested: compRes.reasoningRequested,
      reasoningFallbackApplied: compRes.reasoningFallbackApplied,
      reasoningFallbackReason: compRes.reasoningFallbackReason,
    });
  } catch (err) {
    if (err instanceof WorkingNoteExecutionError) {
      throw err;
    }

    const aborted =
      Boolean(params.abortSignal?.aborted) || (err as Error | undefined)?.name === 'AbortError';
    const elapsedMs = Math.max(0, Date.now() - startedAtMs);
    const rawMsg =
      err instanceof Error ? err.message : 'OpenRouter execution failed unexpectedly.';

    const failureTelemetry: WorkingNoteExecutionTelemetry = {
      schemaVersion: 'working_note_execution_telemetry.1.0',
      outcomeClassification: aborted ? 'aborted' : 'failed',
      usableAsWorkingNote: false,
      truncated: false,
      finishReason: null,
      nativeFinishReason: null,
      reasoningTokens: null,
      reasoningChars: 0,
      visibleOutputChars: accumulatedMarkdown.length,
      promptTokens: 0,
      completionTokens: 0,
      reasoningRequested: null,
      reasoningFallbackApplied: false,
      reasoningFallbackReason: null,
      providerTelemetryMissing: true,
    };

    let finalizedRun: WorkingNoteRunRecord | null = null;
    try {
      finalizedRun = await finalizeWorkingNoteRun(runningRow.id, {
        status: aborted ? 'aborted' : 'failed',
        output_markdown: accumulatedMarkdown,
        latency_ms: elapsedMs,
        error_message: rawMsg,
        prompt_snapshot_json: {
          ...promptSnapshotJson,
          executionTelemetry: failureTelemetry,
        },
      });
    } catch {
      // Best-effort finalize; surface primary failure
    }

    if (aborted) {
      throw new WorkingNoteExecutionError(
        499,
        'EXECUTION_ABORTED',
        'Working note generation was aborted.',
        finalizedRun
      );
    }

    const status =
      err instanceof OpenRouterHttpError && err.status >= 400 && err.status < 600
        ? err.status
        : err instanceof DigestAssemblyError || err instanceof WorkingNotesRepoError
          ? err.statusCode
          : 502;

    throw new WorkingNoteExecutionError(
      status,
      'OPENROUTER_EXECUTION_FAILED',
      rawMsg,
      finalizedRun
    );
  }
}

export interface ExecuteCollectionParams {
  lensIds: string[];
  chartSourceKind: WorkingNoteChartSourceKind;
  profileId?: string | null;
  fixtureKey?: string | null;
  uploadedDigest?: unknown;
  targetDateIso?: string | null;
  houseFrame?: WorkingNoteHouseFrame | null;
  mode?: DigestAssemblyMode | null;
  runKind?: WorkingNoteRunKind;
  actorUserId?: string | null;
  abortSignal?: AbortSignal;
  onEvent?: (event: WorkingNoteExecutionEvent) => void;
}

export interface ExecuteCollectionResult {
  collectionRunId: string;
  aborted: boolean;
  runs: WorkingNoteRunRecord[];
  summary: WorkingNoteCollectionSummary;
}

export async function executeCollectionTest(
  params: ExecuteCollectionParams
): Promise<ExecuteCollectionResult> {
  const orderedIds = Array.from(
    new Set(
      (Array.isArray(params.lensIds) ? params.lensIds : [])
        .map((id) => (typeof id === 'string' ? id.trim() : ''))
        .filter(Boolean)
    )
  );

  if (orderedIds.length === 0) {
    throw new WorkingNoteExecutionError(
      400,
      'EMPTY_COLLECTION_LENSES',
      'lensIds must contain at least one analytical lens ID.'
    );
  }
  if (orderedIds.length > MAX_COLLECTION_LENSES) {
    throw new WorkingNoteExecutionError(
      400,
      'TOO_MANY_COLLECTION_LENSES',
      `Collection test supports at most ${MAX_COLLECTION_LENSES} lenses per run.`
    );
  }

  const openrouterReady = await isOpenRouterConfiguredAsync();
  if (!openrouterReady) {
    throw new WorkingNoteExecutionError(
      503,
      'OPENROUTER_NOT_CONFIGURED',
      'OpenRouter API key is not configured on the server.'
    );
  }

  const lenses = await getAnalyticalLensesByIds(orderedIds);
  if (lenses.length !== orderedIds.length) {
    const foundSet = new Set(lenses.map((l) => l.id));
    const missing = orderedIds.filter((id) => !foundSet.has(id));
    throw new WorkingNoteExecutionError(
      404,
      'LENS_NOT_FOUND',
      `Analytical lens(es) not found: ${missing.join(', ')}`
    );
  }

  const needTiming = lenses.some(
    (lens) => deriveScopeClassification(lens.source_spec_json) === 'timing_dependent'
  );

  const collectionRunId = crypto.randomUUID();
  params.onEvent?.({
    type: 'assembling_digest',
    chartSourceKind: params.chartSourceKind,
    collectionRunId,
  });

  // Resolve Natal (& Timing if any lens requires timing) ONCE across the entire collection
  const sharedDigests = await assembleChartDigests({
    chartSourceKind: params.chartSourceKind,
    profileId: params.profileId,
    fixtureKey: params.fixtureKey,
    uploadedDigest: params.uploadedDigest,
    targetDateIso: params.targetDateIso,
    houseFrame: params.houseFrame,
    mode: params.mode,
    needTiming,
  });

  const runs: WorkingNoteRunRecord[] = [];
  let aborted = false;

  for (let i = 0; i < lenses.length; i++) {
    if (params.abortSignal?.aborted) {
      aborted = true;
      break;
    }

    const lens = lenses[i];
    const scopeClassification = deriveScopeClassification(lens.source_spec_json);

    params.onEvent?.({
      type: 'lens_started',
      index: i,
      total: lenses.length,
      lensId: lens.id,
      lensSlug: lens.slug,
      lensName: lens.name,
      scopeClassification,
      collectionRunId,
    });

    try {
      const result = await executeSingleLensRun({
        lensId: lens.id,
        preloadedLens: lens,
        chartSourceKind: params.chartSourceKind,
        profileId: params.profileId,
        fixtureKey: params.fixtureKey,
        uploadedDigest: params.uploadedDigest,
        targetDateIso: params.targetDateIso,
        houseFrame: params.houseFrame,
        mode: params.mode,
        runKind: params.runKind ?? 'experimental',
        collectionRunId,
        stream: true,
        actorUserId: params.actorUserId,
        abortSignal: params.abortSignal,
        preResolvedDigests: sharedDigests,
        onEvent: params.onEvent,
      });

      runs.push(result.run);
      params.onEvent?.({
        type: 'lens_completed',
        index: i,
        total: lenses.length,
        run: result.run,
        collectionRunId,
      });
    } catch (err) {
      const execErr =
        err instanceof WorkingNoteExecutionError
          ? err
          : new WorkingNoteExecutionError(
              500,
              'COLLECTION_LENS_FAILED',
              err instanceof Error ? err.message : 'Unexpected lens failure'
            );

      if (execErr.run) {
        runs.push(execErr.run);
      }

      const isAborted =
        execErr.run?.status === 'aborted' ||
        execErr.code === 'EXECUTION_ABORTED' ||
        Boolean(params.abortSignal?.aborted);

      params.onEvent?.({
        type: 'lens_failed',
        index: i,
        total: lenses.length,
        lensId: lens.id,
        lensSlug: lens.slug,
        lensName: lens.name,
        runId: execErr.run?.id ?? null,
        run: execErr.run ?? null,
        error: execErr.message,
        status: isAborted ? 'aborted' : 'failed',
        collectionRunId,
      });

      if (isAborted) {
        aborted = true;
        break;
      }
    }
  }

  const summary = summarizeWorkingNoteCollection(collectionRunId, runs);
  params.onEvent?.({
    type: 'collection_completed',
    collectionRunId,
    aborted,
    summary,
    runs,
  });

  return {
    collectionRunId,
    aborted,
    runs,
    summary,
  };
}
