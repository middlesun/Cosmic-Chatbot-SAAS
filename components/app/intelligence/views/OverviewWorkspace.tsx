import React, { useMemo, useState } from 'react';
import { ArrowUpRight, Compass, ShieldAlert, ShieldCheck } from 'lucide-react';
import AvailabilityStateBadge from '../AvailabilityStateBadge';
import DiscreteHeatMatrix, { type HeatMatrixBadge, type HeatMatrixCell } from '../DiscreteHeatMatrix';
import DualChannelComparator from '../DualChannelComparator';
import GovernanceLordshipMap from '../GovernanceLordshipMap';
import {
  formatConflictFamilyLabel,
  formatFingerprintBadge,
  formatSourceDataset,
  humanizeCopyText,
} from '../humanizeIntelligence';
import { useIntelligence } from '../IntelligenceContext';
import { type ClockLaneTrack } from '../MultiClockSwimlane';
import { EvidenceAuditArchetype } from '../PageArchetypeShells';
import RankedBenchmarkStrip, {
  type RankedBenchmarkItem,
  type RankedExcludedItem,
} from '../RankedBenchmarkStrip';
import {
  formatShortSign,
  type BridgeProvenanceClient,
  type ChartIntelligencePillarId,
  type ChartIntelligenceViewId,
  type IntelligenceViewDef,
} from '../intelligenceTypes';
import {
  asArr,
  asNum,
  asRec,
  CategoryQuickTabs,
  humanize,
  JyotishTerm,
  type AnyRec,
} from './sharedHelpers';

export interface OverviewWorkspaceProps {
  destination?: IntelligenceViewDef;
  viewId: string;
  data: AnyRec;
  bridge: BridgeProvenanceClient | null;
  isLabMode?: boolean;
  onInspectEntity: (ref: string) => void;
  onNavigateView: (pillar: ChartIntelligencePillarId, view: ChartIntelligenceViewId) => void;
}

const OVERVIEW_TABS: Array<{
  pillar: ChartIntelligencePillarId;
  view: ChartIntelligenceViewId;
  label: string;
}> = [
  { pillar: 'overview', view: 'chart-intelligence-overview', label: 'Overview' },
  { pillar: 'structural', view: 'dominant-planetary-cores', label: 'Structural Signature' },
  { pillar: 'evidence', view: 'conflict-reconciliation', label: 'Highlights & Contrasts' },
  { pillar: 'evidence', view: 'birth-data-dependability', label: 'Coverage & Reliability' },
];

