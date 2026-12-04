import React, { useMemo, useState } from 'react';
import {
  Activity,
  ArrowRight,
  ChevronDown,
  Compass,
  GitBranch,
  Layers,
  Network,
  Scale,
  ShieldAlert,
  Sparkles,
} from 'lucide-react';
import {
  AnalyticalCard,
  EpistemicNote,
  ObservatoryBannerShell,
  ResearchSectionHeader,
} from '../ResearchPrimitives';
import VectorAxisStrip, { type VectorAxisItem } from '../../app/intelligence/VectorAxisStrip';
import CapacityIntegrityScatterplot, {
  type ScatterPoint,
} from '../../app/intelligence/CapacityIntegrityScatterplot';
import DependencyFlowView, {
  type DependencyCycleHub,
  type DependencyFlowEdge,
  type DependencyFlowNode,
} from '../../app/intelligence/DependencyFlowView';
import ModificationLedgerView, {
  type ModificationFlowEntry,
} from '../../app/intelligence/ModificationLedgerView';
import DiscreteHeatMatrix, {
  type HeatMatrixCell,
} from '../../app/intelligence/DiscreteHeatMatrix';
import DualChannelComparator from '../../app/intelligence/DualChannelComparator';
import {
  getPreviewSlice,
  PREVIEW_INTELLIGENCE_PROFILES,
} from '../../app/intelligence/intelligencePreviewFixture';

const SUITE_DIMENSIONS: Array<{
  index: string;
  title: string;
  description: string;
  keywords: [string, string, string];
  targetId: string;
  icon: React.ReactNode;
}> = [
  {
    index: '01',
    title: 'Chart Potential',
    description:
      'Assess the health, strength, potency and functional capabilities of planets, houses, yogas and doshas.',
    keywords: ['Planetary Health', 'House Strength', 'Yoga & Dosha Analysis'],
    targetId: 'chart-potential',
    icon: <Activity className="h-4 w-4" aria-hidden="true" />,
  },
  {
    index: '02',
    title: 'Planetary Interactions',
    description:
      'Decode how planets, houses and astrological configurations interact, reinforce, contradict and modify one another.',
    keywords: ['Dependencies', 'Conflict & Reconciliation', 'Modifications'],
    targetId: 'planetary-interactions',
    icon: <GitBranch className="h-4 w-4" aria-hidden="true" />,
  },
  {
    index: '03',
    title: 'Chart Architecture',
    description:
      'Examine the overall structural balance, planetary dominance, governing mechanisms, critical dependencies and vulnerabilities within the chart.',
    keywords: ['Structural Strength', 'Planetary Dominance', 'Criticality Analysis'],
    targetId: 'chart-architecture',
    icon: <Network className="h-4 w-4" aria-hidden="true" />,
  },
  {
    index: '04',
    title: 'Functional Deliverability',
    description:
      'Distinguish theoretical astrological potential from the conditions supporting its expression and investigate alternative functional pathways.',
    keywords: ['Functional Potential', 'Bottlenecks', 'Alternative Pathways'],
    targetId: 'functional-deliverability',
    icon: <Compass className="h-4 w-4" aria-hidden="true" />,
  },
  {
    index: '05',
    title: 'Planetary Activation',
    description:
      'Analyse how natal configurations become relevant over time through planetary periods, transits and multiple timing methodologies.',
    keywords: ['Timing Analysis', 'Period Deliverability', 'Activation Windows'],
    targetId: 'timing-intelligence',
    icon: <Layers className="h-4 w-4" aria-hidden="true" />,
  },
  {
    index: '06',
    title: 'Life Domain Intelligence',
    description:
      'Investigate the combined planetary indications, support and constraints across individual areas of life.',
    keywords: ['Career & Profession', 'Wealth & Resources', 'Relationships'],
    targetId: 'life-domains',
    icon: <Sparkles className="h-4 w-4" aria-hidden="true" />,
  },
  {
    index: '07',
    title: 'Analytical Convergence',
    description:
      'Investigate where different astrological observations, methodologies and analytical findings agree, contradict or independently reinforce one another.',
    keywords: ['Evidence Authority', 'Convergence', 'Contradiction Analysis'],
    targetId: 'analytical-convergence',
    icon: <Scale className="h-4 w-4" aria-hidden="true" />,
  },
  {
    index: '08',
    title: 'Chart Dependability',
    description:
      'Examine the stability and dependability of astrological findings under birth-time uncertainty, incomplete data and methodological variations.',
    keywords: ['Evidence Reliability', 'Sensitivity', 'Robust Natal Core'],
    targetId: 'chart-dependability',
    icon: <ShieldAlert className="h-4 w-4" aria-hidden="true" />,
  },
];

const CHART_POTENTIAL_CAPABILITIES: Array<{ title: string; description: string }> = [
  {
    title: 'Multidimensional Planetary Health Assessment',
    description:
      'Evaluate intrinsic capacity, positional integrity, operating conditions, dependency health and divisional condition.',
  },
  {
    title: 'Multidimensional House Strength Analysis',
    description:
      'Examine house lords, occupants, aspects, planetary dependencies and divisional support.',
  },
  {
    title: 'Ascendant & Lagnesh Health Assessment',
    description:
      'Evaluate the foundational condition of the chart, its Ascendant and its governing planet.',
  },
  {
    title: 'Yoga Potency & Integrity Analysis',
    description:
      'Assess yoga qualification, participant strength, purity, reinforcement, supporting conditions and limiting influences—distinguishing yoga presence from potency, integrity and functional deliverability.',
  },
  {
    title: 'Dosha Severity & Mitigation Analysis',
    description:
      'Examine original afflictions, severity, cancellation conditions, compensating influences and residual constraints.',
  },
  {
    title: 'Cross-Divisional Planetary Analysis',
    description:
      'Identify planetary consistency, reinforcement, deterioration and conflicting conditions across divisional charts.',
  },
  {
    title: 'Planetary Dignity & Avastha Analysis',
    description:
      'Examine planetary dignity, operating states and relevant classical planetary conditions.',
  },
  {
    title: 'Nakshatra & Degree Analysis',
    description:
      'Investigate stellar placements, Nakshatra lordships, padas, planetary degrees, degree-sensitive configurations and relevant astrological boundaries.',
  },
  {
    title: 'Advanced Comparative Chart Analytics',
    description:
      'Compare and rank planets, houses and configurations across compatible analytical dimensions.',
  },
];

