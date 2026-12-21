import React from 'react';
import {
  AlertTriangle,
  ArrowUpRight,
  BookOpen,
  CheckCircle2,
  Layers,
  Lock,
  Sparkles,
} from 'lucide-react';
import { ScopeBadge } from './chatbot/ChatbotUiPrimitives';
import {
  type ScopeBadgeKind,
  type StudioSection,
  VEDIC_COUNCIL_SLUGS,
  mapLegacyTabToStudioSection,
} from './chatbot/chatbotStudioTypes';

export interface EffectiveAiRuntimeSnapshot {
  consultationModel: string;
  utilityModel: string;
  jevClassifierEnabled: boolean;
  jevModel: string;
  tokenLimits: {
    chat_short?: number;
    chat_detailed?: number;
    report_pass?: number;
    utility?: number;
    max_history_turns?: number;
  };
  stageModelOverrides?: Record<string, string | null | undefined>;
  keySource?: string;
  maskedKey?: string | null;
}

export interface EffectiveConfigNavTarget {
  section: StudioSection;
  guide?: string;
  tab?: string;
}

interface EffectiveGuideConfigCardProps {
  guideSlug: string;
  guideName: string;
  pillar: 'council' | 'companion' | 'clarity';
  vedicExecutionMode: 'legacy_o01_o12' | 'direct_ci' | 'adaptive_ci';
  directCiMasterPromptSlug?: string;
  directCiDefaultRepresentation?: 'micro' | 'domain' | 'full';
  adaptiveCiConfig?: Record<string, unknown>;
  globalDefaultOutput: string;
  guideModelId: string | null;
  guideOutputFormatSlug: string | null;
  guideSystemPromptCustomized: boolean;
  guideSystemPromptChars: number;
  guideSystemPromptVersion: number | null;
  aiRuntime: EffectiveAiRuntimeSnapshot | null;
  onJumpTab?: (tab: 'adaptive_ci' | 'models' | 'prompt_library' | 'global_defaults') => void;
  onNavigateTarget?: (target: EffectiveConfigNavTarget) => void;
  onOpenPromptLibrary?: (slug: string) => void;
}

const VEDIC_COUNCIL_SET = new Set<string>(VEDIC_COUNCIL_SLUGS);

const KNOWN_NON_REASONING_RE =
  /(gpt-4o|gpt-4\.1|gpt-4-turbo|gpt-3\.5|claude-3\.5|claude-3-5|claude-3-haiku|gemini-1\.5|llama-3\.1|llama-3\.3|mistral-large|deepseek-chat)/i;
const MANDATORY_REASONING_RE = /(o1-|o3-|o4-|deepseek-r1|deepseek\/r1|qwq)/i;
const HYBRID_REASONING_RE =
  /(claude-sonnet-4|claude-opus-4|claude-3\.7|claude-3-7|gemini-2\.5|gemini-3|deepseek-v3\.|deepseek-v4|gpt-5|grok-3-mini|grok-4|qwen3)/i;

function evaluateReasoningTransmission(
  modelId: string,
  requested: 'none' | 'auto' | 'low' | 'medium' | 'high'
): {
  statusLabel: string;
  statusTone: 'ok' | 'warn' | 'neutral';
  sentPayload: string;
  note: string;
} {
  const isNonReasoning = KNOWN_NON_REASONING_RE.test(modelId);
  const isMandatory = MANDATORY_REASONING_RE.test(modelId);
  const isHybrid = HYBRID_REASONING_RE.test(modelId);

  if (requested === 'none') {
    if (isMandatory) {
      return {
        statusLabel: 'Capped to low',
        statusTone: 'warn',
        sentPayload: '{"effort":"low"}',
        note: 'Mandatory-reasoning model cannot disable thinking fully; backend caps to low.',
      };
    }
    if (isHybrid) {
      return {
        statusLabel: 'Sent (disable)',
        statusTone: 'neutral',
        sentPayload: '{"effort":"none"}',
        note: 'Hybrid model receives explicit disable flag.',
      };
    }
    return {
      statusLabel: 'Omitted (Off)',
      statusTone: 'neutral',
      sentPayload: 'none',
      note: 'Reasoning disabled — fast standard completion.',
    };
  }

  if (isNonReasoning) {
    return {
      statusLabel: 'Fallback applied',
      statusTone: 'warn',
      sentPayload: 'omitted',
      note: 'Model appears non-reasoning; backend omits reasoning param to prevent HTTP 400.',
    };
  }

  const payload = requested === 'auto' ? '{"enabled":true}' : `{"effort":"${requested}"}`;
  return {
    statusLabel: isHybrid || isMandatory ? 'Supported & sent' : 'Sent (unverified)',
    statusTone: isHybrid || isMandatory ? 'ok' : 'warn',
    sentPayload: payload,
    note:
      isHybrid || isMandatory
        ? 'Primary model supports reasoning parameter. Use Test Model in AI Settings to verify live.'
        : 'Parameter will be sent as configured. Verify live with AI Settings → Test Model.',
  };
}

