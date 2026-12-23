import React, { useEffect, useMemo, useRef, useState } from 'react';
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
import CustomSelect from '../../app/CustomSelect';
import type { AdminInstantClarityProduct } from './types';

export type ProductImportMode = 'upsert_by_slug' | 'create_new_copy' | 'skip_existing';

interface ImportItemResult {
  index: number;
  slug: string;
  name: string;
  status: 'created' | 'updated' | 'skipped' | 'failed';
  id?: string;
  error?: string;
  warnings?: string[];
}

interface ImportApiResponse {
  ok: boolean;
  mode: ProductImportMode;
  summary: {
    total: number;
    created: number;
    updated: number;
    skipped: number;
    failed: number;
    warnings: number;
  };
  lastProductId?: string | null;
  results: ImportItemResult[];
}

export interface ProductImportExportModalProps {
  isOpen: boolean;
  onClose: () => void;
  getAccessToken: () => Promise<string | null>;
  products: AdminInstantClarityProduct[];
  focusProduct?: AdminInstantClarityProduct | null;
  initialFocus?: 'export' | 'import' | null;
  onImportComplete: (summaryMessage: string, lastProductId?: string | null) => Promise<void> | void;
}

const IMPORT_MODE_OPTIONS = [
  {
    value: 'upsert_by_slug',
    label: 'Update matching slug (or create new)',
    hint: 'Updates existing products when slug matches; inserts new ones',
  },
  {
    value: 'create_new_copy',
    label: 'Always create new copy',
    hint: 'Auto-appends -copy suffix so existing products are untouched',
  },
  {
    value: 'skip_existing',
    label: 'Skip existing slugs',
    hint: 'Only inserts brand-new products; leaves existing ones unchanged',
  },
];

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

function extractParsedItems(rawText: string): {
  items: Array<Record<string, unknown>>;
  error: string | null;
} {
  const trimmed = rawText.trim();
  if (!trimmed) return { items: [], error: null };
  let parsed: unknown;
  try {
    parsed = JSON.parse(trimmed);
  } catch {
    return {
      items: [],
      error: 'Invalid JSON syntax — check commas, quotes, or brackets.',
    };
  }

  let candidate: unknown[] = [];
  if (Array.isArray(parsed)) {
    candidate = parsed;
  } else if (parsed && typeof parsed === 'object') {
    const obj = parsed as Record<string, unknown>;
    if (Array.isArray(obj.products)) {
      candidate = obj.products;
    } else if (obj.product && typeof obj.product === 'object' && !Array.isArray(obj.product)) {
      candidate = [obj.product];
    } else if (typeof obj.name === 'string' || typeof obj.slug === 'string') {
      candidate = [obj];
    } else {
      return {
        items: [],
        error:
          'Recognized object does not contain a product, products array, or name/slug fields.',
      };
    }
  } else {
    return { items: [], error: 'JSON must be a product object or an array of products.' };
  }

  const objects = candidate.filter((x): x is Record<string, unknown> =>
    Boolean(x && typeof x === 'object' && !Array.isArray(x))
  );
  if (objects.length === 0) {
    return { items: [], error: 'No product objects found in this JSON payload.' };
  }
  return { items: objects, error: null };
}

function statusColorClass(status: ImportItemResult['status']): string {
  if (status === 'created') return 'text-[#2D6A4F]';
  if (status === 'updated') return 'text-[#8B6A32]';
  if (status === 'failed') return 'text-[#7A3E36]';
  return 'text-[#8B8275]';
}

