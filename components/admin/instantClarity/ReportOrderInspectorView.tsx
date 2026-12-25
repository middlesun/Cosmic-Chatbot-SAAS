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
  DollarSign,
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
  buildReportOrderDiagnosticSummary,
  sanitizeReportOrderTracePrivacySafe,
  scrubReportOrderTraceSecrets,
  type ReportLedgerMatchConfidence,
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

type InspectorTabId =
  | 'overview'
  | 'evidence'
  | 'execution'
  | 'verification'
  | 'timeline'
  | 'integrity';

const INSPECTOR_TABS: ReadonlyArray<{
  id: InspectorTabId;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
}> = [
  { id: 'overview', label: 'A. Order & Finance', icon: DollarSign },
  { id: 'evidence', label: 'B. Context & Prompts', icon: Database },
  { id: 'execution', label: 'C. Model Execution', icon: FileCode2 },
  { id: 'verification', label: 'D. Verification', icon: ShieldCheck },
  { id: 'timeline', label: 'E. Timeline', icon: Clock },
  { id: 'integrity', label: 'F. Integrity & Output', icon: FileText },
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
  if (typeof val !== 'number' || !Number.isFinite(val)) return 'Not recorded';
  if (val === 0) return '$0.0000';
  if (val < 0.0001) return `$${val.toFixed(6)}`;
  return `$${val.toFixed(4)}`;
}

function formatBytes(bytes: number | null | undefined): string {
  if (typeof bytes !== 'number' || !Number.isFinite(bytes) || bytes <= 0) return '0 B';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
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
    case 'recovering':
      return 'border-[#2D6A4F]/25 bg-[#2D6A4F]/8 text-[#2D6A4F]';
    case 'held':
      return 'border-[#B8965A]/55 bg-[#25221E] text-[#F4EFE6]';
    case 'stalled':
    case 'failed':
    case 'refunded':
      return 'border-[#7A3E36]/30 bg-[#7A3E36]/10 text-[#7A3E36]';
    default:
      return 'border-[#B8965A]/40 bg-[#B8965A]/15 text-[#5E4A24]';
  }
}

