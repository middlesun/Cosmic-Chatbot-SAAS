import React, { useState } from 'react';
import { X, Download, Upload, CheckCircle2, AlertTriangle, FileText } from 'lucide-react';
import CustomSelect from '../../app/CustomSelect';

interface KnowledgeBulkIoModalProps {
  getAccessToken: () => Promise<string | null>;
  onClose: () => void;
  onSuccess: () => void;
}

const parseStructuredPayload = (raw: string): any => {
  const trimmed = raw.trim();
  if (trimmed.startsWith('[') || trimmed.startsWith('{')) {
    try {
      return JSON.parse(trimmed);
    } catch {
      // Fall back to server validation
    }
  }
  return raw;
};

export const KnowledgeBulkIoModal: React.FC<KnowledgeBulkIoModalProps> = ({
  getAccessToken,
  onClose,
  onSuccess,
}) => {
  const [activeTab, setActiveTab] = useState<'export' | 'import'>('export');
  const [exportFormat, setExportFormat] = useState<'json' | 'csv'>('json');
  const [exportScope, setExportScope] = useState<'editorial' | 'all'>('editorial');
  const [exporting, setExporting] = useState(false);

  const [importInput, setImportInput] = useState('');
  const [overwriteLocked, setOverwriteLocked] = useState(false);
  const [previewData, setPreviewData] = useState<any | null>(null);
  const [previewing, setPreviewing] = useState(false);
  const [applying, setApplying] = useState(false);
  const [applyResult, setApplyResult] = useState<any | null>(null);
  const [error, setError] = useState<string | null>(null);

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const text = await file.text();
      setImportInput(text);
      setPreviewData(null);
      setApplyResult(null);
      setError(null);
    } catch {
      setError('Failed to read selected file.');
    }
  };

  const handleExport = async () => {
    setExporting(true);
    setError(null);
    try {
      const token = await getAccessToken();
      const res = await fetch(`/api/admin/knowledge/export?format=${exportFormat}&scope=${exportScope}`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!res.ok) throw new Error('Export failed');
      const blob = await res.blob();
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `cosmiccouncil_knowledge_export_${Date.now()}.${exportFormat}`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      window.URL.revokeObjectURL(url);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Export failed');
    } finally {
      setExporting(false);
    }
  };

  const handlePreview = async () => {
    if (!importInput.trim()) {
      setError('Please paste JSON or CSV data or upload a file to preview.');
      return;
    }
    setPreviewing(true);
    setError(null);
    setPreviewData(null);
    setApplyResult(null);
    try {
      const parsedPayload = parseStructuredPayload(importInput);

      const token = await getAccessToken();
      const res = await fetch('/api/admin/knowledge/import-structured/preview', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ data: parsedPayload }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Preview failed');
      setPreviewData(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Preview failed');
    } finally {
      setPreviewing(false);
    }
  };

  const handleApply = async () => {
    if (!importInput.trim()) return;
    setApplying(true);
    setError(null);
    try {
      const parsedPayload = parseStructuredPayload(importInput);

      const token = await getAccessToken();
      const res = await fetch('/api/admin/knowledge/import-structured/apply', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ rows: parsedPayload, overwriteLocked }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Import apply failed');
      setApplyResult(data);
      onSuccess();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Import apply failed');
    } finally {
      setApplying(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#3D3830]/40 backdrop-blur-sm p-4">
      <div className="w-full max-w-3xl rounded-3xl bg-[#FDFBF7] border border-[#3D3830]/15 shadow-2xl overflow-hidden flex flex-col max-h-[90vh]">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-[#3D3830]/10 bg-[#F1ECE3]/70">
          <div className="flex items-center gap-3">
            <div className="p-2 rounded-2xl bg-[#3D3830] text-[#FAF7F2]">
              <Upload className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-lg font-bold text-[#3D3830]">Knowledge Library Bulk I/O</h2>
              <p className="text-xs text-[#5C5449]">Structured JSON & CSV Export and Validated Import</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-xl hover:bg-[#3D3830]/15 text-[#5C5449] transition-colors"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Tabs */}
        <div className="flex border-b border-[#3D3830]/10 bg-[#FAF7F2] px-6 gap-2 pt-3">
          <button
            type="button"
            onClick={() => setActiveTab('export')}
            className={`px-4 py-2.5 rounded-t-xl text-sm font-semibold transition-colors flex items-center gap-2 ${
              activeTab === 'export'
                ? 'bg-[#FDFBF7] text-[#3D3830] border-t border-x border-[#3D3830]/15'
                : 'text-[#8B8275] hover:text-[#3D3830]'
            }`}
          >
            <Download className="h-4 w-4" />
            Export Data
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('import')}
            className={`px-4 py-2.5 rounded-t-xl text-sm font-semibold transition-colors flex items-center gap-2 ${
              activeTab === 'import'
                ? 'bg-[#FDFBF7] text-[#3D3830] border-t border-x border-[#3D3830]/15'
                : 'text-[#8B8275] hover:text-[#3D3830]'
            }`}
          >
            <Upload className="h-4 w-4" />
            Structured Import
          </button>
        </div>

        {/* Content Body */}
        <div className="p-6 overflow-y-auto space-y-6 flex-1">
          {error && (
            <div className="p-4 rounded-2xl bg-[#A94438]/10 border border-[#A94438]/20 text-[#A94438] text-sm flex items-center gap-3">
              <AlertTriangle className="h-5 w-5 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          {activeTab === 'export' ? (
            <div className="space-y-6">
              <div className="p-4 rounded-2xl bg-[#F1ECE3]/50 border border-[#3D3830]/10 space-y-2">
                <h3 className="text-sm font-bold text-[#3D3830]">Secure Editorial Export</h3>
                <p className="text-xs text-[#5C5449] leading-relaxed">
                  Exports CosmicCouncil curated editorial records, video IDs, library mappings, timestamps, and ranking weights. API keys, database credentials, and user PII are strictly excluded.
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-[#5C5449] mb-1.5">Export Format</label>
                  <CustomSelect
                    value={exportFormat}
                    onChange={(v) => setExportFormat(v as any)}
                    options={[
                      { value: 'json', label: 'JSON Structured Object', hint: 'Full hierarchy with nested associations' },
                      { value: 'csv', label: 'CSV Spreadsheet', hint: 'Tabular flat format' },
                    ]}
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#5C5449] mb-1.5">Export Scope</label>
                  <CustomSelect
                    value={exportScope}
                    onChange={(v) => setExportScope(v as any)}
                    options={[
                      { value: 'editorial', label: 'Editorial Data Only', hint: 'Curated links, notes & ranks' },
                      { value: 'all', label: 'Complete Registry', hint: 'All videos and source metadata' },
                    ]}
                  />
                </div>
              </div>

              <div className="pt-4 flex justify-end">
                <button
                  type="button"
                  disabled={exporting}
                  onClick={handleExport}
                  className="px-6 py-3 rounded-xl bg-[#4A453D] hover:bg-[#38342E] text-[#FAF7F2] font-semibold text-sm shadow-md transition-all flex items-center gap-2 disabled:opacity-50"
                >
                  <Download className="h-4 w-4" />
                  {exporting ? 'Generating Export...' : `Download ${exportFormat.toUpperCase()} Export`}
                </button>
              </div>
            </div>
          ) : (
            <div className="space-y-6">
              <div className="p-4 rounded-2xl bg-[#F1ECE3]/50 border border-[#3D3830]/10 space-y-2">
                <h3 className="text-sm font-bold text-[#3D3830]">Validated Structured Import</h3>
                <p className="text-xs text-[#5C5449] leading-relaxed">
                  Upload a JSON/CSV export file or paste JSON array / CSV text containing <code className="font-mono bg-[#FAF7F2] px-1 py-0.5 rounded">youtube_url_or_id</code> and <code className="font-mono bg-[#FAF7F2] px-1 py-0.5 rounded">library_slugs</code>. Run a dry-run preview before applying changes.
                </p>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3">
                <label className="text-xs font-semibold text-[#5C5449]">Upload JSON or CSV File (Optional)</label>
                <label className="cursor-pointer px-4 py-2 rounded-xl bg-[#F1ECE3] hover:bg-[#EAE3D7] border border-[#3D3830]/15 text-xs font-semibold text-[#3D3830] flex items-center gap-2">
                  <Upload className="h-3.5 w-3.5" />
                  Choose .json / .csv File
                  <input
                    type="file"
                    accept=".json,.csv,text/csv,application/json"
                    onChange={(e) => void handleFileUpload(e)}
                    className="hidden"
                  />
                </label>
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#5C5449] mb-1.5">Paste JSON / CSV Payload</label>
                <textarea
                  rows={8}
                  value={importInput}
                  onChange={(e) => setImportInput(e.target.value)}
                  placeholder={'[\n  {\n    "youtube_url_or_id": "dQw4w9WgXcQ",\n    "library_slugs": ["vedic-mars-in-10th-house"],\n    "publication_status": "approved"\n  }\n]'}
                  className="w-full rounded-2xl border border-[#3D3830]/15 bg-[#FAF7F2] p-4 font-mono text-xs text-[#3D3830] focus:outline-none focus:ring-2 focus:ring-[#B8965A]/40 resize-y"
                />
              </div>

              <div className="flex items-center justify-between">
                <label className="flex items-center gap-2.5 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={overwriteLocked}
                    onChange={(e) => setOverwriteLocked(e.target.checked)}
                    className="h-4 w-4 rounded border-[#3D3830]/30 text-[#4A453D] focus:ring-[#B8965A]"
                  />
                  <span className="text-xs font-medium text-[#3D3830]">Overwrite Editor-Locked Records</span>
                </label>

                <button
                  type="button"
                  disabled={previewing || !importInput.trim()}
                  onClick={handlePreview}
                  className="px-5 py-2.5 rounded-xl bg-[#F1ECE3] hover:bg-[#EAE3D7] text-[#3D3830] font-semibold text-xs transition-colors flex items-center gap-2 disabled:opacity-50 border border-[#3D3830]/15"
                >
                  <FileText className="h-4 w-4" />
                  {previewing ? 'Analyzing...' : 'Preview Diff'}
                </button>
              </div>

              {previewData && (
                <div className="p-4 rounded-2xl bg-[#FDFBF7] border border-[#3D3830]/15 space-y-4">
                  <h4 className="text-sm font-bold text-[#3D3830] flex items-center gap-2">
                    <CheckCircle2 className="h-4 w-4 text-[#2D6A4F]" />
                    Preview Analysis Results
                  </h4>
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-center">
                    <div className="p-3 rounded-xl bg-[#FAF7F2] border border-[#3D3830]/10">
                      <div className="text-xs text-[#8B8275]">Parsed Rows</div>
                      <div className="text-base font-bold text-[#3D3830]">{previewData.totalRowsParsed}</div>
                    </div>
                    <div className="p-3 rounded-xl bg-[#FAF7F2] border border-[#3D3830]/10">
                      <div className="text-xs text-[#8B8275]">New Videos</div>
                      <div className="text-base font-bold text-[#2D6A4F]">{previewData.willCreateVideos}</div>
                    </div>
                    <div className="p-3 rounded-xl bg-[#FAF7F2] border border-[#3D3830]/10">
                      <div className="text-xs text-[#8B8275]">Editorial Updates</div>
                      <div className="text-base font-bold text-[#B8965A]">{previewData.willUpdateEditorial}</div>
                    </div>
                    <div className="p-3 rounded-xl bg-[#FAF7F2] border border-[#3D3830]/10">
                      <div className="text-xs text-[#8B8275]">Invalid Rows</div>
                      <div className="text-base font-bold text-[#A94438]">{previewData.invalidRows?.length || 0}</div>
                    </div>
                  </div>

                  {previewData.missingLibrarySlugs?.length > 0 && (
                    <div className="p-3 rounded-xl bg-[#A94438]/10 border border-[#A94438]/20 text-xs text-[#A94438]">
                      <strong>Warning:</strong> Missing library slugs found:{' '}
                      {previewData.missingLibrarySlugs.join(', ')}
                    </div>
                  )}

                  <div className="pt-2 flex justify-end">
                    <button
                      type="button"
                      disabled={applying || previewData.validRowsCount === 0}
                      onClick={handleApply}
                      className="px-6 py-3 rounded-xl bg-[#2D6A4F] hover:bg-[#23533D] text-white font-semibold text-sm shadow-md transition-all flex items-center gap-2 disabled:opacity-50"
                    >
                      <CheckCircle2 className="h-4 w-4" />
                      {applying ? 'Applying Import...' : `Confirm & Apply ${previewData.validRowsCount} Rows`}
                    </button>
                  </div>
                </div>
              )}

              {applyResult && (
                <div className="p-4 rounded-2xl bg-[#2D6A4F]/10 border border-[#2D6A4F]/20 text-[#2D6A4F] text-sm space-y-1">
                  <div className="font-bold flex items-center gap-2">
                    <CheckCircle2 className="h-5 w-5" />
                    Import Applied Successfully!
                  </div>
                  <div className="text-xs opacity-90">
                    Created: {applyResult.createdCount} | Updated: {applyResult.updatedCount} | Linked: {applyResult.linkedCount}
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
export default KnowledgeBulkIoModal;
