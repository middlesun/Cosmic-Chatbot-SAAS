import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  Check,
  Database,
  Layers,
  RefreshCw,
  RotateCcw,
  Save,
  ShieldCheck,
  Sparkles,
  SlidersHorizontal,
} from 'lucide-react';
import CustomSelect from '../../app/CustomSelect';
import {
  DEFAULT_INSTANT_CLARITY_GLOBAL_SETTINGS,
  normalizeInstantClarityVerificationMode,
  type ConsultationSheetMode,
  type InstantClarityGlobalSettings,
  type InstantClarityOverflowStrategy,
  type InstantClarityReasoningEffort,
  type InstantClarityVerificationMode,
} from '../../../lib/instantClaritySchema';
import type { ModelChoiceOption, SystemPromptRecord } from '../PromptLibraryManager';
import type { InstantClaritySettingsPayload, ResolvedPromptRef } from './types';

interface GlobalSettingsTabProps {
  getAccessToken: () => Promise<string | null>;
  prompts: SystemPromptRecord[];
  modelOptions: ModelChoiceOption[];
  initialSettings?: InstantClarityGlobalSettings | null;
  initialResolvedPrompts?: Record<string, ResolvedPromptRef>;
  onSettingsSaved?: (payload: InstantClaritySettingsPayload) => void;
}

const SHEET_MODE_OPTIONS = [
  { value: 'micro', label: 'Micro CI', hint: 'Compact single-question chart brief' },
  { value: 'domain', label: 'Domain CI', hint: 'Domain-scoped natal & timing evidence' },
  { value: 'full', label: 'Full CI', hint: 'Comprehensive chart dossier & divisional depth' },
];

const REASONING_EFFORT_OPTIONS = [
  { value: 'none', label: 'None (default)', hint: 'Standard direct inference without extra reasoning tokens' },
  { value: 'low', label: 'Low', hint: 'Light structured reasoning' },
  { value: 'medium', label: 'Medium', hint: 'Balanced depth and latency' },
  { value: 'high', label: 'High', hint: 'Maximum analytical deliberation' },
  { value: 'auto', label: 'Auto', hint: 'Let provider determine reasoning budget' },
];

const OVERFLOW_STRATEGY_OPTIONS = [
  {
    value: 'multi_pass_section_preserving',
    label: 'Multi-pass section preserving',
    hint: 'Split oversized evidence cleanly at section boundaries while keeping mandate & draft intact',
  },
  {
    value: 'fail_overflow',
    label: 'Fail cleanly on overflow',
    hint: 'Stop with VERIFIER_CONTEXT_OVERFLOW rather than splitting evidence across passes',
  },
];

const VERIFICATION_MODE_OPTIONS = [
  {
    value: 'deterministic_only',
    label: 'Essential Integrity (Default — Fast, Deterministic Only)',
    hint: 'Enforces objective safety & accuracy invariants with at most 1 bounded retry. Bypasses LLM verifier, adjudicator, and AutoCorrect.',
  },
  {
    value: 'full_llm_verify_autocorrect',
    label: 'Experimental Verification & AutoCorrect (Full LLM Pipeline)',
    hint: 'Runs the full multi-stage LLM verification, adjudication, and AutoCorrect pipeline on newly started orders.',
  },
];

const MAX_RETRIES_OPTIONS = [
  { value: '0', label: '0 retries (1 attempt total)' },
  { value: '1', label: '1 retry (2 attempts total)' },
  { value: '2', label: '2 retries (3 attempts total)' },
  { value: '3', label: '3 retries (4 attempts total)' },
  { value: '4', label: '4 retries (5 attempts total)' },
  { value: '5', label: '5 retries (6 attempts total)' },
];

const MAX_AUTOCORRECT_OPTIONS = [
  { value: '1', label: '1 AutoCorrect pass' },
  { value: '2', label: '2 AutoCorrect passes' },
];

function cloneSettings(src?: Partial<InstantClarityGlobalSettings> | null): InstantClarityGlobalSettings {
  return {
    ...DEFAULT_INSTANT_CLARITY_GLOBAL_SETTINGS,
    ...(src || {}),
    verification_mode: normalizeInstantClarityVerificationMode(
      src?.verification_mode,
      'deterministic_only'
    ),
  };
}

function clampNumber(raw: string, min: number, max: number, fallback: number): number {
  const num = Number(raw);
  if (!Number.isFinite(num)) return fallback;
  return Math.min(max, Math.max(min, num));
}

function resolvePromptStatus(
  slug: string | null | undefined,
  resolvedPrompts: Record<string, ResolvedPromptRef>,
  prompts: SystemPromptRecord[]
): ResolvedPromptRef | null {
  const clean = typeof slug === 'string' ? slug.trim() : '';
  if (!clean) return null;
  const fromApi = resolvedPrompts[clean];
  const fromLibrary = prompts.find((p) => p.slug === clean);
  if (fromApi && fromApi.exists) return fromApi;
  if (fromLibrary) {
    return {
      slug: fromLibrary.slug,
      exists: true,
      display_name: fromLibrary.display_name,
      category: fromLibrary.category,
      version: fromLibrary.version ?? null,
      is_active: fromLibrary.is_active ?? true,
      updated_at: fromLibrary.updated_at ?? null,
    };
  }
  return (
    fromApi || {
      slug: clean,
      exists: false,
      display_name: null,
      category: null,
      version: null,
      is_active: null,
      updated_at: null,
    }
  );
}

