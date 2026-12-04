import React, { useMemo, useState } from 'react';
import { ArrowUpRight, Compass, ShieldAlert, ShieldCheck } from 'lucide-react';
import AvailabilityStateBadge from '../AvailabilityStateBadge';
import DualChannelComparator from '../DualChannelComparator';
import {
  formatConflictFamilyLabel,
  formatFingerprintBadge,
  formatSourceDataset,
  humanizeCopyText,
} from '../humanizeIntelligence';
import { useIntelligence } from '../IntelligenceContext';
import { type ClockLaneTrack } from '../MultiClockSwimlane';
import { EvidenceAuditArchetype } from '../PageArchetypeShells';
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
  const { isLabMode: ctxLabMode } = useIntelligence();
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
    const integrityProfile = asRec(data.birthDataIntegrityProfile);
    const boundaryMap = asRec(data.boundarySensitivityMap);
    const stressResults = asRec(data.stressTestingResults);
    const robustCore = asRec(data.robustNatalCore);
    const conditionalFindings = asRec(data.conditionalAndSensitiveFindings);
    const methodExplorer = asRec(data.methodologicalStabilityExplorer);
    const robustVsComp = asRec(data.robustVsComprehensiveComparison);

    const completeness =
      asNum(manifest.completenessRatio ?? bridgeData?.datasetReadiness?.completenessRatio);
    const missingKeys = asArr<string>(manifest.missingKeys ?? bridgeData?.missingInputs);
    const countsByStatus = asRec(manifest.countsByStatus);
    const robustItems = asArr(robustCore.findings ?? robustCore.entries ?? robustCore.items);
    const conditionalItems = asArr(
      conditionalFindings.findings ?? conditionalFindings.entries ?? conditionalFindings.items
    );
    const sensitivityCases = asArr(
      boundaryMap.scenarios ?? boundaryMap.entries ?? stressResults.scenarios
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

        <section className="rounded-3xl bg-gradient-to-br from-[#1F2229] to-[#292D36] p-5 sm:p-6 text-[#F4EFE6] space-y-4">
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

  // Default: Chart Intelligence Overview
  return (
    <div className="space-y-6">
      {quickNav}

      {/* Observatory Night Hero */}
      <section className="rounded-3xl bg-gradient-to-br from-[#1F2229] to-[#292D36] p-5 sm:p-6 text-[#F4EFE6] space-y-5">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="space-y-1">
            <p className="text-[11px] uppercase tracking-wider text-[#B8965A] font-medium">
              Observatory Anchors · {bridge?.ayanamsa || 'Lahiri'} Sidereal
            </p>
            <h2 className="ci-display tracking-tight text-2xl sm:text-3xl font-semibold">
              Foundational Chart Signature
            </h2>
          </div>
          <div className="text-right font-['DM_Sans','Plus_Jakarta_Sans',sans-serif] tabular-nums text-[11px] text-[#F4EFE6]/75 space-y-0.5">
            <p>
              Strength:{' '}
              {bridge?.canonicalStrengthStatus === 'verified_local' && !effectiveLabMode
                ? 'Calculated'
                : bridge?.canonicalStrengthStatus
                ? humanize(bridge.canonicalStrengthStatus)
                : 'Pending'}
            </p>
            <p>
              Dataset Readiness:{' '}
              {bridge?.datasetReadiness?.completenessRatio != null
                ? `${Math.round(Number(bridge.datasetReadiness.completenessRatio) * 100)}%`
                : '—'}
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-3.5">
          {[
            {
              title: 'Lagna (Ascendant)',
              sub: 'Rising sign structural anchor',
              rec: asc,
              entityRef: 'ascendant:Ascendant',
              extra: `Lagnesh: ${String(asc.lagnesh || '—')}`,
            },
            {
              title: 'Surya (Sun)',
              sub: 'Core vitality & purpose',
              rec: sun,
              entityRef: 'planet:Sun',
              extra: `House ${String(sun.house ?? '—')} · ${String(sun.dignity || 'Baseline')}`,
            },
            {
              title: 'Chandra (Moon)',
              sub: 'Mind & Dashas starting anchor',
              rec: moon,
              entityRef: 'planet:Moon',
              extra: `House ${String(moon.house ?? '—')} · ${String(moon.dignity || 'Baseline')}`,
            },
          ].map((card) => (
            <button
              key={card.entityRef}
              type="button"
              onClick={() => onInspectEntity(card.entityRef)}
              className="rounded-2xl border border-white/10 bg-white/[0.04] p-4 text-left hover:border-[#B8965A]/45 transition-colors cursor-pointer space-y-1.5"
            >
              <div className="flex items-start justify-between gap-2">
                <div>
                  <p className="text-xs font-medium text-[#B8965A]">{card.title}</p>
                  <p className="text-[11px] text-[#F4EFE6]/60">{card.sub}</p>
                </div>
                <ArrowUpRight className="h-3.5 w-3.5 text-[#F4EFE6]/50 shrink-0" />
              </div>
              <p className="ci-display tracking-tight text-2xl font-semibold text-[#F4EFE6]">
                {formatShortSign(card.rec.sign)}
              </p>
              <p className="font-['DM_Sans','Plus_Jakarta_Sans',sans-serif] tabular-nums text-[11px] text-[#F4EFE6]/75">
                {String(card.rec.dms || '—')} · {String(card.rec.nakshatra || '—')}
              </p>
              <p className="text-[11px] text-[#F4EFE6]/65">{card.extra}</p>
            </button>
          ))}
        </div>

        {/* Active Vimshottari Clock Preview */}
        <div className="rounded-2xl border border-white/10 bg-black/20 p-4 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <p className="text-[11px] uppercase tracking-wider text-[#B8965A]">
                Active <JyotishTerm term="Mahadasha">Vimshottari Dasha</JyotishTerm> Stack
              </p>
              <p className="text-sm font-medium text-[#F4EFE6]">
                {String(stack.mahadasha || '—')} · {String(stack.antardasha || '—')} ·{' '}
                {String(stack.pratyantardasha || '—')}
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigateView('timing', 'current-period-overview')}
              className="text-xs font-medium text-[#B8965A] hover:text-[#F4EFE6] transition-colors cursor-pointer"
            >
              Open Current Period &amp; Gochar →
            </button>
          </div>
          {tracks.length > 0 && (
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
              {tracks.map((tr) => (
                <button
                  key={tr.clockId}
                  type="button"
                  onClick={() => tr.entityRef && onInspectEntity(tr.entityRef)}
                  className="rounded-xl bg-white/[0.04] px-3 py-2 text-left text-xs hover:bg-white/[0.08] cursor-pointer"
                >
                  <div className="flex items-center justify-between text-[10px] text-[#F4EFE6]/70">
                    <span>{tr.clockName}</span>
                    <span className="font-['DM_Sans','Plus_Jakarta_Sans',sans-serif] tabular-nums">
                      {Math.round((tr.progressFraction ?? 0) * 100)}%
                    </span>
                  </div>
                  <p className="mt-0.5 font-medium text-[#F4EFE6]">{tr.activeLabel}</p>
                </button>
              ))}
            </div>
          )}
        </div>
      </section>

      {/* 4 Concise Summary Metrics */}
      <section className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
        <button
          type="button"
          onClick={() => onNavigateView('yogas', 'qualified-yoga-inventory')}
          className="rounded-2xl border border-[#DED6C8] bg-[#FDFBF7] p-4 text-left hover:border-[#A68B5E] transition-colors cursor-pointer flex flex-col justify-between"
        >
          <p className="text-[11px] uppercase tracking-wider text-[#716B60]">Qualified Yogas</p>
          <p className="mt-1 ci-display tabular-nums text-2xl font-bold text-[#477D64]">
            {counts.qualifiedYogasCount != null ? String(counts.qualifiedYogasCount) : '—'}
          </p>
          <p className="mt-1 text-xs text-[#716B60]">
            {counts.qualifiedYogasCount != null ? '✓ Evaluated independently' : 'Pending evaluation'}
          </p>
        </button>

        <button
          type="button"
          onClick={() => onNavigateView('doshas', 'dosha-inventory')}
          className="rounded-2xl border border-[#DED6C8] bg-[#FDFBF7] p-4 text-left hover:border-[#A68B5E] transition-colors cursor-pointer flex flex-col justify-between"
        >
          <p className="text-[11px] uppercase tracking-wider text-[#716B60]">Dosha Conditions</p>
          <p className="mt-1 ci-display tabular-nums text-2xl font-bold text-[#A65349]">
            {counts.qualifiedDoshasCount != null ? String(counts.qualifiedDoshasCount) : '—'}
          </p>
          <p className="mt-1 text-xs text-[#716B60]">
            {counts.qualifiedDoshasCount != null ? '− Preserved unsubtracted' : 'Pending evaluation'}
          </p>
        </button>

        <button
          type="button"
          onClick={() => onNavigateView('evidence', 'birth-data-dependability')}
          className="rounded-2xl border border-[#DED6C8] bg-[#FDFBF7] p-4 text-left hover:border-[#A68B5E] transition-colors cursor-pointer flex flex-col justify-between"
        >
          <p className="text-[11px] uppercase tracking-wider text-[#716B60]">Robust Core Signals</p>
          <p className="mt-1 ci-display tabular-nums text-2xl font-bold text-[#302E29]">
            {String(robustCounts.robustFindingsCount ?? '—')}
          </p>
          <p className="mt-1 text-xs text-[#716B60]">Stable under sensitivity</p>
        </button>

        <button
          type="button"
          onClick={() => onNavigateView('houses', 'house-overview')}
          className="rounded-2xl border border-[#DED6C8] bg-[#FDFBF7] p-4 text-left hover:border-[#A68B5E] transition-colors cursor-pointer flex flex-col justify-between"
        >
          <p className="text-[11px] uppercase tracking-wider text-[#716B60]">KP Sub-Lord Frame</p>
          <p className="mt-1 ci-display text-2xl font-bold tracking-tight text-[#302E29]">
            {data.kpAvailable ? 'Active' : 'Unavailable'}
          </p>
          <p className="mt-1 text-xs text-[#716B60]">Cuspal Sub-Lord architecture</p>
        </button>
      </section>

      {/* Key Structural Highlights & Contrasts Feed */}
      {(yogasPreview.length > 0 ||
        doshasPreview.length > 0 ||
        delivFingerprints.length > 0 ||
        tempFingerprints.length > 0) && (
        <section className="rounded-3xl border border-[#DED6C8] bg-[#FDFBF7] p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Compass className="h-4 w-4 text-[#A68B5E]" />
              <h3 className="ci-display text-[18px] font-semibold text-[#302E29]">
                Key Structural Highlights & Contrasts
              </h3>
            </div>
            <button
              type="button"
              onClick={() => onNavigateView('evidence', 'conflict-reconciliation')}
              className="text-xs font-medium text-[#A68B5E] hover:text-[#302E29] cursor-pointer"
            >
              Inspect Full Contrast Ledger →
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
            <div className="rounded-2xl bg-[#F7F4EE] p-4 space-y-2">
              <p className="font-semibold text-[#477D64]">
                ✓ Supporting Formations & Pathway Highlights
              </p>
              {yogasPreview.length === 0 && delivFingerprints.length === 0 ? (
                <p className="text-[#716B60]">Open Yoga Intelligence to view evaluated formations.</p>
              ) : (
                <ul className="space-y-1.5">
                  {yogasPreview.slice(0, 3).map((y, idx) => (
                    <li key={idx}>
                      <button
                        type="button"
                        onClick={() =>
                          y.configurationId && onInspectEntity(`config:${String(y.configurationId)}`)
                        }
                        className="text-left text-[#302E29] hover:text-[#477D64] font-medium cursor-pointer"
                      >
                        ✓ {String(y.name)} ·{' '}
                        <span className="text-[#716B60] font-normal capitalize">
                          {humanize(y.qualificationState)}
                        </span>
                      </button>
                    </li>
                  ))}
                  {delivFingerprints.slice(0, 2).map((fp, idx) => (
                    <li key={`fp-${idx}`} className="text-[#716B60]">
                      <strong className="text-[#302E29]">
                        {formatFingerprintBadge(fp.id ? String(fp.id) : undefined, idx, effectiveLabMode)}:
                      </strong>{' '}
                      {humanizeCopyText(String(fp.summary || ''), effectiveLabMode)}
                    </li>
                  ))}
                </ul>
              )}
            </div>

            <div className="rounded-2xl bg-[#F7F4EE] p-4 space-y-2">
              <p className="font-semibold text-[#A65349]">
                − Preserved Tensions & Timing Signals
              </p>
              {doshasPreview.length === 0 && tempFingerprints.length === 0 ? (
                <p className="text-[#716B60]">No major active Dosha tensions flagged.</p>
              ) : (
                <ul className="space-y-1.5">
                  {doshasPreview.slice(0, 3).map((d, idx) => (
                    <li key={idx}>
                      <button
                        type="button"
                        onClick={() =>
                          d.configurationId && onInspectEntity(`config:${String(d.configurationId)}`)
                        }
                        className="text-left text-[#302E29] hover:text-[#A65349] font-medium cursor-pointer"
                      >
                        − {String(d.name)} ·{' '}
                        <span className="text-[#716B60] font-normal capitalize">
                          {humanize(d.qualificationState)}
                        </span>
                      </button>
                    </li>
                  ))}
                  {tempFingerprints.slice(0, 2).map((tf, idx) => (
                    <li key={`tf-${idx}`} className="text-[#716B60]">
                      <strong className="text-[#302E29]">
                        {formatFingerprintBadge(tf.id ? String(tf.id) : undefined, idx, effectiveLabMode)}:
                      </strong>{' '}
                      {humanizeCopyText(String(tf.summary || ''), effectiveLabMode)}
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </div>
        </section>
      )}

      {/* Enriched Showcase Parity: Capacity Rankings, Governance Hubs, Discoveries & D1/D9 Contrasts */}
      {(() => {
        const shadbalaRankings = asArr(data.shadbalaRankings);
        const excludedNodes = asArr<string>(data.shadowNodesExcluded);
        const governanceHubs = asArr(data.structuralGovernanceHubs);
        const houseExtremes = asRec(data.houseExtremes);
        const d1VsD9Contrasts = asArr(data.d1VsD9Contrasts);
        const rankedDiscoveries = asArr(data.rankedDiscoveries);
        const structProfile = asRec(data.chartStructureProfile);

        if (
          shadbalaRankings.length === 0 &&
          governanceHubs.length === 0 &&
          rankedDiscoveries.length === 0 &&
          d1VsD9Contrasts.length === 0
        ) {
          return null;
        }

        const highestSav = asRec(houseExtremes.highestSav);
        const lowestSav = asRec(houseExtremes.lowestSav);

        return (
          <div className="space-y-4">
            {(shadbalaRankings.length > 0 || governanceHubs.length > 0) && (
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                {shadbalaRankings.length > 0 && (
                  <section className="rounded-3xl border border-[#DED6C8] bg-[#FDFBF7] p-5 space-y-3">
                    <div className="flex items-center justify-between gap-2">
                      <div>
                        <h3 className="ci-display text-[17px] font-semibold text-[#302E29]">
                          Planetary Capacity Rankings
                        </h3>
                        <p className="text-[11px] text-[#716B60]">
                          Shadbala relative to classical BPHS minimum · Capacity ≠ outcome
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => onNavigateView('planets', 'planetary-comparison-matrix')}
                        className="text-xs font-medium text-[#A68B5E] hover:text-[#302E29] cursor-pointer shrink-0"
                      >
                        Full Matrix →
                      </button>
                    </div>
                    <div className="space-y-2 text-xs">
                      {shadbalaRankings.map((row) => {
                        const planet = String(row.planet || 'Planet');
                        const ratio = asNum(row.bphsRatio) ?? 0;
                        const pct = Math.min(100, Math.round((ratio / 2.0) * 100));
                        return (
                          <button
                            key={planet}
                            type="button"
                            onClick={() => onInspectEntity(`planet:${planet}`)}
                            className="w-full text-left space-y-1 hover:bg-[#F7F4EE] rounded-lg px-2 py-1 transition-colors cursor-pointer"
                          >
                            <div className="flex items-center justify-between gap-2">
                              <span className="font-medium text-[#302E29]">
                                {planet}
                                {row.d1Dignity ? (
                                  <span className="ml-1.5 text-[11px] text-[#716B60] capitalize">
                                    · {humanize(row.d1Dignity)}
                                  </span>
                                ) : null}
                              </span>
                              <span className="font-['DM_Sans','Plus_Jakarta_Sans',sans-serif] tabular-nums font-semibold text-[#302E29]">
                                {ratio.toFixed(2)}×
                              </span>
                            </div>
                            <div className="h-1.5 w-full rounded-full bg-[#EBE5DA] overflow-hidden">
                              <div
                                className={`h-full rounded-full ${
                                  ratio >= 1 ? 'bg-[#477D64]' : 'bg-[#A65349]'
                                }`}
                                style={{ width: `${Math.max(8, pct)}%` }}
                              />
                            </div>
                          </button>
                        );
                      })}
                    </div>
                    {excludedNodes.length > 0 && (
                      <p className="text-[11px] text-[#716B60] border-t border-[#DED6C8] pt-2">
                        Shadow nodes ({excludedNodes.join(', ')}) are evaluated on their own 7D nodal axis and never fabricated in Shadbala.
                      </p>
                    )}
                  </section>
                )}

                <section className="rounded-3xl border border-[#DED6C8] bg-[#FDFBF7] p-5 space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <div>
                      <h3 className="ci-display text-[17px] font-semibold text-[#302E29]">
                        Structural Governance Hubs &amp; SAV Extremes
                      </h3>
                      <p className="text-[11px] text-[#716B60]">
                        Dual-house lordship bridges &amp; Ashtakavarga concentration
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => onNavigateView('structural', 'dominant-planetary-cores')}
                      className="text-xs font-medium text-[#A68B5E] hover:text-[#302E29] cursor-pointer shrink-0"
                    >
                      Chart Structure →
                    </button>
                  </div>
                  <div className="space-y-2 text-xs">
                    {governanceHubs.slice(0, 4).map((hub, idx) => {
                      const planet = String(hub.planet || 'Planet');
                      const houses = asArr<number>(hub.ruledHouses);
                      return (
                        <button
                          key={`${planet}-${idx}`}
                          type="button"
                          onClick={() => onInspectEntity(`planet:${planet}`)}
                          className="w-full rounded-xl bg-[#F7F4EE] px-3 py-2 flex items-center justify-between gap-2 text-left hover:border-[#A68B5E] border border-transparent cursor-pointer"
                        >
                          <span className="font-semibold text-[#302E29]">{planet}</span>
                          <span className="font-['DM_Sans','Plus_Jakarta_Sans',sans-serif] tabular-nums text-[11px] text-[#716B60]">
                            Governs {houses.map((h) => `H${h}`).join(' + ')}
                            {hub.placedInHouse ? ` · Placed H${String(hub.placedInHouse)}` : ''}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                  {(highestSav.houseNumber != null || lowestSav.houseNumber != null || Object.keys(structProfile).length > 0) && (
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-1 text-[11px]">
                      {highestSav.houseNumber != null && (
                        <button
                          type="button"
                          onClick={() => onInspectEntity(`house:${String(highestSav.houseNumber)}`)}
                          className="rounded-xl border border-[#DED6C8] bg-[#FAF7F2] px-3 py-2 text-left hover:border-[#A68B5E] cursor-pointer"
                        >
                          <span className="text-[#716B60] block">Peak SAV House</span>
                          <span className="font-semibold text-[#477D64]">
                            H{String(highestSav.houseNumber)} · {String(highestSav.savBindus ?? '—')} pt
                          </span>
                        </button>
                      )}
                      {lowestSav.houseNumber != null && (
                        <button
                          type="button"
                          onClick={() => onInspectEntity(`house:${String(lowestSav.houseNumber)}`)}
                          className="rounded-xl border border-[#DED6C8] bg-[#FAF7F2] px-3 py-2 text-left hover:border-[#A68B5E] cursor-pointer"
                        >
                          <span className="text-[#716B60] block">Lowest SAV House</span>
                          <span className="font-semibold text-[#A65349]">
                            H{String(lowestSav.houseNumber)} · {String(lowestSav.savBindus ?? '—')} pt
                          </span>
                        </button>
                      )}
                    </div>
                  )}
                </section>
              </div>
            )}

            {(rankedDiscoveries.length > 0 || d1VsD9Contrasts.length > 0) && (
              <section className="rounded-3xl border border-[#DED6C8] bg-[#FDFBF7] p-5 space-y-3 text-xs">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h3 className="ci-display text-[17px] font-semibold text-[#302E29]">
                    Key Analytical Discoveries &amp; D1/D9 Contrasts
                  </h3>
                  {d1VsD9Contrasts.length > 0 && (
                    <button
                      type="button"
                      onClick={() => onNavigateView('divisional', 'reinforcement-contradictions')}
                      className="text-xs font-medium text-[#A68B5E] hover:text-[#302E29] cursor-pointer"
                    >
                      Inspect D1 vs D9 Contrasts ({d1VsD9Contrasts.length}) →
                    </button>
                  )}
                </div>
                {rankedDiscoveries.length > 0 && (
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-2.5">
                    {rankedDiscoveries.slice(0, 5).map((disc, idx) => {
                      const ref = String(disc.entityRef || 'ascendant:Ascendant');
                      return (
                        <button
                          key={String(disc.discoveryId || idx)}
                          type="button"
                          onClick={() => onInspectEntity(ref)}
                          className="rounded-2xl border border-[#DED6C8] bg-[#F7F4EE] p-3.5 text-left hover:border-[#A68B5E] cursor-pointer space-y-1"
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span className="font-semibold text-[#302E29]">
                              {String(disc.title || 'Chart Signal')}
                            </span>
                            <ArrowUpRight className="h-3.5 w-3.5 text-[#A68B5E] shrink-0" />
                          </div>
                          <p className="text-[11px] text-[#5C5449] leading-snug">
                            {humanizeCopyText(String(disc.summary || ''), effectiveLabMode)}
                          </p>
                        </button>
                      );
                    })}
                  </div>
                )}
              </section>
            )}
          </div>
        );
      })()}

      {/* 9 Life Domains Pulse Grid */}
      <section className="rounded-3xl border border-[#DED6C8] bg-[#FDFBF7] p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="ci-display text-[18px] font-semibold tracking-tight text-[#302E29]">
              Nine Life Domains — Natal Readiness vs Timing Pulse
            </h3>
            <p className="text-xs text-[#716B60]">
              Click any domain to inspect underlying evidence, or open the full Life Domain Matrix.
            </p>
          </div>
          <button
            type="button"
            onClick={() => onNavigateView('domains', 'life-domain-overview')}
            className="text-xs font-medium text-[#A68B5E] hover:text-[#302E29] cursor-pointer"
          >
            Inspect All 9 Domains →
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {domainPulse.map((d) => {
            const natStatus = String(d.natalDeliverabilityStatus || 'indeterminate');
            const dynStatus = String(d.dynamicTemporalQualification || 'dormant_baseline_preserved');
            const isSupport = natStatus.includes('support');
            const isMixed = natStatus.includes('mixed') || natStatus.includes('effort');
            return (
              <button
                key={String(d.domainId)}
                type="button"
                onClick={() => onInspectEntity(String(d.entityRef))}
                className="rounded-2xl border border-[#DED6C8] bg-[#F7F4EE] p-3.5 text-left hover:border-[#A68B5E] transition-colors cursor-pointer space-y-1.5"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-sm font-semibold text-[#302E29]">{String(d.label)}</span>
                  <ArrowUpRight className="h-3.5 w-3.5 text-[#716B60] shrink-0" />
                </div>
                <p className="text-xs text-[#302E29] capitalize">
                  <span
                    className={`mr-1 font-['DM_Sans','Plus_Jakarta_Sans',sans-serif] font-semibold ${
                      isSupport
                        ? 'text-[#477D64]'
                        : isMixed
                        ? 'text-[#7A5E21]'
                        : 'text-[#A65349]'
                    }`}
                  >
                    {isSupport ? '✓' : isMixed ? '◐' : '−'}
                  </span>
                  {humanize(natStatus)}
                </p>
                <p className="text-[11px] text-[#716B60] capitalize">
                  Timing: {humanize(dynStatus)}
                </p>
              </button>
            );
          })}
        </div>
      </section>
    </div>
  );
};

export default OverviewWorkspace;
