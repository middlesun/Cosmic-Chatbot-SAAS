import React, { useCallback, useEffect, useState } from 'react';
import {
  AlertTriangle,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  Clock,
  Copy,
  Database,
  DollarSign,
  Download,
  FileCode2,
  FileText,
  RefreshCw,
  ShieldAlert,
  ShieldCheck,
  X,
} from 'lucide-react';
import type {
  SubjectInterpretationAttemptTrace,
  SubjectInterpretationInspectorTrace,
  SubjectInterpretationPromptLayerTrace,
} from '../../lib/subjectInterpretationKey';

export interface WhatItMeansInspectorViewProps {
  interpretationId: string;
  getAccessToken: () => Promise<string | null>;
  onClose: () => void;
}

type InspectorTabId =
  | 'overview'
  | 'prompts'
  | 'evidence'
  | 'execution'
  | 'verification'
  | 'export';

const INSPECTOR_TABS: ReadonlyArray<{
  id: InspectorTabId;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
}> = [
  { id: 'overview', label: 'A. Overview & Finance', icon: DollarSign },
  { id: 'prompts', label: 'B. Prompts & Assembly', icon: FileCode2 },
  { id: 'evidence', label: 'C. CI / TI Evidence', icon: Database },
  { id: 'execution', label: 'D. Model Execution', icon: Clock },
  { id: 'verification', label: 'E. Verification & Output', icon: ShieldCheck },
  { id: 'export', label: 'F. Export', icon: Download },
];

interface TranslationSummaryRow {
  language_slug: string;
  status: string;
  dir: string;
  model_used: string | null;
  prompt_tokens: number;
  completion_tokens: number;
  total_tokens: number;
  cached_tokens: number;
  reasoning_tokens: number;
  actual_cost_usd: number | null;
  latency_ms: number | null;
  error_message_safe: string | null;
  updated_at: string;
}

interface InspectorPayload {
  ok?: boolean;
  run: Record<string, unknown>;
  trace: SubjectInterpretationInspectorTrace | null;
  traceAvailable: boolean;
  retention: { days: number; expiresAt: string | null };
  translations: TranslationSummaryRow[];
  exportMode: 'admin_full' | 'privacy_safe';
}

function triggerClientDownload(filename: string, content: string, mimeType: string): void {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

function formatUsd(val: unknown): string {
  const num = typeof val === 'number' ? val : val !== null && val !== undefined ? Number(val) : NaN;
  if (!Number.isFinite(num)) return 'Not recorded';
  if (num === 0) return '$0.0000';
  if (num < 0.0001) return `$${num.toFixed(6)}`;
  return `$${num.toFixed(4)}`;
}

function formatDuration(ms: unknown): string {
  const num = typeof ms === 'number' ? ms : ms !== null && ms !== undefined ? Number(ms) : NaN;
  if (!Number.isFinite(num)) return '—';
  if (num < 1000) return `${Math.round(num)} ms`;
  return `${(num / 1000).toFixed(num < 10_000 ? 2 : 1)} s`;
}

function formatDateTime(iso: unknown): string {
  if (typeof iso !== 'string' || !iso) return '—';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleString(undefined, {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
  });
}

function statusBadgeClass(status: string): string {
  switch (status) {
    case 'ready':
    case 'passed':
    case 'found':
    case 'loaded':
    case 'complete':
      return 'border-[#35674C]/30 bg-[#E8EFE3] text-[#28513B]';
    case 'queued':
    case 'generating':
    case 'partial':
    case 'skipped':
    case 'not_applicable':
      return 'border-[#B8965A]/45 bg-[#F5EBD6] text-[#6B501E]';
    default:
      return 'border-[#A45E50]/35 bg-[#F8EAE6] text-[#844539]';
  }
}

const CopyButton: React.FC<{ text: string; label?: string }> = ({ text, label = 'Copy' }) => {
  const [copied, setCopied] = useState(false);
  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1600);
    } catch {
      // Clipboard blocked in restricted contexts
    }
  };
  return (
    <button
      type="button"
      onClick={() => void handleCopy()}
      className="inline-flex items-center gap-1 rounded-lg border border-[#3D3830]/15 bg-[#FDFBF7] px-2.5 py-1 text-[11px] font-semibold text-[#5C5449] hover:text-[#3D3830] hover:bg-[#F1ECE3] transition-colors cursor-pointer shrink-0"
    >
      {copied ? <Check className="h-3 w-3 text-[#35674C]" /> : <Copy className="h-3 w-3" />}
      <span>{copied ? 'Copied' : label}</span>
    </button>
  );
};

