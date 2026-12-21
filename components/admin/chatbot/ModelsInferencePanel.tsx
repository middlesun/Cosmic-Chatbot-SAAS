import React, { useMemo } from 'react';
import {
  AlertTriangle,
  ArrowUpRight,
  Cpu,
  Download,
  KeyRound,
  Lock,
  Save,
  Sliders,
  Upload,
} from 'lucide-react';
import CustomSelect from '../../app/CustomSelect';
import { isRetiredOpenRouterModel } from '../../../lib/modelDefaults';
import type { AiSettingsResponse } from '../AdminAiSettings';
import type { ModelChoiceOption } from '../PromptLibraryManager';
import {
  type AdaptiveCiConfigState,
  normalizeAdaptiveConfig,
} from '../AdaptiveCiControlsSection';
import {
  ScopeBadge,
  StudioSectionCard,
  TactileSwitchCard,
} from './ChatbotUiPrimitives';

export interface GlobalAiDraftState {
  consultation_model: string;
  utility_model: string;
  jev_classifier_enabled: boolean;
  jev_model: string;
  token_limits: {
    chat_short: number;
    chat_detailed: number;
    companion_detailed: number;
    report_pass: number;
    utility: number;
    max_history_turns: number;
  };
}

export interface ModelsInferencePanelProps {
  aiSettings: AiSettingsResponse | null;
  draft: GlobalAiDraftState;
  dirty: boolean;
  saving: boolean;
  modelOptions: ModelChoiceOption[];
  adaptiveCiConfig?: Record<string, unknown>;
  onChangeDraft: (next: GlobalAiDraftState) => void;
  onSaveGlobalAi: () => void;
  onChangeAdaptiveCi: (next: AdaptiveCiConfigState) => void;
  onNavigateAdminSection?: (path: string) => void;
  onOpenIoModal?: (scope: 'inference_defaults', focus: 'export' | 'import') => void;
}

const REASONING_EFFORT_OPTIONS = [
  { value: 'none', label: 'Off (default — fast, no reasoning tokens)' },
  { value: 'auto', label: 'Enabled / Auto (model default reasoning)' },
  { value: 'low', label: 'Low (light reasoning effort)' },
  { value: 'medium', label: 'Medium (balanced reasoning effort)' },
  { value: 'high', label: 'High (deep reasoning effort)' },
];

const BASE_JEV_MODELS = [
  { value: 'typesafe/jev-1.14', label: 'typesafe/jev-1.14 (Default)' },
  { value: 'typesafe/jev-1.13', label: 'typesafe/jev-1.13' },
];

const TOKEN_LIMIT_FIELDS: Array<{
  key: keyof GlobalAiDraftState['token_limits'];
  label: string;
  min: number;
  max: number;
  step: number;
  hint: string;
}> = [
  { key: 'chat_short', label: 'Chat Short', min: 100, max: 8000, step: 100, hint: '100–8,000' },
  { key: 'chat_detailed', label: 'Chat Detailed', min: 200, max: 32768, step: 256, hint: '200–32,768' },
  { key: 'companion_detailed', label: 'Companion Detailed', min: 400, max: 16000, step: 200, hint: '400–16,000' },
  { key: 'report_pass', label: 'Report Pass', min: 400, max: 24000, step: 256, hint: '400–24,000' },
  { key: 'utility', label: 'Utility', min: 100, max: 4000, step: 100, hint: '100–4,000' },
  { key: 'max_history_turns', label: 'Max History Turns', min: 2, max: 60, step: 1, hint: '2–60 turns' },
];

const KNOWN_NON_REASONING_RE =
  /(gpt-4o|gpt-4\.1|gpt-4-turbo|gpt-3\.5|claude-3\.5|claude-3-5|claude-3-haiku|gemini-1\.5|llama-3\.1|llama-3\.3|mistral-large|deepseek-chat)/i;
const MANDATORY_REASONING_RE = /(o1-|o3-|o4-|deepseek-r1|deepseek\/r1|qwq)/i;

function getReasoningTransmissionHint(
  modelId: string,
  effort: 'none' | 'auto' | 'low' | 'medium' | 'high'
): string {
  if (effort === 'none') {
    if (MANDATORY_REASONING_RE.test(modelId)) {
      return 'Mandatory-reasoning model caps off → {"effort":"low"}.';
    }
    return 'Reasoning disabled — fast standard completion.';
  }
  if (KNOWN_NON_REASONING_RE.test(modelId)) {
    return 'Model appears non-reasoning — backend omits reasoning param to avoid HTTP 400.';
  }
  return effort === 'auto'
    ? 'Sends {"enabled":true}. Explicitly enabled reasoning is never silently disabled on HTTP 400.'
    : `Sends {"effort":"${effort}"} to the primary model.`;
}

