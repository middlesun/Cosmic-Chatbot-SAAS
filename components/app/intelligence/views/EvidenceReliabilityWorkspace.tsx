import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowUpRight,
  CheckCircle2,
  Compass,
  GitMerge,
  Scale,
  ShieldAlert,
  ShieldCheck,
  SlidersHorizontal,
} from 'lucide-react';
import Tooltip from '../../Tooltip';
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
  CI_BAR_TOKENS,
  CI_OBSIDIAN,
  CI_SEMANTIC_PILLS,
} from '../intelligenceDesignTokens';
import {
  type BridgeProvenanceClient,
  type ChartIntelligencePillarId,
  type ChartIntelligenceViewId,
  type IntelligenceViewDef,
  type PanelRenderContext,
} from '../intelligenceTypes';
import { BentoAccordion } from '../ui/BentoAccordion';
import { SlidingSegmentedControl } from '../ui/SlidingSegmentedControl';
import {
  asArr,
  asNum,
  asRec,
  boundHouseFromRef,
  boundPlanetFromRef,
  CategoryQuickTabs,
  cleanRef,
  humanize,
  JyotishTerm,
  normalizeEntityRef,
  PanelContextBar,
  type AnyRec,
} from './sharedHelpers';

export interface EvidenceReliabilityWorkspaceProps {
  destination?: IntelligenceViewDef;
  viewId: string;
  data: AnyRec;
  bridge: BridgeProvenanceClient | null;
  panelContext?: PanelRenderContext;
  onInspectEntity: (ref: string) => void;
  onNavigateView: (pillar: ChartIntelligencePillarId, view: ChartIntelligenceViewId) => void;
}

const EVIDENCE_TABS: Array<{
  pillar: ChartIntelligencePillarId;
  view: ChartIntelligenceViewId;
  label: string;
}> = [
  { pillar: 'reliability', view: 'conflict-reconciliation', label: 'Conflicting Influences' },
  { pillar: 'reliability', view: 'birth-data-dependability', label: 'Dependability & Sensitivity' },
];

