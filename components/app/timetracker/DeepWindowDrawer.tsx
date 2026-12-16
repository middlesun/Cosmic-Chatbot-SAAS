import React, { useEffect } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Compass,
  Layers,
  Loader2,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
  X,
} from 'lucide-react';
import type {
  IntentLensCatalogItem,
  TimeTrackerDeepInspectResponse,
} from '../../../lib/timeTrackerTypes';

interface DeepWindowDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  isLoading: boolean;
  error: string | null;
  data: TimeTrackerDeepInspectResponse | null;
  targetDateIso: string;
  activeLens: IntentLensCatalogItem | undefined;
  terminology: 'everyday' | 'practitioner';
  isPreviewSimulation: boolean;
}

export const DeepWindowDrawer: React.FC<DeepWindowDrawerProps> = ({
  isOpen,
  onClose,
  isLoading,
  error,
  data,
  targetDateIso,
  activeLens,
  terminology,
  isPreviewSimulation,
}) => {
  useEffect(() => {
    if (!isOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const isPractitioner = terminology === 'practitioner';

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-[#25221E]/45 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
      aria-label="Deep Window Analytical Inspection"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="relative h-full w-full max-w-2xl bg-[#FAF7F2] text-[#3D3830] border-l border-[#3D3830]/15 shadow-2xl flex flex-col overflow-hidden">
        {/* Header */}
        <div className="flex items-start justify-between gap-3 px-5 py-4 border-b border-[#3D3830]/10 bg-[#FDFBF7]">
          <div className="space-y-1 min-w-0">
            <div className="flex items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.12em] text-[#B8965A]">
              <Compass className="h-3.5 w-3.5" />
              <span>
                {isPractitioner
                  ? 'T05 / T06 / T07 / T08 Window Inspection'
                  : 'Deep Timing Window Breakdown'}
              </span>
            </div>
            <h2 className="text-lg font-semibold text-[#3D3830] truncate">
              {activeLens?.label || 'All Areas'} · {targetDateIso}
            </h2>
            {data && (
              <p className="text-xs text-[#5C5449] tabular-nums">
                Domain: {data.domainId.replace('_', ' ')} · Computed deterministically in{' '}
                {data.timingMs.wallMs}ms
              </p>
            )}
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close deep inspection drawer"
            className="min-h-[40px] min-w-[40px] inline-flex items-center justify-center rounded-xl border border-[#3D3830]/12 bg-[#FAF7F2] text-[#5C5449] hover:text-[#3D3830] hover:bg-[#F1ECE3] transition-colors"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto px-5 py-5 space-y-5">
          {isPreviewSimulation ? (
            <div className="rounded-2xl border border-[#B8965A]/30 bg-[#FDFBF7] p-5 space-y-3">
              <div className="flex items-center gap-2 text-sm font-semibold text-[#3D3830]">
                <ShieldAlert className="h-4 w-4 text-[#B8965A]" />
                <span>Live Server Inspection Requires an Active Account Chart</span>
              </div>
              <p className="text-xs text-[#5C5449] leading-relaxed">
                In Preview Mode, Time Tracker runs local intraday NOAA astronomy, Panchang, and
                deterministic multi-horizon timelines cleanly in your browser. Sign in to run full
                server-side T06 Multi-Clock Convergence (LOMO/LOCO), T07 Prerequisite Gates, and
                T08 Adjudication dossiers on your own natal chart.
              </p>
              {activeLens && (
                <div className="rounded-xl border border-[#3D3830]/10 bg-[#FAF7F2] p-3.5 text-xs text-[#5C5449] space-y-1">
                  <div className="font-semibold text-[#3D3830]">
                    Active Lens Practical Guardrail ({activeLens.label})
                  </div>
                  <p>{activeLens.practicalGuardrails.note}</p>
                </div>
              )}
            </div>
          ) : isLoading ? (
            <div className="py-16 flex flex-col items-center justify-center gap-3 text-center">
              <Loader2 className="h-6 w-6 animate-spin text-[#B8965A]" />
              <div className="text-sm font-medium text-[#3D3830]">
                Evaluating {isPractitioner ? 'T06–T08 multi-clock convergence' : 'timing layers'}…
              </div>
              <p className="text-xs text-[#8B8275] max-w-sm">
                Checking domain prerequisites, clock independence, and practical precedence
                guardrails deterministically.
              </p>
            </div>
          ) : error ? (
            <div className="rounded-2xl border border-[#9E4438]/25 bg-[#FDFBF7] p-4 text-xs text-[#7A3E36] flex items-start gap-2.5">
              <AlertTriangle className="h-4 w-4 shrink-0 mt-0.5 text-[#9E4438]" />
              <div>
                <div className="font-semibold">Unable to inspect this window</div>
                <p className="mt-1">{error}</p>
              </div>
            </div>
          ) : data ? (
            <>
              {/* Mandatory Practical Precedence Guardrail */}
              <div className="rounded-2xl border border-[#B8965A]/35 bg-[#FDFBF7] p-4 text-xs text-[#5C5449] space-y-1">
                <div className="flex items-center gap-2 font-semibold text-[#3D3830]">
                  <ShieldCheck className="h-4 w-4 text-[#2D6A4F]" />
                  <span>
                    Practical Safety &amp; Deadline Precedence{' '}
                    {data.practicalGuardrail.urgentActionTakesPrecedence ? '(Active)' : ''}
                  </span>
                </div>
                <p className="leading-relaxed">{data.practicalGuardrail.note}</p>
              </div>

              {/* 1. T05 Domain Posture & Dual Channels */}
              <div className="rounded-2xl border border-[#3D3830]/12 bg-[#FDFBF7] p-4 space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <h3 className="text-xs font-semibold uppercase tracking-[0.12em] text-[#8B8275]">
                    {isPractitioner
                      ? 'T05 Dynamic Domain Posture & Resilience'
                      : 'Domain Conditions & Structure'}
                  </h3>
                  <span className="text-xs font-semibold text-[#3D3830]">
                    {data.t05Domain.natalBaselineStatus.replace(/_/g, ' ')}
                  </span>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs">
                  <div className="rounded-xl bg-[#FAF7F2] border border-[#3D3830]/10 p-2.5">
                    <div className="text-[10px] uppercase tracking-wider text-[#8B8275]">Salience</div>
                    <div className="font-semibold text-[#3D3830] mt-0.5">
                      {data.t05Domain.salienceBand.replace(/_/g, ' ')}
                    </div>
                  </div>
                  <div className="rounded-xl bg-[#FAF7F2] border border-[#3D3830]/10 p-2.5">
                    <div className="text-[10px] uppercase tracking-wider text-[#8B8275]">Density</div>
                    <div className="font-semibold text-[#3D3830] mt-0.5">
                      {data.t05Domain.activationDensityClass}
                    </div>
                  </div>
                  <div className="rounded-xl bg-[#FAF7F2] border border-[#3D3830]/10 p-2.5">
                    <div className="text-[10px] uppercase tracking-wider text-[#8B8275]">Trajectory</div>
                    <div className="font-semibold text-[#3D3830] mt-0.5">
                      {data.t05Domain.trajectoryDirectionTag.replace(/_/g, ' ')}
                    </div>
                  </div>
                  <div className="rounded-xl bg-[#FAF7F2] border border-[#3D3830]/10 p-2.5">
                    <div className="text-[10px] uppercase tracking-wider text-[#8B8275]">Resilience</div>
                    <div className="font-semibold text-[#3D3830] mt-0.5">
                      {data.t05Domain.resilienceClass.replace(/_/g, ' ')}
                    </div>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs">
                  <div className="rounded-xl bg-[#FAF7F2] border border-[#2D6A4F]/25 p-3 space-y-1">
                    <div className="font-semibold text-[#2D6A4F]">
                      {isPractitioner ? 'Support Channel (T_S)' : 'Supportive Drivers'}
                    </div>
                    <p className="text-[#5C5449] leading-relaxed">{data.t05Domain.supportSummary}</p>
                  </div>
                  <div className="rounded-xl bg-[#FAF7F2] border border-[#9E4438]/25 p-3 space-y-1">
                    <div className="font-semibold text-[#9E4438]">
                      {isPractitioner ? 'Constraint Channel (T_C)' : 'Active Friction & Checks'}
                    </div>
                    <p className="text-[#5C5449] leading-relaxed">{data.t05Domain.constraintSummary}</p>
                  </div>
                </div>

                {data.t05Domain.blockedPrerequisites.length > 0 && (
                  <div className="rounded-xl bg-[#FAF7F2] border border-[#9E4438]/20 p-3 text-xs space-y-1">
                    <div className="font-semibold text-[#7A3E36]">Prerequisites &amp; Bottlenecks</div>
                    <ul className="space-y-0.5 text-[#5C5449]">
                      {data.t05Domain.blockedPrerequisites.map((bp) => (
                        <li key={bp}>• {bp}</li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>

              {/* 2. T06 Multi-Clock Convergence & Divergence Ledger */}
              <div className="rounded-2xl border border-[#3D3830]/12 bg-[#FDFBF7] p-4 space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <h3 className="text-xs font-semibold uppercase tracking-[0.12em] text-[#8B8275]">
                    {isPractitioner
                      ? 'T06 Multi-Clock Convergence & LOMO/LOCO'
                      : 'Independent Timing Alignment'}
                  </h3>
                  <span
                    className={`text-xs font-semibold ${
                      data.t06Convergence.independentConfirmationAchieved
                        ? 'text-[#2D6A4F]'
                        : 'text-[#8B6F3E]'
                    }`}
                  >
                    {data.t06Convergence.verdict.replace(/_/g, ' ')}
                  </span>
                </div>

                <div className="grid grid-cols-3 gap-2 text-xs tabular-nums">
                  <div className="rounded-xl bg-[#FAF7F2] border border-[#3D3830]/10 p-2.5">
                    <div className="text-[10px] uppercase tracking-wider text-[#8B8275]">Methods</div>
                    <div className="font-semibold text-[#3D3830] mt-0.5">
                      {data.t06Convergence.rawSupportingMethodCount}
                    </div>
                  </div>
                  <div className="rounded-xl bg-[#FAF7F2] border border-[#3D3830]/10 p-2.5">
                    <div className="text-[10px] uppercase tracking-wider text-[#8B8275]">Clocks</div>
                    <div className="font-semibold text-[#3D3830] mt-0.5">
                      {data.t06Convergence.uniqueSupportingClockCount}
                    </div>
                  </div>
                  <div className="rounded-xl bg-[#FAF7F2] border border-[#3D3830]/10 p-2.5">
                    <div className="text-[10px] uppercase tracking-wider text-[#8B8275]">Lineages</div>
                    <div className="font-semibold text-[#3D3830] mt-0.5">
                      {data.t06Convergence.uniqueSupportingLineageCount}
                    </div>
                  </div>
                </div>

                {data.t06Convergence.supportingWCoreInterval && (
                  <div className="rounded-xl bg-[#FAF7F2] border border-[#B8965A]/30 p-3 text-xs space-y-1 tabular-nums">
                    <div className="font-semibold text-[#3D3830]">
                      {isPractitioner ? 'Robust Core Interval (W_core)' : 'Strongest Overlap Window'}
                    </div>
                    <div className="text-[#5C5449]">
                      {data.t06Convergence.supportingWCoreInterval.startUtcIso.slice(0, 10)} →{' '}
                      {data.t06Convergence.supportingWCoreInterval.endUtcExclusiveIso.slice(0, 10)} (
                      {Math.round(data.t06Convergence.supportingWCoreInterval.durationHours / 24)}d
                      overlap)
                    </div>
                  </div>
                )}

                <div className="text-xs text-[#5C5449] space-y-1">
                  <p>
                    <strong className="text-[#3D3830]">Clock Robustness:</strong>{' '}
                    {data.t06Convergence.locoSummary}
                  </p>
                  {data.t06Convergence.divergences.length > 0 && (
                    <div className="pt-1 space-y-1">
                      <div className="font-semibold text-[#7A3E36]">
                        Preserved Divergences (Never Averaged Away):
                      </div>
                      {data.t06Convergence.divergences.map((div, idx) => (
                        <div key={`${div.familyCode}-${idx}`} className="text-[#5C5449]">
                          • {div.description}
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>

              {/* 3. T07 Event (EPR) vs Deliberate Action (APR) & Candidate Windows */}
              <div className="rounded-2xl border border-[#3D3830]/12 bg-[#FDFBF7] p-4 space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <h3 className="text-xs font-semibold uppercase tracking-[0.12em] text-[#8B8275]">
                    {isPractitioner
                      ? 'T07 Candidate Windows (EPR vs APR & Muhurta)'
                      : 'Action Readiness & Window Options'}
                  </h3>
                  <span className="text-xs font-semibold text-[#2D6A4F]">
                    {data.t07Windows.aprAstrologicalReadiness}
                  </span>
                </div>

                <div className="rounded-xl bg-[#FAF7F2] border border-[#3D3830]/10 p-3 text-xs space-y-1.5">
                  <div className="flex items-center justify-between">
                    <span className="font-semibold text-[#3D3830]">
                      Recommended Posture: {data.t07Windows.aprActionMode.replace(/_/g, ' ')}
                    </span>
                    <span className="text-[11px] text-[#8B8275]">
                      {data.t07Windows.eprMandatoryGatesCleared ? (
                        <span className="inline-flex items-center gap-1 text-[#2D6A4F]">
                          <CheckCircle2 className="h-3 w-3" /> Gates Clear
                        </span>
                      ) : (
                        'Conditional Gates'
                      )}
                    </span>
                  </div>
                  <p className="text-[#5C5449] leading-relaxed">
                    {data.t07Windows.aprRecommendedFocus}
                  </p>
                  <p className="text-[11px] text-[#8B8275]">{data.t07Windows.muhurtaDisclosure}</p>
                </div>

                {data.t07Windows.candidateWindows.length > 0 && (
                  <div className="space-y-2">
                    <div className="text-[11px] font-semibold text-[#3D3830]">
                      Deterministic Candidate Windows
                    </div>
                    {data.t07Windows.candidateWindows.map((win) => (
                      <div
                        key={win.windowId}
                        className="rounded-xl bg-[#FAF7F2] border border-[#3D3830]/10 p-3 text-xs space-y-1"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-semibold text-[#3D3830]">{win.pathwayLabel}</span>
                          <span className="text-[11px] text-[#2D6A4F] tabular-nums">
                            {win.startUtcIso.slice(0, 10)} → {win.endUtcExclusiveIso.slice(0, 10)} (
                            {win.durationDays}d)
                          </span>
                        </div>
                        <div className="text-[11px] text-[#5C5449]">
                          Mode: {win.windowKind.replace(/_/g, ' ')} · Status: {win.qualificationStatus}{' '}
                          · Ladder: {win.activationLadder.replace(/_/g, ' ')}
                        </div>
                      </div>
                    ))}
                  </div>
                )}

                {data.t07Windows.blockedPathways.length > 0 && (
                  <div className="space-y-1.5 text-xs">
                    <div className="text-[11px] font-semibold text-[#7A3E36]">
                      Blocked / Gated Pathways
                    </div>
                    {data.t07Windows.blockedPathways.map((bp, i) => (
                      <div
                        key={`${bp.pathwayLabel}-${i}`}
                        className="rounded-xl bg-[#FAF7F2] border border-[#9E4438]/20 p-2.5 text-[#5C5449]"
                      >
                        <span className="font-medium text-[#3D3830]">{bp.pathwayLabel}:</span>{' '}
                        {bp.note}
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* 4. T08 Adjudication & Entity Lineage */}
              <div className="rounded-2xl border border-[#3D3830]/12 bg-[#FDFBF7] p-4 space-y-2.5 text-xs">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-semibold uppercase tracking-[0.12em] text-[#8B8275] inline-flex items-center gap-1.5">
                    <Layers className="h-3.5 w-3.5 text-[#B8965A]" />
                    {isPractitioner ? 'T08 Adjudication & Epistemic Scope' : 'Reliability & Scope'}
                  </span>
                  <span className="font-semibold text-[#3D3830]">
                    Ceiling: {data.t08Adjudication.precisionCeiling.replace(/_/g, ' ')}
                  </span>
                </div>
                <p className="text-[#5C5449]">
                  Classification:{' '}
                  <strong className="text-[#3D3830]">
                    {data.t08Adjudication.conclusionClass.replace(/_/g, ' ')}
                  </strong>
                  . {data.t08Adjudication.nonPredictiveDisclosure}
                </p>
                {data.t08Adjudication.entityRefs.length > 0 && (
                  <div className="pt-1 text-[11px] text-[#8B8275] tabular-nums break-words">
                    <span className="font-medium text-[#5C5449]">Grounded References: </span>
                    {data.t08Adjudication.entityRefs.join(' · ')}
                  </div>
                )}
              </div>
            </>
          ) : null}
        </div>

        {/* Footer */}
        <div className="px-5 py-3 border-t border-[#3D3830]/10 bg-[#FDFBF7] flex items-center justify-between gap-3 text-[11px] text-[#8B8275]">
          <span className="inline-flex items-center gap-1.5">
            <Sparkles className="h-3.5 w-3.5 text-[#B8965A]" />
            Deterministic Kernel · Zero LLM Fabrication
          </span>
          <button
            type="button"
            onClick={onClose}
            className="min-h-[36px] rounded-xl bg-[#4A453D] hover:bg-[#38342E] px-4 py-1.5 text-xs font-semibold text-[#FAF7F2] transition-colors"
          >
            Done
          </button>
        </div>
      </div>
    </div>
  );
};

export default DeepWindowDrawer;