const ExpandableTextBlock: React.FC<{
  title: string;
  subtitle?: string;
  text: string | null | undefined;
  defaultOpen?: boolean;
  emptyText?: string;
  maxHeightClass?: string;
}> = ({
  title,
  subtitle,
  text,
  defaultOpen = false,
  emptyText = 'Not recorded.',
  maxHeightClass = 'max-h-[420px]',
}) => {
  const [open, setOpen] = useState(defaultOpen);
  const hasText = typeof text === 'string' && text.length > 0;
  return (
    <div className="rounded-2xl border border-[#3D3830]/12 bg-[#FAF7F2] overflow-hidden">
      <div className="flex flex-wrap items-center justify-between gap-2 px-4 py-3 bg-[#F1ECE3]/65">
        <button
          type="button"
          onClick={() => setOpen((v) => !v)}
          className="inline-flex items-center gap-2 text-left min-w-0 cursor-pointer"
        >
          {open ? (
            <ChevronDown className="h-4 w-4 text-[#5C5449] shrink-0" />
          ) : (
            <ChevronRight className="h-4 w-4 text-[#5C5449] shrink-0" />
          )}
          <span className="text-sm font-semibold text-[#3D3830] truncate">{title}</span>
          {subtitle && (
            <span className="text-[11px] font-mono text-[#6E665B] shrink-0">{subtitle}</span>
          )}
        </button>
        {hasText && <CopyButton text={text!} />}
      </div>
      {open && (
        <div className="p-4 border-t border-[#3D3830]/10">
          {hasText ? (
            <pre
              className={`${maxHeightClass} overflow-auto whitespace-pre-wrap break-words font-mono text-xs leading-relaxed text-[#3D3830] bg-[#FDFBF7] border border-[#3D3830]/10 rounded-xl p-3.5`}
            >
              {text}
            </pre>
          ) : (
            <p className="text-xs text-[#6E665B] italic">{emptyText}</p>
          )}
        </div>
      )}
    </div>
  );
};

