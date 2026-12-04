import React, { useEffect, useMemo, useState } from 'react';
import { ArrowUpRight, CalendarClock, Layers, ShieldAlert } from 'lucide-react';
import AnalyticalDataGrid, { type AnalyticalGridColumn } from '../AnalyticalDataGrid';
import AvailabilityStateBadge from '../AvailabilityStateBadge';
import DiscreteHeatMatrix, {
  type HeatMatrixBadge,
  type HeatMatrixBadgeLegendItem,
  type HeatMatrixCell,
} from '../DiscreteHeatMatrix';
import { useIntelligence } from '../IntelligenceContext';
import { LabConfigOverlayBadge } from '../lab/LabComparisonColumn';
import ModificationLedgerView, { type ModificationFlowEntry } from '../ModificationLedgerView';
import MultiClockSwimlane, {
  type ClockLaneTrack,
  type TemporalWindowMarker,
} from '../MultiClockSwimlane';
import VectorAxisStrip, { type VectorAxisItem } from '../VectorAxisStrip';
import {
  type ChartIntelligencePillarId,
  type ChartIntelligenceViewId,
  type IntelligenceViewDef,
  type LabConfigOverlayEntryClient,
} from '../intelligenceTypes';
import {
  formatMechanismLabel,
  formatTrustCeiling,
  humanizeCopyText,
} from '../humanizeIntelligence';
import {
  asArr,
  asNum,
  asRec,
  CategoryQuickTabs,
  humanize,
  JyotishTerm,
  normalizeEntityRef,
  type AnyRec,
} from './sharedHelpers';

export interface YogaDoshaWorkspaceProps {
  destination?: IntelligenceViewDef;
  viewId: string;
  data: AnyRec;
  isLabMode?: boolean;
  onInspectEntity: (ref: string) => void;
  onNavigateView: (pillar: ChartIntelligencePillarId, view: ChartIntelligenceViewId) => void;
}

const YOGA_TABS: Array<{
  pillar: ChartIntelligencePillarId;
  view: ChartIntelligenceViewId;
  label: string;
}> = [
  { pillar: 'yogas', view: 'qualified-yoga-inventory', label: 'Qualified Yogas & Overlap' },
  { pillar: 'yogas', view: 'shared-yoga-mechanisms', label: 'Shared Mechanisms & Clusters' },
];

const DOSHA_TABS: Array<{
  pillar: ChartIntelligencePillarId;
  view: ChartIntelligenceViewId;
  label: string;
}> = [
  { pillar: 'doshas', view: 'dosha-inventory', label: 'Dosha Inventory & Residual Trace' },
  { pillar: 'doshas', view: 'cancellation-mitigation', label: 'Cancellation & Mitigation' },
];

const ALL_NINE_GRAHAS = [
  'Sun',
  'Moon',
  'Mars',
  'Mercury',
  'Jupiter',
  'Venus',
  'Saturn',
  'Rahu',
  'Ketu',
] as const;

const YS_DIM_LABELS: Record<string, string> = {
  'YS-D01': 'Defining Purity',
  'YS-D02': 'Participant Potency',
  'YS-D03': 'Configuration Integrity',
  'YS-D04': 'Dependency & D9 Support',
  'YS-D05': 'Structural Significance',
  'YS-D06': 'Reinforcement & Qualifiers',
  'YS-D07': 'Residual Condition',
};

const OVERLAP_BADGE_LEGEND: HeatMatrixBadgeLegendItem[] = [
  { code: 'Df', label: 'Defining / Anchor', tone: 'structural' },
  { code: 'En', label: 'Enabling / Kendra', tone: 'support' },
  { code: 'Rf', label: 'Reinforcing', tone: 'neutral' },
  { code: 'Ct', label: 'Constraining', tone: 'constraint' },
];

type QualBucket = 'qualified' | 'conditional' | 'negated';

function classifyQualification(cfg: AnyRec): QualBucket {
  const strict = String(cfg.strictViewQualificationState || '').toLowerCase();
  const base = String(cfg.qualificationState || '').toLowerCase();
  const q = strict || base;
  if (q === 'qualified') return 'qualified';
  if (q === 'not_qualified' || q === 'negated' || base === 'not_qualified' || base === 'negated') {
    return 'negated';
  }
  return 'conditional';
}

function participantEntityRef(p: AnyRec): string {
  if (p.entityId) return normalizeEntityRef(p.entityId);
  if (p.subject) return normalizeEntityRef(p.subject);
  if (p.planet) return normalizeEntityRef(p.planet);
  return 'ascendant:Ascendant';
}

function participantName(p: AnyRec): string {
  return String(
    p.subject || p.label || participantEntityRef(p).replace(/^(planet|house|config):/, '')
  );
}

