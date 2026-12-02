import React, { useEffect, useRef, useState } from 'react';
import {
  ArrowUpRight,
  ChevronDown,
  Maximize2,
  Minimize2,
  ShieldAlert,
  X,
} from 'lucide-react';
import AvailabilityStateBadge, { AvailabilityStateBanner } from './AvailabilityStateBadge';
import DualChannelComparator from './DualChannelComparator';
import EpistemicBadgeInline from './EpistemicBadgeInline';
import ModificationLedgerView, { type ModificationFlowEntry } from './ModificationLedgerView';
import {
  capitalizeSentence,
  formatConventionBinding,
  formatEntityRefHeading,
  formatEvidenceCode,
  formatMeasurementState,
  formatMechanismLabel,
  formatSourceDataset,
  formatTrustCeiling,
  humanizeCopyText,
} from './humanizeIntelligence';
import {
  resolvePillarAndView,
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
  isLabMode?: boolean;
  onClose: () => void;
  onInspectEntity: (entityRef: string) => void;
  onCrossNavigate: (
    pillarId: ChartIntelligencePillarId,
    viewId: ChartIntelligenceViewId,
    entityRef?: string
  ) => void;
}

interface DisclosureSectionProps {
  title: string;
  count?: number;
  defaultOpen?: boolean;
  children: React.ReactNode;
}

const DisclosureSection: React.FC<DisclosureSectionProps> = ({
  title,
  count,
  defaultOpen = true,
  children,
}) => {
  const [open, setOpen] = useState(defaultOpen);

  return (
    <section className="rounded-2xl border border-[#DED6C8] bg-[#F7F4EE]/60 overflow-hidden">
      <button
        type="button"
        aria-expanded={open}
        onClick={() => setOpen((prev) => !prev)}
        className="flex w-full items-center justify-between gap-2 bg-[#FDFBF7] px-3.5 py-2.5 text-left hover:bg-[#F7F4EE] transition-colors cursor-pointer"
      >
        <span className="flex items-center gap-2 text-[11px] font-semibold uppercase tracking-wider text-[#716B60]">
          <span>{title}</span>
          {typeof count === 'number' && (
            <span className="font-['DM_Sans','Plus_Jakarta_Sans',sans-serif] tabular-nums text-[#302E29]">
              ({count})
            </span>
          )}
        </span>
        <ChevronDown
          className={`h-3.5 w-3.5 text-[#716B60] transition-transform duration-150 ${
            open ? 'rotate-0' : '-rotate-90'
          }`}
        />
      </button>
      {open && <div className="border-t border-[#DED6C8]/80 p-3.5 space-y-2.5">{children}</div>}
    </section>
  );
};

