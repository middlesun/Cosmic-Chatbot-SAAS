import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeftRight,
  Check,
  ChevronDown,
  ChevronRight,
  Copy,
  Cpu,
  Database,
  Download,
  FlaskConical,
  History,
  Play,
  RefreshCw,
  RotateCcw,
  Save,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
  Upload,
} from 'lucide-react';
import CustomSelect from '../app/CustomSelect';
import type { ModelChoiceOption } from './PromptLibraryManager';
import V2ChartEngineLaboratory from './V2ChartEngineLaboratory';
import AdminCiDataDownloader from './AdminCiDataDownloader';
import { DEFAULT_OPENROUTER_MODEL } from '../../lib/modelDefaults';

export type AstrologyProviderOptionId =
  | 'freeastrologyapi'
  | 'freeastroapi'
  | 'astroway'
  | 'astrology_api_io';

export interface AstrologyProviderRuntimeInfo {
  id: AstrologyProviderOptionId;
  label: string;
  envKeyName: string;
  baseUrl: string;
  status: 'production_default' | 'poc_adapter_ready' | 'pending_poc';
  supportsSwitch: boolean;
  summary: string;
  envConfigured: boolean;
}

export interface BirthChartConversionConfigState {
  astrology_provider: AstrologyProviderOptionId;
  observation_point: 'geocentric' | 'topocentric';
  ayanamsha: 'lahiri';
  western_house_system: 'Placidus' | 'Whole Sign';
  fetch_api_shadbala: boolean;
  fetch_api_western_planets: boolean;
  methodology_version: number;
  narrative_kernel_enabled: boolean;
  narrative_kernel_model_id: string | null;
  narrative_kernel_temperature: number;
  narrative_kernel_max_tokens: number;
  insights_investigation_enabled: boolean;
  insights_investigation_model_id: string | null;
  insights_investigation_temperature: number;
  insights_investigation_max_tokens: number;
  insights_understanding_enabled: boolean;
  insights_understanding_model_id: string | null;
  insights_understanding_temperature: number;
  insights_understanding_max_tokens: number;
  include_validated_yogas_limit: number;
  include_suppressed_yogas_limit: number;
  include_doshas_limit: number;
}

interface PromptsState {
  natal_narrative_kernel_system_prompt: string;
  natal_narrative_kernel_user_prompt: string;
  insights_investigation_system_prompt: string;
  insights_investigation_user_prompt: string;
  insights_understanding_system_prompt: string;
  insights_understanding_user_prompt: string;
}

interface MethodologyVersionSnapshot {
  versionId: string;
  methodology_version: number;
  savedAt: string;
  savedBy: string | null;
  label: string;
  configSnapshot: BirthChartConversionConfigState;
  promptOverridesSnapshot: Partial<PromptsState>;
}

interface DryRunProfileSummaryItem {
  id: string;
  name: string;
  short_name?: string | null;
  is_default?: boolean;
  birth_date?: string | null;
  birth_time?: string | null;
  birth_city?: string | null;
  birth_country?: string | null;
  is_activated?: boolean | null;
  natal_dossier_version?: number | null;
}

interface StageTelemetryView {
  model: string;
  promptTokens: number;
  completionTokens: number;
  totalTokens: number;
  actualCostUsd: number | null;
  latencyMs: number;
  generatedBy: 'llm' | 'deterministic_fallback';
}

interface DryRunInvestigationItem {
  id: string;
  title: string;
  category: string;
  involvedPlanets: string[];
  citedFactRefs: string[];
  qualificationNotes: string;
  mitigatingConditions: string[];
  verificationStatus: 'verified_deterministic' | 'ai_investigated' | 'rejected_fact_mismatch';
  rejectionReason?: string | null;
}

interface DryRunVariantResult {
  ok: boolean;
  label: string;
  mode: 'active' | 'version' | 'draft';
  methodology_version: number;
  error?: string;
  layer_a_summary?: {
    ascendant_sign: string;
    lagnesh: string;
    fact_count: number;
    validated_yogas_count: number;
    suppressed_yogas_count: number;
    doshas_count: number;
  };
  stage1_findings?: {
    verified: DryRunInvestigationItem[];
    rejected: DryRunInvestigationItem[];
    verification_summary: {
      total_checked: number;
      verified_deterministic: number;
      ai_investigated: number;
      rejected_count: number;
      latency_ms: number;
    } | null;
  };
  insights_bundle?: {
    chart_at_a_glance: string;
    natural_strengths: Array<{ id: string; title: string; summary: string; citedFactRefs: string[] }>;
    areas_to_navigate: Array<{
      id: string;
      title: string;
      summary: string;
      safeguard: string;
      citedFactRefs: string[];
    }>;
    navamsa_summary: string;
    life_areas: {
      career: string;
      wealth: string;
      relationships: string;
      health_and_mind: string;
      growth_and_relocation: string;
    };
    final_synthesis: string;
  } | null;
  stage2_verification?: {
    passed: boolean;
    checkedCount: number;
    strippedClaimsCount: number;
    strippedDetails: string[];
    latencyMs: number;
  } | null;
  investigation_model?: string | null;
  understanding_model?: string | null;
  cost_telemetry?: {
    stage1?: StageTelemetryView | null;
    stage2?: StageTelemetryView | null;
    totalTokens: number;
    totalActualCostUsd: number | null;
    totalLatencyMs: number;
  } | null;
}

interface DryRunResponsePayload {
  ok: boolean;
  readOnly: boolean;
  profileSummary: {
    id: string;
    name: string;
    birthDate: string;
    birthPlace: string;
    source: 'built_in_sample' | 'profile_readonly';
  };
  variantA: DryRunVariantResult;
  variantB: DryRunVariantResult | null;
}

interface AdminBirthChartCompilerProps {
  getAccessToken: () => Promise<string | null>;
  modelOptions?: ModelChoiceOption[];
  onSaved?: () => void;
  compact?: boolean;
}

const MAX_PROMPT_CHARS = 32000;

const EMPTY_PROMPTS: PromptsState = {
  natal_narrative_kernel_system_prompt: '',
  natal_narrative_kernel_user_prompt: '',
  insights_investigation_system_prompt: '',
  insights_investigation_user_prompt: '',
  insights_understanding_system_prompt: '',
  insights_understanding_user_prompt: '',
};

function approxTokens(text: string): number {
  const len = (text || '').trim().length;
  return len === 0 ? 0 : Math.ceil(len / 4);
}

function formatCostUsd(cost: number | null | undefined): string {
  if (typeof cost !== 'number' || !Number.isFinite(cost)) {
    return 'Unreported by provider';
  }
  return `$${cost.toFixed(cost < 0.01 ? 5 : 4)}`;
}