const FieldHeader: React.FC<{ label: string; description: string; htmlFor?: string }> = ({
  label,
  description,
  htmlFor,
}) => (
  <div className="mb-1.5">
    <label htmlFor={htmlFor} className="block text-xs font-semibold text-[#3D3830]">
      {label}
    </label>
    <p className="text-[11.5px] text-[#8B8275] leading-snug mt-0.5">{description}</p>
  </div>
);

const PromptRefStatusLine: React.FC<{
  slug: string | null | undefined;
  resolvedPrompts: Record<string, ResolvedPromptRef>;
  prompts: SystemPromptRecord[];
  optional?: boolean;
}> = ({ slug, resolvedPrompts, prompts, optional = false }) => {
  const status = resolvePromptStatus(slug, resolvedPrompts, prompts);
  if (!status) {
    return (
      <p className="mt-1 text-[11px] text-[#8B8275]">
        {optional ? 'No prompt selected — built-in default behaviour applies.' : 'Select a Prompt Library entry.'}
      </p>
    );
  }
  if (!status.exists) {
    return (
      <p className="mt-1 inline-flex items-center gap-1.5 text-[11px] font-medium text-[#7A3E36]">
        <AlertTriangle className="h-3.5 w-3.5 shrink-0" />
        <span>
          Missing prompt <span className="font-mono">{status.slug}</span> in Prompt Library
        </span>
      </p>
    );
  }
  return (
    <p className="mt-1 flex flex-wrap items-center gap-x-1.5 gap-y-0.5 text-[11px] text-[#2D6A4F]">
      <Check className="h-3.5 w-3.5 shrink-0" />
      <span className="font-medium">{status.display_name || status.slug}</span>
      <span className="font-mono text-[10.5px] text-[#5C5449]">
        · {status.slug}
        {status.version !== null ? ` · v${status.version}` : ''}
      </span>
      {status.is_active === false && (
        <span className="text-[#7A3E36] font-medium">· Inactive</span>
      )}
    </p>
  );
};

