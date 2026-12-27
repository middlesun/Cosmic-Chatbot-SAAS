import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  BookOpen,
  CheckCircle2,
  Eye,
  Lock,
  RefreshCw,
  Save,
  ShieldCheck,
} from 'lucide-react';
import CustomSelect, { type CustomSelectOption } from '../app/CustomSelect';
import type { ModelChoiceOption, SystemPromptRecord } from './PromptLibraryManager';
import WhatItMeansInspectorView from './WhatItMeansInspectorView';
import {
  DEFAULT_SUBJECT_INTERPRETATION_CONFIG,
  validateSubjectInterpretationCommercialGuard,
  type AdminSubjectInterpretationRunSummary,
  type SubjectInterpretationAdminConfig,
  type SubjectInterpretationFormat,
  type SubjectInterpretationScope,
  type SubjectInterpretationVerificationMode,
} from '../../lib/subjectInterpretationKey';

interface InheritedPromptSlugs {
  masterPromptSlug: string;
  generalModifierSlug: string;
  temporalModifierSlug: string;
}

interface TelemetryScopeRow {
  count: number;
  readyCount?: number;
  failedOrRefundedCount?: number;
  avgTokens?: number;
  avgCostUsd: number | null;
  avgLatencyMs?: number | null;
}

interface TelemetrySummary {
  totalRuns: number;
  readyCount: number;
  failedOrRefundedCount: number;
  adminTestRunCount: number;
  avgTokens: number;
  p95Tokens?: number;
  avgCostUsd: number | null;
  totalCostUsd: number;
  avgLatencyMs: number | null;
  translationCount: number;
  translationCostUsd: number;
  byScope: Record<string, TelemetryScopeRow>;
}

export interface AdminWhatItMeansManagerProps {
  getAccessToken: () => Promise<string | null>;
  prompts: SystemPromptRecord[];
  modelOptions: ModelChoiceOption[];
}

const FORMAT_OPTIONS: CustomSelectOption[] = [
  {
    value: 'narrative',
    label: 'Narrative',
    hint: 'Cohesive editorial prose (default)',
  },
  {
    value: 'structured_dossier',
    label: 'Structured Dossier',
    hint: '2–4 clean Markdown subheadings',
  },
];

const REASONING_OPTIONS: CustomSelectOption[] = [
  { value: 'none', label: 'None (fastest, lowest cost)' },
  { value: 'minimal', label: 'Minimal' },
  { value: 'low', label: 'Low' },
  { value: 'medium', label: 'Medium (default)' },
  { value: 'high', label: 'High' },
];

const VERIFICATION_OPTIONS: CustomSelectOption[] = [
  {
    value: 'deterministic_only',
    label: 'Deterministic Only (default)',
    hint: 'Essential safety & math integrity checks',
  },
  {
    value: 'off',
    label: 'Off (testing only)',
    hint: 'Skips post-generation deterministic gate',
  },
];

const SCOPE_TABS: Array<{ key: SubjectInterpretationScope; label: string }> = [
  { key: 'natal', label: 'Natal' },
  { key: 'dasha', label: 'Dasha' },
  { key: 'transit', label: 'Transit' },
];

function formatUsd(val: number | null | undefined): string {
  if (val === null || val === undefined || !Number.isFinite(val)) return '—';
  return `$${val.toFixed(val < 0.01 && val > 0 ? 5 : 4)}`;
}

