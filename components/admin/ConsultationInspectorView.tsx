import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  Check,
  ChevronDown,
  ChevronRight,
  Copy,
  Download,
  FileCode2,
  FileText,
  Filter,
  Lock,
  RefreshCw,
  ShieldAlert,
  ShieldCheck,
} from 'lucide-react';
import {
  formatInspectorTraceAsMarkdown,
  prepareInspectorTraceForExport,
  type ConsultationInspectorTrace,
  type InspectorExportMode,
} from '../../lib/consultationInspectorTypes';
import { AdaptiveCiInspectorPanel } from './AdaptiveCiInspectorPanel';

export interface ConsultationInspectorViewProps {
  trace: ConsultationInspectorTrace | null;
  loading?: boolean;
  error?: string | null;
  variant?: 'studio' | 'drawer';
  headerMeta?: {
    title?: string;
    subtitle?: string;
  };
  onRetry?: () => void;
}

type InspectorTabId =
  | 'overview'
  | 'understanding'
  | 'planning'
  | 'evidence'
  | 'adjudication'
  | 'prompt_config'
  | 'perf_export';

const INSPECTOR_TABS: ReadonlyArray<{ id: InspectorTabId; label: string }> = [
  { id: 'overview', label: 'Overview' },
  { id: 'understanding', label: 'Understanding' },
  { id: 'planning', label: 'Plan & Tools' },
  { id: 'evidence', label: 'Evidence' },
  { id: 'adjudication', label: 'Adjudication' },
  { id: 'prompt_config', label: 'Prompt & Config' },
  { id: 'perf_export', label: 'Perf & Export' },
];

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

function completenessBadgeStyle(status: ConsultationInspectorTrace['traceCompleteness']): string {
  switch (status) {
    case 'complete':
      return 'border-[#2D6A4F]/30 bg-[#2D6A4F]/10 text-[#2D6A4F]';
    case 'partial':
      return 'border-[#B8965A]/45 bg-[#B8965A]/15 text-[#5C5449]';
    default:
      return 'border-[#7A3E36]/30 bg-[#7A3E36]/10 text-[#7A3E36]';
  }
}

function expressLabelText(
  label: ConsultationInspectorTrace['expressionAndConfig']['expressPromptMeta']['label']
): string {
  switch (label) {
    case 'complete_exact_prompt':
      return 'Complete exact prompt';
    case 'truncated_stored_prompt':
      return 'Truncated stored prompt';
    case 'preview_only':
      return 'Assembled preview only';
    default:
      return 'Unavailable';
  }
}

function expressLabelStyle(
  label: ConsultationInspectorTrace['expressionAndConfig']['expressPromptMeta']['label']
): string {
  switch (label) {
    case 'complete_exact_prompt':
      return 'border-[#2D6A4F]/30 bg-[#2D6A4F]/10 text-[#2D6A4F]';
    case 'truncated_stored_prompt':
    case 'preview_only':
      return 'border-[#B8965A]/45 bg-[#B8965A]/15 text-[#5C5449]';
    default:
      return 'border-[#7A3E36]/30 bg-[#7A3E36]/10 text-[#7A3E36]';
  }
}

function formatSnapshotBridgeLabel(bridgeStatus: string | null | undefined): string {
  switch (bridgeStatus) {
    case 'full_canonical':
      return 'Full Canonical (full_canonical)';
    case 'partial_bridged':
      return 'Partial Bridged (partial_bridged)';
    case 'persisted_slice_hit':
      return 'Persisted Snapshot Slices (persisted_slice_hit)';
    case 'snapshot_pending':
      return 'Preparing Snapshot (snapshot_pending)';
    case 'not_run':
      return 'Not used on this path (not_run)';
    case 'unavailable':
      return 'Unavailable (not captured)';
    default:
      return bridgeStatus || 'unknown';
  }
}

