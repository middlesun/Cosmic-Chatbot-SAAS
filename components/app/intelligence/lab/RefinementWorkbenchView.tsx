import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowUpRight,
  CheckCircle2,
  FlaskConical,
  GitCompareArrows,
  Loader2,
  ShieldAlert,
  SlidersHorizontal,
  XCircle,
} from 'lucide-react';
import { useIntelligence } from '../IntelligenceContext';
import { CI_OBSIDIAN } from '../intelligenceDesignTokens';
import type {
  IntelligenceViewDef,
  LabProviderDiffReportClient,
  OarDiagnosticProbeClient,
  ZeroVsNullAuditClient,
} from '../intelligenceTypes';
import { SlidingSegmentedControl } from '../ui/SlidingSegmentedControl';
import { LabExpTag } from './LabComparisonColumn';
import { LabOarDiagnosticPin } from './LabOarDiagnosticPin';

type AnyRec = Record<string, unknown>;
type LabRefinementTab = 'oar' | 'mathematical-refinement' | 'provider-diff';

function asRec(val: unknown): AnyRec {
  return val && typeof val === 'object' && !Array.isArray(val) ? (val as AnyRec) : {};
}

function asArr<T = AnyRec>(val: unknown): T[] {
  return Array.isArray(val) ? (val as T[]) : [];
}

const SEVERITY_BADGE: Record<
  OarDiagnosticProbeClient['severity'],
  { label: string; className: string }
> = {
  active_on_chart: {
    label: 'Active on Chart',
    className: 'border-[#5D3A58]/50 bg-[#F6EEF4] text-[#5D3A58]',
  },
  blocked_missing_inputs: {
    label: 'Blocked / Missing Inputs',
    className: 'border-[#9E4438]/35 bg-[#9E4438]/[0.08] text-[#9E4438]',
  },
  informational: {
    label: 'Informational / Dormant',
    className: 'border-[#3D3830]/20 bg-[#F1ECE3] text-[#5C5449]',
  },
};

function resolveInitialTab(dest?: IntelligenceViewDef): LabRefinementTab {
  if (dest?.defaultTab === 'provider-diff' || dest?.id === 'provider-comparison') {
    return 'provider-diff';
  }
  if (dest?.id === 'mathematical-refinement') {
    return 'mathematical-refinement';
  }
  return 'oar';
}

