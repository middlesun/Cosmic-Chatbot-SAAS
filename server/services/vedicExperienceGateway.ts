/**
 * Shared Vedic Experience Gateway (Layer 01–04 Reusable Adapter)
 *
 * Pure Web-standard TypeScript (ZERO `node:*` imports; Cloudflare Workers safe).
 *
 * Reuses CosmicCouncil's exact authoritative Vedic backbone WITHOUT creating a
 * parallel calculation engine, prompt resolver, or second execution pipeline:
 *   - `loadConsultationMarkdownBundle` (`chartIntelligenceSnapshotStore.ts`)
 *   - `resolveMasterPromptFromDb` (`adaptiveCiConsultation.ts`)
 *   - `classifyAdaptiveCiRouting` (`intentRouter.ts`)
 *   - `buildAdaptiveCiSystemPrompt` (`adaptiveCiConsultation.ts`, `disableDualReading: true`)
 *   - `mergeUserAndProfileContextForPrompt` + `getUserLivingContextState`
 *   - `containsInternalPromptLeak` + `sanitizeVedicProse` (`abuseGuard.ts`)
 *
 * Supports two reusable entry points so Apps AND future features (image generation
 * briefs, structured cards, journals, assessments) can consume the same Vedic truth:
 *   - `prepareVedicExperienceContext(...)` -> Mode A: grounded context & assembled prompt only
 *   - `runVedicExperience(...)`            -> Mode B: context + configured OpenRouter completion
 */

import {
  normalizeAppIntelligenceConfig,
  type AppExperienceInspectorTrace,
  type AppInspectorModifierEntry,
  type AppIntelligenceConfig,
} from '../../lib/appIntelligenceTypes';
import {
  containsInternalPromptLeak,
  sanitizeVedicProse,
} from './abuseGuard';
import { buildAdaptiveCiSystemPrompt } from './adaptiveCiConsultation';
import {
  resolveMasterPromptFromDb,
  type ResolvedMasterPromptRecord,
} from './directCiConsultation';
import type { ConsultationProfileRecord } from './geminiOrchestrator';
import { mapInquiryToHybridDomain } from './chartIntelligence/domainMapping';
import {
  loadConsultationMarkdownBundle,
  type ConsultationMarkdownBundleResult,
} from './chartIntelligenceSnapshotStore';
import {
  classifyAdaptiveCiRouting,
  type AdaptiveCiEligibleCartridge,
} from './intentRouter';
import { mergeUserAndProfileContextForPrompt } from './lifeContextGuard';
import { getUserLivingContextState } from './memoryArchivist';
import {
  createOpenRouterCompletion,
  getUtilityModelAsync,
  isOpenRouterConfiguredAsync,
  type OpenRouterReasoningEffort,
} from './openrouter';
import {
  fetchSystemPromptMetaMapForSlugs,
  getChatbotConfig,
  getMiniAppsConfig,
  sanitizeAdaptiveCiConfig,
} from './platformSettings';

const MAX_TRACE_BUFFER = 60;
const inspectorTraceBuffer: AppExperienceInspectorTrace[] = [];

export function recordAppInspectorTrace(trace: AppExperienceInspectorTrace): void {
  inspectorTraceBuffer.unshift(trace);
  if (inspectorTraceBuffer.length > MAX_TRACE_BUFFER) {
    inspectorTraceBuffer.length = MAX_TRACE_BUFFER;
  }
}

export function getAppInspectorTraces(slug?: string): AppExperienceInspectorTrace[] {
  const cleanSlug = slug?.trim().toLowerCase();
  if (!cleanSlug) return [...inspectorTraceBuffer];
  return inspectorTraceBuffer.filter((t) => t.appSlug.toLowerCase() === cleanSlug);
}

export function clearAppInspectorTraces(slug?: string): number {
  const cleanSlug = slug?.trim().toLowerCase();
  if (!cleanSlug) {
    const count = inspectorTraceBuffer.length;
    inspectorTraceBuffer.length = 0;
    return count;
  }
  const before = inspectorTraceBuffer.length;
  for (let i = inspectorTraceBuffer.length - 1; i >= 0; i--) {
    if (inspectorTraceBuffer[i].appSlug.toLowerCase() === cleanSlug) {
      inspectorTraceBuffer.splice(i, 1);
    }
  }
  return before - inspectorTraceBuffer.length;
}

