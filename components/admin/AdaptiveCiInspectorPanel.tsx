import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  Copy,
  Check,
  Database,
  Download,
  FileText,
  Layers,
  Lock,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
  Zap,
} from 'lucide-react';
import type {
  AdaptiveCiInspectorDiagnostics,
  AdaptiveCiPromptComponent,
  ConsultationInspectorTrace,
} from '../../lib/consultationInspectorTypes';

export interface AdaptiveCiInspectorPanelProps {
  trace: ConsultationInspectorTrace;
  diagnostics: AdaptiveCiInspectorDiagnostics;
}

type StageKey = 'stage1' | 'stage2' | 'stage3' | 'stage4';

const SOURCE_LABELS: Record<AdaptiveCiPromptComponent['source'], string> = {
  db_prompt: 'DB Prompt Library',
  engine_override: 'Engine Override',
  code_default: 'Code Floor',
  ci_snapshot_044: 'CI Snapshot (044)',
  guide_rules: 'Per-Guide Rules',
  runtime_context: 'Runtime Context',
  override: 'Test Override',
};

const SOURCE_STYLES: Record<AdaptiveCiPromptComponent['source'], string> = {
  db_prompt: 'border-[#2D6A4F]/30 bg-[#2D6A4F]/10 text-[#2D6A4F]',
  engine_override: 'border-[#B8965A]/45 bg-[#B8965A]/15 text-[#5C5449]',
  code_default: 'border-[#3D3830]/15 bg-[#F1ECE3] text-[#5C5449]',
  ci_snapshot_044: 'border-[#2D6A4F]/35 bg-[#2D6A4F]/15 text-[#2D6A4F]',
  guide_rules: 'border-[#B8965A]/35 bg-[#FAF7F2] text-[#5C5449]',
  runtime_context: 'border-[#3D3830]/15 bg-[#FAF7F2] text-[#8B8275]',
  override: 'border-[#7A3E36]/30 bg-[#7A3E36]/10 text-[#7A3E36]',
};

const OUTPUT_FORMAT_SOURCE_LABELS: Record<
  AdaptiveCiInspectorDiagnostics['readiness']['outputFormatSource'],
  string
> = {
  guide_override: 'guide_override',
  global_default: 'global_default',
  missing: 'missing',
};

function formatUsd(val: number | null | undefined): string {
  if (typeof val !== 'number' || !Number.isFinite(val)) return 'Unavailable';
  if (val === 0) return '$0.0000';
  if (val < 0.0001) return `$${val.toFixed(6)}`;
  return `$${val.toFixed(4)}`;
}

function formatMs(val: number | null | undefined): string {
  if (typeof val !== 'number' || !Number.isFinite(val)) return 'n/a';
  return `${Math.round(val).toLocaleString()} ms`;
}

function approxTokensFromChars(chars: number): number {
  return chars > 0 ? Math.ceil(chars / 4) : 0;
}

