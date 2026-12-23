/**
 * Companion-Native Single-Pass Direct CI Runner (Phase 1)
 *
 * Pure Web-standard TypeScript (ZERO `node:*` built-in imports; Cloudflare Workers safe).
 *
 * Strictly scoped to opted-in Vedic Consultants:
 *   activePillar === 'companion'
 *   && capabilities.chart_access.vedic === true
 *   && vedic_ci_config.execution_mode === 'direct_ci'
 *   && profile has chart data
 *
 * Guarantees:
 *   - Flagship Council, adaptiveCiConsultation.ts, legacy O01–O12, Western, Hellenistic,
 *     Tarot, Numerology, Clarity, and non-Vedic Consultants are completely untouched.
 *   - ZERO silent degradation: missing/inactive/empty mandatory General Modifier,
 *     enabled Temporal Modifier, pinned shared modifier, or individual Consultant
 *     Master Modifier blocks explicitly with creditsCharged = 0.
 *   - Missing Natal CI under strict_ci_only !== false blocks explicitly with
 *     isSnapshotPendingAnalyticalWait = true and creditsCharged = 0.
 *   - ZERO legacy chart_json / layer5_specialist_and_chart dump when verified CI
 *     markdown is present.
 *   - NEVER injects aci_output_format (Consultant keeps its own voice & chat style).
 *   - Single injection of turn verification modifier (never duplicated).
 *   - Single LLM inference call.
 */

import {
  DEFAULT_COMPANION_VEDIC_CI_CONFIG,
  estimateTokensRough,
  isEligibleSharedModifierSlug,
  normalizeCompanionVedicCiConfig,
  type CompanionPersonalityV2,
  type CompanionVedicCiConfig,
  type CompanionVedicCiRepresentation,
} from '../../lib/companionV2Schema';
import type {
  ConsultationInspectorTrace,
  InspectorConfigSource,
} from '../../lib/consultationInspectorTypes';
import type { CompanionAssemblyManifest } from './companionEngine';
import {
  PROMPT_EXTRACTION_REFUSAL,
  containsInternalPromptLeak,
  sanitizeVedicProse,
} from './abuseGuard';
import { mapInquiryToHybridDomain } from './chartIntelligence/domainMapping';
import type { HybridMdDomainId } from './chartIntelligence/dedupTypes';
import {
  loadConsultationMarkdownBundle,
  type ConsultationMarkdownBundleResult,
} from './chartIntelligenceSnapshotStore';
import { buildLightPathInspectorTrace } from './consultationInspector';
import {
  resolveMasterPromptFromDb,
  type ResolvedMasterPromptRecord,
} from './directCiConsultation';
import {
  classifyAdaptiveCiRouting,
  type AdaptiveCiEligibleCartridge,
  type AdaptiveCiRoutingResult,
} from './intentRouter';
import {
  fetchSystemPromptMetaMapForSlugs,
  getChatbotConfig,
  sanitizeAdaptiveCiConfig,
  type AdaptiveCiConfig,
  type AdaptiveCiPromptLookupItem,
} from './platformSettings';
import { estimateChatApiCostUsd } from '../../lib/chatBilling';
import { streamOpenRouterCompletion, type OpenRouterMessage } from './openrouter';
import { logger } from '../lib/logger';

export type CompanionDirectCiModifierRole =
  | 'general'
  | 'temporal'
  | 'pinned'
  | 'consultant';

export interface CompanionDirectCiModifierRequest {
  role: CompanionDirectCiModifierRole;
  slug: string;
  mandatory: boolean;
  label: string;
}

export interface CompanionDirectCiModifierTraceItem {
  role: CompanionDirectCiModifierRole;
  slug: string;
  displayName: string | null;
  status: 'loaded' | 'missing' | 'inactive' | 'empty' | 'error';
  source: string;
  version: string | null;
  contentHash: string | null;
  charCount: number;
  estimatedTokens: number;
  errorMessage?: string;
}

export interface CompanionDirectCiPromptComponent {
  key: string;
  label: string;
  role:
    | 'layer1_2'
    | 'layer3_identity'
    | 'modifier_general'
    | 'modifier_temporal'
    | 'modifier_pinned'
    | 'modifier_consultant'
    | 'consultant_craft'
    | 'domain_intelligence'
    | 'ci_natal'
    | 'ci_temporal'
    | 'ci_temporal_notice'
    | 'gochar'
    | 'legacy_layer5_fallback'
    | 'layer4_living_memory_bond'
    | 'shared_council_notes'
    | 'layer6_turn_controls'
    | 'turn_verification';
  source: InspectorConfigSource;
  slug?: string | null;
  version?: string | null;
  contentHash?: string | null;
  charCount: number;
  estimatedTokens: number;
}

export type CompanionTemporalTriggerReason =
  | 'manual'
  | 'jev_auto_temporal'
  | 'manual_and_jev_auto'
  | 'off';

export interface CompanionJevRoutingDiagnostics {
  source: AdaptiveCiRoutingResult['source'];
  jevAttempted: boolean;
  model: string | null;
  intent: AdaptiveCiRoutingResult['intent'];
  fluency: AdaptiveCiRoutingResult['fluency'];
  catalogueVersion: string;
  eligibleSlugs: string[];
  selectedSpecialistSlugs: string[];
  excludedByLimitSlugs: string[];
  maxSpecialistsApplied: number;
  latencyMs: number;
  fallbackUsed: boolean;
  fallbackReason: string | null;
  fallbackPolicy: 'use_pinned_and_warn' | 'block_turn';
  error: string | null;
  temporalTriggerReason: CompanionTemporalTriggerReason;
}

export interface CompanionDirectCiDiagnostics {
  runner: 'companion_direct_ci_v1' | 'companion_adaptive_ci_v2';
  requestedRepresentation: CompanionVedicCiRepresentation;
  resolvedRepresentation: CompanionVedicCiRepresentation | 'none';
  resolvedDomain: HybridMdDomainId | null;
  domainResolutionNote: string | null;
  includeTemporalCi: boolean;
  temporalCiLoaded: boolean;
  temporalModifierInjected: boolean;
  strictCiOnly: boolean;
  legacyFallbackUsed: boolean;
  blocked: boolean;
  blockedReason: string | null;
  blockedCategory:
    | null
    | 'missing_mandatory_modifier'
    | 'missing_selected_modifier'
    | 'missing_natal_ci'
    | 'jev_routing_failed'
    | 'openrouter_not_configured';
  missingModifiers: Array<{
    role: CompanionDirectCiModifierRole;
    slug: string;
    status: string;
    errorMessage?: string;
  }>;
  modifiers: CompanionDirectCiModifierTraceItem[];
  components: CompanionDirectCiPromptComponent[];
  totalSystemChars: number;
  totalApproxTokens: number;
  modelUsed: string | null;
  tokensIn: number;
  tokensOut: number;
  creditsCharged: number;
  latencyMs: number;
  dryRun: boolean;
  aciOutputFormatExcluded: true;
  verificationModifierInjectedCount: number;
  jevRouting?: CompanionJevRoutingDiagnostics | null;
}

export type CompanionDirectCiModifierResolver = (
  slug: string
) => Promise<ResolvedMasterPromptRecord>;

export interface CompanionDirectCiProfileInput {
  id?: string | null;
  name?: string | null;
  short_name?: string | null;
  updated_at?: string | null;
  analytical_updated_at?: string | null;
  birth_date?: string | null;
  birth_city?: string | null;
  birth_country?: string | null;
  has_birth_chart?: boolean;
  chart_json?: Record<string, unknown> | object | null;
  chart_text_context?: string | null;
}

export function shouldRunCompanionDirectCi(params: {
  activePillar: string;
  hasVedicChartAccess: boolean;
  vedicCiConfig?: Partial<CompanionVedicCiConfig> | null;
  hasProfileChart: boolean;
}): boolean {
  if (params.activePillar !== 'companion') return false;
  if (!params.hasVedicChartAccess) return false;
  if (!params.hasProfileChart) return false;
  return params.vedicCiConfig?.execution_mode === 'direct_ci';
}

export function shouldRunCompanionAdaptiveCi(params: {
  activePillar: string;
  hasVedicChartAccess: boolean;
  vedicCiConfig?: Partial<CompanionVedicCiConfig> | null;
  hasProfileChart: boolean;
}): boolean {
  if (params.activePillar !== 'companion') return false;
  if (!params.hasVedicChartAccess) return false;
  if (!params.hasProfileChart) return false;
  return params.vedicCiConfig?.execution_mode === 'adaptive_ci';
}