function makeTraceId(slug: string): string {
  const rand = Math.random().toString(36).slice(2, 8);
  return `app_${slug.slice(0, 18)}_${Date.now().toString(36)}_${rand}`;
}

function approxTokens(chars: number): number {
  return chars > 0 ? Math.ceil(chars / 4) : 0;
}

function emptyPromptRecord(slug: string, note: string): ResolvedMasterPromptRecord {
  return {
    status: 'missing',
    slug,
    category: null,
    displayName: slug,
    version: null,
    updatedAt: null,
    modelId: null,
    promptBody: note,
    charCount: note.length,
    contentHash: null,
    source: 'missing',
    errorMessage: note,
  };
}

function toModifierEntry(
  role: AppInspectorModifierEntry['role'],
  rec: ResolvedMasterPromptRecord | null,
  fallbackSlug: string
): AppInspectorModifierEntry {
  if (!rec) {
    return {
      role,
      slug: fallbackSlug,
      displayName: null,
      status: 'skipped',
      source: 'skipped',
      version: null,
      contentHash: null,
      charCount: 0,
      estimatedTokens: 0,
    };
  }
  const hasBody = Boolean(rec.promptBody && rec.promptBody.trim());
  const status: AppInspectorModifierEntry['status'] =
    rec.source === 'db_master_prompt' || rec.source === 'override'
      ? hasBody
        ? 'loaded'
        : 'empty'
      : rec.source === 'missing'
      ? 'missing'
      : rec.source === 'error'
      ? 'error'
      : 'inactive';
  return {
    role,
    slug: rec.slug || fallbackSlug,
    displayName: rec.displayName || null,
    status,
    source: rec.source,
    version: rec.version !== null && rec.version !== undefined ? String(rec.version) : null,
    contentHash: rec.contentHash ? rec.contentHash.slice(0, 12) : null,
    charCount: rec.promptBody ? rec.promptBody.length : 0,
    estimatedTokens: rec.promptBody ? approxTokens(rec.promptBody.length) : 0,
    ...(rec.errorMessage ? { errorMessage: rec.errorMessage } : {}),
  };
}

