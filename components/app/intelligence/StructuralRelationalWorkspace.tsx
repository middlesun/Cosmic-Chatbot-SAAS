import React, { useEffect, useMemo, useState } from 'react';
import { ArrowUpRight, RefreshCw, ShieldAlert, ShieldCheck } from 'lucide-react';
import Tooltip from '../Tooltip';
import AnalyticalDataGrid, { BlockedCellValue, type AnalyticalGridColumn } from './AnalyticalDataGrid';
import AvailabilityStateBadge from './AvailabilityStateBadge';
import DependencyFlowView, {
  type DependencyCycleHub,
  type DependencyFlowEdge,
  type DependencyFlowNode,
} from './DependencyFlowView';
import DiscreteHeatMatrix, { type HeatMatrixCell } from './DiscreteHeatMatrix';
import { useIntelligence } from './IntelligenceContext';
import {
  ArchetypeMetadataStrip,
  RelationalTopologyArchetype,
} from './PageArchetypeShells';
import { humanizeCopyText } from './humanizeIntelligence';
import VectorAxisStrip, { type VectorAxisItem } from './VectorAxisStrip';
import {
  formatShortSign,
  JYOTISH_TERM_GLOSSARY,
  type ChartIntelligencePillarId,
  type ChartIntelligenceViewId,
  type IntelligenceViewDef,
  type LegacyIntelligenceRendererViewId,
} from './intelligenceTypes';

type AnyRec = Record<string, unknown>;

function asRec(val: unknown): AnyRec {
  return val && typeof val === 'object' && !Array.isArray(val) ? (val as AnyRec) : {};
}

function asArr<T = AnyRec>(val: unknown): T[] {
  return Array.isArray(val) ? (val as T[]) : [];
}

function humanize(raw: unknown): string {
  return String(raw || 'indeterminate').replace(/_/g, ' ');
}

function cleanEntityLabel(raw: unknown): string {
  return String(raw || '—').replace(/^(planet|house|config|ascendant|domain):/, '');
}

function normalizeEntityRef(raw: unknown, fallbackPrefix = 'planet'): string {
  const s = String(raw || '').trim();
  if (!s) return `${fallbackPrefix}:Ascendant`;
  if (s.includes(':')) return s;
  if (/^H?\d+$/.test(s)) return `house:${s.replace(/^H/, '')}`;
  return `${fallbackPrefix}:${s}`;
}

const JyotishTerm: React.FC<{ term: string; children?: React.ReactNode }> = ({ term, children }) => {
  const def = JYOTISH_TERM_GLOSSARY[term];
  if (!def) return <>{children || term}</>;
  return (
    <Tooltip content={`${term}: ${def}`} placement="top">
      <span className="border-b border-dotted border-[#8B7355]/50 cursor-help">
        {children || term}
      </span>
    </Tooltip>
  );
};

const STRUCTURAL_VIEWS: Array<{ id: ChartIntelligenceViewId; label: string }> = [
  { id: 'dominant-planetary-cores', label: 'Cores, Balance & Patterns' },
  { id: 'criticality-bottlenecks', label: 'Bottlenecks, Backups & Resilience' },
];