export const RefinementWorkbenchView: React.FC<{
  destination?: IntelligenceViewDef;
  data: AnyRec;
  onInspectEntity: (entityRef: string) => void;
}> = ({ destination, data, onInspectEntity }) => {
  const { runLabProviderDiff } = useIntelligence();
  const oarDiagnostics = asArr<OarDiagnosticProbeClient>(data.oarDiagnostics);
  const canonicalIssues = asArr<AnyRec>(data.canonicalStrengthIssues);
  const zeroVsNullAudits = asArr<ZeroVsNullAuditClient>(data.zeroVsNullAudits);
  const carryForwardRegister = asArr<AnyRec>(data.carryForwardRegister);
  const modelApprovalRegister = asArr<AnyRec>(data.modelApprovalRegister);
  const calSummary = asRec(data.calibrationSummary);
  const phiSensitivity = asArr<AnyRec>(calSummary.phiSensitivity);
  const houseSensitivity = asArr<AnyRec>(calSummary.houseSensitivity);

  const [activeTab, setActiveTab] = useState<LabRefinementTab>(() => resolveInitialTab(destination));
  const [severityFilter, setSeverityFilter] = useState<
    'all' | 'active_on_chart' | 'blocked_missing_inputs' | 'informational'
  >('all');
  const [diffLoading, setDiffLoading] = useState<boolean>(false);
  const [diffError, setDiffError] = useState<string | null>(null);
  const [providerDiff, setProviderDiff] = useState<LabProviderDiffReportClient | null>(null);

  useEffect(() => {
    setActiveTab(resolveInitialTab(destination));
  }, [destination]);

  const counts = useMemo(() => {
    let active = 0;
    let blocked = 0;
    let info = 0;
    for (const o of oarDiagnostics) {
      if (o.severity === 'active_on_chart') active++;
      else if (o.severity === 'blocked_missing_inputs') blocked++;
      else info++;
    }
    return { active, blocked, info };
  }, [oarDiagnostics]);

  const filteredOars = useMemo(() => {
    if (severityFilter === 'all') return oarDiagnostics;
    return oarDiagnostics.filter((o) => o.severity === severityFilter);
  }, [oarDiagnostics, severityFilter]);

  const handleRunProviderDiff = async () => {
    setDiffLoading(true);
    setDiffError(null);
    try {
      const report = await runLabProviderDiff();
      setProviderDiff(report);
    } catch (err) {
      setDiffError(err instanceof Error ? err.message : 'Unable to run offline provider diff.');
    } finally {
      setDiffLoading(false);
    }
  };

  return (
    <div className="ci-cq min-w-0 space-y-6">
      {/* Header Banner */}
      <div className="rounded-3xl border border-dashed border-[#5D3A58]/60 bg-[#F6EEF4] ci-cq-card-pad ci-cq-split-header text-xs text-[#5D3A58]">
        <div className="ci-cq-split-header-main space-y-1.5">
          <div className="flex flex-wrap items-center gap-2">
            <LabExpTag label="ADMIN LAB · QUARANTINED" />
            <span className="font-semibold uppercase tracking-wider text-[11px]">
              Refinement &amp; Calibration Workbench ({String(data.registerVersion || 'DEV08-A')})
            </span>
          </div>
          <p className="text-[#5D3A58]/90 leading-relaxed max-w-3xl">
            Evaluates live sensitivity probes across <code className="ci-num font-semibold">OAR-01</code>–
            <code className="ci-num font-semibold">OAR-10</code>, zero-vs-null structural audits, mathematical floor calibration deltas, and zero-API-call Canonical Strength vs AstroWay / FreeAstroAPI / Legacy reconciliation.
          </p>
        </div>

        <div className="ci-cq-split-header-actions flex flex-wrap gap-2 ci-num tabular-nums text-[11px] shrink-0">
          <span className="rounded-xl border border-[#5D3A58]/40 bg-[#FDFBF7] px-3 py-1.5">
            Active OAR: <strong>{counts.active}</strong>
          </span>
          <span className="rounded-xl border border-[#9E4438]/30 bg-[#FDFBF7] px-3 py-1.5 text-[#9E4438]">
            Blocked: <strong>{counts.blocked}</strong>
          </span>
          <span className="rounded-xl border border-[#3D3830]/15 bg-[#FDFBF7] px-3 py-1.5 text-[#5C5449]">
            Audits: <strong>{zeroVsNullAudits.length}</strong>
          </span>
        </div>
      </div>

      {/* Sub-navigation Tabs */}
      <div className="max-w-full min-w-0">
        <SlidingSegmentedControl
          items={[
            { id: 'oar', label: `OAR-01..10 Issues (${oarDiagnostics.length})` },
            { id: 'mathematical-refinement', label: 'Math Refinements & Zero-vs-Null' },
            { id: 'provider-diff', label: 'Cross-Provider Diff' },
          ]}
          activeId={activeTab}
          onChange={(id) => setActiveTab(id as LabRefinementTab)}
          size="md"
          variant="oat-bar"
          layout="scroll"
          shape="pill"
          ariaLabel="Refinement workbench sections"
          className="max-w-full"
        />
      </div>

      {/* TAB 1: OAR-01..10 ISSUES */}
      {activeTab === 'oar' && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h3 className="ci-display ci-cq-title-xl font-medium text-[#3D3830]">
              Open Analytical Refinements (OAR-01..OAR-10)
            </h3>
            <SlidingSegmentedControl
              items={[
                { id: 'all', label: `All (${oarDiagnostics.length})` },
                { id: 'active_on_chart', label: `Active (${counts.active})` },
                { id: 'blocked_missing_inputs', label: `Blocked (${counts.blocked})` },
                { id: 'informational', label: `Dormant (${counts.info})` },
              ]}
              activeId={severityFilter}
              onChange={(id) =>
                setSeverityFilter(
                  id as 'all' | 'active_on_chart' | 'blocked_missing_inputs' | 'informational'
                )
              }
              size="sm"
              variant="oat-bar"
              layout="scroll"
              shape="pill"
              ariaLabel="Filter OAR diagnostics by severity"
              className="max-w-full"
            />
          </div>

          <div className="ci-cq-grid-2 gap-4 text-xs">
            {filteredOars.map((oar) => {
              const sev = SEVERITY_BADGE[oar.severity] || SEVERITY_BADGE.informational;
              return (
                <div
                  key={oar.issueId}
                  className="rounded-3xl border border-[#3D3830]/[0.12] bg-[#FDFBF7] ci-cq-card-pad space-y-3 flex flex-col justify-between min-w-0"
                >
                  <div className="space-y-2.5">
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <div className="space-y-1">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <LabOarDiagnosticPin
                            oarId={oar.issueId}
                            onInspectOar={onInspectEntity}
                            compact={false}
                          />
                          <span className="ci-num text-[10px] text-[#8B8275]">
                            {oar.affectedFamilies.join(' · ')}
                          </span>
                        </div>
                        <h4 className="ci-display text-xl font-medium text-[#3D3830]">
                          {oar.title}
                        </h4>
                      </div>
                      <span
                        className={`rounded-md border px-2 py-0.5 text-[10px] font-medium whitespace-nowrap shrink-0 ${sev.className}`}
                      >
                        {sev.label}
                      </span>
                    </div>

                    <p className="text-[#5C5449] leading-relaxed">{oar.summary}</p>

                    <div className="rounded-2xl border border-dashed border-[#5D3A58]/35 bg-[#F6EEF4]/70 p-3 space-y-1.5 text-[#5D3A58]">
                      <p className="font-medium text-[11px]">Live Chart Probe Finding:</p>
                      <p className="text-[11px] leading-relaxed text-[#3D3830]">{oar.liveChartFinding}</p>
                    </div>

                    {oar.beforeAfterDelta && (
                      <div className="rounded-2xl border border-[#3D3830]/10 bg-[#FAF7F2] p-3 ci-num tabular-nums text-[10px] space-y-1">
                        <div className="flex items-center justify-between gap-2 text-[#5C5449]">
                          <span className="truncate">{oar.beforeAfterDelta.baselineLabel}</span>
                          <strong>{oar.beforeAfterDelta.baselineValue?.toFixed(4) ?? 'null'}</strong>
                        </div>
                        <div className="flex items-center justify-between gap-2 text-[#5D3A58]">
                          <span className="truncate">{oar.beforeAfterDelta.alternativeLabel}</span>
                          <strong>{oar.beforeAfterDelta.alternativeValue?.toFixed(4) ?? 'null'}</strong>
                        </div>
                        <div className="flex items-center justify-between gap-2 border-t border-[#3D3830]/10 pt-1 text-[#3D3830]">
                          <span>Before / After Delta</span>
                          <strong>
                            {oar.beforeAfterDelta.delta != null
                              ? `${oar.beforeAfterDelta.delta >= 0 ? '+' : ''}${oar.beforeAfterDelta.delta.toFixed(4)}`
                              : '—'}
                          </strong>
                        </div>
                      </div>
                    )}
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[#3D3830]/10 pt-3">
                    <div className="flex flex-wrap gap-1.5">
                      {oar.affectedEntityRefs.slice(0, 4).map((ref) => (
                        <button
                          key={ref}
                          type="button"
                          onClick={() => onInspectEntity(ref)}
                          className="rounded-lg border border-[#3D3830]/15 bg-[#FAF7F2] px-2 py-1 ci-num text-[10px] font-bold text-[#3D3830] hover:border-[#25221E] cursor-pointer"
                        >
                          {ref}
                        </button>
                      ))}
                    </div>
                    <button
                      type="button"
                      onClick={() => onInspectEntity(`oar:${oar.issueId}`)}
                      className="inline-flex items-center gap-1 rounded-xl border border-dashed border-[#5D3A58]/50 bg-[#F6EEF4] px-2.5 py-1.5 text-[10.5px] font-bold text-[#5D3A58] hover:border-[#5D3A58] cursor-pointer whitespace-nowrap shrink-0"
                    >
                      <span>Inspect OAR Lineage</span>
                      <ArrowUpRight className="h-3 w-3" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* TAB 2: MATHEMATICAL REFINEMENT & ZERO-VS-NULL AUDITS */}
      {activeTab === 'mathematical-refinement' && (
        <div className="space-y-5 text-xs">
          {/* Zero-vs-Null Structural Integrity Audits */}
          <section className="rounded-3xl border border-[#3D3830]/15 bg-[#FDFBF7] ci-cq-card-pad space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#3D3830]/10 pb-3">
              <div className="flex items-center gap-2 min-w-0">
                <SlidersHorizontal className="h-4 w-4 text-[#5D3A58] shrink-0" />
                <h3 className="ci-display text-xl font-semibold text-[#3D3830]">
                  Zero-vs-Null Structural Audits ({zeroVsNullAudits.length})
                </h3>
              </div>
              <span className="text-[10.5px] font-medium text-[#5D3A58]">
                Distinguishes true arithmetic 0 from blocked / not_applicable / missing
              </span>
            </div>

            {zeroVsNullAudits.length === 0 ? (
              <p className="text-[#8B8275]">No zero-vs-null audit probes returned in slice payload.</p>
            ) : (
              <div className="ci-cq-grid-2 gap-3">
                {zeroVsNullAudits.map((aud) => (
                  <div
                    key={aud.auditId}
                    className={`rounded-2xl border p-4 space-y-1.5 ${
                      aud.distinctionVerified
                        ? 'border-[#2D6A4F]/30 bg-[#2D6A4F]/[0.04]'
                        : 'border-[#9E4438]/35 bg-[#9E4438]/[0.05]'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="ci-num text-[10.5px] font-semibold text-[#3D3830] min-w-0 truncate">
                        {aud.auditId} · {aud.family} · {aud.subjectRef}
                      </span>
                      <span
                        className={`inline-flex items-center gap-1 font-medium shrink-0 ${
                          aud.distinctionVerified ? 'text-[#2D6A4F]' : 'text-[#9E4438]'
                        }`}
                      >
                        {aud.distinctionVerified ? (
                          <CheckCircle2 className="h-3.5 w-3.5" />
                        ) : (
                          <XCircle className="h-3.5 w-3.5" />
                        )}
                        <span>{aud.distinctionVerified ? 'VERIFIED' : 'REVIEW'}</span>
                      </span>
                    </div>
                    <p className="font-medium text-[#3D3830]">{aud.title}</p>
                    <p className="text-[11px] text-[#5C5449]">
                      <strong className="text-[#3D3830]">Zero:</strong> {aud.zeroBehaviorExpected} ·{' '}
                      <strong className="text-[#3D3830]">Null:</strong> {aud.nullBehaviorExpected}
                    </p>
                    {aud.notes && <p className="text-[11px] text-[#8B8275]">{aud.notes}</p>}
                  </div>
                ))}
              </div>
            )}
          </section>

          {/* Calibration Sensitivities */}
          <div className="ci-cq-grid-2 gap-4">
            <section className="rounded-3xl border border-[#3D3830]/15 bg-[#FDFBF7] ci-cq-card-pad space-y-3 min-w-0">
              <h3 className="ci-display text-[17px] font-semibold text-[#3D3830]">
                PHI Floor &amp; Sun Threshold Sensitivities ({phiSensitivity.length})
              </h3>
              <div className="ci-cq-table-scroll rounded-xl border border-[#3D3830]/10">
                <table className="w-full ci-cq-table-wide-compact text-left border-collapse ci-num tabular-nums text-[11px]">
                  <thead className="text-[10px] uppercase text-[#8B8275] border-b border-[#3D3830]/10">
                    <tr>
                      <th className="py-2 pl-2.5 pr-3 ci-cq-sticky-col-head">Planet</th>
                      <th className="py-2 px-2 text-right">Hyb50</th>
                      <th className="py-2 px-2 text-right">Flr Delta</th>
                      <th className="py-2 pl-2 pr-2.5 text-right">Issue #5 Δ</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#3D3830]/10">
                    {phiSensitivity.map((p) => (
                      <tr key={String(p.planet)}>
                        <td className="py-1.5 pl-2.5 pr-3 font-sans font-medium text-[#3D3830] ci-cq-sticky-col">{String(p.planet)}</td>
                        <td className="py-1.5 px-2 text-right">
                          {p.phiC3Hyb50 != null ? Number(p.phiC3Hyb50).toFixed(3) : 'null'}
                        </td>
                        <td className="py-1.5 px-2 text-right text-[#5D3A58]">
                          {p.floorDelta != null ? Number(p.floorDelta).toFixed(4) : '—'}
                        </td>
                        <td className="py-1.5 pl-2 pr-2.5 text-right text-[#5C5449]">
                          {p.sunIssue5Delta != null ? Number(p.sunIssue5Delta).toFixed(4) : '—'}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>

            <section className="rounded-3xl border border-[#3D3830]/15 bg-[#FDFBF7] ci-cq-card-pad space-y-3 min-w-0">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="ci-display text-[17px] font-semibold text-[#3D3830]">
                  House Overlap &amp; AHI OAR-09 Deltas
                </h3>
                <span className="ci-num tabular-nums text-[10.5px] font-medium text-[#5D3A58]">
                  AHI OAR-09 Δ: {calSummary.ahiOar09Delta != null ? Number(calSummary.ahiOar09Delta).toFixed(4) : '—'}
                </span>
              </div>
              <div className="ci-cq-table-scroll max-h-64 overflow-y-auto rounded-xl border border-[#3D3830]/10">
                <table className="w-full ci-cq-table-wide-compact text-left border-collapse ci-num tabular-nums text-[11px]">
                  <thead className="text-[10px] uppercase text-[#8B8275] border-b border-[#3D3830]/10">
                    <tr>
                      <th className="py-2 pl-2.5 pr-3 ci-cq-sticky-col-head">House</th>
                      <th className="py-2 px-2 text-right">Non-Overlap</th>
                      <th className="py-2 px-2 text-right">Comb 60/40</th>
                      <th className="py-2 pl-2 pr-2.5 text-right">Delta</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#3D3830]/10">
                    {houseSensitivity.map((h) => (
                      <tr key={String(h.houseNumber)}>
                        <td className="py-1.5 pl-2.5 pr-3 font-medium text-[#3D3830] ci-cq-sticky-col">H{String(h.houseNumber)}</td>
                        <td className="py-1.5 px-2 text-right">
                          {h.hsNonOverlap352540 != null ? Number(h.hsNonOverlap352540).toFixed(3) : 'null'}
                        </td>
                        <td className="py-1.5 px-2 text-right">
                          {h.hsComb6040 != null ? Number(h.hsComb6040).toFixed(3) : 'null'}
                        </td>
                        <td className="py-1.5 pl-2 pr-2.5 text-right text-[#5D3A58]">
                          {h.delta6040MinusNonOverlap != null
                            ? `${Number(h.delta6040MinusNonOverlap) >= 0 ? '+' : ''}${Number(h.delta6040MinusNonOverlap).toFixed(4)}`
                            : '—'}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>
          </div>

          {(carryForwardRegister.length > 0 || modelApprovalRegister.length > 0) && (
            <div className="ci-cq-grid-2 gap-4">
              {carryForwardRegister.length > 0 && (
                <section className="rounded-3xl border border-[#3D3830]/15 bg-[#FDFBF7] ci-cq-card-pad space-y-2.5 min-w-0">
                  <h3 className="ci-display text-[16px] font-semibold text-[#3D3830]">
                    Carry-Forward Issue Register ({carryForwardRegister.length})
                  </h3>
                  <div className="space-y-2">
                    {carryForwardRegister.slice(0, 6).map((cf, idx) => (
                      <div key={idx} className="rounded-xl bg-[#FAF7F2] p-3">
                        <p className="font-semibold text-[#3D3830]">{String(cf.title || cf.id || `Item ${idx + 1}`)}</p>
                        <p className="text-[11px] text-[#5C5449]">{String(cf.summary || cf.status || '')}</p>
                      </div>
                    ))}
                  </div>
                </section>
              )}

              {modelApprovalRegister.length > 0 && (
                <section className="rounded-3xl border border-[#3D3830]/15 bg-[#FDFBF7] ci-cq-card-pad space-y-2.5 min-w-0">
                  <h3 className="ci-display text-[16px] font-semibold text-[#3D3830]">
                    Model Release Governance ({modelApprovalRegister.length})
                  </h3>
                  <div className="space-y-2">
                    {modelApprovalRegister.slice(0, 6).map((ma, idx) => (
                      <div key={idx} className="rounded-xl bg-[#FAF7F2] p-3 flex items-center justify-between gap-2">
                        <span className="font-medium text-[#3D3830]">{String(ma.modelFamily || ma.id || `Family ${idx + 1}`)}</span>
                        <span className="ci-num text-[10px] font-semibold text-[#9E4438]">
                          {String(ma.status || 'not_authorized')}
                        </span>
                      </div>
                    ))}
                  </div>
                </section>
              )}
            </div>
          )}
        </div>
      )}

      {/* TAB 3: CROSS-PROVIDER & CANONICAL STRENGTH RECONCILIATION */}
      {activeTab === 'provider-diff' && (
        <section className="rounded-3xl border border-[#3D3830]/15 bg-[#FDFBF7] ci-cq-card-pad space-y-4 text-xs">
          <div className="ci-cq-split-header border-b border-[#3D3830]/10 pb-3">
            <div className="ci-cq-split-header-main space-y-1">
              <div className="flex items-center gap-2 min-w-0">
                <GitCompareArrows className="h-4 w-4 text-[#5D3A58] shrink-0" />
                <h3 className="ci-display ci-cq-title-xl font-medium text-[#3D3830]">
                  Cross-Provider &amp; Canonical Strength Reconciliation
                </h3>
              </div>
              <p className="text-[#5C5449]">
                Compares Local V2 Canonical Strength vs Saved Legacy Chart &amp; cached AstroWay / FreeAstroAPI snapshots without triggering any live paid API calls.
              </p>
            </div>

            <div className="ci-cq-split-header-actions shrink-0">
              <button
                type="button"
                onClick={handleRunProviderDiff}
                disabled={diffLoading}
                className={`inline-flex min-h-[40px] items-center gap-2 rounded-xl px-4 py-2 text-xs font-extrabold disabled:opacity-60 transition-colors cursor-pointer whitespace-nowrap shrink-0 ${CI_OBSIDIAN.pillButtonCls}`}
              >
                {diffLoading ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                ) : (
                  <FlaskConical className="h-3.5 w-3.5" />
                )}
                <span>{diffLoading ? 'Comparing Offline Snapshots...' : 'Run Offline Provider Diff'}</span>
              </button>
            </div>
          </div>

          {diffError && (
            <div className="rounded-2xl border border-[#9E4438]/25 bg-[#9E4438]/[0.06] p-3 text-[#9E4438]">
              {diffError}
            </div>
          )}

          {providerDiff && (
            <div className="space-y-4">
              <div className="grid ci-cq-grid-4-kpi gap-3 text-[11px]">
                <div className="rounded-2xl border border-[#3D3830]/[0.12] bg-[#FFFFFF] p-3">
                  <p className="text-[11px] font-bold uppercase tracking-wide text-[#6E665B]">Local V2 Canonical</p>
                  <p className="ci-num tabular-nums mt-1 text-xs font-bold text-[#2D6A4F]">
                    {providerDiff.availableSnapshots.localV2Canonical ? 'Available' : 'Absent'}
                  </p>
                </div>
                <div className="rounded-2xl border border-[#3D3830]/[0.12] bg-[#FFFFFF] p-3">
                  <p className="text-[11px] font-bold uppercase tracking-wide text-[#6E665B]">Saved Legacy Chart</p>
                  <p className="ci-num tabular-nums mt-1 text-xs font-bold text-[#3D3830]">
                    {providerDiff.availableSnapshots.savedLegacyChartJson ? 'Present' : 'Absent'}
                  </p>
                </div>
                <div className="rounded-2xl border border-[#3D3830]/[0.12] bg-[#FFFFFF] p-3">
                  <p className="text-[11px] font-bold uppercase tracking-wide text-[#6E665B]">Cached AstroWay</p>
                  <p className="ci-num tabular-nums mt-1 text-xs font-bold text-[#3D3830]">
                    {providerDiff.availableSnapshots.cachedAstroWaySession
                      ? `${providerDiff.availableSnapshots.cachedAstroWaySession.successfulCount} calls`
                      : 'Not Cached'}
                  </p>
                </div>
                <div className="rounded-2xl border border-[#3D3830]/[0.12] bg-[#FFFFFF] p-3">
                  <p className="text-[11px] font-bold uppercase tracking-wide text-[#6E665B]">FreeAstroAPI Shadbala</p>
                  <p className="ci-num tabular-nums mt-1 text-xs font-bold text-[#3D3830]">
                    {providerDiff.availableSnapshots.cachedFreeAstroApiSummary ? 'Present' : 'Not Cached'}
                  </p>
                </div>
              </div>

              {providerDiff.canonicalStrengthSummary && (
                <div className="ci-cq-grid-2 gap-3.5">
                  <div className="rounded-2xl border border-[#3D3830]/10 bg-[#FAF7F2] p-4 space-y-1.5">
                    <p className="font-semibold text-[#3D3830]">
                      Issue #1 — House 1 Sripati vs AstroWay Placidus Midpoint Swing
                    </p>
                    {(() => {
                      const sw =
                        providerDiff.canonicalStrengthSummary.houseGeometrySummary
                          .sripatiVsAstroWayHouse1Swing;
                      return (
                        <p className="ci-num tabular-nums text-[11px] text-[#5C5449]">
                          Sripati H1: {sw.sripatiSign || '—'} ({sw.sripatiLord || '—'}) vs AstroWay Madhya:{' '}
                          {sw.astroWayPlacidusMidpointSign || '—'} ({sw.astroWayPlacidusMidpointLord || '—'}) · Swing:{' '}
                          {sw.bhavadhipatiSwingVirupas != null
                            ? `${sw.bhavadhipatiSwingVirupas.toFixed(2)} V`
                            : '—'}
                        </p>
                      );
                    })()}
                  </div>

                  {providerDiff.shadbalaReconciliation?.sunThresholdInvestigation && (
                    <div className="rounded-2xl border border-[#3D3830]/10 bg-[#FAF7F2] p-4 space-y-1.5">
                      <p className="font-semibold text-[#3D3830]">
                        Issue #5 — Sun Minimum Requirement (BPHS 6.5R vs Modern 5.0R)
                      </p>
                      <p className="ci-num tabular-nums text-[11px] text-[#5C5449]">
                        Sun Rupas: {providerDiff.shadbalaReconciliation.sunThresholdInvestigation.providerSunRupas ?? '—'} ·
                        Ratio @5.0R: {providerDiff.shadbalaReconciliation.sunThresholdInvestigation.ratioAt5_0Threshold ?? '—'} ·
                        Ratio @6.5R: {providerDiff.shadbalaReconciliation.sunThresholdInvestigation.ratioAt6_5Threshold ?? '—'} ·
                        Flips Pass/Fail: {String(providerDiff.shadbalaReconciliation.sunThresholdInvestigation.flipsPassFailStatus)}
                      </p>
                    </div>
                  )}
                </div>
              )}

              {providerDiff.shadbalaReconciliation?.perPlanet && (
                <div className="ci-cq-table-scroll rounded-2xl border border-[#3D3830]/10">
                  <table className="w-full ci-cq-table-wide text-left border-collapse text-xs">
                    <thead className="bg-[#FAF7F2] text-[10px] uppercase tracking-wider text-[#8B8275]">
                      <tr>
                        <th className="px-3.5 py-2.5 border-b border-[#3D3830]/10 ci-cq-sticky-col-head ci-cq-sticky-col-head-oat">Planet</th>
                        <th className="px-3.5 py-2.5 border-b border-[#3D3830]/10 text-right">Provider (V / R)</th>
                        <th className="px-3.5 py-2.5 border-b border-[#3D3830]/10 text-right">Legacy Local (V / R)</th>
                        <th className="px-3.5 py-2.5 border-b border-[#3D3830]/10 text-right">Delta (Prov − Local)</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#3D3830]/10 ci-num tabular-nums">
                      {providerDiff.shadbalaReconciliation.perPlanet.map((row) => (
                        <tr key={row.planet} className="hover:bg-[#FAF7F2]">
                          <td className="px-3.5 py-2 font-sans font-medium text-[#3D3830] ci-cq-sticky-col">{row.planet}</td>
                          <td className="px-3.5 py-2 text-right text-[#5C5449]">
                            {row.provider
                              ? `${row.provider.totalVirupas.toFixed(1)} V (${row.provider.rupas.toFixed(2)} R)`
                              : '—'}
                          </td>
                          <td className="px-3.5 py-2 text-right text-[#5C5449]">
                            {row.legacyLocal
                              ? `${row.legacyLocal.totalVirupas.toFixed(1)} V (${row.legacyLocal.rupas.toFixed(2)} R)`
                              : '—'}
                          </td>
                          <td className="px-3.5 py-2 text-right text-[#5D3A58]">
                            {row.deltas?.totalVirupasProviderMinusLocal != null
                              ? `${row.deltas.totalVirupasProviderMinusLocal >= 0 ? '+' : ''}${row.deltas.totalVirupasProviderMinusLocal.toFixed(2)} V`
                              : '—'}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}

              {providerDiff.canonicalStrengthSummary?.issueRegisterDispositions && (
                <div className="space-y-2">
                  <p className="font-semibold text-[#3D3830]">
                    Canonical Strength Issue Register (Issue #1 – #8 Dispositions)
                  </p>
                  <div className="ci-cq-grid-2 gap-2.5">
                    {providerDiff.canonicalStrengthSummary.issueRegisterDispositions.map((iss) => (
                      <div
                        key={iss.issueNumber}
                        className="rounded-2xl border border-[#3D3830]/10 bg-[#FAF7F2] p-3 space-y-1"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-medium text-[#3D3830]">{iss.title}</span>
                          <span className="ci-num text-[9.5px] font-medium text-[#5D3A58] shrink-0">
                            {iss.disposition}
                          </span>
                        </div>
                        <p className="text-[11px] text-[#5C5449]">{iss.verifiedObservations}</p>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {providerDiff.limitations.length > 0 && (
                <div className="space-y-1 pt-1">
                  {providerDiff.limitations.map((lim, idx) => (
                    <p key={idx} className="flex items-start gap-1.5 text-[11px] text-[#8B8275]">
                      <ShieldAlert className="h-3.5 w-3.5 text-[#B8965A] shrink-0 mt-0.5" />
                      <span>{lim}</span>
                    </p>
                  ))}
                </div>
              )}
            </div>
          )}

          {!providerDiff && canonicalIssues.length > 0 && (
            <div className="space-y-2 pt-1">
              <p className="text-[11px] font-medium text-[#8B8275]">
                Kernel Canonical Strength Issue Snapshot ({canonicalIssues.length} items) — click “Run Offline Provider Diff” above for full live reconciliation.
              </p>
            </div>
          )}
        </section>
      )}
    </div>
  );
};

export default RefinementWorkbenchView;