const GlobalSettingsTab: React.FC<GlobalSettingsTabProps> = ({
  getAccessToken,
  prompts,
  modelOptions,
  initialSettings = null,
  initialResolvedPrompts = {},
  onSettingsSaved,
}) => {
  const [savedSnapshot, setSavedSnapshot] = useState<InstantClarityGlobalSettings>(() =>
    cloneSettings(initialSettings)
  );
  const [draft, setDraft] = useState<InstantClarityGlobalSettings>(() =>
    cloneSettings(initialSettings)
  );
  const [resolvedPrompts, setResolvedPrompts] = useState<Record<string, ResolvedPromptRef>>(
    initialResolvedPrompts || {}
  );
  const [loading, setLoading] = useState(!initialSettings);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<string | null>(null);

  const isDirty = useMemo(
    () => JSON.stringify(draft) !== JSON.stringify(savedSnapshot),
    [draft, savedSnapshot]
  );

  const fetchSettings = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const token = await getAccessToken();
      const res = await fetch('/api/admin/instant-clarity/settings', {
        headers: { Authorization: `Bearer ${token}` },
      });
      const data = await res.json().catch(() => ({}));
      if (res.status === 503) {
        setError(
          data.error ||
            'Platform settings table is unavailable on this database. Showing baseline defaults.'
        );
        return;
      }
      if (!res.ok) throw new Error(data.error || 'Failed to load Global Settings');
      const next = cloneSettings(data.settings);
      setSavedSnapshot(next);
      setDraft(next);
      if (data.resolvedPrompts && typeof data.resolvedPrompts === 'object') {
        setResolvedPrompts(data.resolvedPrompts as Record<string, ResolvedPromptRef>);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load Global Settings');
    } finally {
      setLoading(false);
    }
  }, [getAccessToken]);

  useEffect(() => {
    if (initialSettings) {
      const next = cloneSettings(initialSettings);
      setSavedSnapshot(next);
      setDraft(next);
      setResolvedPrompts(initialResolvedPrompts || {});
      setLoading(false);
    } else {
      void fetchSettings();
    }
  }, [initialSettings, initialResolvedPrompts, fetchSettings]);

  const updateField = <K extends keyof InstantClarityGlobalSettings>(
    key: K,
    value: InstantClarityGlobalSettings[K]
  ) => {
    setFeedback(null);
    setDraft((prev) => ({ ...prev, [key]: value }));
  };

  const handleSave = async () => {
    setSaving(true);
    setError(null);
    setFeedback(null);
    try {
      const token = await getAccessToken();
      const res = await fetch('/api/admin/instant-clarity/settings', {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(draft),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(data.error || 'Failed to save Global Settings');
      }
      const nextSettings = cloneSettings(data.settings || draft);
      const nextResolved = (data.resolvedPrompts || resolvedPrompts) as Record<
        string,
        ResolvedPromptRef
      >;
      setSavedSnapshot(nextSettings);
      setDraft(nextSettings);
      setResolvedPrompts(nextResolved);
      onSettingsSaved?.({
        settings: nextSettings,
        resolvedPrompts: nextResolved,
        defaults: data.defaults,
      });
      setFeedback('Global settings saved and active for all inheriting Instant Clarity products.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to save Global Settings');
    } finally {
      setSaving(false);
    }
  };

  const handleResetUnsaved = () => {
    setDraft(cloneSettings(savedSnapshot));
    setError(null);
    setFeedback(null);
  };

  const makePromptOptions = useCallback(
    (currentSlug: string | null | undefined, allowEmpty: boolean, emptyLabel: string) => {
      const base = allowEmpty ? [{ value: '', label: emptyLabel }] : [];
      const sorted = [...prompts].sort((a, b) => a.display_name.localeCompare(b.display_name));
      const list = sorted.map((p) => ({
        value: p.slug,
        label: p.display_name,
        hint: `${p.slug}${p.is_active === false ? ' · inactive' : ''}${
          p.category ? ` · ${p.category}` : ''
        }`,
      }));
      const cleanCurrent = typeof currentSlug === 'string' ? currentSlug.trim() : '';
      if (cleanCurrent && !sorted.some((p) => p.slug === cleanCurrent)) {
        list.unshift({
          value: cleanCurrent,
          label: `${cleanCurrent} (missing from library)`,
          hint: 'Unresolved slug reference',
        });
      }
      return [...base, ...list];
    },
    [prompts]
  );

  const modelSelectOptions = useMemo(
    () => [
      { value: '', label: 'Use platform default model', hint: 'Fallback to AI Settings default' },
      ...modelOptions,
    ],
    [modelOptions]
  );

  const verifyModelOptions = useMemo(
    () => [
      { value: '', label: 'Inherit primary generation model', hint: 'Uses generation model when blank' },
      ...modelOptions,
    ],
    [modelOptions]
  );

  const inputClass =
    'w-full rounded-xl border border-[#3D3830]/14 bg-[#FAF7F2] px-3 py-2 text-xs text-[#3D3830] placeholder:text-[#8B8275]/70 focus:border-[#4A453D] focus:outline-none';
  const monoInputClass =
    'w-full rounded-xl border border-[#3D3830]/14 bg-[#FAF7F2] px-3 py-2 font-mono text-xs tabular-nums text-[#3D3830] placeholder:text-[#8B8275]/70 focus:border-[#4A453D] focus:outline-none';

  return (
    <div className="space-y-5">
      {/* Persistent Top Save Bar */}
      <div className="sticky top-0 z-20 rounded-2xl border border-[#3D3830]/12 bg-[#FDFBF7]/95 backdrop-blur-sm px-4 sm:px-5 py-3.5 flex flex-wrap items-center justify-between gap-3">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <h3 className="font-cc-display text-xl font-medium text-[#3D3830]">
              Global Settings
            </h3>
            {isDirty ? (
              <span className="text-[11px] font-medium text-[#9A7C44]">
                Unsaved changes
              </span>
            ) : (
              <span className="text-[11px] text-[#8B8275]">All changes saved</span>
            )}
          </div>
          <p className="text-[11.5px] text-[#8B8275]">
            Dynamic defaults inherited by Vedic Instant Clarity consultations. Products may override individual fields or reset back here.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            disabled={loading || saving}
            onClick={() => void fetchSettings()}
            className="inline-flex items-center gap-1.5 rounded-full border border-[#3D3830]/15 bg-[#FAF7F2] px-3.5 py-2 text-xs font-medium text-[#3D3830] hover:bg-[#EAE3D7] disabled:opacity-50 cursor-pointer"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
            Reload
          </button>
          {isDirty && (
            <button
              type="button"
              disabled={saving}
              onClick={handleResetUnsaved}
              className="inline-flex items-center gap-1.5 rounded-full border border-[#3D3830]/15 bg-[#FAF7F2] px-3.5 py-2 text-xs font-medium text-[#5C5449] hover:bg-[#EAE3D7] disabled:opacity-50 cursor-pointer"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              Reset unsaved
            </button>
          )}
          <button
            type="button"
            disabled={saving || loading || !isDirty}
            onClick={() => void handleSave()}
            className="inline-flex items-center gap-1.5 rounded-full bg-[#4A453D] px-5 py-2 text-xs font-medium text-[#FAF7F2] hover:bg-[#38342E] disabled:opacity-45 cursor-pointer"
          >
            <Save className="h-3.5 w-3.5" />
            {saving ? 'Saving…' : 'Save settings'}
          </button>
        </div>
      </div>

      {error && (
        <div className="rounded-2xl border border-[#7A3E36]/25 bg-[#7A3E36]/8 px-4 py-3 text-xs text-[#7A3E36]">
          {error}
        </div>
      )}

      {feedback && (
        <div className="rounded-2xl border border-[#2D6A4F]/25 bg-[#2D6A4F]/8 px-4 py-3 text-xs text-[#2D6A4F] flex items-center gap-2">
          <Check className="h-4 w-4 shrink-0" />
          <span>{feedback}</span>
        </div>
      )}

      {loading ? (
        <div className="rounded-3xl border border-[#3D3830]/12 bg-[#FDFBF7] px-6 py-14 text-center text-xs text-[#8B8275]">
          Loading Global Settings…
        </div>
      ) : (
        <div className="space-y-5">
          {/* 1. Inherited Prompt Library References */}
          <section className="rounded-3xl border border-[#3D3830]/12 bg-[#FDFBF7] p-5 sm:p-6 space-y-5">
            <div className="flex items-start gap-2.5 border-b border-[#3D3830]/10 pb-3.5">
              <Layers className="h-4 w-4 text-[#9A7C44] shrink-0 mt-0.5" />
              <div>
                <h4 className="text-sm font-semibold text-[#3D3830]">
                  Inherited Prompt Library References
                </h4>
                <p className="text-[11.5px] text-[#8B8275] mt-0.5">
                  Canonical Prompt Library slugs resolved live at runtime. Prompt bodies stay single-sourced in Prompt Library.
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
              <div>
                <FieldHeader
                  label="Master System Prompt"
                  description="Core Jyotish intelligence system prompt inherited across all Vedic consultations."
                />
                <CustomSelect
                  value={draft.master_prompt_slug}
                  onChange={(val) => updateField('master_prompt_slug', val)}
                  options={makePromptOptions(draft.master_prompt_slug, false, '')}
                />
                <PromptRefStatusLine
                  slug={draft.master_prompt_slug}
                  resolvedPrompts={resolvedPrompts}
                  prompts={prompts}
                />
              </div>

              <div>
                <FieldHeader
                  label="General Master Modifier"
                  description="Baseline epistemic honesty, voice, and non-fatalism modifier applied to every run."
                />
                <CustomSelect
                  value={draft.general_modifier_slug}
                  onChange={(val) => updateField('general_modifier_slug', val)}
                  options={makePromptOptions(draft.general_modifier_slug, false, '')}
                />
                <PromptRefStatusLine
                  slug={draft.general_modifier_slug}
                  resolvedPrompts={resolvedPrompts}
                  prompts={prompts}
                />
              </div>

              <div>
                <FieldHeader
                  label="Comprehensive Consultation Modifier"
                  description="Long-form editorial depth & synthesis standard inherited by Instant Clarity products."
                />
                <CustomSelect
                  value={draft.comprehensive_modifier_slug}
                  onChange={(val) => updateField('comprehensive_modifier_slug', val)}
                  options={makePromptOptions(draft.comprehensive_modifier_slug, false, '')}
                />
                <PromptRefStatusLine
                  slug={draft.comprehensive_modifier_slug}
                  resolvedPrompts={resolvedPrompts}
                  prompts={prompts}
                />
              </div>

              <div>
                <FieldHeader
                  label="Temporal Master Modifier"
                  description="Automatically attached whenever Include Temporal Intelligence is enabled on a product."
                />
                <CustomSelect
                  value={draft.temporal_modifier_slug}
                  onChange={(val) => updateField('temporal_modifier_slug', val)}
                  options={makePromptOptions(draft.temporal_modifier_slug, false, '')}
                />
                <PromptRefStatusLine
                  slug={draft.temporal_modifier_slug}
                  resolvedPrompts={resolvedPrompts}
                  prompts={prompts}
                />
              </div>

              <div className="lg:col-span-2">
                <FieldHeader
                  label="Default Output Format Prompt"
                  description="Optional Prompt Library formatting guide used when a product does not specify its own output format."
                />
                <CustomSelect
                  value={draft.default_output_format_slug || ''}
                  onChange={(val) => updateField('default_output_format_slug', val || null)}
                  options={makePromptOptions(
                    draft.default_output_format_slug,
                    true,
                    'None (use default consultation structure)'
                  )}
                />
                <PromptRefStatusLine
                  slug={draft.default_output_format_slug}
                  resolvedPrompts={resolvedPrompts}
                  prompts={prompts}
                  optional
                />
              </div>
            </div>
          </section>

          {/* 2. Default Chart & Temporal Intelligence */}
          <section className="rounded-3xl border border-[#3D3830]/12 bg-[#FDFBF7] p-5 sm:p-6 space-y-5">
            <div className="flex items-start gap-2.5 border-b border-[#3D3830]/10 pb-3.5">
              <Sparkles className="h-4 w-4 text-[#9A7C44] shrink-0 mt-0.5" />
              <div>
                <h4 className="text-sm font-semibold text-[#3D3830]">
                  Default Chart &amp; Temporal Intelligence
                </h4>
                <p className="text-[11.5px] text-[#8B8275] mt-0.5">
                  Baseline Chart Intelligence sheet depth and temporal timing activation for newly created products.
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-5 items-start">
              <div>
                <FieldHeader
                  label="Default CI Sheet Mode"
                  description="Controls how much computed natal & divisional evidence is assembled by default."
                />
                <CustomSelect
                  value={draft.default_ci_sheet_mode}
                  onChange={(val) =>
                    updateField('default_ci_sheet_mode', val as ConsultationSheetMode)
                  }
                  options={SHEET_MODE_OPTIONS}
                />
              </div>

              <div>
                <FieldHeader
                  label="Include Temporal Intelligence"
                  description="When enabled, Dasha/Gochar timing layers (T01–T08) and the Temporal Master Modifier are attached by default."
                />
                <label className="mt-1 flex items-center gap-3 rounded-xl border border-[#3D3830]/12 bg-[#FAF7F2] px-3.5 py-2.5 text-xs font-medium text-[#3D3830] cursor-pointer">
                  <input
                    type="checkbox"
                    checked={draft.default_include_temporal}
                    onChange={(e) => updateField('default_include_temporal', e.target.checked)}
                    className="accent-[#4A453D]"
                  />
                  <span>Include Temporal Intelligence by default</span>
                </label>
              </div>
            </div>
          </section>

          {/* 3. Primary Generation Defaults */}
          <section className="rounded-3xl border border-[#3D3830]/12 bg-[#FDFBF7] p-5 sm:p-6 space-y-5">
            <div className="flex items-start gap-2.5 border-b border-[#3D3830]/10 pb-3.5">
              <SlidersHorizontal className="h-4 w-4 text-[#9A7C44] shrink-0 mt-0.5" />
              <div>
                <h4 className="text-sm font-semibold text-[#3D3830]">
                  Primary Generation Defaults
                </h4>
                <p className="text-[11.5px] text-[#8B8275] mt-0.5">
                  Model inference settings are kept separate from editorial target report length so token ceilings never act as writing targets.
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
              <div className="lg:col-span-2">
                <FieldHeader
                  label="Default Generation Model"
                  description="OpenRouter model used for primary synthesis when a product does not set an override."
                />
                <CustomSelect
                  value={draft.default_generation_model || ''}
                  onChange={(val) => updateField('default_generation_model', val || null)}
                  options={modelSelectOptions}
                />
              </div>

              <div>
                <FieldHeader
                  label="Reasoning Effort"
                  description="Optional reasoning budget sent to supporting models."
                />
                <CustomSelect
                  value={draft.default_reasoning_effort}
                  onChange={(val) =>
                    updateField('default_reasoning_effort', val as InstantClarityReasoningEffort)
                  }
                  options={REASONING_EFFORT_OPTIONS}
                />
              </div>

              <div>
                <FieldHeader
                  label="Temperature"
                  description="Sampling warmth between 0.0 (strict) and 2.0 (creative). Recommended 0.3–0.5."
                  htmlFor="ic-global-temp"
                />
                <input
                  id="ic-global-temp"
                  type="number"
                  min={0}
                  max={2}
                  step={0.05}
                  value={draft.default_temperature}
                  onChange={(e) =>
                    updateField(
                      'default_temperature',
                      clampNumber(e.target.value, 0, 2, DEFAULT_INSTANT_CLARITY_GLOBAL_SETTINGS.default_temperature)
                    )
                  }
                  className={monoInputClass}
                />
              </div>

              <div>
                <FieldHeader
                  label="Primary Synthesis Max Output Tokens"
                  description="Starting output capacity for standard synthesis passes (512–64,000; default 16,384; scales adaptively to 32,768)."
                  htmlFor="ic-global-max-tokens"
                />
                <input
                  id="ic-global-max-tokens"
                  type="number"
                  min={512}
                  max={64000}
                  step={100}
                  value={draft.default_max_output_tokens}
                  onChange={(e) =>
                    updateField(
                      'default_max_output_tokens',
                      Math.round(
                        clampNumber(
                          e.target.value,
                          512,
                          64000,
                          DEFAULT_INSTANT_CLARITY_GLOBAL_SETTINGS.default_max_output_tokens
                        )
                      )
                    )
                  }
                  className={monoInputClass}
                />
              </div>

              <div>
                <FieldHeader
                  label="Comprehensive Synthesis Max Tokens"
                  description="Starting capacity for comprehensive, multi-pass & synastry consultations (512–64,000; default 24,576)."
                  htmlFor="ic-global-comp-max-tokens"
                />
                <input
                  id="ic-global-comp-max-tokens"
                  type="number"
                  min={512}
                  max={64000}
                  step={100}
                  value={
                    draft.comprehensive_max_output_tokens ??
                    DEFAULT_INSTANT_CLARITY_GLOBAL_SETTINGS.comprehensive_max_output_tokens ??
                    24576
                  }
                  onChange={(e) =>
                    updateField(
                      'comprehensive_max_output_tokens',
                      Math.round(
                        clampNumber(
                          e.target.value,
                          512,
                          64000,
                          DEFAULT_INSTANT_CLARITY_GLOBAL_SETTINGS.comprehensive_max_output_tokens ??
                            24576
                        )
                      )
                    )
                  }
                  className={monoInputClass}
                />
              </div>

              <div>
                <FieldHeader
                  label="Editorial Synthesis Max Tokens"
                  description="Starting capacity for final multi-pass editorial synthesis passes (512–64,000; default 16,384)."
                  htmlFor="ic-global-editorial-max-tokens"
                />
                <input
                  id="ic-global-editorial-max-tokens"
                  type="number"
                  min={512}
                  max={64000}
                  step={100}
                  value={
                    draft.editorial_synthesis_max_output_tokens ??
                    DEFAULT_INSTANT_CLARITY_GLOBAL_SETTINGS.editorial_synthesis_max_output_tokens ??
                    16384
                  }
                  onChange={(e) =>
                    updateField(
                      'editorial_synthesis_max_output_tokens',
                      Math.round(
                        clampNumber(
                          e.target.value,
                          512,
                          64000,
                          DEFAULT_INSTANT_CLARITY_GLOBAL_SETTINGS.editorial_synthesis_max_output_tokens ??
                            16384
                        )
                      )
                    )
                  }
                  className={monoInputClass}
                />
              </div>

              <div>
                <FieldHeader
                  label="Target Report Length (Words)"
                  description="Editorial writing length guidance passed separately from max output tokens (200–12,000)."
                  htmlFor="ic-global-target-words"
                />
                <input
                  id="ic-global-target-words"
                  type="number"
                  min={200}
                  max={12000}
                  step={100}
                  value={draft.default_target_report_length_words}
                  onChange={(e) =>
                    updateField(
                      'default_target_report_length_words',
                      Math.round(
                        clampNumber(
                          e.target.value,
                          200,
                          12000,
                          DEFAULT_INSTANT_CLARITY_GLOBAL_SETTINGS.default_target_report_length_words
                        )
                      )
                    )
                  }
                  className={monoInputClass}
                />
              </div>
            </div>
          </section>

          {/* 4. Verification & AutoCorrect Defaults */}
          <section className="rounded-3xl border border-[#3D3830]/12 bg-[#FDFBF7] p-5 sm:p-6 space-y-6">
            <div className="flex items-start gap-2.5 border-b border-[#3D3830]/10 pb-3.5">
              <ShieldCheck className="h-4 w-4 text-[#2D6A4F] shrink-0 mt-0.5" />
              <div>
                <h4 className="text-sm font-semibold text-[#3D3830]">
                  Verification &amp; AutoCorrect Defaults
                </h4>
                <p className="text-[11.5px] text-[#8B8275] mt-0.5">
                  Independent auditing and bounded repair configuration applied to every active paid consultation. Never skips verification silently.
                </p>
              </div>
            </div>

            {/* Vedic Report Verification Mode Switch */}
            <div className="rounded-2xl border border-[#3D3830]/12 bg-[#FAF7F2] p-4 sm:p-5 space-y-2.5">
              <div className="max-w-xl">
                <FieldHeader
                  label="Vedic Report Verification Mode"
                  description="Choose whether newly started orders run Essential Integrity deterministic checks only, or the full experimental LLM verification & AutoCorrect pipeline."
                />
                <CustomSelect
                  value={draft.verification_mode}
                  onChange={(val) =>
                    updateField(
                      'verification_mode',
                      val as InstantClarityVerificationMode
                    )
                  }
                  options={VERIFICATION_MODE_OPTIONS}
                />
              </div>
              <p className="text-[11px] text-[#6E665B]">
                When set, the <span className="font-mono">INSTANT_CLARITY_VERIFICATION_MODE</span> environment variable overrides this setting. Changes apply only to newly started orders; in-flight orders keep the mode resolved when execution began.
              </p>
            </div>

            {/* Verifier Sub-group */}
            <div className="space-y-4">
              <h5 className="text-xs font-semibold uppercase tracking-wider text-[#5C5449]">
                Independent Verifier
              </h5>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
                <div className="lg:col-span-2">
                  <FieldHeader
                    label="Verification Prompt"
                    description="Optional Prompt Library prompt body overriding the default verifier instructions."
                  />
                  <CustomSelect
                    value={draft.verification_prompt_slug || ''}
                    onChange={(val) => updateField('verification_prompt_slug', val || null)}
                    options={makePromptOptions(
                      draft.verification_prompt_slug,
                      true,
                      'Use built-in verifier instructions'
                    )}
                  />
                  <PromptRefStatusLine
                    slug={draft.verification_prompt_slug}
                    resolvedPrompts={resolvedPrompts}
                    prompts={prompts}
                    optional
                  />
                </div>

                <div>
                  <FieldHeader
                    label="Verifier Reasoning Effort"
                    description="Deliberation level for factual & mandate checks."
                  />
                  <CustomSelect
                    value={draft.verification_reasoning_effort}
                    onChange={(val) =>
                      updateField('verification_reasoning_effort', val as InstantClarityReasoningEffort)
                    }
                    options={REASONING_EFFORT_OPTIONS}
                  />
                </div>

                <div>
                  <FieldHeader
                    label="Verifier Model"
                    description="Model used to audit drafts against evidence and mandate."
                  />
                  <CustomSelect
                    value={draft.verification_model || ''}
                    onChange={(val) => updateField('verification_model', val || null)}
                    options={verifyModelOptions}
                  />
                </div>

                <div>
                  <FieldHeader
                    label="Verifier Temperature"
                    description="Keep low (0.0–0.2) for deterministic defect detection."
                    htmlFor="ic-verif-temp"
                  />
                  <input
                    id="ic-verif-temp"
                    type="number"
                    min={0}
                    max={2}
                    step={0.05}
                    value={draft.verification_temperature}
                    onChange={(e) =>
                      updateField(
                        'verification_temperature',
                        clampNumber(
                          e.target.value,
                          0,
                          2,
                          DEFAULT_INSTANT_CLARITY_GLOBAL_SETTINGS.verification_temperature
                        )
                      )
                    }
                    className={monoInputClass}
                  />
                </div>

                <div>
                  <FieldHeader
                    label="Verifier Max Output Tokens"
                    description="Starting output capacity for independent verification passes (512–32,768; default 8,192; scales adaptively to 16,384)."
                    htmlFor="ic-verif-max-tokens"
                  />
                  <input
                    id="ic-verif-max-tokens"
                    type="number"
                    min={512}
                    max={32768}
                    step={100}
                    value={draft.verification_max_output_tokens}
                    onChange={(e) =>
                      updateField(
                        'verification_max_output_tokens',
                        Math.round(
                          clampNumber(
                            e.target.value,
                            512,
                            32768,
                            DEFAULT_INSTANT_CLARITY_GLOBAL_SETTINGS.verification_max_output_tokens
                          )
                        )
                      )
                    }
                    className={monoInputClass}
                  />
                </div>

                <div>
                  <FieldHeader
                    label="Post-Correction Verifier Max Tokens"
                    description="Starting capacity for post-AutoCorrect re-verification (512–32,768; default 8,192; scales adaptively to 16,384)."
                    htmlFor="ic-post-verif-max-tokens"
                  />
                  <input
                    id="ic-post-verif-max-tokens"
                    type="number"
                    min={512}
                    max={32768}
                    step={100}
                    value={
                      draft.post_correction_verification_max_output_tokens ??
                      DEFAULT_INSTANT_CLARITY_GLOBAL_SETTINGS.post_correction_verification_max_output_tokens ??
                      8192
                    }
                    onChange={(e) =>
                      updateField(
                        'post_correction_verification_max_output_tokens',
                        Math.round(
                          clampNumber(
                            e.target.value,
                            512,
                            32768,
                            DEFAULT_INSTANT_CLARITY_GLOBAL_SETTINGS.post_correction_verification_max_output_tokens ??
                              8192
                          )
                        )
                      )
                    }
                    className={monoInputClass}
                  />
                </div>
              </div>
            </div>

            {/* AutoCorrect Sub-group */}
            <div className="space-y-4 border-t border-[#3D3830]/10 pt-5">
              <h5 className="text-xs font-semibold uppercase tracking-wider text-[#5C5449]">
                Conditional AutoCorrect
              </h5>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
                <div className="lg:col-span-2">
                  <FieldHeader
                    label="AutoCorrect Prompt"
                    description="Optional Prompt Library prompt body overriding default repair instructions."
                  />
                  <CustomSelect
                    value={draft.autocorrect_prompt_slug || ''}
                    onChange={(val) => updateField('autocorrect_prompt_slug', val || null)}
                    options={makePromptOptions(
                      draft.autocorrect_prompt_slug,
                      true,
                      'Use built-in AutoCorrect instructions'
                    )}
                  />
                  <PromptRefStatusLine
                    slug={draft.autocorrect_prompt_slug}
                    resolvedPrompts={resolvedPrompts}
                    prompts={prompts}
                    optional
                  />
                </div>

                <div>
                  <FieldHeader
                    label="AutoCorrect Reasoning Effort"
                    description="Deliberation level for surgical defect repairs."
                  />
                  <CustomSelect
                    value={draft.autocorrect_reasoning_effort}
                    onChange={(val) =>
                      updateField('autocorrect_reasoning_effort', val as InstantClarityReasoningEffort)
                    }
                    options={REASONING_EFFORT_OPTIONS}
                  />
                </div>

                <div>
                  <FieldHeader
                    label="AutoCorrect Model"
                    description="Model used only when verifier flags material defects."
                  />
                  <CustomSelect
                    value={draft.autocorrect_model || ''}
                    onChange={(val) => updateField('autocorrect_model', val || null)}
                    options={verifyModelOptions}
                  />
                </div>

                <div>
                  <FieldHeader
                    label="AutoCorrect Temperature"
                    description="Moderate-low temperature (0.2–0.4) preserves original voice."
                    htmlFor="ic-ac-temp"
                  />
                  <input
                    id="ic-ac-temp"
                    type="number"
                    min={0}
                    max={2}
                    step={0.05}
                    value={draft.autocorrect_temperature}
                    onChange={(e) =>
                      updateField(
                        'autocorrect_temperature',
                        clampNumber(
                          e.target.value,
                          0,
                          2,
                          DEFAULT_INSTANT_CLARITY_GLOBAL_SETTINGS.autocorrect_temperature
                        )
                      )
                    }
                    className={monoInputClass}
                  />
                </div>

                <div>
                  <FieldHeader
                    label="AutoCorrect Max Output Tokens"
                    description="Starting capacity for corrected drafts; scales adaptively with source length up to 32,768 (512–64,000; default 16,384)."
                    htmlFor="ic-ac-max-tokens"
                  />
                  <input
                    id="ic-ac-max-tokens"
                    type="number"
                    min={512}
                    max={64000}
                    step={100}
                    value={draft.autocorrect_max_output_tokens}
                    onChange={(e) =>
                      updateField(
                        'autocorrect_max_output_tokens',
                        Math.round(
                          clampNumber(
                            e.target.value,
                            512,
                            64000,
                            DEFAULT_INSTANT_CLARITY_GLOBAL_SETTINGS.autocorrect_max_output_tokens
                          )
                        )
                      )
                    }
                    className={monoInputClass}
                  />
                </div>
              </div>
            </div>

            {/* Resilience & Overflow Sub-group */}
            <div className="space-y-4 border-t border-[#3D3830]/10 pt-5">
              <h5 className="text-xs font-semibold uppercase tracking-wider text-[#5C5449]">
                Retries, Context Budget &amp; Overflow
              </h5>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-5">
                <div>
                  <FieldHeader
                    label="Max Verifier Retries"
                    description="Retries on transient verifier errors before failing safely."
                  />
                  <CustomSelect
                    value={String(draft.max_verifier_retries)}
                    onChange={(val) => updateField('max_verifier_retries', Number(val) || 0)}
                    options={MAX_RETRIES_OPTIONS}
                  />
                </div>

                <div>
                  <FieldHeader
                    label="Max AutoCorrect Passes"
                    description="Upper bound on repair + re-verification cycles."
                  />
                  <CustomSelect
                    value={String(draft.max_autocorrect_passes)}
                    onChange={(val) => updateField('max_autocorrect_passes', Number(val) === 2 ? 2 : 1)}
                    options={MAX_AUTOCORRECT_OPTIONS}
                  />
                </div>

                <div>
                  <FieldHeader
                    label="Verifier Context Budget (Chars)"
                    description="No silent truncation; triggers overflow strategy above limit."
                    htmlFor="ic-context-budget"
                  />
                  <input
                    id="ic-context-budget"
                    type="number"
                    min={20000}
                    max={500000}
                    step={5000}
                    value={draft.verifier_context_budget_chars}
                    onChange={(e) =>
                      updateField(
                        'verifier_context_budget_chars',
                        Math.round(
                          clampNumber(
                            e.target.value,
                            20000,
                            500000,
                            DEFAULT_INSTANT_CLARITY_GLOBAL_SETTINGS.verifier_context_budget_chars
                          )
                        )
                      )
                    }
                    className={monoInputClass}
                  />
                </div>

                <div>
                  <FieldHeader
                    label="Overflow Strategy"
                    description="Behaviour when evidence + draft + mandate exceed budget."
                  />
                  <CustomSelect
                    value={draft.verifier_overflow_strategy}
                    onChange={(val) =>
                      updateField('verifier_overflow_strategy', val as InstantClarityOverflowStrategy)
                    }
                    options={OVERFLOW_STRATEGY_OPTIONS}
                  />
                </div>
              </div>
            </div>
          </section>

          {/* 5. Trace Retention */}
          <section className="rounded-3xl border border-[#3D3830]/12 bg-[#FDFBF7] p-5 sm:p-6 space-y-4">
            <div className="flex items-start gap-2.5 border-b border-[#3D3830]/10 pb-3.5">
              <Database className="h-4 w-4 text-[#9A7C44] shrink-0 mt-0.5" />
              <div>
                <h4 className="text-sm font-semibold text-[#3D3830]">
                  Execution Trace Retention
                </h4>
                <p className="text-[11.5px] text-[#8B8275] mt-0.5">
                  Retention policy for full un-truncated diagnostic traces stored in <span className="font-mono">report_order_traces</span>. Permanent customer orders and reports are never pruned by this setting.
                </p>
              </div>
            </div>

            <div className="max-w-sm">
              <FieldHeader
                label="Trace Retention (Days)"
                description="Number of days to retain full prompt/evidence forensic payloads (default 90 days, range 7–3650)."
                htmlFor="ic-trace-retention"
              />
              <input
                id="ic-trace-retention"
                type="number"
                min={7}
                max={3650}
                step={1}
                value={draft.trace_retention_days}
                onChange={(e) =>
                  updateField(
                    'trace_retention_days',
                    Math.round(
                      clampNumber(
                        e.target.value,
                        7,
                        3650,
                        DEFAULT_INSTANT_CLARITY_GLOBAL_SETTINGS.trace_retention_days
                      )
                    )
                  )
                }
                className={inputClass.replace('text-xs', 'font-mono text-xs tabular-nums')}
              />
            </div>
          </section>
        </div>
      )}
    </div>
  );
};

export default GlobalSettingsTab;