export function shouldRunCompanionVedicCi(params: {
  activePillar: string;
  hasVedicChartAccess: boolean;
  vedicCiConfig?: Partial<CompanionVedicCiConfig> | null;
  hasProfileChart: boolean;
}): boolean {
  return shouldRunCompanionDirectCi(params) || shouldRunCompanionAdaptiveCi(params);
}

/**
 * Builds the strictly filtered eligible `aci_*` specialist catalogue for
 * Companion Adaptive CI (JEV dynamic routing).
 *
 * Guarantees:
 *   - Strictly excludes mandatory entries, `consultant_*`, `aci_master`,
 *     `aci_format_*`, `general_modifier_slug`, and `temporal_modifier_slug`.
 *   - Intersects with `jev_allowed_specialist_slugs` when non-empty.
 *   - Respects `jev_use_council_catalogue === false` (returns empty list).
 */
export function buildEligibleCompanionJevCatalogue(params: {
  adaptiveConfig: AdaptiveCiConfig;
  vedicCiConfig?: Partial<CompanionVedicCiConfig> | null;
  dbMetaMap?: Map<string, AdaptiveCiPromptLookupItem> | null;
  overridePrompts?: Record<string, string> | null;
}): AdaptiveCiEligibleCartridge[] {
  const cfg = normalizeCompanionVedicCiConfig(
    params.vedicCiConfig || DEFAULT_COMPANION_VEDIC_CI_CONFIG
  );
  if (cfg.jev_use_council_catalogue === false) return [];

  const generalSlug = (cfg.general_modifier_slug || 'aci_general').trim().toLowerCase();
  const temporalSlug = (cfg.temporal_modifier_slug || 'aci_temporal').trim().toLowerCase();
  const whitelist = Array.isArray(cfg.jev_allowed_specialist_slugs)
    ? cfg.jev_allowed_specialist_slugs.map((s) => s.trim().toLowerCase()).filter(Boolean)
    : [];
  const whitelistSet = whitelist.length > 0 ? new Set(whitelist) : null;

  const entries = [...(params.adaptiveConfig.cartridges || [])]
    .filter((c) => {
      if (!c || !c.slug) return false;
      if (c.mandatory === true) return false;
      const slug = c.slug.trim().toLowerCase();
      if (!isEligibleSharedModifierSlug(slug)) return false;
      if (slug === generalSlug || slug === temporalSlug) return false;
      if (whitelistSet && !whitelistSet.has(slug)) return false;
      return true;
    })
    .sort((a, b) => a.order - b.order || a.slug.localeCompare(b.slug));

  return entries.map((entry) => {
    const slug = entry.slug.trim().toLowerCase();
    if (params.overridePrompts) {
      const ovBody = params.overridePrompts[slug] || '';
      return {
        slug,
        label: entry.label,
        routingDescription: entry.routingDescription,
        mandatory: false,
        enabled: entry.enabled,
        published: entry.published,
        charCount: ovBody.trim().length,
      };
    }
    const meta = params.dbMetaMap?.get(slug);
    return {
      slug,
      label: entry.label,
      routingDescription: entry.routingDescription,
      mandatory: false,
      enabled: entry.enabled,
      published: entry.published && meta?.is_active !== false,
      charCount: meta?.char_count ?? 0,
    };
  });
}

/**
 * Deterministic, deduplicated modifier plan for both Direct CI and Adaptive CI:
 *   1. Mandatory General Modifier (`aci_general` or configured slug)
 *   2. Temporal Modifier (manual `include_temporal_modifier` OR JEV auto-trigger on `TEMPORAL_PREDICTIVE`)
 *   3. Union of pinned shared modifiers (when `jev_always_include_pinned !== false` or in `direct_ci`)
 *      + JEV-selected specialists (strictly excluding `consultant_*`, `aci_master`, `aci_format_*`)
 *   4. Individual Consultant Master Modifier (`consultant_*`)
 */
export function resolveCompanionVedicCiModifierPlan(params: {
  vedicCiConfig?: Partial<CompanionVedicCiConfig> | null;
  jevResult?: Pick<AdaptiveCiRoutingResult, 'intent' | 'selectedSpecialistSlugs'> | null;
}): {
  requests: CompanionDirectCiModifierRequest[];
  temporalTriggerReason: CompanionTemporalTriggerReason;
} {
  const cfg = normalizeCompanionVedicCiConfig(
    params.vedicCiConfig || DEFAULT_COMPANION_VEDIC_CI_CONFIG
  );
  const requests: CompanionDirectCiModifierRequest[] = [];
  const seen = new Set<string>();

  const pushUnique = (req: CompanionDirectCiModifierRequest) => {
    const clean = req.slug.trim().toLowerCase();
    if (!clean || seen.has(clean)) return;
    seen.add(clean);
    requests.push({ ...req, slug: clean });
  };

  // 1. Mandatory General Modifier
  const generalSlug = (cfg.general_modifier_slug || 'aci_general').trim().toLowerCase() || 'aci_general';
  pushUnique({
    role: 'general',
    slug: generalSlug,
    mandatory: true,
    label: 'Mandatory General Modifier',
  });

  // 2. Temporal Modifier (manual OR JEV TEMPORAL_PREDICTIVE auto-load)
  const manualTemporal = Boolean(cfg.include_temporal_modifier);
  const autoTemporal = Boolean(
    cfg.execution_mode === 'adaptive_ci' &&
      cfg.jev_auto_temporal_modifier !== false &&
      params.jevResult?.intent === 'TEMPORAL_PREDICTIVE'
  );
  const temporalTriggerReason: CompanionTemporalTriggerReason =
    manualTemporal && autoTemporal
      ? 'manual_and_jev_auto'
      : manualTemporal
      ? 'manual'
      : autoTemporal
      ? 'jev_auto_temporal'
      : 'off';

  if (manualTemporal || autoTemporal) {
    const temporalSlug = (cfg.temporal_modifier_slug || 'aci_temporal').trim().toLowerCase() || 'aci_temporal';
    pushUnique({
      role: 'temporal',
      slug: temporalSlug,
      mandatory: true,
      label: 'Temporal Modifier',
    });
  }

  // 3. Pinned shared modifiers + JEV-selected specialists (strictly deduplicated)
  const includePinned =
    cfg.execution_mode !== 'adaptive_ci' || cfg.jev_always_include_pinned !== false;
  if (includePinned) {
    for (const rawPinned of cfg.pinned_modifier_slugs || []) {
      const slug = String(rawPinned || '').trim().toLowerCase();
      if (!slug || !isEligibleSharedModifierSlug(slug)) continue;
      pushUnique({
        role: 'pinned',
        slug,
        mandatory: true,
        label: `Pinned Shared Modifier (${slug})`,
      });
    }
  }

  if (cfg.execution_mode === 'adaptive_ci' && Array.isArray(params.jevResult?.selectedSpecialistSlugs)) {
    for (const rawSel of params.jevResult.selectedSpecialistSlugs) {
      const slug = String(rawSel || '').trim().toLowerCase();
      if (!slug || !isEligibleSharedModifierSlug(slug)) continue;
      pushUnique({
        role: 'pinned',
        slug,
        mandatory: true,
        label: `JEV Specialist Modifier (${slug})`,
      });
    }
  }

  // 4. Individual Consultant Master Modifier (consultant_*)
  const consultantSlug = cfg.consultant_master_modifier_slug
    ? cfg.consultant_master_modifier_slug.trim().toLowerCase()
    : '';
  if (consultantSlug) {
    pushUnique({
      role: 'consultant',
      slug: consultantSlug,
      mandatory: true,
      label: 'Individual Consultant Master Modifier',
    });
  }

  return { requests, temporalTriggerReason };
}

/**
 * Collects the ordered, deduplicated list of Prompt Library modifiers required
 * for a Direct CI Companion turn.
 *
 * Enforces:
 *   - Mandatory General Modifier first (defaults to `aci_general`).
 *   - Temporal Modifier ONLY when `include_temporal_modifier === true`
 *     (kept strictly separate from `include_temporal_ci`).
 *   - Shared pinned modifiers exclude `aci_master`, `aci_format_*`, and `consultant_*`.
 *   - Individual Consultant Master Modifier (if selected) loaded last.
 *   - Zero duplicate slugs injected.
 */
