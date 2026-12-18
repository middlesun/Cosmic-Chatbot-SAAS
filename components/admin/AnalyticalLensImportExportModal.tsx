import React, { useEffect, useRef, useState } from 'react';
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
import {
  ANALYTICAL_LENS_LIBRARY_FORMAT_VERSION,
  WORKING_NOTE_CONTEXT_WARNING_TOKENS,
  type AnalyticalLensImportPreviewItem,
  type AnalyticalLensImportResult,
  type AnalyticalLensLibraryExportPayload,
  type WorkingNoteScopeClassification,
} from '../../lib/workingNotesTypes';

export interface AnalyticalLensImportExportModalProps {
  isOpen: boolean;
  onClose: () => void;
  authFetch: (url: string, init?: RequestInit) => Promise<Response>;
  lensCount: number;
  initialFocus?: 'export' | 'import' | null;
  onImportSuccess: (
    message: string,
    importedResult: AnalyticalLensImportResult
  ) => Promise<void> | void;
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

function scopeText(scope: WorkingNoteScopeClassification): string {
  return scope === 'timing_dependent' ? 'Timing' : 'Natal-Only';
}

function classificationLabel(c: AnalyticalLensImportPreviewItem['classification']): string {
  if (c === 'create') return 'Create';
  if (c === 'update') return 'Update';
  if (c === 'unchanged') return 'Unchanged';
  return 'Error';
}

function classificationColorClass(c: AnalyticalLensImportPreviewItem['classification']): string {
  if (c === 'create') return 'text-[#2D6A4F]';
  if (c === 'update') return 'text-[#8B6A32]';
  if (c === 'error') return 'text-[#7A3E36]';
  return 'text-[#8B8275]';
}

function versionTransitionText(item: AnalyticalLensImportPreviewItem): string {
  if (item.classification === 'create') return 'v1';
  if (item.classification === 'update') {
    const prev = item.existingVersion ?? 1;
    const next = item.nextVersion ?? prev + 1;
    return `v${prev} -> v${next}`;
  }
  if (item.classification === 'unchanged' && item.existingVersion !== null) {
    return `v${item.existingVersion}`;
  }
  if (item.existingVersion !== null) return `v${item.existingVersion}`;
  return '—';
}

const EXPORT_FILENAME = 'cosmic-council-analytical-lenses-library.json';

const AnalyticalLensImportExportModal: React.FC<AnalyticalLensImportExportModalProps> = ({
  isOpen,
  onClose,
  authFetch,
  lensCount,
  initialFocus = null,
  onImportSuccess,
}) => {
  const [rawJson, setRawJson] = useState('');
  const [busyAction, setBusyAction] = useState<'export_download' | 'export_copy' | 'preview' | 'apply' | null>(null);
  const [copiedExport, setCopiedExport] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [exportedCount, setExportedCount] = useState<number | null>(null);
  const [preview, setPreview] = useState<AnalyticalLensImportResult | null>(null);

  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const exportSectionRef = useRef<HTMLDivElement | null>(null);
  const importSectionRef = useRef<HTMLDivElement | null>(null);
  const copyTimerRef = useRef<number | null>(null);

  useEffect(() => {
    if (!isOpen) return;
    setError(null);
    setStatusMessage(null);
    setPreview(null);
    setCopiedExport(false);
    setExportedCount(null);

    if (initialFocus) {
      window.setTimeout(() => {
        const target =
          initialFocus === 'import'
            ? importSectionRef.current
            : exportSectionRef.current;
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

  if (!isOpen) return null;

  const isBusy = busyAction !== null;

  const fetchExportPayload = async (): Promise<AnalyticalLensLibraryExportPayload> => {
    const res = await authFetch('/api/admin/working-notes/lenses/export');
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      throw new Error(
        typeof data?.error === 'string' && data.error
          ? data.error
          : 'Failed to export analytical lens library.'
      );
    }
    return data as AnalyticalLensLibraryExportPayload;
  };

  const handleDownloadExport = async () => {
    setBusyAction('export_download');
    setError(null);
    setStatusMessage(null);
    try {
      const payload = await fetchExportPayload();
      downloadJsonFile(payload, EXPORT_FILENAME);
      setExportedCount(payload.lensCount);
      setStatusMessage(
        `Exported ${payload.lensCount} analytical lens${payload.lensCount === 1 ? '' : 'es'} to ${EXPORT_FILENAME}.`
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Export failed.');
    } finally {
      setBusyAction(null);
    }
  };

  const handleCopyExport = async () => {
    setBusyAction('export_copy');
    setError(null);
    setStatusMessage(null);
    try {
      const payload = await fetchExportPayload();
      await navigator.clipboard.writeText(JSON.stringify(payload, null, 2));
      setExportedCount(payload.lensCount);
      setCopiedExport(true);
      if (copyTimerRef.current !== null) {
        window.clearTimeout(copyTimerRef.current);
      }
      copyTimerRef.current = window.setTimeout(() => {
        setCopiedExport(false);
        copyTimerRef.current = null;
      }, 1800);
      setStatusMessage(
        `Copied ${payload.lensCount} analytical lens${payload.lensCount === 1 ? '' : 'es'} as JSON to clipboard.`
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Clipboard copy failed.');
    } finally {
      setBusyAction(null);
    }
  };

  const parseUploadedJsonObject = (): Record<string, unknown> => {
    if (!rawJson.trim()) {
      throw new Error('Upload a .json file or paste a lens library JSON payload first.');
    }
    let parsed: unknown;
    try {
      parsed = JSON.parse(rawJson);
    } catch {
      throw new Error('Malformed JSON syntax — check commas, quotes, or brackets.');
    }
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
      throw new Error(
        `Imported JSON must be an object matching "${ANALYTICAL_LENS_LIBRARY_FORMAT_VERSION}".`
      );
    }
    return parsed as Record<string, unknown>;
  };

  const handleDryRunPreview = async () => {
    setBusyAction('preview');
    setError(null);
    setStatusMessage(null);
    setPreview(null);
    try {
      const parsed = parseUploadedJsonObject();
      const res = await authFetch('/api/admin/working-notes/lenses/import', {
        method: 'POST',
        body: JSON.stringify({
          ...parsed,
          dryRun: true,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        if (data?.importResult) {
          setPreview(data.importResult as AnalyticalLensImportResult);
        }
        throw new Error(
          typeof data?.error === 'string' && data.error
            ? data.error
            : 'Dry-run validation failed.'
        );
      }
      const result = data as AnalyticalLensImportResult;
      setPreview(result);

      if (result.hasErrors) {
        setError(
          `Validation found ${result.summary.error} error${result.summary.error === 1 ? '' : 's'}. Resolve all errors before applying.`
        );
      } else if (result.summary.create + result.summary.update === 0) {
        setStatusMessage(
          `Preview complete: all ${result.summary.unchanged} lens${result.summary.unchanged === 1 ? '' : 'es'} already match the active database.`
        );
      } else {
        setStatusMessage(
          `Preview ready: ${result.summary.create} to create, ${result.summary.update} to update, ${result.summary.unchanged} unchanged.`
        );
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Preview validation failed.');
    } finally {
      setBusyAction(null);
    }
  };

  const handleApplyImport = async () => {
    if (!preview || preview.hasErrors || preview.summary.create + preview.summary.update === 0) {
      return;
    }

    setBusyAction('apply');
    setError(null);
    setStatusMessage(null);
    try {
      const parsed = parseUploadedJsonObject();
      const res = await authFetch('/api/admin/working-notes/lenses/import', {
        method: 'POST',
        body: JSON.stringify({
          ...parsed,
          dryRun: false,
          expectedVersions: preview.concurrencyToken.expectedVersions,
          expectedAbsentSlugs: preview.concurrencyToken.expectedAbsentSlugs,
        }),
      });
      const data = await res.json().catch(() => ({}));

      if (res.status === 409) {
        setPreview(null);
        throw new Error(
          typeof data?.error === 'string' && data.error
            ? `${data.error} Please run Preview Changes again before applying.`
            : 'Lenses changed since preview was generated. Please run Preview Changes again.'
        );
      }

      if (!res.ok) {
        if (data?.importResult) {
          setPreview(data.importResult as AnalyticalLensImportResult);
        }
        throw new Error(
          typeof data?.error === 'string' && data.error
            ? data.error
            : 'Failed to apply analytical lens import.'
        );
      }

      const result = data as AnalyticalLensImportResult;
      const summaryMsg = `Imported analytical lens library: ${result.summary.create} created, ${result.summary.update} updated, ${result.summary.unchanged} unchanged.`;
      await onImportSuccess(summaryMsg, result);
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Import failed.');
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
      setPreview(null);
      setError(null);
      setStatusMessage(
        `Loaded ${file.name} (${Math.max(1, Math.round(file.size / 1024))} KB). Click Preview Changes to validate.`
      );
    };
    reader.onerror = () => {
      setError(`Unable to read "${file.name}".`);
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  const canConfirmApply =
    Boolean(preview) &&
    !preview!.hasErrors &&
    preview!.summary.create + preview!.summary.update > 0 &&
    !isBusy;

  const hasAnyAdvisoryWarnings = Boolean(
    preview?.items.some((item) => item.warnings.length > 0)
  );

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#1F2229]/55 backdrop-blur-xs p-4">
      <div className="w-full max-w-3xl max-h-[90vh] flex flex-col rounded-3xl border border-[#3D3830]/15 bg-[#FAF7F2] shadow-2xl overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between gap-3 px-6 py-4 border-b border-[#3D3830]/12 bg-[#FDFBF7] shrink-0">
          <div className="flex items-center gap-2.5 min-w-0">
            <FileJson className="h-5 w-5 text-[#8B7355] shrink-0" />
            <div className="min-w-0">
              <h3 className="font-cc-display text-xl font-medium text-[#3D3830] truncate">
                Analytical Lens Library — Export / Import JSON
              </h3>
              <p className="text-xs text-[#8B8275] truncate">
                Portable backup, dry-run validation, and atomic upsert ({ANALYTICAL_LENS_LIBRARY_FORMAT_VERSION}).
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close Analytical Lens Export/Import modal"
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

          {/* Export Library JSON section */}
          <section
            ref={exportSectionRef}
            className="rounded-2xl border border-[#3D3830]/12 bg-[#FDFBF7] p-4 space-y-3"
          >
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="min-w-0">
                <h4 className="text-sm font-semibold text-[#3D3830]">
                  1. Export Library JSON
                </h4>
                <p className="text-xs text-[#8B8275] mt-0.5">
                  Exports all active and inactive lenses ({' '}
                  <span className="font-mono tabular-nums text-[#5C5449]">
                    {exportedCount ?? lensCount}
                  </span>{' '}
                  total ) with normalized source specs and canonical model configuration.
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2 shrink-0">
                <button
                  type="button"
                  disabled={isBusy}
                  onClick={() => void handleCopyExport()}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-[#3D3830]/18 bg-[#FAF7F2] px-3.5 py-2 text-xs font-medium text-[#3D3830] hover:bg-[#F1ECE3] disabled:opacity-50 transition-colors cursor-pointer"
                >
                  {busyAction === 'export_copy' ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  ) : copiedExport ? (
                    <Check className="h-3.5 w-3.5 text-[#2D6A4F]" />
                  ) : (
                    <Copy className="h-3.5 w-3.5" />
                  )}
                  <span>{copiedExport ? 'Copied' : 'Copy JSON'}</span>
                </button>

                <button
                  type="button"
                  disabled={isBusy}
                  onClick={() => void handleDownloadExport()}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-[#4A453D] px-4 py-2 text-xs font-medium text-[#FAF7F2] hover:bg-[#38342E] disabled:opacity-50 transition-colors cursor-pointer"
                >
                  {busyAction === 'export_download' ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  ) : (
                    <Download className="h-3.5 w-3.5" />
                  )}
                  <span>{busyAction === 'export_download' ? 'Exporting...' : 'Download JSON'}</span>
                </button>
              </div>
            </div>
          </section>

          {/* Import Library JSON section */}
          <section
            ref={importSectionRef}
            className="rounded-2xl border border-[#3D3830]/12 bg-[#FDFBF7] p-4 space-y-3.5"
          >
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="min-w-0">
                <h4 className="text-sm font-semibold text-[#3D3830]">
                  2. Import Library JSON
                </h4>
                <p className="text-xs text-[#8B8275] mt-0.5">
                  Upload a <span className="font-mono">.json</span> file or paste JSON below. Updates match by <span className="font-mono">slug</span> and preserve version history.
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
                  className="inline-flex items-center gap-1.5 rounded-xl border border-[#3D3830]/18 bg-[#FAF7F2] px-3.5 py-2 text-xs font-medium text-[#3D3830] hover:bg-[#F1ECE3] disabled:opacity-50 transition-colors cursor-pointer"
                >
                  <Upload className="h-3.5 w-3.5" />
                  <span>Upload .json File</span>
                </button>
              </div>
            </div>

            <textarea
              rows={8}
              value={rawJson}
              onChange={(e) => {
                setRawJson(e.target.value);
                setPreview(null);
              }}
              placeholder={`Paste "${ANALYTICAL_LENS_LIBRARY_FORMAT_VERSION}" JSON here...`}
              className="w-full rounded-2xl border border-[#3D3830]/15 bg-[#FAF7F2] p-3.5 font-mono text-xs leading-relaxed text-[#3D3830] placeholder:text-[#8B8275]/75 focus:border-[#4A453D] focus:outline-none resize-y"
            />

            <div className="flex flex-wrap items-center justify-end gap-2">
              <button
                type="button"
                disabled={isBusy || !rawJson.trim()}
                onClick={() => void handleDryRunPreview()}
                className="inline-flex items-center gap-1.5 rounded-xl border border-[#3D3830]/20 bg-[#FAF7F2] px-4 py-2 text-xs font-medium text-[#3D3830] hover:bg-[#F1ECE3] disabled:opacity-45 transition-colors cursor-pointer"
              >
                {busyAction === 'preview' && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                <span>{busyAction === 'preview' ? 'Validating...' : 'Preview Changes (Dry Run)'}</span>
              </button>

              <button
                type="button"
                disabled={!canConfirmApply}
                onClick={() => void handleApplyImport()}
                className="inline-flex items-center gap-1.5 rounded-xl bg-[#4A453D] px-5 py-2 text-xs font-medium text-[#FAF7F2] hover:bg-[#38342E] disabled:opacity-45 transition-colors cursor-pointer"
              >
                {busyAction === 'apply' ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                ) : (
                  <Check className="h-3.5 w-3.5" />
                )}
                <span>{busyAction === 'apply' ? 'Applying...' : 'Confirm & Apply Import'}</span>
              </button>
            </div>

            {/* Compact Import Preview Panel */}
            {preview && (
              <div className="rounded-2xl border border-[#3D3830]/15 bg-[#FAF7F2] p-4 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-xs font-semibold text-[#3D3830]">
                    Import Preview Summary ({preview.summary.total} lens
                    {preview.summary.total === 1 ? '' : 'es'})
                  </span>
                  {hasAnyAdvisoryWarnings && (
                    <span className="text-[11px] text-[#8B6A32]">
                      Advisory: verify broad selections against{' '}
                      <span className="font-mono tabular-nums">
                        {WORKING_NOTE_CONTEXT_WARNING_TOKENS.toLocaleString()}
                      </span>{' '}
                      tokens in Playground
                    </span>
                  )}
                </div>

                {/* Summary Counts */}
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                  <div className="rounded-xl border border-[#3D3830]/10 bg-[#FDFBF7] px-3 py-2">
                    <p className="text-[11px] text-[#8B8275]">Create</p>
                    <p className="font-mono text-sm font-semibold tabular-nums text-[#2D6A4F]">
                      {preview.summary.create}
                    </p>
                  </div>
                  <div className="rounded-xl border border-[#3D3830]/10 bg-[#FDFBF7] px-3 py-2">
                    <p className="text-[11px] text-[#8B8275]">Update</p>
                    <p className="font-mono text-sm font-semibold tabular-nums text-[#8B6A32]">
                      {preview.summary.update}
                    </p>
                  </div>
                  <div className="rounded-xl border border-[#3D3830]/10 bg-[#FDFBF7] px-3 py-2">
                    <p className="text-[11px] text-[#8B8275]">Unchanged</p>
                    <p className="font-mono text-sm font-semibold tabular-nums text-[#5C5449]">
                      {preview.summary.unchanged}
                    </p>
                  </div>
                  <div className="rounded-xl border border-[#3D3830]/10 bg-[#FDFBF7] px-3 py-2">
                    <p className="text-[11px] text-[#8B8275]">Errors</p>
                    <p
                      className={`font-mono text-sm font-semibold tabular-nums ${
                        preview.summary.error > 0 ? 'text-[#7A3E36]' : 'text-[#5C5449]'
                      }`}
                    >
                      {preview.summary.error}
                    </p>
                  </div>
                </div>

                {/* Per-Lens Diff List */}
                <div className="max-h-72 overflow-y-auto space-y-2 pr-1">
                  {preview.items.map((item) => (
                    <div
                      key={`${item.index}-${item.slug || item.rawSlug}`}
                      className={`rounded-xl border p-3 space-y-1.5 text-xs ${
                        item.classification === 'error'
                          ? 'border-[#7A3E36]/30 bg-[#7A3E36]/5'
                          : 'border-[#3D3830]/10 bg-[#FDFBF7]'
                      }`}
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="min-w-0 flex flex-wrap items-center gap-x-2 gap-y-0.5">
                          <span className="font-semibold text-[#3D3830] truncate">
                            {item.name}
                          </span>
                          <span className="font-mono text-[11px] text-[#8B8275] truncate">
                            {item.slug || item.rawSlug || `#${item.index + 1}`}
                          </span>
                        </div>

                        <div className="flex items-center gap-2 text-[11px] shrink-0">
                          <span
                            className={`font-semibold ${classificationColorClass(
                              item.classification
                            )}`}
                          >
                            {classificationLabel(item.classification)}
                          </span>
                          <span className="text-[#8B8275]" aria-hidden="true">
                            ·
                          </span>
                          <span className="text-[#5C5449]">
                            {scopeText(item.scopeClassification)}
                          </span>
                          <span className="text-[#8B8275]" aria-hidden="true">
                            ·
                          </span>
                          <span className="font-mono tabular-nums text-[#5C5449]">
                            {versionTransitionText(item)}
                          </span>
                        </div>
                      </div>

                      {item.changedFields.length > 0 && (
                        <p className="text-[11px] text-[#5C5449]">
                          Changed:{' '}
                          <span className="font-mono text-[#3D3830]">
                            {item.changedFields.join(', ')}
                          </span>
                        </p>
                      )}

                      {item.errors.length > 0 && (
                        <div className="rounded-lg border border-[#7A3E36]/25 bg-[#7A3E36]/8 px-2.5 py-1.5 space-y-0.5 text-[11px] text-[#7A3E36]">
                          {item.errors.map((errMsg, idx) => (
                            <p key={idx}>• {errMsg}</p>
                          ))}
                        </div>
                      )}

                      {item.warnings.length > 0 && (
                        <div className="rounded-lg border border-[#B8965A]/30 bg-[#B8965A]/10 px-2.5 py-1.5 space-y-0.5 text-[11px] text-[#6E5324]">
                          {item.warnings.map((warnMsg, idx) => (
                            <p key={idx}>• {warnMsg}</p>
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

export default AnalyticalLensImportExportModal;
