import React, { useMemo, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import {
  Activity,
  ArrowRight,
  Clock,
  GitBranch,
  Layers,
  Menu,
  MessageSquareText,
  Scale,
  X,
} from 'lucide-react';
import LandingBirthChartCard from '../LandingBirthChartCard';
import FloatingScrollControls from '../FloatingScrollControls';
import IntelligenceSuiteSections from './sections/IntelligenceSuiteSections';
import DeliverabilityTimingDomainsSections from './sections/DeliverabilityTimingDomainsSections';
import ConvergenceDependabilityFoundationsSections from './sections/ConvergenceDependabilityFoundationsSections';
import ProductExperienceSections from './sections/ProductExperienceSections';
import ComparisonAndCtaSections from './sections/ComparisonAndCtaSections';
import {
  AnalyticalCard,
  EpistemicNote,
  ObservatoryBannerShell,
  ResearchSectionHeader,
} from './ResearchPrimitives';
import VectorAxisStrip, { type VectorAxisItem } from '../app/intelligence/VectorAxisStrip';
import CapacityIntegrityScatterplot, {
  type ScatterPoint,
} from '../app/intelligence/CapacityIntegrityScatterplot';
import DependencyFlowView, {
  type DependencyCycleHub,
  type DependencyFlowEdge,
  type DependencyFlowNode,
} from '../app/intelligence/DependencyFlowView';
import DiscreteHeatMatrix, {
  type HeatMatrixCell,
} from '../app/intelligence/DiscreteHeatMatrix';
import ModificationLedgerView, {
  type ModificationFlowEntry,
} from '../app/intelligence/ModificationLedgerView';
import {
  getPreviewSlice,
  getPreviewSummary,
  PREVIEW_INTELLIGENCE_PROFILES,
} from '../app/intelligence/intelligencePreviewFixture';

type HeroWorkspaceTab =
  | 'health'
  | 'dependencies'
  | 'vargas'
  | 'modifications'
  | 'intake';

const FEATURE_STRIP_ITEMS: Array<{ title: string; detail: string }> = [
  {
    title: 'Advanced Birth Chart Analytics',
    detail: 'Multidimensional planetary health, house architecture & dispositor networks',
  },
  {
    title: 'Multidimensional Timing Intelligence',
    detail: 'Dasha deliverability, transit overlays & cross-method convergence windows',
  },
  {
    title: 'AI Analysis & Consultation',
    detail: 'Chart-grounded investigation and specialist AI astrologers with memory',
  },
  {
    title: 'Deeply Personalised Astrological Guidance',
    detail: 'Context-aware interpretation tailored to life history, goals & questions',
  },
  {
    title: 'Multiple Birth Chart Profiles',
    detail: '10 Personal · 100 Professional · 200 Guru profiles across chart workspaces',
  },
];

const HERO_TABS: Array<{ id: HeroWorkspaceTab; label: string }> = [
  { id: 'health', label: 'Planetary Health' },
  { id: 'dependencies', label: 'Dependency Network' },
  { id: 'vargas', label: 'Divisional (D1/D9/D10)' },
  { id: 'modifications', label: 'Conflict & Modification' },
  { id: 'intake', label: 'Calculate Your Chart' },
];

const ModernLandingPage: React.FC = () => {
  const location = useLocation();
  const isHome23Route = location.pathname === '/home23' || location.pathname === '/home-23';
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [intakeModalOpen, setIntakeModalOpen] = useState(false);
  const [activeHeroTab, setActiveHeroTab] = useState<HeroWorkspaceTab>('health');
  const [selectedPlanetName, setSelectedPlanetName] = useState<string>('Saturn');

  const previewProfile = PREVIEW_INTELLIGENCE_PROFILES[0];
  const targetDateIso = '2026-12-02';

  const previewSummary = useMemo(
    () => getPreviewSummary(previewProfile, targetDateIso),
    [previewProfile]
  );

  const planetsSlice = useMemo(
    () => getPreviewSlice(previewProfile, 'planets', 'whole_sign', targetDateIso),
    [previewProfile]
  );

  const dispositorsSlice = useMemo(
    () => getPreviewSlice(previewProfile, 'dispositors', 'whole_sign', targetDateIso),
    [previewProfile]
  );

  const vargasSlice = useMemo(
    () => getPreviewSlice(previewProfile, 'vargas', 'whole_sign', targetDateIso),
    [previewProfile]
  );

  const modificationsSlice = useMemo(
    () => getPreviewSlice(previewProfile, 'modifications', 'whole_sign', targetDateIso),
    [previewProfile]
  );

  const classicalPlanets = useMemo(() => {
    const raw = (planetsSlice.data as { classicalPlanets?: Array<Record<string, unknown>> })
      ?.classicalPlanets;
    return Array.isArray(raw) ? raw : [];
  }, [planetsSlice]);

  const activePlanetRecord = useMemo(() => {
    return (
      classicalPlanets.find((p) => String(p.planet) === selectedPlanetName) ||
      classicalPlanets[0] ||
      null
    );
  }, [classicalPlanets, selectedPlanetName]);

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

  const scatterPoints: ScatterPoint[] = useMemo(() => {
    return classicalPlanets.map((p) => {
      const name = String(p.planet || '');
      const dims = Array.isArray(p.phiDimensions)
        ? (p.phiDimensions as Array<Record<string, unknown>>)
        : [];
      const cap = dims.find((d) => d.dimensionId === 'PH-D01')?.scalarValue;
      const dep = dims.find((d) => d.dimensionId === 'PH-D04')?.scalarValue;
      const div = dims.find((d) => d.dimensionId === 'PH-D05')?.scalarValue;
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
        categoryLabel:
          typeof div === 'number'
            ? `D9 Congruence ${Math.round(div * 100)}%`
            : 'Classical Planet',
      };
    });
  }, [classicalPlanets]);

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
      const isTerminal = Boolean(item.isTerminalSinkMember);
      const isCycle = Boolean(item.isInCycle);
      return {
        id: subject,
        label: subject,
        targetLabel: item.directDispositorSubject
          ? `→ ${String(item.directDispositorSubject)}`
          : undefined,
        tier: isTerminal ? 2 : isCycle ? 1 : 0,
        entityRef: String(item.entityRef || `planet:${subject}`),
        isTerminal,
        isCycleMember: isCycle,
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
        label: `${members.join(' → ')} closed dispositor loop`,
      })
    );

    return { nodes, edges, cycles };
  }, [dispositorsSlice]);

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
    const cells: HeatMatrixCell[] = [];
    for (const r of rows) {
      const pName = String(r.planet);
      const d1Dig = String(r.d1Dignity || '');
      const d9Dig = String(r.d9Dignity || '');
      const vimRatio = typeof r.vimshopakaRatio === 'number' ? r.vimshopakaRatio : 0.65;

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

      cells.push({
        rowKey: pName,
        colKey: 'd1',
        value: digScore(d1Dig),
        displayValue: `${String(r.d1Sign)}`,
        polarity: d1Dig === 'Enemy' ? 'constraint' : 'support',
        tooltip: `D1: ${String(r.d1Sign)} (${d1Dig})`,
      });
      cells.push({
        rowKey: pName,
        colKey: 'd9',
        value: digScore(d9Dig),
        displayValue: `${String(r.d9Sign)}`,
        polarity: d9Dig === 'Exalted' || d9Dig === 'Swakshetra' ? 'support' : 'structural',
        tooltip: `D9: ${String(r.d9Sign)} (${d9Dig})`,
      });
      cells.push({
        rowKey: pName,
        colKey: 'vimshopaka',
        value: vimRatio,
        displayValue: `${Math.round(vimRatio * 100)}%`,
        polarity: vimRatio >= 0.75 ? 'support' : 'neutral',
        tooltip: `Cross-varga Vimshopaka ratio: ${Math.round(vimRatio * 100)}%`,
      });
    }
    return { rowHeaders, colHeaders, cells };
  }, [vargasSlice]);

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
            ? 'Independent Divisional Compensation'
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

  const scrollToSection = (id: string) => {
    setMobileMenuOpen(false);
    document.getElementById(id)?.scrollIntoView({ behavior: 'smooth' });
  };

  return (
    <div className="cc-research-landing min-h-screen bg-[#FAF7F2] text-[#3D3830] font-research-body selection:bg-[#EAE3D7] flex flex-col overflow-x-clip">
      {/* STICKY FROSTED RESEARCH HEADER */}
      <header className="sticky top-0 z-40 w-full border-b border-[#3D3830]/10 bg-[#EAE3D7]/82 backdrop-blur-md">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-6">
          {/* Brand Wordmark */}
          <Link
            to="/"
            onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
            className="font-research-display text-lg sm:text-xl font-semibold tracking-tight text-[#3D3830] whitespace-nowrap shrink-0 hover:opacity-80 transition-opacity"
          >
            Cosmic Council
          </Link>

          {/* Desktop Navigation */}
          <nav className="hidden lg:flex items-center gap-5 text-[13px] font-medium">
            <Link
              to="/"
              onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
              className={`py-1 border-b transition-colors whitespace-nowrap shrink-0 ${
                !isHome23Route
                  ? 'text-[#3D3830] border-[#3D3830]/70'
                  : 'text-[#5C5449] hover:text-[#3D3830] border-transparent hover:border-[#3D3830]/40'
              }`}
            >
              Home
            </Link>
            <Link
              to="/home22"
              className="py-1 text-[#5C5449] hover:text-[#3D3830] border-b border-transparent hover:border-[#3D3830]/40 transition-colors whitespace-nowrap shrink-0"
            >
              Home22
            </Link>
            <Link
              to="/home23"
              onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
              className={`py-1 border-b transition-colors whitespace-nowrap shrink-0 ${
                isHome23Route
                  ? 'text-[#3D3830] border-[#3D3830]/70'
                  : 'text-[#5C5449] hover:text-[#3D3830] border-transparent hover:border-[#3D3830]/40'
              }`}
            >
              Home 23
            </Link>
            <button
              type="button"
              onClick={() => scrollToSection('chart-potential')}
              className="py-1 text-[#5C5449] hover:text-[#3D3830] border-b border-transparent hover:border-[#3D3830]/40 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              Chart Intelligence
            </button>
            <button
              type="button"
              onClick={() => scrollToSection('timing-intelligence')}
              className="py-1 text-[#5C5449] hover:text-[#3D3830] border-b border-transparent hover:border-[#3D3830]/40 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              Timing
            </button>
            <button
              type="button"
              onClick={() => scrollToSection('ai-astrologers')}
              className="py-1 text-[#5C5449] hover:text-[#3D3830] border-b border-transparent hover:border-[#3D3830]/40 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              AI Astrologers
            </button>
            <button
              type="button"
              onClick={() => scrollToSection('interactive-analytics')}
              className="py-1 text-[#5C5449] hover:text-[#3D3830] border-b border-transparent hover:border-[#3D3830]/40 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              Analytics
            </button>
            <button
              type="button"
              onClick={() => scrollToSection('pricing')}
              className="py-1 text-[#5C5449] hover:text-[#3D3830] border-b border-transparent hover:border-[#3D3830]/40 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              Pricing
            </button>
          </nav>

          {/* Primary Actions + Mobile Trigger */}
          <div className="flex items-center gap-2.5 shrink-0">
            <Link
              to="/app/login"
              className="hidden sm:inline-flex items-center justify-center rounded-lg border border-[#3D3830]/18 bg-[#FDFBF7] px-3.5 py-2 text-xs font-medium text-[#3D3830] hover:bg-[#F1ECE3] transition-colors whitespace-nowrap shrink-0"
            >
              Log in
            </Link>
            <button
              type="button"
              onClick={() => setIntakeModalOpen(true)}
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#4A453D] px-4 py-2 text-xs font-medium text-[#FAF7F2] hover:bg-[#38342E] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <span>Get Started Free</span>
              <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </button>

            <button
              type="button"
              aria-label={mobileMenuOpen ? 'Close navigation menu' : 'Open navigation menu'}
              onClick={() => setMobileMenuOpen((prev) => !prev)}
              className="lg:hidden inline-flex h-10 w-10 items-center justify-center rounded-lg border border-[#3D3830]/15 bg-[#FDFBF7] text-[#3D3830] hover:bg-[#F1ECE3] transition-colors cursor-pointer"
            >
              {mobileMenuOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
            </button>
          </div>
        </div>

        {/* Mobile Drawer */}
        {mobileMenuOpen && (
          <div className="lg:hidden border-t border-[#3D3830]/10 bg-[#FDFBF7] px-5 py-4 space-y-3">
            <div className="grid grid-cols-2 gap-2 text-sm font-medium">
              <Link
                to="/"
                onClick={() => setMobileMenuOpen(false)}
                className={`py-2 ${!isHome23Route ? 'text-[#3D3830] font-semibold' : 'text-[#5C5449] hover:text-[#3D3830]'}`}
              >
                Home
              </Link>
              <Link
                to="/home22"
                onClick={() => setMobileMenuOpen(false)}
                className="py-2 text-[#5C5449] hover:text-[#3D3830]"
              >
                Home22
              </Link>
              <Link
                to="/home23"
                onClick={() => setMobileMenuOpen(false)}
                className={`py-2 ${isHome23Route ? 'text-[#3D3830] font-semibold' : 'text-[#5C5449] hover:text-[#3D3830]'}`}
              >
                Home 23
              </Link>
              <button
                type="button"
                onClick={() => scrollToSection('chart-potential')}
                className="py-2 text-left text-[#5C5449] hover:text-[#3D3830]"
              >
                Chart Intelligence
              </button>
              <button
                type="button"
                onClick={() => scrollToSection('timing-intelligence')}
                className="py-2 text-left text-[#5C5449] hover:text-[#3D3830]"
              >
                Timing
              </button>
              <button
                type="button"
                onClick={() => scrollToSection('ai-astrologers')}
                className="py-2 text-left text-[#5C5449] hover:text-[#3D3830]"
              >
                AI Astrologers
              </button>
              <button
                type="button"
                onClick={() => scrollToSection('interactive-analytics')}
                className="py-2 text-left text-[#5C5449] hover:text-[#3D3830]"
              >
                Analytics
              </button>
              <button
                type="button"
                onClick={() => scrollToSection('pricing')}
                className="py-2 text-left text-[#5C5449] hover:text-[#3D3830]"
              >
                Pricing
              </button>
            </div>
            <div className="pt-3 border-t border-[#3D3830]/10 flex items-center gap-3">
              <Link
                to="/app/login"
                onClick={() => setMobileMenuOpen(false)}
                className="flex-1 text-center rounded-lg border border-[#3D3830]/18 bg-[#FAF7F2] px-4 py-2.5 text-xs font-medium text-[#3D3830]"
              >
                Log in
              </Link>
              <button
                type="button"
                onClick={() => {
                  setMobileMenuOpen(false);
                  setIntakeModalOpen(true);
                }}
                className="flex-1 text-center rounded-lg bg-[#4A453D] px-4 py-2.5 text-xs font-medium text-[#FAF7F2] cursor-pointer"
              >
                Get Started Free
              </button>
            </div>
          </div>
        )}
      </header>

      <main className="flex-1">
        {/* HERO SECTION */}
        <section className="pt-6 sm:pt-10 pb-12 lg:pb-16">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 space-y-8">
            <ObservatoryBannerShell className="p-6 sm:p-10 lg:p-12">
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-start">
                {/* Left Column: Scientific Proposition */}
                <div className="lg:col-span-5 space-y-6">
                  <p className="font-research-display text-[11px] sm:text-xs font-semibold uppercase tracking-[0.15em] text-[#8B7355]">
                    ADVANCED VEDIC ASTROLOGICAL INTELLIGENCE
                  </p>

                  <h1
                    className="font-research-display font-semibold tracking-[-0.03em] leading-[1.05] text-[#3D3830]"
                    style={{
                      fontSize: 'clamp(2.4rem, 4.4vw, 4rem)',
                      textWrap: 'balance',
                    }}
                  >
                    Decode Your Birth Chart
                  </h1>

                  <p className="font-research-body text-[15px] sm:text-base leading-relaxed text-[#5C5449] max-w-xl">
                    Analyse complex planetary dynamics, evaluate interconnected configurations and
                    investigate your chart through advanced chart intelligence, interactive
                    analytics and AI consultations.
                  </p>

                  <div className="flex flex-wrap items-center gap-3 pt-1">
                    <button
                      type="button"
                      onClick={() => {
                        setActiveHeroTab('intake');
                        document
                          .getElementById('hero-intake')
                          ?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
                      }}
                      className="inline-flex items-center gap-2 rounded-lg bg-[#4A453D] px-5 py-3 text-sm font-medium text-[#FAF7F2] hover:bg-[#38342E] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      <span>Get Started Free</span>
                      <ArrowRight className="h-4 w-4" aria-hidden="true" />
                    </button>

                    <button
                      type="button"
                      onClick={() => scrollToSection('interactive-analytics')}
                      className="inline-flex items-center gap-2 rounded-lg border border-[#3D3830]/18 bg-[#FDFBF7] px-5 py-3 text-sm font-medium text-[#3D3830] hover:bg-[#F1ECE3] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      <span>See It in Action</span>
                    </button>
                  </div>

                  {/* Supporting Attributes (unboxed typographic row) */}
                  <div className="pt-2 flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs font-medium text-[#5C5449]">
                    <span>Advanced Analysis</span>
                    <span aria-hidden="true" className="text-[#8B8275]">
                      ·
                    </span>
                    <span>Multidimensional Intelligence</span>
                    <span aria-hidden="true" className="text-[#8B8275]">
                      ·
                    </span>
                    <span>AI-Powered</span>
                  </div>

                  {/* Compact Sample Profile Telemetry Readout */}
                  <div className="rounded-2xl border border-[#3D3830]/10 bg-[#FDFBF7]/90 p-4 space-y-2.5">
                    <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                      <span className="font-research-display font-semibold text-[#3D3830]">
                        Sample Profile Telemetry
                      </span>
                      <span className="font-research-mono text-[11px] text-[#8B8275]">
                        {previewSummary.bridge.ayanamsa} ·{' '}
                        {previewSummary.profile.birth_city || 'Mumbai'}
                      </span>
                    </div>
                    <div className="grid grid-cols-3 gap-3 pt-1 border-t border-[#3D3830]/10 text-xs">
                      <div>
                        <p className="text-[11px] text-[#8B8275]">Ascendant</p>
                        <p className="font-research-mono font-medium text-[#3D3830]">
                          Virgo 14°19′
                        </p>
                      </div>
                      <div>
                        <p className="text-[11px] text-[#8B8275]">Nakshatra</p>
                        <p className="font-research-mono font-medium text-[#3D3830]">
                          Hasta · P2
                        </p>
                      </div>
                      <div>
                        <p className="text-[11px] text-[#8B8275]">Coverage</p>
                        <p className="font-research-mono font-medium text-[#2D6A4F]">
                          100% Ready
                        </p>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Right Column: Interactive Chart Intelligence Workspace Preview */}
                <div
                  id="hero-intake"
                  className="lg:col-span-7 rounded-2xl border border-[#3D3830]/14 bg-[#FDFBF7] overflow-hidden"
                >
                  {/* Workspace Window Top Bar */}
                  <div className="border-b border-[#3D3830]/10 bg-[#F1ECE3]/80 px-4 py-3 flex flex-wrap items-center justify-between gap-2">
                    <span className="font-research-display text-xs font-semibold text-[#3D3830]">
                      Sample Birth Chart Intelligence Workspace · Illustrative Profile
                    </span>
                    <span className="font-research-mono text-[11px] text-[#8B8275]">
                      D1 / D9 / D10 · Whole Sign
                    </span>
                  </div>

                  {/* Interactive Analytical Switcher Tabs */}
                  <div className="border-b border-[#3D3830]/10 bg-[#FAF7F2] px-3 py-2 flex flex-wrap items-center gap-1.5">
                    {HERO_TABS.map((tab) => {
                      const active = activeHeroTab === tab.id;
                      return (
                        <button
                          key={tab.id}
                          type="button"
                          onClick={() => setActiveHeroTab(tab.id)}
                          className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                            active
                              ? 'bg-[#4A453D] text-[#FAF7F2]'
                              : 'text-[#5C5449] hover:bg-[#F1ECE3] hover:text-[#3D3830]'
                          }`}
                        >
                          {tab.label}
                        </button>
                      );
                    })}
                  </div>

                  {/* Active Workspace Pane */}
                  <div className="p-4 sm:p-5 space-y-4">
                    {activeHeroTab === 'health' && (
                      <div className="space-y-4">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <span className="text-xs font-medium text-[#5C5449]">
                            Select planet vector:
                          </span>
                          <div className="flex flex-wrap items-center gap-1">
                            {classicalPlanets.slice(0, 6).map((p) => {
                              const pName = String(p.planet);
                              const isSel = pName === selectedPlanetName;
                              return (
                                <button
                                  key={pName}
                                  type="button"
                                  onClick={() => setSelectedPlanetName(pName)}
                                  className={`rounded-md px-2.5 py-1 text-xs font-medium transition-colors cursor-pointer ${
                                    isSel
                                      ? 'bg-[#EAE3D7] text-[#3D3830] border border-[#3D3830]/20'
                                      : 'text-[#5C5449] hover:bg-[#F1ECE3]'
                                  }`}
                                >
                                  {pName}
                                </button>
                              );
                            })}
                          </div>
                        </div>

                        <VectorAxisStrip
                          title={`${selectedPlanetName} — 5D Planetary Health Profile`}
                          subtitle="Independent analytical dimensions preserved without collapsing into a single score"
                          axes={activePhiAxes}
                          compact
                        />

                        <CapacityIntegrityScatterplot
                          title="Planetary Capacity vs. Dependency Integrity"
                          subtitle="Evaluates intrinsic strength separately from supporting dependencies"
                          points={scatterPoints}
                          onSelectEntity={(ref) => {
                            const name = ref.replace('planet:', '');
                            if (name) setSelectedPlanetName(name);
                          }}
                        />
                      </div>
                    )}

                    {activeHeroTab === 'dependencies' && (
                      <DependencyFlowView
                        title="Planetary Dispositor & Basin Dependency Network"
                        subtitle="Traces sign-lord chains, self-disposited sinks, and mutual dispositor cycles"
                        nodes={dependencyGraph.nodes}
                        edges={dependencyGraph.edges}
                        cycles={dependencyGraph.cycles}
                      />
                    )}

                    {activeHeroTab === 'vargas' && (
                      <div className="space-y-4">
                        <DiscreteHeatMatrix
                          title="Cross-Divisional Planetary Matrix (D1 / D9 / Vimshopaka)"
                          subtitle="Compares natal placement, Navamsa congruence, and cross-varga stability"
                          cornerLabel="Planet"
                          rowHeaders={vargasMatrix.rowHeaders}
                          colHeaders={vargasMatrix.colHeaders}
                          cells={vargasMatrix.cells}
                        />
                      </div>
                    )}

                    {activeHeroTab === 'modifications' && (
                      <ModificationLedgerView
                        entries={modificationEntries}
                        compact
                      />
                    )}

                    {activeHeroTab === 'intake' && (
                      <div className="py-1">
                        <LandingBirthChartCard variant="hero" />
                      </div>
                    )}

                    <EpistemicNote className="pt-2 border-t border-[#3D3830]/10">
                      Illustrative sample chart telemetry demonstrating interconnected planetary
                      mechanisms — not an automated prediction for your profile.
                    </EpistemicNote>
                  </div>
                </div>
              </div>
            </ObservatoryBannerShell>

            {/* SUPPORTING FEATURE STRIP BENEATH HERO */}
            <div className="rounded-2xl border border-[#3D3830]/12 bg-[#FDFBF7] grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 divide-y sm:divide-y-0 sm:divide-x divide-[#3D3830]/10">
              {FEATURE_STRIP_ITEMS.map((item) => (
                <div key={item.title} className="p-5 space-y-1.5">
                  <h3 className="font-research-display text-sm font-semibold text-[#3D3830] leading-snug">
                    {item.title}
                  </h3>
                  <p className="font-research-body text-xs leading-relaxed text-[#5C5449]">
                    {item.detail}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* SECTION: THE COSMICCOUNCIL ADVANTAGE (#advantage) */}
        <section
          id="advantage"
          className="scroll-mt-20 border-t border-[#3D3830]/10 bg-[#F1ECE3]/55 py-16 lg:py-24"
        >
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 space-y-10">
            <ResearchSectionHeader
              eyebrow="THE COSMICCOUNCIL ADVANTAGE"
              headline="A More Advanced Way to Analyse Your Chart"
              description="Go beyond conventional chart analysis with specialised intelligence, interactive analytics and AI-powered consultations, built for curious individuals, serious students and practitioners of Vedic astrology."
            />

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
              {/* Card 1: Multidimensional Planetary Health */}
              <AnalyticalCard
                title="Multidimensional Planetary Health"
                description="Evaluate planetary condition through multiple analytical dimensions beyond traditional strength calculations."
                icon={<Activity className="h-5 w-5" aria-hidden="true" />}
                meta="5D Vector"
                visual={
                  <div className="space-y-2">
                    {[
                      { label: 'Intrinsic Capacity', pct: 86, tone: 'bg-[#2D6A4F]' },
                      { label: 'Positional Integrity', pct: 74, tone: 'bg-[#4A453D]' },
                      { label: 'Operating Condition', pct: 62, tone: 'bg-[#B8965A]' },
                      { label: 'Dependency Health', pct: 81, tone: 'bg-[#2D6A4F]' },
                      { label: 'Divisional Support', pct: 68, tone: 'bg-[#4A453D]' },
                    ].map((axis) => (
                      <div key={axis.label} className="space-y-1">
                        <div className="flex items-center justify-between text-[11px] text-[#5C5449]">
                          <span>{axis.label}</span>
                          <span className="font-research-mono text-[#3D3830]">{axis.pct}%</span>
                        </div>
                        <div className="h-1.5 w-full rounded-full bg-[#EAE3D7] overflow-hidden">
                          <div
                            className={`h-full rounded-full ${axis.tone}`}
                            style={{ width: `${axis.pct}%` }}
                          />
                        </div>
                      </div>
                    ))}
                  </div>
                }
              />

              {/* Card 2: Planetary & House Dependency Analysis */}
              <AnalyticalCard
                title="Planetary & House Dependency Analysis"
                description="Investigate interconnected planetary relationships, dispositor chains and functional dependencies."
                icon={<GitBranch className="h-5 w-5" aria-hidden="true" />}
                meta="Directed Graph"
                visual={
                  <svg
                    viewBox="0 0 280 96"
                    className="w-full h-24"
                    aria-label="Directed planetary dispositor dependency diagram"
                  >
                    <defs>
                      <marker
                        id="adv-arrow"
                        markerWidth="6"
                        markerHeight="6"
                        refX="5"
                        refY="3"
                        orient="auto"
                      >
                        <path d="M0,0 L6,3 L0,6 Z" fill="#8B7355" />
                      </marker>
                    </defs>
                    <line
                      x1="64"
                      y1="28"
                      x2="122"
                      y2="28"
                      stroke="#8B7355"
                      strokeWidth="1.4"
                      markerEnd="url(#adv-arrow)"
                    />
                    <line
                      x1="168"
                      y1="28"
                      x2="218"
                      y2="52"
                      stroke="#8B7355"
                      strokeWidth="1.4"
                      markerEnd="url(#adv-arrow)"
                    />
                    <line
                      x1="64"
                      y1="72"
                      x2="216"
                      y2="58"
                      stroke="#3D3830"
                      strokeOpacity="0.35"
                      strokeWidth="1.2"
                      strokeDasharray="3 3"
                      markerEnd="url(#adv-arrow)"
                    />
                    <g>
                      <rect x="10" y="14" width="54" height="28" rx="7" fill="#F1ECE3" stroke="#3D3830" strokeOpacity="0.18" />
                      <text x="37" y="32" textAnchor="middle" fontSize="10" fontWeight="600" fill="#3D3830">Moon</text>
                    </g>
                    <g>
                      <rect x="124" y="14" width="56" height="28" rx="7" fill="#F1ECE3" stroke="#3D3830" strokeOpacity="0.18" />
                      <text x="152" y="32" textAnchor="middle" fontSize="10" fontWeight="600" fill="#3D3830">Mercury</text>
                    </g>
                    <g>
                      <rect x="10" y="58" width="54" height="28" rx="7" fill="#F1ECE3" stroke="#3D3830" strokeOpacity="0.18" />
                      <text x="37" y="76" textAnchor="middle" fontSize="10" fontWeight="600" fill="#3D3830">Jupiter</text>
                    </g>
                    <g>
                      <rect x="220" y="38" width="52" height="30" rx="7" fill="#1F2229" />
                      <text x="246" y="57" textAnchor="middle" fontSize="10" fontWeight="600" fill="#F4EFE6">H10 Hub</text>
                    </g>
                  </svg>
                }
              />

              {/* Card 3: Conflict, Reinforcement & Reconciliation */}
              <AnalyticalCard
                title="Conflict, Reinforcement & Reconciliation"
                description="Examine how astrological factors contradict, strengthen, compensate for or modify one another."
                icon={<Scale className="h-5 w-5" aria-hidden="true" />}
                meta="3-Stage Trace"
                visual={
                  <div className="space-y-2 text-xs">
                    <div className="flex items-center justify-between gap-2 rounded-lg border border-[#7A3E36]/20 bg-[#7A3E36]/6 px-3 py-2">
                      <span className="text-[#7A3E36] font-medium">Original Condition</span>
                      <span className="font-research-mono text-[11px] text-[#3D3830]">D1 Friction</span>
                    </div>
                    <div className="flex items-center justify-between gap-2 rounded-lg border border-[#B8965A]/30 bg-[#B8965A]/10 px-3 py-2">
                      <span className="text-[#7A5E21] font-medium">Modifying Factor</span>
                      <span className="font-research-mono text-[11px] text-[#3D3830]">D9 Exalted</span>
                    </div>
                    <div className="flex items-center justify-between gap-2 rounded-lg border border-[#2D6A4F]/25 bg-[#2D6A4F]/8 px-3 py-2">
                      <span className="text-[#2D6A4F] font-medium">Residual State</span>
                      <span className="font-research-mono text-[11px] text-[#3D3830]">Qualified Support</span>
                    </div>
                  </div>
                }
              />

              {/* Card 4: Interactive Chart Analytics */}
              <AnalyticalCard
                title="Interactive Chart Analytics"
                description="Analyse, compare and explore planets, houses and configurations through intuitive analytical dashboards."
                icon={<Layers className="h-5 w-5" aria-hidden="true" />}
                meta="D1 · D9 · D10"
                visual={
                  <div className="grid grid-cols-4 gap-1.5 text-[11px] font-research-mono">
                    <div className="text-[#8B8275] py-1">Frame</div>
                    <div className="text-center text-[#8B8275] py-1">D1</div>
                    <div className="text-center text-[#8B8275] py-1">D9</div>
                    <div className="text-center text-[#8B8275] py-1">D10</div>
                    {[
                      { p: 'Sat', d1: 'Own', d9: 'Fri', d10: 'Own' },
                      { p: 'Jup', d1: 'Enm', d9: 'Exl', d10: 'Fri' },
                      { p: 'Mer', d1: 'Fri', d9: 'Neu', d10: 'Exl' },
                    ].map((row) => (
                      <React.Fragment key={row.p}>
                        <div className="font-semibold text-[#3D3830] py-1">{row.p}</div>
                        <div className="rounded bg-[#F1ECE3] text-center py-1 text-[#3D3830]">
                          {row.d1}
                        </div>
                        <div className="rounded bg-[#2D6A4F]/15 text-center py-1 text-[#2D6A4F] font-medium">
                          {row.d9}
                        </div>
                        <div className="rounded bg-[#EAE3D7] text-center py-1 text-[#3D3830]">
                          {row.d10}
                        </div>
                      </React.Fragment>
                    ))}
                  </div>
                }
              />

              {/* Card 5: AI Astrological Analysis & Consultation */}
              <AnalyticalCard
                title="AI Astrological Analysis & Consultation"
                description="Investigate complex questions, receive detailed chart-specific analysis and consult specialist AI astrologers."
                icon={<MessageSquareText className="h-5 w-5" aria-hidden="true" />}
                meta="Grounded Trace"
                visual={
                  <div className="space-y-2 text-[11px]">
                    <div className="rounded-lg bg-[#F1ECE3] px-3 py-2 text-[#3D3830]">
                      <span className="font-semibold">Query:</span> Career pivot timing &amp; 10th house
                    </div>
                    <div className="flex items-center justify-between text-[#5C5449] px-1">
                      <span>Chart Evidence</span>
                      <span className="font-research-mono text-[#3D3830]">D10 + Sub-Lord + Dasha</span>
                    </div>
                    <div className="rounded-lg border border-[#3D3830]/12 bg-[#FAF7F2] px-3 py-2 text-[#5C5449]">
                      Synthesises structural authority alongside active Antardasha constraints.
                    </div>
                  </div>
                }
              />

              {/* Card 6: Timing Intelligence */}
              <AnalyticalCard
                title="Timing Intelligence"
                description="Analyse planetary periods, activation windows and timing convergence across multiple astrological methodologies."
                icon={<Clock className="h-5 w-5" aria-hidden="true" />}
                meta="Multi-Clock"
                visual={
                  <div className="space-y-2 text-[11px]">
                    {[
                      { label: 'Mahadasha', left: '4%', width: '88%', color: 'bg-[#4A453D]' },
                      { label: 'Antardasha', left: '22%', width: '48%', color: 'bg-[#2D6A4F]' },
                      { label: 'Transit Support', left: '34%', width: '38%', color: 'bg-[#B8965A]' },
                      { label: 'Convergence', left: '38%', width: '26%', color: 'bg-[#1F2229]' },
                    ].map((bar) => (
                      <div key={bar.label} className="grid grid-cols-12 items-center gap-2">
                        <span className="col-span-5 text-[#5C5449] truncate">{bar.label}</span>
                        <div className="col-span-7 relative h-2.5 rounded-full bg-[#EAE3D7]">
                          <div
                            className={`absolute top-0 h-full rounded-full ${bar.color}`}
                            style={{ left: bar.left, width: bar.width }}
                          />
                        </div>
                      </div>
                    ))}
                  </div>
                }
              />
            </div>
          </div>
        </section>

        {/* PHASE 2: INTELLIGENCE SUITE OVERVIEW, CHART POTENTIAL, PLANETARY INTERACTIONS & CHART ARCHITECTURE */}
        <IntelligenceSuiteSections />

        {/* PHASE 3: FUNCTIONAL DELIVERABILITY, TIMING INTELLIGENCE & STANDALONE LIFE DOMAINS */}
        <DeliverabilityTimingDomainsSections />

        {/* PHASE 4: ANALYTICAL CONVERGENCE, CHART DEPENDABILITY & CLASSICAL FOUNDATIONS */}
        <ConvergenceDependabilityFoundationsSections />

        {/* PHASE 5: INTERACTIVE CHART ANALYTICS, AI INVESTIGATION, AI ASTROLOGERS, REPORTS & WORKSPACES */}
        <ProductExperienceSections />

        {/* PHASE 6: PLATFORM COMPARISON, LIVE PRICING & MEMBERSHIP, FINAL CTA */}
        <ComparisonAndCtaSections onOpenIntakeModal={() => setIntakeModalOpen(true)} />
      </main>

      {/* QUIET FOOTER */}
      <footer className="border-t border-[#3D3830]/10 bg-[#F1ECE3] py-12">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 space-y-6 text-xs text-[#5C5449]">
          <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
            <div className="flex flex-wrap items-center gap-3">
              <span className="font-research-display text-base font-semibold text-[#3D3830]">
                Cosmic Council
              </span>
              <span aria-hidden="true">·</span>
              <span>Advanced Astrological Intelligence &amp; Analytical Workspace</span>
            </div>

            <nav aria-label="Footer navigation" className="flex flex-wrap items-center gap-5">
              <Link to="/" className="hover:text-[#3D3830] transition-colors">
                Home
              </Link>
              <Link to="/home22" className="hover:text-[#3D3830] transition-colors">
                Home22 Reference
              </Link>
              <Link to="/home23" className="hover:text-[#3D3830] transition-colors">
                Home 23
              </Link>
              <Link to="/blog" className="hover:text-[#3D3830] transition-colors">
                Journal
              </Link>
              <Link to="/app/home?preview=1" className="hover:text-[#3D3830] transition-colors">
                Live Preview
              </Link>
              <Link to="/privacy" className="hover:text-[#3D3830] transition-colors">
                Privacy
              </Link>
              <Link to="/terms" className="hover:text-[#3D3830] transition-colors">
                Terms
              </Link>
              <a
                href="mailto:support@cosmiccouncil.chat"
                className="hover:text-[#3D3830] transition-colors"
              >
                Support
              </a>
            </nav>
          </div>

          <div className="border-t border-[#3D3830]/10 pt-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-[11px] leading-relaxed text-[#5C5449]">
            <p>
              CosmicCouncil provides structured Vedic &amp; Western astrological telemetry, research models, and AI-guided reflection. It does not offer medical diagnoses, legal counsel, regulated financial advice, or scientifically proven predictive guarantees.
            </p>
            <span className="font-research-mono text-[#665E53] whitespace-nowrap shrink-0">
              Sidereal Lahiri · Tropical Placidus
            </span>
          </div>
        </div>
      </footer>

      {/* BIRTH CHART ONBOARDING MODAL */}
      {intakeModalOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Calculate your birth chart"
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#1F2229]/55 backdrop-blur-sm p-4"
        >
          <div className="relative w-full max-w-lg rounded-3xl border border-[#3D3830]/15 bg-[#FDFBF7] p-6 sm:p-8 shadow-2xl max-h-[92vh] overflow-y-auto">
            <div className="flex items-start justify-between gap-4 pb-4 mb-5 border-b border-[#3D3830]/10">
              <div className="space-y-1">
                <p className="font-research-display text-[11px] font-semibold uppercase tracking-[0.14em] text-[#8B7355]">
                  GET STARTED FREE
                </p>
                <h2 className="font-research-display text-xl font-semibold text-[#3D3830]">
                  Enter Birth Details
                </h2>
              </div>
              <button
                type="button"
                aria-label="Close modal"
                onClick={() => setIntakeModalOpen(false)}
                className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-[#3D3830]/12 bg-[#FAF7F2] text-[#3D3830] hover:bg-[#F1ECE3] cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <LandingBirthChartCard variant="modal" />
          </div>
        </div>
      )}

      <FloatingScrollControls />
    </div>
  );
};

export default ModernLandingPage;
