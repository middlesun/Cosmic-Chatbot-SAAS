import React, { useMemo, useState } from 'react';
import {
  ArrowUpRight,
  FlaskConical,
  GitCompareArrows,
  Loader2,
  ShieldAlert,
} from 'lucide-react';
import { useIntelligence } from '../IntelligenceContext';
import type {
  LabProviderDiffReportClient,
  OarDiagnosticProbeClient,
} from '../intelligenceTypes';
import { LabExpTag } from './LabComparisonColumn';
import { LabOarDiagnosticPin } from './LabOarDiagnosticPin';

type AnyRec = Record<string, unknown>;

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
    className: 'border-[#7A3E36]/35 bg-[#7A3E36]/[0.07] text-[#7A3E36]',
  },
  informational: {
    label: 'Informational / Dormant',
    className: 'border-[#3D3830]/20 bg-[#F1ECE3] text-[#5C5449]',
  },
};

export const RefinementWorkbenchView: React.FC<{
  data: AnyRec;
  onInspectEntity: (entityRef: string) => void;
}> = ({ data, onInspectEntity }) => {
  const { runLabProviderDiff } = useIntelligence();
  const oarDiagnostics = asArr<OarDiagnosticProbeClient>(data.oarDiagnostics);
  const canonicalIssues = asArr<AnyRec>(data.canonicalStrengthIssues);

  const [severityFilter, setSeverityFilter] = useState<'all' | 'active_on_chart' | 'blocked_missing_inputs' | 'informational'>('all');
  const [diffLoading, setDiffLoading] = useState<boolean>(false);
  const [diffError, setDiffError] = useState<string | null>(null);
  const [providerDiff, setProviderDiff] = useState<LabProviderDiffReportClient | null>(null);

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
    <div className="space-y-6">
      {/* Header Banner */}
      <div className="rounded-3xl border border-dashed border-[#5D3A58]/60 bg-[#F6EEF4] p-5 flex flex-col md:flex-row md:items-center justify-between gap-4 text-xs text-[#5D3A58]">
        <div className="space-y-1.5">
          <div className="flex flex-wrap items-center gap-2">
            <LabExpTag label="OAR-01..OAR-10 WORKBENCH" />
            <span className="font-semibold uppercase tracking-wider text-[11px]">
              Iterative Refinement & Cross-Provider Reconciliation ({String(data.registerVersion || 'DEV08-A')})
            </span>
          </div>
          <p className="text-[#5D3A58]/90 leading-relaxed max-w-3xl">
            Live sensitivity probes across all 10 Open Analytical Refinements (<code className="font-['JetBrains_Mono',monospace]">OAR-01</code>–<code className="font-['JetBrains_Mono',monospace]">OAR-10</code>) paired with zero-API-call Canonical Strength vs AstroWay / FreeAstroAPI / Legacy reconciliation.
          </p>
        </div>

        <div className="flex flex-wrap gap-2 font-['JetBrains_Mono',monospace] tabular-nums text-[11px] shrink-0">
          <span className="rounded-xl border border-[#5D3A58]/40 bg-[#FDFBF7] px-3 py-1.5">
            Active: <strong>{counts.active}</strong>
          </span>
          <span className="rounded-xl border border-[#7A3E36]/30 bg-[#FDFBF7] px-3 py-1.5 text-[#7A3E36]">
            Blocked: <strong>{counts.blocked}</strong>
          </span>
          <span className="rounded-xl border border-[#3D3830]/15 bg-[#FDFBF7] px-3 py-1.5 text-[#5C5449]">
            Dormant: <strong>{counts.info}</strong>
          </span>
        </div>
      </div>

      {/* Filter Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h3 className="font-['Cormorant_Garamond',serif] text-2xl font-medium text-[#3D3830]">
          Open Analytical Refinements (OAR-01..OAR-10)
        </h3>
        <div className="flex flex-wrap gap-1 rounded-xl bg-[#F1ECE3] p-1 text-xs">
          {(
            [
              { id: 'all', label: `All (${oarDiagnostics.length})` },
              { id: 'active_on_chart', label: `Active (${counts.active})` },
              { id: 'blocked_missing_inputs', label: `Blocked (${counts.blocked})` },
              { id: 'informational', label: `Dormant (${counts.info})` },
            ] as const
          ).map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setSeverityFilter(tab.id)}
              className={`rounded-lg px-2.5 py-1 font-medium transition-colors cursor-pointer ${
                severityFilter === tab.id
                  ? 'bg-[#FDFBF7] text-[#5D3A58] shadow-xs'
                  : 'text-[#5C5449] hover:text-[#3D3830]'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {/* OAR Cards */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 text-xs">
        {filteredOars.map((oar) => {
          const sev = SEVERITY_BADGE[oar.severity] || SEVERITY_BADGE.informational;
          return (
            <div
              key={oar.issueId}
              className="rounded-3xl border border-[#3D3830]/12 bg-[#FDFBF7] p-5 space-y-3 flex flex-col justify-between"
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
                      <span className="font-['JetBrains_Mono',monospace] text-[10px] text-[#8B8275]">
                        {oar.affectedFamilies.join(' · ')}
                      </span>
                    </div>
                    <h4 className="font-['Cormorant_Garamond',serif] text-xl font-medium text-[#3D3830]">
                      {oar.title}
                    </h4>
                  </div>
                  <span
                    className={`rounded-md border px-2 py-0.5 font-['JetBrains_Mono',monospace] text-[10px] font-medium whitespace-nowrap shrink-0 ${sev.className}`}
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
                  <div className="rounded-2xl border border-[#3D3830]/10 bg-[#FAF7F2] p-3 font-['JetBrains_Mono',monospace] tabular-nums text-[10px] space-y-1">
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
                      className="rounded-lg border border-[#3D3830]/15 bg-[#FAF7F2] px-2 py-1 font-['JetBrains_Mono',monospace] text-[10px] text-[#3D3830] hover:border-[#4A453D] cursor-pointer"
                    >
                      {ref}
                    </button>
                  ))}
                </div>
                <button
                  type="button"
                  onClick={() => onInspectEntity(`oar:${oar.issueId}`)}
                  className="inline-flex items-center gap-1 rounded-xl border border-dashed border-[#5D3A58]/50 bg-[#F6EEF4] px-2.5 py-1.5 font-['JetBrains_Mono',monospace] text-[10px] font-medium text-[#5D3A58] hover:border-[#5D3A58] cursor-pointer whitespace-nowrap shrink-0"
                >
                  <span>Inspect OAR Lineage</span>
                  <ArrowUpRight className="h-3 w-3" />
                </button>
              </div>
            </div>
          );
        })}
      </div>

      {/* Cross-Provider & Canonical Strength Reconciliation Panel */}
      <section className="rounded-3xl border border-[#3D3830]/15 bg-[#FDFBF7] p-5 space-y-4 text-xs">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-[#3D3830]/10 pb-3">
          <div className="space-y-1">
            <div className="flex items-center gap-2">
              <GitCompareArrows className="h-4 w-4 text-[#5D3A58]" />
              <h3 className="font-['Cormorant_Garamond',serif] text-2xl font-medium text-[#3D3830]">
                Cross-Provider & Canonical Strength Reconciliation
              </h3>
            </div>
            <p className="text-[#5C5449]">
              Compares Local V2 Canonical Strength vs Saved Legacy Chart & cached AstroWay / FreeAstroAPI snapshots without triggering any live paid API calls.
            </p>
          </div>

          <button
            type="button"
            onClick={handleRunProviderDiff}
            disabled={diffLoading}
            className="inline-flex min-h-[40px] items-center gap-2 rounded-xl bg-[#4A453D] px-4 py-2 text-xs font-medium text-[#FAF7F2] hover:bg-[#38342E] disabled:opacity-60 transition-colors cursor-pointer whitespace-nowrap shrink-0"
          >
            {diffLoading ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
            ) : (
              <FlaskConical className="h-3.5 w-3.5" />
            )}
            <span>{diffLoading ? 'Comparing Offline Snapshots...' : 'Run Offline Provider Diff'}</span>
          </button>
        </div>

        {diffError && (
          <div className="rounded-2xl border border-[#7A3E36]/25 bg-[#7A3E36]/[0.05] p-3 text-[#7A3E36]">
            {diffError}
          </div>
        )}

        {providerDiff && (
          <div className="space-y-4">
            {/* Snapshot Inventory */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 font-['JetBrains_Mono',monospace] text-[11px]">
              <div className="rounded-2xl border border-[#3D3830]/10 bg-[#FAF7F2] p-3">
                <p className="text-[10px] uppercase text-[#8B8275]">Local V2 Canonical</p>
                <p className="mt-1 font-semibold text-[#2D6A4F]">
                  {providerDiff.availableSnapshots.localV2Canonical ? 'Available' : 'Absent'}
                </p>
              </div>
              <div className="rounded-2xl border border-[#3D3830]/10 bg-[#FAF7F2] p-3">
                <p className="text-[10px] uppercase text-[#8B8275]">Saved Legacy Chart</p>
                <p className="mt-1 font-semibold text-[#3D3830]">
                  {providerDiff.availableSnapshots.savedLegacyChartJson ? 'Present' : 'Absent'}
                </p>
              </div>
              <div className="rounded-2xl border border-[#3D3830]/10 bg-[#FAF7F2] p-3">
                <p className="text-[10px] uppercase text-[#8B8275]">Cached AstroWay</p>
                <p className="mt-1 font-semibold text-[#3D3830]">
                  {providerDiff.availableSnapshots.cachedAstroWaySession
                    ? `${providerDiff.availableSnapshots.cachedAstroWaySession.successfulCount} calls`
                    : 'Not Cached'}
                </p>
              </div>
              <div className="rounded-2xl border border-[#3D3830]/10 bg-[#FAF7F2] p-3">
                <p className="text-[10px] uppercase text-[#8B8275]">FreeAstroAPI Shadbala</p>
                <p className="mt-1 font-semibold text-[#3D3830]">
                  {providerDiff.availableSnapshots.cachedFreeAstroApiSummary ? 'Present' : 'Not Cached'}
                </p>
              </div>
            </div>

            {/* Sripati vs AstroWay House 1 Swing & Sun 6.5R vs 5.0R */}
            {providerDiff.canonicalStrengthSummary && (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
                <div className="rounded-2xl border border-[#3D3830]/10 bg-[#FAF7F2] p-4 space-y-1.5">
                  <p className="font-semibold text-[#3D3830]">
                    Issue #1 — House 1 Sripati vs AstroWay Placidus Midpoint Swing
                  </p>
                  {(() => {
                    const sw =
                      providerDiff.canonicalStrengthSummary.houseGeometrySummary
                        .sripatiVsAstroWayHouse1Swing;
                    return (
                      <p className="font-['JetBrains_Mono',monospace] tabular-nums text-[11px] text-[#5C5449]">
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
                    <p className="font-['JetBrains_Mono',monospace] tabular-nums text-[11px] text-[#5C5449]">
                      Sun Rupas: {providerDiff.shadbalaReconciliation.sunThresholdInvestigation.providerSunRupas ?? '—'} ·
                      Ratio @5.0R: {providerDiff.shadbalaReconciliation.sunThresholdInvestigation.ratioAt5_0Threshold ?? '—'} ·
                      Ratio @6.5R: {providerDiff.shadbalaReconciliation.sunThresholdInvestigation.ratioAt6_5Threshold ?? '—'} ·
                      Flips Pass/Fail: {String(providerDiff.shadbalaReconciliation.sunThresholdInvestigation.flipsPassFailStatus)}
                    </p>
                  </div>
                )}
              </div>
            )}

            {/* Shadbala Per-Planet Comparison Table */}
            {providerDiff.shadbalaReconciliation?.perPlanet && (
              <div className="overflow-x-auto rounded-2xl border border-[#3D3830]/10">
                <table className="w-full text-left border-collapse text-xs">
                  <thead className="bg-[#FAF7F2] text-[10px] uppercase tracking-wider text-[#8B8275]">
                    <tr>
                      <th className="px-3.5 py-2.5 border-b border-[#3D3830]/10">Planet</th>
                      <th className="px-3.5 py-2.5 border-b border-[#3D3830]/10 text-right">Provider (V / R)</th>
                      <th className="px-3.5 py-2.5 border-b border-[#3D3830]/10 text-right">Legacy Local (V / R)</th>
                      <th className="px-3.5 py-2.5 border-b border-[#3D3830]/10 text-right">Delta (Prov − Local)</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#3D3830]/10 font-['JetBrains_Mono',monospace] tabular-nums">
                    {providerDiff.shadbalaReconciliation.perPlanet.map((row) => (
                      <tr key={row.planet} className="hover:bg-[#FAF7F2]">
                        <td className="px-3.5 py-2 font-sans font-medium text-[#3D3830]">{row.planet}</td>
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

            {/* Issue Register Dispositions */}
            {providerDiff.canonicalStrengthSummary?.issueRegisterDispositions && (
              <div className="space-y-2">
                <p className="font-semibold text-[#3D3830]">
                  Canonical Strength Issue Register (Issue #1 – #8 Dispositions)
                </p>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
                  {providerDiff.canonicalStrengthSummary.issueRegisterDispositions.map((iss) => (
                    <div
                      key={iss.issueNumber}
                      className="rounded-2xl border border-[#3D3830]/10 bg-[#FAF7F2] p-3 space-y-1"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-medium text-[#3D3830]">{iss.title}</span>
                        <span className="font-['JetBrains_Mono',monospace] text-[9px] text-[#5D3A58] shrink-0">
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
    </div>
  );
};

export default RefinementWorkbenchView;