const POTENTIAL_CLASSICAL_FOUNDATIONS: string[] = [
  'Shadbala & constituent components',
  'Bhavabala',
  'Ashtakavarga',
  'Bhinna & Sarvashtakavarga',
  'Vimshopaka Bala',
  'Ishta & Kashta Phala',
  'Planetary dignity',
  'Planetary Avasthas',
  'Exaltation & debilitation',
  'Own-sign & Moolatrikona placements',
  'Planetary degrees',
  'Nakshatras & padas',
  'Combustion',
  'Retrogression',
  'Planetary war',
  'Vargottama',
  'Divisional charts',
];

const INTERACTION_CAPABILITIES: Array<{ title: string; description: string }> = [
  {
    title: 'Planetary & House Dependency Analysis',
    description:
      'Trace interconnected planetary relationships, dispositor chains, house dependencies and indirect influences.',
  },
  {
    title: 'Conflict, Reinforcement & Reconciliation Analysis',
    description:
      'Examine competing astrological indications, mutual reinforcement, compensation and constraints.',
  },
  {
    title: 'Planetary Modification & Cancellation Analysis',
    description:
      'Trace how original planetary conditions change through Neecha Bhanga and qualifying mechanisms—distinguishing cancellation, compensation, reinforcement and modification rather than treating them as interchangeable.',
  },
  {
    title: 'Planetary Reinforcement Analysis',
    description:
      'Identify mutually supportive relationships, strengthening influences and compensating mechanisms.',
  },
  {
    title: 'Planetary Influence Mapping',
    description:
      'Visualise the footprint of planetary occupancy, governance, aspects, dispositorship, configuration participation and indirect influences.',
  },
  {
    title: 'Dispositor Chain Analysis',
    description:
      'Investigate sign-lord dependencies, mutual exchanges, terminal dispositors and cyclical planetary relationships.',
  },
  {
    title: 'Configuration Interaction Analysis',
    description:
      'Examine how multiple yogas, doshas and planetary configurations coexist, overlap, reinforce or constrain one another.',
  },
  {
    title: 'Cross-Divisional Reinforcement Analysis',
    description:
      'Identify supporting and contradictory planetary indications across different divisional frames.',
  },
  {
    title: 'Supporting & Limiting Condition Analysis',
    description:
      'Examine positive and constraining influences independently without reducing complex planetary interactions to an oversimplified net score.',
  },
];

const INTERACTION_CLASSICAL_FOUNDATIONS: string[] = [
  'Graha Drishti',
  'Planetary aspects',
  'Planetary conjunctions',
  'Graha Maitri',
  'Natural & functional relationships',
  'Temporary & compound relationships',
  'Dispositors',
  'Nakshatra lords',
  'Parivartana',
  'Neecha Bhanga',
  'Neecha Bhanga Raja Yoga',
  'Planetary degree separation',
  'Yoga & Dosha interactions',
];

const ARCHITECTURE_CAPABILITIES: Array<{ title: string; description: string }> = [
  {
    title: 'Planetary Authority & Influence Analysis',
    description:
      'Distinguish planetary strength from functional responsibility, contextual relevance and structural importance.',
  },
  {
    title: 'Planetary Dominance & Structural Criticality',
    description:
      'Identify planets on which multiple important chart mechanisms depend.',
  },
  {
    title: 'Structural Strength & Vulnerability Analysis',
    description:
      'Identify concentrated dependencies, structural weaknesses, afflictions, bottlenecks and supporting mechanisms.',
  },
  {
    title: 'Planetary Dependency Concentration',
    description:
      'Examine whether important planetary responsibilities are concentrated within a small number of planets or distributed across multiple planetary mechanisms.',
  },
  {
    title: 'Structural Resilience & Alternative Pathways',
    description:
      'Identify alternative supporting structures when primary planetary mechanisms encounter constraints.',
  },
  {
    title: 'House Interconnection Analysis',
    description:
      'Examine how individual houses are structurally connected through planetary governance, occupancy, aspects and dispositorship.',
  },
  {
    title: 'Planetary Core Identification',
    description:
      'Identify interconnected groups of planets that collectively govern important chart mechanisms.',
  },
  {
    title: 'Structural Balance & Chart Coherence',
    description:
      'Examine the overall distribution of planetary responsibilities, supporting conditions, vulnerabilities and interconnected chart structures.',
  },
  {
    title: 'Advanced Comparative Structural Analytics',
    description:
      'Compare planets, houses and configurations according to structural importance, influence, dependency and criticality.',
  },
];

const ARCHITECTURE_CLASSICAL_FOUNDATIONS: string[] = [
  'Ascendant & Lagnesh',
  'House lordships',
  'Kendras',
  'Trikonas',
  'Dusthanas',
  'Upachaya houses',
  'Planetary governance',
  'Functional planetary significance',
  'Dispositor networks',
  'House-lord relationships',
  'Karakas',
  'Cross-divisional structural relationships',
];

