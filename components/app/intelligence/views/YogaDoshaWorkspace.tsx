import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowUpRight,
  CalendarClock,
  ChevronDown,
  Compass,
  Layers,
  LayoutGrid,
  ShieldAlert,
  Table2,
} from 'lucide-react';
import AnalyticalDataGrid, { type AnalyticalGridColumn } from '../AnalyticalDataGrid';
import AnalyticalKundliPanel from '../AnalyticalKundliPanel';
import AvailabilityStateBadge from '../AvailabilityStateBadge';
import DiscreteHeatMatrix, {
  type HeatMatrixBadge,
  type HeatMatrixBadgeLegendItem,
  type HeatMatrixCell,
} from '../DiscreteHeatMatrix';
import { useIntelligence } from '../IntelligenceContext';
import { CI_SEMANTIC_PILLS } from '../intelligenceDesignTokens';
import { AdaptiveSplitHeader } from '../ui/AdaptiveSplitHeader';
import { BentoAccordion } from '../ui/BentoAccordion';
import { SlidingSegmentedControl } from '../ui/SlidingSegmentedControl';
import { useContainerBreakpoint } from '../ui/useContainerBreakpoint';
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
  type PanelRenderContext,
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
  boundPlanetFromRef,
  CategoryQuickTabs,
  humanize,
  JyotishTerm,
  normalizeEntityRef,
  PanelContextBar,
  type AnyRec,
} from './sharedHelpers';

export interface YogaDoshaWorkspaceProps {
  destination?: IntelligenceViewDef;
  viewId: string;
  data: AnyRec;
  isLabMode?: boolean;
  panelContext?: PanelRenderContext;
  onInspectEntity: (ref: string) => void;
  onNavigateView: (pillar: ChartIntelligencePillarId, view: ChartIntelligenceViewId) => void;
}