const ProductImportExportModal: React.FC<ProductImportExportModalProps> = ({
  isOpen,
  onClose,
  getAccessToken,
  products,
  focusProduct = null,
  initialFocus = null,
  onImportComplete,
}) => {
  const [rawJson, setRawJson] = useState('');
  const [importMode, setImportMode] = useState<ProductImportMode>('upsert_by_slug');
  const [busyAction, setBusyAction] = useState<
    'export_all' | 'copy_all' | 'export_one' | 'copy_one' | 'import' | null
  >(null);
  const [copiedKey, setCopiedKey] = useState<'all' | 'one' | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [importResult, setImportResult] = useState<ImportApiResponse | null>(null);

  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const exportRef = useRef<HTMLElement | null>(null);
  const importRef = useRef<HTMLElement | null>(null);
  const copyTimerRef = useRef<number | null>(null);

  useEffect(() => {
    if (!isOpen) return;
    setError(null);
    setStatusMessage(null);
    setImportResult(null);
    setCopiedKey(null);
    if (initialFocus) {
      window.setTimeout(() => {
        const target = initialFocus === 'import' ? importRef.current : exportRef.current;
        target?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
      }, 60);
    }
  }, [isOpen, initialFocus]);

  useEffect(() => {
    return () => {
      if (copyTimerRef.current !== null) {
        window.clearTimeout(copyTimerRef.current);
      }
    };
  }, []);

  const parsedPreview = useMemo(() => extractParsedItems(rawJson), [rawJson]);

  if (!isOpen) return null;

  const isBusy = busyAction !== null;

  const triggerCopied = (key: 'all' | 'one') => {
    setCopiedKey(key);
    if (copyTimerRef.current !== null) window.clearTimeout(copyTimerRef.current);
    copyTimerRef.current = window.setTimeout(() => {
      setCopiedKey(null);
      copyTimerRef.current = null;
    }, 1800);
  };

  const fetchJsonWithAuth = async (url: string, init?: RequestInit) => {
    const token = await getAccessToken();
    const res = await fetch(url, {
      ...init,
      headers: {
        ...(init?.body ? { 'Content-Type': 'application/json' } : {}),
        Authorization: `Bearer ${token}`,
        ...(init?.headers || {}),
      },
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      throw new Error(typeof data?.error === 'string' && data.error ? data.error : 'Request failed');
    }
    return data;
  };

  const handleExportAll = async (copyOnly: boolean) => {
    setBusyAction(copyOnly ? 'copy_all' : 'export_all');
    setError(null);
    setStatusMessage(null);
    try {
      const payload = await fetchJsonWithAuth('/api/admin/instant-clarity/products/export');
      const count = Number(payload?.count ?? (Array.isArray(payload?.products) ? payload.products.length : 0));
      if (copyOnly) {
        await navigator.clipboard.writeText(JSON.stringify(payload, null, 2));
        triggerCopied('all');
        setStatusMessage(`Copied ${count} consultation product${count === 1 ? '' : 's'} as JSON.`);
      } else {
        const filename = 'cosmic-council-reports-catalog.json';
        downloadJsonFile(payload, filename);
        setStatusMessage(`Downloaded ${count} consultation product${count === 1 ? '' : 's'} to ${filename}.`);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Bulk export failed.');
    } finally {
      setBusyAction(null);
    }
  };

  const handleExportOne = async (copyOnly: boolean) => {
    if (!focusProduct) return;
    setBusyAction(copyOnly ? 'copy_one' : 'export_one');
    setError(null);
    setStatusMessage(null);
    try {
      const payload = await fetchJsonWithAuth(
        `/api/admin/instant-clarity/products/${encodeURIComponent(focusProduct.id)}/export`
      );
      if (copyOnly) {
        await navigator.clipboard.writeText(JSON.stringify(payload, null, 2));
        triggerCopied('one');
        setStatusMessage(`Copied "${focusProduct.name}" as JSON.`);
      } else {
        const filename = `cosmic-council-report-${focusProduct.slug || focusProduct.id}.json`;
        downloadJsonFile(payload, filename);
        setStatusMessage(`Downloaded "${focusProduct.name}" to ${filename}.`);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Single export failed.');
    } finally {
      setBusyAction(null);
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      setRawJson(typeof reader.result === 'string' ? reader.result : '');
      setImportResult(null);
      setError(null);
      setStatusMessage(
        `Loaded ${file.name} (${Math.max(1, Math.round(file.size / 1024))} KB). Review the parsed preview below, then click Import.`
      );
    };
    reader.onerror = () => {
      setError(`Unable to read "${file.name}".`);
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  const handleImport = async () => {
    if (parsedPreview.error || parsedPreview.items.length === 0) {
      setError(parsedPreview.error || 'Upload a .json file or paste valid product JSON first.');
      return;
    }

    setBusyAction('import');
    setError(null);
    setStatusMessage(null);
    setImportResult(null);
    try {
      const res = (await fetchJsonWithAuth('/api/admin/instant-clarity/products/import', {
        method: 'POST',
        body: JSON.stringify({
          mode: importMode,
          products: parsedPreview.items,
        }),
      })) as ImportApiResponse;

      setImportResult(res);
      const { created, updated, skipped, failed, warnings } = res.summary;
      const parts = [
        created > 0 ? `${created} created` : null,
        updated > 0 ? `${updated} updated` : null,
        skipped > 0 ? `${skipped} skipped` : null,
        failed > 0 ? `${failed} failed` : null,
      ].filter(Boolean);
      const summaryText = `Import complete: ${parts.join(', ') || 'no changes'}${
        warnings > 0 ? ` (${warnings} warning${warnings === 1 ? '' : 's'})` : ''
      }.`;

      if (failed > 0 && created === 0 && updated === 0) {
        setError(summaryText);
      } else {
        setStatusMessage(summaryText);
      }

      if (created > 0 || updated > 0) {
        await onImportComplete(summaryText, res.lastProductId ?? null);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Import failed.');
    } finally {
      setBusyAction(null);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#3D3830]/45 backdrop-blur-xs p-4"
      role="dialog"
      aria-modal="true"
      aria-label="Import and Export Report Products JSON"
    >
      <div className="w-full max-w-3xl max-h-[90vh] flex flex-col rounded-3xl border border-[#3D3830]/15 bg-[#FAF7F2] shadow-2xl overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between gap-3 px-6 py-4 border-b border-[#3D3830]/12 bg-[#FDFBF7] shrink-0">
          <div className="flex items-center gap-2.5 min-w-0">
            <FileJson className="h-5 w-5 text-[#9A7C44] shrink-0" />
            <div className="min-w-0">
              <h3 className="font-cc-display text-xl font-medium text-[#3D3830] truncate">
                Report Products — Import / Export JSON
              </h3>
              <p className="text-xs text-[#8B8275] truncate">
                Export or import a single consultation or the entire catalog in portable JSON (topics resolve by slug).
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close Import/Export modal"
            className="p-2 rounded-xl text-[#5C5449] hover:bg-[#F1ECE3] hover:text-[#3D3830] cursor-pointer shrink-0"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-6 space-y-5">
          {error && (
            <div className="rounded-2xl border border-[#7A3E36]/30 bg-[#7A3E36]/8 px-4 py-3 text-xs text-[#7A3E36] flex items-start gap-2">
              <AlertTriangle className="h-4 w-4 shrink-0 mt-0.5" />
              <span className="break-words">{error}</span>
            </div>
          )}

          {statusMessage && (
            <div className="rounded-2xl border border-[#2D6A4F]/25 bg-[#2D6A4F]/8 px-4 py-3 text-xs text-[#2D6A4F] flex items-center gap-2">
              <Check className="h-4 w-4 shrink-0" />
              <span className="break-words">{statusMessage}</span>
            </div>
          )}

          {/* Export Section */}
          <section
            ref={exportRef}
            className="rounded-2xl border border-[#3D3830]/12 bg-[#FDFBF7] p-4 space-y-4"
          >
            <div>
              <h4 className="text-sm font-semibold text-[#3D3830]">1. Export JSON</h4>
              <p className="text-xs text-[#8B8275] mt-0.5">
                Includes editorial copy, deliverables, intake schema, Vedic CI settings (tradition mode, execution strategy, specialist modifiers, investigative instructions, inference &amp; verification overrides), and prompt chains. Omits database IDs so files move cleanly across environments.
              </p>
            </div>

            {focusProduct && (
              <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#B8965A]/25 bg-[#F5EFE3]/45 px-3.5 py-3">
                <div className="min-w-0">
                  <p className="text-xs font-semibold text-[#3D3830] truncate">
                    Selected: {focusProduct.name}
                  </p>
                  <p className="font-mono text-[11px] text-[#8B8275] truncate">
                    {focusProduct.slug}
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-2 shrink-0">
                  <button
                    type="button"
                    disabled={isBusy}
                    onClick={() => void handleExportOne(true)}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-[#3D3830]/18 bg-[#FDFBF7] px-3 py-1.5 text-xs font-medium text-[#3D3830] hover:bg-[#F1ECE3] disabled:opacity-50 cursor-pointer"
                  >
                    {busyAction === 'copy_one' ? (
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    ) : copiedKey === 'one' ? (
                      <Check className="h-3.5 w-3.5 text-[#2D6A4F]" />
                    ) : (
                      <Copy className="h-3.5 w-3.5" />
                    )}
                    <span>{copiedKey === 'one' ? 'Copied' : 'Copy Single'}</span>
                  </button>
                  <button
                    type="button"
                    disabled={isBusy}
                    onClick={() => void handleExportOne(false)}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-[#4A453D] px-3.5 py-1.5 text-xs font-medium text-[#FAF7F2] hover:bg-[#38342E] disabled:opacity-50 cursor-pointer"
                  >
                    {busyAction === 'export_one' ? (
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    ) : (
                      <Download className="h-3.5 w-3.5" />
                    )}
                    <span>Export Single</span>
                  </button>
                </div>
              </div>
            )}

            <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
              <p className="text-xs text-[#5C5449]">
                Full catalog backup:{' '}
                <span className="font-mono tabular-nums font-medium text-[#3D3830]">
                  {products.length}
                </span>{' '}
                product{products.length === 1 ? '' : 's'}
              </p>
              <div className="flex flex-wrap items-center gap-2 shrink-0">
                <button
                  type="button"
                  disabled={isBusy || products.length === 0}
                  onClick={() => void handleExportAll(true)}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-[#3D3830]/18 bg-[#FAF7F2] px-3.5 py-2 text-xs font-medium text-[#3D3830] hover:bg-[#F1ECE3] disabled:opacity-50 cursor-pointer"
                >
                  {busyAction === 'copy_all' ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  ) : copiedKey === 'all' ? (
                    <Check className="h-3.5 w-3.5 text-[#2D6A4F]" />
                  ) : (
                    <Copy className="h-3.5 w-3.5" />
                  )}
                  <span>{copiedKey === 'all' ? 'Copied' : 'Copy All JSON'}</span>
                </button>
                <button
                  type="button"
                  disabled={isBusy || products.length === 0}
                  onClick={() => void handleExportAll(false)}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-[#4A453D] px-4 py-2 text-xs font-medium text-[#FAF7F2] hover:bg-[#38342E] disabled:opacity-50 cursor-pointer"
                >
                  {busyAction === 'export_all' ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  ) : (
                    <Download className="h-3.5 w-3.5" />
                  )}
                  <span>Export All ({products.length})</span>
                </button>
              </div>
            </div>
          </section>

          {/* Import Section */}
          <section
            ref={importRef}
            className="rounded-2xl border border-[#3D3830]/12 bg-[#FDFBF7] p-4 space-y-3.5"
          >
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="min-w-0">
                <h4 className="text-sm font-semibold text-[#3D3830]">
                  2. Import Single or Bulk JSON
                </h4>
                <p className="text-xs text-[#8B8275] mt-0.5">
                  Accepts a single exported product, a bulk catalog export, or a raw array of products (max 100 per import).
                </p>
              </div>
              <div className="shrink-0">
                <input
                  ref={fileInputRef}
                  type="file"
                  accept=".json,application/json"
                  onChange={handleFileChange}
                  className="hidden"
                />
                <button
                  type="button"
                  disabled={isBusy}
                  onClick={() => fileInputRef.current?.click()}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-[#3D3830]/18 bg-[#FAF7F2] px-3.5 py-2 text-xs font-medium text-[#3D3830] hover:bg-[#F1ECE3] disabled:opacity-50 cursor-pointer"
                >
                  <Upload className="h-3.5 w-3.5" />
                  <span>Upload .json File</span>
                </button>
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#3D3830]">
                When a product slug already exists
              </label>
              <p className="text-[11.5px] text-[#8B8275] mt-0.5 mb-1.5">
                Choose whether matching slugs update in place, duplicate with a suffix, or get skipped.
              </p>
              <CustomSelect
                value={importMode}
                onChange={(val) => setImportMode(val as ProductImportMode)}
                options={IMPORT_MODE_OPTIONS}
              />
            </div>

            <textarea
              rows={8}
              value={rawJson}
              onChange={(e) => {
                setRawJson(e.target.value);
                setImportResult(null);
              }}
              placeholder='Paste single product JSON ({ "product": { ... } }) or bulk export ({ "products": [ ... ] }) here…'
              className="w-full rounded-2xl border border-[#3D3830]/15 bg-[#FAF7F2] p-3.5 font-mono text-xs leading-relaxed text-[#3D3830] placeholder:text-[#8B8275]/75 focus:border-[#4A453D] focus:outline-none resize-y"
            />

            {rawJson.trim() && parsedPreview.error && (
              <p className="text-[11px] text-[#7A3E36]">{parsedPreview.error}</p>
            )}

            {parsedPreview.items.length > 0 && !importResult && (
              <div className="rounded-xl border border-[#3D3830]/10 bg-[#FAF7F2] px-3.5 py-2.5 space-y-1.5">
                <p className="text-[11px] font-medium text-[#3D3830]">
                  Ready to import{' '}
                  <span className="font-mono tabular-nums">{parsedPreview.items.length}</span>{' '}
                  product{parsedPreview.items.length === 1 ? '' : 's'}:
                </p>
                <div className="max-h-32 overflow-y-auto space-y-1 pr-1">
                  {parsedPreview.items.map((item, idx) => (
                    <div
                      key={idx}
                      className="flex items-center justify-between gap-2 text-[11px] text-[#5C5449]"
                    >
                      <span className="truncate font-medium text-[#3D3830]">
                        {typeof item.name === 'string' && item.name.trim()
                          ? item.name.trim()
                          : `(Unnamed item ${idx + 1})`}
                      </span>
                      <span className="font-mono text-[10px] text-[#8B8275] shrink-0">
                        {typeof item.slug === 'string' ? item.slug : 'auto-slug'}
                        {typeof item.topic_slug === 'string' && item.topic_slug
                          ? ` · ${item.topic_slug}`
                          : ''}
                        {item.ci_config_json &&
                        typeof item.ci_config_json === 'object' &&
                        !Array.isArray(item.ci_config_json) &&
                        typeof (item.ci_config_json as Record<string, unknown>).traditionMode ===
                          'string'
                          ? ` · ${String((item.ci_config_json as Record<string, unknown>).traditionMode)}`
                          : ''}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            )}

            <div className="flex flex-wrap items-center justify-end gap-2">
              <button
                type="button"
                disabled={isBusy || Boolean(parsedPreview.error) || parsedPreview.items.length === 0}
                onClick={() => void handleImport()}
                className="inline-flex items-center gap-1.5 rounded-xl bg-[#4A453D] px-5 py-2 text-xs font-medium text-[#FAF7F2] hover:bg-[#38342E] disabled:opacity-45 cursor-pointer"
              >
                {busyAction === 'import' ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                ) : (
                  <Upload className="h-3.5 w-3.5" />
                )}
                <span>
                  {busyAction === 'import'
                    ? 'Importing…'
                    : `Import ${parsedPreview.items.length > 0 ? parsedPreview.items.length : ''} Product${
                        parsedPreview.items.length === 1 ? '' : 's'
                      }`}
                </span>
              </button>
            </div>

            {importResult && (
              <div className="rounded-2xl border border-[#3D3830]/12 bg-[#FAF7F2] p-4 space-y-3">
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                  <div className="rounded-xl border border-[#3D3830]/10 bg-[#FDFBF7] px-3 py-2">
                    <p className="text-[10px] uppercase tracking-wider text-[#8B8275]">Created</p>
                    <p className="font-mono text-sm font-semibold tabular-nums text-[#2D6A4F]">
                      {importResult.summary.created}
                    </p>
                  </div>
                  <div className="rounded-xl border border-[#3D3830]/10 bg-[#FDFBF7] px-3 py-2">
                    <p className="text-[10px] uppercase tracking-wider text-[#8B8275]">Updated</p>
                    <p className="font-mono text-sm font-semibold tabular-nums text-[#8B6A32]">
                      {importResult.summary.updated}
                    </p>
                  </div>
                  <div className="rounded-xl border border-[#3D3830]/10 bg-[#FDFBF7] px-3 py-2">
                    <p className="text-[10px] uppercase tracking-wider text-[#8B8275]">Skipped</p>
                    <p className="font-mono text-sm font-semibold tabular-nums text-[#5C5449]">
                      {importResult.summary.skipped}
                    </p>
                  </div>
                  <div className="rounded-xl border border-[#3D3830]/10 bg-[#FDFBF7] px-3 py-2">
                    <p className="text-[10px] uppercase tracking-wider text-[#8B8275]">Failed</p>
                    <p
                      className={`font-mono text-sm font-semibold tabular-nums ${
                        importResult.summary.failed > 0 ? 'text-[#7A3E36]' : 'text-[#5C5449]'
                      }`}
                    >
                      {importResult.summary.failed}
                    </p>
                  </div>
                </div>

                <div className="max-h-56 overflow-y-auto space-y-2 pr-1">
                  {importResult.results.map((r) => (
                    <div
                      key={`${r.index}-${r.slug}`}
                      className={`rounded-xl border px-3 py-2 text-xs space-y-1 ${
                        r.status === 'failed'
                          ? 'border-[#7A3E36]/30 bg-[#7A3E36]/5'
                          : 'border-[#3D3830]/10 bg-[#FDFBF7]'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <div className="min-w-0 truncate">
                          <span className="font-medium text-[#3D3830]">{r.name}</span>{' '}
                          <span className="font-mono text-[10px] text-[#8B8275]">{r.slug}</span>
                        </div>
                        <span
                          className={`text-[11px] font-semibold uppercase tracking-wide shrink-0 ${statusColorClass(
                            r.status
                          )}`}
                        >
                          {r.status}
                        </span>
                      </div>
                      {r.error && <p className="text-[11px] text-[#7A3E36]">{r.error}</p>}
                      {r.warnings && r.warnings.length > 0 && (
                        <div className="text-[11px] text-[#6E5324] space-y-0.5">
                          {r.warnings.map((w, idx) => (
                            <p key={idx}>• {w}</p>
                          ))}
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            )}
          </section>
        </div>
      </div>
    </div>
  );
};

export default ProductImportExportModal;
