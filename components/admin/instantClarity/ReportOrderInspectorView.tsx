import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  Clock,
  Copy,
  Database,
  Download,
  FileCode2,
  FileText,
  Layers,
  Lock,
  RefreshCw,
  ShieldCheck,
  Sparkles,
  X,
} from 'lucide-react';
import {
  scrubReportOrderTraceSecrets,
  type ReportOrderTrace,
  type ReportOrderTraceDefectItem,
  type ReportOrderTraceDeterministicSnapshot,
  type ReportOrderTraceProfileSnapshot,
  type ReportOrderTracePromptComponent,
  type ReportOrderTraceStage,
} from '../../../lib/instantClaritySchema';
import type { AdminOrderListItem, ReportOrderTraceMetadata } from './types';

export interface ReportOrderInspectorViewProps {
  orderId: string;
  orderSummary?: AdminOrderListItem | null;
  getAccessToken: () => Promise<string | null>;
  onClose: () => void;
  onOpenLegacyDiagnostics?: (orderId: string) => void;
  /** Optional pre-loaded trace payload (useful for testing/story previews). */
  initialTrace?: ReportOrderTrace | null;
}

type InspectorTabId = 'execution' | 'prompts' | 'evidence' | 'integrity';

const INSPECTOR_TABS: ReadonlyArray<{
  id: InspectorTabId;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
}> = [
  { id: 'execution', label: 'Execution', icon: Clock },
  { id: 'prompts', label: 'Prompts & Modifiers', icon: FileCode2 },
  { id: 'evidence', label: 'Evidence & Context', icon: Database },
  { id: 'integrity', label: 'Integrity & Output', icon: ShieldCheck },
];

type EvidencePayloadSlice = 'combined' | 'natal' | 'temporal' | 'partner' | 'transits';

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

function formatDuration(ms: number | null | undefined): string {
  if (typeof ms !== 'number' || !Number.isFinite(ms)) return '—';
  if (ms < 1000) return `${Math.round(ms)}ms`;
  const sec = ms / 1000;
  if (sec < 60) return `${sec.toFixed(sec < 10 ? 2 : 1)}s`;
  const mins = Math.floor(sec / 60);
  const rem = (sec - mins * 60).toFixed(0);
  return `${mins}m ${rem}s`;
}

function formatUsd(val: number | null | undefined): string {
  if (typeof val !== 'number' || !Number.isFinite(val)) return '—';
  if (val === 0) return '$0.0000';
  if (val < 0.0001) return `$${val.toFixed(6)}`;
  return `$${val.toFixed(4)}`;
}

function approxTokens(chars: number): number {
  return chars > 0 ? Math.ceil(chars / 4) : 0;
}

function formatDateTime(iso: string | null | undefined): string {
  if (!iso) return '—';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '—';
  return d.toLocaleString(undefined, {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
  });
}

function statusBadgeClasses(status: string): string {
  switch (status.toLowerCase()) {
    case 'completed':
      return 'border-[#2D6A4F]/30 bg-[#2D6A4F]/10 text-[#2D6A4F]';
    case 'failed':
      return 'border-[#7A3E36]/30 bg-[#7A3E36]/10 text-[#7A3E36]';
    default:
      return 'border-[#B8965A]/40 bg-[#B8965A]/15 text-[#5E4A24]';
  }
}

function sourceBadgeStyle(source: string): { label: string; cls: string } {
  const s = source.toLowerCase();
  if (s.includes('locked')) {
    return {
      label: 'locked_inherited',
      cls: 'border-[#2D6A4F]/30 bg-[#2D6A4F]/10 text-[#2D6A4F]',
    };
  }
  if (s.includes('override') || s.includes('product')) {
    return {
      label: 'override',
      cls: 'border-[#B8965A]/45 bg-[#B8965A]/15 text-[#5E4A24]',
    };
  }
  return {
    label: source || 'global',
    cls: 'border-[#3D3830]/15 bg-[#F1ECE3] text-[#5C5449]',
  };
}

function stageBarColor(purpose: ReportOrderTraceStage['purpose'], hasError: boolean): string {
  if (hasError) return 'bg-[#7A3E36]';
  switch (purpose) {
    case 'synthesis':
      return 'bg-[#4A453D]';
    case 'verify':
      return 'bg-[#2D6A4F]';
    case 'autocorrect':
      return 'bg-[#B8965A]';
    default:
      return 'bg-[#5C5449]';
  }
}

function stagePurposeLabel(purpose: ReportOrderTraceStage['purpose']): string {
  switch (purpose) {
    case 'synthesis':
      return 'Primary Synthesis';
    case 'verify':
      return 'Verification';
    case 'autocorrect':
      return 'AutoCorrect';
    default:
      return 'Stage';
  }
}

function humanizeStageName(stage: ReportOrderTraceStage): string {
  const base = stage.stage.replace(/_/g, ' ');
  const titled = base.replace(/\b\w/g, (c) => c.toUpperCase());
  if (stage.chunkIndex !== null && stage.totalChunks !== null && stage.totalChunks > 1) {
    return `${titled} (Chunk ${stage.chunkIndex + 1}/${stage.totalChunks})`;
  }
  return titled;
}