const ContextualAnalyticalInspector: React.FC<ContextualAnalyticalInspectorProps> = ({
  isOpen,
  loading,
  error,
  activeRef,
  data,
  isLabMode = false,
  onClose,
  onInspectEntity,
  onCrossNavigate,
}) => {
  const touchStartYRef = useRef<number | null>(null);
  const [mobileExpanded, setMobileExpanded] = useState(false);

  useEffect(() => {
    if (!isOpen) {
      setMobileExpanded(false);
      return;
    }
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
    } else if (touchStartYRef.current - endY > 65) {
      setMobileExpanded(true);
    }
    touchStartYRef.current = null;
  };

  const supCount = data?.supportingVsConstraining.supporting.length ?? 0;
  const conCount = data?.supportingVsConstraining.constraining.length ?? 0;

  const modificationEntries: ModificationFlowEntry[] = (data?.modificationTrail || []).map(
    (m, idx) => {
      const ruleLower = String(m.ruleType || '').toLowerCase();
      const mechType: ModificationFlowEntry['mechanismType'] = ruleLower.includes('i06')
        ? 'I06_independent_compensation'
        : ruleLower.includes('i05') || ruleLower.includes('cancel')
        ? 'I05_cancellation'
        : ruleLower.includes('atten')
        ? 'attenuation'
        : 'none';
      return {
        id: `${m.mechanismId}-${idx}`,
        entityLabel: data?.target.label || activeRef || 'Entity',
        mechanismLabel: formatMechanismLabel(m.mechanismId, isLabMode),
        mechanismType: mechType,
        originalCondition: {
          statusLabel: m.preState,
        },
        reinforcementOrCancellation: {
          applied: mechType === 'I05_cancellation',
          ruleLabel: isLabMode
            ? m.ruleType.replace(/_/g, ' ')
            : 'Qualified Cancellation',
          summary:
            mechType === 'I05_cancellation'
              ? humanizeCopyText(m.description, isLabMode)
              : undefined,
        },
        independentCompensation: {
          applied: mechType === 'I06_independent_compensation',
          ruleLabel: isLabMode
            ? m.ruleType.replace(/_/g, ' ')
            : 'Independent Benefic Support',
          summary:
            mechType === 'I06_independent_compensation'
              ? humanizeCopyText(m.description, isLabMode)
              : undefined,
        },
        remainingConstraints: {
          summary:
            mechType === 'attenuation' || mechType === 'none'
              ? humanizeCopyText(m.description, isLabMode)
              : 'Original condition preserved alongside any supportive factors.',
        },
        residualState: {
          statusLabel: m.postState,
        },
      };
    }
  );

  return (
    <div className="fixed inset-0 z-50 flex justify-end items-end md:items-stretch">
      {/* Subtle scrim */}
      <div
        aria-hidden="true"
        onClick={onClose}
        className="fixed inset-0 bg-[#1F2229]/30 backdrop-blur-[1px] transition-opacity"
      />

      {/* Responsive Container: Mobile bottom sheet / full-height panel · Desktop 420px right drawer */}
      <aside
        role="dialog"
        aria-modal="true"
        aria-label="Contextual Analytical Inspector"
        className={`relative z-10 flex w-full flex-col bg-[#FDFBF7] text-[#302E29] shadow-2xl transition-all duration-200 ${
          mobileExpanded
            ? 'h-[100dvh] rounded-none'
            : 'max-h-[90dvh] rounded-t-3xl border-t border-[#DED6C8]'
        } md:h-full md:max-h-full md:w-[420px] md:rounded-none md:border-t-0 md:border-l md:border-[#DED6C8]`}
      >
        {/* Mobile swipe-down drag bar */}
        <div
          onTouchStart={handleTouchStart}
          onTouchEnd={handleTouchEnd}
          className="md:hidden flex justify-center pt-2.5 pb-1 cursor-grab"
        >
          <span className="h-1 w-10 rounded-full bg-[#DED6C8]" />
        </div>

        {/* Inspector Header */}
        <div className="flex items-start justify-between gap-3 border-b border-[#DED6C8] px-4 py-3.5 sm:px-5">
          <div className="min-w-0 flex-1 space-y-1">
            <p className="font-['DM_Sans','Plus_Jakarta_Sans',sans-serif] text-[10.5px] font-semibold uppercase tracking-wider text-[#A68B5E] truncate">
              {formatEntityRefHeading(activeRef, isLabMode)}
            </p>
            <h2 className="ci-display text-xl font-semibold tracking-tight text-[#302E29] leading-snug">
              {data?.target.label || (loading ? 'Loading Insights...' : 'Chart Insights')}
            </h2>
            {data?.target.subtitle && (
              <p className="text-[11.5px] text-[#716B60] leading-relaxed">
                {humanizeCopyText(data.target.subtitle, isLabMode)}
              </p>
            )}
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={() => setMobileExpanded((prev) => !prev)}
              aria-label={mobileExpanded ? 'Collapse sheet height' : 'Expand full height'}
              className="md:hidden inline-flex h-[44px] w-[44px] items-center justify-center rounded-xl border border-[#DED6C8] bg-[#F7F4EE] text-[#716B60] hover:text-[#302E29] cursor-pointer"
            >
              {mobileExpanded ? (
                <Minimize2 className="h-4 w-4" />
              ) : (
                <Maximize2 className="h-4 w-4" />
              )}
            </button>

            <button
              type="button"
              onClick={onClose}
              aria-label="Close contextual analytical inspector"
              className="inline-flex h-[44px] w-[44px] md:h-9 md:w-9 items-center justify-center rounded-xl border border-[#DED6C8] bg-[#F7F4EE] text-[#716B60] hover:border-[#A68B5E] hover:text-[#302E29] transition-colors cursor-pointer"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* Scrollable Progressive-Disclosure Body */}
        <div className="flex-1 overflow-y-auto px-4 py-4 sm:px-5 space-y-3.5 text-xs">
          {loading && (
            <div className="space-y-3 py-6">
              <div className="h-4 w-2/3 animate-pulse rounded bg-[#EBE5DA]" />
              <div className="h-20 w-full animate-pulse rounded-2xl bg-[#EBE5DA]/75" />
              <div className="h-24 w-full animate-pulse rounded-2xl bg-[#EBE5DA]/75" />
            </div>
          )}

          {error && !loading && (
            <AvailabilityStateBanner
              state="failed_retry"
              title="Unable to Inspect Lineage"
              message={error}
              onRetry={activeRef ? () => onInspectEntity(activeRef) : undefined}
              retryLabel="Retry Lineage"
            />
          )}

          {data && !loading && (
            <>
              {/* 1. Plain-English Summary & Epistemic Standing */}
              <DisclosureSection title="1 · Plain-English Summary & Significance" defaultOpen>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <EpistemicBadgeInline envelope={data.epistemic} isLabMode={isLabMode} />
                  <span className="font-['DM_Sans','Plus_Jakarta_Sans',sans-serif] text-[10.5px] font-medium text-[#716B60]">
                    {formatMeasurementState(data.metricDefinition.measurementState, isLabMode)} ·{' '}
                    {formatTrustCeiling(data.metricDefinition.trustCeiling, isLabMode)}
                  </span>
                </div>
                <p className="text-[12.5px] text-[#302E29] leading-relaxed">
                  {humanizeCopyText(data.metricDefinition.summary, isLabMode)}
                </p>
                {data.metricDefinition.conventionBindings.length > 0 && (
                  <p className="text-[11px] text-[#716B60]">
                    Conventions:{' '}
                    {data.metricDefinition.conventionBindings
                      .map((b) => formatConventionBinding(b, isLabMode))
                      .join(' · ')}
                  </p>
                )}
              </DisclosureSection>

              {/* 2. Contributing Dimensions & Observations */}
              <DisclosureSection
                title="2 · Dimensions & Observations"
                count={data.evidenceObservations.length}
                defaultOpen
              >
                {data.evidenceObservations.length === 0 ? (
                  <AvailabilityStateBadge
                    state="evaluated_absent"
                    label="No discrete observations attached"
                  />
                ) : (
                  <div className="space-y-2">
                    {data.evidenceObservations.map((ev) => {
                      const codeLabel = formatEvidenceCode(ev.code, isLabMode);
                      return (
                        <div
                          key={ev.evidenceId}
                          className="rounded-xl border border-[#DED6C8] bg-[#FDFBF7] p-3 space-y-1"
                        >
                          <div className="flex items-start justify-between gap-2">
                            <span className="min-w-0 flex-1 font-semibold text-[#302E29] leading-snug">
                              {ev.label}
                            </span>
                            {codeLabel && (
                              <span className="font-['DM_Sans','Plus_Jakarta_Sans',sans-serif] tabular-nums text-[10.5px] font-semibold text-[#A68B5E] shrink-0">
                                {codeLabel}
                              </span>
                            )}
                          </div>
                          <p className="text-[#302E29]/85 leading-relaxed">
                            {capitalizeSentence(humanizeCopyText(ev.valueSummary, isLabMode))}
                          </p>
                          <p className="font-['DM_Sans','Plus_Jakarta_Sans',sans-serif] text-[10.5px] text-[#716B60]">
                            Source: {formatSourceDataset(ev.sourceDataset, isLabMode)} ·{' '}
                            {formatTrustCeiling(ev.trust, isLabMode)}
                          </p>
                        </div>
                      );
                    })}
                  </div>
                )}
              </DisclosureSection>

              {/* 3. Supporting vs Constraining Evidence */}
              <DisclosureSection
                title="3 · Supporting vs. Constraining Evidence"
                count={supCount + conCount}
                defaultOpen
              >
                <DualChannelComparator
                  mode="support_constraint"
                  supportValue={supCount}
                  supportLabel="Supporting Signals"
                  constraintValue={conCount}
                  constraintLabel="Constraining Factors"
                  isLabMode={isLabMode}
                />

                {supCount > 0 && (
                  <div className="space-y-1.5">
                    {data.supportingVsConstraining.supporting.map((s, idx) => (
                      <div
                        key={idx}
                        className="rounded-xl border border-[#477D64]/25 bg-[#477D64]/[0.05] px-3 py-2"
                      >
                        <p className="font-semibold text-[#477D64]">✓ {s.label}</p>
                        <p className="mt-0.5 text-[#716B60]">{humanizeCopyText(s.detail, isLabMode)}</p>
                      </div>
                    ))}
                  </div>
                )}

                {conCount > 0 && (
                  <div className="space-y-1.5">
                    {data.supportingVsConstraining.constraining.map((c, idx) => (
                      <div
                        key={idx}
                        className="rounded-xl border border-[#C47C6E]/35 bg-[#C47C6E]/[0.06] px-3 py-2"
                      >
                        <p className="font-semibold text-[#A65349]">− {c.label}</p>
                        <p className="mt-0.5 text-[#716B60]">{humanizeCopyText(c.detail, isLabMode)}</p>
                      </div>
                    ))}
                  </div>
                )}
              </DisclosureSection>

              {/* 4. Modification Ledger */}
              <DisclosureSection
                title="4 · Modification & Residual Trail"
                count={modificationEntries.length}
                defaultOpen={modificationEntries.length > 0}
              >
                <ModificationLedgerView
                  entries={modificationEntries}
                  compact
                  isLabMode={isLabMode}
                  emptyMessage="No cancellation, attenuation, or independent compensation trails apply to this element."
                />
              </DisclosureSection>

              {/* 5. Calculation Conventions & Limitations */}
              <DisclosureSection
                title="5 · Calculation Conventions & Limitations"
                defaultOpen={
                  data.dependabilityAndCaveats.issuesTriggered.length > 0 ||
                  (isLabMode && data.dependabilityAndCaveats.oarRefs.length > 0)
                }
              >
                <div className="rounded-xl border border-[#DED6C8] bg-[#FDFBF7] p-3 space-y-1.5">
                  <p className="font-['DM_Sans','Plus_Jakarta_Sans',sans-serif] tabular-nums text-[11px] font-semibold text-[#302E29]">
                    {isLabMode
                      ? `Scale: ${data.mathematicalScaleRules.scaleRange}`
                      : 'How Factors Are Measured'}
                  </p>
                  <p className="text-[#716B60] leading-relaxed">
                    <span className="font-semibold text-[#302E29]">Independent Factors Preserved:</span>{' '}
                    {isLabMode
                      ? data.mathematicalScaleRules.compositeNote
                      : 'Each astrological factor is kept on its own axis rather than blended into a single generic score.'}
                  </p>
                  {data.mathematicalScaleRules.guardRules.map((rule, i) => (
                    <p key={i} className="text-[11px] text-[#716B60] leading-relaxed">
                      • {humanizeCopyText(rule, isLabMode)}
                    </p>
                  ))}
                </div>

                <div className="rounded-xl border border-[#B99A53]/30 bg-[#B99A53]/[0.07] p-3 space-y-1.5">
                  {data.dependabilityAndCaveats.issuesTriggered.length === 0 &&
                  data.dependabilityAndCaveats.sensitivityNotes.length === 0 ? (
                    <p className="text-[#716B60]">No birth-data or boundary warnings triggered.</p>
                  ) : (
                    <>
                      {data.dependabilityAndCaveats.issuesTriggered.map((iss, i) => (
                        <p key={`iss-${i}`} className="flex items-start gap-1.5 text-[#302E29]">
                          <ShieldAlert className="h-3.5 w-3.5 text-[#B99A53] shrink-0 mt-0.5" />
                          <span className="min-w-0 flex-1 leading-relaxed">
                            {humanizeCopyText(iss, isLabMode)}
                          </span>
                        </p>
                      ))}
                      {data.dependabilityAndCaveats.sensitivityNotes.map((note, i) => (
                        <p key={`sens-${i}`} className="text-[#716B60] leading-relaxed">
                          • {humanizeCopyText(note, isLabMode)}
                        </p>
                      ))}
                    </>
                  )}
                  {isLabMode && data.dependabilityAndCaveats.oarRefs.length > 0 && (
                    <div className="flex flex-wrap items-center gap-1.5 pt-1.5">
                      <span className="font-['DM_Sans','Plus_Jakarta_Sans',sans-serif] text-[10.5px] font-medium text-[#716B60]">
                        Diagnostic Refs:
                      </span>
                      {data.dependabilityAndCaveats.oarRefs.map((ref) => (
                        <button
                          key={ref}
                          type="button"
                          onClick={() => onInspectEntity(ref.startsWith('oar:') ? ref : `oar:${ref}`)}
                          className="inline-flex items-center rounded-md border border-dashed border-[#5D3A58]/50 bg-[#F6EEF4] px-1.5 py-0.5 font-['DM_Sans','Plus_Jakarta_Sans',sans-serif] tabular-nums text-[10.5px] font-medium text-[#5D3A58] hover:border-[#5D3A58] transition-colors cursor-pointer"
                        >
                          {ref}
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              </DisclosureSection>

              {/* 6. Cross-Navigation Links (Normalized to 16-Category Taxonomy) */}
              {data.crossLinks.length > 0 && (
                <section className="space-y-2 pt-1 pb-4">
                  <h3 className="text-[11px] font-semibold uppercase tracking-wider text-[#716B60]">
                    6 · Related Analytical Destinations
                  </h3>
                  <div className="grid grid-cols-1 gap-2">
                    {data.crossLinks.map((link, idx) => {
                      const fallbackRoute = sliceKeyToRoute(
                        link.view as ChartIntelligenceSliceKey
                      );
                      const resolved = resolvePillarAndView(
                        link.pillar || fallbackRoute.pillar,
                        link.view || fallbackRoute.view
                      );

                      return (
                        <button
                          key={idx}
                          type="button"
                          onClick={() => {
                            onCrossNavigate(resolved.pillar.id, resolved.view.id, link.entityRef);
                            if (link.entityRef) {
                              onInspectEntity(link.entityRef);
                            }
                          }}
                          className="flex min-h-[42px] items-center justify-between gap-2 rounded-xl border border-[#DED6C8] bg-[#FDFBF7] px-3 py-2 text-left hover:border-[#A68B5E] hover:bg-[#E9DDC7]/35 transition-colors cursor-pointer"
                        >
                          <div className="min-w-0">
                            <p className="text-xs font-semibold text-[#302E29] truncate">
                              {link.label || resolved.view.label}
                            </p>
                            <p className="text-[10.5px] text-[#716B60] truncate">
                              {resolved.pillar.label} / {resolved.view.label}
                            </p>
                          </div>
                          <ArrowUpRight className="h-3.5 w-3.5 text-[#A68B5E] shrink-0" />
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
