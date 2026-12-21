import React, { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertTriangle,
  ArrowUpRight,
  Check,
  Download,
  FileJson,
  ShieldAlert,
  Upload,
  X,
} from 'lucide-react';
import CustomSelect from '../app/CustomSelect';

export type ChatbotEngineIoScope =
  | 'all'
  | 'adaptive_ci'
  | 'specialists'
  | 'guide'
  | 'global_defaults'
  | 'inference_defaults'
  | 'engine'
  | 'playbooks'
  | 'rules'
  | 'birth_chart';

interface GenericChangeItem {
  key: string;
  subKey?: string;
  action: 'add' | 'update' | 'remove' | 'clear';
  detail?: string;
}

interface MissingPromptSlugCheck {
  slug: string;
  location: string;
  active: boolean;
  severity: 'warning' | 'info';
  detail: string;
}

interface ModelIssueCheck {
  modelId: string;
  location: string;
  status: 'retired' | 'unknown';
  detail: string;
}

interface SkippedGuideSlugCheck {
  slug: string;
  location: string;
  reason: string;
}

interface DependencyChecks {
  missingPromptSlugs: MissingPromptSlugCheck[];
  modelIssues: ModelIssueCheck[];
  skippedGuideSlugs: SkippedGuideSlugCheck[];
  strippedUnsafeKeys: string[];
  errors: string[];
}

interface ImportPreviewResult {
  engineChanges: Array<{ key: string; subKey?: string; action: 'add' | 'update' | 'remove' }>;
  playbookChanges: Array<{ playbookId: string; action: 'add' | 'update' | 'remove' }>;
  ruleChanges: Array<{ target: string; action: 'update' | 'clear'; ruleCount: number }>;
  birthChartChanges: Array<{ field: string; action: 'update' }>;
  adaptiveCiChanges?: GenericChangeItem[];
  specialistChanges?: GenericChangeItem[];
  guideChanges?: GenericChangeItem[];
  globalDefaultsChanges?: GenericChangeItem[];
  inferenceChanges?: GenericChangeItem[];
  warnings: string[];
  destructiveWarnings?: string[];
  dependencyChecks?: DependencyChecks;
  totalChanges: number;
}

interface ChatbotEngineImportExportModalProps {
  isOpen: boolean;
  onClose: () => void;
  selectedGuide: string;
  selectedGuideName: string;
  initialScope?: ChatbotEngineIoScope;
  initialFocus?: 'export' | 'import' | null;
  getAccessToken: () => Promise<string | null>;
  onImportSuccess: (message: string) => Promise<void>;
  onNavigateAdminSection?: (path: string) => void;
}

