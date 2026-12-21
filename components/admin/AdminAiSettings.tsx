import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  Check,
  Cpu,
  Eye,
  EyeOff,
  KeyRound,
  Plus,
  RefreshCw,
  RotateCcw,
  Save,
  ShieldAlert,
  Sliders,
  Trash2,
  Zap,
} from 'lucide-react';
import CustomSelect from '../app/CustomSelect';
import { DEFAULT_OPENROUTER_MODEL, isRetiredOpenRouterModel } from '../../lib/modelDefaults';

export interface CustomModelEntry {
  id: string;
  label: string;
  provider?: string;
  notes?: string;
}

export interface TokenLimitsConfig {
  chat_short: number;
  chat_detailed: number;
  report_pass: number;
  utility: number;
  max_history_turns: number;
}

export interface OrchestrationStageModelsConfig {
  framing?: string | null;
  investigation?: string | null;
  counter_analysis?: string | null;
  refine?: string | null;
  response_synthesis?: string | null;
  memory_extraction?: string | null;
}

export interface AiSettingsResponse {
  keySource: 'database' | 'env' | 'none';
  maskedKey: string | null;
  hasDatabaseOverride: boolean;
  hasEnvKey: boolean;
  consultation_model: string;
  utility_model: string;
  jev_classifier_enabled?: boolean;
  jev_model?: string;
  chatbot_pipeline_logging_enabled?: boolean;
  admin_inspector_capture_enabled?: boolean;
  custom_models: CustomModelEntry[];
  builtin_models: CustomModelEntry[];
  token_limits: TokenLimitsConfig;
  orchestration_stage_models?: OrchestrationStageModelsConfig;
}

interface AdminAiSettingsProps {
  getAccessToken: () => Promise<string | null>;
  onSettingsUpdated?: (settings: AiSettingsResponse) => void;
}

