import React, { useEffect, useMemo, useState } from 'react';
import { ArrowUpRight, ChevronDown, Compass, RefreshCw, ShieldCheck } from 'lucide-react';
import Tooltip from '../Tooltip';
import AnalyticalDataGrid, { type AnalyticalGridColumn } from './AnalyticalDataGrid';
import AnalyticalKundliPanel from './AnalyticalKundliPanel';
import AvailabilityStateBadge from './AvailabilityStateBadge';
import DependencyFlowView, {
  type DependencyCycleHub,
  type DependencyFlowEdge,
  type DependencyFlowNode,
} from './DependencyFlowView';
import DiscreteHeatMatrix, {
  type HeatMatrixBadge,
  type HeatMatrixBadgeLegendItem,
  type HeatMatrixCell,
  type HeatMatrixLayerOption,
} from './DiscreteHeatMatrix';
import { useIntelligence } from './IntelligenceContext';
import { RelationalTopologyArchetype } from './PageArchetypeShells';
import { humanizeCopyText } from './humanizeIntelligence';
import VectorAxisStrip, { type VectorAxisItem } from './VectorAxisStrip';
import { PAI_DIMENSION_LABELS as PAI_DIM_LABELS } from './canonicalAxes';
import { AdaptiveSplitHeader } from './ui/AdaptiveSplitHeader';
import { BentoAccordion } from './ui/BentoAccordion';
import { SlidingSegmentedControl } from './ui/SlidingSegmentedControl';
import { useContainerBreakpoint } from './ui/useContainerBreakpoint';
import {
  boundHouseFromRef,
  boundPlanetFromRef,
  CategoryQuickTabs,
  InlineHouseFrameControl,
  PanelContextBar,
} from './views/sharedHelpers';
import {
  formatShortSign,
  JYOTISH_TERM_GLOSSARY,
  type ChartIntelligencePillarId,
  type ChartIntelligenceViewId,
  type IntelligenceViewDef,
  type LegacyIntelligenceRendererViewId,
  type PanelRenderContext,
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

function normalizeMutualPair(raw: unknown): string[] {
  if (Array.isArray(raw)) {
    return raw.map(cleanEntityLabel).filter((s) => s && s !== '—');
  }
  if (raw && typeof raw === 'object') {
    const rec = raw as AnyRec;
    if (rec.entityA != null && rec.entityB != null) {
      return [cleanEntityLabel(rec.entityA), cleanEntityLabel(rec.entityB)];
    }
    if (Array.isArray(rec.members)) {
      return rec.members.map(cleanEntityLabel).filter((s) => s && s !== '—');
    }
  }
  return [];
}

function normalizeCycleMembers(raw: unknown): string[] {
  if (Array.isArray(raw)) {
    return raw.map(cleanEntityLabel).filter((s) => s && s !== '—');
  }
  if (raw && typeof raw === 'object') {
    const rec = raw as AnyRec;
    if (Array.isArray(rec.members)) {
      return rec.members.map(cleanEntityLabel).filter((s) => s && s !== '—');
    }
    if (Array.isArray(rec.memberEntityIds)) {
      return rec.memberEntityIds.map(cleanEntityLabel).filter((s) => s && s !== '—');
    }
  }
  return [];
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

const CHART_STRUCTURE_VIEWS: Array<{ id: ChartIntelligenceViewId; label: string }> = [
  { id: 'planetary-relationship-matrix', label: 'Planetary Relationships' },
  { id: 'dispositor-networks', label: 'Dispositor Chains' },
  { id: 'influence-footprints', label: 'Influence Matrices' },
  { id: 'dominant-planetary-cores', label: 'Structural Patterns' },
  { id: 'criticality-bottlenecks', label: 'Dependencies & Resilience' },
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

const NATURAL_MALEFICS = new Set(['Saturn', 'Mars', 'Rahu', 'Ketu']);

const MAITRI_SCORE_LABELS: Record<
  number,
  { label: string; short: string; polarity: 'support' | 'neutral' | 'constraint' }
> = {
  2: { label: 'Adhi Mitra (Great Friend)', short: '+2', polarity: 'support' },
  1: { label: 'Mitra (Friend)', short: '+1', polarity: 'support' },
  0: { label: 'Sama (Neutral)', short: '0', polarity: 'neutral' },
  [-1]: { label: 'Shatru (Enemy)', short: '−1', polarity: 'constraint' },
  [-2]: { label: 'Adhi Shatru (Bitter Enemy)', short: '−2', polarity: 'constraint' },
};

const PLANET_MATRIX_LAYERS: HeatMatrixLayerOption[] = [
  { id: 'all', label: 'All' },
  { id: 'aspect', label: 'Aspects (Drishti)' },
  { id: 'conjunction', label: 'Conjunctions' },
  { id: 'dispositor', label: 'Dispositors' },
  { id: 'friendship', label: 'Friendships (Maitri)' },
  { id: 'affliction', label: 'Afflictions' },
];

const PLANET_BADGE_LEGEND: HeatMatrixBadgeLegendItem[] = [
  { code: 'Dr', label: 'Drishti', tone: 'neutral' },
  { code: 'Cj', label: 'Conjunction', tone: 'structural' },
  { code: 'Dp', label: 'Dispositor', tone: 'structural' },
  { code: 'M+', label: 'Maitri Friend', tone: 'support' },
  { code: 'Af', label: 'Affliction', tone: 'constraint' },
];

const HIM_LAYER_OPTIONS: HeatMatrixLayerOption[] = [
  { id: 'all', label: 'All' },
  { id: 'lordship', label: 'Lordship' },
  { id: 'exchange', label: 'Exchange' },
  { id: 'aspect', label: 'Aspect' },
  { id: 'occupation', label: 'Occupation' },
  { id: 'yoga', label: 'Yoga' },
];

const CONCENTRATION_SCOPE_TITLES: Record<string, { title: string; subtitle: string }> = {
  dispositional_authority: {
    title: 'Dispositional Authority Concentration',
    subtitle:
      'How upstream sign-dispositor dependency concentrates or spreads across planetary basins',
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

type PlanetPairInteraction = {
  source: string;
  target: string;
  aspects: Array<{ drishtiType: string }>;
  isConjunct: boolean;
  conjunctionHouse: number | null;
  conjunctionOrbDeg: number | null;
  dispositorLink: 'direct_sign' | 'parivartana' | 'stellar_lord' | null;
  maitriPair: AnyRec | null;
  afflictions: string[];
};

export interface StructuralRelationalWorkspaceProps {
  destination?: IntelligenceViewDef;
  viewId: LegacyIntelligenceRendererViewId;
  data: AnyRec;
  panelContext?: PanelRenderContext;
  onInspectEntity: (ref: string) => void;
  onNavigateView: (pillar: ChartIntelligencePillarId, view: ChartIntelligenceViewId) => void;
}

const StructuralRelationalWorkspace: React.FC<StructuralRelationalWorkspaceProps> = ({
  destination,
  viewId,
  data,
  panelContext,
  onInspectEntity,
  onNavigateView,
}) => {
  const { activeProfileId, targetDate, getCachedSlice, loadSlice, isLabMode, houseFrame } =
    useIntelligence();
  const effectiveHouseFrame = panelContext?.effectiveHouseFrame ?? houseFrame;
  const effectiveTargetDate = panelContext?.effectiveTargetDate ?? targetDate;
  const sliceOpts = useMemo(
    () => ({ houseFrame: effectiveHouseFrame, targetDate: effectiveTargetDate }),
    [effectiveHouseFrame, effectiveTargetDate]
  );
  const { ref: containerRef, isAtLeast } = useContainerBreakpoint<HTMLDivElement>();
  const showSideKundliSplit = isAtLeast('wide');

  useEffect(() => {
    void loadSlice('structural', false, sliceOpts);
    void loadSlice('dispositors', false, sliceOpts);
    void loadSlice('planets', false, sliceOpts);
  }, [loadSlice, sliceOpts]);

  const structuralData = useMemo(() => {
    if (destination?.sliceKey === 'structural') return data;
    return (getCachedSlice('structural', sliceOpts)?.data as AnyRec | undefined) || data;
  }, [data, destination?.sliceKey, getCachedSlice, sliceOpts]);

  const dispositorsData = useMemo(() => {
    if (destination?.sliceKey === 'dispositors') return data;
    return (getCachedSlice('dispositors', sliceOpts)?.data as AnyRec | undefined) || data;
  }, [data, destination?.sliceKey, getCachedSlice, sliceOpts]);

  const planetsData = useMemo(() => {
    if (destination?.sliceKey === 'planets') return data;
    return (getCachedSlice('planets', sliceOpts)?.data as AnyRec | undefined) || data;
  }, [data, destination?.sliceKey, getCachedSlice, sliceOpts]);

  const activeDestId =
    destination?.id ||
    (viewId === 'dispositors' ? 'dispositor-networks' : 'criticality-bottlenecks');

  // Interactive local controls
  const [dispositorFrame, setDispositorFrame] = useState<'D1' | 'D9'>('D1');
  const [showAspectOverlay, setShowAspectOverlay] = useState<boolean>(false);
  const [showStellarOverlay, setShowStellarOverlay] = useState<boolean>(false);

  const [planetMatrixScope, setPlanetMatrixScope] = useState<'all9' | 'classical7'>('all9');
  const [planetMatrixLayer, setPlanetMatrixLayer] = useState<
    'all' | 'aspect' | 'conjunction' | 'dispositor' | 'friendship' | 'affliction'
  >('all');
  const [selectedPlanetPair, setSelectedPlanetPair] = useState<{
    source: string;
    target: string;
  } | null>(null);
  const [aspectFilter, setAspectFilter] = useState<
    'all' | 'special' | 'planet_targets' | 'house_targets'
  >('all');

  const boundPlanet = boundPlanetFromRef(panelContext?.boundEntityRef);
  const boundHouse = boundHouseFromRef(panelContext?.boundEntityRef);

  const [footprintLayer, setFootprintLayer] = useState<
    'all' | 'occupied' | 'governed' | 'aspected'
  >('all');
  const [selectedFootprintPlanet, setSelectedFootprintPlanet] = useState<string>(
    () => boundPlanet || 'Saturn'
  );
  const [himLayer, setHimLayer] = useState<
    'all' | 'lordship' | 'exchange' | 'aspect' | 'occupation' | 'yoga'
  >('all');
  const [selectedHimEdge, setSelectedHimEdge] = useState<AnyRec | null>(null);

  // Interactive Kundli synchronization state
  const [hoveredKundliPlanet, setHoveredKundliPlanet] = useState<string | null>(null);
  const [lockedKundliPlanet, setLockedKundliPlanet] = useState<string | null>(
    () => boundPlanet
  );
  const [lockedKundliHouse, setLockedKundliHouse] = useState<number | null>(
    () => boundHouse
  );
  const [mobileKundliOpen, setMobileKundliOpen] = useState<boolean>(true);

  const bindingSyncKey = `${activeProfileId || ''}|${effectiveTargetDate}|${effectiveHouseFrame}|${panelContext?.panelId || ''}|${boundPlanet || ''}|${boundHouse ?? ''}`;
  useEffect(() => {
    if (boundPlanet) {
      setSelectedFootprintPlanet(boundPlanet);
      setLockedKundliPlanet(boundPlanet);
    }
    if (boundHouse !== null) {
      setLockedKundliHouse(boundHouse);
    }
  }, [bindingSyncKey, boundHouse, boundPlanet]);

  const inlineFrameControl =
    destination?.categoryId !== 'houses' ? (
      <InlineHouseFrameControl
        panelContext={panelContext}
        compact={Boolean(panelContext)}
      />
    ) : null;

  const panelContextBar = (
    <PanelContextBar
      panelContext={panelContext}
      currentEntityRef={
        boundHouse !== null && lockedKundliHouse !== null
          ? `house:${lockedKundliHouse}`
          : boundPlanet
          ? `planet:${selectedFootprintPlanet}`
          : undefined
      }
      onResetToBound={() => {
        if (boundPlanet) {
          setSelectedFootprintPlanet(boundPlanet);
          setLockedKundliPlanet(boundPlanet);
        }
        if (boundHouse !== null) {
          setLockedKundliHouse(boundHouse);
        }
      }}
    />
  );

  // Extract normalized datasets
  const relSummary = useMemo(() => {
    const dRel = asRec(dispositorsData.relationalSummary);
    const pRel = asRec(planetsData.relationalSummary);
    if (effectiveHouseFrame !== 'whole_sign') {
      return Object.keys(pRel).length > 0 &&
        (!pRel.houseFrame || String(pRel.houseFrame) === effectiveHouseFrame)
        ? pRel
        : {};
    }
    return Object.keys(dRel).length > 0 ? dRel : pRel;
  }, [dispositorsData.relationalSummary, planetsData.relationalSummary, effectiveHouseFrame]);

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

  const allGrahas = useMemo(
    () => [...asArr(planetsData.classicalPlanets), ...asArr(planetsData.lunarNodes)],
    [planetsData.classicalPlanets, planetsData.lunarNodes]
  );

  const authorityConcentrations = useMemo(() => {
    const raw = structuralData.authorityConcentration;
    if (Array.isArray(raw)) return raw.map(asRec);
    if (raw && typeof raw === 'object') return Object.values(raw as AnyRec).map(asRec);
    return [];
  }, [structuralData.authorityConcentration]);

  // Quick Category Navigation Bar
  const canonicalActiveDestId =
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

  const quickNavBar = (
    <div className="border-b border-[#DED6C8] pb-3 flex flex-wrap items-center justify-between gap-2.5">
      <div className="min-w-0 flex-1">
        <CategoryQuickTabs
          items={CHART_STRUCTURE_VIEWS.map((v) => ({
            pillar: 'structure' as ChartIntelligencePillarId,
            view: v.id,
            label: v.label,
          }))}
          activeViewId={canonicalActiveDestId}
          onNavigateView={onNavigateView}
          ariaLabel="Chart Structure tabs"
        />
      </div>
      <div className="flex items-center gap-2 ml-auto">
        {!showSideKundliSplit && (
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
        <span className="ci-num tabular-nums text-[10.5px] uppercase tracking-wider text-[#8B8275] whitespace-nowrap shrink-0">
          Independent Axes · Non-Collapsed
        </span>
      </div>
    </div>
  );

  // Build unified 9×9 Planet-to-Planet Interaction lookup (used in View 8 & Dispositors overlays)
  const { planetPositionsByName, pairInteractionMap } = useMemo(() => {
    const posMap = new Map<string, AnyRec>();
    for (const g of allGrahas) {
      const name = String(g.planet || '');
      if (name) posMap.set(name, g);
    }

    const maitriPairs = asArr(relSummary.panchadhaMaitriPairs);
    const maitriLookup = new Map<string, AnyRec>();
    for (const pr of maitriPairs) {
      maitriLookup.set(`${String(pr.source)}::${String(pr.target)}`, pr);
    }

    const drishtiEdges = asArr(relSummary.grahaDrishtiEdges).filter(
      (e) => e.targetKind === 'planet'
    );
    const drishtiLookup = new Map<string, Array<{ drishtiType: string }>>();
    for (const edge of drishtiEdges) {
      const key = `${String(edge.source)}::${String(edge.target)}`;
      const list = drishtiLookup.get(key) || [];
      list.push({ drishtiType: String(edge.drishtiType || '7th_full') });
      drishtiLookup.set(key, list);
    }

    // Also include aspectedPlanets from planetHouseFootprintMatrix if edge missing
    for (const fp of asArr(relSummary.planetHouseFootprintMatrix)) {
      const src = String(fp.planet || '');
      for (const tgt of asArr<string>(fp.aspectedPlanets)) {
        const key = `${src}::${tgt}`;
        if (!drishtiLookup.has(key)) {
          drishtiLookup.set(key, [{ drishtiType: 'graha_drishti' }]);
        }
      }
    }

    // Dispositor map (subject -> directDispositorSubject) & Parivartana
    const subjectDeps = asArr(d1.subjectDependencies);
    const directDispLookup = new Map<string, string>();
    const stellarLordLookup = new Map<string, string>();
    const parivartanaSet = new Set<string>();

    for (const sp of subjectDeps) {
      const s = String(sp.subject || '');
      const d = String(sp.directDispositorSubject || '');
      if (s && d && s !== d) {
        directDispLookup.set(s, d);
      }
      if (s && sp.nakshatraLordSubject) {
        stellarLordLookup.set(s, String(sp.nakshatraLordSubject));
      }
    }
    for (const rawPair of asArr<unknown>(d1.mutualDispositorPairs)) {
      const pair = normalizeMutualPair(rawPair);
      if (pair.length >= 2) {
        const a = pair[0];
        const b = pair[1];
        parivartanaSet.add(`${a}::${b}`);
        parivartanaSet.add(`${b}::${a}`);
      }
    }
    // Detect implicit mutual sign reception too
    for (const [a, b] of directDispLookup.entries()) {
      if (directDispLookup.get(b) === a) {
        parivartanaSet.add(`${a}::${b}`);
        parivartanaSet.add(`${b}::${a}`);
      }
    }

    const interactions = new Map<string, PlanetPairInteraction>();
    for (const rowG of ALL_NINE_GRAHAS) {
      for (const colG of ALL_NINE_GRAHAS) {
        if (rowG === colG) continue;
        const key = `${rowG}::${colG}`;
        const posA = posMap.get(rowG);
        const posB = posMap.get(colG);
        const pA = asRec(posA?.positions);
        const pB = asRec(posB?.positions);

        const hA = typeof pA.d1House === 'number' ? pA.d1House : null;
        const hB = typeof pB.d1House === 'number' ? pB.d1House : null;
        const sameHouse = hA !== null && hB !== null && hA === hB;
        const sameSign = Boolean(pA.sign && pB.sign && pA.sign === pB.sign);

        // Fallback to footprint associatedPlanets if positions absent
        const fpA = asArr(relSummary.planetHouseFootprintMatrix).find(
          (f) => String(f.planet) === rowG
        );
        const associatedMatch = asArr<string>(fpA?.associatedPlanets).includes(colG);
        const isConjunct = sameHouse || sameSign || associatedMatch;
        const degA = typeof pA.degreeInSign === 'number' ? pA.degreeInSign : null;
        const degB = typeof pB.degreeInSign === 'number' ? pB.degreeInSign : null;
        const conjunctionOrbDeg =
          isConjunct && degA !== null && degB !== null
            ? Number(Math.abs(degA - degB).toFixed(1))
            : null;

        const aspects = drishtiLookup.get(key) || [];

        let dispositorLink: PlanetPairInteraction['dispositorLink'] = null;
        if (parivartanaSet.has(key)) {
          dispositorLink = 'parivartana';
        } else if (directDispLookup.get(rowG) === colG) {
          dispositorLink = 'direct_sign';
        } else if (stellarLordLookup.get(rowG) === colG) {
          dispositorLink = 'stellar_lord';
        }

        const maitriPair = maitriLookup.get(key) || null;
        const compoundScore =
          maitriPair && typeof maitriPair.compoundScore === 'number'
            ? maitriPair.compoundScore
            : null;

        const afflictions: string[] = [];
        if (NATURAL_MALEFICS.has(rowG) && aspects.length > 0) {
          afflictions.push(`${rowG} casts ${humanize(aspects[0].drishtiType)} sight onto ${colG}`);
        }
        if (NATURAL_MALEFICS.has(rowG) && isConjunct) {
          afflictions.push(`${rowG} co-occupies H${hA ?? '—'} with ${colG}`);
        }
        if (rowG === 'Sun' && isConjunct && Boolean(asRec(posB?.operating).isCombust)) {
          afflictions.push(`Solar combustion proximity on ${colG}`);
        }
        if (compoundScore !== null && compoundScore <= -1 && (aspects.length > 0 || isConjunct)) {
          afflictions.push(
            `Compound enmity (${String(maitriPair?.compoundRelation || 'Shatru')}) with active contact`
          );
        }

        interactions.set(key, {
          source: rowG,
          target: colG,
          aspects,
          isConjunct,
          conjunctionHouse: isConjunct ? hA : null,
          conjunctionOrbDeg,
          dispositorLink,
          maitriPair,
          afflictions,
        });
      }
    }

    return {
      planetPositionsByName: posMap,
      pairInteractionMap: interactions,
    };
  }, [allGrahas, d1.mutualDispositorPairs, d1.subjectDependencies, relSummary]);

  const renderActiveView = () => {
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

    const bottleneckTargets = new Set(
      bottlenecks.map((b) => cleanEntityLabel(b.limitingNodeEntityId || b.targetEntityId))
    );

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
            isBottleneck: bottleneckTargets.has(lbl),
            hasDisjointBackup: members.length === 1 && !bottleneckTargets.has(lbl),
            note: humanizeCopyText(
              String(core.conditionSummary || `Core Basin ${idx + 1}`),
              isLabMode
            ),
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
            isBottleneck: bottleneckTargets.has(extLbl),
            note: `Feeds into ${members.map(cleanEntityLabel).join('–')} core`,
          });
        }
        if (members[0]) {
          coreEdges.push({
            fromId: extLbl,
            toId: cleanEntityLabel(members[0]),
            kind: bottleneckTargets.has(extLbl) ? 'bottleneck' : 'primary',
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

    return (
      <div className="space-y-5">
        {quickNavBar}
        {panelContextBar}
        {inlineFrameControl}

        {/* Level-1 Observatory Warm Obsidian Concentration & Multi-Factor Cohesion Anchor */}
        <section className="rounded-3xl bg-gradient-to-br from-[#25221E] to-[#2F2B26] text-[#F4EFE6] border border-[#3D3830]/20 ci-cq-card-pad space-y-4">
          <AdaptiveSplitHeader
            align="start"
            className="border-b border-[#F4EFE6]/12 pb-4"
            eyebrow={
              <span className="ci-num tabular-nums text-[10.5px] uppercase tracking-[0.14em] text-[#B8965A]">
                {isLabMode
                  ? 'Topological Cohesion · Herfindahl Concentration (C = Σpᵢ²)'
                  : 'Structural Cores & Chart Cohesion Summary'}
              </span>
            }
            title={
              <h2 className="ci-display ci-cq-text-hero font-semibold leading-tight text-[#F4EFE6]">
                {d1.hasSingleFinalDispositor
                  ? `Anchored by Single Final Dispositor (${cleanEntityLabel(
                      d1.singleFinalDispositorEntityId
                    )})`
                  : `Multi-Basin Architecture · ${cores.length} Planetary Core${
                      cores.length === 1 ? '' : 's'
                    }`}
              </h2>
            }
            actions={
              <button
                type="button"
                onClick={() => onNavigateView('structure', 'criticality-bottlenecks')}
                className="min-h-[40px] inline-flex items-center gap-1.5 rounded-xl border border-[#B8965A]/55 bg-[#332E28]/85 px-3.5 py-1.5 text-xs font-bold text-[#F4EFE6] hover:border-[#B8965A] hover:bg-[#332E28] transition-colors cursor-pointer whitespace-nowrap shrink-0"
              >
                <span>Bottlenecks &amp; Backup Routes ({bottlenecks.length})</span>
                <ArrowUpRight className="h-3.5 w-3.5 text-[#B8965A]" />
              </button>
            }
          />

          <div className="ci-cq-grid-5-kpi gap-3">
            <div className="rounded-xl border border-[#F4EFE6]/10 bg-[#332E28]/60 px-3.5 py-2.5 space-y-1">
              <p className="ci-num tabular-nums text-[10px] uppercase tracking-wider text-[#F4EFE6]/65">
                {isLabMode ? 'D1 Herfindahl DCI' : 'D1 Hub Concentration'}
              </p>
              <p className="ci-num tabular-nums text-[22px] font-semibold text-[#F4EFE6]">
                {d1Dci != null ? d1Dci.toFixed(2) : '—'}
              </p>
              <p className="text-[11px] text-[#F4EFE6]/70">
                {terminalBasins.length || cores.length} terminal basin(s)
              </p>
            </div>

            <div className="rounded-xl border border-[#F4EFE6]/10 bg-[#332E28]/60 px-3.5 py-2.5 space-y-1">
              <p className="ci-num tabular-nums text-[10px] uppercase tracking-wider text-[#F4EFE6]/65">
                {isLabMode ? 'D9 Herfindahl DCI' : 'D9 Hub Concentration'}
              </p>
              <p className="ci-num tabular-nums text-[22px] font-semibold text-[#F4EFE6]">
                {d9Dci != null ? d9Dci.toFixed(2) : '—'}
              </p>
              <p className="text-[11px] text-[#F4EFE6]/70">
                {d9.hasSingleFinalDispositor
                  ? `Final: ${cleanEntityLabel(d9.singleFinalDispositorEntityId)}`
                  : 'Distributed D9 hubs'}
              </p>
            </div>

            <div className="rounded-xl border border-[#F4EFE6]/10 bg-[#332E28]/60 px-3.5 py-2.5 space-y-1">
              <p className="ci-num tabular-nums text-[10px] uppercase tracking-wider text-[#F4EFE6]/65">
                Self-Disposited
              </p>
              <p className="ci-num tabular-nums text-[22px] font-semibold text-[#B8965A]">
                {selfDisposited.length}
              </p>
              <p className="text-[11px] text-[#F4EFE6]/70 truncate">
                {selfDisposited.length > 0 ? selfDisposited.map(cleanEntityLabel).join(', ') : 'None'}
              </p>
            </div>

            <div className="rounded-xl border border-[#F4EFE6]/10 bg-[#332E28]/60 px-3.5 py-2.5 space-y-1">
              <p className="ci-num tabular-nums text-[10px] uppercase tracking-wider text-[#F4EFE6]/65">
                Redundancy Routes
              </p>
              <p className="ci-num tabular-nums text-[22px] font-semibold text-[#82A58A]">
                {String(spRobust.redundancyPathwaysCount ?? alternativePathways.length)}
              </p>
              <p className="text-[11px] text-[#F4EFE6]/70">Disjoint backup paths</p>
            </div>

            <div className="rounded-xl border border-[#F4EFE6]/10 bg-[#332E28]/60 px-3.5 py-2.5 space-y-1">
              <p className="ci-num tabular-nums text-[10px] uppercase tracking-wider text-[#F4EFE6]/65">
                Multi-Factor Cohesion
              </p>
              <p className="ci-num tabular-nums text-[22px] font-semibold text-[#F4EFE6]">
                {String(spRobustCounts.robustFindingsCount ?? 0)}
                <span className="text-xs font-normal text-[#F4EFE6]/65">
                  {' '}
                  robust · {activePatterns.length} patterns
                </span>
              </p>
              <p className="text-[11px] text-[#F4EFE6]/70">
                Sensitivity shifts: {String(spRobust.sensitivityChangesCount ?? 0)}
              </p>
            </div>
          </div>
        </section>

        {/* Bento: Interactive Dispositor Kundli Lens + Collective Core Basins */}
        <div className="ci-cq-kundli-bento gap-4 items-start">
          {(showSideKundliSplit || mobileKundliOpen) && (
            <div className="ci-cq-sticky-side">
            <AnalyticalKundliPanel
              initialLens="dispositors"
              houseFrame={effectiveHouseFrame}
              targetDate={effectiveTargetDate}
              allowedLenses={['dispositors', 'lordship-kendra', 'standard']}
              hoveredPlanetExternal={hoveredKundliPlanet}
              defaultSelectedPlanet={lockedKundliPlanet}
              compact
              title="D1 Dispositor Basins & Cores"
              onSelectPlanet={(p) => setLockedKundliPlanet(p)}
              onInspectEntity={onInspectEntity}
            />
          </div>
          )}

          <div className="rounded-2xl border border-[#DED6C8] bg-[#FDFBF7] ci-cq-card-pad space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#DED6C8] pb-2.5">
              <h3 className="ci-display text-[18px] font-semibold text-[#3D3830]">
                Collective Core Basins ({cores.length})
              </h3>
              <span className="ci-num tabular-nums text-[10.5px] text-[#8B8275]">
                Hover or click a basin to spotlight its planets on the Kundli
              </span>
            </div>

            {cores.length === 0 ? (
              <p className="text-xs text-[#8B8275]">
                No multi-planet mutual cycle or self-disposited anchor recorded on this chart.
              </p>
            ) : (
              <div className="divide-y divide-[#DED6C8]">
                {cores.map((c, idx) => {
                  const members = asArr<string>(c.memberEntities);
                  const inbound = asArr<string>(c.externalInboundDependents);
                  const primaryMember = members[0] ? cleanEntityLabel(members[0]) : null;
                  return (
                    <div
                      key={String(c.coreId || idx)}
                      onMouseEnter={() => primaryMember && setHoveredKundliPlanet(primaryMember)}
                      onMouseLeave={() => setHoveredKundliPlanet(null)}
                      onClick={() => primaryMember && setLockedKundliPlanet(primaryMember)}
                      className="py-3.5 first:pt-1 last:pb-1 ci-cq-row-stack text-xs rounded-xl px-2 -mx-2 hover:bg-[#FAF7F2] transition-colors cursor-pointer"
                    >
                      <div className="space-y-1 min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <h4 className="ci-display text-[17px] font-semibold text-[#3D3830]">
                            {members.map(cleanEntityLabel).join(' ⇄ ')}
                          </h4>
                          <span className="ci-num tabular-nums text-[10.5px] uppercase text-[#2D6A4F] font-semibold">
                            ✓ {members.length > 1 ? 'Closed Cycle' : 'Terminal Sink'}
                          </span>
                          <span className="text-[#DED6C8]">·</span>
                          <span className="text-[11px] uppercase tracking-wider text-[#8B8275]">
                            {humanize(c.coreType)}
                          </span>
                        </div>
                        <p className="text-[#5C5449] leading-relaxed">
                          {humanizeCopyText(String(c.conditionSummary || ''), isLabMode)}
                        </p>
                        {inbound.length > 0 && (
                          <p className="text-[11px] text-[#8B8275]">
                            Inbound feeders: {inbound.map(cleanEntityLabel).join(' · ')}
                          </p>
                        )}
                      </div>
                      <div className="flex flex-wrap items-center gap-1.5 shrink-0">
                        {members.map((m) => {
                          const lbl = cleanEntityLabel(m);
                          return (
                            <button
                              key={m}
                              type="button"
                              onMouseEnter={(e) => {
                                e.stopPropagation();
                                setHoveredKundliPlanet(lbl);
                              }}
                              onClick={(e) => {
                                e.stopPropagation();
                                setLockedKundliPlanet(lbl);
                                onInspectEntity(normalizeEntityRef(m));
                              }}
                              className="min-h-[36px] rounded-lg border border-[#DED6C8] bg-[#FAF7F2] px-2.5 py-1 font-bold text-[#3D3830] hover:border-[#B8965A] cursor-pointer"
                            >
                              {lbl} ↗
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>

        <RelationalTopologyArchetype
          graph={
            <DependencyFlowView
              title={
                isLabMode
                  ? 'Dominant Planetary Cores & Tarjan Basin Architecture'
                  : 'Dominant Planetary Cores & Dispositor Basins'
              }
              subtitle="Highlights self-disposited sinks, closed dispositor loops, and bottlenecks. Click any node to trace upstream/downstream chains."
              nodes={coreNodes}
              edges={coreEdges.length > 0 ? coreEdges : undefined}
              cycles={coreCycles}
              isLabMode={isLabMode}
              onSelectEntity={onInspectEntity}
            />
          }
          secondary={
            <div className="space-y-5">
              {/* Governing Authority Distribution (Herfindahl C) */}
              {authorityConcentrations.length > 0 && (
                <div className="rounded-2xl border border-[#DED6C8] bg-[#FDFBF7] p-5 space-y-4">
                  <div className="flex flex-wrap items-baseline justify-between gap-2 border-b border-[#DED6C8] pb-2.5">
                    <div>
                      <h2 className="ci-display text-[18px] font-semibold text-[#3D3830]">
                        Governing Authority Concentration Across Structural Scopes
                      </h2>
                      <p className="text-xs text-[#8B8275]">
                        {isLabMode
                          ? 'Neutral Herfindahl concentration (C = Σpᵢ²) showing hub distribution without ranking chart quality.'
                          : 'Shows how planetary responsibilities cluster across chart hubs without ranking chart quality.'}
                      </p>
                    </div>
                    <span className="ci-num tabular-nums text-[10.5px] text-[#8B8275]">
                      Neutral Structural Importance
                    </span>
                  </div>

                  <div className="ci-cq-grid-2 gap-6">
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
                        <div key={scopeKey} className="space-y-3">
                          <div className="flex items-start justify-between gap-2">
                            <div>
                              <h3 className="ci-display text-[16px] font-semibold text-[#3D3830]">
                                {meta.title}
                              </h3>
                              <p className="text-[11px] text-[#8B8275]">{meta.subtitle}</p>
                            </div>
                            <span className="ci-num tabular-nums text-[11px] font-semibold text-[#3D3830] shrink-0">
                              {typeof scopeRec.effectiveHubsCount === 'number'
                                ? `${scopeRec.effectiveHubsCount.toFixed(1)} hubs`
                                : ''}
                              {isLabMode && cVal != null ? ` · C=${cVal.toFixed(2)}` : ''}
                            </span>
                          </div>

                          <div className="space-y-2.5">
                            {shares.slice(0, 6).map((sh) => {
                              const pct = Math.round(Number(sh.share ?? 0) * 100);
                              const lbl = String(sh.label || cleanEntityLabel(sh.entityId));
                              return (
                                <button
                                  key={String(sh.entityId)}
                                  type="button"
                                  onMouseEnter={() => setHoveredKundliPlanet(cleanEntityLabel(sh.entityId))}
                                  onMouseLeave={() => setHoveredKundliPlanet(null)}
                                  onClick={() => {
                                    setLockedKundliPlanet(cleanEntityLabel(sh.entityId));
                                    onInspectEntity(normalizeEntityRef(sh.entityId));
                                  }}
                                  className="w-full text-left space-y-1 group cursor-pointer"
                                >
                                  <div className="flex items-center justify-between text-xs">
                                    <span className="font-bold text-[#3D3830] group-hover:text-[#B8965A]">
                                      {lbl}
                                    </span>
                                    <span className="ci-num tabular-nums text-[#8B8275]">
                                      {pct}% ({String(sh.rawCount ?? 0)})
                                    </span>
                                  </div>
                                  <div className="h-2.5 w-full rounded-full bg-[#ECE5D9] overflow-hidden">
                                    <div
                                      className="h-full rounded-full bg-[#25221E] group-hover:bg-[#B8965A] transition-colors"
                                      style={{ width: `${Math.min(100, Math.max(4, pct))}%` }}
                                    />
                                  </div>
                                </button>
                              );
                            })}
                          </div>

                          {topHubs.length > 0 && (
                            <div className="flex flex-wrap items-center gap-1.5 border-t border-[#DED6C8] pt-2 text-[11px]">
                              <span className="text-[#8B8275]">Top hubs:</span>
                              {topHubs.map((hub) => (
                                <button
                                  key={hub}
                                  type="button"
                                  onClick={() => onInspectEntity(normalizeEntityRef(hub))}
                                  className="rounded-lg border border-[#DED6C8] bg-[#FAF7F2] px-2 py-0.5 font-bold text-[#3D3830] hover:border-[#B8965A] cursor-pointer"
                                >
                                  {cleanEntityLabel(hub)} ↗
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
                <div className="rounded-2xl border border-[#DED6C8] bg-[#FDFBF7] p-5 space-y-3">
                  <div className="flex flex-wrap items-baseline justify-between gap-2 border-b border-[#DED6C8] pb-2.5">
                    <div>
                      <h2 className="ci-display text-[18px] font-semibold text-[#3D3830]">
                        Emergent Topological Patterns ({activePatterns.length} Active)
                      </h2>
                      <p className="text-xs text-[#8B8275]">
                        Whole-chart architectural descriptors derived from dependency, divisional, and house clustering.
                      </p>
                    </div>
                    <span className="ci-num tabular-nums text-[10.5px] text-[#8B8275]">
                      {isLabMode ? 'Non-predictive descriptors' : 'Neutral structural summary'}
                    </span>
                  </div>

                  <div className="divide-y divide-[#DED6C8]">
                    {activePatterns.map((p, idx) => {
                      const entities = asArr<string>(p.primaryEntities);
                      return (
                        <div
                          key={String(p.patternId || idx)}
                          className="py-3 first:pt-1 ci-cq-row-stack text-xs"
                        >
                          <div className="space-y-1 min-w-0 flex-1">
                            <div className="flex items-center gap-2">
                              <span className="ci-num tabular-nums text-[11px] font-semibold text-[#2D6A4F]">
                                ✓ ACTIVE
                              </span>
                              <h3 className="ci-display text-[16px] font-semibold text-[#3D3830]">
                                {String(p.label || p.patternId)}
                              </h3>
                            </div>
                            <p className="text-[#5C5449] leading-relaxed">
                              {humanizeCopyText(
                                String(p.evidenceSummary || p.summary || ''),
                                isLabMode
                              )}
                            </p>
                          </div>
                          {entities.length > 0 && (
                            <div className="flex flex-wrap gap-1.5 shrink-0">
                              {entities.map((ent) => (
                                <button
                                  key={ent}
                                  type="button"
                                  onClick={() => onInspectEntity(normalizeEntityRef(ent))}
                                  className="min-h-[34px] rounded-lg border border-[#DED6C8] bg-[#FAF7F2] px-2.5 py-1 font-bold text-[#3D3830] hover:border-[#B8965A] cursor-pointer"
                                >
                                  {cleanEntityLabel(ent)} ↗
                                </button>
                              ))}
                            </div>
                          )}
                        </div>
                      );
                    })}
                    {inactivePatterns.map((p, idx) => (
                      <div
                        key={`inact-${String(p.patternId || idx)}`}
                        className="py-2.5 text-xs text-[#8B8275] ci-cq-row-stack"
                      >
                        <span className="font-medium text-[#5C5449]">
                          · {String(p.label || humanize(p.patternId))} (Evaluated Non-Triggered)
                        </span>
                        <span className="text-[11px]">
                          {humanizeCopyText(String(p.evidenceSummary || ''), isLabMode)}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Chart Structural Balance (Elements, Modalities, Angularity, Hemispheres & Sect) */}
              {Object.keys(structProfile).length > 0 && (
                <div className="rounded-2xl border border-[#DED6C8] bg-[#FDFBF7] p-5 space-y-4 text-xs">
                  <div className="flex flex-wrap items-baseline justify-between gap-2 border-b border-[#DED6C8] pb-2.5">
                    <div>
                      <h2 className="ci-display text-[18px] font-semibold text-[#3D3830]">
                        Chart Structural Balance, Angularity &amp; Sect Profile
                      </h2>
                      <p className="text-xs text-[#8B8275]">
                        Elemental temperament, sign modalities, house cadence, hemisphere weight, and chart sect preserved uncollapsed.
                      </p>
                    </div>
                    {structProfile.lagnaElement && (
                      <span className="ci-num tabular-nums text-[11px] font-medium text-[#8B6D34] capitalize">
                        Lagna: {String(structProfile.lagnaElement)} ·{' '}
                        {String(structProfile.lagnaModality || '—')}
                      </span>
                    )}
                  </div>

                  <div className="ci-cq-tattva-grid gap-5">
                    <div className="space-y-2.5 ci-cq-tattva-cell">
                      <p className="ci-num tabular-nums text-[10.5px] font-semibold uppercase tracking-wider text-[#8B6D34]">
                        Elements (Tattvas)
                      </p>
                      {(['fire', 'earth', 'air', 'water'] as const).map((el) => {
                        const rec = asRec(spElements[el]);
                        const count = Number(rec.count ?? 0);
                        const pls = asArr<string>(rec.planets);
                        return (
                          <div key={el} className="space-y-1">
                            <div className="flex items-center justify-between">
                              <span className="font-medium capitalize text-[#3D3830]">{el}</span>
                              <span className="ci-num tabular-nums font-semibold text-[#3D3830]">
                                {count}
                              </span>
                            </div>
                            <div className="h-2.5 rounded-full bg-[#ECE5D9] overflow-hidden">
                              <div
                                className="h-full rounded-full bg-[#25221E]"
                                style={{ width: `${Math.min(100, (count / 9) * 100)}%` }}
                              />
                            </div>
                            {pls.length > 0 && (
                              <p className="text-[11px] text-[#8B8275]">
                                {pls.map((pl, pIdx) => (
                                  <React.Fragment key={pl}>
                                    {pIdx > 0 && ' · '}
                                    <button
                                      type="button"
                                      onClick={() => onInspectEntity(`planet:${pl}`)}
                                      className="font-semibold hover:text-[#B8965A] underline decoration-[#DED6C8] cursor-pointer"
                                    >
                                      {pl}
                                    </button>
                                  </React.Fragment>
                                ))}
                              </p>
                            )}
                          </div>
                        );
                      })}
                    </div>

                    <div className="space-y-2.5 ci-cq-tattva-cell">
                      <p className="ci-num tabular-nums text-[10.5px] font-semibold uppercase tracking-wider text-[#8B6D34]">
                        Modalities (Gunas)
                      </p>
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
                              <span className="font-medium text-[#3D3830]">{mod.label}</span>
                              <span className="ci-num tabular-nums font-semibold text-[#3D3830]">
                                {count}
                              </span>
                            </div>
                            <div className="h-2.5 rounded-full bg-[#ECE5D9] overflow-hidden">
                              <div
                                className="h-full rounded-full bg-[#B8965A]"
                                style={{ width: `${Math.min(100, (count / 9) * 100)}%` }}
                              />
                            </div>
                            {pls.length > 0 && (
                              <p className="text-[11px] text-[#8B8275]">{pls.join(' · ')}</p>
                            )}
                          </div>
                        );
                      })}
                    </div>

                    <div className="space-y-2.5 ci-cq-tattva-cell">
                      <p className="ci-num tabular-nums text-[10.5px] font-semibold uppercase tracking-wider text-[#8B6D34]">
                        House Angularity
                      </p>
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
                              <span className="font-medium text-[#3D3830]">{ang.label}</span>
                              <span className="ci-num tabular-nums font-semibold text-[#3D3830]">
                                {count}
                              </span>
                            </div>
                            <div className="h-2.5 rounded-full bg-[#ECE5D9] overflow-hidden">
                              <div
                                className="h-full rounded-full bg-[#2D6A4F]"
                                style={{ width: `${Math.min(100, (count / 9) * 100)}%` }}
                              />
                            </div>
                            {pls.length > 0 && (
                              <p className="text-[11px] text-[#8B8275]">{pls.join(' · ')}</p>
                            )}
                          </div>
                        );
                      })}
                    </div>

                    <div className="space-y-2 ci-cq-tattva-cell">
                      <p className="ci-num tabular-nums text-[10.5px] font-semibold uppercase tracking-wider text-[#8B6D34]">
                        Hemispheres &amp; Sect
                      </p>
                      <div className="space-y-1.5 ci-num tabular-nums">
                        <div className="flex justify-between">
                          <span className="text-[#8B8275]">East / West:</span>
                          <strong className="text-[#3D3830]">
                            {Number(
                              asRec(spHemispheres.easternH10ToH3).count ??
                                spHemispheres.easternCount ??
                                0
                            )}{' '}
                            /{' '}
                            {Number(
                              asRec(spHemispheres.westernH4ToH9).count ??
                                spHemispheres.westernCount ??
                                0
                            )}
                          </strong>
                        </div>
                        <div className="flex justify-between">
                          <span className="text-[#8B8275]">Upper / Lower:</span>
                          <strong className="text-[#3D3830]">
                            {Number(
                              asRec(spHemispheres.upperHorizonH7ToH12).count ??
                                spHemispheres.upperCount ??
                                0
                            )}{' '}
                            /{' '}
                            {Number(
                              asRec(spHemispheres.lowerHorizonH1ToH6).count ??
                                spHemispheres.lowerCount ??
                                0
                            )}
                          </strong>
                        </div>
                      </div>
                      <div className="border-t border-[#DED6C8] pt-2">
                        <p className="font-semibold text-[#3D3830] capitalize">
                          Sect: {humanize(spSect.chartSect || 'evaluated')} (Sun H
                          {String(spSect.sunHouse ?? '—')})
                        </p>
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {/* 10D PAI Vectors */}
              {allGrahas.length > 0 && (
                <BentoAccordion
                  defaultOpen
                  title={
                    isLabMode
                      ? '10D Planetary Authority Vectors (PAI)'
                      : 'Planetary Authority Profiles'
                  }
                  subtitle="Independent 10-axis structural vectors per Graha without composite score flattening"
                  badge={
                    <span className="ci-num tabular-nums text-[10.5px] font-semibold text-[#8B8275]">
                      {allGrahas.length} Grahas
                    </span>
                  }
                >
                  <div className="ci-cq-grid-2 gap-4">
                    {allGrahas.map((p) => (
                      <div
                        key={String(p.entityRef)}
                        onMouseEnter={() => setHoveredKundliPlanet(String(p.planet))}
                        onMouseLeave={() => setHoveredKundliPlanet(null)}
                        className="border-t border-[#DED6C8] pt-3 space-y-2"
                      >
                        <div className="flex items-center justify-between text-xs">
                          <button
                            type="button"
                            onClick={() => {
                              setLockedKundliPlanet(String(p.planet));
                              onInspectEntity(String(p.entityRef));
                            }}
                            className="ci-display text-[15px] font-bold text-[#3D3830] hover:text-[#B8965A] cursor-pointer"
                          >
                            {String(p.planet)} ↗
                          </button>
                          <span className="ci-num tabular-nums text-[10.5px] text-[#8B8275]">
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
                            state:
                              (slot.measurementState as VectorAxisItem['state']) || 'measured',
                            polarity: 'structural',
                          }))}
                          onSelectAxis={() => onInspectEntity(String(p.entityRef))}
                        />
                      </div>
                    ))}
                  </div>
                </BentoAccordion>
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
          <span className="font-semibold text-[#3D3830]">
            {cleanEntityLabel(r.criticalTargetEntityId)}
            {Boolean(r.isMandatoryDominator) && (
              <span className="ml-1.5 ci-num tabular-nums text-[10.5px] text-[#9E4438]">
                ▲ Mandatory
              </span>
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
          <span className="ci-num tabular-nums text-[#9E4438]">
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
          <span className="ci-num tabular-nums text-[#2D6A4F]">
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

    // Build real connected Bottleneck + Backup Graph (using representativePaths & bottleneck conduits)
    const bnNodeMap = new Map<string, DependencyFlowNode>();
    const bnEdges: DependencyFlowEdge[] = [];

    cores.forEach((c, idx) => {
      const members = asArr<string>(c.memberEntities);
      members.forEach((m) => {
        const lbl = cleanEntityLabel(m);
        if (!bnNodeMap.has(lbl)) {
          bnNodeMap.set(lbl, {
            id: lbl,
            label: lbl,
            tier: 0,
            entityRef: normalizeEntityRef(m),
            isCycleMember: members.length > 1,
            hasDisjointBackup: members.length === 1,
            note: String(c.conditionSummary || `Core Basin ${idx + 1}`),
          });
        }
      });
    });

    bottlenecks.forEach((b) => {
      const limiter = cleanEntityLabel(b.limitingNodeEntityId || b.targetEntityId);
      const target = cleanEntityLabel(b.targetEntityId);
      if (!bnNodeMap.has(limiter)) {
        bnNodeMap.set(limiter, {
          id: limiter,
          label: limiter,
          tier: 1,
          entityRef: normalizeEntityRef(b.limitingNodeEntityId || limiter),
          isBottleneck: true,
          note: String(b.limitingFactor || 'Single-point structural bottleneck'),
        });
      } else {
        bnNodeMap.get(limiter)!.isBottleneck = true;
      }
      if (target && target !== limiter) {
        if (!bnNodeMap.has(target)) {
          bnNodeMap.set(target, {
            id: target,
            label: target,
            tier: 2,
            entityRef: normalizeEntityRef(b.targetEntityId),
            note: 'Downstream target exposed to single conduit',
          });
        }
        bnEdges.push({ fromId: limiter, toId: target, kind: 'bottleneck' });
      }
    });

    alternativePathways.forEach((ap) => {
      const repPaths = asArr<string[]>(ap.representativePaths);
      const isDisjoint = String(ap.classification) === 'independent_redundant_routes';
      repPaths.forEach((pathArr, routeIdx) => {
        const hops = asArr<string>(pathArr).map((h) => cleanEntityLabel(h.replace(/\s*\([^)]*\)/g, '')));
        hops.forEach((hop, hopIdx) => {
          if (!bnNodeMap.has(hop)) {
            bnNodeMap.set(hop, {
              id: hop,
              label: hop,
              tier: Math.min(3, hopIdx),
              entityRef: normalizeEntityRef(hop),
              hasDisjointBackup: isDisjoint && routeIdx > 0,
            });
          }
          if (hopIdx > 0) {
            bnEdges.push({
              fromId: hops[hopIdx - 1],
              toId: hop,
              kind: isDisjoint && routeIdx > 0 ? 'backup' : 'primary',
            });
          }
        });
      });
    });

    return (
      <div className="space-y-5">
        {quickNavBar}
        {panelContextBar}
        {inlineFrameControl}

        {/* Level-1 Observatory Strip */}
        <section className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-[#25221E] via-[#2A2622] to-[#2F2B26] text-[#F4EFE6] border border-[#3D3830]/30 before:pointer-events-none before:absolute before:inset-x-0 before:top-0 before:h-px before:bg-gradient-to-r before:from-transparent before:via-[#C5A357]/75 before:to-transparent p-3.5 sm:p-4 grid ci-cq-grid-4-kpi gap-2.5">
          <div className="rounded-xl border border-[#F4EFE6]/12 bg-[#332E28]/75 px-3.5 py-2.5 space-y-0.5">
            <p className="ci-num tabular-nums text-[11px] font-bold uppercase tracking-[0.05em] text-[#C8C0B4]">
              Bottlenecks (▲)
            </p>
            <p className="ci-num tabular-nums text-[22px] font-bold text-[#E39A8F]">
              {bottlenecks.length}
            </p>
          </div>
          <div className="rounded-xl border border-[#F4EFE6]/12 bg-[#332E28]/75 px-3.5 py-2.5 space-y-0.5">
            <p className="ci-num tabular-nums text-[11px] font-bold uppercase tracking-[0.05em] text-[#C8C0B4]">
              Criticality Probes
            </p>
            <p className="ci-num tabular-nums text-[22px] font-bold text-[#F4EFE6]">
              {criticalityProfile.length}
            </p>
          </div>
          <div className="rounded-xl border border-[#F4EFE6]/10 bg-[#332E28]/60 px-3.5 py-2.5 space-y-1">
            <p className="ci-num tabular-nums text-[10px] uppercase tracking-wider text-[#F4EFE6]/65">
              Disjoint Backups (✓)
            </p>
            <p className="ci-num tabular-nums text-[24px] font-semibold text-[#82A58A]">
              {alternativePathways.length}
            </p>
          </div>
          <div className="rounded-xl border border-[#F4EFE6]/10 bg-[#332E28]/60 px-3.5 py-2.5 space-y-1">
            <p className="ci-num tabular-nums text-[10px] uppercase tracking-wider text-[#F4EFE6]/65">
              Resilience Domains
            </p>
            <p className="ci-num tabular-nums text-[24px] font-semibold text-[#B8965A]">
              {resilienceRecords.length}
            </p>
          </div>
        </section>

        {/* Bento: Sticky Bottleneck Kundli Lens + Directed Bottleneck/Backup Topology */}
        <div className="ci-cq-kundli-bento gap-4 items-start">
          {(showSideKundliSplit || mobileKundliOpen) && (
            <div className="ci-cq-sticky-side">
              <AnalyticalKundliPanel
                initialLens="dispositors"
                houseFrame={effectiveHouseFrame}
                targetDate={effectiveTargetDate}
                allowedLenses={['dispositors', 'lordship-kendra', 'standard']}
                hoveredPlanetExternal={hoveredKundliPlanet}
                defaultSelectedPlanet={lockedKundliPlanet}
                compact
                title="Bottleneck & Conduit Kundli Map"
                onSelectPlanet={(p) => setLockedKundliPlanet(p)}
                onInspectEntity={onInspectEntity}
              />
            </div>
          )}

          <DependencyFlowView
            title="Criticality Cores, Bottleneck Exposure & Disjoint Backup Pathways"
            subtitle="Traces single-conduit chokepoints alongside vertex-disjoint alternative pathways (dashed green). Click any node to trace chains."
            nodes={Array.from(bnNodeMap.values())}
            edges={bnEdges.length > 0 ? bnEdges : undefined}
            isLabMode={isLabMode}
            onSelectEntity={onInspectEntity}
          />
        </div>

        {criticalityProfile.length > 0 && (
          <AnalyticalDataGrid
            rows={criticalityProfile}
            columns={critColumns}
            getRowKey={(r, i) => String(r.recordId || i)}
            onRowClick={(r) => {
              setLockedKundliPlanet(cleanEntityLabel(r.criticalTargetEntityId));
              onInspectEntity(normalizeEntityRef(r.criticalTargetEntityId));
            }}
            caption={
              isLabMode
                ? 'Counterfactual structural consequence (Δ = baseline reachable minus constrained reachable) without assuming weakest-link collapse.'
                : 'Shows how many downstream chart pathways depend on each hub without assuming single-point collapse.'
            }
          />
        )}

        {/* Hairline Bottleneck & Alternative Disjoint Backup Ledger */}
        <div className="rounded-2xl border border-[#DED6C8] bg-[#FDFBF7] p-5 space-y-5">
          {bottlenecks.length > 0 && (
            <div className="space-y-3">
              <h2 className="ci-display text-[18px] font-semibold text-[#3D3830]">
                Single-Point Bottlenecks &amp; Upstream Backing
              </h2>
              <div className="divide-y divide-[#DED6C8]">
                {bottlenecks.map((bn, idx) => {
                  const limiter = cleanEntityLabel(bn.limitingNodeEntityId || bn.targetEntityId);
                  return (
                    <div
                      key={String(bn.bottleneckId || idx)}
                      onMouseEnter={() => setHoveredKundliPlanet(limiter)}
                      onMouseLeave={() => setHoveredKundliPlanet(null)}
                      className="py-3.5 first:pt-1 ci-cq-row-stack text-xs rounded-xl px-2 -mx-2 hover:bg-[#FAF7F2] transition-colors"
                    >
                      <div className="space-y-1 min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="ci-num tabular-nums text-[10.5px] uppercase text-[#9E4438]">
                            ▲ {humanize(bn.bottleneckType)} Bottleneck
                          </span>
                          <h3 className="ci-display text-[16px] font-semibold text-[#3D3830]">
                            {cleanEntityLabel(bn.targetEntityId)} via{' '}
                            {cleanEntityLabel(bn.limitingNodeEntityId)}
                          </h3>
                        </div>
                        <p className="text-[#5C5449] leading-relaxed">
                          {humanizeCopyText(String(bn.limitingFactor || ''), isLabMode)}
                        </p>
                        {asArr<string>(bn.upstreamStrengths).length > 0 && (
                          <p className="text-[#2D6A4F]">
                            ✓ Upstream Strengths: {asArr<string>(bn.upstreamStrengths).join(' · ')}
                          </p>
                        )}
                        {asArr<string>(bn.alternativePathways).length > 0 && (
                          <p className="text-[#8B8275]">
                            Backup Pathways: {asArr<string>(bn.alternativePathways).join(' · ')}
                          </p>
                        )}
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          setLockedKundliPlanet(limiter);
                          onInspectEntity(
                            normalizeEntityRef(bn.limitingNodeEntityId || bn.targetEntityId)
                          );
                        }}
                        className="min-h-[38px] shrink-0 rounded-lg border border-[#DED6C8] bg-[#FAF7F2] px-3 py-1.5 font-bold text-[#3D3830] hover:border-[#9E4438] cursor-pointer"
                      >
                        Inspect ↗
                      </button>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* Vertex-Disjoint Alternative Pathways */}
          <div className="space-y-3 border-t border-[#DED6C8] pt-4">
            <div>
              <h2 className="ci-display text-[18px] font-semibold text-[#3D3830]">
                Redundancy &amp; Vertex-Disjoint Alternative Pathways
              </h2>
              <p className="text-xs text-[#8B8275]">
                Distinguishes independent backup routes from shared-lineage duplication.
              </p>
            </div>

            {alternativePathways.length === 0 ? (
              <p className="text-xs text-[#8B8275]">
                No independent redundancy pathways reported on this snapshot.
              </p>
            ) : (
              <div className="divide-y divide-[#DED6C8]">
                {alternativePathways.map((ap, idx) => {
                  const repPaths = asArr<string[]>(ap.representativePaths);
                  const isRedundant =
                    String(ap.classification) === 'independent_redundant_routes';
                  const srcLbl = cleanEntityLabel(ap.sourceEntityId);
                  return (
                    <div
                      key={idx}
                      onMouseEnter={() => setHoveredKundliPlanet(srcLbl)}
                      onMouseLeave={() => setHoveredKundliPlanet(null)}
                      className="py-3.5 first:pt-1 space-y-2.5 text-xs"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex flex-wrap items-center gap-2">
                          <h3 className="ci-display text-[16px] font-semibold text-[#3D3830]">
                            {srcLbl} →{' '}
                            {cleanEntityLabel(ap.targetEntityId)}
                          </h3>
                          <span className="ci-num tabular-nums text-[10.5px] uppercase text-[#8B8275]">
                            {humanize(ap.classification)}
                          </span>
                        </div>
                        {isRedundant ? (
                          <span className="ci-num tabular-nums text-[11px] font-semibold text-[#2D6A4F]">
                            ✓ {String(ap.vertexDisjointPathCount ?? 2)} Disjoint Routes
                          </span>
                        ) : (
                          <AvailabilityStateBadge
                            state="provisional"
                            label="Shared Lineage"
                            compact
                          />
                        )}
                      </div>

                      <div className="space-y-1.5">
                        {repPaths.map((pathArr, pIdx) => (
                          <div
                            key={pIdx}
                            className="flex flex-wrap items-center gap-1.5 border border-[#DED6C8] rounded-xl bg-[#FAF7F2] px-3 py-2"
                          >
                            <span className="ci-num tabular-nums text-[10.5px] text-[#2D6A4F] mr-1">
                              Route {pIdx + 1}:
                            </span>
                            {asArr<string>(pathArr).map((hop, hIdx) => (
                              <React.Fragment key={`${hop}-${hIdx}`}>
                                {hIdx > 0 && <span className="text-[#B8965A]">→</span>}
                                <button
                                  type="button"
                                  onClick={() => {
                                    setLockedKundliPlanet(cleanEntityLabel(hop));
                                    onInspectEntity(normalizeEntityRef(hop));
                                  }}
                                  className="font-bold text-[#3D3830] hover:text-[#B8965A] cursor-pointer"
                                >
                                  {cleanEntityLabel(hop)}
                                </button>
                              </React.Fragment>
                            ))}
                          </div>
                        ))}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* Architectural Resilience Domains */}
          {resilienceRecords.length > 0 && (
            <div className="space-y-3 border-t border-[#DED6C8] pt-4">
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <h2 className="ci-display text-[18px] font-semibold text-[#3D3830]">
                  Architectural Resilience Across Structural Domains
                </h2>
                <span className="ci-num tabular-nums text-[11px] font-medium text-[#2D6A4F]">
                  Constraints Preserved · Non-Collapsed
                </span>
              </div>

              <div className="divide-y divide-[#DED6C8]">
                {resilienceRecords.map((rec, idx) => {
                  const assessment = String(rec.resilienceAssessment || 'unresolved');
                  const isMulti = assessment === 'multi_channel_resilient';
                  const supPaths = asArr<string>(rec.supportingPathways);
                  const conPaths = asArr<string>(rec.constrainingPathwaysPreserved);
                  const compDetails = asArr<string>(rec.compensationDetails);
                  return (
                    <div
                      key={String(rec.domain || idx)}
                      className="py-3.5 first:pt-1 space-y-2 text-xs"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div>
                          <span className="ci-num tabular-nums text-[10.5px] uppercase text-[#8B8275]">
                            {humanize(rec.domain)} · Redundancy {String(rec.redundancyCount ?? 0)}
                          </span>
                          <h3 className="ci-display text-[16px] font-semibold text-[#3D3830] capitalize">
                            {humanize(assessment)}
                          </h3>
                        </div>
                        <span
                          className={`ci-num tabular-nums text-[11px] font-semibold ${
                            isMulti ? 'text-[#2D6A4F]' : 'text-[#8B6D34]'
                          }`}
                        >
                          {isMulti ? '✓ Multi-Channel' : '◐ Partial'}
                        </span>
                      </div>

                      {supPaths.length > 0 && (
                        <p className="text-[#2D6A4F]">
                          ✓ Supporting: <span className="text-[#3D3830]">{supPaths.join(' · ')}</span>
                        </p>
                      )}
                      {conPaths.length > 0 && (
                        <p className="text-[#9E4438]">
                          ▲ Preserved Constraints:{' '}
                          <span className="text-[#3D3830]">{conPaths.join(' · ')}</span>
                        </p>
                      )}
                      {compDetails.length > 0 && (
                        <p className="text-[11px] text-[#8B8275]">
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
      </div>
    );
  }

  // ═══════════════════════════════════════════════════════════════════════════
  // 8. UNIFIED 9×9 PLANET-TO-PLANET INTERACTION MATRIX & DRISHTI SIGHTLINES
  //    Filter across: All | Aspects (Drishti) | Conjunctions | Dispositors | Friendships | Afflictions
  // ═══════════════════════════════════════════════════════════════════════════
  if (
    activeDestId === 'planetary-relationship-matrix' ||
    activeDestId === 'aspect-intelligence'
  ) {
    const grahas =
      planetMatrixScope === 'all9' ? [...ALL_NINE_GRAHAS] : [...CLASSICAL_SEVEN_GRAHAS];
    const headers = grahas.map((g) => ({ key: g, label: g.slice(0, 3) }));
    const parivartanaPairs = asArr<unknown>(d1.mutualDispositorPairs)
      .map(normalizeMutualPair)
      .filter((pair) => pair.length >= 2);

    const matrixCells: HeatMatrixCell[] = [];
    for (const rowG of grahas) {
      for (const colG of grahas) {
        if (rowG === colG) {
          matrixCells.push({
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

        const inter = pairInteractionMap.get(`${rowG}::${colG}`);
        if (!inter) {
          matrixCells.push({
            rowKey: rowG,
            colKey: colG,
            value: 0,
            displayValue: '·',
            polarity: 'neutral',
            tooltip: `${rowG} × ${colG}: No direct relation`,
            entityRef: `planet:${rowG}`,
          });
          continue;
        }

        const isNodePair =
          rowG === 'Rahu' || rowG === 'Ketu' || colG === 'Rahu' || colG === 'Ketu';

        if (planetMatrixLayer === 'friendship') {
          const score =
            inter.maitriPair && typeof inter.maitriPair.compoundScore === 'number'
              ? inter.maitriPair.compoundScore
              : null;
          if (score === null) {
            matrixCells.push({
              rowKey: rowG,
              colKey: colG,
              value: null,
              displayValue: isNodePair ? 'N/A' : '∅',
              polarity: 'neutral',
              tooltip: isNodePair
                ? 'Lunar nodes excluded from classical Panchadha Maitri'
                : `${rowG} → ${colG}: Unavailable`,
              entityRef: `planet:${rowG}`,
            });
          } else {
            const meta = MAITRI_SCORE_LABELS[score] || MAITRI_SCORE_LABELS[0];
            matrixCells.push({
              rowKey: rowG,
              colKey: colG,
              value: score === 0 ? 0.35 : Math.abs(score),
              displayValue: meta.short,
              polarity: meta.polarity,
              tooltip: `${rowG} → ${colG}: ${String(
                inter.maitriPair?.compoundRelation || meta.label
              )} (Natural: ${humanize(inter.maitriPair?.naturalRelation)})`,
              entityRef: `planet:${rowG}`,
            });
          }
          continue;
        }

        if (planetMatrixLayer === 'aspect') {
          const hasAsp = inter.aspects.length > 0;
          const shortAsp = hasAsp
            ? inter.aspects[0].drishtiType.replace(/_(full|special)/g, '').replace('graha_drishti', 'Dr')
            : '·';
          matrixCells.push({
            rowKey: rowG,
            colKey: colG,
            value: hasAsp ? (inter.aspects[0].drishtiType.includes('7th') ? 1.4 : 2) : 0,
            displayValue: hasAsp ? shortAsp : '·',
            polarity: hasAsp ? (NATURAL_MALEFICS.has(rowG) ? 'constraint' : 'support') : 'neutral',
            tooltip: hasAsp
              ? `${rowG} casts ${inter.aspects.map((a) => humanize(a.drishtiType)).join(', ')} onto ${colG}`
              : `${rowG} → ${colG}: No direct Graha Drishti`,
            entityRef: `planet:${rowG}`,
          });
          continue;
        }

        if (planetMatrixLayer === 'conjunction') {
          matrixCells.push({
            rowKey: rowG,
            colKey: colG,
            value: inter.isConjunct ? 2 : 0,
            displayValue: inter.isConjunct
              ? inter.conjunctionOrbDeg != null
                ? `${inter.conjunctionOrbDeg}°`
                : `H${inter.conjunctionHouse ?? '·'}`
              : '·',
            polarity: inter.isConjunct ? 'structural' : 'neutral',
            tooltip: inter.isConjunct
              ? `${rowG} & ${colG} conjunct in H${inter.conjunctionHouse ?? '—'}${
                  inter.conjunctionOrbDeg != null ? ` (${inter.conjunctionOrbDeg}° orb)` : ''
                }`
              : `${rowG} & ${colG}: Separate houses`,
            entityRef: `planet:${rowG}`,
          });
          continue;
        }

        if (planetMatrixLayer === 'dispositor') {
          const lbl =
            inter.dispositorLink === 'parivartana'
              ? '⇄'
              : inter.dispositorLink === 'direct_sign'
              ? 'Sign'
              : inter.dispositorLink === 'stellar_lord'
              ? 'Star'
              : '·';
          matrixCells.push({
            rowKey: rowG,
            colKey: colG,
            value: inter.dispositorLink ? (inter.dispositorLink === 'parivartana' ? 2 : 1.3) : 0,
            displayValue: lbl,
            polarity: inter.dispositorLink ? 'structural' : 'neutral',
            tooltip:
              inter.dispositorLink === 'parivartana'
                ? `${rowG} ⇄ ${colG}: Mutual Parivartana reception`
                : inter.dispositorLink === 'direct_sign'
                ? `${rowG} resides in ${colG}'s sign (direct dispositor)`
                : inter.dispositorLink === 'stellar_lord'
                ? `${rowG} occupies ${colG}'s Nakshatra`
                : `${rowG} → ${colG}: Not direct dispositor`,
            entityRef: `planet:${rowG}`,
          });
          continue;
        }

        if (planetMatrixLayer === 'affliction') {
          const hasAff = inter.afflictions.length > 0;
          matrixCells.push({
            rowKey: rowG,
            colKey: colG,
            value: hasAff ? Math.min(2, inter.afflictions.length + 0.5) : 0,
            displayValue: hasAff ? `▲${inter.afflictions.length}` : '·',
            polarity: hasAff ? 'constraint' : 'neutral',
            tooltip: hasAff
              ? `${rowG} → ${colG}: ${inter.afflictions.join('; ')}`
              : `${rowG} → ${colG}: No classical affliction link`,
            entityRef: `planet:${rowG}`,
          });
          continue;
        }

        // Default 'all' multi-badge composite view without overwriting layers
        const badges: HeatMatrixBadge[] = [];
        if (inter.aspects.length > 0) {
          badges.push({ code: 'Dr', layer: 'aspect', label: 'Drishti', tone: 'neutral' });
        }
        if (inter.isConjunct) {
          badges.push({ code: 'Cj', layer: 'conjunction', label: 'Conjunct', tone: 'structural' });
        }
        if (inter.dispositorLink) {
          badges.push({
            code: inter.dispositorLink === 'parivartana' ? '⇄' : 'Dp',
            layer: 'dispositor',
            label: humanize(inter.dispositorLink),
            tone: 'structural',
          });
        }
        if (inter.maitriPair && typeof inter.maitriPair.compoundScore === 'number') {
          const sc = inter.maitriPair.compoundScore;
          if (sc >= 1) {
            badges.push({ code: `+${sc}`, layer: 'friendship', label: 'Maitri Friend', tone: 'support' });
          } else if (sc <= -1) {
            badges.push({ code: `${sc}`, layer: 'friendship', label: 'Maitri Enemy', tone: 'constraint' });
          }
        }
        if (inter.afflictions.length > 0) {
          badges.push({ code: 'Af', layer: 'affliction', label: 'Affliction', tone: 'constraint' });
        }

        matrixCells.push({
          rowKey: rowG,
          colKey: colG,
          value: badges.length,
          badges,
          polarity: inter.afflictions.length > 0 ? 'constraint' : 'support',
          tooltip:
            badges.length > 0
              ? `${rowG} × ${colG}: ${badges.map((b) => b.label).join(' · ')}`
              : `${rowG} × ${colG}: Neutral / unlinked`,
          entityRef: `planet:${rowG}`,
        });
      }
    }

    const selectedInter = selectedPlanetPair
      ? pairInteractionMap.get(`${selectedPlanetPair.source}::${selectedPlanetPair.target}`)
      : null;

    // Parashari Graha Drishti Aspects Table & Sightline Graph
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
          <span className="font-semibold text-[#3D3830]">
            {String(r.source)}{' '}
            <span className="ci-num tabular-nums text-[11px] text-[#8B8275]">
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
              className={`ci-num tabular-nums text-[11px] ${
                isSpecial ? 'text-[#8D829F] font-semibold' : 'text-[#3D3830]'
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
          <span className="font-medium text-[#3D3830]">
            {r.targetKind === 'house'
              ? `House ${String(r.target).replace(/^H/, '')}`
              : String(r.target)}{' '}
            {r.targetKind === 'planet' && r.targetHouse != null && (
              <span className="text-[11px] text-[#8B8275]">(in H{String(r.targetHouse)})</span>
            )}
          </span>
        ),
      },
      {
        key: 'kind',
        label: 'Channel',
        render: (r) => (
          <span className="capitalize text-[#8B8275]">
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
        kind: String(a.drishtiType).includes('7th') ? 'aspect' : 'mutual',
      });
    }

    return (
      <div className="space-y-6">
        {quickNavBar}
        {panelContextBar}
        {inlineFrameControl}

        {/* Unified 9×9 Planet-to-Planet Matrix Controls */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#DED6C8] pb-3 text-xs">
          <div>
            <h2 className="ci-display text-[20px] font-semibold text-[#3D3830]">
              9×9 Planet-to-Planet Interaction Matrix
            </h2>
            <p className="text-[#8B8275]">
              Filter across Drishti aspects, conjunctions, sign/star dispositors, Panchadha Maitri, and classical afflictions.
            </p>
          </div>
          <SlidingSegmentedControl
            size="sm"
            variant="oat-bar"
            layout="scroll"
            shape="pill"
            ariaLabel="Planet interaction matrix scope"
            activeId={planetMatrixScope}
            onChange={(id) => setPlanetMatrixScope(id as 'all9' | 'classical7')}
            items={[
              { id: 'all9', label: 'All 9 Grahas (9×9)' },
              { id: 'classical7', label: 'Classical 7×7' },
            ]}
          />
        </div>

        <DiscreteHeatMatrix
          appearance="tactical"
          title={
            planetMatrixLayer === 'all'
              ? 'All Planetary Interactions (Simultaneous Multi-Layer)'
              : `${PLANET_MATRIX_LAYERS.find((l) => l.id === planetMatrixLayer)?.label || ''} Matrix`
          }
          subtitle="Click any pairing cell to inspect all 5 relationship channels side-by-side and spotlight on the Kundli."
          cornerLabel="Source ↓ / Target →"
          rowHeaders={grahas.map((g) => ({ key: g, label: g }))}
          colHeaders={headers}
          cells={matrixCells}
          maxValue={2}
          enableLayerFilter
          layerOptions={PLANET_MATRIX_LAYERS}
          activeLayer={planetMatrixLayer}
          onLayerChange={(id) =>
            setPlanetMatrixLayer(
              id as 'all' | 'aspect' | 'conjunction' | 'dispositor' | 'friendship' | 'affliction'
            )
          }
          badgeLegend={planetMatrixLayer === 'all' ? PLANET_BADGE_LEGEND : undefined}
          selectedCellKey={
            selectedPlanetPair
              ? `${selectedPlanetPair.source}::${selectedPlanetPair.target}`
              : null
          }
          onCellClick={(cell) => {
            if (cell.rowKey !== cell.colKey) {
              setSelectedPlanetPair({ source: cell.rowKey, target: cell.colKey });
              setLockedKundliPlanet(cell.rowKey);
            } else {
              setLockedKundliPlanet(cell.rowKey);
              onInspectEntity(`planet:${cell.rowKey}`);
            }
          }}
        />

        {/* Selected Pair Multi-Channel Detail Strip */}
        {selectedPlanetPair && selectedInter && (
          <div className="rounded-3xl bg-gradient-to-br from-[#25221E] to-[#2F2B26] text-[#F4EFE6] border border-[#3D3830]/20 ci-cq-card-pad space-y-3 text-xs">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#F4EFE6]/12 pb-3">
              <div>
                <p className="ci-num tabular-nums text-[10px] uppercase tracking-wider text-[#B8965A]">
                  Planetary Pair Audit
                </p>
                <h3 className="ci-display text-[19px] font-semibold text-[#F4EFE6]">
                  {selectedPlanetPair.source} → {selectedPlanetPair.target}
                </h3>
              </div>
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setLockedKundliPlanet(selectedPlanetPair.source);
                    onInspectEntity(`planet:${selectedPlanetPair.source}`);
                  }}
                  className="min-h-[38px] rounded-xl border border-[#F4EFE6]/25 px-3 py-1 font-bold text-[#F4EFE6] hover:border-[#B8965A] cursor-pointer"
                >
                  Inspect {selectedPlanetPair.source} ↗
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setLockedKundliPlanet(selectedPlanetPair.target);
                    onInspectEntity(`planet:${selectedPlanetPair.target}`);
                  }}
                  className="min-h-[38px] rounded-xl bg-[#B8965A] px-3 py-1 font-extrabold text-[#25221E] hover:bg-[#C9A86B] cursor-pointer"
                >
                  Inspect {selectedPlanetPair.target} ↗
                </button>
              </div>
            </div>

            <div className="ci-cq-grid-5-kpi gap-3">
              <div className="space-y-0.5">
                <p className="ci-num tabular-nums text-[10px] uppercase text-[#F4EFE6]/60">
                  Aspects (Drishti)
                </p>
                <p className="font-medium text-[#F4EFE6]">
                  {selectedInter.aspects.length > 0
                    ? selectedInter.aspects.map((a) => humanize(a.drishtiType)).join(', ')
                    : 'No direct Drishti'}
                </p>
              </div>
              <div className="space-y-0.5">
                <p className="ci-num tabular-nums text-[10px] uppercase text-[#F4EFE6]/60">
                  Conjunction
                </p>
                <p className="font-medium text-[#F4EFE6]">
                  {selectedInter.isConjunct
                    ? `House ${selectedInter.conjunctionHouse ?? '—'}${
                        selectedInter.conjunctionOrbDeg != null
                          ? ` (${selectedInter.conjunctionOrbDeg}° orb)`
                          : ''
                      }`
                    : 'Separate houses'}
                </p>
              </div>
              <div className="space-y-0.5">
                <p className="ci-num tabular-nums text-[10px] uppercase text-[#F4EFE6]/60">
                  Dispositor Link
                </p>
                <p className="font-medium text-[#F4EFE6] capitalize">
                  {selectedInter.dispositorLink
                    ? humanize(selectedInter.dispositorLink)
                    : 'None direct'}
                </p>
              </div>
              <div className="space-y-0.5">
                <p className="ci-num tabular-nums text-[10px] uppercase text-[#F4EFE6]/60">
                  Panchadha Maitri
                </p>
                <p className="font-medium text-[#F4EFE6]">
                  {selectedInter.maitriPair
                    ? `${String(selectedInter.maitriPair.compoundRelation)} (${humanize(
                        selectedInter.maitriPair.naturalRelation
                      )})`
                    : 'Node Excluded (N/A)'}
                </p>
              </div>
              <div className="space-y-0.5">
                <p className="ci-num tabular-nums text-[10px] uppercase text-[#F4EFE6]/60">
                  Afflictions
                </p>
                <p
                  className={`font-medium ${
                    selectedInter.afflictions.length > 0 ? 'text-[#E28A7E]' : 'text-[#82A58A]'
                  }`}
                >
                  {selectedInter.afflictions.length > 0
                    ? selectedInter.afflictions[0]
                    : 'None active'}
                </p>
              </div>
            </div>
          </div>
        )}

        {parivartanaPairs.length > 0 && (
          <div className="border-t border-b border-[#DED6C8] py-3 text-xs flex flex-wrap items-center justify-between gap-2">
            <span>
              <strong className="text-[#3D3830]">
                <JyotishTerm term="Parivartana">Parivartana</JyotishTerm> Mutual Sign Exchanges:
              </strong>{' '}
              {parivartanaPairs.map((pair) => pair.join(' ⇄ ')).join(' · ')}
            </span>
          </div>
        )}

        {/* Bento: Interactive Graha Drishti Kundli Lens + Parashari Aspects Table */}
        <div className="ci-cq-kundli-bento gap-4 items-start pt-2">
          {(showSideKundliSplit || mobileKundliOpen) && (
            <div className="ci-cq-sticky-side">
              <AnalyticalKundliPanel
                initialLens="aspects"
                houseFrame={effectiveHouseFrame}
                targetDate={effectiveTargetDate}
                allowedLenses={['aspects', 'dispositors', 'lordship-kendra']}
                defaultSelectedPlanet={selectedPlanetPair?.source ?? lockedKundliPlanet}
                hoveredPlanetExternal={hoveredKundliPlanet}
                compact
                title="Graha Drishti & Pair Spotlight"
                onSelectPlanet={(p) => setLockedKundliPlanet(p)}
                onInspectEntity={onInspectEntity}
              />
            </div>
          )}

          <div className="space-y-4 min-w-0">
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
              <span>
                <strong className="font-semibold text-[#3D3830]">
                  Parashari <JyotishTerm term="Graha Drishti">Graha Drishti</JyotishTerm>:
                </strong>{' '}
                Full 7th sight plus special aspects (Saturn 3rd/10th · Mars 4th/8th · Jupiter 5th/9th).
              </span>
              <SlidingSegmentedControl
                size="sm"
                variant="oat-bar"
                layout="scroll"
                shape="pill"
                ariaLabel="Filter Parashari aspects"
                activeId={aspectFilter}
                onChange={(id) =>
                  setAspectFilter(id as 'all' | 'special' | 'planet_targets' | 'house_targets')
                }
                items={[
                  { id: 'all', label: `All (${rawAspects.length})` },
                  { id: 'special', label: 'Special Drishti' },
                  { id: 'planet_targets', label: 'To Planets' },
                  { id: 'house_targets', label: 'To Houses' },
                ]}
              />
            </div>

            <AnalyticalDataGrid
              rows={filteredAspects}
              columns={aspectColumns}
              getRowKey={(r, i) => String(r.relationshipId || i)}
              onRowClick={(r) => {
                setLockedKundliPlanet(String(r.source));
                onInspectEntity(String(r.targetEntityRef || `planet:${String(r.source)}`));
              }}
              caption="Click any aspect row to spotlight casting Drishti and inspect target lineage."
            />
          </div>
        </div>

        {aspectNodes.length > 0 && (
          <DependencyFlowView
            title="Inter-Planetary Graha Drishti Sightlines"
            subtitle="Violet arrows denote special aspects (3/10, 4/8, 5/9); slate-blue dashed arrows denote 7th full aspects."
            nodes={aspectNodes}
            edges={aspectEdges}
            isLabMode={isLabMode}
            onSelectEntity={onInspectEntity}
          />
        )}
      </div>
    );
  }

  // ═══════════════════════════════════════════════════════════════════════════
  // 9. DISPOSITOR, ASPECT & STELLAR DEPENDENCY NETWORKS
  //    (relational / dispositor-networks, dependency-chains, stellar-lord-dependencies)
  // ═══════════════════════════════════════════════════════════════════════════
  if (
    activeDestId === 'dispositor-networks' ||
    activeDestId === 'dependency-chains' ||
    activeDestId === 'stellar-lord-dependencies'
  ) {
    const activeFrameObj = dispositorFrame === 'D1' ? d1 : d9;
    const subjects = asArr(d1.subjectDependencies);
    const cycles = asArr<unknown>(activeFrameObj.closedMultiPlanetCycles)
      .map(normalizeCycleMembers)
      .filter((m) => m.length > 0);
    const parivartana = asArr<unknown>(activeFrameObj.mutualDispositorPairs)
      .map(normalizeMutualPair)
      .filter((p) => p.length >= 2);
    const safeguards = asArr(dispositorsData.cyclicSafeguardsApplied);
    const stellarDeps = asArr(relSummary.stellarDependencies);

    const bottleneckSet = new Set(
      bottlenecks.map((b) => cleanEntityLabel(b.limitingNodeEntityId || b.targetEntityId))
    );
    const backupHubSet = new Set(
      alternativePathways.map((ap) => cleanEntityLabel(ap.sourceEntityId))
    );

    const nodes: DependencyFlowNode[] = subjects.map((sp) => {
      const subj = String(sp.subject);
      return {
        id: subj,
        label: subj,
        targetLabel: String(sp.directDispositorSubject || 'Self'),
        tier: Number(sp.hopsToTerminalBasin ?? 0),
        entityRef: String(sp.entityRef || `planet:${subj}`),
        isCycleMember: Boolean(sp.isInCycle),
        isBottleneck: bottleneckSet.has(subj),
        hasDisjointBackup: Boolean(sp.inParivartana) || backupHubSet.has(subj),
        isTerminal: Boolean(sp.isSelfDisposited),
        note: String(sp.qualitativeSummary || humanize(sp.terminalBasinKind)),
      };
    });

    // Build explicit categorical edges (Sign dispositor + Parivartana + optional Drishti & Stellar overlays)
    const graphEdges: DependencyFlowEdge[] = [];
    const seenEdgeKey = new Set<string>();
    const addGraphEdge = (e: DependencyFlowEdge) => {
      const k = `${e.fromId}->${e.toId}:${e.kind || 'primary'}`;
      if (!seenEdgeKey.has(k) && e.fromId !== e.toId) {
        seenEdgeKey.add(k);
        graphEdges.push(e);
      }
    };

    for (const sp of subjects) {
      const from = String(sp.subject);
      const disp = String(sp.directDispositorSubject || '');
      if (disp && disp !== from) {
        const isPair =
          Boolean(sp.inParivartana) ||
          parivartana.some(
            (pr) =>
              pr.map(cleanEntityLabel).includes(from) && pr.map(cleanEntityLabel).includes(disp)
          );
        addGraphEdge({
          fromId: from,
          toId: disp,
          kind: isPair
            ? 'mutual'
            : bottleneckSet.has(disp)
            ? 'bottleneck'
            : backupHubSet.has(from)
            ? 'backup'
            : 'primary',
        });
      }
      if (showStellarOverlay && sp.nakshatraLordSubject) {
        addGraphEdge({
          fromId: from,
          toId: String(sp.nakshatraLordSubject),
          kind: 'stellar',
        });
      }
    }

    for (const cyc of cycles) {
      for (let i = 0; i < cyc.length; i++) {
        addGraphEdge({
          fromId: cleanEntityLabel(cyc[i]),
          toId: cleanEntityLabel(cyc[(i + 1) % cyc.length]),
          kind: 'mutual',
        });
      }
    }

    if (showAspectOverlay) {
      for (const a of asArr(relSummary.grahaDrishtiEdges).filter(
        (e) => e.targetKind === 'planet'
      )) {
        addGraphEdge({
          fromId: String(a.source),
          toId: String(a.target),
          kind: 'aspect',
        });
      }
    }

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
        render: (r) => <span className="font-semibold text-[#3D3830]">{String(r.subject)}</span>,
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
          <span className="ci-num tabular-nums">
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
          <span className="ci-num tabular-nums">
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
        render: (r) => <span className="font-semibold text-[#3D3830]">{String(r.planet)}</span>,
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
          <span className="font-medium text-[#3D3830]">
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
          <span className="ci-num tabular-nums text-[11px] text-[#8D829F] font-semibold">
            {String(r.kpSubLord || '—')}
          </span>
        ),
      },
    ];

    return (
      <div className="space-y-6">
        {quickNavBar}
        {panelContextBar}
        {inlineFrameControl}

        {/* Frame & Network Layer Overlays Bar */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#DED6C8] pb-3 text-xs">
          <SlidingSegmentedControl
            size="sm"
            variant="oat-bar"
            layout="scroll"
            shape="pill"
            ariaLabel="Dispositor chart frame"
            activeId={dispositorFrame}
            onChange={(id) => setDispositorFrame(id as 'D1' | 'D9')}
            items={[
              { id: 'D1', label: 'D1 Rashi Dispositors' },
              { id: 'D9', label: 'D9 Navamsa Summary' },
            ]}
          />

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setShowAspectOverlay((v) => !v)}
              className={`min-h-[38px] rounded-xl border px-3 py-1 cursor-pointer transition-colors ${
                showAspectOverlay
                  ? 'border-[#718B9B] bg-[#718B9B]/15 font-extrabold text-[#3D3830]'
                  : 'border-[#DED6C8] bg-[#FDFBF7] font-bold text-[#5C5449] hover:border-[#B8965A]'
              }`}
            >
              {showAspectOverlay ? '✓ Graha Drishti Overlay' : '+ Overlay Drishti Aspects'}
            </button>
            <button
              type="button"
              onClick={() => setShowStellarOverlay((v) => !v)}
              className={`min-h-[38px] rounded-xl border px-3 py-1 cursor-pointer transition-colors ${
                showStellarOverlay
                  ? 'border-[#B8965A] bg-[#B8965A]/15 font-extrabold text-[#3D3830]'
                  : 'border-[#DED6C8] bg-[#FDFBF7] font-bold text-[#5C5449] hover:border-[#B8965A]'
              }`}
            >
              {showStellarOverlay ? '✓ Stellar Lord Overlay' : '+ Overlay Stellar Lords'}
            </button>
          </div>
        </div>

        {effectiveHouseFrame !== 'whole_sign' && (
          <div className="rounded-2xl border border-[#DED6C8] bg-[#F1ECE3]/70 px-4 py-2.5 text-xs text-[#5C5449] flex flex-wrap items-center justify-between gap-2">
            <span>
              <strong className="text-[#3D3830]">Sign-Frame Canonical:</strong> Sign dispositor chains and Nakshatra/Stellar lords follow sidereal Rashi longitudes and do not change under {humanize(effectiveHouseFrame)} house cusps.
            </span>
          </div>
        )}

        <RelationalTopologyArchetype
          summaryStrip={
            <section className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-[#25221E] via-[#2A2622] to-[#2F2B26] text-[#F4EFE6] border border-[#3D3830]/30 before:pointer-events-none before:absolute before:inset-x-0 before:top-0 before:h-px before:bg-gradient-to-r before:from-transparent before:via-[#C5A357]/75 before:to-transparent p-3.5 sm:p-4 grid ci-cq-grid-4-kpi gap-2.5">
              <div className="rounded-xl border border-[#F4EFE6]/12 bg-[#332E28]/75 px-3.5 py-2.5 space-y-0.5">
                <p className="ci-num tabular-nums text-[11px] font-bold uppercase tracking-[0.05em] text-[#C8C0B4]">
                  Final <JyotishTerm term="Dispositor">Dispositor</JyotishTerm> Basin
                </p>
                <p className="ci-display text-[19px] font-bold text-[#F4EFE6] leading-tight">
                  {activeFrameObj.hasSingleFinalDispositor
                    ? cleanEntityLabel(activeFrameObj.singleFinalDispositorEntityId || 'Single')
                    : 'Distributed'}
                </p>
              </div>
              <div className="rounded-xl border border-[#F4EFE6]/12 bg-[#332E28]/75 px-3.5 py-2.5 space-y-0.5">
                <p className="ci-num tabular-nums text-[11px] font-bold uppercase tracking-[0.05em] text-[#C8C0B4]">
                  <JyotishTerm term="Parivartana">Parivartana</JyotishTerm> Pairs
                </p>
                <p className="ci-num tabular-nums text-[20px] font-bold text-[#DFC178]">
                  {parivartana.length}
                </p>
              </div>
              <div className="rounded-xl border border-[#F4EFE6]/10 bg-[#332E28]/60 px-3.5 py-2.5 space-y-1">
                <p className="ci-num tabular-nums text-[10px] uppercase tracking-wider text-[#F4EFE6]/65">
                  {isLabMode ? 'Tarjan Cycles' : 'Closed Cycle Basins'}
                </p>
                <p className="ci-num tabular-nums text-[22px] font-semibold text-[#F4EFE6]">
                  {cycles.length}
                </p>
              </div>
              <div className="rounded-xl border border-[#F4EFE6]/10 bg-[#332E28]/60 px-3.5 py-2.5 space-y-1">
                <p className="ci-num tabular-nums text-[10px] uppercase tracking-wider text-[#F4EFE6]/65">
                  {isLabMode
                    ? `Herfindahl DCI (${dispositorFrame})`
                    : `Concentration (${dispositorFrame})`}
                </p>
                <p className="ci-num tabular-nums text-[22px] font-semibold text-[#F4EFE6]">
                  {typeof activeFrameObj.dci === 'number' ? activeFrameObj.dci.toFixed(2) : '—'}
                </p>
              </div>
            </section>
          }
          graph={
            <div className="ci-cq-kundli-bento gap-4 items-start">
              {(showSideKundliSplit || mobileKundliOpen) && (
                <div className="ci-cq-sticky-side">
                  <AnalyticalKundliPanel
                    initialLens="dispositors"
                    houseFrame={effectiveHouseFrame}
                    targetDate={effectiveTargetDate}
                    allowedLenses={['dispositors', 'lordship-kendra', 'aspects']}
                    hoveredPlanetExternal={hoveredKundliPlanet}
                    defaultSelectedPlanet={lockedKundliPlanet}
                    compact
                    title="Rashi Dispositor & Parivartana Lens"
                    onSelectPlanet={(p) => setLockedKundliPlanet(p)}
                    onInspectEntity={onInspectEntity}
                  />
                </div>
              )}

              <DependencyFlowView
                title={`${dispositorFrame} Dispositor, Aspect & Stellar Dependency Network`}
                subtitle="Click any planet to highlight full upstream & downstream dependency chains and open Inspector."
                nodes={nodes}
                edges={graphEdges}
                cycles={cycleHubs}
                isLabMode={isLabMode}
                onSelectEntity={onInspectEntity}
              />
            </div>
          }
          secondary={
            safeguards.length > 0 ? (
              <div className="border-t border-b border-[#DED6C8] py-3 text-xs text-[#5C5449] flex items-start gap-2">
                <ShieldCheck className="h-4 w-4 text-[#2D6A4F] shrink-0 mt-0.5" />
                <div>
                  <span className="font-semibold text-[#3D3830]">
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

        <AnalyticalDataGrid
          rows={subjects}
          columns={chainColumns}
          getRowKey={(r) => String(r.subject)}
          onRowClick={(r) => {
            setLockedKundliPlanet(String(r.subject));
            onInspectEntity(String(r.entityRef || `planet:${String(r.subject)}`));
          }}
          caption="Click any row to spotlight dispositor link on Kundli and inspect planetary lineage."
        />

        {stellarDeps.length > 0 && (
          <AnalyticalDataGrid
            rows={stellarDeps}
            columns={stellarColumns}
            getRowKey={(r) => String(r.planet)}
            onRowClick={(r) => {
              setLockedKundliPlanet(String(r.planet));
              onInspectEntity(String(r.entityRef || `planet:${String(r.planet)}`));
            }}
            caption="Nakshatra (Star Lord) + KP Sub-Lord + Sign Dispositor dependency relay table."
          />
        )}
      </div>
    );
  }

  // ═══════════════════════════════════════════════════════════════════════════
  // 10. INFLUENCE FOOTPRINTS (9×12) & HOUSE INTERCONNECTION MATRIX (12×12 HIM)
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
      const badges: HeatMatrixBadge[] = rawTypes.map((t) =>
        t === 'occupied'
          ? { code: 'O', layer: 'occupied', label: 'Occupied', tone: 'support' }
          : t === 'governed'
          ? { code: 'G', layer: 'governed', label: 'Governed (Bhavesha)', tone: 'structural' }
          : { code: 'A', layer: 'aspected', label: 'Aspected (Drishti)', tone: 'neutral' }
      );
      const matched =
        footprintLayer === 'all' ? rawTypes : rawTypes.filter((t) => t === footprintLayer);

      fpCells.push({
        rowKey: planet,
        colKey: `H${hNum}`,
        value: matched.length,
        badges,
        polarity: matched.includes('governed')
          ? 'structural'
          : matched.includes('occupied')
          ? 'support'
          : 'neutral',
        tooltip:
          rawTypes.length > 0
            ? `${planet} × H${hNum}: ${rawTypes.join(', ')}`
            : `${planet} × H${hNum}: No direct structural link`,
        entityRef: `house:${hNum}`,
      });
    }
  }

  const activeFpDetail =
    fpMatrix.find((r) => String(r.planet) === selectedFootprintPlanet) || fpMatrix[0];

  const himEdges = asArr(himSummary.himEdges || himSummary.himEdgesPreview || himSummary.edges);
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
      const hasL = Boolean(edge.hasSharedLordship);
      const hasE = Boolean(edge.hasExchange);
      const hasA = Boolean(edge.hasAspect);
      const hasO = Boolean(edge.hasOccupationLink);
      const hasY = Boolean(edge.hasConfigurationParticipation);

      const matchesLayer =
        himLayer === 'all' ||
        (himLayer === 'lordship' && hasL) ||
        (himLayer === 'exchange' && hasE) ||
        (himLayer === 'aspect' && hasA) ||
        (himLayer === 'occupation' && hasO) ||
        (himLayer === 'yoga' && hasY);

      const totalChannels = [hasL, hasE, hasA, hasO, hasY].filter(Boolean).length;
      const weight = matchesLayer
        ? himLayer === 'all'
          ? typeof edge.weight === 'number'
            ? edge.weight
            : Math.max(connTypes.length, totalChannels, 1)
          : 2
        : 0;

      const shortCode = !matchesLayer
        ? '·'
        : himLayer === 'lordship'
        ? 'L'
        : himLayer === 'exchange'
        ? '⇄'
        : himLayer === 'aspect'
        ? 'Dr'
        : himLayer === 'occupation'
        ? 'Occ'
        : himLayer === 'yoga'
        ? 'Yg'
        : String(weight);

      himCells.push({
        rowKey: `H${f}`,
        colKey: `H${t}`,
        value: weight,
        displayValue: shortCode,
        polarity:
          edge.polarity === 'constraint'
            ? 'constraint'
            : hasE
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
      {panelContextBar}
      {inlineFrameControl}

      {/* 12×12 Directional House Interconnection Matrix (HIM) */}
      <div className="space-y-4">
        <div className="ci-cq-kundli-bento gap-4 items-start">
          {(showSideKundliSplit || mobileKundliOpen) && (
            <div className="ci-cq-sticky-side">
              <AnalyticalKundliPanel
                initialLens="lordship-kendra"
                houseFrame={effectiveHouseFrame}
                targetDate={effectiveTargetDate}
                allowedLenses={['lordship-kendra', 'house-strength', 'dispositors']}
                defaultSelectedHouse={selectedHimEdge ? Number(selectedHimEdge.fromHouse) : lockedKundliHouse}
                defaultSelectedPlanet={selectedFootprintPlanet}
                hoveredPlanetExternal={hoveredKundliPlanet}
                compact
                title="Bhava Sambandha & Lordship Lens"
                onSelectHouse={(h) => {
                  if (panelContext?.isEntityPinned && boundHouse !== null && h !== boundHouse) return;
                  setLockedKundliHouse(h);
                }}
                onSelectPlanet={(p) => {
                  if (panelContext?.isEntityPinned && boundPlanet && p !== boundPlanet) return;
                  setSelectedFootprintPlanet(p);
                }}
                onInspectEntity={onInspectEntity}
              />
            </div>
          )}

          <div className="space-y-4 min-w-0">
            <section className="rounded-3xl bg-gradient-to-br from-[#25221E] to-[#2F2B26] text-[#F4EFE6] border border-[#3D3830]/20 ci-cq-card-pad ci-cq-him-summary gap-4 items-center">
              <div className="rounded-xl border border-[#F4EFE6]/10 bg-[#332E28]/60 px-3.5 py-2.5 space-y-1">
                <p className="ci-num tabular-nums text-[10px] uppercase tracking-wider text-[#F4EFE6]/65">
                  {isLabMode ? 'Non-Zero HIM Links' : 'Active House Connections'}
                </p>
                <p className="ci-num tabular-nums text-[26px] font-semibold text-[#B8965A]">
                  {String(himSummary.nonZeroHimEdgesCount ?? himEdges.length)}
                </p>
              </div>
              <div className="space-y-1.5">
                <p className="ci-num tabular-nums text-[10px] uppercase tracking-wider text-[#F4EFE6]/65">
                  Top Connected Houses (Bhava Sambandha Hubs)
                </p>
                <div className="flex flex-wrap gap-2">
                  {topConnectedHouses.length === 0 ? (
                    <span className="text-xs text-[#F4EFE6]/70">No dominant house hubs ranked yet.</span>
                  ) : (
                    topConnectedHouses.map((tc) => (
                      <button
                        key={String(tc.houseNumber)}
                        type="button"
                        onClick={() => {
                          setLockedKundliHouse(Number(tc.houseNumber));
                          onInspectEntity(`house:${String(tc.houseNumber)}`);
                        }}
                        className="min-h-[36px] inline-flex items-center gap-1.5 rounded-xl border border-[#F4EFE6]/20 bg-[#332E28]/80 px-3 py-1 text-xs font-bold text-[#F4EFE6] hover:border-[#B8965A] cursor-pointer"
                      >
                        <span className="ci-num tabular-nums font-bold text-[#B8965A]">
                          H{String(tc.houseNumber)}
                        </span>
                        <span className="text-[#F4EFE6]/75 ci-num tabular-nums">
                          ({String(tc.connectedHouseCount)} links)
                        </span>
                      </button>
                    ))
                  )}
                </div>
              </div>
            </section>

            {selectedHimEdge && (
              <div className="rounded-2xl border border-[#B8965A]/60 bg-[#FDFBF7] p-4 flex flex-wrap items-center justify-between gap-3 text-xs">
                <div className="space-y-1">
                  <p className="ci-display text-[16px] font-semibold text-[#3D3830]">
                    House {String(selectedHimEdge.fromHouse)} → House {String(selectedHimEdge.toHouse)}
                  </p>
                  <p className="text-[#5C5449]">
                    {asArr<string>(selectedHimEdge.connectionTypes).length > 0
                      ? `Mechanisms: ${asArr<string>(selectedHimEdge.connectionTypes)
                          .map(humanize)
                          .join(' · ')}`
                      : 'No direct Bhava Sambandha channel between this house pair.'}
                    {asArr<string>(selectedHimEdge.viaEntities).length > 0 &&
                      ` · Via ${asArr<string>(selectedHimEdge.viaEntities)
                        .map(cleanEntityLabel)
                        .join(', ')}`}
                  </p>
                </div>
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => onInspectEntity(`house:${String(selectedHimEdge.fromHouse)}`)}
                    className="min-h-[36px] rounded-lg border border-[#DED6C8] bg-[#FAF7F2] px-3 py-1 font-bold text-[#3D3830] hover:border-[#B8965A] cursor-pointer"
                  >
                    Inspect H{String(selectedHimEdge.fromHouse)} ↗
                  </button>
                  <button
                    type="button"
                    onClick={() => onInspectEntity(`house:${String(selectedHimEdge.toHouse)}`)}
                    className="min-h-[36px] rounded-lg border border-[#DED6C8] bg-[#FAF7F2] px-3 py-1 font-bold text-[#3D3830] hover:border-[#B8965A] cursor-pointer"
                  >
                    Inspect H{String(selectedHimEdge.toHouse)} ↗
                  </button>
                </div>
              </div>
            )}

            <DiscreteHeatMatrix
              appearance="tactical"
              title={
                isLabMode
                  ? '12×12 Directional House Interconnection Matrix (HIM)'
                  : '12×12 House Interconnection Matrix'
              }
              subtitle="Filter by Lordship, Parivartana Exchange, Aspect, Occupation, or Yoga participation — click any cell to inspect."
              cornerLabel="From ↓ / To →"
              rowHeaders={houseHeaders}
              colHeaders={houseHeaders}
              cells={himCells}
              maxValue={3}
              enableLayerFilter
              layerOptions={HIM_LAYER_OPTIONS}
              activeLayer={himLayer}
              onLayerChange={(id) =>
                setHimLayer(id as 'all' | 'lordship' | 'exchange' | 'aspect' | 'occupation' | 'yoga')
              }
              selectedCellKey={
                selectedHimEdge
                  ? `H${String(selectedHimEdge.fromHouse)}::H${String(selectedHimEdge.toHouse)}`
                  : null
              }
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
                setLockedKundliHouse(Number(cell.rowKey.replace('H', '')));
                if (cell.entityRef) onInspectEntity(cell.entityRef);
              }}
            />
          </div>
        </div>
      </div>

      {/* 9×12 Planet × House Structural Footprint Matrix */}
      <div className="space-y-4 pt-2 border-t border-[#DED6C8]">
        <DiscreteHeatMatrix
          appearance="tactical"
          title="Planet × House Structural Footprint Matrix (9×12)"
          subtitle="Simultaneous Occupied (O), Governed (G), and Aspected (A) mechanisms per house — click any cell to inspect."
          cornerLabel="Graha ↓ / House →"
          rowHeaders={fpMatrix.map((r) => ({ key: String(r.planet), label: String(r.planet) }))}
          colHeaders={houseHeaders}
          cells={fpCells}
          maxValue={3}
          enableLayerFilter
          activeLayer={footprintLayer}
          onLayerChange={(id) =>
            setFootprintLayer(id as 'all' | 'occupied' | 'governed' | 'aspected')
          }
          onCellClick={(cell) => {
            setSelectedFootprintPlanet(cell.rowKey);
            setLockedKundliPlanet(cell.rowKey);
            if (cell.entityRef) onInspectEntity(cell.entityRef);
          }}
        />

        {activeFpDetail && (
          <div className="border-t border-b border-[#DED6C8] py-3.5 space-y-2.5 text-xs">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <h3 className="ci-display text-[17px] font-semibold text-[#3D3830]">
                  {String(activeFpDetail.planet)} — House Reach Summary
                </h3>
                <span className="ci-num tabular-nums text-[11px] text-[#8B8275]">
                  {String(activeFpDetail.uniqueConnectedD1Count ?? 0)} D1 connected ·{' '}
                  {String(activeFpDetail.indirectReachabilityCount ?? 0)} indirect links
                </span>
              </div>
              <button
                type="button"
                onClick={() => onInspectEntity(`planet:${String(activeFpDetail.planet)}`)}
                className="min-h-[36px] inline-flex items-center gap-1 rounded-lg border border-[#DED6C8] bg-[#FDFBF7] px-3 py-1 font-bold text-[#3D3830] hover:border-[#B8965A] cursor-pointer"
              >
                <span>Inspect {String(activeFpDetail.planet)}</span>
                <ArrowUpRight className="h-3.5 w-3.5 text-[#B8965A]" />
              </button>
            </div>
            <div className="ci-cq-grid-3 gap-3 ci-num tabular-nums">
              <div>
                <span className="text-[#8B8275] font-sans">Occupied: </span>
                <strong className="text-[#3D3830]">
                  {asArr<number>(activeFpDetail.occupiedHouses)
                    .map((h) => `H${h}`)
                    .join(', ') || 'None'}
                </strong>
              </div>
              <div>
                <span className="text-[#8B8275] font-sans">Governed: </span>
                <strong className="text-[#3D3830]">
                  {asArr<number>(activeFpDetail.governedHouses)
                    .map((h) => `H${h}`)
                    .join(', ') || 'None (Node)'}
                </strong>
              </div>
              <div>
                <span className="text-[#8B8275] font-sans">Aspected: </span>
                <strong className="text-[#3D3830]">
                  {asArr<number>(activeFpDetail.aspectedHouses)
                    .map((h) => `H${h}`)
                    .join(', ') || 'None'}
                </strong>
              </div>
            </div>
          </div>
        )}

        {cores.length > 0 && (
          <div className="flex items-center justify-between gap-2 text-xs text-[#8B8275] pt-1">
            <span>
              <RefreshCw className="inline h-3.5 w-3.5 mr-1 text-[#8D829F]" />
              Cross-house pathways integrate with {cores.length} planetary core basin(s) and{' '}
              {bottlenecks.length} bottleneck node(s).
            </span>
            <button
              type="button"
              onClick={() => onNavigateView('structure', 'criticality-bottlenecks')}
              className="font-bold text-[#8B6D34] hover:text-[#3D3830] cursor-pointer shrink-0"
            >
              Inspect Bottlenecks →
            </button>
          </div>
        )}
      </div>
    </div>
  );
  };

  return (
    <div ref={containerRef} className="ci-cq min-w-0">
      {renderActiveView()}
    </div>
  );
};

export default StructuralRelationalWorkspace;