function runDeterministicIntegrityChecks(text: string): string[] {
  const issues: string[] = [];
  const trimmed = text.trim();
  if (!trimmed) {
    issues.push('Empty response generated.');
    return issues;
  }
  if (trimmed.length < 180) {
    issues.push(`Response appears unusually short (${trimmed.length} chars).`);
  }
  if (/\b(TODO|TBD|Lorem ipsum|\[insert |\[placeholder)\b/i.test(trimmed)) {
    issues.push('Placeholder text detected in output.');
  }
  if (/\b(Tarjan SCC|K10 adjudication|aci_[a-z_]+|profile_analytical_snapshots|system_prompts)\b/i.test(trimmed)) {
    issues.push('Internal implementation term leaked into user-facing prose.');
  }
  if (/[a-z0-9,;:—–-]$/i.test(trimmed) && !/[.!?"”’)\]]$/.test(trimmed)) {
    issues.push('Response may end mid-sentence without terminal punctuation.');
  }
  return issues;
}

function formatLifeContextBlock(
  lifeContext: Record<string, unknown> | null,
  deepProfile: Record<string, unknown> | null
): string {
  const lines: string[] = [];
  const collect = (obj: Record<string, unknown> | null, prefix: string) => {
    if (!obj) return;
    for (const [k, v] of Object.entries(obj)) {
      if (v === null || v === undefined || v === '') continue;
      if (Array.isArray(v) && v.length === 0) continue;
      const val =
        typeof v === 'string'
          ? v.trim()
          : Array.isArray(v)
          ? v.map((x) => String(x)).filter(Boolean).join(', ')
          : typeof v === 'number' || typeof v === 'boolean'
          ? String(v)
          : '';
      if (!val) continue;
      lines.push(`- ${prefix}${k.replace(/_/g, ' ')}: ${val.slice(0, 260)}`);
    }
  };
  collect(lifeContext, '');
  collect(deepProfile, 'Context · ');
  return lines.slice(0, 24).join('\n');
}

export interface VedicExperienceProfileInput {
  id: string;
  name: string;
  short_name?: string | null;
  birth_date?: string | null;
  birth_time?: string | null;
  birth_city?: string | null;
  birth_country?: string | null;
  current_city?: string | null;
  current_country?: string | null;
  gender?: string | null;
  updated_at?: string | null;
  analytical_updated_at?: string | null;
  life_context_json?: Record<string, unknown> | null;
  chart_text_context?: string | null;
}

export interface PrepareVedicExperienceInput {
  experienceKind?: 'mini_app' | 'image_brief' | 'custom_experience';
  appSlug: string;
  appTitle: string;
  userId: string;
  config: Partial<AppIntelligenceConfig>;
  profile?: VedicExperienceProfileInput | null;
  partnerAttached?: boolean;
  /** Inquiry text used for hybrid domain mapping and optional JEV routing. */
  routingInquiryText: string;
  /** Subordinate experience-specific instructions (App prompt, rules, output format, quiz/form rules). */
  taskMandateText: string;
  /** Structured user inputs, deterministic matrices (Pythagorean, quiz answers, partner details, etc.). */
  structuredSubjectText: string;
  /** Optional target date ISO (YYYY-MM-DD); defaults to today UTC. */
  targetDateIso?: string | null;
  /** Optional transit planets already fetched by caller (avoids double lookup). */
  suppliedDailyPlanets?: Parameters<typeof loadConsultationMarkdownBundle>[0]['suppliedDailyPlanets'];
  /** Optional Gochar summary text (only appended when supplied). */
  gocharFeedText?: string | null;
  /** Optional partner supplement text (e.g. dual-chart apps). */
  partnerSupplementText?: string | null;
  /** Model override selected by caller/app. */
  modelIdOverride?: string | null;
  /** Optional target length guidance passed to the subordinate mandate. */
  targetLengthGuidance?: string | null;
}

export interface PrepareVedicExperienceResult {
  blocked: boolean;
  blockedCode: string | null;
  blockedReason: string | null;
  systemPrompt: string;
  userPrompt: string;
  config: AppIntelligenceConfig;
  trace: AppExperienceInspectorTrace;
}

/**
 * Mode A — Reusable Context & Prompt Assembly.
 * Can power text Apps, future image generation briefs, visual cards, or any Vedic experience.
 */
export async function prepareVedicExperienceContext(
  input: PrepareVedicExperienceInput
): Promise<PrepareVedicExperienceResult> {
  const cfg = normalizeAppIntelligenceConfig(input.config, input.appSlug);
  const targetDateIso = (input.targetDateIso || new Date().toISOString().slice(0, 10)).slice(0, 10);
  const warnings: string[] = [];
  const modifierEntries: AppInspectorModifierEntry[] = [];

  const trace: AppExperienceInspectorTrace = {
    traceId: makeTraceId(input.appSlug),
    createdAt: new Date().toISOString(),
    experienceKind: input.experienceKind || 'mini_app',
    appSlug: input.appSlug,
    appTitle: input.appTitle,
    astrologyMode: 'vedic',
    runner:
      cfg.execution_mode === 'adaptive_ci'
        ? 'vedic_experience_gateway_adaptive_ci'
        : 'vedic_experience_gateway_direct_ci',
    executionMode: cfg.execution_mode,
    sharedBackboneUsed: true,
    cacheHit: false,
    profileAttached: Boolean(input.profile?.id),
    partnerAttached: Boolean(input.partnerAttached),
    ciEvidence: {
      requestedRepresentation: cfg.representation,
      resolvedRepresentation: 'none',
      natalLoaded: false,
      natalChars: 0,
      natalTruncated: false,
      natalBundleVersion: null,
      natalHash: null,
      temporalRequested: cfg.include_temporal_ci,
      temporalLoaded: false,
      temporalSource: null,
      temporalChars: 0,
      temporalTruncated: false,
      targetDateIso,
      legacyFallbackUsed: false,
      fallbackReason: null,
    },
    modifiers: modifierEntries,
    jevRouting: {
      attempted: false,
      source: 'disabled',
      model: null,
      intent: null,
      selectedSlugs: [],
      latencyMs: 0,
      fallbackReason: null,
    },
    lifeContext: {
      requested: cfg.include_life_context,
      injected: false,
      charCount: 0,
    },
    modelConfig: {
      modelId: input.modelIdOverride || null,
      temperature: cfg.temperature,
      reasoningEffort: cfg.reasoning_effort,
      maxTokens: cfg.max_tokens,
    },
    output: {
      textChars: 0,
      tokensIn: 0,
      tokensOut: 0,
      reasoningTokens: null,
      finishReason: null,
      latencyMs: 0,
      estimatedCostUsd: null,
      totalSystemChars: 0,
      totalSystemApproxTokens: 0,
      leakGuardTriggered: false,
      proseSanitized: false,
      integrityCheckMode: cfg.integrity_check,
      integrityIssues: [],
      fallbackBoilerplateUsed: false,
    },
    promptComponents: [],
    warnings,
    blocked: false,
    blockedCode: null,
    blockedReason: null,
  };

  // 1. Load un-truncated authoritative Vedic CI + optional Temporal CI via shared bundle loader
  let natalMarkdown = '';
  let temporalMarkdown: string | null = null;
  let natalBundleHash: string | null = null;
  let natalBundleVersion: string | null = null;

  if (input.profile?.id) {
    try {
      const targetDomain =
        cfg.representation === 'domain'
          ? mapInquiryToHybridDomain(input.routingInquiryText || input.appTitle)
          : undefined;
      const bundle: ConsultationMarkdownBundleResult | null = await loadConsultationMarkdownBundle({
        profileId: input.profile.id,
        userId: input.userId,
        freshnessExpectation: {
          profileUpdatedAt: input.profile.updated_at ?? null,
          analyticalUpdatedAt: input.profile.analytical_updated_at ?? null,
        },
        mode: cfg.representation,
        domain: targetDomain,
        includeTemporal: cfg.include_temporal_ci,
        regenerateTemporalIfMissing: cfg.regenerate_temporal_if_missing,
        suppliedDailyPlanets: input.suppliedDailyPlanets ?? null,
        suppliedTransitDateIso: targetDateIso,
        houseFrame: 'whole_sign',
        targetDateIso,
        profileLabel: input.profile.short_name || input.profile.name,
      });

      if (bundle?.natalMarkdown && bundle.natalMarkdown.trim()) {
        natalMarkdown = bundle.natalMarkdown.trim();
        natalBundleHash = bundle.header?.natalCacheIdentityHash ?? null;
        natalBundleVersion = bundle.header?.engineBundleVersion ?? null;
        trace.ciEvidence.natalLoaded = true;
        trace.ciEvidence.resolvedRepresentation = cfg.representation;
        trace.ciEvidence.natalChars = natalMarkdown.length;
        trace.ciEvidence.natalBundleVersion = natalBundleVersion;
        trace.ciEvidence.natalHash = natalBundleHash ? natalBundleHash.slice(0, 12) : null;
      }

      if (cfg.include_temporal_ci && bundle?.temporalMarkdown && bundle.temporalMarkdown.trim()) {
        temporalMarkdown = bundle.temporalMarkdown.trim();
        trace.ciEvidence.temporalLoaded = true;
        trace.ciEvidence.temporalSource = bundle.temporalSource ?? null;
        trace.ciEvidence.temporalChars = temporalMarkdown.length;
      } else if (cfg.include_temporal_ci) {
        warnings.push('Temporal CI snapshot was unavailable for this date.');
      }
    } catch (err) {
      warnings.push(
        `CI bundle load error: ${err instanceof Error ? err.message : 'unknown error'}`
      );
    }

    if (!natalMarkdown) {
      if (cfg.strict_ci_only) {
        trace.blocked = true;
        trace.blockedCode = 'CI_SNAPSHOT_PENDING';
        trace.blockedReason =
          'Your chart’s Vedic analytical snapshot is still preparing. Please try again in a moment.';
        warnings.push('Blocked under strict_ci_only: Migration 044 natal snapshot unavailable.');
        return {
          blocked: true,
          blockedCode: trace.blockedCode,
          blockedReason: trace.blockedReason,
          systemPrompt: '',
          userPrompt: '',
          config: cfg,
          trace,
        };
      }
      if (input.profile.chart_text_context && input.profile.chart_text_context.trim()) {
        natalMarkdown = input.profile.chart_text_context.trim();
        trace.ciEvidence.legacyFallbackUsed = true;
        trace.ciEvidence.resolvedRepresentation = 'legacy_slice';
        trace.ciEvidence.natalChars = natalMarkdown.length;
        trace.ciEvidence.fallbackReason = 'Migration 044 snapshot unavailable — fell back to profile.chart_text_context';
        warnings.push(trace.ciEvidence.fallbackReason);
      } else {
        warnings.push('No Migration 044 snapshot or chart_text_context available.');
      }
    }
  } else {
    warnings.push('No birth profile attached — general Vedic framing only.');
  }

  // 2. Optional Living Memory & Life Context (Desh-Kaal-Patra)
  let profileMemoryText: string | null = null;
  if (cfg.include_life_context) {
    try {
      const livingState = await getUserLivingContextState(input.userId).catch(() => null);
      const merged = mergeUserAndProfileContextForPrompt({
        userLivingContext: livingState?.livingContext ?? null,
        userDeepProfile: livingState?.deepProfile ?? null,
        profileLifeContext: input.profile?.life_context_json ?? null,
        allowCrossCompanionMemory: livingState
          ? livingState.preferences.allow_cross_companion_memory !== false
          : true,
      });
      const formatted = formatLifeContextBlock(
        merged.life_context_json as Record<string, unknown> | null,
        merged.deep_profile_json as Record<string, unknown> | null
      );
      if (formatted) {
        profileMemoryText = formatted;
        trace.lifeContext.injected = true;
        trace.lifeContext.charCount = formatted.length;
      }
    } catch {
      warnings.push('Personal life context could not be loaded (non-fatal).');
    }
  }

  // 3. Resolve authoritative Layer 02 prompts via shared cached resolver
  const chatbotCfg = await getChatbotConfig().catch(() => null);
  const adaptiveConfig = sanitizeAdaptiveCiConfig(chatbotCfg?.adaptive_ci_config);

  const [masterPrompt, generalPrompt, temporalPrompt] = await Promise.all([
    resolveMasterPromptFromDb(cfg.master_prompt_slug),
    resolveMasterPromptFromDb(cfg.general_modifier_slug),
    cfg.include_temporal_ci && cfg.include_temporal_modifier
      ? resolveMasterPromptFromDb(cfg.temporal_modifier_slug)
      : Promise.resolve(null),
  ]);

  modifierEntries.push(toModifierEntry('master', masterPrompt, cfg.master_prompt_slug));
  modifierEntries.push(toModifierEntry('general', generalPrompt, cfg.general_modifier_slug));
  modifierEntries.push(
    cfg.include_temporal_ci && cfg.include_temporal_modifier
      ? toModifierEntry('temporal', temporalPrompt, cfg.temporal_modifier_slug)
      : toModifierEntry('temporal', null, cfg.temporal_modifier_slug)
  );

  // Enforce strictness only on mandatory master/general prompts
  const masterOk = Boolean(masterPrompt?.promptBody?.trim() && (masterPrompt.source === 'db_master_prompt' || masterPrompt.source === 'override'));
  const generalOk = Boolean(generalPrompt?.promptBody?.trim() && (generalPrompt.source === 'db_master_prompt' || generalPrompt.source === 'override'));
  if (!masterOk) {
    warnings.push(`Master prompt "${cfg.master_prompt_slug}" unavailable (${masterPrompt?.source || 'missing'}).`);
  }
  if (cfg.require_general_modifier && !generalOk) {
    warnings.push(`General modifier "${cfg.general_modifier_slug}" unavailable (${generalPrompt?.source || 'missing'}).`);
  }
  if (cfg.strict_ci_only && (!masterOk || (cfg.require_general_modifier && !generalOk))) {
    trace.blocked = true;
    trace.blockedCode = 'REQUIRED_PROMPT_MISSING';
    trace.blockedReason =
      'Required Vedic analytical methodology prompt is currently unavailable.';
    return {
      blocked: true,
      blockedCode: trace.blockedCode,
      blockedReason: trace.blockedReason,
      systemPrompt: '',
      userPrompt: '',
      config: cfg,
      trace,
    };
  }

  // 4. Optional JEV Specialist Routing (when execution_mode === 'adaptive_ci')
  const pinnedSlugs = [...cfg.pinned_modifier_slugs];
  const jevSelectedSlugs: string[] = [];

  if (cfg.execution_mode === 'adaptive_ci' && cfg.jev_max_specialists > 0) {
    trace.jevRouting.attempted = true;
    const jevStart = Date.now();
    try {
      const catalogueEntries = adaptiveConfig.cartridges.filter(
        (c) => c.slug && c.slug !== cfg.general_modifier_slug
      );
      const dbMetaMap = await fetchSystemPromptMetaMapForSlugs(
        catalogueEntries.map((c) => c.slug)
      );
      const eligible: AdaptiveCiEligibleCartridge[] = catalogueEntries.map((entry) => {
        const meta = dbMetaMap.get(entry.slug);
        return {
          slug: entry.slug,
          label: entry.label,
          routingDescription: entry.routingDescription,
          mandatory: false,
          enabled: entry.enabled,
          published: entry.published && meta?.is_active !== false,
          charCount: meta?.char_count ?? 0,
        };
      });
      const jevRes = await classifyAdaptiveCiRouting({
        userPrompt: input.routingInquiryText || input.appTitle,
        historyTurns: [],
        lifeContext: input.profile?.life_context_json || null,
        cartridges: eligible,
        maxSpecialists: cfg.jev_max_specialists,
        timeoutMs: adaptiveConfig.jev_timeout_ms,
        model: adaptiveConfig.jev_model || undefined,
        jevEnabled: adaptiveConfig.jev_enabled,
        modeSlug: input.appSlug,
      });
      trace.jevRouting = {
        attempted: true,
        source: jevRes.source,
        model: jevRes.model || null,
        intent: jevRes.intent || null,
        selectedSlugs: jevRes.selectedSpecialistSlugs || [],
        latencyMs: Date.now() - jevStart,
        fallbackReason: jevRes.fallbackReason || null,
      };
      for (const s of jevRes.selectedSpecialistSlugs || []) {
        if (!pinnedSlugs.includes(s)) jevSelectedSlugs.push(s);
      }
    } catch (err) {
      trace.jevRouting.source = 'fallback_error';
      trace.jevRouting.latencyMs = Date.now() - jevStart;
      trace.jevRouting.fallbackReason = err instanceof Error ? err.message : 'JEV routing error';
      warnings.push(`JEV routing fell back to pinned modifiers: ${trace.jevRouting.fallbackReason}`);
    }
  }

  // Resolve pinned + JEV-selected specialist modifiers in parallel
  const specialistRequests: Array<{ slug: string; role: 'pinned' | 'jev_selected' }> = [
    ...pinnedSlugs.map((slug) => ({ slug, role: 'pinned' as const })),
    ...jevSelectedSlugs.map((slug) => ({ slug, role: 'jev_selected' as const })),
  ];
  const resolvedSpecialists = await Promise.all(
    specialistRequests.map(async (reqItem) => ({
      role: reqItem.role,
      slug: reqItem.slug,
      record: await resolveMasterPromptFromDb(reqItem.slug),
    }))
  );
  const specialistCartridges: ResolvedMasterPromptRecord[] = [];
  for (const item of resolvedSpecialists) {
    modifierEntries.push(toModifierEntry(item.role, item.record, item.slug));
    if (item.record?.promptBody?.trim()) {
      specialistCartridges.push(item.record);
    } else {
      warnings.push(`Specialist modifier "${item.slug}" unavailable (${item.record?.source || 'missing'}).`);
    }
  }

  // 5. Assemble authoritative prompt via shared `buildAdaptiveCiSystemPrompt` (`disableDualReading: true`)
  const profileRecord: ConsultationProfileRecord = {
    id: input.profile?.id || 'unattached',
    name: input.profile?.name || 'Guest',
    short_name: input.profile?.short_name ?? null,
    is_activated: true,
    chart_text_context: input.profile?.chart_text_context ?? null,
    profile_memory_summary: null,
    birth_date: input.profile?.birth_date || '',
    birth_time: input.profile?.birth_time || '',
    birth_city: input.profile?.birth_city || '',
    birth_country: input.profile?.birth_country || '',
    current_city: input.profile?.current_city || null,
    current_country: input.profile?.current_country || null,
    gender: input.profile?.gender || null,
    life_context_json: (input.profile?.life_context_json as ConsultationProfileRecord['life_context_json']) || null,
  };

  const safeMaster = masterOk
    ? masterPrompt
    : emptyPromptRecord(cfg.master_prompt_slug, 'You are CosmicCouncil’s senior Vedic Astrology analyst.');
  const safeGeneral = generalOk
    ? generalPrompt
    : emptyPromptRecord(cfg.general_modifier_slug, '');
  const dummyFormat = emptyPromptRecord(
    `app_${input.appSlug}_format`,
    'Handled by subordinate experience mandate.'
  );

  const built = buildAdaptiveCiSystemPrompt({
    adaptiveConfig,
    masterPrompt: safeMaster,
    generalCartridge: safeGeneral,
    temporalModifier:
      cfg.include_temporal_ci && cfg.include_temporal_modifier && temporalPrompt?.promptBody?.trim()
        ? temporalPrompt
        : null,
    specialistCartridges,
    outputFormatPrompt: dummyFormat,
    outputFormatSource: 'missing',
    natalMarkdown,
    natalBundleHash,
    natalBundleVersion,
    temporalMarkdown: cfg.include_temporal_ci ? temporalMarkdown : null,
    includeTemporalRequested: cfg.include_temporal_ci,
    gocharFeedText: input.gocharFeedText ?? null,
    partnerSupplementText: input.partnerSupplementText ?? null,
    profile: profileRecord,
    profileMemoryText,
    languageSlug: 'english',
    outputSlug: 'detailed',
    responseLength: 'detailed',
    toneMode: 'friendly',
    effectiveFluency: 'intermediate',
    legacyIntent: cfg.include_temporal_ci ? 'TIMING' : 'NATAL',
    targetDateIso,
    turnCount: 0,
    disableDualReading: true,
    subjectInterpretationMandate: {
      canonicalSubjectKey: `experience:${input.experienceKind || 'mini_app'}:${input.appSlug}`,
      scope: cfg.include_temporal_ci ? 'transit' : 'natal',
      temporalIntervalKey: targetDateIso,
      subjectLabel: input.appTitle,
      structuredSubjectText: input.structuredSubjectText,
      editorialDeliveryInstructions: input.taskMandateText,
      outputFormat: 'structured_dossier',
      targetLengthGuidance:
        input.targetLengthGuidance ||
        'Provide substantive, thorough, well-structured depth matching CosmicCouncil consultation quality — never overly brief generic summaries. Use clear ### headings and plain-English explanations alongside Jyotish terms.',
    },
  });

  trace.output.totalSystemChars = built.totalChars;
  trace.output.totalSystemApproxTokens = built.totalApproxTokens;
  trace.promptComponents = built.inspectorSections.map((s) => ({
    key: s.key,
    label: s.label,
    source: s.source,
    charCount: s.charCount,
    estimatedTokens: s.estimatedTokens,
  }));
  if (built.duplicateWarnings.length > 0) {
    warnings.push(...built.duplicateWarnings);
  }
  if (built.promptBudgetWarning) {
    warnings.push('System prompt exceeded standard token budget warning threshold.');
  }

  return {
    blocked: false,
    blockedCode: null,
    blockedReason: null,
    systemPrompt: built.systemPrompt,
    userPrompt: input.structuredSubjectText || input.routingInquiryText || input.appTitle,
    config: cfg,
    trace,
  };
}

export interface RunVedicExperienceResult {
  blocked: boolean;
  blockedCode: string | null;
  blockedReason: string | null;
  text: string;
  tokensIn: number;
  tokensOut: number;
  modelUsed: string | null;
  trace: AppExperienceInspectorTrace;
}

/**
 * Mode B — Context Assembly + Single Configured OpenRouter Call + Abuse/Integrity Checks.
 */
export async function runVedicExperience(
  input: PrepareVedicExperienceInput
): Promise<RunVedicExperienceResult> {
  const startedAt = Date.now();
  const prepared = await prepareVedicExperienceContext(input);
  const { trace, config: cfg } = prepared;

  if (prepared.blocked) {
    trace.output.latencyMs = Date.now() - startedAt;
    recordAppInspectorTrace(trace);
    return {
      blocked: true,
      blockedCode: prepared.blockedCode,
      blockedReason: prepared.blockedReason,
      text: '',
      tokensIn: 0,
      tokensOut: 0,
      modelUsed: null,
      trace,
    };
  }

  if (!(await isOpenRouterConfiguredAsync())) {
    trace.blocked = true;
    trace.blockedCode = 'OPENROUTER_NOT_CONFIGURED';
    trace.blockedReason = 'AI generation service is not configured.';
    trace.warnings.push('OPENROUTER_API_KEY is not configured.');
    trace.output.latencyMs = Date.now() - startedAt;
    recordAppInspectorTrace(trace);
    return {
      blocked: true,
      blockedCode: trace.blockedCode,
      blockedReason: trace.blockedReason,
      text: '',
      tokensIn: 0,
      tokensOut: 0,
      modelUsed: null,
      trace,
    };
  }

  const [miniAppsCfg, fallbackUtilityModel] = await Promise.all([
    getMiniAppsConfig().catch(() => null),
    getUtilityModelAsync(),
  ]);
  const modelUsed =
    input.modelIdOverride || miniAppsCfg?.default_model_id || fallbackUtilityModel;
  trace.modelConfig.modelId = modelUsed;

  const reasoningEffort: OpenRouterReasoningEffort | undefined =
    cfg.reasoning_effort && cfg.reasoning_effort !== 'none'
      ? cfg.reasoning_effort
      : undefined;
  const disableReasoning = cfg.reasoning_effort === 'none';

  try {
    const completion = await createOpenRouterCompletion({
      model: modelUsed,
      system: prepared.systemPrompt,
      messages: [{ role: 'user', content: prepared.userPrompt }],
      temperature: cfg.temperature,
      maxTokens: cfg.max_tokens,
      disableReasoning,
      reasoningEffort,
    });

    let text = completion.text.trim();
    const leakDetected = containsInternalPromptLeak(text);
    if (leakDetected) {
      trace.output.leakGuardTriggered = true;
      trace.warnings.push('Internal prompt leak detected and blocked by abuseGuard.');
      text = '';
    }

    if (text) {
      const sanitized = sanitizeVedicProse(text);
      if (sanitized !== text) {
        trace.output.proseSanitized = true;
        text = sanitized;
      }
    }

    if (cfg.integrity_check === 'deterministic' && text) {
      trace.output.integrityIssues = runDeterministicIntegrityChecks(text);
      if (trace.output.integrityIssues.length > 0) {
        trace.warnings.push(
          `Deterministic integrity check flagged ${trace.output.integrityIssues.length} item(s).`
        );
      }
    }

    const inRate = miniAppsCfg?.estimated_input_cost_per_million_usd ?? 0.15;
    const outRate = miniAppsCfg?.estimated_output_cost_per_million_usd ?? 0.6;
    const estCost =
      (completion.tokensIn / 1_000_000) * inRate +
      (completion.tokensOut / 1_000_000) * outRate;

    trace.output.textChars = text.length;
    trace.output.tokensIn = completion.tokensIn;
    trace.output.tokensOut = completion.tokensOut;
    trace.output.reasoningTokens = completion.reasoningTokens ?? null;
    trace.output.finishReason = completion.finishReason ?? null;
    trace.output.latencyMs = Date.now() - startedAt;
    trace.output.estimatedCostUsd = Number(estCost.toFixed(6));

    recordAppInspectorTrace(trace);
    return {
      blocked: false,
      blockedCode: null,
      blockedReason: null,
      text,
      tokensIn: completion.tokensIn,
      tokensOut: completion.tokensOut,
      modelUsed,
      trace,
    };
  } catch (err) {
    trace.output.latencyMs = Date.now() - startedAt;
    trace.warnings.push(
      `OpenRouter generation failed: ${err instanceof Error ? err.message : 'unknown error'}`
    );
    trace.blocked = true;
    trace.blockedCode = 'GENERATION_FAILED';
    trace.blockedReason = 'Generation failed temporarily. Please try again.';
    recordAppInspectorTrace(trace);
    return {
      blocked: true,
      blockedCode: trace.blockedCode,
      blockedReason: trace.blockedReason,
      text: '',
      tokensIn: 0,
      tokensOut: 0,
      modelUsed,
      trace,
    };
  }
}