export const WhatItMeansInspectorView: React.FC<WhatItMeansInspectorViewProps> = ({
  interpretationId,
  getAccessToken,
  onClose,
}) => {
  const [activeTab, setActiveTab] = useState<InspectorTabId>('overview');
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [payload, setPayload] = useState<InspectorPayload | null>(null);
  const [exportingSafe, setExportingSafe] = useState(false);

  const loadInspector = useCallback(async () => {
    setLoading(true);
    setErrorMsg(null);
    try {
      const token = await getAccessToken();
      if (!token) throw new Error('Admin session required.');
      const res = await fetch(
        `/api/admin/subject-interpretations/runs/${encodeURIComponent(interpretationId)}/inspector`,
        {
          headers: { Authorization: `Bearer ${token}` },
        }
      );
      const data = (await res.json().catch(() => ({}))) as InspectorPayload & { error?: string };
      if (!res.ok || !data.run) {
        throw new Error(data.error || 'Failed to load Inspector record.');
      }
      setPayload(data);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Unable to load Inspector.');
    } finally {
      setLoading(false);
    }
  }, [getAccessToken, interpretationId]);

  useEffect(() => {
    void loadInspector();
  }, [loadInspector]);

  const handleDownloadFull = () => {
    if (!payload) return;
    triggerClientDownload(
      `wim-inspector-admin-${interpretationId.slice(0, 8)}.json`,
      JSON.stringify(payload, null, 2),
      'application/json'
    );
  };

  const handleDownloadPrivacySafe = async () => {
    setExportingSafe(true);
    setErrorMsg(null);
    try {
      const token = await getAccessToken();
      if (!token) throw new Error('Admin session required.');
      const res = await fetch(
        `/api/admin/subject-interpretations/runs/${encodeURIComponent(
          interpretationId
        )}/inspector?privacySafe=true`,
        { headers: { Authorization: `Bearer ${token}` } }
      );
      const data = (await res.json().catch(() => ({}))) as Record<string, unknown> & {
        error?: string;
      };
      if (!res.ok) throw new Error(data.error || 'Failed to generate privacy-safe export.');
      triggerClientDownload(
        `wim-inspector-compact-safe-${interpretationId.slice(0, 8)}.json`,
        JSON.stringify(data, null, 2),
        'application/json'
      );
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Export failed.');
    } finally {
      setExportingSafe(false);
    }
  };

  const run = payload?.run || null;
  const trace = payload?.trace || null;
  const runStatus = String(run?.status || 'unknown');
  const promptLayers: SubjectInterpretationPromptLayerTrace[] = trace
    ? [
        trace.prompts.masterPrompt,
        trace.prompts.generalCartridge,
        trace.prompts.natalModifier,
        trace.prompts.temporalModifier,
      ]
    : [];
  const attempts: SubjectInterpretationAttemptTrace[] = trace?.attempts || [];

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#25221E]/55 p-3 sm:p-6"
      role="dialog"
      aria-modal="true"
      aria-label="What it means Inspector"
    >
      <div className="w-full max-w-6xl max-h-[92vh] rounded-3xl border border-[#3D3830]/18 bg-[#FAF7F2] shadow-2xl flex flex-col overflow-hidden">
        {/* Header */}
        <header className="px-5 py-4 sm:px-6 border-b border-[#3D3830]/12 bg-[#FDFBF7] flex flex-wrap items-center justify-between gap-3 shrink-0">
          <div className="min-w-0 space-y-1">
            <div className="flex flex-wrap items-center gap-2">
              <FileText className="h-4 w-4 text-[#7A634C] shrink-0" />
              <h3 className="font-cc-display text-xl font-semibold text-[#3D3830] truncate">
                What it means Inspector
              </h3>
              {run && (
                <span
                  className={`inline-flex items-center rounded-lg border px-2 py-0.5 text-[11px] font-semibold uppercase tracking-[0.06em] ${statusBadgeClass(
                    runStatus
                  )}`}
                >
                  {runStatus}
                </span>
              )}
              {trace && (
                <span
                  className={`inline-flex items-center rounded-lg border px-2 py-0.5 text-[11px] font-semibold ${statusBadgeClass(
                    trace.traceCompleteness
                  )}`}
                >
                  trace: {trace.traceCompleteness}
                </span>
              )}
            </div>
            <p className="text-xs font-mono text-[#6E665B] truncate">
              {String(run?.subject_label || run?.canonical_subject_key || interpretationId)} ·{' '}
              {interpretationId}
            </p>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => void loadInspector()}
              disabled={loading}
              className="min-h-[38px] inline-flex items-center gap-1.5 rounded-xl border border-[#3D3830]/15 bg-[#FAF7F2] px-3 py-1.5 text-xs font-semibold text-[#5C5449] hover:text-[#3D3830] hover:bg-[#F1ECE3] cursor-pointer"
            >
              <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
              <span>Refresh</span>
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close Inspector"
              className="min-h-[38px] min-w-[38px] inline-flex items-center justify-center rounded-xl border border-[#3D3830]/15 bg-[#FAF7F2] text-[#5C5449] hover:text-[#3D3830] hover:bg-[#F1ECE3] cursor-pointer"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </header>

        {/* Tab Strip */}
        <nav className="px-4 sm:px-6 py-2.5 border-b border-[#3D3830]/10 bg-[#F1ECE3]/55 flex items-center gap-1.5 overflow-x-auto shrink-0">
          {INSPECTOR_TABS.map((tab) => {
            const Icon = tab.icon;
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`min-h-[38px] inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-semibold whitespace-nowrap transition-colors cursor-pointer shrink-0 ${
                  active
                    ? 'bg-[#FDFBF7] text-[#3D3830] border border-[#3D3830]/15 shadow-xs'
                    : 'text-[#5C5449] hover:text-[#3D3830] hover:bg-[#FDFBF7]/60'
                }`}
              >
                <Icon className="h-3.5 w-3.5 shrink-0" />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </nav>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-5 min-w-0">
          {loading && !payload && (
            <div className="py-16 text-center text-sm text-[#8B8275]">
              Loading full diagnostic trace…
            </div>
          )}

          {errorMsg && (
            <div className="rounded-2xl border border-[#A45E50]/35 bg-[#F8EAE6] px-4 py-3 text-sm text-[#844539] flex items-start gap-2.5">
              <AlertTriangle className="h-4 w-4 shrink-0 mt-0.5" />
              <span>{errorMsg}</span>
            </div>
          )}

          {payload && !trace && (
            <div className="rounded-2xl border border-[#B8965A]/45 bg-[#F5EBD6] px-4 py-3.5 text-xs text-[#6B501E] flex items-start gap-2.5">
              <ShieldAlert className="h-4 w-4 shrink-0 mt-0.5" />
              <div>
                <p className="font-semibold">Legacy or Pre-Inspector Run</p>
                <p className="mt-0.5 leading-relaxed">
                  This run was recorded before full-depth progressive trace persistence was enabled.
                  Core metadata, error code, token counts, and stored output are shown below.
                </p>
              </div>
            </div>
          )}

          {payload && activeTab === 'overview' && run && (
            <div className="space-y-5">
              {(run.error_code || run.error_message_safe || trace?.failure) && (
                <div className="rounded-2xl border border-[#A45E50]/35 bg-[#F8EAE6] p-4 space-y-1.5 text-[#844539]">
                  <div className="flex flex-wrap items-center gap-2 text-xs font-bold uppercase tracking-[0.06em]">
                    <AlertTriangle className="h-4 w-4 shrink-0" />
                    <span>{String(run.error_code || trace?.failure?.errorCode || 'FAILED')}</span>
                    {trace?.failure?.stage && (
                      <span className="font-mono normal-case font-medium">
                        @ stage: {trace.failure.stage}
                      </span>
                    )}
                  </div>
                  <p className="text-sm leading-relaxed">
                    {String(run.error_message_safe || trace?.failure?.errorMessageSafe || 'Unknown error.')}
                  </p>
                </div>
              )}

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                <div className="rounded-2xl border border-[#3D3830]/12 bg-[#FDFBF7] p-3.5">
                  <p className="text-[11px] font-semibold uppercase tracking-[0.08em] text-[#6E665B]">
                    Scope / Format
                  </p>
                  <p className="text-sm font-semibold text-[#3D3830] mt-1 capitalize">
                    {String(run.scope)} · {String(run.output_format)}
                  </p>
                  <p className="text-[11px] text-[#6E665B] font-mono mt-0.5">
                    {String(run.original_language || 'English')}
                  </p>
                </div>
                <div className="rounded-2xl border border-[#3D3830]/12 bg-[#FDFBF7] p-3.5">
                  <p className="text-[11px] font-semibold uppercase tracking-[0.08em] text-[#6E665B]">
                    Credits / Test
                  </p>
                  <p className="font-mono text-sm font-semibold tabular-nums text-[#3D3830] mt-1">
                    {Number(run.credits_charged || 0)} credits
                  </p>
                  <p className="text-[11px] text-[#6E665B] mt-0.5">
                    {run.is_admin_test_run ? 'Admin test run' : 'Customer run'}
                  </p>
                </div>
                <div className="rounded-2xl border border-[#3D3830]/12 bg-[#FDFBF7] p-3.5">
                  <p className="text-[11px] font-semibold uppercase tracking-[0.08em] text-[#6E665B]">
                    Actual USD Cost
                  </p>
                  <p className="font-mono text-sm font-semibold tabular-nums text-[#3D3830] mt-1">
                    {formatUsd(run.actual_cost_usd)}
                  </p>
                  <p className="text-[11px] text-[#6E665B] font-mono mt-0.5">
                    {Number(run.total_tokens || 0)} tok · {formatDuration(run.latency_ms)}
                  </p>
                </div>
                <div className="rounded-2xl border border-[#3D3830]/12 bg-[#FDFBF7] p-3.5">
                  <p className="text-[11px] font-semibold uppercase tracking-[0.08em] text-[#6E665B]">
                    Stage / Attempts
                  </p>
                  <p className="font-mono text-sm font-semibold text-[#3D3830] mt-1">
                    {trace?.stageReached || '—'}
                  </p>
                  <p className="text-[11px] text-[#6E665B] mt-0.5">
                    {attempts.length || Number(run.attempt_count || 0)} logged · rev {String(run.revision || 1)}
                  </p>
                </div>
              </div>

              {trace?.stageTimingsMs && (
                <div className="rounded-2xl border border-[#3D3830]/12 bg-[#FDFBF7] p-4 space-y-2">
                  <h4 className="text-xs font-semibold uppercase tracking-[0.08em] text-[#5C5449]">
                    Server Stage Latency Breakdown
                  </h4>
                  <div className="flex flex-wrap gap-x-5 gap-y-1.5 font-mono tabular-nums text-xs text-[#3D3830]">
                    <span>
                      load+CI:{' '}
                      <strong>{formatDuration(trace.stageTimingsMs.parallelLoadMs)}</strong>
                    </span>
                    <span>
                      prompt build:{' '}
                      <strong>{formatDuration(trace.stageTimingsMs.promptBuildMs)}</strong>
                    </span>
                    <span>
                      pre-call trace write:{' '}
                      <strong>{formatDuration(trace.stageTimingsMs.preCallTraceWriteMs)}</strong>
                    </span>
                    <span>
                      model attempt 1:{' '}
                      <strong>{formatDuration(trace.stageTimingsMs.modelAttempt1Ms)}</strong>
                    </span>
                    {trace.stageTimingsMs.modelAttempt2Ms !== undefined && (
                      <span>
                        model attempt 2:{' '}
                        <strong>{formatDuration(trace.stageTimingsMs.modelAttempt2Ms)}</strong>
                      </span>
                    )}
                    <span>
                      verify:{' '}
                      <strong>{formatDuration(trace.stageTimingsMs.verificationMs)}</strong>
                    </span>
                    <span>
                      total server:{' '}
                      <strong>{formatDuration(trace.stageTimingsMs.totalServerMs)}</strong>
                    </span>
                  </div>
                </div>
              )}

              {trace?.retryPolicy && (
                <div className="rounded-2xl border border-[#3D3830]/12 bg-[#FDFBF7] p-4 space-y-1.5">
                  <h4 className="text-xs font-semibold uppercase tracking-[0.08em] text-[#5C5449]">
                    Bounded Reasoning-Exhaustion Retry Policy
                  </h4>
                  <p className="text-xs text-[#3D3830] leading-relaxed">
                    Triggered: <strong>{trace.retryPolicy.triggered ? 'Yes (1 retry)' : 'No'}</strong>{' '}
                    · Initial max_tokens:{' '}
                    <code className="font-mono">{trace.retryPolicy.initialMaxTokens}</code> · Retry
                    max_tokens:{' '}
                    <code className="font-mono">
                      {trace.retryPolicy.retryMaxTokens ?? '—'}
                    </code>{' '}
                    · Hard ceiling:{' '}
                    <code className="font-mono">{trace.retryPolicy.tokenCeiling}</code>
                  </p>
                  {trace.retryPolicy.reason && (
                    <p className="text-xs text-[#5C5449]">{trace.retryPolicy.reason}</p>
                  )}
                </div>
              )}

              <div className="rounded-2xl border border-[#3D3830]/12 bg-[#FDFBF7] p-4 grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                <div>
                  <span className="text-[#6E665B]">Canonical Key:</span>{' '}
                  <code className="font-mono text-[#3D3830] break-all">
                    {String(run.canonical_subject_key)}
                  </code>
                </div>
                <div>
                  <span className="text-[#6E665B]">Interval Key:</span>{' '}
                  <code className="font-mono text-[#3D3830] break-all">
                    {String(run.temporal_interval_key)}
                  </code>
                </div>
                <div>
                  <span className="text-[#6E665B]">Chart Version:</span>{' '}
                  <code className="font-mono text-[#3D3830]">{String(run.chart_version)}</code>
                </div>
                <div>
                  <span className="text-[#6E665B]">Conventions Hash:</span>{' '}
                  <code className="font-mono text-[#3D3830]">{String(run.conventions_hash)}</code>
                </div>
                <div>
                  <span className="text-[#6E665B]">Created:</span>{' '}
                  <span className="text-[#3D3830]">{formatDateTime(run.created_at)}</span>
                </div>
                <div>
                  <span className="text-[#6E665B]">Updated:</span>{' '}
                  <span className="text-[#3D3830]">{formatDateTime(run.updated_at)}</span>
                </div>
                <div>
                  <span className="text-[#6E665B]">Refunded At:</span>{' '}
                  <span className="text-[#3D3830]">{formatDateTime(run.refunded_at)}</span>
                </div>
                <div>
                  <span className="text-[#6E665B]">Trace Retention:</span>{' '}
                  <span className="text-[#3D3830]">
                    {payload.retention.days} days (expires{' '}
                    {formatDateTime(payload.retention.expiresAt)})
                  </span>
                </div>
                <div>
                  <span className="text-[#6E665B]">Debit Ref:</span>{' '}
                  <code className="font-mono text-[#3D3830]">
                    {String(run.debit_reference_id || '—')}
                  </code>
                </div>
                <div>
                  <span className="text-[#6E665B]">Refund Ref:</span>{' '}
                  <code className="font-mono text-[#3D3830]">
                    {String(run.refund_reference_id || '—')}
                  </code>
                </div>
              </div>

              {payload.translations.length > 0 && (
                <div className="rounded-2xl border border-[#3D3830]/12 bg-[#FDFBF7] overflow-x-auto">
                  <div className="px-4 py-3 border-b border-[#3D3830]/10 text-xs font-semibold uppercase tracking-[0.08em] text-[#5C5449]">
                    Cached Translations ({payload.translations.length})
                  </div>
                  <table className="w-full min-w-[520px] text-left text-xs border-collapse">
                    <thead className="bg-[#F1ECE3] text-[#5C5449]">
                      <tr>
                        <th className="py-2 px-4">Language</th>
                        <th className="py-2 px-3">Status</th>
                        <th className="py-2 px-3">Model</th>
                        <th className="py-2 px-3 text-right">Tokens</th>
                        <th className="py-2 px-3 text-right">Cost</th>
                        <th className="py-2 px-4 text-right">Latency</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#3D3830]/10">
                      {payload.translations.map((tr) => (
                        <tr key={`${tr.language_slug}-${tr.updated_at}`}>
                          <td className="py-2 px-4 font-semibold">{tr.language_slug}</td>
                          <td className="py-2 px-3">{tr.status}</td>
                          <td className="py-2 px-3 font-mono">{tr.model_used || '—'}</td>
                          <td className="py-2 px-3 text-right font-mono tabular-nums">
                            {tr.total_tokens}
                          </td>
                          <td className="py-2 px-3 text-right font-mono tabular-nums">
                            {formatUsd(tr.actual_cost_usd)}
                          </td>
                          <td className="py-2 px-4 text-right font-mono tabular-nums">
                            {formatDuration(tr.latency_ms)}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          )}

          {payload && activeTab === 'prompts' && (
            <div className="space-y-4">
              {trace ? (
                <>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                    {promptLayers.map((layer) => (
                      <div
                        key={layer.role}
                        className="rounded-2xl border border-[#3D3830]/12 bg-[#FDFBF7] p-4 space-y-2"
                      >
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <span className="text-sm font-semibold text-[#3D3830]">{layer.label}</span>
                          <span
                            className={`rounded-lg border px-2 py-0.5 text-[11px] font-semibold ${statusBadgeClass(
                              layer.status
                            )}`}
                          >
                            {layer.status}
                          </span>
                        </div>
                        <div className="text-[11px] font-mono text-[#5C5449] space-y-0.5">
                          <div>slug: {layer.slug || '(not configured)'}</div>
                          <div>
                            version: {layer.version ?? '—'} · chars: {layer.charCount} (~
                            {layer.approxTokens} tok)
                          </div>
                          {layer.contentHash && (
                            <div className="truncate">hash: {layer.contentHash}</div>
                          )}
                        </div>
                        {layer.errorMessage && (
                          <p className="text-xs text-[#844539]">{layer.errorMessage}</p>
                        )}
                      </div>
                    ))}
                  </div>

                  {trace.assembledPrompt.components.length > 0 && (
                    <div className="rounded-2xl border border-[#3D3830]/12 bg-[#FDFBF7] overflow-x-auto">
                      <div className="px-4 py-3 border-b border-[#3D3830]/10 flex flex-wrap items-center justify-between gap-2">
                        <span className="text-xs font-semibold uppercase tracking-[0.08em] text-[#5C5449]">
                          Assembly Order ({trace.assembledPrompt.components.length} components)
                        </span>
                        <span className="font-mono text-xs text-[#6E665B]">
                          Total: {trace.assembledPrompt.totalChars.toLocaleString()} chars (~
                          {trace.assembledPrompt.totalApproxTokens.toLocaleString()} tok)
                        </span>
                      </div>
                      <table className="w-full min-w-[600px] text-left text-xs border-collapse">
                        <thead className="bg-[#F1ECE3] text-[#5C5449]">
                          <tr>
                            <th className="py-2 px-3">#</th>
                            <th className="py-2 px-3">Label</th>
                            <th className="py-2 px-3">Role</th>
                            <th className="py-2 px-3">Slug / Source</th>
                            <th className="py-2 px-3 text-right">Chars</th>
                            <th className="py-2 px-3 text-right">~Tokens</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-[#3D3830]/10">
                          {trace.assembledPrompt.components.map((c) => (
                            <tr key={`${c.order}-${c.key}`}>
                              <td className="py-2 px-3 font-mono">{c.order}</td>
                              <td className="py-2 px-3 font-medium text-[#3D3830]">{c.label}</td>
                              <td className="py-2 px-3 font-mono text-[#5C5449]">{c.role}</td>
                              <td className="py-2 px-3 font-mono text-[#5C5449]">
                                {c.slug || c.source}
                              </td>
                              <td className="py-2 px-3 text-right font-mono tabular-nums">
                                {c.charCount.toLocaleString()}
                              </td>
                              <td className="py-2 px-3 text-right font-mono tabular-nums">
                                {c.approxTokens.toLocaleString()}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}

                  {(trace.assembledPrompt.duplicateWarnings.length > 0 ||
                    trace.assembledPrompt.compatibilityWarnings.length > 0 ||
                    trace.assembledPrompt.disabledOrBypassedModules.length > 0) && (
                    <div className="rounded-2xl border border-[#3D3830]/12 bg-[#FDFBF7] p-4 space-y-2 text-xs">
                      <p className="font-semibold uppercase tracking-[0.08em] text-[#5C5449]">
                        Assembly Warnings &amp; Bypassed Modules
                      </p>
                      {trace.assembledPrompt.duplicateWarnings.map((w, i) => (
                        <p key={`dup-${i}`} className="text-[#844539]">
                          Duplicate: {w}
                        </p>
                      ))}
                      {trace.assembledPrompt.compatibilityWarnings.map((w, i) => (
                        <p key={`cmp-${i}`} className="text-[#6B501E]">
                          Warning: {w}
                        </p>
                      ))}
                      <p className="text-[#6E665B]">
                        Bypassed: {trace.assembledPrompt.disabledOrBypassedModules.join(', ')}
                      </p>
                    </div>
                  )}

                  <ExpandableTextBlock
                    title="Exact Assembled System Prompt"
                    subtitle={`${trace.assembledPrompt.systemPrompt?.length ?? 0} chars`}
                    text={trace.assembledPrompt.systemPrompt}
                    defaultOpen
                    emptyText="Assembly did not complete before failure."
                  />
                  <ExpandableTextBlock
                    title="Exact User Prompt"
                    subtitle={`${trace.assembledPrompt.userPrompt?.length ?? 0} chars`}
                    text={trace.assembledPrompt.userPrompt}
                    defaultOpen
                    emptyText="Assembly did not complete before failure."
                  />
                  {promptLayers
                    .filter((l) => l.bodyText)
                    .map((layer) => (
                      <ExpandableTextBlock
                        key={`body-${layer.role}`}
                        title={`${layer.label} Source Body (${layer.slug || '—'})`}
                        subtitle={`${layer.charCount} chars · v${layer.version ?? '—'}`}
                        text={layer.bodyText}
                      />
                    ))}
                </>
              ) : (
                <p className="text-sm text-[#6E665B]">No prompt assembly trace recorded for this run.</p>
              )}
            </div>
          )}

          {payload && activeTab === 'evidence' && (
            <div className="space-y-4">
              {trace ? (
                <>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div className="rounded-2xl border border-[#3D3830]/12 bg-[#FDFBF7] p-4 space-y-1.5 text-xs">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-sm font-semibold text-[#3D3830]">
                          Natal Micro CI Snapshot
                        </span>
                        <span
                          className={`rounded-lg border px-2 py-0.5 text-[11px] font-semibold ${statusBadgeClass(
                            trace.evidence.natalStatus
                          )}`}
                        >
                          {trace.evidence.natalStatus}
                        </span>
                      </div>
                      <p className="font-mono text-[#5C5449]">
                        Bundle: {trace.evidence.natalBundleVersion || '—'}
                      </p>
                      <p className="font-mono text-[#5C5449] truncate">
                        Hash: {trace.evidence.natalBundleHash || '—'}
                      </p>
                      <p className="font-mono text-[#5C5449]">
                        {trace.evidence.natalChars.toLocaleString()} chars (~
                        {trace.evidence.natalApproxTokens.toLocaleString()} tok)
                      </p>
                    </div>

                    <div className="rounded-2xl border border-[#3D3830]/12 bg-[#FDFBF7] p-4 space-y-1.5 text-xs">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-sm font-semibold text-[#3D3830]">
                          Temporal CI Snapshot
                        </span>
                        <span
                          className={`rounded-lg border px-2 py-0.5 text-[11px] font-semibold ${statusBadgeClass(
                            trace.evidence.temporalStatus
                          )}`}
                        >
                          {trace.evidence.temporalStatus}
                        </span>
                      </div>
                      <p className="font-mono text-[#5C5449]">
                        Target Date: {trace.evidence.temporalTargetDate || 'N/A'}
                      </p>
                      <p className="font-mono text-[#5C5449]">
                        {trace.evidence.temporalChars.toLocaleString()} chars (~
                        {trace.evidence.temporalApproxTokens.toLocaleString()} tok)
                      </p>
                      {trace.subject.temporalWindow && (
                        <p className="font-mono text-[#5C5449]">
                          Window [{trace.subject.temporalWindow.start},{' '}
                          {trace.subject.temporalWindow.endExcl}) ·{' '}
                          {trace.subject.temporalWindow.dashaYearDays}d/yr
                        </p>
                      )}
                    </div>
                  </div>

                  <ExpandableTextBlock
                    title="Supplied Natal Micro CI Markdown"
                    subtitle={`${trace.evidence.natalChars.toLocaleString()} chars`}
                    text={trace.evidence.natalMarkdown}
                    defaultOpen
                    emptyText="Natal Micro CI snapshot was missing or not loaded."
                  />
                  {trace.evidence.temporalStatus !== 'not_applicable' && (
                    <ExpandableTextBlock
                      title="Supplied Temporal CI Markdown"
                      subtitle={`${trace.evidence.temporalChars.toLocaleString()} chars`}
                      text={trace.evidence.temporalMarkdown}
                      defaultOpen
                      emptyText="Temporal CI snapshot was missing or unavailable for this period."
                    />
                  )}
                </>
              ) : (
                <p className="text-sm text-[#6E665B]">No CI/TI evidence snapshot recorded for this run.</p>
              )}
            </div>
          )}

          {payload && activeTab === 'execution' && (
            <div className="space-y-4">
              {attempts.length === 0 ? (
                <div className="rounded-2xl border border-[#3D3830]/12 bg-[#FDFBF7] p-5 text-sm text-[#6E665B]">
                  No model execution attempts were recorded (run may have failed closed before
                  calling OpenRouter or is a pre-Inspector run).
                </div>
              ) : (
                attempts.map((a) => (
                  <div
                    key={`attempt-${a.attemptNumber}`}
                    className="rounded-2xl border border-[#3D3830]/12 bg-[#FDFBF7] p-4 sm:p-5 space-y-4"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#3D3830]/10 pb-3">
                      <div>
                        <p className="text-sm font-semibold text-[#3D3830]">
                          Attempt {a.attemptNumber} · <span className="font-mono">{a.model}</span>
                        </p>
                        <p className="text-xs text-[#5C5449] mt-0.5">{a.triggerReason}</p>
                      </div>
                      <div className="flex flex-wrap items-center gap-2 text-[11px] font-mono">
                        <span className="rounded-lg border border-[#3D3830]/15 bg-[#FAF7F2] px-2 py-0.5">
                          HTTP {a.httpStatus ?? '—'}
                        </span>
                        <span className="rounded-lg border border-[#3D3830]/15 bg-[#FAF7F2] px-2 py-0.5">
                          finish: {a.finishReason || '—'}
                        </span>
                        {a.nativeFinishReason && (
                          <span className="rounded-lg border border-[#3D3830]/15 bg-[#FAF7F2] px-2 py-0.5">
                            native: {a.nativeFinishReason}
                          </span>
                        )}
                      </div>
                    </div>

                    {a.errorMessage && (
                      <div className="rounded-xl border border-[#A45E50]/35 bg-[#F8EAE6] px-3.5 py-2.5 text-xs text-[#844539]">
                        <strong>{a.errorCode || 'ERROR'}:</strong> {a.errorMessage}
                      </div>
                    )}

                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
                      <div className="rounded-xl bg-[#FAF7F2] border border-[#3D3830]/10 p-3">
                        <p className="text-[#6E665B]">Tokens (In / Out / Total)</p>
                        <p className="font-mono font-semibold text-[#3D3830] mt-0.5">
                          {a.promptTokens} / {a.completionTokens} / {a.totalTokens}
                        </p>
                        <p className="text-[11px] text-[#6E665B] font-mono">
                          cached: {a.cachedTokens}
                        </p>
                      </div>
                      <div className="rounded-xl bg-[#FAF7F2] border border-[#3D3830]/10 p-3">
                        <p className="text-[#6E665B]">Reasoning vs Visible</p>
                        <p className="font-mono font-semibold text-[#3D3830] mt-0.5">
                          {a.reasoningTokens ?? '—'} tok / {a.reasoningChars} ch
                        </p>
                        <p className="text-[11px] text-[#6E665B] font-mono">
                          visible: {a.visibleOutputChars} chars
                        </p>
                      </div>
                      <div className="rounded-xl bg-[#FAF7F2] border border-[#3D3830]/10 p-3">
                        <p className="text-[#6E665B]">Budget &amp; Temp</p>
                        <p className="font-mono font-semibold text-[#3D3830] mt-0.5">
                          max_tokens: {a.maxTokensSent}
                        </p>
                        <p className="text-[11px] text-[#6E665B] font-mono">
                          temp: {a.temperatureSent}
                        </p>
                      </div>
                      <div className="rounded-xl bg-[#FAF7F2] border border-[#3D3830]/10 p-3">
                        <p className="text-[#6E665B]">Cost &amp; Latency</p>
                        <p className="font-mono font-semibold text-[#3D3830] mt-0.5">
                          {formatUsd(a.actualCostUsd)}
                        </p>
                        <p className="text-[11px] text-[#6E665B] font-mono">
                          {formatDuration(a.latencyMs)}
                        </p>
                      </div>
                    </div>

                    <div className="text-[11px] font-mono text-[#5C5449] space-y-0.5">
                      <div>
                        reasoning requested: {a.requestedReasoningEffort} → disableReasoning=
                        {String(a.disableReasoningSent)}, effortSent=
                        {a.reasoningEffortSent ?? 'undefined'}
                        {a.reasoningPayloadRequested
                          ? ` (payload: ${JSON.stringify(a.reasoningPayloadRequested)})`
                          : ''}
                      </div>
                      {a.reasoningMappingNote && (
                        <div className="text-[#6B501E]">mapping: {a.reasoningMappingNote}</div>
                      )}
                      {a.reasoningFallbackApplied && (
                        <div className="text-[#6B501E]">
                          fallback: {a.reasoningFallbackReason || 'Applied'}
                        </div>
                      )}
                      <div>
                        upstream request id: {a.upstreamRequestId || '—'} ·{' '}
                        {formatDateTime(a.startedAt)} → {formatDateTime(a.completedAt)}
                      </div>
                    </div>

                    <ExpandableTextBlock
                      title={`Attempt ${a.attemptNumber} Raw Model Output`}
                      subtitle={`${a.rawOutputText?.length ?? 0} chars`}
                      text={a.rawOutputText}
                      defaultOpen
                      emptyText="Model returned an empty visible response (0 chars)."
                    />
                  </div>
                ))
              )}
            </div>
          )}

          {payload && activeTab === 'verification' && run && (
            <div className="space-y-4">
              <div className="rounded-2xl border border-[#3D3830]/12 bg-[#FDFBF7] p-4 space-y-2">
                <div className="flex flex-wrap items-center gap-2">
                  {String(run.verification_status) === 'passed' ? (
                    <CheckCircle2 className="h-4 w-4 text-[#35674C]" />
                  ) : (
                    <AlertTriangle className="h-4 w-4 text-[#A45E50]" />
                  )}
                  <span className="text-sm font-semibold text-[#3D3830]">
                    Verification Status: {String(run.verification_status || 'pending')}
                  </span>
                  {trace?.verification.mode && (
                    <span className="font-mono text-xs text-[#6E665B]">
                      (mode: {trace.verification.mode})
                    </span>
                  )}
                </div>
                {Array.isArray(run.verification_notes_json) &&
                  (run.verification_notes_json as unknown[]).length > 0 && (
                    <ul className="list-disc pl-5 text-xs text-[#5C5449] space-y-1">
                      {(run.verification_notes_json as unknown[]).map((n, i) => (
                        <li key={i}>{String(n)}</li>
                      ))}
                    </ul>
                  )}
              </div>

              {trace && trace.truncatedFields.length > 0 && (
                <div className="rounded-2xl border border-[#B8965A]/45 bg-[#F5EBD6] p-4 space-y-1.5 text-xs text-[#6B501E]">
                  <p className="font-semibold">Bounded Storage Truncation Notices</p>
                  {trace.truncatedFields.map((tf) => (
                    <p key={tf.field} className="font-mono">
                      {tf.field}: {tf.storedChars.toLocaleString()} /{' '}
                      {tf.originalChars.toLocaleString()} chars ({tf.reason})
                    </p>
                  ))}
                </div>
              )}

              <ExpandableTextBlock
                title="Cleaned / Persisted Output Markdown"
                subtitle={`${String(
                  trace?.verification.cleanedOutputMarkdown || run.content_markdown || ''
                ).length} chars`}
                text={
                  trace?.verification.cleanedOutputMarkdown ||
                  (typeof run.content_markdown === 'string' ? run.content_markdown : null)
                }
                defaultOpen
                emptyText="No valid persisted output (run failed verification or errored before save)."
              />
            </div>
          )}

          {payload && activeTab === 'export' && (
            <div className="rounded-2xl border border-[#3D3830]/12 bg-[#FDFBF7] p-5 space-y-4">
              <div className="space-y-1">
                <h4 className="font-cc-display text-lg font-semibold text-[#3D3830]">
                  Export Diagnostic Trace
                </h4>
                <p className="text-xs text-[#5C5449] leading-relaxed">
                  Operational secrets (API keys, Bearer tokens, JWTs) are stripped server-side from
                  both exports. <strong>Privacy-Safe JSON</strong> is compact (&lt; 30 KB) and
                  matches Chatbot export conventions: keeps prompt/Modifier names, versions,
                  timings, tokens, costs, verification results, and final interpretation while
                  omitting full prompts, raw CI/TI payloads, and private identifiers.{' '}
                  <strong>Admin Full JSON</strong> retains the complete trace for deep review.
                </p>
              </div>
              <div className="flex flex-wrap gap-3">
                <button
                  type="button"
                  onClick={handleDownloadFull}
                  className="min-h-[42px] inline-flex items-center gap-2 rounded-xl bg-[#4A453D] px-4 py-2 text-xs font-bold text-[#FAF7F2] hover:bg-[#38342E] cursor-pointer"
                >
                  <Download className="h-3.5 w-3.5" />
                  <span>Download Admin Full JSON</span>
                </button>
                <button
                  type="button"
                  disabled={exportingSafe}
                  onClick={() => void handleDownloadPrivacySafe()}
                  className="min-h-[42px] inline-flex items-center gap-2 rounded-xl border border-[#3D3830]/18 bg-[#FAF7F2] px-4 py-2 text-xs font-bold text-[#3D3830] hover:bg-[#F1ECE3] disabled:opacity-50 cursor-pointer"
                >
                  <ShieldCheck className="h-3.5 w-3.5 text-[#35674C]" />
                  <span>
                    {exportingSafe ? 'Preparing…' : 'Download Privacy-Safe JSON (< 30 KB)'}
                  </span>
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default WhatItMeansInspectorView;