export const AdminWhatItMeansManager: React.FC<AdminWhatItMeansManagerProps> = ({
  getAccessToken,
  prompts,
  modelOptions,
}) => {
  const [config, setConfig] = useState<SubjectInterpretationAdminConfig>(
    DEFAULT_SUBJECT_INTERPRETATION_CONFIG
  );
  const [inherited, setInherited] = useState<InheritedPromptSlugs>({
    masterPromptSlug: 'aci_master',
    generalModifierSlug: 'aci_general',
    temporalModifierSlug: 'aci_temporal',
  });
  const [telemetry, setTelemetry] = useState<TelemetrySummary | null>(null);
  const [runs, setRuns] = useState<AdminSubjectInterpretationRunSummary[]>([]);
  const [runsLoading, setRunsLoading] = useState(false);
  const [runStatusFilter, setRunStatusFilter] = useState<string>('all');
  const [runScopeFilter, setRunScopeFilter] = useState<string>('all');
  const [selectedInspectId, setSelectedInspectId] = useState<string | null>(() => {
    if (typeof window === 'undefined') return null;
    const raw = new URLSearchParams(window.location.search).get('inspect');
    return raw && /^[0-9a-f-]{36}$/i.test(raw.trim()) ? raw.trim() : null;
  });
  const [activeScopeTab, setActiveScopeTab] = useState<SubjectInterpretationScope>('natal');

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [refreshingTelemetry, setRefreshingTelemetry] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  const loadAll = useCallback(async () => {
    setLoading(true);
    setErrorMsg(null);
    try {
      const token = await getAccessToken();
      if (!token) {
        setErrorMsg('Admin session required.');
        setLoading(false);
        return;
      }
      const headers = { Authorization: `Bearer ${token}` };
      const [cfgRes, telRes] = await Promise.all([
        fetch('/api/admin/subject-interpretations/config', { headers }),
        fetch('/api/admin/subject-interpretations/telemetry', { headers }),
      ]);

      const cfgData = (await cfgRes.json().catch(() => ({}))) as {
        ok?: boolean;
        config?: SubjectInterpretationAdminConfig;
        inherited?: InheritedPromptSlugs;
        error?: string;
      };
      if (!cfgRes.ok || !cfgData.config) {
        throw new Error(cfgData.error || 'Failed to load What it means configuration.');
      }
      setConfig(cfgData.config);
      if (cfgData.inherited) {
        setInherited(cfgData.inherited);
      }

      if (telRes.ok) {
        const telData = (await telRes.json().catch(() => ({}))) as {
          ok?: boolean;
          summary?: TelemetrySummary;
        };
        if (telData.summary) setTelemetry(telData.summary);
      }
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Unable to load configuration.');
    } finally {
      setLoading(false);
    }
  }, [getAccessToken]);

  useEffect(() => {
    void loadAll();
  }, [loadAll]);

  const loadRuns = useCallback(
    async (statusFilter = runStatusFilter, scopeFilter = runScopeFilter) => {
      setRunsLoading(true);
      try {
        const token = await getAccessToken();
        if (!token) return;
        const qs = new URLSearchParams({ limit: '30' });
        if (statusFilter !== 'all') qs.set('status', statusFilter);
        if (scopeFilter !== 'all') qs.set('scope', scopeFilter);
        const res = await fetch(`/api/admin/subject-interpretations/runs?${qs.toString()}`, {
          headers: { Authorization: `Bearer ${token}` },
        });
        const data = (await res.json().catch(() => ({}))) as {
          ok?: boolean;
          runs?: AdminSubjectInterpretationRunSummary[];
        };
        if (res.ok && Array.isArray(data.runs)) {
          setRuns(data.runs);
        }
      } catch {
        // Non-blocking runs refresh error
      } finally {
        setRunsLoading(false);
      }
    },
    [getAccessToken, runStatusFilter, runScopeFilter]
  );

  useEffect(() => {
    void loadRuns(runStatusFilter, runScopeFilter);
  }, [loadRuns, runStatusFilter, runScopeFilter]);

  const refreshTelemetryOnly = useCallback(async () => {
    setRefreshingTelemetry(true);
    setErrorMsg(null);
    try {
      const token = await getAccessToken();
      if (!token) return;
      const res = await fetch('/api/admin/subject-interpretations/telemetry', {
        headers: { Authorization: `Bearer ${token}` },
      });
      const data = (await res.json().catch(() => ({}))) as {
        ok?: boolean;
        summary?: TelemetrySummary;
        error?: string;
      };
      if (res.ok && data.summary) {
        setTelemetry(data.summary);
      } else {
        setErrorMsg(data.error || 'Unable to refresh telemetry.');
      }
      await loadRuns(runStatusFilter, runScopeFilter);
    } catch {
      setErrorMsg('Network error while refreshing telemetry.');
    } finally {
      setRefreshingTelemetry(false);
    }
  }, [getAccessToken, loadRuns, runStatusFilter, runScopeFilter]);

  const modifierOptions = useMemo<CustomSelectOption[]>(() => {
    const relevant = prompts
      .filter(
        (p) =>
          p.category === 'modifier' ||
          p.category === 'master_prompts' ||
          p.category === 'expert'
      )
      .sort((a, b) => a.slug.localeCompare(b.slug));
    const opts: CustomSelectOption[] = [
      { value: '', label: 'None / Inherit Default' },
    ];
    for (const p of relevant) {
      opts.push({
        value: p.slug,
        label: `${p.display_name || p.slug}`,
        hint: `${p.slug}${p.is_active ? '' : ' · inactive'} · v${p.version}`,
      });
    }
    if (
      config.natal_modifier_slug &&
      !opts.some((o) => o.value === config.natal_modifier_slug)
    ) {
      opts.push({
        value: config.natal_modifier_slug,
        label: config.natal_modifier_slug,
        hint: 'Configured slug',
      });
    }
    if (
      config.temporal_modifier_slug &&
      !opts.some((o) => o.value === config.temporal_modifier_slug)
    ) {
      opts.push({
        value: config.temporal_modifier_slug,
        label: config.temporal_modifier_slug,
        hint: 'Configured slug',
      });
    }
    return opts;
  }, [prompts, config.natal_modifier_slug, config.temporal_modifier_slug]);

  const modelSelectOptions = useMemo<CustomSelectOption[]>(
    () =>
      modelOptions.map((m) => ({
        value: m.value,
        label: m.label,
        hint: m.description,
      })),
    [modelOptions]
  );

  const commercialGuard = useMemo(
    () =>
      validateSubjectInterpretationCommercialGuard({
        enabled: config.enabled,
        admin_only_testing: config.admin_only_testing,
        credit_cost: config.credit_cost,
      }),
    [config.enabled, config.admin_only_testing, config.credit_cost]
  );

  const handleSave = async () => {
    setErrorMsg(null);
    setSuccessMsg(null);
    if (!commercialGuard.ok) {
      setErrorMsg(commercialGuard.error);
      return;
    }
    setSaving(true);
    try {
      const token = await getAccessToken();
      if (!token) throw new Error('Admin session required.');
      const res = await fetch('/api/admin/subject-interpretations/config', {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(config),
      });
      const data = (await res.json().catch(() => ({}))) as {
        ok?: boolean;
        config?: SubjectInterpretationAdminConfig;
        error?: string;
      };
      if (!res.ok || !data.config) {
        throw new Error(data.error || 'Failed to save configuration.');
      }
      setConfig(data.config);
      setSuccessMsg('Configuration saved and server cache invalidated.');
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Unable to save configuration.');
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="rounded-3xl border border-[#3D3830]/12 bg-[#FDFBF7] p-8 text-center text-sm text-[#8B8275]">
        Loading What it means configuration…
      </div>
    );
  }

  return (
    <div className="space-y-6 min-w-0">
      {/* Header Banner */}
      <section className="rounded-3xl border border-[#3D3830]/12 bg-[#FDFBF7] p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="space-y-1 min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <BookOpen className="h-5 w-5 text-[#7A634C] shrink-0" aria-hidden="true" />
            <h2 className="font-cc-display text-2xl font-semibold text-[#3D3830]">
              What it means — Inline Interpretations
            </h2>
          </div>
          <p className="text-sm text-[#5C5449] leading-relaxed">
            Configure the shared Vedic interpretation layer, editorial delivery instructions, rollout
            flags, and review privacy-safe cost &amp; evaluation telemetry.
          </p>
        </div>

        <button
          type="button"
          onClick={() => void handleSave()}
          disabled={saving || !commercialGuard.ok}
          className="min-h-[44px] inline-flex items-center justify-center gap-2 rounded-xl bg-[#4A453D] px-5 py-2.5 text-sm font-bold text-[#FAF7F2] hover:bg-[#38342E] disabled:opacity-50 disabled:cursor-not-allowed transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          <Save className="h-4 w-4" aria-hidden="true" />
          <span>{saving ? 'Saving…' : 'Save Settings'}</span>
        </button>
      </section>

      {errorMsg && (
        <div className="rounded-2xl border border-[#A45E50]/35 bg-[#F8EAE6] px-4 py-3 text-sm text-[#844539] flex items-start gap-2.5">
          <AlertTriangle className="h-4 w-4 shrink-0 mt-0.5" aria-hidden="true" />
          <span>{errorMsg}</span>
        </div>
      )}

      {successMsg && (
        <div className="rounded-2xl border border-[#35674C]/30 bg-[#E8EFE3] px-4 py-3 text-sm text-[#28513B] flex items-start gap-2.5">
          <CheckCircle2 className="h-4 w-4 shrink-0 mt-0.5" aria-hidden="true" />
          <span>{successMsg}</span>
        </div>
      )}

      {/* Commercial Safety Guard Alert */}
      {!commercialGuard.ok && (
        <div className="rounded-2xl border border-[#C0A36C]/55 bg-[#F5EBD6] px-4 py-3.5 text-sm text-[#6B501E] flex items-start gap-2.5">
          <AlertTriangle className="h-4 w-4 shrink-0 mt-0.5" aria-hidden="true" />
          <div>
            <p className="font-semibold">Public Release Price Guard Active</p>
            <p className="text-xs mt-0.5 leading-relaxed">{commercialGuard.error}</p>
          </div>
        </div>
      )}

      {/* 1. Rollout Flags & Credit Pricing */}
      <section className="rounded-3xl border border-[#3D3830]/12 bg-[#FDFBF7] p-5 sm:p-6 space-y-5">
        <h3 className="font-cc-display text-xl font-semibold text-[#3D3830]">
          1. Rollout Controls &amp; Credit Price
        </h3>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <label className="rounded-2xl border border-[#3D3830]/12 bg-[#FAF7F2] p-4 flex items-start justify-between gap-3 cursor-pointer">
            <div className="min-w-0">
              <p className="text-sm font-semibold text-[#3D3830]">Feature Enabled</p>
              <p className="text-xs text-[#5C5449] mt-0.5 leading-relaxed">
                Keep OFF during internal evaluation. Admins can still test when Admin-only testing is ON.
              </p>
            </div>
            <input
              type="checkbox"
              checked={config.enabled}
              onChange={(e) => setConfig((prev) => ({ ...prev, enabled: e.target.checked }))}
              className="mt-1 h-4 w-4 accent-[#4A453D] shrink-0"
            />
          </label>

          <label className="rounded-2xl border border-[#3D3830]/12 bg-[#FAF7F2] p-4 flex items-start justify-between gap-3 cursor-pointer">
            <div className="min-w-0">
              <p className="text-sm font-semibold text-[#3D3830]">Admin-Only Testing</p>
              <p className="text-xs text-[#5C5449] mt-0.5 leading-relaxed">
                Restricts triggers to admins at 0 credits while logging real OpenRouter token &amp; USD cost telemetry.
              </p>
            </div>
            <input
              type="checkbox"
              checked={config.admin_only_testing}
              onChange={(e) =>
                setConfig((prev) => ({ ...prev, admin_only_testing: e.target.checked }))
              }
              className="mt-1 h-4 w-4 accent-[#4A453D] shrink-0"
            />
          </label>

          <div className="rounded-2xl border border-[#3D3830]/12 bg-[#FAF7F2] p-4 space-y-2">
            <label htmlFor="wim-credit-cost" className="block text-sm font-semibold text-[#3D3830]">
              Credit Cost (per reading)
            </label>
            <input
              id="wim-credit-cost"
              type="number"
              min={0}
              max={100000}
              step={1}
              value={config.credit_cost}
              onChange={(e) =>
                setConfig((prev) => ({
                  ...prev,
                  credit_cost: Math.max(0, Math.round(Number(e.target.value) || 0)),
                }))
              }
              className="w-full min-h-[42px] rounded-xl border border-[#3D3830]/18 bg-[#FDFBF7] px-3 py-2 text-sm font-mono tabular-nums text-[#3D3830] focus:outline-none focus:ring-2 focus:ring-[#B8965A]"
            />
            <p className="text-[11px] text-[#6E665B]">
              Translations remain cached at 0 credits. Admin test runs always charge 0 credits.
            </p>
          </div>
        </div>
      </section>

      {/* 2. Analytical Doctrine Hierarchy (Inherited + Pinned Modifiers) */}
      <section className="rounded-3xl border border-[#3D3830]/12 bg-[#FDFBF7] p-5 sm:p-6 space-y-5">
        <div className="space-y-1">
          <h3 className="font-cc-display text-xl font-semibold text-[#3D3830]">
            2. Shared Vedic Pipeline &amp; Pinned Modifiers
          </h3>
          <p className="text-xs text-[#5C5449]">
            Master Prompt and General Modifier are inherited read-only from Chatbot Adaptive CI settings to prevent doctrine drift.
          </p>
        </div>

        {/* Read-only inherited badges */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div className="rounded-2xl border border-[#3D3830]/12 bg-[#F1ECE3]/75 px-4 py-3 flex items-center justify-between gap-3">
            <div className="min-w-0">
              <p className="text-[11px] font-semibold uppercase tracking-[0.1em] text-[#6E665B]">
                Inherited Master Prompt
              </p>
              <p className="font-mono text-sm font-semibold text-[#3D3830] truncate mt-0.5">
                {inherited.masterPromptSlug}
              </p>
            </div>
            <span className="inline-flex items-center gap-1 rounded-lg bg-[#FDFBF7] border border-[#3D3830]/15 px-2.5 py-1 text-[11px] font-semibold text-[#5C5449] shrink-0">
              <Lock className="h-3 w-3" aria-hidden="true" />
              Read-only
            </span>
          </div>

          <div className="rounded-2xl border border-[#3D3830]/12 bg-[#F1ECE3]/75 px-4 py-3 flex items-center justify-between gap-3">
            <div className="min-w-0">
              <p className="text-[11px] font-semibold uppercase tracking-[0.1em] text-[#6E665B]">
                Inherited General Modifier
              </p>
              <p className="font-mono text-sm font-semibold text-[#3D3830] truncate mt-0.5">
                {inherited.generalModifierSlug}
              </p>
            </div>
            <span className="inline-flex items-center gap-1 rounded-lg bg-[#FDFBF7] border border-[#3D3830]/15 px-2.5 py-1 text-[11px] font-semibold text-[#5C5449] shrink-0">
              <Lock className="h-3 w-3" aria-hidden="true" />
              Read-only
            </span>
          </div>
        </div>

        {/* Pinned specialist modifiers */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="space-y-1.5 min-w-0">
            <label className="block text-xs font-semibold uppercase tracking-[0.08em] text-[#5C5449]">
              Pinned Birth Chart Modifier{' '}
              <code className="font-mono normal-case tracking-normal text-[#6E665B]">
                (natal_modifier_slug)
              </code>
            </label>
            <CustomSelect
              value={config.natal_modifier_slug}
              onChange={(val) => setConfig((prev) => ({ ...prev, natal_modifier_slug: val }))}
              options={modifierOptions}
              searchable
              ariaLabel="Pinned Birth Chart Modifier"
            />
            <p className="text-[11px] text-[#6E665B]">
              Explicitly required (fail-closed) for every What it means reading rather than relying on JEV to guess from short subject keys.
            </p>
            {!config.natal_modifier_slug.trim() && (
              <p className="text-[11px] font-semibold text-[#844539]">
                Required: select and save an active Birth Chart Modifier before running generations.
              </p>
            )}
          </div>

          <div className="space-y-1.5 min-w-0">
            <label className="block text-xs font-semibold uppercase tracking-[0.08em] text-[#5C5449]">
              Pinned Temporal Modifier{' '}
              <code className="font-mono normal-case tracking-normal text-[#6E665B]">
                (temporal_modifier_slug)
              </code>
            </label>
            <CustomSelect
              value={config.temporal_modifier_slug}
              onChange={(val) => setConfig((prev) => ({ ...prev, temporal_modifier_slug: val }))}
              options={modifierOptions}
              searchable
              ariaLabel="Pinned Temporal Modifier"
            />
            <p className="text-[11px] text-[#6E665B]">
              Loaded conditionally only for Dasha and Transit scopes (fallback: <code className="font-mono">{inherited.temporalModifierSlug}</code>).
            </p>
          </div>
        </div>
      </section>

      {/* 3. Generation Controls */}
      <section className="rounded-3xl border border-[#3D3830]/12 bg-[#FDFBF7] p-5 sm:p-6 space-y-5">
        <h3 className="font-cc-display text-xl font-semibold text-[#3D3830]">
          3. Format, Model &amp; Generation Controls
        </h3>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          <div className="space-y-1.5 min-w-0">
            <label className="block text-xs font-semibold uppercase tracking-[0.08em] text-[#5C5449]">
              Output Format
            </label>
            <CustomSelect
              value={config.output_format}
              onChange={(val) =>
                setConfig((prev) => ({
                  ...prev,
                  output_format: val as SubjectInterpretationFormat,
                }))
              }
              options={FORMAT_OPTIONS}
              ariaLabel="Output Format"
            />
          </div>

          <div className="space-y-1.5 min-w-0">
            <label className="block text-xs font-semibold uppercase tracking-[0.08em] text-[#5C5449]">
              Model
            </label>
            <CustomSelect
              value={config.model}
              onChange={(val) => setConfig((prev) => ({ ...prev, model: val }))}
              options={modelSelectOptions}
              searchable
              ariaLabel="Generation Model"
            />
          </div>

          <div className="space-y-1.5 min-w-0">
            <label className="block text-xs font-semibold uppercase tracking-[0.08em] text-[#5C5449]">
              Reasoning Effort
            </label>
            <CustomSelect
              value={config.reasoning_effort}
              onChange={(val) =>
                setConfig((prev) => ({
                  ...prev,
                  reasoning_effort: val as SubjectInterpretationAdminConfig['reasoning_effort'],
                }))
              }
              options={REASONING_OPTIONS}
              ariaLabel="Reasoning Effort"
            />
          </div>

          <div className="space-y-1.5">
            <label htmlFor="wim-temp" className="block text-xs font-semibold uppercase tracking-[0.08em] text-[#5C5449]">
              Temperature (0–1.5)
            </label>
            <input
              id="wim-temp"
              type="number"
              min={0}
              max={1.5}
              step={0.05}
              value={config.temperature}
              onChange={(e) =>
                setConfig((prev) => ({
                  ...prev,
                  temperature: Number(e.target.value),
                }))
              }
              className="w-full min-h-[42px] rounded-xl border border-[#3D3830]/18 bg-[#FAF7F2] px-3 py-2 text-sm font-mono tabular-nums text-[#3D3830] focus:outline-none focus:ring-2 focus:ring-[#B8965A]"
            />
          </div>

          <div className="space-y-1.5">
            <label htmlFor="wim-max-tokens" className="block text-xs font-semibold uppercase tracking-[0.08em] text-[#5C5449]">
              Max Tokens (256–4096)
            </label>
            <input
              id="wim-max-tokens"
              type="number"
              min={256}
              max={4096}
              step={50}
              value={config.max_tokens}
              onChange={(e) =>
                setConfig((prev) => ({
                  ...prev,
                  max_tokens: Number(e.target.value),
                }))
              }
              className="w-full min-h-[42px] rounded-xl border border-[#3D3830]/18 bg-[#FAF7F2] px-3 py-2 text-sm font-mono tabular-nums text-[#3D3830] focus:outline-none focus:ring-2 focus:ring-[#B8965A]"
            />
          </div>

          <div className="space-y-1.5 min-w-0">
            <label className="block text-xs font-semibold uppercase tracking-[0.08em] text-[#5C5449]">
              Verification Mode
            </label>
            <CustomSelect
              value={config.verification_mode}
              onChange={(val) =>
                setConfig((prev) => ({
                  ...prev,
                  verification_mode: val as SubjectInterpretationVerificationMode,
                }))
              }
              options={VERIFICATION_OPTIONS}
              ariaLabel="Verification Mode"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-4 gap-4">
          <div className="lg:col-span-3 space-y-1.5">
            <label htmlFor="wim-length-guidance" className="block text-xs font-semibold uppercase tracking-[0.08em] text-[#5C5449]">
              Target Length Guidance (Flexible — Never Dilute Depth)
            </label>
            <textarea
              id="wim-length-guidance"
              rows={2}
              value={config.target_length_guidance}
              onChange={(e) =>
                setConfig((prev) => ({ ...prev, target_length_guidance: e.target.value }))
              }
              className="w-full rounded-xl border border-[#3D3830]/18 bg-[#FAF7F2] px-3 py-2.5 text-sm text-[#3D3830] leading-relaxed focus:outline-none focus:ring-2 focus:ring-[#B8965A]"
            />
          </div>

          <div className="space-y-1.5">
            <label htmlFor="wim-tr-rl" className="block text-xs font-semibold uppercase tracking-[0.08em] text-[#5C5449]">
              Translate Rate Limit / min
            </label>
            <input
              id="wim-tr-rl"
              type="number"
              min={1}
              max={120}
              step={1}
              value={config.translation_rate_limit_per_min}
              onChange={(e) =>
                setConfig((prev) => ({
                  ...prev,
                  translation_rate_limit_per_min: Number(e.target.value),
                }))
              }
              className="w-full min-h-[42px] rounded-xl border border-[#3D3830]/18 bg-[#FAF7F2] px-3 py-2 text-sm font-mono tabular-nums text-[#3D3830] focus:outline-none focus:ring-2 focus:ring-[#B8965A]"
            />
          </div>
        </div>
      </section>

      {/* 4. Editorial Delivery Instructions (Shared Default + Scope Tabs) */}
      <section className="rounded-3xl border border-[#3D3830]/12 bg-[#FDFBF7] p-5 sm:p-6 space-y-5">
        <div className="space-y-1">
          <h3 className="font-cc-display text-xl font-semibold text-[#3D3830]">
            4. Editorial Delivery Instructions
          </h3>
          <p className="text-xs text-[#5C5449]">
            Strictly subordinate to the Master Prompt, General Modifier, and pinned Birth Chart / Temporal Modifiers. Never duplicates analytical rules.
          </p>
        </div>

        <div className="space-y-1.5">
          <label htmlFor="wim-shared-inst" className="block text-xs font-semibold uppercase tracking-[0.08em] text-[#5C5449]">
            Shared Default Instructions (Applied to All Scopes)
          </label>
          <textarea
            id="wim-shared-inst"
            rows={4}
            value={config.shared_editorial_instructions}
            onChange={(e) =>
              setConfig((prev) => ({ ...prev, shared_editorial_instructions: e.target.value }))
            }
            className="w-full rounded-xl border border-[#3D3830]/18 bg-[#FAF7F2] px-3.5 py-2.5 text-sm text-[#3D3830] leading-relaxed focus:outline-none focus:ring-2 focus:ring-[#B8965A]"
          />
        </div>

        <div className="space-y-3">
          <div className="inline-flex flex-wrap gap-1.5 rounded-2xl bg-[#F1ECE3] p-1.5">
            {SCOPE_TABS.map((tab) => (
              <button
                key={tab.key}
                type="button"
                onClick={() => setActiveScopeTab(tab.key)}
                className={`min-h-[38px] rounded-xl px-4 py-1.5 text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                  activeScopeTab === tab.key
                    ? 'bg-[#FDFBF7] text-[#3D3830] shadow-xs'
                    : 'text-[#5C5449] hover:text-[#3D3830]'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <div className="space-y-1.5">
            <label htmlFor="wim-scope-inst" className="block text-xs font-semibold uppercase tracking-[0.08em] text-[#5C5449]">
              {activeScopeTab.toUpperCase()} Scope Addendum (Falls back to shared default if empty)
            </label>
            <textarea
              id="wim-scope-inst"
              rows={3}
              value={config.scope_instructions[activeScopeTab]}
              onChange={(e) =>
                setConfig((prev) => ({
                  ...prev,
                  scope_instructions: {
                    ...prev.scope_instructions,
                    [activeScopeTab]: e.target.value,
                  },
                }))
              }
              className="w-full rounded-xl border border-[#3D3830]/18 bg-[#FAF7F2] px-3.5 py-2.5 text-sm text-[#3D3830] leading-relaxed focus:outline-none focus:ring-2 focus:ring-[#B8965A]"
            />
          </div>
        </div>
      </section>

      {/* 5. Privacy-Safe Cost & Evaluation Telemetry */}
      <section className="rounded-3xl border border-[#3D3830]/12 bg-[#FDFBF7] p-5 sm:p-6 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="space-y-1">
            <div className="flex items-center gap-2">
              <ShieldCheck className="h-4 w-4 text-[#35674C]" aria-hidden="true" />
              <h3 className="font-cc-display text-xl font-semibold text-[#3D3830]">
                5. Cost &amp; Evaluation Telemetry (Privacy-Safe)
              </h3>
            </div>
            <p className="text-xs text-[#5C5449]">
              Aggregated usage and real OpenRouter cost metrics only — zero user IDs, birth data, or raw prompts.
            </p>
          </div>

          <button
            type="button"
            disabled={refreshingTelemetry}
            onClick={() => void refreshTelemetryOnly()}
            className="min-h-[40px] inline-flex items-center gap-1.5 rounded-full border border-[#3D3830]/15 bg-[#FAF7F2] px-3.5 py-1.5 text-xs font-semibold text-[#5C5449] hover:text-[#3D3830] hover:bg-[#F1ECE3] transition-colors cursor-pointer whitespace-nowrap"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${refreshingTelemetry ? 'animate-spin' : ''}`} />
            <span>Refresh Telemetry</span>
          </button>
        </div>

        {/* KPI Strip */}
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
          <div className="rounded-2xl bg-[#FAF7F2] border border-[#3D3830]/10 p-3.5">
            <p className="text-[11px] font-semibold uppercase tracking-[0.08em] text-[#6E665B]">
              Total Runs
            </p>
            <p className="font-mono text-xl font-semibold tabular-nums text-[#3D3830] mt-1">
              {telemetry?.totalRuns ?? 0}
            </p>
            <p className="text-[11px] text-[#6E665B]">
              {telemetry?.readyCount ?? 0} ready · {telemetry?.adminTestRunCount ?? 0} admin test
            </p>
          </div>

          <div className="rounded-2xl bg-[#FAF7F2] border border-[#3D3830]/10 p-3.5">
            <p className="text-[11px] font-semibold uppercase tracking-[0.08em] text-[#6E665B]">
              Avg / P95 Tokens
            </p>
            <p className="font-mono text-xl font-semibold tabular-nums text-[#3D3830] mt-1">
              {telemetry?.avgTokens ?? 0}
              <span className="text-sm font-medium text-[#6E665B]">
                {' '}/ {telemetry?.p95Tokens ?? 0}
              </span>
            </p>
            <p className="text-[11px] text-[#6E665B]">Per generation</p>
          </div>

          <div className="rounded-2xl bg-[#FAF7F2] border border-[#3D3830]/10 p-3.5">
            <p className="text-[11px] font-semibold uppercase tracking-[0.08em] text-[#6E665B]">
              Avg Actual Cost
            </p>
            <p className="font-mono text-xl font-semibold tabular-nums text-[#3D3830] mt-1">
              {formatUsd(telemetry?.avgCostUsd)}
            </p>
            <p className="text-[11px] text-[#6E665B]">
              Total {formatUsd(telemetry?.totalCostUsd)}
            </p>
          </div>

          <div className="rounded-2xl bg-[#FAF7F2] border border-[#3D3830]/10 p-3.5">
            <p className="text-[11px] font-semibold uppercase tracking-[0.08em] text-[#6E665B]">
              Avg Latency
            </p>
            <p className="font-mono text-xl font-semibold tabular-nums text-[#3D3830] mt-1">
              {telemetry?.avgLatencyMs ? `${telemetry.avgLatencyMs} ms` : '—'}
            </p>
            <p className="text-[11px] text-[#6E665B]">
              {telemetry?.failedOrRefundedCount ?? 0} failed / refunded
            </p>
          </div>

          <div className="rounded-2xl bg-[#FAF7F2] border border-[#3D3830]/10 p-3.5">
            <p className="text-[11px] font-semibold uppercase tracking-[0.08em] text-[#6E665B]">
              Translations
            </p>
            <p className="font-mono text-xl font-semibold tabular-nums text-[#3D3830] mt-1">
              {telemetry?.translationCount ?? 0}
            </p>
            <p className="text-[11px] text-[#6E665B]">
              Cost {formatUsd(telemetry?.translationCostUsd)}
            </p>
          </div>
        </div>

        {/* Summary Table by Scope */}
        <div className="rounded-2xl border border-[#3D3830]/12 overflow-x-auto">
          <table className="w-full min-w-[560px] text-left border-collapse text-sm">
            <thead className="bg-[#F1ECE3] text-[11px] font-semibold uppercase tracking-[0.08em] text-[#5C5449]">
              <tr>
                <th className="py-2.5 px-4">Scope</th>
                <th className="py-2.5 px-3 text-right">Count</th>
                <th className="py-2.5 px-3 text-right">Ready</th>
                <th className="py-2.5 px-3 text-right">Failed / Refunded</th>
                <th className="py-2.5 px-3 text-right">Avg Tokens</th>
                <th className="py-2.5 px-3 text-right">Avg Cost (USD)</th>
                <th className="py-2.5 px-4 text-right">Avg Latency</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#3D3830]/10 bg-[#FDFBF7]">
              {(['natal', 'dasha', 'transit'] as const).map((sc) => {
                const row = telemetry?.byScope?.[sc];
                return (
                  <tr key={sc} className="text-[#3D3830]">
                    <td className="py-2.5 px-4 font-semibold capitalize">{sc}</td>
                    <td className="py-2.5 px-3 text-right font-mono tabular-nums">
                      {row?.count ?? 0}
                    </td>
                    <td className="py-2.5 px-3 text-right font-mono tabular-nums">
                      {row?.readyCount ?? '—'}
                    </td>
                    <td className="py-2.5 px-3 text-right font-mono tabular-nums">
                      {row?.failedOrRefundedCount ?? '—'}
                    </td>
                    <td className="py-2.5 px-3 text-right font-mono tabular-nums">
                      {row?.avgTokens ?? '—'}
                    </td>
                    <td className="py-2.5 px-3 text-right font-mono tabular-nums">
                      {formatUsd(row?.avgCostUsd)}
                    </td>
                    <td className="py-2.5 px-4 text-right font-mono tabular-nums">
                      {row?.avgLatencyMs ? `${row.avgLatencyMs} ms` : '—'}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>

        <p className="text-xs text-[#6E665B] leading-relaxed">
          Internal evaluation checklist: run 15–20+ admin test readings across simple placements, complex Yogas, D1→D9 shifts, empty vs. rich life context, Narrative vs. Structured Dossier, and English + Hindi/Bengali translations before setting commercial credit pricing or enabling public access.
        </p>
      </section>

      {/* 6. Recent Runs & Full-Depth Inspector */}
      <section className="rounded-3xl border border-[#3D3830]/12 bg-[#FDFBF7] p-5 sm:p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="space-y-1">
            <div className="flex items-center gap-2">
              <Eye className="h-4 w-4 text-[#7A634C]" aria-hidden="true" />
              <h3 className="font-cc-display text-xl font-semibold text-[#3D3830]">
                6. Recent Runs &amp; Inspector
              </h3>
            </div>
            <p className="text-xs text-[#5C5449]">
              Inspect exact assembled prompts, supplied CI/TI snapshots, attempt telemetry, raw model output, and failure causes — including failed and refunded runs.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="w-36">
              <CustomSelect
                value={runStatusFilter}
                onChange={setRunStatusFilter}
                options={[
                  { value: 'all', label: 'All statuses' },
                  { value: 'failed', label: 'Failed' },
                  { value: 'refunded', label: 'Refunded' },
                  { value: 'ready', label: 'Ready' },
                  { value: 'generating', label: 'Generating' },
                ]}
                ariaLabel="Filter runs by status"
              />
            </div>
            <div className="w-32">
              <CustomSelect
                value={runScopeFilter}
                onChange={setRunScopeFilter}
                options={[
                  { value: 'all', label: 'All scopes' },
                  { value: 'natal', label: 'Natal' },
                  { value: 'dasha', label: 'Dasha' },
                  { value: 'transit', label: 'Transit' },
                ]}
                ariaLabel="Filter runs by scope"
              />
            </div>
            <button
              type="button"
              disabled={runsLoading}
              onClick={() => void loadRuns(runStatusFilter, runScopeFilter)}
              className="min-h-[40px] inline-flex items-center gap-1.5 rounded-full border border-[#3D3830]/15 bg-[#FAF7F2] px-3.5 py-1.5 text-xs font-semibold text-[#5C5449] hover:text-[#3D3830] hover:bg-[#F1ECE3] transition-colors cursor-pointer whitespace-nowrap"
            >
              <RefreshCw className={`h-3.5 w-3.5 ${runsLoading ? 'animate-spin' : ''}`} />
              <span>Refresh Runs</span>
            </button>
          </div>
        </div>

        <div className="rounded-2xl border border-[#3D3830]/12 overflow-x-auto">
          <table className="w-full min-w-[720px] text-left border-collapse text-xs">
            <thead className="bg-[#F1ECE3] text-[11px] font-semibold uppercase tracking-[0.08em] text-[#5C5449]">
              <tr>
                <th className="py-2.5 px-4">Subject</th>
                <th className="py-2.5 px-3">Scope</th>
                <th className="py-2.5 px-3">Status</th>
                <th className="py-2.5 px-3">Model / Finish</th>
                <th className="py-2.5 px-3 text-right">Tokens</th>
                <th className="py-2.5 px-3 text-right">Cost</th>
                <th className="py-2.5 px-3">When</th>
                <th className="py-2.5 px-4 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#3D3830]/10 bg-[#FDFBF7]">
              {runs.length === 0 ? (
                <tr>
                  <td colSpan={8} className="py-8 px-4 text-center text-[#6E665B]">
                    {runsLoading ? 'Loading recent runs…' : 'No runs match the current filter.'}
                  </td>
                </tr>
              ) : (
                runs.map((r) => {
                  const statusColor =
                    r.status === 'ready'
                      ? 'bg-[#E8EFE3] text-[#28513B] border-[#35674C]/30'
                      : r.status === 'failed' || r.status === 'refunded'
                        ? 'bg-[#F8EAE6] text-[#844539] border-[#A45E50]/35'
                        : 'bg-[#F5EBD6] text-[#6B501E] border-[#B8965A]/45';
                  return (
                    <tr key={r.id} className="hover:bg-[#FAF7F2]/80">
                      <td className="py-2.5 px-4 max-w-[240px]">
                        <p className="font-semibold text-[#3D3830] truncate">
                          {r.subject_label || r.canonical_subject_key}
                        </p>
                        <p className="font-mono text-[11px] text-[#6E665B] truncate">
                          {r.error_code ? `${r.error_code} · ` : ''}
                          {r.canonical_subject_key}
                        </p>
                      </td>
                      <td className="py-2.5 px-3 capitalize text-[#3D3830]">{r.scope}</td>
                      <td className="py-2.5 px-3">
                        <span
                          className={`inline-flex items-center rounded-md border px-2 py-0.5 text-[11px] font-semibold ${statusColor}`}
                        >
                          {r.status}
                        </span>
                        {r.retry_triggered && (
                          <span className="ml-1 font-mono text-[10px] text-[#6B501E]">
                            (2 att.)
                          </span>
                        )}
                      </td>
                      <td className="py-2.5 px-3 font-mono text-[11px] text-[#5C5449]">
                        <div className="truncate max-w-[160px]">{r.model_used || '—'}</div>
                        <div>
                          {r.finish_reason ? `finish: ${r.finish_reason}` : r.stage_reached || '—'}
                        </div>
                      </td>
                      <td className="py-2.5 px-3 text-right font-mono tabular-nums text-[#3D3830]">
                        {r.total_tokens || 0}
                        {r.reasoning_tokens > 0 && (
                          <div className="text-[10px] text-[#6E665B]">
                            r:{r.reasoning_tokens}
                          </div>
                        )}
                      </td>
                      <td className="py-2.5 px-3 text-right font-mono tabular-nums text-[#3D3830]">
                        {formatUsd(r.actual_cost_usd)}
                      </td>
                      <td className="py-2.5 px-3 text-[11px] text-[#5C5449] whitespace-nowrap">
                        {new Date(r.created_at).toLocaleString(undefined, {
                          month: 'short',
                          day: 'numeric',
                          hour: '2-digit',
                          minute: '2-digit',
                        })}
                      </td>
                      <td className="py-2.5 px-4 text-right">
                        <button
                          type="button"
                          onClick={() => setSelectedInspectId(r.id)}
                          className="min-h-[34px] inline-flex items-center gap-1 rounded-lg border border-[#3D3830]/18 bg-[#FAF7F2] px-2.5 py-1 text-[11px] font-semibold text-[#3D3830] hover:bg-[#EFE7DA] transition-colors cursor-pointer whitespace-nowrap"
                        >
                          <Eye className="h-3 w-3" aria-hidden="true" />
                          <span>Inspect</span>
                        </button>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </section>

      {selectedInspectId && (
        <WhatItMeansInspectorView
          interpretationId={selectedInspectId}
          getAccessToken={getAccessToken}
          onClose={() => {
            setSelectedInspectId(null);
            if (typeof window !== 'undefined' && window.location.search.includes('inspect=')) {
              const url = new URL(window.location.href);
              url.searchParams.delete('inspect');
              window.history.replaceState({}, '', url.toString());
            }
          }}
        />
      )}
    </div>
  );
};

export default AdminWhatItMeansManager;