const AdminAiSettings: React.FC<AdminAiSettingsProps> = ({
  getAccessToken,
  onSettingsUpdated,
}) => {
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [testing, setTesting] = useState(false);
  const [clearingKey, setClearingKey] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<string | null>(null);

  const [keySource, setKeySource] = useState<'database' | 'env' | 'none'>('none');
  const [maskedKey, setMaskedKey] = useState<string | null>(null);
  const [hasDatabaseOverride, setHasDatabaseOverride] = useState(false);
  const [hasEnvKey, setHasEnvKey] = useState(false);

  const [newApiKey, setNewApiKey] = useState('');
  const [showKeyInput, setShowKeyInput] = useState(false);

  const [consultationModel, setConsultationModel] = useState<string>(DEFAULT_OPENROUTER_MODEL);
  const [utilityModel, setUtilityModel] = useState<string>(DEFAULT_OPENROUTER_MODEL);
  const [jevClassifierEnabled, setJevClassifierEnabled] = useState(true);
  const [jevModel, setJevModel] = useState('typesafe/jev-1.14');
  const [pipelineLoggingEnabled, setPipelineLoggingEnabled] = useState(false);
  const [adminInspectorCaptureEnabled, setAdminInspectorCaptureEnabled] = useState(true);
  const [builtinModels, setBuiltinModels] = useState<CustomModelEntry[]>([]);
  const [customModels, setCustomModels] = useState<CustomModelEntry[]>([]);

  const [newModelId, setNewModelId] = useState('');
  const [newModelLabel, setNewModelLabel] = useState('');
  const [newModelProvider, setNewModelProvider] = useState('');
  const [newModelNotes, setNewModelNotes] = useState('');

  const [tokenLimits, setTokenLimits] = useState<TokenLimitsConfig>({
    chat_short: 600,
    chat_detailed: 2600,
    report_pass: 4500,
    utility: 800,
    max_history_turns: 24,
  });

  const [stageModels, setStageModels] = useState<OrchestrationStageModelsConfig>({
    framing: null,
    investigation: null,
    counter_analysis: null,
    refine: null,
    response_synthesis: null,
    memory_extraction: null,
  });

  const [testResult, setTestResult] = useState<{
    ok: boolean;
    modelUsed: string;
    keySource: string;
    latencyMs: number;
    replyPreview?: string;
    error?: string;
  } | null>(null);

  interface ModelProbeResult {
    ok: boolean;
    modelUsed: string;
    testedAt: string;
    connectivity: {
      ok: boolean;
      status: number | null;
      latencyMs: number;
      keySource: string;
      replyPreview?: string;
      error?: string;
    };
    reasoningCompatibility: {
      status: 'not_tested' | 'accepted' | 'rejected' | 'fallback_applied';
      requestedEffort: string | null;
      requestedPayload: Record<string, unknown> | null;
      sentPayload: Record<string, unknown> | null;
      detail: string;
    };
  }

  const [addingModel, setAddingModel] = useState(false);
  const [removingModelId, setRemovingModelId] = useState<string | null>(null);
  const [testingModelId, setTestingModelId] = useState<string | null>(null);
  const [probeReasoningEffort, setProbeReasoningEffort] = useState<'none' | 'auto' | 'low' | 'medium' | 'high'>('low');
  const [modelProbeResults, setModelProbeResults] = useState<Record<string, ModelProbeResult>>({});

  interface ModelOverrideAuditItem {
    scope:
      | 'stage'
      | 'guide'
      | 'system_prompt'
      | 'prompt_recipe'
      | 'companion'
      | 'report'
      | 'mini_app_default'
      | 'mini_app';
    key: string;
    label: string;
    category: string;
    modelId: string;
    isRetired: boolean;
    isActive: boolean;
    detail: string;
  }

  interface ModelOverrideAuditPayload {
    consultationModel: string;
    utilityModel: string;
    consultationIsRetired: boolean;
    utilityIsRetired: boolean;
    totalOverrides: number;
    retiredCount: number;
    overrides: ModelOverrideAuditItem[];
  }

  const [overrideAudit, setOverrideAudit] = useState<ModelOverrideAuditPayload | null>(null);
  const [loadingOverrides, setLoadingOverrides] = useState(false);
  const [reconcilingOverrides, setReconcilingOverrides] = useState(false);
  const [selectedOverrideIds, setSelectedOverrideIds] = useState<string[]>([]);

  const overrideRowId = (item: Pick<ModelOverrideAuditItem, 'scope' | 'key'>) =>
    `${item.scope}:${item.key}`;

  const loadOverrideAudit = async () => {
    setLoadingOverrides(true);
    try {
      const token = await getAccessToken();
      const res = await fetch('/api/admin/settings/ai/overrides', {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (res.ok) {
        const auditData = (await res.json()) as ModelOverrideAuditPayload;
        setOverrideAudit(auditData);
        setSelectedOverrideIds((prev) =>
          prev.filter((id) =>
            auditData.overrides.some((o) => overrideRowId(o) === id)
          )
        );
      }
    } catch {
      // Non-fatal
    } finally {
      setLoadingOverrides(false);
    }
  };

  const loadSettings = async () => {
    setLoading(true);
    setError(null);
    try {
      const token = await getAccessToken();
      const res = await fetch('/api/admin/settings/ai', {
        headers: { Authorization: `Bearer ${token}` },
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to load AI settings');

      setKeySource(data.keySource || 'none');
      setMaskedKey(data.maskedKey || null);
      setHasDatabaseOverride(Boolean(data.hasDatabaseOverride));
      setHasEnvKey(Boolean(data.hasEnvKey));
      setConsultationModel(data.consultation_model || DEFAULT_OPENROUTER_MODEL);
      setUtilityModel(data.utility_model || DEFAULT_OPENROUTER_MODEL);
      setJevClassifierEnabled(data.jev_classifier_enabled !== false);
      setJevModel(data.jev_model || 'typesafe/jev-1.14');
      setPipelineLoggingEnabled(Boolean(data.chatbot_pipeline_logging_enabled));
      setAdminInspectorCaptureEnabled(data.admin_inspector_capture_enabled !== false);
      setBuiltinModels(Array.isArray(data.builtin_models) ? data.builtin_models : []);
      setCustomModels(Array.isArray(data.custom_models) ? data.custom_models : []);
      if (data.token_limits) {
        setTokenLimits(data.token_limits);
      }
      if (data.orchestration_stage_models) {
        setStageModels(data.orchestration_stage_models);
      }
      onSettingsUpdated?.(data);
      void loadOverrideAudit();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load AI settings');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadSettings();
  }, []);

  const allModelOptions = useMemo(() => {
    const map = new Map<string, { value: string; label: string; description?: string }>();
    for (const m of [...builtinModels, ...customModels]) {
      if (!m.id) continue;
      map.set(m.id, {
        value: m.id,
        label: isRetiredOpenRouterModel(m.id) ? `${m.label || m.id} (Retired)` : m.label || m.id,
        description: [m.id, m.notes].filter(Boolean).join(' · '),
      });
    }
    if (consultationModel && !map.has(consultationModel)) {
      map.set(consultationModel, {
        value: consultationModel,
        label: isRetiredOpenRouterModel(consultationModel)
          ? `${consultationModel} (Retired)`
          : consultationModel,
      });
    }
    if (utilityModel && !map.has(utilityModel)) {
      map.set(utilityModel, {
        value: utilityModel,
        label: isRetiredOpenRouterModel(utilityModel)
          ? `${utilityModel} (Retired)`
          : utilityModel,
      });
    }
    return Array.from(map.values());
  }, [builtinModels, customModels, consultationModel, utilityModel]);

  const handleAddCustomModel = async () => {
    const id = newModelId.trim();
    if (!id) return;
    if (customModels.some((m) => m.id.toLowerCase() === id.toLowerCase())) {
      setError(`Model "${id}" is already in your custom registry.`);
      return;
    }
    setAddingModel(true);
    setError(null);
    setFeedback(null);
    try {
      const token = await getAccessToken();
      const res = await fetch('/api/admin/settings/ai/custom-models', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          id,
          label: newModelLabel.trim() || id,
          provider: newModelProvider.trim() || undefined,
          notes: newModelNotes.trim() || undefined,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to add custom model');
      if (Array.isArray(data.custom_models)) {
        setCustomModels(data.custom_models);
      }
      setNewModelId('');
      setNewModelLabel('');
      setNewModelProvider('');
      setNewModelNotes('');
      setFeedback(
        `Registered "${id}" and saved immediately across all Admin dropdowns. Active astrologer and global model assignments were not changed.`
      );
      onSettingsUpdated?.(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to add custom model');
    } finally {
      setAddingModel(false);
    }
  };

  const handleRemoveCustomModel = async (id: string) => {
    setRemovingModelId(id);
    setError(null);
    setFeedback(null);
    try {
      const token = await getAccessToken();
      const res = await fetch(
        `/api/admin/settings/ai/custom-models?id=${encodeURIComponent(id)}`,
        {
          method: 'DELETE',
          headers: { Authorization: `Bearer ${token}` },
        }
      );
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to remove custom model');
      if (Array.isArray(data.custom_models)) {
        setCustomModels(data.custom_models);
      }
      setFeedback(
        `Removed "${id}" from the custom registry and saved immediately. Active assignments were left unchanged.`
      );
      onSettingsUpdated?.(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to remove custom model');
    } finally {
      setRemovingModelId(null);
    }
  };

  const handleTestModel = async (targetModelId: string) => {
    const cleanId = targetModelId.trim();
    if (!cleanId) return;
    setTestingModelId(cleanId);
    setError(null);
    try {
      const token = await getAccessToken();
      const probeReasoning = probeReasoningEffort !== 'none';
      const res = await fetch('/api/admin/settings/ai/test-model', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          model: cleanId,
          openrouter_api_key: newApiKey.trim() || undefined,
          reasoningEffort: probeReasoningEffort,
          probeReasoning,
        }),
      });
      const data = (await res.json()) as ModelProbeResult & { error?: string };
      if (!res.ok && !data.connectivity) {
        throw new Error(data.error || `HTTP ${res.status}`);
      }
      setModelProbeResults((prev) => ({ ...prev, [cleanId]: data }));
    } catch (err) {
      setModelProbeResults((prev) => ({
        ...prev,
        [cleanId]: {
          ok: false,
          modelUsed: cleanId,
          testedAt: new Date().toISOString(),
          connectivity: {
            ok: false,
            status: null,
            latencyMs: 0,
            keySource,
            error: err instanceof Error ? err.message : 'Model test failed',
          },
          reasoningCompatibility: {
            status: 'not_tested',
            requestedEffort: null,
            requestedPayload: null,
            sentPayload: null,
            detail: 'Could not evaluate reasoning compatibility.',
          },
        },
      }));
    } finally {
      setTestingModelId(null);
    }
  };

  const renderModelProbeResult = (modelId: string) => {
    const res = modelProbeResults[modelId.trim()];
    if (!res) return null;
    const rc = res.reasoningCompatibility;
    const rcBadge =
      rc.status === 'accepted'
        ? 'bg-[#2D6A4F]/12 text-[#2D6A4F] border-[#2D6A4F]/25'
        : rc.status === 'rejected'
          ? 'bg-[#7A3E36]/12 text-[#7A3E36] border-[#7A3E36]/25'
          : rc.status === 'fallback_applied'
            ? 'bg-[#B8965A]/18 text-[#3D3830] border-[#B8965A]/35'
            : 'bg-[#EAE3D7] text-[#5C5449] border-[#3D3830]/12';
    const rcLabel =
      rc.status === 'accepted'
        ? 'Reasoning: accepted'
        : rc.status === 'rejected'
          ? 'Reasoning: rejected / unsupported'
          : rc.status === 'fallback_applied'
            ? 'Reasoning: fallback applied'
            : 'Reasoning: not tested';

    return (
      <div className="mt-2 rounded-2xl border border-[#3D3830]/12 bg-[#FAF7F2] px-3.5 py-2.5 text-[11px] space-y-1.5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-2">
            <span
              className={`inline-flex items-center rounded-md border px-2 py-0.5 font-semibold ${
                res.connectivity.ok
                  ? 'bg-[#2D6A4F]/12 text-[#2D6A4F] border-[#2D6A4F]/25'
                  : 'bg-[#7A3E36]/12 text-[#7A3E36] border-[#7A3E36]/25'
              }`}
            >
              Connectivity: {res.connectivity.ok ? 'OK' : 'Failed'}
              {res.connectivity.status ? ` (HTTP ${res.connectivity.status})` : ''}
            </span>
            <span className={`inline-flex items-center rounded-md border px-2 py-0.5 font-semibold ${rcBadge}`}>
              {rcLabel}
            </span>
          </div>
          <span className="font-mono tabular-nums text-[#8B8275]">
            {res.connectivity.latencyMs}ms
          </span>
        </div>
        {res.connectivity.ok && res.connectivity.replyPreview && (
          <p className="text-[#5C5449]">
            Reply preview: <span className="font-mono text-[#3D3830]">&ldquo;{res.connectivity.replyPreview}&rdquo;</span>
          </p>
        )}
        {res.connectivity.error && (
          <p className="text-[#7A3E36] break-words">
            <strong>Error:</strong> {res.connectivity.error}
          </p>
        )}
        <p className="text-[#8B8275] leading-relaxed">{rc.detail}</p>
      </div>
    );
  };

  const handleSave = async () => {
    setSaving(true);
    setError(null);
    setFeedback(null);
    try {
      const token = await getAccessToken();
      const res = await fetch('/api/admin/settings/ai', {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          ...(newApiKey.trim() ? { openrouter_api_key: newApiKey.trim() } : {}),
          consultation_model: consultationModel,
          utility_model: utilityModel,
          jev_classifier_enabled: jevClassifierEnabled,
          jev_model: jevModel,
          chatbot_pipeline_logging_enabled: pipelineLoggingEnabled,
          admin_inspector_capture_enabled: adminInspectorCaptureEnabled,
          custom_models: customModels,
          token_limits: tokenLimits,
          orchestration_stage_models: stageModels,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to save AI settings');

      setKeySource(data.keySource || 'none');
      setMaskedKey(data.maskedKey || null);
      setHasDatabaseOverride(Boolean(data.hasDatabaseOverride));
      setHasEnvKey(Boolean(data.hasEnvKey));
      setNewApiKey('');
      setFeedback('AI Settings saved and applied immediately across live consultations and reports.');
      onSettingsUpdated?.(data);
      void loadOverrideAudit();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Save failed');
    } finally {
      setSaving(false);
    }
  };

  const handleReconcileOverrides = async () => {
    if (!overrideAudit || selectedOverrideIds.length === 0) return;
    const selectedSet = new Set(selectedOverrideIds);
    const targets = overrideAudit.overrides
      .filter((o) => selectedSet.has(overrideRowId(o)))
      .map((o) => ({ scope: o.scope, key: o.key }));
    if (targets.length === 0) return;

    setReconcilingOverrides(true);
    setError(null);
    setFeedback(null);
    try {
      const token = await getAccessToken();
      const res = await fetch('/api/admin/settings/ai/overrides/reconcile', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          action: 'clear',
          targets,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to restore model inheritance');
      if (data.audit) {
        setOverrideAudit(data.audit);
      }
      if (data.orchestration_stage_models) {
        setStageModels(data.orchestration_stage_models);
      }
      setSelectedOverrideIds([]);
      setFeedback(
        `Cleared ${data.updatedCount ?? targets.length} override(s) — Consultation and Utility inheritance restored.`
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Override reconciliation failed');
    } finally {
      setReconcilingOverrides(false);
    }
  };

  const handleClearDbKey = async () => {
    setClearingKey(true);
    setError(null);
    setFeedback(null);
    try {
      const token = await getAccessToken();
      const res = await fetch('/api/admin/settings/ai/key', {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${token}` },
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Could not clear override key');
      setKeySource(data.keySource || 'none');
      setMaskedKey(data.maskedKey || null);
      setHasDatabaseOverride(false);
      setHasEnvKey(Boolean(data.hasEnvKey));
      setFeedback('Database API key override cleared. Server is now using environment fallback.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to clear API key');
    } finally {
      setClearingKey(false);
    }
  };

  const handleTestConnection = async () => {
    setTesting(true);
    setTestResult(null);
    setError(null);
    try {
      const token = await getAccessToken();
      const res = await fetch('/api/admin/settings/ai/test', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          openrouter_api_key: newApiKey.trim() || undefined,
          model: utilityModel,
        }),
      });
      const data = await res.json();
      setTestResult(data);
    } catch (err) {
      setTestResult({
        ok: false,
        modelUsed: utilityModel,
        keySource,
        latencyMs: 0,
        error: err instanceof Error ? err.message : 'Connection test failed',
      });
    } finally {
      setTesting(false);
    }
  };

  if (loading) {
    return (
      <div className="rounded-3xl bg-[#FDFBF7] border border-[#3D3830]/10 p-10 text-center text-sm text-[#8B8275]">
        Loading AI settings & OpenRouter runtime...
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="font-cc-display text-2xl font-medium text-[#3D3830]">AI settings</h2>
          <p className="mt-1 text-xs text-[#5C5449]">
            Manage your OpenRouter API key, choose active consultation & utility models, register custom models, and tune token budgets.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => void loadSettings()}
            className="inline-flex items-center gap-1.5 rounded-full border border-[#3D3830]/15 bg-[#FDFBF7] px-3.5 py-2 text-xs font-medium text-[#3D3830] hover:bg-[#F1ECE3] transition-colors cursor-pointer"
          >
            <RefreshCw className="h-3.5 w-3.5" />
            Reload
          </button>
          <button
            type="button"
            disabled={saving}
            onClick={handleSave}
            className="inline-flex items-center gap-1.5 rounded-full bg-[#4A453D] px-5 py-2 text-xs font-medium text-[#FAF7F2] hover:bg-[#38342E] disabled:opacity-50 transition-colors cursor-pointer"
          >
            <Save className="h-3.5 w-3.5" />
            {saving ? 'Saving...' : 'Save AI Settings'}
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

      {/* 1. OpenRouter API Key Card */}
      <section className="rounded-3xl bg-[#FDFBF7] border border-[#3D3830]/12 p-5 sm:p-6 space-y-4">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <div className="h-9 w-9 rounded-2xl bg-[#EAE3D7]/80 flex items-center justify-center text-[#3D3830]">
              <KeyRound className="h-4 w-4" />
            </div>
            <div>
              <h3 className="text-sm font-semibold text-[#3D3830]">OpenRouter API Key</h3>
              <p className="text-xs text-[#8B8275]">
                Stored encrypted (AES-256-GCM) in Supabase with automatic fallback to your server environment variable.
              </p>
            </div>
          </div>

          <div className="text-right text-xs">
            <span className="text-[#8B8275]">Active source: </span>
            <span
              className={`font-medium ${
                keySource === 'none' ? 'text-[#7A3E36]' : 'text-[#2D6A4F]'
              }`}
            >
              {keySource === 'database'
                ? 'Database override (encrypted)'
                : keySource === 'env'
                ? 'Environment variable'
                : 'Not configured'}
            </span>
            {maskedKey && (
              <p className="mt-0.5 font-mono text-[11px] text-[#5C5449]">{maskedKey}</p>
            )}
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-[1fr_auto] gap-3 items-end">
          <div>
            <label className="block text-xs font-bold text-[#3D3830] mb-1.5">
              Set or Rotate OpenRouter API Key (leave blank to keep current active key)
            </label>
            <div className="relative">
              <input
                type={showKeyInput ? 'text' : 'password'}
                value={newApiKey}
                onChange={(e) => setNewApiKey(e.target.value)}
                placeholder="sk-or-v1-..."
                autoComplete="off"
                className="w-full rounded-2xl border border-[#3D3830]/15 bg-[#FAF7F2] pl-4 pr-11 py-2.5 font-mono text-xs text-[#3D3830] placeholder:text-[#8B8275]/70 focus:outline-none focus:border-[#3D3830]/40"
              />
              <button
                type="button"
                onClick={() => setShowKeyInput((v) => !v)}
                aria-label={showKeyInput ? 'Hide API key' : 'Show API key'}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-[#8B8275] hover:text-[#3D3830] cursor-pointer"
              >
                {showKeyInput ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </button>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              disabled={testing}
              onClick={handleTestConnection}
              className="inline-flex items-center gap-1.5 rounded-full border border-[#3D3830]/15 bg-[#FAF7F2] px-4 py-2.5 text-xs font-medium text-[#3D3830] hover:bg-[#EAE3D7]/70 disabled:opacity-50 transition-colors cursor-pointer"
            >
              <Zap className="h-3.5 w-3.5 text-[#8B7355]" />
              {testing ? 'Testing...' : 'Test Connection'}
            </button>

            {hasDatabaseOverride && (
              <button
                type="button"
                disabled={clearingKey}
                onClick={handleClearDbKey}
                className="inline-flex items-center gap-1.5 rounded-full border border-[#7A3E36]/25 bg-[#FAF7F2] px-4 py-2.5 text-xs font-medium text-[#7A3E36] hover:bg-[#7A3E36]/8 disabled:opacity-50 transition-colors cursor-pointer"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                {clearingKey ? 'Clearing...' : hasEnvKey ? 'Revert to Env Key' : 'Remove Saved Key'}
              </button>
            )}
          </div>
        </div>

        {testResult && (
          <div
            className={`rounded-2xl border px-4 py-3 text-xs ${
              testResult.ok
                ? 'border-[#2D6A4F]/25 bg-[#2D6A4F]/8 text-[#2D6A4F]'
                : 'border-[#7A3E36]/25 bg-[#7A3E36]/8 text-[#7A3E36]'
            }`}
          >
            {testResult.ok ? (
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span>
                  Connection verified via <strong className="font-mono">{testResult.modelUsed}</strong> (source: {testResult.keySource}) — reply: &ldquo;{testResult.replyPreview}&rdquo;
                </span>
                <span className="font-mono tabular-nums">{testResult.latencyMs}ms</span>
              </div>
            ) : (
              <div>
                <strong>Connection failed:</strong> {testResult.error}
              </div>
            )}
          </div>
        )}
      </section>

      {/* 2. Default Models + Token Limits Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <section className="rounded-3xl bg-[#FDFBF7] border border-[#3D3830]/12 p-5 sm:p-6 space-y-4">
          <div className="flex items-center gap-2.5">
            <div className="h-9 w-9 rounded-2xl bg-[#EAE3D7]/80 flex items-center justify-center text-[#3D3830]">
              <Cpu className="h-4 w-4" />
            </div>
            <div>
              <h3 className="text-sm font-semibold text-[#3D3830]">Default Models</h3>
              <p className="text-xs text-[#8B8275]">
                Used whenever a specific Expert, Recipe, or Report does not set its own override.
              </p>
            </div>
          </div>

          <div className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-[#3D3830]/10 bg-[#FAF7F2] px-3.5 py-2.5">
              <span className="text-[11px] font-bold text-[#3D3830]">
                Explicit Test Model Reasoning Probe
              </span>
              <div className="w-48">
                <CustomSelect
                  size="sm"
                  value={probeReasoningEffort}
                  onChange={(val) =>
                    setProbeReasoningEffort(
                      val === 'none' || val === 'auto' || val === 'low' || val === 'medium' || val === 'high'
                        ? val
                        : 'low'
                    )
                  }
                  ariaLabel="Reasoning compatibility probe effort"
                  surface="canvas"
                  options={[
                    { value: 'low', label: 'Probe effort: low' },
                    { value: 'medium', label: 'Probe effort: medium' },
                    { value: 'high', label: 'Probe effort: high' },
                    { value: 'auto', label: 'Probe: enabled (auto)' },
                    { value: 'none', label: 'Connectivity only (skip)' },
                  ]}
                />
              </div>
            </div>

            <div>
              <div className="flex flex-wrap items-center justify-between gap-2 mb-1.5">
                <label className="block text-xs font-bold text-[#3D3830]">
                  Primary Consultation &amp; Report Model
                </label>
                <button
                  type="button"
                  disabled={testingModelId !== null || !consultationModel.trim()}
                  onClick={() => void handleTestModel(consultationModel)}
                  className="inline-flex items-center gap-1 rounded-full border border-[#3D3830]/18 bg-[#FAF7F2] px-3 py-1 text-[11px] font-semibold text-[#3D3830] hover:bg-[#EAE3D7]/80 disabled:opacity-50 cursor-pointer"
                >
                  <Zap className="h-3 w-3 text-[#8B7355]" />
                  {testingModelId === consultationModel.trim() ? 'Testing...' : 'Test Model'}
                </button>
              </div>
              <CustomSelect
                value={consultationModel}
                onChange={setConsultationModel}
                options={allModelOptions}
              />
              <input
                type="text"
                value={consultationModel}
                onChange={(e) => setConsultationModel(e.target.value)}
                placeholder="Or type any OpenRouter model slug..."
                className="mt-2 w-full rounded-xl border border-[#3D3830]/15 bg-[#FAF7F2] px-3 py-2 font-mono text-[11px] text-[#3D3830] focus:outline-none focus:border-[#3D3830]/40"
              />
              {renderModelProbeResult(consultationModel)}
            </div>

            <div>
              <div className="flex flex-wrap items-center justify-between gap-2 mb-1.5">
                <label className="block text-xs font-bold text-[#3D3830]">
                  Utility Model (Titles, Follow-ups, Quick Tools, Memory)
                </label>
                <button
                  type="button"
                  disabled={testingModelId !== null || !utilityModel.trim()}
                  onClick={() => void handleTestModel(utilityModel)}
                  className="inline-flex items-center gap-1 rounded-full border border-[#3D3830]/18 bg-[#FAF7F2] px-3 py-1 text-[11px] font-semibold text-[#3D3830] hover:bg-[#EAE3D7]/80 disabled:opacity-50 cursor-pointer"
                >
                  <Zap className="h-3 w-3 text-[#8B7355]" />
                  {testingModelId === utilityModel.trim() ? 'Testing...' : 'Test Model'}
                </button>
              </div>
              <CustomSelect
                value={utilityModel}
                onChange={setUtilityModel}
                options={allModelOptions}
              />
              <input
                type="text"
                value={utilityModel}
                onChange={(e) => setUtilityModel(e.target.value)}
                placeholder="Or type any OpenRouter model slug..."
                className="mt-2 w-full rounded-xl border border-[#3D3830]/15 bg-[#FAF7F2] px-3 py-2 font-mono text-[11px] text-[#3D3830] focus:outline-none focus:border-[#3D3830]/40"
              />
              {renderModelProbeResult(utilityModel)}
            </div>
          </div>
        </section>

        <section className="rounded-3xl bg-[#FDFBF7] border border-[#3D3830]/12 p-5 sm:p-6 space-y-4">
          <div className="flex items-center gap-2.5">
            <div className="h-9 w-9 rounded-2xl bg-[#EAE3D7]/80 flex items-center justify-center text-[#3D3830]">
              <Sliders className="h-4 w-4" />
            </div>
            <div>
              <h3 className="text-sm font-semibold text-[#3D3830]">Token Limits & Context Window</h3>
              <p className="text-xs text-[#8B8275]">
                Caps maximum completion tokens per mode to balance depth, latency, and API cost.
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <div>
              <label className="block text-xs font-bold text-[#3D3830] mb-1">
                Short Reply Max Tokens
              </label>
              <input
                type="number"
                min={100}
                max={8000}
                value={tokenLimits.chat_short}
                onChange={(e) =>
                  setTokenLimits((prev) => ({ ...prev, chat_short: Number(e.target.value) || 100 }))
                }
                className="w-full rounded-xl border border-[#3D3830]/15 bg-[#FAF7F2] px-3 py-2 font-mono text-xs tabular-nums text-[#3D3830]"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-[#3D3830] mb-1">
                Detailed Reply Max Tokens
              </label>
              <input
                type="number"
                min={200}
                max={32768}
                value={tokenLimits.chat_detailed}
                onChange={(e) =>
                  setTokenLimits((prev) => ({
                    ...prev,
                    chat_detailed: Number(e.target.value) || 200,
                  }))
                }
                className="w-full rounded-xl border border-[#3D3830]/15 bg-[#FAF7F2] px-3 py-2 font-mono text-xs tabular-nums text-[#3D3830]"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-[#3D3830] mb-1">
                Report Pass Max Tokens
              </label>
              <input
                type="number"
                min={400}
                max={24000}
                value={tokenLimits.report_pass}
                onChange={(e) =>
                  setTokenLimits((prev) => ({
                    ...prev,
                    report_pass: Number(e.target.value) || 400,
                  }))
                }
                className="w-full rounded-xl border border-[#3D3830]/15 bg-[#FAF7F2] px-3 py-2 font-mono text-xs tabular-nums text-[#3D3830]"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-[#3D3830] mb-1">
                Utility / Tool Max Tokens
              </label>
              <input
                type="number"
                min={100}
                max={4000}
                value={tokenLimits.utility}
                onChange={(e) =>
                  setTokenLimits((prev) => ({ ...prev, utility: Number(e.target.value) || 100 }))
                }
                className="w-full rounded-xl border border-[#3D3830]/15 bg-[#FAF7F2] px-3 py-2 font-mono text-xs tabular-nums text-[#3D3830]"
              />
            </div>
            <div className="sm:col-span-2">
              <label className="block text-xs font-bold text-[#3D3830] mb-1">
                Conversation History Window (recent messages included per turn)
              </label>
              <input
                type="number"
                min={2}
                max={60}
                value={tokenLimits.max_history_turns}
                onChange={(e) =>
                  setTokenLimits((prev) => ({
                    ...prev,
                    max_history_turns: Number(e.target.value) || 12,
                  }))
                }
                className="w-full sm:w-44 rounded-xl border border-[#3D3830]/15 bg-[#FAF7F2] px-3 py-2 font-mono text-xs tabular-nums text-[#3D3830]"
              />
            </div>
          </div>
        </section>
      </div>

      {/* 2B. Stage 1 Jev Decisions & Pipeline Diagnostics */}
      <section className="rounded-3xl bg-[#FDFBF7] border border-[#3D3830]/12 p-5 sm:p-6 space-y-4">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h3 className="text-sm font-semibold text-[#3D3830]">
              Stage 1 Intent Classifier &amp; Pipeline Diagnostics
            </h3>
            <p className="text-xs text-[#8B8275] mt-0.5">
              Uses your single OpenRouter API key via OpenRouter Alpha Decisions (typesafe/jev-1.14 / 1.13) with automatic Utility LLM fallback.
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 items-start">
          <div className="rounded-2xl border border-[#3D3830]/10 bg-[#FAF7F2] p-4 space-y-2">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-semibold text-[#3D3830]">
                Enable Stage 1 Jev Decisions Classifier
              </span>
              <button
                type="button"
                onClick={() => setJevClassifierEnabled((v) => !v)}
                className={`rounded-full px-3 py-1 text-[11px] font-medium transition-colors cursor-pointer ${
                  jevClassifierEnabled
                    ? 'bg-[#2D6A4F] text-[#FAF7F2]'
                    : 'bg-[#EAE3D7] text-[#5C5449]'
                }`}
              >
                {jevClassifierEnabled ? 'On' : 'Off'}
              </button>
            </div>
            <p className="text-[11px] text-[#8B8275] leading-relaxed">
              When Off (or if Jev times out past 1.2s), routing falls back directly to your OpenRouter Utility Model.
            </p>
          </div>

          <div className="rounded-2xl border border-[#3D3830]/10 bg-[#FAF7F2] p-4 space-y-2">
            <label className="block text-xs font-bold text-[#3D3830]">
              Stage 1 Decisions Model
            </label>
            <CustomSelect
              value={jevModel}
              onChange={setJevModel}
              disabled={!jevClassifierEnabled}
              options={[
                {
                  value: 'typesafe/jev-1.14',
                  label: 'typesafe/jev-1.14 (Default)',
                  hint: 'OpenRouter Alpha Decisions',
                },
                {
                  value: 'typesafe/jev-1.13',
                  label: 'typesafe/jev-1.13',
                  hint: 'OpenRouter Alpha Decisions',
                },
                {
                  value: 'utility_model',
                  label: 'OpenRouter Utility LLM',
                  hint: 'Skip Alpha Decisions & classify via Utility Model',
                },
              ]}
            />
          </div>

          <div className="rounded-2xl border border-[#3D3830]/10 bg-[#FAF7F2] p-4 space-y-2">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-semibold text-[#3D3830]">
                Enable Global Pipeline Logs
              </span>
              <button
                type="button"
                onClick={() => setPipelineLoggingEnabled((v) => !v)}
                className={`rounded-full px-3 py-1 text-[11px] font-medium transition-colors cursor-pointer ${
                  pipelineLoggingEnabled
                    ? 'bg-[#2D6A4F] text-[#FAF7F2]'
                    : 'bg-[#EAE3D7] text-[#5C5449]'
                }`}
              >
                {pipelineLoggingEnabled ? 'On' : 'Off'}
              </button>
            </div>
            <p className="text-[11px] text-[#8B8275] leading-relaxed">
              Records lightweight Stage 1–4 routing telemetry in Admin → Chatbot Logs (never stores complete prompts or Admin Inspector traces for ordinary users).
            </p>
          </div>

          <div className="rounded-2xl border border-[#B8965A]/35 bg-[#FAF7F2] p-4 space-y-2">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-semibold text-[#3D3830]">
                Admin Inspector Capture
              </span>
              <button
                type="button"
                onClick={() => setAdminInspectorCaptureEnabled((v) => !v)}
                className={`rounded-full px-3 py-1 text-[11px] font-medium transition-colors cursor-pointer ${
                  adminInspectorCaptureEnabled
                    ? 'bg-[#1F2229] text-[#F4EFE6]'
                    : 'bg-[#EAE3D7] text-[#5C5449]'
                }`}
              >
                {adminInspectorCaptureEnabled ? 'On' : 'Off'}
              </button>
            </div>
            <p className="text-[11px] text-[#8B8275] leading-relaxed">
              Enabled by default. Captures full diagnostic traces strictly for your own Admin consultations, independent of global logging.
            </p>
          </div>
        </div>
      </section>

      {/* 2C. O01–O12 Orchestration Stage Model Overrides */}
      <section className="rounded-3xl bg-[#FDFBF7] border border-[#3D3830]/12 p-5 sm:p-6 space-y-4">
        <div>
          <h3 className="text-sm font-semibold text-[#3D3830]">
            O01–O12 Orchestration Stage Model Overrides
          </h3>
          <p className="text-xs text-[#8B8275] mt-0.5">
            Optionally override the OpenRouter model per analytical stage. Leave on Inherit Platform Default to use Utility / Consultation defaults.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {(
            [
              { key: 'framing', label: 'Framing & Depth Plan (O01–O04)', fallback: `Default: ${utilityModel}` },
              { key: 'investigation', label: 'Blind Investigation Lenses (O07)', fallback: `Default: ${consultationModel}` },
              { key: 'counter_analysis', label: 'Counter-Analysis (O09)', fallback: `Default: ${consultationModel}` },
              { key: 'refine', label: 'REFINE Adjudication (O10 — Deterministic K10, 0 LLM calls; reserved)', fallback: `Default: ${consultationModel}` },
              { key: 'response_synthesis', label: 'Expression & Synthesis', fallback: `Default: ${consultationModel}` },
              { key: 'memory_extraction', label: 'Memory Extraction (O11)', fallback: `Default: ${utilityModel}` },
            ] as const
          ).map((item) => {
            const val = stageModels[item.key] || '';
            return (
              <div key={item.key} className="rounded-2xl border border-[#3D3830]/10 bg-[#FAF7F2] p-3.5 space-y-2">
                <label className="block text-xs font-bold text-[#3D3830]">{item.label}</label>
                <CustomSelect
                  value={val}
                  onChange={(nextVal) =>
                    setStageModels((prev) => ({
                      ...prev,
                      [item.key]: nextVal ? nextVal : null,
                    }))
                  }
                  options={[
                    { value: '', label: `Inherit (${item.fallback})` },
                    ...allModelOptions,
                  ]}
                />
              </div>
            );
          })}
        </div>
      </section>

      {/* 2D. Override & Model Recovery */}
      <section className="rounded-3xl bg-[#FDFBF7] border border-[#3D3830]/12 p-5 sm:p-6 space-y-4">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="flex items-start gap-2.5">
            <div className="h-9 w-9 rounded-2xl bg-[#EAE3D7]/80 flex items-center justify-center text-[#3D3830] shrink-0">
              <ShieldAlert className="h-4 w-4" />
            </div>
            <div>
              <h3 className="text-sm font-semibold text-[#3D3830]">
                Override &amp; Model Recovery
              </h3>
              <p className="text-xs text-[#8B8275] mt-0.5">
                Precedence: Actor / Recipe Override → Orchestration Stage Override → Global Default (<span className="font-mono">{consultationModel}</span>). Inspect active pins and selectively clear or reassign obsolete models without wiping intentional custom choices.
              </p>
            </div>
          </div>

          <button
            type="button"
            disabled={loadingOverrides}
            onClick={() => void loadOverrideAudit()}
            className="inline-flex items-center gap-1.5 rounded-full border border-[#3D3830]/15 bg-[#FAF7F2] px-3.5 py-2 text-xs font-medium text-[#3D3830] hover:bg-[#F1ECE3] disabled:opacity-50 transition-colors cursor-pointer"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${loadingOverrides ? 'animate-spin' : ''}`} />
            Scan Overrides
          </button>
        </div>

        {(isRetiredOpenRouterModel(consultationModel) ||
          isRetiredOpenRouterModel(utilityModel) ||
          (overrideAudit && overrideAudit.retiredCount > 0)) && (
          <div className="rounded-2xl border border-[#7A3E36]/25 bg-[#7A3E36]/8 px-4 py-3 text-xs text-[#7A3E36] flex items-start gap-2.5">
            <AlertTriangle className="h-4 w-4 shrink-0 mt-0.5" />
            <div className="space-y-1">
              <p className="font-medium">
                Retired model pin detected ({overrideAudit?.retiredCount || 0} scoped override(s)
                {isRetiredOpenRouterModel(consultationModel) ? ' · Consultation default' : ''}
                {isRetiredOpenRouterModel(utilityModel) ? ' · Utility default' : ''}).
              </p>
              <p className="text-[#7A3E36]/90">
                Select retired pins below and click{' '}
                <strong>Clear Selected (Restore Inheritance)</strong> so consultation targets inherit{' '}
                <span className="font-mono">{consultationModel || DEFAULT_OPENROUTER_MODEL}</span>{' '}
                and utility stages/tools inherit{' '}
                <span className="font-mono">{utilityModel || DEFAULT_OPENROUTER_MODEL}</span>.
              </p>
            </div>
          </div>
        )}

        {overrideAudit && overrideAudit.overrides.length > 0 ? (
          <div className="space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap items-center gap-2 text-xs">
                <button
                  type="button"
                  onClick={() =>
                    setSelectedOverrideIds(
                      overrideAudit.overrides
                        .filter((o) => o.isRetired)
                        .map((o) => overrideRowId(o))
                    )
                  }
                  disabled={overrideAudit.retiredCount === 0}
                  className="rounded-full border border-[#3D3830]/15 bg-[#FAF7F2] px-3 py-1.5 text-xs font-medium text-[#3D3830] hover:bg-[#EAE3D7]/70 disabled:opacity-40 cursor-pointer"
                >
                  Select Retired ({overrideAudit.retiredCount})
                </button>
                <button
                  type="button"
                  onClick={() =>
                    setSelectedOverrideIds(overrideAudit.overrides.map((o) => overrideRowId(o)))
                  }
                  className="rounded-full border border-[#3D3830]/15 bg-[#FAF7F2] px-3 py-1.5 text-xs font-medium text-[#3D3830] hover:bg-[#EAE3D7]/70 cursor-pointer"
                >
                  Select All ({overrideAudit.overrides.length})
                </button>
                {selectedOverrideIds.length > 0 && (
                  <button
                    type="button"
                    onClick={() => setSelectedOverrideIds([])}
                    className="rounded-full px-3 py-1.5 text-xs text-[#8B8275] hover:text-[#3D3830] cursor-pointer"
                  >
                    Clear Selection
                  </button>
                )}
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  disabled={reconcilingOverrides || selectedOverrideIds.length === 0}
                  onClick={() => void handleReconcileOverrides()}
                  className="inline-flex items-center gap-1.5 rounded-full bg-[#4A453D] px-3.5 py-1.5 text-xs font-medium text-[#FAF7F2] hover:bg-[#38342E] disabled:opacity-40 transition-colors cursor-pointer"
                >
                  <RotateCcw className="h-3 w-3" />
                  Clear Selected · Restore Inheritance ({selectedOverrideIds.length})
                </button>
              </div>
            </div>

            <div className="overflow-x-auto rounded-2xl border border-[#3D3830]/10">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-[#F1ECE3]/80 border-b border-[#3D3830]/10 text-[10px] uppercase tracking-wider text-[#8B8275]">
                    <th className="py-2.5 px-3 w-10">Pick</th>
                    <th className="py-2.5 px-3 font-semibold">Scope / Target</th>
                    <th className="py-2.5 px-3 font-semibold">Layer</th>
                    <th className="py-2.5 px-3 font-semibold">Pinned Model</th>
                    <th className="py-2.5 px-3 font-semibold">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#3D3830]/8 text-xs">
                  {overrideAudit.overrides.map((item) => {
                    const rowId = overrideRowId(item);
                    const checked = selectedOverrideIds.includes(rowId);
                    return (
                      <tr
                        key={rowId}
                        className={item.isRetired ? 'bg-[#7A3E36]/5' : 'hover:bg-[#FAF7F2]/80'}
                      >
                        <td className="py-2.5 px-3">
                          <input
                            type="checkbox"
                            checked={checked}
                            onChange={(e) =>
                              setSelectedOverrideIds((prev) =>
                                e.target.checked
                                  ? [...prev, rowId]
                                  : prev.filter((id) => id !== rowId)
                              )
                            }
                            aria-label={`Select override ${item.label}`}
                            className="h-3.5 w-3.5 accent-[#4A453D] cursor-pointer"
                          />
                        </td>
                        <td className="py-2.5 px-3">
                          <div className="font-medium text-[#3D3830]">{item.label}</div>
                          <div className="text-[11px] text-[#8B8275]">{item.detail}</div>
                        </td>
                        <td className="py-2.5 px-3 text-[#5C5449] whitespace-nowrap">
                          {item.category}
                        </td>
                        <td className="py-2.5 px-3 font-mono text-[11px] text-[#3D3830]">
                          {item.modelId}
                        </td>
                        <td className="py-2.5 px-3 whitespace-nowrap">
                          {item.isRetired ? (
                            <span className="font-medium text-[#7A3E36]">Retired / Broken</span>
                          ) : item.isActive ? (
                            <span className="text-[#2D6A4F]">Active override</span>
                          ) : (
                            <span className="text-[#8B8275]">Inactive item</span>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        ) : (
          <div className="rounded-2xl border border-dashed border-[#3D3830]/15 bg-[#FAF7F2]/60 px-4 py-4 text-center text-xs text-[#8B8275]">
            {loadingOverrides
              ? 'Scanning active overrides across stages, guides, prompts, recipes, companions, reports, and apps...'
              : 'No scoped model overrides detected — all actors and stages inherit your Global Default models.'}
          </div>
        )}
      </section>

      {/* 3. Custom OpenRouter Model Registry */}
      <section className="rounded-3xl bg-[#FDFBF7] border border-[#3D3830]/12 p-5 sm:p-6 space-y-4">
        <div>
          <h3 className="text-sm font-semibold text-[#3D3830]">Custom OpenRouter Models Registry</h3>
          <p className="text-xs text-[#8B8275] mt-0.5">
            Register any OpenRouter model ID here so it appears in all Admin dropdowns across Prompt Library, Recipes, Chatbot, and Reports.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-[1.5fr_1.1fr_0.9fr_1.2fr_auto] gap-2.5 items-end">
          <div>
            <label className="block text-[11px] font-bold uppercase tracking-wider text-[#3D3830] mb-1">
              OpenRouter Model ID
            </label>
            <input
              type="text"
              value={newModelId}
              onChange={(e) => setNewModelId(e.target.value)}
              placeholder="e.g. x-ai/grok-3-mini"
              className="w-full rounded-xl border border-[#3D3830]/15 bg-[#FAF7F2] px-3 py-2 font-mono text-xs text-[#3D3830]"
            />
          </div>
          <div>
            <label className="block text-[11px] font-bold uppercase tracking-wider text-[#3D3830] mb-1">
              Display Label
            </label>
            <input
              type="text"
              value={newModelLabel}
              onChange={(e) => setNewModelLabel(e.target.value)}
              placeholder="e.g. Grok 3 Mini"
              className="w-full rounded-xl border border-[#3D3830]/15 bg-[#FAF7F2] px-3 py-2 text-xs text-[#3D3830]"
            />
          </div>
          <div>
            <label className="block text-[11px] font-bold uppercase tracking-wider text-[#3D3830] mb-1">
              Provider
            </label>
            <input
              type="text"
              value={newModelProvider}
              onChange={(e) => setNewModelProvider(e.target.value)}
              placeholder="e.g. xAI"
              className="w-full rounded-xl border border-[#3D3830]/15 bg-[#FAF7F2] px-3 py-2 text-xs text-[#3D3830]"
            />
          </div>
          <div>
            <label className="block text-[11px] font-bold uppercase tracking-wider text-[#3D3830] mb-1">
              Notes (optional)
            </label>
            <input
              type="text"
              value={newModelNotes}
              onChange={(e) => setNewModelNotes(e.target.value)}
              placeholder="Fast Sanskrit reasoning"
              className="w-full rounded-xl border border-[#3D3830]/15 bg-[#FAF7F2] px-3 py-2 text-xs text-[#3D3830]"
            />
          </div>
          <button
            type="button"
            disabled={addingModel || !newModelId.trim()}
            onClick={() => void handleAddCustomModel()}
            className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-[#4A453D] px-4 py-2 text-xs font-semibold text-[#FAF7F2] hover:bg-[#38342E] disabled:opacity-50 transition-colors cursor-pointer"
          >
            <Plus className="h-3.5 w-3.5" />
            {addingModel ? 'Saving...' : 'Add Model'}
          </button>
        </div>

        <p className="text-[11px] text-[#8B8275]">
          Adding or removing a model saves immediately and updates all Admin dropdowns without changing any active astrologer, global default, or stage model assignment. Model tests only run when you click <strong>Test Model</strong>.
        </p>

        {customModels.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-[#3D3830]/15 bg-[#FAF7F2]/60 px-4 py-5 text-center text-xs text-[#8B8275]">
            No custom models added yet. Built-in models ({builtinModels.length}) are already available in every selector.
          </div>
        ) : (
          <div className="overflow-x-auto rounded-2xl border border-[#3D3830]/10">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-[#F1ECE3]/80 border-b border-[#3D3830]/10 text-[10px] uppercase tracking-wider text-[#3D3830]">
                  <th className="py-2.5 px-4 font-bold">Label</th>
                  <th className="py-2.5 px-4 font-bold">OpenRouter Model ID</th>
                  <th className="py-2.5 px-4 font-bold">Provider</th>
                  <th className="py-2.5 px-4 font-bold">Notes</th>
                  <th className="py-2.5 px-4 font-bold text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#3D3830]/8 text-xs">
                {customModels.map((m) => (
                  <React.Fragment key={m.id}>
                    <tr className="hover:bg-[#FAF7F2]/80">
                      <td className="py-2.5 px-4 font-semibold text-[#3D3830]">
                        {m.label}
                        {isRetiredOpenRouterModel(m.id) && (
                          <span className="ml-2 text-[10px] font-semibold text-[#7A3E36]">
                            (Retired)
                          </span>
                        )}
                      </td>
                      <td className="py-2.5 px-4 font-mono text-[11px] text-[#5C5449]">{m.id}</td>
                      <td className="py-2.5 px-4 text-[#5C5449]">{m.provider || '—'}</td>
                      <td className="py-2.5 px-4 text-[#8B8275]">{m.notes || '—'}</td>
                      <td className="py-2.5 px-4 text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-1.5">
                          <button
                            type="button"
                            disabled={testingModelId !== null}
                            onClick={() => void handleTestModel(m.id)}
                            className="inline-flex items-center gap-1 rounded-full border border-[#3D3830]/18 bg-[#FAF7F2] px-2.5 py-1 text-[11px] font-semibold text-[#3D3830] hover:bg-[#EAE3D7]/80 disabled:opacity-50 cursor-pointer"
                          >
                            <Zap className="h-3 w-3 text-[#8B7355]" />
                            {testingModelId === m.id ? 'Testing...' : 'Test Model'}
                          </button>
                          <button
                            type="button"
                            disabled={removingModelId === m.id}
                            onClick={() => void handleRemoveCustomModel(m.id)}
                            className="inline-flex items-center justify-center rounded-lg p-1.5 text-[#7A3E36] hover:bg-[#7A3E36]/10 disabled:opacity-40 cursor-pointer"
                            aria-label={`Remove ${m.label}`}
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                    {modelProbeResults[m.id] && (
                      <tr className="bg-[#FAF7F2]/60">
                        <td colSpan={5} className="px-4 pb-3 pt-0">
                          {renderModelProbeResult(m.id)}
                        </td>
                      </tr>
                    )}
                  </React.Fragment>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
};

export default AdminAiSettings;