function formatShortDate(iso: string): string {
  try {
    const d = new Date(iso);
    if (Number.isNaN(d.getTime())) return iso;
    return d.toLocaleString(undefined, {
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  } catch {
    return iso;
  }
}

const AdminBirthChartCompiler: React.FC<AdminBirthChartCompilerProps> = ({
  getAccessToken,
  modelOptions = [],
  onSaved,
  compact = false,
}) => {
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [resetting, setResetting] = useState(false);
  const [rollingBack, setRollingBack] = useState(false);
  const [exporting, setExporting] = useState(false);
  const [importing, setImporting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<string | null>(null);

  const [config, setConfig] = useState<BirthChartConversionConfigState | null>(null);
  const [providers, setProviders] = useState<AstrologyProviderRuntimeInfo[]>([]);
  const [prompts, setPrompts] = useState<PromptsState>(EMPTY_PROMPTS);
  const [promptDefaults, setPromptDefaults] = useState<PromptsState>(EMPTY_PROMPTS);
  const [versions, setVersions] = useState<MethodologyVersionSnapshot[]>([]);
  const [selectedRollbackVersionId, setSelectedRollbackVersionId] = useState<string>('');
  const [confirmRollbackId, setConfirmRollbackId] = useState<string | null>(null);
  const [changeNote, setChangeNote] = useState<string>('');

  const [utilityModel, setUtilityModel] = useState<string>(DEFAULT_OPENROUTER_MODEL);
  const [consultationModel, setConsultationModel] = useState<string>(DEFAULT_OPENROUTER_MODEL);

  const [activeStudioTab, setActiveStudioTab] = useState<'stage1' | 'stage2' | 'legacy'>('stage1');
  const [showImportPanel, setShowImportPanel] = useState(false);
  const [importJsonText, setImportJsonText] = useState('');
  const [importLabel, setImportLabel] = useState('');
  const importFileRef = useRef<HTMLInputElement | null>(null);

  const [runningPoc, setRunningPoc] = useState(false);
  const [pocError, setPocError] = useState<string | null>(null);
  const [pocReport, setPocReport] = useState<Record<string, unknown> | null>(null);
  const [copiedPocJson, setCopiedPocJson] = useState(false);

  // Side-by-side Dry-Run state
  const [dryRunProfiles, setDryRunProfiles] = useState<DryRunProfileSummaryItem[]>([]);
  const [loadingProfiles, setLoadingProfiles] = useState(false);
  const [selectedProfileId, setSelectedProfileId] = useState<string>('__sample_fixture__');
  const [variantASelection, setVariantASelection] = useState<string>('active');
  const [variantBSelection, setVariantBSelection] = useState<string>('draft');
  const [runningDryRun, setRunningDryRun] = useState(false);
  const [dryRunError, setDryRunError] = useState<string | null>(null);
  const [dryRunResult, setDryRunResult] = useState<DryRunResponsePayload | null>(null);

  const applyStudioResponse = useCallback((data: Record<string, unknown>) => {
    if (data.config && typeof data.config === 'object') {
      setConfig(data.config as BirthChartConversionConfigState);
    }
    if (Array.isArray(data.providers)) {
      setProviders(data.providers as AstrologyProviderRuntimeInfo[]);
    }
    if (data.prompts && typeof data.prompts === 'object') {
      const p = data.prompts as Record<string, unknown>;
      setPrompts({
        natal_narrative_kernel_system_prompt: String(p.natal_narrative_kernel_system_prompt || ''),
        natal_narrative_kernel_user_prompt: String(p.natal_narrative_kernel_user_prompt || ''),
        insights_investigation_system_prompt: String(
          p.insights_investigation_system_prompt || ''
        ),
        insights_investigation_user_prompt: String(p.insights_investigation_user_prompt || ''),
        insights_understanding_system_prompt: String(
          p.insights_understanding_system_prompt || ''
        ),
        insights_understanding_user_prompt: String(p.insights_understanding_user_prompt || ''),
      });
    }
    if (data.promptDefaults && typeof data.promptDefaults === 'object') {
      const pd = data.promptDefaults as Record<string, unknown>;
      setPromptDefaults({
        natal_narrative_kernel_system_prompt: String(pd.natal_narrative_kernel_system_prompt || ''),
        natal_narrative_kernel_user_prompt: String(pd.natal_narrative_kernel_user_prompt || ''),
        insights_investigation_system_prompt: String(
          pd.insights_investigation_system_prompt || ''
        ),
        insights_investigation_user_prompt: String(pd.insights_investigation_user_prompt || ''),
        insights_understanding_system_prompt: String(
          pd.insights_understanding_system_prompt || ''
        ),
        insights_understanding_user_prompt: String(pd.insights_understanding_user_prompt || ''),
      });
    }
    if (Array.isArray(data.versions)) {
      const list = data.versions as MethodologyVersionSnapshot[];
      setVersions(list);
      setSelectedRollbackVersionId((prev) =>
        prev && list.some((v) => v.versionId === prev) ? prev : list[0]?.versionId || ''
      );
    }
    if (typeof data.utilityModel === 'string' && data.utilityModel) {
      setUtilityModel(data.utilityModel);
    }
    if (typeof data.consultationModel === 'string' && data.consultationModel) {
      setConsultationModel(data.consultationModel);
    }
  }, []);

  const loadDryRunProfiles = useCallback(async () => {
    setLoadingProfiles(true);
    try {
      const token = await getAccessToken();
      const res = await fetch('/api/admin/settings/birth-chart/profiles', {
        headers: { Authorization: `Bearer ${token}` },
      });
      const data = await res.json();
      if (res.ok && Array.isArray(data.profiles)) {
        setDryRunProfiles(data.profiles as DryRunProfileSummaryItem[]);
      }
    } catch {
      // Non-fatal: built-in sample fixture remains selectable
    } finally {
      setLoadingProfiles(false);
    }
  }, [getAccessToken]);

  const loadSettings = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const token = await getAccessToken();
      const res = await fetch('/api/admin/settings/birth-chart', {
        headers: { Authorization: `Bearer ${token}` },
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to load birth chart compiler settings');
      applyStudioResponse(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load birth chart settings');
    } finally {
      setLoading(false);
    }
  }, [applyStudioResponse, getAccessToken]);

  useEffect(() => {
    void loadSettings();
    void loadDryRunProfiles();
  }, [loadSettings, loadDryRunProfiles]);

  const stage1ModelDropdownOptions = useMemo(() => {
    return [
      {
        value: '__inherit__',
        label: `Inherit Consultation Model (${consultationModel})`,
        description: 'Configured in Admin → AI Settings',
      },
      ...modelOptions
        .filter((m) => m.value)
        .map((m) => ({
          value: m.value,
          label: m.label,
          description: m.description,
        })),
    ];
  }, [modelOptions, consultationModel]);

  const utilityModelDropdownOptions = useMemo(() => {
    return [
      {
        value: '__inherit__',
        label: `Inherit Utility Model (${utilityModel})`,
        description: 'Configured in Admin → AI Settings',
      },
      ...modelOptions
        .filter((m) => m.value)
        .map((m) => ({
          value: m.value,
          label: m.label,
          description: m.description,
        })),
    ];
  }, [modelOptions, utilityModel]);

  const handleSave = async () => {
    if (!config) return;
    setSaving(true);
    setError(null);
    setFeedback(null);
    try {
      const token = await getAccessToken();
      const res = await fetch('/api/admin/settings/birth-chart', {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          config,
          ...prompts,
          ...(changeNote.trim() ? { changeNote: changeNote.trim() } : {}),
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to save birth chart settings');

      applyStudioResponse(data);
      setChangeNote('');
      setFeedback(
        data.methodologyBumped
          ? `Settings saved and methodology bumped to v${data.config?.methodology_version || config.methodology_version}. Older cached profiles will refresh lazily on next visit.`
          : 'Birth chart settings saved.'
      );
      onSaved?.();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Save failed');
    } finally {
      setSaving(false);
    }
  };

  const handleReset = async (
    scope:
      | 'all'
      | 'config'
      | 'system_prompt'
      | 'user_prompt'
      | 'insights_investigation_prompts'
      | 'insights_understanding_prompts'
  ) => {
    setResetting(true);
    setError(null);
    setFeedback(null);
    try {
      const token = await getAccessToken();
      const res = await fetch('/api/admin/settings/birth-chart/reset', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ scope }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Reset failed');

      applyStudioResponse(data);
      setFeedback(
        scope === 'all'
          ? 'All birth chart conversion settings and prompts restored to Code Defaults.'
          : 'Selected setting restored to Code Default.'
      );
      onSaved?.();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to reset birth chart settings');
    } finally {
      setResetting(false);
    }
  };

  const handleRollback = async (versionId: string) => {
    if (!versionId) return;
    setRollingBack(true);
    setError(null);
    setFeedback(null);
    try {
      const token = await getAccessToken();
      const res = await fetch('/api/admin/settings/birth-chart/rollback', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ versionId }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Rollback failed');

      applyStudioResponse(data);
      setConfirmRollbackId(null);
      setFeedback(
        `Rolled back to snapshot v${data.restoredFromVersion} and bumped active methodology to v${data.config?.methodology_version}.`
      );
      onSaved?.();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to rollback methodology snapshot');
    } finally {
      setRollingBack(false);
    }
  };

  const handleExportMethodology = async () => {
    setExporting(true);
    setError(null);
    try {
      const token = await getAccessToken();
      const res = await fetch('/api/admin/settings/birth-chart/export', {
        headers: { Authorization: `Bearer ${token}` },
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Export failed');

      const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `cosmic-insights-methodology-v${data.methodology_version || config?.methodology_version || 1}.json`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(url);
      setFeedback('Exported methodology bundle JSON.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Export failed');
    } finally {
      setExporting(false);
    }
  };

  const handleImportFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setImportJsonText(reader.result);
      }
    };
    reader.readAsText(file);
  };

  const handleImportSubmit = async () => {
    if (!importJsonText.trim()) {
      setError('Paste or upload a valid cosmic_insights_methodology_v1 JSON bundle first.');
      return;
    }
    let parsed: Record<string, unknown>;
    try {
      parsed = JSON.parse(importJsonText) as Record<string, unknown>;
    } catch {
      setError('Invalid JSON syntax in import bundle.');
      return;
    }

    setImporting(true);
    setError(null);
    setFeedback(null);
    try {
      const token = await getAccessToken();
      const res = await fetch('/api/admin/settings/birth-chart/import', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          ...parsed,
          ...(importLabel.trim() ? { label: importLabel.trim() } : {}),
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Methodology import failed');

      applyStudioResponse(data);
      setShowImportPanel(false);
      setImportJsonText('');
      setImportLabel('');
      const warnSuffix =
        Array.isArray(data.warnings) && data.warnings.length > 0
          ? ` Warnings: ${data.warnings.join(' ')}`
          : '';
      setFeedback(
        `Imported methodology bundle as v${data.config?.methodology_version}.${warnSuffix}`
      );
      onSaved?.();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Import failed');
    } finally {
      setImporting(false);
    }
  };

  const buildDryRunVariantPayload = (selection: string) => {
    if (selection === 'none') return null;
    if (selection === 'active') {
      return { mode: 'active' as const };
    }
    if (selection === 'draft') {
      return {
        mode: 'draft' as const,
        label: `Current Draft (v${config?.methodology_version || 1})`,
        config: config || undefined,
        prompts,
      };
    }
    if (selection.startsWith('version:')) {
      return {
        mode: 'version' as const,
        versionId: selection.slice('version:'.length),
      };
    }
    return { mode: 'active' as const };
  };

  const handleRunDryRun = async () => {
    if (!config) return;
    setRunningDryRun(true);
    setDryRunError(null);
    try {
      const variantA = buildDryRunVariantPayload(variantASelection) || { mode: 'active' as const };
      const variantB = buildDryRunVariantPayload(variantBSelection);
      const token = await getAccessToken();
      const res = await fetch('/api/admin/settings/birth-chart/dry-run', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          profileId: selectedProfileId || '__sample_fixture__',
          variantA,
          variantB,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Dry-run execution failed');
      setDryRunResult(data as DryRunResponsePayload);
    } catch (err) {
      setDryRunError(err instanceof Error ? err.message : 'Dry-run execution failed');
    } finally {
      setRunningDryRun(false);
    }
  };

  const handleRunPocBenchmark = async () => {
    setRunningPoc(true);
    setPocError(null);
    setCopiedPocJson(false);
    try {
      const token = await getAccessToken();
      const res = await fetch('/api/admin/settings/birth-chart/poc-benchmark', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to run FreeAstroAPI PoC benchmark');
      setPocReport(data.report || null);
    } catch (err) {
      setPocError(err instanceof Error ? err.message : 'Benchmark execution failed');
    } finally {
      setRunningPoc(false);
    }
  };

  const handleCopyPocJson = async () => {
    if (!pocReport) return;
    try {
      await navigator.clipboard.writeText(JSON.stringify(pocReport, null, 2));
      setCopiedPocJson(true);
      window.setTimeout(() => setCopiedPocJson(false), 2000);
    } catch {
      setPocError('Unable to copy JSON to clipboard; use Download JSON instead.');
    }
  };

  const handleDownloadPocJson = () => {
    if (!pocReport) return;
    const blob = new Blob([JSON.stringify(pocReport, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `freeastroapi-poc-report-${new Date().toISOString().slice(0, 10)}.json`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  if (loading || !config) {
    return (
      <div className="rounded-3xl border border-[#3D3830]/12 bg-[#FDFBF7] p-8 text-center text-sm text-[#8B8275]">
        Loading Birth Chart Conversion &amp; Dual-Stage Insights Studio...
      </div>
    );
  }

  const isCustomPrompt = (key: keyof PromptsState): boolean =>
    Boolean(promptDefaults[key]) && prompts[key].trim() !== promptDefaults[key].trim();

  const rollbackOptions = versions.map((v) => ({
    value: v.versionId,
    label: `v${v.methodology_version} · ${v.label}`,
    description: `${formatShortDate(v.savedAt)}${v.savedBy ? ` · ${v.savedBy}` : ''}`,
  }));

  const dryRunProfileOptions = [
    {
      value: '__sample_fixture__',
      label: 'Built-in Sample Vedic Chart (1988 New Delhi)',
      description: 'Deterministic offline fixture · zero database reads',
    },
    ...dryRunProfiles.map((p) => ({
      value: p.id,
      label: `${p.name}${p.short_name ? ` (${p.short_name})` : ''}`,
      description: `${p.birth_date || '—'} · ${[p.birth_city, p.birth_country].filter(Boolean).join(', ') || '—'} · Dossier v${p.natal_dossier_version ?? 0}`,
    })),
  ];

  const variantDropdownOptions = [
    {
      value: 'active',
      label: `Active Published Config (v${config.methodology_version})`,
      description: 'Currently persisted platform methodology',
    },
    {
      value: 'draft',
      label: `Current Unsaved Draft (v${config.methodology_version})`,
      description: 'Live prompt text & parameters in the editors below',
    },
    ...versions.map((v) => ({
      value: `version:${v.versionId}`,
      label: `Snapshot v${v.methodology_version} · ${v.label}`,
      description: formatShortDate(v.savedAt),
    })),
  ];

  const variantBOptions = [
    {
      value: 'none',
      label: 'None (Single Variant Run)',
      description: 'Run Variant A only',
    },
    ...variantDropdownOptions,
  ];

  return (
    <div className="space-y-6">
      {/* Studio Header */}
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          {!compact && (
            <h2 className="font-cc-display text-2xl font-medium text-[#3D3830]">
              Birth Chart Conversion &amp; Chart Insights Studio
            </h2>
          )}
          <p className="text-xs text-[#5C5449] mt-0.5 max-w-3xl">
            Governs raw ephemeris fetch, deterministic Layer A v3 compilation, and the Dual-Stage
            Grounded Insights Pipeline (Stage 1 Chart Investigation + Gate 1 &rarr; Stage 2 Consumer
            Understanding + Gate 2).
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            disabled={loading}
            onClick={() => void loadSettings()}
            className="inline-flex items-center gap-1.5 rounded-full border border-[#3D3830]/15 bg-[#FDFBF7] px-3.5 py-1.5 text-xs font-medium text-[#5C5449] hover:text-[#3D3830] hover:bg-[#F1ECE3] transition-colors cursor-pointer whitespace-nowrap shrink-0"
          >
            <RefreshCw className="h-3.5 w-3.5" />
            <span>Reload</span>
          </button>
          <button
            type="button"
            disabled={resetting || saving}
            onClick={() => void handleReset('all')}
            className="inline-flex items-center gap-1.5 rounded-full border border-[#3D3830]/15 bg-[#FAF7F2] px-3.5 py-1.5 text-xs font-medium text-[#5C5449] hover:text-[#3D3830] hover:bg-[#F1ECE3] transition-colors cursor-pointer whitespace-nowrap shrink-0"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            <span>Reset All Defaults</span>
          </button>
          <button
            type="button"
            disabled={saving || resetting}
            onClick={() => void handleSave()}
            className="inline-flex items-center gap-1.5 rounded-full bg-[#4A453D] px-4 py-1.5 text-xs font-medium text-[#FAF7F2] hover:bg-[#38342E] disabled:opacity-50 transition-colors cursor-pointer whitespace-nowrap shrink-0"
          >
            <Save className="h-3.5 w-3.5" />
            <span>{saving ? 'Saving...' : 'Save Studio Settings'}</span>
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

      {/* Methodology Version, Rollback, Export & Import Bar */}
      <section className="rounded-3xl border border-[#3D3830]/12 bg-[#FDFBF7] p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="space-y-0.5">
            <div className="flex flex-wrap items-center gap-2.5 text-sm font-medium text-[#3D3830]">
              <History className="h-4 w-4 text-[#B8965A]" />
              <span>Methodology Version</span>
              <span className="font-mono text-xs font-semibold tabular-nums text-[#3D3830]">
                v{config.methodology_version}
              </span>
              <span className="text-xs font-normal text-[#8B8275]">
                &middot; Auto-bumps on prompt or parameter changes
              </span>
            </div>
            <p className="text-[11px] text-[#8B8275]">
              Bumping methodology version marks older saved profile dossiers lazily stale without running background mass backfills.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <button
              type="button"
              disabled={exporting}
              onClick={() => void handleExportMethodology()}
              className="inline-flex items-center gap-1.5 rounded-full border border-[#3D3830]/15 bg-[#FAF7F2] px-3.5 py-1.5 text-xs font-medium text-[#5C5449] hover:text-[#3D3830] hover:bg-[#F1ECE3] transition-colors cursor-pointer whitespace-nowrap shrink-0"
            >
              <Download className="h-3.5 w-3.5" />
              <span>{exporting ? 'Exporting...' : 'Export JSON'}</span>
            </button>
            <button
              type="button"
              onClick={() => setShowImportPanel((v) => !v)}
              className="inline-flex items-center gap-1.5 rounded-full border border-[#3D3830]/15 bg-[#FAF7F2] px-3.5 py-1.5 text-xs font-medium text-[#5C5449] hover:text-[#3D3830] hover:bg-[#F1ECE3] transition-colors cursor-pointer whitespace-nowrap shrink-0"
            >
              <Upload className="h-3.5 w-3.5" />
              <span>Import JSON</span>
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-3 pt-1 border-t border-[#3D3830]/10">
          <div className="lg:col-span-5 space-y-1">
            <label className="block text-[11px] font-medium text-[#5C5449]">
              Optional Change Note for Next Save
            </label>
            <input
              type="text"
              maxLength={140}
              value={changeNote}
              onChange={(e) => setChangeNote(e.target.value)}
              placeholder={`e.g. Tightened Stage 1 Neecha Bhanga criteria`}
              className="w-full rounded-xl border border-[#3D3830]/15 bg-[#FAF7F2] px-3 py-2 text-xs text-[#3D3830] placeholder:text-[#8B8275]/70 focus:border-[#3D3830]/35 focus:outline-none"
            />
          </div>

          <div className="lg:col-span-7 space-y-1">
            <label className="block text-[11px] font-medium text-[#5C5449]">
              Saved Methodology Snapshots ({versions.length})
            </label>
            {versions.length === 0 ? (
              <div className="rounded-xl border border-dashed border-[#3D3830]/15 bg-[#FAF7F2] px-3 py-2 text-xs text-[#8B8275]">
                No snapshots archived yet. Saving any prompt or Stage 1/2 change records a restore point automatically.
              </div>
            ) : (
              <div className="flex flex-wrap sm:flex-nowrap items-center gap-2">
                <div className="min-w-0 flex-1">
                  <CustomSelect
                    value={selectedRollbackVersionId}
                    onChange={(val) => {
                      setSelectedRollbackVersionId(val);
                      setConfirmRollbackId(null);
                    }}
                    ariaLabel="Methodology snapshot history"
                    surface="canvas"
                    className="w-full"
                    options={rollbackOptions}
                  />
                </div>
                {confirmRollbackId === selectedRollbackVersionId ? (
                  <div className="flex items-center gap-1.5 shrink-0">
                    <button
                      type="button"
                      disabled={rollingBack}
                      onClick={() => void handleRollback(selectedRollbackVersionId)}
                      className="rounded-full bg-[#7A3E36] px-3.5 py-1.5 text-xs font-medium text-[#FAF7F2] hover:bg-[#63312A] disabled:opacity-50 cursor-pointer whitespace-nowrap shrink-0"
                    >
                      {rollingBack ? 'Restoring...' : 'Confirm Rollback'}
                    </button>
                    <button
                      type="button"
                      disabled={rollingBack}
                      onClick={() => setConfirmRollbackId(null)}
                      className="rounded-full border border-[#3D3830]/15 bg-[#FAF7F2] px-3 py-1.5 text-xs text-[#5C5449] cursor-pointer whitespace-nowrap shrink-0"
                    >
                      Cancel
                    </button>
                  </div>
                ) : (
                  <button
                    type="button"
                    disabled={!selectedRollbackVersionId || rollingBack}
                    onClick={() => setConfirmRollbackId(selectedRollbackVersionId)}
                    className="inline-flex items-center gap-1.5 rounded-full border border-[#3D3830]/15 bg-[#FAF7F2] px-3.5 py-2 text-xs font-medium text-[#3D3830] hover:bg-[#F1ECE3] disabled:opacity-45 cursor-pointer whitespace-nowrap shrink-0"
                  >
                    <RotateCcw className="h-3.5 w-3.5" />
                    <span>Rollback</span>
                  </button>
                )}
              </div>
            )}
          </div>
        </div>

        {showImportPanel && (
          <div className="rounded-2xl border border-[#3D3830]/15 bg-[#FAF7F2] p-4 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="text-xs font-medium text-[#3D3830]">
                Import Methodology Bundle (<span className="font-mono">cosmic_insights_methodology_v1</span>)
              </p>
              <div className="flex items-center gap-2">
                <input
                  ref={importFileRef}
                  type="file"
                  accept="application/json,.json"
                  onChange={handleImportFileChange}
                  className="hidden"
                />
                <button
                  type="button"
                  onClick={() => importFileRef.current?.click()}
                  className="rounded-full border border-[#3D3830]/15 bg-[#FDFBF7] px-3 py-1 text-[11px] font-medium text-[#5C5449] hover:text-[#3D3830] cursor-pointer whitespace-nowrap shrink-0"
                >
                  Choose .json File
                </button>
              </div>
            </div>
            <input
              type="text"
              maxLength={120}
              value={importLabel}
              onChange={(e) => setImportLabel(e.target.value)}
              placeholder="Optional snapshot label for imported version"
              className="w-full rounded-xl border border-[#3D3830]/15 bg-[#FDFBF7] px-3 py-2 text-xs text-[#3D3830] focus:outline-none"
            />
            <textarea
              rows={6}
              value={importJsonText}
              onChange={(e) => setImportJsonText(e.target.value)}
              placeholder='Paste exported JSON starting with { "schema": "cosmic_insights_methodology_v1", ... }'
              className="w-full rounded-xl border border-[#3D3830]/15 bg-[#FDFBF7] p-3 font-mono text-[11px] text-[#3D3830] focus:outline-none resize-y"
            />
            <div className="flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => setShowImportPanel(false)}
                className="rounded-full border border-[#3D3830]/15 bg-[#FDFBF7] px-3.5 py-1.5 text-xs text-[#5C5449] cursor-pointer whitespace-nowrap shrink-0"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={importing}
                onClick={() => void handleImportSubmit()}
                className="rounded-full bg-[#4A453D] px-4 py-1.5 text-xs font-medium text-[#FAF7F2] hover:bg-[#38342E] disabled:opacity-50 cursor-pointer whitespace-nowrap shrink-0"
              >
                {importing ? 'Importing...' : 'Validate & Apply Import'}
              </button>
            </div>
          </div>
        )}
      </section>

      {/* Pipeline Overview */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
        <div className="rounded-2xl border border-[#3D3830]/12 bg-[#FDFBF7] p-4 space-y-1.5">
          <div className="flex items-center gap-2 text-xs font-semibold text-[#3D3830]">
            <Database className="h-3.5 w-3.5 text-[#8B7355]" />
            <span>1. Ephemeris &amp; Layer A v3</span>
          </div>
          <p className="text-[11px] text-[#5C5449] leading-relaxed">
            Fetches Lahiri longitudes, computes Vargas (<span className="font-mono">D1–D60</span>), KP, Jaimini, Ashtakavarga, Shadbala, and builds the indexed Layer A <span className="font-mono">fact_index</span>.
          </p>
        </div>

        <div className="rounded-2xl border border-[#3D3830]/12 bg-[#FDFBF7] p-4 space-y-1.5">
          <div className="flex items-center gap-2 text-xs font-semibold text-[#3D3830]">
            <Cpu className="h-3.5 w-3.5 text-[#8B7355]" />
            <span>2. Stage 1 Investigation + Gate 1</span>
          </div>
          <p className="text-[11px] text-[#5C5449] leading-relaxed">
            Audits yogas, doshas, hidden weaknesses &amp; contradictions citing <span className="font-mono">factRef</span> keys; Gate 1 rejects sign, house, combustion, and Pancha Mahapurusha mismatches.
          </p>
        </div>

        <div className="rounded-2xl border border-[#3D3830]/12 bg-[#FDFBF7] p-4 space-y-1.5">
          <div className="flex items-center gap-2 text-xs font-semibold text-[#3D3830]">
            <Sparkles className="h-3.5 w-3.5 text-[#B8965A]" />
            <span>3. Stage 2 Understanding + Gate 2</span>
          </div>
          <p className="text-[11px] text-[#5C5449] leading-relaxed">
            Translates verified Stage 1 findings into calm consumer sections; Gate 2 strips fabricated percentages, scalar scores, D9 degrees, and ungrounded placements.
          </p>
        </div>
      </div>

      {/* Admin CI Data Exporter (Micro, Full, Domain Slice, Portable, Dedup JSON) */}
      <AdminCiDataDownloader getAccessToken={getAccessToken} />

      {/* Ephemeris API & Layer A Extraction Limits */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        {/* AstrologyAPI Parameters */}
        <section className="rounded-3xl border border-[#3D3830]/12 bg-[#FDFBF7] p-5 sm:p-6 space-y-4">
          <div className="flex items-center justify-between gap-2">
            <div>
              <h3 className="font-cc-display text-xl font-medium text-[#3D3830]">
                Ephemeris &amp; Layer A Compilation
              </h3>
              <p className="text-xs text-[#8B8275] mt-0.5">
                Applied on new profile creation, chart activation, and dossier refreshes.
              </p>
            </div>
            <button
              type="button"
              disabled={resetting || saving}
              onClick={() => void handleReset('config')}
              className="text-[11px] font-medium text-[#5C5449] hover:text-[#3D3830] hover:underline cursor-pointer whitespace-nowrap shrink-0"
            >
              Reset Config
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <div className="space-y-1.5 sm:col-span-2">
              <label className="block text-xs font-medium text-[#5C5449]">
                Active Ephemeris &amp; Chart API Provider
              </label>
              <CustomSelect
                value={config.astrology_provider || 'freeastrologyapi'}
                onChange={(val) =>
                  setConfig((prev) =>
                    prev
                      ? {
                          ...prev,
                          astrology_provider: val as AstrologyProviderOptionId,
                        }
                      : prev
                  )
                }
                ariaLabel="Active astrology API provider"
                surface="canvas"
                className="w-full"
                options={(providers.length > 0
                  ? providers
                  : [
                      {
                        id: 'freeastrologyapi' as const,
                        label: 'FreeAstrologyAPI (Production Default)',
                        envKeyName: 'FREE_ASTROLOGY_API_KEY',
                        baseUrl: 'https://json.freeastrologyapi.com',
                        status: 'production_default' as const,
                        supportsSwitch: true,
                        summary: 'Default provider',
                        envConfigured: true,
                      },
                      {
                        id: 'freeastroapi' as const,
                        label: 'FreeAstroAPI V2 (French Ephemeris)',
                        envKeyName: 'FREE_ASTRO_API_KEY',
                        baseUrl: 'https://api.freeastroapi.com',
                        status: 'poc_adapter_ready' as const,
                        supportsSwitch: true,
                        summary: 'Evaluation candidate',
                        envConfigured: false,
                      },
                    ]
                ).map((p) => ({
                  value: p.id,
                  label: p.label,
                  disabled: !p.supportsSwitch,
                  hint: p.supportsSwitch
                    ? `${p.envKeyName}: ${p.envConfigured ? 'Configured in server env' : 'Missing in server env'}`
                    : `${p.envKeyName} — Pending PoC evaluation`,
                }))}
              />
            </div>

            <div className="space-y-1.5">
              <label className="block text-xs font-medium text-[#5C5449]">
                Observation Point
              </label>
              <CustomSelect
                value={config.observation_point}
                onChange={(val) =>
                  setConfig((prev) =>
                    prev
                      ? {
                          ...prev,
                          observation_point: val === 'topocentric' ? 'topocentric' : 'geocentric',
                        }
                      : prev
                  )
                }
                ariaLabel="Observation point"
                surface="canvas"
                className="w-full"
                options={[
                  { value: 'geocentric', label: 'Geocentric (Standard)' },
                  { value: 'topocentric', label: 'Topocentric (Observer Surface)' },
                ]}
              />
            </div>

            <div className="space-y-1.5">
              <label className="block text-xs font-medium text-[#5C5449]">
                Vedic Ayanamsha (Math-Locked)
              </label>
              <div className="rounded-xl border border-[#3D3830]/12 bg-[#F1ECE3]/70 px-3 py-2 font-mono text-xs text-[#5C5449]">
                Lahiri (Chitrapaksha)
              </div>
            </div>

            <div className="space-y-1.5 sm:col-span-2">
              <label className="block text-xs font-medium text-[#5C5449]">
                Western API House System
              </label>
              <CustomSelect
                value={config.western_house_system}
                onChange={(val) =>
                  setConfig((prev) =>
                    prev
                      ? {
                          ...prev,
                          western_house_system: val === 'Whole Sign' ? 'Whole Sign' : 'Placidus',
                        }
                      : prev
                  )
                }
                ariaLabel="Western API house system"
                surface="canvas"
                className="w-full"
                options={[
                  { value: 'Placidus', label: 'Placidus (Default)' },
                  { value: 'Whole Sign', label: 'Whole Sign' },
                ]}
              />
            </div>
          </div>

          <div className="divide-y divide-[#3D3830]/10 pt-1">
            <div className="flex items-center justify-between gap-3 py-2.5">
              <div className="min-w-0">
                <p className="text-xs font-medium text-[#3D3830]">
                  Fetch API Shad Bala Summary (<span className="font-mono">/shad-bala/summary</span>)
                </p>
                <p className="text-[11px] text-[#8B8275]">
                  When Off, uses deterministic <span className="font-mono">jyotishMath.ts</span> Shadbala.
                </p>
              </div>
              <button
                type="button"
                role="switch"
                aria-checked={config.fetch_api_shadbala}
                onClick={() =>
                  setConfig((prev) =>
                    prev ? { ...prev, fetch_api_shadbala: !prev.fetch_api_shadbala } : prev
                  )
                }
                className={`relative inline-flex h-5 w-9 shrink-0 items-center rounded-full p-0.5 transition-colors cursor-pointer ${
                  config.fetch_api_shadbala ? 'bg-[#4A453D]' : 'bg-[#D6CEC0]'
                }`}
              >
                <span
                  className={`h-4 w-4 rounded-full bg-[#FDFBF7] shadow-xs transition-transform ${
                    config.fetch_api_shadbala ? 'translate-x-4' : 'translate-x-0'
                  }`}
                />
              </button>
            </div>

            <div className="flex items-center justify-between gap-3 py-2.5">
              <div className="min-w-0">
                <p className="text-xs font-medium text-[#3D3830]">
                  Fetch API Western Tropical Planets (<span className="font-mono">/western/planets</span>)
                </p>
                <p className="text-[11px] text-[#8B8275]">
                  When Off, computes Tropical positions from Lahiri longitudes + Ayanamsha.
                </p>
              </div>
              <button
                type="button"
                role="switch"
                aria-checked={config.fetch_api_western_planets}
                onClick={() =>
                  setConfig((prev) =>
                    prev
                      ? { ...prev, fetch_api_western_planets: !prev.fetch_api_western_planets }
                      : prev
                  )
                }
                className={`relative inline-flex h-5 w-9 shrink-0 items-center rounded-full p-0.5 transition-colors cursor-pointer ${
                  config.fetch_api_western_planets ? 'bg-[#4A453D]' : 'bg-[#D6CEC0]'
                }`}
              >
                <span
                  className={`h-4 w-4 rounded-full bg-[#FDFBF7] shadow-xs transition-transform ${
                    config.fetch_api_western_planets ? 'translate-x-4' : 'translate-x-0'
                  }`}
                />
              </button>
            </div>
          </div>

          {/* Isolated FreeAstroAPI V2 Evaluation Benchmark */}
          {(() => {
            const freeAstroProvider = providers.find((p) => p.id === 'freeastroapi');
            const freeAstroReady = Boolean(freeAstroProvider?.envConfigured);
            const perf = (pocReport?.performanceSummary || null) as Record<string, number> | null;
            const audits = (pocReport?.audits || null) as Record<string, unknown> | null;
            const missing = (audits?.missingRequirementsChecklist || null) as Record<
              string,
              boolean
            > | null;
            const avAudit = (audits?.ashtakavargaAudit || null) as Record<string, unknown> | null;
            const quotaRows = Array.isArray(pocReport?.quotaAndPerformance)
              ? (pocReport?.quotaAndPerformance as Array<Record<string, unknown>>)
              : [];

            return (
              <div className="rounded-2xl border border-[#3D3830]/12 bg-[#FAF7F2] p-4 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <div className="flex items-center gap-1.5 text-xs font-medium text-[#3D3830]">
                      <FlaskConical className="h-3.5 w-3.5 text-[#B8965A]" />
                      <span>Isolated FreeAstroAPI V2 Benchmark (New Delhi 1988)</span>
                    </div>
                    <p className="text-[11px] text-[#8B8275] mt-0.5">
                      Runs documented benchmark endpoints using <span className="font-mono">FREE_ASTRO_API_KEY</span>.
                    </p>
                  </div>
                  <button
                    type="button"
                    disabled={!freeAstroReady || runningPoc}
                    onClick={() => void handleRunPocBenchmark()}
                    className="inline-flex items-center gap-1.5 rounded-full bg-[#4A453D] px-3.5 py-1.5 text-[11px] font-medium text-[#FAF7F2] hover:bg-[#38342E] disabled:opacity-45 transition-colors cursor-pointer whitespace-nowrap shrink-0"
                  >
                    <FlaskConical className="h-3.5 w-3.5" />
                    <span>{runningPoc ? 'Running (~15s)...' : 'Run PoC Benchmark'}</span>
                  </button>
                </div>

                {!freeAstroReady && (
                  <p className="text-[11px] text-[#7A3E36]">
                    <span className="font-mono">FREE_ASTRO_API_KEY</span> is currently unset in server secrets.
                  </p>
                )}

                {pocError && (
                  <div className="rounded-xl border border-[#7A3E36]/25 bg-[#7A3E36]/8 px-3 py-2 text-[11px] text-[#7A3E36]">
                    {pocError}
                  </div>
                )}

                {pocReport && audits && (
                  <div className="space-y-3 border-t border-[#3D3830]/10 pt-3">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="font-mono text-[11px] text-[#3D3830] tabular-nums">
                        {perf
                          ? `${perf.successfulCalls}/${perf.totalCalls} OK · ${(
                              Number(perf.totalLatencyMs || 0) / 1000
                            ).toFixed(1)}s · ${(
                              Number(perf.totalPayloadBytes || 0) / 1024
                            ).toFixed(1)} KB`
                          : 'Completed'}
                      </div>
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => void handleCopyPocJson()}
                          className="inline-flex items-center gap-1 rounded-full border border-[#3D3830]/15 bg-[#FDFBF7] px-2.5 py-1 text-[11px] font-medium text-[#5C5449] hover:text-[#3D3830] cursor-pointer"
                        >
                          {copiedPocJson ? (
                            <Check className="h-3 w-3 text-[#2D6A4F]" />
                          ) : (
                            <Copy className="h-3 w-3" />
                          )}
                          <span>{copiedPocJson ? 'Copied JSON' : 'Copy Full JSON'}</span>
                        </button>
                        <button
                          type="button"
                          onClick={handleDownloadPocJson}
                          className="inline-flex items-center gap-1 rounded-full border border-[#3D3830]/15 bg-[#FDFBF7] px-2.5 py-1 text-[11px] font-medium text-[#5C5449] hover:text-[#3D3830] cursor-pointer"
                        >
                          <Download className="h-3 w-3" />
                          <span>Download JSON</span>
                        </button>
                      </div>
                    </div>

                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-[11px]">
                      <div className="rounded-xl border border-[#3D3830]/10 bg-[#FDFBF7] p-2.5">
                        <div className="text-[#8B8275]">Ashtakavarga SAV</div>
                        <div className="font-mono text-[#3D3830] mt-0.5 tabular-nums">
                          {avAudit?.present
                            ? `${String(avAudit.savTotal ?? '?')} / 337 (${
                                avAudit.totalMatches337 ? 'Match' : 'Mismatch'
                              })`
                            : 'Missing'}
                        </div>
                      </div>
                      <div className="rounded-xl border border-[#3D3830]/10 bg-[#FDFBF7] p-2.5">
                        <div className="text-[#8B8275]">KP &amp; Yogas</div>
                        <div className="font-mono text-[#3D3830] mt-0.5 tabular-nums">
                          Cusps: {String(audits.kpCuspsCount ?? 0)} · Yogas: {String(audits.yogasActiveCount ?? 0)}/{String(audits.yogasCount ?? 0)}
                        </div>
                      </div>
                      <div className="rounded-xl border border-[#3D3830]/10 bg-[#FDFBF7] p-2.5">
                        <div className="text-[#8B8275]">Vargas / Gochar</div>
                        <div className="font-mono text-[#3D3830] mt-0.5 tabular-nums">
                          {Array.isArray(audits.vargasReturnedFromVargasEndpoint)
                            ? audits.vargasReturnedFromVargasEndpoint.length
                            : 0}{' '}
                          vargas · HTTP {String(audits.gocharTimelineStatus ?? '?')}
                        </div>
                      </div>
                      <div className="rounded-xl border border-[#3D3830]/10 bg-[#FDFBF7] p-2.5">
                        <div className="text-[#8B8275]">Classical Gaps</div>
                        <div className="font-mono text-[#3D3830] mt-0.5">
                          {missing
                            ? `Bhava:${missing.bhavabalaPresent ? 'Y' : 'N'} Vimsh:${
                                missing.vimshopakaBalaPresent ? 'Y' : 'N'
                              } Jaim:${missing.jaiminiPresent ? 'Y' : 'N'}`
                            : '—'}
                        </div>
                      </div>
                    </div>

                    <details className="rounded-xl border border-[#3D3830]/10 bg-[#FDFBF7] p-3">
                      <summary className="cursor-pointer text-[11px] font-medium text-[#3D3830]">
                        View Endpoint Calls &amp; Audit Discrepancy JSON
                      </summary>
                      <div className="mt-2 space-y-2">
                        <div className="space-y-1 font-mono text-[10px] text-[#5C5449]">
                          {quotaRows.map((row) => (
                            <div
                              key={String(row.id)}
                              className="flex items-center justify-between gap-2 border-b border-[#3D3830]/6 pb-1"
                            >
                              <span className="truncate">{String(row.endpoint)}</span>
                              <span className="shrink-0 tabular-nums">
                                HTTP {String(row.status)} · {String(row.latencyMs)}ms ·{' '}
                                {(Number(row.payloadBytes || 0) / 1024).toFixed(1)} KB
                              </span>
                            </div>
                          ))}
                        </div>
                        <pre className="max-h-64 overflow-auto rounded-lg bg-[#FAF7F2] p-2.5 font-mono text-[10px] leading-relaxed text-[#3D3830]">
                          {JSON.stringify(audits, null, 2)}
                        </pre>
                      </div>
                    </details>
                  </div>
                )}
              </div>
            );
          })()}
        </section>

        {/* Compact Layer A Context Caps & Stage Runtime Summary */}
        <section className="rounded-3xl border border-[#3D3830]/12 bg-[#FDFBF7] p-5 sm:p-6 space-y-4">
          <div>
            <h3 className="font-cc-display text-xl font-medium text-[#3D3830]">
              Layer A Input Context Caps &amp; Pipeline Overview
            </h3>
            <p className="text-xs text-[#8B8275] mt-0.5">
              Controls how many validated yogas, cosmetic/suppressed yogas, and doshas are injected into Stage 1 (<span className="font-mono">{'{{VERIFIED_LAYER_A_JSON}}'}</span>).
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="block text-[11px] font-medium text-[#5C5449] mb-1">
                Validated Yogas Cap
              </label>
              <input
                type="number"
                min={1}
                max={15}
                value={config.include_validated_yogas_limit}
                onChange={(e) =>
                  setConfig((prev) =>
                    prev
                      ? {
                          ...prev,
                          include_validated_yogas_limit: Number(e.target.value) || 5,
                        }
                      : prev
                  )
                }
                className="w-full rounded-xl border border-[#3D3830]/15 bg-[#FAF7F2] px-3 py-2 font-mono text-xs tabular-nums text-[#3D3830]"
              />
            </div>

            <div>
              <label className="block text-[11px] font-medium text-[#5C5449] mb-1">
                Suppressed Yogas Cap
              </label>
              <input
                type="number"
                min={1}
                max={15}
                value={config.include_suppressed_yogas_limit}
                onChange={(e) =>
                  setConfig((prev) =>
                    prev
                      ? {
                          ...prev,
                          include_suppressed_yogas_limit: Number(e.target.value) || 4,
                        }
                      : prev
                  )
                }
                className="w-full rounded-xl border border-[#3D3830]/15 bg-[#FAF7F2] px-3 py-2 font-mono text-xs tabular-nums text-[#3D3830]"
              />
            </div>

            <div>
              <label className="block text-[11px] font-medium text-[#5C5449] mb-1">
                Doshas &amp; Risks Cap
              </label>
              <input
                type="number"
                min={1}
                max={15}
                value={config.include_doshas_limit}
                onChange={(e) =>
                  setConfig((prev) =>
                    prev
                      ? {
                          ...prev,
                          include_doshas_limit: Number(e.target.value) || 4,
                        }
                      : prev
                  )
                }
                className="w-full rounded-xl border border-[#3D3830]/15 bg-[#FAF7F2] px-3 py-2 font-mono text-xs tabular-nums text-[#3D3830]"
              />
            </div>
          </div>

          <div className="rounded-2xl border border-[#3D3830]/10 bg-[#FAF7F2] divide-y divide-[#3D3830]/10">
            <div className="p-3.5 flex items-center justify-between gap-3">
              <div>
                <div className="text-xs font-medium text-[#3D3830]">
                  Stage 1 · AI Chart Investigation
                </div>
                <div className="font-mono text-[11px] text-[#8B8275] mt-0.5 tabular-nums">
                  {config.insights_investigation_enabled ? 'Enabled' : 'Deterministic Fallback'} ·{' '}
                  {config.insights_investigation_model_id || `Inherit (${consultationModel})`} · T{' '}
                  {config.insights_investigation_temperature} · {config.insights_investigation_max_tokens} tok
                </div>
              </div>
              <button
                type="button"
                onClick={() => setActiveStudioTab('stage1')}
                className="text-[11px] font-medium text-[#4A453D] hover:underline cursor-pointer whitespace-nowrap shrink-0"
              >
                Edit Stage 1
              </button>
            </div>

            <div className="p-3.5 flex items-center justify-between gap-3">
              <div>
                <div className="text-xs font-medium text-[#3D3830]">
                  Stage 2 · Consumer Chart Understanding
                </div>
                <div className="font-mono text-[11px] text-[#8B8275] mt-0.5 tabular-nums">
                  {config.insights_understanding_enabled ? 'Enabled' : 'Deterministic Fallback'} ·{' '}
                  {config.insights_understanding_model_id || `Inherit (${utilityModel})`} · T{' '}
                  {config.insights_understanding_temperature} · {config.insights_understanding_max_tokens} tok
                </div>
              </div>
              <button
                type="button"
                onClick={() => setActiveStudioTab('stage2')}
                className="text-[11px] font-medium text-[#4A453D] hover:underline cursor-pointer whitespace-nowrap shrink-0"
              >
                Edit Stage 2
              </button>
            </div>
          </div>

          <p className="text-[11px] text-[#8B8275] leading-relaxed">
            Deterministic math and Gate 1 / Gate 2 guards always enforce probability-free prose, no scalar life scores, Rahu/Ketu <span className="font-mono">null</span> classical bounds, and D9 Sign/House isolation regardless of model prompt edits.
          </p>
        </section>
      </div>

      {/* Dual-Stage Prompt & Parameter Studio */}
      <section className="rounded-3xl border border-[#3D3830]/12 bg-[#FDFBF7] p-5 sm:p-6 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h3 className="font-cc-display text-xl font-medium text-[#3D3830]">
              Dual-Stage Chart Insights Methodology Studio
            </h3>
            <p className="text-xs text-[#8B8275] mt-0.5">
              Configure independent models, sampling parameters, and grounded extraction prompts for Stage 1 and Stage 2.
            </p>
          </div>

          <div
            role="tablist"
            aria-label="Insights Methodology Stage Tabs"
            className="inline-flex flex-wrap rounded-2xl border border-[#3D3830]/12 bg-[#FAF7F2] p-1 gap-1"
          >
            <button
              type="button"
              role="tab"
              aria-selected={activeStudioTab === 'stage1'}
              onClick={() => setActiveStudioTab('stage1')}
              className={`rounded-xl px-3 py-1.5 text-xs font-medium transition-colors cursor-pointer whitespace-nowrap ${
                activeStudioTab === 'stage1'
                  ? 'bg-[#4A453D] text-[#FAF7F2]'
                  : 'text-[#5C5449] hover:text-[#3D3830]'
              }`}
            >
              Stage 1 · AI Investigation
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={activeStudioTab === 'stage2'}
              onClick={() => setActiveStudioTab('stage2')}
              className={`rounded-xl px-3 py-1.5 text-xs font-medium transition-colors cursor-pointer whitespace-nowrap ${
                activeStudioTab === 'stage2'
                  ? 'bg-[#4A453D] text-[#FAF7F2]'
                  : 'text-[#5C5449] hover:text-[#3D3830]'
              }`}
            >
              Stage 2 · Consumer Understanding
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={activeStudioTab === 'legacy'}
              onClick={() => setActiveStudioTab('legacy')}
              className={`rounded-xl px-3 py-1.5 text-xs font-medium transition-colors cursor-pointer whitespace-nowrap ${
                activeStudioTab === 'legacy'
                  ? 'bg-[#4A453D] text-[#FAF7F2]'
                  : 'text-[#5C5449] hover:text-[#3D3830]'
              }`}
            >
              Legacy Layer B Kernel
            </button>
          </div>
        </div>

        {/* STAGE 1 TAB */}
        {activeStudioTab === 'stage1' && (
          <div className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#3D3830]/12 bg-[#FAF7F2] p-4">
              <div className="min-w-0">
                <p className="text-xs font-medium text-[#3D3830]">
                  Enable Stage 1 AI Chart Investigation (Technical Synthesis)
                </p>
                <p className="text-[11px] text-[#5C5449] mt-0.5">
                  {config.insights_investigation_enabled
                    ? 'On — investigates Yogas, Doshas, Hidden Weaknesses, and Resolved Contradictions referencing Layer A factRef IDs before Gate 1.'
                    : 'Off — skips Stage 1 LLM call and passes deterministic Layer A investigation directly to Stage 2.'}
                </p>
              </div>
              <button
                type="button"
                role="switch"
                aria-checked={config.insights_investigation_enabled}
                onClick={() =>
                  setConfig((prev) =>
                    prev
                      ? {
                          ...prev,
                          insights_investigation_enabled: !prev.insights_investigation_enabled,
                        }
                      : prev
                  )
                }
                className={`relative inline-flex h-6 w-11 shrink-0 items-center rounded-full p-0.5 transition-colors cursor-pointer ${
                  config.insights_investigation_enabled ? 'bg-[#4A453D]' : 'bg-[#D6CEC0]'
                }`}
              >
                <span
                  className={`h-5 w-5 rounded-full bg-[#FDFBF7] shadow-xs transition-transform ${
                    config.insights_investigation_enabled ? 'translate-x-5' : 'translate-x-0'
                  }`}
                />
              </button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-12 gap-3.5">
              <div className="md:col-span-6 space-y-1.5">
                <label className="block text-xs font-medium text-[#5C5449]">
                  Stage 1 Investigation Model Override
                </label>
                <CustomSelect
                  value={config.insights_investigation_model_id || '__inherit__'}
                  onChange={(val) =>
                    setConfig((prev) =>
                      prev
                        ? {
                            ...prev,
                            insights_investigation_model_id: val === '__inherit__' ? null : val,
                          }
                        : prev
                    )
                  }
                  disabled={!config.insights_investigation_enabled}
                  ariaLabel="Stage 1 investigation model"
                  surface="canvas"
                  className="w-full"
                  options={stage1ModelDropdownOptions}
                />
              </div>

              <div className="md:col-span-3 space-y-1.5">
                <label className="block text-xs font-medium text-[#5C5449]">
                  Temperature (0–1)
                </label>
                <input
                  type="number"
                  step="0.05"
                  min={0}
                  max={1}
                  disabled={!config.insights_investigation_enabled}
                  value={config.insights_investigation_temperature}
                  onChange={(e) =>
                    setConfig((prev) =>
                      prev
                        ? {
                            ...prev,
                            insights_investigation_temperature: Number(e.target.value),
                          }
                        : prev
                    )
                  }
                  className="w-full rounded-xl border border-[#3D3830]/15 bg-[#FAF7F2] px-3 py-2 font-mono text-xs tabular-nums text-[#3D3830]"
                />
              </div>

              <div className="md:col-span-3 space-y-1.5">
                <label className="block text-xs font-medium text-[#5C5449]">
                  Max Tokens (400–6000)
                </label>
                <input
                  type="number"
                  min={400}
                  max={6000}
                  step={100}
                  disabled={!config.insights_investigation_enabled}
                  value={config.insights_investigation_max_tokens}
                  onChange={(e) =>
                    setConfig((prev) =>
                      prev
                        ? {
                            ...prev,
                            insights_investigation_max_tokens: Math.min(
                              6000,
                              Math.max(400, Number(e.target.value) || 3200)
                            ),
                          }
                        : prev
                    )
                  }
                  className="w-full rounded-xl border border-[#3D3830]/15 bg-[#FAF7F2] px-3 py-2 font-mono text-xs tabular-nums text-[#3D3830]"
                />
              </div>
            </div>

            {/* Stage 1 System Prompt */}
            <div className="rounded-2xl border border-[#3D3830]/12 bg-[#FAF7F2] p-4 space-y-2.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-2.5">
                  <span className="text-sm font-medium text-[#3D3830]">
                    Stage 1 System Prompt
                  </span>
                  <span
                    className={`text-[11px] font-medium ${
                      isCustomPrompt('insights_investigation_system_prompt')
                        ? 'text-[#7A3E36]'
                        : 'text-[#8B8275]'
                    }`}
                  >
                    {isCustomPrompt('insights_investigation_system_prompt')
                      ? 'Customized override'
                      : 'Code default'}
                  </span>
                </div>
                <div className="flex items-center gap-3">
                  <span className="font-mono text-[11px] tabular-nums text-[#8B8275]">
                    {prompts.insights_investigation_system_prompt.length} / {MAX_PROMPT_CHARS} chars
                    {' · '}~{approxTokens(prompts.insights_investigation_system_prompt)} tok
                  </span>
                  <button
                    type="button"
                    disabled={
                      resetting ||
                      (!isCustomPrompt('insights_investigation_system_prompt') &&
                        !isCustomPrompt('insights_investigation_user_prompt'))
                    }
                    onClick={() => void handleReset('insights_investigation_prompts')}
                    className="inline-flex items-center gap-1 rounded-full border border-[#3D3830]/15 bg-[#FDFBF7] px-3 py-1 text-[11px] font-medium text-[#5C5449] hover:text-[#3D3830] disabled:opacity-40 cursor-pointer whitespace-nowrap shrink-0"
                  >
                    <RotateCcw className="h-3 w-3" />
                    <span>Reset Stage 1 Prompts</span>
                  </button>
                </div>
              </div>

              <textarea
                rows={8}
                maxLength={MAX_PROMPT_CHARS}
                value={prompts.insights_investigation_system_prompt}
                onChange={(e) =>
                  setPrompts((prev) => ({
                    ...prev,
                    insights_investigation_system_prompt: e.target.value.slice(0, MAX_PROMPT_CHARS),
                  }))
                }
                className="w-full rounded-xl border border-[#3D3830]/15 bg-[#FDFBF7] p-3.5 font-mono text-xs leading-relaxed text-[#3D3830] focus:border-[#3D3830]/40 focus:outline-none resize-y"
              />
              <p className="font-mono text-[11px] text-[#8B8275]">
                key: insights_investigation_system_prompt
              </p>
            </div>

            {/* Stage 1 User Prompt */}
            <div className="rounded-2xl border border-[#3D3830]/12 bg-[#FAF7F2] p-4 space-y-2.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-2.5">
                  <span className="text-sm font-medium text-[#3D3830]">
                    Stage 1 User Investigation Template &amp; JSON Schema
                  </span>
                  <span
                    className={`text-[11px] font-medium ${
                      isCustomPrompt('insights_investigation_user_prompt')
                        ? 'text-[#7A3E36]'
                        : 'text-[#8B8275]'
                    }`}
                  >
                    {isCustomPrompt('insights_investigation_user_prompt')
                      ? 'Customized override'
                      : 'Code default'}
                  </span>
                </div>
                <span className="font-mono text-[11px] tabular-nums text-[#8B8275]">
                  {prompts.insights_investigation_user_prompt.length} / {MAX_PROMPT_CHARS} chars
                  {' · '}~{approxTokens(prompts.insights_investigation_user_prompt)} tok
                </span>
              </div>

              <textarea
                rows={12}
                maxLength={MAX_PROMPT_CHARS}
                value={prompts.insights_investigation_user_prompt}
                onChange={(e) =>
                  setPrompts((prev) => ({
                    ...prev,
                    insights_investigation_user_prompt: e.target.value.slice(0, MAX_PROMPT_CHARS),
                  }))
                }
                className="w-full rounded-xl border border-[#3D3830]/15 bg-[#FDFBF7] p-3.5 font-mono text-xs leading-relaxed text-[#3D3830] focus:border-[#3D3830]/40 focus:outline-none resize-y"
              />
              <p className="font-mono text-[11px] text-[#8B8275]">
                key: insights_investigation_user_prompt · placeholder: {'{{VERIFIED_LAYER_A_JSON}}'}
              </p>
            </div>
          </div>
        )}

        {/* STAGE 2 TAB */}
        {activeStudioTab === 'stage2' && (
          <div className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#3D3830]/12 bg-[#FAF7F2] p-4">
              <div className="min-w-0">
                <p className="text-xs font-medium text-[#3D3830]">
                  Enable Stage 2 Consumer Chart Understanding (Plain-English Narrative)
                </p>
                <p className="text-[11px] text-[#5C5449] mt-0.5">
                  {config.insights_understanding_enabled
                    ? 'On — transforms Gate-1 approved investigation items and Layer A into structured consumer cards before Gate 2.'
                    : 'Off — synthesizes consumer cards deterministically from Gate-1 approved findings.'}
                </p>
              </div>
              <button
                type="button"
                role="switch"
                aria-checked={config.insights_understanding_enabled}
                onClick={() =>
                  setConfig((prev) =>
                    prev
                      ? {
                          ...prev,
                          insights_understanding_enabled: !prev.insights_understanding_enabled,
                        }
                      : prev
                  )
                }
                className={`relative inline-flex h-6 w-11 shrink-0 items-center rounded-full p-0.5 transition-colors cursor-pointer ${
                  config.insights_understanding_enabled ? 'bg-[#4A453D]' : 'bg-[#D6CEC0]'
                }`}
              >
                <span
                  className={`h-5 w-5 rounded-full bg-[#FDFBF7] shadow-xs transition-transform ${
                    config.insights_understanding_enabled ? 'translate-x-5' : 'translate-x-0'
                  }`}
                />
              </button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-12 gap-3.5">
              <div className="md:col-span-6 space-y-1.5">
                <label className="block text-xs font-medium text-[#5C5449]">
                  Stage 2 Consumer Understanding Model Override
                </label>
                <CustomSelect
                  value={config.insights_understanding_model_id || '__inherit__'}
                  onChange={(val) =>
                    setConfig((prev) =>
                      prev
                        ? {
                            ...prev,
                            insights_understanding_model_id: val === '__inherit__' ? null : val,
                          }
                        : prev
                    )
                  }
                  disabled={!config.insights_understanding_enabled}
                  ariaLabel="Stage 2 consumer understanding model"
                  surface="canvas"
                  className="w-full"
                  options={utilityModelDropdownOptions}
                />
              </div>

              <div className="md:col-span-3 space-y-1.5">
                <label className="block text-xs font-medium text-[#5C5449]">
                  Temperature (0–1)
                </label>
                <input
                  type="number"
                  step="0.05"
                  min={0}
                  max={1}
                  disabled={!config.insights_understanding_enabled}
                  value={config.insights_understanding_temperature}
                  onChange={(e) =>
                    setConfig((prev) =>
                      prev
                        ? {
                            ...prev,
                            insights_understanding_temperature: Number(e.target.value),
                          }
                        : prev
                    )
                  }
                  className="w-full rounded-xl border border-[#3D3830]/15 bg-[#FAF7F2] px-3 py-2 font-mono text-xs tabular-nums text-[#3D3830]"
                />
              </div>

              <div className="md:col-span-3 space-y-1.5">
                <label className="block text-xs font-medium text-[#5C5449]">
                  Max Tokens (400–6000)
                </label>
                <input
                  type="number"
                  min={400}
                  max={6000}
                  step={100}
                  disabled={!config.insights_understanding_enabled}
                  value={config.insights_understanding_max_tokens}
                  onChange={(e) =>
                    setConfig((prev) =>
                      prev
                        ? {
                            ...prev,
                            insights_understanding_max_tokens: Math.min(
                              6000,
                              Math.max(400, Number(e.target.value) || 4000)
                            ),
                          }
                        : prev
                    )
                  }
                  className="w-full rounded-xl border border-[#3D3830]/15 bg-[#FAF7F2] px-3 py-2 font-mono text-xs tabular-nums text-[#3D3830]"
                />
              </div>
            </div>

            {/* Stage 2 System Prompt */}
            <div className="rounded-2xl border border-[#3D3830]/12 bg-[#FAF7F2] p-4 space-y-2.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-2.5">
                  <span className="text-sm font-medium text-[#3D3830]">
                    Stage 2 System Prompt
                  </span>
                  <span
                    className={`text-[11px] font-medium ${
                      isCustomPrompt('insights_understanding_system_prompt')
                        ? 'text-[#7A3E36]'
                        : 'text-[#8B8275]'
                    }`}
                  >
                    {isCustomPrompt('insights_understanding_system_prompt')
                      ? 'Customized override'
                      : 'Code default'}
                  </span>
                </div>
                <div className="flex items-center gap-3">
                  <span className="font-mono text-[11px] tabular-nums text-[#8B8275]">
                    {prompts.insights_understanding_system_prompt.length} / {MAX_PROMPT_CHARS} chars
                    {' · '}~{approxTokens(prompts.insights_understanding_system_prompt)} tok
                  </span>
                  <button
                    type="button"
                    disabled={
                      resetting ||
                      (!isCustomPrompt('insights_understanding_system_prompt') &&
                        !isCustomPrompt('insights_understanding_user_prompt'))
                    }
                    onClick={() => void handleReset('insights_understanding_prompts')}
                    className="inline-flex items-center gap-1 rounded-full border border-[#3D3830]/15 bg-[#FDFBF7] px-3 py-1 text-[11px] font-medium text-[#5C5449] hover:text-[#3D3830] disabled:opacity-40 cursor-pointer whitespace-nowrap shrink-0"
                  >
                    <RotateCcw className="h-3 w-3" />
                    <span>Reset Stage 2 Prompts</span>
                  </button>
                </div>
              </div>

              <textarea
                rows={8}
                maxLength={MAX_PROMPT_CHARS}
                value={prompts.insights_understanding_system_prompt}
                onChange={(e) =>
                  setPrompts((prev) => ({
                    ...prev,
                    insights_understanding_system_prompt: e.target.value.slice(0, MAX_PROMPT_CHARS),
                  }))
                }
                className="w-full rounded-xl border border-[#3D3830]/15 bg-[#FDFBF7] p-3.5 font-mono text-xs leading-relaxed text-[#3D3830] focus:border-[#3D3830]/40 focus:outline-none resize-y"
              />
              <p className="font-mono text-[11px] text-[#8B8275]">
                key: insights_understanding_system_prompt
              </p>
            </div>

            {/* Stage 2 User Prompt */}
            <div className="rounded-2xl border border-[#3D3830]/12 bg-[#FAF7F2] p-4 space-y-2.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-2.5">
                  <span className="text-sm font-medium text-[#3D3830]">
                    Stage 2 Consumer Understanding Template &amp; Bundle Schema
                  </span>
                  <span
                    className={`text-[11px] font-medium ${
                      isCustomPrompt('insights_understanding_user_prompt')
                        ? 'text-[#7A3E36]'
                        : 'text-[#8B8275]'
                    }`}
                  >
                    {isCustomPrompt('insights_understanding_user_prompt')
                      ? 'Customized override'
                      : 'Code default'}
                  </span>
                </div>
                <span className="font-mono text-[11px] tabular-nums text-[#8B8275]">
                  {prompts.insights_understanding_user_prompt.length} / {MAX_PROMPT_CHARS} chars
                  {' · '}~{approxTokens(prompts.insights_understanding_user_prompt)} tok
                </span>
              </div>

              <textarea
                rows={12}
                maxLength={MAX_PROMPT_CHARS}
                value={prompts.insights_understanding_user_prompt}
                onChange={(e) =>
                  setPrompts((prev) => ({
                    ...prev,
                    insights_understanding_user_prompt: e.target.value.slice(0, MAX_PROMPT_CHARS),
                  }))
                }
                className="w-full rounded-xl border border-[#3D3830]/15 bg-[#FDFBF7] p-3.5 font-mono text-xs leading-relaxed text-[#3D3830] focus:border-[#3D3830]/40 focus:outline-none resize-y"
              />
              <p className="font-mono text-[11px] text-[#8B8275]">
                key: insights_understanding_user_prompt · placeholders:{' '}
                {'{{VERIFIED_LAYER_A_JSON}}'} &amp; {'{{VERIFIED_STAGE1_JSON}}'}
              </p>
            </div>
          </div>
        )}

        {/* LEGACY LAYER B TAB */}
        {activeStudioTab === 'legacy' && (
          <div className="space-y-4">
            <div className="rounded-2xl border border-[#3D3830]/12 bg-[#FAF7F2] p-4 text-xs text-[#5C5449]">
              Legacy single-pass Layer B settings are preserved for backward compatibility with
              older callers (<span className="font-mono">generateNatalNarrativeKernel</span>). New
              chart compilations and dry runs run the Dual-Stage Stage 1 &rarr; Stage 2 pipeline.
            </div>

            <div className="grid grid-cols-1 md:grid-cols-12 gap-3.5">
              <div className="md:col-span-4 flex items-center justify-between gap-3 rounded-2xl border border-[#3D3830]/12 bg-[#FAF7F2] px-4 py-3">
                <span className="text-xs font-medium text-[#3D3830]">
                  Legacy Kernel Enabled
                </span>
                <button
                  type="button"
                  role="switch"
                  aria-checked={config.narrative_kernel_enabled}
                  onClick={() =>
                    setConfig((prev) =>
                      prev
                        ? { ...prev, narrative_kernel_enabled: !prev.narrative_kernel_enabled }
                        : prev
                    )
                  }
                  className={`relative inline-flex h-5 w-9 shrink-0 items-center rounded-full p-0.5 transition-colors cursor-pointer ${
                    config.narrative_kernel_enabled ? 'bg-[#4A453D]' : 'bg-[#D6CEC0]'
                  }`}
                >
                  <span
                    className={`h-4 w-4 rounded-full bg-[#FDFBF7] shadow-xs transition-transform ${
                      config.narrative_kernel_enabled ? 'translate-x-4' : 'translate-x-0'
                    }`}
                  />
                </button>
              </div>

              <div className="md:col-span-4 space-y-1">
                <label className="block text-[11px] font-medium text-[#5C5449]">Model</label>
                <CustomSelect
                  value={config.narrative_kernel_model_id || '__inherit__'}
                  onChange={(val) =>
                    setConfig((prev) =>
                      prev
                        ? {
                            ...prev,
                            narrative_kernel_model_id: val === '__inherit__' ? null : val,
                          }
                        : prev
                    )
                  }
                  disabled={!config.narrative_kernel_enabled}
                  ariaLabel="Legacy narrative kernel model"
                  surface="canvas"
                  className="w-full"
                  options={utilityModelDropdownOptions}
                />
              </div>

              <div className="md:col-span-2 space-y-1">
                <label className="block text-[11px] font-medium text-[#5C5449]">Temp</label>
                <input
                  type="number"
                  step="0.05"
                  min={0}
                  max={1}
                  value={config.narrative_kernel_temperature}
                  onChange={(e) =>
                    setConfig((prev) =>
                      prev
                        ? { ...prev, narrative_kernel_temperature: Number(e.target.value) }
                        : prev
                    )
                  }
                  className="w-full rounded-xl border border-[#3D3830]/15 bg-[#FAF7F2] px-3 py-2 font-mono text-xs tabular-nums text-[#3D3830]"
                />
              </div>

              <div className="md:col-span-2 space-y-1">
                <label className="block text-[11px] font-medium text-[#5C5449]">Max Tok</label>
                <input
                  type="number"
                  min={300}
                  max={3000}
                  step={50}
                  value={config.narrative_kernel_max_tokens}
                  onChange={(e) =>
                    setConfig((prev) =>
                      prev
                        ? {
                            ...prev,
                            narrative_kernel_max_tokens: Number(e.target.value) || 900,
                          }
                        : prev
                    )
                  }
                  className="w-full rounded-xl border border-[#3D3830]/15 bg-[#FAF7F2] px-3 py-2 font-mono text-xs tabular-nums text-[#3D3830]"
                />
              </div>
            </div>

            <div className="rounded-2xl border border-[#3D3830]/12 bg-[#FAF7F2] p-4 space-y-2.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2.5">
                  <span className="text-sm font-medium text-[#3D3830]">
                    Legacy System Prompt
                  </span>
                  <span className="text-[11px] text-[#8B8275]">
                    {isCustomPrompt('natal_narrative_kernel_system_prompt')
                      ? 'Customized override'
                      : 'Code default'}
                  </span>
                </div>
                <button
                  type="button"
                  disabled={resetting || !isCustomPrompt('natal_narrative_kernel_system_prompt')}
                  onClick={() => void handleReset('system_prompt')}
                  className="inline-flex items-center gap-1 rounded-full border border-[#3D3830]/15 bg-[#FDFBF7] px-3 py-1 text-[11px] font-medium text-[#5C5449] disabled:opacity-40 cursor-pointer"
                >
                  <RotateCcw className="h-3 w-3" />
                  <span>Reset</span>
                </button>
              </div>
              <textarea
                rows={6}
                maxLength={MAX_PROMPT_CHARS}
                value={prompts.natal_narrative_kernel_system_prompt}
                onChange={(e) =>
                  setPrompts((prev) => ({
                    ...prev,
                    natal_narrative_kernel_system_prompt: e.target.value.slice(0, MAX_PROMPT_CHARS),
                  }))
                }
                className="w-full rounded-xl border border-[#3D3830]/15 bg-[#FDFBF7] p-3.5 font-mono text-xs text-[#3D3830] focus:outline-none resize-y"
              />
            </div>

            <div className="rounded-2xl border border-[#3D3830]/12 bg-[#FAF7F2] p-4 space-y-2.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2.5">
                  <span className="text-sm font-medium text-[#3D3830]">
                    Legacy User Prompt
                  </span>
                  <span className="text-[11px] text-[#8B8275]">
                    {isCustomPrompt('natal_narrative_kernel_user_prompt')
                      ? 'Customized override'
                      : 'Code default'}
                  </span>
                </div>
                <button
                  type="button"
                  disabled={resetting || !isCustomPrompt('natal_narrative_kernel_user_prompt')}
                  onClick={() => void handleReset('user_prompt')}
                  className="inline-flex items-center gap-1 rounded-full border border-[#3D3830]/15 bg-[#FDFBF7] px-3 py-1 text-[11px] font-medium text-[#5C5449] disabled:opacity-40 cursor-pointer"
                >
                  <RotateCcw className="h-3 w-3" />
                  <span>Reset</span>
                </button>
              </div>
              <textarea
                rows={8}
                maxLength={MAX_PROMPT_CHARS}
                value={prompts.natal_narrative_kernel_user_prompt}
                onChange={(e) =>
                  setPrompts((prev) => ({
                    ...prev,
                    natal_narrative_kernel_user_prompt: e.target.value.slice(0, MAX_PROMPT_CHARS),
                  }))
                }
                className="w-full rounded-xl border border-[#3D3830]/15 bg-[#FDFBF7] p-3.5 font-mono text-xs text-[#3D3830] focus:outline-none resize-y"
              />
            </div>
          </div>
        )}
      </section>

      {/* Side-by-Side Comparison & Dry-Run Test Harness */}
      <section className="rounded-3xl border border-[#3D3830]/12 bg-[#FDFBF7] p-5 sm:p-6 space-y-5">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <div className="flex items-center gap-2">
              <ArrowLeftRight className="h-4 w-4 text-[#B8965A]" />
              <h3 className="font-cc-display text-xl font-medium text-[#3D3830]">
                Side-by-Side Methodology Dry-Run Comparison
              </h3>
            </div>
            <p className="text-xs text-[#8B8275] mt-0.5">
              Compare Active Published settings, Unsaved Draft edits, or Saved Snapshots side-by-side on any chart. Strictly read-only — never writes user profiles or deducts credits.
            </p>
          </div>

          <button
            type="button"
            disabled={runningDryRun}
            onClick={() => void handleRunDryRun()}
            className="inline-flex items-center gap-1.5 rounded-full bg-[#4A453D] px-4 py-2 text-xs font-medium text-[#FAF7F2] hover:bg-[#38342E] disabled:opacity-50 transition-colors cursor-pointer whitespace-nowrap shrink-0"
          >
            <Play className="h-3.5 w-3.5" />
            <span>{runningDryRun ? 'Running Dry Run...' : 'Run Dry-Run Comparison'}</span>
          </button>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-3.5 rounded-2xl border border-[#3D3830]/12 bg-[#FAF7F2] p-4">
          <div className="space-y-1.5">
            <div className="flex items-center justify-between gap-2">
              <label className="text-xs font-medium text-[#5C5449]">
                Target Chart (Read-Only)
              </label>
              <button
                type="button"
                disabled={loadingProfiles}
                onClick={() => void loadDryRunProfiles()}
                className="text-[11px] text-[#5C5449] hover:text-[#3D3830] hover:underline cursor-pointer"
              >
                {loadingProfiles ? 'Refreshing...' : 'Refresh List'}
              </button>
            </div>
            <CustomSelect
              value={selectedProfileId}
              onChange={setSelectedProfileId}
              ariaLabel="Dry run target chart"
              surface="canvas"
              className="w-full"
              options={dryRunProfileOptions}
            />
          </div>

          <div className="space-y-1.5">
            <label className="block text-xs font-medium text-[#5C5449]">
              Variant A (Baseline)
            </label>
            <CustomSelect
              value={variantASelection}
              onChange={setVariantASelection}
              ariaLabel="Dry run Variant A"
              surface="canvas"
              className="w-full"
              options={variantDropdownOptions}
            />
          </div>

          <div className="space-y-1.5">
            <label className="block text-xs font-medium text-[#5C5449]">
              Variant B (Challenger / Optional)
            </label>
            <CustomSelect
              value={variantBSelection}
              onChange={setVariantBSelection}
              ariaLabel="Dry run Variant B"
              surface="canvas"
              className="w-full"
              options={variantBOptions}
            />
          </div>
        </div>

        {dryRunError && (
          <div className="rounded-2xl border border-[#7A3E36]/25 bg-[#7A3E36]/8 px-4 py-3 text-xs text-[#7A3E36]">
            {dryRunError}
          </div>
        )}

        {dryRunResult && (
          <div className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#3D3830]/10 pb-2.5 text-xs text-[#5C5449]">
              <div>
                <span className="font-medium text-[#3D3830]">
                  {dryRunResult.profileSummary.name}
                </span>
                {' · '}
                <span className="font-mono text-[11px]">
                  {dryRunResult.profileSummary.birthDate}
                </span>
                {' · '}
                <span>{dryRunResult.profileSummary.birthPlace}</span>
              </div>
              <span className="text-[11px] font-medium text-[#2D6A4F]">
                Read-only dry run · zero profile mutations
              </span>
            </div>

            <div
              className={`grid grid-cols-1 ${
                dryRunResult.variantB ? 'xl:grid-cols-2' : ''
              } gap-4`}
            >
              {[dryRunResult.variantA, dryRunResult.variantB]
                .filter((v): v is DryRunVariantResult => Boolean(v))
                .map((variant, idx) => (
                  <DryRunVariantCard
                    key={`${variant.mode}-${idx}-${variant.label}`}
                    titlePrefix={idx === 0 ? 'Variant A' : 'Variant B'}
                    variant={variant}
                  />
                ))}
            </div>
          </div>
        )}
      </section>

      <V2ChartEngineLaboratory getAccessToken={getAccessToken} />
    </div>
  );
};

const DryRunVariantCard: React.FC<{
  titlePrefix: string;
  variant: DryRunVariantResult;
}> = ({ titlePrefix, variant }) => {
  const [showStage1Items, setShowStage1Items] = useState(false);
  const [showRawJson, setShowRawJson] = useState(false);

  if (!variant.ok) {
    return (
      <div className="rounded-2xl border border-[#7A3E36]/25 bg-[#7A3E36]/6 p-4 space-y-2">
        <div className="flex items-center justify-between gap-2 text-xs font-semibold text-[#7A3E36]">
          <span>
            {titlePrefix}: {variant.label}
          </span>
          <span className="font-mono">v{variant.methodology_version}</span>
        </div>
        <p className="text-xs text-[#7A3E36]">{variant.error || 'Variant execution failed.'}</p>
      </div>
    );
  }

  const telemetry = variant.cost_telemetry;
  const verifiedList = variant.stage1_findings?.verified || [];
  const rejectedList = variant.stage1_findings?.rejected || [];
  const gate2 = variant.stage2_verification;
  const bundle = variant.insights_bundle;

  return (
    <div className="rounded-2xl border border-[#3D3830]/12 bg-[#FAF7F2] p-4 space-y-4">
      <div className="flex flex-wrap items-start justify-between gap-2 border-b border-[#3D3830]/10 pb-3">
        <div>
          <div className="text-xs font-semibold text-[#3D3830]">
            {titlePrefix} · {variant.label}
          </div>
          <div className="font-mono text-[11px] text-[#8B8275] mt-0.5">
            Stage 1: {variant.investigation_model || '—'} · Stage 2:{' '}
            {variant.understanding_model || '—'}
          </div>
        </div>
        <span className="font-mono text-xs font-semibold tabular-nums text-[#3D3830]">
          v{variant.methodology_version}
        </span>
      </div>

      {/* Telemetry Metrics Table Grid */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-[11px]">
        <div className="rounded-xl border border-[#3D3830]/10 bg-[#FDFBF7] p-2.5">
          <div className="text-[#8B8275]">Total Tokens</div>
          <div className="font-mono text-xs font-semibold text-[#3D3830] tabular-nums mt-0.5">
            {telemetry ? telemetry.totalTokens.toLocaleString() : '—'}
          </div>
          {telemetry?.stage1 && telemetry?.stage2 && (
            <div className="font-mono text-[10px] text-[#8B8275] tabular-nums">
              S1:{telemetry.stage1.totalTokens} / S2:{telemetry.stage2.totalTokens}
            </div>
          )}
        </div>

        <div className="rounded-xl border border-[#3D3830]/10 bg-[#FDFBF7] p-2.5">
          <div className="text-[#8B8275]">OpenRouter Cost</div>
          <div className="font-mono text-xs font-semibold text-[#3D3830] tabular-nums mt-0.5">
            {formatCostUsd(telemetry?.totalActualCostUsd)}
          </div>
        </div>

        <div className="rounded-xl border border-[#3D3830]/10 bg-[#FDFBF7] p-2.5">
          <div className="text-[#8B8275]">Total Latency</div>
          <div className="font-mono text-xs font-semibold text-[#3D3830] tabular-nums mt-0.5">
            {telemetry ? `${Math.round(telemetry.totalLatencyMs)} ms` : '—'}
          </div>
        </div>

        <div className="rounded-xl border border-[#3D3830]/10 bg-[#FDFBF7] p-2.5">
          <div className="text-[#8B8275]">Layer A Anchor</div>
          <div className="font-mono text-xs font-semibold text-[#3D3830] tabular-nums mt-0.5">
            {variant.layer_a_summary?.ascendant_sign || '—'} ·{' '}
            {variant.layer_a_summary?.fact_count ?? 0} facts
          </div>
        </div>
      </div>

      {/* Gate 1 & Gate 2 Verification Audits */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs">
        <div className="rounded-xl border border-[#3D3830]/10 bg-[#FDFBF7] p-3 space-y-1.5">
          <div className="flex items-center justify-between gap-2">
            <span className="font-medium text-[#3D3830] flex items-center gap-1.5">
              <ShieldCheck className="h-3.5 w-3.5 text-[#2D6A4F]" />
              Gate 1 Investigation Audit
            </span>
            <span className="font-mono text-[11px] tabular-nums text-[#5C5449]">
              {verifiedList.length} kept · {rejectedList.length} rejected
            </span>
          </div>
          {rejectedList.length > 0 && (
            <div className="space-y-1 pt-1 border-t border-[#3D3830]/8">
              {rejectedList.slice(0, 4).map((rej) => (
                <div key={rej.id} className="text-[11px] text-[#7A3E36]">
                  <span className="font-medium">{rej.title}:</span>{' '}
                  {rej.rejectionReason || 'Failed Layer A fact verification'}
                </div>
              ))}
            </div>
          )}
          <button
            type="button"
            onClick={() => setShowStage1Items((v) => !v)}
            className="inline-flex items-center gap-1 text-[11px] font-medium text-[#5C5449] hover:text-[#3D3830] cursor-pointer pt-0.5"
          >
            {showStage1Items ? (
              <ChevronDown className="h-3.5 w-3.5" />
            ) : (
              <ChevronRight className="h-3.5 w-3.5" />
            )}
            <span>
              {showStage1Items ? 'Hide Gate 1 Findings' : `Inspect ${verifiedList.length} Verified Findings`}
            </span>
          </button>
        </div>

        <div className="rounded-xl border border-[#3D3830]/10 bg-[#FDFBF7] p-3 space-y-1.5">
          <div className="flex items-center justify-between gap-2">
            <span className="font-medium text-[#3D3830] flex items-center gap-1.5">
              {gate2?.strippedClaimsCount ? (
                <ShieldAlert className="h-3.5 w-3.5 text-[#B8965A]" />
              ) : (
                <ShieldCheck className="h-3.5 w-3.5 text-[#2D6A4F]" />
              )}
              Gate 2 Groundedness Audit
            </span>
            <span className="font-mono text-[11px] tabular-nums text-[#5C5449]">
              {gate2 ? `${gate2.checkedCount} checked · ${gate2.strippedClaimsCount} stripped` : '—'}
            </span>
          </div>
          {gate2 && gate2.strippedDetails.length > 0 ? (
            <ul className="space-y-0.5 pt-1 border-t border-[#3D3830]/8 text-[11px] text-[#7A3E36] list-disc pl-4">
              {gate2.strippedDetails.slice(0, 5).map((detail, dIdx) => (
                <li key={dIdx}>{detail}</li>
              ))}
            </ul>
          ) : (
            <p className="text-[11px] text-[#8B8275]">
              Zero prohibited probability, scalar score, or D1/D9 violations detected.
            </p>
          )}
        </div>
      </div>

      {showStage1Items && (
        <div className="rounded-xl border border-[#3D3830]/10 bg-[#FDFBF7] p-3 space-y-2 max-h-60 overflow-auto">
          {verifiedList.map((item) => (
            <div key={item.id} className="border-b border-[#3D3830]/8 pb-2 last:border-b-0 last:pb-0">
              <div className="flex flex-wrap items-center justify-between gap-2 text-[11px]">
                <span className="font-semibold text-[#3D3830]">{item.title}</span>
                <span className="font-mono text-[#8B8275]">
                  {item.category} · {item.verificationStatus}
                </span>
              </div>
              <p className="text-[11px] text-[#5C5449] mt-0.5">{item.qualificationNotes}</p>
              {item.citedFactRefs.length > 0 && (
                <div className="font-mono text-[10px] text-[#8B8275] mt-0.5">
                  refs: {item.citedFactRefs.join(', ')}
                </div>
              )}
            </div>
          ))}
        </div>
      )}

      {/* Stage 2 Consumer Insights Bundle Preview */}
      {bundle && (
        <div className="rounded-xl border border-[#3D3830]/10 bg-[#FDFBF7] p-3.5 space-y-3 text-xs">
          <div>
            <div className="text-[11px] font-semibold uppercase tracking-wide text-[#8B8275]">
              Chart at a Glance
            </div>
            <p className="text-[#3D3830] leading-relaxed mt-0.5">{bundle.chart_at_a_glance}</p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1 border-t border-[#3D3830]/8">
            <div>
              <div className="text-[11px] font-semibold text-[#2D6A4F]">
                Natural Strengths ({bundle.natural_strengths.length})
              </div>
              <ul className="mt-1 space-y-1 text-[11px] text-[#5C5449]">
                {bundle.natural_strengths.slice(0, 3).map((s) => (
                  <li key={s.id}>
                    <span className="font-medium text-[#3D3830]">{s.title}:</span> {s.summary}
                  </li>
                ))}
              </ul>
            </div>

            <div>
              <div className="text-[11px] font-semibold text-[#7A3E36]">
                Areas to Navigate ({bundle.areas_to_navigate.length})
              </div>
              <ul className="mt-1 space-y-1 text-[11px] text-[#5C5449]">
                {bundle.areas_to_navigate.slice(0, 3).map((n) => (
                  <li key={n.id}>
                    <span className="font-medium text-[#3D3830]">{n.title}:</span> {n.summary}
                  </li>
                ))}
              </ul>
            </div>
          </div>

          <div className="pt-1 border-t border-[#3D3830]/8">
            <div className="text-[11px] font-semibold uppercase tracking-wide text-[#8B8275]">
              Final Synthesis
            </div>
            <p className="text-[#3D3830] leading-relaxed mt-0.5">{bundle.final_synthesis}</p>
          </div>

          <button
            type="button"
            onClick={() => setShowRawJson((v) => !v)}
            className="inline-flex items-center gap-1 text-[11px] font-medium text-[#5C5449] hover:text-[#3D3830] cursor-pointer"
          >
            {showRawJson ? (
              <ChevronDown className="h-3.5 w-3.5" />
            ) : (
              <ChevronRight className="h-3.5 w-3.5" />
            )}
            <span>{showRawJson ? 'Hide Stage 2 Insights Bundle JSON' : 'View Full Stage 2 JSON'}</span>
          </button>

          {showRawJson && (
            <pre className="max-h-64 overflow-auto rounded-lg bg-[#FAF7F2] p-2.5 font-mono text-[10px] leading-relaxed text-[#3D3830]">
              {JSON.stringify(bundle, null, 2)}
            </pre>
          )}
        </div>
      )}
    </div>
  );
};

export default AdminBirthChartCompiler;