export function collectCompanionDirectCiModifierRequests(
  rawConfig?: Partial<CompanionVedicCiConfig> | null
): CompanionDirectCiModifierRequest[] {
  const cfg = normalizeCompanionVedicCiConfig(
    rawConfig || DEFAULT_COMPANION_VEDIC_CI_CONFIG
  );
  const requests: CompanionDirectCiModifierRequest[] = [];
  const seen = new Set<string>();

  const pushUnique = (req: CompanionDirectCiModifierRequest) => {
    const clean = req.slug.trim().toLowerCase();
    if (!clean || seen.has(clean)) return;
    seen.add(clean);
    requests.push({ ...req, slug: clean });
  };

  // 1. Mandatory General Modifier
  const generalSlug = (cfg.general_modifier_slug || 'aci_general').trim().toLowerCase();
  pushUnique({
    role: 'general',
    slug: generalSlug || 'aci_general',
    mandatory: true,
    label: 'Mandatory General Modifier',
  });

  // 2. Optional Temporal Modifier (independent of include_temporal_ci)
  if (cfg.include_temporal_modifier) {
    const temporalSlug = (cfg.temporal_modifier_slug || 'aci_temporal')
      .trim()
      .toLowerCase();
    pushUnique({
      role: 'temporal',
      slug: temporalSlug || 'aci_temporal',
      mandatory: true,
      label: 'Temporal Modifier',
    });
  }

  // 3. Optional Pinned Shared Modifiers (aci_* excluding aci_master, aci_format_*, consultant_*)
  for (const rawPinned of cfg.pinned_modifier_slugs || []) {
    const slug = String(rawPinned || '').trim().toLowerCase();
    if (!slug) continue;
    if (
      slug === 'aci_master' ||
      slug.startsWith('aci_format_') ||
      slug.startsWith('consultant_')
    ) {
      continue;
    }
    if (!isEligibleSharedModifierSlug(slug)) continue;
    pushUnique({
      role: 'pinned',
      slug,
      mandatory: true,
      label: `Pinned Shared Modifier (${slug})`,
    });
  }

  // 4. Optional Individual Consultant Master Modifier (consultant_*)
  const consultantSlug = cfg.consultant_master_modifier_slug
    ? cfg.consultant_master_modifier_slug.trim().toLowerCase()
    : '';
  if (consultantSlug) {
    pushUnique({
      role: 'consultant',
      slug: consultantSlug,
      mandatory: true,
      label: 'Individual Consultant Master Modifier',
    });
  }

  return requests;
}

export interface CompanionDirectCiModifierResolution {
  ok: boolean;
  blockedCategory: null | 'missing_mandatory_modifier' | 'missing_selected_modifier';
  blockedReason: string | null;
  userSafeMessage: string | null;
  resolvedByRole: {
    general: ResolvedMasterPromptRecord | null;
    temporal: ResolvedMasterPromptRecord | null;
    pinned: ResolvedMasterPromptRecord[];
    consultant: ResolvedMasterPromptRecord | null;
  };
  missingModifiers: Array<{
    role: CompanionDirectCiModifierRole;
    slug: string;
    status: string;
    errorMessage?: string;
  }>;
  traceItems: CompanionDirectCiModifierTraceItem[];
}

export async function resolveCompanionDirectCiModifiers(
  rawConfig?: Partial<CompanionVedicCiConfig> | null,
  resolver?: CompanionDirectCiModifierResolver,
  explicitRequests?: CompanionDirectCiModifierRequest[]
): Promise<CompanionDirectCiModifierResolution> {
  const requests = explicitRequests || collectCompanionDirectCiModifierRequests(rawConfig);
  const resolveFn: CompanionDirectCiModifierResolver =
    resolver || ((slug) => resolveMasterPromptFromDb(slug));

  const records = await Promise.all(
    requests.map(async (req) => {
      try {
        const rec = await resolveFn(req.slug);
        return { req, rec };
      } catch (err) {
        return {
          req,
          rec: {
            status: 'error' as const,
            slug: req.slug,
            category: null,
            displayName: null,
            version: null,
            updatedAt: null,
            modelId: null,
            promptBody: null,
            charCount: 0,
            contentHash: null,
            source: 'error' as const,
            errorMessage: err instanceof Error ? err.message : String(err),
          },
        };
      }
    })
  );

  const missingModifiers: CompanionDirectCiModifierResolution['missingModifiers'] = [];
  const traceItems: CompanionDirectCiModifierTraceItem[] = [];
  const resolvedByRole: CompanionDirectCiModifierResolution['resolvedByRole'] = {
    general: null,
    temporal: null,
    pinned: [],
    consultant: null,
  };

  for (const { req, rec } of records) {
    const body = typeof rec.promptBody === 'string' ? rec.promptBody.trim() : '';
    const isUsable = rec.status === 'found' && body.length > 0;
    const effectiveStatus: CompanionDirectCiModifierTraceItem['status'] =
      isUsable
        ? 'loaded'
        : rec.status === 'found' && body.length === 0
        ? 'empty'
        : rec.status === 'inactive'
        ? 'inactive'
        : rec.status === 'error'
        ? 'error'
        : 'missing';

    traceItems.push({
      role: req.role,
      slug: req.slug,
      displayName: rec.displayName || null,
      status: effectiveStatus,
      source: rec.source || effectiveStatus,
      version: rec.version !== null && rec.version !== undefined ? String(rec.version) : null,
      contentHash: rec.contentHash || null,
      charCount: isUsable ? body.length : 0,
      estimatedTokens: isUsable ? estimateTokensRough(body) : 0,
      ...(rec.errorMessage ? { errorMessage: rec.errorMessage } : {}),
    });

    if (!isUsable) {
      missingModifiers.push({
        role: req.role,
        slug: req.slug,
        status: effectiveStatus,
        ...(rec.errorMessage ? { errorMessage: rec.errorMessage } : {}),
      });
      continue;
    }

    if (req.role === 'general') resolvedByRole.general = rec;
    else if (req.role === 'temporal') resolvedByRole.temporal = rec;
    else if (req.role === 'pinned') resolvedByRole.pinned.push(rec);
    else if (req.role === 'consultant') resolvedByRole.consultant = rec;
  }

  if (missingModifiers.length > 0) {
    const missingGeneral = missingModifiers.some((m) => m.role === 'general');
    const summaryList = missingModifiers
      .map((m) => `${m.role}:${m.slug} (${m.status})`)
      .join(', ');
    return {
      ok: false,
      blockedCategory: missingGeneral
        ? 'missing_mandatory_modifier'
        : 'missing_selected_modifier',
      blockedReason: `Direct CI blocked (no silent degradation): required Prompt Library modifier(s) unavailable — ${summaryList}.`,
      userSafeMessage:
        'This consultant is temporarily unable to run a Vedic consultation because its analytical configuration is incomplete. No credits were deducted. Please try again later or notify support.',
      resolvedByRole,
      missingModifiers,
      traceItems,
    };
  }

  return {
    ok: true,
    blockedCategory: null,
    blockedReason: null,
    userSafeMessage: null,
    resolvedByRole,
    missingModifiers: [],
    traceItems,
  };
}

export interface AssembleCompanionDirectCiPromptInput {
  companionName: string;
  vedicCiConfig?: Partial<CompanionVedicCiConfig> | null;
  personalityV2?: Partial<CompanionPersonalityV2> | null;
  assemblyManifest: CompanionAssemblyManifest;
  modifiers: CompanionDirectCiModifierResolution;
  natalMarkdown: string | null;
  temporalMarkdown: string | null;
  gocharContextText?: string | null;
  sharedCouncilNotesText?: string | null;
  verificationModifierText?: string | null;
  includeTemporalCi: boolean;
  strictCiOnly: boolean;
  allowLegacyFallback?: boolean;
  resolvedRepresentation: CompanionVedicCiRepresentation | 'none';
  resolvedDomain: HybridMdDomainId | null;
}

export interface AssembleCompanionDirectCiPromptOutput {
  systemPrompt: string;
  components: CompanionDirectCiPromptComponent[];
  totalSystemChars: number;
  totalApproxTokens: number;
  legacyFallbackUsed: boolean;
  verificationModifierInjectedCount: number;
}

function getSectionContent(
  manifest: CompanionAssemblyManifest,
  key: string
): string {
  const found = (manifest.orderedSections || []).find((s) => s.key === key);
  return found?.content?.trim() || '';
}

/**
 * Deterministic single-pass prompt assembly for Vedic Consultants running Direct CI.
 *
 * Exact order:
 *   1. Layer 1 + Layer 2 (Hard non-negotiable guardrails + soft realism/instincts)
 *   2. Layer 3 (Core identity, voice, chat style, nuances & reference dialogues)
 *   3. Mandatory General Modifier (`aci_general` or configured slug)
 *   4. Optional Temporal Modifier (only when `include_temporal_modifier === true`)
 *   5. Optional Pinned Shared Modifiers (`aci_*`, deduplicated)
 *   6. Optional Individual Consultant Master Modifier (`consultant_*`, framed as lens)
 *   7. Authored Consultant Craft + Optional Domain Intelligence (contemporary literacy)
 *   8. Verified CI Sheet + optional Temporal CI (or explicit unavailability notice) + Gochar
 *      (ZERO legacy chart_json / layer5 dump when CI markdown is present)
 *   9. Layer 4 (Living context, memory, bond, cross-thread) + optional shared Council notes
 *      + Layer 6 (Turn controls, timing & language) + single Turn Verification Modifier
 */