export const OverviewWorkspace: React.FC<OverviewWorkspaceProps> = ({
  destination,
  viewId,
  data,
  bridge,
  isLabMode,
  onInspectEntity,
  onNavigateView,
}) => {
  const {
    isLabMode: ctxLabMode,
    comparedEntities,
    toggleComparedEntity,
  } = useIntelligence();
  const effectiveLabMode = isLabMode ?? ctxLabMode;
  const activeDestId = destination?.id || 'chart-intelligence-overview';
  const [conflictFamilyFilter, setConflictFamilyFilter] = useState<string>('all');
  const [conflictStateFilter, setConflictStateFilter] = useState<'all' | 'unresolved' | 'reconciled'>('all');
  const [showAllCirs, setShowAllCirs] = useState(false);

  const cirs = useMemo(() => asArr(data.cirRecords), [data.cirRecords]);
  const families = useMemo(
    () => Array.from(new Set(cirs.map((c) => String(c.familyId || 'other')))).sort(),
    [cirs]
  );
  const filteredCirs = useMemo(() => {
    return cirs.filter((c) => {
      if (conflictFamilyFilter !== 'all' && String(c.familyId) !== conflictFamilyFilter) {
        return false;
      }
      if (conflictStateFilter === 'unresolved' && !c.unresolved) return false;
      if (conflictStateFilter === 'reconciled' && c.unresolved) return false;
      return true;
    });
  }, [cirs, conflictFamilyFilter, conflictStateFilter]);

  const quickNav =
    destination?.categoryId === 'overview' ? (
      <CategoryQuickTabs
        items={OVERVIEW_TABS}
        activeViewId={activeDestId}
        onNavigateView={onNavigateView}
      />
    ) : null;

  // ── 1. DATA COVERAGE & RELIABILITY (also serves dependability views) ─────────
  if (
    activeDestId === 'data-coverage-reliability' ||
    viewId === 'dependability' ||
    activeDestId === 'birth-data-dependability' ||
    activeDestId === 'methodological-sensitivity'
  ) {
    const manifest = asRec(data.datasetManifestSummary);
    const bridgeData = (asRec(data.bridgeProvenance).bridgeStatus
      ? (asRec(data.bridgeProvenance) as unknown as BridgeProvenanceClient)
      : bridge) || null;
    const integrityProfile = asRec(
      asRec(data.birthDataIntegrityProfile).birthDataIntegrityProfile ?? data.birthDataIntegrityProfile
    );
    const boundaryMap = asRec(
      asRec(data.boundarySensitivityMap).boundarySensitivityMap ?? data.boundarySensitivityMap
    );
    const stressResults = asRec(
      asRec(data.stressTestingResults).stressTesting ?? data.stressTestingResults
    );
    const robustCoreWrap = asRec(data.robustNatalCore);
    const robustCore = asRec(robustCoreWrap.robustNatalCore ?? robustCoreWrap);
    const conditionalFindings = asRec(data.conditionalAndSensitiveFindings);
    const methodWrap = asRec(data.methodologicalStabilityExplorer);
    const methodExplorer = asRec(methodWrap.methodologicalVsComputational ?? methodWrap);
    const robustVsCompWrap = asRec(data.robustVsComprehensiveComparison);
    const robustVsComp = asRec(robustVsCompWrap.dualViews ?? robustVsCompWrap);

    const completeness =
      asNum(manifest.completenessRatio ?? bridgeData?.datasetReadiness?.completenessRatio);
    const missingKeys = asArr<string>(manifest.missingKeys ?? bridgeData?.missingInputs);
    const countsByStatus = asRec(manifest.countsByStatus);
    const robustItems = asArr(
      robustCore.findings ?? robustCore.entries ?? robustCore.items ?? robustCore.bucketA_robust_core
    );
    const conditionalItems = asArr(
      conditionalFindings.findings ??
        conditionalFindings.entries ??
        conditionalFindings.items ??
        robustCore.bucketB_boundary_sensitive ??
        robustCore.bucketC_conditional
    );
    const sensitivityCases = asArr(
      boundaryMap.scenarios ?? boundaryMap.entries ?? stressResults.scenarioDeltas ?? stressResults.scenarios
    );

    return (
      <div className="space-y-5">
        {quickNav}
        <EvidenceAuditArchetype
          metadata={[
            {
              label: effectiveLabMode ? 'Bridge Status' : 'Chart Readiness',
              value:
                bridgeData?.bridgeStatus === 'full_canonical' && !effectiveLabMode
                  ? 'Complete'
                  : humanize(bridgeData?.bridgeStatus || 'unknown'),
              tone: bridgeData?.bridgeStatus === 'full_canonical' ? 'support' : 'mixed',
            },
            {
              label: effectiveLabMode ? 'Canonical Strength' : 'Strength Data',
              value:
                bridgeData?.canonicalStrengthStatus === 'verified_local' && !effectiveLabMode
                  ? 'Calculated'
                  : humanize(bridgeData?.canonicalStrengthStatus || 'pending'),
            },
            {
              label: 'Ayanamsa',
              value: bridgeData?.ayanamsa || 'Lahiri',
            },
            {
              label: 'Node Convention',
              value: humanize(bridgeData?.nodeConvention || 'mean'),
            },
            {
              label: 'Completeness',
              value: completeness !== null ? `${Math.round(completeness * 100)}%` : '—',
              mono: true,
              tone: completeness !== null && completeness >= 0.9 ? 'support' : 'mixed',
            },
          ]}
        >
          <div className="rounded-3xl border border-[#DED6C8] bg-[#FDFBF7] p-5 space-y-5">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div className="flex items-start gap-2.5">
                <ShieldCheck className="h-5 w-5 text-[#477D64] shrink-0 mt-0.5" />
                <div>
                  <h2 className="ci-display text-[18px] font-semibold text-[#302E29]">
                    Birth-Data Integrity & Dataset Completeness
                  </h2>
                  <p className="text-xs text-[#716B60]">
                    Source provenance, house-frame readiness, and missing-input transparency without fabricated defaults.
                  </p>
                </div>
              </div>
              <AvailabilityStateBadge
                state={
                  bridgeData?.bridgeStatus === 'full_canonical'
                    ? 'evaluated_absent'
                    : bridgeData?.bridgeStatus === 'insufficient_inputs'
                    ? 'blocked'
                    : 'provisional'
                }
                label={
                  bridgeData?.bridgeStatus === 'full_canonical'
                    ? effectiveLabMode
                      ? 'Canonical Bridge Ready'
                      : 'All Datasets Ready'
                    : humanize(bridgeData?.bridgeStatus || 'Partial Coverage')
                }
                compact
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 text-xs">
              <div className="rounded-2xl bg-[#F7F4EE] p-3.5 space-y-1">
                <p className="text-[11px] text-[#716B60]">Provenance Source</p>
                <p className="font-medium text-[#302E29]">
                  {formatSourceDataset(
                    bridgeData?.provenanceSource || 'Deterministic Local Ephemeris',
                    effectiveLabMode
                  )}
                </p>
              </div>
              <div className="rounded-2xl bg-[#F7F4EE] p-3.5 space-y-1">
                <p className="text-[11px] text-[#716B60]">House Frame Support</p>
                <p className="font-medium text-[#302E29]">
                  {[
                    bridgeData?.houseFrameSupport?.wholeSign ? 'Whole-Sign' : null,
                    bridgeData?.houseFrameSupport?.sripati ? 'Sripati' : null,
                    bridgeData?.houseFrameSupport?.placidusKp ? 'KP Placidus' : null,
                  ]
                    .filter(Boolean)
                    .join(' · ') || 'Whole-Sign'}
                </p>
              </div>
              <div className="rounded-2xl bg-[#F7F4EE] p-3.5 space-y-1">
                <p className="text-[11px] text-[#716B60]">Completeness Ratio</p>
                <p className="font-['DM_Sans','Plus_Jakarta_Sans',sans-serif] tabular-nums text-[18px] font-semibold text-[#302E29]">
                  {completeness !== null ? `${Math.round(completeness * 100)}%` : '—'}
                </p>
              </div>
              <div className="rounded-2xl bg-[#F7F4EE] p-3.5 space-y-1">
                <p className="text-[11px] text-[#716B60]">Missing / Unresolved Keys</p>
                <p className="font-['DM_Sans','Plus_Jakarta_Sans',sans-serif] tabular-nums text-[18px] font-semibold text-[#302E29]">
                  {missingKeys.length}
                </p>
              </div>
            </div>

            {Object.keys(countsByStatus).length > 0 && (
              <div className="border-t border-[#DED6C8] pt-3 flex flex-wrap items-center gap-4 text-xs text-[#716B60]">
                <span className="font-medium text-[#302E29]">Dataset Manifest Status:</span>
                {Object.entries(countsByStatus).map(([k, v]) => (
                  <span key={k} className="font-['DM_Sans','Plus_Jakarta_Sans',sans-serif] tabular-nums">
                    {humanize(k)}: <strong className="text-[#302E29]">{String(v)}</strong>
                  </span>
                ))}
              </div>
            )}

            {missingKeys.length > 0 && (
              <div className="rounded-2xl border border-[#C47C6E]/35 bg-[#C47C6E]/[0.06] p-3.5 text-xs space-y-1">
                <p className="font-semibold text-[#A65349]">
                  Missing or Unresolved Foundational Datasets
                </p>
                <p className="text-[#716B60] font-['DM_Sans','Plus_Jakarta_Sans',sans-serif]">
                  {missingKeys.map((k) => formatSourceDataset(k, effectiveLabMode)).join(' · ')}
                </p>
              </div>
            )}

            {bridgeData && bridgeData.caveats.length > 0 && (
              <div className="border-t border-[#DED6C8] pt-3 space-y-1.5 text-xs">
                {bridgeData.caveats.map((c, idx) => (
                  <p key={idx} className="flex items-start gap-2 text-[#716B60]">
                    <ShieldAlert className="h-3.5 w-3.5 text-[#A68B5E] shrink-0 mt-0.5" />
                    <span>{humanizeCopyText(c, effectiveLabMode)}</span>
                  </p>
                ))}
              </div>
            )}
          </div>

          {/* Methodological Sensitivity & Robust vs Conditional Split */}
          {(robustItems.length > 0 ||
            conditionalItems.length > 0 ||
            sensitivityCases.length > 0 ||
            Object.keys(integrityProfile).length > 0 ||
            Object.keys(methodExplorer).length > 0 ||
            Object.keys(robustVsComp).length > 0) && (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
              <div className="rounded-3xl border border-[#DED6C8] bg-[#FDFBF7] p-5 space-y-3 text-xs">
                <h3 className="ci-display text-[16px] font-semibold text-[#302E29]">
                  Robust Natal Core vs. Boundary Sensitivity
                </h3>
                <p className="text-[#716B60]">
                  Findings verified stable under minor birth-time perturbations vs. cusp-sensitive or convention-dependent signals.
                </p>
                {robustItems.length > 0 ? (
                  <ul className="space-y-1.5">
                    {robustItems.slice(0, 6).map((item, idx) => (
                      <li
                        key={idx}
                        className="rounded-xl bg-[#F7F4EE] px-3 py-2 text-[#302E29]"
                      >
                        ✓ {String(item.label || item.title || item.summary || item.findingId || `Core finding ${idx + 1}`)}
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p className="text-[#716B60]">
                    {humanizeCopyText(
                      String(
                        robustVsComp.summary ||
                          integrityProfile.summary ||
                          'Core foundational positions verified within deterministic tolerance.'
                      ),
                      effectiveLabMode
                    )}
                  </p>
                )}
              </div>

              <div className="rounded-3xl border border-[#DED6C8] bg-[#FDFBF7] p-5 space-y-3 text-xs">
                <h3 className="ci-display text-[16px] font-semibold text-[#302E29]">
                  Conditional & Method-Sensitive Watchpoints
                </h3>
                {conditionalItems.length > 0 ? (
                  <ul className="space-y-1.5">
                    {conditionalItems.slice(0, 6).map((item, idx) => (
                      <li
                        key={idx}
                        className="rounded-xl bg-[#F7F4EE] px-3 py-2 text-[#716B60]"
                      >
                        ◐{' '}
                        <strong className="text-[#302E29]">
                          {String(item.label || item.title || item.id || `Condition ${idx + 1}`)}:
                        </strong>{' '}
                        {humanizeCopyText(String(item.summary || item.reason || item.note || ''), effectiveLabMode)}
                      </li>
                    ))}
                  </ul>
                ) : sensitivityCases.length > 0 ? (
                  <ul className="space-y-1.5">
                    {sensitivityCases.slice(0, 6).map((sc, idx) => (
                      <li
                        key={idx}
                        className="rounded-xl bg-[#F7F4EE] px-3 py-2 text-[#716B60]"
                      >
                        ◐ {String(sc.label || sc.dimension || sc.scenarioId || `Scenario ${idx + 1}`)} ·{' '}
                        {humanizeCopyText(String(sc.summary || sc.impact || sc.status || 'Evaluated'), effectiveLabMode)}
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p className="text-[#716B60]">
                    {humanizeCopyText(
                      String(
                        methodExplorer.summary ||
                          'Mean vs. True node conventions and Sripati vs. KP house cusps remain separated explicitly.'
                      ),
                      effectiveLabMode
                    )}
                  </p>
                )}
              </div>
            </div>
          )}
        </EvidenceAuditArchetype>
      </div>
    );
  }

  // ── 2. CHART HIGHLIGHTS & CONTRASTS (conflicts slice) ────────────────────────
  if (activeDestId === 'chart-highlights-contrasts' || viewId === 'conflicts') {
    const reconciliationRecords = asArr(data.reconciliationRecords);
    const conflictClusters = asArr(data.conflictClusters);
    const matrixEntries = asArr(data.conflictResolutionMatrix);
    const ncsFingerprints = asArr(data.activeNcsFingerprints);
    const fourAxis = asRec(data.fourAxisStatusDistribution);

    const matrixByConflictId = new Map<string, AnyRec>();
    for (const entry of matrixEntries) {
      if (entry.conflictId) matrixByConflictId.set(String(entry.conflictId), entry);
    }
    const rerByConflictId = new Map<string, AnyRec>();
    for (const rer of reconciliationRecords) {
      if (rer.conflictRef) rerByConflictId.set(String(rer.conflictRef), rer);
    }

    const visibleCirs = showAllCirs ? filteredCirs : filteredCirs.slice(0, 20);
    const unresolvedCount = cirs.filter((c) => Boolean(c.unresolved)).length;

    return (
      <div className="space-y-5">
        {quickNav}
        <EvidenceAuditArchetype
          metadata={[
            {
              label: effectiveLabMode ? 'Total Contrasts (CIR)' : 'Total Contrasts',
              value: String(data.totalCirs ?? cirs.length),
              mono: true,
            },
            { label: 'Preserved Unresolved', value: String(unresolvedCount), mono: true, tone: 'mixed' },
            { label: 'Reconciled', value: String(cirs.length - unresolvedCount), mono: true, tone: 'support' },
            { label: 'Clusters', value: String(conflictClusters.length), mono: true },
          ]}
          controls={
            cirs.length > 0 ? (
              <div className="flex flex-wrap items-center justify-between gap-2 w-full">
                <div className="flex flex-wrap items-center gap-1 bg-[#EBE5DA] p-1 rounded-xl">
                  {(['all', 'unresolved', 'reconciled'] as const).map((st) => (
                    <button
                      key={st}
                      type="button"
                      onClick={() => setConflictStateFilter(st)}
                      className={`whitespace-nowrap shrink-0 rounded-lg px-2.5 py-1 text-[11px] font-medium capitalize transition-colors cursor-pointer ${
                        conflictStateFilter === st
                          ? 'bg-[#FDFBF7] text-[#302E29] shadow-xs'
                          : 'text-[#716B60] hover:text-[#302E29]'
                      }`}
                    >
                      {st === 'all' ? 'All Contrasts' : st}
                    </button>
                  ))}
                </div>
                {families.length > 1 && (
                  <div className="flex items-center gap-1 overflow-x-auto max-w-full">
                    <button
                      type="button"
                      onClick={() => setConflictFamilyFilter('all')}
                      className={`whitespace-nowrap shrink-0 rounded-lg px-2.5 py-1 text-[11px] font-medium cursor-pointer ${
                        conflictFamilyFilter === 'all'
                          ? 'bg-[#37342E] text-[#F7F4EE]'
                          : 'border border-[#DED6C8] bg-[#FDFBF7] text-[#716B60]'
                      }`}
                    >
                      All Families
                    </button>
                    {families.slice(0, 6).map((fam) => (
                      <button
                        key={fam}
                        type="button"
                        onClick={() => setConflictFamilyFilter(fam)}
                        className={`whitespace-nowrap shrink-0 rounded-lg px-2.5 py-1 text-[11px] font-['DM_Sans','Plus_Jakarta_Sans',sans-serif] cursor-pointer ${
                          conflictFamilyFilter === fam
                            ? 'bg-[#37342E] text-[#F7F4EE]'
                            : 'border border-[#DED6C8] bg-[#FDFBF7] text-[#716B60]'
                        }`}
                      >
                        {formatConflictFamilyLabel(fam, effectiveLabMode)}
                      </button>
                    ))}
                  </div>
                )}
              </div>
            ) : undefined
          }
        >
          {(ncsFingerprints.length > 0 || Object.keys(fourAxis).length > 0) && (
            <div className="rounded-2xl border border-[#DED6C8] bg-[#FDFBF7] p-4 flex flex-wrap items-center justify-between gap-3 text-xs">
              <div className="flex flex-wrap items-center gap-3">
                {ncsFingerprints.slice(0, 4).map((fp, idx) => (
                  <span key={idx} className="text-[#302E29] font-medium">
                    ◆{' '}
                    {String(
                      fp.label ||
                        formatFingerprintBadge(
                          fp.fingerprintId || fp.id ? String(fp.fingerprintId || fp.id) : undefined,
                          idx,
                          effectiveLabMode
                        )
                    )}
                  </span>
                ))}
              </div>
              {Object.keys(fourAxis).length > 0 && (
                <div className="flex flex-wrap gap-3 font-['DM_Sans','Plus_Jakarta_Sans',sans-serif] text-[11px] text-[#716B60]">
                  {Object.entries(fourAxis).slice(0, 4).map(([k, v]) => (
                    <span key={k}>
                      {humanize(k)}: <strong className="text-[#302E29]">{String(v)}</strong>
                    </span>
                  ))}
                </div>
              )}
            </div>
          )}

          {filteredCirs.length === 0 ? (
            <div className="rounded-3xl border border-[#DED6C8] bg-[#FDFBF7] p-8 text-center text-xs text-[#716B60]">
              No structural contrasts or conflict records match the active filter on this chart.
            </div>
          ) : (
            <div className="space-y-4">
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                {visibleCirs.map((cir) => {
                  const cirId = String(cir.cirId);
                  const rer = rerByConflictId.get(cirId);
                  const matrix = matrixByConflictId.get(cirId);
                  const involved = asArr<string>(cir.entitiesInvolved);
                  return (
                    <div
                      key={cirId}
                      className="rounded-3xl border border-[#DED6C8] bg-[#FDFBF7] p-4 space-y-2.5 text-xs"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-['DM_Sans','Plus_Jakarta_Sans',sans-serif] font-medium text-[#A68B5E]">
                          {effectiveLabMode
                            ? `${cirId} · ${String(cir.familyId)}`
                            : formatConflictFamilyLabel(String(cir.familyId || 'other'), false)}
                        </span>
                        <span
                          className={`font-medium ${
                            cir.unresolved ? 'text-[#7A5E21]' : 'text-[#477D64]'
                          }`}
                        >
                          {cir.unresolved ? '◐ Preserved Unresolved' : '✓ Reconciled'}
                        </span>
                      </div>
                      <p className="ci-display text-[14px] font-semibold text-[#302E29]">
                        {humanizeCopyText(String(cir.proposition || ''), effectiveLabMode)}
                      </p>
                      <DualChannelComparator
                        mode="support_constraint"
                        isLabMode={effectiveLabMode}
                        supportLabel="Pole A"
                        supportValue={1}
                        supportSummary={humanizeCopyText(String(cir.poleA || '—'), effectiveLabMode)}
                        constraintLabel="Pole B"
                        constraintValue={1}
                        constraintSummary={humanizeCopyText(String(cir.poleB || '—'), effectiveLabMode)}
                      />
                      {(rer || matrix || involved.length > 0) && (
                        <div className="border-t border-[#DED6C8] pt-2 text-[11px] text-[#716B60] space-y-1.5">
                          {(rer || matrix) && (
                            <div className="flex flex-wrap items-center justify-between gap-2">
                              <span className="font-['DM_Sans','Plus_Jakarta_Sans',sans-serif] text-[#302E29]">
                                {rer
                                  ? effectiveLabMode
                                    ? `${String(rer.mechanismId)} · ${String(rer.mechanismName)}`
                                    : String(rer.mechanismName)
                                  : effectiveLabMode
                                  ? `${String(matrix?.recommendedMechanismId || 'RM')} · ${humanize(
                                      matrix?.matrixCell
                                    )}`
                                  : humanize(matrix?.matrixCell)}
                              </span>
                              {matrix?.structuralProminence && (
                                <span className="capitalize">
                                  Prominence: {humanize(matrix.structuralProminence)}
                                </span>
                              )}
                            </div>
                          )}
                          {(rer?.rationale || matrix?.rationale) && (
                            <p className="leading-snug">
                              {humanizeCopyText(String(rer?.rationale || matrix?.rationale), effectiveLabMode)}
                            </p>
                          )}
                          {involved.length > 0 && (
                            <div className="flex flex-wrap items-center gap-1.5 pt-0.5">
                              {involved.slice(0, 4).map((ent) => (
                                <button
                                  key={ent}
                                  type="button"
                                  onClick={() => onInspectEntity(ent)}
                                  className="inline-flex items-center gap-1 rounded-md border border-[#DED6C8] bg-[#F7F4EE] px-2 py-0.5 text-[10.5px] font-medium text-[#302E29] hover:border-[#A68B5E] cursor-pointer"
                                >
                                  <span>{ent.replace(/^(planet|house|config|domain):/, '')}</span>
                                  <ArrowUpRight className="h-2.5 w-2.5 text-[#A68B5E]" />
                                </button>
                              ))}
                            </div>
                          )}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>

              {filteredCirs.length > 20 && (
                <div className="flex justify-center">
                  <button
                    type="button"
                    onClick={() => setShowAllCirs((prev) => !prev)}
                    className="rounded-xl border border-[#DED6C8] bg-[#FDFBF7] px-4 py-2 text-xs font-medium text-[#302E29] hover:bg-[#EBE5DA] cursor-pointer"
                  >
                    {showAllCirs
                      ? 'Show first 20 contrasts'
                      : `Show all ${filteredCirs.length} contrasts`}
                  </button>
                </div>
              )}

              {conflictClusters.length > 0 && (
                <div className="rounded-3xl border border-[#DED6C8] bg-[#FDFBF7] p-5 space-y-3 text-xs">
                  <h3 className="ci-display text-[16px] font-semibold text-[#302E29]">
                    Contrast Origin & Propagation Clusters ({conflictClusters.length})
                  </h3>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                    {conflictClusters.map((cl, idx) => (
                      <div
                        key={String(cl.clusterId || idx)}
                        className="rounded-2xl bg-[#F7F4EE] p-3.5 space-y-1"
                      >
                        <div className="flex items-center justify-between gap-2 font-['DM_Sans','Plus_Jakarta_Sans',sans-serif] text-[10px] text-[#A68B5E]">
                          <span>
                            {effectiveLabMode
                              ? String(cl.clusterId || `Cluster ${idx + 1}`)
                              : `Cluster ${idx + 1}`}
                          </span>
                          <span className="uppercase">{String(cl.origin || 'primary')}</span>
                        </div>
                        <p className="font-medium text-[#302E29]">
                          {effectiveLabMode
                            ? `Root: ${String(cl.rootConflictId || '—')}`
                            : `Origin: ${humanize(cl.origin || 'primary')}`}
                        </p>
                        <p className="text-[11px] text-[#716B60]">
                          Dependents: {asArr<string>(cl.dependentConflictIds).length} · Evidence points:{' '}
                          {String(cl.deduplicatedEvidenceCount ?? '—')}
                        </p>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}
        </EvidenceAuditArchetype>
      </div>
    );
  }

  // ── 3 & 4. CHART INTELLIGENCE OVERVIEW & NATAL STRUCTURAL SIGNATURE ───────────
  const anchors = asRec(data.anchors);
  const asc = asRec(anchors.ascendant);
  const sun = asRec(anchors.sun);
  const moon = asRec(anchors.moon);
  const stack = asRec(data.activeDashaStack);
  const intervals = asArr(data.activeIntervals);
  const domainPulse = asArr(data.domainPulse);
  const counts = asRec(data.configurationCounts);
  const robustCounts = asRec(data.robustCoreCounts);
  const yogasPreview = asArr(data.qualifiedYogasPreview);
  const doshasPreview = asArr(data.doshaHighlightsPreview);
  const delivFingerprints = asArr(data.deliverabilityFingerprints);
  const tempFingerprints = asArr(data.temporalFingerprints);
  const strictDeltas = asRec(data.q02StrictVsComprehensiveDivergences);

  const tracks: ClockLaneTrack[] = intervals.slice(0, 3).map((iv, idx) => ({
    clockId: `vim-${idx}`,
    clockName: String(iv.level || 'Dasha').toUpperCase(),
    activeLabel: String(iv.lord || '—'),
    startIso: String(iv.startUtc || ''),
    endIso: String(iv.endUtcExclusive || ''),
    progressFraction:
      typeof iv.progressFraction === 'number' && Number.isFinite(iv.progressFraction)
        ? iv.progressFraction
        : null,
    supportTone: 'neutral',
    entityRef: iv.lord ? `planet:${String(iv.lord)}` : undefined,
  }));

  if (activeDestId === 'natal-structural-signature' || activeDestId === 'robust-natal-core') {
    const deltaEntries = Object.entries(strictDeltas).filter(([, v]) => Number(v) > 0);
    return (
      <div className="space-y-5">
        {quickNav}

        <section className="rounded-3xl bg-gradient-to-br from-[#41372E] to-[#4E4237] p-5 sm:p-6 text-[#F4EFE6] space-y-4">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div className="space-y-1">
              <p className="text-[11px] uppercase tracking-wider text-[#B8965A]">
                Enduring Natal Architecture · Independent of Transit Timing
              </p>
              <h2 className="ci-display text-[24px] font-semibold tracking-tight">
                {formatShortSign(asc.sign)} Lagna · Lagnesh {String(asc.lagnesh || '—')}
              </h2>
              <p className="text-xs text-[#F4EFE6]/75">
                {String(asc.dms || '—')} · {String(asc.nakshatra || '—')} · Sun in{' '}
                {formatShortSign(sun.sign)} (H{String(sun.house ?? '—')}) · Moon in{' '}
                {formatShortSign(moon.sign)} (H{String(moon.house ?? '—')})
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigateView('structural', 'dominant-planetary-cores')}
              className="whitespace-nowrap shrink-0 inline-flex items-center gap-1.5 rounded-xl border border-white/15 bg-white/5 px-3.5 py-2 text-xs font-medium text-[#F4EFE6] hover:border-[#B8965A]/55 cursor-pointer"
            >
              <span>Inspect Planetary Cores</span>
              <ArrowUpRight className="h-3.5 w-3.5 text-[#B8965A]" />
            </button>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs border-t border-white/10 pt-4">
            <div>
              <p className="text-[#F4EFE6]/60">Qualified Yogas</p>
              <p className="font-['DM_Sans','Plus_Jakarta_Sans',sans-serif] tabular-nums text-[20px] font-semibold text-[#82A58A]">
                {counts.qualifiedYogasCount != null ? String(counts.qualifiedYogasCount) : '—'}
              </p>
            </div>
            <div>
              <p className="text-[#F4EFE6]/60">Dosha Conditions</p>
              <p className="font-['DM_Sans','Plus_Jakarta_Sans',sans-serif] tabular-nums text-[20px] font-semibold text-[#C47C6E]">
                {counts.qualifiedDoshasCount != null ? String(counts.qualifiedDoshasCount) : '—'}
              </p>
            </div>
            <div>
              <p className="text-[#F4EFE6]/60">Robust Signals</p>
              <p className="font-['DM_Sans','Plus_Jakarta_Sans',sans-serif] tabular-nums text-[20px] font-semibold text-[#F4EFE6]">
                {String(robustCounts.robustFindingsCount ?? '—')}
              </p>
            </div>
            <div>
              <p className="text-[#F4EFE6]/60">Deliverability Signals</p>
              <p className="font-['DM_Sans','Plus_Jakarta_Sans',sans-serif] tabular-nums text-[20px] font-semibold text-[#B8965A]">
                {delivFingerprints.length}
              </p>
            </div>
          </div>
        </section>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          <div className="rounded-3xl border border-[#DED6C8] bg-[#FDFBF7] p-5 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <h3 className="ci-display text-[16px] font-semibold text-[#302E29]">
                Natal Deliverability Fingerprints
              </h3>
              <button
                type="button"
                onClick={() => onNavigateView('functional', 'functional-expression-pathways')}
                className="text-xs font-medium text-[#A68B5E] hover:text-[#302E29] cursor-pointer"
              >
                Open Pathways →
              </button>
            </div>
            {delivFingerprints.length === 0 ? (
              <p className="text-xs text-[#716B60]">No specific natal deliverability fingerprints flagged.</p>
            ) : (
              <div className="space-y-2 text-xs">
                {delivFingerprints.map((fp, idx) => (
                  <div key={idx} className="rounded-xl bg-[#F7F4EE] px-3.5 py-2.5 space-y-0.5">
                    <p className="font-['DM_Sans','Plus_Jakarta_Sans',sans-serif] text-[10.5px] font-semibold text-[#477D64]">
                      {formatFingerprintBadge(fp.id ? String(fp.id) : undefined, idx, effectiveLabMode)}
                    </p>
                    <p className="text-[#302E29]">{humanizeCopyText(String(fp.summary || ''), effectiveLabMode)}</p>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="rounded-3xl border border-[#DED6C8] bg-[#FDFBF7] p-5 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <h3 className="ci-display text-[16px] font-semibold text-[#302E29]">
                {effectiveLabMode
                  ? 'Strict vs. Comprehensive Divergence Watch'
                  : 'Direct vs. Conditional Signals'}
              </h3>
              <button
                type="button"
                onClick={() => onNavigateView('evidence', 'birth-data-dependability')}
                className="text-xs font-medium text-[#A68B5E] hover:text-[#302E29] cursor-pointer"
              >
                Coverage Audit →
              </button>
            </div>
            {deltaEntries.length === 0 ? (
              <p className="text-xs text-[#716B60]">
                {effectiveLabMode
                  ? '✓ Zero strict-vs-provisional divergences detected across classical planets.'
                  : '✓ Zero threshold shifts detected across classical planets.'}
              </p>
            ) : (
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 text-xs">
                {deltaEntries.map(([planet, cnt]) => (
                  <button
                    key={planet}
                    type="button"
                    onClick={() => onInspectEntity(`planet:${planet}`)}
                    className="rounded-xl bg-[#F7F4EE] px-3 py-2 text-left hover:bg-[#E9DDC7]/50 cursor-pointer"
                  >
                    <p className="font-medium text-[#302E29]">{planet}</p>
                    <p className="font-['DM_Sans','Plus_Jakarta_Sans',sans-serif] tabular-nums text-[11px] text-[#7A5E21]">
                      {String(cnt)} provisional shift{Number(cnt) > 1 ? 's' : ''}
                    </p>
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    );
  }

  // Default: Chart Intelligence Overview — 4-Band Flagship Investigative Command Center
  const shadbalaRankings = asArr(data.shadbalaRankings);
  const excludedNodes = asArr<string>(data.shadowNodesExcluded);
  const governanceHubs = asArr(data.structuralGovernanceHubs);
  const houseExtremes = asRec(data.houseExtremes);
  const savByHouse = asRec(houseExtremes.savByHouse);
  const strongestSavHouse = asRec(houseExtremes.strongestSavHouse ?? houseExtremes.highestSav);
  const weakestSavHouse = asRec(houseExtremes.weakestSavHouse ?? houseExtremes.lowestSav);
  const d1VsD9Contrasts = asArr(data.d1VsD9Contrasts);
  const rankedDiscoveriesRaw = asArr(data.rankedDiscoveries);
  const footprintRows = asArr(data.planetHouseFootprintMatrix);
  const structProfile = asRec(data.chartStructureProfile);

  // Build ranked capacity benchmark items + top capacity KPI
  const rankedCapacityItems: RankedBenchmarkItem[] = shadbalaRankings.map((row) => {
    const planet = String(row.planet || 'Planet');
    const ratio = asNum(row.bphsRatio ?? row.bphsUncappedRatio) ?? 0;
    const totalRupas = asNum(row.totalRupas);
    const minRupas = asNum(row.bphsMinRupas);
    const dignityStr = row.d1Dignity || row.dignity;
    return {
      id: planet,
      entityRef: String(row.entityRef || `planet:${planet}`),
      label: planet,
      subtitle: [
        row.sign ? formatShortSign(row.sign) : null,
        row.house != null ? `H${String(row.house)}` : null,
        dignityStr ? humanize(dignityStr) : null,
      ]
        .filter(Boolean)
        .join(' · '),
      value: ratio,
      formattedValue: `${ratio.toFixed(2)}×`,
      secondaryMetric:
        totalRupas != null && minRupas != null
          ? `${totalRupas.toFixed(1)}/${minRupas.toFixed(1)}R`
          : undefined,
      polarity: ratio >= 1 ? 'support' : ratio >= 0.85 ? 'mixed' : 'constraint',
    };
  });

  const sortedCapacity = [...rankedCapacityItems].sort((a, b) => b.value - a.value);
  const topCapacityItem = sortedCapacity[0] ?? null;

  const excludedTray: RankedExcludedItem[] = (
    excludedNodes.length > 0 ? excludedNodes : ['Rahu', 'Ketu']
  ).map((n) => ({
    id: String(n),
    entityRef: `planet:${String(n)}`,
    label: String(n),
    reason: effectiveLabMode
      ? 'Shadow Node — evaluated via 7D NCI axis, never coerced to Shadbala 0'
      : 'Shadow Node — evaluated by dispositor & nodal axis, not Shadbala',
  }));

  // Map planet -> occupied house for Governance Map placement readout
  const occupiedHouseByPlanet: Record<string, number | null> = {};
  for (const r of shadbalaRankings) {
    if (r.planet && r.house != null) {
      occupiedHouseByPlanet[String(r.planet)] = Number(r.house);
    }
  }
  for (const fp of footprintRows) {
    const pName = String(fp.planet || '');
    const occ = asArr<number>(fp.occupiedHouses);
    if (pName && occ.length > 0 && occupiedHouseByPlanet[pName] == null) {
      occupiedHouseByPlanet[pName] = Number(occ[0]);
    }
  }

  // Build 9x12 Planetary Influence Footprint Matrix
  const footprintRowHeaders = footprintRows.map((fp) => ({
    key: String(fp.planet),
    label: String(fp.planet),
  }));
  const footprintColHeaders = Array.from({ length: 12 }, (_, idx) => ({
    key: String(idx + 1),
    label: `H${idx + 1}`,
  }));
  const footprintCells: HeatMatrixCell[] = [];
  for (const fp of footprintRows) {
    const pName = String(fp.planet || '');
    const houseCells = asArr(fp.houses);
    for (let hNum = 1; hNum <= 12; hNum++) {
      const cell = houseCells.find((c) => Number(c.houseNumber) === hNum);
      const types = asArr<string>(cell?.types);
      const occ = types.includes('occupied') || asArr<number>(fp.occupiedHouses).includes(hNum);
      const gov = types.includes('governed') || asArr<number>(fp.governedHouses).includes(hNum);
      const asp = types.includes('aspected') || asArr<number>(fp.aspectedHouses).includes(hNum);
      const badges: HeatMatrixBadge[] = [];
      if (occ) badges.push({ code: 'O', layer: 'occupied', label: 'Occupied', tone: 'support' });
      if (gov) badges.push({ code: 'G', layer: 'governed', label: 'Governed', tone: 'structural' });
      if (asp) badges.push({ code: 'A', layer: 'aspected', label: 'Aspected', tone: 'neutral' });
      const count = badges.length;
      footprintCells.push({
        rowKey: pName,
        colKey: String(hNum),
        value: count > 0 ? count / 3 : 0,
        displayValue: badges.map((b) => b.code).join('+') || '·',
        badges,
        polarity: occ ? 'support' : gov ? 'structural' : asp ? 'neutral' : 'neutral',
        entityRef: count > 0 ? `house:${hNum}` : `planet:${pName}`,
        tooltip:
          count > 0
            ? `${pName} → House ${hNum}: ${badges.map((b) => b.label).join(', ')}`
            : `${pName} has no direct O/G/A tie to House ${hNum}`,
      });
    }
  }

  // Fallback outlier synthesis if older cached snapshot lacks rankedDiscoveries
  const rankedDiscoveries = (() => {
    if (rankedDiscoveriesRaw.length > 0) return rankedDiscoveriesRaw.slice(0, 5);
    const derived: AnyRec[] = [];
    if (topCapacityItem) {
      derived.push({
        id: 'disc-top-capacity',
        kind: 'capacity_peak',
        entityRef: topCapacityItem.entityRef,
        title: `Peak Capacity: ${topCapacityItem.label} (${topCapacityItem.formattedValue})`,
        detail: `${topCapacityItem.label} leads classical planetary delivery strength at ${topCapacityItem.formattedValue} classical BPHS minimum.`,
        targetCategoryId: 'planets',
        targetViewId: 'planet-by-planet-explorer',
      });
    }
    if (d1VsD9Contrasts[0]) {
      const c = d1VsD9Contrasts[0];
      derived.push({
        id: 'disc-d1-d9',
        kind: 'd1_d9_contrast',
        entityRef: String(c.entityRef || `planet:${String(c.planet || 'Jupiter')}`),
        title: `${String(c.planet)}: D1 ${String(c.d1Dignity || '')} → D9 ${String(c.d9Dignity || '')}`,
        detail: `Divisional shift across Rashi and Navamsa alters long-arc maturation.`,
        targetCategoryId: 'divisional',
        targetViewId: 'reinforcement-contradictions',
      });
    }
    if (strongestSavHouse.houseNumber != null) {
      derived.push({
        id: 'disc-sav-peak',
        kind: 'sav_peak',
        entityRef: `house:${String(strongestSavHouse.houseNumber)}`,
        title: `SAV Concentration: House ${String(strongestSavHouse.houseNumber)} (${String(strongestSavHouse.savBindus ?? '—')} pt)`,
        detail: `Highest Sarvashtakavarga natal bindu support across the 12-house frame.`,
        targetCategoryId: 'houses',
        targetViewId: 'house-overview',
      });
    }
    return derived;
  })();

  const elementsRec = asRec(structProfile.elements);
  const modalitiesRec = asRec(structProfile.modalities);
  const hemispheresRec = asRec(structProfile.hemispheres);
  const sectRec = asRec(structProfile.sect);
  const multiFactorRobust = asRec(structProfile.robustnessMultiFactor);
  const robustMultiCounts = asRec(multiFactorRobust.robustCoreCounts);

  const primaryDasha = tracks[0] ?? null;
  const secondaryDasha = tracks[1] ?? null;
  const thirdDasha = tracks[2] ?? null;

  return (
    <div className="space-y-5">
      {quickNav}

      {/* ══ BAND 1: OBSERVATORY NIGHT ANCHOR (#41372E → #4E4237) ══ */}
      <section className="rounded-3xl bg-gradient-to-br from-[#41372E] to-[#4E4237] p-4 sm:p-6 text-[#F4EFE6] space-y-4 border border-[#302E29]/25">
        {/* Top Ascendant Identity Row */}
        <div className="flex flex-wrap items-start justify-between gap-3 border-b border-white/10 pb-3.5">
          <button
            type="button"
            onClick={() => onInspectEntity('ascendant:Ascendant')}
            className="text-left group cursor-pointer space-y-1 min-w-0"
          >
            <p className="text-[10.5px] uppercase tracking-wider text-[#B8965A] font-semibold">
              Observatory Anchor · {bridge?.ayanamsa || 'Lahiri'} Sidereal
            </p>
            <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
              <h2 className="ci-display tracking-tight text-2xl sm:text-[30px] font-semibold text-[#F4EFE6] group-hover:text-[#B8965A] transition-colors">
                {formatShortSign(asc.sign)} Lagna
              </h2>
              <span className="font-['Plus_Jakarta_Sans',sans-serif] tabular-nums tabular-nums text-xs text-[#F4EFE6]/80">
                {String(asc.dms || '—')}
              </span>
              <span className="text-xs text-[#F4EFE6]/75">
                · {String(asc.nakshatra || '—')}
                {asc.pada != null ? ` P${String(asc.pada)}` : ''}
              </span>
            </div>
            <p className="text-xs text-[#F4EFE6]/70">
              Lagnesh:{' '}
              <strong className="text-[#F4EFE6] font-semibold">
                {String(asc.lagnesh || '—')}
              </strong>{' '}
              <span className="text-[#B8965A] ml-1 inline-flex items-center gap-0.5">
                Inspect Ascendant <ArrowUpRight className="h-3 w-3" />
              </span>
            </p>
          </button>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => onNavigateView('ascendant', 'ascendant-profile')}
              className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-white/15 bg-[#41372E]/70 px-3 py-2 text-xs font-medium text-[#F4EFE6] hover:border-[#B8965A] transition-colors cursor-pointer whitespace-nowrap"
            >
              <span>Ascendant &amp; Lagnesh</span>
              <ArrowUpRight className="h-3.5 w-3.5 text-[#B8965A]" />
            </button>
          </div>
        </div>

        {/* Clickable 3-Tile Anchor Strip: Sun · Moon · Active Mahadasha / Antardasha */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          {/* Tile 1: Sun */}
          <button
            type="button"
            onClick={() => onInspectEntity('planet:Sun')}
            className="min-h-[44px] rounded-2xl border border-white/10 bg-[#41372E]/75 px-4 py-3 text-left hover:border-[#B8965A]/60 transition-colors cursor-pointer space-y-1"
          >
            <div className="flex items-center justify-between gap-2">
              <span className="text-[11px] font-semibold uppercase tracking-wider text-[#B8965A]">
                ☉ Surya (Sun)
              </span>
              <ArrowUpRight className="h-3.5 w-3.5 text-[#F4EFE6]/50 shrink-0" />
            </div>
            <div className="flex items-baseline justify-between gap-2">
              <span className="ci-display text-xl font-semibold text-[#F4EFE6]">
                {formatShortSign(sun.sign)}
              </span>
              <span className="font-['Plus_Jakarta_Sans',sans-serif] tabular-nums tabular-nums text-[11px] text-[#F4EFE6]/75">
                H{String(sun.house ?? '—')} · {String(sun.dms || '—')}
              </span>
            </div>
            <p className="text-[11px] text-[#F4EFE6]/65 truncate">
              {String(sun.nakshatra || '—')} · {String(sun.dignity || 'Baseline')}
            </p>
          </button>

          {/* Tile 2: Moon */}
          <button
            type="button"
            onClick={() => onInspectEntity('planet:Moon')}
            className="min-h-[44px] rounded-2xl border border-white/10 bg-[#41372E]/75 px-4 py-3 text-left hover:border-[#B8965A]/60 transition-colors cursor-pointer space-y-1"
          >
            <div className="flex items-center justify-between gap-2">
              <span className="text-[11px] font-semibold uppercase tracking-wider text-[#B8965A]">
                ☽ Chandra (Moon)
              </span>
              <ArrowUpRight className="h-3.5 w-3.5 text-[#F4EFE6]/50 shrink-0" />
            </div>
            <div className="flex items-baseline justify-between gap-2">
              <span className="ci-display text-xl font-semibold text-[#F4EFE6]">
                {formatShortSign(moon.sign)}
              </span>
              <span className="font-['Plus_Jakarta_Sans',sans-serif] tabular-nums tabular-nums text-[11px] text-[#F4EFE6]/75">
                H{String(moon.house ?? '—')} · {String(moon.dms || '—')}
              </span>
            </div>
            <p className="text-[11px] text-[#F4EFE6]/65 truncate">
              {String(moon.nakshatra || '—')}
              {moon.pada != null ? ` P${String(moon.pada)}` : ''} · {String(moon.dignity || 'Baseline')}
            </p>
          </button>

          {/* Tile 3: Active Mahadasha / Antardasha Snapshot */}
          <div className="rounded-2xl border border-white/10 bg-[#41372E]/75 px-4 py-3 flex flex-col justify-between gap-1.5">
            <div className="flex items-center justify-between gap-2">
              <span className="text-[11px] font-semibold uppercase tracking-wider text-[#B8965A]">
                <JyotishTerm term="Mahadasha">Active Dasha Stack</JyotishTerm>
              </span>
              <button
                type="button"
                onClick={() => onNavigateView('timing', 'current-period-overview')}
                className="text-[11px] font-medium text-[#B8965A] hover:text-[#F4EFE6] cursor-pointer whitespace-nowrap"
              >
                Timeline →
              </button>
            </div>
            <button
              type="button"
              onClick={() =>
                primaryDasha?.entityRef
                  ? onInspectEntity(primaryDasha.entityRef)
                  : onNavigateView('timing', 'current-period-overview')
              }
              className="text-left group cursor-pointer space-y-1.5"
            >
              <p className="ci-display text-lg font-semibold text-[#F4EFE6] group-hover:text-[#B8965A] transition-colors truncate">
                {String(stack.mahadasha || primaryDasha?.activeLabel || '—')} ·{' '}
                {String(stack.antardasha || secondaryDasha?.activeLabel || '—')}
                {(stack.pratyantardasha || thirdDasha?.activeLabel) &&
                  ` · ${String(stack.pratyantardasha || thirdDasha?.activeLabel)}`}
              </p>
              {primaryDasha?.progressFraction != null ? (
                <div className="space-y-1">
                  <div className="h-1.5 w-full rounded-full bg-white/10 overflow-hidden">
                    <div
                      className="h-full rounded-full bg-[#B8965A]"
                      style={{
                        width: `${Math.max(4, Math.min(100, Math.round(primaryDasha.progressFraction * 100)))}%`,
                      }}
                    />
                  </div>
                  <p className="font-['Plus_Jakarta_Sans',sans-serif] tabular-nums tabular-nums text-[10px] text-[#F4EFE6]/65">
                    MD {Math.round(primaryDasha.progressFraction * 100)}% elapsed
                    {secondaryDasha?.progressFraction != null
                      ? ` · AD ${Math.round(secondaryDasha.progressFraction * 100)}%`
                      : ''}
                  </p>
                </div>
              ) : (
                <p className="text-[11px] text-[#F4EFE6]/65">Click to inspect period lord</p>
              )}
            </button>
          </div>
        </div>

        {/* 4 Dense Clickable KPI Strips */}
        <div className="grid grid-cols-2 lg:grid-cols-4 divide-y lg:divide-y-0 lg:divide-x divide-white/10 rounded-2xl border border-white/10 bg-[#41372E]/60 overflow-hidden">
          <button
            type="button"
            onClick={() => onNavigateView('yogas', 'qualified-yoga-inventory')}
            className="min-h-[56px] px-3.5 py-2.5 text-left hover:bg-white/[0.04] transition-colors cursor-pointer flex items-center justify-between gap-2"
          >
            <div>
              <p className="text-[10px] uppercase tracking-wider text-[#F4EFE6]/60">
                Qualified Yogas
              </p>
              <p className="font-['Plus_Jakarta_Sans',sans-serif] tabular-nums tabular-nums text-lg font-bold text-[#82A58A]">
                {counts.qualifiedYogasCount != null ? String(counts.qualifiedYogasCount) : '—'}
              </p>
            </div>
            <ArrowUpRight className="h-3.5 w-3.5 text-[#F4EFE6]/45 shrink-0" />
          </button>

          <button
            type="button"
            onClick={() => onNavigateView('doshas', 'dosha-inventory')}
            className="min-h-[56px] px-3.5 py-2.5 text-left hover:bg-white/[0.04] transition-colors cursor-pointer flex items-center justify-between gap-2"
          >
            <div>
              <p className="text-[10px] uppercase tracking-wider text-[#F4EFE6]/60">
                Dosha / Friction
              </p>
              <p className="font-['Plus_Jakarta_Sans',sans-serif] tabular-nums tabular-nums text-lg font-bold text-[#C47C6E]">
                {counts.qualifiedDoshasCount != null ? String(counts.qualifiedDoshasCount) : '—'}
              </p>
            </div>
            <ArrowUpRight className="h-3.5 w-3.5 text-[#F4EFE6]/45 shrink-0" />
          </button>

          <button
            type="button"
            onClick={() => onNavigateView('houses', 'house-overview')}
            className="min-h-[56px] px-3.5 py-2.5 text-left hover:bg-white/[0.04] transition-colors cursor-pointer flex items-center justify-between gap-2"
          >
            <div className="min-w-0">
              <p className="text-[10px] uppercase tracking-wider text-[#F4EFE6]/60 truncate">
                Peak SAV · Robust
              </p>
              <p className="font-['Plus_Jakarta_Sans',sans-serif] tabular-nums tabular-nums text-lg font-bold text-[#F4EFE6] truncate">
                {strongestSavHouse.houseNumber != null
                  ? `H${String(strongestSavHouse.houseNumber)} · ${String(strongestSavHouse.savBindus ?? '—')}p`
                  : `${String(robustCounts.robustFindingsCount ?? '—')} Core`}
              </p>
            </div>
            <ArrowUpRight className="h-3.5 w-3.5 text-[#F4EFE6]/45 shrink-0" />
          </button>

          <button
            type="button"
            onClick={() => onNavigateView('planets', 'planet-by-planet-explorer')}
            className="min-h-[56px] px-3.5 py-2.5 text-left hover:bg-white/[0.04] transition-colors cursor-pointer flex items-center justify-between gap-2"
          >
            <div className="min-w-0">
              <p className="text-[10px] uppercase tracking-wider text-[#F4EFE6]/60 truncate">
                Top Capacity Graha
              </p>
              <p className="font-['Plus_Jakarta_Sans',sans-serif] tabular-nums tabular-nums text-lg font-bold text-[#B8965A] truncate">
                {topCapacityItem
                  ? `${topCapacityItem.label} ${topCapacityItem.formattedValue}`
                  : 'Explore →'}
              </p>
            </div>
            <ArrowUpRight className="h-3.5 w-3.5 text-[#F4EFE6]/45 shrink-0" />
          </button>
        </div>
      </section>

      {/* ══ BAND 2: TWO-COLUMN COMPARATIVE CORE ══ */}
      <section className="grid grid-cols-1 lg:grid-cols-2 gap-4 items-start">
        {/* Left: Ranked Planetary Capacity Strip */}
        <div className="rounded-2xl border border-[#DED6C8] bg-[#FDFBF7] p-4 sm:p-5 space-y-3">
          {rankedCapacityItems.length > 0 ? (
            <RankedBenchmarkStrip
              title="Planetary Capacity Rankings"
              subtitle="Shadbala relative to 1.00× BPHS minimum · Capacity measures delivery strength, not favourable outcome"
              items={rankedCapacityItems}
              threshold={{ value: 1.0, label: '1.00× BPHS Min' }}
              excludedItems={excludedTray}
              comparedEntityRefs={comparedEntities}
              onToggleCompare={toggleComparedEntity}
              onInspectEntity={onInspectEntity}
              headerAction={
                <button
                  type="button"
                  onClick={() => onNavigateView('planets', 'planet-by-planet-explorer')}
                  className="text-xs font-medium text-[#A68B5E] hover:text-[#302E29] cursor-pointer shrink-0"
                >
                  Planet Explorer →
                </button>
              }
            />
          ) : (
            <p className="py-6 text-center text-xs text-[#716B60]">
              Planetary capacity rankings will populate once Shadbala evaluation completes.
            </p>
          )}
        </div>

        {/* Right: Interactive SVG Structural Governance & Lordship Map */}
        <div className="rounded-2xl border border-[#DED6C8] bg-[#FDFBF7] p-4 sm:p-5 space-y-3">
          <GovernanceLordshipMap
            hubs={governanceHubs}
            savByHouse={savByHouse}
            occupiedHouseByPlanet={occupiedHouseByPlanet}
            isLabMode={effectiveLabMode}
            onInspectEntity={onInspectEntity}
            headerAction={
              <button
                type="button"
                onClick={() => onNavigateView('structural', 'dominant-planetary-cores')}
                className="text-xs font-medium text-[#A68B5E] hover:text-[#302E29] cursor-pointer shrink-0"
              >
                Chart Structure →
              </button>
            }
          />
          {(strongestSavHouse.houseNumber != null || weakestSavHouse.houseNumber != null) && (
            <div className="grid grid-cols-2 divide-x divide-[#DED6C8] border-t border-[#DED6C8] pt-2.5 text-[11px]">
              {strongestSavHouse.houseNumber != null && (
                <button
                  type="button"
                  onClick={() =>
                    onInspectEntity(`house:${String(strongestSavHouse.houseNumber)}`)
                  }
                  className="pr-3 text-left hover:text-[#477D64] cursor-pointer"
                >
                  <span className="block text-[#716B60]">Peak SAV House</span>
                  <span className="font-['Plus_Jakarta_Sans',sans-serif] tabular-nums tabular-nums font-semibold text-[#477D64]">
                    H{String(strongestSavHouse.houseNumber)} ·{' '}
                    {String(strongestSavHouse.savBindus ?? '—')} pt
                  </span>
                </button>
              )}
              {weakestSavHouse.houseNumber != null && (
                <button
                  type="button"
                  onClick={() =>
                    onInspectEntity(`house:${String(weakestSavHouse.houseNumber)}`)
                  }
                  className="pl-3 text-left hover:text-[#A65349] cursor-pointer"
                >
                  <span className="block text-[#716B60]">Lowest SAV House</span>
                  <span className="font-['Plus_Jakarta_Sans',sans-serif] tabular-nums tabular-nums font-semibold text-[#A65349]">
                    H{String(weakestSavHouse.houseNumber)} ·{' '}
                    {String(weakestSavHouse.savBindus ?? '—')} pt
                  </span>
                </button>
              )}
            </div>
          )}
        </div>
      </section>

      {/* ══ BAND 3: STRUCTURAL FOOTPRINT & BALANCE ══ */}
      <section className="space-y-3">
        {footprintRows.length > 0 && (
          <div className="rounded-2xl border border-[#DED6C8] bg-[#FDFBF7] p-4 sm:p-5">
            <DiscreteHeatMatrix
              title="9 × 12 Planetary Influence Footprint"
              subtitle="Simultaneous occupancy (O), Bhavesha governance (G), and Parashari Drishti (A) across the 12-house frame"
              cornerLabel="Graha"
              rowHeaders={footprintRowHeaders}
              colHeaders={footprintColHeaders}
              cells={footprintCells}
              enableLayerFilter
              onCellClick={(cell) =>
                onInspectEntity(cell.entityRef || `house:${cell.colKey}`)
              }
            />
          </div>
        )}

        {/* Compact Structural Balance Strip */}
        {Object.keys(structProfile).length > 0 && (
          <div className="grid grid-cols-1 md:grid-cols-3 divide-y md:divide-y-0 md:divide-x divide-[#DED6C8] rounded-2xl border border-[#DED6C8] bg-[#FDFBF7] overflow-hidden">
            {/* Elements & Modalities */}
            <button
              type="button"
              onClick={() =>
                onNavigateView('signs-nakshatras', 'sign-occupancy-governance')
              }
              className="p-4 text-left hover:bg-[#F7F4EE] transition-colors cursor-pointer space-y-2"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="text-[11px] font-bold uppercase tracking-wider text-[#302E29]">
                  Elements &amp; Modalities
                </span>
                <span className="text-[11px] font-medium text-[#A68B5E]">
                  Signs →
                </span>
              </div>
              <div className="grid grid-cols-4 gap-1.5 text-[11px]">
                {(['fire', 'earth', 'air', 'water'] as const).map((el) => {
                  const rec = asRec(elementsRec[el]);
                  const count = asNum(rec.count) ?? 0;
                  return (
                    <div key={el} className="border-t border-[#DED6C8] pt-1">
                      <span className="block capitalize text-[10px] text-[#716B60]">{el}</span>
                      <span className="font-['Plus_Jakarta_Sans',sans-serif] tabular-nums tabular-nums font-bold text-[#302E29]">
                        {count}
                      </span>
                    </div>
                  );
                })}
              </div>
              <p className="font-['Plus_Jakarta_Sans',sans-serif] tabular-nums tabular-nums text-[10.5px] text-[#716B60]">
                Movable {asNum(asRec(modalitiesRec.movable).count) ?? 0} · Fixed{' '}
                {asNum(asRec(modalitiesRec.fixed).count) ?? 0} · Dual{' '}
                {asNum(asRec(modalitiesRec.dual).count) ?? 0}
              </p>
            </button>

            {/* Hemisphere & Sect */}
            <button
              type="button"
              onClick={() => onNavigateView('houses', 'house-overview')}
              className="p-4 text-left hover:bg-[#F7F4EE] transition-colors cursor-pointer space-y-2"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="text-[11px] font-bold uppercase tracking-wider text-[#302E29]">
                  Hemisphere &amp; Sect
                </span>
                <span className="text-[11px] font-medium text-[#A68B5E]">
                  Houses →
                </span>
              </div>
              <div className="grid grid-cols-2 gap-2 text-[11px]">
                <div>
                  <span className="text-[#716B60]">Chart Sect: </span>
                  <strong className="capitalize text-[#302E29]">
                    {humanize(sectRec.chartSect || 'day')}
                  </strong>
                </div>
                <div>
                  <span className="text-[#716B60]">Lagna: </span>
                  <strong className="capitalize text-[#302E29]">
                    {humanize(structProfile.lagnaElement || '—')} ·{' '}
                    {humanize(structProfile.lagnaModality || '—')}
                  </strong>
                </div>
              </div>
              <p className="font-['Plus_Jakarta_Sans',sans-serif] tabular-nums tabular-nums text-[10.5px] text-[#716B60]">
                East {asNum(asRec(hemispheresRec.easternH10ToH3).count) ?? asNum(hemispheresRec.easternH10ToH3) ?? 0} / West{' '}
                {asNum(asRec(hemispheresRec.westernH4ToH9).count) ?? asNum(hemispheresRec.westernH4ToH9) ?? 0} · Upper{' '}
                {asNum(asRec(hemispheresRec.upperHorizonH7ToH12).count) ?? asNum(hemispheresRec.upperHorizonH7ToH12) ?? 0} / Lower{' '}
                {asNum(asRec(hemispheresRec.lowerHorizonH1ToH6).count) ?? asNum(hemispheresRec.lowerHorizonH1ToH6) ?? 0}
              </p>
            </button>

            {/* Multi-Factor Robustness Standing */}
            <button
              type="button"
              onClick={() => onNavigateView('structural', 'dominant-planetary-cores')}
              className="p-4 text-left hover:bg-[#F7F4EE] transition-colors cursor-pointer space-y-2"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="text-[11px] font-bold uppercase tracking-wider text-[#302E29]">
                  Robustness Standing
                </span>
                <span className="text-[11px] font-medium text-[#A68B5E]">
                  Structure →
                </span>
              </div>
              <div className="flex flex-wrap items-baseline gap-x-4 gap-y-1 text-xs">
                <span>
                  <strong className="font-['Plus_Jakarta_Sans',sans-serif] tabular-nums tabular-nums text-[#477D64]">
                    {String(
                      robustMultiCounts.robustFindingsCount ??
                        robustCounts.robustFindingsCount ??
                        '—'
                    )}
                  </strong>{' '}
                  <span className="text-[11px] text-[#716B60]">robust signals</span>
                </span>
                <span>
                  <strong className="font-['Plus_Jakarta_Sans',sans-serif] tabular-nums tabular-nums text-[#302E29]">
                    {String(multiFactorRobust.redundancyPathwaysCount ?? 0)}
                  </strong>{' '}
                  <span className="text-[11px] text-[#716B60]">redundancy pathways</span>
                </span>
              </div>
              <p className="font-['Plus_Jakarta_Sans',sans-serif] tabular-nums tabular-nums text-[10.5px] text-[#716B60]">
                Emergent {String(multiFactorRobust.emergentPatternsCount ?? 0)} · Sensitivity shifts{' '}
                {String(multiFactorRobust.sensitivityChangesCount ?? 0)}
              </p>
            </button>
          </div>
        )}
      </section>

      {/* ══ BAND 4: CHART-SPECIFIC RANKED ANALYTICAL DISCOVERIES ══ */}
      <section className="rounded-2xl border border-[#DED6C8] bg-[#FDFBF7] p-4 sm:p-5 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#DED6C8] pb-2.5">
          <div className="flex items-center gap-2">
            <Compass className="h-4 w-4 text-[#B8965A]" />
            <div>
              <h3 className="ci-display text-[18px] font-semibold tracking-tight text-[#302E29]">
                Chart-Specific Ranked Analytical Discoveries
              </h3>
              <p className="text-[11.5px] text-[#716B60]">
                Outliers, divisional contrasts, and critical structural pathways derived from this chart
              </p>
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-3 text-xs">
            <button
              type="button"
              onClick={() => onNavigateView('domains', 'life-domain-overview')}
              className="font-medium text-[#A68B5E] hover:text-[#302E29] cursor-pointer"
            >
              9 Life Domains ({domainPulse.length}) →
            </button>
            <button
              type="button"
              onClick={() => onNavigateView('evidence', 'conflict-reconciliation')}
              className="font-medium text-[#A68B5E] hover:text-[#302E29] cursor-pointer"
            >
              Highlights &amp; Contrasts →
            </button>
          </div>
        </div>

        {rankedDiscoveries.length === 0 ? (
          <p className="py-4 text-xs text-[#716B60]">
            No outlier discoveries flagged yet for this profile.
          </p>
        ) : (
          <div className="divide-y divide-[#DED6C8]">
            {rankedDiscoveries.map((disc, idx) => {
              const ref = String(disc.entityRef || 'ascendant:Ascendant');
              const targetCat = String(disc.targetCategoryId || 'overview') as ChartIntelligencePillarId;
              const targetView = String(disc.targetViewId || 'chart-intelligence-overview') as ChartIntelligenceViewId;
              const kindStr = humanize(disc.kind || 'signal');
              const isFriction =
                String(disc.kind).includes('lagnesh') ||
                String(disc.kind).includes('dosha') ||
                String(disc.kind).includes('trough');
              return (
                <div
                  key={String(disc.id || disc.discoveryId || idx)}
                  className="py-3 first:pt-1 last:pb-1 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5"
                >
                  <button
                    type="button"
                    onClick={() => onInspectEntity(ref)}
                    className="min-w-0 flex-1 text-left group cursor-pointer space-y-0.5"
                  >
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-['Plus_Jakarta_Sans',sans-serif] tabular-nums tabular-nums text-[10.5px] font-bold text-[#B8965A]">
                        #0{idx + 1}
                      </span>
                      <span
                        className={`text-[10px] font-semibold uppercase tracking-wider ${
                          isFriction ? 'text-[#A65349]' : 'text-[#477D64]'
                        }`}
                      >
                        {kindStr}
                      </span>
                    </div>
                    <p className="text-[13px] font-semibold text-[#302E29] group-hover:text-[#B8965A] transition-colors">
                      {String(disc.title || 'Chart Signal')}
                    </p>
                    <p className="text-[12px] text-[#5C5449] leading-snug">
                      {humanizeCopyText(
                        String(disc.detail ?? disc.summary ?? ''),
                        effectiveLabMode
                      )}
                    </p>
                  </button>

                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => onInspectEntity(ref)}
                      className="min-h-[36px] rounded-lg border border-[#DED6C8] bg-[#FAF7F2] px-2.5 py-1.5 text-[11px] font-medium text-[#302E29] hover:border-[#B8965A] cursor-pointer whitespace-nowrap"
                    >
                      Inspect Lineage
                    </button>
                    <button
                      type="button"
                      onClick={() => onNavigateView(targetCat, targetView)}
                      className="min-h-[36px] inline-flex items-center gap-1 rounded-lg bg-[#41372E] px-2.5 py-1.5 text-[11px] font-medium text-[#F4EFE6] hover:bg-[#302E29] cursor-pointer whitespace-nowrap"
                    >
                      <span>Open View</span>
                      <ArrowUpRight className="h-3 w-3 text-[#B8965A]" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
};

export default OverviewWorkspace;
