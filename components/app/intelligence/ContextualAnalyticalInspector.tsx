import React, { useEffect, useRef } from 'react';
import { ArrowUpRight, ShieldAlert, X } from 'lucide-react';
import DualChannelComparator from './DualChannelComparator';
import EpistemicBadgeInline from './EpistemicBadgeInline';
import {
  sliceKeyToRoute,
  type ChartIntelligencePillarId,
  type ChartIntelligenceSliceKey,
  type ChartIntelligenceViewId,
  type LineageInspectionPayloadClient,
} from './intelligenceTypes';

export interface ContextualAnalyticalInspectorProps {
  isOpen: boolean;
  loading: boolean;
  error: string | null;
  activeRef: string | null;
  data: LineageInspectionPayloadClient | null;
  onClose: () => void;
  onInspectEntity: (entityRef: string) => void;
  onCrossNavigate: (
    pillarId: ChartIntelligencePillarId,
    viewId: ChartIntelligenceViewId,
    entityRef?: string
  ) => void;
}

const ContextualAnalyticalInspector: React.FC<ContextualAnalyticalInspectorProps> = ({
  isOpen,
  loading,
  error,
  activeRef,
  data,
  onClose,
  onInspectEntity,
  onCrossNavigate,
}) => {
  const touchStartYRef = useRef<number | null>(null);

  useEffect(() => {
    if (!isOpen) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const handleTouchStart = (e: React.TouchEvent<HTMLDivElement>) => {
    touchStartYRef.current = e.touches[0]?.clientY ?? null;
  };

  const handleTouchEnd = (e: React.TouchEvent<HTMLDivElement>) => {
    if (touchStartYRef.current === null) return;
    const endY = e.changedTouches[0]?.clientY ?? touchStartYRef.current;
    if (endY - touchStartYRef.current > 75) {
      onClose();
    }
    touchStartYRef.current = null;
  };

  const supCount = data?.supportingVsConstraining.supporting.length ?? 0;
  const conCount = data?.supportingVsConstraining.constraining.length ?? 0;

  return (
    <div className="fixed inset-0 z-50 flex justify-end items-end md:items-stretch">
      {/* Subtle scrim */}
      <div
        aria-hidden="true"
        onClick={onClose}
        className="fixed inset-0 bg-[#1F2229]/30 backdrop-blur-[1px] transition-opacity"
      />

      {/* Responsive Container: Mobile full-height bottom sheet / Desktop 360px right slide-over */}
      <aside
        role="dialog"
        aria-modal="true"
        aria-label="Contextual Analytical Inspector"
        className="relative z-10 flex w-full flex-col bg-[#FDFBF7] text-[#3D3830] shadow-2xl max-h-[90dvh] rounded-t-3xl border-t border-[#3D3830]/15 md:h-full md:max-h-full md:w-[360px] md:rounded-none md:border-t-0 md:border-l md:border-[#3D3830]/15"
      >
        {/* Mobile swipe-down drag bar */}
        <div
          onTouchStart={handleTouchStart}
          onTouchEnd={handleTouchEnd}
          className="md:hidden flex justify-center pt-2.5 pb-1 cursor-grab"
        >
          <span className="h-1 w-10 rounded-full bg-[#3D3830]/20" />
        </div>

        {/* Inspector Header */}
        <div className="flex items-start justify-between gap-3 border-b border-[#3D3830]/12 px-4 py-3.5 sm:px-5">
          <div className="min-w-0 space-y-1">
            <p className="font-['JetBrains_Mono',monospace] text-[10px] uppercase tracking-wider text-[#8B7355] truncate">
              Contextual Inspector · {activeRef || 'Entity'}
            </p>
            <h2 className="font-['Cormorant_Garamond',serif] text-2xl font-medium text-[#3D3830] truncate">
              {data?.target.label || (loading ? 'Resolving Lineage...' : 'Analytical Trace')}
            </h2>
            {data?.target.subtitle && (
              <p className="text-[11px] text-[#8B8275] leading-snug">{data.target.subtitle}</p>
            )}
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close contextual analytical inspector"
            className="inline-flex h-[44px] w-[44px] md:h-9 md:w-9 shrink-0 items-center justify-center rounded-xl border border-[#3D3830]/12 bg-[#FAF7F2] text-[#5C5449] hover:border-[#3D3830]/35 hover:text-[#3D3830] transition-colors cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Scrollable 6-Section Lineage Body */}
        <div className="flex-1 overflow-y-auto px-4 py-4 sm:px-5 space-y-5 text-xs">
          {loading && (
            <div className="space-y-3 py-6">
              <div className="h-4 w-2/3 animate-pulse rounded bg-[#EAE3D7]" />
              <div className="h-20 w-full animate-pulse rounded-2xl bg-[#F1ECE3]" />
              <div className="h-24 w-full animate-pulse rounded-2xl bg-[#F1ECE3]" />
            </div>
          )}

          {error && !loading && (
            <div className="rounded-2xl border border-[#7A3E36]/25 bg-[#7A3E36]/[0.05] p-4 text-[#7A3E36]">
              <p className="font-medium">Unable to inspect lineage</p>
              <p className="mt-1 text-[#5C5449]">{error}</p>
            </div>
          )}

          {data && !loading && (
            <>
              {/* 1. Metric Definition & Epistemic Badge */}
              <section className="space-y-2">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h3 className="text-[11px] font-semibold uppercase tracking-wider text-[#8B8275]">
                    1 · Metric Definition & Epistemics
                  </h3>
                </div>
                <EpistemicBadgeInline envelope={data.epistemic} />
                <div className="rounded-2xl border border-[#3D3830]/10 bg-[#FAF7F2] p-3.5 space-y-2">
                  <p className="text-[#3D3830] leading-relaxed">{data.metricDefinition.summary}</p>
                  <div className="flex flex-wrap gap-x-3 gap-y-1 font-['JetBrains_Mono',monospace] text-[10px] text-[#8B8275]">
                    <span>State: {data.metricDefinition.measurementState}</span>
                    <span>·</span>
                    <span>Ceiling: {data.metricDefinition.trustCeiling}</span>
                  </div>
                  {data.metricDefinition.conventionBindings.length > 0 && (
                    <p className="text-[11px] text-[#5C5449]">
                      Bindings: {data.metricDefinition.conventionBindings.join(' · ')}
                    </p>
                  )}
                </div>
              </section>

              {/* 2. Contributing Observations & Provenance */}
              <section className="space-y-2">
                <h3 className="text-[11px] font-semibold uppercase tracking-wider text-[#8B8275]">
                  2 · Observations & Provenance ({data.evidenceObservations.length})
                </h3>
                {data.evidenceObservations.length === 0 ? (
                  <p className="text-[#8B8275]">No discrete observation records attached.</p>
                ) : (
                  <div className="space-y-2">
                    {data.evidenceObservations.map((ev) => (
                      <div
                        key={ev.evidenceId}
                        className="rounded-2xl border border-[#3D3830]/10 bg-[#FAF7F2] p-3 space-y-1"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-medium text-[#3D3830]">{ev.label}</span>
                          <span className="font-['JetBrains_Mono',monospace] text-[10px] text-[#8B7355] shrink-0">
                            {ev.code}
                          </span>
                        </div>
                        <p className="text-[#5C5449] leading-snug">{ev.valueSummary}</p>
                        <p className="font-['JetBrains_Mono',monospace] text-[10px] text-[#8B8275]">
                          Source: {ev.sourceDataset} · {ev.trust}
                        </p>
                      </div>
                    ))}
                  </div>
                )}
              </section>

              {/* 3. Supporting vs Constraining & Modification Trail (I05 vs I06) */}
              <section className="space-y-2.5">
                <h3 className="text-[11px] font-semibold uppercase tracking-wider text-[#8B8275]">
                  3 · Dual Channels & Modifications
                </h3>
                <DualChannelComparator
                  mode="support_constraint"
                  supportValue={supCount}
                  supportLabel="Supporting Observations"
                  constraintValue={conCount}
                  constraintLabel="Constraining Factors"
                />

                {supCount > 0 && (
                  <div className="space-y-1.5">
                    {data.supportingVsConstraining.supporting.map((s, idx) => (
                      <div
                        key={idx}
                        className="rounded-xl border border-[#2D6A4F]/20 bg-[#2D6A4F]/[0.04] px-3 py-2"
                      >
                        <p className="font-medium text-[#2D6A4F]">✓ {s.label}</p>
                        <p className="mt-0.5 text-[#5C5449]">{s.detail}</p>
                      </div>
                    ))}
                  </div>
                )}

                {conCount > 0 && (
                  <div className="space-y-1.5">
                    {data.supportingVsConstraining.constraining.map((c, idx) => (
                      <div
                        key={idx}
                        className="rounded-xl border border-[#7A3E36]/20 bg-[#7A3E36]/[0.04] px-3 py-2"
                      >
                        <p className="font-medium text-[#7A3E36]">− {c.label}</p>
                        <p className="mt-0.5 text-[#5C5449]">{c.detail}</p>
                      </div>
                    ))}
                  </div>
                )}

                {data.modificationTrail.length > 0 && (
                  <div className="space-y-1.5 pt-1">
                    {data.modificationTrail.map((m, idx) => (
                      <div
                        key={idx}
                        className="rounded-xl border border-[#3D3830]/10 bg-[#FAF7F2] p-2.5 space-y-1"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-medium text-[#3D3830]">{m.mechanismId}</span>
                          <span className="font-['JetBrains_Mono',monospace] text-[10px] text-[#8B7355]">
                            {m.ruleType.replace(/_/g, ' ')}
                          </span>
                        </div>
                        <p className="text-[#5C5449]">{m.description}</p>
                        <p className="font-['JetBrains_Mono',monospace] text-[10px] text-[#8B8275]">
                          {m.preState} → {m.postState}
                        </p>
                      </div>
                    ))}
                  </div>
                )}
              </section>

              {/* 4. Mathematical & Scale Rules */}
              <section className="space-y-2">
                <h3 className="text-[11px] font-semibold uppercase tracking-wider text-[#8B8275]">
                  4 · Mathematical & Non-Collapse Rules
                </h3>
                <div className="rounded-2xl border border-[#3D3830]/10 bg-[#FAF7F2] p-3 space-y-1.5">
                  <p className="font-['JetBrains_Mono',monospace] text-[11px] text-[#3D3830]">
                    Scale: {data.mathematicalScaleRules.scaleRange}
                  </p>
                  <p className="text-[#5C5449]">
                    Composite Authorized:{' '}
                    <span className="font-['JetBrains_Mono',monospace] font-medium text-[#7A3E36]">
                      false
                    </span>{' '}
                    — {data.mathematicalScaleRules.compositeNote}
                  </p>
                  {data.mathematicalScaleRules.guardRules.map((rule, i) => (
                    <p key={i} className="text-[11px] text-[#8B8275]">
                      • {rule}
                    </p>
                  ))}
                </div>
              </section>

              {/* 5. Dependability Lineage & Caveats */}
              <section className="space-y-2">
                <h3 className="text-[11px] font-semibold uppercase tracking-wider text-[#8B8275]">
                  5 · Dependability Lineage & Caveats
                </h3>
                <div className="rounded-2xl border border-[#B8965A]/25 bg-[#F7F0E2]/60 p-3 space-y-1.5">
                  {data.dependabilityAndCaveats.issuesTriggered.length === 0 &&
                  data.dependabilityAndCaveats.sensitivityNotes.length === 0 ? (
                    <p className="text-[#5C5449]">No dependency warnings triggered.</p>
                  ) : (
                    <>
                      {data.dependabilityAndCaveats.issuesTriggered.map((iss, i) => (
                        <p key={`iss-${i}`} className="flex items-start gap-1.5 text-[#3D3830]">
                          <ShieldAlert className="h-3.5 w-3.5 text-[#B8965A] shrink-0 mt-0.5" />
                          <span>{iss}</span>
                        </p>
                      ))}
                      {data.dependabilityAndCaveats.sensitivityNotes.map((note, i) => (
                        <p key={`sens-${i}`} className="text-[#5C5449]">
                          • {note}
                        </p>
                      ))}
                    </>
                  )}
                  {data.dependabilityAndCaveats.oarRefs.length > 0 && (
                    <div className="flex flex-wrap items-center gap-1.5 pt-1.5">
                      <span className="font-['JetBrains_Mono',monospace] text-[10px] text-[#8B8275]">
                        OAR Refs:
                      </span>
                      {data.dependabilityAndCaveats.oarRefs.map((ref) => (
                        <button
                          key={ref}
                          type="button"
                          onClick={() => onInspectEntity(ref.startsWith('oar:') ? ref : `oar:${ref}`)}
                          className="inline-flex items-center rounded-md border border-dashed border-[#5D3A58]/50 bg-[#F6EEF4] px-1.5 py-0.5 font-['JetBrains_Mono',monospace] text-[10px] font-medium text-[#5D3A58] hover:border-[#5D3A58] transition-colors cursor-pointer whitespace-nowrap shrink-0"
                        >
                          {ref}
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              </section>

              {/* 6. Cross-Navigation Links */}
              {data.crossLinks.length > 0 && (
                <section className="space-y-2 pb-4">
                  <h3 className="text-[11px] font-semibold uppercase tracking-wider text-[#8B8275]">
                    6 · Cross-Navigation
                  </h3>
                  <div className="flex flex-wrap gap-2">
                    {data.crossLinks.map((link, idx) => {
                      const fallbackRoute = sliceKeyToRoute(link.view as ChartIntelligenceSliceKey);
                      const pillarId = (link.pillar || fallbackRoute.pillar) as ChartIntelligencePillarId;
                      const viewId = (
                        link.view === 'yogas_doshas'
                          ? 'yogas-doshas'
                          : link.view === 'overview'
                          ? 'synthesis'
                          : link.view === 'structural'
                          ? 'criticality'
                          : link.view === 'deliverability'
                          ? 'pathways'
                          : link.view === 'temporal'
                          ? 'clocks'
                          : link.view || fallbackRoute.view
                      ) as ChartIntelligenceViewId;

                      return (
                        <button
                          key={idx}
                          type="button"
                          onClick={() => {
                            onCrossNavigate(pillarId, viewId, link.entityRef);
                            if (link.entityRef) {
                              onInspectEntity(link.entityRef);
                            }
                          }}
                          className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl border border-[#3D3830]/15 bg-[#FAF7F2] px-3 py-1.5 text-xs font-medium text-[#3D3830] hover:border-[#4A453D] hover:bg-[#F1ECE3] transition-colors cursor-pointer"
                        >
                          <span>{link.label}</span>
                          <ArrowUpRight className="h-3.5 w-3.5 text-[#8B7355]" />
                        </button>
                      );
                    })}
                  </div>
                </section>
              )}
            </>
          )}
        </div>
      </aside>
    </div>
  );
};

export default ContextualAnalyticalInspector;