const FALLBACK_CF_FAMILIES: Array<{ id: string; label: string; principle: string }> = [
  { id: 'CF01', label: 'Dimensional Contrast', principle: 'Different analytical dimensions of one placement remain unmerged.' },
  { id: 'CF02', label: 'Positional vs. Quantitative Strength', principle: 'Sign dignity and quantitative Shadbala measure separate axes.' },
  { id: 'CF03', label: 'Intrinsic vs. Relational Environment', principle: 'Inherent condition stays distinct from aspectual environment.' },
  { id: 'CF04', label: 'Authority Role vs. Operating Condition', principle: 'High house authority alongside weak condition are tracked together.' },
  { id: 'CF05', label: 'Cross-Divisional (D1 vs. D9 / D10)', principle: 'D1 birth chart and harmonic vargas diverge without erasing either.' },
  { id: 'CF06', label: 'Configuration vs. Participant State', principle: 'Active Yogas or Doshas can coexist with strained participants.' },
  { id: 'CF07', label: 'Supporting Yoga vs. Constraining Dosha', principle: 'Benefic Yogas and Doshas never subtractively cancel each other.' },
  { id: 'CF08', label: 'Modification & Mitigation', principle: 'Mitigations preserve both the baseline constraint and residual state.' },
  { id: 'CF09', label: 'Dispositor & Dependency Chain', principle: 'Dispositor and Nakshatra chains contrast with direct sign placement.' },
  { id: 'CF10', label: 'Functional Lordship vs. Domain Role', principle: 'Natural and functional lordships differ across life domains.' },
  { id: 'CF11', label: 'Cross-System Methodological Contrast', principle: 'Whole-Sign, Sripati, and KP Placidus conventions remain isolated.' },
  { id: 'CF12', label: 'Natal Readiness vs. Current Timing', principle: 'Permanent natal readiness stays separated from timing activation.' },
  { id: 'CF13', label: 'Computational & Input Boundary', principle: 'Birth-time, node convention, and Sandhi boundaries stay explicit.' },
  { id: 'CF14', label: 'Historical & Contextual Separation', principle: 'Chart architecture stays distinct from external life context.' },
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
  panelContext,
  onInspectEntity,
  onNavigateView,
}) => {
  const activeDestId = destination?.id || 'conflict-reconciliation';
  const { activeProfileId, targetDate, houseFrame, getCachedSlice, loadSlice, summary, isLabMode } =
    useIntelligence();

  const boundPlanet = boundPlanetFromRef(panelContext?.boundEntityRef);
  const boundHouse = boundHouseFromRef(panelContext?.boundEntityRef);
  const [filterCleared, setFilterCleared] = useState(false);

  const filterSyncKey = `${activeProfileId || ''}|${targetDate}|${houseFrame}|${panelContext?.panelId || ''}|${boundPlanet || ''}|${boundHouse ?? ''}`;
  useEffect(() => {
    setFilterCleared(false);
  }, [filterSyncKey]);

  const [conflictFamilyFilter, setConflictFamilyFilter] = useState<string>('all');
  const [conflictStateFilter, setConflictStateFilter] = useState<'all' | 'unresolved' | 'reconciled'>('all');
  const [showAllCirs, setShowAllCirs] = useState(false);

  const isConflictView =
    activeDestId === 'conflict-reconciliation' ||
    activeDestId === 'supporting-constraining-evidence' ||
    activeDestId === 'modification-ledger';

  useEffect(() => {
    if (!activeProfileId) return;
    if (isConflictView) {
      if (!getCachedSlice('conflicts')) void loadSlice('conflicts');
      if (!getCachedSlice('deliverability')) void loadSlice('deliverability');
      if (!getCachedSlice('modifications')) void loadSlice('modifications');
    } else {
      if (!getCachedSlice('dependability')) void loadSlice('dependability');
      if (!getCachedSlice('overview')) void loadSlice('overview');
    }
  }, [activeProfileId, getCachedSlice, isConflictView, loadSlice]);

  const conflictsData = useMemo(() => {
    if (destination?.sliceKey === 'conflicts') return data;
    const cached = asRec(getCachedSlice('conflicts')?.data);
    return Object.keys(cached).length > 0 ? cached : data;
  }, [data, destination?.sliceKey, getCachedSlice]);

  const delivSlice = useMemo(() => {
    if (destination?.sliceKey === 'deliverability') return data;
    return asRec(getCachedSlice('deliverability')?.data);
  }, [data, destination?.sliceKey, getCachedSlice]);

  const modSlice = useMemo(() => {
    if (destination?.sliceKey === 'modifications') return data;
    const cached = asRec(getCachedSlice('modifications')?.data);
    return Object.keys(cached).length > 0 ? cached : data;
  }, [data, destination?.sliceKey, getCachedSlice]);

  const overviewSlice = useMemo(() => {
    const cached = asRec(getCachedSlice('overview')?.data);
    return Object.keys(cached).length > 0 ? cached : asRec(summary?.overview);
  }, [getCachedSlice, summary?.overview]);

  const depData = useMemo(() => {
    if (destination?.sliceKey === 'dependability') return data;
    const cached = asRec(getCachedSlice('dependability')?.data);
    return Object.keys(cached).length > 0 ? cached : data;
  }, [data, destination?.sliceKey, getCachedSlice]);

  const cirs = useMemo(() => asArr(conflictsData.cirRecords), [conflictsData.cirRecords]);

  const familyCatalogList = useMemo(() => {
    const raw = conflictsData.conflictFamiliesCatalog;
    const byId = new Map<string, { id: string; label: string; principle: string }>();

    for (const fb of FALLBACK_CF_FAMILIES) {
      byId.set(fb.id, fb);
    }

    if (Array.isArray(raw)) {
      for (const item of raw) {
        const r = asRec(item);
        const id = String(r.familyId || r.id || '').toUpperCase();
        if (!id) continue;
        const fallback = byId.get(id);
        byId.set(id, {
          id,
          label: isLabMode
            ? String(r.name || r.title || r.label || fallback?.label || id)
            : formatConflictFamilyLabel(id, false) || String(r.name || r.label || id),
          principle: humanizeCopyText(
            String(r.principle || r.description || fallback?.principle || ''),
            isLabMode
          ),
        });
      }
    } else {
      for (const [key, meta] of Object.entries(asRec(raw))) {
        const r = asRec(meta);
        const id = String(r.familyId || key).toUpperCase();
        const fallback = byId.get(id);
        byId.set(id, {
          id,
          label: isLabMode
            ? String(r.name || r.title || r.label || fallback?.label || id)
            : formatConflictFamilyLabel(id, false) || String(r.name || r.label || id),
          principle: humanizeCopyText(
            String(r.principle || r.description || fallback?.principle || ''),
            isLabMode
          ),
        });
      }
    }

    return Array.from(byId.values()).sort((a, b) => a.id.localeCompare(b.id));
  }, [conflictsData.conflictFamiliesCatalog, isLabMode]);

  const countByFamily = useMemo(() => {
    const m = new Map<string, number>();
    for (const c of cirs) {
      const fid = String(c.familyId || 'other').toUpperCase();
      m.set(fid, (m.get(fid) || 0) + 1);
    }
    return m;
  }, [cirs]);

  const boundEntityLabelForFilter = boundPlanet
    ? `${boundPlanet} Conflicts`
    : boundHouse !== null
    ? `House ${boundHouse} Conflicts`
    : null;

  const panelContextBar = (
    <PanelContextBar
      panelContext={panelContext}
      currentEntityRef={
        boundPlanet
          ? `planet:${boundPlanet}`
          : boundHouse !== null
          ? `house:${boundHouse}`
          : undefined
      }
      filterDescription={boundEntityLabelForFilter}
      filterCleared={filterCleared}
      onToggleClearFilter={
        boundEntityLabelForFilter ? () => setFilterCleared((prev) => !prev) : undefined
      }
    />
  );

  const quickNav = (
    <CategoryQuickTabs
      items={EVIDENCE_TABS}
      activeViewId={isConflictView ? 'conflict-reconciliation' : 'birth-data-dependability'}
      onNavigateView={onNavigateView}
    />
  );

  // ── 1. UNIFIED CONFLICTS, DUAL-CHANNEL EVIDENCE & MODIFICATION LEDGER ────────
  if (isConflictView) {
    const competingAxes = asArr(delivSlice.competingAxesPreserved);
    const bottlenecks = asArr(delivSlice.bottlenecks);
    const reconciliationRecords = asArr(conflictsData.reconciliationRecords);
    const conflictClusters = asArr(conflictsData.conflictClusters);
    const matrixEntries = asArr(conflictsData.conflictResolutionMatrix);

    const pmlEntries = mapPmlEntries(asArr(modSlice.pmlEntries), isLabMode);
    const nbAudit = asRec(modSlice.neechaBhangaAudit);
    const cfgIntegrity = asArr(modSlice.configurationIntegrityRecords);
    const cyclicSafeguards = asArr(modSlice.cyclicDispositorSafeguards);
    const unresolvedReqs = asArr(modSlice.unresolvedRequirements);

    const filteredCirs = cirs.filter((c) => {
      if (conflictFamilyFilter !== 'all' && String(c.familyId) !== conflictFamilyFilter) return false;
      if (conflictStateFilter === 'unresolved' && !c.unresolved) return false;
      if (conflictStateFilter === 'reconciled' && c.unresolved) return false;
      if (!filterCleared && (boundPlanet || boundHouse !== null)) {
        const entities = asArr<string>(c.entitiesInvolved).map((e) => e.toLowerCase());
        const propText = String(c.proposition || '').toLowerCase();
        if (boundPlanet) {
          const pLower = boundPlanet.toLowerCase();
          if (
            !entities.some((e) => e === `planet:${pLower}` || e === pLower) &&
            !propText.includes(pLower)
          ) {
            return false;
          }
        }
        if (boundHouse !== null) {
          const hRef = `house:${boundHouse}`;
          if (
            !entities.some((e) => e === hRef) &&
            !new RegExp(`\\bh(ouse)?\\s*${boundHouse}\\b`, 'i').test(propText)
          ) {
            return false;
          }
        }
      }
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
    const reconciledCount = Math.max(0, cirs.length - unresolvedCount);
    const reconciledRatioPct =
      cirs.length > 0 ? Math.round((reconciledCount / cirs.length) * 100) : 100;

    return (
      <div className="ci-cq min-w-0 space-y-6">
        {quickNav}
        {panelContextBar}

        {/* Warm Obsidian Evidence Ledger Hero */}
        <section
          className={`rounded-3xl border border-[#3D3830]/20 ${CI_OBSIDIAN.gradientCls} ci-cq-card-pad text-[#F4EFE6] space-y-3`}
        >
          <div className="ci-cq-split-header" data-align="start">
            <div className="ci-cq-split-header-main space-y-1">
              <p className="ci-num tabular-nums text-[10.5px] font-semibold uppercase tracking-[0.09em] text-[#B8965A]">
                {isLabMode
                  ? 'K07 Conflict Reconciliation & PML Integrity'
                  : 'Evidence Ledger · Contrasts & Modifications'}
              </p>
              <h2 className="ci-serif-display ci-cq-text-hero font-semibold tracking-tight text-[#F4EFE6]">
                Uncollapsed Contrasts &amp; Preserved Structural Tension
              </h2>
              <p className="text-xs text-[#F4EFE6]/78 leading-relaxed max-w-3xl">
                Opposing astrological poles remain visible side by side. Classical cancellations and independent compensations are audited explicitly without erasing underlying baseline conditions.
              </p>
            </div>

            <div className="ci-cq-split-header-actions rounded-2xl border border-[#F4EFE6]/12 bg-[#332E28] px-3.5 py-2.5 ci-cq-metric-box space-y-1.5">
              <div className="flex items-center justify-between gap-2 text-[10.5px]">
                <span className="uppercase tracking-wider text-[#F4EFE6]/65">Reconciled Ratio</span>
                <span className="ci-num tabular-nums font-semibold text-[#82A58A]">
                  {reconciledCount}/{cirs.length} ({reconciledRatioPct}%)
                </span>
              </div>
              <div className="h-2 rounded-full bg-[#25221E] overflow-hidden">
                <div
                  className="h-full rounded-full bg-[#2D6A4F] transition-[width] duration-300"
                  style={{ width: `${reconciledRatioPct}%` }}
                />
              </div>
            </div>
          </div>
        </section>

        <EvidenceAuditArchetype
          metadata={[
            {
              label: 'Conflict Families',
              value: isLabMode ? `${familyCatalogList.length} K07` : String(familyCatalogList.length),
              mono: true,
            },
            { label: 'Preserved Axes', value: String(competingAxes.length), mono: true },
            { label: 'Triggered on Chart', value: String(cirs.length), mono: true },
            { label: 'Preserved Unresolved', value: String(unresolvedCount), mono: true, tone: 'mixed' },
            { label: 'Reconciled', value: String(reconciledCount), mono: true, tone: 'support' },
            { label: 'Modification Rules', value: String(pmlEntries.length), mono: true },
            { label: 'Bottlenecks', value: String(bottlenecks.length), mono: true, tone: 'constraint' },
          ]}
          controls={
            <div className="flex flex-wrap items-center justify-between gap-2 w-full">
              <SlidingSegmentedControl
                items={[
                  { id: 'all', label: `All (${cirs.length})` },
                  { id: 'unresolved', label: `Unresolved (${unresolvedCount})` },
                  { id: 'reconciled', label: `Reconciled (${reconciledCount})` },
                ]}
                activeId={conflictStateFilter}
                onChange={(id) =>
                  setConflictStateFilter(id as 'all' | 'unresolved' | 'reconciled')
                }
                size="sm"
                variant="oat-bar"
                layout="scroll"
                shape="pill"
                ariaLabel="Filter chart contrasts by reconciliation status"
              />
              {conflictFamilyFilter !== 'all' && (
                <button
                  type="button"
                  onClick={() => setConflictFamilyFilter('all')}
                  className="min-h-[34px] rounded-xl border border-[#DED6C8] bg-[#FDFBF7] px-3 py-1 text-[11px] font-semibold text-[#3D3830] hover:border-[#B8965A] cursor-pointer"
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
          {/* Epistemic Dual-Channel Banner */}
          <div className="rounded-2xl border border-[#DED6C8] bg-[#F1ECE3]/75 px-4 py-3 text-xs text-[#5C5449] flex flex-wrap items-center justify-between gap-2.5">
            <span className="min-w-0 flex-1 leading-relaxed">
              <strong className="font-semibold text-[#3D3830]">
                Uncollapsed Dual-Channel Epistemic Integrity:
              </strong>{' '}
              {isLabMode ? (
                <>
                  Supporting pathways (
                  <code className="ci-num font-semibold text-[#3D3830]">+D_S</code>) and
                  constraining friction (
                  <code className="ci-num font-semibold text-[#3D3830]">−D_C</code>) are always
                  displayed side by side and never collapsed into a single blended score.
                </>
              ) : (
                'Supporting pathways and constraining pressures are always displayed side by side and never collapsed into a single blended score.'
              )}
            </span>
            <span className="ci-num tabular-nums text-[11px] font-semibold text-[#3D3830] whitespace-nowrap shrink-0">
              Clusters: {conflictClusters.length}
            </span>
          </div>

          {/* K08 Preserved Competing Structural Axes */}
          {competingAxes.length > 0 && (
            <div className="space-y-3">
              <h3 className="ci-display text-[17px] font-semibold text-[#3D3830]">
                {isLabMode
                  ? `K08 Preserved Competing Structural Axes (${competingAxes.length})`
                  : `Preserved Competing Structural Axes (${competingAxes.length})`}
              </h3>
              <div className="ci-cq-grid-2 gap-4 text-xs">
                {competingAxes.map((ax, idx) => {
                  const supRefs = asArr<string>(ax.supportingChannelRefs);
                  const conRefs = asArr<string>(ax.constrainingChannelRefs);
                  const ref = normalizeEntityRef(ax.targetRef || ax.subject || 'ascendant:Ascendant');
                  return (
                    <div
                      key={idx}
                      onClick={() => onInspectEntity(ref)}
                      className="rounded-3xl border border-[#DED6C8] bg-[#FDFBF7] p-5 hover:border-[#B8965A] cursor-pointer space-y-3"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="ci-display text-[15px] font-semibold text-[#3D3830] min-w-0 flex-1">
                          {cleanRef(ax.targetRef || ax.label || `Axis ${idx + 1}`)}
                        </span>
                        <ArrowUpRight className="h-3.5 w-3.5 text-[#B8965A] shrink-0" />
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

          {/* 14-Family Taxonomy Explorer Strip */}
          <div className="rounded-3xl border border-[#DED6C8] bg-[#FDFBF7] p-5 space-y-3 text-xs">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Scale className="h-4 w-4 text-[#B8965A]" />
                <h3 className="ci-display text-[16px] font-semibold text-[#3D3830]">
                  {isLabMode
                    ? '14-Family Conflict Taxonomy (CF01–CF14)'
                    : '14-Family Conflict & Contrast Ledger'}
                </h3>
              </div>
              <div className="flex items-center gap-3">
                <button
                  type="button"
                  onClick={() => onNavigateView('yogas-doshas', 'cancellation-mitigation')}
                  className="text-[11px] font-bold text-[#8B6D34] hover:text-[#3D3830] cursor-pointer whitespace-nowrap"
                >
                  Open Mitigation Audit →
                </button>
              </div>
            </div>
            <div className="ci-cq-grid-5-families gap-2">
              {familyCatalogList.map((fam, famIdx) => {
                const count = countByFamily.get(fam.id) || 0;
                const active = conflictFamilyFilter === fam.id;
                return (
                  <Tooltip
                    key={fam.id}
                    content={`${fam.label} — ${fam.principle}`}
                    placement="top"
                    align="left"
                    maxWidthClassName="max-w-[260px]"
                    className="w-full h-full"
                  >
                    <button
                      type="button"
                      onClick={() => setConflictFamilyFilter(active ? 'all' : fam.id)}
                      className={`w-full h-full rounded-2xl border p-2.5 text-left transition-colors cursor-pointer ${
                        active
                          ? 'border-[#25221E] bg-[#25221E] text-[#F4EFE6]'
                          : count > 0
                          ? 'border-[#B8965A]/55 bg-[#F7F4EE] text-[#3D3830] hover:border-[#25221E]'
                          : 'border-[#DED6C8] bg-[#FAF7F2] text-[#8B8275]'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-1 ci-num tabular-nums text-[10.5px] font-bold">
                        <span>{isLabMode ? fam.id : `Theme ${famIdx + 1}`}</span>
                        <span
                          className={
                            active
                              ? 'text-[#B8965A] font-extrabold'
                              : count > 0
                              ? 'text-[#8B6D34] font-bold'
                              : 'font-semibold'
                          }
                        >
                          {count}
                        </span>
                      </div>
                      <p className={`mt-1 text-[11px] leading-snug truncate ${active ? 'font-extrabold' : 'font-bold'}`}>
                        {fam.label}
                      </p>
                    </button>
                  </Tooltip>
                );
              })}
            </div>
          </div>

          {filteredCirs.length === 0 ? (
            <div className="rounded-3xl border border-[#DED6C8] bg-[#FDFBF7] p-8 text-center text-xs text-[#8B8275]">
              {isLabMode
                ? 'No Conflict Intelligence Records match the active family/state filter on this chart.'
                : 'No chart contrasts match the active filter.'}
            </div>
          ) : (
            <div className="space-y-4">
              <div className="ci-cq-grid-2 gap-4">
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
                        <span className="ci-num tabular-nums font-semibold text-[#8B6D34] min-w-0 flex-1 truncate">
                          {isLabMode
                            ? `${cirId} · ${String(cir.familyId)}`
                            : formatConflictFamilyLabel(cir.familyId, false)}
                        </span>
                        <span
                          className={`rounded-md px-2 py-0.5 text-[10.5px] font-medium whitespace-nowrap shrink-0 ${
                            cir.unresolved ? CI_SEMANTIC_PILLS.mixed : CI_SEMANTIC_PILLS.supportive
                          }`}
                        >
                          {cir.unresolved ? '◐ Preserved Unresolved' : '✓ Reconciled'}
                        </span>
                      </div>
                      <p className="ci-display text-[14px] font-semibold text-[#3D3830] leading-snug">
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
                        <div className="border-t border-[#DED6C8] pt-2 text-[11px] text-[#8B8275] space-y-1.5">
                          {(rer || matrix) && (
                            <p className="font-semibold text-[#3D3830]">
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
                            <p className="leading-snug text-[#5C5449]">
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
                                  className="inline-flex items-center gap-1 rounded-md border border-[#DED6C8] bg-[#F7F4EE] px-2 py-0.5 text-[10.5px] font-bold text-[#3D3830] hover:border-[#B8965A] cursor-pointer"
                                >
                                  <span>{cleanRef(ent)}</span>
                                  <ArrowUpRight className="h-2.5 w-2.5 text-[#B8965A]" />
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
                    className="rounded-xl border border-[#DED6C8] bg-[#FDFBF7] px-4 py-2 text-xs font-semibold text-[#3D3830] hover:bg-[#EBE5DA] cursor-pointer"
                  >
                    {showAllCirs ? 'Show first 20 contrasts' : `Show all ${filteredCirs.length} contrasts`}
                  </button>
                </div>
              )}
            </div>
          )}

          {/* Modification Ledger (Neecha Bhanga, I05 vs I06 & Cyclic Guards) */}
          <div className="space-y-4 pt-4 border-t border-[#DED6C8]">
            <div className="rounded-2xl border border-[#DED6C8] bg-[#F1ECE3]/75 px-4 py-3 text-xs text-[#5C5449] flex flex-wrap items-center justify-between gap-2.5">
              <div className="min-w-0 flex-1 leading-relaxed">
                <strong className="font-semibold text-[#3D3830]">
                  <JyotishTerm term="Neecha Bhanga">Neecha Bhanga</JyotishTerm>{' '}
                  {isLabMode ? '& I05 vs I06 Modification Audit:' : '& Mitigation Audit:'}
                </strong>{' '}
                {isLabMode
                  ? 'I05 Cancellation mitigates the afflicted foundation while retaining the original condition visibly; I06 adds separate benefic support without erasing residual watchpoints.'
                  : 'Classical cancellation softens a challenging placement while preserving the original condition visibly; independent benefic support offers a second pathway without erasing residual watchpoints.'}
              </div>
              <span className="ci-num tabular-nums text-[11px] font-semibold text-[#3D3830] whitespace-nowrap shrink-0">
                Entries: {pmlEntries.length}
              </span>
            </div>

            <ModificationLedgerView
              entries={pmlEntries}
              isLabMode={isLabMode}
              onInspectEntity={onInspectEntity}
            />

            {(Object.keys(nbAudit).length > 0 || cyclicSafeguards.length > 0 || cfgIntegrity.length > 0 || unresolvedReqs.length > 0) && (
              <div className="ci-cq-grid-2 gap-4 text-xs">
                {Object.keys(nbAudit).length > 0 && (
                  <div className="rounded-3xl border border-[#DED6C8] bg-[#FDFBF7] p-5 space-y-2.5">
                    <div className="flex items-center gap-2">
                      <GitMerge className="h-4 w-4 text-[#B8965A]" />
                      <h3 className="ci-display text-[16px] font-semibold text-[#3D3830]">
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
                          <div key={idx} className="rounded-xl bg-[#F7F4EE] px-3 py-2 text-[#3D3830]">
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
                      <ShieldCheck className="h-4 w-4 text-[#2D6A4F]" />
                      <h3 className="ci-display text-[16px] font-semibold text-[#3D3830]">
                        Cyclic Safeguards &amp; Unresolved Requirements
                      </h3>
                    </div>
                    {cyclicSafeguards.map((cg, idx) => (
                      <div key={`cg-${idx}`} className="rounded-xl bg-[#F7F4EE] p-2.5 text-[#5C5449]">
                        <strong className="text-[#3D3830]">Cycle Guard:</strong>{' '}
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
                      <div key={`ur-${idx}`} className="rounded-xl bg-[#9E4438]/[0.08] p-2.5 text-[#9E4438]">
                        <strong>Unresolved:</strong>{' '}
                        {humanizeCopyText(ur.summary || ur.reason || humanize(ur.requirementId), isLabMode)}
                      </div>
                    ))}
                    {cfgIntegrity.slice(0, 4).map((ci, idx) => (
                      <div key={`ci-${idx}`} className="rounded-xl bg-[#F7F4EE] p-2.5 text-[#3D3830]">
                        Config Integrity: {cleanRef(ci.configurationId)} — {humanize(ci.integrityStatus)}
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>
        </EvidenceAuditArchetype>
      </div>
    );
  }

  // ── 2. UNIFIED DEPENDABILITY, ROBUST CORE & METHODOLOGICAL SENSITIVITY ───────
  const manifest = asRec(depData.datasetManifestSummary);
  const bridgeData =
    (asRec(depData.bridgeProvenance).bridgeStatus
      ? (asRec(depData.bridgeProvenance) as unknown as BridgeProvenanceClient)
      : bridge) || null;

  // Unwrap both nested q07q08Pipeline live payloads AND flat fixture fields cleanly
  const integrityOuter = asRec(depData.birthDataIntegrityProfile);
  const integrityProfile = asRec(
    Object.keys(asRec(integrityOuter.birthDataIntegrityProfile)).length > 0
      ? integrityOuter.birthDataIntegrityProfile
      : integrityOuter
  );
  const timeInterval = asRec(integrityProfile.plausibleTimeInterval);
  const locUncertainty = asRec(integrityProfile.locationUncertainty);
  const convInfo = asRec(integrityProfile.applicableConventions);
  const integrityNotes = asArr<string>(integrityProfile.diagnosticNotes);

  const boundaryOuter = asRec(depData.boundarySensitivityMap);
  const boundaryMap = asRec(
    Object.keys(asRec(boundaryOuter.boundarySensitivityMap)).length > 0
      ? boundaryOuter.boundarySensitivityMap
      : boundaryOuter
  );
  const boundaryEntries = asArr(boundaryMap.entries ?? boundaryMap.scenarios);

  const stressOuter = asRec(depData.stressTestingResults);
  const stressResults = asRec(
    Object.keys(asRec(stressOuter.stressTesting)).length > 0
      ? stressOuter.stressTesting
      : stressOuter
  );
  const scenarioDeltas = asArr(stressResults.scenarioDeltas ?? stressResults.scenarios);

  const depTraceOuter = depData.dependencyReliabilityTrace;
  const depTrace = Array.isArray(depTraceOuter)
    ? asArr(depTraceOuter)
    : asArr(asRec(depTraceOuter).dependencyReliability);

  const robustOuter = asRec(depData.robustNatalCore);
  const robustCore = asRec(
    Object.keys(asRec(robustOuter.robustNatalCore)).length > 0
      ? robustOuter.robustNatalCore
      : robustOuter
  );
  const robustCountsMap = asRec(robustCore.countsByBucket);
  const robustItems = asArr(
    robustCore.bucketA_robust_core ?? robustCore.findings ?? robustCore.entries ?? robustCore.items
  );

  const conditionalOuter = asRec(depData.conditionalAndSensitiveFindings);
  const conditionalItems = [
    ...asArr(conditionalOuter.bucketB_stable_and_conditional),
    ...asArr(conditionalOuter.bucketC_sensitive),
    ...asArr(conditionalOuter.bucketD_indeterminate),
    ...asArr(conditionalOuter.findings ?? conditionalOuter.entries ?? conditionalOuter.items),
    ...(conditionalOuter.bucketB_stable_and_conditional || conditionalOuter.bucketC_sensitive
      ? []
      : [
          ...asArr(robustCore.bucketB_stable_and_conditional),
          ...asArr(robustCore.bucketC_sensitive),
        ]),
  ];

  const robustVsCompOuter = asRec(depData.robustVsComprehensiveComparison);
  const dualViews = asRec(robustVsCompOuter.dualViews);
  const robustVsComp = Object.keys(dualViews).length > 0 ? dualViews : robustVsCompOuter;

  const strictDeltas = asRec(overviewSlice.q02StrictVsComprehensiveDivergences);
  const robustCounts = asRec(overviewSlice.robustCoreCounts);
  const deltaEntries = Object.entries(strictDeltas).filter(([, v]) => Number(v) > 0);

  const methodOuter = asRec(depData.methodologicalStabilityExplorer);
  const methodExplorer = asRec(
    Object.keys(asRec(methodOuter.methodologicalVsComputational)).length > 0
      ? methodOuter.methodologicalVsComputational
      : methodOuter
  );
  const methodRecords = asArr(
    methodExplorer.records ?? methodExplorer.deltas ?? methodExplorer.scenarios ?? methodExplorer.dimensions
  );

  const completeness = asNum(manifest.completenessRatio ?? bridgeData?.datasetReadiness?.completenessRatio);
  const completenessPct = completeness !== null ? Math.round(completeness * 100) : null;
  const missingKeys = asArr<string>(manifest.missingKeys ?? bridgeData?.missingInputs);
  const countsByStatus = asRec(manifest.countsByStatus);

  const robustDisplayCount =
    asNum(robustCountsMap.bucketA_robust_core) ??
    (robustItems.length > 0 ? robustItems.length : asNum(robustCounts.robustFindingsCount));
  const conditionalDisplayCount =
    (asNum(robustCountsMap.bucketB_stable_and_conditional) ?? 0) +
      (asNum(robustCountsMap.bucketC_sensitive) ?? 0) ||
    conditionalItems.length ||
    deltaEntries.length;

  return (
    <div className="ci-cq min-w-0 space-y-5">
      {quickNav}
      {panelContextBar}

      {/* Warm Obsidian Dependability Summary Banner */}
      <section
        className={`rounded-3xl border border-[#3D3830]/20 ${CI_OBSIDIAN.gradientCls} ci-cq-card-pad text-[#F4EFE6] space-y-3`}
      >
        <div className="ci-cq-split-header" data-align="start">
          <div className="ci-cq-split-header-main space-y-1">
            <p className="ci-num tabular-nums text-[10.5px] font-semibold uppercase tracking-[0.09em] text-[#B8965A]">
              {isLabMode
                ? 'Q07–Q08 Epistemic Dependability & Convention Audit'
                : 'Dependability & Sensitivity Audit'}
            </p>
            <h2 className="ci-serif-display ci-cq-text-hero font-semibold tracking-tight text-[#F4EFE6]">
              Perturbation Stability, Boundary Margins &amp; Provenance
            </h2>
            <p className="text-xs text-[#F4EFE6]/78 leading-relaxed max-w-3xl">
              Audits birth-time sensitivity, cusp margins, Shadbala source provenance, and methodological conventions separately so uncertain signals stay flagged transparently.
            </p>
          </div>

          {completenessPct !== null && (
            <div className="ci-cq-split-header-actions rounded-2xl border border-[#F4EFE6]/12 bg-[#332E28] px-3.5 py-2.5 ci-cq-metric-box space-y-1.5">
              <div className="flex items-center justify-between gap-2 text-[10.5px]">
                <span className="uppercase tracking-wider text-[#F4EFE6]/65">Dataset Completeness</span>
                <span className="ci-num tabular-nums font-semibold text-[#82A58A]">
                  {completenessPct}%
                </span>
              </div>
              <div className="h-2 rounded-full bg-[#25221E] overflow-hidden">
                <div
                  className={`h-full rounded-full transition-[width] duration-300 ${
                    completenessPct >= 90 ? 'bg-[#2D6A4F]' : 'bg-[#B8965A]'
                  }`}
                  style={{ width: `${Math.min(100, Math.max(0, completenessPct))}%` }}
                />
              </div>
            </div>
          )}
        </div>
      </section>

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
            label: isLabMode ? 'Canonical Strength' : 'Shadbala Provenance',
            value:
              bridgeData?.canonicalStrengthStatus === 'verified_local'
                ? isLabMode
                  ? 'Verified Local'
                  : 'Calculated Locally'
                : humanize(bridgeData?.canonicalStrengthStatus || 'pending'),
          },
          {
            label: 'Completeness',
            value: completenessPct !== null ? `${completenessPct}%` : '—',
            mono: true,
            tone: completenessPct !== null && completenessPct >= 90 ? 'support' : 'mixed',
          },
          { label: 'Missing Inputs', value: String(missingKeys.length), mono: true },
          {
            label: 'Robust Core Findings',
            value: robustDisplayCount !== null ? String(robustDisplayCount) : '—',
            mono: true,
            tone: 'support',
          },
          {
            label: 'Boundary / Conditional',
            value: String(conditionalDisplayCount),
            mono: true,
            tone: conditionalDisplayCount > 0 ? 'mixed' : 'support',
          },
          {
            label: 'Trust Ceiling',
            value: formatTrustCeiling(
              bridgeData?.canonicalStrengthStatus === 'verified_local' ? 'usable' : 'provisional',
              isLabMode
            ),
          },
          { label: 'Ayanamsa', value: String(convInfo.ayanamsa || bridgeData?.ayanamsa || 'Lahiri') },
          {
            label: 'Node Convention',
            value: humanize(convInfo.nodeConvention || bridgeData?.nodeConvention || 'mean'),
          },
          {
            label: 'House Frames',
            value:
              [
                bridgeData?.houseFrameSupport?.wholeSign ? 'Whole-Sign' : null,
                bridgeData?.houseFrameSupport?.sripati ? 'Sripati' : null,
                bridgeData?.houseFrameSupport?.placidusKp ? 'KP Placidus' : null,
              ]
                .filter(Boolean)
                .join(' · ') || 'Whole-Sign',
          },
        ]}
      >
        {/* Birth-Time Boundary & Dataset Integrity Audit */}
        <div className="rounded-3xl border border-[#DED6C8] bg-[#FDFBF7] p-5 space-y-4 text-xs">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div className="min-w-0 flex-1">
              <h3 className="ci-display text-[18px] font-semibold text-[#3D3830]">
                Birth-Data Dependability &amp; Source Provenance
              </h3>
              <p className="text-[#8B8275] mt-0.5 leading-relaxed">
                {humanizeCopyText(
                  integrityOuter.summary ||
                    timeInterval.basis ||
                    'Evaluates birth-time uncertainty windows, location precision, Shadbala source provenance, and foundational dataset readiness.',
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

          {completenessPct !== null && (
            <div className="rounded-2xl border border-[#DED6C8] bg-[#FAF7F2] px-4 py-3 space-y-1.5">
              <div className="flex items-center justify-between text-[11px]">
                <span className="font-medium text-[#3D3830]">Foundational Dataset Coverage</span>
                <span className="ci-num tabular-nums font-semibold text-[#2D6A4F]">
                  {completenessPct}% verified
                </span>
              </div>
              <div className={CI_BAR_TOKENS.trackCls}>
                <div
                  className={`h-full rounded-full transition-[width] duration-300 ${
                    completenessPct >= 90 ? CI_BAR_TOKENS.fillStrongCls : CI_BAR_TOKENS.fillModerateCls
                  }`}
                  style={{ width: `${Math.min(100, Math.max(0, completenessPct))}%` }}
                />
              </div>
            </div>
          )}

          {/* Provenance & Precision Grid */}
          <div className="ci-cq-grid-4 gap-3">
            <div className="rounded-2xl bg-[#F7F4EE] p-3.5 space-y-1">
              <p className="text-[11px] text-[#8B8275]">Minimum &amp; Full Readiness</p>
              <p className="font-semibold text-[#3D3830]">
                {manifest.minimumChartReady !== false ? 'Core Ready' : 'Incomplete'} ·{' '}
                {manifest.comprehensiveReady !== false ? 'Comprehensive Ready' : 'Partial'}
              </p>
            </div>
            <div className="rounded-2xl bg-[#F7F4EE] p-3.5 space-y-1">
              <p className="text-[11px] text-[#8B8275]">Birth-Time Precision Window</p>
              <p className="ci-num tabular-nums font-semibold text-[#3D3830]">
                {timeInterval.known
                  ? `${String(timeInterval.minusMinutes ?? -5)}m / +${String(
                      timeInterval.plusMinutes ?? 5
                    )}m`
                  : timeInterval.exploratoryIntervalMinutes
                  ? `±${String(timeInterval.exploratoryIntervalMinutes)}m probe`
                  : humanize(integrityProfile.recordedPrecision || 'minute_level')}
              </p>
            </div>
            <div className="rounded-2xl bg-[#F7F4EE] p-3.5 space-y-1">
              <p className="text-[11px] text-[#8B8275]">Shadbala &amp; Node Convention</p>
              <p className="font-semibold text-[#3D3830] capitalize">
                {bridgeData?.canonicalStrengthStatus === 'verified_local'
                  ? 'Verified Local Engine'
                  : humanize(bridgeData?.canonicalStrengthStatus || 'Calculated')}{' '}
                · {humanize(convInfo.nodeConvention || bridgeData?.nodeConvention || 'mean')} Node
              </p>
            </div>
            <div className="rounded-2xl bg-[#F7F4EE] p-3.5 space-y-1">
              <p className="text-[11px] text-[#8B8275]">Coordinate Scope</p>
              <p className="ci-num tabular-nums font-semibold text-[#3D3830]">
                {locUncertainty.radiusKm !== undefined && locUncertainty.radiusKm !== null
                  ? `~${String(locUncertainty.radiusKm)} km radius`
                  : humanize(locUncertainty.status || 'resolved')}
              </p>
            </div>
          </div>

          {integrityNotes.length > 0 && (
            <div className="space-y-1 text-[11px] text-[#5C5449]">
              {integrityNotes.slice(0, 4).map((note, idx) => (
                <p key={idx}>• {humanizeCopyText(note, isLabMode)}</p>
              ))}
            </div>
          )}

          {Object.keys(countsByStatus).length > 0 && (
            <div className="flex flex-wrap items-center gap-4 border-t border-[#DED6C8] pt-3 text-[#8B8275]">
              <span className="font-medium text-[#3D3830]">Dataset Status:</span>
              {Object.entries(countsByStatus).map(([k, v]) => (
                <span key={k} className="ci-num tabular-nums">
                  {humanize(k)}: <strong className="text-[#3D3830]">{String(v)}</strong>
                </span>
              ))}
            </div>
          )}

          {missingKeys.length > 0 && (
            <div className="rounded-2xl border border-[#9E4438]/30 bg-[#9E4438]/[0.06] p-3.5 space-y-1">
              <p className="font-semibold text-[#9E4438]">
                {isLabMode ? 'Missing Foundational Keys' : 'Missing Chart Inputs'}
              </p>
              <p className="text-[#8B8275]">
                {missingKeys.map((k) => formatSourceDataset(k, isLabMode)).join(' · ')}
              </p>
            </div>
          )}

          {/* Boundary Sensitivity Entries */}
          {boundaryEntries.length > 0 && (
            <div className="space-y-2 border-t border-[#DED6C8] pt-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="font-semibold text-[#3D3830]">
                  Cusp &amp; Boundary Sensitivity Margins ({boundaryEntries.length})
                </p>
                <button
                  type="button"
                  onClick={() => onNavigateView('foundations', 'degree-boundary-analysis')}
                  className="text-[11px] font-bold text-[#8B6D34] hover:text-[#3D3830] cursor-pointer"
                >
                  Inspect Full Sandhi / Gandanta Strip →
                </button>
              </div>
              <div className="ci-cq-grid-2 gap-2.5">
                {boundaryEntries.slice(0, 8).map((sc, idx) => {
                  const ref = normalizeEntityRef(sc.entityId || sc.subject || 'ascendant:Ascendant');
                  const margin = asNum(sc.boundaryMarginDeg);
                  const dist = asNum(sc.circularDistanceDeg);
                  const isExposed = String(sc.classification || sc.status || '').includes('exposed');
                  return (
                    <button
                      key={idx}
                      type="button"
                      onClick={() => onInspectEntity(ref)}
                      className="rounded-2xl border border-[#DED6C8]/70 bg-[#F7F4EE] p-3.5 text-left hover:border-[#B8965A] cursor-pointer space-y-1"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-bold text-[#3D3830] truncate">
                          {String(sc.subject || sc.label || sc.dimension || `Point ${idx + 1}`)}
                          {sc.currentValue ? ` · ${String(sc.currentValue)}` : ''}
                        </span>
                        <span
                          className={`ci-num tabular-nums rounded-md px-2 py-0.5 text-[10.5px] font-semibold shrink-0 ${
                            isExposed ? CI_SEMANTIC_PILLS.constrained : CI_SEMANTIC_PILLS.supportive
                          }`}
                        >
                          {margin !== null
                            ? `${margin.toFixed(2)}° margin`
                            : dist !== null
                            ? `${dist.toFixed(2)}° edge`
                            : humanize(sc.status || 'evaluated')}
                        </span>
                      </div>
                      <p className="text-[11px] text-[#5C5449]">
                        {humanizeCopyText(
                          String(
                            sc.boundaryLabel ||
                              sc.boundaryDomain ||
                              sc.marginNote ||
                              sc.summary ||
                              'Evaluated within degree scope'
                          ),
                          isLabMode
                        )}
                      </p>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {depTrace.length > 0 && (
            <BentoAccordion
              title={`Dependency Reliability Trace (${depTrace.length})`}
              subtitle="Per-input dependability propagation into analytical claims"
              icon={Compass}
              defaultOpen
            >
              <div className="ci-cq-grid-2 gap-2">
                {depTrace.slice(0, 6).map((tr, idx) => {
                  const targetRef = tr.targetId ? normalizeEntityRef(tr.targetId) : null;
                  return (
                    <div
                      key={idx}
                      onClick={targetRef ? () => onInspectEntity(targetRef) : undefined}
                      className={`rounded-xl border border-[#DED6C8] bg-[#FDFBF7] px-3 py-2 text-[#5C5449] ${
                        targetRef ? 'hover:border-[#B8965A] cursor-pointer' : ''
                      }`}
                    >
                      <strong className="text-[#3D3830]">
                        {tr.targetName
                          ? String(tr.targetName)
                          : tr.step
                          ? String(tr.step)
                          : tr.source
                          ? String(tr.source)
                          : tr.datasetKey
                          ? formatSourceDataset(tr.datasetKey, isLabMode)
                          : `Stage ${idx + 1}`}
                        :
                      </strong>{' '}
                      {humanizeCopyText(
                        tr.rationale || tr.note || humanize(tr.outcomeDependabilityClass || tr.status),
                        isLabMode
                      )}
                    </div>
                  );
                })}
              </div>
            </BentoAccordion>
          )}

          {bridgeData && bridgeData.caveats.length > 0 && (
            <div className="border-t border-[#DED6C8] pt-3 space-y-1.5">
              {bridgeData.caveats.map((c, idx) => (
                <p key={idx} className="flex items-start gap-2 text-[#8B8275]">
                  <ShieldAlert className="h-3.5 w-3.5 text-[#B8965A] shrink-0 mt-0.5" />
                  <span>{humanizeCopyText(c, isLabMode)}</span>
                </p>
              ))}
            </div>
          )}
        </div>

        {/* Perturbation-Stable Robust Core vs Conditional / Boundary-Sensitive Findings */}
        <div className="ci-cq-grid-2 gap-4 text-xs">
          <div className="rounded-3xl border border-[#DED6C8] bg-[#FDFBF7] p-5 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <CheckCircle2 className="h-4 w-4 text-[#2D6A4F]" />
                <h3 className="ci-display text-[17px] font-semibold text-[#3D3830]">
                  Perturbation-Stable Robust Core
                </h3>
              </div>
              {robustDisplayCount !== null && (
                <span className="ci-num tabular-nums rounded-md px-2 py-0.5 text-[10.5px] font-semibold bg-[rgba(45,106,79,0.10)] text-[#2D6A4F]">
                  {robustDisplayCount} invariant
                </span>
              )}
            </div>
            <p className="text-[#8B8275]">
              Sign placements, nakshatras, and configurations that remain unchanged across ±birth-time tolerances and alternative house frames.
            </p>
            {robustItems.length > 0 ? (
              <ul className="space-y-1.5">
                {robustItems.slice(0, 8).map((item, idx) => {
                  const ref = item.subjectEntityId ? normalizeEntityRef(item.subjectEntityId) : null;
                  return (
                    <li
                      key={idx}
                      onClick={ref ? () => onInspectEntity(ref) : undefined}
                      className={`rounded-xl bg-[#2D6A4F]/[0.06] px-3 py-2 text-[#3D3830] ${
                        ref ? 'hover:bg-[#2D6A4F]/[0.12] cursor-pointer' : ''
                      }`}
                    >
                      ✓{' '}
                      <strong className="font-medium">
                        {String(item.title || item.label || item.propositionId || item.findingId || `Core ${idx + 1}`)}
                      </strong>
                      {item.statement || item.summary
                        ? ` — ${humanizeCopyText(item.statement || item.summary, isLabMode)}`
                        : ''}
                    </li>
                  );
                })}
              </ul>
            ) : (
              <p className="rounded-xl bg-[#F7F4EE] p-3 text-[#5C5449]">
                {humanizeCopyText(
                  robustVsCompOuter.summary ||
                    robustVsComp.divergenceSummary ||
                    'All primary Lahiri D1 placements and Lagna core verified stable.',
                  isLabMode
                )}
              </p>
            )}
          </div>

          <div className="rounded-3xl border border-[#DED6C8] bg-[#FDFBF7] p-5 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <ShieldAlert className="h-4 w-4 text-[#B8965A]" />
                <h3 className="ci-display text-[17px] font-semibold text-[#3D3830]">
                  {isLabMode
                    ? 'Conditional & Boundary-Sensitive (Buckets B/C)'
                    : 'Conditional & Boundary-Sensitive Signals'}
                </h3>
              </div>
              <span className="ci-num tabular-nums rounded-md px-2 py-0.5 text-[10.5px] font-semibold bg-[rgba(184,150,90,0.15)] text-[#8B6D34]">
                {conditionalDisplayCount} flagged
              </span>
            </div>
            <p className="text-[#8B8275]">
              Findings sensitive to house-frame selection, cusp proximity, Mean vs. True node convention, or Shadbala threshold parity.
            </p>
            {conditionalItems.length > 0 || deltaEntries.length > 0 ? (
              <ul className="space-y-1.5">
                {conditionalItems.slice(0, 8).map((item, idx) => {
                  const ref = item.subjectEntityId ? normalizeEntityRef(item.subjectEntityId) : null;
                  return (
                    <li
                      key={`c-${idx}`}
                      onClick={ref ? () => onInspectEntity(ref) : undefined}
                      className={`rounded-xl bg-[#F7F4EE] px-3 py-2 text-[#5C5449] ${
                        ref ? 'hover:bg-[#E9DDC7]/45 cursor-pointer' : ''
                      }`}
                    >
                      ◐{' '}
                      <strong className="text-[#3D3830]">
                        {String(item.title || item.label || `Item ${idx + 1}`)}:
                      </strong>{' '}
                      {humanizeCopyText(
                        item.statement || item.summary || item.reason || '',
                        isLabMode
                      )}
                    </li>
                  );
                })}
                {deltaEntries.map(([k, v]) => (
                  <li
                    key={`d-${k}`}
                    className="rounded-xl bg-[#F7F4EE] px-3 py-2 flex items-center justify-between gap-2 text-[#5C5449]"
                  >
                    <span className="capitalize min-w-0 flex-1">{humanize(k)}</span>
                    <span className="ci-num tabular-nums font-semibold text-[#8B6D34] whitespace-nowrap shrink-0">
                      {String(v)} delta
                    </span>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="rounded-xl bg-[#F7F4EE] p-3 text-[#2D6A4F]">
                ✓{' '}
                {isLabMode
                  ? 'Strict and Comprehensive analytical passes are aligned on this chart.'
                  : 'Threshold checks and full chart passes are aligned on this chart.'}
              </p>
            )}
          </div>
        </div>

        {/* Methodological Convergence & Sensitivity Matrix */}
        <div className="rounded-3xl border border-[#DED6C8] bg-[#FDFBF7] p-5 space-y-4 text-xs">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <SlidersHorizontal className="h-4 w-4 text-[#B8965A]" />
              <h3 className="ci-display text-[17px] font-semibold text-[#3D3830]">
                Methodological Convergence &amp; Convention Separation
              </h3>
            </div>
            <button
              type="button"
              onClick={() => onNavigateView('tools', 'structural-experiments')}
              className="text-[11px] font-bold text-[#8B6D34] hover:text-[#3D3830] cursor-pointer"
            >
              Open Sensitivity Workbench →
            </button>
          </div>
          <p className="text-[#5C5449] leading-relaxed">
            {humanizeCopyText(
              String(
                methodExplorer.summary ||
                  robustVsCompOuter.summary ||
                  'Methodological conventions (Whole-Sign vs. Sripati vs. KP Placidus cusps, Mean vs. True lunar nodes, and BPHS 6.5R vs. Modern 5.0R Sun Shadbala thresholds) remain explicitly separated so threshold disagreements never disappear silently.'
              ),
              isLabMode
            )}
          </p>

          <div className="ci-cq-grid-3 gap-3">
            <div className="rounded-2xl bg-[#F7F4EE] p-4 space-y-1">
              <p className="font-semibold text-[#3D3830]">House Frame Isolation</p>
              <p className="text-[#5C5449]">
                Switch between Whole-Sign, Sripati Bhava Chalit, and KP Placidus using the top workspace selector without blending cusp shifts.
              </p>
            </div>
            <div className="rounded-2xl bg-[#F7F4EE] p-4 space-y-1">
              <p className="font-semibold text-[#3D3830]">Mean vs. True Nodes</p>
              <p className="text-[#5C5449]">
                Mean &amp; True Rahu/Ketu boundary divergence is audited whenever either node falls within ±1.5° of a sign or nakshatra cusp.
              </p>
            </div>
            <div className="rounded-2xl bg-[#F7F4EE] p-4 space-y-1">
              <p className="font-semibold text-[#3D3830]">Sun Shadbala (5.0R vs 6.5R)</p>
              <p className="text-[#5C5449]">
                Both Modern 5.0 Rupas and classical BPHS 6.5 Rupas ratios are preserved side by side in Planetary Intelligence.
              </p>
            </div>
          </div>

          {methodRecords.length > 0 && (
            <div className="space-y-2 pt-2 border-t border-[#DED6C8]">
              <p className="font-semibold text-[#3D3830]">
                Methodological vs. Computational Audit ({methodRecords.length})
              </p>
              <div className="ci-cq-grid-2 gap-2.5">
                {methodRecords.map((rec, idx) => (
                  <div key={idx} className="rounded-2xl bg-[#F7F4EE] p-3.5 space-y-1">
                    <div className="flex items-center justify-between gap-2">
                      <p className="font-semibold text-[#3D3830]">
                        {humanizeCopyText(
                          String(rec.topic || rec.dimension || rec.label || `Check ${idx + 1}`),
                          isLabMode
                        )}
                      </p>
                      <span
                        className={`rounded-md px-2 py-0.5 text-[10.5px] font-medium shrink-0 ${
                          rec.flipsClassificationOrThreshold
                            ? CI_SEMANTIC_PILLS.mixed
                            : CI_SEMANTIC_PILLS.supportive
                        }`}
                      >
                        {rec.flipsClassificationOrThreshold ? 'Varies by Convention' : 'Invariant'}
                      </span>
                    </div>
                    <p className="text-[#5C5449]">
                      {humanizeCopyText(
                        String(rec.observedVariants || rec.alternative || rec.summary || 'Evaluated'),
                        isLabMode
                      )}
                    </p>
                    {rec.caveatPreserved && (
                      <p className="text-[11px] text-[#8B8275]">
                        {humanizeCopyText(String(rec.caveatPreserved), isLabMode)}
                      </p>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}

          {scenarioDeltas.length > 0 && (
            <BentoAccordion
              title={`Evaluated Stress Scenarios (${scenarioDeltas.length})`}
              subtitle="Domain invariance and proposition deltas across ±birth-time stress runs"
              icon={SlidersHorizontal}
              defaultOpen
            >
              <div className="ci-cq-grid-2 gap-2.5">
                {scenarioDeltas.slice(0, 6).map((sc, idx) => {
                  const changes = asRec(sc.analyticalChanges);
                  const totalChanges = asNum(changes.totalPropositionChanges) ?? 0;
                  return (
                    <div key={idx} className="rounded-2xl border border-[#DED6C8] bg-[#FDFBF7] p-3.5 space-y-1">
                      <div className="flex items-center justify-between gap-2">
                        <p className="font-semibold text-[#3D3830]">
                          {humanizeCopyText(
                            String(sc.scenarioLabel || sc.label || sc.scenarioId || `Scenario ${idx + 1}`),
                            isLabMode
                          )}
                        </p>
                        <span
                          className={`ci-num tabular-nums rounded-md px-2 py-0.5 text-[10.5px] font-semibold shrink-0 ${
                            totalChanges === 0 ? CI_SEMANTIC_PILLS.supportive : CI_SEMANTIC_PILLS.mixed
                          }`}
                        >
                          {totalChanges === 0 ? '0 shifts (Invariant)' : `${totalChanges} shift(s)`}
                        </span>
                      </div>
                      <p className="text-[11px] text-[#8B8275]">
                        Affected domains:{' '}
                        {asArr<string>(sc.affectedDomains).length > 0
                          ? asArr<string>(sc.affectedDomains).map(humanize).join(', ')
                          : 'None — all 9 life domains stay invariant'}
                      </p>
                    </div>
                  );
                })}
              </div>
            </BentoAccordion>
          )}
        </div>
      </EvidenceAuditArchetype>
    </div>
  );
};

export default EvidenceReliabilityWorkspace;