function scrubClientDisplaySecrets(text: string): string {
  return text
    .replace(/\b(sk-[a-zA-Z0-9_-]{12,}|Bearer\s+[a-zA-Z0-9._-]{16,})\b/g, '[REDACTED]')
    .replace(/(api[_-]?key\s*[:=]\s*['"]?)([^\s'",}]+)/gi, '$1[REDACTED]');
}

function jevSourceSummary(jev: AdaptiveCiInspectorDiagnostics['jevRouting']): {
  label: string;
  tone: string;
} {
  switch (jev.source) {
    case 'jev':
      return {
        label: 'Attempted · Jev',
        tone: 'border-[#2D6A4F]/30 bg-[#2D6A4F]/10 text-[#2D6A4F]',
      };
    case 'greeting_bypass':
      return {
        label: 'Bypassed (greeting)',
        tone: 'border-[#B8965A]/45 bg-[#B8965A]/15 text-[#5C5449]',
      };
    case 'disabled':
      return {
        label: 'Disabled',
        tone: 'border-[#3D3830]/20 bg-[#F1ECE3] text-[#5C5449]',
      };
    case 'no_eligible_specialists':
      return {
        label: 'Skipped (no eligible specialists)',
        tone: 'border-[#B8965A]/45 bg-[#B8965A]/15 text-[#5C5449]',
      };
    case 'missing_api_key':
      return {
        label: 'Fallback (missing API key)',
        tone: 'border-[#7A3E36]/30 bg-[#7A3E36]/10 text-[#7A3E36]',
      };
    case 'fallback_timeout':
      return {
        label: 'Fallback (timeout)',
        tone: 'border-[#7A3E36]/30 bg-[#7A3E36]/10 text-[#7A3E36]',
      };
    case 'fallback_invalid_response':
      return {
        label: 'Fallback (invalid response)',
        tone: 'border-[#7A3E36]/30 bg-[#7A3E36]/10 text-[#7A3E36]',
      };
    default:
      return {
        label: 'Fallback (error)',
        tone: 'border-[#7A3E36]/30 bg-[#7A3E36]/10 text-[#7A3E36]',
      };
  }
}

export const AdaptiveCiInspectorPanel: React.FC<AdaptiveCiInspectorPanelProps> = ({
  trace,
  diagnostics,
}) => {
  const { jevRouting, readiness, promptAssembly, ciEvidence, execution } = diagnostics;

  const [openStages, setOpenStages] = useState<Record<StageKey, boolean>>({
    stage1: true,
    stage2: true,
    stage3: true,
    stage4: true,
  });
  const [showRawJev, setShowRawJev] = useState(false);
  const [showDisabledModules, setShowDisabledModules] = useState(false);
  const [showSystemPrompt, setShowSystemPrompt] = useState(false);
  const [copiedPrompt, setCopiedPrompt] = useState(false);
  const [showInjectedEvidence, setShowInjectedEvidence] = useState(false);
  const [activeEvidenceTab, setActiveEvidenceTab] = useState<'natal' | 'temporal' | 'gochar' | 'partner'>('natal');
  const [copiedEvidence, setCopiedEvidence] = useState(false);

  const toggleStage = (key: StageKey) =>
    setOpenStages((prev) => ({ ...prev, [key]: !prev[key] }));

  const totalInferenceCount =
    execution.reasoningCallsCount +
    execution.continuationCallsCount +
    jevRouting.routingCallsCount;

  const jevBadge = jevSourceSummary(jevRouting);

  const hasNativeConfidence =
    jevRouting.nativeConfidence !== null &&
    (jevRouting.nativeConfidence.primarySpecialist !== null ||
      jevRouting.nativeConfidence.secondarySpecialist !== null ||
      jevRouting.nativeConfidence.intent !== null ||
      jevRouting.nativeConfidence.fluency !== null);

  const rawJevFormatted = useMemo(() => {
    if (jevRouting.rawResponse === null || jevRouting.rawResponse === undefined) return null;
    try {
      return typeof jevRouting.rawResponse === 'string'
        ? scrubClientDisplaySecrets(jevRouting.rawResponse)
        : scrubClientDisplaySecrets(JSON.stringify(jevRouting.rawResponse, null, 2));
    } catch {
      return '[Unserializable response payload]';
    }
  }, [jevRouting.rawResponse]);

  const adminSystemPromptText = useMemo(() => {
    const raw = trace.expressionAndConfig?.expressSystemPrompt;
    if (!raw || !raw.trim()) return null;
    return scrubClientDisplaySecrets(raw);
  }, [trace.expressionAndConfig?.expressSystemPrompt]);

  const handleCopyPrompt = async () => {
    if (!adminSystemPromptText) return;
    try {
      await navigator.clipboard.writeText(adminSystemPromptText);
      setCopiedPrompt(true);
      window.setTimeout(() => setCopiedPrompt(false), 1800);
    } catch {
      // Clipboard API unavailable in restricted iframe
    }
  };

  const renderStageHeader = (
    key: StageKey,
    icon: React.ReactNode,
    title: string,
    subtitle: string,
    rightBadge?: React.ReactNode
  ) => (
    <button
      type="button"
      onClick={() => toggleStage(key)}
      className="flex w-full items-center justify-between gap-2 px-3.5 py-2.5 text-left hover:bg-[#F1ECE3]/60 transition-colors"
    >
      <div className="flex items-center gap-2 min-w-0">
        {openStages[key] ? (
          <ChevronDown className="h-3.5 w-3.5 shrink-0 text-[#8B8275]" />
        ) : (
          <ChevronRight className="h-3.5 w-3.5 shrink-0 text-[#8B8275]" />
        )}
        <span className="text-[#8B7355] shrink-0">{icon}</span>
        <div className="min-w-0">
          <p className="text-[11px] font-semibold text-[#3D3830] truncate">{title}</p>
          <p className="text-[10px] text-[#8B8275] truncate">{subtitle}</p>
        </div>
      </div>
      {rightBadge && <div className="shrink-0 flex items-center gap-1.5">{rightBadge}</div>}
    </button>
  );

  return (
    <div className="rounded-2xl border border-[#B8965A]/40 bg-[#FAF7F2] overflow-hidden space-y-0">
      {/* Header Bar — Warm Obsidian accent bar matching observatory precision */}
      <div className="bg-gradient-to-r from-[#25221E] to-[#2F2B26] px-4 py-3 text-[#F4EFE6]">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <Sparkles className="h-4 w-4 shrink-0 text-[#B8965A]" />
            <div className="min-w-0">
              <h3 className="text-xs font-semibold tracking-wide text-[#F4EFE6]">
                Adaptive CI Execution Trace
              </h3>
              <p className="text-[10px] text-[#F4EFE6]/70">
                Single-pass Migration 044 Micro + Temporal · Admin-only diagnostic view
              </p>
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-1.5 text-[10px] font-mono tabular-nums">
            <span className="rounded-md border border-[#B8965A]/45 bg-[#B8965A]/15 px-2 py-0.5 text-[#F4EFE6]">
              path={diagnostics.executionPath}
            </span>
            <span
              className={`rounded-md border px-2 py-0.5 ${
                readiness.ready
                  ? 'border-[#2D6A4F]/60 bg-[#2D6A4F]/30 text-[#D8F3DC]'
                  : 'border-[#A94438]/60 bg-[#7A3E36]/40 text-[#FADBD8]'
              }`}
            >
              {readiness.ready ? 'ready' : 'blocked'}
            </span>
            <span className="rounded-md border border-[#F4EFE6]/20 bg-[#F4EFE6]/10 px-2 py-0.5 text-[#F4EFE6]/90">
              inferences={totalInferenceCount}
            </span>
            <span className="rounded-md border border-[#F4EFE6]/20 bg-[#F4EFE6]/10 px-2 py-0.5 text-[#F4EFE6]/90">
              {formatMs(execution.totalLatencyMs)}
            </span>
          </div>
        </div>
      </div>

      {/* Readiness Blocked Banner */}
      {!readiness.ready && (
        <div className="border-b border-[#7A3E36]/25 bg-[#7A3E36]/10 px-4 py-3 text-[11px] text-[#7A3E36] space-y-1">
          <div className="flex items-center gap-1.5 font-semibold">
            <ShieldAlert className="h-3.5 w-3.5 shrink-0" />
            <span>Adaptive CI Consultation Blocked (0 Credits Charged)</span>
          </div>
          {readiness.blockedReason && (
            <p className="text-[#5C302A] font-mono text-[10px]">{readiness.blockedReason}</p>
          )}
          {readiness.specialistWarnings.length > 0 && (
            <ul className="list-disc list-inside text-[10px] text-[#5C302A] space-y-0.5 pt-0.5">
              {readiness.specialistWarnings.map((w, i) => (
                <li key={i}>{w}</li>
              ))}
            </ul>
          )}
        </div>
      )}

      {/* Stage 1 — Jev Classification */}
      <section className="border-b border-[#3D3830]/10 bg-[#FDFBF7]">
        {renderStageHeader(
          'stage1',
          <Zap className="h-3.5 w-3.5" />,
          'Stage 1 · Jev Classification',
          jevRouting.model
            ? `${jevRouting.model} · ${formatMs(jevRouting.latencyMs)}`
            : `No Jev model call · ${jevRouting.source}`,
          <>
            <span className={`rounded-md border px-2 py-0.5 text-[10px] font-medium ${jevBadge.tone}`}>
              {jevBadge.label}
            </span>
            <span className="font-mono text-[10px] tabular-nums text-[#8B8275]">
              calls={jevRouting.routingCallsCount}
            </span>
          </>
        )}

        {openStages.stage1 && (
          <div className="px-4 pb-3.5 pt-1 space-y-3 border-t border-[#3D3830]/8">
            <div className="grid gap-2 text-[11px] sm:grid-cols-2 lg:grid-cols-3">
              <div>
                <p className="text-[10px] uppercase tracking-wider text-[#8B8275]">Jev Attempted</p>
                <p className="font-mono text-[#3D3830]">
                  {jevRouting.jevAttempted ? 'Yes' : 'No'} ({jevRouting.source})
                </p>
              </div>
              <div>
                <p className="text-[10px] uppercase tracking-wider text-[#8B8275]">Model / Endpoint</p>
                <p className="font-mono text-[#3D3830] break-all">
                  {jevRouting.model || 'n/a'}
                  {jevRouting.endpoint ? ` · ${jevRouting.endpoint}` : ''}
                </p>
              </div>
              <div>
                <p className="text-[10px] uppercase tracking-wider text-[#8B8275]">Catalogue Version</p>
                <p className="font-mono text-[#3D3830]">{jevRouting.catalogueVersion || 'n/a'}</p>
              </div>
              <div>
                <p className="text-[10px] uppercase tracking-wider text-[#8B8275]">Routing Inputs</p>
                <p className="font-mono tabular-nums text-[#3D3830]">
                  question={jevRouting.questionLength !== undefined ? `${jevRouting.questionLength} chars` : 'n/a'} · history={jevRouting.historyTurnsCount} turns · max={jevRouting.maxSpecialistsApplied}
                </p>
              </div>
              <div>
                <p className="text-[10px] uppercase tracking-wider text-[#8B8275]">Resolved Intent & Fluency</p>
                <p className="font-mono text-[#3D3830]">
                  {jevRouting.intent} ({jevRouting.legacyIntent}) · {jevRouting.fluency}
                </p>
              </div>
              <div>
                <p className="text-[10px] uppercase tracking-wider text-[#8B8275]">Latency / Cost</p>
                <p className="font-mono tabular-nums text-[#3D3830]">
                  {formatMs(jevRouting.latencyMs)} · {formatUsd(jevRouting.estimatedCostUsd)}{' '}
                  <span className="text-[10px] text-[#8B8275]">
                    ({jevRouting.costBasis === 'reported' ? 'reported' : 'unavailable'})
                  </span>
                </p>
              </div>
            </div>

            {/* Eligible, Selected, Excluded Specialist Chips */}
            <div className="grid gap-2 sm:grid-cols-2 text-[11px]">
              <div className="rounded-xl border border-[#3D3830]/10 bg-[#FAF7F2] p-2.5 space-y-1">
                <p className="text-[10px] font-semibold uppercase tracking-wider text-[#8B8275]">
                  Eligible Specialists ({jevRouting.eligibleSlugs.length})
                </p>
                {jevRouting.eligibleSlugs.length > 0 ? (
                  <div className="flex flex-wrap gap-1">
                    {jevRouting.eligibleSlugs.map((slug) => (
                      <span
                        key={slug}
                        className="rounded border border-[#3D3830]/15 bg-[#FDFBF7] px-1.5 py-0.5 font-mono text-[10px] text-[#5C5449]"
                      >
                        {slug}
                      </span>
                    ))}
                  </div>
                ) : (
                  <p className="text-[10px] text-[#8B8275] italic">None eligible</p>
                )}
              </div>

              <div className="rounded-xl border border-[#3D3830]/10 bg-[#FAF7F2] p-2.5 space-y-1.5">
                <p className="text-[10px] font-semibold uppercase tracking-wider text-[#8B8275]">
                  Selected vs. Excluded Specialists
                </p>
                <div className="flex flex-wrap gap-1">
                  {jevRouting.selectedSpecialistSlugs.length > 0 ? (
                    jevRouting.selectedSpecialistSlugs.map((slug) => (
                      <span
                        key={`sel-${slug}`}
                        className="rounded border border-[#2D6A4F]/35 bg-[#2D6A4F]/10 px-1.5 py-0.5 font-mono text-[10px] font-medium text-[#2D6A4F]"
                      >
                        ✓ {slug}
                      </span>
                    ))
                  ) : (
                    <span className="text-[10px] text-[#8B8275] italic">General cartridge only</span>
                  )}
                  {jevRouting.excludedByLimitSlugs.map((slug) => (
                    <span
                      key={`excl-${slug}`}
                      className="rounded border border-[#B8965A]/50 bg-[#B8965A]/15 px-1.5 py-0.5 font-mono text-[10px] text-[#5C5449]"
                      title="Excluded by max_specialists limit"
                    >
                      ⊘ {slug} (limit)
                    </span>
                  ))}
                </div>
                {jevRouting.rawClassifiedSlugs.length > 0 && (
                  <p className="text-[10px] font-mono text-[#8B8275]">
                    Raw classified: {jevRouting.rawClassifiedSlugs.join(', ')}
                  </p>
                )}
              </div>
            </div>

            {/* Native Confidence — strictly reported only */}
            <div className="rounded-xl border border-[#3D3830]/10 bg-[#FAF7F2] px-3 py-2 text-[11px]">
              <span className="text-[10px] font-semibold uppercase tracking-wider text-[#8B8275] mr-2">
                Native Confidence:
              </span>
              {hasNativeConfidence && jevRouting.nativeConfidence ? (
                <span className="font-mono tabular-nums text-[#3D3830]">
                  primary={jevRouting.nativeConfidence.primarySpecialist ?? 'n/a'} · secondary=
                  {jevRouting.nativeConfidence.secondarySpecialist ?? 'n/a'} · intent=
                  {jevRouting.nativeConfidence.intent ?? 'n/a'} · fluency=
                  {jevRouting.nativeConfidence.fluency ?? 'n/a'}
                </span>
              ) : (
                <span className="text-[10px] text-[#8B8275] italic">Not provided by API</span>
              )}
            </div>

            {/* Fallback / Error Notice */}
            {(jevRouting.fallbackUsed || jevRouting.fallbackReason || jevRouting.error) && (
              <div className="rounded-xl border border-[#7A3E36]/30 bg-[#7A3E36]/8 px-3 py-2 text-[11px] text-[#7A3E36] space-y-0.5">
                <div className="flex items-center gap-1.5 font-semibold">
                  <AlertTriangle className="h-3.5 w-3.5 shrink-0" />
                  <span>
                    Fallback: {jevRouting.fallbackUsed ? 'Used (General-only)' : 'Note'}
                  </span>
                </div>
                {jevRouting.fallbackReason && (
                  <p className="font-mono text-[10px]">{jevRouting.fallbackReason}</p>
                )}
                {jevRouting.error && (
                  <p className="font-mono text-[10px] text-[#5C302A]">Error: {jevRouting.error}</p>
                )}
              </div>
            )}

            {/* Collapsible Raw Classification Response */}
            {rawJevFormatted !== null && (
              <div className="rounded-xl border border-[#3D3830]/10 bg-[#FAF7F2] overflow-hidden">
                <button
                  type="button"
                  onClick={() => setShowRawJev((v) => !v)}
                  className="flex w-full items-center justify-between px-3 py-2 text-[10px] font-semibold uppercase tracking-wider text-[#5C5449] hover:bg-[#F1ECE3]/60"
                >
                  <span>Raw Jev Classification Response (Admin-only)</span>
                  {showRawJev ? (
                    <ChevronDown className="h-3.5 w-3.5 text-[#8B8275]" />
                  ) : (
                    <ChevronRight className="h-3.5 w-3.5 text-[#8B8275]" />
                  )}
                </button>
                {showRawJev && (
                  <pre className="max-h-56 overflow-auto border-t border-[#3D3830]/10 bg-[#25221E] p-3 font-mono text-[10px] leading-relaxed text-[#F4EFE6]">
                    {rawJevFormatted}
                  </pre>
                )}
              </div>
            )}
          </div>
        )}
      </section>

      {/* Stage 2 — Prompt Assembly & Active Stack */}
      <section className="border-b border-[#3D3830]/10 bg-[#FDFBF7]">
        {renderStageHeader(
          'stage2',
          <Layers className="h-3.5 w-3.5" />,
          'Stage 2 · Prompt Assembly & Active Stack',
          `${promptAssembly.components.length} components · ${promptAssembly.totalChars.toLocaleString()} chars (~${promptAssembly.totalApproxTokens.toLocaleString()} tokens)`,
          <>
            {promptAssembly.promptBudgetWarning && (
              <span className="rounded-md border border-[#A94438]/40 bg-[#7A3E36]/10 px-2 py-0.5 text-[10px] font-semibold text-[#7A3E36]">
                Budget Warning
              </span>
            )}
            <span className="rounded-md border border-[#2D6A4F]/30 bg-[#2D6A4F]/10 px-2 py-0.5 text-[10px] text-[#2D6A4F]">
              No Silent Truncation
            </span>
          </>
        )}

        {openStages.stage2 && (
          <div className="px-4 pb-3.5 pt-1 space-y-3 border-t border-[#3D3830]/8">
            {/* Prominent Principal Asset Chips */}
            <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-4 text-[11px]">
              <div className="rounded-xl border border-[#3D3830]/12 bg-[#FAF7F2] px-2.5 py-2">
                <p className="text-[9px] font-semibold uppercase tracking-wider text-[#8B8275]">
                  Master Prompt
                </p>
                <p className="font-mono text-[11px] font-medium text-[#3D3830] truncate">
                  {readiness.masterPromptSlug || 'missing'}
                </p>
              </div>
              <div className="rounded-xl border border-[#3D3830]/12 bg-[#FAF7F2] px-2.5 py-2">
                <p className="text-[9px] font-semibold uppercase tracking-wider text-[#8B8275]">
                  General Cartridge
                </p>
                <p className="font-mono text-[11px] font-medium text-[#3D3830] truncate">
                  {readiness.generalCartridgeSlug || 'missing'}
                </p>
              </div>
              <div className="rounded-xl border border-[#3D3830]/12 bg-[#FAF7F2] px-2.5 py-2">
                <p className="text-[9px] font-semibold uppercase tracking-wider text-[#8B8275]">
                  Output Format
                </p>
                <p className="font-mono text-[11px] font-medium text-[#3D3830] truncate">
                  {readiness.outputFormatSlug || 'missing'}
                </p>
                <p className="text-[9px] font-mono text-[#8B8275]">
                  source={OUTPUT_FORMAT_SOURCE_LABELS[readiness.outputFormatSource]}
                </p>
              </div>
              <div
                className={`rounded-xl border px-2.5 py-2 ${
                  promptAssembly.promptBudgetWarning
                    ? 'border-[#A94438]/40 bg-[#7A3E36]/8'
                    : 'border-[#3D3830]/12 bg-[#FAF7F2]'
                }`}
              >
                <p className="text-[9px] font-semibold uppercase tracking-wider text-[#8B8275]">
                  Assembled Size
                </p>
                <p className="font-mono tabular-nums text-[11px] font-medium text-[#3D3830]">
                  {promptAssembly.totalChars.toLocaleString()} chars · ~
                  {promptAssembly.totalApproxTokens.toLocaleString()} tok
                </p>
                <p className="text-[9px] font-mono text-[#8B8275]">
                  warn &gt; {promptAssembly.promptBudgetWarnChars.toLocaleString()} chars
                </p>
              </div>
            </div>

            {/* Duplicate / Compatibility Warnings */}
            {(promptAssembly.duplicateWarnings.length > 0 ||
              promptAssembly.compatibilityWarnings.length > 0 ||
              readiness.specialistWarnings.length > 0) && (
              <div className="rounded-xl border border-[#B8965A]/45 bg-[#B8965A]/12 px-3 py-2 text-[10px] text-[#5C5449] space-y-1">
                <p className="font-semibold text-[#3D3830] flex items-center gap-1">
                  <AlertTriangle className="h-3 w-3 text-[#8B7355]" />
                  Assembly Warnings
                </p>
                <ul className="list-disc list-inside space-y-0.5">
                  {promptAssembly.duplicateWarnings.map((w, i) => (
                    <li key={`dup-${i}`}>[Duplicate] {w}</li>
                  ))}
                  {promptAssembly.compatibilityWarnings.map((w, i) => (
                    <li key={`cmp-${i}`}>[Compatibility] {w}</li>
                  ))}
                  {readiness.specialistWarnings.map((w, i) => (
                    <li key={`sp-${i}`}>[Specialist] {w}</li>
                  ))}
                </ul>
              </div>
            )}

            {/* Ordered Components Table */}
            {promptAssembly.components.length > 0 ? (
              <div className="overflow-x-auto rounded-xl border border-[#3D3830]/12">
                <table className="w-full text-left text-[10px] border-collapse">
                  <thead className="bg-[#F1ECE3] text-[#5C5449] uppercase tracking-wider">
                    <tr>
                      <th className="px-2 py-1.5 font-semibold">#</th>
                      <th className="px-2 py-1.5 font-semibold">Component</th>
                      <th className="px-2 py-1.5 font-semibold">Source</th>
                      <th className="px-2 py-1.5 font-semibold">Slug / Ver</th>
                      <th className="px-2 py-1.5 font-semibold">Role</th>
                      <th className="px-2 py-1.5 font-semibold text-right">Chars</th>
                      <th className="px-2 py-1.5 font-semibold text-right">~Tokens</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#3D3830]/8 bg-[#FDFBF7]">
                    {promptAssembly.components.map((comp) => (
                      <tr key={`${comp.order}-${comp.key}`} className="hover:bg-[#FAF7F2]">
                        <td className="px-2 py-1.5 font-mono tabular-nums text-[#8B8275]">
                          {comp.order}
                        </td>
                        <td className="px-2 py-1.5">
                          <p className="font-medium text-[#3D3830]">{comp.label}</p>
                          <p className="font-mono text-[9px] text-[#8B8275]">{comp.key}</p>
                        </td>
                        <td className="px-2 py-1.5 whitespace-nowrap">
                          <span
                            className={`inline-block rounded border px-1.5 py-0.5 text-[9px] font-medium ${SOURCE_STYLES[comp.source]}`}
                          >
                            {SOURCE_LABELS[comp.source]}
                          </span>
                        </td>
                        <td className="px-2 py-1.5 font-mono text-[#5C5449]">
                          <span>{comp.slug || '—'}</span>
                          {comp.versionOrHash && (
                            <span className="block text-[9px] text-[#8B8275]">
                              {comp.versionOrHash.slice(0, 14)}
                            </span>
                          )}
                        </td>
                        <td className="px-2 py-1.5 text-[#5C5449]">{comp.role}</td>
                        <td className="px-2 py-1.5 font-mono tabular-nums text-right text-[#3D3830]">
                          {comp.charCount.toLocaleString()}
                        </td>
                        <td className="px-2 py-1.5 font-mono tabular-nums text-right text-[#5C5449]">
                          {comp.approxTokens.toLocaleString()}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : (
              <p className="text-[11px] text-[#8B8275] italic">
                No prompt components were assembled for this turn.
              </p>
            )}

            {/* Collapsible Disabled / Bypassed Modules */}
            {promptAssembly.disabledOrBypassedModules.length > 0 && (
              <div className="rounded-xl border border-[#3D3830]/10 bg-[#FAF7F2] overflow-hidden">
                <button
                  type="button"
                  onClick={() => setShowDisabledModules((v) => !v)}
                  className="flex w-full items-center justify-between px-3 py-2 text-[10px] font-semibold uppercase tracking-wider text-[#5C5449] hover:bg-[#F1ECE3]/60"
                >
                  <span>
                    Disabled / Bypassed Modules ({promptAssembly.disabledOrBypassedModules.length})
                  </span>
                  {showDisabledModules ? (
                    <ChevronDown className="h-3.5 w-3.5 text-[#8B8275]" />
                  ) : (
                    <ChevronRight className="h-3.5 w-3.5 text-[#8B8275]" />
                  )}
                </button>
                {showDisabledModules && (
                  <div className="flex flex-wrap gap-1 border-t border-[#3D3830]/10 p-2.5">
                    {promptAssembly.disabledOrBypassedModules.map((mod) => (
                      <span
                        key={mod}
                        className="rounded border border-[#3D3830]/12 bg-[#FDFBF7] px-1.5 py-0.5 font-mono text-[10px] text-[#8B8275]"
                      >
                        {mod}
                      </span>
                    ))}
                  </div>
                )}
              </div>
            )}

            {/* Admin-only Assembled System Prompt Viewer */}
            {adminSystemPromptText && (
              <div className="rounded-xl border border-[#3D3830]/15 bg-[#FAF7F2] overflow-hidden">
                <button
                  type="button"
                  onClick={() => setShowSystemPrompt((v) => !v)}
                  className="flex w-full items-center justify-between px-3 py-2 text-[10px] font-semibold uppercase tracking-wider text-[#3D3830] hover:bg-[#F1ECE3]/60"
                >
                  <span className="flex items-center gap-1.5">
                    <Lock className="h-3 w-3 text-[#8B7355]" />
                    Inspect Injected System Prompt (Admin-only ·{' '}
                    {trace.expressionAndConfig.expressPromptMeta.label})
                  </span>
                  {showSystemPrompt ? (
                    <ChevronDown className="h-3.5 w-3.5 text-[#8B8275]" />
                  ) : (
                    <ChevronRight className="h-3.5 w-3.5 text-[#8B8275]" />
                  )}
                </button>
                {showSystemPrompt && (
                  <div className="border-t border-[#3D3830]/10">
                    <div className="flex items-center justify-between bg-[#F1ECE3] px-3 py-1.5 text-[10px] text-[#5C5449]">
                      <span className="font-mono">
                        {adminSystemPromptText.length.toLocaleString()} chars stored
                        {trace.expressionAndConfig.expressPromptMeta.label ===
                        'truncated_stored_prompt'
                          ? ' (truncated in storage)'
                          : ''}
                      </span>
                      <button
                        type="button"
                        onClick={handleCopyPrompt}
                        className="inline-flex items-center gap-1 rounded border border-[#3D3830]/20 bg-[#FDFBF7] px-2 py-0.5 text-[10px] font-medium text-[#3D3830] hover:bg-white"
                      >
                        {copiedPrompt ? (
                          <>
                            <Check className="h-3 w-3 text-[#2D6A4F]" /> Copied
                          </>
                        ) : (
                          <>
                            <Copy className="h-3 w-3" /> Copy
                          </>
                        )}
                      </button>
                    </div>
                    <pre className="max-h-80 overflow-auto bg-[#25221E] p-3 font-mono text-[10px] leading-relaxed text-[#F4EFE6] whitespace-pre-wrap break-words">
                      {adminSystemPromptText}
                    </pre>
                  </div>
                )}
              </div>
            )}
          </div>
        )}
      </section>

      {/* Stage 3 — Chart Intelligence Provenance */}
      <section className="border-b border-[#3D3830]/10 bg-[#FDFBF7]">
        {renderStageHeader(
          'stage3',
          <Database className="h-3.5 w-3.5" />,
          'Stage 3 · Chart Intelligence Provenance',
          `${ciEvidence.representation || 'unavailable'} · ${ciEvidence.loadStatus} · ${ciEvidence.temporalDateIso}`,
          ciEvidence.legacyChartEvidenceInjected ? (
            <span className="inline-flex items-center gap-1 rounded-md border border-[#A94438]/40 bg-[#7A3E36]/15 px-2 py-0.5 text-[10px] font-semibold text-[#7A3E36]">
              <ShieldAlert className="h-3 w-3" />
              Legacy evidence injected
            </span>
          ) : (
            <span className="inline-flex items-center gap-1 rounded-md border border-[#2D6A4F]/30 bg-[#2D6A4F]/10 px-2 py-0.5 text-[10px] font-medium text-[#2D6A4F]">
              <ShieldCheck className="h-3 w-3" />
              Legacy chart evidence: None
            </span>
          )
        )}

        {openStages.stage3 && (
          <div className="px-4 pb-3.5 pt-1 border-t border-[#3D3830]/8">
            <div className="grid gap-2 text-[11px] sm:grid-cols-2 lg:grid-cols-3">
              <div>
                <p className="text-[10px] uppercase tracking-wider text-[#8B8275]">
                  CI Mode / Load Status
                </p>
                <p className="font-mono text-[#3D3830]">
                  {ciEvidence.representation || 'n/a'} · {ciEvidence.loadStatus}
                </p>
              </div>
              <div>
                <p className="text-[10px] uppercase tracking-wider text-[#8B8275]">
                  Natal Hash / Bundle
                </p>
                <p className="font-mono text-[#3D3830] break-all">
                  {ciEvidence.natalCacheIdentityHash || 'n/a'} ·{' '}
                  {ciEvidence.engineBundleVersion || 'n/a'}
                </p>
              </div>
              <div>
                <p className="text-[10px] uppercase tracking-wider text-[#8B8275]">
                  Freshness / Bridge
                </p>
                <p className="font-mono text-[#3D3830]">
                  {ciEvidence.freshnessStatus} · {ciEvidence.bridgeStatus || 'n/a'}
                </p>
              </div>
              <div>
                <p className="text-[10px] uppercase tracking-wider text-[#8B8275]">
                  Natal Markdown Size
                </p>
                <p className="font-mono tabular-nums text-[#3D3830]">
                  {ciEvidence.natalChars.toLocaleString()} chars · ~
                  {approxTokensFromChars(ciEvidence.natalChars).toLocaleString()} tokens
                </p>
              </div>
              <div>
                <p className="text-[10px] uppercase tracking-wider text-[#8B8275]">
                  Temporal Markdown Size
                </p>
                <p className="font-mono tabular-nums text-[#3D3830]">
                  {ciEvidence.temporalChars.toLocaleString()} chars · ~
                  {approxTokensFromChars(ciEvidence.temporalChars).toLocaleString()} tokens
                </p>
              </div>
              <div>
                <p className="text-[10px] uppercase tracking-wider text-[#8B8275]">
                  Temporal Scope & Flags
                </p>
                <p className="font-mono text-[#3D3830]">
                  {ciEvidence.temporalDateIso} · temporal={ciEvidence.includesTemporal ? 'yes' : 'no'} · gochar={ciEvidence.gocharIncluded ? 'yes' : 'no'} · partner={ciEvidence.partnerSupplementIncluded ? 'yes' : 'no'}
                </p>
              </div>
              {(ciEvidence.profileUpdatedAt || ciEvidence.analyticalUpdatedAt) && (
                <div className="sm:col-span-2 lg:col-span-3 text-[10px] font-mono text-[#8B8275]">
                  profileUpdatedAt={ciEvidence.profileUpdatedAt || 'n/a'} · analyticalUpdatedAt=
                  {ciEvidence.analyticalUpdatedAt || 'n/a'}
                </div>
              )}
            </div>

            {/* Admin-only Exact Injected Chart Evidence (verbatim capture at consultation time) */}
            <div className="mt-3 rounded-xl border border-[#3D3830]/15 bg-[#FAF7F2] overflow-hidden">
              <button
                type="button"
                onClick={() => setShowInjectedEvidence((v) => !v)}
                className="flex w-full items-center justify-between px-3 py-2 text-[10px] font-semibold uppercase tracking-wider text-[#3D3830] hover:bg-[#F1ECE3]/60"
              >
                <span className="flex items-center gap-1.5">
                  <Lock className="h-3 w-3 text-[#8B7355]" />
                  Exact Injected Chart Evidence (Admin-only · Verbatim Consultation Capture)
                </span>
                {showInjectedEvidence ? (
                  <ChevronDown className="h-3.5 w-3.5 text-[#8B8275]" />
                ) : (
                  <ChevronRight className="h-3.5 w-3.5 text-[#8B8275]" />
                )}
              </button>
              {showInjectedEvidence && (
                <div className="border-t border-[#3D3830]/10">
                  {!diagnostics.injectedEvidence ? (
                    <p className="p-3 text-[11px] text-[#8B8275] italic">
                      Exact verbatim evidence was not captured for this trace (captured on consultations executed after Checkpoint D; never regenerated retroactively).
                    </p>
                  ) : (
                    (() => {
                      const ie = diagnostics.injectedEvidence;
                      const tabs: Array<{
                        id: 'natal' | 'temporal' | 'gochar' | 'partner';
                        label: string;
                        block: typeof ie.natalMd | null;
                      }> = [
                        { id: 'natal', label: 'Natal CI', block: ie.natalMd },
                        { id: 'temporal', label: 'Temporal CI', block: ie.temporalMd },
                        ...(ie.gocharFeed ? [{ id: 'gochar' as const, label: 'Gochar Feed', block: ie.gocharFeed }] : []),
                        ...(ie.partnerSupplement ? [{ id: 'partner' as const, label: 'Partner', block: ie.partnerSupplement }] : []),
                      ];
                      const activeTab = tabs.find((t) => t.id === activeEvidenceTab) ?? tabs[0];
                      const blk = activeTab?.block ?? null;
                      const textSafe = blk?.text ? scrubClientDisplaySecrets(blk.text) : null;
                      return (
                        <div>
                          <div className="flex flex-wrap items-center justify-between gap-2 bg-[#F1ECE3] px-3 py-1.5 text-[10px]">
                            <div className="flex flex-wrap items-center gap-1">
                              {tabs.map((tab) => (
                                <button
                                  key={tab.id}
                                  type="button"
                                  onClick={() => setActiveEvidenceTab(tab.id)}
                                  className={`rounded border px-2 py-0.5 font-medium transition-colors ${
                                    activeTab?.id === tab.id
                                      ? 'border-[#3D3830]/35 bg-[#3D3830] text-[#FAF7F2]'
                                      : 'border-[#3D3830]/15 bg-[#FDFBF7] text-[#5C5449] hover:bg-white'
                                  }`}
                                >
                                  {tab.label} ({tab.block?.originalChars.toLocaleString() ?? 0})
                                </button>
                              ))}
                            </div>
                            <div className="flex items-center gap-2 font-mono text-[#5C5449]">
                              {blk?.sha256 && <span title={blk.sha256}>sha256:{blk.sha256.slice(0, 12)}</span>}
                              {blk?.isTruncated && (
                                <span className="text-[#7A3E36] font-semibold">
                                  capped {blk.storedChars.toLocaleString()}/{blk.originalChars.toLocaleString()}
                                </span>
                              )}
                              {textSafe && (
                                <>
                                  <button
                                    type="button"
                                    onClick={async () => {
                                      try {
                                        await navigator.clipboard.writeText(textSafe);
                                        setCopiedEvidence(true);
                                        window.setTimeout(() => setCopiedEvidence(false), 1800);
                                      } catch {
                                        // restricted iframe clipboard
                                      }
                                    }}
                                    className="inline-flex items-center gap-1 rounded border border-[#3D3830]/20 bg-[#FDFBF7] px-2 py-0.5 text-[10px] font-medium text-[#3D3830] hover:bg-white cursor-pointer"
                                  >
                                    {copiedEvidence ? (
                                      <>
                                        <Check className="h-3 w-3 text-[#2D6A4F]" /> Copied
                                      </>
                                    ) : (
                                      <>
                                        <Copy className="h-3 w-3" /> Copy
                                      </>
                                    )}
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => {
                                      try {
                                        const safeTab = String(activeTab?.id || 'evidence')
                                          .toLowerCase()
                                          .replace(/[^a-z0-9_-]+/g, '-');
                                        const safeDate = String(ie.targetDateIso || 'snapshot').replace(
                                          /[^0-9-]+/g,
                                          ''
                                        );
                                        const hashSuffix = blk?.sha256
                                          ? `-${blk.sha256.slice(0, 8)}`
                                          : '';
                                        const filename = `adaptive-ci-${safeTab}-${safeDate}${hashSuffix}.md`;
                                        const blob = new Blob([textSafe], {
                                          type: 'text/markdown;charset=utf-8',
                                        });
                                        const url = URL.createObjectURL(blob);
                                        const link = document.createElement('a');
                                        link.href = url;
                                        link.download = filename;
                                        document.body.appendChild(link);
                                        link.click();
                                        document.body.removeChild(link);
                                        window.setTimeout(() => URL.revokeObjectURL(url), 1000);
                                      } catch {
                                        // restricted download sandbox fallback
                                      }
                                    }}
                                    className="inline-flex items-center gap-1 rounded border border-[#3D3830]/20 bg-[#FDFBF7] px-2 py-0.5 text-[10px] font-medium text-[#3D3830] hover:bg-white cursor-pointer"
                                  >
                                    <Download className="h-3 w-3" /> Download
                                  </button>
                                </>
                              )}
                            </div>
                          </div>
                          <p className="px-3 py-1 bg-[#FAF7F2] border-b border-[#3D3830]/8 text-[9px] font-mono text-[#8B8275]">
                            capturedAt={ie.capturedAtUtcIso} · source={ie.source} · date={ie.targetDateIso} · kind={ie.captureKind}
                          </p>
                          {textSafe ? (
                            <pre className="max-h-96 overflow-auto bg-[#25221E] p-3 font-mono text-[10px] leading-relaxed text-[#F4EFE6] whitespace-pre-wrap break-words">
                              {textSafe}
                            </pre>
                          ) : (
                            <p className="p-3 text-[11px] text-[#8B8275] italic">
                              No content was injected for this block.
                            </p>
                          )}
                        </div>
                      );
                    })()
                  )}
                </div>
              )}
            </div>
          </div>
        )}
      </section>

      {/* Stage 4 — Consultation Inference */}
      <section className="bg-[#FDFBF7]">
        {renderStageHeader(
          'stage4',
          <FileText className="h-3.5 w-3.5" />,
          'Stage 4 · Consultation Inference',
          `${execution.modelUsed || 'No model call'} · ${execution.tokensIn.toLocaleString()} in / ${execution.tokensOut.toLocaleString()} out`,
          <>
            <span
              className={`inline-flex items-center gap-1 rounded-md border px-2 py-0.5 font-mono text-[10px] tabular-nums ${
                execution.reasoningCallsCount === 1
                  ? 'border-[#2D6A4F]/30 bg-[#2D6A4F]/10 text-[#2D6A4F]'
                  : 'border-[#B8965A]/45 bg-[#B8965A]/15 text-[#5C5449]'
              }`}
            >
              {execution.reasoningCallsCount === 1 && <CheckCircle2 className="h-3 w-3" />}
              primary={execution.reasoningCallsCount}
            </span>
            {execution.continuationCallsCount > 0 && (
              <span className="rounded-md border border-[#B8965A]/45 bg-[#B8965A]/15 px-2 py-0.5 font-mono text-[10px] tabular-nums text-[#5C5449]">
                cont={execution.continuationCallsCount}
              </span>
            )}
          </>
        )}

        {openStages.stage4 && (
          <div className="px-4 pb-3.5 pt-1 border-t border-[#3D3830]/8 space-y-2.5">
            <div className="grid gap-2 text-[11px] sm:grid-cols-2 lg:grid-cols-4">
              <div>
                <p className="text-[10px] uppercase tracking-wider text-[#8B8275]">
                  Primary Reasoning Model
                </p>
                <p className="font-mono text-[#3D3830] break-all">
                  {execution.modelUsed || 'None'}
                </p>
              </div>
              <div>
                <p className="text-[10px] uppercase tracking-wider text-[#8B8275]">
                  Inference Call Counts
                </p>
                <p className="font-mono tabular-nums text-[#3D3830]">
                  total={totalInferenceCount} (jev={jevRouting.routingCallsCount}, primary=
                  {execution.reasoningCallsCount}, cont={execution.continuationCallsCount})
                </p>
              </div>
              <div>
                <p className="text-[10px] uppercase tracking-wider text-[#8B8275]">
                  Latency Breakdown
                </p>
                <p className="font-mono tabular-nums text-[#3D3830]">
                  {formatMs(execution.routingLatencyMs)} + {formatMs(execution.reasoningLatencyMs)} ={' '}
                  {formatMs(execution.totalLatencyMs)}
                </p>
              </div>
              <div>
                <p className="text-[10px] uppercase tracking-wider text-[#8B8275]">
                  Cost & Credits
                </p>
                <p className="font-mono tabular-nums text-[#3D3830]">
                  {formatUsd(execution.costUsd)}{' '}
                  <span className="text-[10px] text-[#8B8275]">
                    (
                    {execution.costBasis === 'reported'
                      ? 'measured · reported'
                      : execution.costBasis === 'estimated'
                      ? 'estimated'
                      : 'unavailable'}
                    )
                  </span>{' '}
                  · {execution.creditsCharged} cr
                </p>
              </div>
            </div>

            <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-4 rounded-xl border border-[#3D3830]/10 bg-[#FAF7F2] px-3 py-2 text-[11px]">
              <div>
                <span className="text-[10px] uppercase tracking-wider text-[#8B8275] block">
                  Tokens In
                </span>
                <span className="font-mono tabular-nums text-[#3D3830]">
                  {execution.tokensIn.toLocaleString()}
                </span>
              </div>
              <div>
                <span className="text-[10px] uppercase tracking-wider text-[#8B8275] block">
                  Tokens Out
                </span>
                <span className="font-mono tabular-nums text-[#3D3830]">
                  {execution.tokensOut.toLocaleString()}
                </span>
              </div>
              <div>
                <span className="text-[10px] uppercase tracking-wider text-[#8B8275] block">
                  Cached Tokens
                </span>
                <span className="font-mono tabular-nums text-[#3D3830]">
                  {execution.cachedTokens !== null ? (
                    <>
                      {execution.cachedTokens.toLocaleString()}{' '}
                      <span className="text-[9px] text-[#2D6A4F]">(reported)</span>
                    </>
                  ) : (
                    <span className="text-[#8B8275] italic">unavailable</span>
                  )}
                </span>
              </div>
              <div>
                <span className="text-[10px] uppercase tracking-wider text-[#8B8275] block">
                  Reasoning Tokens
                </span>
                <span className="font-mono tabular-nums text-[#3D3830]">
                  {execution.reasoningTokens !== null ? (
                    <>
                      {execution.reasoningTokens.toLocaleString()}{' '}
                      <span className="text-[9px] text-[#2D6A4F]">(reported)</span>
                    </>
                  ) : (
                    <span className="text-[#8B8275] italic">unavailable</span>
                  )}
                </span>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2 text-[10px] font-mono text-[#5C5449]">
              <span>
                finishReason={execution.finishReason || 'n/a'}
                {execution.nativeFinishReason ? ` (${execution.nativeFinishReason})` : ''}
              </span>
              {typeof execution.maxOutputTokens === 'number' && (
                <span>· maxTokens={execution.maxOutputTokens.toLocaleString()}</span>
              )}
              <span>· blocked={String(execution.blocked)}</span>
              <span>· aborted={String(execution.aborted)}</span>
              <span className={execution.leakIntercepted ? 'text-[#7A3E36] font-semibold' : ''}>
                · leakIntercepted={String(execution.leakIntercepted)}
              </span>
              {execution.reasoningEffortRequested && (
                <span>
                  · reasoning={execution.reasoningEffortRequested}
                  {execution.reasoningPayloadSent ? ` (${JSON.stringify(execution.reasoningPayloadSent)})` : ' (omitted)'}
                </span>
              )}
              {typeof execution.reasoningChars === 'number' && execution.reasoningChars > 0 && (
                <span>· reasoningChars={execution.reasoningChars.toLocaleString()}</span>
              )}
              {execution.reasoningFallbackApplied && (
                <span className="text-[#7A3E36] font-semibold">
                  · reasoningFallback={execution.reasoningFallbackReason || 'applied'}
                </span>
              )}
            </div>
          </div>
        )}
      </section>
    </div>
  );
};