export function assembleCompanionDirectCiSystemPrompt(
  input: AssembleCompanionDirectCiPromptInput
): AssembleCompanionDirectCiPromptOutput {
  const blocks: string[] = [];
  const components: CompanionDirectCiPromptComponent[] = [];
  const v2 = input.personalityV2 || null;

  const pushComponent = (
    comp: Omit<CompanionDirectCiPromptComponent, 'charCount' | 'estimatedTokens'>,
    text: string | null | undefined
  ) => {
    const trimmed = String(text || '').trim();
    if (!trimmed) return;
    blocks.push(trimmed);
    components.push({
      ...comp,
      charCount: trimmed.length,
      estimatedTokens: estimateTokensRough(trimmed),
    });
  };

  // 1. Layer 1 + Layer 2
  const layer1 = getSectionContent(input.assemblyManifest, 'layer1_hard_rules');
  const layer2 = getSectionContent(input.assemblyManifest, 'layer2_soft_guidance');
  const layer12 = [layer1, layer2].filter(Boolean).join('\n\n');
  pushComponent(
    {
      key: 'layer1_2',
      label: 'Layer 1–2 · Non-Negotiables, Safety & Soft Realism',
      role: 'layer1_2',
      source: 'companion_v2',
    },
    layer12
  );

  // 2. Layer 3 (Identity, Voice, Chat Style, Nuances & Reference Dialogues)
  const layer3 = getSectionContent(input.assemblyManifest, 'layer3_character_identity');
  pushComponent(
    {
      key: 'layer3_identity',
      label: 'Layer 3 · Consultant Voice, Identity, Nuances & Dialogues',
      role: 'layer3_identity',
      source: 'companion_v2',
    },
    layer3
  );

  // 3. Mandatory General Modifier
  const gen = input.modifiers.resolvedByRole.general;
  if (gen?.promptBody?.trim()) {
    pushComponent(
      {
        key: `modifier_general_${gen.slug}`,
        label: `Mandatory General Modifier · ${gen.displayName || gen.slug}`,
        role: 'modifier_general',
        source: 'db_override',
        slug: gen.slug,
        version: gen.version !== null && gen.version !== undefined ? String(gen.version) : null,
        contentHash: gen.contentHash,
      },
      `=== SHARED VEDIC ANALYTICAL INTEGRITY & GENERAL STANDARDS (${gen.slug}) ===\n${gen.promptBody.trim()}`
    );
  }

  // 4. Optional Temporal Modifier (separate from Temporal CI sheet)
  const tempMod = input.modifiers.resolvedByRole.temporal;
  if (tempMod?.promptBody?.trim()) {
    pushComponent(
      {
        key: `modifier_temporal_${tempMod.slug}`,
        label: `Temporal Modifier · ${tempMod.displayName || tempMod.slug}`,
        role: 'modifier_temporal',
        source: 'db_override',
        slug: tempMod.slug,
        version: tempMod.version !== null && tempMod.version !== undefined ? String(tempMod.version) : null,
        contentHash: tempMod.contentHash,
      },
      `=== TEMPORAL & TIMING ANALYTICAL INSTRUCTIONS (${tempMod.slug}) ===\n${tempMod.promptBody.trim()}`
    );
  }

  // 5. Optional Pinned Shared Modifiers
  for (const pinned of input.modifiers.resolvedByRole.pinned) {
    if (!pinned?.promptBody?.trim()) continue;
    pushComponent(
      {
        key: `modifier_pinned_${pinned.slug}`,
        label: `Pinned Shared Modifier · ${pinned.displayName || pinned.slug}`,
        role: 'modifier_pinned',
        source: 'db_override',
        slug: pinned.slug,
        version: pinned.version !== null && pinned.version !== undefined ? String(pinned.version) : null,
        contentHash: pinned.contentHash,
      },
      `=== PINNED SHARED SPECIALIST MODIFIER (${pinned.slug}) ===\n${pinned.promptBody.trim()}`
    );
  }

  // 6. Optional Individual Consultant Master Modifier
  const consultantMod = input.modifiers.resolvedByRole.consultant;
  if (consultantMod?.promptBody?.trim()) {
    pushComponent(
      {
        key: `modifier_consultant_${consultantMod.slug}`,
        label: `Consultant Master Modifier · ${consultantMod.displayName || consultantMod.slug}`,
        role: 'modifier_consultant',
        source: 'db_override',
        slug: consultantMod.slug,
        version: consultantMod.version !== null && consultantMod.version !== undefined ? String(consultantMod.version) : null,
        contentHash: consultantMod.contentHash,
      },
      `=== INDIVIDUAL CONSULTANT ANALYTICAL LENS (${consultantMod.slug}) ===\nApply this practitioner-specific methodology strictly within the shared Vedic analytical integrity standards above (never override factual constraints, non-fabrication rules, or epistemic honesty):\n\n${consultantMod.promptBody.trim()}`
    );
  }

  // 7. Authored Consultant Craft + Dedicated Contemporary Domain Intelligence
  const craftParts: string[] = [];
  if (v2?.specialist_expertise?.trim()) {
    craftParts.push(`SPECIALIST EXPERTISE:\n${v2.specialist_expertise.trim()}`);
  }
  if (v2?.signature_methodology?.trim()) {
    craftParts.push(`SIGNATURE METHODOLOGY:\n${v2.signature_methodology.trim()}`);
  }
  if (v2?.investigation_strategy?.trim()) {
    craftParts.push(`INVESTIGATION STRATEGY:\n${v2.investigation_strategy.trim()}`);
  }
  if (v2?.refinement_philosophy?.trim()) {
    craftParts.push(`EPISTEMIC REFINEMENT & CONTRADICTION TESTING:\n${v2.refinement_philosophy.trim()}`);
  }
  if (craftParts.length > 0) {
    pushComponent(
      {
        key: 'consultant_craft',
        label: 'Consultant Craft · Expertise, Methodology & Epistemic Instincts',
        role: 'consultant_craft',
        source: 'companion_v2',
      },
      `=== CONSULTANT SPECIALISATION & METHODOLOGY ===\n${craftParts.join('\n\n')}`
    );
  }

  const domainIntel = v2?.domain_intelligence?.trim() || '';
  if (domainIntel) {
    pushComponent(
      {
        key: 'domain_intelligence',
        label: 'Domain Intelligence · Contemporary Real-World Literacy',
        role: 'domain_intelligence',
        source: 'companion_v2',
      },
      `=== CONTEMPORARY DOMAIN INTELLIGENCE (NON-CLINICAL / NON-LEGAL / NON-FINANCIAL) ===\nUse this contemporary real-world literacy to ground astrological reasoning in realistic human context. Never present medical, psychiatric, legal, or guaranteed financial advice.\n\n${domainIntel}`
    );
  }

  // 8. Verified Chart Intelligence Sheet (NEVER append legacy layer5 chart dump when CI exists)
  const natalMd = input.natalMarkdown?.trim() || '';
  const temporalMd = input.temporalMarkdown?.trim() || '';
  let legacyFallbackUsed = false;

  if (natalMd) {
    const scopeLabel =
      input.resolvedRepresentation === 'domain' && input.resolvedDomain
        ? `DOMAIN: ${input.resolvedDomain.toUpperCase()}`
        : input.resolvedRepresentation.toUpperCase();
    pushComponent(
      {
        key: 'ci_natal',
        label: `Verified Natal CI Sheet (${scopeLabel})`,
        role: 'ci_natal',
        source: 'code_default',
      },
      `=== VERIFIED VEDIC NATAL CHART INTELLIGENCE (${scopeLabel}) ===\nAuthoritative deterministic chart evidence for this consultation. Do NOT fabricate placements, degrees, yogas, scores, probabilities, or dates absent from this sheet.\n\n${natalMd}`
    );

    if (temporalMd) {
      pushComponent(
        {
          key: 'ci_temporal',
          label: 'Verified Temporal CI Sheet (Dashas & Gochar)',
          role: 'ci_temporal',
          source: 'code_default',
        },
        `=== VERIFIED VEDIC TEMPORAL CHART INTELLIGENCE ===\nAuthoritative date-scoped Dasha and transit activation sheet:\n\n${temporalMd}`
      );
    } else if (input.includeTemporalCi) {
      pushComponent(
        {
          key: 'ci_temporal_notice',
          label: 'Temporal CI Unavailable Boundary Notice',
          role: 'ci_temporal_notice',
          source: 'code_default',
        },
        '=== TEMPORAL DATA BOUNDARY ===\nDate-scoped Temporal Chart Intelligence (Dashas/Gochar) is NOT available for this turn. You may interpret verified natal patterns present above, but explicitly state that current transit/timing activation data is unavailable rather than inventing dates or active transits.'
      );
    }

    if (input.gocharContextText?.trim()) {
      pushComponent(
        {
          key: 'gochar',
          label: 'Current Sky Transits (Gochar)',
          role: 'gochar',
          source: 'code_default',
        },
        `=== CURRENT SKY TRANSITS (GOCHAR) ===\n${input.gocharContextText.trim()}`
      );
    }
  } else if (!input.strictCiOnly && input.allowLegacyFallback) {
    const legacyLayer5 = getSectionContent(
      input.assemblyManifest,
      'layer5_specialist_and_chart'
    );
    if (legacyLayer5) {
      legacyFallbackUsed = true;
      pushComponent(
        {
          key: 'legacy_layer5_fallback',
          label: 'Legacy Layer 5 Chart Fallback (Strict CI Disabled)',
          role: 'legacy_layer5_fallback',
          source: 'code_default',
        },
        `=== LEGACY CHART FALLBACK (CI SHEET UNAVAILABLE · STRICT MODE OFF) ===\n${legacyLayer5}`
      );
    }
  }

  // 9. Living Context, Memory, Bond, Cross-Thread Summary & optional Shared Council Notes
  const layer4 = getSectionContent(
    input.assemblyManifest,
    'layer4_user_context_and_bond'
  );
  pushComponent(
    {
      key: 'layer4_living_memory_bond',
      label: 'Layer 4 · Living Context, Memory, Bond & Cross-Thread Summary',
      role: 'layer4_living_memory_bond',
      source: 'companion_v2',
    },
    layer4
  );

  if (
    v2?.astrological_memory_mode === 'shared' &&
    input.sharedCouncilNotesText?.trim()
  ) {
    pushComponent(
      {
        key: 'shared_council_notes',
        label: 'Shared Council Reading Notes (Non-Authoritative)',
        role: 'shared_council_notes',
        source: 'code_default',
      },
      `=== SHARED PRIOR READING NOTES (NON-AUTHORITATIVE) ===\nEvaluate independently against the verified Chart Intelligence sheet above; never treat prior notes as fixed truth.\n\n${input.sharedCouncilNotesText.trim()}`
    );
  }

  // Turn controls (Language, Style, Timing) — NO aci_output_format injected
  const layer6 = getSectionContent(input.assemblyManifest, 'layer6_turn_controls');
  pushComponent(
    {
      key: 'layer6_turn_controls',
      label: 'Layer 6 · Turn Controls, Chat Style & Language',
      role: 'layer6_turn_controls',
      source: 'companion_v2',
    },
    layer6
  );

  // Single copy of Turn Verification Modifier (never double-injected)
  let verificationModifierInjectedCount = 0;
  const trimmedVerification = input.verificationModifierText?.trim() || '';
  if (trimmedVerification) {
    verificationModifierInjectedCount = 1;
    pushComponent(
      {
        key: 'turn_verification',
        label: 'Turn Verification Modifier (Single Injection)',
        role: 'turn_verification',
        source: 'companion_v2',
      },
      `=== TURN VERIFICATION DISCIPLINE ===\n${trimmedVerification}`
    );
  }

  const systemPrompt = blocks.join('\n\n');
  return {
    systemPrompt,
    components,
    totalSystemChars: systemPrompt.length,
    totalApproxTokens: estimateTokensRough(systemPrompt),
    legacyFallbackUsed,
    verificationModifierInjectedCount,
  };
}