const RELATIONAL_VIEWS: Array<{ id: ChartIntelligenceViewId; label: string }> = [
  { id: 'planetary-relationship-matrix', label: 'Maitri & Aspects' },
  { id: 'dispositor-networks', label: 'Dispositors & Stellar' },
  { id: 'influence-footprints', label: '9×12 & 12×12 Matrices' },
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

const CLASSICAL_SEVEN_GRAHAS = [
  'Sun',
  'Moon',
  'Mars',
  'Mercury',
  'Jupiter',
  'Venus',
  'Saturn',
] as const;

const MAITRI_SCORE_LABELS: Record<number, { label: string; short: string; polarity: 'support' | 'neutral' | 'constraint' }> = {
  2: { label: 'Adhi Mitra (Great Friend)', short: '+2', polarity: 'support' },
  1: { label: 'Mitra (Friend)', short: '+1', polarity: 'support' },
  0: { label: 'Sama (Neutral)', short: '0', polarity: 'neutral' },
  [-1]: { label: 'Shatru (Enemy)', short: '−1', polarity: 'constraint' },
  [-2]: { label: 'Adhi Shatru (Bitter Enemy)', short: '−2', polarity: 'constraint' },
};

const CONCENTRATION_SCOPE_TITLES: Record<string, { title: string; subtitle: string }> = {
  dispositional_authority: {
    title: 'Dispositional Authority Concentration',
    subtitle: 'How upstream sign-dispositor dependency concentrates or spreads across planetary basins',
  },
  house_governance: {
    title: 'House Governance Concentration',
    subtitle: 'Distribution of Bhava lordships across Kendra, Trikona, and Dusthana rulers',
  },
  configuration_dependencies: {
    title: 'Configuration Dependency Concentration',
    subtitle: 'Which planets act as recurring anchors across active Yogas & Doshas',
  },
};

const PAI_DIM_LABELS: Record<string, string> = {
  'PA-D01': 'Intrinsic Health',
  'PA-D02': 'Positional Authority',
  'PA-D03': 'Functional Role',
  'PA-D04': 'Dispositional Hub',
  'PA-D05': 'House Governance',
  'PA-D06': 'Configuration Load',
  'PA-D07': 'Aspectual Reach',
  'PA-D08': 'Network Centrality',
  'PA-D09': 'Domain Responsibility',
  'PA-D10': 'Divisional Continuity',
};

export interface StructuralRelationalWorkspaceProps {
  destination?: IntelligenceViewDef;
  viewId: LegacyIntelligenceRendererViewId;
  data: AnyRec;
  onInspectEntity: (ref: string) => void;
  onNavigateView: (pillar: ChartIntelligencePillarId, view: ChartIntelligenceViewId) => void;
}

const StructuralRelationalWorkspace: React.FC<StructuralRelationalWorkspaceProps> = ({
  destination,
  viewId,
  data,
  onInspectEntity,
  onNavigateView,
}) => {
  const { getCachedSlice, loadSlice, isLabMode } = useIntelligence();

  // Ensure structural, dispositors, and planets slices are available seamlessly across all 15 views
  useEffect(() => {
    void loadSlice('structural');
    void loadSlice('dispositors');
    void loadSlice('planets');
  }, [loadSlice]);

  const structuralData = useMemo(() => {
    if (destination?.sliceKey === 'structural') return data;
    return (getCachedSlice('structural')?.data as AnyRec | undefined) || data;
  }, [data, destination?.sliceKey, getCachedSlice]);

  const dispositorsData = useMemo(() => {
    if (destination?.sliceKey === 'dispositors') return data;
    return (getCachedSlice('dispositors')?.data as AnyRec | undefined) || data;
  }, [data, destination?.sliceKey, getCachedSlice]);

  const planetsData = useMemo(() => {
    if (destination?.sliceKey === 'planets') return data;
    return (getCachedSlice('planets')?.data as AnyRec | undefined) || data;
  }, [data, destination?.sliceKey, getCachedSlice]);

  const activeDestId =
    destination?.id ||
    (viewId === 'dispositors' ? 'dispositor-networks' : 'criticality-bottlenecks');

  const isStructuralCategory = destination?.categoryId === 'structural';

  // Interactive local controls
  const [dispositorFrame, setDispositorFrame] = useState<'D1' | 'D9'>('D1');
  const [maitriScope, setMaitriScope] = useState<'classical7' | 'all9'>('classical7');
  const [selectedMaitriPair, setSelectedMaitriPair] = useState<{
    source: string;
    target: string;
  } | null>(null);
  const [aspectFilter, setAspectFilter] = useState<
    'all' | 'special' | 'planet_targets' | 'house_targets'
  >('all');
  const [footprintLayer, setFootprintLayer] = useState<
    'all' | 'occupied' | 'governed' | 'aspected'
  >('all');
  const [selectedFootprintPlanet, setSelectedFootprintPlanet] = useState<string>('Saturn');
  const [selectedHimEdge, setSelectedHimEdge] = useState<AnyRec | null>(null);

  // Extract normalized datasets
  const relSummary = useMemo(() => {
    const dRel = asRec(dispositorsData.relationalSummary);
    const pRel = asRec(planetsData.relationalSummary);
    return Object.keys(dRel).length > 0 ? dRel : pRel;
  }, [dispositorsData.relationalSummary, planetsData.relationalSummary]);

  const d1 = useMemo(() => asRec(dispositorsData.d1Dispositor), [dispositorsData.d1Dispositor]);
  const d9 = useMemo(
    () => asRec(dispositorsData.d9DispositorSummary),
    [dispositorsData.d9DispositorSummary]
  );
  const cores = useMemo(
    () => asArr(structuralData.collectivePlanetaryCores),
    [structuralData.collectivePlanetaryCores]
  );
  const bottlenecks = useMemo(
    () => asArr(structuralData.bottlenecks),
    [structuralData.bottlenecks]
  );
  const criticalityProfile = useMemo(
    () => asArr(structuralData.criticalityProfile),
    [structuralData.criticalityProfile]
  );
  const alternativePathways = useMemo(
    () => asArr(structuralData.alternativePathways),
    [structuralData.alternativePathways]
  );
  const resilienceRecords = useMemo(
    () => asArr(structuralData.resilienceRecords),
    [structuralData.resilienceRecords]
  );
  const emergentPatterns = useMemo(
    () => asArr(structuralData.emergentPatterns),
    [structuralData.emergentPatterns]
  );
  const himSummary = useMemo(
    () => asRec(structuralData.houseInterconnectionSummary),
    [structuralData.houseInterconnectionSummary]
  );

  // AuthorityConcentration accepts both array (live K06) and keyed object (preview fixture)
  const authorityConcentrations = useMemo(() => {
    const raw = structuralData.authorityConcentration;
    if (Array.isArray(raw)) return raw.map(asRec);
    if (raw && typeof raw === 'object') return Object.values(raw as AnyRec).map(asRec);
    return [];
  }, [structuralData.authorityConcentration]);

  // Quick Category Navigation Bar (kept separated between Structural & Relational)
  const quickNavBar = (
    <div className="rounded-2xl border border-[#DED6C8] bg-[#FDFBF7] px-3.5 py-2.5 flex flex-wrap items-center justify-between gap-2">
      <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5 sm:pb-0">
        <span className="font-['DM_Sans','Plus_Jakarta_Sans',sans-serif] text-[10.5px] font-semibold uppercase tracking-wider text-[#716B60] pr-1 whitespace-nowrap">
          {isStructuralCategory ? 'Structural:' : 'Relational:'}
        </span>
        {(isStructuralCategory ? STRUCTURAL_VIEWS : RELATIONAL_VIEWS).map((v) => {
          const canonicalActiveId =
            activeDestId === 'structural-authority' ||
            activeDestId === 'dependency-concentration' ||
            activeDestId === 'emergent-chart-patterns'
              ? 'dominant-planetary-cores'
              : activeDestId === 'alternative-pathways' ||
                activeDestId === 'structural-resilience' ||
                activeDestId === 'structural-experiments'
              ? 'criticality-bottlenecks'
              : activeDestId === 'aspect-intelligence'
              ? 'planetary-relationship-matrix'
              : activeDestId === 'dependency-chains' ||
                activeDestId === 'stellar-lord-dependencies'
              ? 'dispositor-networks'
              : activeDestId === 'cross-house-relationships'
              ? 'influence-footprints'
              : activeDestId;
          const active = v.id === canonicalActiveId;
          const targetPillar: ChartIntelligencePillarId = isStructuralCategory
            ? 'structural'
            : 'relational';
          return (
            <button
              key={v.id}
              type="button"
              onClick={() => onNavigateView(targetPillar, v.id)}
              className={`rounded-lg px-2.5 py-1.5 text-[12px] font-medium whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                active
                  ? 'bg-[#37342E] text-[#F7F4EE]'
                  : 'text-[#716B60] hover:bg-[#EBE5DA] hover:text-[#302E29]'
              }`}
            >
              {v.label}
            </button>
          );
        })}
      </div>
      <span className="font-['DM_Sans','Plus_Jakarta_Sans',sans-serif] text-[11px] font-medium text-[#716B60] whitespace-nowrap shrink-0">
        Independent Axes · Non-Collapsed
      </span>
    </div>
  );

  // ═══════════════════════════════════════════════════════════════════════════
  // 1. DOMINANT PLANETARY CORES, CHART BALANCE, AUTHORITY & PATTERNS
  // ═══════════════════════════════════════════════════════════════════════════
  if (
    activeDestId === 'dominant-planetary-cores' ||
    activeDestId === 'structural-authority' ||
    activeDestId === 'dependency-concentration' ||
    activeDestId === 'emergent-chart-patterns'
  ) {
    const coreNodes: DependencyFlowNode[] = [];
    const seenNode = new Set<string>();
    const coreEdges: DependencyFlowEdge[] = [];

    cores.forEach((core, idx) => {
      const members = asArr<string>(core.memberEntities);
      const inbound = asArr<string>(core.externalInboundDependents);
      const internalEdges = asArr(core.internalCycleEdges);

      members.forEach((m) => {
        const lbl = cleanEntityLabel(m);
        if (!seenNode.has(lbl)) {
          seenNode.add(lbl);
          coreNodes.push({
            id: lbl,
            label: lbl,
            tier: 0,
            entityRef: normalizeEntityRef(m),
            isCycleMember: internalEdges.length > 0,
            isTerminal: internalEdges.length === 0,
            hasDisjointBackup: members.length === 1,
            note: humanizeCopyText(String(core.conditionSummary || `Core Basin ${idx + 1}`), isLabMode),
          });
        }
      });

      internalEdges.forEach((edge) => {
        const fromId = cleanEntityLabel(edge.fromEntityId);
        const toId = cleanEntityLabel(edge.toEntityId);
        if (fromId !== toId) {
          coreEdges.push({ fromId, toId, kind: 'mutual' });
        }
      });

      inbound.forEach((ext) => {
        const extLbl = cleanEntityLabel(ext);
        if (!seenNode.has(extLbl)) {
          seenNode.add(extLbl);
          coreNodes.push({
            id: extLbl,
            label: extLbl,
            tier: 1,
            entityRef: normalizeEntityRef(ext),
            note: `Feeds into ${members.map(cleanEntityLabel).join('–')} core`,
          });
        }
        if (members[0]) {
          coreEdges.push({
            fromId: extLbl,
            toId: cleanEntityLabel(members[0]),
            kind: 'primary',
          });
        }
      });
    });

    const coreCycles: DependencyCycleHub[] = cores
      .filter((c) => asArr(c.memberEntities).length > 1)
      .map((c, idx) => ({
        id: String(c.coreId || `core-${idx}`),
        label: humanize(c.coreType || 'Cycle Core'),
        members: asArr<string>(c.memberEntities).map(cleanEntityLabel),
      }));

    const structProfile = asRec(structuralData.chartStructureProfile);
    const spElements = asRec(structProfile.elements);
    const spModalities = asRec(structProfile.modalities);
    const spAngularity = asRec(structProfile.angularity);
    const spHemispheres = asRec(structProfile.hemispheres);
    const spSect = asRec(structProfile.sect);
    const spRobust = asRec(structProfile.robustnessMultiFactor);
    const spRobustCounts = asRec(spRobust.robustCoreCounts);

    const d1Dci = typeof d1.dci === 'number' ? d1.dci : null;
    const d9Dci = typeof d9.dci === 'number' ? d9.dci : null;
    const selfDisposited = asArr<string>(d1.selfDispositedEntities);
    const terminalBasins = asArr(d1.terminalBasins);

    const activePatterns = emergentPatterns.filter((p) => Boolean(p.active ?? true));
    const inactivePatterns = emergentPatterns.filter((p) => p.active === false);

    const allGrahas = [
      ...asArr(planetsData.classicalPlanets),
      ...asArr(planetsData.lunarNodes),
    ];

    return (
      <div className="space-y-5">
        {quickNavBar}
        <RelationalTopologyArchetype
          summaryStrip={
            <div className="rounded-2xl border border-[#DED6C8] bg-[#FDFBF7] px-4 py-3">
              <ArchetypeMetadataStrip
                className="border-b-0 pb-0"
                items={[
                  { label: 'Collective Cores', value: `${cores.length}`, mono: true },
                  {
                    label: 'Cycle Hubs',
                    value: `${coreCycles.length}`,
                    mono: true,
                    tone: 'info',
                  },
                  {
                    label: 'Active Patterns',
                    value: `${activePatterns.length}`,
                    mono: true,
                  },
                  {
                    label: 'Identity Rule',
                    value: 'Individual Graha metrics preserved (no recursive amplification)',
                  },
                ]}
              />
            </div>
          }
          graph={
            <DependencyFlowView
              title={
                isLabMode
                  ? 'Dominant Planetary Cores & Tarjan Basin Architecture'
                  : 'Dominant Planetary Cores & Dispositor Basins'
              }
              subtitle="Highlights self-disposited sinks and closed dispositor loops alongside inbound feeders."
              nodes={coreNodes}
              edges={coreEdges.length > 0 ? coreEdges : undefined}
              cycles={coreCycles}
              onSelectEntity={onInspectEntity}
            />
          }
          secondary={
            <div className="space-y-5">
              {/* Collective Cores Cards */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {cores.length === 0 ? (
                  <div className="rounded-2xl border border-[#DED6C8] bg-[#FDFBF7] p-5 text-xs text-[#716B60]">
                    {isLabMode
                      ? 'No multi-planet Tarjan core or self-disposited anchor recorded in this snapshot.'
                      : 'No multi-planet mutual cycle or self-disposited anchor recorded in this chart.'}
                  </div>
                ) : (
                  cores.map((c, idx) => {
                    const members = asArr<string>(c.memberEntities);
                    const inbound = asArr<string>(c.externalInboundDependents);
                    return (
                      <div
                        key={String(c.coreId || idx)}
                        className="rounded-2xl border border-[#DED6C8] bg-[#FDFBF7] p-5 space-y-3"
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div>
                            <p className="font-['DM_Sans','Plus_Jakarta_Sans',sans-serif] text-[10.5px] uppercase tracking-wider text-[#8D829F]">
                              {isLabMode
                                ? `${humanize(c.coreType)} · ${String(c.sccId || c.coreId)}`
                                : humanize(c.coreType)}
                            </p>
                            <h3 className="mt-0.5 ci-display text-[18px] font-semibold text-[#302E29]">
                              {members.map(cleanEntityLabel).join(' ⇄ ')}
                            </h3>
                          </div>
                          <span className="inline-flex items-center gap-1 rounded-md border border-[#477D64]/30 bg-[#477D64]/10 px-2 py-0.5 text-[11px] font-medium text-[#477D64] shrink-0">
                            ✓ {members.length > 1 ? 'Closed Cycle' : 'Terminal Sink'}
                          </span>
                        </div>
                        <p className="text-xs text-[#716B60] leading-relaxed">
                          {humanizeCopyText(String(c.conditionSummary || ''), isLabMode)}
                        </p>
                        <div className="flex flex-wrap items-center gap-1.5 pt-1 text-xs">
                          {members.map((m) => (
                            <button
                              key={m}
                              type="button"
                              onClick={() => onInspectEntity(normalizeEntityRef(m))}
                              className="rounded-lg border border-[#DED6C8] bg-[#F7F4EE] px-2.5 py-1 font-medium text-[#302E29] hover:border-[#A68B5E] cursor-pointer"
                            >
                              {cleanEntityLabel(m)} ↗
                            </button>
                          ))}
                          {inbound.length > 0 && (
                            <span className="ml-1 text-[11px] text-[#716B60]">
                              Inbound feeders: {inbound.map(cleanEntityLabel).join(', ')}
                            </span>
                          )}
                        </div>
                      </div>
                    );
                  })
                )}
              </div>

              {/* Chart Structural Balance Profile (Elements, Modalities, Angularity, Hemispheres, Sect & Multi-Factor Robustness) */}
              {Object.keys(structProfile).length > 0 && (
                <div className="rounded-2xl border border-[#DED6C8] bg-[#FDFBF7] p-5 space-y-4 text-xs">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <h2 className="ci-display text-[18px] font-semibold text-[#302E29]">
                        Chart Structural Balance, Angularity &amp; Sect Profile
                      </h2>
                      <p className="text-xs text-[#716B60]">
                        Elemental temperament, sign modalities, house cadence, hemisphere weight, and day/night sect kept uncollapsed.
                      </p>
                    </div>
                    {structProfile.lagnaElement && (
                      <span className="font-['DM_Sans','Plus_Jakarta_Sans',sans-serif] text-[11px] font-medium text-[#A68B5E] capitalize">
                        Lagna: {String(structProfile.lagnaElement)} · {String(structProfile.lagnaModality || '—')}
                      </span>
                    )}
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-3.5">
                    {/* Elements */}
                    <div className="rounded-2xl border border-[#DED6C8] bg-[#F7F4EE] p-4 space-y-2.5">
                      <p className="text-[11px] font-semibold uppercase tracking-wider text-[#A68B5E]">
                        Elements (Tattvas)
                      </p>
                      <div className="space-y-2">
                        {(['fire', 'earth', 'air', 'water'] as const).map((el) => {
                          const rec = asRec(spElements[el]);
                          const count = Number(rec.count ?? 0);
                          const pls = asArr<string>(rec.planets);
                          return (
                            <div key={el} className="space-y-1">
                              <div className="flex items-center justify-between">
                                <span className="font-medium capitalize text-[#302E29]">{el}</span>
                                <span className="font-['DM_Sans','Plus_Jakarta_Sans',sans-serif] tabular-nums font-semibold text-[#302E29]">
                                  {count}
                                </span>
                              </div>
                              {pls.length > 0 && (
                                <div className="flex flex-wrap gap-1">
                                  {pls.map((pl) => (
                                    <button
                                      key={pl}
                                      type="button"
                                      onClick={() => onInspectEntity(`planet:${pl}`)}
                                      className="rounded border border-[#DED6C8] bg-[#FDFBF7] px-1.5 py-0.5 text-[10.5px] text-[#302E29] hover:border-[#A68B5E] cursor-pointer"
                                    >
                                      {pl}
                                    </button>
                                  ))}
                                </div>
                              )}
                            </div>
                          );
                        })}
                      </div>
                    </div>

                    {/* Modalities */}
                    <div className="rounded-2xl border border-[#DED6C8] bg-[#F7F4EE] p-4 space-y-2.5">
                      <p className="text-[11px] font-semibold uppercase tracking-wider text-[#A68B5E]">
                        Modalities (Gunas)
                      </p>
                      <div className="space-y-2">
                        {(
                          [
                            { key: 'movable', label: 'Chara (Movable)' },
                            { key: 'fixed', label: 'Sthira (Fixed)' },
                            { key: 'dual', label: 'Dvisvabhava (Dual)' },
                          ] as const
                        ).map((mod) => {
                          const rec = asRec(spModalities[mod.key]);
                          const count = Number(rec.count ?? 0);
                          const pls = asArr<string>(rec.planets);
                          return (
                            <div key={mod.key} className="space-y-1">
                              <div className="flex items-center justify-between">
                                <span className="font-medium text-[#302E29]">{mod.label}</span>
                                <span className="font-['DM_Sans','Plus_Jakarta_Sans',sans-serif] tabular-nums font-semibold text-[#302E29]">
                                  {count}
                                </span>
                              </div>
                              {pls.length > 0 && (
                                <div className="flex flex-wrap gap-1">
                                  {pls.map((pl) => (
                                    <button
                                      key={pl}
                                      type="button"
                                      onClick={() => onInspectEntity(`planet:${pl}`)}
                                      className="rounded border border-[#DED6C8] bg-[#FDFBF7] px-1.5 py-0.5 text-[10.5px] text-[#302E29] hover:border-[#A68B5E] cursor-pointer"
                                    >
                                      {pl}
                                    </button>
                                  ))}
                                </div>
                              )}
                            </div>
                          );
                        })}
                      </div>
                    </div>

                    {/* Angularity */}
                    <div className="rounded-2xl border border-[#DED6C8] bg-[#F7F4EE] p-4 space-y-2.5">
                      <p className="text-[11px] font-semibold uppercase tracking-wider text-[#A68B5E]">
                        House Angularity
                      </p>
                      <div className="space-y-2">
                        {(
                          [
                            { key: 'kendra', label: 'Kendra (1,4,7,10)' },
                            { key: 'panapara', label: 'Panapara (2,5,8,11)' },
                            { key: 'apoklima', label: 'Apoklima (3,6,9,12)' },
                          ] as const
                        ).map((ang) => {
                          const rec = asRec(spAngularity[ang.key]);
                          const count = Number(rec.count ?? spAngularity[`${ang.key}Count`] ?? 0);
                          const pls = asArr<string>(rec.planets);
                          return (
                            <div key={ang.key} className="space-y-1">
                              <div className="flex items-center justify-between">
                                <span className="font-medium text-[#302E29]">{ang.label}</span>
                                <span className="font-['DM_Sans','Plus_Jakarta_Sans',sans-serif] tabular-nums font-semibold text-[#302E29]">
                                  {count}
                                </span>
                              </div>
                              {pls.length > 0 && (
                                <div className="flex flex-wrap gap-1">
                                  {pls.map((pl) => (
                                    <button
                                      key={pl}
                                      type="button"
                                      onClick={() => onInspectEntity(`planet:${pl}`)}
                                      className="rounded border border-[#DED6C8] bg-[#FDFBF7] px-1.5 py-0.5 text-[10.5px] text-[#302E29] hover:border-[#A68B5E] cursor-pointer"
                                    >
                                      {pl}
                                    </button>
                                  ))}
                                </div>
                              )}
                            </div>
                          );
                        })}
                      </div>
                    </div>

                    {/* Hemispheres & Sect */}
                    <div className="rounded-2xl border border-[#DED6C8] bg-[#F7F4EE] p-4 space-y-2.5">
                      <p className="text-[11px] font-semibold uppercase tracking-wider text-[#A68B5E]">
                        Hemispheres &amp; Sect
                      </p>
                      <div className="space-y-1.5 font-['DM_Sans','Plus_Jakarta_Sans',sans-serif] tabular-nums">
                        <div className="flex justify-between">
                          <span className="text-[#716B60]">East (H10–H3) / West:</span>
                          <strong className="text-[#302E29]">
                            {Number(asRec(spHemispheres.easternH10ToH3).count ?? spHemispheres.easternCount ?? 0)} /{' '}
                            {Number(asRec(spHemispheres.westernH4ToH9).count ?? spHemispheres.westernCount ?? 0)}
                          </strong>
                        </div>
                        <div className="flex justify-between">
                          <span className="text-[#716B60]">Upper (H7–12) / Lower:</span>
                          <strong className="text-[#302E29]">
                            {Number(asRec(spHemispheres.upperHorizonH7ToH12).count ?? spHemispheres.upperCount ?? 0)} /{' '}
                            {Number(asRec(spHemispheres.lowerHorizonH1ToH6).count ?? spHemispheres.lowerCount ?? 0)}
                          </strong>
                        </div>
                      </div>
                      <div className="border-t border-[#DED6C8] pt-2 space-y-1">
                        <p className="font-semibold text-[#302E29] capitalize">
                          Sect: {humanize(spSect.chartSect || 'evaluated')} (Sun H{String(spSect.sunHouse ?? '—')})
                        </p>
                        <p className="text-[11px] text-[#716B60]">
                          Robust core: {String(spRobustCounts.robustFindingsCount ?? 0)} stable ·{' '}
                          {String(spRobust.redundancyPathwaysCount ?? 0)} backup paths
                        </p>
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {/* Dependency Concentration (Herfindahl C = Σpᵢ²) */}
              <div className="space-y-3">
                <div className="rounded-2xl border border-[#DED6C8] bg-[#EBE5DA]/60 px-4 py-3 text-xs text-[#302E29] flex items-start gap-2.5">
                  <ShieldAlert className="h-4 w-4 text-[#A68B5E] shrink-0 mt-0.5" />
                  <span className="min-w-0 flex-1 leading-relaxed">
                    {isLabMode ? (
                      <>
                        <strong className="font-semibold">Concentration Neutrality Enforced:</strong>{' '}
                        Herfindahl concentration{' '}
                        <code className="font-['DM_Sans','Plus_Jakarta_Sans',sans-serif] font-semibold">
                          C = Σpᵢ²
                        </code>{' '}
                        and effective hub counts describe how distributed or focused chart dependencies are—neither centralized nor distributed charts are inherently "better" or "worse".
                      </>
                    ) : (
                      <>
                        <strong className="font-semibold">Neutral Concentration View:</strong>{' '}
                        Concentration metrics show whether planetary rulerships gather around a few hubs or spread evenly across your chart—neither pattern is inherently "better" or "worse".
                      </>
                    )}
                  </span>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <div className="rounded-2xl border border-[#DED6C8] bg-[#FDFBF7] p-5 flex flex-col justify-between gap-2.5">
                    <div className="space-y-2">
                      <p className="text-[11px] font-medium uppercase tracking-wider text-[#716B60] leading-snug">
                        {isLabMode ? 'D1 Dependency Concentration (DCI)' : 'D1 Dispositor Concentration'}
                      </p>
                      <p className="font-['DM_Sans','Plus_Jakarta_Sans',sans-serif] tabular-nums text-[28px] leading-none font-semibold tracking-tight text-[#302E29]">
                        {d1Dci != null ? d1Dci.toFixed(2) : 'Unavailable'}
                      </p>
                    </div>
                    <p className="text-xs text-[#716B60] leading-relaxed">
                      {d1.hasSingleFinalDispositor
                        ? `Anchored by single final dispositor (${cleanEntityLabel(d1.singleFinalDispositorEntityId)})`
                        : `Distributed across ${terminalBasins.length || 'multiple'} terminal basins`}
                    </p>
                  </div>

                  <div className="rounded-2xl border border-[#DED6C8] bg-[#FDFBF7] p-5 flex flex-col justify-between gap-2.5">
                    <div className="space-y-2">
                      <p className="text-[11px] font-medium uppercase tracking-wider text-[#716B60] leading-snug">
                        D9 Navamsa Concentration
                      </p>
                      <p className="font-['DM_Sans','Plus_Jakarta_Sans',sans-serif] tabular-nums text-[28px] leading-none font-semibold tracking-tight text-[#302E29]">
                        {d9Dci != null ? d9Dci.toFixed(2) : 'Unavailable'}
                      </p>
                    </div>
                    <p className="text-xs text-[#716B60] leading-relaxed">
                      {d9.hasSingleFinalDispositor
                        ? `D9 final dispositor: ${cleanEntityLabel(d9.singleFinalDispositorEntityId)}`
                        : 'D9 dependencies spread across multiple hubs'}
                    </p>
                  </div>

                  <div className="rounded-2xl border border-[#DED6C8] bg-[#FDFBF7] p-5 flex flex-col justify-between gap-2.5">
                    <div className="space-y-2">
                      <p className="text-[11px] font-medium uppercase tracking-wider text-[#716B60] leading-snug">
                        Self-Disposited Planets
                      </p>
                      <p className="font-['DM_Sans','Plus_Jakarta_Sans',sans-serif] tabular-nums text-[28px] leading-none font-semibold tracking-tight text-[#302E29]">
                        {selfDisposited.length}
                      </p>
                    </div>
                    <p className="text-xs text-[#716B60] leading-relaxed">
                      {selfDisposited.length > 0
                        ? selfDisposited.map(cleanEntityLabel).join(', ')
                        : 'No classical self-disposited Swakshetra anchors'}
                    </p>
                  </div>
                </div>
              </div>

              {/* Governing Authority Distribution Across Structural Scopes */}
              {authorityConcentrations.length > 0 && (
                <div className="rounded-2xl border border-[#DED6C8] bg-[#FDFBF7] p-5 space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <h2 className="ci-display text-[18px] font-semibold text-[#302E29]">
                        Governing Authority Distribution Across Structural Scopes
                      </h2>
                      <p className="text-xs text-[#716B60]">
                        Dispositional hubs, house lordship weight, and configuration anchors kept separate from intrinsic health.
                      </p>
                    </div>
                    <span className="font-['DM_Sans','Plus_Jakarta_Sans',sans-serif] text-[11px] text-[#8D829F]">
                      Structural Importance
                    </span>
                  </div>

                  <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                    {authorityConcentrations.map((scopeRec) => {
                      const scopeKey = String(scopeRec.scope || 'dispositional_authority');
                      const meta = CONCENTRATION_SCOPE_TITLES[scopeKey] || {
                        title: humanize(scopeKey),
                        subtitle: 'Structural authority distribution',
                      };
                      const shares = asArr(scopeRec.shares);
                      const topHubs = asArr<string>(scopeRec.topHubEntityIds);
                      const cVal =
                        typeof scopeRec.herfindahlConcentrationC === 'number'
                          ? scopeRec.herfindahlConcentrationC
                          : null;

                      return (
                        <div
                          key={scopeKey}
                          className="rounded-2xl border border-[#DED6C8] bg-[#F7F4EE] p-4 space-y-3"
                        >
                          <div className="flex items-start justify-between gap-2">
                            <div>
                              <h3 className="ci-display text-[15px] font-semibold text-[#302E29]">
                                {meta.title}
                              </h3>
                              <p className="text-[11px] text-[#716B60]">{meta.subtitle}</p>
                            </div>
                            <span className="font-['DM_Sans','Plus_Jakarta_Sans',sans-serif] tabular-nums text-[11px] text-[#302E29] shrink-0">
                              {typeof scopeRec.effectiveHubsCount === 'number'
                                ? `${scopeRec.effectiveHubsCount.toFixed(1)} hubs`
                                : ''}
                              {cVal != null ? ` · C=${cVal.toFixed(2)}` : ''}
                            </span>
                          </div>

                          <div className="space-y-2">
                            {shares.slice(0, 6).map((sh) => {
                              const pct = Math.round(Number(sh.share ?? 0) * 100);
                              return (
                                <button
                                  key={String(sh.entityId)}
                                  type="button"
                                  onClick={() => onInspectEntity(normalizeEntityRef(sh.entityId))}
                                  className="w-full text-left space-y-1 group cursor-pointer"
                                >
                                  <div className="flex items-center justify-between text-xs">
                                    <span className="font-medium text-[#302E29] group-hover:text-[#A68B5E]">
                                      {String(sh.label || cleanEntityLabel(sh.entityId))}
                                    </span>
                                    <span className="font-['DM_Sans','Plus_Jakarta_Sans',sans-serif] tabular-nums text-[#716B60]">
                                      {pct}% ({String(sh.rawCount ?? 0)})
                                    </span>
                                  </div>
                                  <div className="h-2 w-full rounded-full bg-[#DED6C8]/75 overflow-hidden">
                                    <div
                                      className="h-full rounded-full bg-[#8D829F] transition-all"
                                      style={{ width: `${Math.min(100, Math.max(4, pct))}%` }}
                                    />
                                  </div>
                                </button>
                              );
                            })}
                          </div>

                          {topHubs.length > 0 && (
                            <div className="flex flex-wrap items-center gap-1.5 border-t border-[#DED6C8] pt-2.5 text-[11px]">
                              <span className="text-[#716B60]">Top hubs:</span>
                              {topHubs.map((hub) => (
                                <button
                                  key={hub}
                                  type="button"
                                  onClick={() => onInspectEntity(normalizeEntityRef(hub))}
                                  className="rounded-lg border border-[#DED6C8] bg-[#FDFBF7] px-2 py-0.5 font-medium text-[#302E29] hover:border-[#8D829F] cursor-pointer"
                                >
                                  {cleanEntityLabel(hub)}
                                </button>
                              ))}
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* Emergent Topological Chart Patterns */}
              {emergentPatterns.length > 0 && (
                <div className="rounded-2xl border border-[#DED6C8] bg-[#FDFBF7] p-5 space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <h2 className="ci-display text-[18px] font-semibold text-[#302E29]">
                        Emergent Topological Chart Patterns ({activePatterns.length} Active)
                      </h2>
                      <p className="text-xs text-[#716B60]">
                        Whole-chart architectural descriptors derived non-exclusively from dependency, divisional, and house clustering.
                      </p>
                    </div>
                    <span className="font-['DM_Sans','Plus_Jakarta_Sans',sans-serif] text-[11px] text-[#716B60]">
                      Non-predictive descriptors
                    </span>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
                    {activePatterns.map((p, idx) => {
                      const entities = asArr<string>(p.primaryEntities);
                      return (
                        <div
                          key={String(p.patternId || idx)}
                          className="rounded-2xl border border-[#A68B5E]/45 bg-[#F7F4EE] p-4 space-y-2.5 text-xs"
                        >
                          <div className="flex items-center justify-between gap-2">
                            <h3 className="ci-display text-[16px] font-semibold text-[#302E29]">
                              <span className="mr-1.5 text-[#477D64]">✓</span>
                              {String(p.label || p.patternId)}
                            </h3>
                            <span className="font-['DM_Sans','Plus_Jakarta_Sans',sans-serif] text-[10.5px] text-[#477D64]">
                              ACTIVE
                            </span>
                          </div>
                          <p className="text-[#302E29] leading-relaxed">
                            {humanizeCopyText(String(p.evidenceSummary || p.summary || ''), isLabMode)}
                          </p>
                          {entities.length > 0 && (
                            <div className="flex flex-wrap gap-1.5 pt-1">
                              {entities.map((ent) => (
                                <button
                                  key={ent}
                                  type="button"
                                  onClick={() => onInspectEntity(normalizeEntityRef(ent))}
                                  className="rounded-lg border border-[#DED6C8] bg-[#FDFBF7] px-2 py-0.5 font-medium text-[#302E29] hover:border-[#A68B5E] cursor-pointer"
                                >
                                  {cleanEntityLabel(ent)} ↗
                                </button>
                              ))}
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>

                  {inactivePatterns.length > 0 && (
                    <div className="border-t border-[#DED6C8] pt-4 space-y-2.5">
                      <p className="text-[11px] font-semibold uppercase tracking-wider text-[#716B60]">
                        Evaluated Non-Triggered Patterns ({inactivePatterns.length})
                      </p>
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5 text-xs">
                        {inactivePatterns.map((p, idx) => (
                          <div
                            key={String(p.patternId || idx)}
                            className="rounded-xl border border-[#DED6C8] bg-[#FDFBF7] p-3 text-[#716B60]"
                          >
                            <p className="font-medium text-[#302E29]">
                              · {String(p.label || humanize(p.patternId))}
                            </p>
                            <p className="mt-0.5 leading-snug">
                              {humanizeCopyText(String(p.evidenceSummary || ''), isLabMode)}
                            </p>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              )}

              {/* 10D PAI Vectors for All Grahas */}
              {allGrahas.length > 0 && (
                <div className="rounded-2xl border border-[#DED6C8] bg-[#FDFBF7] p-5 space-y-4">
                  <h3 className="ci-display text-[17px] font-semibold text-[#302E29]">
                    {isLabMode ? '10D Planetary Authority Vectors (PAI)' : 'Planetary Authority Profiles'}
                  </h3>
                  <div className="grid grid-cols-1 lg:grid-cols-2 gap-3.5">
                    {allGrahas.map((p) => (
                      <div
                        key={String(p.entityRef)}
                        className="rounded-xl border border-[#DED6C8] bg-[#F7F4EE] p-3.5 space-y-2"
                      >
                        <div className="flex items-center justify-between text-xs">
                          <button
                            type="button"
                            onClick={() => onInspectEntity(String(p.entityRef))}
                            className="ci-display text-[14px] font-semibold text-[#302E29] hover:text-[#A68B5E] cursor-pointer"
                          >
                            {String(p.planet)} ↗
                          </button>
                          <span className="text-[11px] text-[#716B60]">
                            {p.kind === 'lunar_node' ? 'Lunar Node' : 'Classical Graha'}
                          </span>
                        </div>
                        <VectorAxisStrip
                          compact
                          isLabMode={isLabMode}
                          axes={asArr(p.paiVector).map((slot) => ({
                            id: String(slot.dimensionId),
                            label:
                              PAI_DIM_LABELS[String(slot.dimensionId)] ||
                              String(slot.symbol || slot.dimensionId),
                            value: typeof slot.scalarValue === 'number' ? slot.scalarValue : null,
                            state: (slot.measurementState as VectorAxisItem['state']) || 'measured',
                            polarity: 'structural',
                          }))}
                          onSelectAxis={() => onInspectEntity(String(p.entityRef))}
                        />
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          }
        />
      </div>
    );
  }

  // ═══════════════════════════════════════════════════════════════════════════
  // 2. CRITICALITY, BOTTLENECKS, BACKUPS & STRUCTURAL RESILIENCE
  // ═══════════════════════════════════════════════════════════════════════════
  if (
    activeDestId === 'criticality-bottlenecks' ||
    activeDestId === 'alternative-pathways' ||
    activeDestId === 'structural-resilience' ||
    activeDestId === 'structural-experiments'
  ) {
    const critColumns: AnalyticalGridColumn<AnyRec>[] = [
      {
        key: 'target',
        label: 'Critical Hub',
        sticky: true,
        sortValue: (r) => cleanEntityLabel(r.criticalTargetEntityId),
        render: (r) => (
          <span className="font-semibold text-[#302E29]">
            {cleanEntityLabel(r.criticalTargetEntityId)}
            {Boolean(r.isMandatoryDominator) && (
              <span className="ml-1.5 text-[10.5px] text-[#A65349]">▲ Mandatory</span>
            )}
          </span>
        ),
      },
      {
        key: 'subject',
        label: 'Subject Scope',
        sortValue: (r) => cleanEntityLabel(r.subjectEntityId),
        render: (r) => cleanEntityLabel(r.subjectEntityId),
      },
      {
        key: 'class',
        label: 'Class',
        render: (r) => <span className="capitalize">{humanize(r.dependencyClass)}</span>,
      },
      {
        key: 'drop',
        label: 'Counterfactual Drop',
        align: 'right',
        numeric: true,
        sortValue: (r) => Number(r.counterfactualReachabilityDrop ?? 0),
        render: (r) => (
          <span className="font-['DM_Sans','Plus_Jakarta_Sans',sans-serif] tabular-nums text-[#A65349]">
            {String(r.baselineReachableCount ?? 0)} → {String(r.constrainedReachableCount ?? 0)} (−
            {String(r.counterfactualReachabilityDrop ?? 0)})
          </span>
        ),
      },
      {
        key: 'backups',
        label: 'Disjoint Backups',
        align: 'right',
        numeric: true,
        sortValue: (r) => Number(r.alternativeDisjointPaths ?? 0),
        render: (r) => (
          <span className="font-['DM_Sans','Plus_Jakarta_Sans',sans-serif] tabular-nums text-[#477D64]">
            {String(r.alternativeDisjointPaths ?? 0)} routes
          </span>
        ),
      },
      {
        key: 'affected',
        label: 'Affected Downstream',
        render: (r) =>
          asArr<string>(r.affectedDownstreamEntities).map(cleanEntityLabel).join(', ') || '—',
      },
    ];

    const bnNodes: DependencyFlowNode[] = [
      ...cores.map((c, idx) => {
        const members = asArr<string>(c.memberEntities);
        const label =
          members.length > 0 ? members.map(cleanEntityLabel).join(' ↔ ') : `Core ${idx + 1}`;
        return {
          id: String(c.coreId || `core-${idx}`),
          label,
          tier: 0,
          entityRef: normalizeEntityRef(members[0] || 'ascendant:Ascendant'),
          hasDisjointBackup: true,
          note: String(c.conditionSummary || 'Collective core basin'),
        };
      }),
      ...bottlenecks.map((b, idx) => {
        const target = cleanEntityLabel(b.targetEntityId || b.limitingNodeEntityId || `BN ${idx + 1}`);
        return {
          id: String(b.bottleneckId || `bn-${idx}`),
          label: target,
          tier: 1,
          entityRef: normalizeEntityRef(b.limitingNodeEntityId || b.targetEntityId),
          isBottleneck: true,
          note: String(b.limitingFactor || 'Single-point structural bottleneck'),
        };
      }),
    ];

    return (
      <div className="space-y-5">
        {quickNavBar}
        <div className="grid grid-cols-1 sm:grid-cols-4 gap-3.5">
          <div className="rounded-2xl border border-[#DED6C8] bg-[#FDFBF7] p-4">
            <p className="text-[11px] uppercase tracking-wider text-[#716B60]">
              Single-Point Bottlenecks (▲)
            </p>
            <p className="mt-1 ci-display text-[26px] font-semibold text-[#A65349] tabular-nums">
              {bottlenecks.length}
            </p>
          </div>
          <div className="rounded-2xl border border-[#DED6C8] bg-[#FDFBF7] p-4">
            <p className="text-[11px] uppercase tracking-wider text-[#716B60]">
              Criticality Probes
            </p>
            <p className="mt-1 ci-display text-[26px] font-semibold text-[#302E29] tabular-nums">
              {criticalityProfile.length}
            </p>
          </div>
          <div className="rounded-2xl border border-[#DED6C8] bg-[#FDFBF7] p-4">
            <p className="text-[11px] uppercase tracking-wider text-[#716B60]">
              Independent Backup Routes (✓)
            </p>
            <p className="mt-1 ci-display text-[26px] font-semibold text-[#477D64] tabular-nums">
              {alternativePathways.length}
            </p>
          </div>
          <div className="rounded-2xl border border-[#DED6C8] bg-[#FDFBF7] p-4">
            <p className="text-[11px] uppercase tracking-wider text-[#716B60]">
              Resilience Domains
            </p>
            <p className="mt-1 ci-display text-[26px] font-semibold text-[#302E29] tabular-nums">
              {resilienceRecords.length}
            </p>
          </div>
        </div>

        {bottlenecks.length > 0 && (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            {bottlenecks.map((bn, idx) => (
              <div
                key={String(bn.bottleneckId || idx)}
                className="rounded-2xl border border-[#C47C6E]/55 bg-[#FDFBF7] p-5 space-y-3 text-xs"
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <p className="font-['DM_Sans','Plus_Jakarta_Sans',sans-serif] text-[10.5px] uppercase text-[#A65349]">
                      ▲ {humanize(bn.bottleneckType)} Bottleneck
                    </p>
                    <h3 className="mt-0.5 ci-display text-[17px] font-semibold text-[#302E29]">
                      {cleanEntityLabel(bn.targetEntityId)} via{' '}
                      {cleanEntityLabel(bn.limitingNodeEntityId)}
                    </h3>
                  </div>
                  <button
                    type="button"
                    onClick={() =>
                      onInspectEntity(
                        normalizeEntityRef(bn.limitingNodeEntityId || bn.targetEntityId)
                      )
                    }
                    className="rounded-lg border border-[#DED6C8] bg-[#F7F4EE] px-2.5 py-1 font-medium text-[#302E29] hover:border-[#A65349] cursor-pointer"
                  >
                    Inspect ↗
                  </button>
                </div>
                <p className="text-[#302E29] leading-relaxed">
                  {humanizeCopyText(String(bn.limitingFactor || ''), isLabMode)}
                </p>
                {asArr<string>(bn.upstreamStrengths).length > 0 && (
                  <p className="text-[#477D64]">
                    ✓ Upstream Strengths: {asArr<string>(bn.upstreamStrengths).join(' · ')}
                  </p>
                )}
                {asArr<string>(bn.alternativePathways).length > 0 && (
                  <p className="text-[#716B60]">
                    Backup Pathways: {asArr<string>(bn.alternativePathways).join(' · ')}
                  </p>
                )}
              </div>
            ))}
          </div>
        )}

        {criticalityProfile.length > 0 && (
          <AnalyticalDataGrid
            rows={criticalityProfile}
            columns={critColumns}
            getRowKey={(r, i) => String(r.recordId || i)}
            onRowClick={(r) => onInspectEntity(normalizeEntityRef(r.criticalTargetEntityId))}
            caption={
              isLabMode
                ? 'Counterfactual structural consequence (Δ = baseline reachable minus constrained reachable) without assuming weakest-link collapse.'
                : 'Shows how many downstream chart pathways depend on each hub without assuming single-point collapse.'
            }
          />
        )}

        <DependencyFlowView
          title="Criticality Cores & Bottleneck Exposure Graph"
          nodes={bnNodes}
          onSelectEntity={onInspectEntity}
        />

        {/* Vertex-Disjoint Alternative Pathways */}
        <div className="rounded-2xl border border-[#DED6C8] bg-[#FDFBF7] p-5 space-y-4">
          <div>
            <h2 className="ci-display text-[18px] font-semibold text-[#302E29]">
              Redundancy &amp; Vertex-Disjoint Alternative Pathways
            </h2>
            <p className="text-xs text-[#716B60]">
              Distinguishes truly independent backup routes (vertex/edge-disjoint paths) from shared-lineage duplication.
            </p>
          </div>

          {alternativePathways.length === 0 ? (
            <p className="text-xs text-[#716B60]">
              No independent redundancy pathways reported on this snapshot.
            </p>
          ) : (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
              {alternativePathways.map((ap, idx) => {
                const repPaths = asArr<string[]>(ap.representativePaths);
                const isRedundant =
                  String(ap.classification) === 'independent_redundant_routes';
                return (
                  <div
                    key={idx}
                    className="rounded-2xl border border-[#DED6C8] bg-[#F7F4EE] p-4 space-y-3 text-xs"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <p className="font-['DM_Sans','Plus_Jakarta_Sans',sans-serif] text-[10.5px] uppercase text-[#716B60]">
                          {isLabMode
                            ? `${humanize(ap.projectionId)} · ${humanize(ap.classification)}`
                            : humanize(ap.classification)}
                        </p>
                        <h3 className="mt-0.5 ci-display text-[16px] font-semibold text-[#302E29]">
                          {cleanEntityLabel(ap.sourceEntityId)} →{' '}
                          {cleanEntityLabel(ap.targetEntityId)}
                        </h3>
                      </div>
                      {isRedundant ? (
                        <span className="inline-flex items-center gap-1 rounded-md border border-[#477D64]/30 bg-[#477D64]/10 px-2 py-0.5 text-[11px] font-medium text-[#477D64] shrink-0">
                          ✓ {String(ap.vertexDisjointPathCount ?? 2)} Disjoint
                        </span>
                      ) : (
                        <AvailabilityStateBadge
                          state="provisional"
                          label="Shared Lineage"
                          compact
                        />
                      )}
                    </div>

                    <div className="space-y-2">
                      {repPaths.map((pathArr, pIdx) => (
                        <div
                          key={pIdx}
                          className="flex flex-wrap items-center gap-1 rounded-xl border border-[#DED6C8] bg-[#FDFBF7] px-3 py-2"
                        >
                          <span className="font-['DM_Sans','Plus_Jakarta_Sans',sans-serif] text-[10px] text-[#477D64] mr-1">
                            Route {pIdx + 1}:
                          </span>
                          {asArr<string>(pathArr).map((hop, hIdx) => (
                            <React.Fragment key={`${hop}-${hIdx}`}>
                              {hIdx > 0 && <span className="text-[#A68B5E]">→</span>}
                              <button
                                type="button"
                                onClick={() => onInspectEntity(normalizeEntityRef(hop))}
                                className="font-medium text-[#302E29] hover:text-[#A68B5E] cursor-pointer"
                              >
                                {cleanEntityLabel(hop)}
                              </button>
                            </React.Fragment>
                          ))}
                        </div>
                      ))}
                    </div>

                    <p className="text-[11px] text-[#716B60]">
                      Stress-test reachability drop if primary constrained:{' '}
                      <strong className="font-['DM_Sans','Plus_Jakarta_Sans',sans-serif] text-[#302E29]">
                        {String(ap.stressTestDropIfPrimaryConstrained ?? 0)}
                      </strong>
                    </p>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Architectural Resilience Across Six Structural Domains */}
        {resilienceRecords.length > 0 && (
          <div className="rounded-2xl border border-[#DED6C8] bg-[#FDFBF7] p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 className="ci-display text-[18px] font-semibold text-[#302E29]">
                  Architectural Resilience Across Six Structural Domains
                </h2>
                <p className="text-xs text-[#716B60]">
                  Mitigation, compensation, redundancy, and reinforcement are audited transparently without erasing preserved constraints.
                </p>
              </div>
              <span className="font-['DM_Sans','Plus_Jakarta_Sans',sans-serif] text-[11px] font-medium text-[#477D64]">
                Constraints Preserved · Non-Collapsed
              </span>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
              {resilienceRecords.map((rec, idx) => {
                const assessment = String(rec.resilienceAssessment || 'unresolved');
                const isMulti = assessment === 'multi_channel_resilient';
                const mechs = asArr<string>(rec.activeMechanisms);
                const supPaths = asArr<string>(rec.supportingPathways);
                const conPaths = asArr<string>(rec.constrainingPathwaysPreserved);
                const compDetails = asArr<string>(rec.compensationDetails);

                return (
                  <div
                    key={String(rec.domain || idx)}
                    className="rounded-2xl border border-[#DED6C8] bg-[#F7F4EE] p-4 space-y-3 text-xs"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <p className="font-['DM_Sans','Plus_Jakarta_Sans',sans-serif] text-[10.5px] uppercase text-[#716B60]">
                          {humanize(rec.domain)} Domain · Redundancy: {String(rec.redundancyCount ?? 0)}
                        </p>
                        <h3 className="mt-0.5 ci-display text-[16px] font-semibold text-[#302E29] capitalize">
                          {humanize(assessment)}
                        </h3>
                      </div>
                      {isMulti ? (
                        <span className="inline-flex items-center gap-1 rounded-md border border-[#477D64]/30 bg-[#477D64]/10 px-2 py-0.5 text-[11px] font-medium text-[#477D64] shrink-0">
                          ✓ Multi-Channel
                        </span>
                      ) : (
                        <AvailabilityStateBadge
                          state="provisional"
                          label="◐ Partial"
                          compact
                        />
                      )}
                    </div>

                    {mechs.length > 0 && (
                      <div className="flex flex-wrap gap-1.5">
                        {mechs.map((m) => (
                          <span
                            key={m}
                            className="rounded-lg border border-[#DED6C8] bg-[#FDFBF7] px-2 py-0.5 font-medium text-[#302E29] capitalize"
                          >
                            {humanize(m)}
                          </span>
                        ))}
                      </div>
                    )}

                    {supPaths.length > 0 && (
                      <div className="rounded-xl bg-[#477D64]/[0.07] px-3 py-2 text-[#302E29]">
                        <span className="font-semibold text-[#477D64]">✓ Supporting:</span>{' '}
                        {supPaths.join(' · ')}
                      </div>
                    )}

                    {conPaths.length > 0 && (
                      <div className="rounded-xl bg-[#A65349]/[0.07] px-3 py-2 text-[#302E29]">
                        <span className="font-semibold text-[#A65349]">▲ Preserved Constraints:</span>{' '}
                        {conPaths.join(' · ')}
                      </div>
                    )}

                    {compDetails.length > 0 && (
                      <p className="text-[11px] text-[#716B60]">
                        {humanizeCopyText(compDetails.join(' · '), isLabMode)}
                      </p>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </div>
    );
  }

  // ═══════════════════════════════════════════════════════════════════════════
  // 8. PLANETARY RELATIONSHIP MATRIX & ASPECT INTELLIGENCE
  //    (relational / planetary-relationship-matrix, fallback: aspect-intelligence)
  // ═══════════════════════════════════════════════════════════════════════════
  if (
    activeDestId === 'planetary-relationship-matrix' ||
    activeDestId === 'aspect-intelligence'
  ) {
    const pairs = asArr(relSummary.panchadhaMaitriPairs);
    const parivartanaPairs = asArr<string[]>(d1.mutualDispositorPairs);

    const grahas =
      maitriScope === 'all9' ? [...ALL_NINE_GRAHAS] : [...CLASSICAL_SEVEN_GRAHAS];
    const headers = grahas.map((g) => ({ key: g, label: g.slice(0, 3) }));

    const pairMap = new Map<string, AnyRec>();
    for (const pr of pairs) {
      pairMap.set(`${String(pr.source)}::${String(pr.target)}`, pr);
    }

    const cells: HeatMatrixCell[] = [];
    for (const rowG of grahas) {
      for (const colG of grahas) {
        if (rowG === colG) {
          cells.push({
            rowKey: rowG,
            colKey: colG,
            value: null,
            displayValue: '—',
            polarity: 'neutral',
            tooltip: `${rowG} self-reference`,
            entityRef: `planet:${rowG}`,
          });
          continue;
        }
        const pair = pairMap.get(`${rowG}::${colG}`);
        if (!pair) {
          cells.push({
            rowKey: rowG,
            colKey: colG,
            value: null,
            displayValue: rowG === 'Rahu' || rowG === 'Ketu' || colG === 'Rahu' || colG === 'Ketu' ? 'N/A' : '∅',
            polarity: 'neutral',
            tooltip:
              rowG === 'Rahu' || rowG === 'Ketu' || colG === 'Rahu' || colG === 'Ketu'
                ? 'Lunar nodes excluded from classical Panchadha Maitri'
                : `${rowG} → ${colG}: Unavailable`,
            entityRef: `planet:${rowG}`,
          });
          continue;
        }

        const score = typeof pair.compoundScore === 'number' ? pair.compoundScore : 0;
        const meta = MAITRI_SCORE_LABELS[score] || MAITRI_SCORE_LABELS[0];
        const absMag = score === 0 ? 0.35 : Math.abs(score);
        cells.push({
          rowKey: rowG,
          colKey: colG,
          value: absMag,
          displayValue: meta.short,
          polarity: meta.polarity,
          tooltip: `${rowG} → ${colG}: ${String(pair.compoundRelation || meta.label)} (Natural: ${humanize(pair.naturalRelation)}, Tatkalika H${String(pair.tatkalikaHouseFromSource ?? '—')})`,
          entityRef: `planet:${rowG}`,
        });
      }
    }

    const selectedPairRec = selectedMaitriPair
      ? pairMap.get(`${selectedMaitriPair.source}::${selectedMaitriPair.target}`)
      : null;

    // Parashari Graha Drishti Aspects
    const rawAspects = asArr(relSummary.grahaDrishtiEdges);
    const filteredAspects = rawAspects.filter((a) => {
      const dt = String(a.drishtiType || '');
      if (aspectFilter === 'special') return !dt.includes('7th');
      if (aspectFilter === 'planet_targets') return a.targetKind === 'planet';
      if (aspectFilter === 'house_targets') return a.targetKind === 'house';
      return true;
    });

    const aspectColumns: AnalyticalGridColumn<AnyRec>[] = [
      {
        key: 'source',
        label: 'Casting Planet',
        sticky: true,
        sortValue: (r) => String(r.source),
        render: (r) => (
          <span className="font-semibold text-[#302E29]">
            {String(r.source)}{' '}
            <span className="font-['DM_Sans','Plus_Jakarta_Sans',sans-serif] text-[11px] text-[#716B60]">
              (H{String(r.sourceHouse ?? '—')})
            </span>
          </span>
        ),
      },
      {
        key: 'drishti',
        label: 'Aspect Sight',
        sortValue: (r) => String(r.drishtiType),
        render: (r) => {
          const dt = String(r.drishtiType || '7th_full');
          const isSpecial = !dt.includes('7th');
          return (
            <span
              className={`font-['DM_Sans','Plus_Jakarta_Sans',sans-serif] text-[11px] ${
                isSpecial ? 'text-[#8D829F] font-semibold' : 'text-[#302E29]'
              }`}
            >
              {humanize(dt)}
            </span>
          );
        },
      },
      {
        key: 'target',
        label: 'Target',
        sortValue: (r) => String(r.target),
        render: (r) => (
          <span className="font-medium text-[#302E29]">
            {r.targetKind === 'house' ? `House ${String(r.target).replace(/^H/, '')}` : String(r.target)}{' '}
            {r.targetKind === 'planet' && r.targetHouse != null && (
              <span className="text-[11px] text-[#716B60]">(in H{String(r.targetHouse)})</span>
            )}
          </span>
        ),
      },
      {
        key: 'kind',
        label: 'Channel',
        render: (r) => (
          <span className="capitalize text-[#716B60]">
            {r.targetKind === 'house' ? 'Planet → House' : 'Planet → Planet'}
          </span>
        ),
      },
    ];

    const p2pEdgesRaw = rawAspects.filter((a) => a.targetKind === 'planet');
    const seenGraphNodes = new Set<string>();
    const aspectNodes: DependencyFlowNode[] = [];
    const aspectEdges: DependencyFlowEdge[] = [];
    for (const a of p2pEdgesRaw) {
      const s = String(a.source);
      const t = String(a.target);
      if (!seenGraphNodes.has(s)) {
        seenGraphNodes.add(s);
        aspectNodes.push({
          id: s,
          label: s,
          tier: 0,
          entityRef: `planet:${s}`,
          note: `H${String(a.sourceHouse ?? '—')} caster`,
        });
      }
      if (!seenGraphNodes.has(t)) {
        seenGraphNodes.add(t);
        aspectNodes.push({
          id: t,
          label: t,
          tier: 1,
          entityRef: `planet:${t}`,
          note: `Receives Drishti in H${String(a.targetHouse ?? '—')}`,
        });
      }
      aspectEdges.push({
        fromId: s,
        toId: t,
        kind: String(a.drishtiType).includes('7th') ? 'primary' : 'mutual',
      });
    }

    return (
      <div className="space-y-6">
        {quickNavBar}

        {/* Panchadha Maitri Matrix */}
        <div className="space-y-4">
          <div className="rounded-2xl border border-[#DED6C8] bg-[#FDFBF7] p-4 flex flex-wrap items-center justify-between gap-3 text-xs">
            <div>
              <strong className="font-semibold text-[#302E29]">
                <JyotishTerm term="Panchadha Maitri">Panchadha Maitri</JyotishTerm> Compound Relationships:
              </strong>{' '}
              Combines Naisargika (natural) &amp; Tatkalika (natal house-distance 2/3/4/10/11/12) planetary affinity.
            </div>
            <div className="flex items-center gap-1.5">
              {(
                [
                  { id: 'classical7', label: 'Classical 7×7' },
                  { id: 'all9', label: 'Include Nodes (9×9)' },
                ] as const
              ).map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setMaitriScope(opt.id)}
                  className={`rounded-lg px-2.5 py-1 font-medium cursor-pointer ${
                    maitriScope === opt.id
                      ? 'bg-[#37342E] text-[#F7F4EE]'
                      : 'bg-[#EBE5DA] text-[#716B60] hover:text-[#302E29]'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>

          <DiscreteHeatMatrix
            title="Panchadha Maitri Compound Friendship Matrix"
            subtitle="Click any planetary pairing cell to inspect Natural + Tatkalika house distance breakdown."
            cornerLabel="From ↓ / To →"
            rowHeaders={grahas.map((g) => ({ key: g, label: g }))}
            colHeaders={headers}
            cells={cells}
            maxValue={2}
            onCellClick={(cell) => {
              if (cell.rowKey !== cell.colKey) {
                setSelectedMaitriPair({ source: cell.rowKey, target: cell.colKey });
              }
            }}
          />

          {selectedMaitriPair && (
            <div className="rounded-2xl border border-[#A68B5E]/60 bg-[#FDFBF7] p-4 flex flex-wrap items-center justify-between gap-3 text-xs">
              <div className="space-y-1">
                <p className="ci-display text-[15px] font-semibold text-[#302E29]">
                  {selectedMaitriPair.source} → {selectedMaitriPair.target}:{' '}
                  {selectedPairRec
                    ? String(selectedPairRec.compoundRelation)
                    : 'Node Excluded (N/A)'}
                </p>
                {selectedPairRec && (
                  <p className="text-[#716B60]">
                    Natural affinity:{' '}
                    <strong className="text-[#302E29] capitalize">
                      {humanize(selectedPairRec.naturalRelation)}
                    </strong>{' '}
                    · Tatkalika:{' '}
                    <strong className="text-[#302E29]">
                      {selectedPairRec.tatkalikaIsFriend ? 'Temporary Friend' : 'Temporary Enemy'}
                    </strong>{' '}
                    (House distance H{String(selectedPairRec.tatkalikaHouseFromSource ?? '—')})
                  </p>
                )}
              </div>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => onInspectEntity(`planet:${selectedMaitriPair.source}`)}
                  className="rounded-lg border border-[#DED6C8] bg-[#F7F4EE] px-2.5 py-1 font-medium text-[#302E29] hover:border-[#A68B5E] cursor-pointer"
                >
                  Inspect {selectedMaitriPair.source} ↗
                </button>
                <button
                  type="button"
                  onClick={() => onInspectEntity(`planet:${selectedMaitriPair.target}`)}
                  className="rounded-lg border border-[#DED6C8] bg-[#F7F4EE] px-2.5 py-1 font-medium text-[#302E29] hover:border-[#A68B5E] cursor-pointer"
                >
                  Inspect {selectedMaitriPair.target} ↗
                </button>
              </div>
            </div>
          )}

          {parivartanaPairs.length > 0 && (
            <div className="rounded-2xl border border-[#DED6C8] bg-[#FDFBF7] p-4 text-xs flex flex-wrap items-center justify-between gap-2">
              <span>
                <strong className="text-[#302E29]">
                  <JyotishTerm term="Parivartana">Parivartana</JyotishTerm> Mutual Sign Exchanges:
                </strong>{' '}
                {parivartanaPairs.map((pair) => asArr<string>(pair).join(' ⇄ ')).join(' · ')}
              </span>
            </div>
          )}
        </div>

        {/* Parashari Graha Drishti Aspects */}
        <div className="space-y-4 pt-2 border-t border-[#DED6C8]">
          <div className="rounded-2xl border border-[#DED6C8] bg-[#FDFBF7] p-4 flex flex-wrap items-center justify-between gap-2 text-xs">
            <span>
              <strong className="font-semibold text-[#302E29]">
                Parashari <JyotishTerm term="Graha Drishti">Graha Drishti</JyotishTerm>:
              </strong>{' '}
              Full 7th sight plus special aspects (Saturn 3rd/10th · Mars 4th/8th · Jupiter 5th/9th).
            </span>
            <div className="flex flex-wrap gap-1.5">
              {(
                [
                  { id: 'all', label: `All (${rawAspects.length})` },
                  { id: 'special', label: 'Special Drishti' },
                  { id: 'planet_targets', label: 'To Planets' },
                  { id: 'house_targets', label: 'To Houses' },
                ] as const
              ).map((f) => (
                <button
                  key={f.id}
                  type="button"
                  onClick={() => setAspectFilter(f.id)}
                  className={`rounded-lg px-2.5 py-1 font-medium cursor-pointer ${
                    aspectFilter === f.id
                      ? 'bg-[#37342E] text-[#F7F4EE]'
                      : 'bg-[#EBE5DA] text-[#716B60] hover:text-[#302E29]'
                  }`}
                >
                  {f.label}
                </button>
              ))}
            </div>
          </div>

          <AnalyticalDataGrid
            rows={filteredAspects}
            columns={aspectColumns}
            getRowKey={(r, i) => String(r.relationshipId || i)}
            onRowClick={(r) => onInspectEntity(String(r.targetEntityRef || `planet:${String(r.source)}`))}
            caption="Click any aspect row to inspect target lineage."
          />

          {aspectNodes.length > 0 && (
            <DependencyFlowView
              title="Inter-Planetary Graha Drishti Sightlines"
              subtitle="Purple arrows denote special aspects (3/10, 4/8, 5/9); gold arrows denote 7th full aspects."
              nodes={aspectNodes}
              edges={aspectEdges}
              onSelectEntity={onInspectEntity}
            />
          )}
        </div>
      </div>
    );
  }

  // ═══════════════════════════════════════════════════════════════════════════
  // 9. DISPOSITOR NETWORKS, DEPENDENCY CHAINS & STELLAR LORDS
  //    (relational / dispositor-networks, fallback: dependency-chains, stellar-lord-dependencies)
  // ═══════════════════════════════════════════════════════════════════════════
  if (
    activeDestId === 'dispositor-networks' ||
    activeDestId === 'dependency-chains' ||
    activeDestId === 'stellar-lord-dependencies'
  ) {
    const activeFrameObj = dispositorFrame === 'D1' ? d1 : d9;
    const subjects = asArr(d1.subjectDependencies);
    const cycles = asArr<string[]>(activeFrameObj.closedMultiPlanetCycles);
    const parivartana = asArr<string[]>(activeFrameObj.mutualDispositorPairs);
    const safeguards = asArr(dispositorsData.cyclicSafeguardsApplied);
    const stellarDeps = asArr(relSummary.stellarDependencies);

    const nodes: DependencyFlowNode[] = subjects.map((sp) => ({
      id: String(sp.subject),
      label: String(sp.subject),
      targetLabel: String(sp.directDispositorSubject || 'Self'),
      tier: Number(sp.hopsToTerminalBasin ?? 0),
      entityRef: String(sp.entityRef || `planet:${String(sp.subject)}`),
      isCycleMember: Boolean(sp.isInCycle),
      hasDisjointBackup: Boolean(sp.inParivartana),
      isTerminal: Boolean(sp.isSelfDisposited),
      note: String(sp.qualitativeSummary || humanize(sp.terminalBasinKind)),
    }));

    const cycleHubs: DependencyCycleHub[] = cycles.map((members, idx) => ({
      id: `cycle-${idx}`,
      label: `Cycle Basin ${idx + 1}`,
      members,
    }));

    const chainColumns: AnalyticalGridColumn<AnyRec>[] = [
      {
        key: 'subject',
        label: 'Planet',
        sticky: true,
        sortValue: (r) => String(r.subject),
        render: (r) => <span className="font-semibold text-[#302E29]">{String(r.subject)}</span>,
      },
      {
        key: 'signDisp',
        label: 'Direct Sign Lord',
        sortValue: (r) => String(r.directDispositorSubject || ''),
        render: (r) => String(r.directDispositorSubject || 'Self'),
      },
      {
        key: 'starLord',
        label: 'Stellar Lord',
        sortValue: (r) => String(r.nakshatraLordSubject || ''),
        render: (r) => String(r.nakshatraLordSubject || '—'),
      },
      {
        key: 'hops',
        label: 'Hops to Basin',
        align: 'right',
        numeric: true,
        sortValue: (r) => Number(r.hopsToTerminalBasin ?? 0),
        render: (r) => (
          <span className="font-['DM_Sans','Plus_Jakarta_Sans',sans-serif] tabular-nums">
            {String(r.hopsToTerminalBasin ?? 0)}
          </span>
        ),
      },
      {
        key: 'upstream',
        label: 'Upstream Dependents',
        align: 'right',
        numeric: true,
        sortValue: (r) => Number(r.totalUpstreamDependentCount ?? 0),
        render: (r) => (
          <span className="font-['DM_Sans','Plus_Jakarta_Sans',sans-serif] tabular-nums">
            {String(r.totalUpstreamDependentCount ?? 0)}
          </span>
        ),
      },
      {
        key: 'peers',
        label: 'Shared Dispositor Peers',
        render: (r) => asArr<string>(r.sharedDirectDispositorPeers).join(', ') || 'None',
      },
    ];

    const stellarColumns: AnalyticalGridColumn<AnyRec>[] = [
      {
        key: 'planet',
        label: 'Graha',
        sticky: true,
        sortValue: (r) => String(r.planet),
        render: (r) => <span className="font-semibold text-[#302E29]">{String(r.planet)}</span>,
      },
      {
        key: 'sign',
        label: 'Sign · House',
        render: (r) => `${formatShortSign(r.sign)} · H${String(r.house ?? '—')}`,
      },
      {
        key: 'nakshatra',
        label: 'Nakshatra',
        sortValue: (r) => String(r.nakshatra || ''),
        render: (r) =>
          `${String(r.nakshatra || '—')}${r.pada != null ? ` P${String(r.pada)}` : ''}`,
      },
      {
        key: 'starLord',
        label: 'Nakshatra (Star) Lord',
        sortValue: (r) => String(r.nakshatraLord || ''),
        render: (r) => (
          <span className="font-medium text-[#302E29]">
            {String(r.nakshatraLord || r.kpStarLord || '—')}
          </span>
        ),
      },
      {
        key: 'signDisp',
        label: 'Sign Dispositor',
        render: (r) => String(r.signDispositor || '—'),
      },
      {
        key: 'subLord',
        label: 'KP Sub-Lord',
        sortValue: (r) => String(r.kpSubLord || ''),
        render: (r) => (
          <span className="font-['DM_Sans','Plus_Jakarta_Sans',sans-serif] text-[11px] text-[#8D829F] font-semibold">
            {String(r.kpSubLord || '—')}
          </span>
        ),
      },
    ];

    return (
      <div className="space-y-6">
        {quickNavBar}
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-[#DED6C8] bg-[#FDFBF7] px-4 py-3 text-xs">
          <span className="text-[#716B60]">
            Select frame to compare Natal Rashi (D1) vs Navamsa (D9) dispositor topology:
          </span>
          <div className="flex gap-1.5">
            {(['D1', 'D9'] as const).map((fr) => (
              <button
                key={fr}
                type="button"
                onClick={() => setDispositorFrame(fr)}
                className={`rounded-lg px-3 py-1 font-medium cursor-pointer ${
                  dispositorFrame === fr
                    ? 'bg-[#37342E] text-[#F7F4EE]'
                    : 'bg-[#EBE5DA] text-[#716B60] hover:text-[#302E29]'
                }`}
              >
                {fr === 'D1' ? 'D1 Rashi' : 'D9 Navamsa'}
              </button>
            ))}
          </div>
        </div>

        <RelationalTopologyArchetype
          summaryStrip={
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
              <div className="rounded-2xl border border-[#DED6C8] bg-[#FDFBF7] p-4 flex flex-col justify-between gap-1.5">
                <p className="text-[11px] uppercase tracking-wider text-[#716B60] leading-snug">
                  Final <JyotishTerm term="Dispositor">Dispositor</JyotishTerm> Basin
                </p>
                <p className="ci-display text-[22px] font-semibold text-[#302E29] leading-tight">
                  {activeFrameObj.hasSingleFinalDispositor
                    ? cleanEntityLabel(activeFrameObj.singleFinalDispositorEntityId || 'Single')
                    : 'Distributed'}
                </p>
              </div>
              <div className="rounded-2xl border border-[#DED6C8] bg-[#FDFBF7] p-4 flex flex-col justify-between gap-1.5">
                <p className="text-[11px] uppercase tracking-wider text-[#716B60] leading-snug">
                  <JyotishTerm term="Parivartana">Parivartana</JyotishTerm> Pairs
                </p>
                <p className="font-['DM_Sans','Plus_Jakarta_Sans',sans-serif] tabular-nums text-[24px] font-semibold text-[#302E29] leading-tight">
                  {parivartana.length}
                </p>
              </div>
              <div className="rounded-2xl border border-[#DED6C8] bg-[#FDFBF7] p-4 flex flex-col justify-between gap-1.5">
                <p className="text-[11px] uppercase tracking-wider text-[#716B60] leading-snug">
                  {isLabMode ? 'Tarjan Cycles' : 'Mutual Cycles'}
                </p>
                <p className="font-['DM_Sans','Plus_Jakarta_Sans',sans-serif] tabular-nums text-[24px] font-semibold text-[#302E29] leading-tight">
                  {cycles.length}
                </p>
              </div>
              <div className="rounded-2xl border border-[#DED6C8] bg-[#FDFBF7] p-4 flex flex-col justify-between gap-1.5">
                <p className="text-[11px] uppercase tracking-wider text-[#716B60] leading-snug">
                  {isLabMode ? `DCI (${dispositorFrame})` : `Concentration (${dispositorFrame})`}
                </p>
                <p className="font-['DM_Sans','Plus_Jakarta_Sans',sans-serif] tabular-nums text-[24px] font-semibold text-[#302E29] leading-tight">
                  {typeof activeFrameObj.dci === 'number'
                    ? activeFrameObj.dci.toFixed(2)
                    : '—'}
                </p>
              </div>
            </div>
          }
          graph={
            <DependencyFlowView
              title={`${dispositorFrame} Sign-Ruler Dependency & Cycle Topology`}
              nodes={nodes}
              cycles={cycleHubs}
              onSelectEntity={onInspectEntity}
            />
          }
          secondary={
            safeguards.length > 0 ? (
              <div className="rounded-2xl border border-[#DED6C8] bg-[#FDFBF7] p-4 text-xs text-[#716B60] flex items-start gap-2">
                <ShieldCheck className="h-4 w-4 text-[#477D64] shrink-0 mt-0.5" />
                <div>
                  <span className="font-semibold text-[#302E29]">
                    Non-Recursive Safeguards Active:
                  </span>{' '}
                  {safeguards
                    .map((s) => humanizeCopyText(String(s.rule || humanize(s.cycleId)), isLabMode))
                    .join(' · ')}
                </div>
              </div>
            ) : undefined
          }
        />

        <div className="rounded-2xl border border-[#DED6C8] bg-[#FDFBF7] p-5 space-y-3">
          <h3 className="ci-display text-[17px] font-semibold text-[#302E29]">
            Hop-by-Hop Sign Dispositor Chains
          </h3>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3 text-xs">
            {subjects.map((sp) => {
              const chain = asArr<string>(sp.chainPathSubjects);
              return (
                <div
                  key={String(sp.subject)}
                  className="rounded-xl border border-[#DED6C8] bg-[#F7F4EE] p-3.5 space-y-2"
                >
                  <div className="flex items-center justify-between">
                    <span className="font-semibold text-[#302E29]">{String(sp.subject)}</span>
                    <span className="font-['DM_Sans','Plus_Jakarta_Sans',sans-serif] text-[10.5px] text-[#716B60]">
                      {sp.isSelfDisposited
                        ? 'Self-disposited'
                        : sp.isInCycle
                        ? 'Cycle member'
                        : `${String(sp.hopsToTerminalBasin ?? 0)} hop`}
                    </span>
                  </div>
                  <div className="flex flex-wrap items-center gap-1">
                    {chain.map((step, idx) => (
                      <React.Fragment key={`${step}-${idx}`}>
                        {idx > 0 && <span className="text-[#A68B5E]">→</span>}
                        <button
                          type="button"
                          onClick={() => onInspectEntity(`planet:${step}`)}
                          className="rounded-md border border-[#DED6C8] bg-[#FDFBF7] px-2 py-0.5 font-medium text-[#302E29] hover:border-[#A68B5E] cursor-pointer"
                        >
                          {step}
                        </button>
                      </React.Fragment>
                    ))}
                  </div>
                  <p className="text-[11px] text-[#716B60] leading-snug">
                    {humanizeCopyText(String(sp.qualitativeSummary || ''), isLabMode)}
                  </p>
                </div>
              );
            })}
          </div>
        </div>

        <AnalyticalDataGrid
          rows={subjects}
          columns={chainColumns}
          getRowKey={(r) => String(r.subject)}
          onRowClick={(r) => onInspectEntity(String(r.entityRef || `planet:${String(r.subject)}`))}
          caption="Click any row to inspect planetary dependency lineage."
        />

        {stellarDeps.length > 0 && (
          <AnalyticalDataGrid
            rows={stellarDeps}
            columns={stellarColumns}
            getRowKey={(r) => String(r.planet)}
            onRowClick={(r) => onInspectEntity(String(r.entityRef || `planet:${String(r.planet)}`))}
            caption="Nakshatra (Star Lord) + KP Sub-Lord + Sign Dispositor dependency relay table."
          />
        )}
      </div>
    );
  }

  // ═══════════════════════════════════════════════════════════════════════════
  // 10. INFLUENCE FOOTPRINTS (9×12) & HOUSE INTERCONNECTION MATRIX (12×12 HIM)
  //     (relational / influence-footprints, fallback: cross-house-relationships)
  // ═══════════════════════════════════════════════════════════════════════════
  const fpMatrix = asArr(relSummary.planetHouseFootprintMatrix);
  const houseHeaders = Array.from({ length: 12 }, (_, i) => ({
    key: `H${i + 1}`,
    label: `H${i + 1}`,
  }));

  const fpCells: HeatMatrixCell[] = [];
  for (const row of fpMatrix) {
    const planet = String(row.planet);
    for (const hRec of asArr(row.houses)) {
      const hNum = Number(hRec.houseNumber);
      const rawTypes = asArr<string>(hRec.types);
      const matched =
        footprintLayer === 'all'
          ? rawTypes
          : rawTypes.filter((t) => t === footprintLayer);
      const shortCodes = matched
        .map((t) => (t === 'occupied' ? 'O' : t === 'governed' ? 'G' : 'A'))
        .join('');

      fpCells.push({
        rowKey: planet,
        colKey: `H${hNum}`,
        value: matched.length,
        displayValue: matched.length === 0 ? '·' : shortCodes,
        polarity: matched.includes('governed')
          ? 'structural'
          : matched.includes('occupied')
          ? 'support'
          : 'neutral',
        tooltip:
          matched.length > 0
            ? `${planet} × H${hNum}: ${matched.join(', ')}`
            : `${planet} × H${hNum}: No direct ${footprintLayer === 'all' ? '' : footprintLayer + ' '}link`,
        entityRef: `house:${hNum}`,
      });
    }
  }

  const activeFpDetail =
    fpMatrix.find((r) => String(r.planet) === selectedFootprintPlanet) || fpMatrix[0];

  const himEdges = asArr(
    himSummary.himEdges || himSummary.himEdgesPreview || himSummary.edges
  );
  const topConnectedHouses = asArr(himSummary.topConnectedHouses);

  const himEdgeMap = new Map<string, AnyRec>();
  for (const edge of himEdges) {
    const f = Number(edge.fromHouse ?? edge.sourceHouse ?? 1);
    const t = Number(edge.toHouse ?? edge.targetHouse ?? 1);
    himEdgeMap.set(`H${f}::H${t}`, edge);
  }

  const himCells: HeatMatrixCell[] = [];
  for (let f = 1; f <= 12; f++) {
    for (let t = 1; t <= 12; t++) {
      const edge = himEdgeMap.get(`H${f}::H${t}`);
      if (!edge) {
        himCells.push({
          rowKey: `H${f}`,
          colKey: `H${t}`,
          value: f === t ? null : 0,
          displayValue: f === t ? '—' : '·',
          polarity: 'neutral',
          tooltip: f === t ? `House ${f}` : `H${f} → H${t}: No direct directional linkage`,
          entityRef: `house:${f}`,
        });
        continue;
      }
      const connTypes = asArr<string>(edge.connectionTypes);
      const weight =
        typeof edge.weight === 'number'
          ? edge.weight
          : Math.max(
              connTypes.length,
              [
                edge.hasSharedLordship,
                edge.hasExchange,
                edge.hasAspect,
                edge.hasOccupationLink,
                edge.hasConfigurationParticipation,
              ].filter(Boolean).length
            );
      himCells.push({
        rowKey: `H${f}`,
        colKey: `H${t}`,
        value: weight,
        polarity:
          edge.polarity === 'constraint'
            ? 'constraint'
            : edge.hasExchange
            ? 'structural'
            : 'support',
        tooltip:
          connTypes.length > 0
            ? `H${f} → H${t}: ${connTypes.map(humanize).join(', ')}`
            : `H${f} → H${t}: Connected`,
        entityRef: `house:${f}`,
      });
    }
  }

  return (
    <div className="space-y-6">
      {destination?.categoryId !== 'houses' && quickNavBar}

      {/* 9×12 Planet × House Structural Footprint Matrix */}
      <div className="space-y-4">
        <div className="rounded-2xl border border-[#DED6C8] bg-[#FDFBF7] p-4 flex flex-wrap items-center justify-between gap-2 text-xs">
          <span>
            <strong className="font-semibold text-[#302E29]">9×12 Influence Footprint Matrix:</strong>{' '}
            <code className="font-['DM_Sans','Plus_Jakarta_Sans',sans-serif]">O</code> Occupied ·{' '}
            <code className="font-['DM_Sans','Plus_Jakarta_Sans',sans-serif]">G</code> Governed (Bhavesha) ·{' '}
            <code className="font-['DM_Sans','Plus_Jakarta_Sans',sans-serif]">A</code> Aspected (Drishti).
          </span>
          <div className="flex flex-wrap gap-1.5">
            {(
              [
                { id: 'all', label: 'All Mechanisms' },
                { id: 'occupied', label: 'Occupied (O)' },
                { id: 'governed', label: 'Governed (G)' },
                { id: 'aspected', label: 'Aspected (A)' },
              ] as const
            ).map((f) => (
              <button
                key={f.id}
                type="button"
                onClick={() => setFootprintLayer(f.id)}
                className={`rounded-lg px-2.5 py-1 font-medium cursor-pointer ${
                  footprintLayer === f.id
                    ? 'bg-[#37342E] text-[#F7F4EE]'
                    : 'bg-[#EBE5DA] text-[#716B60] hover:text-[#302E29]'
                }`}
              >
                {f.label}
              </button>
            ))}
          </div>
        </div>

        <DiscreteHeatMatrix
          title="Planet × House Structural Footprint Matrix"
          subtitle="Click any cell to focus that planet's full reach and inspect house lineage."
          cornerLabel="Graha ↓ / House →"
          rowHeaders={fpMatrix.map((r) => ({ key: String(r.planet), label: String(r.planet) }))}
          colHeaders={houseHeaders}
          cells={fpCells}
          maxValue={3}
          onCellClick={(cell) => {
            setSelectedFootprintPlanet(cell.rowKey);
            if (cell.entityRef) onInspectEntity(cell.entityRef);
          }}
        />

        {activeFpDetail && (
          <div className="rounded-2xl border border-[#DED6C8] bg-[#FDFBF7] p-5 space-y-3 text-xs">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <h3 className="ci-display text-[16px] font-semibold text-[#302E29]">
                  {String(activeFpDetail.planet)} — Reach Breakdown
                </h3>
                <span className="font-['DM_Sans','Plus_Jakarta_Sans',sans-serif] text-[11px] text-[#716B60]">
                  {String(activeFpDetail.uniqueConnectedD1Count ?? 0)} D1 connected ·{' '}
                  {String(activeFpDetail.indirectReachabilityCount ?? 0)} indirect links
                </span>
              </div>
              <button
                type="button"
                onClick={() => onInspectEntity(`planet:${String(activeFpDetail.planet)}`)}
                className="inline-flex items-center gap-1 rounded-lg border border-[#DED6C8] bg-[#F7F4EE] px-2.5 py-1 font-medium text-[#302E29] hover:border-[#A68B5E] cursor-pointer"
              >
                <span>Inspect {String(activeFpDetail.planet)}</span>
                <ArrowUpRight className="h-3.5 w-3.5" />
              </button>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div className="rounded-xl bg-[#F7F4EE] p-3">
                <p className="text-[#716B60]">Occupied Houses</p>
                <p className="mt-1 font-['DM_Sans','Plus_Jakarta_Sans',sans-serif] font-semibold text-[#302E29]">
                  {asArr<number>(activeFpDetail.occupiedHouses).map((h) => `H${h}`).join(', ') || 'None'}
                </p>
              </div>
              <div className="rounded-xl bg-[#F7F4EE] p-3">
                <p className="text-[#716B60]">Governed Houses</p>
                <p className="mt-1 font-['DM_Sans','Plus_Jakarta_Sans',sans-serif] font-semibold text-[#302E29]">
                  {asArr<number>(activeFpDetail.governedHouses).map((h) => `H${h}`).join(', ') || 'None (Node)'}
                </p>
              </div>
              <div className="rounded-xl bg-[#F7F4EE] p-3">
                <p className="text-[#716B60]">Aspected Houses</p>
                <p className="mt-1 font-['DM_Sans','Plus_Jakarta_Sans',sans-serif] font-semibold text-[#302E29]">
                  {asArr<number>(activeFpDetail.aspectedHouses).map((h) => `H${h}`).join(', ') || 'None'}
                </p>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* 12×12 Directional House Interconnection Matrix (HIM) */}
      <div className="space-y-4 pt-2 border-t border-[#DED6C8]">
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
          <div className="rounded-2xl border border-[#DED6C8] bg-[#FDFBF7] p-4">
            <p className="text-[11px] uppercase tracking-wider text-[#716B60]">
              {isLabMode ? 'Non-Zero HIM Links' : 'Active House Connections'}
            </p>
            <p className="mt-1 ci-display text-[26px] font-semibold text-[#302E29] tabular-nums">
              {String(himSummary.nonZeroHimEdgesCount ?? himEdges.length)}
            </p>
          </div>
          <div className="rounded-2xl border border-[#DED6C8] bg-[#FDFBF7] p-4 sm:col-span-2">
            <p className="text-[11px] uppercase tracking-wider text-[#716B60]">
              Top Connected Houses (Bhava Sambandha Hubs)
            </p>
            <div className="mt-2 flex flex-wrap gap-2">
              {topConnectedHouses.length === 0 ? (
                <span className="text-xs text-[#716B60]">No dominant house hubs ranked yet.</span>
              ) : (
                topConnectedHouses.map((tc) => (
                  <button
                    key={String(tc.houseNumber)}
                    type="button"
                    onClick={() => onInspectEntity(`house:${String(tc.houseNumber)}`)}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-[#DED6C8] bg-[#F7F4EE] px-3 py-1 text-xs font-medium text-[#302E29] hover:border-[#A68B5E] cursor-pointer"
                  >
                    <span className="font-['DM_Sans','Plus_Jakarta_Sans',sans-serif] font-semibold text-[#A68B5E]">
                      H{String(tc.houseNumber)}
                    </span>
                    <span className="text-[#716B60]">
                      ({String(tc.connectedHouseCount)} links)
                    </span>
                  </button>
                ))
              )}
            </div>
          </div>
        </div>

        <DiscreteHeatMatrix
          title={
            isLabMode
              ? '12×12 Directional House Interconnection Matrix (HIM)'
              : '12×12 House Interconnection Matrix'
          }
          subtitle="Captures shared lordship, Parivartana exchange, Drishti aspect, lord occupation & configuration links."
          cornerLabel="From ↓ / To →"
          rowHeaders={houseHeaders}
          colHeaders={houseHeaders}
          cells={himCells}
          maxValue={3}
          onCellClick={(cell) => {
            const edge = himEdgeMap.get(`${cell.rowKey}::${cell.colKey}`);
            setSelectedHimEdge(
              edge || {
                fromHouse: Number(cell.rowKey.replace('H', '')),
                toHouse: Number(cell.colKey.replace('H', '')),
                connectionTypes: [],
                viaEntities: [],
              }
            );
            if (cell.entityRef) onInspectEntity(cell.entityRef);
          }}
        />

        {selectedHimEdge && (
          <div className="rounded-2xl border border-[#A68B5E]/60 bg-[#FDFBF7] p-4 flex flex-wrap items-center justify-between gap-3 text-xs">
            <div className="space-y-1">
              <p className="ci-display text-[15px] font-semibold text-[#302E29]">
                House {String(selectedHimEdge.fromHouse)} → House {String(selectedHimEdge.toHouse)}
              </p>
              <p className="text-[#716B60]">
                {asArr<string>(selectedHimEdge.connectionTypes).length > 0
                  ? `Mechanisms: ${asArr<string>(selectedHimEdge.connectionTypes).map(humanize).join(' · ')}`
                  : 'No direct Bhava Sambandha channel between this house pair.'}
                {asArr<string>(selectedHimEdge.viaEntities).length > 0 &&
                  ` · Via ${asArr<string>(selectedHimEdge.viaEntities).map(cleanEntityLabel).join(', ')}`}
              </p>
            </div>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => onInspectEntity(`house:${String(selectedHimEdge.fromHouse)}`)}
                className="rounded-lg border border-[#DED6C8] bg-[#F7F4EE] px-2.5 py-1 font-medium text-[#302E29] hover:border-[#A68B5E] cursor-pointer"
              >
                Inspect H{String(selectedHimEdge.fromHouse)} ↗
              </button>
              <button
                type="button"
                onClick={() => onInspectEntity(`house:${String(selectedHimEdge.toHouse)}`)}
                className="rounded-lg border border-[#DED6C8] bg-[#F7F4EE] px-2.5 py-1 font-medium text-[#302E29] hover:border-[#A68B5E] cursor-pointer"
              >
                Inspect H{String(selectedHimEdge.toHouse)} ↗
              </button>
            </div>
          </div>
        )}

        {cores.length > 0 && (
          <div className="rounded-2xl border border-[#DED6C8] bg-[#FDFBF7] p-4 flex items-center justify-between gap-2 text-xs text-[#716B60]">
            <span>
              <RefreshCw className="inline h-3.5 w-3.5 mr-1 text-[#8D829F]" />
              Cross-house pathways integrate with {cores.length} planetary core basin(s) and{' '}
              {bottlenecks.length} bottleneck node(s).
            </span>
            <button
              type="button"
              onClick={() => onNavigateView('structural', 'criticality-bottlenecks')}
              className="font-medium text-[#A68B5E] hover:text-[#302E29] cursor-pointer shrink-0"
            >
              Inspect Bottlenecks →
            </button>
          </div>
        )}
      </div>
    </div>
  );
};

export default StructuralRelationalWorkspace;
