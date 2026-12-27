import React, { useState } from 'react';
import {
  AlertTriangle,
  Check,
  CheckCircle2,
  Copy,
  Database,
  Layers,
  ShieldCheck,
  Sparkles,
  XCircle,
} from 'lucide-react';
import type { AppExperienceInspectorTrace } from '../../lib/appIntelligenceTypes';

interface AppIntelligenceInspectorProps {
  trace: AppExperienceInspectorTrace;
}

function statusPillClass(status: string): string {
  switch (status) {
    case 'loaded':
      return 'bg-[#E9F3EC] text-[#265D3B] border-[#C8DEC9]';
    case 'missing':
    case 'error':
    case 'empty':
      return 'bg-[#FAEDE8] text-[#943B2E] border-[#E8C5BA]';
    case 'inactive':
      return 'bg-[#F8EFE2] text-[#8E5B1E] border-[#E4D1B4]';
    default:
      return 'bg-[#F3EEE5] text-[#6E6152] border-[#E5DCCB]';
  }
}

export const AppIntelligenceInspector: React.FC<AppIntelligenceInspectorProps> = ({ trace }) => {
  const [copied, setCopied] = useState(false);

  const handleCopyJson = async () => {
    try {
      await navigator.clipboard.writeText(JSON.stringify(trace, null, 2));
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // Ignore clipboard failure silently
    }
  };

  const runnerLabel =
    trace.runner === 'vedic_experience_gateway_adaptive_ci'
      ? 'Adaptive CI Gateway (Shared Backbone)'
      : trace.runner === 'vedic_experience_gateway_direct_ci'
      ? 'Direct CI Gateway (Shared Backbone)'
      : 'Legacy Mini-App Pipeline';

  return (
    <div className="space-y-4 text-[#2F2821]">
      {/* Header Banner */}
      <div className="flex flex-wrap items-start justify-between gap-3 rounded-xl border border-[#E5DCCB] bg-[#FAF7F2] p-4">
        <div className="min-w-0 space-y-1">
          <div className="flex flex-wrap items-center gap-2">
            <span
              className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${
                trace.sharedBackboneUsed
                  ? 'border-[#C8DEC9] bg-[#E9F3EC] text-[#265D3B]'
                  : 'border-[#E4D1B4] bg-[#F8EFE2] text-[#8E5B1E]'
              }`}
            >
              {trace.sharedBackboneUsed ? (
                <CheckCircle2 className="h-3.5 w-3.5" />
              ) : (
                <AlertTriangle className="h-3.5 w-3.5" />
              )}
              {runnerLabel}
            </span>
            <span className="rounded-full border border-[#E5DCCB] bg-white px-2 py-0.5 text-[11px] font-medium uppercase tracking-wide text-[#6E6152]">
              {trace.astrologyMode}
            </span>
            {trace.cacheHit && (
              <span className="rounded-full border border-[#D8CBB7] bg-[#F3EEE5] px-2 py-0.5 text-[11px] font-medium text-[#5A4D41]">
                Cache Hit
              </span>
            )}
            {trace.blocked && (
              <span className="inline-flex items-center gap-1 rounded-full border border-[#E8C5BA] bg-[#FAEDE8] px-2 py-0.5 text-[11px] font-semibold text-[#943B2E]">
                <XCircle className="h-3 w-3" /> Blocked ({trace.blockedCode || 'ERROR'})
              </span>
            )}
          </div>
          <div className="text-sm font-semibold text-[#2F2821]">
            {trace.appTitle}{' '}
            <span className="font-mono text-xs font-normal text-[#7B6E60]">({trace.appSlug})</span>
          </div>
          <div className="text-[11px] text-[#7B6E60]">
            Trace <span className="font-mono">{trace.traceId}</span> ·{' '}
            {new Date(trace.createdAt).toLocaleString()}
          </div>
        </div>
        <button
          type="button"
          onClick={handleCopyJson}
          className="inline-flex items-center gap-1.5 rounded-lg border border-[#D8CBB7] bg-white px-3 py-1.5 text-xs font-medium text-[#4A3728] transition hover:bg-[#F3EEE5]"
        >
          {copied ? <Check className="h-3.5 w-3.5 text-[#265D3B]" /> : <Copy className="h-3.5 w-3.5" />}
          {copied ? 'Copied JSON' : 'Copy PII-free JSON'}
        </button>
      </div>

      {/* Blocked Alert / Warnings */}
      {trace.blocked && (
        <div className="rounded-xl border border-[#E8C5BA] bg-[#FAEDE8] p-3 text-xs text-[#943B2E]">
          <div className="font-semibold">Execution blocked: {trace.blockedCode}</div>
          {trace.blockedReason && <div className="mt-0.5">{trace.blockedReason}</div>}
        </div>
      )}
      {trace.warnings.length > 0 && (
        <div className="rounded-xl border border-[#E4D1B4] bg-[#F8EFE2] p-3 text-xs text-[#7B4F19]">
          <div className="mb-1 flex items-center gap-1.5 font-semibold">
            <AlertTriangle className="h-3.5 w-3.5" />
            Diagnostics &amp; Warnings ({trace.warnings.length})
          </div>
          <ul className="list-disc space-y-0.5 pl-4">
            {trace.warnings.map((w, idx) => (
              <li key={idx}>{w}</li>
            ))}
          </ul>
        </div>
      )}

      {/* Top Metrics Grid */}
      <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
        {/* CI Evidence Card */}
        <div className="rounded-xl border border-[#E5DCCB] bg-white p-3.5 space-y-2">
          <div className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-[#5A4D41]">
            <Database className="h-3.5 w-3.5 text-[#7E6549]" />
            Chart Intelligence Evidence
          </div>
          <div className="grid grid-cols-2 gap-x-3 gap-y-1.5 text-xs">
            <div className="text-[#7B6E60]">Requested Mode</div>
            <div className="font-mono font-medium">{trace.ciEvidence.requestedRepresentation}</div>
            <div className="text-[#7B6E60]">Resolved Mode</div>
            <div className="font-mono font-medium">{trace.ciEvidence.resolvedRepresentation}</div>
            <div className="text-[#7B6E60]">Natal Loaded</div>
            <div>
              {trace.ciEvidence.natalLoaded ? (
                <span className="font-medium text-[#265D3B]">
                  Yes · {trace.ciEvidence.natalChars.toLocaleString()} chars
                  {trace.ciEvidence.natalTruncated ? ' (TRUNCATED)' : ''}
                </span>
              ) : (
                <span className="text-[#943B2E]">No</span>
              )}
            </div>
            <div className="text-[#7B6E60]">Bundle / Hash</div>
            <div className="font-mono text-[11px]">
              {trace.ciEvidence.natalBundleVersion || '—'} / {trace.ciEvidence.natalHash || '—'}
            </div>
            <div className="text-[#7B6E60]">Temporal CI</div>
            <div>
              {trace.ciEvidence.temporalLoaded ? (
                <span className="font-medium text-[#265D3B]">
                  {trace.ciEvidence.temporalSource || 'loaded'} ·{' '}
                  {trace.ciEvidence.temporalChars.toLocaleString()} chars
                  {trace.ciEvidence.temporalTruncated ? ' (TRUNCATED)' : ''}
                </span>
              ) : trace.ciEvidence.temporalRequested ? (
                <span className="text-[#8E5B1E]">Requested, unavailable</span>
              ) : (
                <span className="text-[#7B6E60]">Off</span>
              )}
            </div>
            <div className="text-[#7B6E60]">Legacy Fallback?</div>
            <div className={trace.ciEvidence.legacyFallbackUsed ? 'font-semibold text-[#943B2E]' : 'text-[#265D3B]'}>
              {trace.ciEvidence.legacyFallbackUsed ? 'Yes' : 'No'}
            </div>
          </div>
          {trace.ciEvidence.fallbackReason && (
            <div className="rounded-lg bg-[#F8EFE2] px-2.5 py-1.5 text-[11px] text-[#7B4F19]">
              {trace.ciEvidence.fallbackReason}
            </div>
          )}
        </div>

        {/* Model, JEV & Output Card */}
        <div className="rounded-xl border border-[#E5DCCB] bg-white p-3.5 space-y-2">
          <div className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-[#5A4D41]">
            <Sparkles className="h-3.5 w-3.5 text-[#7E6549]" />
            Model, JEV &amp; Telemetry
          </div>
          <div className="grid grid-cols-2 gap-x-3 gap-y-1.5 text-xs">
            <div className="text-[#7B6E60]">Model</div>
            <div className="truncate font-mono text-[11px]" title={trace.modelConfig.modelId || ''}>
              {trace.modelConfig.modelId || '—'}
            </div>
            <div className="text-[#7B6E60]">Temp / Effort / Max</div>
            <div className="font-mono text-[11px]">
              {trace.modelConfig.temperature} / {trace.modelConfig.reasoningEffort} /{' '}
              {trace.modelConfig.maxTokens}
            </div>
            <div className="text-[#7B6E60]">Life Context (DKP)</div>
            <div>
              {trace.lifeContext.injected ? (
                <span className="font-medium text-[#265D3B]">
                  Injected ({trace.lifeContext.charCount} chars)
                </span>
              ) : trace.lifeContext.requested ? (
                <span className="text-[#7B6E60]">Requested (empty)</span>
              ) : (
                <span className="text-[#7B6E60]">Off</span>
              )}
            </div>
            <div className="text-[#7B6E60]">JEV Routing</div>
            <div>
              {trace.jevRouting.attempted ? (
                <span className="font-mono text-[11px]">
                  {trace.jevRouting.source} ({trace.jevRouting.latencyMs}ms)
                  {trace.jevRouting.selectedSlugs.length > 0
                    ? ` → ${trace.jevRouting.selectedSlugs.join(', ')}`
                    : ''}
                </span>
              ) : (
                <span className="text-[#7B6E60]">Disabled</span>
              )}
            </div>
            <div className="text-[#7B6E60]">Output / Tokens</div>
            <div className="font-mono text-[11px]">
              {trace.output.textChars.toLocaleString()} ch · {trace.output.tokensIn}/
              {trace.output.tokensOut} tok
              {trace.output.reasoningTokens ? ` (R:${trace.output.reasoningTokens})` : ''}
            </div>
            <div className="text-[#7B6E60]">Latency / Est. Cost</div>
            <div className="font-mono text-[11px]">
              {trace.output.latencyMs}ms ·{' '}
              {trace.output.estimatedCostUsd !== null
                ? `$${trace.output.estimatedCostUsd.toFixed(5)}`
                : '—'}
            </div>
            <div className="text-[#7B6E60]">Finish Reason</div>
            <div className="font-mono text-[11px]">
              {trace.output.finishReason || '—'}
              {trace.output.fallbackBoilerplateUsed ? ' · BOILERPLATE FALLBACK' : ''}
            </div>
          </div>
        </div>
      </div>

      {/* Modifiers Table (zero raw prompt bodies) */}
      <div className="rounded-xl border border-[#E5DCCB] bg-white p-3.5 space-y-2">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-[#5A4D41]">
            <Layers className="h-3.5 w-3.5 text-[#7E6549]" />
            Loaded Prompts &amp; Modifiers ({trace.modifiers.length})
          </div>
          <span className="text-[10px] text-[#8B7D6E]">
            Metadata only — raw prompt bodies are never exposed
          </span>
        </div>
        {trace.modifiers.length === 0 ? (
          <div className="rounded-lg bg-[#FAF7F2] px-3 py-2 text-xs text-[#7B6E60]">
            No `system_prompts` Master/General/Specialist modifiers were loaded on this run.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[540px] text-left text-xs">
              <thead>
                <tr className="border-b border-[#EFE8DC] text-[10px] uppercase tracking-wide text-[#8B7D6E]">
                  <th className="py-1.5 pr-2 font-medium">Role</th>
                  <th className="py-1.5 pr-2 font-medium">Slug</th>
                  <th className="py-1.5 pr-2 font-medium">Status</th>
                  <th className="py-1.5 pr-2 font-medium">Source</th>
                  <th className="py-1.5 pr-2 font-medium">Ver / Hash</th>
                  <th className="py-1.5 text-right font-medium">Chars / ~Tok</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#F5F0E6]">
                {trace.modifiers.map((m, i) => (
                  <tr key={`${m.role}-${m.slug}-${i}`}>
                    <td className="py-1.5 pr-2 font-medium capitalize text-[#4A3728]">{m.role}</td>
                    <td className="py-1.5 pr-2 font-mono text-[11px]">{m.slug}</td>
                    <td className="py-1.5 pr-2">
                      <span
                        className={`inline-block rounded-full border px-2 py-0.5 text-[10px] font-semibold ${statusPillClass(
                          m.status
                        )}`}
                      >
                        {m.status}
                      </span>
                    </td>
                    <td className="py-1.5 pr-2 font-mono text-[11px] text-[#6E6152]">{m.source}</td>
                    <td className="py-1.5 pr-2 font-mono text-[11px] text-[#6E6152]">
                      {m.version || '—'} / {m.contentHash || '—'}
                    </td>
                    <td className="py-1.5 text-right font-mono text-[11px]">
                      {m.charCount.toLocaleString()} / {m.estimatedTokens.toLocaleString()}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Integrity & Guardrails + Prompt Composition */}
      <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
        <div className="rounded-xl border border-[#E5DCCB] bg-white p-3.5 space-y-2">
          <div className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-[#5A4D41]">
            <ShieldCheck className="h-3.5 w-3.5 text-[#7E6549]" />
            Safety &amp; Integrity Checks
          </div>
          <div className="space-y-1 text-xs">
            <div className="flex justify-between">
              <span className="text-[#7B6E60]">Integrity Check Mode</span>
              <span className="font-mono">{trace.output.integrityCheckMode}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-[#7B6E60]">Prompt Leak Guard</span>
              <span className={trace.output.leakGuardTriggered ? 'font-semibold text-[#943B2E]' : 'text-[#265D3B]'}>
                {trace.output.leakGuardTriggered ? 'TRIGGERED (blocked)' : 'Clean'}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-[#7B6E60]">Vedic Prose Sanitizer</span>
              <span className="text-[#4A3728]">
                {trace.output.proseSanitized ? 'Cleaned artifacts' : 'Unchanged'}
              </span>
            </div>
          </div>
          {trace.output.integrityIssues.length > 0 ? (
            <ul className="mt-1 list-disc space-y-0.5 rounded-lg bg-[#F8EFE2] py-1.5 pl-6 pr-2 text-[11px] text-[#7B4F19]">
              {trace.output.integrityIssues.map((issue, i) => (
                <li key={i}>{issue}</li>
              ))}
            </ul>
          ) : (
            <div className="rounded-lg bg-[#E9F3EC] px-2.5 py-1.5 text-[11px] text-[#265D3B]">
              Zero deterministic integrity flags raised.
            </div>
          )}
        </div>

        <div className="rounded-xl border border-[#E5DCCB] bg-white p-3.5 space-y-2">
          <div className="flex items-center justify-between text-xs font-semibold uppercase tracking-wide text-[#5A4D41]">
            <span>Prompt Composition</span>
            <span className="font-mono text-[11px] font-normal text-[#7B6E60]">
              {trace.output.totalSystemChars.toLocaleString()} ch / ~
              {trace.output.totalSystemApproxTokens.toLocaleString()} tok
            </span>
          </div>
          {trace.promptComponents.length === 0 ? (
            <div className="text-xs text-[#7B6E60]">No component breakdown recorded.</div>
          ) : (
            <div className="max-h-44 space-y-1 overflow-y-auto pr-1 text-[11px]">
              {trace.promptComponents.map((c, idx) => (
                <div
                  key={`${c.key}-${idx}`}
                  className="flex items-center justify-between gap-2 rounded-md bg-[#FAF7F2] px-2 py-1"
                >
                  <span className="truncate font-medium text-[#4A3728]" title={c.label}>
                    {c.label}
                  </span>
                  <span className="shrink-0 font-mono text-[#7B6E60]">
                    {c.charCount.toLocaleString()} ch
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