const CopyButton: React.FC<{
  copyKey: string;
  copiedKey: string | null;
  onCopy: (key: string, text: string) => void;
  text: string;
  label?: string;
  dark?: boolean;
}> = ({ copyKey, copiedKey, onCopy, text, label = 'Copy', dark = false }) => {
  const isCopied = copiedKey === copyKey;
  return (
    <button
      type="button"
      onClick={(e) => {
        e.stopPropagation();
        onCopy(copyKey, text);
      }}
      className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-1 text-[10.5px] font-medium transition-colors cursor-pointer shrink-0 ${
        dark
          ? 'border-[#F4EFE6]/20 bg-[#2F2B26] text-[#F4EFE6] hover:bg-[#3D3830]'
          : 'border-[#3D3830]/14 bg-[#FDFBF7] text-[#3D3830] hover:bg-[#EAE3D7]'
      }`}
    >
      {isCopied ? (
        <>
          <Check className={`h-3 w-3 ${dark ? 'text-[#7BC4A4]' : 'text-[#2D6A4F]'}`} />
          <span>Copied</span>
        </>
      ) : (
        <>
          <Copy className="h-3 w-3" />
          <span>{label}</span>
        </>
      )}
    </button>
  );
};

const CodeBlock: React.FC<{
  title: string;
  meta?: string;
  content: string;
  copyKey: string;
  copiedKey: string | null;
  onCopy: (key: string, text: string) => void;
  maxHeightClass?: string;
}> = ({ title, meta, content, copyKey, copiedKey, onCopy, maxHeightClass = 'max-h-72' }) => (
  <div className="rounded-xl border border-[#3D3830]/18 bg-[#25221E] text-[#F4EFE6] overflow-hidden">
    <div className="flex flex-wrap items-center justify-between gap-2 px-3 py-2 border-b border-[#F4EFE6]/10 bg-[#2F2B26]">
      <div className="flex flex-wrap items-center gap-2 min-w-0">
        <span className="font-mono text-[10px] uppercase tracking-wider text-[#B8965A]">
          {title}
        </span>
        {meta && (
          <span className="font-mono tabular-nums text-[10px] text-[#F4EFE6]/65">{meta}</span>
        )}
      </div>
      <CopyButton
        copyKey={copyKey}
        copiedKey={copiedKey}
        onCopy={onCopy}
        text={content}
        dark
      />
    </div>
    <pre
      className={`${maxHeightClass} overflow-y-auto whitespace-pre-wrap break-words p-3 font-mono text-[11px] leading-relaxed text-[#F4EFE6]`}
    >
      {content || '(empty)'}
    </pre>
  </div>
);

const ProfileSnapshotCard: React.FC<{
  label: string;
  snapshot: ReportOrderTraceProfileSnapshot;
}> = ({ label, snapshot }) => (
  <div className="rounded-2xl border border-[#3D3830]/12 bg-[#FDFBF7] p-4 space-y-2.5 text-xs">
    <div className="flex items-center justify-between gap-2 border-b border-[#3D3830]/8 pb-2">
      <span className="font-semibold text-[#3D3830]">{label}</span>
      <span className="font-mono text-[10px] text-[#8B8275] truncate max-w-[180px]">
        {snapshot.id}
      </span>
    </div>
    <div className="grid grid-cols-2 gap-x-4 gap-y-1.5 text-[11.5px]">
      <div>
        <span className="text-[#8B8275]">Name: </span>
        <span className="font-medium text-[#3D3830]">
          {snapshot.name}
          {snapshot.shortName ? ` (${snapshot.shortName})` : ''}
        </span>
      </div>
      <div>
        <span className="text-[#8B8275]">Birth Date / Time: </span>
        <span className="font-mono tabular-nums text-[#3D3830]">
          {snapshot.birthDate || '—'} · {snapshot.birthTime || '—'}
        </span>
      </div>
      <div className="col-span-2">
        <span className="text-[#8B8275]">Location: </span>
        <span className="text-[#3D3830]">
          {[snapshot.birthCity, snapshot.birthState, snapshot.birthCountry]
            .filter(Boolean)
            .join(', ') || '—'}
        </span>
      </div>
      <div>
        <span className="text-[#8B8275]">Coordinates: </span>
        <span className="font-mono tabular-nums text-[#5C5449]">
          {snapshot.latitude ?? '—'}, {snapshot.longitude ?? '—'}
        </span>
      </div>
      <div>
        <span className="text-[#8B8275]">Timezone Offset: </span>
        <span className="font-mono tabular-nums text-[#5C5449]">
          {snapshot.timezoneOffset ?? '—'}
        </span>
      </div>
      <div>
        <span className="text-[#8B8275]">Profile Updated: </span>
        <span className="text-[#5C5449]">{formatDateTime(snapshot.updatedAt)}</span>
      </div>
      <div>
        <span className="text-[#8B8275]">Analytical Snapshot: </span>
        <span className="text-[#5C5449]">{formatDateTime(snapshot.analyticalUpdatedAt)}</span>
      </div>
    </div>
  </div>
);

const DeterministicCard: React.FC<{
  title: string;
  snapshot: ReportOrderTraceDeterministicSnapshot | null;
}> = ({ title, snapshot }) => (
  <div className="rounded-2xl border border-[#3D3830]/12 bg-[#FAF7F2] p-3.5 space-y-2 text-xs">
    <div className="flex items-center justify-between gap-2">
      <span className="font-semibold text-[#3D3830]">{title}</span>
      {snapshot ? (
        <span
          className={`inline-flex items-center gap-1 rounded-md border px-2 py-0.5 text-[10px] font-semibold ${
            snapshot.passed
              ? 'border-[#2D6A4F]/30 bg-[#2D6A4F]/10 text-[#2D6A4F]'
              : 'border-[#7A3E36]/30 bg-[#7A3E36]/10 text-[#7A3E36]'
          }`}
        >
          {snapshot.passed ? 'Passed' : 'Defects flagged'}
        </span>
      ) : (
        <span className="text-[11px] text-[#8B8275]">Not recorded</span>
      )}
    </div>

    {snapshot && (
      <div className="space-y-1.5 text-[11.5px]">
        <div className="text-[#5C5449]">
          <span className="text-[#8B8275]">Checks run: </span>
          {snapshot.checksRun.length > 0 ? snapshot.checksRun.join(', ') : 'None'}
        </div>
        <div className="text-[#5C5449]">
          <span className="text-[#8B8275]">Deliverables covered: </span>
          {snapshot.deliverablesCovered.length > 0
            ? snapshot.deliverablesCovered.join(', ')
            : 'None'}
        </div>
        {snapshot.deliverablesMissing.length > 0 && (
          <div className="text-[#7A3E36]">
            <span className="font-medium">Deliverables missing: </span>
            {snapshot.deliverablesMissing.join(', ')}
          </div>
        )}
        {snapshot.defectsFound.length > 0 && (
          <div className="space-y-1 pt-1">
            {snapshot.defectsFound.map((d, idx) => (
              <DefectRow key={`${d.code}-${idx}`} defect={d} />
            ))}
          </div>
        )}
      </div>
    )}
  </div>
);

const DefectRow: React.FC<{ defect: ReportOrderTraceDefectItem; unresolved?: boolean }> = ({
  defect,
  unresolved = false,
}) => (
  <div
    className={`rounded-xl border px-3 py-2 text-[11.5px] space-y-1 ${
      unresolved || defect.severity === 'critical'
        ? 'border-[#7A3E36]/25 bg-[#7A3E36]/8 text-[#7A3E36]'
        : defect.severity === 'major'
        ? 'border-[#B8965A]/35 bg-[#F5EFE3]/70 text-[#5E4A24]'
        : 'border-[#3D3830]/12 bg-[#FAF7F2] text-[#5C5449]'
    }`}
  >
    <div className="flex flex-wrap items-center justify-between gap-2">
      <span className="font-mono font-semibold">[{defect.code}]</span>
      <span className="text-[10px] uppercase tracking-wider font-semibold">
        {defect.severity}
        {defect.deliverableId ? ` · deliverable: ${defect.deliverableId}` : ''}
      </span>
    </div>
    <p className="leading-snug">{defect.message}</p>
    {defect.excerpt && (
      <p className="font-mono text-[10.5px] opacity-85 border-t border-current/15 pt-1">
        “{defect.excerpt}”
      </p>
    )}
  </div>
);

const ReportOrderInspectorView: React.FC<ReportOrderInspectorViewProps> = ({
  orderId,
  orderSummary = null,
  getAccessToken,
  onClose,
  onOpenLegacyDiagnostics,
  initialTrace = null,
}) => {
  const [trace, setTrace] = useState<ReportOrderTrace | null>(initialTrace);
  const [traceMeta, setTraceMeta] = useState<ReportOrderTraceMetadata | null>(null);
  const [loading, setLoading] = useState(!initialTrace);
  const [notFoundReason, setNotFoundReason] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const [activeTab, setActiveTab] = useState<InspectorTabId>('execution');
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [downloading, setDownloading] = useState(false);
  const [downloadError, setDownloadError] = useState<string | null>(null);

  // Expandable states
  const [expandedStages, setExpandedStages] = useState<Record<string, boolean>>({});
  const [expandedPrompts, setExpandedPrompts] = useState<Record<string, boolean>>({});
  const [showAssembledPrompts, setShowAssembledPrompts] = useState(false);
  const [showMandate, setShowMandate] = useState(true);
  const [evidenceSlice, setEvidenceSlice] = useState<EvidencePayloadSlice>('combined');
  const [compareMode, setCompareMode] = useState<'side_by_side' | 'corrected_only' | 'original_only'>(
    'side_by_side'
  );

  const fetchTrace = useCallback(async () => {
    setLoading(true);
    setError(null);
    setNotFoundReason(null);
    try {
      const token = await getAccessToken();
      const res = await fetch(
        `/api/admin/instant-clarity/orders/${encodeURIComponent(orderId)}/trace`,
        {
          headers: { Authorization: `Bearer ${token}` },
        }
      );
      const data = await res.json().catch(() => ({}));
      if (res.status === 404 || res.status === 503) {
        setTrace(null);
        setTraceMeta(null);
        setNotFoundReason(
          typeof data?.error === 'string' && data.error
            ? data.error
            : 'No forensic execution trace is stored for this order (legacy pre-trace order or trace expired).'
        );
        return;
      }
      if (!res.ok) {
        throw new Error(data?.error || 'Failed to load execution trace.');
      }
      if (data.trace && typeof data.trace === 'object') {
        setTrace(data.trace as ReportOrderTrace);
      } else {
        setTrace(null);
        setNotFoundReason('Execution trace payload is empty for this order.');
      }
      setTraceMeta(data.metadata || null);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load execution trace.');
    } finally {
      setLoading(false);
    }
  }, [getAccessToken, orderId]);

  useEffect(() => {
    if (initialTrace) {
      setTrace(initialTrace);
      setLoading(false);
      return;
    }
    void fetchTrace();
  }, [initialTrace, fetchTrace]);

  const handleCopy = useCallback(async (key: string, text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedKey(key);
      window.setTimeout(() => {
        setCopiedKey((prev) => (prev === key ? null : prev));
      }, 1800);
    } catch {
      // ignore clipboard restrictions
    }
  }, []);

  const handleDownloadJson = async () => {
    setDownloading(true);
    setDownloadError(null);
    const safeId = orderId.replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, 80) || 'order';
    const filename = `order-trace-${safeId}.json`;

    try {
      const token = await getAccessToken();
      const res = await fetch(
        `/api/admin/instant-clarity/orders/${encodeURIComponent(orderId)}/trace/download`,
        {
          headers: { Authorization: `Bearer ${token}` },
        }
      );
      if (res.ok) {
        const text = await res.text();
        // Verify valid JSON and apply defensive client-side secret scrub without truncating
        try {
          const parsed = JSON.parse(text);
          const safeJson = JSON.stringify(scrubReportOrderTraceSecrets(parsed), null, 2);
          triggerClientDownload(filename, safeJson, 'application/json');
        } catch {
          triggerClientDownload(filename, text, 'application/json');
        }
        return;
      }

      if (trace) {
        const safeJson = JSON.stringify(scrubReportOrderTraceSecrets(trace), null, 2);
        triggerClientDownload(filename, safeJson, 'application/json');
        return;
      }

      const data = await res.json().catch(() => ({}));
      throw new Error(data?.error || 'Could not download execution trace.');
    } catch (err) {
      if (trace) {
        const safeJson = JSON.stringify(scrubReportOrderTraceSecrets(trace), null, 2);
        triggerClientDownload(filename, safeJson, 'application/json');
      } else {
        setDownloadError(err instanceof Error ? err.message : 'Download failed.');
      }
    } finally {
      setDownloading(false);
    }
  };

  // Derived execution timeline metrics
  const stageStats = useMemo(() => {
    const stages = trace?.stages || [];
    const maxStageMs = Math.max(1, ...stages.map((s) => Math.max(0, s.durationMs || 0)));
    const stageSumMs = stages.reduce((acc, s) => acc + Math.max(0, s.durationMs || 0), 0);
    const totalMs = Math.max(trace?.metrics.totalDurationMs || 0, stageSumMs);
    const prepMs = Math.max(0, totalMs - stageSumMs);
    const verifyStages = stages.filter((s) => s.purpose === 'verify');
    const autoCorrectStages = stages.filter((s) => s.purpose === 'autocorrect');
    const synthesisStages = stages.filter((s) => s.purpose === 'synthesis');
    const originalDraft =
      synthesisStages.length > 0
        ? synthesisStages[synthesisStages.length - 1].rawResponse || ''
        : '';
    const postCorrectionVerifyStages = verifyStages.filter((s) =>
      /post_correction|re_?verif|final/i.test(s.stage)
    );
    const initialVerifyStages = verifyStages.filter(
      (s) => !/post_correction|re_?verif|final/i.test(s.stage)
    );
    return {
      maxStageMs,
      stageSumMs,
      totalMs,
      prepMs,
      synthesisStages,
      initialVerifyStages,
      postCorrectionVerifyStages,
      autoCorrectStages,
      originalDraft,
    };
  }, [trace]);

  // Selected evidence slice content
  const evidenceSliceContent = useMemo(() => {
    if (!trace) return '';
    const ev = trace.evidencePayload;
    switch (evidenceSlice) {
      case 'natal':
        return ev.natalMarkdown || '';
      case 'temporal':
        return ev.temporalMarkdown || '';
      case 'partner':
        return ev.partnerMarkdown || '';
      case 'transits':
        return ev.transitsText || '';
      default:
        return ev.combinedMarkdown || '';
    }
  }, [trace, evidenceSlice]);

  const effectiveStatus = trace?.finalStatus || orderSummary?.status || 'unknown';
  const effectiveProductName =
    trace?.productName || orderSummary?.product_name || 'Report Order Inspector';
  const effectiveTradition = trace?.astrologyMode || orderSummary?.astrology_mode || '—';

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#3D3830]/45 backdrop-blur-xs p-2 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-label="Instant Clarity Reports Inspector"
    >
      <div className="w-full max-w-6xl h-[92vh] max-h-[960px] flex flex-col rounded-3xl border border-[#3D3830]/15 bg-[#FAF7F2] shadow-2xl overflow-hidden">
        {/* Persistent Inspector Header */}
        <header className="shrink-0 border-b border-[#3D3830]/12 bg-[#FDFBF7] px-4 sm:px-6 py-3.5 space-y-3">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-1.5">
                <span className="inline-flex items-center gap-1 rounded-md border border-[#B8965A]/45 bg-[#25221E] px-2 py-0.5 text-[10px] font-medium text-[#F4EFE6]">
                  <ShieldCheck className="h-3 w-3 text-[#B8965A]" />
                  <span>Reports Inspector</span>
                </span>
                <span
                  className={`inline-flex items-center rounded-md border px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide ${statusBadgeClasses(
                    effectiveStatus
                  )}`}
                >
                  {effectiveStatus}
                </span>
                <span className="rounded-md border border-[#3D3830]/12 bg-[#FAF7F2] px-2 py-0.5 font-mono text-[10px] uppercase text-[#5C5449]">
                  {effectiveTradition}
                </span>
                {trace?.evidencePayload.sheetMode && (
                  <span className="rounded-md border border-[#3D3830]/12 bg-[#FAF7F2] px-2 py-0.5 font-mono text-[10px] text-[#5C5449]">
                    {trace.evidencePayload.sheetMode}
                  </span>
                )}
                {trace?.autoCorrected && (
                  <span className="rounded-md border border-[#B8965A]/40 bg-[#F5EFE3] px-2 py-0.5 text-[10px] font-medium text-[#5E4A24]">
                    Auto-corrected ({trace.autoCorrectPasses}×)
                  </span>
                )}
              </div>

              <h3 className="mt-1.5 font-cc-display text-xl font-medium text-[#3D3830] leading-snug truncate">
                {effectiveProductName}
              </h3>

              <div className="mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-0.5 font-mono tabular-nums text-[11px] text-[#8B8275]">
                <span>Order {orderId}</span>
                <span>·</span>
                <span>
                  Duration:{' '}
                  <span className="text-[#3D3830]">
                    {formatDuration(trace?.metrics.totalDurationMs)}
                  </span>
                </span>
                <span>·</span>
                <span>
                  Tokens:{' '}
                  <span className="text-[#3D3830]">
                    {trace
                      ? `${trace.metrics.promptTokens.toLocaleString()}in / ${trace.metrics.completionTokens.toLocaleString()}out (${trace.metrics.totalTokens.toLocaleString()})`
                      : orderSummary?.generation_tokens_json?.totalTokens?.toLocaleString() || '—'}
                  </span>
                </span>
                <span>·</span>
                <span>
                  Cost:{' '}
                  <span className="text-[#3D3830]">
                    {formatUsd(trace?.metrics.costUsd ?? orderSummary?.generation_cost_usd)}
                  </span>
                </span>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2 shrink-0">
              {onOpenLegacyDiagnostics && (
                <button
                  type="button"
                  onClick={() => onOpenLegacyDiagnostics(orderId)}
                  className="inline-flex items-center gap-1.5 rounded-full border border-[#3D3830]/15 bg-[#FAF7F2] px-3 py-1.5 text-xs font-medium text-[#5C5449] hover:bg-[#EAE3D7] hover:text-[#3D3830] cursor-pointer"
                >
                  <FileText className="h-3.5 w-3.5" />
                  <span className="hidden sm:inline">Order Controls</span>
                </button>
              )}

              <button
                type="button"
                disabled={downloading || (!trace && Boolean(notFoundReason))}
                onClick={() => void handleDownloadJson()}
                className="inline-flex items-center gap-1.5 rounded-full bg-[#4A453D] px-4 py-1.5 text-xs font-medium text-[#FAF7F2] hover:bg-[#38342E] disabled:opacity-45 cursor-pointer"
              >
                <Download className="h-3.5 w-3.5" />
                <span>{downloading ? 'Preparing…' : 'Download JSON'}</span>
              </button>

              <button
                type="button"
                onClick={onClose}
                className="rounded-full p-2 text-[#5C5449] hover:bg-[#EAE3D7] hover:text-[#3D3830] cursor-pointer"
                aria-label="Close Reports Inspector"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          </div>

          {downloadError && (
            <div className="rounded-xl border border-[#7A3E36]/25 bg-[#7A3E36]/8 px-3 py-2 text-[11px] text-[#7A3E36]">
              {downloadError}
            </div>
          )}

          {/* 4-Tab Bar matching ConsultationInspectorView */}
          <div
            role="tablist"
            aria-label="Reports Inspector sections"
            className="flex items-center gap-1 overflow-x-auto rounded-2xl border border-[#3D3830]/12 bg-[#F1ECE3] p-1"
          >
            {INSPECTOR_TABS.map((tab) => {
              const Icon = tab.icon;
              const selected = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  role="tab"
                  aria-selected={selected}
                  onClick={() => setActiveTab(tab.id)}
                  className={`inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-medium whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                    selected
                      ? 'bg-[#FDFBF7] text-[#3D3830] shadow-xs'
                      : 'text-[#5C5449] hover:text-[#3D3830]'
                  }`}
                >
                  <Icon className="h-3.5 w-3.5" />
                  <span>{tab.label}</span>
                </button>
              );
            })}
          </div>
        </header>

        {/* Scrollable Body */}
        <div className="flex-1 min-h-0 overflow-y-auto p-4 sm:p-6 space-y-5 text-xs text-[#3D3830]">
          {loading ? (
            <div className="space-y-3">
              <div className="h-20 animate-pulse rounded-2xl bg-[#EAE3D7]/80" />
              <div className="h-36 animate-pulse rounded-2xl bg-[#EAE3D7]/70" />
              <div className="h-44 animate-pulse rounded-2xl bg-[#EAE3D7]/60" />
            </div>
          ) : error ? (
            <div className="rounded-2xl border border-[#7A3E36]/25 bg-[#7A3E36]/8 p-5 space-y-3 text-xs text-[#7A3E36]">
              <div className="flex items-start gap-2.5">
                <AlertTriangle className="h-4 w-4 shrink-0 mt-0.5" />
                <div className="space-y-1">
                  <p className="font-semibold text-[#3D3830]">
                    Unable to load execution trace
                  </p>
                  <p>{error}</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => void fetchTrace()}
                className="inline-flex items-center gap-1.5 rounded-full border border-[#3D3830]/15 bg-[#FDFBF7] px-3.5 py-1.5 text-xs font-medium text-[#3D3830] hover:bg-[#EAE3D7] cursor-pointer"
              >
                <RefreshCw className="h-3.5 w-3.5" />
                <span>Retry</span>
              </button>
            </div>
          ) : !trace ? (
            /* Graceful Legacy Pre-Trace Empty State */
            <div className="rounded-3xl border border-dashed border-[#3D3830]/20 bg-[#FDFBF7] p-8 text-center space-y-4">
              <Clock className="h-7 w-7 mx-auto text-[#8B8275]" />
              <div className="space-y-1 max-w-lg mx-auto">
                <h4 className="font-cc-display text-xl font-medium text-[#3D3830]">
                  Legacy Order — Full Execution Trace Unavailable
                </h4>
                <p className="text-xs text-[#5C5449] leading-relaxed">
                  {notFoundReason ||
                    'This order was processed before full forensic trace capture was enabled or its trace retention window has elapsed.'}
                </p>
              </div>
              {orderSummary && (
                <div className="max-w-lg mx-auto grid grid-cols-2 sm:grid-cols-4 gap-2 text-left pt-2">
                  <div className="rounded-xl border border-[#3D3830]/10 bg-[#FAF7F2] p-2.5">
                    <span className="block text-[10px] uppercase tracking-wider text-[#8B8275]">
                      Status
                    </span>
                    <span className="mt-0.5 block font-semibold capitalize text-[#3D3830]">
                      {orderSummary.status}
                    </span>
                  </div>
                  <div className="rounded-xl border border-[#3D3830]/10 bg-[#FAF7F2] p-2.5">
                    <span className="block text-[10px] uppercase tracking-wider text-[#8B8275]">
                      Tries
                    </span>
                    <span className="mt-0.5 block font-mono tabular-nums text-[#3D3830]">
                      {orderSummary.attempt_count}/{orderSummary.max_attempts}
                    </span>
                  </div>
                  <div className="rounded-xl border border-[#3D3830]/10 bg-[#FAF7F2] p-2.5">
                    <span className="block text-[10px] uppercase tracking-wider text-[#8B8275]">
                      Cost
                    </span>
                    <span className="mt-0.5 block font-mono tabular-nums text-[#3D3830]">
                      {formatUsd(orderSummary.generation_cost_usd)}
                    </span>
                  </div>
                  <div className="rounded-xl border border-[#3D3830]/10 bg-[#FAF7F2] p-2.5">
                    <span className="block text-[10px] uppercase tracking-wider text-[#8B8275]">
                      Credits
                    </span>
                    <span className="mt-0.5 block font-mono tabular-nums text-[#3D3830]">
                      {orderSummary.credits_charged.toLocaleString()}
                    </span>
                  </div>
                </div>
              )}
              {onOpenLegacyDiagnostics && (
                <div>
                  <button
                    type="button"
                    onClick={() => onOpenLegacyDiagnostics(orderId)}
                    className="inline-flex items-center gap-1.5 rounded-full bg-[#4A453D] px-4 py-2 text-xs font-medium text-[#FAF7F2] hover:bg-[#38342E] cursor-pointer"
                  >
                    <FileText className="h-3.5 w-3.5" />
                    <span>Open Existing Order Diagnostics</span>
                  </button>
                </div>
              )}
            </div>
          ) : (
            <>
              {/* ──────────────── TAB 1: EXECUTION ──────────────── */}
              {activeTab === 'execution' && (
                <div className="space-y-4">
                  {/* Failure Banner if applicable */}
                  {trace.errorMessage && (
                    <div className="rounded-2xl border border-[#7A3E36]/30 bg-[#7A3E36]/8 px-4 py-3 text-xs text-[#7A3E36] flex items-start gap-2.5">
                      <AlertTriangle className="h-4 w-4 shrink-0 mt-0.5" />
                      <div className="space-y-0.5">
                        <div className="font-semibold">
                          Execution Error {trace.errorCode ? `(${trace.errorCode})` : ''}
                        </div>
                        <p className="leading-relaxed">{trace.errorMessage}</p>
                      </div>
                    </div>
                  )}

                  {/* Top Metrics Strip */}
                  <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2.5">
                    <div className="rounded-2xl border border-[#3D3830]/10 bg-[#FDFBF7] p-3">
                      <span className="block text-[10px] font-semibold uppercase tracking-wider text-[#8B8275]">
                        Total Time
                      </span>
                      <span className="mt-1 block font-mono tabular-nums text-sm font-semibold text-[#3D3830]">
                        {formatDuration(trace.metrics.totalDurationMs)}
                      </span>
                    </div>
                    <div className="rounded-2xl border border-[#3D3830]/10 bg-[#FDFBF7] p-3">
                      <span className="block text-[10px] font-semibold uppercase tracking-wider text-[#8B8275]">
                        Synthesis Passes
                      </span>
                      <span className="mt-1 block font-mono tabular-nums text-sm font-semibold text-[#3D3830]">
                        {trace.metrics.synthesisPasses}
                      </span>
                    </div>
                    <div className="rounded-2xl border border-[#3D3830]/10 bg-[#FDFBF7] p-3">
                      <span className="block text-[10px] font-semibold uppercase tracking-wider text-[#8B8275]">
                        Verifier Calls
                      </span>
                      <span className="mt-1 block font-mono tabular-nums text-sm font-semibold text-[#3D3830]">
                        {trace.metrics.verificationCalls}
                      </span>
                    </div>
                    <div className="rounded-2xl border border-[#3D3830]/10 bg-[#FDFBF7] p-3">
                      <span className="block text-[10px] font-semibold uppercase tracking-wider text-[#8B8275]">
                        AutoCorrect
                      </span>
                      <span className="mt-1 block font-mono tabular-nums text-sm font-semibold text-[#5E4A24]">
                        {trace.autoCorrected ? `${trace.autoCorrectPasses} pass` : '0'}
                      </span>
                    </div>
                    <div className="rounded-2xl border border-[#3D3830]/10 bg-[#FDFBF7] p-3">
                      <span className="block text-[10px] font-semibold uppercase tracking-wider text-[#8B8275]">
                        Total Tokens
                      </span>
                      <span className="mt-1 block font-mono tabular-nums text-sm font-semibold text-[#3D3830]">
                        {trace.metrics.totalTokens.toLocaleString()}
                      </span>
                    </div>
                    <div className="rounded-2xl border border-[#3D3830]/10 bg-[#FDFBF7] p-3">
                      <span className="block text-[10px] font-semibold uppercase tracking-wider text-[#8B8275]">
                        Cost (USD)
                      </span>
                      <span className="mt-1 block font-mono tabular-nums text-sm font-semibold text-[#3D3830]">
                        {formatUsd(trace.metrics.costUsd)}
                      </span>
                    </div>
                  </div>

                  {/* Horizontal Timeline Bars Card */}
                  <section className="rounded-2xl border border-[#3D3830]/12 bg-[#FDFBF7] p-4 sm:p-5 space-y-3">
                    <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#3D3830]/10 pb-2.5">
                      <div>
                        <h4 className="text-xs font-semibold text-[#3D3830]">
                          Stage Execution Timeline
                        </h4>
                        <p className="text-[11px] text-[#8B8275]">
                          Click any LLM stage row below to expand exact request parameters, system prompt, user prompt, and complete raw response.
                        </p>
                      </div>
                      <div className="flex flex-wrap items-center gap-3 text-[10.5px] text-[#5C5449]">
                        <span className="inline-flex items-center gap-1">
                          <span className="h-2 w-2 rounded-sm bg-[#4A453D]" /> Synthesis
                        </span>
                        <span className="inline-flex items-center gap-1">
                          <span className="h-2 w-2 rounded-sm bg-[#2D6A4F]" /> Verify
                        </span>
                        <span className="inline-flex items-center gap-1">
                          <span className="h-2 w-2 rounded-sm bg-[#B8965A]" /> AutoCorrect
                        </span>
                        <span className="inline-flex items-center gap-1">
                          <span className="h-2 w-2 rounded-sm bg-[#7A3E36]" /> Error
                        </span>
                      </div>
                    </div>

                    {/* CI/TI Preparation Bar (derived wall-time delta outside LLM calls) */}
                    <div className="rounded-xl border border-[#3D3830]/10 bg-[#FAF7F2] px-3.5 py-2.5 space-y-1.5">
                      <div className="flex flex-wrap items-center justify-between gap-2 text-[11px]">
                        <span className="font-semibold text-[#3D3830]">
                          CI/TI Prep &amp; Prompt Assembly
                        </span>
                        <span className="font-mono tabular-nums text-[#5C5449]">
                          {formatDuration(stageStats.prepMs)} ·{' '}
                          {trace.evidencePayload.combinedChars.toLocaleString()} evidence chars ·{' '}
                          {trace.evidencePayload.sheetMode || 'default'}
                        </span>
                      </div>
                      <div className="h-2 w-full rounded-full bg-[#EAE3D7] overflow-hidden">
                        <div
                          className="h-full rounded-full bg-[#8B8275]"
                          style={{
                            width: `${Math.max(
                              2,
                              Math.min(
                                100,
                                stageStats.totalMs > 0
                                  ? (stageStats.prepMs / stageStats.totalMs) * 100
                                  : 0
                              )
                            )}%`,
                          }}
                        />
                      </div>
                    </div>

                    {/* Individual LLM Stage Bars (Expandable) */}
                    {trace.stages.length === 0 ? (
                      <div className="rounded-xl border border-dashed border-[#3D3830]/15 px-4 py-6 text-center text-xs text-[#8B8275]">
                        No LLM stage records captured for this execution trace.
                      </div>
                    ) : (
                      <div className="space-y-2.5">
                        {trace.stages.map((stage, idx) => {
                          const key = `${stage.stage}-${stage.attempt}-${stage.chunkIndex ?? 'all'}-${idx}`;
                          const isOpen = Boolean(expandedStages[key]);
                          const pct = Math.max(
                            3,
                            Math.min(100, (Math.max(0, stage.durationMs || 0) / stageStats.maxStageMs) * 100)
                          );
                          const hasErr = Boolean(stage.error);
                          return (
                            <div
                              key={key}
                              className={`rounded-xl border transition-colors overflow-hidden ${
                                hasErr
                                  ? 'border-[#7A3E36]/30 bg-[#7A3E36]/5'
                                  : 'border-[#3D3830]/12 bg-[#FAF7F2]'
                              }`}
                            >
                              <button
                                type="button"
                                onClick={() =>
                                  setExpandedStages((prev) => ({ ...prev, [key]: !prev[key] }))
                                }
                                className="w-full px-3.5 py-2.5 text-left hover:bg-[#F1ECE3]/60 transition-colors cursor-pointer space-y-2"
                              >
                                <div className="flex flex-wrap items-center justify-between gap-2">
                                  <div className="flex items-center gap-2 min-w-0">
                                    {isOpen ? (
                                      <ChevronDown className="h-3.5 w-3.5 text-[#5C5449] shrink-0" />
                                    ) : (
                                      <ChevronRight className="h-3.5 w-3.5 text-[#5C5449] shrink-0" />
                                    )}
                                    <span className="font-semibold text-xs text-[#3D3830] truncate">
                                      {humanizeStageName(stage)}
                                    </span>
                                    <span className="font-mono text-[10px] text-[#8B8275] shrink-0">
                                      {stagePurposeLabel(stage.purpose)}
                                      {stage.attempt > 1 ? ` · retry #${stage.attempt}` : ''}
                                    </span>
                                    {hasErr && (
                                      <span className="text-[10px] font-semibold text-[#7A3E36] shrink-0">
                                        ERROR
                                      </span>
                                    )}
                                  </div>

                                  <div className="flex flex-wrap items-center gap-x-2.5 gap-y-0.5 font-mono tabular-nums text-[10.5px] text-[#5C5449]">
                                    <span className="text-[#3D3830] font-semibold">
                                      {formatDuration(stage.durationMs)}
                                    </span>
                                    <span>
                                      {stage.promptTokens.toLocaleString()}in /{' '}
                                      {stage.completionTokens.toLocaleString()}out
                                    </span>
                                    <span>{formatUsd(stage.costUsd)}</span>
                                  </div>
                                </div>

                                {/* Horizontal Timeline Bar */}
                                <div className="h-2 w-full rounded-full bg-[#EAE3D7] overflow-hidden">
                                  <div
                                    className={`h-full rounded-full transition-all ${stageBarColor(
                                      stage.purpose,
                                      hasErr
                                    )}`}
                                    style={{ width: `${pct}%` }}
                                  />
                                </div>

                                {/* Parameter Strip */}
                                <div className="flex flex-wrap items-center gap-x-3 gap-y-0.5 font-mono text-[10px] text-[#8B8275]">
                                  <span>
                                    model:{' '}
                                    <span className="text-[#3D3830]">
                                      {stage.requestParams.model || 'n/a'}
                                    </span>
                                  </span>
                                  <span>
                                    temp: {stage.requestParams.temperature ?? 'default'}
                                  </span>
                                  <span>
                                    reasoning: {stage.requestParams.reasoningEffort || 'none'}
                                  </span>
                                  <span>
                                    maxTokens: {stage.requestParams.maxTokens ?? 'default'}
                                  </span>
                                  {stage.requestParams.jsonMode && <span>jsonMode: true</span>}
                                </div>
                              </button>

                              {isOpen && (
                                <div className="border-t border-[#3D3830]/10 bg-[#FDFBF7] p-3.5 space-y-3">
                                  {stage.error && (
                                    <div className="rounded-xl border border-[#7A3E36]/30 bg-[#7A3E36]/8 px-3 py-2 text-[11px] text-[#7A3E36]">
                                      <strong>Stage error:</strong> {stage.error}
                                    </div>
                                  )}

                                  <CodeBlock
                                    title="Request Parameters"
                                    meta={`${stage.startedAt} → ${stage.completedAt}`}
                                    content={JSON.stringify(
                                      {
                                        stage: stage.stage,
                                        purpose: stage.purpose,
                                        attempt: stage.attempt,
                                        chunkIndex: stage.chunkIndex,
                                        totalChunks: stage.totalChunks,
                                        requestParams: stage.requestParams,
                                        durationMs: stage.durationMs,
                                        promptTokens: stage.promptTokens,
                                        completionTokens: stage.completionTokens,
                                        totalTokens: stage.totalTokens,
                                        costUsd: stage.costUsd,
                                      },
                                      null,
                                      2
                                    )}
                                    copyKey={`${key}-params`}
                                    copiedKey={copiedKey}
                                    onCopy={handleCopy}
                                    maxHeightClass="max-h-48"
                                  />

                                  <CodeBlock
                                    title="Raw System Prompt"
                                    meta={`${stage.systemPrompt.length.toLocaleString()} chars · ~${approxTokens(
                                      stage.systemPrompt.length
                                    ).toLocaleString()} tok`}
                                    content={stage.systemPrompt}
                                    copyKey={`${key}-sys`}
                                    copiedKey={copiedKey}
                                    onCopy={handleCopy}
                                  />

                                  <CodeBlock
                                    title="Raw User Prompt"
                                    meta={`${stage.userPrompt.length.toLocaleString()} chars · ~${approxTokens(
                                      stage.userPrompt.length
                                    ).toLocaleString()} tok`}
                                    content={stage.userPrompt}
                                    copyKey={`${key}-usr`}
                                    copiedKey={copiedKey}
                                    onCopy={handleCopy}
                                  />

                                  <CodeBlock
                                    title="Complete Raw Response"
                                    meta={`${stage.rawResponse.length.toLocaleString()} chars · ~${approxTokens(
                                      stage.rawResponse.length
                                    ).toLocaleString()} tok`}
                                    content={stage.rawResponse}
                                    copyKey={`${key}-resp`}
                                    copiedKey={copiedKey}
                                    onCopy={handleCopy}
                                    maxHeightClass="max-h-96"
                                  />

                                  {stage.parsedJson && (
                                    <CodeBlock
                                      title="Parsed JSON Output"
                                      content={JSON.stringify(stage.parsedJson, null, 2)}
                                      copyKey={`${key}-parsed`}
                                      copiedKey={copiedKey}
                                      onCopy={handleCopy}
                                    />
                                  )}
                                </div>
                              )}
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </section>

                  {/* Trace Retention & Runtime Models Footer */}
                  <div className="rounded-2xl border border-[#3D3830]/10 bg-[#FDFBF7] px-4 py-3 flex flex-wrap items-center justify-between gap-2 text-[11px] text-[#5C5449]">
                    <div className="flex flex-wrap items-center gap-x-3 gap-y-0.5 font-mono">
                      <span>base: {trace.resolvedConfig.runtimeModels.baseModel || '—'}</span>
                      <span>verify: {trace.resolvedConfig.runtimeModels.verifyModel || '—'}</span>
                      <span>
                        autocorrect: {trace.resolvedConfig.runtimeModels.autoCorrectModel || '—'}
                      </span>
                    </div>
                    <div className="text-[#8B8275]">
                      Captured {formatDateTime(trace.capturedAt)} · Retention until{' '}
                      {formatDateTime(traceMeta?.retention_expires_at || trace.retentionExpiresAt)}
                    </div>
                  </div>
                </div>
              )}

              {/* ──────────────── TAB 2: PROMPTS & MODIFIERS ──────────────── */}
              {activeTab === 'prompts' && (
                <div className="space-y-4">
                  {/* Assembly Summary */}
                  <div className="rounded-2xl border border-[#3D3830]/12 bg-[#FDFBF7] p-4 flex flex-wrap items-center justify-between gap-3">
                    <div>
                      <h4 className="text-xs font-semibold text-[#3D3830]">
                        Assembled Prompt Components ({trace.promptAssembly.components.length})
                      </h4>
                      <p className="text-[11.5px] text-[#8B8275]">
                        Complete verbatim bodies with source provenance (locked_inherited / global / override), version or hash, and approximate token size.
                      </p>
                    </div>
                    <div className="flex flex-wrap items-center gap-2 font-mono tabular-nums text-[11px] text-[#3D3830]">
                      <span>
                        {trace.promptAssembly.totalChars.toLocaleString()} chars · ~
                        {trace.promptAssembly.totalApproxTokens.toLocaleString()} tok
                      </span>
                      <button
                        type="button"
                        onClick={() => setShowAssembledPrompts((v) => !v)}
                        className="inline-flex items-center gap-1 rounded-full border border-[#3D3830]/15 bg-[#FAF7F2] px-3 py-1 font-sans text-[11px] font-medium text-[#3D3830] hover:bg-[#EAE3D7] cursor-pointer"
                      >
                        {showAssembledPrompts ? (
                          <ChevronDown className="h-3 w-3" />
                        ) : (
                          <ChevronRight className="h-3 w-3" />
                        )}
                        <span>
                          {showAssembledPrompts ? 'Hide full assembled' : 'View full assembled'}
                        </span>
                      </button>
                    </div>
                  </div>

                  {showAssembledPrompts && (
                    <div className="space-y-3">
                      <CodeBlock
                        title="Full Assembled System Prompt"
                        meta={`${trace.promptAssembly.assembledSystemPrompt.length.toLocaleString()} chars`}
                        content={trace.promptAssembly.assembledSystemPrompt}
                        copyKey="assembled-sys"
                        copiedKey={copiedKey}
                        onCopy={handleCopy}
                        maxHeightClass="max-h-96"
                      />
                      <CodeBlock
                        title="Full Assembled User Prompt"
                        meta={`${trace.promptAssembly.assembledUserPrompt.length.toLocaleString()} chars`}
                        content={trace.promptAssembly.assembledUserPrompt}
                        copyKey="assembled-usr"
                        copiedKey={copiedKey}
                        onCopy={handleCopy}
                        maxHeightClass="max-h-96"
                      />
                    </div>
                  )}

                  {/* Auto-Assembled Investigative Mandate */}
                  <section className="rounded-2xl border border-[#B8965A]/35 bg-[#FDFBF7] overflow-hidden">
                    <button
                      type="button"
                      onClick={() => setShowMandate((v) => !v)}
                      className="w-full flex flex-wrap items-center justify-between gap-2 px-4 py-3 text-left hover:bg-[#FAF7F2] cursor-pointer"
                    >
                      <div className="flex items-center gap-2">
                        {showMandate ? (
                          <ChevronDown className="h-3.5 w-3.5 text-[#5C5449]" />
                        ) : (
                          <ChevronRight className="h-3.5 w-3.5 text-[#5C5449]" />
                        )}
                        <Sparkles className="h-3.5 w-3.5 text-[#9A7C44]" />
                        <span className="text-xs font-semibold text-[#3D3830]">
                          Auto-Assembled Investigative Mandate
                        </span>
                      </div>
                      <span className="font-mono tabular-nums text-[10.5px] text-[#8B8275]">
                        {trace.investigativeMandate.text.length.toLocaleString()} chars · ~
                        {approxTokens(trace.investigativeMandate.text.length).toLocaleString()} tok
                      </span>
                    </button>
                    {showMandate && (
                      <div className="border-t border-[#3D3830]/10 p-4 space-y-3 bg-[#FAF7F2]">
                        <CodeBlock
                          title="Mandate Text Supplied to Model & Verifier"
                          content={trace.investigativeMandate.text}
                          copyKey="mandate-text"
                          copiedKey={copiedKey}
                          onCopy={handleCopy}
                          maxHeightClass="max-h-80"
                        />
                        <CodeBlock
                          title="Structured Mandate JSON"
                          content={JSON.stringify(trace.investigativeMandate.structured, null, 2)}
                          copyKey="mandate-json"
                          copiedKey={copiedKey}
                          onCopy={handleCopy}
                          maxHeightClass="max-h-56"
                        />
                      </div>
                    )}
                  </section>

                  {/* Ordered Prompt & Modifier Components */}
                  <div className="space-y-2.5">
                    {trace.promptAssembly.components.length === 0 ? (
                      <div className="rounded-2xl border border-dashed border-[#3D3830]/15 bg-[#FDFBF7] p-6 text-center text-xs text-[#8B8275]">
                        No individual prompt components recorded. Inspect the full assembled prompts above.
                      </div>
                    ) : (
                      trace.promptAssembly.components.map((comp: ReportOrderTracePromptComponent) => {
                        const key = `${comp.order}-${comp.key}`;
                        const isOpen = Boolean(expandedPrompts[key]);
                        const badge = sourceBadgeStyle(comp.source);
                        return (
                          <div
                            key={key}
                            className="rounded-2xl border border-[#3D3830]/12 bg-[#FDFBF7] overflow-hidden"
                          >
                            <button
                              type="button"
                              onClick={() =>
                                setExpandedPrompts((prev) => ({ ...prev, [key]: !prev[key] }))
                              }
                              className="w-full px-4 py-3 text-left hover:bg-[#FAF7F2] transition-colors cursor-pointer flex flex-wrap items-center justify-between gap-2"
                            >
                              <div className="flex items-center gap-2 min-w-0">
                                {isOpen ? (
                                  <ChevronDown className="h-3.5 w-3.5 text-[#5C5449] shrink-0" />
                                ) : (
                                  <ChevronRight className="h-3.5 w-3.5 text-[#5C5449] shrink-0" />
                                )}
                                <span className="font-mono text-[10.5px] text-[#8B8275]">
                                  #{comp.order}
                                </span>
                                <span className="text-xs font-semibold text-[#3D3830] truncate">
                                  {comp.label}
                                </span>
                                {comp.slug && (
                                  <span className="font-mono text-[10.5px] text-[#8B8275] truncate">
                                    {comp.slug}
                                  </span>
                                )}
                              </div>

                              <div className="flex flex-wrap items-center gap-2 shrink-0">
                                <span
                                  className={`inline-flex items-center gap-1 rounded-md border px-2 py-0.5 font-mono text-[10px] font-medium ${badge.cls}`}
                                >
                                  {badge.label === 'locked_inherited' && (
                                    <Lock className="h-2.5 w-2.5" />
                                  )}
                                  {badge.label}
                                </span>
                                {comp.versionOrHash && (
                                  <span className="font-mono text-[10px] text-[#8B8275]">
                                    {comp.versionOrHash.slice(0, 14)}
                                  </span>
                                )}
                                <span className="font-mono tabular-nums text-[10.5px] text-[#5C5449]">
                                  {comp.charCount.toLocaleString()}c · ~
                                  {comp.approxTokens.toLocaleString()}t
                                </span>
                              </div>
                            </button>

                            {isOpen && (
                              <div className="border-t border-[#3D3830]/10 p-3.5 bg-[#FAF7F2]">
                                <CodeBlock
                                  title={`${comp.role} · ${comp.key}`}
                                  meta={`source=${comp.source}${
                                    comp.versionOrHash ? ` · ver/hash=${comp.versionOrHash}` : ''
                                  }`}
                                  content={comp.body}
                                  copyKey={`comp-${key}`}
                                  copiedKey={copiedKey}
                                  onCopy={handleCopy}
                                  maxHeightClass="max-h-96"
                                />
                              </div>
                            )}
                          </div>
                        );
                      })
                    )}
                  </div>

                  {/* Report-only Modifiers & Legacy Pinned Directive */}
                  {(trace.promptAssembly.reportOnlyModifiers.length > 0 ||
                    trace.promptAssembly.legacyPinnedDirectiveText) && (
                    <section className="rounded-2xl border border-[#3D3830]/12 bg-[#FDFBF7] p-4 space-y-3">
                      <h4 className="text-xs font-semibold text-[#3D3830]">
                        Additional Report-Only Modifiers &amp; Legacy Directives
                      </h4>
                      {trace.promptAssembly.reportOnlyModifiers.map((mod) => (
                        <CodeBlock
                          key={mod.slug}
                          title={`report_modifier · ${mod.slug}`}
                          meta={`${mod.charCount.toLocaleString()} chars`}
                          content={mod.body}
                          copyKey={`rmod-${mod.slug}`}
                          copiedKey={copiedKey}
                          onCopy={handleCopy}
                        />
                      ))}
                      {trace.promptAssembly.legacyPinnedDirectiveText && (
                        <CodeBlock
                          title="Legacy Pinned Directive Text"
                          content={trace.promptAssembly.legacyPinnedDirectiveText}
                          copyKey="legacy-directive"
                          copiedKey={copiedKey}
                          onCopy={handleCopy}
                        />
                      )}
                    </section>
                  )}
                </div>
              )}

              {/* ──────────────── TAB 3: EVIDENCE & CONTEXT ──────────────── */}
              {activeTab === 'evidence' && (
                <div className="space-y-4">
                  {/* Profile Snapshots */}
                  <div
                    className={`grid grid-cols-1 ${
                      trace.profileSnapshots.chartB ? 'lg:grid-cols-2' : ''
                    } gap-4`}
                  >
                    <ProfileSnapshotCard
                      label="Chart A — Primary Profile Snapshot"
                      snapshot={trace.profileSnapshots.chartA}
                    />
                    {trace.profileSnapshots.chartB && (
                      <ProfileSnapshotCard
                        label="Chart B — Partner Profile Snapshot"
                        snapshot={trace.profileSnapshots.chartB}
                      />
                    )}
                  </div>

                  {/* CI/TI Provenance & Hashes */}
                  <section className="rounded-2xl border border-[#3D3830]/12 bg-[#FDFBF7] p-4 sm:p-5 space-y-3">
                    <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#3D3830]/10 pb-2.5">
                      <div className="flex items-center gap-2">
                        <Layers className="h-4 w-4 text-[#9A7C44]" />
                        <h4 className="text-xs font-semibold text-[#3D3830]">
                          CI / TI Provenance &amp; Snapshot Hashes
                        </h4>
                      </div>
                      <span className="font-mono text-[10.5px] text-[#5C5449]">
                        pipeline: {trace.evidencePayload.sourcePipeline}
                      </span>
                    </div>

                    <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3 text-[11.5px]">
                      <div>
                        <span className="block text-[10px] uppercase tracking-wider text-[#8B8275]">
                          CI Sheet Mode
                        </span>
                        <span className="font-mono font-semibold text-[#3D3830]">
                          {trace.evidencePayload.sheetMode || '—'}
                        </span>
                      </div>
                      <div>
                        <span className="block text-[10px] uppercase tracking-wider text-[#8B8275]">
                          Domain
                        </span>
                        <span className="font-mono text-[#3D3830]">
                          {trace.evidencePayload.domain || '—'}
                        </span>
                      </div>
                      <div>
                        <span className="block text-[10px] uppercase tracking-wider text-[#8B8275]">
                          Include Temporal
                        </span>
                        <span className="font-mono text-[#3D3830]">
                          {trace.evidencePayload.includeTemporal ? 'true' : 'false'}
                        </span>
                      </div>
                      <div>
                        <span className="block text-[10px] uppercase tracking-wider text-[#8B8275]">
                          Sheet Source
                        </span>
                        <span className="font-mono text-[#3D3830]">
                          {trace.evidencePayload.sheetSource || '—'}
                        </span>
                      </div>
                      <div>
                        <span className="block text-[10px] uppercase tracking-wider text-[#8B8275]">
                          Chart Version
                        </span>
                        <span className="font-mono text-[#3D3830]">
                          {trace.evidencePayload.chartVersion || '—'}
                        </span>
                      </div>
                      <div>
                        <span className="block text-[10px] uppercase tracking-wider text-[#8B8275]">
                          K10 Hash
                        </span>
                        <span className="font-mono text-[#3D3830] break-all">
                          {trace.evidencePayload.k10Hash || '—'}
                        </span>
                      </div>
                      <div>
                        <span className="block text-[10px] uppercase tracking-wider text-[#8B8275]">
                          T08 Hash
                        </span>
                        <span className="font-mono text-[#3D3830] break-all">
                          {trace.evidencePayload.t08Hash || '—'}
                        </span>
                      </div>
                      <div>
                        <span className="block text-[10px] uppercase tracking-wider text-[#8B8275]">
                          Size (Chars / ~Tok)
                        </span>
                        <span className="font-mono tabular-nums text-[#3D3830]">
                          {trace.evidencePayload.combinedChars.toLocaleString()}c · ~
                          {approxTokens(trace.evidencePayload.combinedChars).toLocaleString()}t
                        </span>
                      </div>
                    </div>

                    {trace.profileSnapshots.chartB && (
                      <div className="border-t border-[#3D3830]/8 pt-2.5 flex flex-wrap gap-x-5 gap-y-1 font-mono text-[11px] text-[#5C5449]">
                        <span>
                          partnerVersion: {trace.evidencePayload.partnerChartVersion || '—'}
                        </span>
                        <span>partnerK10: {trace.evidencePayload.partnerK10Hash || '—'}</span>
                        <span>partnerT08: {trace.evidencePayload.partnerT08Hash || '—'}</span>
                      </div>
                    )}
                  </section>

                  {/* Overflow Log */}
                  <section className="rounded-2xl border border-[#3D3830]/12 bg-[#FDFBF7] p-4 sm:p-5 space-y-3">
                    <h4 className="text-xs font-semibold text-[#3D3830]">
                      Verifier Context Budget &amp; Overflow Log ({trace.evidencePayload.overflowLog.length})
                    </h4>
                    {trace.evidencePayload.overflowLog.length === 0 ? (
                      <p className="text-[11.5px] text-[#8B8275]">
                        No overflow checks logged for this trace.
                      </p>
                    ) : (
                      <div className="space-y-2.5">
                        {trace.evidencePayload.overflowLog.map((ov, i) => (
                          <div
                            key={`${ov.stagePrefix}-${i}`}
                            className={`rounded-xl border p-3.5 space-y-2 text-[11.5px] ${
                              ov.overflowed
                                ? 'border-[#B8965A]/45 bg-[#F5EFE3]/60'
                                : 'border-[#2D6A4F]/25 bg-[#2D6A4F]/5'
                            }`}
                          >
                            <div className="flex flex-wrap items-center justify-between gap-2">
                              <span className="font-mono font-semibold text-[#3D3830]">
                                {ov.stagePrefix} · strategy: {ov.strategy}
                              </span>
                              <span
                                className={`font-semibold ${
                                  ov.overflowed ? 'text-[#5E4A24]' : 'text-[#2D6A4F]'
                                }`}
                              >
                                {ov.overflowed
                                  ? `Overflowed → ${ov.totalChunks} chunk(s)`
                                  : 'Single pass (within budget)'}
                              </span>
                            </div>
                            <div className="font-mono tabular-nums text-[10.5px] text-[#5C5449]">
                              combined: {ov.combinedChars.toLocaleString()} / budget:{' '}
                              {ov.budgetChars.toLocaleString()} chars · base:{' '}
                              {ov.baseChars.toLocaleString()} · evidence:{' '}
                              {ov.evidenceChars.toLocaleString()}
                            </div>
                            {ov.chunks.length > 0 && (
                              <div className="space-y-1 pt-1">
                                {ov.chunks.map((ch) => (
                                  <div
                                    key={ch.chunkIndex}
                                    className="rounded-lg border border-[#3D3830]/10 bg-[#FDFBF7] px-2.5 py-1.5 font-mono text-[10.5px] text-[#5C5449]"
                                  >
                                    <span className="font-semibold text-[#3D3830]">
                                      Chunk {ch.chunkIndex + 1}: {ch.label}
                                    </span>{' '}
                                    ({ch.chars.toLocaleString()} chars)
                                    {ch.sectionTitles.length > 0 && (
                                      <span className="block text-[10px] text-[#8B8275] mt-0.5">
                                        Sections: {ch.sectionTitles.join(' · ')}
                                      </span>
                                    )}
                                  </div>
                                ))}
                              </div>
                            )}
                          </div>
                        ))}
                      </div>
                    )}
                  </section>

                  {/* Full Copyable CI/TI Payload */}
                  <section className="rounded-2xl border border-[#3D3830]/12 bg-[#FDFBF7] p-4 sm:p-5 space-y-3">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <h4 className="text-xs font-semibold text-[#3D3830]">
                        CI / TI Evidence Payload Supplied to Model
                      </h4>
                      <div className="flex flex-wrap gap-1">
                        {(
                          [
                            ['combined', 'Combined'],
                            ['natal', `Natal (${trace.evidencePayload.natalChars.toLocaleString()}c)`],
                            ['temporal', `Temporal (${trace.evidencePayload.temporalChars.toLocaleString()}c)`],
                            ...(trace.evidencePayload.partnerMarkdown
                              ? [['partner', 'Partner']]
                              : []),
                            ...(trace.evidencePayload.transitsText
                              ? [['transits', 'Transits']]
                              : []),
                          ] as Array<[EvidencePayloadSlice, string]>
                        ).map(([id, label]) => (
                          <button
                            key={id}
                            type="button"
                            onClick={() => setEvidenceSlice(id)}
                            className={`rounded-full px-2.5 py-1 text-[10.5px] font-medium cursor-pointer transition-colors ${
                              evidenceSlice === id
                                ? 'bg-[#4A453D] text-[#FAF7F2]'
                                : 'bg-[#F1ECE3] text-[#5C5449] hover:bg-[#EAE3D7]'
                            }`}
                          >
                            {label}
                          </button>
                        ))}
                      </div>
                    </div>

                    <CodeBlock
                      title={`Evidence Payload (${evidenceSlice})`}
                      meta={`${evidenceSliceContent.length.toLocaleString()} chars · ~${approxTokens(
                        evidenceSliceContent.length
                      ).toLocaleString()} tok`}
                      content={evidenceSliceContent}
                      copyKey={`evidence-${evidenceSlice}`}
                      copiedKey={copiedKey}
                      onCopy={handleCopy}
                      maxHeightClass="max-h-[420px]"
                    />
                  </section>
                </div>
              )}

              {/* ──────────────── TAB 4: INTEGRITY & OUTPUT ──────────────── */}
              {activeTab === 'integrity' && (
                <div className="space-y-4">
                  {/* Deterministic Findings */}
                  <section className="rounded-2xl border border-[#3D3830]/12 bg-[#FDFBF7] p-4 sm:p-5 space-y-3">
                    <h4 className="text-xs font-semibold text-[#3D3830]">
                      Deterministic Checks (Initial &amp; Final)
                    </h4>
                    <div className="grid grid-cols-1 lg:grid-cols-2 gap-3.5">
                      <DeterministicCard
                        title="Initial Deterministic Check"
                        snapshot={trace.deterministicFindings.initial}
                      />
                      <DeterministicCard
                        title="Final Deterministic Check"
                        snapshot={trace.deterministicFindings.final}
                      />
                    </div>
                  </section>

                  {/* Independent Verifier JSON Output (per chunk if multi-pass) */}
                  <section className="rounded-2xl border border-[#3D3830]/12 bg-[#FDFBF7] p-4 sm:p-5 space-y-3">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <h4 className="text-xs font-semibold text-[#3D3830]">
                        Independent Verifier Output ({stageStats.initialVerifyStages.length} initial ·{' '}
                        {stageStats.postCorrectionVerifyStages.length} post-correction)
                      </h4>
                      <span
                        className={`inline-flex items-center gap-1 rounded-md border px-2 py-0.5 text-[10px] font-semibold ${
                          trace.verifierRan
                            ? trace.remainingDefects.length === 0
                              ? 'border-[#2D6A4F]/30 bg-[#2D6A4F]/10 text-[#2D6A4F]'
                              : 'border-[#7A3E36]/30 bg-[#7A3E36]/10 text-[#7A3E36]'
                            : 'border-[#3D3830]/15 bg-[#F1ECE3] text-[#5C5449]'
                        }`}
                      >
                        {trace.verifierRan ? (
                          trace.remainingDefects.length === 0 ? (
                            <>
                              <CheckCircle2 className="h-3 w-3" /> Verified Clean
                            </>
                          ) : (
                            `${trace.remainingDefects.length} Unresolved`
                          )
                        ) : (
                          'Verifier Not Run'
                        )}
                      </span>
                    </div>

                    {stageStats.initialVerifyStages.length === 0 ? (
                      <p className="text-[11.5px] text-[#8B8275]">
                        No initial verifier LLM stages recorded.
                      </p>
                    ) : (
                      <div className="space-y-2.5">
                        {stageStats.initialVerifyStages.map((st, idx) => (
                          <CodeBlock
                            key={`init-v-${idx}`}
                            title={humanizeStageName(st)}
                            meta={`${formatDuration(st.durationMs)} · attempt #${st.attempt}`}
                            content={
                              st.parsedJson
                                ? JSON.stringify(st.parsedJson, null, 2)
                                : st.rawResponse || st.error || '(empty)'
                            }
                            copyKey={`init-v-${idx}`}
                            copiedKey={copiedKey}
                            onCopy={handleCopy}
                            maxHeightClass="max-h-72"
                          />
                        ))}
                      </div>
                    )}
                  </section>

                  {/* AutoCorrect Instructions & Draft Comparison */}
                  {(stageStats.autoCorrectStages.length > 0 || trace.autoCorrected) && (
                    <section className="rounded-2xl border border-[#B8965A]/35 bg-[#FDFBF7] p-4 sm:p-5 space-y-3">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div>
                          <h4 className="text-xs font-semibold text-[#3D3830]">
                            AutoCorrect Execution &amp; Draft Comparison
                          </h4>
                          <p className="text-[11px] text-[#8B8275]">
                            Compare the original pre-correction draft against the reconstructed consultation output.
                          </p>
                        </div>
                        <div className="flex items-center gap-1 rounded-full bg-[#F1ECE3] p-0.5">
                          {(
                            [
                              ['side_by_side', 'Side by side'],
                              ['original_only', 'Original'],
                              ['corrected_only', 'Corrected'],
                            ] as const
                          ).map(([mode, label]) => (
                            <button
                              key={mode}
                              type="button"
                              onClick={() => setCompareMode(mode)}
                              className={`rounded-full px-2.5 py-1 text-[10.5px] font-medium cursor-pointer ${
                                compareMode === mode
                                  ? 'bg-[#FDFBF7] text-[#3D3830] shadow-xs'
                                  : 'text-[#5C5449] hover:text-[#3D3830]'
                              }`}
                            >
                              {label}
                            </button>
                          ))}
                        </div>
                      </div>

                      {stageStats.autoCorrectStages.map((ac, idx) => (
                        <div key={`ac-${idx}`} className="space-y-2.5">
                          <CodeBlock
                            title={`${humanizeStageName(ac)} — Instructions (User Prompt)`}
                            meta={`${formatDuration(ac.durationMs)} · model=${ac.requestParams.model || '—'}`}
                            content={ac.userPrompt}
                            copyKey={`ac-prompt-${idx}`}
                            copiedKey={copiedKey}
                            onCopy={handleCopy}
                            maxHeightClass="max-h-56"
                          />
                        </div>
                      ))}

                      <div
                        className={`grid gap-3 ${
                          compareMode === 'side_by_side' ? 'grid-cols-1 lg:grid-cols-2' : 'grid-cols-1'
                        }`}
                      >
                        {compareMode !== 'corrected_only' && (
                          <div className="rounded-xl border border-[#3D3830]/12 bg-[#FAF7F2] overflow-hidden">
                            <div className="flex items-center justify-between gap-2 px-3 py-2 border-b border-[#3D3830]/10 bg-[#F1ECE3]/70">
                              <span className="font-mono text-[10px] uppercase tracking-wider text-[#5C5449]">
                                Original Draft ({stageStats.originalDraft.length.toLocaleString()}c)
                              </span>
                              <CopyButton
                                copyKey="orig-draft"
                                copiedKey={copiedKey}
                                onCopy={handleCopy}
                                text={stageStats.originalDraft}
                              />
                            </div>
                            <pre className="max-h-80 overflow-y-auto whitespace-pre-wrap break-words p-3 text-[11px] leading-relaxed text-[#3D3830] font-sans">
                              {stageStats.originalDraft || '(Original draft not captured)'}
                            </pre>
                          </div>
                        )}
                        {compareMode !== 'original_only' && (
                          <div className="rounded-xl border border-[#2D6A4F]/25 bg-[#FAF7F2] overflow-hidden">
                            <div className="flex items-center justify-between gap-2 px-3 py-2 border-b border-[#2D6A4F]/15 bg-[#2D6A4F]/8">
                              <span className="font-mono text-[10px] uppercase tracking-wider text-[#2D6A4F]">
                                Corrected Output ({(trace.finalMarkdown || '').length.toLocaleString()}c)
                              </span>
                              <CopyButton
                                copyKey="corr-draft"
                                copiedKey={copiedKey}
                                onCopy={handleCopy}
                                text={trace.finalMarkdown || ''}
                              />
                            </div>
                            <pre className="max-h-80 overflow-y-auto whitespace-pre-wrap break-words p-3 text-[11px] leading-relaxed text-[#3D3830] font-sans">
                              {trace.finalMarkdown || '(No corrected output recorded)'}
                            </pre>
                          </div>
                        )}
                      </div>
                    </section>
                  )}

                  {/* Post-Correction Independent Verification Verdict */}
                  {stageStats.postCorrectionVerifyStages.length > 0 && (
                    <section className="rounded-2xl border border-[#3D3830]/12 bg-[#FDFBF7] p-4 sm:p-5 space-y-3">
                      <h4 className="text-xs font-semibold text-[#3D3830]">
                        Post-Correction Re-Verification Verdict
                      </h4>
                      {stageStats.postCorrectionVerifyStages.map((st, idx) => (
                        <CodeBlock
                          key={`post-v-${idx}`}
                          title={humanizeStageName(st)}
                          meta={`${formatDuration(st.durationMs)} · attempt #${st.attempt}`}
                          content={
                            st.parsedJson
                              ? JSON.stringify(st.parsedJson, null, 2)
                              : st.rawResponse || st.error || '(empty)'
                          }
                          copyKey={`post-v-${idx}`}
                          copiedKey={copiedKey}
                          onCopy={handleCopy}
                          maxHeightClass="max-h-72"
                        />
                      ))}
                    </section>
                  )}

                  {/* Defects & Unresolved Defects */}
                  {(trace.defectsFound.length > 0 || trace.remainingDefects.length > 0) && (
                    <section className="rounded-2xl border border-[#3D3830]/12 bg-[#FDFBF7] p-4 sm:p-5 space-y-4">
                      {trace.defectsFound.length > 0 && (
                        <div className="space-y-2">
                          <h4 className="text-xs font-semibold text-[#3D3830]">
                            Defects Found ({trace.defectsFound.length})
                          </h4>
                          <div className="space-y-1.5">
                            {trace.defectsFound.map((d, i) => (
                              <DefectRow key={`df-${i}`} defect={d} />
                            ))}
                          </div>
                        </div>
                      )}
                      {trace.remainingDefects.length > 0 && (
                        <div className="space-y-2 border-t border-[#3D3830]/10 pt-3">
                          <h4 className="text-xs font-semibold text-[#7A3E36]">
                            Unresolved Defects ({trace.remainingDefects.length})
                          </h4>
                          <div className="space-y-1.5">
                            {trace.remainingDefects.map((d, i) => (
                              <DefectRow key={`rem-${i}`} defect={d} unresolved />
                            ))}
                          </div>
                        </div>
                      )}
                    </section>
                  )}

                  {/* Final Published Markdown Consultation */}
                  <section className="rounded-2xl border border-[#3D3830]/12 bg-[#FDFBF7] p-4 sm:p-5 space-y-2.5">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <h4 className="text-xs font-semibold text-[#3D3830]">
                        Final Published Consultation (Markdown)
                      </h4>
                      <div className="flex items-center gap-2">
                        <span className="font-mono tabular-nums text-[10.5px] text-[#8B8275]">
                          {(trace.finalMarkdown || '').length.toLocaleString()} chars · ~
                          {approxTokens((trace.finalMarkdown || '').length).toLocaleString()} tok
                        </span>
                        {trace.finalMarkdown && (
                          <CopyButton
                            copyKey="final-md"
                            copiedKey={copiedKey}
                            onCopy={handleCopy}
                            text={trace.finalMarkdown}
                            label="Copy Markdown"
                          />
                        )}
                      </div>
                    </div>
                    <pre className="max-h-[420px] overflow-y-auto whitespace-pre-wrap break-words rounded-xl border border-[#3D3830]/10 bg-[#FAF7F2] p-4 text-xs leading-relaxed text-[#3D3830] font-sans">
                      {trace.finalMarkdown || '(No final consultation output recorded — order may have failed prior to publication)'}
                    </pre>
                  </section>
                </div>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
};

export default ReportOrderInspectorView;