type PotentialViewTab = 'health' | 'comparison' | 'divisional';

export const IntelligenceSuiteSections: React.FC = () => {
  const [potentialTab, setPotentialTab] = useState<PotentialViewTab>('health');
  const [selectedPlanet, setSelectedPlanet] = useState<string>('Saturn');
  const [showPotentialFoundations, setShowPotentialFoundations] = useState(true);
  const [showInteractionFoundations, setShowInteractionFoundations] = useState(false);
  const [showArchitectureFoundations, setShowArchitectureFoundations] = useState(false);

  const previewProfile = PREVIEW_INTELLIGENCE_PROFILES[0];
  const targetDateIso = '2026-12-02';

  const planetsSlice = useMemo(
    () => getPreviewSlice(previewProfile, 'planets', 'whole_sign', targetDateIso),
    [previewProfile]
  );
  const yogasSlice = useMemo(
    () => getPreviewSlice(previewProfile, 'yogas_doshas', 'whole_sign', targetDateIso),
    [previewProfile]
  );
  const vargasSlice = useMemo(
    () => getPreviewSlice(previewProfile, 'vargas', 'whole_sign', targetDateIso),
    [previewProfile]
  );
  const dispositorsSlice = useMemo(
    () => getPreviewSlice(previewProfile, 'dispositors', 'whole_sign', targetDateIso),
    [previewProfile]
  );
  const modificationsSlice = useMemo(
    () => getPreviewSlice(previewProfile, 'modifications', 'whole_sign', targetDateIso),
    [previewProfile]
  );
  const structuralSlice = useMemo(
    () => getPreviewSlice(previewProfile, 'structural', 'whole_sign', targetDateIso),
    [previewProfile]
  );
  const housesSlice = useMemo(
    () => getPreviewSlice(previewProfile, 'houses', 'whole_sign', targetDateIso),
    [previewProfile]
  );

  const classicalPlanets = useMemo(() => {
    const raw = (planetsSlice.data as { classicalPlanets?: Array<Record<string, unknown>> })
      ?.classicalPlanets;
    return Array.isArray(raw) ? raw : [];
  }, [planetsSlice]);

  const activePlanetRecord = useMemo(
    () =>
      classicalPlanets.find((p) => String(p.planet) === selectedPlanet) ||
      classicalPlanets[0] ||
      null,
    [classicalPlanets, selectedPlanet]
  );

  const activePhiAxes: VectorAxisItem[] = useMemo(() => {
    if (!activePlanetRecord) return [];
    const dims = activePlanetRecord.phiDimensions as Array<Record<string, unknown>> | undefined;
    if (!Array.isArray(dims)) return [];
    return dims.map((d) => ({
      id: String(d.dimensionId || ''),
      label: String(d.dimensionKey || d.dimensionId || ''),
      value: typeof d.scalarValue === 'number' ? d.scalarValue : null,
      displayValue: d.displayValue ? String(d.displayValue) : null,
      state: 'measured',
      trustCeiling: String(d.trustCeiling || 'usable'),
      detail: d.detailSummary ? String(d.detailSummary) : undefined,
      entityRef: String(activePlanetRecord.entityRef || ''),
      polarity: 'structural',
    }));
  }, [activePlanetRecord]);

  const capacityIntegrityPoints: ScatterPoint[] = useMemo(() => {
    return classicalPlanets.map((p) => {
      const name = String(p.planet || '');
      const dims = Array.isArray(p.phiDimensions)
        ? (p.phiDimensions as Array<Record<string, unknown>>)
        : [];
      const cap = dims.find((d) => d.dimensionId === 'PH-D01')?.scalarValue;
      const dep = dims.find((d) => d.dimensionId === 'PH-D04')?.scalarValue;
      const comp = (p.competingInfluences as { competingMode?: string } | undefined)?.competingMode;
      const tone: ScatterPoint['tone'] =
        comp === 'support_dominant'
          ? 'support'
          : comp === 'constraint_dominant'
          ? 'constraint'
          : 'mixed';
      return {
        id: name,
        label: name,
        shortLabel: name.slice(0, 2),
        entityRef: String(p.entityRef || `planet:${name}`),
        x: typeof cap === 'number' ? cap : null,
        y: typeof dep === 'number' ? dep : null,
        tone,
        categoryLabel: String(
          (p.positions as { d1Dignity?: string } | undefined)?.d1Dignity || 'Planet'
        ),
      };
    });
  }, [classicalPlanets]);

  const yogaCards = useMemo(() => {
    const raw = (yogasSlice.data as { yogas?: Array<Record<string, unknown>> })?.yogas;
    return Array.isArray(raw) ? raw.slice(0, 3) : [];
  }, [yogasSlice]);

  const vargasMatrix = useMemo(() => {
    const vData = vargasSlice.data as {
      d1VsD9Comparisons?: Array<Record<string, unknown>>;
    };
    const rows = Array.isArray(vData?.d1VsD9Comparisons) ? vData.d1VsD9Comparisons : [];
    const rowHeaders = rows.map((r) => ({
      key: String(r.planet),
      label: String(r.planet),
    }));
    const colHeaders = [
      { key: 'd1', label: 'D1 Rashi' },
      { key: 'd9', label: 'D9 Navamsa' },
      { key: 'vimshopaka', label: 'Vimshopaka' },
    ];
    const digScore = (d: string) =>
      d === 'Exalted'
        ? 0.95
        : d === 'Swakshetra'
        ? 0.85
        : d === 'Friendly'
        ? 0.72
        : d === 'Neutral'
        ? 0.52
        : 0.3;

    const cells: HeatMatrixCell[] = [];
    for (const r of rows) {
      const pName = String(r.planet);
      const d1Dig = String(r.d1Dignity || '');
      const d9Dig = String(r.d9Dignity || '');
      const vimRatio = typeof r.vimshopakaRatio === 'number' ? r.vimshopakaRatio : 0.65;

      cells.push({
        rowKey: pName,
        colKey: 'd1',
        value: digScore(d1Dig),
        displayValue: String(r.d1Sign),
        polarity: d1Dig === 'Enemy' ? 'constraint' : 'support',
        tooltip: `D1: ${String(r.d1Sign)} (${d1Dig})`,
      });
      cells.push({
        rowKey: pName,
        colKey: 'd9',
        value: digScore(d9Dig),
        displayValue: String(r.d9Sign),
        polarity: d9Dig === 'Exalted' || d9Dig === 'Swakshetra' ? 'support' : 'structural',
        tooltip: `D9: ${String(r.d9Sign)} (${d9Dig})`,
      });
      cells.push({
        rowKey: pName,
        colKey: 'vimshopaka',
        value: vimRatio,
        displayValue: `${Math.round(vimRatio * 100)}%`,
        polarity: vimRatio >= 0.75 ? 'support' : 'neutral',
        tooltip: `Cross-divisional Vimshopaka ratio: ${Math.round(vimRatio * 100)}%`,
      });
    }
    return { rowHeaders, colHeaders, cells };
  }, [vargasSlice]);

  const dependencyGraph = useMemo(() => {
    const d1Disp = (
      dispositorsSlice.data as {
        d1Dispositor?: {
          subjectDependencies?: Array<Record<string, unknown>>;
          closedMultiPlanetCycles?: string[][];
        };
      }
    )?.d1Dispositor;

    const deps = Array.isArray(d1Disp?.subjectDependencies)
      ? d1Disp.subjectDependencies
      : [];

    const nodes: DependencyFlowNode[] = deps.slice(0, 7).map((item, idx) => {
      const subject = String(item.subject || `P${idx}`);
      return {
        id: subject,
        label: subject,
        targetLabel: item.directDispositorSubject
          ? `→ ${String(item.directDispositorSubject)}`
          : undefined,
        tier: item.isTerminalSinkMember ? 2 : item.isInCycle ? 1 : 0,
        entityRef: String(item.entityRef || `planet:${subject}`),
        isTerminal: Boolean(item.isTerminalSinkMember),
        isCycleMember: Boolean(item.isInCycle),
        note: item.qualitativeSummary ? String(item.qualitativeSummary) : undefined,
      };
    });

    const nodeIds = new Set(nodes.map((n) => n.id));
    const edges: DependencyFlowEdge[] = [];
    for (const item of deps.slice(0, 7)) {
      const from = String(item.subject || '');
      const to = String(item.directDispositorSubject || '');
      if (from && to && nodeIds.has(from) && nodeIds.has(to) && from !== to) {
        edges.push({
          fromId: from,
          toId: to,
          kind: Boolean(item.isInCycle) ? 'mutual' : 'primary',
        });
      }
    }

    const cycles: DependencyCycleHub[] = (d1Disp?.closedMultiPlanetCycles || []).map(
      (members, idx) => ({
        id: `cycle-${idx}`,
        members,
        label: `${members.join(' → ')} closed dispositor cycle`,
      })
    );

    return { nodes, edges, cycles };
  }, [dispositorsSlice]);

  const modificationEntries: ModificationFlowEntry[] = useMemo(() => {
    const raw = (modificationsSlice.data as { pmlEntries?: Array<Record<string, unknown>> })
      ?.pmlEntries;
    if (!Array.isArray(raw)) return [];
    return raw.map((e, idx) => {
      const target = String(e.targetEntityId || '').replace('planet:', '');
      const mech = String(e.mechanismType || '');
      return {
        id: String(e.modificationId || `mod-${idx}`),
        entityRef: String(e.targetEntityId || ''),
        entityLabel: target || 'Planet',
        mechanismLabel:
          mech === 'independent_compensation'
            ? 'Independent Divisional Compensation (I06)'
            : mech === 'attenuation'
            ? 'Boundary Attenuation Check'
            : 'Retrograde Intensity Preservation',
        mechanismType:
          mech === 'independent_compensation'
            ? 'I06_independent_compensation'
            : mech === 'attenuation'
            ? 'attenuation'
            : 'I05_cancellation',
        originalCondition: {
          statusLabel: String(e.originalState || 'Baseline condition'),
        },
        reinforcementOrCancellation:
          mech !== 'independent_compensation'
            ? {
                applied: true,
                ruleLabel: String(e.ruleId || 'Modifier'),
                summary: String(e.resultingState || ''),
              }
            : undefined,
        independentCompensation:
          mech === 'independent_compensation'
            ? {
                applied: true,
                ruleLabel: String(e.ruleId || 'Independent support'),
                summary: String(e.resultingState || ''),
              }
            : undefined,
        residualState: {
          statusLabel: String(e.resultingState || 'Residual state preserved'),
        },
      };
    });
  }, [modificationsSlice]);

  const structuralData = useMemo(() => {
    const sData = structuralSlice.data as {
      authorityConcentration?: {
        dispositional_authority?: {
          shares?: Array<{ entityId: string; label: string; rawCount: number; share: number }>;
        };
      };
      criticalityProfile?: Array<Record<string, unknown>>;
      bottlenecks?: Array<Record<string, unknown>>;
    };
    const shares = sData?.authorityConcentration?.dispositional_authority?.shares || [];
    const criticality = Array.isArray(sData?.criticalityProfile) ? sData.criticalityProfile : [];
    const bottlenecks = Array.isArray(sData?.bottlenecks) ? sData.bottlenecks : [];
    const hData = (housesSlice.data as { houses?: Array<Record<string, unknown>> })?.houses || [];

    const archScatterPoints: ScatterPoint[] = classicalPlanets.map((p) => {
      const name = String(p.planet || '');
      const dims = Array.isArray(p.phiDimensions)
        ? (p.phiDimensions as Array<Record<string, unknown>>)
        : [];
      const cap = dims.find((d) => d.dimensionId === 'PH-D01')?.scalarValue;
      const reachShare = (p.structuralCentrality as { reachabilityShare?: number } | undefined)
        ?.reachabilityShare;
      const shareMatch = shares.find((s) => s.label === name);
      const yVal =
        typeof reachShare === 'number'
          ? Math.min(1, reachShare * 2.4)
          : shareMatch
          ? Math.min(1, shareMatch.share * 2.4)
          : 0.35;

      const isBottleneck = bottlenecks.some((b) => String(b.limitingNodeEntityId) === `planet:${name}`);
      const isCrit = criticality.some((c) => String(c.criticalTargetEntityId) === `planet:${name}`);

      return {
        id: name,
        label: name,
        shortLabel: name.slice(0, 2),
        entityRef: String(p.entityRef || `planet:${name}`),
        x: typeof cap === 'number' ? cap : null,
        y: yVal,
        tone: isBottleneck ? 'constraint' : isCrit ? 'structural' : 'neutral',
        categoryLabel: isBottleneck
          ? 'Single-Conduit Bottleneck'
          : isCrit
          ? 'Criticality Hub'
          : 'Structural Node',
      };
    });

    return {
      shares,
      criticality,
      bottlenecks,
      houses: hData.slice(0, 4),
      archScatterPoints,
    };
  }, [structuralSlice, housesSlice, classicalPlanets]);

  const scrollTo = (id: string) => {
    document.getElementById(id)?.scrollIntoView({ behavior: 'smooth' });
  };

  return (
    <>
      {/* SECTION 6: A COMPLETE ASTROLOGICAL INTELLIGENCE SUITE */}
      <section
        id="intelligence-suite"
        className="scroll-mt-20 border-t border-[#3D3830]/10 bg-[#FAF7F2] py-16 lg:py-24"
      >
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 space-y-10">
          <ObservatoryBannerShell className="p-6 sm:p-10">
            <ResearchSectionHeader
              eyebrow="ADVANCED BIRTH CHART INTELLIGENCE"
              headline="A Complete Astrological Intelligence Suite"
              description="Explore every critical dimension of your birth chart through specialised, computationally advanced astrological analysis."
            />

            <div className="mt-8 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              {SUITE_DIMENSIONS.map((dim) => (
                <button
                  key={dim.title}
                  type="button"
                  onClick={() => scrollTo(dim.targetId)}
                  className="group text-left rounded-2xl border border-[#3D3830]/12 bg-[#FDFBF7]/95 p-5 flex flex-col justify-between gap-4 hover:border-[#3D3830]/30 transition-colors cursor-pointer"
                >
                  <div className="space-y-3">
                    <div className="flex items-center justify-between gap-2">
                      <span className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-[#3D3830]/10 bg-[#F1ECE3] text-[#3D3830]">
                        {dim.icon}
                      </span>
                      <span className="font-research-mono text-[11px] text-[#8B8275]">
                        {dim.index}
                      </span>
                    </div>
                    <h3 className="font-research-display text-base font-semibold text-[#3D3830] group-hover:underline">
                      {dim.title}
                    </h3>
                    <p className="font-research-body text-xs leading-relaxed text-[#5C5449]">
                      {dim.description}
                    </p>
                  </div>

                  <div className="pt-3 border-t border-[#3D3830]/10 text-[11px] leading-snug text-[#8B7355] font-medium">
                    {dim.keywords.join(' · ')}
                  </div>
                </button>
              ))}
            </div>
          </ObservatoryBannerShell>
        </div>
      </section>

      {/* SECTION 7: CHART POTENTIAL */}
      <section
        id="chart-potential"
        className="scroll-mt-20 border-t border-[#3D3830]/10 bg-[#FDFBF7] py-16 lg:py-24"
      >
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 space-y-10">
          <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6">
            <ResearchSectionHeader
              eyebrow="ADVANCED BIRTH CHART INTELLIGENCE"
              headline="Evaluate Your Chart's Potential"
              description="Go beyond conventional strength calculations. Assess the health, potency, integrity and functional capabilities of planets, houses, yogas and doshas through multidimensional astrological analysis."
              primaryCtaLabel="Explore Chart Intelligence"
              primaryCtaTo="/app/intelligence?preview=1"
              secondaryCtaLabel="See It in Action"
              onSecondaryCtaClick={() => scrollTo('interactive-analytics')}
            />
          </div>

          {/* Interactive Multi-View Chart Potential Panel */}
          <div className="rounded-3xl border border-[#3D3830]/12 bg-[#FAF7F2] overflow-hidden">
            <div className="border-b border-[#3D3830]/10 bg-[#F1ECE3]/85 px-5 py-3.5 flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-1.5">
                {(
                  [
                    { id: 'health', label: 'Multidimensional Planetary Health' },
                    { id: 'comparison', label: 'Strongest vs. Weakest & Yoga Potency' },
                    { id: 'divisional', label: 'Cross-Divisional Matrix' },
                  ] as const
                ).map((tab) => {
                  const active = potentialTab === tab.id;
                  return (
                    <button
                      key={tab.id}
                      type="button"
                      onClick={() => setPotentialTab(tab.id)}
                      className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors cursor-pointer whitespace-nowrap ${
                        active
                          ? 'bg-[#4A453D] text-[#FAF7F2]'
                          : 'text-[#5C5449] hover:bg-[#EAE3D7] hover:text-[#3D3830]'
                      }`}
                    >
                      {tab.label}
                    </button>
                  );
                })}
              </div>
              <span className="font-research-mono text-[11px] text-[#8B8275]">
                Planetary Health ≠ Single Strength Metric
              </span>
            </div>

            <div className="p-5 sm:p-7 space-y-5">
              {potentialTab === 'health' && (
                <div className="space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <p className="text-xs font-medium text-[#5C5449]">
                      Inspect 5 independent health axes by planet:
                    </p>
                    <div className="flex flex-wrap items-center gap-1">
                      {classicalPlanets.slice(0, 7).map((p) => {
                        const name = String(p.planet);
                        return (
                          <button
                            key={name}
                            type="button"
                            onClick={() => setSelectedPlanet(name)}
                            className={`rounded-md px-2.5 py-1 text-xs font-medium transition-colors cursor-pointer ${
                              selectedPlanet === name
                                ? 'bg-[#EAE3D7] text-[#3D3830] border border-[#3D3830]/20'
                                : 'text-[#5C5449] hover:bg-[#F1ECE3]'
                            }`}
                          >
                            {name}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                  <VectorAxisStrip
                    title={`${selectedPlanet} — Multidimensional Health Vector`}
                    subtitle="Intrinsic capacity, positional integrity, operating condition, dependency integrity & divisional support"
                    axes={activePhiAxes}
                  />
                </div>
              )}

              {potentialTab === 'comparison' && (
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
                  <div className="lg:col-span-7">
                    <CapacityIntegrityScatterplot
                      title="Strongest vs. Weakest & Integrity Separation"
                      subtitle="A planet can score high in raw Shadbala yet sit lower on dependency integrity"
                      points={capacityIntegrityPoints}
                      onSelectEntity={(ref) => setSelectedPlanet(ref.replace('planet:', ''))}
                    />
                  </div>
                  <div className="lg:col-span-5 space-y-3 rounded-2xl border border-[#3D3830]/12 bg-[#FDFBF7] p-5">
                    <div className="space-y-1">
                      <p className="font-research-display text-sm font-semibold text-[#3D3830]">
                        Yoga Qualification vs. Potency &amp; Integrity
                      </p>
                      <p className="text-xs text-[#5C5449] leading-relaxed">
                        Yoga presence alone does not establish purity or functional deliverability.
                      </p>
                    </div>
                    <div className="space-y-2.5 pt-2 border-t border-[#3D3830]/10">
                      {yogaCards.map((yoga) => (
                        <div
                          key={String(yoga.configurationId)}
                          className="rounded-xl border border-[#3D3830]/10 bg-[#FAF7F2] p-3.5 space-y-1"
                        >
                          <div className="flex items-center justify-between gap-2 text-xs">
                            <span className="font-semibold text-[#3D3830]">
                              {String(yoga.name)}
                            </span>
                            <span className="font-research-mono text-[11px] text-[#2D6A4F]">
                              {String(yoga.qualificationState)} ·{' '}
                              {Math.round(Number(yoga.conditionCoverageRatio || 0) * 100)}%
                            </span>
                          </div>
                          <p className="text-[11px] text-[#5C5449] leading-relaxed">
                            {String(yoga.residualSummary || yoga.structuralSignificance)}
                          </p>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              )}

              {potentialTab === 'divisional' && (
                <DiscreteHeatMatrix
                  title="Cross-Divisional Consistency & Deterioration (D1 / D9 / Vimshopaka)"
                  subtitle="Compares D1 natal placement against Navamsa elevation or attenuation"
                  cornerLabel="Planet"
                  rowHeaders={vargasMatrix.rowHeaders}
                  colHeaders={vargasMatrix.colHeaders}
                  cells={vargasMatrix.cells}
                />
              )}

              <EpistemicNote className="pt-2 border-t border-[#3D3830]/10">
                Illustrative sample profile data. Planetary health is multidimensional and never
                collapsed into an arbitrary composite score.
              </EpistemicNote>
            </div>
          </div>

          {/* 9 Comprehensive Analytical Capabilities */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {CHART_POTENTIAL_CAPABILITIES.map((cap, idx) => (
              <AnalyticalCard
                key={cap.title}
                title={cap.title}
                description={cap.description}
                meta={`P-${String(idx + 1).padStart(2, '0')}`}
              />
            ))}
          </div>

          {/* Classical Astrological Foundations */}
          <div className="rounded-2xl border border-[#3D3830]/12 bg-[#FAF7F2] p-5 sm:p-6 space-y-4">
            <button
              type="button"
              onClick={() => setShowPotentialFoundations((prev) => !prev)}
              aria-expanded={showPotentialFoundations}
              className="w-full flex items-center justify-between gap-4 text-left cursor-pointer"
            >
              <div>
                <p className="font-research-display text-xs font-semibold uppercase tracking-[0.12em] text-[#8B7355]">
                  Classical Astrological Foundations
                </p>
                <p className="font-research-body text-sm text-[#3D3830] mt-0.5">
                  17 classical calculation &amp; condition parameters powering Chart Potential
                </p>
              </div>
              <ChevronDown
                className={`h-4 w-4 text-[#5C5449] transition-transform ${
                  showPotentialFoundations ? 'rotate-180' : ''
                }`}
              />
            </button>
            {showPotentialFoundations && (
              <div className="pt-3 border-t border-[#3D3830]/10 grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-x-4 gap-y-2 text-xs text-[#5C5449]">
                {POTENTIAL_CLASSICAL_FOUNDATIONS.map((item) => (
                  <div key={item} className="py-1 border-b border-[#3D3830]/8">
                    {item}
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </section>

      {/* SECTION 8: PLANETARY INTERACTIONS */}
      <section
        id="planetary-interactions"
        className="scroll-mt-20 border-t border-[#3D3830]/10 bg-[#F1ECE3]/55 py-16 lg:py-24"
      >
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 space-y-10">
          <ResearchSectionHeader
            eyebrow="PLANETARY INTERACTIONS & INFLUENCES"
            headline="Decode Complex Planetary Interactions"
            description="Go beyond isolated interpretations. Investigate how planets, houses and astrological configurations interact, reinforce, contradict, compensate for and modify one another."
            primaryCtaLabel="Explore Interaction Analysis"
            primaryCtaTo="/app/intelligence?preview=1"
          />

          {/* Two-part Interaction & Modification Visual */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            <div className="lg:col-span-6 space-y-4">
              <DependencyFlowView
                title="Planetary & Dispositor Dependency Network"
                subtitle="Directed sign-lord chains, terminal sinks, and closed mutual dispositor loops"
                nodes={dependencyGraph.nodes}
                edges={dependencyGraph.edges}
                cycles={dependencyGraph.cycles}
              />
            </div>

            <div className="lg:col-span-6 space-y-4">
              <ModificationLedgerView entries={modificationEntries} compact />
              <DualChannelComparator
                mode="potency_residual"
                title="Jupiter — D1 Condition vs. Independent D9 Compensation"
                originalLabel="Original D1 State"
                originalValue={0.34}
                originalStatusLabel="D1 Virgo (Enemy Rashi)"
                originalSummary="Intrinsic D1 sign friction preserved in baseline ledger"
                residualLabel="Post-Compensation Condition"
                residualValue={0.78}
                residualStatusLabel="D9 Cancer Exaltation + Digbala"
                residualSummary="Independent divisional elevation compensates without erasing D1 analytical rigor"
                mechanismType="I06_independent_compensation"
                prerequisites={[
                  'Cancellation, compensation, reinforcement & modification are distinct',
                  'Supporting influence does not automatically erase original weakness',
                ]}
              />
            </div>
          </div>

          <EpistemicNote>
            Illustrative interaction traces. Cancellation, compensation, reinforcement, and
            modification are evaluated independently and never collapsed into an oversimplified net
            score.
          </EpistemicNote>

          {/* 9 Comprehensive Interaction Capabilities */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {INTERACTION_CAPABILITIES.map((cap, idx) => (
              <AnalyticalCard
                key={cap.title}
                title={cap.title}
                description={cap.description}
                meta={`I-${String(idx + 1).padStart(2, '0')}`}
              />
            ))}
          </div>

          {/* Classical Interaction Foundations */}
          <div className="rounded-2xl border border-[#3D3830]/12 bg-[#FDFBF7] p-5 sm:p-6 space-y-4">
            <button
              type="button"
              onClick={() => setShowInteractionFoundations((prev) => !prev)}
              aria-expanded={showInteractionFoundations}
              className="w-full flex items-center justify-between gap-4 text-left cursor-pointer"
            >
              <div>
                <p className="font-research-display text-xs font-semibold uppercase tracking-[0.12em] text-[#8B7355]">
                  Classical Interaction Foundations
                </p>
                <p className="font-research-body text-sm text-[#3D3830] mt-0.5">
                  13 classical relational, dispositor, and modification parameters
                </p>
              </div>
              <ChevronDown
                className={`h-4 w-4 text-[#5C5449] transition-transform ${
                  showInteractionFoundations ? 'rotate-180' : ''
                }`}
              />
            </button>
            {showInteractionFoundations && (
              <div className="pt-3 border-t border-[#3D3830]/10 grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-x-4 gap-y-2 text-xs text-[#5C5449]">
                {INTERACTION_CLASSICAL_FOUNDATIONS.map((item) => (
                  <div key={item} className="py-1 border-b border-[#3D3830]/8">
                    {item}
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </section>

      {/* SECTION 9: CHART ARCHITECTURE */}
      <section
        id="chart-architecture"
        className="scroll-mt-20 border-t border-[#3D3830]/10 bg-[#1F2229] text-[#F4EFE6] py-16 lg:py-24 tracking-[0.01em]"
      >
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 space-y-10">
          <ResearchSectionHeader
            theme="dark"
            eyebrow="STRUCTURAL ASTROLOGICAL INTELLIGENCE"
            headline="Discover Your Chart's Governing Architecture"
            description="Identify the dominant planets, critical dependencies and interconnected structures that govern your chart. Understand why a planet's structural importance may extend far beyond its individual strength."
            primaryCtaLabel="Explore Chart Architecture"
            primaryCtaTo="/app/intelligence?preview=1"
          />

          {/* 4-Axis Non-Interchangeability Distinction Strip */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {[
              {
                axis: 'Strongest Planets',
                metric: 'Saturn · 1.73× BPHS',
                note: 'Measures intrinsic Shadbala & dignity capacity—independent of how many houses depend on it.',
              },
              {
                axis: 'Most Influential Planets',
                metric: 'Jupiter · 7 Connected Houses',
                note: 'Measures occupancy, lordships, and Graha Drishti reach across the natal chart.',
              },
              {
                axis: 'Most Structurally Important',
                metric: 'Mercury · 31% Dispositor Share',
                note: 'Mandatory hub linking Lagna, 10th house execution, and the Sun–Moon–Mercury cycle.',
              },
              {
                axis: 'Most Vulnerable Mechanisms',
                metric: 'H10 Single Conduit (H12)',
                note: 'Concentrated dependency where Lagnesh and 10th lord share one bottleneck path.',
              },
            ].map((item) => (
              <div
                key={item.axis}
                className="rounded-2xl border border-white/12 bg-[#292D36] p-5 space-y-2"
              >
                <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-[#B8965A]">
                  {item.axis}
                </p>
                <p className="font-research-mono text-sm font-medium text-[#F4EFE6]">
                  {item.metric}
                </p>
                <p className="text-xs leading-relaxed text-[#C8C0B4]">{item.note}</p>
              </div>
            ))}
          </div>

          {/* Structural Scatterplot + Criticality & House Interconnection Matrix */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            <div className="lg:col-span-6 rounded-2xl border border-white/12 bg-[#FDFBF7] text-[#3D3830] p-1">
              <CapacityIntegrityScatterplot
                title="Intrinsic Capacity vs. Structural Reachability"
                subtitle="Separates individual strength (X) from dispositor & governance centrality (Y)"
                xLabel="Intrinsic Capacity"
                yLabel="Structural Reach & Share"
                points={structuralData.archScatterPoints}
              />
            </div>

            <div className="lg:col-span-6 rounded-2xl border border-white/12 bg-[#292D36] p-6 space-y-5">
              <div className="flex items-center justify-between gap-2 pb-3 border-b border-white/10">
                <div>
                  <h3 className="font-research-display text-base font-semibold text-[#F4EFE6]">
                    Criticality Cores &amp; House Interconnections
                  </h3>
                  <p className="text-xs text-[#C8C0B4]">
                    Downstream exposure &amp; disjoint alternative pathways per primary hub
                  </p>
                </div>
                <span className="font-research-mono text-[11px] text-[#B8965A]">
                  Sample Structural Graph
                </span>
              </div>

              <div className="space-y-3">
                {structuralData.criticality.map((crit) => (
                  <div
                    key={String(crit.recordId)}
                    className="rounded-xl border border-white/10 bg-[#1F2229] p-4 space-y-1.5"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                      <span className="font-semibold text-[#F4EFE6]">
                        {String(crit.criticalTargetEntityId).replace('planet:', '')} ·{' '}
                        {String(crit.dependencyClass)} hub
                      </span>
                      <span className="font-research-mono text-[11px] text-[#B8965A]">
                        Reach drop: −{String(crit.counterfactualReachabilityDrop)} · Alt paths:{' '}
                        {String(crit.alternativeDisjointPaths)}
                      </span>
                    </div>
                    <p className="text-xs text-[#C8C0B4] leading-relaxed">
                      {String(crit.centralityRankNote)}
                    </p>
                  </div>
                ))}
              </div>

              <div className="overflow-x-auto pt-2 border-t border-white/10">
                <table className="w-full text-left text-xs border-collapse">
                  <thead>
                    <tr className="text-[11px] text-[#B8965A] border-b border-white/10">
                      <th className="py-2 pr-3">House</th>
                      <th className="py-2 pr-3">Lord</th>
                      <th className="py-2 pr-3">Bhavabala</th>
                      <th className="py-2">Connected Houses</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-white/8 text-[#EAE4D8] font-research-mono">
                    {structuralData.houses.map((h) => (
                      <tr key={String(h.houseNumber)}>
                        <td className="py-2 pr-3">
                          H{String(h.houseNumber)} ({String(h.wholeSignName)})
                        </td>
                        <td className="py-2 pr-3 font-research-body">{String(h.bhaveshaSubject)}</td>
                        <td className="py-2 pr-3">{String(h.bhavabalaRupas)}R</td>
                        <td className="py-2 text-[11px] text-[#C8C0B4]">
                          {Array.isArray(h.connectedHouseNumbers)
                            ? h.connectedHouseNumbers.map((n) => `H${n}`).join(', ')
                            : '—'}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>

          {/* 9 Structural Analysis Cards */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {ARCHITECTURE_CAPABILITIES.map((cap, idx) => (
              <div
                key={cap.title}
                className="rounded-2xl border border-white/12 bg-[#292D36] p-6 space-y-2"
              >
                <div className="flex items-center justify-between text-[11px] font-research-mono text-[#B8965A]">
                  <span>Structural Dimension</span>
                  <span>S-{String(idx + 1).padStart(2, '0')}</span>
                </div>
                <h3 className="font-research-display text-lg font-semibold text-[#F4EFE6]">
                  {cap.title}
                </h3>
                <p className="font-research-body text-sm leading-relaxed text-[#C8C0B4]">
                  {cap.description}
                </p>
              </div>
            ))}
          </div>

          {/* Classical Structural Foundations */}
          <div className="rounded-2xl border border-white/12 bg-[#292D36] p-5 sm:p-6 space-y-4">
            <button
              type="button"
              onClick={() => setShowArchitectureFoundations((prev) => !prev)}
              aria-expanded={showArchitectureFoundations}
              className="w-full flex items-center justify-between gap-4 text-left cursor-pointer"
            >
              <div>
                <p className="font-research-display text-xs font-semibold uppercase tracking-[0.12em] text-[#B8965A]">
                  Classical Structural Foundations
                </p>
                <p className="font-research-body text-sm text-[#F4EFE6] mt-0.5">
                  12 classical house, governance, and structural network foundations
                </p>
              </div>
              <ChevronDown
                className={`h-4 w-4 text-[#C8C0B4] transition-transform ${
                  showArchitectureFoundations ? 'rotate-180' : ''
                }`}
              />
            </button>
            {showArchitectureFoundations && (
              <div className="pt-3 border-t border-white/10 grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-x-4 gap-y-2 text-xs text-[#C8C0B4]">
                {ARCHITECTURE_CLASSICAL_FOUNDATIONS.map((item) => (
                  <div key={item} className="py-1 border-b border-white/8">
                    {item}
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </section>
    </>
  );
};

export default IntelligenceSuiteSections;