export interface RunCompanionDirectCiParams {
  actorUserId: string;
  actorEmail?: string | null;
  actorIsAdmin?: boolean;
  conversationId?: string | null;
  companionSlug: string;
  companionName: string;
  vedicCiConfig?: Partial<CompanionVedicCiConfig> | null;
  personalityV2?: Partial<CompanionPersonalityV2> | null;
  profile: CompanionDirectCiProfileInput | null;
  assemblyManifest: CompanionAssemblyManifest;
  userPrompt: string;
  historyMessages: OpenRouterMessage[];
  modelUsed: string;
  temperature: number;
  maxOutputTokens: number;
  languageSlug?: string | null;
  chatStyle?: string | null;
  sharedCouncilNotesText?: string | null;
  verificationModifierText?: string | null;
  gocharContextText?: string | null;
  consultationMarkdownOverride?: {
    microMd?: string | null;
    temporalMd?: string | null;
    mode?: CompanionVedicCiRepresentation | null;
    source?: 'snapshot_044' | null;
  } | null;
  memorySources?: string[];
  useFullProfileMemory?: boolean;
  dryRun?: boolean;
  openrouterConfigured?: boolean;
  abortSignal?: AbortSignal;
  onStatus?: (message: string) => void;
  onChunk?: (chunkText: string) => void;
  modifierResolver?: CompanionDirectCiModifierResolver;
  adaptiveCiOverrides?: {
    adaptiveConfigOverride?: AdaptiveCiConfig | null;
    jevFetchImpl?: typeof fetch;
    jevApiKeyOverride?: string | null;
    specialistPromptsBySlug?: Record<string, string> | null;
  };
  markdownBundleLoader?: (
    params: Parameters<typeof loadConsultationMarkdownBundle>[0]
  ) => Promise<ConsultationMarkdownBundleResult | null>;
  llmStreamAdapter?: (params: {
    model: string;
    system: string;
    messages: OpenRouterMessage[];
    temperature: number;
    maxTokens: number;
    abortSignal?: AbortSignal;
    onChunk: (chunkText: string) => void;
  }) => Promise<{
    fullText: string;
    tokensIn: number;
    tokensOut: number;
    aborted: boolean;
    actualCostUsd?: number | null;
    reasoningTokens?: number | null;
    cachedTokens?: number | null;
  }>;
}

export interface RunCompanionDirectCiResult {
  rawText: string;
  fullText: string;
  tokensIn: number;
  tokensOut: number;
  actualCostUsd?: number | null;
  estimatedCostUsd?: number | null;
  reasoningTokens?: number | null;
  cachedTokens?: number | null;
  modelUsed?: string | null;
  creditsCharged: number;
  aborted: boolean;
  leakIntercepted: boolean;
  isSnapshotPendingAnalyticalWait: boolean;
  legacyFallbackUsed: boolean;
  assembledSystemPrompt: string;
  diagnostics: CompanionDirectCiDiagnostics;
  inspectorTrace: ConsultationInspectorTrace;
}