const ConsultationInspectorView: React.FC<ConsultationInspectorViewProps> = ({
  trace,
  loading = false,
  error = null,
  variant = 'drawer',
  headerMeta,
  onRetry,
}) => {
  const [activeTab, setActiveTab] = useState<InspectorTabId>('overview');
  const [exportMode, setExportMode] = useState<InspectorExportMode>('privacy_safe');
  const [copiedKind, setCopiedKind] = useState<'json' | 'md' | 'prompt' | 'brief' | null>(null);
  const [showRawBrief, setShowRawBrief] = useState(false);
  const [showRawPrompt, setShowRawPrompt] = useState(false);
  const [expandedSections, setExpandedSections] = useState<Record<string, boolean>>({});
  const [expandedFindings, setExpandedFindings] = useState(false);

  const exportPreviewBundle = useMemo(() => {
    if (!trace) return null;
    return prepareInspectorTraceForExport(trace, exportMode);
  }, [exportMode, trace]);

  const handleCopyText = async (
    kind: 'json' | 'md' | 'prompt' | 'brief',
    text: string
  ) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedKind(kind);
      window.setTimeout(() => {
        setCopiedKind((prev) => (prev === kind ? null : prev));
      }, 1800);
    } catch {
      // Ignore clipboard permissions error
    }
  };

  if (loading) {
    return (
      <div className="space-y-3 p-4">
        <div className="h-16 animate-pulse rounded-2xl bg-[#EAE3D7]/80" />
        <div className="h-10 animate-pulse rounded-xl bg-[#EAE3D7]/70" />
        <div className="h-44 animate-pulse rounded-2xl bg-[#EAE3D7]/60" />
      </div>
    );
  }

  if (error) {
    return (
      <div className="rounded-2xl border border-[#7A3E36]/25 bg-[#7A3E36]/8 p-4 space-y-3 text-xs text-[#7A3E36]">
        <div className="flex items-start gap-2">
          <AlertTriangle className="h-4 w-4 shrink-0 mt-0.5" />
          <div className="space-y-1">
            <p className="font-semibold text-[#3D3830]">Unable to load diagnostic trace</p>
            <p>{error}</p>
          </div>
        </div>
        {onRetry && (
          <button
            type="button"
            onClick={onRetry}
            className="inline-flex items-center gap-1.5 rounded-full border border-[#3D3830]/18 bg-[#FDFBF7] px-3 py-1.5 text-xs font-medium text-[#3D3830] hover:bg-[#F1ECE3] cursor-pointer"
          >
            <RefreshCw className="h-3.5 w-3.5" />
            <span>Retry lookup</span>
          </button>
        )}
      </div>
    );
  }

  if (!trace) {
    return (
      <div className="rounded-2xl border border-dashed border-[#3D3830]/18 bg-[#FAF7F2] p-6 text-center text-xs text-[#8B8275]">
        Select a consultation turn to inspect question understanding, planning, tools, verdicts, prompt assembly, performance telemetry, and diagnostic exports.
      </div>
    );
  }

  const ov = trace.overview;
  const qu = trace.questionUnderstanding;
  const ip = trace.investigationPlanning;
  const ev = trace.evidenceAndTools;
  const la = trace.lensesAndAdjudication;
  const ex = trace.expressionAndConfig;
  const pf = trace.performance;

  const isStudio = variant === 'studio';
  const fileSlug = `${ov.pillar}_${ov.actorSlug || 'consultation'}_${exportMode}`
    .replace(/[^a-z0-9_-]+/gi, '_')
    .toLowerCase();

  return (
    <div className={`space-y-3.5 text-xs text-[#3D3830] ${isStudio ? '' : 'p-4 sm:p-5'}`}>
      {/* Top Diagnostic Header & Provenance Banner */}
      <div className="rounded-2xl border border-[#3D3830]/12 bg-[#FDFBF7] p-3.5 space-y-2.5">
        <div className="flex flex-wrap items-start justify-between gap-2">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="inline-flex items-center gap-1 rounded-md border border-[#B8965A]/40 bg-[#1F2229] px-2 py-0.5 text-[10px] font-medium text-[#F4EFE6]">
                <ShieldCheck className="h-3 w-3 text-[#B8965A]" />
                <span>Admin Inspector</span>
              </span>
              <span
                className={`inline-flex items-center rounded-md border px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide ${completenessBadgeStyle(
                  trace.traceCompleteness
                )}`}
              >
                {trace.traceCompleteness}
              </span>
              <span className="rounded-md border border-[#3D3830]/12 bg-[#FAF7F2] px-2 py-0.5 font-mono text-[10px] text-[#5C5449]">
                {ov.pillar} · {ov.tradition}
              </span>
              {ov.depth && (
                <span className="rounded-md border border-[#3D3830]/12 bg-[#FAF7F2] px-2 py-0.5 font-mono text-[10px] font-medium text-[#3D3830]">
                  {ov.depth}
                </span>
              )}
            </div>

            <h3 className="mt-1.5 font-cc-display text-lg font-medium text-[#3D3830] leading-snug">
              {headerMeta?.title || `${ov.actorDisplayName} (${ov.actorSlug})`}
            </h3>
            <p className="text-[11px] text-[#8B8275] font-mono tabular-nums">
              {headerMeta?.subtitle ||
                `${ov.executionMode} · ${ov.totalLatencyMs}ms · ${ov.tokensIn}in / ${ov.tokensOut}out · storage: ${
                  trace.storageSource || 'unknown'
                }`}
            </p>
          </div>

          <button
            type="button"
            onClick={() => setActiveTab('perf_export')}
            className="inline-flex items-center gap-1.5 rounded-full bg-[#4A453D] px-3 py-1.5 text-[11px] font-medium text-[#FAF7F2] hover:bg-[#38342E] transition-colors cursor-pointer shrink-0"
          >
            <Download className="h-3 w-3" />
            <span>Export Bundle</span>
          </button>
        </div>

        {(trace.unavailableReasons.length > 0 || trace.truncatedFields.length > 0) && (
          <div className="space-y-1.5 rounded-xl border border-[#B8965A]/40 bg-[#B8965A]/10 p-2.5 text-[11px] text-[#5C5449]">
            {trace.unavailableReasons.map((reason, idx) => (
              <p key={`unavail-${idx}`} className="flex items-start gap-1.5 leading-snug">
                <AlertTriangle
                  className={`h-3.5 w-3.5 shrink-0 mt-0.5 ${
                    trace.traceCompleteness === 'unavailable'
                      ? 'text-[#7A3E36]'
                      : 'text-[#8B7355]'
                  }`}
                />
                <span>
                  <strong className="text-[#3D3830]">
                    {trace.traceCompleteness === 'unavailable' ? 'Unavailable:' : 'Trace Note:'}
                  </strong>{' '}
                  {reason}
                </span>
              </p>
            ))}
            {trace.truncatedFields.map((tf, idx) => (
              <p key={`trunc-${idx}`} className="flex items-start gap-1.5 leading-snug">
                <Filter className="h-3.5 w-3.5 text-[#8B7355] shrink-0 mt-0.5" />
                <span>
                  <strong className="text-[#3D3830]">Truncated ({tf.field}):</strong>{' '}
                  <span className="font-mono tabular-nums">
                    {tf.storedChars.toLocaleString()}/{tf.originalChars.toLocaleString()} chars
                  </span>{' '}
                  — {tf.reason}
                </span>
              </p>
            ))}
          </div>
        )}
      </div>

      {/* Horizontal Scrollable Tab Bar */}
      <div
        role="tablist"
        aria-label="Consultation Inspector sections"
        className="flex items-center gap-1 overflow-x-auto rounded-2xl border border-[#3D3830]/12 bg-[#F1ECE3] p-1"
      >
        {INSPECTOR_TABS.map((tab) => {
          const selected = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={selected}
              onClick={() => setActiveTab(tab.id)}
              className={`rounded-xl px-2.5 py-1.5 text-[11px] font-medium whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                selected
                  ? 'bg-[#FDFBF7] text-[#3D3830] shadow-xs'
                  : 'text-[#5C5449] hover:text-[#3D3830]'
              }`}
            >
              {tab.label}
            </button>
          );
        })}
      </div>

      {/* TAB 1: OVERVIEW */}
      {activeTab === 'overview' && (
        <div className="space-y-3">
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
            <div className="rounded-2xl border border-[#3D3830]/10 bg-[#FDFBF7] p-3">
              <span className="block text-[10px] uppercase tracking-wider text-[#8B8275]">
                Runtime Path
              </span>
              <span className="mt-1 block font-mono text-xs font-semibold text-[#3D3830] break-all">
                {ov.executionMode}
              </span>
              <span className="mt-0.5 block text-[10px] text-[#5C5449]">
                {ov.orchestrationApplicable
                  ? 'O01–O12 Orchestrated'
                  : trace.traceCompleteness === 'unavailable' ||
                    ov.executionMode === 'uncaptured_historical_turn'
                  ? 'Uncaptured Turn (No Runtime Trace)'
                  : 'Lightweight / Non-O12 Path'}
              </span>
            </div>

            <div className="rounded-2xl border border-[#3D3830]/10 bg-[#FDFBF7] p-3">
              <span className="block text-[10px] uppercase tracking-wider text-[#8B8275]">
                Tools &amp; Coverage
              </span>
              <span className="mt-1 block font-mono tabular-nums text-xs font-semibold text-[#3D3830]">
                {ov.toolsInvokedCount} tools ·{' '}
                {ov.coverageRatio !== null ? `${Math.round(ov.coverageRatio * 100)}%` : 'n/a'}
              </span>
              <span className="mt-0.5 block text-[10px] text-[#5C5449]">
                Passes: {ov.investigationPasses ?? 'n/a'}
              </span>
            </div>

            <div className="rounded-2xl border border-[#3D3830]/10 bg-[#FDFBF7] p-3">
              <span className="block text-[10px] uppercase tracking-wider text-[#8B8275]">
                Adjudication
              </span>
              <span className="mt-1 block text-xs font-semibold text-[#3D3830]">
                {ov.adjudicationStatusLabel}
              </span>
              <span className="mt-0.5 block font-mono text-[10px] text-[#5C5449]">
                action: {ov.actionTaken}
              </span>
            </div>

            <div className="rounded-2xl border border-[#3D3830]/10 bg-[#FDFBF7] p-3">
              <span className="block text-[10px] uppercase tracking-wider text-[#8B8275]">
                Model &amp; Calls
              </span>
              <span className="mt-1 block font-mono text-[11px] font-semibold text-[#3D3830] break-all">
                {ov.modelUsed || 'n/a'}
              </span>
              <span className="mt-0.5 block font-mono tabular-nums text-[10px] text-[#5C5449]">
                {ov.modelCalls} call(s)
              </span>
            </div>

            <div className="rounded-2xl border border-[#3D3830]/10 bg-[#FDFBF7] p-3">
              <span className="block text-[10px] uppercase tracking-wider text-[#8B8275]">
                Tokens &amp; Est. Cost
              </span>
              <span className="mt-1 block font-mono tabular-nums text-xs font-semibold text-[#3D3830]">
                {ov.tokensIn.toLocaleString()} / {ov.tokensOut.toLocaleString()}
              </span>
              <span className="mt-0.5 block font-mono tabular-nums text-[10px] text-[#5C5449]">
                {ov.estimatedCostUsd !== null ? `~$${ov.estimatedCostUsd.toFixed(4)} est.` : 'Cost unavailable'}
              </span>
            </div>

            <div className="rounded-2xl border border-[#3D3830]/10 bg-[#FDFBF7] p-3">
              <span className="block text-[10px] uppercase tracking-wider text-[#8B8275]">
                Latency &amp; Credits
              </span>
              <span className="mt-1 block font-mono tabular-nums text-xs font-semibold text-[#3D3830]">
                {ov.totalLatencyMs}ms
              </span>
              <span className="mt-0.5 block font-mono tabular-nums text-[10px] text-[#5C5449]">
                {ov.creditsCharged !== null ? `${ov.creditsCharged} credits` : 'Sandbox / 0 cr'}
              </span>
            </div>
          </div>

          <div className="rounded-2xl border border-[#3D3830]/10 bg-[#FDFBF7] p-3.5 space-y-2">
            <p className="text-[10px] font-semibold uppercase tracking-wider text-[#8B8275]">
              Consultation Identity, Archetypes &amp; Snapshot Provenance
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-4 gap-y-1.5 text-[11px]">
              <div>
                <span className="text-[#8B8275]">Methodology: </span>
                <span className="font-mono text-[#3D3830]">{ov.activeMethodology || 'n/a'}</span>
              </div>
              <div>
                <span className="text-[#8B8275]">Archetypes: </span>
                <span className="font-mono text-[#3D3830]">
                  {ov.archetypeIds.length > 0 ? ov.archetypeIds.join(', ') : 'none'}
                </span>
              </div>
              <div>
                <span className="text-[#8B8275]">Temporal Horizon: </span>
                <span className="font-mono tabular-nums text-[#3D3830]">
                  {ov.temporalHorizon
                    ? `${ov.temporalHorizon.startDateIso} → ${ov.temporalHorizon.endDateIso}`
                    : ov.temporalScope || 'n/a'}
                </span>
              </div>
              <div>
                <span className="text-[#8B8275]">Snapshot Bridge: </span>
                <span
                  className={`font-mono ${
                    ov.snapshotStatus.bridgeStatus === 'snapshot_pending'
                      ? 'text-[#8B7355] font-semibold'
                      : 'text-[#3D3830]'
                  }`}
                >
                  {formatSnapshotBridgeLabel(ov.snapshotStatus.bridgeStatus)} · legacy=
                  {String(ov.snapshotStatus.legacyFallbackUsed)} · sliceFallback=
                  {ov.snapshotStatus.snapshotSliceFallbackCount}
                </span>
              </div>
              <div>
                <span className="text-[#8B8275]">Birth Time / Ceiling: </span>
                <span className="font-mono text-[#3D3830]">
                  {ov.snapshotStatus.birthTimePrecision || 'n/a'} · {ov.snapshotStatus.trustCeiling || 'n/a'}
                </span>
              </div>
              <div>
                <span className="text-[#8B8275]">Cost Basis: </span>
                <span className="text-[#5C5449]">{ov.costEstimationNote}</span>
              </div>
            </div>
            {ov.depthRationale && (
              <p className="text-[11px] text-[#5C5449] border-t border-[#3D3830]/8 pt-2">
                <strong className="text-[#3D3830]">Depth Rationale:</strong> {ov.depthRationale}
              </p>
            )}
          </div>

          {trace.directCiDiagnostics && (
            <div className="rounded-2xl border border-[#2D6A4F]/25 bg-[#FAF7F2] p-3.5 space-y-2">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="text-[10px] font-semibold uppercase tracking-wider text-[#2D6A4F]">
                  Direct CI Consultation Diagnostics
                </p>
                <span className="font-mono text-[10px] text-[#5C5449]">
                  path={trace.directCiDiagnostics.executionPath}
                </span>
              </div>
              <div className="grid gap-1.5 text-[11px] sm:grid-cols-2">
                <div>
                  <span className="text-[#8B8275]">Master Prompt: </span>
                  <span className="font-mono text-[#3D3830]">
                    {trace.directCiDiagnostics.masterPrompt.slug || 'unset'} (
                    {trace.directCiDiagnostics.masterPrompt.source})
                  </span>
                </div>
                <div>
                  <span className="text-[#8B8275]">Prompt Version / Size / Hash: </span>
                  <span className="font-mono tabular-nums text-[#3D3830]">
                    v{trace.directCiDiagnostics.masterPrompt.version ?? 'n/a'} ·{' '}
                    {trace.directCiDiagnostics.masterPrompt.charCount} chars ·{' '}
                    {trace.directCiDiagnostics.masterPrompt.contentHash
                      ? `${trace.directCiDiagnostics.masterPrompt.contentHash.slice(0, 12)}…`
                      : 'n/a'}
                  </span>
                </div>
                <div>
                  <span className="text-[#8B8275]">CI Representation: </span>
                  <span className="font-mono text-[#3D3830]">
                    {trace.directCiDiagnostics.ciBundle.representation || 'n/a'}
                    {trace.directCiDiagnostics.ciBundle.domain
                      ? ` (${trace.directCiDiagnostics.ciBundle.domain})`
                      : ''}{' '}
                    · {trace.directCiDiagnostics.ciBundle.loadStatus}
                  </span>
                </div>
                <div>
                  <span className="text-[#8B8275]">CI Sizes: </span>
                  <span className="font-mono tabular-nums text-[#3D3830]">
                    natal={trace.directCiDiagnostics.ciBundle.natalChars} chars · temporal=
                    {trace.directCiDiagnostics.ciBundle.temporalChars} chars
                  </span>
                </div>
                <div>
                  <span className="text-[#8B8275]">Snapshot Hash / Bundle: </span>
                  <span className="font-mono text-[#3D3830]">
                    {trace.directCiDiagnostics.snapshot.natalCacheIdentityHash || 'n/a'} ·{' '}
                    {trace.directCiDiagnostics.snapshot.engineBundleVersion || 'n/a'} (
                    {trace.directCiDiagnostics.snapshot.freshnessStatus})
                  </span>
                </div>
                <div>
                  <span className="text-[#8B8275]">Temporal Coverage: </span>
                  <span className="font-mono text-[#3D3830]">
                    {trace.directCiDiagnostics.temporalCoverage.source} (
                    {trace.directCiDiagnostics.temporalCoverage.targetDateIso}) · widgets=
                    {trace.directCiDiagnostics.temporalCoverage.timingWidgetsCount}
                  </span>
                </div>
                <div className="sm:col-span-2">
                  <span className="text-[#8B8275]">Fallback Guard: </span>
                  <span
                    className={`font-mono ${
                      trace.directCiDiagnostics.fallback.used
                        ? 'text-[#A94438] font-semibold'
                        : 'text-[#2D6A4F]'
                    }`}
                  >
                    used={String(trace.directCiDiagnostics.fallback.used)} · strictNoLegacy=
                    {String(trace.directCiDiagnostics.fallback.strictNoLegacyFallback)} · legacySubstituted=
                    {String(trace.directCiDiagnostics.fallback.legacySlicesSubstituted)}
                  </span>
                  {trace.directCiDiagnostics.fallback.reason && (
                    <span className="block text-[#7A3E36] mt-0.5">
                      {trace.directCiDiagnostics.fallback.reason}
                    </span>
                  )}
                </div>
                {trace.directCiDiagnostics.additionalRetrieval.items.length > 0 && (
                  <div className="sm:col-span-2">
                    <span className="text-[#8B8275]">Additional Retrieval: </span>
                    <span className="text-[#5C5449]">
                      {trace.directCiDiagnostics.additionalRetrieval.items.join(' · ')}
                    </span>
                  </div>
                )}
              </div>
            </div>
          )}

          {trace.adaptiveCiDiagnostics && (
            <AdaptiveCiInspectorPanel trace={trace} diagnostics={trace.adaptiveCiDiagnostics} />
          )}

          {ev.deterministicArtifacts && (
            <div className="rounded-2xl border border-[#B8965A]/35 bg-[#FAF7F2] p-3.5 space-y-1.5">
              <p className="text-[10px] font-semibold uppercase tracking-wider text-[#8B7355]">
                Deterministic Runtime Artifacts ({ev.deterministicArtifacts.kind})
              </p>
              {ev.deterministicArtifacts.note && (
                <p className="text-[11px] text-[#5C5449]">{ev.deterministicArtifacts.note}</p>
              )}
              {ev.deterministicArtifacts.tarotSpread?.cards?.length ? (
                <p className="font-mono text-[11px] text-[#3D3830]">
                  Cards:{' '}
                  {ev.deterministicArtifacts.tarotSpread.cards
                    .map((c) => `${c.position}: ${c.name}${c.reversed ? ' (Reversed)' : ''}`)
                    .join(' · ')}
                </p>
              ) : null}
              {ev.deterministicArtifacts.numerologySummary && (
                <p className="text-[11px] text-[#3D3830] font-mono">
                  Pythagorean numerology summary injected ({ev.deterministicArtifacts.numerologySummary.length} chars) — inspect full block in Evidence tab.
                </p>
              )}
            </div>
          )}
        </div>
      )}

      {/* TAB 2: QUESTION UNDERSTANDING */}
      {activeTab === 'understanding' && (
        <div className="space-y-3">
          <div className="rounded-2xl border border-[#3D3830]/10 bg-[#FDFBF7] p-3.5 space-y-2">
            <p className="text-[10px] font-semibold uppercase tracking-wider text-[#8B8275]">
              Original Question &amp; Context Resolution
            </p>
            <p className="rounded-xl bg-[#FAF7F2] border border-[#3D3830]/10 p-2.5 text-xs text-[#3D3830] whitespace-pre-wrap break-words">
              {qu.originalQuestion || '(unavailable)'}
            </p>
            {qu.resolvedContextNote && (
              <p className="text-[11px] text-[#5C5449]">
                <strong className="text-[#3D3830]">Follow-up / Mode Context:</strong> {qu.resolvedContextNote}
              </p>
            )}
          </div>

          <div className="rounded-2xl border border-[#3D3830]/10 bg-[#FDFBF7] p-3.5 space-y-2">
            <p className="text-[10px] font-semibold uppercase tracking-wider text-[#8B8275]">
              Classification &amp; Targeted Chart Anchors (O01–O02)
            </p>
            <div className="grid grid-cols-2 gap-x-4 gap-y-1.5 text-[11px]">
              <div>
                <span className="text-[#8B8275]">Intent: </span>
                <span className="font-mono text-[#3D3830]">{qu.classifiedIntent || 'n/a'}</span>
              </div>
              <div>
                <span className="text-[#8B8275]">Domain: </span>
                <span className="font-mono text-[#3D3830]">{qu.classifiedDomain || 'n/a'}</span>
              </div>
              <div>
                <span className="text-[#8B8275]">Fluency: </span>
                <span className="font-mono text-[#3D3830]">{qu.detectedFluency || 'n/a'}</span>
              </div>
              <div>
                <span className="text-[#8B8275]">Decomposition Source: </span>
                <span className="font-mono text-[#3D3830]">{qu.decompositionSource || 'n/a'}</span>
              </div>
              <div>
                <span className="text-[#8B8275]">Depth: </span>
                <span className="font-mono text-[#3D3830]">{qu.depth || 'n/a'}</span>
              </div>
              <div>
                <span className="text-[#8B8275]">Temporal Scope: </span>
                <span className="font-mono text-[#3D3830]">{qu.temporalScope || 'n/a'}</span>
              </div>
            </div>

            {qu.clarificationDecision && (
              <div className="rounded-xl border border-[#3D3830]/10 bg-[#FAF7F2] px-3 py-2 text-[11px]">
                <span className="font-semibold text-[#3D3830]">Clarification / Trap Gate: </span>
                <span className="font-mono text-[#5C5449]">
                  {qu.clarificationDecision.action}
                  {qu.clarificationDecision.kind ? ` (${qu.clarificationDecision.kind})` : ''}
                  {qu.clarificationDecision.trapId ? ` · trap=${qu.clarificationDecision.trapId}` : ''}
                </span>
                {qu.clarificationDecision.reason && (
                  <p className="mt-0.5 text-[#5C5449]">{qu.clarificationDecision.reason}</p>
                )}
              </div>
            )}

            {(qu.targetedHouses.length > 0 ||
              qu.targetedPlanetsOrSubjects.length > 0 ||
              qu.targetedDivisions.length > 0) && (
              <div className="flex flex-wrap gap-2 pt-1 font-mono text-[10.5px] text-[#5C5449]">
                {qu.targetedHouses.length > 0 && (
                  <span className="rounded-md bg-[#F1ECE3] px-2 py-0.5">
                    Houses: {qu.targetedHouses.join(', ')}
                  </span>
                )}
                {qu.targetedPlanetsOrSubjects.length > 0 && (
                  <span className="rounded-md bg-[#F1ECE3] px-2 py-0.5">
                    Subjects: {qu.targetedPlanetsOrSubjects.join(', ')}
                  </span>
                )}
                {qu.targetedDivisions.length > 0 && (
                  <span className="rounded-md bg-[#F1ECE3] px-2 py-0.5">
                    Divisions: {qu.targetedDivisions.join(', ')}
                  </span>
                )}
              </div>
            )}

            {qu.analyticalObjectives.length > 0 && (
              <div className="pt-1 space-y-1">
                <span className="text-[10px] font-semibold uppercase tracking-wider text-[#8B8275]">
                  Analytical Objectives
                </span>
                <ul className="list-disc pl-4 space-y-0.5 text-[11px] text-[#5C5449]">
                  {qu.analyticalObjectives.map((obj, idx) => (
                    <li key={idx}>{obj}</li>
                  ))}
                </ul>
              </div>
            )}
          </div>

          <div className="rounded-2xl border border-[#3D3830]/10 bg-[#FDFBF7] p-3.5 space-y-2">
            <p className="text-[10px] font-semibold uppercase tracking-wider text-[#8B8275]">
              Decomposed Propositions ({qu.propositions.length})
            </p>
            {qu.propositions.length === 0 ? (
              <p className="text-[11px] text-[#8B8275]">
                No formal O01 propositions constructed on this path.
              </p>
            ) : (
              <div className="space-y-2">
                {qu.propositions.map((prop) => (
                  <div
                    key={prop.propositionId}
                    className="rounded-xl border border-[#3D3830]/10 bg-[#FAF7F2] p-2.5 space-y-1"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-semibold text-[11px] text-[#3D3830]">
                        {prop.title}
                      </span>
                      <span className="font-mono text-[10px] text-[#8B8275]">
                        {prop.propositionId} · {prop.domain}
                      </span>
                    </div>
                    <p className="text-[11px] text-[#5C5449]">{prop.statement}</p>
                    <p className="font-mono text-[10px] text-[#8B8275]">
                      H:[{prop.targetHouses.join(',') || '—'}] · Subj:[
                      {prop.targetSubjects.join(',') || '—'}] · Div:[
                      {prop.targetDivisions.join(',') || '—'}]
                    </p>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* TAB 3: INVESTIGATION PLANNING & TOOL PLAN */}
      {activeTab === 'planning' && (
        <div className="space-y-3">
          {!ov.orchestrationApplicable && (
            <div className="rounded-2xl border border-[#B8965A]/40 bg-[#B8965A]/10 p-3 text-[11px] text-[#5C5449]">
              Multi-pass O01–O12 investigation planning did not run for this turn (
              <span className="font-mono text-[#3D3830]">{ov.executionMode}</span>). Actual lightweight runtime execution is shown below and under Evidence.
            </div>
          )}

          <div className="rounded-2xl border border-[#3D3830]/10 bg-[#FDFBF7] p-3.5 space-y-2">
            <p className="text-[10px] font-semibold uppercase tracking-wider text-[#8B8275]">
              Methodological Profile &amp; Budget Constraints
            </p>
            <div className="grid grid-cols-2 gap-x-4 gap-y-1.5 text-[11px]">
              <div>
                <span className="text-[#8B8275]">Profiles: </span>
                <span className="font-mono text-[#3D3830]">
                  {ip.selectedMethodologicalProfiles.join(', ') || 'none'}
                </span>
              </div>
              <div>
                <span className="text-[#8B8275]">Focused Lens: </span>
                <span className="font-mono text-[#3D3830]">{ip.focusedLens || 'none'}</span>
              </div>
              {ip.budgetConstraints && (
                <>
                  <div>
                    <span className="text-[#8B8275]">Tools Ceiling: </span>
                    <span className="font-mono tabular-nums text-[#3D3830]">
                      {ip.budgetConstraints.toolsUsed ?? 0}/{ip.budgetConstraints.toolCeiling ?? 0}
                    </span>
                  </div>
                  <div>
                    <span className="text-[#8B8275]">AI Call Ceiling: </span>
                    <span className="font-mono tabular-nums text-[#3D3830]">
                      {ip.budgetConstraints.aiCallsUsed ?? 0}/{ip.budgetConstraints.aiCallCeiling ?? 0}
                    </span>
                  </div>
                </>
              )}
            </div>
            {ip.excludedRequirementsNotes.length > 0 && (
              <div className="border-t border-[#3D3830]/8 pt-2 text-[11px] text-[#5C5449] space-y-0.5">
                {ip.excludedRequirementsNotes.map((n, i) => (
                  <p key={i}>· {n}</p>
                ))}
              </div>
            )}
          </div>

          <div className="rounded-2xl border border-[#3D3830]/10 bg-[#FDFBF7] p-3.5 space-y-2">
            <p className="text-[10px] font-semibold uppercase tracking-wider text-[#8B8275]">
              Mandatory Requirement Coverage ({ip.mandatoryRequirements.length})
            </p>
            {ip.mandatoryRequirements.length === 0 ? (
              <p className="text-[11px] text-[#8B8275]">No formal O03 requirements constructed.</p>
            ) : (
              <div className="space-y-1.5 max-h-64 overflow-y-auto pr-1">
                {ip.mandatoryRequirements.map((req) => (
                  <div
                    key={req.id}
                    className="rounded-xl border border-[#3D3830]/10 bg-[#FAF7F2] px-2.5 py-2 space-y-0.5"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-medium text-[11px] text-[#3D3830]">{req.label}</span>
                      <span
                        className={`font-mono text-[10px] shrink-0 ${
                          req.status === 'satisfied'
                            ? 'text-[#2D6A4F]'
                            : req.status === 'partial'
                            ? 'text-[#8B7355]'
                            : 'text-[#7A3E36]'
                        }`}
                      >
                        {req.status}
                      </span>
                    </div>
                    <p className="font-mono text-[10px] text-[#8B8275]">
                      {req.category} · min={req.minDepth} · tools:[
                      {req.toolsAttempted.join(', ') || 'none'}]
                    </p>
                    {req.note && <p className="text-[10.5px] text-[#5C5449]">{req.note}</p>}
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="rounded-2xl border border-[#3D3830]/10 bg-[#FDFBF7] p-3.5 space-y-2">
            <p className="text-[10px] font-semibold uppercase tracking-wider text-[#8B8275]">
              Planned Analytical Tools ({ip.plannedTools.length})
            </p>
            {ip.plannedTools.length === 0 ? (
              <p className="text-[11px] text-[#8B8275]">None planned on this turn.</p>
            ) : (
              <div className="space-y-1.5">
                {ip.plannedTools.map((pt, idx) => (
                  <div
                    key={`${pt.toolId}-${idx}`}
                    className="rounded-xl border border-[#3D3830]/10 bg-[#FAF7F2] px-2.5 py-2 space-y-0.5"
                  >
                    <div className="flex items-center justify-between gap-2 font-mono text-[11px]">
                      <span className="font-semibold text-[#3D3830]">
                        {pt.toolId} ({pt.retrievalDepth})
                      </span>
                      {pt.requirementId && (
                        <span className="text-[10px] text-[#8B8275]">{pt.requirementId}</span>
                      )}
                    </div>
                    <p className="text-[11px] text-[#5C5449]">{pt.reason}</p>
                    {pt.argsSummary && Object.keys(pt.argsSummary).length > 0 && (
                      <pre className="font-mono text-[10px] text-[#8B8275] whitespace-pre-wrap break-all">
                        args: {JSON.stringify(pt.argsSummary)}
                      </pre>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>

          {ip.optionalProbes.length > 0 && (
            <div className="rounded-2xl border border-[#3D3830]/10 bg-[#FDFBF7] p-3.5 space-y-1.5">
              <p className="text-[10px] font-semibold uppercase tracking-wider text-[#8B8275]">
                Optional Frontier Probes ({ip.optionalProbes.length})
              </p>
              {ip.optionalProbes.map((op) => (
                <div key={op.id} className="text-[11px] text-[#5C5449]">
                  <span className="font-mono text-[#3D3830]">
                    {op.label} [{op.status}]
                  </span>{' '}
                  — {op.reason}
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* TAB 4: EVIDENCE, DETERMINISTIC ARTIFACTS & RESPONSE DIFF */}
      {activeTab === 'evidence' && (
        <div className="space-y-3">
          {ev.deterministicArtifacts && (
            <div className="rounded-2xl border border-[#B8965A]/35 bg-[#FDFBF7] p-3.5 space-y-2">
              <p className="text-[10px] font-semibold uppercase tracking-wider text-[#8B7355]">
                Deterministic Runtime Artifacts ({ev.deterministicArtifacts.kind})
              </p>
              {ev.deterministicArtifacts.note && (
                <p className="text-[11px] text-[#5C5449]">{ev.deterministicArtifacts.note}</p>
              )}
              {ev.deterministicArtifacts.chartSystemsInjected &&
                ev.deterministicArtifacts.chartSystemsInjected.length > 0 && (
                  <p className="font-mono text-[10.5px] text-[#3D3830]">
                    Systems Injected: {ev.deterministicArtifacts.chartSystemsInjected.join(', ')}
                    {ev.deterministicArtifacts.dailyTransitsInjected ? ' + daily_transits' : ''}
                  </p>
                )}
              {ev.deterministicArtifacts.tarotSpread?.cards?.length ? (
                <div className="rounded-xl border border-[#3D3830]/10 bg-[#FAF7F2] p-2.5 space-y-1">
                  <p className="font-mono text-[10px] uppercase text-[#8B8275]">
                    Spread: {ev.deterministicArtifacts.tarotSpread.spreadType || 'Tarot'}
                  </p>
                  <ul className="space-y-0.5 text-[11px] text-[#3D3830]">
                    {ev.deterministicArtifacts.tarotSpread.cards.map((c, idx) => (
                      <li key={idx}>
                        <strong className="font-medium">{c.position}:</strong> {c.name}
                        {c.reversed ? ' (Reversed)' : ' (Upright)'}
                      </li>
                    ))}
                  </ul>
                </div>
              ) : null}
              {ev.deterministicArtifacts.numerologySummary && (
                <pre className="max-h-48 overflow-y-auto whitespace-pre-wrap break-words rounded-xl bg-[#1F2229] p-2.5 font-mono text-[10px] text-[#F4EFE6]">
                  {ev.deterministicArtifacts.numerologySummary}
                </pre>
              )}
            </div>
          )}

          {/* Actual Tool Executions */}
          <div className="rounded-2xl border border-[#3D3830]/10 bg-[#FDFBF7] p-3.5 space-y-2">
            <div className="flex items-center justify-between gap-2">
              <p className="text-[10px] font-semibold uppercase tracking-wider text-[#8B8275]">
                Executed Tools ({ev.toolExecutions.length})
              </p>
              <span className="font-mono tabular-nums text-[10px] text-[#5C5449]">
                MAV stopped={String(ev.mavStopped)} {ev.mavStoppedReason ? `(${ev.mavStoppedReason})` : ''}
              </span>
            </div>
            {ev.toolExecutions.length === 0 ? (
              <p className="text-[11px] text-[#8B8275]">
                Zero AT01–AT08 analytical tools were executed on this turn.
              </p>
            ) : (
              <div className="space-y-1.5 max-h-64 overflow-y-auto pr-1">
                {ev.toolExecutions.map((te) => (
                  <div
                    key={`${te.stepIndex}-${te.toolId}`}
                    className="rounded-xl border border-[#3D3830]/10 bg-[#FAF7F2] p-2.5 space-y-1"
                  >
                    <div className="flex items-center justify-between gap-2 font-mono tabular-nums text-[11px]">
                      <span className="font-semibold text-[#3D3830]">
                        #{te.stepIndex} {te.toolId} ({te.retrievalDepth})
                      </span>
                      <span className={te.ok ? 'text-[#2D6A4F]' : 'text-[#7A3E36]'}>
                        {te.status} · +{te.findingsAdded} · {te.cacheTier} · {te.latencyMs}ms
                      </span>
                    </div>
                    <p className="text-[10.5px] text-[#5C5449]">{te.reason}</p>
                    {te.args && Object.keys(te.args).length > 0 && (
                      <pre className="font-mono text-[10px] text-[#8B8275] whitespace-pre-wrap break-all">
                        args: {JSON.stringify(te.args)}
                      </pre>
                    )}
                    {te.limitations.length > 0 && (
                      <p className="text-[10px] text-[#7A3E36]">
                        Limits: {te.limitations.join(' | ')}
                      </p>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Established Findings & Evidence Inventory */}
          <div className="rounded-2xl border border-[#3D3830]/10 bg-[#FDFBF7] p-3.5 space-y-2">
            <div className="flex items-center justify-between gap-2">
              <p className="text-[10px] font-semibold uppercase tracking-wider text-[#8B8275]">
                Established Findings ({ev.establishedFindings.length})
              </p>
              {ev.establishedFindings.length > 6 && (
                <button
                  type="button"
                  onClick={() => setExpandedFindings((v) => !v)}
                  className="text-[10.5px] font-medium text-[#8B7355] hover:underline cursor-pointer"
                >
                  {expandedFindings ? 'Show fewer' : `Show all ${ev.establishedFindings.length}`}
                </button>
              )}
            </div>
            {ev.establishedFindings.length === 0 ? (
              <p className="text-[11px] text-[#8B8275]">No structured ISR findings recorded.</p>
            ) : (
              <div className="space-y-1.5 max-h-72 overflow-y-auto pr-1">
                {(expandedFindings
                  ? ev.establishedFindings
                  : ev.establishedFindings.slice(0, 6)
                ).map((f) => (
                  <div
                    key={f.id}
                    className="rounded-xl border border-[#3D3830]/10 bg-[#FAF7F2] p-2.5 space-y-0.5"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-1 font-mono text-[10px] text-[#8B8275]">
                      <span>
                        {f.id} · {f.chartFrame} · {f.methodologyRef}
                      </span>
                      <span className="text-[#3D3830]">
                        {f.direction} ({f.qualificationStatus})
                        {f.isProvisional ? ' · PROVISIONAL' : ''}
                      </span>
                    </div>
                    <p className="text-[11px] font-medium text-[#3D3830]">{f.observation}</p>
                    <p className="text-[11px] text-[#5C5449]">{f.analyticalClaim}</p>
                    {f.limitations.length > 0 && (
                      <p className="text-[10px] text-[#7A3E36]">Limit: {f.limitations[0]}</p>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>

          {ev.excludedEvidence.length > 0 && (
            <div className="rounded-2xl border border-[#3D3830]/10 bg-[#FDFBF7] p-3.5 space-y-1.5">
              <p className="text-[10px] font-semibold uppercase tracking-wider text-[#8B8275]">
                Excluded or Incomplete Evidence ({ev.excludedEvidence.length})
              </p>
              {ev.excludedEvidence.map((exEv, idx) => (
                <p key={idx} className="text-[11px] text-[#7A3E36]">
                  <strong>{exEv.source}</strong> [{exEv.status}]: {exEv.reason}
                </p>
              ))}
            </div>
          )}

          {/* Side-by-Side Brief / Verdicts vs Final Response */}
          <div className="rounded-2xl border border-[#3D3830]/10 bg-[#FDFBF7] p-3.5 space-y-2">
            <p className="text-[10px] font-semibold uppercase tracking-wider text-[#8B8275]">
              Evidence Brief / Verdicts vs Final Response
            </p>
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-3">
              <div className="rounded-xl border border-[#3D3830]/10 bg-[#1F2229] p-3 text-[#F4EFE6] space-y-1.5">
                <div className="flex items-center justify-between text-[10px] font-mono text-[#B8965A]">
                  <span>VERIFIED EVIDENCE INPUT</span>
                  {ex.isrEvidenceBriefMeta && (
                    <span>
                      {ex.isrEvidenceBriefMeta.selectedFindingsCount}/
                      {ex.isrEvidenceBriefMeta.totalEstablishedFindings} findings
                      {ex.isrEvidenceBriefMeta.isTruncated ? ' · TRUNCATED' : ''}
                    </span>
                  )}
                </div>
                <pre className="max-h-60 overflow-y-auto whitespace-pre-wrap break-words font-mono text-[10px] leading-relaxed">
                  {ex.isrEvidenceBrief ||
                    (la.k10Verdicts.length > 0
                      ? la.k10Verdicts
                          .map((v) => `${v.title}: ${v.adjudicatedVerdict}`)
                          .join('\n')
                      : '(No separate ISR brief built for this runtime path)')}
                </pre>
              </div>

              <div className="rounded-xl border border-[#3D3830]/10 bg-[#FAF7F2] p-3 space-y-1.5">
                <span className="block text-[10px] font-mono uppercase text-[#8B8275]">
                  FINAL RESPONSE DELIVERED
                </span>
                <div className="max-h-60 overflow-y-auto text-[11px] leading-relaxed text-[#3D3830] whitespace-pre-wrap break-words">
                  {ex.finalResponse || '(Response not captured or dry-run prompt inspection)'}
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* TAB 5: BLIND LENSES, CONTRADICTIONS & K10 ADJUDICATION */}
      {activeTab === 'adjudication' && (
        <div className="space-y-3">
          {!ov.orchestrationApplicable && (
            <div className="rounded-2xl border border-[#B8965A]/40 bg-[#B8965A]/10 p-3 text-[11px] text-[#5C5449]">
              O07 Blind Lenses, O09 Counter-Analysis, and O10 K10 REFINE did not run on this lightweight path.
            </div>
          )}

          {/* Blind Investigation Lenses */}
          <div className="rounded-2xl border border-[#3D3830]/10 bg-[#FDFBF7] p-3.5 space-y-2">
            <p className="text-[10px] font-semibold uppercase tracking-wider text-[#8B8275]">
              Blind Investigation Lenses O07 ({la.blindLenses.length})
            </p>
            {la.blindLenses.length === 0 ? (
              <p className="text-[11px] text-[#8B8275]">No blind parallel lenses executed.</p>
            ) : (
              <div className="space-y-2">
                {la.blindLenses.map((bl) => (
                  <div
                    key={bl.lensId}
                    className="rounded-xl border border-[#3D3830]/10 bg-[#FAF7F2] p-2.5 space-y-1"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-semibold text-[11px] text-[#3D3830]">
                        {bl.lensTitle} ({bl.methodologyFocus})
                      </span>
                      <span className="font-mono tabular-nums text-[10px] text-[#8B8275]">
                        {bl.ok ? 'ok' : 'err'} · {bl.latencyMs}ms · {bl.tokensIn}/{bl.tokensOut}t
                      </span>
                    </div>
                    <p className="text-[11px] text-[#5C5449] whitespace-pre-wrap">
                      {bl.summary || bl.error || '(empty)'}
                    </p>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Contradiction Ledger & Counter-Analysis */}
          <div className="rounded-2xl border border-[#3D3830]/10 bg-[#FDFBF7] p-3.5 space-y-2">
            <p className="text-[10px] font-semibold uppercase tracking-wider text-[#8B8275]">
              Contradictions ({la.contradictionLedger.length}) &amp; O09 Counter-Analysis
            </p>
            {la.contradictionLedger.length > 0 ? (
              <div className="space-y-1.5">
                {la.contradictionLedger.map((c, idx) => (
                  <div
                    key={c.conflictId || idx}
                    className="rounded-xl border border-[#B8965A]/30 bg-[#FAF7F2] p-2 text-[11px]"
                  >
                    <span className="font-semibold text-[#3D3830]">
                      {c.conflictFamily}
                      {c.severity ? ` [${c.severity}]` : ''}:
                    </span>{' '}
                    <span className="text-[#5C5449]">{c.rationale}</span>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-[11px] text-[#8B8275]">No structured contradiction entries.</p>
            )}

            {la.counterAnalysis && (
              <div className="border-t border-[#3D3830]/8 pt-2 space-y-1.5 text-[11px]">
                <p className="font-mono text-[10.5px] text-[#3D3830]">
                  O09 Executed: {String(la.counterAnalysis.executed)} · Challenges:{' '}
                  {la.counterAnalysis.challengesCount} · Downgrades:{' '}
                  {la.counterAnalysis.materialDowngradesTriggered} · Follow-Up Ran:{' '}
                  {String(la.boundedFollowUpExecuted)}
                </p>
                {la.counterAnalysis.llmCritiqueSummary && (
                  <p className="text-[#5C5449] bg-[#FAF7F2] rounded-xl p-2 border border-[#3D3830]/10">
                    {la.counterAnalysis.llmCritiqueSummary}
                  </p>
                )}
                {la.counterAnalysis.challenges.map((ch) => (
                  <div
                    key={ch.challengeId}
                    className="rounded-xl border border-[#3D3830]/10 bg-[#FAF7F2] p-2 space-y-0.5"
                  >
                    <span className="font-mono text-[10px] text-[#8B7355]">
                      {ch.category} · {ch.severity} · {ch.challengeOutcome}
                    </span>
                    <p className="font-medium text-[#3D3830]">{ch.disconfirmingHypothesis}</p>
                    <p className="text-[#5C5449]">{ch.rationale}</p>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* K10 REFINE Verdicts */}
          <div className="rounded-2xl border border-[#3D3830]/10 bg-[#FDFBF7] p-3.5 space-y-2">
            <p className="text-[10px] font-semibold uppercase tracking-wider text-[#8B8275]">
              K10 REFINE Verdicts ({la.k10Verdicts.length})
            </p>
            {la.k10Verdicts.length === 0 ? (
              <p className="text-[11px] text-[#8B8275]">No K10 verdicts computed.</p>
            ) : (
              <div className="space-y-2">
                {la.k10Verdicts.map((v) => (
                  <div
                    key={v.propositionId}
                    className="rounded-xl border border-[#3D3830]/10 bg-[#FAF7F2] p-2.5 space-y-1"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="font-semibold text-[11px] text-[#3D3830]">{v.title}</span>
                      <span
                        className={`font-mono text-[10.5px] font-semibold ${
                          v.verdictChanged ? 'text-[#8B7355]' : 'text-[#2D6A4F]'
                        }`}
                      >
                        {v.verdictChanged
                          ? `${v.initialVerdict} → ${v.adjudicatedVerdict}`
                          : v.adjudicatedVerdict}
                      </span>
                    </div>
                    {v.constraints.length > 0 && (
                      <p className="text-[10.5px] text-[#5C5449]">
                        <strong>Constraints:</strong> {v.constraints.join(' ; ')}
                      </p>
                    )}
                    {v.limitations.length > 0 && (
                      <p className="text-[10.5px] text-[#7A3E36]">
                        <strong>Limitations:</strong> {v.limitations.join(' ; ')}
                      </p>
                    )}
                    {v.downgradeReasons && v.downgradeReasons.length > 0 && (
                      <p className="text-[10.5px] text-[#7A3E36]">
                        <strong>Downgrade Reasons:</strong> {v.downgradeReasons.join(' ; ')}
                      </p>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* TAB 6: EXPRESSION PROMPT, CONFIG PROVENANCE & MEMORY */}
      {activeTab === 'prompt_config' && (
        <div className="space-y-3">
          {/* Prompt Provenance & Explicit Label */}
          <div className="rounded-2xl border border-[#3D3830]/10 bg-[#FDFBF7] p-3.5 space-y-2">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="text-[10px] font-semibold uppercase tracking-wider text-[#8B8275]">
                EXPRESS System Prompt Provenance
              </p>
              <span
                className={`inline-flex items-center rounded-md border px-2 py-0.5 font-mono text-[10px] font-medium ${expressLabelStyle(
                  ex.expressPromptMeta.label
                )}`}
              >
                {expressLabelText(ex.expressPromptMeta.label)}
              </span>
            </div>

            <div className="flex flex-wrap items-center gap-3 font-mono tabular-nums text-[10.5px] text-[#5C5449]">
              <span>
                Stored: {ex.expressPromptMeta.storedChars.toLocaleString()} chars / Original:{' '}
                {ex.expressPromptMeta.originalChars.toLocaleString()} chars
              </span>
              {ex.expressPromptMeta.isTruncated && (
                <span className="text-[#7A3E36] font-semibold">TRUNCATED</span>
              )}
              <span>Leak Guard: {ex.leakIntercepted ? 'INTERCEPTED' : 'Clear'}</span>
            </div>

            <div className="flex flex-wrap items-center gap-2 pt-1">
              <button
                type="button"
                onClick={() => setShowRawPrompt((v) => !v)}
                className="inline-flex items-center gap-1 rounded-full border border-[#3D3830]/15 bg-[#FAF7F2] px-3 py-1 text-[11px] font-medium text-[#3D3830] hover:bg-[#F1ECE3] cursor-pointer"
              >
                {showRawPrompt ? <ChevronDown className="h-3 w-3" /> : <ChevronRight className="h-3 w-3" />}
                <span>{showRawPrompt ? 'Hide Prompt' : 'View EXPRESS Prompt'}</span>
              </button>
              {ex.expressSystemPrompt && (
                <button
                  type="button"
                  onClick={() => void handleCopyText('prompt', ex.expressSystemPrompt || '')}
                  className="inline-flex items-center gap-1 rounded-full border border-[#3D3830]/15 bg-[#FAF7F2] px-3 py-1 text-[11px] font-medium text-[#5C5449] hover:text-[#3D3830] cursor-pointer"
                >
                  {copiedKind === 'prompt' ? (
                    <>
                      <Check className="h-3 w-3 text-[#2D6A4F]" />
                      <span>Copied</span>
                    </>
                  ) : (
                    <>
                      <Copy className="h-3 w-3" />
                      <span>Copy Prompt</span>
                    </>
                  )}
                </button>
              )}

              {ex.isrEvidenceBrief && (
                <>
                  <button
                    type="button"
                    onClick={() => setShowRawBrief((v) => !v)}
                    className="inline-flex items-center gap-1 rounded-full border border-[#3D3830]/15 bg-[#FAF7F2] px-3 py-1 text-[11px] font-medium text-[#3D3830] hover:bg-[#F1ECE3] cursor-pointer"
                  >
                    {showRawBrief ? <ChevronDown className="h-3 w-3" /> : <ChevronRight className="h-3 w-3" />}
                    <span>{showRawBrief ? 'Hide Brief' : 'View ISR Brief'}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => void handleCopyText('brief', ex.isrEvidenceBrief || '')}
                    className="inline-flex items-center gap-1 rounded-full border border-[#3D3830]/15 bg-[#FAF7F2] px-3 py-1 text-[11px] font-medium text-[#5C5449] hover:text-[#3D3830] cursor-pointer"
                  >
                    {copiedKind === 'brief' ? (
                      <>
                        <Check className="h-3 w-3 text-[#2D6A4F]" />
                        <span>Copied Brief</span>
                      </>
                    ) : (
                      <>
                        <Copy className="h-3 w-3" />
                        <span>Copy Brief</span>
                      </>
                    )}
                  </button>
                </>
              )}
            </div>

            {showRawBrief && ex.isrEvidenceBrief && (
              <pre className="max-h-60 overflow-y-auto whitespace-pre-wrap break-words rounded-xl bg-[#1F2229] p-2.5 font-mono text-[10px] leading-relaxed text-[#F4EFE6]">
                {ex.isrEvidenceBrief}
              </pre>
            )}

            {showRawPrompt && (
              <pre className="max-h-72 overflow-y-auto whitespace-pre-wrap break-words rounded-xl bg-[#1F2229] p-2.5 font-mono text-[10px] leading-relaxed text-[#F4EFE6]">
                {ex.expressSystemPrompt ||
                  (ov.actionTaken === 'refuse_extraction'
                    ? '(Not assembled — preflight or Stage 1 guard intercepted before LLM prompt assembly)'
                    : '(Unavailable)')}
              </pre>
            )}
          </div>

          {/* Contracts, Effective Models & Config Provenance */}
          <div className="rounded-2xl border border-[#3D3830]/10 bg-[#FDFBF7] p-3.5 space-y-2">
            <p className="text-[10px] font-semibold uppercase tracking-wider text-[#8B8275]">
              Active Contracts, Effective Models &amp; Memory Continuity
            </p>
            <p className="text-[11px] text-[#5C5449]">
              {ex.configurationProvenance.sourcesPrecedenceNote}
            </p>
            <div className="grid grid-cols-2 gap-x-4 gap-y-1 text-[11px]">
              <div>
                <span className="text-[#8B8275]">Language / Output: </span>
                <span className="font-mono text-[#3D3830]">
                  {ex.activeContracts.languageSlug || 'n/a'} /{' '}
                  {ex.activeContracts.outputSlug || 'n/a'}
                </span>
              </div>
              <div>
                <span className="text-[#8B8275]">Length / Tone / Style: </span>
                <span className="font-mono text-[#3D3830]">
                  {ex.activeContracts.responseLength || 'n/a'} /{' '}
                  {ex.activeContracts.toneMode || 'n/a'} /{' '}
                  {ex.activeContracts.chatStyle || 'n/a'}
                </span>
              </div>
              <div>
                <span className="text-[#8B8275]">Model / Temp / Max: </span>
                <span className="font-mono tabular-nums text-[#3D3830]">
                  {ex.configurationProvenance.effectiveModels.activeModelUsed || 'n/a'} · T=
                  {ex.configurationProvenance.effectiveModels.temperature ?? 'n/a'} · max=
                  {ex.configurationProvenance.effectiveModels.maxOutputTokens ?? 'n/a'}
                </span>
              </div>
              <div>
                <span className="text-[#8B8275]">Memory Mode: </span>
                <span className="font-mono text-[#3D3830]">
                  full={String(ex.configurationProvenance.memoryAndContinuitySummary.useFullProfileMemory)} ·{' '}
                  hist={ex.configurationProvenance.memoryAndContinuitySummary.historyMessagesCount}
                </span>
              </div>
            </div>
            <p className="text-[10.5px] text-[#5C5449]">
              <strong className="text-[#3D3830]">Memory Sources:</strong>{' '}
              {ex.configurationProvenance.memoryAndContinuitySummary.memorySources.join(', ') || 'none'}{' '}
              — {ex.configurationProvenance.memoryAndContinuitySummary.contextIncludedNote}
            </p>
          </div>

          {/* Companion V2 Layer Manifest if present */}
          {ex.configurationProvenance.companionConfig && (
            <div className="rounded-2xl border border-[#3D3830]/10 bg-[#FDFBF7] p-3.5 space-y-1.5 text-[11px]">
              <p className="text-[10px] font-semibold uppercase tracking-wider text-[#8B8275]">
                Companion V2 Layers &amp; Triggered Rules
              </p>
              <p className="font-mono text-[#3D3830]">
                {ex.configurationProvenance.companionConfig.name} (v
                {ex.configurationProvenance.companionConfig.v2PublishedVersion ?? 1}) · capsule=
                {String(Boolean(ex.configurationProvenance.companionConfig.capsuleApplied))} (~
                {ex.configurationProvenance.companionConfig.capsuleTokens ?? 0}t)
              </p>
              {ex.configurationProvenance.companionConfig.nuancesTriggered?.length ? (
                <p className="text-[#5C5449]">
                  <strong>Nuances:</strong>{' '}
                  {ex.configurationProvenance.companionConfig.nuancesTriggered
                    .map((n) => `${n.title} (p${n.priority})`)
                    .join(', ')}
                </p>
              ) : null}
              {ex.configurationProvenance.companionConfig.dialoguesTriggered?.length ? (
                <p className="text-[#5C5449]">
                  <strong>Reference Dialogues:</strong>{' '}
                  {ex.configurationProvenance.companionConfig.dialoguesTriggered
                    .map((d) => d.scenario)
                    .join(', ')}
                </p>
              ) : null}
            </div>
          )}

          {/* Ordered Prompt Sections */}
          {ex.configurationProvenance.promptSections.length > 0 && (
            <div className="rounded-2xl border border-[#3D3830]/10 bg-[#FDFBF7] p-3.5 space-y-2">
              <p className="text-[10px] font-semibold uppercase tracking-wider text-[#8B8275]">
                Prompt Sections ({ex.configurationProvenance.promptSections.length})
              </p>
              <div className="space-y-1.5">
                {ex.configurationProvenance.promptSections.map((sec) => {
                  const open = Boolean(expandedSections[sec.key]);
                  return (
                    <div
                      key={sec.key}
                      className="rounded-xl border border-[#3D3830]/10 bg-[#FAF7F2] px-2.5 py-2"
                    >
                      <button
                        type="button"
                        onClick={() =>
                          setExpandedSections((prev) => ({ ...prev, [sec.key]: !prev[sec.key] }))
                        }
                        className="w-full flex items-center justify-between gap-2 text-left cursor-pointer"
                      >
                        <span className="font-medium text-[11px] text-[#3D3830] truncate">
                          {sec.label}
                        </span>
                        <span className="font-mono tabular-nums text-[10px] text-[#8B8275] shrink-0">
                          {sec.source} · {sec.charCount.toLocaleString()}c
                        </span>
                      </button>
                      {open && sec.preview && (
                        <pre className="mt-1.5 max-h-40 overflow-y-auto whitespace-pre-wrap break-words rounded-lg bg-[#1F2229] p-2 font-mono text-[10px] text-[#F4EFE6]">
                          {sec.preview}
                        </pre>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* Citations & Verification Warnings */}
          {(ex.groundedCitations.length > 0 || ex.verificationWarnings.length > 0) && (
            <div className="rounded-2xl border border-[#3D3830]/10 bg-[#FDFBF7] p-3.5 space-y-1.5 text-[11px]">
              <p className="text-[10px] font-semibold uppercase tracking-wider text-[#8B8275]">
                Grounded Citations ({ex.groundedCitations.length}) &amp; Verification Warnings
              </p>
              {ex.groundedCitations.map((c) => (
                <p key={c.uri} className="font-mono text-[10.5px] text-[#3D3830]">
                  {c.displayLabel} · <span className="text-[#8B8275]">{c.uri}</span>
                </p>
              ))}
              {ex.verificationWarnings.map((w, idx) => (
                <p key={idx} className="text-[#7A3E36]">
                  Warning: {w}
                </p>
              ))}
            </div>
          )}
        </div>
      )}

      {/* TAB 7: PERFORMANCE TELEMETRY & DIAGNOSTIC EXPORT */}
      {activeTab === 'perf_export' && (
        <div className="space-y-3">
          {/* Self-Contained Export Controls */}
          <div className="rounded-2xl border border-[#B8965A]/45 bg-[#FDFBF7] p-3.5 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <p className="text-xs font-semibold text-[#3D3830]">
                  Export Self-Contained Diagnostic Bundle
                </p>
                <p className="text-[11px] text-[#5C5449]">
                  Single consultation bundle ready to share for analysis &amp; targeted optimization.
                </p>
              </div>
              <div className="inline-flex rounded-xl bg-[#F1ECE3] p-1">
                <button
                  type="button"
                  onClick={() => setExportMode('privacy_safe')}
                  className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-[11px] font-medium transition-colors cursor-pointer ${
                    exportMode === 'privacy_safe'
                      ? 'bg-[#2D6A4F] text-[#FAF7F2]'
                      : 'text-[#5C5449] hover:text-[#3D3830]'
                  }`}
                >
                  <ShieldCheck className="h-3 w-3" />
                  <span>Privacy-Safe (Default)</span>
                </button>
                <button
                  type="button"
                  onClick={() => setExportMode('full_admin')}
                  className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-[11px] font-medium transition-colors cursor-pointer ${
                    exportMode === 'full_admin'
                      ? 'bg-[#7A3E36] text-[#FAF7F2]'
                      : 'text-[#5C5449] hover:text-[#3D3830]'
                  }`}
                >
                  <Lock className="h-3 w-3" />
                  <span>Full Admin</span>
                </button>
              </div>
            </div>

            {exportMode === 'full_admin' ? (
              <div className="rounded-xl border border-[#7A3E36]/30 bg-[#7A3E36]/8 px-3 py-2 text-[11px] text-[#7A3E36] flex items-start gap-2">
                <ShieldAlert className="h-4 w-4 shrink-0 mt-0.5" />
                <span>
                  <strong>Contains sensitive consultation data:</strong> Retains exact unredacted prompts, birth details, memory context, and messages (operational secrets still stripped). Share only with trusted reviewers.
                </span>
              </div>
            ) : (
              <div className="rounded-xl border border-[#2D6A4F]/25 bg-[#2D6A4F]/8 px-3 py-2 text-[11px] text-[#2D6A4F] space-y-1">
                <p>
                  <strong>Privacy-Safe Scrubbing Active:</strong> Recursively redacts names, birth date/time/city, email, IP, UUIDs, nested prompt PII, tool args, briefs, and memory notes while preserving analytical findings &amp; K10 verdicts.
                </p>
                {exportPreviewBundle?.privacyMetadata.redactedCategories.length ? (
                  <p className="font-mono text-[10px]">
                    Redacted categories: {exportPreviewBundle.privacyMetadata.redactedCategories.join(', ')}
                  </p>
                ) : null}
              </div>
            )}

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  const bundle = prepareInspectorTraceForExport(trace, exportMode);
                  void handleCopyText('json', JSON.stringify(bundle, null, 2));
                }}
                className="inline-flex items-center gap-1.5 rounded-full border border-[#3D3830]/18 bg-[#FAF7F2] px-3 py-1.5 text-[11px] font-medium text-[#3D3830] hover:bg-[#F1ECE3] cursor-pointer"
              >
                {copiedKind === 'json' ? (
                  <Check className="h-3.5 w-3.5 text-[#2D6A4F]" />
                ) : (
                  <FileCode2 className="h-3.5 w-3.5 text-[#8B7355]" />
                )}
                <span>{copiedKind === 'json' ? 'Copied JSON' : 'Copy JSON'}</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  const bundle = prepareInspectorTraceForExport(trace, exportMode);
                  triggerClientDownload(
                    `${fileSlug}.json`,
                    JSON.stringify(bundle, null, 2),
                    'application/json'
                  );
                }}
                className="inline-flex items-center gap-1.5 rounded-full bg-[#4A453D] px-3.5 py-1.5 text-[11px] font-medium text-[#FAF7F2] hover:bg-[#38342E] cursor-pointer"
              >
                <Download className="h-3.5 w-3.5" />
                <span>Download JSON</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  const md = formatInspectorTraceAsMarkdown(trace, exportMode);
                  void handleCopyText('md', md);
                }}
                className="inline-flex items-center gap-1.5 rounded-full border border-[#3D3830]/18 bg-[#FAF7F2] px-3 py-1.5 text-[11px] font-medium text-[#3D3830] hover:bg-[#F1ECE3] cursor-pointer"
              >
                {copiedKind === 'md' ? (
                  <Check className="h-3.5 w-3.5 text-[#2D6A4F]" />
                ) : (
                  <FileText className="h-3.5 w-3.5 text-[#8B7355]" />
                )}
                <span>{copiedKind === 'md' ? 'Copied Markdown' : 'Copy Markdown'}</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  const md = formatInspectorTraceAsMarkdown(trace, exportMode);
                  triggerClientDownload(`${fileSlug}.md`, md, 'text/markdown');
                }}
                className="inline-flex items-center gap-1.5 rounded-full border border-[#3D3830]/18 bg-[#FDFBF7] px-3 py-1.5 text-[11px] font-medium text-[#3D3830] hover:bg-[#F1ECE3] cursor-pointer"
              >
                <Download className="h-3.5 w-3.5 text-[#8B7355]" />
                <span>Download Markdown</span>
              </button>
            </div>

            {exportPreviewBundle?.privacyMetadata.remainingLimitations.length ? (
              <div className="border-t border-[#3D3830]/8 pt-2 space-y-0.5 text-[10.5px] text-[#5C5449]">
                <span className="font-semibold text-[#3D3830]">Remaining Privacy Limitations:</span>
                {exportPreviewBundle.privacyMetadata.remainingLimitations.map((lim, idx) => (
                  <p key={idx}>· {lim}</p>
                ))}
              </div>
            ) : null}
          </div>

          {/* Latency Breakdown (Actual vs Derived) */}
          <div className="rounded-2xl border border-[#3D3830]/10 bg-[#FDFBF7] p-3.5 space-y-2">
            <p className="text-[10px] font-semibold uppercase tracking-wider text-[#8B8275]">
              Performance &amp; Stage Telemetry
            </p>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 font-mono tabular-nums text-[11px]">
              <div className="rounded-xl bg-[#FAF7F2] border border-[#3D3830]/10 p-2">
                <span className="block text-[9.5px] text-[#8B8275]">Actual Wall Latency</span>
                <span className="font-semibold text-[#3D3830]">{pf.totalLatencyMs}ms</span>
              </div>
              <div className="rounded-xl bg-[#FAF7F2] border border-[#3D3830]/10 p-2">
                <span className="block text-[9.5px] text-[#8B8275]">Actual Model Time</span>
                <span className="font-semibold text-[#3D3830]">
                  {pf.modelLatencyMs !== null ? `${pf.modelLatencyMs}ms` : 'n/a'}
                </span>
              </div>
              <div className="rounded-xl bg-[#FAF7F2] border border-[#3D3830]/10 p-2">
                <span className="block text-[9.5px] text-[#8B8275]">Derived App/Retrieval</span>
                <span className="font-semibold text-[#3D3830]">
                  {pf.appAndRetrievalLatencyMs !== null ? `${pf.appAndRetrievalLatencyMs}ms` : 'n/a'}
                </span>
              </div>
              <div className="rounded-xl bg-[#FAF7F2] border border-[#3D3830]/10 p-2">
                <span className="block text-[9.5px] text-[#8B8275]">Est. Total Cost</span>
                <span className="font-semibold text-[#3D3830]">
                  {pf.estimatedCostUsd !== null ? `$${pf.estimatedCostUsd.toFixed(4)}` : 'n/a'}
                </span>
              </div>
            </div>

            <p className="text-[10.5px] text-[#5C5449]">{pf.cloudflareCpuNote}</p>

            {pf.stageTelemetry.length > 0 && (
              <div className="space-y-1 max-h-56 overflow-y-auto pr-1">
                {pf.stageTelemetry.map((st) => (
                  <div
                    key={st.stageKey}
                    className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#3D3830]/10 bg-[#FAF7F2] px-2.5 py-1.5 font-mono tabular-nums text-[10.5px]"
                  >
                    <span className="font-medium text-[#3D3830]">
                      {st.stageKey} · {st.label}
                    </span>
                    <span className="text-[#5C5449]">
                      {st.status} · {st.latencyMs}ms · {st.tokensIn}/{st.tokensOut}t ·{' '}
                      {st.modelUsed || 'deterministic'}
                    </span>
                  </div>
                ))}
              </div>
            )}

            {(pf.repeatedOrRedundantTools.length > 0 ||
              pf.fallbackExecutionNotes.length > 0 ||
              pf.budgetLimitations.length > 0 ||
              pf.errorsAndDegradedNotes.length > 0) && (
              <div className="border-t border-[#3D3830]/8 pt-2 space-y-1 text-[10.5px] text-[#5C5449]">
                {pf.repeatedOrRedundantTools.length > 0 && (
                  <p>
                    <strong className="text-[#3D3830]">Repeated Tools:</strong>{' '}
                    {pf.repeatedOrRedundantTools.join(', ')}
                  </p>
                )}
                {pf.fallbackExecutionNotes.map((note, idx) => (
                  <p key={`fb-${idx}`}>· Fallback: {note}</p>
                ))}
                {pf.budgetLimitations.map((note, idx) => (
                  <p key={`bg-${idx}`}>· Budget: {note}</p>
                ))}
                {pf.errorsAndDegradedNotes.map((note, idx) => (
                  <p key={`er-${idx}`} className="text-[#7A3E36]">
                    · Error/Degraded: {note}
                  </p>
                ))}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};

export default ConsultationInspectorView;