export const ModelsInferencePanel: React.FC<ModelsInferencePanelProps> = ({
  aiSettings,
  draft,
  dirty,
  saving,
  modelOptions,
  adaptiveCiConfig,
  onChangeDraft,
  onSaveGlobalAi,
  onChangeAdaptiveCi,
  onNavigateAdminSection,
  onOpenIoModal,
}) => {
  const cfg = useMemo(() => normalizeAdaptiveConfig(adaptiveCiConfig), [adaptiveCiConfig]);

  const selectableModelOptions = useMemo(() => {
    const base = modelOptions.filter(
      (opt) => opt.value && opt.value !== '__inherit__' && opt.value !== '__global_default__'
    );
    const seen = new Set(base.map((b) => b.value));
    const extras: ModelChoiceOption[] = [];
    for (const id of [draft.consultation_model, draft.utility_model]) {
      if (id && !seen.has(id)) {
        seen.add(id);
        extras.push({
          value: id,
          label: isRetiredOpenRouterModel(id) ? `${id} (Retired)` : id,
        });
      }
    }
    return [...extras, ...base];
  }, [modelOptions, draft.consultation_model, draft.utility_model]);

  const jevModelOptions = useMemo(() => {
    const seen = new Set(BASE_JEV_MODELS.map((m) => m.value));
    if (draft.jev_model && !seen.has(draft.jev_model)) {
      return [{ value: draft.jev_model, label: draft.jev_model }, ...BASE_JEV_MODELS];
    }
    return BASE_JEV_MODELS;
  }, [draft.jev_model]);

  const updateLimit = (
    key: keyof GlobalAiDraftState['token_limits'],
    raw: string,
    min: number,
    max: number
  ) => {
    const parsed = Number(raw);
    const nextVal = Number.isFinite(parsed)
      ? Math.max(min, Math.min(max, Math.round(parsed)))
      : draft.token_limits[key];
    onChangeDraft({
      ...draft,
      token_limits: {
        ...draft.token_limits,
        [key]: nextVal,
      },
    });
  };

  const activeEffort = cfg.reasoning_effort ?? 'none';

  return (
    <div className="space-y-5">
      {/* CARD A: Global Platform AI Defaults (partial PUT /api/admin/settings/ai) */}
      <StudioSectionCard
        title="Global Platform AI Defaults"
        description="Non-secret defaults shared across the platform. Saves independently via partial PUT /api/admin/settings/ai — never touches API keys, custom models, or stage overrides."
        icon={Cpu}
        badge={<ScopeBadge kind="global" label="Global Default" />}
        actions={
          <div className="flex flex-wrap items-center gap-2">
            {onOpenIoModal && (
              <>
                <button
                  type="button"
                  onClick={() => onOpenIoModal('inference_defaults', 'export')}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-[#3D3830]/18 bg-[#FDFBF7] px-3 py-1.5 text-xs font-semibold text-[#5C5449] hover:text-[#3D3830] hover:bg-[#F1ECE3] cursor-pointer"
                >
                  <Download className="h-3.5 w-3.5" />
                  <span>Export</span>
                </button>
                <button
                  type="button"
                  onClick={() => onOpenIoModal('inference_defaults', 'import')}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-[#3D3830]/18 bg-[#FDFBF7] px-3 py-1.5 text-xs font-semibold text-[#5C5449] hover:text-[#3D3830] hover:bg-[#F1ECE3] cursor-pointer"
                >
                  <Upload className="h-3.5 w-3.5" />
                  <span>Import</span>
                </button>
              </>
            )}
            <button
              type="button"
              disabled={!dirty || saving}
              onClick={onSaveGlobalAi}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-1.5 text-xs font-semibold transition-colors cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed ${
                dirty
                  ? 'bg-[#4A453D] text-[#FAF7F2] hover:bg-[#38342E]'
                  : 'border border-[#3D3830]/18 bg-[#FDFBF7] text-[#5C5449]'
              }`}
            >
              <Save className="h-3.5 w-3.5" />
              <span>{saving ? 'Saving…' : dirty ? 'Save Global AI Defaults' : 'Saved'}</span>
            </button>
          </div>
        }
      >
        {/* Model Pickers */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="space-y-1.5">
            <span className="block text-xs font-bold text-[#3D3830]">
              Global Consultation Model
            </span>
            <CustomSelect
              value={draft.consultation_model}
              onChange={(val) => onChangeDraft({ ...draft, consultation_model: val })}
              ariaLabel="Global Consultation Model"
              surface="canvas"
              className="w-full"
              options={selectableModelOptions}
            />
            {draft.consultation_model && isRetiredOpenRouterModel(draft.consultation_model) && (
              <p className="text-[11px] font-medium text-[#7A3E36] flex items-center gap-1">
                <AlertTriangle className="h-3 w-3 shrink-0" />
                <span>This model is retired — choose a current replacement.</span>
              </p>
            )}
          </div>

          <div className="space-y-1.5">
            <span className="block text-xs font-bold text-[#3D3830]">
              Global Utility / Tool Model
            </span>
            <CustomSelect
              value={draft.utility_model}
              onChange={(val) => onChangeDraft({ ...draft, utility_model: val })}
              ariaLabel="Global Utility Model"
              surface="canvas"
              className="w-full"
              options={selectableModelOptions}
            />
            {draft.utility_model && isRetiredOpenRouterModel(draft.utility_model) && (
              <p className="text-[11px] font-medium text-[#7A3E36] flex items-center gap-1">
                <AlertTriangle className="h-3 w-3 shrink-0" />
                <span>This model is retired — choose a current replacement.</span>
              </p>
            )}
          </div>
        </div>

        {/* Platform Jev Classifier */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 items-center pt-1">
          <TactileSwitchCard
            checked={draft.jev_classifier_enabled}
            onChange={(next) =>
              onChangeDraft({ ...draft, jev_classifier_enabled: next })
            }
            label="Stage 1 Platform Jev Classifier"
            description="Platform-wide OpenRouter Alpha Decisions classifier with Utility LLM fallback."
          />

          <div className="space-y-1.5">
            <span className="block text-xs font-bold text-[#3D3830]">Platform Jev Model</span>
            <CustomSelect
              value={draft.jev_model || 'typesafe/jev-1.14'}
              onChange={(val) => onChangeDraft({ ...draft, jev_model: val })}
              ariaLabel="Platform Jev Model"
              surface="canvas"
              className="w-full"
              options={jevModelOptions}
            />
          </div>
        </div>

        {/* Global Token Limits (Symmetric 3-col Grid) */}
        <div className="space-y-2.5 pt-2 border-t border-[#3D3830]/10">
          <p className="text-xs font-bold text-[#3D3830]">Global Token Limits</p>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {TOKEN_LIMIT_FIELDS.map((field) => (
              <label key={field.key} className="block rounded-2xl border border-[#3D3830]/12 bg-[#FAF7F2] p-3 space-y-1.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-bold text-[#3D3830]">{field.label}</span>
                  <span className="font-mono text-[10px] text-[#8B8275]">{field.hint}</span>
                </div>
                <input
                  type="number"
                  min={field.min}
                  max={field.max}
                  step={field.step}
                  value={draft.token_limits[field.key]}
                  onChange={(e) => updateLimit(field.key, e.target.value, field.min, field.max)}
                  className="w-full rounded-xl border border-[#3D3830]/15 bg-[#FDFBF7] px-3 py-1.5 font-mono text-xs tabular-nums text-[#3D3830] focus:border-[#3D3830]/40 focus:outline-none"
                />
              </label>
            ))}
          </div>
        </div>

        {/* Read-only Credentials & Registry Strip */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-2xl border border-[#3D3830]/12 bg-[#F1ECE3]/75 px-4 py-3">
          <div className="flex flex-wrap items-center gap-4 text-[11px] text-[#5C5449]">
            <span className="inline-flex items-center gap-1.5">
              <KeyRound className="h-3.5 w-3.5 text-[#5C5449]" />
              <strong className="text-[#3D3830]">API Key:</strong>
              <span className="font-mono">{aiSettings?.maskedKey || 'None loaded'}</span>
              <span className="text-[#8B8275]">({aiSettings?.keySource || 'none'})</span>
            </span>
            <span>
              <strong className="text-[#3D3830]">Custom Models:</strong>{' '}
              <span className="font-mono font-bold tabular-nums">
                {aiSettings?.custom_models?.length ?? 0}
              </span>
            </span>
          </div>

          {onNavigateAdminSection && (
            <button
              type="button"
              onClick={() => onNavigateAdminSection('/app/admin/ai-settings')}
              className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-[#3D3830]/20 bg-[#FDFBF7] px-3 py-1.5 text-xs font-semibold text-[#3D3830] hover:bg-[#EAE3D7] shrink-0 cursor-pointer"
            >
              <span>Open API Key &amp; Model Registry</span>
              <ArrowUpRight className="h-3.5 w-3.5" />
            </button>
          )}
        </div>
      </StudioSectionCard>

      {/* CARD B: Adaptive CI Inference Overrides (saved in chatbot_config.adaptive_ci_config) */}
      <StudioSectionCard
        title="Adaptive CI Inference Overrides"
        description="Shared reasoning and completion ceilings applied to the primary consultation model under Adaptive CI."
        icon={Sliders}
        badge={<ScopeBadge kind="vedic_mode" label="Vedic Mode — Shared" />}
      >
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 items-start">
          <div className="space-y-1.5">
            <span className="block text-xs font-bold text-[#3D3830]">
              Primary Reasoning Effort
            </span>
            <CustomSelect
              value={activeEffort}
              onChange={(val) =>
                onChangeAdaptiveCi({
                  ...cfg,
                  reasoning_effort:
                    val === 'auto' || val === 'low' || val === 'medium' || val === 'high'
                      ? val
                      : 'none',
                })
              }
              ariaLabel="Adaptive CI primary reasoning effort"
              surface="canvas"
              className="w-full"
              options={REASONING_EFFORT_OPTIONS}
            />
            <p className="text-[11px] text-[#5C5449]">
              {getReasoningTransmissionHint(draft.consultation_model, activeEffort)}
            </p>
          </div>

          <div className="space-y-1.5">
            <label className="block text-xs font-bold text-[#3D3830]">
              Max Output Tokens (Adaptive CI ceiling)
            </label>
            <input
              type="number"
              min={400}
              max={32768}
              step={256}
              value={cfg.max_output_tokens ?? ''}
              placeholder={`Inherit Global Detailed Max (${draft.token_limits.chat_detailed.toLocaleString()})`}
              onChange={(e) => {
                const raw = e.target.value.trim();
                if (!raw) {
                  onChangeAdaptiveCi({ ...cfg, max_output_tokens: null });
                  return;
                }
                const parsed = Number(raw);
                onChangeAdaptiveCi({
                  ...cfg,
                  max_output_tokens: Number.isFinite(parsed)
                    ? Math.max(1, Math.min(32768, Math.round(parsed)))
                    : null,
                });
              }}
              onBlur={() => {
                if (typeof cfg.max_output_tokens === 'number' && cfg.max_output_tokens < 400) {
                  onChangeAdaptiveCi({ ...cfg, max_output_tokens: 400 });
                }
              }}
              className="w-full rounded-xl border border-[#3D3830]/15 bg-[#FAF7F2] px-3 py-2 font-mono text-xs tabular-nums text-[#3D3830] focus:border-[#3D3830]/40 focus:outline-none"
            />
            <p className="text-[11px] text-[#5C5449]">
              Effective ceiling:{' '}
              <span className="font-mono font-bold tabular-nums text-[#3D3830]">
                {(cfg.max_output_tokens ?? draft.token_limits.chat_detailed).toLocaleString()}
              </span>{' '}
              tokens ({cfg.max_output_tokens ? 'Adaptive CI override' : 'inherited from Global Detailed'}).
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 rounded-2xl border border-[#3D3830]/10 bg-[#FAF7F2] px-4 py-3 text-xs">
          <div className="flex items-start gap-2">
            <Lock className="h-3.5 w-3.5 text-[#8B8275] shrink-0 mt-0.5" />
            <div>
              <p className="font-bold text-[#3D3830]">Temperature: 0.45</p>
              <p className="text-[11px] text-[#5C5449]">
                Read-only constant inside <span className="font-mono">adaptiveCiConsultation.ts</span>.
              </p>
            </div>
          </div>
          <div className="flex items-start gap-2">
            <Lock className="h-3.5 w-3.5 text-[#8B8275] shrink-0 mt-0.5" />
            <div>
              <p className="font-bold text-[#3D3830]">Chart Representation: Micro CI + Temporal CI</p>
              <p className="text-[11px] text-[#5C5449]">
                Fixed Migration 044 contract for Adaptive CI (Direct CI uses its own selector).
              </p>
            </div>
          </div>
        </div>
      </StudioSectionCard>
    </div>
  );
};

export default ModelsInferencePanel;
