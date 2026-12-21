import React from 'react';
import { Layers, CheckCircle2, AlertTriangle, Sparkles } from 'lucide-react';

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
}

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

  const payload =
    requested === 'auto' ? '{"enabled":true}' : `{"effort":"${requested}"}`;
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

const SourceBadge: React.FC<{ isOverride: boolean; label?: string }> = ({ isOverride, label }) => (
  <span
    className={`inline-flex items-center rounded border px-1.5 py-0.5 text-[10px] font-bold uppercase tracking-wide shrink-0 ${
      isOverride
        ? 'border-[#B8965A]/45 bg-[#B8965A]/15 text-[#3D3830]'
        : 'border-[#3D3830]/12 bg-[#F1ECE3] text-[#5C5449]'
    }`}
  >
    {label || (isOverride ? 'Override' : 'Inherited')}
  </span>
);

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
}) => {
  const isVedic = pillar === 'council' && guideSlug === 'vedic_astrologer';
  const aci = adaptiveCiConfig && typeof adaptiveCiConfig === 'object' ? adaptiveCiConfig : {};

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
    vedicExecutionMode === 'adaptive_ci' && aciMaxTokens ? aciMaxTokens : globalDetailedMaxTokens;
  const maxTokensIsOverride = vedicExecutionMode === 'adaptive_ci' && aciMaxTokens !== null;

  const masterSlug =
    vedicExecutionMode === 'adaptive_ci'
      ? typeof aci.master_prompt_slug === 'string' && aci.master_prompt_slug.trim()
        ? aci.master_prompt_slug.trim()
        : 'Unassigned'
      : vedicExecutionMode === 'direct_ci'
      ? directCiMasterPromptSlug?.trim() || 'Unassigned'
      : `system_prompts[${guideSlug}]`;

  const generalCartridgeSlug =
    typeof aci.general_cartridge_slug === 'string' && aci.general_cartridge_slug.trim()
      ? aci.general_cartridge_slug.trim()
      : 'Unassigned';

  const temporalSlug =
    typeof aci.temporal_modifier_slug === 'string' && aci.temporal_modifier_slug.trim()
      ? aci.temporal_modifier_slug.trim()
      : 'Disabled';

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

  const rows: Array<{
    label: string;
    value: string;
    sub?: string;
    isOverride: boolean;
    badgeLabel?: string;
    tone?: 'ok' | 'warn' | 'neutral';
  }> = [
    {
      label: 'Execution Mode',
      value: executionLabel,
      isOverride: isVedic && vedicExecutionMode !== 'legacy_o01_o12',
      badgeLabel: isVedic ? 'Active Path' : 'Pillar',
    },
    {
      label: 'Primary Model',
      value: effectivePrimaryModel,
      sub: primaryModelIsOverride
        ? `Global default: ${globalPrimaryModel}`
        : 'From AI Settings → Consultation Model',
      isOverride: primaryModelIsOverride,
    },
    {
      label: 'Utility Model',
      value: utilityModel,
      sub: 'Shared for Discover, Expand, Refine, Suggestions & Memory',
      isOverride: false,
    },
    {
      label: 'Reasoning Effort',
      value: `${requestedEffort} → ${reasoning.sentPayload}`,
      sub: `${reasoning.statusLabel} — ${reasoning.note}`,
      isOverride: requestedEffort !== 'none',
      badgeLabel: reasoning.statusLabel,
      tone: reasoning.statusTone,
    },
    {
      label: 'Max Completion Tokens',
      value: effectiveMaxTokens.toLocaleString(),
      sub: maxTokensIsOverride
        ? `Adaptive CI ceiling (Global Detailed Max: ${globalDetailedMaxTokens.toLocaleString()})`
        : 'From AI Settings → Detailed Reply Max Tokens',
      isOverride: maxTokensIsOverride,
    },
    {
      label: 'Temperature',
      value: vedicExecutionMode === 'adaptive_ci' && isVedic ? '0.45' : 'Pipeline default',
      sub:
        vedicExecutionMode === 'adaptive_ci' && isVedic
          ? 'Read-only default inside adaptiveCiConsultation.ts'
          : 'Controlled by stage pipeline',
      isOverride: false,
      badgeLabel: 'Default',
    },
    {
      label: 'Chart Representation',
      value: chartRepLabel,
      isOverride: isVedic && vedicExecutionMode === 'direct_ci',
      badgeLabel: vedicExecutionMode === 'adaptive_ci' && isVedic ? 'Fixed' : 'Active',
    },
    {
      label: 'Master System Prompt',
      value: masterSlug,
      sub: guideSystemPromptVersion
        ? `Guide prompt v${guideSystemPromptVersion} · ${guideSystemPromptChars.toLocaleString()} chars`
        : undefined,
      isOverride: guideSystemPromptCustomized,
      badgeLabel: guideSystemPromptCustomized ? 'Customized' : 'Inherited',
    },
    {
      label: 'General Modifier',
      value: isVedic && vedicExecutionMode === 'adaptive_ci' ? generalCartridgeSlug : 'N/A (not Adaptive CI)',
      isOverride: isVedic && vedicExecutionMode === 'adaptive_ci' && generalCartridgeSlug !== 'Unassigned',
      badgeLabel: isVedic && vedicExecutionMode === 'adaptive_ci' ? 'Configured' : 'Inactive',
    },
    {
      label: 'Specialist Configuration',
      value:
        isVedic && vedicExecutionMode === 'adaptive_ci'
          ? `${specialistEnabled}/${specialistTotal} ready+enabled · max ${maxSpecialists}`
          : 'N/A (Adaptive CI only)',
      isOverride: isVedic && vedicExecutionMode === 'adaptive_ci',
      badgeLabel: isVedic && vedicExecutionMode === 'adaptive_ci' ? 'Adaptive CI' : 'Inactive',
    },
    {
      label: 'Temporal Modifier',
      value: isVedic && vedicExecutionMode === 'adaptive_ci' ? temporalSlug : 'N/A (Adaptive CI only)',
      isOverride:
        isVedic &&
        vedicExecutionMode === 'adaptive_ci' &&
        temporalSlug !== 'Disabled' &&
        temporalSlug !== 'aci_temporal',
    },
    {
      label: 'Output Format',
      value: effectiveOutputFormat,
      sub: outputFormatIsOverride
        ? 'Guide-level override active'
        : isVedic && vedicExecutionMode === 'adaptive_ci' && aciDefaultFormat
        ? 'From Adaptive CI Default Output Format'
        : 'From Global Default Output Style',
      isOverride: outputFormatIsOverride,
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
          : undefined,
      isOverride: jevModelIsOverride,
    },
  ];

  return (
    <section className="rounded-3xl border border-[#B8965A]/35 bg-[#FDFBF7] p-5 sm:p-6 space-y-4">
      <div className="flex flex-wrap items-start justify-between gap-3 border-b border-[#3D3830]/10 pb-3">
        <div className="space-y-1">
          <div className="flex flex-wrap items-center gap-2">
            <Layers className="h-4 w-4 text-[#B8965A]" />
            <h3 className="font-cc-display text-xl font-medium text-[#3D3830]">
              Effective Consultation Configuration — {guideName}
            </h3>
          </div>
          <p className="text-xs text-[#8B8275]">
            Single source of truth derived live from <span className="font-mono">platformSettings.ts</span> layered defaults + per-guide overrides. No separate config store.
          </p>
        </div>

        {onJumpTab && (
          <div className="flex flex-wrap items-center gap-1.5">
            {isVedic && (
              <button
                type="button"
                onClick={() => onJumpTab('adaptive_ci')}
                className="rounded-lg border border-[#3D3830]/15 bg-[#FAF7F2] px-2.5 py-1 text-[11px] font-semibold text-[#3D3830] hover:bg-[#EAE3D7]/60 cursor-pointer"
              >
                Edit Adaptive CI
              </button>
            )}
            <button
              type="button"
              onClick={() => onJumpTab('models')}
              className="rounded-lg border border-[#3D3830]/15 bg-[#FAF7F2] px-2.5 py-1 text-[11px] font-semibold text-[#3D3830] hover:bg-[#EAE3D7]/60 cursor-pointer"
            >
              View Global Models
            </button>
          </div>
        )}
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3">
        {rows.map((row) => (
          <div
            key={row.label}
            className="rounded-2xl border border-[#3D3830]/10 bg-[#FAF7F2] p-3.5 flex flex-col justify-between gap-2"
          >
            <div className="flex items-start justify-between gap-2">
              <span className="text-xs font-bold text-[#3D3830]">{row.label}</span>
              <SourceBadge isOverride={row.isOverride} label={row.badgeLabel} />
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
                      : 'text-[#8B8275]'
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
        ))}
      </div>

      <div className="flex items-center gap-2 text-[11px] text-[#5C5449] bg-[#F1ECE3]/65 rounded-xl px-3.5 py-2">
        <Sparkles className="h-3.5 w-3.5 text-[#B8965A] shrink-0" />
        <span>
          <strong>Amber badge</strong> = guide/mode override active. <strong>Oat badge</strong> = inherited from Global Default. Save changes after editing to update live runtime resolution.
        </span>
      </div>
    </section>
  );
};

export default EffectiveGuideConfigCard;
