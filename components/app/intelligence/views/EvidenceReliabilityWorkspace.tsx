import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowUpRight,
  CheckCircle2,
  GitMerge,
  Scale,
  ShieldAlert,
  ShieldCheck,
  SlidersHorizontal,
} from 'lucide-react';
import AvailabilityStateBadge from '../AvailabilityStateBadge';
import DualChannelComparator from '../DualChannelComparator';
import { useIntelligence } from '../IntelligenceContext';
import ModificationLedgerView, { type ModificationFlowEntry } from '../ModificationLedgerView';
import { EvidenceAuditArchetype } from '../PageArchetypeShells';
import {
  formatConflictFamilyLabel,
  formatMechanismLabel,
  formatSourceDataset,
  formatTrustCeiling,
  humanizeCopyText,
} from '../humanizeIntelligence';
import {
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
  cleanRef,
  humanize,
  JyotishTerm,
  normalizeEntityRef,
  type AnyRec,
} from './sharedHelpers';

export interface EvidenceReliabilityWorkspaceProps {
  destination?: IntelligenceViewDef;
  viewId: string;
  data: AnyRec;
  bridge: BridgeProvenanceClient | null;
  onInspectEntity: (ref: string) => void;
  onNavigateView: (pillar: ChartIntelligencePillarId, view: ChartIntelligenceViewId) => void;
}

const EVIDENCE_TABS: Array<{
  pillar: ChartIntelligencePillarId;
  view: ChartIntelligenceViewId;
  label: string;
}> = [
  { pillar: 'evidence', view: 'supporting-constraining-evidence', label: 'Support vs Constraint' },
  { pillar: 'evidence', view: 'conflict-reconciliation', label: '14-Family Conflicts' },
  { pillar: 'evidence', view: 'modification-ledger', label: 'Modification Ledger' },
  { pillar: 'evidence', view: 'robust-natal-core', label: 'Robust Core' },
  { pillar: 'evidence', view: 'methodological-sensitivity', label: 'Method Sensitivity' },
  { pillar: 'evidence', view: 'birth-data-dependability', label: 'Birth Dependability' },
];

const FALLBACK_CF_FAMILIES: Array<{ id: string; label: string }> = [
  { id: 'CF01', label: 'Dignity vs Lordship Condition' },
  { id: 'CF02', label: 'Intrinsic Strength vs Operating Stress' },
  { id: 'CF03', label: 'Yoga vs Coexisting Dosha' },
  { id: 'CF04', label: 'Placement Support vs Aspect Affliction' },
  { id: 'CF05', label: 'Whole-Sign vs Cusp-Shifted Placement' },
  { id: 'CF06', label: 'D1 Foundation vs Divisional Support' },
  { id: 'CF07', label: 'Planet Health vs Temporal Authority' },
  { id: 'CF08', label: 'House Lord vs House Occupant Tension' },
  { id: 'CF09', label: 'Dispositor Basin vs Nodal Override' },
  { id: 'CF10', label: 'Direct vs Alternative Expression Pathway' },
  { id: 'CF11', label: 'Strict vs Comprehensive Evidence Threshold' },
  { id: 'CF12', label: 'Provisional Rule vs Measured Data' },
  { id: 'CF13', label: 'Mean vs True Node Boundary Divergence' },
  { id: 'CF14', label: 'Natal Deliverability vs Temporal Trigger' },
];

function mapPmlEntries(rawEntries: AnyRec[], isLabMode = false): ModificationFlowEntry[] {
  return rawEntries.map((entry, idx) => {
    const target = asRec(entry.targetEntity);
    const applied = asRec(entry.appliedModification);
    const residual = asRec(entry.residualState);
    const origState = asRec(entry.originalState);
    const resState = asRec(entry.resultingState);

    const mechRaw = String(entry.mechanism || entry.mechanismType || '').toLowerCase();
    const ruleId = String(entry.ruleId || '');
    const mechType: ModificationFlowEntry['mechanismType'] =
      mechRaw.includes('i06') || mechRaw.includes('independent_compensation') || ruleId.startsWith('I06')
        ? 'I06_independent_compensation'
        : mechRaw.includes('i05') || mechRaw.includes('cancel') || mechRaw.includes('reinforc') || ruleId.startsWith('I05')
        ? 'I05_cancellation'
        : mechRaw.includes('none')
        ? 'none'
        : 'attenuation';

    const rawTargetId = String(target.id || entry.targetEntityId || `Entity-${idx + 1}`);
    const rawMechLabel = String(
      entry.mechanism || entry.ruleId || humanize(entry.mechanismType || 'Modification Rule')
    );
    return {
      id: String(entry.modificationId || `pml-${rawTargetId}-${idx}`),
      entityRef: normalizeEntityRef(rawTargetId),
      entityLabel: cleanRef(rawTargetId),
      mechanismLabel: formatMechanismLabel(rawMechLabel, isLabMode),
      mechanismType: mechType,
      originalCondition: {
        statusLabel: origState.status
          ? humanize(origState.status)
          : typeof entry.originalState === 'string'
          ? entry.originalState
          : 'Baseline preserved',
        numericValue: asNum(origState.numericValue),
        summary: humanizeCopyText(applied.summary || '', isLabMode),
      },
      reinforcementOrCancellation: {
        applied: mechType === 'I05_cancellation',
        ruleLabel: isLabMode
          ? String(entry.ruleId || entry.mechanism || 'I05 Rule')
          : 'Qualified Cancellation',
        summary:
          mechType === 'I05_cancellation'
            ? humanizeCopyText(
                applied.summary ||
                  (typeof entry.resultingState === 'string' ? entry.resultingState : ''),
                isLabMode
              )
            : undefined,
      },
      independentCompensation: {
        applied: mechType === 'I06_independent_compensation',
        ruleLabel: isLabMode
          ? String(entry.ruleId || entry.mechanism || 'I06 Compensation')
          : 'Independent Benefic Support',
        summary:
          mechType === 'I06_independent_compensation'
            ? humanizeCopyText(
                applied.summary ||
                  (typeof entry.resultingState === 'string' ? entry.resultingState : ''),
                isLabMode
              )
            : undefined,
      },
      remainingConstraints: {
        summary: residual.residualStatus
          ? `Residual status: ${humanize(residual.residualStatus)}`
          : 'Original baseline retained transparently in audit trail',
      },
      residualState: {
        statusLabel: residual.residualStatus
          ? humanize(residual.residualStatus)
          : typeof entry.resultingState === 'string'
          ? humanize(entry.mechanismType || 'modified')
          : 'Categorical',
        numericValue: asNum(resState.numericValue),
        summary:
          typeof entry.resultingState === 'string'
            ? humanizeCopyText(entry.resultingState, isLabMode)
            : `Resulting state: ${humanize(resState.status || residual.residualStatus)}`,
      },
    };
  });
}

