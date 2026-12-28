import React, { useRef, useState } from 'react';
import {
  AlertTriangle,
  Check,
  Copy,
  Download,
  FileJson,
  Loader2,
  Upload,
  X,
} from 'lucide-react';
import CustomSelect from '../app/CustomSelect';
import {
  APP_JSON_SCHEMA_VERSION,
  DEFAULT_APP_INTELLIGENCE_CONFIG,
  type CosmicAppExportBundle,
} from '../../lib/appIntelligenceTypes';

interface ImportPreviewItem {
  slug: string;
  title: string;
  action: 'create' | 'update' | 'skip' | 'error';
  errors: string[];
  warnings: string[];
}

interface ImportResponse {
  dryRun: boolean;
  strategy: 'upsert' | 'create_only' | 'update_only';
  summary: {
    total: number;
    created: number;
    updated: number;
    skipped: number;
    errors: number;
  };
  items: ImportPreviewItem[];
}

interface AppsImportExportModalProps {
  open: boolean;
  onClose: () => void;
  apps: Array<{ slug: string; title: string }>;
  selectedSlug?: string | null;
  getAccessToken: () => Promise<string | null>;
  onImported: () => Promise<void>;
}

const STARTER_APP_TEMPLATE: CosmicAppExportBundle = {
  schemaVersion: APP_JSON_SCHEMA_VERSION,
  exportedAt: new Date().toISOString(),
  appCount: 1,
  apps: [
    {
      slug: 'my-new-vedic-app',
      title: 'My New Vedic App',
      shortTitle: 'New Vedic App',
      tagline: 'Focused Vedic insight tailored to your chart',
      description: 'Describe what this app helps the user discover or accomplish.',
      category: 'money_career',
      template: 'form_reading',
      iconKey: 'sparkles',
      iconUrl: null,
      popular: false,
      featuredOnHome: false,
      requiresProfile: true,
      cacheScope: 'none',
      chatSeedPrompt: 'Let us explore my reading from My New Vedic App in deeper detail.',
      estimatedRead: '3 min read',
      isActive: true,
      vedicPrompt:
        'TASK: Deliver a grounded Vedic reading for {{profile_name}} as of {{formatted_date}}.\nUser input:\n{{user_inputs}}',
      westernPrompt: '',
      systemOverride: '',
      rules: [],
      inputLabel: 'What would you like to explore?',
      inputPlaceholder: 'Describe your situation or question...',
      modelId: null,
      intelligence: {
        ...DEFAULT_APP_INTELLIGENCE_CONFIG,
        tradition: 'vedic',
        output_format: 'structured_dossier',
        allow_user_format_toggle: true,
        credit_cost: 0,
        execution_mode: 'direct_ci',
        representation: 'domain',
        include_temporal_ci: true,
        include_life_context: true,
        max_tokens: 4096,
        reasoning_effort: 'medium',
        integrity_check: 'deterministic',
      },
    },
  ],
};