function confidenceBadgeStyle(conf: ReportLedgerMatchConfidence): { label: string; cls: string } {
  switch (conf) {
    case 'exact_fk':
      return { label: 'Exact FK', cls: 'border-[#2D6A4F]/35 bg-[#2D6A4F]/10 text-[#2D6A4F]' };
    case 'exact_order_ref':
      return { label: 'Exact Order Ref', cls: 'border-[#2D6A4F]/30 bg-[#2D6A4F]/8 text-[#2D6A4F]' };
    case 'batch_ref':
      return { label: 'Batch Ref', cls: 'border-[#B8965A]/45 bg-[#F5EFE3] text-[#5E4A24]' };
    case 'legacy_catalog_ref_inferred':
      return {
        label: 'Legacy Inferred',
        cls: 'border-[#B8965A]/40 bg-[#B8965A]/12 text-[#5E4A24]',
      };
    case 'ambiguous':
      return { label: 'Ambiguous', cls: 'border-[#7A3E36]/35 bg-[#7A3E36]/12 text-[#7A3E36]' };
    default:
      return { label: 'Unmatched', cls: 'border-[#3D3830]/20 bg-[#F1ECE3] text-[#5C5449]' };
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

  const [activeTab, setActiveTab] = useState<InspectorTabId>('overview');
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [downloadingMode, setDownloadingMode] = useState<
    'diagnostic-summary' | 'full' | 'privacy-safe' | null
  >(null);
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

  const handleDownloadJson = async (
    mode: 'diagnostic-summary' | 'full' | 'privacy-safe'
  ) => {
    setDownloadingMode(mode);
    setDownloadError(null);
    const safeId = orderId.replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, 80) || 'order';
    const isSummary = mode === 'diagnostic-summary';
    const isSafe = mode === 'privacy-safe';
    const filename = isSummary
      ? `order-trace-${safeId}-diagnostic-summary.json`
      : isSafe
        ? `order-trace-${safeId}-privacy-safe.json`
        : `order-trace-${safeId}.json`;
    const query = isSummary
      ? '?mode=diagnostic-summary'
      : isSafe
        ? '?mode=privacy-safe'
        : '?mode=full';

    const buildFallbackPayload = (source: ReportOrderTrace) =>
      isSummary
        ? buildReportOrderDiagnosticSummary(source, {
            metadata: {
              is_final: traceMeta?.is_final,
              error_code: traceMeta?.error_code ?? null,
            },
          })
        : isSafe
          ? sanitizeReportOrderTracePrivacySafe(source)
          : scrubReportOrderTraceSecrets(source);

    try {
      const token = await getAccessToken();
      const res = await fetch(
        `/api/admin/instant-clarity/orders/${encodeURIComponent(orderId)}/trace/download${query}`,
        {
          headers: { Authorization: `Bearer ${token}` },
        }
      );
      if (res.ok) {
        const text = await res.text();
        try {
          const parsed = JSON.parse(text);
          const safeJson = JSON.stringify(
            isSummary
              ? scrubReportOrderTraceSecrets(parsed)
              : isSafe
                ? sanitizeReportOrderTracePrivacySafe(parsed)
                : scrubReportOrderTraceSecrets(parsed),
            null,
            2
          );
          triggerClientDownload(filename, safeJson, 'application/json');
        } catch {
          triggerClientDownload(filename, text, 'application/json');
        }
        return;
      }

      if (trace) {
        triggerClientDownload(filename, JSON.stringify(buildFallbackPayload(trace), null, 2), 'application/json');
        return;
      }

      const data = await res.json().catch(() => ({}));
      throw new Error(data?.error || 'Could not download execution trace.');
    } catch (err) {
      if (trace) {
        triggerClientDownload(filename, JSON.stringify(buildFallbackPayload(trace), null, 2), 'application/json');
      } else {
        setDownloadError(err instanceof Error ? err.message : 'Download failed.');
      }
    } finally {
      setDownloadingMode(null);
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

  const effectiveStatus =
    trace?.lifecycleState || trace?.finalStatus || orderSummary?.lifecycle_state || orderSummary?.status || 'unknown';
  const effectiveProductName =
    trace?.productName || orderSummary?.product_name || 'Report Order Inspector';
  const effectiveTradition = trace?.astrologyMode || orderSummary?.astrology_mode || '—';
  const effectiveCostUsd = trace?.metrics.costUsd ?? orderSummary?.generation_cost_usd ?? null;
  const effectiveCostState =
    trace?.costDisplayState ??
    orderSummary?.cost_display_state ??
    (effectiveCostUsd === null ? 'not_recorded' : trace?.costIsPartial ? 'partial' : 'final');
  const isImmutableFinal = trace?.isFinal === true || traceMeta?.is_final === true;
  const isTerminalRefunded =
    String(effectiveStatus).toLowerCase() === 'refunded' ||
    Boolean(trace?.orderMeta?.refundedAt || orderSummary?.refunded_at) ||
    trace?.reconciliation?.status === 'refunded';
  const isTerminalCancelled =
    !isTerminalRefunded &&
    (String(effectiveStatus).toLowerCase() === 'cancelled' || trace?.finalStatus === 'cancelled');
  const isTerminalFailed =
    !isTerminalRefunded &&
    !isTerminalCancelled &&
    (String(effectiveStatus).toLowerCase() === 'failed' || trace?.finalStatus === 'failed');
  const isPublishedImmutable =
    isImmutableFinal &&
    !trace?.isLegacyFallback &&
    !isTerminalRefunded &&
    !isTerminalCancelled &&
    !isTerminalFailed &&
    (String(effectiveStatus).toLowerCase() === 'completed' || trace?.finalStatus === 'completed');

  const headerFinalityBadge = trace?.isLegacyFallback
    ? {
        label: 'Fallback Snapshot',
        classes: 'border-[#B8965A]/40 bg-[#F5EFE3] text-[#5E4A24]',
        icon: 'clock' as const,
      }
    : isPublishedImmutable
      ? {
          label: 'Published (Immutable)',
          classes: 'border-[#2D6A4F]/30 bg-[#2D6A4F]/10 text-[#2D6A4F]',
          icon: 'lock' as const,
        }
      : isTerminalRefunded
        ? {
            label: 'Terminal · Refunded',
            classes: 'border-[#7A3E36]/30 bg-[#7A3E36]/10 text-[#7A3E36]',
            icon: 'alert' as const,
          }
        : isTerminalCancelled
          ? {
              label: 'Terminal · Cancelled',
              classes: 'border-[#3D3830]/20 bg-[#EAE3D7] text-[#5C5449]',
              icon: 'lock' as const,
            }
          : isTerminalFailed
            ? {
                label: 'Terminal · Failed',
                classes: 'border-[#7A3E36]/35 bg-[#7A3E36]/12 text-[#7A3E36]',
                icon: 'alert' as const,
              }
            : isImmutableFinal
              ? {
                  label: 'Terminal',
                  classes: 'border-[#3D3830]/20 bg-[#EAE3D7] text-[#5C5449]',
                  icon: 'lock' as const,
                }
              : {
                  label: 'Live / Non-final',
                  classes: 'border-[#B8965A]/40 bg-[#F5EFE3] text-[#5E4A24]',
                  icon: 'clock' as const,
                };

  const effectiveVerificationState =
    trace?.verificationState ??
    (trace?.verificationMode === 'deterministic_only'
      ? trace.finalStatus === 'failed'
        ? 'failed'
        : 'deterministic_only'
      : trace?.verifierRan
        ? trace.remainingDefects.length > 0 && trace.finalStatus === 'failed'
          ? 'failed'
          : 'executed'
        : trace?.finalStatus === 'processing' || trace?.finalStatus === 'queued'
          ? 'pending'
          : 'skipped');

  const isDeterministicOnlyState = effectiveVerificationState === 'deterministic_only';
  const verificationStateLabel =
    effectiveVerificationState === 'deterministic_only'
      ? 'Essential Integrity (deterministic only — LLM verification/AutoCorrect bypassed)'
      : effectiveVerificationState;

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
                <span
                  className={`inline-flex items-center gap-1 rounded-md border px-2 py-0.5 text-[10px] font-medium ${headerFinalityBadge.classes}`}
                >
                  {headerFinalityBadge.icon === 'lock' ? (
                    <Lock className="h-2.5 w-2.5" />
                  ) : headerFinalityBadge.icon === 'alert' ? (
                    <AlertTriangle className="h-2.5 w-2.5" />
                  ) : (
                    <Clock className="h-2.5 w-2.5" />
                  )}
                  <span>{headerFinalityBadge.label}</span>
                </span>
                <span className="rounded-md border border-[#3D3830]/12 bg-[#FAF7F2] px-2 py-0.5 font-mono text-[10px] uppercase text-[#5C5449]">
                  {effectiveTradition}
                </span>
                {trace?.orderMeta?.isTestOrder && (
                  <span className="rounded-md border border-[#B8965A]/45 bg-[#FBF6EB] px-2 py-0.5 text-[10px] font-semibold uppercase text-[#5E4A24]">
                    Test Order
                  </span>
                )}
                {trace?.orderMeta?.recoveryHold && (
                  <span className="rounded-md border border-[#B8965A]/55 bg-[#25221E] px-2 py-0.5 text-[10px] font-semibold uppercase text-[#F4EFE6]">
                    Recovery Hold
                  </span>
                )}
                {trace?.stale && (
                  <span className="inline-flex items-center gap-1 rounded-md border border-[#7A3E36]/35 bg-[#7A3E36]/12 px-2 py-0.5 text-[10px] font-semibold text-[#7A3E36]">
                    <AlertTriangle className="h-2.5 w-2.5" />
                    <span>Stale</span>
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
                {trace?.consultationRef && (
                  <>
                    <span className="font-semibold text-[#3D3830]">{trace.consultationRef}</span>
                    <span>·</span>
                  </>
                )}
                <span>Order {orderId}</span>
                <span>·</span>
                <span>
                  Dispatch:{' '}
                  <span className="text-[#3D3830]">
                    {trace?.dispatchState
                      ? `${trace.dispatchState}${typeof trace.dispatchAttempts === 'number' ? ` (${trace.dispatchAttempts})` : ''}`
                      : trace?.orderMeta?.dispatchedAt
                        ? 'sent'
                        : 'not recorded'}
                  </span>
                </span>
                <span>·</span>
                <span>
                  Attempt:{' '}
                  <span className="text-[#3D3830]">
                    {trace?.attemptNumber ?? orderSummary?.attempt_count ?? 1}/
                    {trace?.orderMeta?.maxAttempts ?? orderSummary?.max_attempts ?? 3}
                  </span>
                </span>
                <span>·</span>
                <span>
                  Tokens:{' '}
                  <span className="text-[#3D3830]">
                    {trace && trace.telemetryRecorded === false
                      ? 'Not yet recorded'
                      : trace
                        ? `${trace.metrics.promptTokens.toLocaleString()}in / ${trace.metrics.completionTokens.toLocaleString()}out (${trace.metrics.totalTokens.toLocaleString()})`
                        : orderSummary?.generation_tokens_json?.totalTokens?.toLocaleString() || 'Not recorded'}
                  </span>
                </span>
                <span>·</span>
                <span>
                  Cost:{' '}
                  <span className="text-[#3D3830]">
                    {effectiveCostState === 'not_recorded' || (trace && trace.telemetryRecorded === false && !effectiveCostUsd)
                      ? 'Not yet recorded'
                      : `${formatUsd(effectiveCostUsd)} (${effectiveCostState === 'partial' ? 'Partial' : 'Final'})`}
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
                  <span className="hidden sm:inline">Controls</span>
                </button>
              )}

              <button
                type="button"
                disabled={downloadingMode !== null || (!trace && Boolean(notFoundReason))}
                onClick={() => void handleDownloadJson('diagnostic-summary')}
                className="inline-flex items-center gap-1.5 rounded-full border border-[#B8965A]/45 bg-[#FBF6EB] px-3.5 py-1.5 text-xs font-medium text-[#5E4A24] hover:bg-[#F1E6CE] disabled:opacity-45 cursor-pointer"
                title="Download compact diagnostic summary (~2–6 KB; excludes prompts, reports, CI/TI payloads, birth details, coordinates, IDs, and secrets)"
              >
                <FileText className="h-3.5 w-3.5" />
                <span>{downloadingMode === 'diagnostic-summary' ? 'Summarizing…' : 'Diagnostic Summary'}</span>
              </button>

              <button
                type="button"
                disabled={downloadingMode !== null || (!trace && Boolean(notFoundReason))}
                onClick={() => void handleDownloadJson('privacy-safe')}
                className="inline-flex items-center gap-1.5 rounded-full border border-[#2D6A4F]/30 bg-[#2D6A4F]/10 px-3.5 py-1.5 text-xs font-medium text-[#2D6A4F] hover:bg-[#2D6A4F]/18 disabled:opacity-45 cursor-pointer"
                title="Download recursively redacted JSON (zero PII, coordinates, emails, IDs, or secrets)"
              >
                <ShieldCheck className="h-3.5 w-3.5" />
                <span>{downloadingMode === 'privacy-safe' ? 'Redacting…' : 'Privacy-Safe JSON'}</span>
              </button>

              <button
                type="button"
                disabled={downloadingMode !== null || (!trace && Boolean(notFoundReason))}
                onClick={() => void handleDownloadJson('full')}
                className="inline-flex items-center gap-1.5 rounded-full bg-[#4A453D] px-3.5 py-1.5 text-xs font-medium text-[#FAF7F2] hover:bg-[#38342E] disabled:opacity-45 cursor-pointer"
                title="Download full admin forensic trace JSON (secrets scrubbed)"
              >
                <Download className="h-3.5 w-3.5" />
                <span>{downloadingMode === 'full' ? 'Preparing…' : 'Full Admin JSON'}</span>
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
              {/* Persistent Stale / Hold / Fallback Notices */}
              {trace.orderMeta?.recoveryHold && (
                <div className="rounded-2xl border border-[#B8965A]/55 bg-[#25221E] px-4 py-3 text-xs text-[#F4EFE6] flex items-start gap-2.5">
                  <Lock className="h-4 w-4 shrink-0 mt-0.5 text-[#B8965A]" />
                  <div className="space-y-0.5">
                    <div className="font-semibold">Operator Recovery Hold Active</div>
                    <p className="text-[#F4EFE6]/80">
                      {trace.orderMeta.recoveryHoldReason ||
                        'This order is protected from automatic retries, lease sweeps, and automated refunds.'}
                      {trace.orderMeta.recoveryHoldAt
                        ? ` · Held ${formatDateTime(trace.orderMeta.recoveryHoldAt)}`
                        : ''}
                    </p>
                  </div>
                </div>
              )}
              {trace.stale && (
                <div className="rounded-2xl border border-[#7A3E36]/30 bg-[#7A3E36]/8 px-4 py-3 text-xs text-[#7A3E36] flex items-start gap-2.5">
                  <AlertTriangle className="h-4 w-4 shrink-0 mt-0.5" />
                  <div className="space-y-0.5">
                    <div className="font-semibold">Stale / Lease Expiry Warning</div>
                    <p>
                      {trace.staleReason || 'Lease expired or progress heartbeat stopped.'} Last persisted progress:{' '}
                      {formatDateTime(trace.lastPersistedProgressAt)}
                    </p>
                  </div>
                </div>
              )}
              {trace.fallbackNotice && (
                <div className="rounded-2xl border border-[#B8965A]/40 bg-[#FBF6EB] px-4 py-3 text-xs text-[#5E4A24] flex items-start gap-2.5">
                  <Clock className="h-4 w-4 shrink-0 mt-0.5 text-[#9A7C44]" />
                  <p className="leading-relaxed">{trace.fallbackNotice}</p>
                </div>
              )}

              {/* ──────────────── SECTION A: ORDER & FINANCIAL OVERVIEW ──────────────── */}
              {activeTab === 'overview' && (
                <div className="space-y-4">
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                    <div className="rounded-2xl border border-[#3D3830]/10 bg-[#FDFBF7] p-3">
                      <span className="block text-[10px] font-semibold uppercase tracking-wider text-[#8B8275]">
                        Lifecycle State
                      </span>
                      <span className="mt-1 block text-sm font-semibold capitalize text-[#3D3830]">
                        {trace.lifecycleState || trace.finalStatus}
                      </span>
                    </div>
                    <div className="rounded-2xl border border-[#3D3830]/10 bg-[#FDFBF7] p-3">
                      <span className="block text-[10px] font-semibold uppercase tracking-wider text-[#8B8275]">
                        Credits Charged
                      </span>
                      <span className="mt-1 block font-mono tabular-nums text-sm font-semibold text-[#3D3830]">
                        {trace.orderMeta?.isTestOrder
                          ? '0 (Test Order)'
                          : `${(trace.orderMeta?.creditsCharged ?? trace.reconciliation?.creditsCharged ?? 0).toLocaleString()} cr`}
                      </span>
                    </div>
                    <div className="rounded-2xl border border-[#3D3830]/10 bg-[#FDFBF7] p-3">
                      <span className="block text-[10px] font-semibold uppercase tracking-wider text-[#8B8275]">
                        Generation Cost (USD)
                      </span>
                      <span className="mt-1 block font-mono tabular-nums text-sm font-semibold text-[#3D3830]">
                        {effectiveCostState === 'not_recorded'
                          ? 'Not recorded'
                          : formatUsd(effectiveCostUsd)}
                      </span>
                      <span className="block text-[10px] text-[#8B8275] capitalize">
                        {effectiveCostState === 'not_recorded'
                          ? 'No billed spend recorded'
                          : effectiveCostState === 'partial'
                            ? 'Partial accumulated spend'
                            : 'Final spend'}
                      </span>
                    </div>
                    <div className="rounded-2xl border border-[#3D3830]/10 bg-[#FDFBF7] p-3">
                      <span className="block text-[10px] font-semibold uppercase tracking-wider text-[#8B8275]">
                        Reconciliation
                      </span>
                      <span className="mt-1 block text-sm font-semibold capitalize text-[#3D3830]">
                        {(trace.reconciliation?.status || 'unavailable').replace(/_/g, ' ')}
                      </span>
                    </div>
                  </div>

                  {/* Order Metadata & Lease */}
                  <section className="rounded-2xl border border-[#3D3830]/12 bg-[#FDFBF7] p-4 sm:p-5 space-y-3">
                    <h4 className="text-xs font-semibold text-[#3D3830]">
                      Order Metadata, Attempt &amp; Lease State
                    </h4>
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 text-[11.5px]">
                      <div>
                        <span className="block text-[10px] uppercase tracking-wider text-[#8B8275]">
                          Attempt / Max
                        </span>
                        <span className="font-mono tabular-nums text-[#3D3830]">
                          {trace.orderMeta?.attemptCount ?? trace.attemptNumber ?? 1} /{' '}
                          {trace.orderMeta?.maxAttempts ?? 3}
                        </span>
                      </div>
                      <div>
                        <span className="block text-[10px] uppercase tracking-wider text-[#8B8275]">
                          Lease Owner
                        </span>
                        <span className="font-mono text-[#3D3830] break-all">
                          {trace.orderMeta?.leaseOwner || 'none'}
                        </span>
                      </div>
                      <div>
                        <span className="block text-[10px] uppercase tracking-wider text-[#8B8275]">
                          Lease Expires
                        </span>
                        <span className="font-mono text-[#3D3830]">
                          {formatDateTime(trace.orderMeta?.leaseExpiresAt)}
                        </span>
                      </div>
                      <div>
                        <span className="block text-[10px] uppercase tracking-wider text-[#8B8275]">
                          Last Persisted Progress
                        </span>
                        <span className="font-mono text-[#3D3830]">
                          {formatDateTime(trace.lastPersistedProgressAt)}
                        </span>
                      </div>
                      <div>
                        <span className="block text-[10px] uppercase tracking-wider text-[#8B8275]">
                          Last Heartbeat
                        </span>
                        <span className="font-mono text-[#3D3830]">
                          {formatDateTime(trace.orderMeta?.lastHeartbeatAt)}
                        </span>
                      </div>
                      <div>
                        <span className="block text-[10px] uppercase tracking-wider text-[#8B8275]">
                          Linked Conversation
                        </span>
                        <span className="font-mono text-[#3D3830] break-all">
                          {trace.orderMeta?.linkedConversationId || '—'}
                        </span>
                      </div>
                      <div>
                        <span className="block text-[10px] uppercase tracking-wider text-[#8B8275]">
                          Created / Completed
                        </span>
                        <span className="font-mono text-[#5C5449]">
                          {formatDateTime(trace.orderMeta?.createdAt)} →{' '}
                          {formatDateTime(trace.orderMeta?.completedAt)}
                        </span>
                      </div>
                      <div>
                        <span className="block text-[10px] uppercase tracking-wider text-[#8B8275]">
                          Refunded At
                        </span>
                        <span className="font-mono text-[#7A3E36]">
                          {trace.orderMeta?.refundedAt
                            ? formatDateTime(trace.orderMeta.refundedAt)
                            : 'Not refunded'}
                        </span>
                      </div>
                      <div>
                        <span className="block text-[10px] uppercase tracking-wider text-[#8B8275]">
                          Current Stage Key
                        </span>
                        <span className="font-mono text-[#3D3830]">
                          {trace.orderMeta?.stageKey || '—'}
                        </span>
                      </div>
                    </div>
                  </section>

                  {/* Financial Reconciliation Table */}
                  <section className="rounded-2xl border border-[#3D3830]/12 bg-[#FDFBF7] p-4 sm:p-5 space-y-3">
                    <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#3D3830]/10 pb-2.5">
                      <div>
                        <h4 className="text-xs font-semibold text-[#3D3830]">
                          Wallet Ledger Reconciliation (credit_transactions)
                        </h4>
                        <p className="text-[11px] text-[#8B8275]">
                          Priority: Exact FK → Exact Order Ref → Batch Ref → Legacy Catalog Ref Inferred (ambiguous duplicates flagged).
                        </p>
                      </div>
                      {trace.reconciliation && (
                        <span
                          className={`inline-flex items-center rounded-md border px-2 py-0.5 text-[10px] font-semibold ${
                            confidenceBadgeStyle(trace.reconciliation.chargeMatchConfidence).cls
                          }`}
                        >
                          Charge: {confidenceBadgeStyle(trace.reconciliation.chargeMatchConfidence).label}
                        </span>
                      )}
                    </div>

                    {trace.reconciliation?.batchId && (
                      <div className="rounded-xl border border-[#B8965A]/30 bg-[#FBF6EB] px-3.5 py-2.5 text-[11px] text-[#5E4A24] flex flex-wrap gap-x-4 gap-y-1 font-mono tabular-nums">
                        <span>Batch: {trace.reconciliation.batchId}</span>
                        <span>Siblings: {trace.reconciliation.batchSiblingCount ?? 1}</span>
                        <span>
                          Batch Total: {(trace.reconciliation.batchTotalCredits ?? 0).toLocaleString()} cr
                        </span>
                        <span>
                          Batch Refunded: {(trace.reconciliation.batchRefundedCredits ?? 0).toLocaleString()} cr
                        </span>
                      </div>
                    )}

                    {!trace.reconciliation || trace.reconciliation.transactions.length === 0 ? (
                      <div className="rounded-xl border border-dashed border-[#3D3830]/15 px-4 py-5 text-center text-xs text-[#8B8275]">
                        {trace.reconciliation?.notes?.[0] ||
                          'No matching credit_transactions records linked to this order.'}
                      </div>
                    ) : (
                      <div className="overflow-x-auto">
                        <table className="w-full text-left border-collapse text-[11.5px]">
                          <thead>
                            <tr className="border-b border-[#3D3830]/10 text-[10px] uppercase tracking-wider text-[#8B8275]">
                              <th className="py-2 pr-3 font-medium">Role</th>
                              <th className="py-2 px-2 font-medium">Match Confidence</th>
                              <th className="py-2 px-2 font-medium">Type</th>
                              <th className="py-2 px-2 font-medium">Amount</th>
                              <th className="py-2 px-2 font-medium">Reference ID</th>
                              <th className="py-2 px-2 font-medium">Tx ID</th>
                              <th className="py-2 pl-2 font-medium">Created</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-[#3D3830]/8">
                            {trace.reconciliation.transactions.map((tx) => {
                              const badge = confidenceBadgeStyle(tx.matchConfidence);
                              return (
                                <tr key={`${tx.role}-${tx.id}`}>
                                  <td className="py-2 pr-3 font-semibold capitalize text-[#3D3830]">
                                    {tx.role.replace(/_/g, ' ')}
                                  </td>
                                  <td className="py-2 px-2">
                                    <span
                                      className={`inline-flex items-center rounded border px-1.5 py-0.5 text-[10px] font-medium ${badge.cls}`}
                                      title={tx.matchReason}
                                    >
                                      {badge.label}
                                    </span>
                                  </td>
                                  <td className="py-2 px-2 font-mono text-[10.5px] text-[#5C5449]">
                                    {tx.txType}
                                  </td>
                                  <td className="py-2 px-2 font-mono tabular-nums font-semibold text-[#3D3830]">
                                    {tx.amount > 0 ? `+${tx.amount.toLocaleString()}` : tx.amount.toLocaleString()} cr
                                  </td>
                                  <td className="py-2 px-2 font-mono text-[10.5px] text-[#5C5449] break-all max-w-[160px]">
                                    {tx.referenceId || '—'}
                                  </td>
                                  <td className="py-2 px-2 font-mono text-[10.5px] text-[#8B8275] break-all max-w-[160px]">
                                    {tx.id}
                                  </td>
                                  <td className="py-2 pl-2 font-mono text-[10.5px] text-[#8B8275] whitespace-nowrap">
                                    {formatDateTime(tx.createdAt)}
                                  </td>
                                </tr>
                              );
                            })}
                          </tbody>
                        </table>
                      </div>
                    )}

                    {trace.reconciliation && trace.reconciliation.notes.length > 0 && (
                      <ul className="space-y-1 text-[11px] text-[#5C5449] pt-1">
                        {trace.reconciliation.notes.map((n, i) => (
                          <li key={i}>• {n}</li>
                        ))}
                      </ul>
                    )}
                  </section>
                </div>
              )}

              {/* ──────────────── SECTION B: ANALYTICAL CONTEXT & PROMPTS ──────────────── */}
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

                  {/* Checkpoint Inventory */}
                  <section className="rounded-2xl border border-[#3D3830]/12 bg-[#FDFBF7] p-4 sm:p-5 space-y-2.5">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <h4 className="text-xs font-semibold text-[#3D3830]">
                        Checkpoint Inventory
                      </h4>
                      <span className="font-mono text-[10.5px] text-[#5C5449]">
                        type: {trace.checkpointInventory?.checkpointType || 'none'}
                      </span>
                    </div>
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 text-[11px]">
                      <div className="rounded-xl border border-[#3D3830]/10 bg-[#FAF7F2] p-2.5">
                        <span className="block text-[10px] uppercase tracking-wider text-[#8B8275]">
                          Step Outputs
                        </span>
                        <span className="font-mono tabular-nums text-[#3D3830] font-semibold">
                          {trace.checkpointInventory?.stepOutputsCount ?? 0} pass(es)
                        </span>
                      </div>
                      <div className="rounded-xl border border-[#3D3830]/10 bg-[#FAF7F2] p-2.5">
                        <span className="block text-[10px] uppercase tracking-wider text-[#8B8275]">
                          Payload Size
                        </span>
                        <span className="font-mono tabular-nums text-[#3D3830] font-semibold">
                          {formatBytes(trace.checkpointInventory?.stepOutputsByteSize)}
                        </span>
                      </div>
                      <div className="rounded-xl border border-[#3D3830]/10 bg-[#FAF7F2] p-2.5">
                        <span className="block text-[10px] uppercase tracking-wider text-[#8B8275]">
                          Primary Valid
                        </span>
                        <span className="font-mono text-[#3D3830] font-semibold">
                          {trace.checkpointInventory?.primaryStepsValid === null ||
                          trace.checkpointInventory?.primaryStepsValid === undefined
                            ? '—'
                            : trace.checkpointInventory.primaryStepsValid
                              ? 'Yes'
                              : 'No'}
                        </span>
                      </div>
                      <div className="rounded-xl border border-[#3D3830]/10 bg-[#FAF7F2] p-2.5">
                        <span className="block text-[10px] uppercase tracking-wider text-[#8B8275]">
                          AutoCorrect Draft
                        </span>
                        <span className="font-mono text-[#3D3830] font-semibold">
                          {trace.checkpointInventory?.hasAutoCorrectedDraft
                            ? `Saved (${trace.checkpointInventory.autoCorrectPasses}×)`
                            : 'None'}
                        </span>
                      </div>
                    </div>
                  </section>

                  {/* CI/TI Provenance & Hashes */}
                  <section className="rounded-2xl border border-[#3D3830]/12 bg-[#FDFBF7] p-4 sm:p-5 space-y-3">
                    <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#3D3830]/10 pb-2.5">
                      <div className="flex items-center gap-2">
                        <Layers className="h-4 w-4 text-[#9A7C44]" />
                        <h4 className="text-xs font-semibold text-[#3D3830]">
                          CI / TI Provenance, JEV Routing &amp; Snapshot Hashes
                        </h4>
                      </div>
                      <span className="font-mono text-[10.5px] text-[#5C5449]">
                        pipeline: {trace.evidencePayload.sourcePipeline}
                      </span>
                    </div>

                    <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3 text-[11.5px]">
                      <div>
                        <span className="block text-[10px] uppercase tracking-wider text-[#8B8275]">
                          JEV Routing
                        </span>
                        <span className="font-mono text-[#3D3830]">
                          Skipped (pinned ci_config_json)
                        </span>
                      </div>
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
                    </div>
                  </section>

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
                          maxHeightClass="max-h-72"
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

                  {/* Master Modifiers & Prompt Assembly */}
                  <section className="rounded-2xl border border-[#3D3830]/12 bg-[#FDFBF7] p-4 sm:p-5 space-y-3">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <h4 className="text-xs font-semibold text-[#3D3830]">
                          Master Modifiers &amp; Prompt Components ({trace.promptAssembly.components.length})
                        </h4>
                        <p className="text-[11px] text-[#8B8275]">
                          {trace.promptAssembly.totalChars.toLocaleString()} chars · ~
                          {trace.promptAssembly.totalApproxTokens.toLocaleString()} est. tokens
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => setShowAssembledPrompts((v) => !v)}
                        className="inline-flex items-center gap-1 rounded-full border border-[#3D3830]/15 bg-[#FAF7F2] px-3 py-1 text-[11px] font-medium text-[#3D3830] hover:bg-[#EAE3D7] cursor-pointer"
                      >
                        {showAssembledPrompts ? 'Hide full assembled' : 'View full assembled'}
                      </button>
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

                    <div className="space-y-2">
                      {trace.promptAssembly.components.map((comp: ReportOrderTracePromptComponent) => {
                        const key = `${comp.order}-${comp.key}`;
                        const isOpen = Boolean(expandedPrompts[key]);
                        const badge = sourceBadgeStyle(comp.source);
                        return (
                          <div
                            key={key}
                            className="rounded-xl border border-[#3D3830]/12 bg-[#FAF7F2] overflow-hidden"
                          >
                            <button
                              type="button"
                              onClick={() =>
                                setExpandedPrompts((prev) => ({ ...prev, [key]: !prev[key] }))
                              }
                              className="w-full px-3.5 py-2.5 text-left hover:bg-[#F1ECE3]/60 cursor-pointer flex flex-wrap items-center justify-between gap-2"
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
                              </div>
                              <div className="flex items-center gap-2">
                                <span
                                  className={`rounded-md border px-2 py-0.5 font-mono text-[10px] font-medium ${badge.cls}`}
                                >
                                  {badge.label}
                                </span>
                                <span className="font-mono tabular-nums text-[10.5px] text-[#5C5449]">
                                  {comp.charCount.toLocaleString()}c · ~
                                  {comp.approxTokens.toLocaleString()}t
                                </span>
                              </div>
                            </button>
                            {isOpen && (
                              <div className="border-t border-[#3D3830]/10 p-3 bg-[#FDFBF7]">
                                <CodeBlock
                                  title={`${comp.role} · ${comp.key}`}
                                  content={comp.body}
                                  copyKey={`comp-${key}`}
                                  copiedKey={copiedKey}
                                  onCopy={handleCopy}
                                />
                              </div>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  </section>

                  {/* Overflow Log */}
                  <section className="rounded-2xl border border-[#3D3830]/12 bg-[#FDFBF7] p-4 sm:p-5 space-y-3">
                    <h4 className="text-xs font-semibold text-[#3D3830]">
                      Context Budget, Truncation &amp; Overflow Log ({trace.evidencePayload.overflowLog.length})
                    </h4>
                    {trace.evidencePayload.overflowLog.length === 0 ? (
                      <p className="text-[11.5px] text-[#8B8275]">
                        No overflow or truncation decisions logged.
                      </p>
                    ) : (
                      <div className="space-y-2">
                        {trace.evidencePayload.overflowLog.map((ov, i) => (
                          <div
                            key={`${ov.stagePrefix}-${i}`}
                            className={`rounded-xl border p-3 text-[11px] space-y-1 ${
                              ov.overflowed
                                ? 'border-[#B8965A]/45 bg-[#F5EFE3]/60'
                                : 'border-[#2D6A4F]/25 bg-[#2D6A4F]/5'
                            }`}
                          >
                            <div className="font-mono font-semibold text-[#3D3830]">
                              {ov.stagePrefix} · {ov.strategy} ·{' '}
                              {ov.overflowed ? `Overflowed → ${ov.totalChunks} chunk(s)` : 'Single pass'}
                            </div>
                            <div className="font-mono tabular-nums text-[#5C5449]">
                              {ov.combinedChars.toLocaleString()} / {ov.budgetChars.toLocaleString()} chars
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </section>

                  {/* Full Copyable Evidence Slices */}
                  <section className="rounded-2xl border border-[#3D3830]/12 bg-[#FDFBF7] p-4 sm:p-5 space-y-3">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <h4 className="text-xs font-semibold text-[#3D3830]">
                        CI / TI Evidence Payload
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
                            className={`rounded-full px-2.5 py-1 text-[10.5px] font-medium cursor-pointer ${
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
                      meta={`${evidenceSliceContent.length.toLocaleString()} chars`}
                      content={evidenceSliceContent}
                      copyKey={`evidence-${evidenceSlice}`}
                      copiedKey={copiedKey}
                      onCopy={handleCopy}
                      maxHeightClass="max-h-[380px]"
                    />
                  </section>
                </div>
              )}

              {/* ──────────────── SECTION C: MODEL EXECUTION ──────────────── */}
              {activeTab === 'execution' && (
                <div className="space-y-4">
                  <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2.5">
                    <div className="rounded-2xl border border-[#3D3830]/10 bg-[#FDFBF7] p-3">
                      <span className="block text-[10px] font-semibold uppercase tracking-wider text-[#8B8275]">
                        Input Tokens
                      </span>
                      <span className="mt-1 block font-mono tabular-nums text-sm font-semibold text-[#3D3830]">
                        {trace.metrics.promptTokens.toLocaleString()}
                      </span>
                    </div>
                    <div className="rounded-2xl border border-[#3D3830]/10 bg-[#FDFBF7] p-3">
                      <span className="block text-[10px] font-semibold uppercase tracking-wider text-[#8B8275]">
                        Output Tokens
                      </span>
                      <span className="mt-1 block font-mono tabular-nums text-sm font-semibold text-[#3D3830]">
                        {trace.metrics.completionTokens.toLocaleString()}
                      </span>
                    </div>
                    <div className="rounded-2xl border border-[#3D3830]/10 bg-[#FDFBF7] p-3">
                      <span className="block text-[10px] font-semibold uppercase tracking-wider text-[#8B8275]">
                        Cached Tokens
                      </span>
                      <span className="mt-1 block font-mono tabular-nums text-sm font-semibold text-[#3D3830]">
                        {trace.metrics.cachedTokens?.toLocaleString() ?? '—'}
                      </span>
                    </div>
                    <div className="rounded-2xl border border-[#3D3830]/10 bg-[#FDFBF7] p-3">
                      <span className="block text-[10px] font-semibold uppercase tracking-wider text-[#8B8275]">
                        Reasoning Tokens
                      </span>
                      <span className="mt-1 block font-mono tabular-nums text-sm font-semibold text-[#3D3830]">
                        {trace.metrics.reasoningTokens?.toLocaleString() ?? '—'}
                      </span>
                    </div>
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
                        Cost (USD)
                      </span>
                      <span className="mt-1 block font-mono tabular-nums text-sm font-semibold text-[#3D3830]">
                        {effectiveCostState === 'not_recorded'
                          ? 'Not recorded'
                          : formatUsd(effectiveCostUsd)}
                      </span>
                    </div>
                  </div>

                  {trace.stages.length === 0 ? (
                    <div className="rounded-2xl border border-dashed border-[#3D3830]/15 bg-[#FDFBF7] p-6 text-center text-xs text-[#8B8275]">
                      No LLM stage records captured yet for this order.
                    </div>
                  ) : (
                    <div className="space-y-3">
                      {trace.stages.map((stage, idx) => {
                        const key = `exec-${stage.stage}-${stage.attempt}-${idx}`;
                        const isOpen = Boolean(expandedStages[key]);
                        const hasErr = Boolean(stage.error) || stage.status === 'failed';
                        return (
                          <div
                            key={key}
                            className={`rounded-2xl border overflow-hidden ${
                              hasErr
                                ? 'border-[#7A3E36]/30 bg-[#7A3E36]/5'
                                : 'border-[#3D3830]/12 bg-[#FDFBF7]'
                            }`}
                          >
                            <button
                              type="button"
                              onClick={() =>
                                setExpandedStages((prev) => ({ ...prev, [key]: !prev[key] }))
                              }
                              className="w-full px-4 py-3 text-left hover:bg-[#FAF7F2] cursor-pointer space-y-1.5"
                            >
                              <div className="flex flex-wrap items-center justify-between gap-2">
                                <div className="flex items-center gap-2 min-w-0">
                                  {isOpen ? (
                                    <ChevronDown className="h-3.5 w-3.5 text-[#5C5449]" />
                                  ) : (
                                    <ChevronRight className="h-3.5 w-3.5 text-[#5C5449]" />
                                  )}
                                  <span className="font-semibold text-xs text-[#3D3830]">
                                    {humanizeStageName(stage)}
                                  </span>
                                  <span className="font-mono text-[10px] text-[#8B8275]">
                                    {stagePurposeLabel(stage.purpose)} · attempt #{stage.attempt}
                                  </span>
                                  {stage.status === 'running' && (
                                    <span className="rounded border border-[#B8965A]/40 bg-[#F5EFE3] px-1.5 py-0.5 text-[10px] text-[#5E4A24]">
                                      Running
                                    </span>
                                  )}
                                  {stage.timedOut && (
                                    <span className="rounded border border-[#7A3E36]/35 bg-[#7A3E36]/12 px-1.5 py-0.5 text-[10px] font-semibold text-[#7A3E36]">
                                      Timed out
                                    </span>
                                  )}
                                </div>
                                <div className="font-mono tabular-nums text-[10.5px] text-[#3D3830]">
                                  {formatDuration(stage.durationMs)} ·{' '}
                                  {formatUsd(stage.costUsd)}
                                </div>
                              </div>
                              <div className="flex flex-wrap gap-x-3 gap-y-0.5 font-mono text-[10px] text-[#8B8275]">
                                <span>provider: {stage.provider || stage.requestParams.provider || 'openrouter'}</span>
                                <span>model: {stage.requestParams.model || 'n/a'}</span>
                                <span>reasoning: {stage.requestParams.reasoningEffort || 'none'}</span>
                                <span>in/out: {stage.promptTokens.toLocaleString()}/{stage.completionTokens.toLocaleString()}</span>
                                <span>cached: {stage.cachedTokens?.toLocaleString() ?? '—'}</span>
                                <span>reasonTok: {stage.reasoningTokens?.toLocaleString() ?? '—'}</span>
                                <span>finish: {stage.finishReason || '—'}</span>
                                <span>retries: {stage.retryCount ?? 0}</span>
                                <span>reqId: {stage.upstreamRequestId || '—'}</span>
                                {stage.normalizedErrorCode && (
                                  <span className="text-[#7A3E36] font-semibold">
                                    errCode: {stage.normalizedErrorCode}
                                  </span>
                                )}
                              </div>
                            </button>
                            {isOpen && (
                              <div className="border-t border-[#3D3830]/10 p-4 space-y-3 bg-[#FAF7F2]">
                                {stage.error && (
                                  <div className="rounded-xl border border-[#7A3E36]/30 bg-[#7A3E36]/8 px-3 py-2 text-[11px] text-[#7A3E36]">
                                    <strong>Stage error:</strong> {stage.error}
                                  </div>
                                )}
                                <CodeBlock
                                  title="Request Parameters & Telemetry"
                                  meta={`${stage.startedAt} → ${stage.completedAt}`}
                                  content={JSON.stringify(
                                    {
                                      stage: stage.stage,
                                      purpose: stage.purpose,
                                      status: stage.status ?? 'completed',
                                      attempt: stage.attempt,
                                      provider: stage.provider || stage.requestParams.provider || 'openrouter',
                                      requestParams: stage.requestParams,
                                      durationMs: stage.durationMs,
                                      promptTokens: stage.promptTokens,
                                      completionTokens: stage.completionTokens,
                                      cachedTokens: stage.cachedTokens ?? null,
                                      reasoningTokens: stage.reasoningTokens ?? null,
                                      totalTokens: stage.totalTokens,
                                      costUsd: stage.costUsd,
                                      finishReason: stage.finishReason ?? null,
                                      continuationCount: stage.continuationCount ?? null,
                                      retryCount: stage.retryCount ?? 0,
                                      timedOut: Boolean(stage.timedOut),
                                      upstreamRequestId: stage.upstreamRequestId ?? null,
                                      normalizedErrorCode: stage.normalizedErrorCode ?? null,
                                      reasoningFallbackApplied: Boolean(stage.reasoningFallbackApplied),
                                      reasoningFallbackReason: stage.reasoningFallbackReason ?? null,
                                    },
                                    null,
                                    2
                                  )}
                                  copyKey={`${key}-params`}
                                  copiedKey={copiedKey}
                                  onCopy={handleCopy}
                                  maxHeightClass="max-h-56"
                                />
                                <CodeBlock
                                  title="Raw System Prompt"
                                  content={stage.systemPrompt}
                                  copyKey={`${key}-sys`}
                                  copiedKey={copiedKey}
                                  onCopy={handleCopy}
                                />
                                <CodeBlock
                                  title="Raw User Prompt"
                                  content={stage.userPrompt}
                                  copyKey={`${key}-usr`}
                                  copiedKey={copiedKey}
                                  onCopy={handleCopy}
                                />
                                <CodeBlock
                                  title="Complete Raw Response"
                                  content={stage.rawResponse}
                                  copyKey={`${key}-resp`}
                                  copiedKey={copiedKey}
                                  onCopy={handleCopy}
                                  maxHeightClass="max-h-96"
                                />
                              </div>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              )}

              {/* ──────────────── SECTION D: VERIFICATION & AUTOCORRECT ──────────────── */}
              {activeTab === 'verification' && (
                <div className="space-y-4">
                  <div className="rounded-2xl border border-[#3D3830]/12 bg-[#FDFBF7] px-4 py-3 flex flex-wrap items-center justify-between gap-2">
                    <span className="text-xs font-semibold text-[#3D3830]">
                      Verification Pipeline State
                    </span>
                    <span
                      className={`inline-flex items-center gap-1.5 rounded-md border px-2.5 py-0.5 text-[11px] font-semibold ${
                        effectiveVerificationState === 'executed' || isDeterministicOnlyState
                          ? 'border-[#2D6A4F]/30 bg-[#2D6A4F]/10 text-[#2D6A4F]'
                          : effectiveVerificationState === 'failed'
                            ? 'border-[#7A3E36]/30 bg-[#7A3E36]/10 text-[#7A3E36]'
                            : 'border-[#B8965A]/40 bg-[#F5EFE3] text-[#5E4A24]'
                      } ${isDeterministicOnlyState ? '' : 'uppercase tracking-wide'}`}
                    >
                      {verificationStateLabel}
                    </span>
                  </div>
                  {(isDeterministicOnlyState || trace.verificationMode === 'deterministic_only') && (
                    <div className="rounded-2xl border border-[#B8965A]/30 bg-[#F7F1E5]/70 px-4 py-2.5 text-[11.5px] text-[#5C5449]">
                      Independent LLM verification, adjudication, and AutoCorrect were bypassed for this order (Essential Integrity deterministic mode). Deterministic checks ran with at most one bounded synthesis retry.
                      {Array.isArray(trace.deterministicWarnings) &&
                        trace.deterministicWarnings.length > 0 && (
                          <span className="ml-1 font-medium text-[#5E4A24]">
                            {trace.deterministicWarnings.length} non-blocking warning
                            {trace.deterministicWarnings.length === 1 ? '' : 's'} recorded.
                          </span>
                        )}
                    </div>
                  )}

                  {/* Deterministic Checks */}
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

                  {/* Independent Verifier Calls */}
                  <section className="rounded-2xl border border-[#3D3830]/12 bg-[#FDFBF7] p-4 sm:p-5 space-y-3">
                    <h4 className="text-xs font-semibold text-[#3D3830]">
                      Independent Verifier Calls ({stageStats.initialVerifyStages.length} initial ·{' '}
                      {stageStats.postCorrectionVerifyStages.length} post-correction)
                    </h4>
                    {stageStats.initialVerifyStages.length === 0 ? (
                      <p className="text-[11.5px] text-[#8B8275]">
                        {isDeterministicOnlyState || trace.verificationMode === 'deterministic_only'
                          ? 'Bypassed — Essential Integrity deterministic mode did not run independent LLM verifier stages.'
                          : 'No initial verifier LLM stages recorded.'}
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

                  {/* AutoCorrect Comparison */}
                  {(stageStats.autoCorrectStages.length > 0 || trace.autoCorrected) && (
                    <section className="rounded-2xl border border-[#B8965A]/35 bg-[#FDFBF7] p-4 sm:p-5 space-y-3">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <h4 className="text-xs font-semibold text-[#3D3830]">
                          AutoCorrect Passes ({trace.autoCorrectPasses}) &amp; Draft Comparison
                        </h4>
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
                      <div
                        className={`grid gap-3 ${
                          compareMode === 'side_by_side' ? 'grid-cols-1 lg:grid-cols-2' : 'grid-cols-1'
                        }`}
                      >
                        {compareMode !== 'corrected_only' && (
                          <pre className="max-h-72 overflow-y-auto whitespace-pre-wrap rounded-xl border border-[#3D3830]/12 bg-[#FAF7F2] p-3 text-[11px] leading-relaxed font-sans">
                            {stageStats.originalDraft || '(Original draft not captured)'}
                          </pre>
                        )}
                        {compareMode !== 'original_only' && (
                          <pre className="max-h-72 overflow-y-auto whitespace-pre-wrap rounded-xl border border-[#2D6A4F]/25 bg-[#FAF7F2] p-3 text-[11px] leading-relaxed font-sans">
                            {trace.finalMarkdown || '(No corrected output recorded)'}
                          </pre>
                        )}
                      </div>
                    </section>
                  )}

                  {/* Post-Correction Verification */}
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
                        />
                      ))}
                    </section>
                  )}

                  {/* Defects */}
                  {(trace.defectsFound.length > 0 || trace.remainingDefects.length > 0) && (
                    <section className="rounded-2xl border border-[#3D3830]/12 bg-[#FDFBF7] p-4 sm:p-5 space-y-3">
                      {trace.defectsFound.length > 0 && (
                        <div className="space-y-1.5">
                          <h4 className="text-xs font-semibold text-[#3D3830]">
                            Defects Found ({trace.defectsFound.length})
                          </h4>
                          {trace.defectsFound.map((d, i) => (
                            <DefectRow key={`df-${i}`} defect={d} />
                          ))}
                        </div>
                      )}
                      {trace.remainingDefects.length > 0 && (
                        <div className="space-y-1.5 border-t border-[#3D3830]/10 pt-3">
                          <h4 className="text-xs font-semibold text-[#7A3E36]">
                            Unresolved Defects ({trace.remainingDefects.length})
                          </h4>
                          {trace.remainingDefects.map((d, i) => (
                            <DefectRow key={`rem-${i}`} defect={d} unresolved />
                          ))}
                        </div>
                      )}
                    </section>
                  )}
                </div>
              )}

              {/* ──────────────── SECTION E: CHRONOLOGICAL TIMELINE ──────────────── */}
              {activeTab === 'timeline' && (
                <div className="space-y-4">
                  <div className="rounded-2xl border border-[#3D3830]/12 bg-[#FDFBF7] px-4 py-3 flex flex-wrap items-center justify-between gap-2 text-[11.5px]">
                    <div>
                      <span className="text-[#8B8275]">Last persisted progress: </span>
                      <span className="font-mono font-semibold text-[#3D3830]">
                        {formatDateTime(trace.lastPersistedProgressAt)}
                      </span>
                    </div>
                    {trace.stale ? (
                      <span className="inline-flex items-center gap-1 rounded-md border border-[#7A3E36]/30 bg-[#7A3E36]/10 px-2 py-0.5 text-[10.5px] font-semibold text-[#7A3E36]">
                        <AlertTriangle className="h-3 w-3" />
                        Lease / Progress Stale
                      </span>
                    ) : (
                      <span className="font-mono text-[10.5px] text-[#5C5449]">
                        Attempt #{trace.attemptNumber ?? 1} · Total {formatDuration(trace.metrics.totalDurationMs)}
                      </span>
                    )}
                  </div>

                  {trace.stages.length === 0 ? (
                    <div className="rounded-2xl border border-dashed border-[#3D3830]/15 bg-[#FDFBF7] p-6 text-center text-xs text-[#8B8275]">
                      No stage timeline entries recorded yet.
                    </div>
                  ) : (
                    <div className="space-y-2.5">
                      {trace.stages.map((stage, idx) => {
                        const pct = Math.max(
                          3,
                          Math.min(100, (Math.max(0, stage.durationMs || 0) / stageStats.maxStageMs) * 100)
                        );
                        const hasErr = Boolean(stage.error) || stage.status === 'failed';
                        return (
                          <div
                            key={`tl-${stage.stage}-${idx}`}
                            className="rounded-2xl border border-[#3D3830]/12 bg-[#FDFBF7] p-3.5 space-y-2"
                          >
                            <div className="flex flex-wrap items-center justify-between gap-2">
                              <div className="flex flex-wrap items-center gap-2">
                                <span className="font-semibold text-xs text-[#3D3830]">
                                  {humanizeStageName(stage)}
                                </span>
                                <span className="font-mono text-[10px] text-[#8B8275]">
                                  attempt #{stage.attempt} · {stagePurposeLabel(stage.purpose)}
                                </span>
                              </div>
                              <span className="font-mono tabular-nums text-[10.5px] text-[#3D3830]">
                                {formatDuration(stage.durationMs)}
                              </span>
                            </div>
                            <div className="h-2 w-full rounded-full bg-[#EAE3D7] overflow-hidden">
                              <div
                                className={`h-full rounded-full ${stageBarColor(stage.purpose, hasErr)}`}
                                style={{ width: `${pct}%` }}
                              />
                            </div>
                            <div className="font-mono text-[10px] text-[#8B8275]">
                              {formatDateTime(stage.startedAt)} → {formatDateTime(stage.completedAt)}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              )}

              {/* ──────────────── SECTION F: INTEGRITY & OUTPUT ──────────────── */}
              {activeTab === 'integrity' && (
                <div className="space-y-4">
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                    <div className="rounded-2xl border border-[#3D3830]/10 bg-[#FDFBF7] p-3">
                      <span className="block text-[10px] uppercase tracking-wider text-[#8B8275]">
                        Publication
                      </span>
                      <span className="mt-1 block text-sm font-semibold capitalize text-[#3D3830]">
                        {trace.integritySummary?.publicationState || trace.finalStatus}
                      </span>
                    </div>
                    <div className="rounded-2xl border border-[#3D3830]/10 bg-[#FDFBF7] p-3">
                      <span className="block text-[10px] uppercase tracking-wider text-[#8B8275]">
                        PDF Status
                      </span>
                      <span className="mt-1 block text-sm font-semibold capitalize text-[#3D3830]">
                        {trace.integritySummary?.pdfStatus || orderSummary?.pdf_status || 'pending'}
                      </span>
                    </div>
                    <div className="rounded-2xl border border-[#3D3830]/10 bg-[#FDFBF7] p-3">
                      <span className="block text-[10px] uppercase tracking-wider text-[#8B8275]">
                        Notification / Thread
                      </span>
                      <span className="mt-1 block text-xs font-semibold capitalize text-[#3D3830]">
                        {(trace.integritySummary?.notificationState || 'unknown').replace(/_/g, ' ')}
                      </span>
                    </div>
                    <div className="rounded-2xl border border-[#3D3830]/10 bg-[#FDFBF7] p-3">
                      <span className="block text-[10px] uppercase tracking-wider text-[#8B8275]">
                        Output Length
                      </span>
                      <span className="mt-1 block font-mono tabular-nums text-xs font-semibold text-[#3D3830]">
                        {(trace.finalMarkdown || '').length.toLocaleString()} chars (
                        {(trace.integritySummary?.outputWordCount ?? 0).toLocaleString()} words)
                      </span>
                    </div>
                  </div>

                  {trace.integritySummary?.outputSha256 && (
                    <div className="rounded-xl border border-[#3D3830]/10 bg-[#FDFBF7] px-4 py-2.5 font-mono text-[11px] text-[#5C5449] break-all">
                      SHA-256: {trace.integritySummary.outputSha256}
                    </div>
                  )}

                  {/* Final Published Markdown Consultation */}
                  <section className="rounded-2xl border border-[#3D3830]/12 bg-[#FDFBF7] p-4 sm:p-5 space-y-2.5">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <h4 className="text-xs font-semibold text-[#3D3830]">
                        Final Published Consultation (Markdown)
                      </h4>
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
                    <pre className="max-h-[420px] overflow-y-auto whitespace-pre-wrap break-words rounded-xl border border-[#3D3830]/10 bg-[#FAF7F2] p-4 text-xs leading-relaxed text-[#3D3830] font-sans">
                      {trace.finalMarkdown ||
                        '(No final consultation output recorded — order may be in progress, held, legacy fallback, or failed prior to publication.)'}
                    </pre>
                  </section>

                  <div className="rounded-2xl border border-[#3D3830]/10 bg-[#FDFBF7] px-4 py-3 text-[11px] text-[#8B8275] flex flex-wrap items-center justify-between gap-2">
                    <span>
                      Captured {formatDateTime(trace.capturedAt)} · Retention until{' '}
                      {formatDateTime(traceMeta?.retention_expires_at || trace.retentionExpiresAt)}
                    </span>
                    <span className="font-mono">
                      exportMode: {trace.privacyMetadata.exportMode}
                    </span>
                  </div>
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