function downloadJsonFile(data: unknown, filename: string) {
  const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

const SCOPE_OPTIONS: Array<{
  value: ChatbotEngineIoScope;
  label: string;
  description: string;
}> = [
  {
    value: 'all',
    label: 'Full Studio Bundle',
    description:
      'All scopes: Adaptive CI, Guide configs, Defaults & Ordering, Non-secret Inference, Engine prompts, Playbooks, Rules & Birth Chart settings.',
  },
  {
    value: 'adaptive_ci',
    label: 'Adaptive CI — Execution & Routing',
    description:
      'Execution mode, Direct CI fields, and full adaptive_ci_config (master/general/temporal/output slugs, Jev settings, toggles & cartridges).',
  },
  {
    value: 'specialists',
    label: 'Specialist Catalogue — Cartridges Only',
    description:
      'Only adaptive_ci_config.cartridges[] routing catalogue (order, labels, slugs, routing descriptions, enabled/published & mandatory flags).',
  },
  {
    value: 'guide',
    label: 'Guide Config — Overrides & Prompt Row',
    description:
      'Per-guide welcome text, style, features, modular rules, suggestions, model override, output format, discover override & system_prompts row.',
  },
  {
    value: 'global_defaults',
    label: 'Defaults & Ordering',
    description:
      'Default expert/mode/output/language/tone/length, numeric font, expert/mode/language ordering, global features & conversational rules.',
  },
  {
    value: 'inference_defaults',
    label: 'Non-Secret Inference Defaults',
    description:
      'Allow-listed AI defaults ONLY (models, Jev toggle/model & token_limits). Never exports or accepts API keys or custom models.',
  },
  {
    value: 'engine',
    label: 'Engine Prompts, Laws & Contracts',
    description:
      'Vedic & Western Stages 1–4, Deep Audit, Companion, Memory & Natal Kernel prompt overrides.',
  },
  {
    value: 'playbooks',
    label: 'Canonical Playbook Overrides',
    description: 'Per-playbook timing stack, formula cartridges & custom instructions.',
  },
  {
    value: 'rules',
    label: 'Modular Rules & Guardrails',
    description: 'Per-guide drag-and-drop modular rules + global conversational rules.',
  },
  {
    value: 'birth_chart',
    label: 'Birth Chart Conversion Settings',
    description: 'FreeAstrologyAPI options & Layer B Natal Narrative Kernel parameters.',
  },
];

const ACTION_BADGE_CLASSES: Record<string, string> = {
  add: 'text-[#2D6A4F]',
  update: 'text-[#8B7355]',
  remove: 'text-[#7A3E36]',
  clear: 'text-[#7A3E36]',
};

const ChatbotEngineImportExportModal: React.FC<ChatbotEngineImportExportModalProps> = ({
  isOpen,
  onClose,
  selectedGuide,
  selectedGuideName,
  initialScope = 'all',
  initialFocus = null,
  getAccessToken,
  onImportSuccess,
  onNavigateAdminSection,
}) => {
  const [scope, setScope] = useState<ChatbotEngineIoScope>(initialScope);
  const [guideFilter, setGuideFilter] = useState<'all' | 'active'>('active');
  const [includeDefaults, setIncludeDefaults] = useState(true);
  const [includeAvatars, setIncludeAvatars] = useState(false);
  const [replaceMode, setReplaceMode] = useState<'merge' | 'replace'>('merge');
  const [confirmOverwrite, setConfirmOverwrite] = useState(false);
  const [rawJson, setRawJson] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [preview, setPreview] = useState<ImportPreviewResult | null>(null);

  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const exportSectionRef = useRef<HTMLDivElement | null>(null);
  const importSectionRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!isOpen) return;
    setScope(initialScope);
    setConfirmOverwrite(false);
    setError(null);
    setStatusMessage(null);
    setPreview(null);
    if (initialFocus) {
      window.setTimeout(() => {
        const target =
          initialFocus === 'import'
            ? importSectionRef.current
            : exportSectionRef.current;
        target?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
      }, 60);
    }
  }, [isOpen, initialScope, initialFocus]);

  if (!isOpen) return null;

  const resetPreview = () => {
    setPreview(null);
    setConfirmOverwrite(false);
  };

  const handleExport = async () => {
    setBusy(true);
    setError(null);
    setStatusMessage(null);
    try {
      const token = await getAccessToken();
      const params = new URLSearchParams({
        scope,
        includeDefaults: includeDefaults ? '1' : '0',
      });
      if ((scope === 'rules' || scope === 'guide') && guideFilter === 'active' && selectedGuide) {
        params.set('guide', selectedGuide);
      }
      if ((scope === 'guide' || scope === 'all') && includeAvatars) {
        params.set('includeAvatars', '1');
      }

      const res = await fetch(`/api/admin/settings/chatbot/export?${params.toString()}`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to export JSON bundle');

      const suffix =
        (scope === 'rules' || scope === 'guide') && guideFilter === 'active'
          ? `${scope}-${selectedGuide}`
          : scope;
      const filename = `cosmic-council-chatbot-${suffix}.json`;
      downloadJsonFile(data, filename);
      setStatusMessage(`Downloaded ${filename}.`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Export failed');
    } finally {
      setBusy(false);
    }
  };

  const parseUploadedJson = (): unknown => {
    if (!rawJson.trim()) {
      throw new Error('Paste or load a JSON file before validating or importing.');
    }
    try {
      return JSON.parse(rawJson);
    } catch {
      throw new Error('Malformed JSON syntax — check commas, quotes, or brackets.');
    }
  };

  const handleDryRun = async () => {
    setBusy(true);
    setError(null);
    setStatusMessage(null);
    resetPreview();
    try {
      const parsed = parseUploadedJson();
      const token = await getAccessToken();
      const res = await fetch('/api/admin/settings/chatbot/import', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          bundle: parsed,
          scope,
          guideSlug: selectedGuide,
          replaceMode,
          dryRun: true,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Dry-run validation failed');
      setPreview(data.preview || null);
      const blockingCount = data.preview?.dependencyChecks?.errors?.length ?? 0;
      if (blockingCount > 0) {
        setStatusMessage(null);
        setError(`Validation found ${blockingCount} blocking error(s). Fix them before applying.`);
      } else {
        setStatusMessage('Validation passed. Review the diff and dependency checks before applying.');
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Validation failed');
    } finally {
      setBusy(false);
    }
  };

  const handleApplyImport = async () => {
    setBusy(true);
    setError(null);
    setStatusMessage(null);
    try {
      const parsed = parseUploadedJson();
      const token = await getAccessToken();
      const res = await fetch('/api/admin/settings/chatbot/import', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          bundle: parsed,
          scope,
          guideSlug: selectedGuide,
          replaceMode,
          dryRun: false,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Import failed');

      const total = data.preview?.totalChanges ?? 0;
      await onImportSuccess(
        `Imported ${total} change${total === 1 ? '' : 's'} into Chatbot Studio configuration.`
      );
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Import failed');
    } finally {
      setBusy(false);
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      setRawJson(typeof reader.result === 'string' ? reader.result : '');
      resetPreview();
      setError(null);
      setStatusMessage(
        `Loaded ${file.name} (${Math.round(file.size / 1024)} KB). Click Validate & Preview Diff.`
      );
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  const deps = preview?.dependencyChecks;
  const blockingErrors = deps?.errors || [];
  const destructiveWarnings = preview?.destructiveWarnings || [];
  const adaptiveCiChanges = preview?.adaptiveCiChanges || [];
  const specialistChanges = preview?.specialistChanges || [];
  const guideChanges = preview?.guideChanges || [];
  const globalDefaultsChanges = preview?.globalDefaultsChanges || [];
  const inferenceChanges = preview?.inferenceChanges || [];

  const hasDependencyIssues = Boolean(
    deps &&
      (deps.missingPromptSlugs.length > 0 ||
        deps.modelIssues.length > 0 ||
        deps.skippedGuideSlugs.length > 0 ||
        deps.strippedUnsafeKeys.length > 0 ||
        deps.errors.length > 0)
  );

  const needsOverwriteConfirm = replaceMode === 'replace';
  const applyDisabled =
    busy ||
    !rawJson.trim() ||
    !preview ||
    blockingErrors.length > 0 ||
    (needsOverwriteConfirm && !confirmOverwrite);

  const renderShortcut = (label: string, path: string) => {
    const cls =
      'inline-flex items-center gap-1 text-[11px] font-medium text-[#5C5449] hover:text-[#3D3830] underline decoration-[#3D3830]/25 underline-offset-2 cursor-pointer';
    if (onNavigateAdminSection) {
      return (
        <button
          type="button"
          onClick={() => {
            onClose();
            onNavigateAdminSection(path);
          }}
          className={cls}
        >
          <span>{label}</span>
          <ArrowUpRight className="h-3 w-3" />
        </button>
      );
    }
    return (
      <Link to={path} onClick={onClose} className={cls}>
        <span>{label}</span>
        <ArrowUpRight className="h-3 w-3" />
      </Link>
    );
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#1F2229]/55 backdrop-blur-xs p-4">
      <div className="w-full max-w-3xl max-h-[90vh] flex flex-col rounded-3xl border border-[#3D3830]/18 bg-[#FAF7F2] shadow-2xl overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between gap-3 px-6 py-4 border-b border-[#3D3830]/12 bg-[#FDFBF7] shrink-0">
          <div className="flex items-center gap-2.5 min-w-0">
            <FileJson className="h-5 w-5 text-[#8B7355] shrink-0" />
            <div className="min-w-0">
              <h3 className="font-cc-display text-2xl font-medium text-[#3D3830] truncate">
                Chatbot Studio — Scoped Export / Import
              </h3>
              <p className="text-xs text-[#8B8275] truncate">
                Schema <span className="font-mono">v1</span> · Backward-compatible, dependency-validated, zero secrets or user data.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close Export/Import modal"
            className="p-2 rounded-full text-[#5C5449] hover:bg-[#EAE3D7] hover:text-[#3D3830] cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-6 space-y-5">
          {error && (
            <div className="rounded-2xl border border-[#7A3E36]/25 bg-[#7A3E36]/8 px-4 py-3 text-xs text-[#7A3E36] flex items-start gap-2">
              <AlertTriangle className="h-4 w-4 shrink-0 mt-0.5" />
              <span>{error}</span>
            </div>
          )}
          {statusMessage && (
            <div className="rounded-2xl border border-[#2D6A4F]/25 bg-[#2D6A4F]/8 px-4 py-3 text-xs text-[#2D6A4F] flex items-center gap-2">
              <Check className="h-4 w-4 shrink-0" />
              <span>{statusMessage}</span>
            </div>
          )}

          {/* Scope Selector */}
          <div className="rounded-2xl border border-[#3D3830]/12 bg-[#FDFBF7] p-4 space-y-3">
            <label className="block text-xs font-semibold text-[#3D3830]">
              Target Scope
            </label>
            <CustomSelect
              value={scope}
              onChange={(val) => {
                setScope(val as ChatbotEngineIoScope);
                resetPreview();
              }}
              ariaLabel="Export or import scope"
              surface="canvas"
              className="w-full"
              options={SCOPE_OPTIONS}
            />

            {(scope === 'rules' || scope === 'guide') && (
              <div className="flex flex-wrap items-center gap-2 pt-1">
                <span className="text-xs text-[#5C5449]">
                  {scope === 'guide' ? 'Guide Export Filter:' : 'Rules Export Filter:'}
                </span>
                <button
                  type="button"
                  onClick={() => {
                    setGuideFilter('active');
                    resetPreview();
                  }}
                  className={`rounded-full px-3 py-1 text-xs font-medium cursor-pointer ${
                    guideFilter === 'active'
                      ? 'bg-[#4A453D] text-[#FAF7F2]'
                      : 'bg-[#F1ECE3] text-[#5C5449]'
                  }`}
                >
                  Active Guide Only ({selectedGuideName})
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setGuideFilter('all');
                    resetPreview();
                  }}
                  className={`rounded-full px-3 py-1 text-xs font-medium cursor-pointer ${
                    guideFilter === 'all'
                      ? 'bg-[#4A453D] text-[#FAF7F2]'
                      : 'bg-[#F1ECE3] text-[#5C5449]'
                  }`}
                >
                  {scope === 'guide' ? 'All Guides' : 'All Guides + Global Rules'}
                </button>
              </div>
            )}
          </div>

          {/* Export Section */}
          <div
            ref={exportSectionRef}
            className="rounded-2xl border border-[#3D3830]/12 bg-[#FDFBF7] p-4 space-y-3"
          >
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h4 className="text-sm font-semibold text-[#3D3830]">1. Export JSON Snapshot</h4>
                <p className="text-xs text-[#8B8275] mt-0.5">
                  Download sanitized configuration state for the selected scope. API keys and user data are always excluded.
                </p>
              </div>
              <button
                type="button"
                disabled={busy}
                onClick={() => void handleExport()}
                className="inline-flex items-center gap-1.5 rounded-full bg-[#4A453D] px-4 py-2 text-xs font-medium text-[#FAF7F2] hover:bg-[#38342E] disabled:opacity-50 transition-colors cursor-pointer"
              >
                <Download className="h-3.5 w-3.5" />
                <span>{busy ? 'Exporting...' : 'Download JSON'}</span>
              </button>
            </div>

            <div className="flex flex-col gap-2">
              {(scope === 'all' || scope === 'engine' || scope === 'playbooks') && (
                <label className="inline-flex items-center gap-2 text-xs text-[#5C5449] cursor-pointer">
                  <input
                    type="checkbox"
                    checked={includeDefaults}
                    onChange={(e) => setIncludeDefaults(e.target.checked)}
                    className="rounded border-[#3D3830]/25 accent-[#4A453D]"
                  />
                  <span>Include Code Defaults &amp; Canonical Playbook reference in export</span>
                </label>
              )}

              {(scope === 'all' || scope === 'guide') && (
                <label className="inline-flex items-center gap-2 text-xs text-[#5C5449] cursor-pointer">
                  <input
                    type="checkbox"
                    checked={includeAvatars}
                    onChange={(e) => {
                      setIncludeAvatars(e.target.checked);
                      resetPreview();
                    }}
                    className="rounded border-[#3D3830]/25 accent-[#4A453D]"
                  />
                  <span>Include Guide Avatars / DP (may increase JSON file size)</span>
                </label>
              )}
            </div>
          </div>

          {/* Import Section */}
          <div
            ref={importSectionRef}
            className="rounded-2xl border border-[#3D3830]/12 bg-[#FDFBF7] p-4 space-y-3.5"
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h4 className="text-sm font-semibold text-[#3D3830]">2. Import JSON Bundle</h4>
                <p className="text-xs text-[#8B8275] mt-0.5">
                  Upload a <span className="font-mono">.json</span> file or paste JSON below. Run validation to inspect diffs and dependencies before applying.
                </p>
              </div>
              <div className="flex items-center gap-2">
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="application/json,.json"
                  onChange={handleFileChange}
                  className="hidden"
                />
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="inline-flex items-center gap-1.5 rounded-full border border-[#3D3830]/18 bg-[#FAF7F2] px-3.5 py-1.5 text-xs font-medium text-[#3D3830] hover:bg-[#F1ECE3] cursor-pointer"
                >
                  <Upload className="h-3.5 w-3.5" />
                  <span>Load .json File</span>
                </button>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <span className="text-xs text-[#5C5449]">Import Strategy:</span>
              <button
                type="button"
                onClick={() => {
                  setReplaceMode('merge');
                  resetPreview();
                }}
                className={`rounded-full px-3 py-1 text-xs font-medium cursor-pointer ${
                  replaceMode === 'merge'
                    ? 'bg-[#4A453D] text-[#FAF7F2]'
                    : 'bg-[#F1ECE3] text-[#5C5449]'
                }`}
              >
                Merge with existing overrides
              </button>
              <button
                type="button"
                onClick={() => {
                  setReplaceMode('replace');
                  resetPreview();
                }}
                className={`rounded-full px-3 py-1 text-xs font-medium cursor-pointer ${
                  replaceMode === 'replace'
                    ? 'bg-[#7A3E36] text-[#FAF7F2]'
                    : 'bg-[#F1ECE3] text-[#5C5449]'
                }`}
              >
                Replace selected scope cleanly
              </button>
            </div>

            <textarea
              rows={8}
              value={rawJson}
              onChange={(e) => {
                setRawJson(e.target.value);
                resetPreview();
              }}
              placeholder='Paste exported "cosmic_council.chatbot_engine_bundle.v1" JSON here...'
              className="w-full rounded-2xl border border-[#3D3830]/15 bg-[#FAF7F2] p-3.5 font-mono text-xs leading-relaxed text-[#3D3830] focus:border-[#3D3830]/40 focus:outline-none resize-y"
            />

            {/* Overwrite Warning & Confirmation (Replace Mode) */}
            {preview && needsOverwriteConfirm && (
              <div className="rounded-2xl border border-[#7A3E36]/35 bg-[#7A3E36]/8 p-3.5 space-y-2.5 text-xs text-[#3D3830]">
                <div className="flex items-start gap-2 text-[#7A3E36] font-semibold">
                  <ShieldAlert className="h-4 w-4 shrink-0 mt-0.5" />
                  <span>Replace Mode Overwrite Warning</span>
                </div>
                {destructiveWarnings.length > 0 ? (
                  <ul className="space-y-1 text-[11px] text-[#5C5449] pl-6 list-disc">
                    {destructiveWarnings.map((w, idx) => (
                      <li key={idx}>{w}</li>
                    ))}
                  </ul>
                ) : (
                  <p className="text-[11px] text-[#5C5449] pl-6">
                    Existing entries in the selected scope that are omitted from this bundle will be cleared or reset to defaults.
                  </p>
                )}
                <label className="flex items-start gap-2 pt-1 pl-6 text-[11px] font-medium text-[#7A3E36] cursor-pointer">
                  <input
                    type="checkbox"
                    checked={confirmOverwrite}
                    onChange={(e) => setConfirmOverwrite(e.target.checked)}
                    className="mt-0.5 rounded border-[#7A3E36]/40 accent-[#7A3E36]"
                  />
                  <span>
                    I understand Replace Mode may clear or overwrite existing settings in the imported scope(s).
                  </span>
                </label>
              </div>
            )}

            <div className="flex flex-wrap items-center justify-end gap-2">
              <button
                type="button"
                disabled={busy || !rawJson.trim()}
                onClick={() => void handleDryRun()}
                className="inline-flex items-center gap-1.5 rounded-full border border-[#3D3830]/20 bg-[#FAF7F2] px-4 py-2 text-xs font-medium text-[#3D3830] hover:bg-[#F1ECE3] disabled:opacity-45 cursor-pointer"
              >
                <span>Validate &amp; Preview Diff</span>
              </button>
              <button
                type="button"
                disabled={applyDisabled}
                title={
                  !preview
                    ? 'Run Validate & Preview Diff first'
                    : blockingErrors.length > 0
                      ? 'Resolve blocking errors before importing'
                      : needsOverwriteConfirm && !confirmOverwrite
                        ? 'Confirm Replace Mode overwrite warning first'
                        : undefined
                }
                onClick={() => void handleApplyImport()}
                className={`inline-flex items-center gap-1.5 rounded-full px-5 py-2 text-xs font-medium text-[#FAF7F2] disabled:opacity-45 disabled:cursor-not-allowed cursor-pointer ${
                  replaceMode === 'replace'
                    ? 'bg-[#7A3E36] hover:bg-[#612F29]'
                    : 'bg-[#4A453D] hover:bg-[#38342E]'
                }`}
              >
                <Check className="h-3.5 w-3.5" />
                <span>{busy ? 'Importing...' : 'Apply Import'}</span>
              </button>
            </div>

            {/* Dry Run Diff & Dependency Validation Summary */}
            {preview && (
              <div className="rounded-2xl border border-[#3D3830]/15 bg-[#FAF7F2] p-4 space-y-3 text-xs">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="font-semibold text-[#3D3830]">
                    Dry-Run Diff Summary ({preview.totalChanges} change{preview.totalChanges === 1 ? '' : 's'})
                  </span>
                  <span className="font-mono text-[10.5px] text-[#8B8275] tabular-nums">
                    Adaptive CI: {adaptiveCiChanges.length} · Specialists: {specialistChanges.length} · Guides: {guideChanges.length} · Defaults: {globalDefaultsChanges.length} · Inference: {inferenceChanges.length} · Engine: {preview.engineChanges.length} · Playbooks: {preview.playbookChanges.length} · Rules: {preview.ruleChanges.length} · Birth Chart: {preview.birthChartChanges.length}
                  </span>
                </div>

                {/* Structured Dependency Validation Box */}
                {deps && hasDependencyIssues && (
                  <div className="rounded-xl border border-[#3D3830]/14 bg-[#FDFBF7] p-3 space-y-2.5 text-[11px]">
                    <div className="font-semibold text-[#3D3830]">Dependency Validation</div>

                    {deps.errors.length > 0 && (
                      <div className="rounded-lg border border-[#7A3E36]/30 bg-[#7A3E36]/10 p-2 space-y-1 text-[#7A3E36]">
                        <div className="font-semibold">Blocking Errors ({deps.errors.length})</div>
                        {deps.errors.map((msg, i) => (
                          <p key={i}>• {msg}</p>
                        ))}
                      </div>
                    )}

                    {deps.strippedUnsafeKeys.length > 0 && (
                      <div className="rounded-lg border border-[#7A3E36]/30 bg-[#7A3E36]/8 p-2 space-y-1 text-[#7A3E36]">
                        <div className="font-semibold">
                          Stripped Sensitive / Credential Keys ({deps.strippedUnsafeKeys.length})
                        </div>
                        <p className="font-mono text-[10.5px] break-all">
                          {deps.strippedUnsafeKeys.join(', ')}
                        </p>
                      </div>
                    )}

                    {deps.missingPromptSlugs.length > 0 && (
                      <div className="space-y-1">
                        <div className="font-semibold text-[#5C5449]">
                          Missing Prompt Slugs ({deps.missingPromptSlugs.length})
                        </div>
                        <div className="max-h-28 overflow-y-auto space-y-1 pr-1">
                          {deps.missingPromptSlugs.map((m, i) => (
                            <div
                              key={`${m.location}-${i}`}
                              className="flex items-start justify-between gap-2 rounded-md border border-[#3D3830]/10 bg-[#FAF7F2] px-2 py-1"
                            >
                              <div className="min-w-0">
                                <span className="font-mono text-[#3D3830]">{m.slug}</span>
                                <span className="text-[#8B8275] ml-1.5">({m.location})</span>
                              </div>
                              <span
                                className={`shrink-0 rounded border px-1.5 py-0.5 text-[9.5px] font-bold uppercase ${
                                  m.active
                                    ? 'border-[#B8965A]/45 bg-[#B8965A]/15 text-[#7A3E36]'
                                    : 'border-[#3D3830]/15 bg-[#EAE3D7] text-[#5C5449]'
                                }`}
                              >
                                {m.active ? 'Active' : 'Disabled / Draft'}
                              </span>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}

                    {deps.modelIssues.length > 0 && (
                      <div className="space-y-1">
                        <div className="font-semibold text-[#5C5449]">
                          Unknown / Retired Model IDs ({deps.modelIssues.length})
                        </div>
                        <div className="max-h-28 overflow-y-auto space-y-1 pr-1">
                          {deps.modelIssues.map((m, i) => (
                            <div
                              key={`${m.location}-${i}`}
                              className="flex items-start justify-between gap-2 rounded-md border border-[#3D3830]/10 bg-[#FAF7F2] px-2 py-1"
                            >
                              <div className="min-w-0">
                                <span className="font-mono text-[#3D3830]">{m.modelId}</span>
                                <p className="text-[10px] text-[#8B8275] truncate">
                                  {m.location} — {m.detail}
                                </p>
                              </div>
                              <span
                                className={`shrink-0 rounded border px-1.5 py-0.5 text-[9.5px] font-bold uppercase ${
                                  m.status === 'retired'
                                    ? 'border-[#7A3E36]/35 bg-[#7A3E36]/10 text-[#7A3E36]'
                                    : 'border-[#B8965A]/45 bg-[#B8965A]/15 text-[#5C5449]'
                                }`}
                              >
                                {m.status === 'retired' ? 'Retired' : 'Unknown'}
                              </span>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}

                    {deps.skippedGuideSlugs.length > 0 && (
                      <div className="space-y-1">
                        <div className="font-semibold text-[#5C5449]">
                          Skipped Unknown Guide Slugs ({deps.skippedGuideSlugs.length})
                        </div>
                        <p className="font-mono text-[10.5px] text-[#7A3E36]">
                          {deps.skippedGuideSlugs.map((g) => `${g.slug} (${g.location})`).join(', ')}
                        </p>
                      </div>
                    )}
                  </div>
                )}

                {preview.warnings.length > 0 && (
                  <div className="rounded-xl border border-[#B8965A]/30 bg-[#B8965A]/10 p-2.5 space-y-1 text-[11px] text-[#3D3830]">
                    {preview.warnings.map((w, i) => (
                      <p key={i}>• {w}</p>
                    ))}
                  </div>
                )}

                {preview.totalChanges === 0 ? (
                  <p className="text-[#8B8275]">
                    No differences detected — imported values already match active database settings.
                  </p>
                ) : (
                  <div className="max-h-52 overflow-y-auto space-y-1.5 pr-1 font-mono text-[11px]">
                    {adaptiveCiChanges.map((c, idx) => (
                      <div key={`aci-${idx}`} className="flex items-center justify-between gap-2 text-[#3D3830]">
                        <span>
                          adaptiveCi.{c.key}
                          {c.subKey ? `.${c.subKey}` : ''}
                        </span>
                        <span className={`uppercase ${ACTION_BADGE_CLASSES[c.action] || 'text-[#8B7355]'}`}>
                          {c.action}
                        </span>
                      </div>
                    ))}
                    {specialistChanges.map((c, idx) => (
                      <div key={`spec-${idx}`} className="flex items-center justify-between gap-2 text-[#3D3830]">
                        <span>
                          specialists.{c.subKey || c.key}
                        </span>
                        <span className={`uppercase ${ACTION_BADGE_CLASSES[c.action] || 'text-[#8B7355]'}`}>
                          {c.action}
                        </span>
                      </div>
                    ))}
                    {guideChanges.map((c, idx) => (
                      <div key={`guide-${idx}`} className="flex items-center justify-between gap-2 text-[#3D3830]">
                        <span>
                          guide.{c.key}
                          {c.subKey ? `.${c.subKey}` : ''}
                        </span>
                        <span className={`uppercase ${ACTION_BADGE_CLASSES[c.action] || 'text-[#8B7355]'}`}>
                          {c.action}
                        </span>
                      </div>
                    ))}
                    {globalDefaultsChanges.map((c, idx) => (
                      <div key={`gd-${idx}`} className="flex items-center justify-between gap-2 text-[#3D3830]">
                        <span>
                          globalDefaults.{c.key}
                          {c.subKey ? `.${c.subKey}` : ''}
                        </span>
                        <span className={`uppercase ${ACTION_BADGE_CLASSES[c.action] || 'text-[#8B7355]'}`}>
                          {c.action}
                        </span>
                      </div>
                    ))}
                    {inferenceChanges.map((c, idx) => (
                      <div key={`inf-${idx}`} className="flex items-center justify-between gap-2 text-[#3D3830]">
                        <span>
                          inferenceDefaults.{c.key}
                          {c.subKey ? `.${c.subKey}` : ''}
                        </span>
                        <span className={`uppercase ${ACTION_BADGE_CLASSES[c.action] || 'text-[#8B7355]'}`}>
                          {c.action}
                        </span>
                      </div>
                    ))}
                    {preview.engineChanges.map((c, idx) => (
                      <div key={`eng-${idx}`} className="flex items-center justify-between gap-2 text-[#3D3830]">
                        <span>
                          engine.{c.key}
                          {c.subKey ? `.${c.subKey}` : ''}
                        </span>
                        <span className={`uppercase ${ACTION_BADGE_CLASSES[c.action] || 'text-[#8B7355]'}`}>
                          {c.action}
                        </span>
                      </div>
                    ))}
                    {preview.playbookChanges.map((c, idx) => (
                      <div key={`pb-${idx}`} className="flex items-center justify-between gap-2 text-[#3D3830]">
                        <span>playbook.{c.playbookId}</span>
                        <span className={`uppercase ${ACTION_BADGE_CLASSES[c.action] || 'text-[#8B7355]'}`}>
                          {c.action}
                        </span>
                      </div>
                    ))}
                    {preview.ruleChanges.map((c, idx) => (
                      <div key={`rule-${idx}`} className="flex items-center justify-between gap-2 text-[#3D3830]">
                        <span>
                          rules.{c.target} ({c.ruleCount} block{c.ruleCount === 1 ? '' : 's'})
                        </span>
                        <span className={`uppercase ${ACTION_BADGE_CLASSES[c.action] || 'text-[#8B7355]'}`}>
                          {c.action}
                        </span>
                      </div>
                    ))}
                    {preview.birthChartChanges.map((c, idx) => (
                      <div key={`bc-${idx}`} className="flex items-center justify-between gap-2 text-[#3D3830]">
                        <span>birthChartConversion.{c.field}</span>
                        <span className="uppercase text-[#8B7355]">{c.action}</span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>
        </div>

        {/* Footer — Standalone Exports Shortcuts */}
        <div className="flex flex-wrap items-center justify-between gap-2 px-6 py-3 border-t border-[#3D3830]/12 bg-[#F1ECE3]/75 shrink-0">
          <span className="text-[11px] text-[#8B8275]">
            Looking for standalone libraries?
          </span>
          <div className="flex flex-wrap items-center gap-4">
            {renderShortcut('Prompt Library Export/Import', '/app/admin/prompts')}
            {renderShortcut('Companions V2 Export/Import', '/app/admin/companions')}
          </div>
        </div>
      </div>
    </div>
  );
};

export default ChatbotEngineImportExportModal;