export const AppsImportExportModal: React.FC<AppsImportExportModalProps> = ({
  open,
  onClose,
  apps,
  selectedSlug,
  getAccessToken,
  onImported,
}) => {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [mode, setMode] = useState<'import' | 'export'>('export');
  const [exportScope, setExportScope] = useState<string>(selectedSlug || '__all__');
  const [exportJson, setExportJson] = useState('');
  const [exporting, setExporting] = useState(false);
  const [copied, setCopied] = useState(false);

  const [importText, setImportText] = useState('');
  const [strategy, setStrategy] = useState<'upsert' | 'create_only' | 'update_only'>('upsert');
  const [preview, setPreview] = useState<ImportResponse | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  if (!open) return null;

  const handleLoadExport = async (scopeOverride?: string) => {
    const scope = scopeOverride ?? exportScope;
    setExporting(true);
    setError(null);
    setSuccessMsg(null);
    try {
      const token = await getAccessToken();
      if (!token) throw new Error('Authentication required');
      const query = scope && scope !== '__all__' ? `?slug=${encodeURIComponent(scope)}` : '';
      const res = await fetch(`/api/admin/apps/export${query}`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || 'Failed to export apps JSON');
      setExportJson(JSON.stringify(json, null, 2));
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to export JSON');
    } finally {
      setExporting(false);
    }
  };

  const handleDownloadJson = (content: string, fileName: string) => {
    if (!content.trim()) return;
    const blob = new Blob([content], { type: 'application/json;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = fileName;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleCopyJson = async (content: string) => {
    if (!content.trim()) return;
    try {
      await navigator.clipboard.writeText(content);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      // Ignore clipboard failure
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      setImportText(String(reader.result || ''));
      setPreview(null);
      setError(null);
      setSuccessMsg(null);
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  const runImport = async (dryRun: boolean) => {
    setError(null);
    setSuccessMsg(null);
    let parsed: unknown;
    try {
      parsed = JSON.parse(importText);
    } catch (err) {
      setError(
        `Invalid JSON: ${err instanceof Error ? err.message : 'Please check syntax.'}`
      );
      return;
    }

    setBusy(true);
    try {
      const token = await getAccessToken();
      if (!token) throw new Error('Authentication required');
      const res = await fetch('/api/admin/apps/import', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          dryRun,
          strategy,
          bundle: parsed,
        }),
      });
      const json = (await res.json()) as ImportResponse & { error?: string };
      if (!res.ok) throw new Error(json.error || 'Import request failed');
      setPreview(json);
      if (!dryRun) {
        setSuccessMsg(
          `Import applied: ${json.summary.created} created, ${json.summary.updated} updated, ${json.summary.skipped} skipped${
            json.summary.errors > 0 ? `, ${json.summary.errors} failed` : ''
          }.`
        );
        await onImported();
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to process import');
    } finally {
      setBusy(false);
    }
  };

  const exportOptions = [
    { value: '__all__', label: `All Apps (${apps.length})` },
    ...apps.map((a) => ({ value: a.slug, label: `${a.title} (${a.slug})` })),
  ];

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#2F2821]/45 p-4 backdrop-blur-[2px]"
      onClick={onClose}
    >
      <div
        className="w-full max-w-3xl max-h-[88vh] flex flex-col rounded-3xl border border-[#3D3830]/15 bg-[#FAF7F2] shadow-2xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between gap-3 border-b border-[#3D3830]/10 bg-[#FDFBF7] px-5 py-4">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl border border-[#B8965A]/30 bg-[#F7F1E5] text-[#8B6F43]">
              <FileJson className="h-4 w-4" />
            </div>
            <div>
              <h2 className="text-sm font-semibold text-[#2F2821]">
                Apps JSON Import &amp; Export
              </h2>
              <p className="text-[11px] text-[#7B6E60]">
                Schema <span className="font-mono">{APP_JSON_SCHEMA_VERSION}</span> — create, clone, or update every field cleanly
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close Import/Export Modal"
            className="flex h-8 w-8 items-center justify-center rounded-full border border-[#3D3830]/15 text-[#5C5449] hover:text-[#2F2821] cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="flex items-center gap-2 border-b border-[#3D3830]/10 px-5 pt-3">
          {(['export', 'import'] as const).map((tab) => (
            <button
              key={tab}
              type="button"
              onClick={() => {
                setMode(tab);
                setError(null);
                setSuccessMsg(null);
              }}
              className={`border-b-2 px-3 pb-2.5 text-xs font-medium capitalize transition cursor-pointer ${
                mode === tab
                  ? 'border-[#3D3830] text-[#3D3830]'
                  : 'border-transparent text-[#8B8275] hover:text-[#3D3830]'
              }`}
            >
              {tab === 'export' ? 'Export JSON' : 'Import JSON'}
            </button>
          ))}
        </div>

        <div className="flex-1 overflow-y-auto p-5 space-y-4">
          {error && (
            <div className="flex items-start gap-2 rounded-2xl border border-[#7A3E36]/25 bg-[#7A3E36]/8 px-3.5 py-2.5 text-xs text-[#7A3E36]">
              <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
              <span>{error}</span>
            </div>
          )}
          {successMsg && (
            <div className="flex items-start gap-2 rounded-2xl border border-[#3D6E52]/25 bg-[#3D6E52]/8 px-3.5 py-2.5 text-xs text-[#2E5941]">
              <Check className="mt-0.5 h-3.5 w-3.5 shrink-0" />
              <span>{successMsg}</span>
            </div>
          )}

          {mode === 'export' ? (
            <div className="space-y-4">
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-[1fr_auto_auto] sm:items-end">
                <div className="space-y-1">
                  <label className="block text-xs font-medium text-[#5C5449]">
                    Select Scope
                  </label>
                  <CustomSelect
                    value={exportScope}
                    onChange={(v) => setExportScope(v)}
                    options={exportOptions}
                    ariaLabel="Export scope"
                    size="sm"
                    surface="elevated"
                  />
                </div>
                <button
                  type="button"
                  disabled={exporting}
                  onClick={() => void handleLoadExport()}
                  className="inline-flex min-h-[38px] items-center justify-center gap-1.5 rounded-full bg-[#4A453D] px-4 text-xs font-medium text-[#FAF7F2] hover:bg-[#38342E] disabled:opacity-50 cursor-pointer"
                >
                  {exporting ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  ) : (
                    <Download className="h-3.5 w-3.5" />
                  )}
                  <span>Generate JSON</span>
                </button>
                <button
                  type="button"
                  onClick={() =>
                    setExportJson(JSON.stringify(STARTER_APP_TEMPLATE, null, 2))
                  }
                  className="inline-flex min-h-[38px] items-center justify-center rounded-full border border-[#3D3830]/15 bg-[#FFFFFF] px-4 text-xs font-medium text-[#5C5449] hover:text-[#2F2821] cursor-pointer"
                >
                  Starter Template
                </button>
              </div>

              <textarea
                readOnly
                value={exportJson}
                placeholder="Click Generate JSON to export one or all Apps (including prompts, rules, pricing, format, tradition, and Vedic Intelligence settings)..."
                className="h-72 w-full rounded-2xl border border-[#3D3830]/15 bg-[#FFFFFF] p-3.5 font-mono text-[11px] leading-relaxed text-[#3D3830]"
              />

              <div className="flex flex-wrap items-center justify-end gap-2">
                <button
                  type="button"
                  disabled={!exportJson}
                  onClick={() => void handleCopyJson(exportJson)}
                  className="inline-flex items-center gap-1.5 rounded-full border border-[#3D3830]/15 bg-[#FFFFFF] px-4 py-2 text-xs font-medium text-[#3D3830] hover:bg-[#F3EEE5] disabled:opacity-40 cursor-pointer"
                >
                  {copied ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
                  <span>{copied ? 'Copied' : 'Copy JSON'}</span>
                </button>
                <button
                  type="button"
                  disabled={!exportJson}
                  onClick={() =>
                    handleDownloadJson(
                      exportJson,
                      exportScope === '__all__'
                        ? 'cosmic-apps-bundle.json'
                        : `cosmic-app-${exportScope}.json`
                    )
                  }
                  className="inline-flex items-center gap-1.5 rounded-full bg-[#4A453D] px-4 py-2 text-xs font-medium text-[#FAF7F2] hover:bg-[#38342E] disabled:opacity-40 cursor-pointer"
                >
                  <Download className="h-3.5 w-3.5" />
                  <span>Download .json</span>
                </button>
              </div>
            </div>
          ) : (
            <div className="space-y-4">
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-[1fr_auto] sm:items-end">
                <div className="space-y-1">
                  <label className="block text-xs font-medium text-[#5C5449]">
                    Conflict Handling
                  </label>
                  <CustomSelect
                    value={strategy}
                    onChange={(v) => {
                      setStrategy(v as 'upsert' | 'create_only' | 'update_only');
                      setPreview(null);
                    }}
                    options={[
                      { value: 'upsert', label: 'Create New & Update Existing (Upsert)' },
                      { value: 'create_only', label: 'Create New Only (Skip Existing)' },
                      { value: 'update_only', label: 'Update Existing Only (Skip New)' },
                    ]}
                    ariaLabel="Import conflict handling"
                    size="sm"
                    surface="elevated"
                  />
                </div>
                <div>
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept=".json,application/json"
                    className="hidden"
                    onChange={handleFileChange}
                  />
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    className="inline-flex min-h-[38px] items-center justify-center gap-1.5 rounded-full border border-[#3D3830]/15 bg-[#FFFFFF] px-4 text-xs font-medium text-[#3D3830] hover:bg-[#F3EEE5] cursor-pointer"
                  >
                    <Upload className="h-3.5 w-3.5" />
                    <span>Load .json File</span>
                  </button>
                </div>
              </div>

              <textarea
                value={importText}
                onChange={(e) => {
                  setImportText(e.target.value);
                  setPreview(null);
                }}
                placeholder='Paste a cosmic_app_v1 bundle ({ "schemaVersion": "cosmic_app_v1", "apps": [...] }) or a single app JSON object...'
                className="h-52 w-full rounded-2xl border border-[#3D3830]/15 bg-[#FFFFFF] p-3.5 font-mono text-[11px] leading-relaxed text-[#3D3830]"
              />

              <div className="flex flex-wrap items-center justify-end gap-2">
                <button
                  type="button"
                  disabled={!importText.trim() || busy}
                  onClick={() => void runImport(true)}
                  className="inline-flex items-center gap-1.5 rounded-full border border-[#3D3830]/20 bg-[#FFFFFF] px-4 py-2 text-xs font-medium text-[#3D3830] hover:bg-[#F3EEE5] disabled:opacity-40 cursor-pointer"
                >
                  {busy && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                  <span>Validate (Dry Run)</span>
                </button>
                <button
                  type="button"
                  disabled={!importText.trim() || busy}
                  onClick={() => void runImport(false)}
                  className="inline-flex items-center gap-1.5 rounded-full bg-[#4A453D] px-4 py-2 text-xs font-medium text-[#FAF7F2] hover:bg-[#38342E] disabled:opacity-40 cursor-pointer"
                >
                  {busy ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  ) : (
                    <Check className="h-3.5 w-3.5" />
                  )}
                  <span>Apply Import</span>
                </button>
              </div>

              {preview && (
                <div className="rounded-2xl border border-[#E5DCCB] bg-[#FDFBF7] p-4 space-y-2.5">
                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-medium text-[#3D3830]">
                    <span>
                      {preview.dryRun ? 'Dry-Run Validation Preview' : 'Import Results'}
                    </span>
                    <span className="font-mono text-[11px] text-[#7B6E60]">
                      +{preview.summary.created} create · ~{preview.summary.updated} update ·{' '}
                      {preview.summary.skipped} skip · {preview.summary.errors} error
                    </span>
                  </div>
                  <div className="max-h-44 overflow-y-auto space-y-1.5">
                    {preview.items.map((item) => (
                      <div
                        key={item.slug}
                        className="rounded-xl border border-[#3D3830]/10 bg-[#FFFFFF] px-3 py-2 text-xs"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-medium text-[#2F2821]">
                            {item.title || item.slug}{' '}
                            <span className="font-mono text-[10px] text-[#8B8275]">
                              ({item.slug})
                            </span>
                          </span>
                          <span
                            className={`rounded-full px-2 py-0.5 text-[10px] font-semibold uppercase ${
                              item.action === 'create'
                                ? 'bg-[#3D6E52]/12 text-[#2E5941]'
                                : item.action === 'update'
                                ? 'bg-[#B8965A]/15 text-[#7A5E2B]'
                                : item.action === 'error'
                                ? 'bg-[#7A3E36]/12 text-[#7A3E36]'
                                : 'bg-[#3D3830]/10 text-[#6E665B]'
                            }`}
                          >
                            {item.action}
                          </span>
                        </div>
                        {item.errors.map((err, i) => (
                          <p key={i} className="mt-1 text-[11px] text-[#7A3E36]">
                            Error: {err}
                          </p>
                        ))}
                        {item.warnings.map((w, i) => (
                          <p key={i} className="mt-1 text-[11px] text-[#8B6F43]">
                            Note: {w}
                          </p>
                        ))}
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default AppsImportExportModal;