export const EvidenceReliabilityWorkspace: React.FC<EvidenceReliabilityWorkspaceProps> = ({
  destination,
  data,
  bridge,
  onInspectEntity,
  onNavigateView,
}) => {
  const activeDestId = destination?.id || 'supporting-constraining-evidence';
  const { activeProfileId, getCachedSlice, loadSlice, summary, isLabMode } = useIntelligence();

  const [conflictFamilyFilter, setConflictFamilyFilter] = useState<string>('all');
  const [conflictStateFilter, setConflictStateFilter] = useState<'all' | 'unresolved' | 'reconciled'>('all');
  const [showAllCirs, setShowAllCirs] = useState(false);

  useEffect(() => {
    if (!activeProfileId) return;
    if (activeDestId === 'supporting-constraining-evidence' && !getCachedSlice('deliverability')) {
      void loadSlice('deliverability');
    }
    if (activeDestId === 'modification-ledger' && !getCachedSlice('modifications')) {
      void loadSlice('modifications');
    }
    if (
      (activeDestId === 'robust-natal-core' || activeDestId === 'methodological-sensitivity') &&
      !getCachedSlice('overview')
    ) {
      void loadSlice('overview');
    }
  }, [activeDestId, activeProfileId, getCachedSlice, loadSlice]);

  const delivSlice = asRec(getCachedSlice('deliverability')?.data);
  const modSlice = asRec(getCachedSlice('modifications')?.data);
  const overviewSlice = asRec(getCachedSlice('overview')?.data);

  const quickNav = (
    <CategoryQuickTabs
      items={EVIDENCE_TABS}
      activeViewId={activeDestId}
      onNavigateView={onNavigateView}
    />
  );

  // ── 1. SUPPORTING & CONSTRAINING EVIDENCE (UNCOLLAPSED DUAL CHANNELS) ────────
  if (activeDestId === 'supporting-constraining-evidence') {
    const cirs = asArr(data.cirRecords);
    const competingAxes = asArr(delivSlice.competingAxesPreserved);
    const bottlenecks = asArr(delivSlice.bottlenecks);
    const unresolvedCount = cirs.filter((c) => Boolean(c.unresolved)).length;

    return (
      <div className="space-y-5">
        {quickNav}

        <EvidenceAuditArchetype
          metadata={[
            { label: 'Preserved Axes', value: String(competingAxes.length), mono: true },
            { label: isLabMode ? 'Contrast Poles (CIR)' : 'Contrast Poles', value: String(cirs.length), mono: true },
            { label: 'Active Unresolved', value: String(unresolvedCount), mono: true, tone: 'mixed' },
            { label: 'Bottlenecks', value: String(bottlenecks.length), mono: true, tone: 'constraint' },
          ]}
        >
          <div className="rounded-2xl border border-[#DED6C8] bg-[#EBE5DA]/65 px-4 py-3 text-xs text-[#716B60] flex flex-wrap items-center justify-between gap-2.5">
            <span className="min-w-0 flex-1 leading-relaxed">
              <strong className="font-semibold text-[#302E29]">
                Uncollapsed Dual-Channel Epistemic Integrity:
              </strong>{' '}
              {isLabMode ? (
                <>
                  Supporting pathways (
                  <code className="font-['DM_Sans','Plus_Jakarta_Sans',sans-serif] font-semibold text-[#302E29]">
                    +D_S
                  </code>
                  ) and constraining friction (
                  <code className="font-['DM_Sans','Plus_Jakarta_Sans',sans-serif] font-semibold text-[#302E29]">
                    −D_C
                  </code>
                  ) are always displayed side by side and never collapsed into a single blended score.
                </>
              ) : (
                'Supporting pathways and constraining pressures are always displayed side by side and never collapsed into a single blended score.'
              )}
            </span>
            <button
              type="button"
              onClick={() => onNavigateView('evidence', 'conflict-reconciliation')}
              className="text-xs font-medium text-[#A68B5E] hover:text-[#302E29] cursor-pointer whitespace-nowrap shrink-0"
            >
              Open 14-Family Explorer →
            </button>
          </div>

          {competingAxes.length > 0 && (
            <div className="space-y-3">
              <h3 className="ci-display text-[17px] font-semibold text-[#302E29]">
                {isLabMode
                  ? `K08 Preserved Competing Structural Axes (${competingAxes.length})`
                  : `Preserved Competing Structural Axes (${competingAxes.length})`}
              </h3>
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 text-xs">
                {competingAxes.map((ax, idx) => {
                  const supRefs = asArr<string>(ax.supportingChannelRefs);
                  const conRefs = asArr<string>(ax.constrainingChannelRefs);
                  const ref = normalizeEntityRef(ax.targetRef || ax.subject || 'ascendant:Ascendant');
                  return (
                    <div
                      key={idx}
                      onClick={() => onInspectEntity(ref)}
                      className="rounded-3xl border border-[#DED6C8] bg-[#FDFBF7] p-5 hover:border-[#A68B5E] cursor-pointer space-y-3"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="ci-display text-[15px] font-semibold text-[#302E29] min-w-0 flex-1">
                          {cleanRef(ax.targetRef || ax.label || `Axis ${idx + 1}`)}
                        </span>
                        <ArrowUpRight className="h-3.5 w-3.5 text-[#A68B5E] shrink-0" />
                      </div>
                      <DualChannelComparator
                        mode="support_constraint"
                        isLabMode={isLabMode}
                        supportValue={Math.max(1, supRefs.length)}
                        constraintValue={Math.max(1, conRefs.length)}
                        supportSummary={humanizeCopyText(
                          ax.supportSummary || supRefs.join(', ') || 'Supporting channels recorded',
                          isLabMode
                        )}
                        constraintSummary={humanizeCopyText(
                          ax.constraintSummary || conRefs.join(', ') || 'Constraining channels recorded',
                          isLabMode
                        )}
                      />
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* Direct CIR Contrasts */}
          <div className="space-y-3">
            <h3 className="ci-display text-[17px] font-semibold text-[#302E29]">
              Paired Supporting &amp; Constraining Chart Poles ({cirs.length})
            </h3>
            {cirs.length === 0 ? (
              <div className="rounded-3xl border border-[#DED6C8] bg-[#FDFBF7] p-6 text-xs text-[#716B60]">
                No competing pole contradictions flagged on this chart.
              </div>
            ) : (
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 text-xs">
                {cirs.slice(0, 12).map((cir) => (
                  <div
                    key={String(cir.cirId)}
                    className="rounded-3xl border border-[#DED6C8] bg-[#FDFBF7] p-5 space-y-2.5"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-['DM_Sans','Plus_Jakarta_Sans',sans-serif] tabular-nums text-[11px] font-medium text-[#A68B5E] min-w-0 flex-1 truncate">
                        {isLabMode
                          ? `${String(cir.cirId)} · ${String(cir.familyId)}`
                          : formatConflictFamilyLabel(cir.familyId, false)}
                      </span>
                      <span className={`whitespace-nowrap shrink-0 ${cir.unresolved ? 'text-[#7A5E21]' : 'text-[#477D64]'}`}>
                        {cir.unresolved ? '◐ Preserved Active' : '✓ Contextualized'}
                      </span>
                    </div>
                    <p className="ci-display text-[14px] font-semibold text-[#302E29] leading-snug">
                      {humanizeCopyText(cir.proposition, isLabMode)}
                    </p>
                    <DualChannelComparator
                      mode="support_constraint"
                      isLabMode={isLabMode}
                      supportLabel="Pole A (+)"
                      constraintLabel="Pole B (−)"
                      supportValue={1}
                      constraintValue={1}
                      supportSummary={humanizeCopyText(cir.poleA || '—', isLabMode)}
                      constraintSummary={humanizeCopyText(cir.poleB || '—', isLabMode)}
                    />
                  </div>
                ))}
              </div>
            )}
          </div>
        </EvidenceAuditArchetype>
      </div>
    );
  }

  // ── 2. 14-FAMILY CONFLICT & RECONCILIATION EXPLORER ──────────────────────────
  if (activeDestId === 'conflict-reconciliation') {
    const cirs = asArr(data.cirRecords);
    const catalogRaw = asRec(data.conflictFamiliesCatalog);
    const reconciliationRecords = asArr(data.reconciliationRecords);
    const conflictClusters = asArr(data.conflictClusters);
    const matrixEntries = asArr(data.conflictResolutionMatrix);

    const familyCatalogList = useMemo(() => {
      const entries = Object.entries(catalogRaw);
      if (entries.length >= 14) {
        return entries
          .sort(([a], [b]) => a.localeCompare(b))
          .map(([id, meta]) => {
            const r = asRec(meta);
            return {
              id,
              label: String(r.title || r.name || r.label || humanize(id)),
            };
          });
      }
      return FALLBACK_CF_FAMILIES;
    }, [catalogRaw]);

    const countByFamily = useMemo(() => {
      const m = new Map<string, number>();
      for (const c of cirs) {
        const fid = String(c.familyId || 'other');
        m.set(fid, (m.get(fid) || 0) + 1);
      }
      return m;
    }, [cirs]);

    const filteredCirs = cirs.filter((c) => {
      if (conflictFamilyFilter !== 'all' && String(c.familyId) !== conflictFamilyFilter) return false;
      if (conflictStateFilter === 'unresolved' && !c.unresolved) return false;
      if (conflictStateFilter === 'reconciled' && c.unresolved) return false;
      return true;
    });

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
              label: 'Conflict Families',
              value: isLabMode ? `${familyCatalogList.length} K07` : String(familyCatalogList.length),
              mono: true,
            },
            { label: 'Triggered on Chart', value: String(cirs.length), mono: true },
            { label: 'Preserved Unresolved', value: String(unresolvedCount), mono: true, tone: 'mixed' },
            { label: 'Reconciled', value: String(cirs.length - unresolvedCount), mono: true, tone: 'support' },
            { label: 'Clusters', value: String(conflictClusters.length), mono: true },
          ]}
          controls={
            <div className="flex flex-wrap items-center justify-between gap-2 w-full">
              <div className="flex items-center gap-1 bg-[#EBE5DA] p-1 rounded-xl">
                {(['all', 'unresolved', 'reconciled'] as const).map((st) => (
                  <button
                    key={st}
                    type="button"
                    onClick={() => setConflictStateFilter(st)}
                    className={`rounded-lg px-2.5 py-1 text-[11px] font-medium capitalize cursor-pointer ${
                      conflictStateFilter === st
                        ? 'bg-[#FDFBF7] text-[#302E29] shadow-xs'
                        : 'text-[#716B60]'
                    }`}
                  >
                    {st}
                  </button>
                ))}
              </div>
              {conflictFamilyFilter !== 'all' && (
                <button
                  type="button"
                  onClick={() => setConflictFamilyFilter('all')}
                  className="rounded-lg border border-[#DED6C8] bg-[#FDFBF7] px-2.5 py-1 text-[11px] font-medium text-[#302E29] hover:border-[#A68B5E] cursor-pointer"
                >
                  Clear{' '}
                  {isLabMode
                    ? conflictFamilyFilter
                    : formatConflictFamilyLabel(conflictFamilyFilter, false)}{' '}
                  Filter ×
                </button>
              )}
            </div>
          }
        >
          {/* 14-Family Taxonomy Explorer Strip */}
          <div className="rounded-3xl border border-[#DED6C8] bg-[#FDFBF7] p-5 space-y-3 text-xs">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Scale className="h-4 w-4 text-[#A68B5E]" />
                <h3 className="ci-display text-[16px] font-semibold text-[#302E29]">
                  {isLabMode
                    ? '14-Family Conflict Taxonomy (CF01–CF14)'
                    : '14-Family Conflict & Contrast Taxonomy'}
                </h3>
              </div>
              <span className="text-[11px] text-[#716B60]">
                {isLabMode
                  ? 'Click any family to filter Conflict Intelligence Records (CIR)'
                  : 'Click any theme to filter chart contrasts'}
              </span>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 xl:grid-cols-5 gap-2">
              {familyCatalogList.map((fam, famIdx) => {
                const count = countByFamily.get(fam.id) || 0;
                const active = conflictFamilyFilter === fam.id;
                return (
                  <button
                    key={fam.id}
                    type="button"
                    onClick={() => setConflictFamilyFilter(active ? 'all' : fam.id)}
                    className={`rounded-2xl border p-2.5 text-left transition-colors cursor-pointer ${
                      active
                        ? 'border-[#37342E] bg-[#37342E] text-[#F7F4EE]'
                        : count > 0
                        ? 'border-[#A68B5E]/60 bg-[#F7F4EE] text-[#302E29] hover:border-[#37342E]'
                        : 'border-[#DED6C8] bg-[#FAF7F2] text-[#8B8275]'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-1 font-['DM_Sans','Plus_Jakarta_Sans',sans-serif] tabular-nums text-[10.5px]">
                      <span>{isLabMode ? fam.id : `Theme ${famIdx + 1}`}</span>
                      <span className={active ? 'text-[#B8965A]' : count > 0 ? 'text-[#A68B5E] font-semibold' : ''}>
                        {count}
                      </span>
                    </div>
                    <p className="mt-1 text-[11px] font-medium leading-snug truncate" title={fam.label}>
                      {fam.label}
                    </p>
                  </button>
                );
              })}
            </div>
          </div>

          {filteredCirs.length === 0 ? (
            <div className="rounded-3xl border border-[#DED6C8] bg-[#FDFBF7] p-8 text-center text-xs text-[#716B60]">
              {isLabMode
                ? 'No Conflict Intelligence Records match the active family/state filter on this chart.'
                : 'No chart contrasts match the active filter.'}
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
                        <span className="font-['DM_Sans','Plus_Jakarta_Sans',sans-serif] tabular-nums font-medium text-[#A68B5E] min-w-0 flex-1 truncate">
                          {isLabMode
                            ? `${cirId} · ${String(cir.familyId)}`
                            : formatConflictFamilyLabel(cir.familyId, false)}
                        </span>
                        <span
                          className={`font-medium whitespace-nowrap shrink-0 ${
                            cir.unresolved ? 'text-[#7A5E21]' : 'text-[#477D64]'
                          }`}
                        >
                          {cir.unresolved ? '◐ Preserved Unresolved' : '✓ Reconciled'}
                        </span>
                      </div>
                      <p className="ci-display text-[14px] font-semibold text-[#302E29] leading-snug">
                        {humanizeCopyText(cir.proposition, isLabMode)}
                      </p>
                      <DualChannelComparator
                        mode="support_constraint"
                        isLabMode={isLabMode}
                        supportLabel="Pole A"
                        supportValue={1}
                        supportSummary={humanizeCopyText(cir.poleA || '—', isLabMode)}
                        constraintLabel="Pole B"
                        constraintValue={1}
                        constraintSummary={humanizeCopyText(cir.poleB || '—', isLabMode)}
                      />
                      {(rer || matrix || involved.length > 0) && (
                        <div className="border-t border-[#DED6C8] pt-2 text-[11px] text-[#716B60] space-y-1.5">
                          {(rer || matrix) && (
                            <p className="font-['DM_Sans','Plus_Jakarta_Sans',sans-serif] font-medium text-[#302E29]">
                              {isLabMode
                                ? rer
                                  ? `${String(rer.mechanismId)} · ${String(rer.mechanismName)}`
                                  : `${String(matrix?.recommendedMechanismId || 'RM')} · ${humanize(
                                      matrix?.matrixCell
                                    )}`
                                : rer
                                ? formatMechanismLabel(rer.mechanismName || rer.mechanismId, false)
                                : humanize(matrix?.matrixCell || 'Contextual Synthesis')}
                            </p>
                          )}
                          {(rer?.rationale || matrix?.rationale) && (
                            <p className="leading-snug">
                              {humanizeCopyText(rer?.rationale || matrix?.rationale, isLabMode)}
                            </p>
                          )}
                          {involved.length > 0 && (
                            <div className="flex flex-wrap items-center gap-1.5 pt-0.5">
                              {involved.slice(0, 4).map((ent) => (
                                <button
                                  key={ent}
                                  type="button"
                                  onClick={() => onInspectEntity(normalizeEntityRef(ent))}
                                  className="inline-flex items-center gap-1 rounded-md border border-[#DED6C8] bg-[#F7F4EE] px-2 py-0.5 text-[10.5px] font-medium text-[#302E29] hover:border-[#A68B5E] cursor-pointer"
                                >
                                  <span>{cleanRef(ent)}</span>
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
                    {showAllCirs ? 'Show first 20 contrasts' : `Show all ${filteredCirs.length} contrasts`}
                  </button>
                </div>
              )}
            </div>
          )}
        </EvidenceAuditArchetype>
      </div>
    );
  }

  // ── 3. MODIFICATION LEDGER (K05 I05 VS I06 + NEECHA BHANGA + CYCLIC GUARDS) ─
  if (activeDestId === 'modification-ledger') {
    const activeMod = Object.keys(modSlice).length > 0 ? modSlice : data;
    const pmlEntries = mapPmlEntries(asArr(activeMod.pmlEntries), isLabMode);
    const nbAudit = asRec(activeMod.neechaBhangaAudit);
    const cfgIntegrity = asArr(activeMod.configurationIntegrityRecords);
    const cyclicSafeguards = asArr(activeMod.cyclicDispositorSafeguards);
    const unresolvedReqs = asArr(activeMod.unresolvedRequirements);

    return (
      <div className="space-y-5">
        {quickNav}

        <div className="rounded-2xl border border-[#DED6C8] bg-[#EBE5DA]/65 px-4 py-3 text-xs text-[#716B60] flex flex-wrap items-center justify-between gap-2.5">
          <div className="min-w-0 flex-1 leading-relaxed">
            <strong className="font-semibold text-[#302E29]">
              <JyotishTerm term="Neecha Bhanga">Neecha Bhanga</JyotishTerm>{' '}
              {isLabMode ? '& I05 vs I06 Audit:' : '& Mitigation Audit:'}
            </strong>{' '}
            {isLabMode
              ? 'I05 Cancellation mitigates the afflicted foundation while retaining the original condition visibly; I06 adds separate benefic support without erasing residual watchpoints.'
              : 'Classical cancellation softens a challenging placement while preserving the original condition visibly; independent benefic support offers a second pathway without erasing residual watchpoints.'}
          </div>
          <span className="font-['DM_Sans','Plus_Jakarta_Sans',sans-serif] tabular-nums text-[11px] font-medium text-[#302E29] whitespace-nowrap shrink-0">
            Entries: {pmlEntries.length}
          </span>
        </div>

        <ModificationLedgerView
          entries={pmlEntries}
          isLabMode={isLabMode}
          onInspectEntity={onInspectEntity}
        />

        {(Object.keys(nbAudit).length > 0 || cyclicSafeguards.length > 0 || cfgIntegrity.length > 0 || unresolvedReqs.length > 0) && (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 text-xs">
            {Object.keys(nbAudit).length > 0 && (
              <div className="rounded-3xl border border-[#DED6C8] bg-[#FDFBF7] p-5 space-y-2.5">
                <div className="flex items-center gap-2">
                  <GitMerge className="h-4 w-4 text-[#A68B5E]" />
                  <h3 className="ci-display text-[16px] font-semibold text-[#302E29]">
                    Neecha Bhanga Structural Verification
                  </h3>
                </div>
                <p className="text-[#5C5449]">
                  {humanizeCopyText(
                    nbAudit.summary ||
                      'Evaluates Classical debilitation cancellation triggers independently per planet.',
                    isLabMode
                  )}
                </p>
                {asArr(nbAudit.records ?? nbAudit.items).length > 0 && (
                  <div className="space-y-1.5">
                    {asArr(nbAudit.records ?? nbAudit.items).map((r, idx) => (
                      <div key={idx} className="rounded-xl bg-[#F7F4EE] px-3 py-2 text-[#302E29]">
                        {cleanRef(r.subject || r.entityId)} · {humanize(r.status || r.qualificationStatus)}
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}

            {(cyclicSafeguards.length > 0 || unresolvedReqs.length > 0 || cfgIntegrity.length > 0) && (
              <div className="rounded-3xl border border-[#DED6C8] bg-[#FDFBF7] p-5 space-y-2.5">
                <div className="flex items-center gap-2">
                  <ShieldCheck className="h-4 w-4 text-[#477D64]" />
                  <h3 className="ci-display text-[16px] font-semibold text-[#302E29]">
                    Cyclic Safeguards &amp; Unresolved Requirements
                  </h3>
                </div>
                {cyclicSafeguards.map((cg, idx) => (
                  <div key={`cg-${idx}`} className="rounded-xl bg-[#F7F4EE] p-2.5 text-[#5C5449]">
                    <strong className="text-[#302E29]">Cycle Guard:</strong>{' '}
                    {humanizeCopyText(
                      cg.summary ||
                        cg.note ||
                        (isLabMode
                          ? humanize(cg.mechanism || 'Non-recursive PHI guard')
                          : 'Cycle protection active'),
                      isLabMode
                    )}
                  </div>
                ))}
                {unresolvedReqs.map((ur, idx) => (
                  <div key={`ur-${idx}`} className="rounded-xl bg-[#C47C6E]/[0.07] p-2.5 text-[#A65349]">
                    <strong>Unresolved:</strong>{' '}
                    {humanizeCopyText(ur.summary || ur.reason || humanize(ur.requirementId), isLabMode)}
                  </div>
                ))}
                {cfgIntegrity.slice(0, 4).map((ci, idx) => (
                  <div key={`ci-${idx}`} className="rounded-xl bg-[#F7F4EE] p-2.5 text-[#302E29]">
                    Config Integrity: {cleanRef(ci.configurationId)} — {humanize(ci.integrityStatus)}
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </div>
    );
  }

  // ── 4. ROBUST NATAL CORE ─────────────────────────────────────────────────────
  if (activeDestId === 'robust-natal-core') {
    const robustCore = asRec(data.robustNatalCore);
    const conditionalFindings = asRec(data.conditionalAndSensitiveFindings);
    const robustVsComp = asRec(data.robustVsComprehensiveComparison);
    const robustItems = asArr(robustCore.findings ?? robustCore.entries ?? robustCore.items);
    const conditionalItems = asArr(
      conditionalFindings.findings ?? conditionalFindings.entries ?? conditionalFindings.items
    );

    const ovData = Object.keys(overviewSlice).length > 0 ? overviewSlice : asRec(summary?.overview);
    const strictDeltas = asRec(ovData.q02StrictVsComprehensiveDivergences);
    const robustCounts = asRec(ovData.robustCoreCounts);
    const deltaEntries = Object.entries(strictDeltas).filter(([, v]) => Number(v) > 0);

    return (
      <div className="space-y-5">
        {quickNav}

        <EvidenceAuditArchetype
          metadata={[
            {
              label: 'Verified Robust Nodes',
              value: String(robustItems.length || robustCounts.robustFindingsCount || '—'),
              mono: true,
              tone: 'support',
            },
            {
              label: 'Conditional / Sensitive',
              value: String(conditionalItems.length || deltaEntries.length),
              mono: true,
              tone: 'mixed',
            },
            {
              label: 'Trust Ceiling',
              value: formatTrustCeiling(
                bridge?.canonicalStrengthStatus === 'verified_local' ? 'usable' : 'provisional',
                isLabMode
              ),
            },
          ]}
        >
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 text-xs">
            <div className="rounded-3xl border border-[#DED6C8] bg-[#FDFBF7] p-5 space-y-3">
              <div className="flex items-center gap-2">
                <CheckCircle2 className="h-4 w-4 text-[#477D64]" />
                <h3 className="ci-display text-[17px] font-semibold text-[#302E29]">
                  Perturbation-Stable Robust Core
                </h3>
              </div>
              <p className="text-[#716B60]">
                Planetary sign placements, nakshatras, and configurations that remain unaltered under birth-time shifts and house-frame conventions.
              </p>
              {robustItems.length > 0 ? (
                <ul className="space-y-1.5">
                  {robustItems.map((item, idx) => (
                    <li key={idx} className="rounded-xl bg-[#477D64]/[0.06] px-3 py-2 text-[#302E29]">
                      ✓ <strong className="font-medium">{String(item.label || item.title || item.findingId || `Core ${idx + 1}`)}</strong>
                      {item.summary ? ` — ${humanizeCopyText(item.summary, isLabMode)}` : ''}
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="rounded-xl bg-[#F7F4EE] p-3 text-[#5C5449]">
                  {humanizeCopyText(
                    robustVsComp.summary ||
                      'All primary Lahiri D1 placements and Lagna core verified stable.',
                    isLabMode
                  )}
                </p>
              )}
            </div>

            <div className="rounded-3xl border border-[#DED6C8] bg-[#FDFBF7] p-5 space-y-3">
              <div className="flex items-center gap-2">
                <ShieldAlert className="h-4 w-4 text-[#A68B5E]" />
                <h3 className="ci-display text-[17px] font-semibold text-[#302E29]">
                  {isLabMode
                    ? 'Conditional & Strict-Filter Deltas'
                    : 'Conditional & Threshold Differences'}
                </h3>
              </div>
              <p className="text-[#716B60]">
                Findings gated behind provisional Shadbala completeness, mean/true node discrepancies, or cusp boundaries.
              </p>
              {conditionalItems.length > 0 || deltaEntries.length > 0 ? (
                <ul className="space-y-1.5">
                  {conditionalItems.map((item, idx) => (
                    <li key={`c-${idx}`} className="rounded-xl bg-[#F7F4EE] px-3 py-2 text-[#5C5449]">
                      ◐ <strong className="text-[#302E29]">{String(item.label || item.title || `Item ${idx + 1}`)}:</strong>{' '}
                      {humanizeCopyText(item.summary || item.reason || '', isLabMode)}
                    </li>
                  ))}
                  {deltaEntries.map(([k, v]) => (
                    <li key={`d-${k}`} className="rounded-xl bg-[#F7F4EE] px-3 py-2 flex items-center justify-between gap-2 text-[#5C5449]">
                      <span className="capitalize min-w-0 flex-1">{humanize(k)}</span>
                      <span className="font-['DM_Sans','Plus_Jakarta_Sans',sans-serif] tabular-nums font-semibold text-[#7A5E21] whitespace-nowrap shrink-0">
                        {String(v)} delta
                      </span>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="rounded-xl bg-[#F7F4EE] p-3 text-[#477D64]">
                  ✓{' '}
                  {isLabMode
                    ? 'Strict and Comprehensive analytical passes are aligned on this chart.'
                    : 'Threshold checks and full chart passes are aligned on this chart.'}
                </p>
              )}
            </div>
          </div>
        </EvidenceAuditArchetype>
      </div>
    );
  }

  // ── 5. METHODOLOGICAL SENSITIVITY ────────────────────────────────────────────
  if (activeDestId === 'methodological-sensitivity') {
    const methodExplorer = asRec(data.methodologicalStabilityExplorer);
    const stressResults = asRec(data.stressTestingResults);
    const scenarios = asArr(methodExplorer.scenarios ?? methodExplorer.dimensions ?? stressResults.scenarios);
    const bridgeData = (asRec(data.bridgeProvenance).bridgeStatus
      ? (asRec(data.bridgeProvenance) as unknown as BridgeProvenanceClient)
      : bridge) || null;

    return (
      <div className="space-y-5">
        {quickNav}

        <EvidenceAuditArchetype
          metadata={[
            { label: 'Ayanamsa', value: bridgeData?.ayanamsa || 'Lahiri' },
            { label: 'Node Convention', value: humanize(bridgeData?.nodeConvention || 'mean') },
            {
              label: 'House Frames',
              value: [
                bridgeData?.houseFrameSupport?.wholeSign ? 'Whole-Sign' : null,
                bridgeData?.houseFrameSupport?.sripati ? 'Sripati' : null,
                bridgeData?.houseFrameSupport?.placidusKp ? 'KP Placidus' : null,
              ]
                .filter(Boolean)
                .join(' · ') || 'Whole-Sign',
            },
          ]}
        >
          <div className="rounded-3xl border border-[#DED6C8] bg-[#FDFBF7] p-5 space-y-4 text-xs">
            <div className="flex items-center gap-2">
              <SlidersHorizontal className="h-4 w-4 text-[#A68B5E]" />
              <h3 className="ci-display text-[17px] font-semibold text-[#302E29]">
                Convention &amp; Threshold Sensitivity Matrix
              </h3>
            </div>
            <p className="text-[#5C5449] leading-relaxed">
              {String(
                methodExplorer.summary ||
                  'Methodological conventions (Whole-Sign vs. Sripati vs. KP Placidus cusps, Mean vs. True lunar nodes, and BPHS 6.5R vs. Modern 5.0R Sun Shadbala thresholds) remain explicitly separated so threshold disagreements never disappear silently.'
              )}
            </p>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
              <div className="rounded-2xl bg-[#F7F4EE] p-4 space-y-1">
                <p className="font-semibold text-[#302E29]">House Frame Isolation</p>
                <p className="text-[#5C5449]">
                  Switch between Whole-Sign, Sripati Bhava Chalit, and KP Placidus using the top workspace selector without blending cusp shifts.
                </p>
              </div>
              <div className="rounded-2xl bg-[#F7F4EE] p-4 space-y-1">
                <p className="font-semibold text-[#302E29]">Mean vs. True Nodes</p>
                <p className="text-[#5C5449]">
                  Mean &amp; True Rahu/Ketu boundary divergence is audited whenever either node falls within ±1.5° of a sign or nakshatra cusp.
                </p>
              </div>
              <div className="rounded-2xl bg-[#F7F4EE] p-4 space-y-1">
                <p className="font-semibold text-[#302E29]">Sun Shadbala (5.0R vs 6.5R)</p>
                <p className="text-[#5C5449]">
                  Both Modern 5.0 Rupas and classical BPHS 6.5 Rupas ratios are preserved side by side in Planetary Intelligence.
                </p>
              </div>
            </div>

            {scenarios.length > 0 && (
              <div className="space-y-2 pt-2 border-t border-[#DED6C8]">
                <p className="font-semibold text-[#302E29]">Chart-Specific Sensitivity Cases ({scenarios.length})</p>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
                  {scenarios.map((sc, idx) => (
                    <div key={idx} className="rounded-2xl bg-[#F7F4EE] p-3.5 space-y-1">
                      <p className="font-semibold text-[#302E29]">
                        {String(sc.label || sc.dimension || sc.scenarioId || `Scenario ${idx + 1}`)}
                      </p>
                      <p className="text-[#5C5449]">{String(sc.summary || sc.impact || sc.status || 'Evaluated')}</p>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </EvidenceAuditArchetype>
      </div>
    );
  }

  // ── 6. BIRTH-DATA DEPENDABILITY ──────────────────────────────────────────────
  const manifest = asRec(data.datasetManifestSummary);
  const bridgeData = (asRec(data.bridgeProvenance).bridgeStatus
    ? (asRec(data.bridgeProvenance) as unknown as BridgeProvenanceClient)
    : bridge) || null;
  const integrityProfile = asRec(data.birthDataIntegrityProfile);
  const boundaryMap = asRec(data.boundarySensitivityMap);
  const stressResults = asRec(data.stressTestingResults);
  const depTrace = asArr(data.dependencyReliabilityTrace);

  const completeness = asNum(manifest.completenessRatio ?? bridgeData?.datasetReadiness?.completenessRatio);
  const missingKeys = asArr<string>(manifest.missingKeys ?? bridgeData?.missingInputs);
  const countsByStatus = asRec(manifest.countsByStatus);
  const sensitivityCases = asArr(boundaryMap.scenarios ?? boundaryMap.entries ?? stressResults.scenarios);

  return (
    <div className="space-y-5">
      {quickNav}

      <EvidenceAuditArchetype
        metadata={[
          {
            label: isLabMode ? 'Bridge Status' : 'Chart Readiness',
            value:
              bridgeData?.bridgeStatus === 'full_canonical'
                ? isLabMode
                  ? 'Full Canonical'
                  : 'Complete'
                : humanize(bridgeData?.bridgeStatus || 'unknown'),
            tone: bridgeData?.bridgeStatus === 'full_canonical' ? 'support' : 'mixed',
          },
          {
            label: isLabMode ? 'Canonical Strength' : 'Strength Data',
            value:
              bridgeData?.canonicalStrengthStatus === 'verified_local'
                ? isLabMode
                  ? 'Verified Local'
                  : 'Calculated'
                : humanize(bridgeData?.canonicalStrengthStatus || 'pending'),
          },
          {
            label: 'Completeness',
            value: completeness !== null ? `${Math.round(completeness * 100)}%` : '—',
            mono: true,
            tone: completeness !== null && completeness >= 0.9 ? 'support' : 'mixed',
          },
          { label: 'Missing Inputs', value: String(missingKeys.length), mono: true },
        ]}
      >
        <div className="rounded-3xl border border-[#DED6C8] bg-[#FDFBF7] p-5 space-y-4 text-xs">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div className="min-w-0 flex-1">
              <h3 className="ci-display text-[18px] font-semibold text-[#302E29]">
                Birth-Time Boundary &amp; Dataset Integrity Audit
              </h3>
              <p className="text-[#716B60] mt-0.5 leading-relaxed">
                {humanizeCopyText(
                  integrityProfile.summary ||
                    'Evaluates Lagna cusp proximity, Moon nakshatra transition margins, and foundational dataset completeness.',
                  isLabMode
                )}
              </p>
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
                  ? isLabMode
                    ? 'Canonical Bridge Ready'
                    : 'All Datasets Ready'
                  : humanize(bridgeData?.bridgeStatus || 'Partial Datasets')
              }
              compact
            />
          </div>

          {Object.keys(countsByStatus).length > 0 && (
            <div className="flex flex-wrap items-center gap-4 border-t border-[#DED6C8] pt-3 text-[#716B60]">
              <span className="font-medium text-[#302E29]">Manifest Counts:</span>
              {Object.entries(countsByStatus).map(([k, v]) => (
                <span key={k} className="font-['DM_Sans','Plus_Jakarta_Sans',sans-serif] tabular-nums">
                  {humanize(k)}: <strong className="text-[#302E29]">{String(v)}</strong>
                </span>
              ))}
            </div>
          )}

          {missingKeys.length > 0 && (
            <div className="rounded-2xl border border-[#C47C6E]/35 bg-[#C47C6E]/[0.06] p-3.5 space-y-1">
              <p className="font-semibold text-[#A65349]">
                {isLabMode ? 'Missing Foundational Keys' : 'Missing Chart Inputs'}
              </p>
              <p className="font-['DM_Sans','Plus_Jakarta_Sans',sans-serif] text-[#716B60]">
                {missingKeys.map((k) => formatSourceDataset(k, isLabMode)).join(' · ')}
              </p>
            </div>
          )}

          {sensitivityCases.length > 0 && (
            <div className="space-y-2 border-t border-[#DED6C8] pt-3">
              <p className="font-semibold text-[#302E29]">Birth-Time Boundary Margin Scenarios ({sensitivityCases.length})</p>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
                {sensitivityCases.map((sc, idx) => (
                  <div key={idx} className="rounded-2xl bg-[#F7F4EE] p-3.5 space-y-1">
                    <p className="font-semibold text-[#302E29]">
                      {String(sc.label || sc.dimension || sc.scenarioId || `Boundary ${idx + 1}`)}
                    </p>
                    <p className="text-[#5C5449]">
                      {humanizeCopyText(sc.summary || sc.impact || sc.status || 'Stable', isLabMode)}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          )}

          {depTrace.length > 0 && (
            <div className="space-y-2 border-t border-[#DED6C8] pt-3">
              <p className="font-semibold text-[#302E29]">Dependency Reliability Trace ({depTrace.length})</p>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
                {depTrace.slice(0, 6).map((tr, idx) => (
                  <div key={idx} className="rounded-xl bg-[#F7F4EE] px-3 py-2 text-[#5C5449]">
                    <strong className="text-[#302E29]">
                      {tr.step
                        ? String(tr.step)
                        : tr.datasetKey
                        ? formatSourceDataset(tr.datasetKey, isLabMode)
                        : `Stage ${idx + 1}`}
                      :
                    </strong>{' '}
                    {humanizeCopyText(tr.note || humanize(tr.status), isLabMode)}
                  </div>
                ))}
              </div>
            </div>
          )}

          {bridgeData && bridgeData.caveats.length > 0 && (
            <div className="border-t border-[#DED6C8] pt-3 space-y-1.5">
              {bridgeData.caveats.map((c, idx) => (
                <p key={idx} className="flex items-start gap-2 text-[#716B60]">
                  <ShieldAlert className="h-3.5 w-3.5 text-[#A68B5E] shrink-0 mt-0.5" />
                  <span>{humanizeCopyText(c, isLabMode)}</span>
                </p>
              ))}
            </div>
          )}
        </div>
      </EvidenceAuditArchetype>
    </div>
  );
};

export default EvidenceReliabilityWorkspace;