interface EffectiveRowAction {
  label: string;
  kind: 'section' | 'library';
  target?: EffectiveConfigNavTarget;
  promptSlug?: string;
}

interface EffectiveRow {
  label: string;
  value: string;
  sub?: string;
  badgeKind: ScopeBadgeKind;
  badgeLabel?: string;
  tone?: 'ok' | 'warn' | 'neutral';
  actions: EffectiveRowAction[];
}

const EffectiveGuideConfigCard: React.FC<EffectiveGuideConfigCardProps> = ({
  guideSlug,
  guideName,
  pillar,
  vedicExecutionMode,
  directCiMasterPromptSlug,
  directCiDefaultRepresentation,
  adaptiveCiConfig,
  globalDefaultOutput,
  guideModelId,
  guideOutputFormatSlug,
  guideSystemPromptCustomized,
  guideSystemPromptChars,
  guideSystemPromptVersion,
  aiRuntime,
  onJumpTab,
  onNavigateTarget,
  onOpenPromptLibrary,
}) => {
  // All four Vedic Council guides enter Adaptive CI / Direct CI when active.
  const isVedic = pillar === 'council' && VEDIC_COUNCIL_SET.has(guideSlug);
  const aci = adaptiveCiConfig && typeof adaptiveCiConfig === 'object' ? adaptiveCiConfig : {};

  const goTo = (target: EffectiveConfigNavTarget) => {
    if (onNavigateTarget) {
      onNavigateTarget(target);
      return;
    }
    if (!onJumpTab) return;
    if (target.section === 'core_execution' || target.section === 'specialists' || target.section === 'routing') {
      onJumpTab('adaptive_ci');
    } else if (target.section === 'models') {
      onJumpTab('models');
    } else if (target.section === 'defaults_ordering') {
      onJumpTab('global_defaults');
    } else {
      onJumpTab('prompt_library');
    }
  };

  const canNavigate = Boolean(onNavigateTarget || onJumpTab);

  const globalPrimaryModel = aiRuntime?.consultationModel || 'Not loaded';
  const effectivePrimaryModel = guideModelId?.trim() || globalPrimaryModel;
  const primaryModelIsOverride = Boolean(guideModelId?.trim());

  const utilityModel = aiRuntime?.utilityModel || 'Not loaded';

  const rawEffort = aci.reasoning_effort;
  const requestedEffort: 'none' | 'auto' | 'low' | 'medium' | 'high' =
    rawEffort === 'auto' || rawEffort === 'low' || rawEffort === 'medium' || rawEffort === 'high'
      ? rawEffort
      : 'none';
  const reasoning = evaluateReasoningTransmission(effectivePrimaryModel, requestedEffort);

  const aciMaxTokens =
    typeof aci.max_output_tokens === 'number' && Number.isFinite(aci.max_output_tokens)
      ? aci.max_output_tokens
      : null;
  const globalDetailedMaxTokens = aiRuntime?.tokenLimits?.chat_detailed ?? 16384;
  const effectiveMaxTokens =
    isVedic && vedicExecutionMode === 'adaptive_ci' && aciMaxTokens
      ? aciMaxTokens
      : globalDetailedMaxTokens;
  const maxTokensIsAciOverride =
    isVedic && vedicExecutionMode === 'adaptive_ci' && aciMaxTokens !== null;

  const aciMasterSlug =
    typeof aci.master_prompt_slug === 'string' && aci.master_prompt_slug.trim()
      ? aci.master_prompt_slug.trim()
      : '';
  const directMasterSlug = directCiMasterPromptSlug?.trim() || '';

  const masterSlug =
    isVedic && vedicExecutionMode === 'adaptive_ci'
      ? aciMasterSlug || 'Unassigned'
      : isVedic && vedicExecutionMode === 'direct_ci'
        ? directMasterSlug || 'Unassigned'
        : guideSlug === 'clarity'
          ? 'clarity_helper_system_prompt'
          : guideSlug === 'companion'
            ? 'companion_constitution'
            : `system_prompts[${guideSlug}]`;

  const generalCartridgeSlug =
    typeof aci.general_cartridge_slug === 'string' && aci.general_cartridge_slug.trim()
      ? aci.general_cartridge_slug.trim()
      : '';

  const temporalSlug =
    typeof aci.temporal_modifier_slug === 'string' && aci.temporal_modifier_slug.trim()
      ? aci.temporal_modifier_slug.trim()
      : '';

  const cartridges = Array.isArray(aci.cartridges)
    ? (aci.cartridges as Array<Record<string, unknown>>)
    : [];
  const specialistTotal = cartridges.filter((c) => c.mandatory !== true).length;
  const specialistEnabled = cartridges.filter(
    (c) => c.mandatory !== true && c.enabled !== false && c.published === true
  ).length;
  const maxSpecialists =
    typeof aci.max_specialists === 'number' && Number.isFinite(aci.max_specialists)
      ? aci.max_specialists
      : 2;

  const aciDefaultFormat =
    typeof aci.default_output_format_slug === 'string' && aci.default_output_format_slug.trim()
      ? aci.default_output_format_slug.trim()
      : '';
  const effectiveOutputFormat =
    guideOutputFormatSlug?.trim() ||
    (isVedic && vedicExecutionMode === 'adaptive_ci' && aciDefaultFormat
      ? aciDefaultFormat
      : globalDefaultOutput || 'Unassigned');
  const outputFormatIsOverride = Boolean(guideOutputFormatSlug?.trim());

  const jevEnabled = aci.jev_enabled !== false;
  const jevTimeoutMs =
    typeof aci.jev_timeout_ms === 'number' && Number.isFinite(aci.jev_timeout_ms)
      ? aci.jev_timeout_ms
      : 2500;
  const aciJevModel = typeof aci.jev_model === 'string' ? aci.jev_model.trim() : '';
  const effectiveJevModel = aciJevModel || aiRuntime?.jevModel || 'Default platform Jev model';
  const jevModelIsOverride = Boolean(aciJevModel);

  const executionLabel = isVedic
    ? vedicExecutionMode === 'adaptive_ci'
      ? 'Adaptive CI (single pass + Jev)'
      : vedicExecutionMode === 'direct_ci'
        ? 'Direct CI (baseline control)'
        : 'Legacy O01–O12 Pipeline'
    : pillar === 'companion'
      ? 'Companion Engine'
      : pillar === 'clarity'
        ? 'Clarity Helper Engine'
        : 'Standard Council Pipeline';

  const chartRepLabel = isVedic
    ? vedicExecutionMode === 'adaptive_ci'
      ? 'Micro CI + Temporal CI (fixed)'
      : vedicExecutionMode === 'direct_ci'
        ? `${(directCiDefaultRepresentation || 'micro').toUpperCase()} CI`
        : 'Legacy sliced chart context'
    : pillar === 'council'
      ? 'Tradition-specific dossier'
      : 'Profile context only';

  const libraryAction = (slug: string, label = 'Prompt Library'): EffectiveRowAction[] =>
    onOpenPromptLibrary && slug && slug !== 'Unassigned'
      ? [{ label, kind: 'library', promptSlug: slug }]
      : [];

  const rows: EffectiveRow[] = [
    {
      label: 'Execution Mode',
      value: executionLabel,
      sub: isVedic
        ? `Applies to all 4 Vedic Council guides (${VEDIC_COUNCIL_SLUGS.join(', ')}).`
        : pillar === 'companion'
          ? 'Managed via Companions Authoring Studio & Engine defaults.'
          : pillar === 'clarity'
            ? 'Off-record non-astrological helper pipeline.'
            : 'Isolated from Vedic Adaptive CI and Direct CI.',
      badgeKind: isVedic ? 'vedic_mode' : 'fixed_runtime',
      badgeLabel: isVedic ? 'Vedic Mode (Shared)' : 'Fixed Runtime',
      actions:
        isVedic && canNavigate
          ? [{ label: 'Edit', kind: 'section', target: { section: 'core_execution' } }]
          : [],
    },
    {
      label: 'Primary Model',
      value: effectivePrimaryModel,
      sub: primaryModelIsOverride
        ? `Global default: ${globalPrimaryModel}`
        : 'From AI Settings → Consultation Model',
      badgeKind: primaryModelIsOverride ? 'guide_override' : 'global',
      actions: canNavigate
        ? [
            {
              label: primaryModelIsOverride ? 'Edit Override' : 'Override',
              kind: 'section',
              target: { section: 'guides', guide: guideSlug, tab: 'prompt' },
            },
            { label: 'Global', kind: 'section', target: { section: 'models' } },
          ]
        : [],
    },
    {
      label: 'Utility Model',
      value: utilityModel,
      sub: 'Shared for Discover, Expand, Refine, Suggestions & Memory.',
      badgeKind: 'global',
      actions: canNavigate
        ? [{ label: 'View Global', kind: 'section', target: { section: 'models' } }]
        : [],
    },
    {
      label: 'Reasoning Effort',
      value: isVedic && vedicExecutionMode === 'adaptive_ci'
        ? `${requestedEffort} → ${reasoning.sentPayload}`
        : 'Pipeline default',
      sub:
        isVedic && vedicExecutionMode === 'adaptive_ci'
          ? `${reasoning.statusLabel} — ${reasoning.note}`
          : 'Configured globally for Adaptive CI inside Vedic Mode settings.',
      badgeKind:
        isVedic && vedicExecutionMode === 'adaptive_ci' ? 'vedic_mode' : 'inherited',
      badgeLabel:
        isVedic && vedicExecutionMode === 'adaptive_ci'
          ? reasoning.statusLabel
          : 'Inherited',
      tone:
        isVedic && vedicExecutionMode === 'adaptive_ci' ? reasoning.statusTone : 'neutral',
      actions: canNavigate
        ? [{ label: 'Edit', kind: 'section', target: { section: 'models' } }]
        : [],
    },
    {
      label: 'Max Completion Tokens',
      value: effectiveMaxTokens.toLocaleString(),
      sub: maxTokensIsAciOverride
        ? `Shared Adaptive CI ceiling (Global Detailed Max: ${globalDetailedMaxTokens.toLocaleString()})`
        : 'From AI Settings → Detailed Reply Max Tokens',
      badgeKind: maxTokensIsAciOverride ? 'vedic_mode' : 'global',
      badgeLabel: maxTokensIsAciOverride ? 'Vedic Mode (Shared)' : 'Global Default',
      actions: canNavigate
        ? [{ label: 'Edit', kind: 'section', target: { section: 'models' } }]
        : [],
    },
    {
      label: 'Temperature',
      value: isVedic && vedicExecutionMode === 'adaptive_ci' ? '0.45' : 'Pipeline default',
      sub:
        isVedic && vedicExecutionMode === 'adaptive_ci'
          ? 'Read-only runtime constant inside adaptiveCiConsultation.ts.'
          : 'Read-only runtime constant inside stage pipeline.',
      badgeKind: 'fixed_runtime',
      actions: [],
    },
    {
      label: 'Chart Representation',
      value: chartRepLabel,
      sub:
        isVedic && vedicExecutionMode === 'adaptive_ci'
          ? 'Fixed runtime contract: Micro CI + Temporal CI Markdown.'
          : isVedic && vedicExecutionMode === 'direct_ci'
            ? 'Selectable globally under Core & Execution.'
            : undefined,
      badgeKind:
        isVedic && vedicExecutionMode === 'direct_ci' ? 'vedic_mode' : 'fixed_runtime',
      badgeLabel:
        isVedic && vedicExecutionMode === 'direct_ci'
          ? 'Vedic Mode (Shared)'
          : 'Fixed Runtime',
      actions:
        isVedic && vedicExecutionMode === 'direct_ci' && canNavigate
          ? [{ label: 'Edit', kind: 'section', target: { section: 'core_execution' } }]
          : [],
    },
    {
      label: 'Master System Prompt',
      value: masterSlug,
      sub:
        isVedic && vedicExecutionMode === 'adaptive_ci'
          ? `Shared across all Vedic Council guides. Guide prompt body (${guideSystemPromptChars.toLocaleString()} chars) is NOT loaded in Adaptive CI.`
          : isVedic && vedicExecutionMode === 'direct_ci'
            ? `Shared Direct CI master prompt. Guide prompt body (${guideSystemPromptChars.toLocaleString()} chars) is NOT loaded in Direct CI.`
            : guideSystemPromptVersion
              ? `Guide prompt v${guideSystemPromptVersion} · ${guideSystemPromptChars.toLocaleString()} chars`
              : undefined,
      badgeKind:
        isVedic && (vedicExecutionMode === 'adaptive_ci' || vedicExecutionMode === 'direct_ci')
          ? 'vedic_mode'
          : guideSystemPromptCustomized
            ? 'guide_override'
            : 'inherited',
      badgeLabel:
        isVedic && (vedicExecutionMode === 'adaptive_ci' || vedicExecutionMode === 'direct_ci')
          ? 'Vedic Mode (Shared)'
          : guideSystemPromptCustomized
            ? 'Guide Override'
            : 'Inherited',
      tone:
        isVedic && vedicExecutionMode === 'adaptive_ci' && !aciMasterSlug
          ? 'warn'
          : isVedic && vedicExecutionMode === 'direct_ci' && !directMasterSlug
            ? 'warn'
            : 'neutral',
      actions: [
        ...(canNavigate
          ? [
              {
                label: 'Edit',
                kind: 'section' as const,
                target: { section: 'guides' as StudioSection, guide: guideSlug, tab: 'prompt' },
              },
            ]
          : []),
        ...(isVedic && vedicExecutionMode === 'adaptive_ci'
          ? libraryAction(aciMasterSlug)
          : isVedic && vedicExecutionMode === 'direct_ci'
            ? libraryAction(directMasterSlug)
            : []),
      ],
    },
    {
      label: 'General Modifier',
      value:
        isVedic && vedicExecutionMode === 'adaptive_ci'
          ? generalCartridgeSlug || 'Unassigned'
          : 'Inactive (Adaptive CI only)',
      sub:
        isVedic && vedicExecutionMode === 'adaptive_ci'
          ? 'Shared baseline cartridge loaded for all Vedic Council guides.'
          : 'Only applies when Vedic Mode is Adaptive CI.',
      badgeKind:
        isVedic && vedicExecutionMode === 'adaptive_ci' ? 'vedic_mode' : 'inherited',
      badgeLabel:
        isVedic && vedicExecutionMode === 'adaptive_ci'
          ? 'Vedic Mode (Shared)'
          : 'Inherited',
      tone:
        isVedic && vedicExecutionMode === 'adaptive_ci' && !generalCartridgeSlug
          ? 'warn'
          : 'neutral',
      actions: [
        ...(isVedic && canNavigate
          ? [
              {
                label: 'Edit',
                kind: 'section' as const,
                target: { section: 'core_execution' as StudioSection },
              },
            ]
          : []),
        ...(isVedic && vedicExecutionMode === 'adaptive_ci'
          ? libraryAction(generalCartridgeSlug)
          : []),
      ],
    },
    {
      label: 'Temporal Modifier',
      value:
        isVedic && vedicExecutionMode === 'adaptive_ci'
          ? temporalSlug || 'Disabled'
          : 'Inactive (Adaptive CI only)',
      sub:
        isVedic && vedicExecutionMode === 'adaptive_ci'
          ? 'Shared temporal interpretation layer across all Vedic Council guides.'
          : 'Only applies when Vedic Mode is Adaptive CI.',
      badgeKind:
        isVedic && vedicExecutionMode === 'adaptive_ci' ? 'vedic_mode' : 'inherited',
      badgeLabel:
        isVedic && vedicExecutionMode === 'adaptive_ci'
          ? 'Vedic Mode (Shared)'
          : 'Inherited',
      actions: [
        ...(isVedic && canNavigate
          ? [
              {
                label: 'Edit',
                kind: 'section' as const,
                target: { section: 'core_execution' as StudioSection },
              },
            ]
          : []),
        ...(isVedic && vedicExecutionMode === 'adaptive_ci' ? libraryAction(temporalSlug) : []),
      ],
    },
    {
      label: 'Specialist Configuration',
      value:
        isVedic && vedicExecutionMode === 'adaptive_ci'
          ? `${specialistEnabled}/${specialistTotal} ready+enabled · max ${maxSpecialists}`
          : 'Inactive (Adaptive CI only)',
      sub:
        isVedic && vedicExecutionMode === 'adaptive_ci'
          ? 'Shared specialist cartridge catalogue routed per question by Jev.'
          : 'Only applies when Vedic Mode is Adaptive CI.',
      badgeKind:
        isVedic && vedicExecutionMode === 'adaptive_ci' ? 'vedic_mode' : 'inherited',
      badgeLabel:
        isVedic && vedicExecutionMode === 'adaptive_ci'
          ? 'Vedic Mode (Shared)'
          : 'Inherited',
      tone:
        isVedic && vedicExecutionMode === 'adaptive_ci' && specialistEnabled === 0
          ? 'warn'
          : 'neutral',
      actions:
        isVedic && canNavigate
          ? [{ label: 'Edit', kind: 'section', target: { section: 'specialists' } }]
          : [],
    },
    {
      label: 'Output Format',
      value: effectiveOutputFormat,
      sub: outputFormatIsOverride
        ? 'Guide-level override active (applies in Adaptive CI).'
        : isVedic && vedicExecutionMode === 'adaptive_ci' && aciDefaultFormat
          ? 'Shared Adaptive CI Default Output Format.'
          : 'From Global Default Output Style.',
      badgeKind: outputFormatIsOverride
        ? 'guide_override'
        : isVedic && vedicExecutionMode === 'adaptive_ci' && aciDefaultFormat
          ? 'vedic_mode'
          : 'global',
      actions: [
        ...(canNavigate
          ? [
              {
                label: outputFormatIsOverride ? 'Edit Override' : 'Override',
                kind: 'section' as const,
                target: {
                  section: 'guides' as StudioSection,
                  guide: guideSlug,
                  tab: 'prompt',
                },
              },
            ]
          : []),
        ...libraryAction(effectiveOutputFormat),
      ],
    },
    {
      label: 'Jev Routing Config',
      value:
        isVedic && vedicExecutionMode === 'adaptive_ci'
          ? `${jevEnabled ? 'Enabled' : 'Disabled'} · ${effectiveJevModel}`
          : aiRuntime?.jevClassifierEnabled
            ? `Platform Jev: ${aiRuntime.jevModel || 'configured'}`
            : 'Inactive for this guide',
      sub:
        isVedic && vedicExecutionMode === 'adaptive_ci'
          ? `Timeout ${jevTimeoutMs} ms · max ${maxSpecialists} specialists`
          : 'Only used for Vedic Adaptive CI specialist routing.',
      badgeKind:
        isVedic && vedicExecutionMode === 'adaptive_ci'
          ? jevModelIsOverride
            ? 'vedic_mode'
            : 'global'
          : 'inherited',
      badgeLabel:
        isVedic && vedicExecutionMode === 'adaptive_ci'
          ? jevModelIsOverride
            ? 'Vedic Mode (Shared)'
            : 'Global Default'
          : 'Inherited',
      actions:
        isVedic && canNavigate
          ? [{ label: 'Edit', kind: 'section', target: { section: 'routing' } }]
          : [],
    },
  ];

  const overrideCount = rows.filter((r) => r.badgeKind === 'guide_override').length;
  const sharedVedicCount = rows.filter((r) => r.badgeKind === 'vedic_mode').length;
  const globalInheritedCount = rows.filter(
    (r) => r.badgeKind === 'global' || r.badgeKind === 'inherited'
  ).length;
  const fixedCount = rows.filter((r) => r.badgeKind === 'fixed_runtime').length;

  return (
    <section className="rounded-2xl border border-[#3D3830]/15 bg-[#FDFBF7] overflow-hidden">
      <div className="flex flex-wrap items-start justify-between gap-3 bg-[#E8E0D2] border-b border-[#3D3830]/12 px-5 py-3.5">
        <div className="space-y-1 min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <Layers className="h-4 w-4 text-[#5C5449] shrink-0" />
            <h3 className="text-sm font-bold text-[#3D3830]">
              Effective Consultation Configuration — {guideName}
            </h3>
          </div>
          <p className="text-xs text-[#5C5449]">
            Live resolution from <span className="font-mono">platformSettings.ts</span> layered defaults + per-guide overrides. Every editable tile jumps straight to its source.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-1.5 shrink-0">
          <span className="rounded-md border border-[#2D6A4F]/30 bg-[#2D6A4F]/10 px-2 py-0.5 text-[10px] font-bold text-[#2D6A4F]">
            {overrideCount} Guide Override{overrideCount === 1 ? '' : 's'}
          </span>
          {isVedic && (
            <span className="rounded-md border border-[#B8965A]/45 bg-[#B8965A]/15 px-2 py-0.5 text-[10px] font-bold text-[#3D3830]">
              {sharedVedicCount} Shared Vedic
            </span>
          )}
          <span className="rounded-md border border-[#3D3830]/15 bg-[#F1ECE3] px-2 py-0.5 text-[10px] font-bold text-[#5C5449]">
            {globalInheritedCount} Global / Inherited
          </span>
          <span className="rounded-md border border-[#3D3830]/15 bg-[#FAF7F2] px-2 py-0.5 text-[10px] font-bold text-[#8B8275]">
            {fixedCount} Fixed
          </span>
        </div>
      </div>

      <div className="p-5 space-y-4">
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3">
          {rows.map((row) => (
            <div
              key={row.label}
              className="rounded-2xl border border-[#3D3830]/12 bg-[#FAF7F2] p-3.5 flex flex-col justify-between gap-2.5"
            >
              <div className="space-y-2">
                <div className="flex items-start justify-between gap-2">
                  <span className="text-xs font-bold text-[#3D3830] leading-tight">
                    {row.label}
                  </span>
                  <ScopeBadge kind={row.badgeKind} label={row.badgeLabel} />
                </div>

                <div className="space-y-1">
                  <p className="font-mono text-[11px] font-semibold text-[#3D3830] break-all leading-snug">
                    {row.value}
                  </p>
                  {row.sub && (
                    <p
                      className={`text-[10px] leading-relaxed flex items-start gap-1 ${
                        row.tone === 'warn'
                          ? 'text-[#7A3E36]'
                          : row.tone === 'ok'
                            ? 'text-[#2D6A4F]'
                            : 'text-[#5C5449]'
                      }`}
                    >
                      {row.tone === 'ok' ? (
                        <CheckCircle2 className="h-3 w-3 shrink-0 mt-0.5" />
                      ) : row.tone === 'warn' ? (
                        <AlertTriangle className="h-3 w-3 shrink-0 mt-0.5" />
                      ) : null}
                      <span>{row.sub}</span>
                    </p>
                  )}
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-1.5 pt-2 border-t border-[#3D3830]/8">
                {row.actions.length > 0 ? (
                  row.actions.map((action, idx) => (
                    <button
                      key={`${row.label}-${idx}-${action.label}`}
                      type="button"
                      onClick={() => {
                        if (action.kind === 'library' && action.promptSlug && onOpenPromptLibrary) {
                          onOpenPromptLibrary(action.promptSlug);
                        } else if (action.kind === 'section' && action.target) {
                          goTo(action.target);
                        }
                      }}
                      className="inline-flex items-center gap-1 rounded-lg border border-[#3D3830]/15 bg-[#FDFBF7] px-2.5 py-1 text-[10px] font-semibold text-[#3D3830] hover:bg-[#EAE3D7] transition-colors cursor-pointer"
                    >
                      {action.kind === 'library' ? (
                        <BookOpen className="h-2.5 w-2.5 text-[#5C5449]" />
                      ) : (
                        <ArrowUpRight className="h-2.5 w-2.5 text-[#5C5449]" />
                      )}
                      <span>{action.label}</span>
                    </button>
                  ))
                ) : (
                  <span className="inline-flex items-center gap-1 text-[10px] font-medium text-[#8B8275]">
                    <Lock className="h-2.5 w-2.5" />
                    <span>Read-only runtime constant</span>
                  </span>
                )}
              </div>
            </div>
          ))}
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-[#5C5449] bg-[#F1ECE3]/75 rounded-xl px-3.5 py-2.5 border border-[#3D3830]/8">
          <div className="flex items-center gap-2 min-w-0">
            <Sparkles className="h-3.5 w-3.5 text-[#B8965A] shrink-0" />
            <span>
              <strong>Green</strong> = Guide override. <strong>Brass</strong> = Shared Vedic Mode setting (applies to all 4 Vedic Council guides). <strong>Oat</strong> = Global / inherited. Save edits to update live resolution.
            </span>
          </div>
          {canNavigate && isVedic && (
            <button
              type="button"
              onClick={() => goTo({ section: mapLegacyTabToStudioSection('adaptive_ci') })}
              className="rounded-lg border border-[#3D3830]/15 bg-[#FDFBF7] px-2.5 py-1 text-[10px] font-semibold text-[#3D3830] hover:bg-[#EAE3D7] cursor-pointer shrink-0"
            >
              Open Core &amp; Execution
            </button>
          )}
        </div>
      </div>
    </section>
  );
};

export default EffectiveGuideConfigCard;