export const YogaDoshaWorkspace: React.FC<YogaDoshaWorkspaceProps> = ({
  destination,
  viewId,
  data,
  isLabMode,
  onInspectEntity,
  onNavigateView,
}) => {
  const activeDestId = destination?.id || 'qualified-yoga-inventory';
  const categoryId = destination?.categoryId || 'yogas';
  const isDoshaCategory = categoryId === 'doshas';
  const lab = Boolean(isLabMode);
  const { getCachedSlice, loadSlice } = useIntelligence();

  const [qualFilter, setQualFilter] = useState<'all' | 'qualified' | 'conditional' | 'negated'>(
    'all'
  );
  const [selectedConfigId, setSelectedConfigId] = useState<string>('');
  const [expandedUnresolvedId, setExpandedUnresolvedId] = useState<string | null>(null);

  const isModSlice =
    viewId === 'modifications' ||
    activeDestId === 'yoga-modifications' ||
    activeDestId === 'cancellation-mitigation' ||
    activeDestId === 'residual-constraints';
  const isTemporalSlice =
    activeDestId === 'yoga-activation' || activeDestId === 'dosha-activation';

  useEffect(() => {
    if (destination?.sliceKey !== 'yogas_doshas' && !getCachedSlice('yogas_doshas')) {
      void loadSlice('yogas_doshas');
    }
    if (destination?.sliceKey !== 'modifications' && !getCachedSlice('modifications')) {
      void loadSlice('modifications');
    }
    if (!getCachedSlice('planets')) {
      void loadSlice('planets');
    }
    if (!getCachedSlice('conflicts')) {
      void loadSlice('conflicts');
    }
  }, [destination?.sliceKey, getCachedSlice, loadSlice]);

  const ydData =
    destination?.sliceKey === 'yogas_doshas'
      ? data
      : Object.keys(asRec(getCachedSlice('yogas_doshas')?.data)).length > 0
      ? asRec(getCachedSlice('yogas_doshas')?.data)
      : data;

  const modData =
    destination?.sliceKey === 'modifications'
      ? data
      : Object.keys(asRec(getCachedSlice('modifications')?.data)).length > 0
      ? asRec(getCachedSlice('modifications')?.data)
      : data;

  const planetsData = useMemo(
    () => asRec(getCachedSlice('planets')?.data),
    [getCachedSlice]
  );
  const conflictsData = useMemo(
    () => asRec(getCachedSlice('conflicts')?.data),
    [getCachedSlice]
  );

  const yogas = useMemo(() => asArr(ydData.yogas), [ydData.yogas]);
  const doshas = useMemo(() => asArr(ydData.doshas), [ydData.doshas]);
  const overlapExplorer = asRec(ydData.overlapExplorer);
  const clusters = useMemo(
    () =>
      asArr(
        asArr(overlapExplorer.clusters).length > 0 ? overlapExplorer.clusters : ydData.clusters
      ),
    [overlapExplorer.clusters, ydData.clusters]
  );
  const coexistence = useMemo(
    () => asArr(ydData.coexistenceInteractions),
    [ydData.coexistenceInteractions]
  );
  const rejectedComparisons = useMemo(
    () => asArr(overlapExplorer.rejectedComparisons),
    [overlapExplorer.rejectedComparisons]
  );

  // Lookup participant planetary capacity (Shadbala uncapped ratio) & dignity from planets slice
  const planetCapacityMap = useMemo(() => {
    const map = new Map<string, { ratio: number | null; dignity: string; kind: string }>();
    for (const p of asArr(planetsData.classicalPlanets)) {
      const name = String(p.planet || '');
      if (!name) continue;
      const sh = asRec(p.shadbala);
      const pos = asRec(p.positions);
      map.set(name, {
        ratio: asNum(sh.bphsUncappedRatio),
        dignity: String(pos.d1Dignity || ''),
        kind: 'classical',
      });
    }
    for (const n of asArr(planetsData.lunarNodes)) {
      const name = String(n.planet || '');
      if (!name) continue;
      map.set(name, { ratio: null, dignity: 'Shadow Node', kind: 'node' });
    }
    return map;
  }, [planetsData.classicalPlanets, planetsData.lunarNodes]);

  // Lookup shared-mechanism cluster by configurationId
  const clusterByConfigId = useMemo(() => {
    const map = new Map<string, { clusterLabel: string; sharedEntities: string[] }>();
    clusters.forEach((cl, idx) => {
      const lbl = lab
        ? String(cl.sharedMechanismId || cl.clusterId || `CL-${idx + 1}`)
        : `Cluster ${idx + 1}`;
      const shared = asArr<string>(cl.sharedCoreEntities).map((s) =>
        s.replace(/^(planet|house|config):/, '')
      );
      for (const cid of asArr<string>(cl.memberConfigurationIds)) {
        map.set(String(cid), { clusterLabel: lbl, sharedEntities: shared });
      }
    });
    return map;
  }, [clusters, lab]);

  const labCfgRec = isLabMode ? asRec(ydData.labOverlay) : null;
  const configOverlays =
    labCfgRec && labCfgRec.laboratoryActive === true
      ? (asRec(labCfgRec.configs) as Record<string, LabConfigOverlayEntryClient>)
      : null;

  const filteredYogas = useMemo(() => {
    return yogas.filter((y) => {
      if (qualFilter === 'all') return true;
      return classifyQualification(y) === qualFilter;
    });
  }, [qualFilter, yogas]);

  const filteredDoshas = useMemo(() => {
    return doshas.filter((d) => {
      if (qualFilter === 'all') return true;
      return classifyQualification(d) === qualFilter;
    });
  }, [doshas, qualFilter]);

  const quickNav =
    categoryId === 'yogas' ? (
      <CategoryQuickTabs
        items={YOGA_TABS}
        activeViewId={activeDestId}
        onNavigateView={onNavigateView}
      />
    ) : categoryId === 'doshas' ? (
      <CategoryQuickTabs
        items={DOSHA_TABS}
        activeViewId={activeDestId}
        onNavigateView={onNavigateView}
      />
    ) : null;

  const nonSubtractionBanner = (
    <div className="border-t border-b border-[#DED6C8] py-2.5 text-xs text-[#5C5449] flex flex-wrap items-center justify-between gap-x-4 gap-y-1">
      <div className="min-w-0 flex-1 leading-relaxed">
        <strong className="font-semibold text-[#302E29]">
          {lab ? 'Strict Non-Subtraction Rule (I01):' : 'Independent Evaluation Rule:'}
        </strong>{' '}
        Yogas and Doshas are evaluated independently using 3-valued logic without cancelling one against the other.
      </div>
      <span className="whitespace-nowrap shrink-0 font-['Plus_Jakarta_Sans',sans-serif] tabular-nums text-[10.5px] font-semibold text-[#302E29]">
        Independent Axes · Never Subtracted
      </span>
    </div>
  );

  // Map PML modification entries from modData
  const buildPmlEntries = (sourceData: AnyRec): ModificationFlowEntry[] => {
    const pml = asArr(sourceData.pmlEntries);
    return pml.map((entry, idx) => {
      const target = asRec(entry.targetEntity);
      const applied = asRec(entry.appliedModification);
      const residual = asRec(entry.residualState);
      const origState = asRec(entry.originalState);
      const resState = asRec(entry.resultingState);

      const mechRaw = String(entry.mechanism || entry.mechanismType || '').toLowerCase();
      const ruleId = String(entry.ruleId || '');
      const mechType: ModificationFlowEntry['mechanismType'] =
        mechRaw.includes('i06') ||
        mechRaw.includes('independent_compensation') ||
        ruleId.startsWith('I06')
          ? 'I06_independent_compensation'
          : mechRaw.includes('i05') ||
            mechRaw.includes('cancel') ||
            mechRaw.includes('reinforc') ||
            ruleId.startsWith('I05')
          ? 'I05_cancellation'
          : 'attenuation';

      const rawTargetId = String(target.id || entry.targetEntityId || `Entity-${idx + 1}`);
      return {
        id: String(entry.modificationId || `pml-${rawTargetId}-${idx}`),
        entityRef: normalizeEntityRef(rawTargetId),
        entityLabel: rawTargetId.replace(/^(planet|house|config):/, ''),
        mechanismLabel: formatMechanismLabel(
          String(
            entry.mechanism || entry.ruleId || humanize(entry.mechanismType || 'Modification Rule')
          ),
          lab
        ),
        mechanismType: mechType,
        evidenceCount: asArr(entry.evidenceIds).length || undefined,
        onInspectEvidence: () => onInspectEntity(normalizeEntityRef(rawTargetId)),
        originalCondition: {
          statusLabel: origState.status
            ? humanize(origState.status)
            : typeof entry.originalState === 'string'
            ? entry.originalState
            : 'Baseline preserved',
          numericValue: typeof origState.numericValue === 'number' ? origState.numericValue : null,
          summary: humanizeCopyText(String(applied.summary || ''), lab),
        },
        reinforcementOrCancellation: {
          applied: mechType === 'I05_cancellation',
          ruleLabel: formatMechanismLabel(
            String(entry.ruleId || entry.mechanism || (lab ? 'I05 Rule' : 'Qualified Cancellation')),
            lab
          ),
          summary:
            mechType === 'I05_cancellation'
              ? humanizeCopyText(
                  String(
                    applied.summary ||
                      (typeof entry.resultingState === 'string' ? entry.resultingState : '')
                  ),
                  lab
                )
              : undefined,
        },
        independentCompensation: {
          applied: mechType === 'I06_independent_compensation',
          ruleLabel: formatMechanismLabel(
            String(
              entry.ruleId ||
                entry.mechanism ||
                (lab ? 'I06 Compensation' : 'Independent Benefic Support')
            ),
            lab
          ),
          summary:
            mechType === 'I06_independent_compensation'
              ? humanizeCopyText(
                  String(
                    applied.summary ||
                      (typeof entry.resultingState === 'string' ? entry.resultingState : '')
                  ),
                  lab
                )
              : undefined,
        },
        remainingConstraints: {
          summary: residual.residualStatus
            ? `Residual status: ${humanize(residual.residualStatus)}`
            : 'Original condition retained transparently in audit trail',
        },
        residualState: {
          statusLabel: residual.residualStatus
            ? humanize(residual.residualStatus)
            : typeof entry.resultingState === 'string'
            ? humanize(entry.mechanismType || 'modified')
            : 'Categorical',
          numericValue: typeof resState.numericValue === 'number' ? resState.numericValue : null,
          summary:
            typeof entry.resultingState === 'string'
              ? humanizeCopyText(entry.resultingState, lab)
              : `Resulting state: ${humanize(resState.status || residual.residualStatus)}`,
        },
      };
    });
  };

  // Helper to convert canonical Doshas directly into ModificationLedgerView entries
  // Preserving 01 Original Condition -> I05 Cancellation / I06 Independent Support -> 05 Reconciled Residual (#41372E)
  const buildDoshaLedgerEntries = (list: AnyRec[]): ModificationFlowEntry[] => {
    const unresolvedReqs = asArr(modData.unresolvedRequirements);
    const cirRecords = asArr(conflictsData.cirRecords).filter((c) => Boolean(c.unresolved));

    return list.map((d) => {
      const cfgId = String(d.configurationId || '');
      const entityRef = String(d.entityRef || `config:${cfgId}`);
      const vec = asArr(d.vector);
      const dsD02 = vec.find((v) => String(v.dimensionId) === 'DS-D02');
      const dsD07 = vec.find((v) => String(v.dimensionId) === 'DS-D07');
      const origCond = asRec(d.originalCondition);
      const resCond = asRec(d.residualCondition);
      const mitObj = asRec(d.mitigationCancellation);
      const indCompObj = asRec(d.independentCompensation);
      const lims = asArr<string>(d.limitations);
      const parts = asArr(d.participants).map(participantName);

      const hasI05 = Boolean(d.qualifiedCancellationApplied);
      const hasI06 = Boolean(d.hasIndependentCompensation);
      const mechType: ModificationFlowEntry['mechanismType'] = hasI05
        ? 'I05_cancellation'
        : hasI06
        ? 'I06_independent_compensation'
        : 'none';

      const origVal = asNum(dsD02?.scalarValue) ?? asNum(origCond.originalAfflictionPotencyRatio);
      const resVal = asNum(dsD07?.scalarValue) ?? asNum(resCond.residualAfflictionScalar);

      const matchingUnresolved = unresolvedReqs.filter((u) =>
        parts.some((p) => String(u.subjectRef || '').includes(p))
      ).length + cirRecords.filter((c) =>
        parts.some((p) => asArr<string>(c.entitiesInvolved).some((e) => e.includes(p)))
      ).length;

      return {
        id: cfgId,
        entityRef,
        entityLabel: String(d.name || cfgId),
        mechanismLabel: hasI05 && hasI06
          ? lab
            ? 'I05 Cancellation + I06 Independent Support'
            : 'Mitigation + Independent Benefic Buffer'
          : hasI05
          ? lab
            ? 'I05 Qualified Cancellation'
            : 'Qualified Cancellation'
          : hasI06
          ? lab
            ? 'I06 Independent Compensation'
            : 'Independent Benefic Compensation'
          : 'Unmitigated Baseline Preserved',
        mechanismType: mechType,
        residualTone: 'observatory',
        evidenceCount: Math.max(1, parts.length),
        unresolvedCount: lims.length + matchingUnresolved,
        onInspectEvidence: () => onInspectEntity(entityRef),
        onInspectUnresolved: () =>
          setExpandedUnresolvedId((prev) => (prev === cfgId ? null : cfgId)),
        originalCondition: {
          statusLabel: humanize(d.qualificationState),
          numericValue: origVal,
          summary: d.originalConditionSummary
            ? humanizeCopyText(String(d.originalConditionSummary), lab)
            : 'Pre-modification affliction baseline preserved cleanly.',
        },
        reinforcementOrCancellation: {
          applied: hasI05,
          ruleLabel: lab ? 'I05 Cancellation / Attenuation' : 'Classical Mitigation Rule',
          summary: hasI05
            ? humanizeCopyText(
                String(
                  mitObj.summary ||
                    mitObj.rationale ||
                    'Qualified mitigating factor moderates expression without erasing baseline.'
                ),
                lab
              )
            : undefined,
        },
        independentCompensation: {
          applied: hasI06,
          ruleLabel: lab ? 'I06 Independent Benefic Support' : 'Independent Benefic Support',
          summary: hasI06
            ? humanizeCopyText(
                String(
                  indCompObj.summary ||
                    resCond.residualSummary ||
                    'Independent benefic support buffers downstream friction.'
                ),
                lab
              )
            : undefined,
        },
        remainingConstraints: {
          summary:
            lims.length > 0
              ? humanizeCopyText(lims[0], lab)
              : 'Baseline condition remains visible alongside compensation.',
          items: lims.slice(1).map((l) => humanizeCopyText(l, lab)),
        },
        residualState: {
          statusLabel: humanize(d.residualStatus),
          numericValue: resVal,
          summary: resCond.residualSummary
            ? humanizeCopyText(String(resCond.residualSummary), lab)
            : 'Residual standing reconciled without erasing original condition.',
        },
      };
    });
  };

  // Reusable Unresolved Conditions & Evidence Drawer strip for Doshas
  const renderUnresolvedPanel = () => {
    if (!expandedUnresolvedId) return null;
    const targetDosha = doshas.find((d) => String(d.configurationId) === expandedUnresolvedId);
    if (!targetDosha) return null;
    const lims = asArr<string>(targetDosha.limitations);
    const unresolvedReqs = asArr(modData.unresolvedRequirements);
    const unresolvedCirs = asArr(conflictsData.cirRecords).filter((c) => Boolean(c.unresolved));

    return (
      <div className="rounded-2xl border border-[#C47C6E]/60 bg-[#FDFBF7] p-4 sm:p-5 space-y-3 text-xs">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#DED6C8] pb-2.5">
          <div>
            <p className="font-['Plus_Jakarta_Sans',sans-serif] tabular-nums text-[10px] uppercase tracking-wider text-[#A65349]">
              Unresolved Conditions &amp; Epistemic Caveats
            </p>
            <h4 className="ci-display text-[17px] font-semibold text-[#302E29]">
              {String(targetDosha.name)}
            </h4>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => onNavigateView('evidence', 'conflict-reconciliation')}
              className="min-h-[36px] rounded-lg border border-[#DED6C8] bg-[#FAF7F2] px-3 py-1 font-medium text-[#302E29] hover:border-[#B8965A] cursor-pointer"
            >
              Open Conflict Ledger ↗
            </button>
            <button
              type="button"
              onClick={() => setExpandedUnresolvedId(null)}
              className="min-h-[36px] rounded-lg border border-[#DED6C8] px-2.5 py-1 text-[#716B60] hover:text-[#302E29] cursor-pointer"
            >
              Close
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="space-y-1.5">
            <p className="font-semibold text-[#A65349]">Condition Limitations ({lims.length})</p>
            {lims.length === 0 ? (
              <p className="text-[#716B60]">No configuration-specific limitations recorded.</p>
            ) : (
              <ul className="space-y-1 text-[#5C5449]">
                {lims.map((l, idx) => (
                  <li key={idx}>• {humanizeCopyText(l, lab)}</li>
                ))}
              </ul>
            )}
          </div>
          <div className="space-y-1.5">
            <p className="font-semibold text-[#302E29]">
              Unresolved Chart Requirements &amp; CIRs ({unresolvedReqs.length + unresolvedCirs.length})
            </p>
            {unresolvedReqs.length === 0 && unresolvedCirs.length === 0 ? (
              <p className="text-[#716B60]">No pending birth-boundary or frame conflicts.</p>
            ) : (
              <ul className="space-y-1 text-[#5C5449]">
                {unresolvedReqs.map((u, idx) => (
                  <li key={`ur-${idx}`}>
                    • {humanizeCopyText(String(u.note || u.requirementId), lab)}
                  </li>
                ))}
                {unresolvedCirs.map((c, idx) => (
                  <li key={`cir-${idx}`}>• {String(c.proposition)}</li>
                ))}
              </ul>
            )}
          </div>
        </div>
      </div>
    );
  };

  // ── A. MODIFICATIONS / CANCELLATION, MITIGATION & RESIDUAL LEDGER ────────────
  if (isModSlice) {
    const pmlEntries = buildPmlEntries(modData);
    const doshaEntries = buildDoshaLedgerEntries(doshas);

    return (
      <div className="space-y-5">
        {quickNav}

        {/* Level-1 Observatory Header */}
        <section className="rounded-2xl bg-gradient-to-br from-[#41372E] to-[#4E4237] text-[#F4EFE6] p-5 flex flex-wrap items-center justify-between gap-4">
          <div className="space-y-1 max-w-2xl">
            <p className="font-['Plus_Jakarta_Sans',sans-serif] tabular-nums text-[10.5px] uppercase tracking-[0.14em] text-[#B8965A]">
              {lab ? 'Neecha Bhanga & I05 / I06 Audit' : 'Mitigation & Residual Condition Audit'}
            </p>
            <h2 className="ci-display text-[21px] font-semibold text-[#F4EFE6]">
              01 Original Condition → I05 / I06 Support → Reconciled Residual
            </h2>
            <p className="text-xs text-[#F4EFE6]/75">
              Mitigation never erases baseline affliction; pre-modification severity remains visible beside independent benefic buffers.
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => onNavigateView('evidence', 'conflict-reconciliation')}
              className="min-h-[40px] rounded-xl border border-[#F4EFE6]/25 px-3.5 py-1.5 text-xs font-medium text-[#F4EFE6] hover:border-[#B8965A] cursor-pointer"
            >
              Unresolved Conditions ({asArr(modData.unresolvedRequirements).length}) ↗
            </button>
            <button
              type="button"
              onClick={() => onNavigateView('timing', 'period-lord-deliverability')}
              className="min-h-[40px] rounded-xl bg-[#B8965A] px-3.5 py-1.5 text-xs font-semibold text-[#41372E] hover:bg-[#C9A86B] cursor-pointer"
            >
              Period-Lord Activation →
            </button>
          </div>
        </section>

        {isDoshaCategory && doshaEntries.length > 0 && (
          <div className="space-y-3">
            <h3 className="ci-display text-[18px] font-semibold text-[#302E29]">
              Dosha Cancellation, Compensation &amp; Reconciled Residuals ({doshaEntries.length})
            </h3>
            {renderUnresolvedPanel()}
            <ModificationLedgerView
              entries={doshaEntries}
              isLabMode={lab}
              onInspectEntity={onInspectEntity}
            />
          </div>
        )}

        <div className="space-y-3">
          <h3 className="ci-display text-[18px] font-semibold text-[#302E29]">
            Planetary &amp; Rule-Level Modification Trail ({pmlEntries.length})
          </h3>
          <ModificationLedgerView
            entries={pmlEntries}
            isLabMode={lab}
            onInspectEntity={onInspectEntity}
            emptyMessage="No active debilitation cancellation, Yoga qualifier, or Dosha mitigation rules triggered on this chart."
          />
        </div>
      </div>
    );
  }

  // ── B. YOGA / DOSHA ACTIVATION TIMING ────────────────────────────────────────
  if (isTemporalSlice) {
    const intervals = asArr(data.activeIntervals);
    const windows = asArr(data.analyticalTemporalWindows);
    const configActs = asArr(data.configurationActivations);
    const targetKind = isDoshaCategory ? 'dosha' : 'yoga';

    const matchedActs = configActs.filter((ca) => {
      const k = String(ca.configurationKind || '').toLowerCase();
      return isDoshaCategory ? k.includes('dosha') : !k.includes('dosha');
    });
    const listToShow = matchedActs.length > 0 ? matchedActs : configActs;
    const targetConfigs = isDoshaCategory ? doshas : yogas;

    const tracks: ClockLaneTrack[] = intervals.map((iv, idx) => {
      const rawProgress = iv.progressFractionAtTarget ?? iv.progressFraction;
      return {
        clockId: `vim-${idx}`,
        clockName: `Vimshottari ${String(iv.hierarchyLevel || iv.level || '')}`,
        activeLabel: String(iv.lord || '—'),
        startIso: String(iv.startUtc || ''),
        endIso: String(iv.endUtcExclusive || ''),
        progressFraction:
          typeof rawProgress === 'number' && Number.isFinite(rawProgress) ? rawProgress : null,
        supportTone: isDoshaCategory ? 'neutral' : 'support',
        entityRef: iv.lord ? `planet:${String(iv.lord)}` : undefined,
      };
    });

    const markers: TemporalWindowMarker[] = windows.slice(0, 6).map((w, idx) => ({
      id: String(w.windowId || `w-${idx}`),
      label: String(w.windowLabel || w.targetRef || `Window ${idx + 1}`),
      kind: 'W_core',
      supportScore: asNum(w.supportStrength),
      constraintScore: asNum(w.constraintStrength),
      supportCount: asArr(asRec(w.dualChannelsT).supportingChannelTS).length,
      constraintCount: asArr(asRec(w.dualChannelsT).constrainingChannelTC).length,
      rangeLabel: `${String(w.startUtc || '').slice(0, 10)} → ${String(
        w.endUtc || w.endUtcExclusive || ''
      ).slice(0, 10)}`,
      summary: humanizeCopyText(String(w.qualificationSummary || w.summary || ''), lab),
    }));

    return (
      <div className="space-y-5">
        {quickNav}

        <MultiClockSwimlane
          referenceDateIso={String(data.referenceDateIso || '')}
          tracks={tracks}
          windows={markers}
          isLabMode={lab}
          onSelectTrack={(tr) => tr.entityRef && onInspectEntity(tr.entityRef)}
        />

        <div className="rounded-2xl border border-[#DED6C8] bg-[#FDFBF7] p-5 space-y-3 text-xs">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#DED6C8] pb-2.5">
            <div className="flex items-center gap-2">
              <CalendarClock className="h-4 w-4 text-[#B8965A]" />
              <h3 className="ci-display text-[18px] font-semibold text-[#302E29]">
                Active {isDoshaCategory ? 'Dosha' : 'Yoga'} Activation Windows ({listToShow.length})
              </h3>
            </div>
            <span className="font-['Plus_Jakarta_Sans',sans-serif] tabular-nums text-[11px] text-[#716B60]">
              Ref date: {String(data.referenceDateIso || 'Today')} · {targetKind} engagement
            </span>
          </div>

          {listToShow.length === 0 ? (
            <div className="space-y-3">
              <p className="text-[#716B60]">
                No direct Dasha-lord engagement matches triggered for {targetKind}s on{' '}
                <span className="font-['Plus_Jakarta_Sans',sans-serif] tabular-nums">
                  {String(data.referenceDateIso || 'today')}
                </span>
                . Active {targetKind}s below remain natally dormant until engaged by upcoming Antardasha shifts:
              </p>
              <div className="divide-y divide-[#DED6C8] border-t border-b border-[#DED6C8]">
                {targetConfigs.map((cfg) => (
                  <button
                    key={String(cfg.configurationId)}
                    type="button"
                    onClick={() => onInspectEntity(String(cfg.entityRef))}
                    className="w-full min-h-[44px] px-2 py-2.5 text-left hover:bg-[#FAF7F2] cursor-pointer flex items-center justify-between"
                  >
                    <span className="font-medium text-[#302E29]">{String(cfg.name)}</span>
                    <span className="font-['Plus_Jakarta_Sans',sans-serif] tabular-nums text-[11px] text-[#716B60]">
                      Dormant baseline ↗
                    </span>
                  </button>
                ))}
              </div>
            </div>
          ) : (
            <div className="divide-y divide-[#DED6C8]">
              {listToShow.map((act, idx) => {
                const state = String(act.activationState || 'active');
                const lords = asArr<string>(act.activatingPeriodLords);
                const transits = asArr<string>(act.activatingTransitPlanets);
                const ref = act.configurationEntityId
                  ? normalizeEntityRef(act.configurationEntityId)
                  : undefined;
                return (
                  <div
                    key={String(act.carId || idx)}
                    onClick={() => ref && onInspectEntity(ref)}
                    className="py-3 first:pt-1 hover:bg-[#FAF7F2] cursor-pointer space-y-1.5"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <p className="ci-display text-[16px] font-semibold text-[#302E29]">
                        {String(act.name || act.configurationEntityId)}
                      </p>
                      <span
                        className={`font-['Plus_Jakarta_Sans',sans-serif] tabular-nums text-[10.5px] font-semibold capitalize ${
                          isDoshaCategory ? 'text-[#A65349]' : 'text-[#477D64]'
                        }`}
                      >
                        {humanize(state)}
                      </span>
                    </div>
                    <p className="text-[#5C5449] leading-snug">
                      {humanizeCopyText(String(act.rationale || ''), lab)}
                    </p>
                    <div className="flex flex-wrap gap-2 font-['Plus_Jakarta_Sans',sans-serif] tabular-nums text-[11px] text-[#716B60]">
                      {lords.length > 0 && <span>Dasha Lords: {lords.join(', ')}</span>}
                      {transits.length > 0 && <span>· Gochar: {transits.join(', ')}</span>}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    );
  }

  // Shared Planet-Participation Overlap Matrix builder (used in both Yogas views)
  const buildOverlapMatrix = () => {
    if (yogas.length === 0) return null;
    const cells: HeatMatrixCell[] = [];

    for (const y of yogas) {
      const cfgId = String(y.configurationId);
      const yName = String(y.name);
      const parts = asArr(y.participants);
      const clusterInfo = clusterByConfigId.get(cfgId);

      for (const graha of ALL_NINE_GRAHAS) {
        const match = parts.find((p) => participantName(p) === graha);
        if (!match) {
          cells.push({
            rowKey: cfgId,
            colKey: graha,
            value: 0,
            displayValue: '·',
            polarity: 'neutral',
            tooltip: `${yName} × ${graha}: Not a participant`,
            entityRef: String(y.entityRef),
          });
          continue;
        }

        const role = String(match.role || match.participantRole || 'defining').toLowerCase();
        const cap = planetCapacityMap.get(graha);
        const capStr =
          cap && cap.ratio !== null ? ` (${cap.ratio.toFixed(2)}× BPHS)` : '';
        const clusterStr = clusterInfo ? ` · ${clusterInfo.clusterLabel}` : '';

        const badges: HeatMatrixBadge[] = [
          role.includes('reinforc')
            ? { code: 'Rf', layer: 'reinforcing', label: 'Reinforcing', tone: 'neutral' }
            : role.includes('constrain')
            ? { code: 'Ct', layer: 'constraining', label: 'Constraining', tone: 'constraint' }
            : role.includes('enab') || role.includes('kendra')
            ? { code: 'En', layer: 'enabling', label: 'Enabling', tone: 'support' }
            : { code: 'Df', layer: 'defining', label: 'Defining', tone: 'structural' },
        ];

        cells.push({
          rowKey: cfgId,
          colKey: graha,
          value: 1,
          badges,
          polarity: role.includes('constrain') ? 'constraint' : 'support',
          tooltip: `${yName} × ${graha}: ${humanize(role)}${capStr}${clusterStr}`,
          entityRef: `planet:${graha}`,
        });
      }
    }

    return (
      <DiscreteHeatMatrix
        title="Planet-Participation Overlap Matrix (Yogas × 9 Grahas)"
        subtitle="Exposes shared planetary drivers across evaluated Yogas so overlapping combinations never double-count strength."
        cornerLabel="Yoga ↓ / Graha →"
        rowHeaders={yogas.map((y) => ({
          key: String(y.configurationId),
          label: String(y.name),
        }))}
        colHeaders={ALL_NINE_GRAHAS.map((g) => ({ key: g, label: g.slice(0, 3) }))}
        cells={cells}
        maxValue={1}
        badgeLegend={OVERLAP_BADGE_LEGEND}
        enableLayerFilter={false}
        onCellClick={(cell) => {
          if (cell.value && cell.value > 0) {
            onInspectEntity(cell.entityRef || `planet:${cell.colKey}`);
          } else {
            const yogaObj = yogas.find((y) => String(y.configurationId) === cell.rowKey);
            if (yogaObj) {
              setSelectedConfigId(String(yogaObj.configurationId));
              onInspectEntity(String(yogaObj.entityRef));
            }
          }
        }}
      />
    );
  };

  // ── C. SHARED YOGA MECHANISMS (Overlap Matrix + Clusters + Modifications) ────
  if (activeDestId === 'shared-yoga-mechanisms') {
    const modEntries = buildPmlEntries(modData);
    return (
      <div className="space-y-5">
        {quickNav}
        {nonSubtractionBanner}

        {buildOverlapMatrix()}

        <div className="rounded-2xl border border-[#DED6C8] bg-[#FDFBF7] p-5 space-y-3 text-xs">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#DED6C8] pb-2.5">
            <div className="flex items-center gap-2">
              <Layers className="h-4 w-4 text-[#B8965A]" />
              <h3 className="ci-display text-[18px] font-semibold text-[#302E29]">
                Shared Mechanism &amp; Deduplicated Clusters ({clusters.length})
              </h3>
            </div>
            <button
              type="button"
              onClick={() => onNavigateView('timing', 'period-lord-deliverability')}
              className="text-xs font-medium text-[#B8965A] hover:text-[#302E29] cursor-pointer whitespace-nowrap shrink-0"
            >
              Period-Lord Activation →
            </button>
          </div>

          {clusters.length === 0 ? (
            <p className="text-[#716B60]">
              Qualified configurations operate through distinct planetary groups without overlapping duplicate clusters.
            </p>
          ) : (
            <div className="divide-y divide-[#DED6C8]">
              {clusters.map((cl, idx) => {
                const memberNames = asArr<string>(cl.memberNames);
                const memberIds = asArr<string>(cl.memberConfigurationIds);
                const shared = asArr<string>(cl.sharedCoreEntities);
                const primaryId = cl.primaryRepresentativeId
                  ? String(cl.primaryRepresentativeId)
                  : memberIds[0]
                  ? String(memberIds[0])
                  : null;
                return (
                  <div
                    key={String(cl.clusterId || idx)}
                    className="py-3.5 first:pt-1 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                  >
                    <div className="space-y-1 min-w-0 flex-1">
                      <span className="font-['Plus_Jakarta_Sans',sans-serif] tabular-nums text-[10.5px] uppercase text-[#B8965A]">
                        {lab
                          ? `${String(cl.polarClass || 'yoga')} · ${String(
                              cl.sharedMechanismId || cl.clusterId
                            )}`
                          : `${humanize(cl.polarClass || 'yoga')} · Cluster ${idx + 1}`}
                      </span>
                      <p className="ci-display text-[16px] font-semibold text-[#302E29]">
                        {memberNames.length > 0 ? memberNames.join(' · ') : memberIds.join(' · ')}
                      </p>
                      {shared.length > 0 && (
                        <div className="flex flex-wrap items-center gap-1.5 pt-0.5 text-[11px] text-[#716B60]">
                          <span>Shared hubs:</span>
                          {shared.map((ent) => (
                            <button
                              key={ent}
                              type="button"
                              onClick={() => onInspectEntity(normalizeEntityRef(ent))}
                              className="rounded border border-[#DED6C8] bg-[#FAF7F2] px-2 py-0.5 font-medium text-[#302E29] hover:border-[#B8965A] cursor-pointer"
                            >
                              {ent.replace(/^(planet|house|config):/, '')} ↗
                            </button>
                          ))}
                        </div>
                      )}
                    </div>
                    {primaryId && (
                      <button
                        type="button"
                        onClick={() => onInspectEntity(`config:${primaryId}`)}
                        className="min-h-[38px] shrink-0 inline-flex items-center gap-1 rounded-lg border border-[#DED6C8] bg-[#FAF7F2] px-3 py-1 font-medium text-[#302E29] hover:border-[#B8965A] cursor-pointer"
                      >
                        <span>Inspect Primary</span>
                        <ArrowUpRight className="h-3.5 w-3.5 text-[#B8965A]" />
                      </button>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {coexistence.length > 0 && (
          <div className="rounded-2xl border border-[#DED6C8] bg-[#FDFBF7] p-5 space-y-3 text-xs">
            <h3 className="ci-display text-[18px] font-semibold text-[#302E29]">
              Yoga–Dosha Coexistence Interactions ({coexistence.length})
            </h3>
            <div className="divide-y divide-[#DED6C8]">
              {coexistence.map((inter, idx) => (
                <div key={String(inter.interactionId || idx)} className="py-3 first:pt-1 space-y-1">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <p className="font-semibold text-[#302E29]">
                      {String(inter.yogaName || 'Yoga')} ↔ {String(inter.doshaName || 'Dosha')}
                    </p>
                    <span className="font-['Plus_Jakarta_Sans',sans-serif] tabular-nums text-[10.5px] text-[#716B60] capitalize">
                      {asArr<string>(inter.mechanisms).map(humanize).join(' · ') ||
                        humanize(inter.channelBalanceStatus)}
                    </span>
                  </div>
                  {inter.summary && (
                    <p className="text-[#5C5449]">{humanizeCopyText(String(inter.summary), lab)}</p>
                  )}
                </div>
              ))}
            </div>
          </div>
        )}

        <ModificationLedgerView
          entries={modEntries}
          isLabMode={lab}
          onInspectEntity={onInspectEntity}
          emptyMessage="No active debilitation cancellation or Yoga qualifier modifications triggered on this chart."
        />
      </div>
    );
  }

  // ── D. DOSHA INVENTORY, CANCELLATION & RESIDUAL LEDGER ────────────────────────
  if (isDoshaCategory) {
    const doshaEntries = buildDoshaLedgerEntries(filteredDoshas);
    const qualifiedDoshaCount = doshas.filter(
      (d) => classifyQualification(d) === 'qualified'
    ).length;
    const mitigatedCount = doshas.filter(
      (d) => d.qualifiedCancellationApplied || d.hasIndependentCompensation
    ).length;
    const totalUnresolvedCount = doshas.reduce(
      (sum, d) => sum + asArr<string>(d.limitations).length,
      0
    );
    const primaryDosha = filteredDoshas[0] || doshas[0] || null;

    return (
      <div className="space-y-5">
        {quickNav}

        {/* Level-1 Charcoal Observatory Dosha Residual Summary Band */}
        <section className="rounded-2xl bg-gradient-to-br from-[#41372E] to-[#4E4237] text-[#F4EFE6] p-5 sm:p-6 space-y-4">
          <div className="flex flex-wrap items-start justify-between gap-3 border-b border-[#F4EFE6]/12 pb-4">
            <div className="space-y-1">
              <p className="font-['Plus_Jakarta_Sans',sans-serif] tabular-nums text-[10.5px] uppercase tracking-[0.14em] text-[#B8965A]">
                {lab
                  ? 'Three-Valued Dosha Ledger · Pre-Modification Baseline Preserved'
                  : 'Dosha Severity, Mitigation & Reconciled Residuals'}
              </p>
              <h2 className="ci-display text-[22px] sm:text-[25px] font-semibold text-[#F4EFE6]">
                01 Original Condition → I05 / I06 Mitigation → 02 Reconciled Residual
              </h2>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {primaryDosha && (
                <button
                  type="button"
                  onClick={() => onInspectEntity(String(primaryDosha.entityRef))}
                  className="min-h-[40px] inline-flex items-center gap-1.5 rounded-xl border border-[#F4EFE6]/25 px-3.5 py-1.5 text-xs font-medium text-[#F4EFE6] hover:border-[#B8965A] cursor-pointer"
                >
                  <span>Evidence Lineage</span>
                  <ArrowUpRight className="h-3.5 w-3.5 text-[#B8965A]" />
                </button>
              )}
              <button
                type="button"
                onClick={() => onNavigateView('evidence', 'conflict-reconciliation')}
                className="min-h-[40px] inline-flex items-center gap-1.5 rounded-xl bg-[#B8965A] px-3.5 py-1.5 text-xs font-semibold text-[#41372E] hover:bg-[#C9A86B] cursor-pointer"
              >
                <span>Unresolved Conditions ({totalUnresolvedCount})</span>
                <ArrowUpRight className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
            <div className="space-y-1">
              <p className="font-['Plus_Jakarta_Sans',sans-serif] tabular-nums text-[10px] uppercase tracking-wider text-[#F4EFE6]/65">
                Doshas Evaluated
              </p>
              <p className="font-['Plus_Jakarta_Sans',sans-serif] tabular-nums tabular-nums text-[22px] font-semibold text-[#F4EFE6]">
                {doshas.length}
              </p>
            </div>
            <div className="space-y-1">
              <p className="font-['Plus_Jakarta_Sans',sans-serif] tabular-nums text-[10px] uppercase tracking-wider text-[#F4EFE6]/65">
                Baseline Qualified
              </p>
              <p className="font-['Plus_Jakarta_Sans',sans-serif] tabular-nums tabular-nums text-[22px] font-semibold text-[#E28A7E]">
                {qualifiedDoshaCount}
              </p>
            </div>
            <div className="space-y-1">
              <p className="font-['Plus_Jakarta_Sans',sans-serif] tabular-nums text-[10px] uppercase tracking-wider text-[#F4EFE6]/65">
                {lab ? 'I05 / I06 Mitigated' : 'Mitigated'}
              </p>
              <p className="font-['Plus_Jakarta_Sans',sans-serif] tabular-nums tabular-nums text-[22px] font-semibold text-[#B8965A]">
                {mitigatedCount}
              </p>
            </div>
            <div className="space-y-1">
              <p className="font-['Plus_Jakarta_Sans',sans-serif] tabular-nums text-[10px] uppercase tracking-wider text-[#F4EFE6]/65">
                Non-Subtraction Rule
              </p>
              <p className="text-xs font-medium text-[#F4EFE6]/85 pt-1">
                Yogas never erase Dosha baselines
              </p>
            </div>
          </div>
        </section>

        {/* Qualification Filter */}
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="inline-flex flex-wrap items-center gap-1 rounded-xl border border-[#DED6C8] bg-[#EBE5DA] p-1">
            {(
              [
                { id: 'all', label: `All (${doshas.length})` },
                {
                  id: 'qualified',
                  label: `Fully Qualified (${
                    doshas.filter((d) => classifyQualification(d) === 'qualified').length
                  })`,
                },
                {
                  id: 'conditional',
                  label: `Conditional (${
                    doshas.filter((d) => classifyQualification(d) === 'conditional').length
                  })`,
                },
                {
                  id: 'negated',
                  label: `Negated (${
                    doshas.filter((d) => classifyQualification(d) === 'negated').length
                  })`,
                },
              ] as const
            ).map((f) => (
              <button
                key={f.id}
                type="button"
                onClick={() => setQualFilter(f.id)}
                className={`min-h-[38px] rounded-lg px-3 py-1 text-xs font-medium cursor-pointer transition-colors ${
                  qualFilter === f.id
                    ? 'bg-[#41372E] text-[#F4EFE6]'
                    : 'text-[#5C5449] hover:text-[#302E29]'
                }`}
              >
                {f.label}
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={() => onNavigateView('yogas', 'qualified-yoga-inventory')}
            className="text-xs font-medium text-[#477D64] hover:text-[#302E29] cursor-pointer"
          >
            Inspect Independent Yogas ({yogas.length}) →
          </button>
        </div>

        {nonSubtractionBanner}
        {renderUnresolvedPanel()}

        {doshaEntries.length === 0 ? (
          <div className="rounded-2xl border border-[#DED6C8] bg-[#FDFBF7] p-8 text-center space-y-2 text-xs">
            <AvailabilityStateBadge state="evaluated_absent" label="No Matching Dosha Conditions" />
            <p className="text-[#716B60]">
              No Dosha conditions match the active filter on this chart.
            </p>
          </div>
        ) : (
          <div className="space-y-4">
            <ModificationLedgerView
              entries={doshaEntries}
              isLabMode={lab}
              onInspectEntity={onInspectEntity}
            />

            {configOverlays && (
              <div className="space-y-2">
                {filteredDoshas.map((d) => (
                  <LabConfigOverlayBadge
                    key={String(d.configurationId)}
                    entry={configOverlays[String(d.entityRef)]}
                    onInspectOar={onInspectEntity}
                  />
                ))}
              </div>
            )}
          </div>
        )}
      </div>
    );
  }

  // ── E. DEFAULT: YOGA QUALIFICATION TABLE + PLANET OVERLAP MATRIX + 7D TEARSHEET ─
  const qualifiedCount = yogas.filter((y) => classifyQualification(y) === 'qualified').length;
  const conditionalCount = yogas.filter((y) => classifyQualification(y) === 'conditional').length;
  const negatedCount = yogas.filter((y) => classifyQualification(y) === 'negated').length;

  const selectedYoga =
    filteredYogas.find((y) => String(y.configurationId) === selectedConfigId) ||
    filteredYogas[0] ||
    yogas[0] ||
    null;

  const yogaAxes: VectorAxisItem[] = asArr(selectedYoga?.vector).map((slot) => ({
    id: String(slot.dimensionId),
    label: YS_DIM_LABELS[String(slot.dimensionId)] || String(slot.dimensionId),
    value: asNum(slot.scalarValue),
    state: (slot.measurementState as VectorAxisItem['state']) || 'measured',
    trustCeiling: String(slot.trustCeiling || 'usable'),
    polarity: String(slot.dimensionId) === 'YS-D07' ? 'neutral' : 'support',
    entityRef: selectedYoga ? String(selectedYoga.entityRef) : undefined,
  }));

  const yogaTableColumns: AnalyticalGridColumn<AnyRec>[] = [
    {
      key: 'name',
      label: 'Yoga Combination',
      sticky: true,
      sortValue: (r) => String(r.name),
      render: (r) => (
        <div className="min-w-[165px]">
          <p className="font-semibold text-[#302E29] leading-snug">{String(r.name)}</p>
          <p className="text-[10.5px] text-[#716B60] capitalize">
            {humanize(r.category)} · {humanize(r.purityClass)}
          </p>
        </div>
      ),
    },
    {
      key: 'qual',
      label: 'Qualification',
      sortValue: (r) => classifyQualification(r),
      render: (r) => {
        const b = classifyQualification(r);
        return (
          <span
            className={`font-['Plus_Jakarta_Sans',sans-serif] tabular-nums text-[11px] font-semibold ${
              b === 'qualified'
                ? 'text-[#477D64]'
                : b === 'negated'
                ? 'text-[#A65349]'
                : 'text-[#B8965A]'
            }`}
          >
            {b === 'qualified'
              ? '✓ Fully Qualified'
              : b === 'negated'
              ? '✕ Negated'
              : '◐ Conditional'}
          </span>
        );
      },
    },
    {
      key: 'coverage',
      label: 'Coverage',
      align: 'right',
      numeric: true,
      sortValue: (r) => Number(r.conditionCoverageRatio ?? 0),
      render: (r) => (
        <span className="font-['Plus_Jakarta_Sans',sans-serif] tabular-nums tabular-nums text-[#302E29]">
          {r.conditionCoverageRatio != null
            ? `${Math.round(Number(r.conditionCoverageRatio) * 100)}%`
            : '—'}
        </span>
      ),
    },
    {
      key: 'potency',
      label: 'Potency',
      align: 'right',
      numeric: true,
      sortValue: (r) => {
        const v = asArr(r.vector).find((slot) => String(slot.dimensionId) === 'YS-D02');
        return asNum(v?.scalarValue) ?? -1;
      },
      render: (r) => {
        const v = asArr(r.vector).find((slot) => String(slot.dimensionId) === 'YS-D02');
        const n = asNum(v?.scalarValue);
        return (
          <span className="font-['Plus_Jakarta_Sans',sans-serif] tabular-nums tabular-nums text-[#302E29]">
            {n != null ? `${Math.round(n * 100)}%` : '—'}
          </span>
        );
      },
    },
    {
      key: 'participants',
      label: 'Participants & Capacity',
      render: (r) => {
        const parts = asArr(r.participants);
        return (
          <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[11px]">
            {parts.map((p, idx) => {
              const name = participantName(p);
              const cap = planetCapacityMap.get(name);
              return (
                <button
                  key={`${name}-${idx}`}
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    onInspectEntity(participantEntityRef(p));
                  }}
                  className="hover:text-[#B8965A] text-[#302E29] cursor-pointer"
                >
                  <span className="font-medium">{name}</span>
                  {cap && cap.ratio !== null && (
                    <span className="ml-0.5 font-['Plus_Jakarta_Sans',sans-serif] tabular-nums text-[10px] text-[#716B60] tabular-nums">
                      ({cap.ratio.toFixed(2)}×)
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        );
      },
    },
    {
      key: 'cluster',
      label: 'Shared Cluster',
      render: (r) => {
        const cl = clusterByConfigId.get(String(r.configurationId));
        return cl ? (
          <span className="font-['Plus_Jakarta_Sans',sans-serif] tabular-nums text-[11px] text-[#B8965A]">
            {cl.clusterLabel}
          </span>
        ) : (
          <span className="text-[11px] text-[#716B60]">Independent</span>
        );
      },
    },
  ];

  return (
    <div className="space-y-5">
      {quickNav}

      {/* Level-1 Charcoal Observatory Yoga Summary Header */}
      <section className="rounded-2xl bg-gradient-to-br from-[#41372E] to-[#4E4237] text-[#F4EFE6] p-5 sm:p-6 space-y-4">
        <div className="flex flex-wrap items-start justify-between gap-3 border-b border-[#F4EFE6]/12 pb-4">
          <div className="space-y-1">
            <p className="font-['Plus_Jakarta_Sans',sans-serif] tabular-nums text-[10.5px] uppercase tracking-[0.14em] text-[#B8965A]">
              {lab
                ? 'Three-Valued Yoga Qualification · Shared Cluster Audit'
                : 'Yoga Qualification, Potency & Shared Participants'}
            </p>
            <h2 className="ci-display text-[22px] sm:text-[25px] font-semibold text-[#F4EFE6]">
              Qualification Table &amp; Planet-Participation Overlap Map
            </h2>
          </div>

          <button
            type="button"
            onClick={() => onNavigateView('doshas', 'dosha-inventory')}
            className="min-h-[40px] inline-flex items-center gap-1.5 rounded-xl border border-[#F4EFE6]/25 px-3.5 py-1.5 text-xs font-medium text-[#F4EFE6] hover:border-[#B8965A] cursor-pointer"
          >
            <span>Independent Dosha Trace ({doshas.length})</span>
            <ArrowUpRight className="h-3.5 w-3.5 text-[#E28A7E]" />
          </button>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-5 gap-4">
          <div className="space-y-1">
            <p className="font-['Plus_Jakarta_Sans',sans-serif] tabular-nums text-[10px] uppercase tracking-wider text-[#F4EFE6]/65">
              Evaluated
            </p>
            <p className="font-['Plus_Jakarta_Sans',sans-serif] tabular-nums tabular-nums text-[22px] font-semibold text-[#F4EFE6]">
              {yogas.length}
            </p>
          </div>
          <div className="space-y-1">
            <p className="font-['Plus_Jakarta_Sans',sans-serif] tabular-nums text-[10px] uppercase tracking-wider text-[#F4EFE6]/65">
              Fully Qualified
            </p>
            <p className="font-['Plus_Jakarta_Sans',sans-serif] tabular-nums tabular-nums text-[22px] font-semibold text-[#82A58A]">
              {qualifiedCount}
            </p>
          </div>
          <div className="space-y-1">
            <p className="font-['Plus_Jakarta_Sans',sans-serif] tabular-nums text-[10px] uppercase tracking-wider text-[#F4EFE6]/65">
              Conditional
            </p>
            <p className="font-['Plus_Jakarta_Sans',sans-serif] tabular-nums tabular-nums text-[22px] font-semibold text-[#B8965A]">
              {conditionalCount}
            </p>
          </div>
          <div className="space-y-1">
            <p className="font-['Plus_Jakarta_Sans',sans-serif] tabular-nums text-[10px] uppercase tracking-wider text-[#F4EFE6]/65">
              Negated
            </p>
            <p className="font-['Plus_Jakarta_Sans',sans-serif] tabular-nums tabular-nums text-[22px] font-semibold text-[#E28A7E]">
              {negatedCount}
            </p>
          </div>
          <div className="space-y-1 col-span-2 sm:col-span-1">
            <p className="font-['Plus_Jakarta_Sans',sans-serif] tabular-nums text-[10px] uppercase tracking-wider text-[#F4EFE6]/65">
              Overlap Clusters
            </p>
            <p className="font-['Plus_Jakarta_Sans',sans-serif] tabular-nums tabular-nums text-[22px] font-semibold text-[#F4EFE6]">
              {clusters.length}
            </p>
          </div>
        </div>
      </section>

      {/* Qualification Filter Bar */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div
          role="tablist"
          aria-label="Yoga qualification filter"
          className="inline-flex flex-wrap items-center gap-1 rounded-xl border border-[#DED6C8] bg-[#EBE5DA] p-1"
        >
          {(
            [
              { id: 'all', label: `All (${yogas.length})` },
              { id: 'qualified', label: `Fully Qualified (${qualifiedCount})` },
              { id: 'conditional', label: `Conditional (${conditionalCount})` },
              { id: 'negated', label: `Negated (${negatedCount})` },
            ] as const
          ).map((f) => (
            <button
              key={f.id}
              type="button"
              role="tab"
              aria-selected={qualFilter === f.id}
              onClick={() => setQualFilter(f.id)}
              className={`min-h-[38px] rounded-lg px-3 py-1 text-xs font-medium cursor-pointer transition-colors ${
                qualFilter === f.id
                  ? 'bg-[#41372E] text-[#F4EFE6]'
                  : 'text-[#5C5449] hover:text-[#302E29]'
              }`}
            >
              {f.label}
            </button>
          ))}
        </div>

        <span className="font-['Plus_Jakarta_Sans',sans-serif] tabular-nums text-[10.5px] text-[#716B60]">
          Click any row to inspect 7D vector &amp; lineage proof
        </span>
      </div>

      {nonSubtractionBanner}

      {/* Sortable Yoga Qualification Table */}
      <AnalyticalDataGrid
        rows={filteredYogas}
        columns={yogaTableColumns}
        getRowKey={(r, i) => String(r.configurationId || i)}
        onRowClick={(r) => {
          setSelectedConfigId(String(r.configurationId));
          onInspectEntity(String(r.entityRef));
        }}
        emptyTitle="No Matching Yogas"
        emptyMessage="No Yoga combinations match the active qualification state filter."
        caption="Yoga Qualification & Participant Capacity Ledger — click any row to inspect proof."
      />

      {/* Planet-Participation Overlap Matrix */}
      {buildOverlapMatrix()}

      {/* Selected Yoga 7D Structural Vector Tearsheet */}
      {yogas.length > 0 && selectedYoga && (
        <div className="rounded-2xl border border-[#DED6C8] bg-[#FDFBF7] p-5 space-y-4 text-xs">
          <div className="flex flex-wrap items-start justify-between gap-3 border-b border-[#DED6C8] pb-3.5">
            <div>
              <p
                className={`font-['Plus_Jakarta_Sans',sans-serif] tabular-nums text-[11px] uppercase tracking-wider font-semibold ${
                  classifyQualification(selectedYoga) === 'negated'
                    ? 'text-[#A65349]'
                    : classifyQualification(selectedYoga) === 'conditional'
                    ? 'text-[#B8965A]'
                    : 'text-[#477D64]'
                }`}
              >
                {classifyQualification(selectedYoga) === 'negated' ? '✕' : '✓'}{' '}
                {humanize(selectedYoga.category)} · {humanize(selectedYoga.qualificationState)} ·{' '}
                {humanize(selectedYoga.purityClass)}
              </p>
              <h3 className="ci-display text-[22px] font-semibold text-[#302E29]">
                {String(selectedYoga.name)}
              </h3>
              <p className="text-[#716B60] mt-0.5">
                {String(selectedYoga.structuralSignificance || '')}
              </p>
            </div>
            <button
              type="button"
              onClick={() => onInspectEntity(String(selectedYoga.entityRef))}
              className="min-h-[40px] inline-flex items-center gap-1.5 rounded-xl border border-[#DED6C8] bg-[#FAF7F2] px-3.5 py-2 font-medium text-[#302E29] hover:border-[#B8965A] cursor-pointer shrink-0"
            >
              <span>Inspect Lineage Proof</span>
              <ArrowUpRight className="h-3.5 w-3.5 text-[#B8965A]" />
            </button>
          </div>

          <VectorAxisStrip
            title={
              lab
                ? '7-Dimension Yoga Structural Vector (YS-D01..YS-D07)'
                : '7-Dimension Yoga Structural Profile'
            }
            subtitle={
              lab
                ? '7 independent axes preserved · Canonical composite intentionally omitted'
                : '7 independent qualities preserved side-by-side without flattening into a single score'
            }
            axes={yogaAxes}
            isLabMode={lab}
            onSelectAxis={() => onInspectEntity(String(selectedYoga.entityRef))}
          />

          <div className="divide-y divide-[#DED6C8] border-t border-[#DED6C8]">
            {asArr(selectedYoga.participants).map((part, idx) => {
              const ref = participantEntityRef(part);
              const pName = participantName(part);
              const cap = planetCapacityMap.get(pName);
              const health = asRec(part.healthSnapshot ?? asRec(part.q02HealthRef));
              return (
                <button
                  key={idx}
                  type="button"
                  onClick={() => onInspectEntity(ref)}
                  className="w-full min-h-[44px] py-2.5 flex flex-wrap items-center justify-between gap-2 text-left hover:bg-[#FAF7F2] cursor-pointer"
                >
                  <div className="flex items-center gap-2">
                    <span className="font-semibold text-[#302E29]">{pName}</span>
                    <span className="font-['Plus_Jakarta_Sans',sans-serif] tabular-nums text-[10.5px] capitalize text-[#B8965A]">
                      {humanize(part.role || part.participantRole || 'defining')}
                    </span>
                  </div>
                  <div className="flex items-center gap-3 text-[11px] text-[#716B60]">
                    {(part.dignityOrPlacementNote || health.d1DignityClass) && (
                      <span>
                        {String(part.dignityOrPlacementNote || health.d1DignityClass)}
                      </span>
                    )}
                    {cap && cap.ratio !== null && (
                      <span className="font-['Plus_Jakarta_Sans',sans-serif] tabular-nums font-semibold text-[#302E29] tabular-nums">
                        {cap.ratio.toFixed(2)}× BPHS
                      </span>
                    )}
                    <ArrowUpRight className="h-3.5 w-3.5 text-[#B8965A]" />
                  </div>
                </button>
              );
            })}
          </div>

          {(selectedYoga.reinforcementSummary || selectedYoga.residualSummary) && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3 border-t border-[#DED6C8] pt-3">
              {selectedYoga.reinforcementSummary && (
                <div>
                  <p className="font-semibold text-[#477D64]">Reinforcement</p>
                  <p className="text-[#5C5449] mt-0.5">
                    {humanizeCopyText(String(selectedYoga.reinforcementSummary), lab)}
                  </p>
                </div>
              )}
              {selectedYoga.residualSummary && (
                <div>
                  <p className="font-semibold text-[#302E29]">Residual Qualification</p>
                  <p className="text-[#5C5449] mt-0.5">
                    {humanizeCopyText(String(selectedYoga.residualSummary), lab)}
                  </p>
                </div>
              )}
            </div>
          )}

          {configOverlays && (
            <LabConfigOverlayBadge
              entry={configOverlays[String(selectedYoga.entityRef)]}
              onInspectOar={onInspectEntity}
            />
          )}
        </div>
      )}

      {rejectedComparisons.length > 0 && (
        <div className="border-t border-b border-[#DED6C8] py-3 flex items-start gap-2.5 text-xs text-[#716B60]">
          <ShieldAlert className="h-4 w-4 text-[#B8965A] shrink-0 mt-0.5" />
          <span className="min-w-0 flex-1 leading-relaxed">
            {rejectedComparisons.length} cross-scale Yoga/Dosha subtraction comparison blocked automatically to preserve non-subtraction integrity.
          </span>
        </div>
      )}
    </div>
  );
};

export default YogaDoshaWorkspace;