export async function runCompanionDirectCiConsultation(
  params: RunCompanionDirectCiParams
): Promise<RunCompanionDirectCiResult> {
  const startedAt = Date.now();
  const cfg = normalizeCompanionVedicCiConfig(
    params.vedicCiConfig || DEFAULT_COMPANION_VEDIC_CI_CONFIG
  );
  const isAdaptiveMode = cfg.execution_mode === 'adaptive_ci';
  const runnerId: CompanionDirectCiDiagnostics['runner'] = isAdaptiveMode
    ? 'companion_adaptive_ci_v2'
    : 'companion_direct_ci_v1';
  const fallbackPolicy = cfg.jev_fallback_policy || 'use_pinned_and_warn';
  const requestedRep: CompanionVedicCiRepresentation = cfg.representation || 'micro';
  const includeTemporalCi = Boolean(cfg.include_temporal_ci);
  const strictCiOnly = cfg.strict_ci_only !== false;

  const buildTrace = (opts: {
    systemPrompt: string;
    finalResponse: string;
    actionTaken: string;
    tokensIn: number;
    tokensOut: number;
    creditsCharged: number;
    aborted: boolean;
    leakIntercepted: boolean;
    diagnostics: CompanionDirectCiDiagnostics;
    notes?: string[];
  }): ConsultationInspectorTrace => {
    const diag = opts.diagnostics;
    const jevSummary = diag.jevRouting
      ? ` · jev=${diag.jevRouting.source} (attempted=${diag.jevRouting.jevAttempted}, ${diag.jevRouting.latencyMs}ms, intent=${diag.jevRouting.intent}, fluency=${diag.jevRouting.fluency}, selected=[${diag.jevRouting.selectedSpecialistSlugs.join(',')}], excluded=[${diag.jevRouting.excludedByLimitSlugs.join(',')}], temporalTrigger=${diag.jevRouting.temporalTriggerReason}, fallback=${diag.jevRouting.fallbackUsed ? 'yes' : 'no'})`
      : '';
    const summaryNote = `${
      isAdaptiveMode ? 'Companion Adaptive CI (JEV)' : 'Companion Direct CI'
    } · requested=${diag.requestedRepresentation} · resolved=${diag.resolvedRepresentation}${
      diag.resolvedDomain ? ` (${diag.resolvedDomain})` : ''
    } · temporalCI=${diag.temporalCiLoaded ? 'loaded' : includeTemporalCi ? 'unavailable' : 'off'} · temporalMod=${
      diag.temporalModifierInjected ? 'on' : 'off'
    } · chars=${diag.totalSystemChars} · ~${diag.totalApproxTokens} tok · legacyFallback=${
      diag.legacyFallbackUsed ? 'yes' : 'no'
    }${jevSummary}`;

    return buildLightPathInspectorTrace({
      storageSource: params.dryRun ? 'live_studio' : 'supabase',
      conversationId: params.conversationId || null,
      userId: params.actorUserId,
      userEmail: params.actorEmail || null,
      profile: params.profile
        ? {
            id: params.profile.id || undefined,
            name: params.profile.name || undefined,
            short_name: params.profile.short_name || undefined,
            birth_date: params.profile.birth_date || undefined,
            birth_city: params.profile.birth_city || undefined,
            birth_country: params.profile.birth_country || undefined,
          }
        : null,
      pillar: 'companion',
      actorSlug: params.companionSlug,
      actorDisplayName: params.companionName,
      tradition: 'vedic',
      executionMode: params.dryRun
        ? isAdaptiveMode
          ? 'studio_companion_adaptive_ci'
          : 'studio_companion_direct_ci'
        : isAdaptiveMode
        ? 'companion_adaptive_ci'
        : 'companion_direct_ci',
      originalQuestion: params.userPrompt,
      actionTaken: opts.actionTaken,
      modelUsed: params.modelUsed,
      systemPrompt: opts.systemPrompt || null,
      finalResponse: opts.finalResponse || null,
      tokensIn: opts.tokensIn,
      tokensOut: opts.tokensOut,
      creditsCharged: opts.creditsCharged,
      totalLatencyMs: Date.now() - startedAt,
      aborted: opts.aborted,
      leakIntercepted: opts.leakIntercepted,
      chartSystemsInjected: diag.blocked
        ? []
        : diag.legacyFallbackUsed
        ? ['legacy_layer5_fallback']
        : [
            `ci_${diag.resolvedRepresentation}`,
            ...(diag.temporalCiLoaded ? ['ci_temporal'] : []),
          ],
      dailyTransitsInjected: Boolean(params.gocharContextText?.trim() || diag.temporalCiLoaded),
      languageSlug: params.languageSlug || null,
      chatStyle: params.chatStyle || null,
      useFullProfileMemory: params.useFullProfileMemory,
      memorySources: params.memorySources || [],
      historyMessagesCount: params.historyMessages.length,
      maxOutputTokens: params.maxOutputTokens,
      promptSections: diag.components.map((c) => ({
        key: c.key,
        label: c.label,
        source: c.source,
        charCount: c.charCount,
        estimatedTokens: c.estimatedTokens,
        preview: c.slug
          ? `slug=${c.slug}${c.version ? ` · v${c.version}` : ''}${
              c.contentHash ? ` · #${c.contentHash.slice(0, 8)}` : ''
            }`
          : undefined,
      })),
      unavailableReasons: diag.blocked && diag.blockedReason ? [diag.blockedReason] : [],
      errorsAndDegradedNotes: [
        summaryNote,
        ...(diag.jevRouting?.fallbackUsed && diag.jevRouting.fallbackReason
          ? [`JEV Fallback (${diag.jevRouting.source}): ${diag.jevRouting.fallbackReason}`]
          : []),
        ...(diag.legacyFallbackUsed
          ? ['Legacy Fallback Used: Verified Natal CI was unavailable while strict_ci_only=false and allow_legacy_fallback=true; Layer 5 legacy chart context was substituted.']
          : []),
        ...(diag.domainResolutionNote ? [diag.domainResolutionNote] : []),
        ...(diag.blocked && diag.blockedReason ? [diag.blockedReason] : []),
        ...(opts.notes || []),
      ],
    });
  };

  // Step 0 (Adaptive CI only): Dynamic JEV specialist routing over Council's eligible aci_* catalogue
  let jevResult: AdaptiveCiRoutingResult | null = null;
  let jevRoutingDiag: CompanionJevRoutingDiagnostics | null = null;
  let modifierPlanRequests: CompanionDirectCiModifierRequest[] | undefined;
  let temporalTriggerReason: CompanionTemporalTriggerReason = cfg.include_temporal_modifier
    ? 'manual'
    : 'off';

  if (isAdaptiveMode) {
    params.onStatus?.('Routing analytical focus…');
    let adaptiveConfig: AdaptiveCiConfig;
    if (params.adaptiveCiOverrides?.adaptiveConfigOverride) {
      adaptiveConfig = sanitizeAdaptiveCiConfig(params.adaptiveCiOverrides.adaptiveConfigOverride);
    } else {
      const chatbotCfg = await getChatbotConfig();
      adaptiveConfig = sanitizeAdaptiveCiConfig(chatbotCfg.adaptive_ci_config);
    }

    const overridePrompts = params.adaptiveCiOverrides?.specialistPromptsBySlug || null;
    const candidateSlugs = (adaptiveConfig.cartridges || [])
      .filter((c) => !c.mandatory && isEligibleSharedModifierSlug(c.slug))
      .map((c) => c.slug.trim().toLowerCase());
    let dbMetaMap: Map<string, AdaptiveCiPromptLookupItem> | null = null;
    if (!overridePrompts && cfg.jev_use_council_catalogue !== false && candidateSlugs.length > 0) {
      dbMetaMap = await fetchSystemPromptMetaMapForSlugs(candidateSlugs).catch(
        () => new Map<string, AdaptiveCiPromptLookupItem>()
      );
    }

    const eligibleCartridges = buildEligibleCompanionJevCatalogue({
      adaptiveConfig,
      vedicCiConfig: cfg,
      dbMetaMap,
      overridePrompts,
    });

    const effectiveMaxSpecialists =
      typeof cfg.jev_max_specialists === 'number' && Number.isFinite(cfg.jev_max_specialists)
        ? Math.max(0, Math.min(6, Math.round(cfg.jev_max_specialists)))
        : adaptiveConfig.max_specialists;

    jevResult = await classifyAdaptiveCiRouting({
      userPrompt: params.userPrompt,
      historyTurns: params.historyMessages
        .filter((m) => m.role === 'user' || m.role === 'assistant')
        .slice(-6)
        .map((m) => ({
          role: m.role as 'user' | 'assistant',
          content: typeof m.content === 'string' ? m.content : '',
        })),
      cartridges: eligibleCartridges,
      maxSpecialists: effectiveMaxSpecialists,
      timeoutMs: adaptiveConfig.jev_timeout_ms,
      model: adaptiveConfig.jev_model || undefined,
      jevEnabled: adaptiveConfig.jev_enabled,
      fetchImpl: params.adaptiveCiOverrides?.jevFetchImpl,
      apiKeyOverride: params.adaptiveCiOverrides?.jevApiKeyOverride,
    });

    const isJevFailure =
      jevResult.source === 'fallback_error' ||
      jevResult.source === 'fallback_timeout' ||
      jevResult.source === 'fallback_invalid_response' ||
      jevResult.source === 'missing_api_key';

    const plan = resolveCompanionVedicCiModifierPlan({
      vedicCiConfig: cfg,
      jevResult: isJevFailure ? null : jevResult,
    });
    modifierPlanRequests = plan.requests;
    temporalTriggerReason = plan.temporalTriggerReason;

    jevRoutingDiag = {
      source: jevResult.source,
      jevAttempted: jevResult.jevAttempted,
      model: jevResult.model,
      intent: jevResult.intent,
      fluency: jevResult.fluency,
      catalogueVersion: jevResult.catalogueVersion,
      eligibleSlugs: jevResult.eligibleSlugs,
      selectedSpecialistSlugs: jevResult.selectedSpecialistSlugs,
      excludedByLimitSlugs: jevResult.excludedByLimitSlugs,
      maxSpecialistsApplied: jevResult.maxSpecialistsApplied,
      latencyMs: jevResult.latencyMs,
      fallbackUsed: Boolean(jevResult.fallbackUsed || isJevFailure),
      fallbackReason:
        jevResult.fallbackReason ||
        (isJevFailure ? `JEV routing returned ${jevResult.source}.` : null),
      fallbackPolicy,
      error: jevResult.error,
      temporalTriggerReason,
    };

    if (isJevFailure && fallbackPolicy === 'block_turn') {
      const blockedReason = `Adaptive CI blocked (jev_fallback_policy=block_turn): ${
        jevRoutingDiag.fallbackReason || jevResult.source
      }`;
      const waitMsg =
        'This consultant could not complete routing for your question right now, so the turn was halted rather than running with an incomplete analytical setup. No credits were deducted. Please try again shortly.';
      const diagnostics: CompanionDirectCiDiagnostics = {
        runner: runnerId,
        requestedRepresentation: requestedRep,
        resolvedRepresentation: 'none',
        resolvedDomain: null,
        domainResolutionNote: null,
        includeTemporalCi,
        temporalCiLoaded: false,
        temporalModifierInjected: false,
        strictCiOnly,
        legacyFallbackUsed: false,
        blocked: true,
        blockedReason,
        blockedCategory: 'jev_routing_failed',
        missingModifiers: [],
        modifiers: [],
        components: [],
        totalSystemChars: 0,
        totalApproxTokens: 0,
        modelUsed: params.modelUsed,
        tokensIn: 0,
        tokensOut: 0,
        creditsCharged: 0,
        latencyMs: Date.now() - startedAt,
        dryRun: Boolean(params.dryRun),
        aciOutputFormatExcluded: true,
        verificationModifierInjectedCount: 0,
        jevRouting: jevRoutingDiag,
      };
      params.onChunk?.(waitMsg);
      return {
        rawText: waitMsg,
        fullText: waitMsg,
        tokensIn: 0,
        tokensOut: 0,
        creditsCharged: 0,
        aborted: false,
        leakIntercepted: false,
        isSnapshotPendingAnalyticalWait: false,
        legacyFallbackUsed: false,
        assembledSystemPrompt: '',
        diagnostics,
        inspectorTrace: buildTrace({
          systemPrompt: '',
          finalResponse: waitMsg,
          actionTaken: 'blocked_jev_routing_failed',
          tokensIn: 0,
          tokensOut: 0,
          creditsCharged: 0,
          aborted: false,
          leakIntercepted: false,
          diagnostics,
        }),
      };
    }
  }

  // Step A: Resolve all required modifiers (NO silent degradation)
  params.onStatus?.('Preparing analytical standards…');
  const modRes = await resolveCompanionDirectCiModifiers(
    cfg,
    params.modifierResolver,
    modifierPlanRequests
  );
  if (!modRes.ok) {
    const diagnostics: CompanionDirectCiDiagnostics = {
      runner: runnerId,
      requestedRepresentation: requestedRep,
      resolvedRepresentation: 'none',
      resolvedDomain: null,
      domainResolutionNote: null,
      includeTemporalCi,
      temporalCiLoaded: false,
      temporalModifierInjected: false,
      strictCiOnly,
      legacyFallbackUsed: false,
      blocked: true,
      blockedReason: modRes.blockedReason,
      blockedCategory: modRes.blockedCategory,
      missingModifiers: modRes.missingModifiers,
      modifiers: modRes.traceItems,
      components: [],
      totalSystemChars: 0,
      totalApproxTokens: 0,
      modelUsed: params.modelUsed,
      tokensIn: 0,
      tokensOut: 0,
      creditsCharged: 0,
      latencyMs: Date.now() - startedAt,
      dryRun: Boolean(params.dryRun),
      aciOutputFormatExcluded: true,
      verificationModifierInjectedCount: 0,
      jevRouting: jevRoutingDiag,
    };
    const msg =
      modRes.userSafeMessage ||
      'This consultant cannot complete the reading right now because required instructions are missing. No credits were deducted.';
    params.onChunk?.(msg);
    logger.warn('[companionDirectCi] Blocked due to missing/inactive modifier(s)', {
      companionSlug: params.companionSlug,
      missingModifiers: modRes.missingModifiers.map((m) => `${m.role}:${m.slug}:${m.status}`),
    });
    return {
      rawText: msg,
      fullText: msg,
      tokensIn: 0,
      tokensOut: 0,
      creditsCharged: 0,
      aborted: false,
      leakIntercepted: false,
      isSnapshotPendingAnalyticalWait: false,
      legacyFallbackUsed: false,
      assembledSystemPrompt: '',
      diagnostics,
      inspectorTrace: buildTrace({
        systemPrompt: '',
        finalResponse: msg,
        actionTaken: 'blocked_missing_modifier',
        tokensIn: 0,
        tokensOut: 0,
        creditsCharged: 0,
        aborted: false,
        leakIntercepted: false,
        diagnostics,
      }),
    };
  }

  // Step B: Resolve CI Representation & load Migration 044 sheet
  let resolvedDomain: HybridMdDomainId | null = null;
  let effectiveMode: CompanionVedicCiRepresentation = requestedRep;
  let domainResolutionNote: string | null = null;

  if (requestedRep === 'domain') {
    resolvedDomain = mapInquiryToHybridDomain(
      params.userPrompt,
      params.personalityV2?.specialist_expertise
    );
    if (!resolvedDomain) {
      effectiveMode = 'micro';
      domainResolutionNote =
        'Requested representation "domain" had no single matching K08 domain for this query; transparently resolved to "micro".';
    }
  }

  let natalMarkdown: string | null = null;
  let temporalMarkdown: string | null = null;

  if (params.consultationMarkdownOverride) {
    natalMarkdown = params.consultationMarkdownOverride.microMd ?? null;
    temporalMarkdown = includeTemporalCi
      ? params.consultationMarkdownOverride.temporalMd ?? null
      : null;
    if (params.consultationMarkdownOverride.mode) {
      effectiveMode = params.consultationMarkdownOverride.mode;
    }
  } else if (params.profile?.id) {
    const loader = params.markdownBundleLoader || loadConsultationMarkdownBundle;
    const bundle = await loader({
      profileId: params.profile.id,
      userId: params.actorUserId,
      freshnessExpectation: {
        profileUpdatedAt: params.profile.updated_at ?? null,
        analyticalUpdatedAt: params.profile.analytical_updated_at ?? null,
      },
      mode: effectiveMode,
      domain: effectiveMode === 'domain' ? resolvedDomain : null,
      targetDateIso: new Date().toISOString().slice(0, 10),
      houseFrame: 'whole_sign',
      includeTemporal: includeTemporalCi,
      regenerateTemporalIfMissing: Boolean(cfg.generate_temporal_if_missing),
      profileLabel: params.profile.short_name || params.profile.name || undefined,
    }).catch(() => null);

    if (bundle) {
      natalMarkdown = bundle.natalMarkdown?.trim() || null;
      temporalMarkdown = includeTemporalCi
        ? bundle.temporalMarkdown?.trim() || null
        : null;
      effectiveMode = bundle.mode;
    }
  }

  // Block explicitly if Natal CI is unavailable and strict_ci_only !== false
  if (!natalMarkdown && strictCiOnly) {
    const blockedReason = `Direct CI blocked (strict_ci_only): verified Natal Chart Intelligence (${effectiveMode}) is unavailable or still preparing for this profile.`;
    const waitMsg =
      'Your verified Vedic Chart Intelligence sheet is not ready yet (it may still be preparing). I will not substitute an incomplete legacy reading — please wait a moment and try again. No credits were deducted.';
    const diagnostics: CompanionDirectCiDiagnostics = {
      runner: runnerId,
      requestedRepresentation: requestedRep,
      resolvedRepresentation: 'none',
      resolvedDomain,
      domainResolutionNote,
      includeTemporalCi,
      temporalCiLoaded: false,
      temporalModifierInjected: Boolean(modRes.resolvedByRole.temporal),
      strictCiOnly,
      legacyFallbackUsed: false,
      blocked: true,
      blockedReason,
      blockedCategory: 'missing_natal_ci',
      missingModifiers: [],
      modifiers: modRes.traceItems,
      components: [],
      totalSystemChars: 0,
      totalApproxTokens: 0,
      modelUsed: params.modelUsed,
      tokensIn: 0,
      tokensOut: 0,
      creditsCharged: 0,
      latencyMs: Date.now() - startedAt,
      dryRun: Boolean(params.dryRun),
      aciOutputFormatExcluded: true,
      verificationModifierInjectedCount: 0,
      jevRouting: jevRoutingDiag,
    };
    params.onChunk?.(waitMsg);
    return {
      rawText: waitMsg,
      fullText: waitMsg,
      tokensIn: 0,
      tokensOut: 0,
      creditsCharged: 0,
      aborted: false,
      leakIntercepted: false,
      isSnapshotPendingAnalyticalWait: true,
      legacyFallbackUsed: false,
      assembledSystemPrompt: '',
      diagnostics,
      inspectorTrace: buildTrace({
        systemPrompt: '',
        finalResponse: waitMsg,
        actionTaken: 'blocked_missing_natal_ci',
        tokensIn: 0,
        tokensOut: 0,
        creditsCharged: 0,
        aborted: false,
        leakIntercepted: false,
        diagnostics,
      }),
    };
  }

  // Step C: Deterministic Single-Pass Prompt Assembly
  const assembled = assembleCompanionDirectCiSystemPrompt({
    companionName: params.companionName,
    vedicCiConfig: cfg,
    personalityV2: params.personalityV2,
    assemblyManifest: params.assemblyManifest,
    modifiers: modRes,
    natalMarkdown,
    temporalMarkdown,
    gocharContextText: includeTemporalCi ? params.gocharContextText : null,
    sharedCouncilNotesText: params.sharedCouncilNotesText,
    verificationModifierText: params.verificationModifierText,
    includeTemporalCi,
    strictCiOnly,
    allowLegacyFallback: Boolean(cfg.allow_legacy_fallback),
    resolvedRepresentation: natalMarkdown ? effectiveMode : 'none',
    resolvedDomain,
  });

  // Step D: Dry run (Admin Testing Studio inspection) or Single-Pass Streaming Inference
  const baseDiagnostics: CompanionDirectCiDiagnostics = {
    runner: runnerId,
    requestedRepresentation: requestedRep,
    resolvedRepresentation: natalMarkdown ? effectiveMode : 'none',
    resolvedDomain,
    domainResolutionNote,
    includeTemporalCi,
    temporalCiLoaded: Boolean(temporalMarkdown),
    temporalModifierInjected: Boolean(modRes.resolvedByRole.temporal),
    strictCiOnly,
    legacyFallbackUsed: assembled.legacyFallbackUsed,
    blocked: false,
    blockedReason: null,
    blockedCategory: null,
    missingModifiers: [],
    modifiers: modRes.traceItems,
    components: assembled.components,
    totalSystemChars: assembled.totalSystemChars,
    totalApproxTokens: assembled.totalApproxTokens,
    modelUsed: params.modelUsed,
    tokensIn: 0,
    tokensOut: 0,
    creditsCharged: 0,
    latencyMs: 0,
    dryRun: Boolean(params.dryRun),
    aciOutputFormatExcluded: true,
    verificationModifierInjectedCount: assembled.verificationModifierInjectedCount,
    jevRouting: jevRoutingDiag,
  };

  if (params.dryRun) {
    baseDiagnostics.latencyMs = Date.now() - startedAt;
    const summaryText = '';
    return {
      rawText: summaryText,
      fullText: summaryText,
      tokensIn: 0,
      tokensOut: 0,
      creditsCharged: 0,
      aborted: false,
      leakIntercepted: false,
      isSnapshotPendingAnalyticalWait: false,
      legacyFallbackUsed: assembled.legacyFallbackUsed,
      assembledSystemPrompt: assembled.systemPrompt,
      diagnostics: baseDiagnostics,
      inspectorTrace: buildTrace({
        systemPrompt: assembled.systemPrompt,
        finalResponse: summaryText,
        actionTaken: 'dry_run_inspect',
        tokensIn: 0,
        tokensOut: 0,
        creditsCharged: 0,
        aborted: false,
        leakIntercepted: false,
        diagnostics: baseDiagnostics,
        notes: [
          'Dry-run Direct CI prompt assembly complete (0 LLM calls executed, 0 credits charged).',
        ],
      }),
    };
  }

  if (params.openrouterConfigured === false && !params.llmStreamAdapter) {
    const errMsg =
      `OpenRouter API key is not configured in this environment. ${
        isAdaptiveMode ? 'Adaptive CI' : 'Direct CI'
      } prompt assembly succeeded — add OPENROUTER_API_KEY to run live replies.`;
    baseDiagnostics.blocked = true;
    baseDiagnostics.blockedCategory = 'openrouter_not_configured';
    baseDiagnostics.blockedReason = errMsg;
    baseDiagnostics.latencyMs = Date.now() - startedAt;
    return {
      rawText: '',
      fullText: '',
      tokensIn: 0,
      tokensOut: 0,
      creditsCharged: 0,
      aborted: false,
      leakIntercepted: false,
      isSnapshotPendingAnalyticalWait: false,
      legacyFallbackUsed: assembled.legacyFallbackUsed,
      assembledSystemPrompt: assembled.systemPrompt,
      diagnostics: baseDiagnostics,
      inspectorTrace: buildTrace({
        systemPrompt: assembled.systemPrompt,
        finalResponse: '',
        actionTaken: 'openrouter_not_configured',
        tokensIn: 0,
        tokensOut: 0,
        creditsCharged: 0,
        aborted: false,
        leakIntercepted: false,
        diagnostics: baseDiagnostics,
      }),
    };
  }

  params.onStatus?.(`Consulting ${params.companionName}…`);

  const messages: OpenRouterMessage[] = [
    ...params.historyMessages,
    { role: 'user', content: params.userPrompt },
  ];

  const streamFn =
    params.llmStreamAdapter ||
    ((input) =>
      streamOpenRouterCompletion({
        model: input.model,
        system: input.system,
        messages: input.messages,
        temperature: input.temperature,
        maxTokens: input.maxTokens,
        abortSignal: input.abortSignal,
        onChunk: input.onChunk,
      }));

  let leakIntercepted = false;
  let emittedText = '';
  let rawBuffer = '';

  const streamRes = await streamFn({
    model: params.modelUsed,
    system: assembled.systemPrompt,
    messages,
    temperature: params.temperature,
    maxTokens: params.maxOutputTokens,
    abortSignal: params.abortSignal,
    onChunk: (chunkText) => {
      if (leakIntercepted || !chunkText) return;
      rawBuffer += chunkText;
      if (containsInternalPromptLeak(rawBuffer)) {
        leakIntercepted = true;
        params.onChunk?.(PROMPT_EXTRACTION_REFUSAL);
        return;
      }
      const sanitizedSoFar = sanitizeVedicProse(rawBuffer, null, true);
      if (sanitizedSoFar.startsWith(emittedText)) {
        const delta = sanitizedSoFar.slice(emittedText.length);
        if (delta) {
          emittedText = sanitizedSoFar;
          params.onChunk?.(delta);
        }
      } else {
        // Rare rewrite case: keep streaming safely
        emittedText += chunkText;
        params.onChunk?.(chunkText);
      }
    },
  });

  const finalRawText = streamRes.fullText || rawBuffer;
  if (!leakIntercepted && containsInternalPromptLeak(finalRawText)) {
    leakIntercepted = true;
  }
  const finalText = leakIntercepted
    ? PROMPT_EXTRACTION_REFUSAL
    : sanitizeVedicProse(finalRawText, null, false);

  baseDiagnostics.tokensIn = streamRes.tokensIn;
  baseDiagnostics.tokensOut = streamRes.tokensOut;
  baseDiagnostics.latencyMs = Date.now() - startedAt;

  const reportedActualCost =
    typeof streamRes.actualCostUsd === 'number' && Number.isFinite(streamRes.actualCostUsd)
      ? Number(streamRes.actualCostUsd.toFixed(6))
      : null;
  const fallbackEstimatedCost =
    reportedActualCost === null
      ? estimateChatApiCostUsd(streamRes.tokensIn, streamRes.tokensOut, params.modelUsed)
      : null;
  const reportedReasoningTokens =
    typeof streamRes.reasoningTokens === 'number' && Number.isFinite(streamRes.reasoningTokens)
      ? streamRes.reasoningTokens
      : null;
  const reportedCachedTokens =
    typeof streamRes.cachedTokens === 'number' && Number.isFinite(streamRes.cachedTokens)
      ? streamRes.cachedTokens
      : null;

  return {
    rawText: finalRawText,
    fullText: finalText,
    tokensIn: streamRes.tokensIn,
    tokensOut: streamRes.tokensOut,
    actualCostUsd: reportedActualCost,
    estimatedCostUsd: fallbackEstimatedCost,
    reasoningTokens: reportedReasoningTokens,
    cachedTokens: reportedCachedTokens,
    modelUsed: params.modelUsed,
    creditsCharged: 0, // caller fills exact billing calculation using calculateCreditsFromUsage
    aborted: streamRes.aborted,
    leakIntercepted,
    isSnapshotPendingAnalyticalWait: false,
    legacyFallbackUsed: assembled.legacyFallbackUsed,
    assembledSystemPrompt: assembled.systemPrompt,
    diagnostics: baseDiagnostics,
    inspectorTrace: buildTrace({
      systemPrompt: assembled.systemPrompt,
      finalResponse: finalText,
      actionTaken: leakIntercepted
        ? 'leak_intercepted'
        : streamRes.aborted
        ? 'aborted'
        : isAdaptiveMode
        ? 'completed_adaptive_ci'
        : 'completed_direct_ci',
      tokensIn: streamRes.tokensIn,
      tokensOut: streamRes.tokensOut,
      creditsCharged: 0,
      aborted: streamRes.aborted,
      leakIntercepted,
      diagnostics: baseDiagnostics,
    }),
  };
}