const YOGA_DOSHA_TABS: Array<{
  pillar: ChartIntelligencePillarId;
  view: ChartIntelligenceViewId;
  label: string;
}> = [
  { pillar: 'yogas-doshas', view: 'qualified-yoga-inventory', label: 'Yogas & Potency' },
  { pillar: 'yogas-doshas', view: 'shared-yoga-mechanisms', label: 'Yoga Clusters' },
  { pillar: 'yogas-doshas', view: 'dosha-inventory', label: 'Doshas & Afflictions' },
  { pillar: 'yogas-doshas', view: 'cancellation-mitigation', label: 'Cancellation & Mitigation' },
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

type QualBucket = 'qualified' | 'conditional' | 'negated' | 'indeterminate';

function formatStructuralSignificance(raw: unknown): string {
  if (!raw) return '';
  if (typeof raw === 'string') return raw.trim();
  if (typeof raw !== 'object' || Array.isArray(raw)) return '';
  const obj = raw as AnyRec;
  const parts: string[] = [];
  if (typeof obj.contextualRelevance === 'string' && obj.contextualRelevance.trim()) {
    parts.push(obj.contextualRelevance.trim());
  }
  const houses = asArr<number>(obj.relevantHouses).filter((h) => Number.isFinite(Number(h)));
  if (parts.length === 0 && houses.length > 0) {
    parts.push(`Touches house${houses.length === 1 ? '' : 's'} ${houses.map((h) => `H${h}`).join(', ')}`);
  }
  const gov = asArr<string>(obj.governanceResponsibilities).filter(Boolean);
  if (gov.length > 0) {
    parts.push(gov.slice(0, 2).join('; '));
  }
  const rels = asArr<string>(obj.foundationalRelations).filter(Boolean);
  if (rels.length > 0) {
    parts.push(rels.slice(0, 2).map((r) => r.replace(/_/g, ' ')).join(', '));
  }
  if (obj.inCycleBasin === true) {
    parts.push('In dispositor cycle basin');
  }
  return parts.join(' · ');
}

function formatReinforcementSummary(raw: unknown): string {
  if (!raw) return '';
  if (typeof raw === 'string') return raw.trim();
  if (typeof raw !== 'object' || Array.isArray(raw)) return '';
  const obj = raw as AnyRec;
  const items: string[] = [];
  const div = asNum(obj.divisionalSupportCount);
  const ch = asNum(obj.reinforcementChannelCount);
  const mods = asNum(obj.appliedModificationsCount);
  const cons = asNum(obj.constraintCount);
  if (div != null) items.push(`${div} divisional support${div === 1 ? '' : 's'}`);
  if (ch != null) items.push(`${ch} reinforcement channel${ch === 1 ? '' : 's'}`);
  if (mods != null && mods > 0) items.push(`${mods} modification${mods === 1 ? '' : 's'}`);
  if (cons != null && cons > 0) items.push(`${cons} constraint${cons === 1 ? '' : 's'}`);
  return items.join(' · ');
}

function formatResidualSummary(raw: unknown): string {
  if (!raw) return '';
  if (typeof raw === 'string') return raw.trim();
  if (typeof raw !== 'object' || Array.isArray(raw)) return '';
  const obj = raw as AnyRec;
  if (typeof obj.summary === 'string' && obj.summary.trim()) return obj.summary.trim();
  const status = typeof obj.residualStatus === 'string' ? obj.residualStatus.replace(/_/g, ' ') : '';
  const ratio = asNum(obj.residualRetentionRatio);
  if (status && ratio != null) return `${status} (${Math.round(ratio * 100)}% retained)`;
  return status;
}

function formatMitigationSummary(mitObj: AnyRec, lab: boolean): string {
  if (typeof mitObj.summary === 'string' && mitObj.summary.trim()) return mitObj.summary.trim();
  if (typeof mitObj.rationale === 'string' && mitObj.rationale.trim()) return mitObj.rationale.trim();
  const parts: string[] = [];
  if (mitObj.qualifiedCancellationApplied === true) {
    parts.push(lab ? 'I05 qualified cancellation applied' : 'Qualified cancellation applied');
  }
  if (mitObj.transformationApplied === true) {
    parts.push('Transformation modifier active');
  }
  const ch = asNum(mitObj.mitigationChannelCount);
  if (ch != null && ch > 0) {
    parts.push(`${ch} mitigation channel${ch === 1 ? '' : 's'}`);
  }
  const mods = asArr<AnyRec>(mitObj.targetSpecificModifications);
  const firstMod = mods.find((m) => typeof m.summary === 'string' || typeof m.description === 'string' || typeof m.ruleId === 'string');
  if (firstMod) {
    const desc = String(firstMod.summary || firstMod.description || '').trim();
    if (desc) parts.push(desc);
  }
  return parts.join(' · ') || 'Qualified mitigating factor moderates expression without erasing baseline.';
}

function formatIndependentCompSummary(indCompObj: AnyRec, fallback: unknown): string {
  if (typeof indCompObj.summary === 'string' && indCompObj.summary.trim()) return indCompObj.summary.trim();
  const recs = asArr<AnyRec>(indCompObj.compensationRecords);
  const descriptions = recs
    .map((r) => (typeof r.description === 'string' ? r.description.trim() : ''))
    .filter(Boolean);
  if (descriptions.length > 0) return descriptions.slice(0, 2).join(' · ');
  const entities = asArr<string>(indCompObj.compensatingEntities)
    .map((e) => String(e).replace(/^(planet|house|config):/i, ''))
    .filter(Boolean);
  if (entities.length > 0) return `Supported independently via ${entities.join(', ')}.`;
  return formatResidualSummary(fallback) || 'Independent benefic support buffers downstream friction.';
}

function classifyQualification(cfg: AnyRec): QualBucket {
  const strict = String(cfg.strictViewQualificationState || '').toLowerCase();
  const base = String(cfg.qualificationState || '').toLowerCase();
  const q = strict || base;
  if (q === 'qualified') return 'qualified';
  if (q === 'not_qualified' || q === 'negated' || base === 'not_qualified' || base === 'negated') {
    return 'negated';
  }
  if (
    !q ||
    q === 'not_evaluated' ||
    q === 'indeterminate' ||
    q === 'unsupported_by_current_registry' ||
    q === 'unknown'
  ) {
    return 'indeterminate';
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
  panelContext,
  onInspectEntity,
  onNavigateView,
}) => {
  const activeDestId = destination?.id || 'qualified-yoga-inventory';
  const categoryId = destination?.categoryId || 'yogas-doshas';
  const isDoshaCategory =
    categoryId === 'doshas' ||
    activeDestId === 'dosha-inventory' ||
    activeDestId === 'cancellation-mitigation' ||
    activeDestId === 'yoga-modifications';
  const lab = Boolean(isLabMode);
  const { activeProfileId, targetDate, houseFrame, getCachedSlice, loadSlice } = useIntelligence();

  const boundPlanet = boundPlanetFromRef(panelContext?.boundEntityRef);
  const focusFilter = String(panelContext?.panelFilters?.focus || '');
  const [filterCleared, setFilterCleared] = useState(false);

  const filterSyncKey = `${activeProfileId || ''}|${targetDate}|${houseFrame}|${panelContext?.panelId || ''}|${focusFilter}|${boundPlanet || ''}`;
  useEffect(() => {
    setFilterCleared(false);
  }, [filterSyncKey]);

  const [qualFilter, setQualFilter] = useState<'all' | 'qualified' | 'conditional' | 'negated'>(
    'all'
  );
  const [selectedConfigId, setSelectedConfigId] = useState<string>('');
  const [selectedDoshaId, setSelectedDoshaId] = useState<string>('');
  const [hoveredConfigId, setHoveredConfigId] = useState<string | null>(null);
  const [yogaViewMode, setYogaViewMode] = useState<'bento' | 'table'>('bento');
  const [mobileKundliOpen, setMobileKundliOpen] = useState<boolean>(true);
  const [expandedUnresolvedId, setExpandedUnresolvedId] = useState<string | null>(null);
  const { ref: containerRef, isAtLeast } = useContainerBreakpoint<HTMLDivElement>();
  const isWideContainer = isAtLeast('wide');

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

  const matchesFocusFilter = (cfg: AnyRec): boolean => {
    if (!focusFilter || filterCleared) return true;
    const text = `${String(cfg.name || '')} ${String(cfg.category || '')} ${formatStructuralSignificance(
      cfg.structuralSignificance
    )}`;
    if (focusFilter === 'career_raja') {
      const textHit =
        /raja|mahapurusha|kendra|trikona|career|karma|10th|authority|advisory|gajakesari|hamsa|shasha|malavya|ruchaka|bhadra|amala|vasumati/i.test(
          text
        );
      const roleHit = asArr(cfg.participants).some((p) =>
        /tenth|10th|karma/i.test(String(p.role || p.functionalRole || ''))
      );
      return textHit || roleHit;
    }
    if (focusFilter === 'dhana') {
      return /dhana|wealth|lakshmi|2nd|11th|income|treasure|kalanidhi|vasumati/i.test(text);
    }
    return true;
  };

  const matchesBoundPlanet = (cfg: AnyRec): boolean => {
    if (!boundPlanet || filterCleared) return true;
    const lower = boundPlanet.toLowerCase();
    return asArr(cfg.participants).some(
      (p) => participantName(p).toLowerCase() === lower
    );
  };

  const filteredYogas = useMemo(() => {
    return yogas.filter((y) => {
      if (qualFilter !== 'all' && classifyQualification(y) !== qualFilter) return false;
      if (!matchesFocusFilter(y)) return false;
      if (!matchesBoundPlanet(y)) return false;
      return true;
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [boundPlanet, filterCleared, focusFilter, qualFilter, yogas]);

  const filteredDoshas = useMemo(() => {
    return doshas.filter((d) => {
      if (qualFilter !== 'all' && classifyQualification(d) !== qualFilter) return false;
      if (!matchesBoundPlanet(d)) return false;
      return true;
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [boundPlanet, doshas, filterCleared, qualFilter]);

  const focusFilterDescription =
    focusFilter === 'career_raja'
      ? 'Career & Raja Yogas'
      : focusFilter === 'dhana'
      ? 'Wealth & Dhana Yogas'
      : focusFilter
      ? humanize(focusFilter)
      : boundPlanet
      ? `${boundPlanet} Configurations`
      : null;

  const activeConfigForContext = isDoshaCategory
    ? filteredDoshas.find((d) => String(d.configurationId) === selectedDoshaId) ||
      filteredDoshas[0] ||
      null
    : filteredYogas.find((y) => String(y.configurationId) === selectedConfigId) ||
      filteredYogas[0] ||
      null;

  const panelContextBar = (
    <PanelContextBar
      panelContext={panelContext}
      currentEntityRef={
        activeConfigForContext && boundPlanet
          ? asArr(activeConfigForContext.participants).some(
              (p) => participantName(p).toLowerCase() === boundPlanet.toLowerCase()
            )
            ? `planet:${boundPlanet}`
            : String(activeConfigForContext.entityRef || '')
          : undefined
      }
      filterDescription={focusFilterDescription}
      filterCleared={filterCleared}
      onToggleClearFilter={
        focusFilterDescription ? () => setFilterCleared((prev) => !prev) : undefined
      }
    />
  );

  const quickNav =
    categoryId === 'yogas-doshas' || categoryId === 'yogas' || categoryId === 'doshas' ? (
      <CategoryQuickTabs
        items={YOGA_DOSHA_TABS}
        activeViewId={activeDestId}
        onNavigateView={onNavigateView}
      />
    ) : null;

  const nonSubtractionBanner = (
    <div className="border-t border-b border-[#DED6C8] py-2.5 text-xs text-[#5C5449] flex flex-wrap items-center justify-between gap-x-4 gap-y-1">
      <div className="min-w-0 flex-1 leading-relaxed">
        <strong className="font-semibold text-[#3D3830]">
          {lab ? 'Strict Non-Subtraction Rule (I01):' : 'Independent Evaluation Rule:'}
        </strong>{' '}
        Yogas and Doshas are evaluated independently using 3-valued logic without cancelling one against the other.
      </div>
      <span className="whitespace-nowrap shrink-0 ci-num tabular-nums text-[10.5px] font-semibold text-[#3D3830]">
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
        evidenceCount:
          (typeof entry.evidenceCount === 'number' && Number.isFinite(entry.evidenceCount)
            ? entry.evidenceCount
            : asArr(entry.evidenceIds).length) || undefined,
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
  // Preserving 01 Original Condition -> I05 Cancellation / I06 Independent Support -> 05 Reconciled Residual (Warm Obsidian)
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
      <div className="rounded-2xl border border-[#C47C6E]/60 bg-[#FDFBF7] ci-cq-card-pad space-y-3 text-xs">
        <div className="ci-cq-split-header border-b border-[#DED6C8] pb-2.5">
          <div className="ci-cq-split-header-main">
            <p className="ci-num tabular-nums text-[10px] uppercase tracking-wider text-[#9E4438]">
              Unresolved Conditions &amp; Epistemic Caveats
            </p>
            <h4 className="ci-display text-[17px] font-semibold text-[#3D3830]">
              {String(targetDosha.name)}
            </h4>
          </div>
          <div className="ci-cq-split-header-actions">
            <button
              type="button"
              onClick={() => onNavigateView('reliability', 'conflict-reconciliation')}
              className="min-h-[36px] rounded-lg border border-[#DED6C8] bg-[#FAF7F2] px-3 py-1 font-bold text-[#3D3830] hover:border-[#B8965A] cursor-pointer"
            >
              Open Conflict Ledger ↗
            </button>
            <button
              type="button"
              onClick={() => setExpandedUnresolvedId(null)}
              className="min-h-[36px] rounded-lg border border-[#DED6C8] px-2.5 py-1 font-semibold text-[#8B8275] hover:text-[#3D3830] cursor-pointer"
            >
              Close
            </button>
          </div>
        </div>

        <div className="ci-cq-grid-2 gap-4">
          <div className="space-y-1.5">
            <p className="font-semibold text-[#9E4438]">Condition Limitations ({lims.length})</p>
            {lims.length === 0 ? (
              <p className="text-[#8B8275]">No configuration-specific limitations recorded.</p>
            ) : (
              <ul className="space-y-1 text-[#5C5449]">
                {lims.map((l, idx) => (
                  <li key={idx}>• {humanizeCopyText(l, lab)}</li>
                ))}
              </ul>
            )}
          </div>
          <div className="space-y-1.5">
            <p className="font-semibold text-[#3D3830]">
              Unresolved Chart Requirements &amp; CIRs ({unresolvedReqs.length + unresolvedCirs.length})
            </p>
            {unresolvedReqs.length === 0 && unresolvedCirs.length === 0 ? (
              <p className="text-[#8B8275]">No pending birth-boundary or frame conflicts.</p>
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

  const renderView = (): React.ReactNode => {
  // ── A. MODIFICATIONS / CANCELLATION, MITIGATION & RESIDUAL LEDGER ────────────
  if (isModSlice) {
    const pmlEntries = buildPmlEntries(modData);
    const visibleDoshasForMod = !filterCleared && boundPlanet ? filteredDoshas : doshas;
    const doshaEntries = buildDoshaLedgerEntries(visibleDoshasForMod);
    const activeModDoshaId =
      visibleDoshasForMod.find((d) => String(d.configurationId) === selectedDoshaId)?.configurationId
        ? selectedDoshaId
        : visibleDoshasForMod[0]
        ? String(visibleDoshasForMod[0].configurationId)
        : null;

    return (
      <div className="space-y-5">
        {quickNav}
        {panelContextBar}

        {/* Level-1 Observatory Header */}
        <section className="rounded-3xl bg-gradient-to-br from-[#25221E] to-[#2F2B26] text-[#F4EFE6] border border-[#3D3830]/20 p-5 flex flex-wrap items-center justify-between gap-4">
          <div className="space-y-1 max-w-2xl">
            <p className="ci-num tabular-nums text-[10.5px] uppercase tracking-[0.14em] text-[#B8965A]">
              {lab ? 'Neecha Bhanga & I05 / I06 Audit' : 'Mitigation & Residual Condition Audit'}
            </p>
            <h2 className="ci-display text-[21px] font-semibold text-[#F4EFE6]">
              {lab
                ? '01 Original Condition → I05 / I06 Support → Reconciled Residual'
                : 'Baseline Condition → Mitigation & Support → Reconciled Outcome'}
            </h2>
            <p className="text-xs text-[#F4EFE6]/75">
              Mitigation never erases baseline affliction; pre-modification severity remains visible beside independent benefic buffers.
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => onNavigateView('reliability', 'conflict-reconciliation')}
              className="min-h-[40px] rounded-xl border border-[#F4EFE6]/25 px-3.5 py-1.5 text-xs font-bold text-[#F4EFE6] hover:border-[#B8965A] cursor-pointer"
            >
              Unresolved Conditions ({asArr(modData.unresolvedRequirements).length}) ↗
            </button>
            <button
              type="button"
              onClick={() => onNavigateView('timing', 'period-lord-deliverability')}
              className="min-h-[40px] rounded-xl bg-[#B8965A] px-3.5 py-1.5 text-xs font-extrabold text-[#25221E] hover:bg-[#C9A86B] cursor-pointer"
            >
              Period-Lord Activation →
            </button>
          </div>
        </section>

        {isDoshaCategory && doshaEntries.length > 0 && (
          <div className="space-y-3">
            <div className="ci-cq-split-header">
              <h3 className="ci-cq-split-header-main ci-display text-[18px] font-semibold text-[#3D3830]">
                Dosha Cancellation, Compensation &amp; Reconciled Residuals ({doshaEntries.length})
              </h3>
              {!isWideContainer && (
                <div className="ci-cq-split-header-actions">
                  <button
                    type="button"
                    onClick={() => setMobileKundliOpen((v) => !v)}
                    className="inline-flex min-h-[34px] items-center gap-1.5 rounded-xl border border-[#DED6C8] bg-[#FDFBF7] px-2.5 py-1 text-[11px] font-bold text-[#3D3830] hover:border-[#B8965A] cursor-pointer"
                  >
                    <Compass className="h-3.5 w-3.5 text-[#B8965A]" />
                    <span>{mobileKundliOpen ? 'Hide Kundli' : 'Show Kundli'}</span>
                    <ChevronDown
                      className={`h-3 w-3 text-[#8B8275] transition-transform ${
                        mobileKundliOpen ? 'rotate-180' : ''
                      }`}
                    />
                  </button>
                </div>
              )}
            </div>
            {renderUnresolvedPanel()}
            <div className={isWideContainer ? 'ci-cq-grid-2-asym gap-4 items-start' : 'grid grid-cols-1 gap-4 items-start'}>
              <ModificationLedgerView
                entries={doshaEntries}
                isLabMode={lab}
                onInspectEntity={(ref) => {
                  const cleanId = ref.replace(/^config:/i, '');
                  if (doshas.some((d) => String(d.configurationId) === cleanId)) {
                    setSelectedDoshaId(cleanId);
                  }
                  onInspectEntity(ref);
                }}
              />
              {(isWideContainer || mobileKundliOpen) && (
                <div className={isWideContainer ? 'ci-cq-sticky-side' : ''}>
                  <AnalyticalKundliPanel
                    initialLens="yogas-doshas"
                    allowedLenses={['yogas-doshas', 'divisional-reinforcement', 'standard']}
                    defaultSelectedYogaDoshaId={activeModDoshaId}
                    hoveredYogaDoshaId={hoveredConfigId}
                    hideInternalYogaDoshaPicker
                    compact
                    title="Dosha & Mitigation Chart Spotlight"
                    onInspectEntity={onInspectEntity}
                  />
                </div>
              )}
            </div>
          </div>
        )}

        <div className="space-y-3">
          <h3 className="ci-display text-[18px] font-semibold text-[#3D3830]">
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
        {panelContextBar}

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
              <h3 className="ci-display text-[18px] font-semibold text-[#3D3830]">
                Active {isDoshaCategory ? 'Dosha' : 'Yoga'} Activation Windows ({listToShow.length})
              </h3>
            </div>
            <span className="ci-num tabular-nums text-[11px] text-[#8B8275]">
              Ref date: {String(data.referenceDateIso || 'Today')} · {targetKind} engagement
            </span>
          </div>

          {listToShow.length === 0 ? (
            <div className="space-y-3">
              <p className="text-[#8B8275]">
                No direct Dasha-lord engagement matches triggered for {targetKind}s on{' '}
                <span className="ci-num tabular-nums">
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
                    <span className="font-bold text-[#3D3830]">{String(cfg.name)}</span>
                    <span className="ci-num tabular-nums text-[11px] font-semibold text-[#8B8275]">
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
                      <p className="ci-display text-[16px] font-semibold text-[#3D3830]">
                        {String(act.name || act.configurationEntityId)}
                      </p>
                      <span
                        className={`ci-num tabular-nums text-[10.5px] font-semibold capitalize ${
                          isDoshaCategory ? 'text-[#9E4438]' : 'text-[#2D6A4F]'
                        }`}
                      >
                        {humanize(state)}
                      </span>
                    </div>
                    <p className="text-[#5C5449] leading-snug">
                      {humanizeCopyText(String(act.rationale || ''), lab)}
                    </p>
                    <div className="flex flex-wrap gap-2 ci-num tabular-nums text-[11px] text-[#8B8275]">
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
        appearance="tactical"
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
        {panelContextBar}
        {nonSubtractionBanner}

        {buildOverlapMatrix()}

        <div className="rounded-2xl border border-[#DED6C8] bg-[#FDFBF7] p-5 space-y-3 text-xs">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#DED6C8] pb-2.5">
            <div className="flex items-center gap-2">
              <Layers className="h-4 w-4 text-[#B8965A]" />
              <h3 className="ci-display text-[18px] font-semibold text-[#3D3830]">
                Shared Mechanism &amp; Deduplicated Clusters ({clusters.length})
              </h3>
            </div>
            <button
              type="button"
              onClick={() => onNavigateView('timing', 'period-lord-deliverability')}
              className="text-xs font-bold text-[#8B6D34] hover:text-[#3D3830] cursor-pointer whitespace-nowrap shrink-0"
            >
              Period-Lord Activation →
            </button>
          </div>

          {clusters.length === 0 ? (
            <p className="text-[#8B8275]">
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
                    className="py-3.5 first:pt-1 ci-cq-row-stack"
                  >
                    <div className="space-y-1 min-w-0 flex-1">
                      <span className="ci-num tabular-nums text-[10.5px] uppercase text-[#8B6D34]">
                        {lab
                          ? `${String(cl.polarClass || 'yoga')} · ${String(
                              cl.sharedMechanismId || cl.clusterId
                            )}`
                          : `${humanize(cl.polarClass || 'yoga')} · Cluster ${idx + 1}`}
                      </span>
                      <p className="ci-display text-[16px] font-semibold text-[#3D3830]">
                        {memberNames.length > 0 ? memberNames.join(' · ') : memberIds.join(' · ')}
                      </p>
                      {shared.length > 0 && (
                        <div className="flex flex-wrap items-center gap-1.5 pt-0.5 text-[11px] text-[#8B8275]">
                          <span>Shared hubs:</span>
                          {shared.map((ent) => (
                            <button
                              key={ent}
                              type="button"
                              onClick={() => onInspectEntity(normalizeEntityRef(ent))}
                              className="rounded border border-[#DED6C8] bg-[#FAF7F2] px-2 py-0.5 font-bold text-[#3D3830] hover:border-[#B8965A] cursor-pointer"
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
                        className="min-h-[38px] shrink-0 inline-flex items-center gap-1 rounded-lg border border-[#DED6C8] bg-[#FAF7F2] px-3 py-1 font-bold text-[#3D3830] hover:border-[#B8965A] cursor-pointer"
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
            <h3 className="ci-display text-[18px] font-semibold text-[#3D3830]">
              Yoga–Dosha Coexistence Interactions ({coexistence.length})
            </h3>
            <div className="divide-y divide-[#DED6C8]">
              {coexistence.map((inter, idx) => (
                <div key={String(inter.interactionId || idx)} className="py-3 first:pt-1 space-y-1">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <p className="font-semibold text-[#3D3830]">
                      {String(inter.yogaName || 'Yoga')} ↔ {String(inter.doshaName || 'Dosha')}
                    </p>
                    <span className="ci-num tabular-nums text-[10.5px] text-[#8B8275] capitalize">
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

  // ── D. DOSHA INVENTORY, CANCELLATION & RESIDUAL LEDGER (Bento Master-Detail) ─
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
    const primaryDosha =
      filteredDoshas.find((d) => String(d.configurationId) === selectedDoshaId) ||
      filteredDoshas[0] ||
      doshas[0] ||
      null;
    const activeDoshaId = primaryDosha ? String(primaryDosha.configurationId) : null;

    return (
      <div className="space-y-5">
        {quickNav}
        {panelContextBar}

        {/* Level-1 Warm Obsidian Observatory Dosha Residual Summary Band */}
        <section className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-[#25221E] via-[#2A2622] to-[#2F2B26] text-[#F4EFE6] border border-[#3D3830]/30 shadow-[inset_0_1px_0_rgba(244,239,230,0.10)] before:pointer-events-none before:absolute before:inset-x-0 before:top-0 before:h-px before:bg-gradient-to-r before:from-transparent before:via-[#C5A357]/75 before:to-transparent p-4 sm:p-5 space-y-3.5">
          <AdaptiveSplitHeader
            align="start"
            className="border-b border-[#F4EFE6]/12 pb-3"
            eyebrow={
              <span className="ci-num tabular-nums text-[11px] font-bold uppercase tracking-[0.10em] text-[#C5A357]">
                {lab
                  ? 'Three-Valued Dosha Ledger · Pre-Modification Baseline Preserved'
                  : 'Dosha Severity, Mitigation & Reconciled Residuals'}
              </span>
            }
            title={
              <h2 className="ci-display ci-cq-text-hero font-bold text-[#F4EFE6]">
                {lab
                  ? '01 Original Condition → I05 / I06 Mitigation → 02 Reconciled Residual'
                  : 'Baseline Severity → Mitigation & Support → Reconciled Residual'}
              </h2>
            }
            actions={
              <>
                {primaryDosha && (
                  <button
                    type="button"
                    onClick={() => onInspectEntity(String(primaryDosha.entityRef))}
                    className="min-h-[36px] inline-flex items-center gap-1.5 rounded-xl border border-[#F4EFE6]/25 px-3 py-1.5 text-xs font-bold text-[#F4EFE6] hover:border-[#C5A357] cursor-pointer"
                  >
                    <span>Evidence Lineage</span>
                    <ArrowUpRight className="h-3.5 w-3.5 text-[#C5A357]" />
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => onNavigateView('reliability', 'conflict-reconciliation')}
                  className="min-h-[36px] inline-flex items-center gap-1.5 rounded-xl bg-gradient-to-b from-[#CFAF66] to-[#C5A357] border border-[#9E7D36]/55 px-3 py-1.5 text-xs font-bold text-[#25221E] hover:from-[#D6B874] hover:to-[#C8A65C] cursor-pointer"
                >
                  <span>Unresolved Conditions ({totalUnresolvedCount})</span>
                  <ArrowUpRight className="h-3.5 w-3.5" />
                </button>
              </>
            }
          />

          <div className="grid ci-cq-grid-4-kpi gap-2.5">
            <div className="rounded-xl border border-[#F4EFE6]/12 bg-[#332E28]/75 px-3.5 py-2.5 space-y-0.5">
              <p className="ci-num tabular-nums text-[11px] font-bold uppercase tracking-[0.05em] text-[#C8C0B4]">
                Doshas Evaluated
              </p>
              <p className="ci-num tabular-nums text-[20px] font-bold text-[#F4EFE6]">
                {doshas.length}
              </p>
            </div>
            <div className="rounded-xl border border-[#F4EFE6]/12 bg-[#332E28]/75 px-3.5 py-2.5 space-y-0.5">
              <p className="ci-num tabular-nums text-[11px] font-bold uppercase tracking-[0.05em] text-[#C8C0B4]">
                Baseline Qualified
              </p>
              <p className="ci-num tabular-nums text-[20px] font-bold text-[#E39A8F]">
                {qualifiedDoshaCount}
              </p>
            </div>
            <div className="rounded-xl border border-[#F4EFE6]/10 bg-[#332E28]/60 px-3.5 py-2.5 space-y-1">
              <p className="ci-num tabular-nums text-[10px] uppercase tracking-wider text-[#F4EFE6]/65">
                {lab ? 'I05 / I06 Mitigated' : 'Mitigated'}
              </p>
              <p className="ci-num tabular-nums text-[22px] font-semibold text-[#B8965A]">
                {mitigatedCount}
              </p>
            </div>
            <div className="rounded-xl border border-[#F4EFE6]/10 bg-[#332E28]/60 px-3.5 py-2.5 space-y-1">
              <p className="ci-num tabular-nums text-[10px] uppercase tracking-wider text-[#F4EFE6]/65">
                Non-Subtraction Rule
              </p>
              <p className="text-xs font-medium text-[#F4EFE6]/85 pt-1">
                Yogas never erase Dosha baselines
              </p>
            </div>
          </div>
        </section>

        {/* Qualification Filter */}
        <div className="ci-cq-split-header">
          <div className="ci-cq-split-header-main">
            <SlidingSegmentedControl
              size="sm"
              variant="oat-bar"
              shape="pill"
              layout="scroll"
              ariaLabel="Filter Dosha qualification state"
              activeId={qualFilter}
              onChange={(id) =>
                setQualFilter(id as 'all' | 'qualified' | 'conditional' | 'negated')
              }
              items={[
                { id: 'all', label: `All (${doshas.length})` },
                {
                  id: 'qualified',
                  label: `Qualified (${qualifiedDoshaCount})`,
                },
                {
                  id: 'conditional',
                  label: `Partial / Modified (${
                    doshas.filter((d) => classifyQualification(d) === 'conditional').length
                  })`,
                },
                {
                  id: 'negated',
                  label: `Mitigated / Negated (${
                    doshas.filter((d) => classifyQualification(d) === 'negated').length
                  })`,
                },
              ]}
            />
          </div>

          <div className="ci-cq-split-header-actions">
            {!isWideContainer && (
              <button
                type="button"
                onClick={() => setMobileKundliOpen((v) => !v)}
                className="inline-flex min-h-[34px] items-center gap-1.5 rounded-xl border border-[#DED6C8] bg-[#FDFBF7] px-2.5 py-1 text-[11px] font-bold text-[#3D3830] hover:border-[#B8965A] cursor-pointer"
              >
                <Compass className="h-3.5 w-3.5 text-[#B8965A]" />
                <span>{mobileKundliOpen ? 'Hide Kundli' : 'Show Kundli'}</span>
                <ChevronDown
                  className={`h-3 w-3 text-[#8B8275] transition-transform ${
                    mobileKundliOpen ? 'rotate-180' : ''
                  }`}
                />
              </button>
            )}
            <button
              type="button"
              onClick={() => onNavigateView('yogas-doshas', 'qualified-yoga-inventory')}
              className="text-xs font-bold text-[#2D6A4F] hover:text-[#3D3830] cursor-pointer"
            >
              Inspect Independent Yogas ({yogas.length}) →
            </button>
          </div>
        </div>

        {nonSubtractionBanner}
        {renderUnresolvedPanel()}

        {doshaEntries.length === 0 ? (
          <div className="rounded-2xl border border-[#DED6C8] bg-[#FDFBF7] p-8 text-center space-y-3 text-xs">
            <AvailabilityStateBadge state="evaluated_absent" label="No Matching Dosha Conditions" />
            <p className="text-[#8B8275]">
              No Dosha conditions match the active filter on this chart.
            </p>
            {(focusFilterDescription && !filterCleared) && (
              <button
                type="button"
                onClick={() => setFilterCleared(true)}
                className="rounded-xl border border-[#DED6C8] bg-[#FAF7F2] px-3 py-1.5 text-[11px] font-bold text-[#3D3830] hover:border-[#B8965A] cursor-pointer"
              >
                Show All Doshas ({doshas.length})
              </button>
            )}
          </div>
        ) : (
          <div className={isWideContainer ? 'ci-cq-grid-2-asym gap-4 items-start' : 'grid grid-cols-1 gap-4 items-start'}>
            {/* Left/Main: Interactive Dosha Bento Master Cards + ModificationLedgerView */}
            <div className="space-y-4">
              <div className="space-y-3">
                {filteredDoshas.map((d) => {
                  const cfgId = String(d.configurationId || '');
                  const isSelected = activeDoshaId === cfgId;
                  const qual = classifyQualification(d);
                  const hasI05 = Boolean(d.qualifiedCancellationApplied);
                  const hasI06 = Boolean(d.hasIndependentCompensation);
                  const parts = asArr(d.participants);
                  const origCond = asRec(d.originalCondition);
                  const resCond = asRec(d.residualCondition);
                  const mitObj = asRec(d.mitigationCancellation);
                  const indCompObj = asRec(d.independentCompensation);
                  const lims = asArr<string>(d.limitations);
                  const dsD02 = asArr(d.vector).find((v) => String(v.dimensionId) === 'DS-D02');
                  const dsD07 = asArr(d.vector).find((v) => String(v.dimensionId) === 'DS-D07');
                  const origRatio =
                    asNum(dsD02?.scalarValue) ?? asNum(origCond.originalAfflictionPotencyRatio);
                  const resRatio =
                    asNum(dsD07?.scalarValue) ?? asNum(resCond.residualAfflictionScalar);

                  const statusPillCls =
                    qual === 'negated'
                      ? CI_SEMANTIC_PILLS.neutral
                      : qual === 'indeterminate'
                      ? CI_SEMANTIC_PILLS.neutral
                      : hasI05 || hasI06 || qual === 'conditional'
                      ? CI_SEMANTIC_PILLS.mixed
                      : CI_SEMANTIC_PILLS.constrained;

                  const statusLabel =
                    qual === 'negated'
                      ? 'Cancelled / Mitigated'
                      : qual === 'indeterminate'
                      ? 'Indeterminate / Pending'
                      : hasI05 || hasI06 || qual === 'conditional'
                      ? 'Partial / Modified'
                      : 'Qualified / Active';

                  return (
                    <div
                      key={cfgId}
                      onMouseEnter={() => setHoveredConfigId(cfgId)}
                      onMouseLeave={() => setHoveredConfigId(null)}
                      onClick={() => setSelectedDoshaId(cfgId)}
                      className={`rounded-2xl border bg-[#FDFBF7] p-4 space-y-3 text-xs transition-colors cursor-pointer ${
                        isSelected
                          ? 'border-[#B8965A] ring-1 ring-[#B8965A]/45'
                          : 'border-[#DED6C8] hover:border-[#B8965A]/70'
                      }`}
                    >
                      <div className="flex flex-wrap items-start justify-between gap-2">
                        <div className="space-y-0.5 min-w-0 flex-1">
                          <div className="flex flex-wrap items-center gap-2">
                            <h3 className="ci-display text-[18px] font-semibold text-[#3D3830]">
                              {String(d.name || cfgId)}
                            </h3>
                            <span
                              className={`inline-flex items-center rounded-lg px-2 py-0.5 text-[10.5px] font-semibold ${statusPillCls}`}
                            >
                              {statusLabel}
                            </span>
                          </div>
                          <p className="text-[11px] text-[#8B8275] capitalize">
                            {humanize(d.qualificationState)} · Residual: {humanize(d.residualStatus || 'preserved')}
                          </p>
                        </div>

                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            setSelectedDoshaId(cfgId);
                            onInspectEntity(String(d.entityRef || `config:${cfgId}`));
                          }}
                          className="min-h-[34px] inline-flex items-center gap-1 rounded-xl border border-[#DED6C8] bg-[#FAF7F2] px-2.5 py-1 text-[11px] font-bold text-[#3D3830] hover:border-[#B8965A] cursor-pointer shrink-0"
                        >
                          <span>Lineage</span>
                          <ArrowUpRight className="h-3 w-3 text-[#B8965A]" />
                        </button>
                      </div>

                      {/* Dual-Bar Original vs Residual Preserved */}
                      {(origRatio != null || resRatio != null) && (
                        <div className="ci-cq-grid-2-compact gap-3 pt-0.5">
                          <div className="space-y-1">
                            <div className="flex items-center justify-between text-[11px]">
                              <span className="text-[#8B8275]">01 Original Baseline</span>
                              <span className="ci-num tabular-nums font-semibold text-[#9E4438]">
                                {origRatio != null ? `${Math.round(origRatio * 100)}%` : '—'}
                              </span>
                            </div>
                            <div className="h-2.5 rounded-full bg-[#ECE5D9] overflow-hidden">
                              <div
                                className="h-full rounded-full bg-[#9E4438]"
                                style={{
                                  width: `${Math.min(100, Math.max(6, Math.round((origRatio ?? 0) * 100)))}%`,
                                }}
                              />
                            </div>
                          </div>
                          <div className="space-y-1">
                            <div className="flex items-center justify-between text-[11px]">
                              <span className="text-[#8B8275]">02 Reconciled Residual</span>
                              <span className="ci-num tabular-nums font-semibold text-[#3D3830]">
                                {resRatio != null ? `${Math.round(resRatio * 100)}%` : '—'}
                              </span>
                            </div>
                            <div className="h-2.5 rounded-full bg-[#ECE5D9] overflow-hidden">
                              <div
                                className="h-full rounded-full bg-[#25221E]"
                                style={{
                                  width: `${Math.min(100, Math.max(6, Math.round((resRatio ?? 0) * 100)))}%`,
                                }}
                              />
                            </div>
                          </div>
                        </div>
                      )}

                      {/* Participants */}
                      {parts.length > 0 && (
                        <div className="flex flex-wrap items-center gap-1.5">
                          {parts.map((p, pIdx) => {
                            const name = participantName(p);
                            const cap = planetCapacityMap.get(name);
                            return (
                              <button
                                key={`${name}-${pIdx}`}
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  onInspectEntity(participantEntityRef(p));
                                }}
                                className="inline-flex items-center gap-1 rounded-lg border border-[#DED6C8] bg-[#FAF7F2] px-2 py-0.5 text-[11px] font-bold text-[#3D3830] hover:border-[#B8965A] cursor-pointer"
                              >
                                <span>{name}</span>
                                {cap && cap.ratio !== null && (
                                  <span className="ci-num tabular-nums text-[10px] text-[#8B8275]">
                                    {cap.ratio.toFixed(2)}×
                                  </span>
                                )}
                              </button>
                            );
                          })}
                        </div>
                      )}

                      {/* Collapsible Condition Lineage & Bhanga/I05/I06 Trace */}
                      <div onClick={(e) => e.stopPropagation()}>
                        <BentoAccordion
                          title="Condition Lineage, Bhanga & Residual Trace"
                          subtitle={
                            hasI05 || hasI06
                              ? 'Mitigation / independent support active without erasing baseline'
                              : 'Baseline preserved unmitigated'
                          }
                          badge={
                            lims.length > 0 ? (
                              <span className="ci-num tabular-nums text-[10px] font-semibold text-[#9E4438]">
                                {lims.length} caveat{lims.length === 1 ? '' : 's'}
                              </span>
                            ) : undefined
                          }
                        >
                          <div className="space-y-2 text-[11.5px]">
                            <p>
                              <strong className="text-[#3D3830]">Original Baseline:</strong>{' '}
                              {humanizeCopyText(
                                String(
                                  d.originalConditionSummary ||
                                    'Pre-modification condition preserved transparently.'
                                ),
                                lab
                              )}
                            </p>
                            {hasI05 && (
                              <p className="text-[#2D6A4F]">
                                <strong>{lab ? 'I05 Cancellation:' : 'Mitigation:'}</strong>{' '}
                                {humanizeCopyText(formatMitigationSummary(mitObj, lab), lab)}
                              </p>
                            )}
                            {hasI06 && (
                              <p className="text-[#8B6D34]">
                                <strong>{lab ? 'I06 Compensation:' : 'Independent Support:'}</strong>{' '}
                                {humanizeCopyText(
                                  formatIndependentCompSummary(indCompObj, resCond.residualSummary),
                                  lab
                                )}
                              </p>
                            )}
                            {lims.length > 0 && (
                              <div className="pt-1 border-t border-[#DED6C8]/70 space-y-0.5 text-[#9E4438]">
                                {lims.map((l, lIdx) => (
                                  <p key={lIdx}>▲ {humanizeCopyText(l, lab)}</p>
                                ))}
                              </div>
                            )}
                            {configOverlays && (
                              <LabConfigOverlayBadge
                                entry={configOverlays[String(d.entityRef)]}
                                onInspectOar={onInspectEntity}
                              />
                            )}
                          </div>
                        </BentoAccordion>
                      </div>
                    </div>
                  );
                })}
              </div>

              <BentoAccordion
                defaultOpen={false}
                title={
                  lab
                    ? 'Full Canonical 01 → I05 / I06 → 05 Modification Audit Trail'
                    : 'Complete Dosha Mitigation & Residual Audit Trail'
                }
                subtitle="Cross-step traceability ledger for all Dosha configurations"
                badge={
                  <span className="ci-num tabular-nums text-[10.5px] text-[#8B8275]">
                    {doshaEntries.length} entries
                  </span>
                }
              >
                <ModificationLedgerView
                  entries={doshaEntries}
                  isLabMode={lab}
                  onInspectEntity={onInspectEntity}
                />
              </BentoAccordion>
            </div>

            {/* Right/Anchored: Sticky Interactive Kundli Spotlight */}
            {(isWideContainer || mobileKundliOpen) && (
              <div className={isWideContainer ? 'ci-cq-sticky-side' : ''}>
                <AnalyticalKundliPanel
                  initialLens="yogas-doshas"
                  allowedLenses={['yogas-doshas', 'divisional-reinforcement', 'standard']}
                  defaultSelectedYogaDoshaId={activeDoshaId}
                  hoveredYogaDoshaId={hoveredConfigId}
                  hideInternalYogaDoshaPicker
                  compact
                  title="Dosha & Mitigation Chart Spotlight"
                  onInspectEntity={onInspectEntity}
                />
              </div>
            )}
          </div>
        )}
      </div>
    );
  }

  // ── E. DEFAULT: YOGA MASTER-DETAIL BENTO + OVERLAP MATRIX + KUNDLI SPOTLIGHT ─
  const qualifiedCount = yogas.filter((y) => classifyQualification(y) === 'qualified').length;
  const conditionalCount = yogas.filter((y) => classifyQualification(y) === 'conditional').length;
  const negatedCount = yogas.filter((y) => classifyQualification(y) === 'negated').length;

  const selectedYoga =
    filteredYogas.find((y) => String(y.configurationId) === selectedConfigId) ||
    filteredYogas[0] ||
    yogas[0] ||
    null;

  const activeSpotlightYogaId = selectedYoga ? String(selectedYoga.configurationId) : null;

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
        <div className="min-w-0 max-w-[210px]">
          <p className="font-semibold text-[#3D3830] leading-snug">{String(r.name)}</p>
          <p className="text-[10.5px] text-[#8B8275] capitalize">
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
            className={`ci-num tabular-nums text-[11px] font-semibold ${
              b === 'qualified'
                ? 'text-[#2D6A4F]'
                : b === 'negated'
                ? 'text-[#9E4438]'
                : b === 'indeterminate'
                ? 'text-[#8B8275]'
                : 'text-[#8B6D34]'
            }`}
          >
            {b === 'qualified'
              ? '✓ Qualified / Active'
              : b === 'negated'
              ? '✕ Negated'
              : b === 'indeterminate'
              ? '∅ Indeterminate'
              : '◐ Partial / Modified'}
          </span>
        );
      },
    },
    {
      key: 'coverage',
      label: 'Coverage',
      align: 'right',
      numeric: true,
      sortValue: (r) => (r.conditionCoverageRatio != null ? Number(r.conditionCoverageRatio) : null),
      render: (r) => (
        <span className="ci-num tabular-nums text-[#3D3830]">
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
        return asNum(v?.scalarValue);
      },
      render: (r) => {
        const v = asArr(r.vector).find((slot) => String(slot.dimensionId) === 'YS-D02');
        const n = asNum(v?.scalarValue);
        return (
          <span className="ci-num tabular-nums text-[#3D3830]">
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
                  className="font-bold hover:text-[#B8965A] text-[#3D3830] cursor-pointer"
                >
                  <span className="font-bold">{name}</span>
                  {cap && cap.ratio !== null && (
                    <span className="ml-0.5 ci-num tabular-nums text-[10px] text-[#8B8275]">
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
          <span className="ci-num tabular-nums text-[11px] text-[#8B6D34]">
            {cl.clusterLabel}
          </span>
        ) : (
          <span className="text-[11px] text-[#8B8275]">Independent</span>
        );
      },
    },
  ];

  return (
    <div className="space-y-5">
      {quickNav}
      {panelContextBar}

      {/* Level-1 Warm Obsidian Observatory Yoga Summary Header */}
      <section className="rounded-3xl bg-gradient-to-br from-[#25221E] to-[#2F2B26] text-[#F4EFE6] border border-[#3D3830]/20 ci-cq-card-pad space-y-4">
        <AdaptiveSplitHeader
          align="start"
          className="border-b border-[#F4EFE6]/12 pb-4"
          eyebrow={
            <span className="ci-num tabular-nums text-[10.5px] uppercase tracking-[0.14em] text-[#B8965A]">
              {lab
                ? 'Three-Valued Yoga Qualification · Shared Cluster Audit'
                : 'Yoga Qualification, Potency & Shared Participants'}
            </span>
          }
          title={
            <h2 className="ci-display ci-cq-text-hero font-semibold text-[#F4EFE6]">
              Yoga Master-Detail Bento &amp; Chart Spotlight
            </h2>
          }
          actions={
            <button
              type="button"
              onClick={() => onNavigateView('yogas-doshas', 'dosha-inventory')}
              className="min-h-[40px] inline-flex items-center gap-1.5 rounded-xl border border-[#F4EFE6]/25 bg-[#332E28]/80 px-3.5 py-1.5 text-xs font-bold text-[#F4EFE6] hover:border-[#B8965A] cursor-pointer"
            >
              <span>Independent Dosha Trace ({doshas.length})</span>
              <ArrowUpRight className="h-3.5 w-3.5 text-[#E28A7E]" />
            </button>
          }
        />

        <div className="ci-cq-grid-5-kpi gap-3">
          <div className="rounded-xl border border-[#F4EFE6]/10 bg-[#332E28]/60 px-3.5 py-2.5 space-y-1">
            <p className="ci-num tabular-nums text-[10px] uppercase tracking-wider text-[#F4EFE6]/65">
              Evaluated
            </p>
            <p className="ci-num tabular-nums text-[22px] font-semibold text-[#F4EFE6]">
              {yogas.length}
            </p>
          </div>
          <div className="rounded-xl border border-[#F4EFE6]/10 bg-[#332E28]/60 px-3.5 py-2.5 space-y-1">
            <p className="ci-num tabular-nums text-[10px] uppercase tracking-wider text-[#F4EFE6]/65">
              Fully Qualified
            </p>
            <p className="ci-num tabular-nums text-[22px] font-semibold text-[#82A58A]">
              {qualifiedCount}
            </p>
          </div>
          <div className="rounded-xl border border-[#F4EFE6]/10 bg-[#332E28]/60 px-3.5 py-2.5 space-y-1">
            <p className="ci-num tabular-nums text-[10px] uppercase tracking-wider text-[#F4EFE6]/65">
              Partial / Modified
            </p>
            <p className="ci-num tabular-nums text-[22px] font-semibold text-[#B8965A]">
              {conditionalCount}
            </p>
          </div>
          <div className="rounded-xl border border-[#F4EFE6]/10 bg-[#332E28]/60 px-3.5 py-2.5 space-y-1">
            <p className="ci-num tabular-nums text-[10px] uppercase tracking-wider text-[#F4EFE6]/65">
              Negated
            </p>
            <p className="ci-num tabular-nums text-[22px] font-semibold text-[#E28A7E]">
              {negatedCount}
            </p>
          </div>
          <div className="rounded-xl border border-[#F4EFE6]/10 bg-[#332E28]/60 px-3.5 py-2.5 space-y-1">
            <p className="ci-num tabular-nums text-[10px] uppercase tracking-wider text-[#F4EFE6]/65">
              Overlap Clusters
            </p>
            <p className="ci-num tabular-nums text-[22px] font-semibold text-[#F4EFE6]">
              {clusters.length}
            </p>
          </div>
        </div>
      </section>

      {/* Qualification Filter & Bento / Table Switcher */}
      <div className="ci-cq-split-header">
        <div className="ci-cq-split-header-main">
          <SlidingSegmentedControl
            size="sm"
            variant="oat-bar"
            shape="pill"
            layout="scroll"
            ariaLabel="Filter Yoga qualification state"
            activeId={qualFilter}
            onChange={(id) =>
              setQualFilter(id as 'all' | 'qualified' | 'conditional' | 'negated')
            }
            items={[
              { id: 'all', label: `All (${yogas.length})` },
              { id: 'qualified', label: `Qualified (${qualifiedCount})` },
              { id: 'conditional', label: `Partial (${conditionalCount})` },
              { id: 'negated', label: `Negated (${negatedCount})` },
            ]}
          />
        </div>

        <div className="ci-cq-split-header-actions">
          {!isWideContainer && (
            <button
              type="button"
              onClick={() => setMobileKundliOpen((v) => !v)}
              className="inline-flex min-h-[34px] items-center gap-1.5 rounded-xl border border-[#DED6C8] bg-[#FDFBF7] px-2.5 py-1 text-[11px] font-bold text-[#3D3830] hover:border-[#B8965A] cursor-pointer"
            >
              <Compass className="h-3.5 w-3.5 text-[#B8965A]" />
              <span>{mobileKundliOpen ? 'Hide Kundli' : 'Show Kundli'}</span>
              <ChevronDown
                className={`h-3 w-3 text-[#8B8275] transition-transform ${
                  mobileKundliOpen ? 'rotate-180' : ''
                }`}
              />
            </button>
          )}

          <SlidingSegmentedControl
            size="sm"
            variant="oat-bar"
            shape="pill"
            layout="scroll"
            ariaLabel="Yoga display mode"
            activeId={yogaViewMode}
            onChange={(id) => setYogaViewMode(id as 'bento' | 'table')}
            items={[
              { id: 'bento', label: 'Bento Cards', icon: LayoutGrid },
              { id: 'table', label: 'Comparison Table', icon: Table2 },
            ]}
          />
        </div>
      </div>

      {nonSubtractionBanner}

      {/* Master-Detail Bento: Left Cards/Table + Right Sticky Kundli Spotlight */}
      <div className={isWideContainer ? 'ci-cq-grid-2-asym gap-4 items-start' : 'grid grid-cols-1 gap-4 items-start'}>
        <div className="space-y-3">
          {filteredYogas.length === 0 ? (
            <div className="rounded-2xl border border-[#DED6C8] bg-[#FDFBF7] p-8 text-center space-y-3 text-xs">
              <AvailabilityStateBadge state="evaluated_absent" label="No Matching Yogas" />
              <p className="text-[#8B8275]">
                No Yoga combinations match the active filter on this chart.
              </p>
              {focusFilterDescription && !filterCleared && (
                <button
                  type="button"
                  onClick={() => setFilterCleared(true)}
                  className="rounded-xl border border-[#DED6C8] bg-[#FAF7F2] px-3 py-1.5 text-[11px] font-bold text-[#3D3830] hover:border-[#B8965A] cursor-pointer"
                >
                  Show All Yogas ({yogas.length})
                </button>
              )}
            </div>
          ) : yogaViewMode === 'table' ? (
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
              caption="Click any row to spotlight on Kundli and inspect 7D lineage proof."
            />
          ) : (
            <div className="space-y-3">
              {filteredYogas.map((y) => {
                const cfgId = String(y.configurationId || '');
                const isSelected = activeSpotlightYogaId === cfgId;
                const qual = classifyQualification(y);
                const covRatio = asNum(y.conditionCoverageRatio);
                const potSlot = asArr(y.vector).find((s) => String(s.dimensionId) === 'YS-D02');
                const potRatio = asNum(potSlot?.scalarValue);
                const cl = clusterByConfigId.get(cfgId);
                const parts = asArr(y.participants);
                const cardAxes: VectorAxisItem[] = asArr(y.vector).map((slot) => ({
                  id: String(slot.dimensionId),
                  label: YS_DIM_LABELS[String(slot.dimensionId)] || String(slot.dimensionId),
                  value: asNum(slot.scalarValue),
                  state: (slot.measurementState as VectorAxisItem['state']) || 'missing',
                  trustCeiling: String(slot.trustCeiling || 'unavailable'),
                  polarity: String(slot.dimensionId) === 'YS-D07' ? 'neutral' : 'support',
                  entityRef: String(y.entityRef),
                }));

                const qualPillCls =
                  qual === 'qualified'
                    ? CI_SEMANTIC_PILLS.supportive
                    : qual === 'negated'
                    ? CI_SEMANTIC_PILLS.constrained
                    : qual === 'indeterminate'
                    ? CI_SEMANTIC_PILLS.neutral
                    : CI_SEMANTIC_PILLS.mixed;

                const qualPillLabel =
                  qual === 'qualified'
                    ? 'Qualified / Active'
                    : qual === 'negated'
                    ? 'Negated / Cancelled'
                    : qual === 'indeterminate'
                    ? 'Indeterminate / Pending'
                    : 'Partial / Modified';

                return (
                  <div
                    key={cfgId}
                    onMouseEnter={() => setHoveredConfigId(cfgId)}
                    onMouseLeave={() => setHoveredConfigId(null)}
                    onClick={() => setSelectedConfigId(cfgId)}
                    className={`rounded-2xl border bg-[#FDFBF7] p-4 space-y-3 text-xs transition-colors cursor-pointer ${
                      isSelected
                        ? 'border-[#B8965A] ring-1 ring-[#B8965A]/45'
                        : 'border-[#DED6C8] hover:border-[#B8965A]/70'
                    }`}
                  >
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <div className="space-y-0.5 min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <h3 className="ci-display text-[18px] font-semibold text-[#3D3830]">
                            {String(y.name)}
                          </h3>
                          <span
                            className={`inline-flex items-center rounded-lg px-2 py-0.5 text-[10.5px] font-semibold ${qualPillCls}`}
                          >
                            {qualPillLabel}
                          </span>
                        </div>
                        <p className="text-[11px] text-[#8B8275] capitalize">
                          {humanize(y.category)} · {humanize(y.purityClass)}
                          {cl ? ` · ${cl.clusterLabel}` : ''}
                        </p>
                      </div>

                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          setSelectedConfigId(cfgId);
                          onInspectEntity(String(y.entityRef));
                        }}
                        className="min-h-[34px] inline-flex items-center gap-1 rounded-xl border border-[#DED6C8] bg-[#FAF7F2] px-2.5 py-1 text-[11px] font-bold text-[#3D3830] hover:border-[#B8965A] cursor-pointer shrink-0"
                      >
                        <span>Proof</span>
                        <ArrowUpRight className="h-3 w-3 text-[#B8965A]" />
                      </button>
                    </div>

                    {(() => {
                      const structText = formatStructuralSignificance(y.structuralSignificance);
                      return structText ? (
                        <p className="text-[#5C5449] leading-relaxed line-clamp-2">
                          {humanizeCopyText(structText, lab)}
                        </p>
                      ) : null;
                    })()}

                    {/* Thick Rounded Coverage & Potency Bars */}
                    <div className="ci-cq-grid-2-compact gap-3">
                      <div className="space-y-1">
                        <div className="flex items-center justify-between text-[11px]">
                          <span className="text-[#8B8275]">Condition Coverage</span>
                          <span className="ci-num tabular-nums font-semibold text-[#3D3830]">
                            {covRatio != null ? `${Math.round(covRatio * 100)}%` : '—'}
                          </span>
                        </div>
                        <div className="h-2.5 rounded-full bg-[#ECE5D9] overflow-hidden">
                          <div
                            className={`h-full rounded-full ${
                              covRatio == null
                                ? 'bg-transparent'
                                : qual === 'negated'
                                ? 'bg-[#9E4438]'
                                : qual === 'conditional'
                                ? 'bg-[#B8965A]'
                                : 'bg-[#2D6A4F]'
                            }`}
                            style={{
                              width:
                                covRatio == null
                                  ? '0%'
                                  : `${Math.min(100, Math.max(4, Math.round(covRatio * 100)))}%`,
                            }}
                          />
                        </div>
                      </div>
                      <div className="space-y-1">
                        <div className="flex items-center justify-between text-[11px]">
                          <span className="text-[#8B8275]">Participant Potency</span>
                          <span className="ci-num tabular-nums font-semibold text-[#3D3830]">
                            {potRatio != null ? `${Math.round(potRatio * 100)}%` : '—'}
                          </span>
                        </div>
                        <div className="h-2.5 rounded-full bg-[#ECE5D9] overflow-hidden">
                          <div
                            className={`h-full rounded-full ${potRatio == null ? 'bg-transparent' : 'bg-[#25221E]'}`}
                            style={{
                              width:
                                potRatio == null
                                  ? '0%'
                                  : `${Math.min(100, Math.max(4, Math.round(potRatio * 100)))}%`,
                            }}
                          />
                        </div>
                      </div>
                    </div>

                    {/* Participants */}
                    {parts.length > 0 && (
                      <div className="flex flex-wrap items-center gap-1.5">
                        {parts.map((p, idx) => {
                          const pName = participantName(p);
                          const cap = planetCapacityMap.get(pName);
                          return (
                            <button
                              key={`${pName}-${idx}`}
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                onInspectEntity(participantEntityRef(p));
                              }}
                              className="inline-flex items-center gap-1 rounded-lg border border-[#DED6C8] bg-[#FAF7F2] px-2 py-0.5 text-[11px] font-bold text-[#3D3830] hover:border-[#B8965A] cursor-pointer"
                            >
                              <span>{pName}</span>
                              {cap && cap.ratio !== null && (
                                <span className="ci-num tabular-nums text-[10px] text-[#8B8275]">
                                  {cap.ratio.toFixed(2)}×
                                </span>
                              )}
                            </button>
                          );
                        })}
                      </div>
                    )}

                    {/* Collapsible Condition Lineage & 7D Vector Accordion */}
                    <div onClick={(e) => e.stopPropagation()}>
                      <BentoAccordion
                        title="Condition Lineage, Qualifiers & 7D Profile"
                        subtitle={`${parts.length} participating bodies · ${humanize(y.qualificationState)}`}
                        badge={
                          cl ? (
                            <span className="ci-num tabular-nums text-[10px] font-semibold text-[#8B6D34]">
                              {cl.clusterLabel}
                            </span>
                          ) : undefined
                        }
                      >
                        <VectorAxisStrip
                          compact
                          axes={cardAxes}
                          isLabMode={lab}
                          onSelectAxis={() => onInspectEntity(String(y.entityRef))}
                        />
                        {(() => {
                          const reinfText = formatReinforcementSummary(y.reinforcementSummary);
                          const residText = formatResidualSummary(y.residualSummary);
                          return reinfText || residText ? (
                            <div className="ci-cq-grid-2-compact gap-2.5 pt-2 border-t border-[#DED6C8]/70">
                              {reinfText && (
                                <div>
                                  <p className="font-semibold text-[#2D6A4F]">Reinforcement</p>
                                  <p className="text-[#5C5449] mt-0.5">
                                    {humanizeCopyText(reinfText, lab)}
                                  </p>
                                </div>
                              )}
                              {residText && (
                                <div>
                                  <p className="font-semibold text-[#3D3830]">Residual Condition</p>
                                  <p className="text-[#5C5449] mt-0.5">
                                    {humanizeCopyText(residText, lab)}
                                  </p>
                                </div>
                              )}
                            </div>
                          ) : null;
                        })()}
                        {configOverlays && (
                          <LabConfigOverlayBadge
                            entry={configOverlays[String(y.entityRef)]}
                            onInspectOar={onInspectEntity}
                          />
                        )}
                      </BentoAccordion>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Right/Anchored: Sticky Kundli Spotlight + Selected Yoga 7D Tearsheet */}
        {(isWideContainer || mobileKundliOpen) && (
          <div className={isWideContainer ? 'space-y-4 ci-cq-sticky-side' : 'space-y-4'}>
            <AnalyticalKundliPanel
              initialLens="yogas-doshas"
              allowedLenses={['yogas-doshas', 'divisional-reinforcement', 'standard']}
              defaultSelectedYogaDoshaId={activeSpotlightYogaId}
              hoveredYogaDoshaId={hoveredConfigId}
              hideInternalYogaDoshaPicker
              compact
              title="Yoga Chart Spotlight"
              onInspectEntity={onInspectEntity}
            />

            {yogas.length > 0 && selectedYoga && (
              <div className="rounded-2xl border border-[#DED6C8] bg-[#FDFBF7] p-4 space-y-3 text-xs">
                <div className="flex flex-wrap items-start justify-between gap-2 border-b border-[#DED6C8] pb-2.5">
                  <div>
                    <p
                      className={`ci-num tabular-nums text-[10.5px] uppercase tracking-wider font-semibold ${
                        classifyQualification(selectedYoga) === 'negated'
                          ? 'text-[#9E4438]'
                          : classifyQualification(selectedYoga) === 'indeterminate'
                          ? 'text-[#8B8275]'
                          : classifyQualification(selectedYoga) === 'conditional'
                          ? 'text-[#8B6D34]'
                          : 'text-[#2D6A4F]'
                      }`}
                    >
                      {classifyQualification(selectedYoga) === 'negated'
                        ? '✕'
                        : classifyQualification(selectedYoga) === 'indeterminate'
                        ? '∅'
                        : '✓'}{' '}
                      {humanize(selectedYoga.category)} · {humanize(selectedYoga.qualificationState)}
                    </p>
                    <h3 className="ci-display text-[18px] font-semibold text-[#3D3830]">
                      {String(selectedYoga.name)}
                    </h3>
                  </div>
                  <button
                    type="button"
                    onClick={() => onInspectEntity(String(selectedYoga.entityRef))}
                    className="min-h-[34px] inline-flex items-center gap-1 rounded-xl border border-[#DED6C8] bg-[#FAF7F2] px-2.5 py-1 text-[11px] font-bold text-[#3D3830] hover:border-[#B8965A] cursor-pointer shrink-0"
                  >
                    <span>Inspect Proof</span>
                    <ArrowUpRight className="h-3 w-3 text-[#B8965A]" />
                  </button>
                </div>

                <VectorAxisStrip
                  compact
                  title={
                    lab
                      ? '7-Dimension Yoga Vector (YS-D01..YS-D07)'
                      : '7-Dimension Yoga Profile'
                  }
                  axes={yogaAxes}
                  isLabMode={lab}
                  onSelectAxis={() => onInspectEntity(String(selectedYoga.entityRef))}
                />
              </div>
            )}
          </div>
        )}
      </div>

      {/* Planet-Participation Overlap Matrix */}
      {buildOverlapMatrix()}

      {rejectedComparisons.length > 0 && (
        <div className="border-t border-b border-[#DED6C8] py-3 flex items-start gap-2.5 text-xs text-[#8B8275]">
          <ShieldAlert className="h-4 w-4 text-[#B8965A] shrink-0 mt-0.5" />
          <span className="min-w-0 flex-1 leading-relaxed">
            {rejectedComparisons.length} cross-scale Yoga/Dosha subtraction comparison blocked automatically to preserve non-subtraction integrity.
          </span>
        </div>
      )}
    </div>
  );
  };

  return (
    <div ref={containerRef} className="ci-cq min-w-0">
      {renderView()}
    </div>
  );
};

export default YogaDoshaWorkspace;
