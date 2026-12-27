import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowUpRight,
  Compass,
  HeartPulse,
  Home,
  Layers,
  Plane,
  ShieldCheck,
  X,
} from 'lucide-react';
import AnalyticalKundliPanel from '../AnalyticalKundliPanel';
import AvailabilityStateBadge, { AvailabilityStateBanner } from '../AvailabilityStateBadge';
import DiscreteHeatMatrix, { type HeatMatrixCell } from '../DiscreteHeatMatrix';
import DualChannelComparator from '../DualChannelComparator';
import { useIntelligence } from '../IntelligenceContext';
import { LifeDomainMatrixArchetype } from '../PageArchetypeShells';
import { humanizeCopyText } from '../humanizeIntelligence';
import { CI_OBSIDIAN, CI_SEMANTIC_PILLS } from '../intelligenceDesignTokens';
import {
  normalizeDomainSlug,
  type ChartIntelligencePillarId,
  type ChartIntelligenceViewId,
  type IntelligenceViewDef,
  type PanelRenderContext,
} from '../intelligenceTypes';
import { BentoAccordion } from '../ui/BentoAccordion';
import { ModuleTabBar } from '../ui/ModuleTabBar';
import { useContainerBreakpoint } from '../ui/useContainerBreakpoint';
import {
  asArr,
  asNum,
  asRec,
  cleanRef,
  humanize,
  normalizeEntityRef,
  PanelContextBar,
  type AnyRec,
} from './sharedHelpers';

export interface LifeDomainsWorkspaceProps {
  destination?: IntelligenceViewDef;
  viewId?: string;
  data: AnyRec;
  panelContext?: PanelRenderContext;
  onInspectEntity: (entityRef: string) => void;
  onNavigateView: (pillar: ChartIntelligencePillarId, view: ChartIntelligenceViewId) => void;
}

const CANONICAL_DOMAIN_ORDER = [
  'wealth',
  'career',
  'relationships',
  'education',
  'family',
  'creativity',
  'residence',
  'social_influence',
  'spirituality',
] as const;

const DOMAIN_PRIMARY_HOUSES: Readonly<Record<string, number[]>> = {
  wealth: [2, 11, 5, 9],
  career: [10, 6, 1, 11],
  relationships: [7, 5, 11, 2],
  education: [4, 5, 9, 8],
  family: [2, 4, 5],
  creativity: [5, 3, 1],
  residence: [4, 12, 9],
  social_influence: [11, 10, 9, 1],
  spirituality: [9, 12, 5, 8],
};

const DOMAIN_LENS_SUBTITLES: Readonly<Record<string, string>> = {
  wealth: 'Income flow, savings & reserve compounding',
  career: 'Vocation, execution & advisory reach',
  relationships: 'Partnerships, reciprocity & commitment',
  education: 'Foundational study & intellectual mastery',
  family: 'Lineage, domestic harmony & dependents',
  creativity: 'Self-expression, authorship & innovation',
  residence: 'Home stability, fixed assets & travel/relocation',
  social_influence: 'Networks, institutional trust & public standing',
  spirituality: 'Dharma, contemplation & personal growth',
};

const LIFE_DOMAINS_TOP_TABS = [
  { id: 'all', label: 'All Life Domains' },
  { id: 'explorer', label: 'Domain Explorer' },
];

const LENS_TO_DOMAIN_ID: Readonly<Record<string, string>> = {
  wealth: 'wealth',
  career: 'career',
  relationship: 'relationships',
  relationships: 'relationships',
  family: 'family',
  education: 'education',
  property: 'residence',
  residence: 'residence',
  spirituality: 'spirituality',
  creativity: 'creativity',
  social_influence: 'social_influence',
};

function domainStatusPillTone(status: string): string {
  const s = status.toLowerCase();
  if (s.includes('support') || s.includes('strong') || s.includes('active') || s.includes('high')) {
    return CI_SEMANTIC_PILLS.supportive;
  }
  if (s.includes('blocked') || s.includes('strained') || s.includes('constrained')) {
    return CI_SEMANTIC_PILLS.constrained;
  }
  if (s.includes('mixed') || s.includes('effort') || s.includes('moderate') || s.includes('conditional')) {
    return CI_SEMANTIC_PILLS.mixed;
  }
  return CI_SEMANTIC_PILLS.neutral;
}

export const LifeDomainsWorkspace: React.FC<LifeDomainsWorkspaceProps> = ({
  destination,
  data,
  panelContext,
  onInspectEntity,
  onNavigateView,
}) => {
  const {
    activeProfileId,
    targetDate,
    houseFrame,
    getCachedSlice,
    loadSlice,
    isLabMode,
    focusedDomain: ctxFocusedDomain,
    setFocusedDomain,
  } = useIntelligence();
  const { ref: containerRef, isAtLeast } = useContainerBreakpoint<HTMLDivElement>();
  const isPanelScoped = Boolean(panelContext);
  const activeViewId = destination?.id || 'life-domain-overview';
  const presetLens = String(panelContext?.presetLens || destination?.presetLens || '').toLowerCase();

  const boundDomainId =
    normalizeDomainSlug(panelContext?.boundEntityRef) ||
    normalizeDomainSlug(String(panelContext?.panelFilters?.domain || ''));
  const targetDomainFromLens =
    boundDomainId ||
    (presetLens && presetLens !== 'health' ? LENS_TO_DOMAIN_ID[presetLens] || null : null);
  const isPinnedToDomain = Boolean(panelContext?.isEntityPinned && boundDomainId);

  const [filterCleared, setFilterCleared] = useState(false);

  // Order domains strictly according to canonical K08_DOMAIN_IDS so all 9 always stay in deterministic order
  const orderedDomains = useMemo(() => {
    const raw = asArr(data.domains);
    const byId = new Map<string, AnyRec>();
    raw.forEach((d) => {
      const id = String(d.domainId || '');
      if (id) byId.set(id, d);
    });
    const canonical = CANONICAL_DOMAIN_ORDER.map((id) => byId.get(id)).filter(
      (d): d is AnyRec => Boolean(d)
    );
    const extras = raw.filter(
      (d) =>
        !CANONICAL_DOMAIN_ORDER.includes(
          String(d.domainId || '') as (typeof CANONICAL_DOMAIN_ORDER)[number]
        )
    );
    return [...canonical, ...extras];
  }, [data.domains]);

  const domainPlanetMatrix = useMemo(
    () => asArr(data.domainPlanetMatrix),
    [data.domainPlanetMatrix]
  );

  // Sync selectedDomainId with explicit bound domain, presetLens, or shared IntelligenceContext focusedDomain
  const [selectedDomainId, setSelectedDomainId] = useState<string | null>(() => {
    if (targetDomainFromLens) return targetDomainFromLens;
    if (presetLens === 'health') return null;
    return !isPanelScoped ? ctxFocusedDomain || null : null;
  });
  const [explorerForced, setExplorerForced] = useState<boolean>(false);

  const bindingSyncKey = `${activeProfileId || ''}|${targetDate}|${houseFrame}|${activeViewId}|${
    panelContext?.boundEntityRef || ''
  }|${String(panelContext?.panelFilters?.domain || '')}|${presetLens}`;
  const prevSyncKeyRef = useRef<string>('');

  useEffect(() => {
    if (prevSyncKeyRef.current !== bindingSyncKey) {
      prevSyncKeyRef.current = bindingSyncKey;
      setFilterCleared(false);
      setExplorerForced(false);
      if (presetLens === 'health') {
        setSelectedDomainId(null);
        if (!isPanelScoped) setFocusedDomain(null);
      } else if (targetDomainFromLens) {
        setSelectedDomainId(targetDomainFromLens);
        if (!isPanelScoped) setFocusedDomain(targetDomainFromLens);
      } else if (!isPanelScoped && !presetLens) {
        setSelectedDomainId(ctxFocusedDomain);
      }
    }
  }, [bindingSyncKey, ctxFocusedDomain, isPanelScoped, presetLens, setFocusedDomain, targetDomainFromLens]);

  const handleSelectDomain = (nextId: string | null) => {
    if (isPinnedToDomain && nextId !== boundDomainId) return;
    setSelectedDomainId(nextId);
    if (!isPanelScoped) {
      setFocusedDomain(nextId);
    }
  };

  const isHealthSubView = presetLens === 'health' || activeViewId === 'health-vitality';
  const activeTopTab: 'all' | 'explorer' =
    explorerForced || Boolean(selectedDomainId) || isHealthSubView || activeViewId !== 'life-domain-overview'
      ? 'explorer'
      : 'all';

  const handleTopTabChange = (tabId: string) => {
    if (tabId === 'all') {
      if (isPinnedToDomain) return;
      setExplorerForced(false);
      handleSelectDomain(null);
      if (activeViewId !== 'life-domain-overview') {
        onNavigateView('domains', 'life-domain-overview');
      }
      return;
    }
    setExplorerForced(true);
    if (!selectedDomainId && !isHealthSubView && orderedDomains.length > 0) {
      handleSelectDomain(String(orderedDomains[0].domainId));
    }
  };

  // Load houses & planets silently so Health & Vitality cross-lens (H1/H6/H8 + Sun) and Property/Relocation H4 metrics are always fresh
  const housesSlice = getCachedSlice('houses');
  const planetsSlice = getCachedSlice('planets');
  useEffect(() => {
    if (!activeProfileId) return;
    if (!housesSlice) void loadSlice('houses');
    if (!planetsSlice) void loadSlice('planets');
  }, [activeProfileId, housesSlice, loadSlice, planetsSlice]);

  const focusedDomain = useMemo(() => {
    if (!selectedDomainId) return null;
    return orderedDomains.find((d) => String(d.domainId) === selectedDomainId) || null;
  }, [orderedDomains, selectedDomainId]);

  const residenceDomain = useMemo(
    () => orderedDomains.find((d) => String(d.domainId) === 'residence') || null,
    [orderedDomains]
  );

  const secondaryPropertyWealthDomain = useMemo(() => {
    if (presetLens !== 'property') return null;
    return orderedDomains.find((d) => String(d.domainId) === 'wealth') || null;
  }, [orderedDomains, presetLens]);

  const housesByNum = useMemo(() => {
    const map = new Map<number, AnyRec>();
    for (const h of asArr(housesSlice?.data?.houses)) {
      const n = asNum(h.houseNumber);
      if (n !== null) map.set(n, h);
    }
    return map;
  }, [housesSlice]);

  const sunRecord = useMemo(() => {
    return asArr(planetsSlice?.data?.classicalPlanets).find(
      (p) => String(p.planet) === 'Sun'
    );
  }, [planetsSlice]);

  // Build Planet × 9 Domains DiscreteHeatMatrix
  const planetHeatMatrix = useMemo(() => {
    const domainsOrder = orderedDomains.map((d) => ({
      key: String(d.domainId),
      label: String(d.title || humanize(d.domainId)).split('&')[0].trim(),
    }));
    const planetsOrder = [
      'Sun',
      'Moon',
      'Mars',
      'Mercury',
      'Jupiter',
      'Venus',
      'Saturn',
      'Rahu',
      'Ketu',
    ];
    const rows = planetsOrder.map((p) => ({ key: p, label: p }));
    const cells: HeatMatrixCell[] = [];

    for (const p of planetsOrder) {
      for (const dom of domainsOrder) {
        const match = domainPlanetMatrix.find(
          (m) => String(m.planet) === p && String(m.domain) === dom.key
        );
        if (!match) {
          cells.push({
            rowKey: p,
            colKey: dom.key,
            value: 0,
            displayValue: '—',
            polarity: 'neutral',
            entityRef: `planet:${p}`,
            tooltip: `${p} has no primary lordship or bottleneck role in ${dom.label}`,
          });
          continue;
        }
        const tag = String(match.orientationTag || 'NA');
        const polarity: HeatMatrixCell['polarity'] =
          tag === 'S'
            ? 'support'
            : tag === 'C'
            ? 'constraint'
            : tag === 'M'
            ? 'neutral'
            : 'structural';
        const val = tag === 'S' ? 0.9 : tag === 'M' ? 0.55 : tag === 'C' ? 0.85 : 0;
        cells.push({
          rowKey: p,
          colKey: dom.key,
          value: val,
          displayValue: tag,
          polarity,
          entityRef: `planet:${p}`,
          tooltip: `${p} in ${dom.label}: ${tag} (${humanize(match.deliverabilityStatus)})`,
        });
      }
    }
    return { rows, cols: domainsOrder, cells };
  }, [domainPlanetMatrix, orderedDomains]);

  // 9 Life Domains × Dual Channel Signal Density (+D_S vs −D_C)
  const domainChannelMatrix = useMemo(() => {
    const rows = orderedDomains.map((d) => ({
      key: String(d.domainId),
      label: String(d.title),
    }));
    const cols = [
      { key: 'sup', label: isLabMode ? '+D_S Support' : '+ Supporting' },
      { key: 'con', label: isLabMode ? '−D_C Constraint' : '− Constraining' },
    ];
    const cells: HeatMatrixCell[] = orderedDomains.flatMap((d) => {
      const sup = asArr<string>(d.supportingArchitectureRefs);
      const con = asArr<string>(d.constrainingArchitectureRefs);
      return [
        {
          rowKey: String(d.domainId),
          colKey: 'sup',
          value: sup.length,
          displayValue: String(sup.length),
          polarity: 'support' as const,
          entityRef: String(d.entityRef),
          tooltip: `${String(d.title)}: ${sup.length} supporting pathway refs`,
        },
        {
          rowKey: String(d.domainId),
          colKey: 'con',
          value: con.length,
          displayValue: String(con.length),
          polarity: 'constraint' as const,
          entityRef: String(d.entityRef),
          tooltip: `${String(d.title)}: ${con.length} constraining pressure refs`,
        },
      ];
    });
    return { rows, cols, cells };
  }, [isLabMode, orderedDomains]);

  const domainSegmentItems = useMemo(
    () => [
      { id: 'all', label: 'All Domains', badge: orderedDomains.length },
      ...orderedDomains.map((d) => ({
        id: String(d.domainId),
        label: String(d.title || humanize(d.domainId)),
      })),
      { id: 'health-vitality', label: 'Constitutional Vitality' },
    ],
    [orderedDomains]
  );

  const renderFocusedDomainTearsheet = (dom: AnyRec) => {
    const id = String(dom.domainId || '');
    const sup = asArr<string>(dom.supportingArchitectureRefs);
    const con = asArr<string>(dom.constrainingArchitectureRefs);
    const supItems = asArr<{ ref?: string; label?: string; detail?: string }>(
      dom.supportingArchitectureItems
    );
    const conItems = asArr<{ ref?: string; label?: string; detail?: string }>(
      dom.constrainingArchitectureItems
    );
    const crit = asArr<string>(dom.criticalDependencyRefs);
    const subfns = asArr(dom.subfunctions);
    const temp = asRec(dom.temporalOverlay);
    const activeSup = asArr<string>(temp.activeSupportSignals);
    const activeCon = asArr<string>(temp.activeConstraintSignals);
    const activeTransits = asArr<string>(temp.activeTransitInteractions);
    const primaryHouses = DOMAIN_PRIMARY_HOUSES[id] || [];

    return (
      <section className="min-w-0 rounded-3xl border border-[#DED6C8] bg-[#FDFBF7] ci-cq-card-pad space-y-5">
        {/* Wealth-Matrix Inspired Modular Bento Header: Left Warm Obsidian Hero + Right Authorized KPI Grid */}
        <div className="ci-cq-grid-2-asym gap-3.5 items-start">
          {/* Left Warm Obsidian Domain Hero */}
          <div
            className={`min-w-0 rounded-2xl ${CI_OBSIDIAN.gradientCls} border border-[#3D3830]/20 border-t-[#C5A357]/70 ci-cq-card-pad text-[#F4EFE6] flex flex-col gap-3.5`}
          >
            <div className="space-y-2.5 min-w-0">
              <div className="ci-cq-split-header" data-align="start">
                <div className="ci-cq-split-header-main space-y-1 min-w-0">
                  <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1">
                    <span className="ci-num tabular-nums text-[10.5px] font-semibold uppercase tracking-[0.09em] text-[#B8965A]">
                      {isLabMode ? 'K08 Domain Tearsheet' : 'Life Domain Tearsheet'} · {humanize(id)}
                    </span>
                    <span className="text-[11px] font-medium text-[#82A58A]">
                      ✓ Natal Non-Creation Guard
                    </span>
                  </div>
                  <h2 className="ci-serif-display ci-cq-title-xl font-semibold tracking-tight text-[#F4EFE6]">
                    {String(dom.title)}
                  </h2>
                  <p className="text-xs text-[#F4EFE6]/[0.78] leading-relaxed">
                    {humanizeCopyText(
                      String(dom.subtitle || DOMAIN_LENS_SUBTITLES[id] || ''),
                      isLabMode
                    )}
                  </p>
                </div>

                <div className="ci-cq-split-header-actions flex flex-wrap items-center gap-1.5 shrink-0">
                  <button
                    type="button"
                    onClick={() => onInspectEntity(String(dom.entityRef))}
                    className="inline-flex min-h-[36px] items-center gap-1 rounded-xl border border-[#B8965A]/55 bg-[#332E28] px-3 py-1.5 text-xs font-bold text-[#F4EFE6] hover:border-[#B8965A] cursor-pointer whitespace-nowrap"
                  >
                    <span>Inspect Lineage</span>
                    <ArrowUpRight className="h-3.5 w-3.5 text-[#B8965A]" />
                  </button>
                  <button
                    type="button"
                    onClick={() => handleTopTabChange('all')}
                    className="inline-flex min-h-[36px] items-center gap-1 rounded-xl border border-[#F4EFE6]/20 bg-[#FAF7F2]/[0.06] px-2.5 py-1.5 text-xs font-semibold text-[#F4EFE6]/85 hover:text-[#F4EFE6] cursor-pointer"
                    aria-label="Close domain tearsheet"
                  >
                    <X className="h-3.5 w-3.5" />
                    <span>All 9</span>
                  </button>
                </div>
              </div>
            </div>

            {primaryHouses.length > 0 && (
              <div className="flex flex-wrap items-center gap-1.5 pt-3 border-t border-[#F4EFE6]/[0.07] text-[11px]">
                <span className="text-[#F4EFE6]/65 mr-1">Primary Houses:</span>
                {primaryHouses.map((h) => (
                  <button
                    key={h}
                    type="button"
                    onClick={() => onInspectEntity(`house:${h}`)}
                    className="min-h-[30px] rounded-lg bg-[#332E28]/80 px-2.5 py-0.5 ci-num tabular-nums text-[11px] font-bold text-[#F4EFE6] ring-1 ring-inset ring-transparent hover:ring-[#B8965A]/60 hover:bg-[#3B352E] transition-colors cursor-pointer"
                  >
                    H{h}
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Right 6-Tile Authorized Summary Grid (Zero Synthetic Scores) */}
          <div className="min-w-0 rounded-2xl border border-[#DED6C8] bg-[#FAF7F2] p-4 flex flex-col justify-between gap-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-[10.5px] font-semibold uppercase tracking-[0.09em] text-[#8B8275]">
                Domain Summary · Uncollapsed Channels
              </span>
              <span className="ci-num tabular-nums text-[11px] text-[#8B8275]">
                {String(data.referenceDateIso || 'Natal Baseline')}
              </span>
            </div>

            <div className="ci-cq-grid-kpi gap-2.5">
              <div className="rounded-xl border border-[#DED6C8] bg-[#FDFBF7] px-3 py-2.5 space-y-1">
                <p className="text-[10px] font-semibold uppercase tracking-wider text-[#8B8275]">
                  Natal Delivery
                </p>
                <p className="text-xs font-semibold text-[#3D3830] capitalize leading-snug">
                  {humanize(dom.natalDeliverabilityStatus)}
                </p>
              </div>

              <div className="rounded-xl border border-[#DED6C8] bg-[#FDFBF7] px-3 py-2.5 space-y-1">
                <p className="text-[10px] font-semibold uppercase tracking-wider text-[#8B8275]">
                  Timing Pulse
                </p>
                <p className="text-xs font-semibold text-[#8B6D34] capitalize leading-snug">
                  {humanize(temp.dynamicTemporalQualification)}
                </p>
              </div>

              <div className="rounded-xl border border-[#DED6C8] bg-[#FDFBF7] px-3 py-2.5 space-y-1">
                <p className="text-[10px] font-semibold uppercase tracking-wider text-[#8B8275]">
                  + Supporting
                </p>
                <p className="ci-num tabular-nums text-base font-semibold text-[#2D6A4F]">
                  {sup.length} <span className="text-[11px] font-normal text-[#5C5449]">paths</span>
                </p>
              </div>

              <div className="rounded-xl border border-[#DED6C8] bg-[#FDFBF7] px-3 py-2.5 space-y-1">
                <p className="text-[10px] font-semibold uppercase tracking-wider text-[#8B8275]">
                  − Constraining
                </p>
                <p className="ci-num tabular-nums text-base font-semibold text-[#9E4438]">
                  {con.length} <span className="text-[11px] font-normal text-[#5C5449]">pressures</span>
                </p>
              </div>

              <div className="rounded-xl border border-[#DED6C8] bg-[#FDFBF7] px-3 py-2.5 space-y-1">
                <p className="text-[10px] font-semibold uppercase tracking-wider text-[#8B8275]">
                  Subfunctions
                </p>
                <p className="ci-num tabular-nums text-base font-semibold text-[#3D3830]">
                  {subfns.length} <span className="text-[11px] font-normal text-[#5C5449]">tracks</span>
                </p>
              </div>

              <div className="rounded-xl border border-[#DED6C8] bg-[#FDFBF7] px-3 py-2.5 space-y-1">
                <p className="text-[10px] font-semibold uppercase tracking-wider text-[#8B8275]">
                  Key Houses
                </p>
                <p className="ci-num tabular-nums text-xs font-semibold text-[#3D3830] leading-snug">
                  {primaryHouses.length > 0 ? primaryHouses.map((h) => `H${h}`).join(' · ') : '—'}
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* Middle Bento Row: Analytical Kundli Key House Lens + Uncollapsed Dual Channel Comparator & Architecture */}
        <div className="ci-cq-grid-2-asym gap-4 items-start">
          <AnalyticalKundliPanel
            initialLens="house-strength"
            allowedLenses={['house-strength', 'lordship-kendra', 'standard']}
            defaultSelectedHouse={primaryHouses[0] ?? 1}
            compact
            title={`${String(dom.title)} — Key House Lens`}
            onInspectEntity={onInspectEntity}
          />

          <div className="space-y-4 min-w-0">
            <DualChannelComparator
              mode="support_constraint"
              isLabMode={isLabMode}
              title={
                isLabMode
                  ? 'Natal Supporting (D_S) vs. Constraining (D_C) Architecture'
                  : 'Supporting Pathways vs. Constraining Pressures (Uncollapsed)'
              }
              supportLabel={isLabMode ? 'Supporting Pathways (D_S)' : 'Supporting Pathways'}
              supportValue={sup.length}
              supportSummary={humanizeCopyText(
                supItems.slice(0, 2).map((item) => item.label).join(' · ') ||
                  (sup.some((r) => /^(fep|cdr)_/i.test(r))
                    ? `${sup.length} resolved pathway${sup.length === 1 ? '' : 's'} (inspect tearsheet)`
                    : sup.join(' · ')) ||
                  'Baseline neutral',
                isLabMode
              )}
              constraintLabel={isLabMode ? 'Constraining Pressures (D_C)' : 'Constraining Pressures'}
              constraintValue={con.length}
              constraintSummary={humanizeCopyText(
                conItems.slice(0, 2).map((item) => item.label).join(' · ') ||
                  (con.some((r) => /^(fep|cdr)_/i.test(r))
                    ? `${con.length} resolved pathway${con.length === 1 ? '' : 's'} (inspect tearsheet)`
                    : con.join(' · ')) ||
                  'No primary structural blockers',
                isLabMode
              )}
              maxValue={Math.max(3, sup.length, con.length)}
              prerequisites={crit.map(cleanRef)}
            />

            <div className="ci-cq-grid-2 gap-3.5 text-xs">
              <div className="rounded-2xl border border-[#DED6C8] bg-[#FAF7F2] p-4 space-y-2">
                <p className="ci-num tabular-nums text-[10.5px] font-semibold uppercase tracking-wider text-[#2D6A4F]">
                  Supporting Architecture ({sup.length})
                </p>
                <ul className="space-y-1.5 text-[#3D3830]">
                  {supItems.length > 0 ? (
                    supItems.map((item, i) => (
                      <li key={item.ref || i} className="flex items-start gap-1.5">
                        <span className="text-[#2D6A4F] font-semibold">+</span>
                        <span className="min-w-0 break-words">
                          <span className="font-medium">{humanizeCopyText(item.label, isLabMode)}</span>
                          {item.detail && (
                            <span className="block text-[10.5px] text-[#8B8275]">
                              {humanizeCopyText(item.detail, isLabMode)}
                            </span>
                          )}
                        </span>
                      </li>
                    ))
                  ) : sup.length > 0 ? (
                    sup.map((s, i) => (
                      <li key={i} className="flex items-start gap-1.5">
                        <span className="text-[#2D6A4F] font-semibold">+</span>
                        <span className="min-w-0 break-words">
                          {/^(fep|cdr)_/i.test(s)
                            ? 'Supporting expression pathway (summary unavailable in cached slice)'
                            : humanizeCopyText(s, isLabMode)}
                        </span>
                      </li>
                    ))
                  ) : (
                    <li className="text-[#8B8275]">Baseline neutral architectural backing.</li>
                  )}
                </ul>
              </div>

              <div className="rounded-2xl border border-[#DED6C8] bg-[#FAF7F2] p-4 space-y-2">
                <p className="ci-num tabular-nums text-[10.5px] font-semibold uppercase tracking-wider text-[#9E4438]">
                  Constraining Pressures ({con.length})
                </p>
                <ul className="space-y-1.5 text-[#3D3830]">
                  {conItems.length > 0 ? (
                    conItems.map((item, i) => (
                      <li key={item.ref || i} className="flex items-start gap-1.5">
                        <span className="text-[#9E4438] font-semibold">−</span>
                        <span className="min-w-0 break-words">
                          <span className="font-medium">{humanizeCopyText(item.label, isLabMode)}</span>
                          {item.detail && (
                            <span className="block text-[10.5px] text-[#8B8275]">
                              {humanizeCopyText(item.detail, isLabMode)}
                            </span>
                          )}
                        </span>
                      </li>
                    ))
                  ) : con.length > 0 ? (
                    con.map((c, i) => (
                      <li key={i} className="flex items-start gap-1.5">
                        <span className="text-[#9E4438] font-semibold">−</span>
                        <span className="min-w-0 break-words">
                          {/^(fep|cdr)_/i.test(c)
                            ? 'Constraining expression pathway (summary unavailable in cached slice)'
                            : humanizeCopyText(c, isLabMode)}
                        </span>
                      </li>
                    ))
                  ) : (
                    <li className="text-[#8B8275]">No primary constraining blockers flagged.</li>
                  )}
                </ul>
              </div>
            </div>
          </div>
        </div>

        {/* Subfunctions Breakdown */}
        <div className="min-w-0 rounded-2xl border border-[#DED6C8] bg-[#FAF7F2] ci-cq-card-pad space-y-2.5">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#DED6C8] pb-2">
            <h3 className="ci-display text-[17px] font-semibold text-[#3D3830]">
              Domain Subfunction Breakdown
            </h3>
            <span className="ci-num tabular-nums text-[11px] font-medium text-[#8B8275]">
              {subfns.length} {subfns.length === 1 ? 'Subfunction' : 'Subfunctions'}
            </span>
          </div>
          {subfns.length === 0 ? (
            <p className="text-xs text-[#8B8275]">
              Subfunction granularity summarized under primary domain pathways above.
            </p>
          ) : (
            <div className="divide-y divide-[#DED6C8]">
              {subfns.map((sf, idx) => {
                const houses = asArr<number>(sf.primaryHouses);
                return (
                  <div
                    key={String(sf.subfunctionId || idx)}
                    className="py-3.5 first:pt-1.5 last:pb-1 ci-cq-grid-2-wide gap-3 text-xs"
                  >
                    <div className="min-w-0 space-y-1.5">
                      <p className="font-semibold text-[#3D3830] text-sm leading-snug">
                        {String(sf.label)}
                      </p>
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span
                          className={`inline-flex items-center rounded-md px-2 py-0.5 text-[10px] font-medium capitalize ${domainStatusPillTone(
                            String(sf.deliverabilityStatus || '')
                          )}`}
                        >
                          {humanize(sf.deliverabilityStatus)}
                        </span>
                        <span className="text-[11px] text-[#8B8275] capitalize">
                          Possibility: {humanize(sf.possibilitySupport)}
                        </span>
                      </div>
                      {houses.length > 0 && (
                        <div className="flex flex-wrap gap-1 pt-0.5">
                          {houses.map((h) => (
                            <button
                              key={h}
                              type="button"
                              onClick={() => onInspectEntity(`house:${h}`)}
                              className="min-h-[28px] rounded-md border border-[#DED6C8] bg-[#FDFBF7] px-2 py-0.5 ci-num tabular-nums text-[10px] font-bold text-[#3D3830] hover:border-[#B8965A] cursor-pointer"
                            >
                              H{h}
                            </button>
                          ))}
                        </div>
                      )}
                    </div>
                    <div className="min-w-0 space-y-1.5 text-[11.5px]">
                      <p className="text-[#2D6A4F]">
                        <span className="font-semibold">+ Support:</span>{' '}
                        {humanizeCopyText(
                          String(sf.supportChannelSummary || 'Structural support baseline'),
                          isLabMode
                        )}
                      </p>
                      <p className="text-[#9E4438]">
                        <span className="font-semibold">− Constraint:</span>{' '}
                        {humanizeCopyText(
                          String(sf.constraintChannelSummary || 'No acute friction noted'),
                          isLabMode
                        )}
                      </p>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Bottom Bento Row: Warm Obsidian Temporal Activation Pulse + Collapsible Step-by-Step Analytical Trace */}
        <div className="ci-cq-chart-pair gap-4 items-start text-xs">
          <div
            className={`min-w-0 rounded-2xl ${CI_OBSIDIAN.gradientCls} border border-[#3D3830]/20 ci-cq-card-pad text-[#F4EFE6] space-y-2.5`}
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="ci-num tabular-nums text-[10.5px] font-semibold uppercase tracking-wider text-[#B8965A] min-w-0 flex-1">
                Temporal Activation Pulse · {String(data.referenceDateIso || 'Natal Baseline')}
              </span>
              <span className="text-[11px] capitalize text-[#F4EFE6]/80 whitespace-nowrap shrink-0">
                {humanize(temp.dynamicTemporalQualification)}
              </span>
            </div>
            <div className="space-y-1.5 text-[11.5px]">
              <p className="text-[#82A58A]">
                ✓ Support Signals: {activeSup.join(' · ') || 'Baseline dormant'}
              </p>
              <p className="text-[#E5988B]">
                − Constraint Signals: {activeCon.join(' · ') || 'No acute temporal strain'}
              </p>
              {activeTransits.length > 0 && (
                <p className="text-[#F4EFE6]/[0.78]">Transits: {activeTransits.join(' · ')}</p>
              )}
            </div>
          </div>

          <BentoAccordion
            title="Step-by-Step Analytical Trace"
            subtitle="Natal resilience, critical carriers & constitutional cross-link"
            icon={Compass}
            defaultOpen
            badge={
              crit.length > 0 ? (
                <span className="ci-num tabular-nums rounded-md bg-[#F1ECE3] px-2 py-0.5 text-[10px] font-semibold text-[#5C5449]">
                  {crit.length} carriers
                </span>
              ) : undefined
            }
          >
            <ol className="space-y-2 text-[11.5px] text-[#5C5449]">
              <li>
                <strong className="text-[#3D3830]">1. Natal Resilience:</strong>{' '}
                {humanizeCopyText(
                  String(
                    dom.structuralResilienceNote ||
                      'Evaluated independently of active timing.'
                  ),
                  isLabMode
                )}
              </li>
              <li>
                <strong className="text-[#3D3830]">2. Critical Carriers:</strong>{' '}
                {crit.length > 0 ? (
                  <span className="inline-flex flex-wrap gap-1.5">
                    {crit.map((c) => (
                      <button
                        key={c}
                        type="button"
                        onClick={() => onInspectEntity(normalizeEntityRef(c))}
                        className="font-bold underline decoration-[#B8965A]/70 hover:text-[#3D3830] cursor-pointer"
                      >
                        {cleanRef(c)}
                      </button>
                    ))}
                  </span>
                ) : (
                  'Distributed across primary house lords'
                )}
              </li>
              <li>
                <strong className="text-[#3D3830]">3. Constitutional Health Lens:</strong>{' '}
                <button
                  type="button"
                  onClick={() => onNavigateView('foundations', 'ascendant-health')}
                  className="font-bold underline decoration-[#B8965A]/70 text-[#8B6D34] hover:text-[#3D3830] cursor-pointer"
                >
                  Open Ascendant &amp; Vitality Cross-Link (H1 / H6 / H8 / Surya) →
                </button>
              </li>
            </ol>
          </BentoAccordion>
        </div>
      </section>
    );
  };

  return (
    <div ref={containerRef} className="ci-cq min-w-0 space-y-5">
      <ModuleTabBar
        items={LIFE_DOMAINS_TOP_TABS}
        activeId={activeTopTab}
        onChange={handleTopTabChange}
        ariaLabel="Life Domains module sections"
      />

      {panelContext && (
        <PanelContextBar
          panelContext={panelContext}
          currentEntityRef={selectedDomainId ? `domain:${selectedDomainId}` : undefined}
          currentEntityLabel={selectedDomainId ? humanize(selectedDomainId) : 'All 9 Domains'}
          isExploredAway={Boolean(
            boundDomainId && selectedDomainId && selectedDomainId !== boundDomainId
          )}
          onResetToBound={
            boundDomainId
              ? () => {
                  setSelectedDomainId(boundDomainId);
                  setFilterCleared(false);
                }
              : undefined
          }
          filterSummary={
            panelContext.panelFilters?.domain
              ? `Focus: ${humanize(normalizeDomainSlug(String(panelContext.panelFilters.domain)) || String(panelContext.panelFilters.domain))}`
              : undefined
          }
          filterCleared={filterCleared}
          onShowAll={
            panelContext.panelFilters?.domain && !filterCleared && !isPinnedToDomain
              ? () => {
                  setFilterCleared(true);
                  setSelectedDomainId(null);
                }
              : undefined
          }
          onReapplyFilter={
            filterCleared && targetDomainFromLens
              ? () => {
                  setFilterCleared(false);
                  setSelectedDomainId(targetDomainFromLens);
                }
              : undefined
          }
        />
      )}

      {/* Warm Obsidian Anchor Header — stacks cleanly below wide (<768px) container width so title never squeezes word-by-word */}
      <section
        className={`min-w-0 rounded-3xl border border-[#3D3830]/20 ${CI_OBSIDIAN.gradientCls} ci-cq-card-pad text-[#F4EFE6] space-y-3`}
      >
        <div
          className={`flex gap-3 ${
            isAtLeast('wide')
              ? 'flex-row items-start justify-between'
              : 'flex-col items-stretch'
          }`}
        >
          <div className="space-y-1 min-w-0 flex-1">
            <p className="ci-num tabular-nums text-[10.5px] font-semibold uppercase tracking-[0.09em] text-[#B8965A]">
              {isLabMode
                ? 'K08 Canonical Life Domains Matrix'
                : 'Life Domains · Supporting vs. Constraining'}
            </p>
            <h2 className="ci-serif-display ci-cq-title-xl font-semibold tracking-tight text-[#F4EFE6] leading-tight">
              All Nine Life Domains — Uncollapsed Dual Channels
            </h2>
            <p className="text-xs text-[#F4EFE6]/[0.78] leading-relaxed max-w-3xl">
              Supporting pathways (D_S) and constraining pressures (D_C) are preserved side by side across all 9 domains — never collapsed into one net score or medical/financial guarantee. Select any domain to open its detailed tearsheet.
            </p>
          </div>

          <div
            className={`flex flex-wrap items-center gap-2 ${
              isAtLeast('wide') ? 'shrink-0 justify-end' : ''
            }`}
          >
            <span className="ci-num tabular-nums rounded-full border border-[#F4EFE6]/15 bg-[#332E28] px-3 py-1.5 text-xs text-[#F4EFE6] whitespace-nowrap">
              {isLabMode
                ? `${orderedDomains.length} / 9 K08 Domains`
                : `${orderedDomains.length} / 9 Life Domains`}
            </span>
            <button
              type="button"
              onClick={() => onNavigateView('foundations', 'ascendant-health')}
              className="inline-flex min-h-[36px] items-center gap-1.5 rounded-full border border-[#B8965A]/55 bg-[#332E28] px-3.5 py-1.5 text-xs font-bold text-[#F4EFE6] hover:border-[#B8965A] cursor-pointer whitespace-nowrap"
            >
              <HeartPulse className="h-3.5 w-3.5 text-[#B8965A] shrink-0" />
              <span>Health &amp; Vitality Cross-Lens</span>
            </button>
          </div>
        </div>
      </section>

      {/* Domain & Constitutional Vitality Switcher Ribbon (Domain Explorer Tab) */}
      {activeTopTab === 'explorer' && orderedDomains.length > 0 && (
        <div className="min-w-0 rounded-2xl border border-[#DED6C8] bg-[#FDFBF7] p-3.5 space-y-2.5">
          <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-[#8B8275]">
            <span className="font-semibold text-[#3D3830]">
              {isLabMode
                ? `Open K08 Tearsheet (${orderedDomains.length} Canonical Domains):`
                : `Select Life Area (${orderedDomains.length} Core Domains + Vitality):`}
            </span>
            {(selectedDomainId || isHealthSubView) && (
              <button
                type="button"
                onClick={() => handleTopTabChange('all')}
                className="min-h-[30px] text-[#8B6D34] hover:text-[#3D3830] font-semibold cursor-pointer"
              >
                Show Comparative 9-Domain Overview
              </button>
            )}
          </div>
          <ModuleTabBar
            items={domainSegmentItems}
            activeId={isHealthSubView ? 'health-vitality' : selectedDomainId || 'all'}
            onChange={(id) => {
              if (id === 'all') {
                handleTopTabChange('all');
              } else if (id === 'health-vitality') {
                setExplorerForced(true);
                handleSelectDomain(null);
                onNavigateView('domains', 'health-vitality');
              } else {
                setExplorerForced(true);
                handleSelectDomain(id);
              }
            }}
            size="sm"
            variant="oat-bar"
            shape="pill"
            ariaLabel="Life domain tearsheet selector"
          />
        </div>
      )}

      {/* Special Sub-Lens Disclosure: Health & Vitality (Non-Medical Constitutional Cross-Link) */}
      {presetLens === 'health' && (
        <div className="space-y-4">
          <AvailabilityStateBanner
            state="provisional"
            title="Constitutional Vitality Overview (Non-Diagnostic Cross-Link)"
            message="Health & Vitality spans House 1 (Tanu/Lagna), House 6 (recovery routines), House 8 (resilience), and Surya (vitality karaka) alongside Ascendant Health Intelligence. Zero medical diagnoses or longevity guarantees are implied."
          />

          <div className="ci-cq-grid-4 gap-3.5 text-xs">
            {[1, 6, 8].map((hNum) => {
              const hRec = housesByNum.get(hNum);
              return (
                <button
                  key={hNum}
                  type="button"
                  onClick={() => onInspectEntity(`house:${hNum}`)}
                  className="rounded-2xl border border-[#DED6C8] bg-[#FDFBF7] p-4 text-left hover:border-[#B8965A] transition-colors cursor-pointer flex flex-col justify-between gap-2"
                >
                  <div className="space-y-1.5">
                    <div className="flex items-start justify-between gap-2">
                      <span className="inline-flex items-start gap-1.5 font-bold text-[#3D3830] min-w-0 flex-1 leading-snug">
                        <HeartPulse className="h-3.5 w-3.5 text-[#B8965A] shrink-0 mt-0.5" />
                        <span>
                          House {hNum} (
                          {hNum === 1
                            ? 'Tanu / Lagna'
                            : hNum === 6
                            ? 'Routines & Recovery'
                            : 'Randhra / Resilience'}
                          )
                        </span>
                      </span>
                      <ArrowUpRight className="h-3.5 w-3.5 text-[#8B8275] shrink-0 mt-0.5" />
                    </div>
                    <p className="text-[11px] text-[#8B8275]">
                      Sign: {String(hRec?.wholeSignName || '—')} · Lord:{' '}
                      {String(hRec?.bhaveshaSubject || '—')}
                    </p>
                  </div>
                  <div className="space-y-0.5">
                    <p className="text-[#3D3830] capitalize font-medium">
                      {hRec ? humanize(hRec.deliverabilityStatus) : 'Loading house indicator…'}
                    </p>
                    {hRec?.savBindus != null && (
                      <p className="ci-num tabular-nums text-[11px] text-[#2D6A4F]">
                        SAV: {String(hRec.savBindus)} pt · {String(hRec.bhavabalaVirupas ?? '—')}v
                      </p>
                    )}
                  </div>
                </button>
              );
            })}

            <button
              type="button"
              onClick={() => onInspectEntity('planet:Sun')}
              className="rounded-2xl border border-[#DED6C8] bg-[#FDFBF7] p-4 text-left hover:border-[#B8965A] transition-colors cursor-pointer flex flex-col justify-between gap-2"
            >
              <div className="space-y-1.5">
                <div className="flex items-start justify-between gap-2">
                  <span className="inline-flex items-start gap-1.5 font-bold text-[#3D3830] min-w-0 flex-1 leading-snug">
                    <Compass className="h-3.5 w-3.5 text-[#B8965A] shrink-0 mt-0.5" />
                    <span>Surya (Vitality Karaka)</span>
                  </span>
                  <ArrowUpRight className="h-3.5 w-3.5 text-[#8B8275] shrink-0 mt-0.5" />
                </div>
                <p className="text-[11px] text-[#8B8275]">
                  {String(asRec(sunRecord?.positions || sunRecord?.positional).sign || '—')} · House{' '}
                  {String(
                    asRec(sunRecord?.positions || sunRecord?.positional).d1House ||
                      asRec(sunRecord?.positional).house ||
                      '—'
                  )}
                </p>
              </div>
              <div className="space-y-0.5">
                <p className="text-[#3D3830] capitalize font-medium">
                  {String(
                    asRec(sunRecord?.positions || sunRecord?.positional).d1Dignity ||
                      asRec(sunRecord?.positional).dignity ||
                      'Loading solar baseline…'
                  )}
                </p>
                <p className="ci-num tabular-nums text-[11px] text-[#8B8275]">
                  BPHS Ratio:{' '}
                  {asNum(
                    asRec(sunRecord?.shadbala || sunRecord?.strength).bphsUncappedRatio ??
                      asRec(sunRecord?.strength).shadbalaBphsRatio
                  )?.toFixed(2) ?? '—'}
                  ×
                </p>
              </div>
            </button>
          </div>
        </div>
      )}

      {/* Special Sub-Lens Disclosure: Property, Assets & Relocation */}
      {presetLens === 'property' && (
        <div className="min-w-0 rounded-2xl border border-[#DED6C8] bg-[#F7F4EE] p-4 ci-cq-split-header text-xs">
          <div className="ci-cq-split-header-main flex items-start gap-2.5 min-w-0 flex-1">
            <Home className="h-4 w-4 text-[#B8965A] shrink-0 mt-0.5" />
            <div className="space-y-0.5 min-w-0">
              <p className="font-semibold text-[#3D3830]">
                Property, Fixed Assets &amp; Relocation Mapping (H4 + H12 + H9)
              </p>
              <p className="text-[#8B8275]">
                Combines <strong className="text-[#3D3830]">Home &amp; Relocation (residence)</strong>{' '}
                for real estate &amp; foreign-travel shifts with{' '}
                <strong className="text-[#3D3830]">Wealth &amp; Resources (wealth)</strong> for
                capital accumulation.
                {housesByNum.get(4) ? (
                  <>
                    {' '}
                    H4 ({String(housesByNum.get(4)?.wholeSignName)}):{' '}
                    <span className="ci-num tabular-nums">
                      {String(housesByNum.get(4)?.bhavabalaVirupas ?? '—')}v ·{' '}
                      {String(housesByNum.get(4)?.savBindus ?? '—')} SAV
                    </span>
                    .
                  </>
                ) : null}
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <AvailabilityStateBadge state="evaluated_absent" label="Residence + Wealth Sub-Lens" compact />
            <button
              type="button"
              onClick={() => onInspectEntity('house:4')}
              className="min-h-[34px] rounded-lg border border-[#DED6C8] bg-[#FDFBF7] px-2.5 py-1 font-bold text-[#3D3830] hover:border-[#B8965A] cursor-pointer"
            >
              Inspect H4 →
            </button>
          </div>
        </div>
      )}

      <LifeDomainMatrixArchetype
        metadata={[
          {
            label: isLabMode ? 'Canonical K08 Domains' : 'Life Domains',
            value: String(orderedDomains.length),
            mono: true,
          },
          {
            label: 'Evaluation Mode',
            value: isLabMode ? 'D_S vs D_C Uncollapsed' : 'Support vs. Constraint',
            tone: 'support',
          },
          {
            label: 'Analysis Date',
            value: String(data.referenceDateIso || 'Natal Baseline'),
            mono: true,
          },
        ]}
        focusedDomain={
          focusedDomain ? (
            <div className="space-y-4">
              {renderFocusedDomainTearsheet(focusedDomain)}
              {secondaryPropertyWealthDomain && presetLens === 'property' && (
                <div className="rounded-2xl border border-[#DED6C8] bg-[#FDFBF7] p-4 space-y-2 text-xs">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-semibold text-[#3D3830]">
                      Complementary Capital Channel: {String(secondaryPropertyWealthDomain.title)}
                    </span>
                    <button
                      type="button"
                      onClick={() => handleSelectDomain('wealth')}
                      className="text-[#8B6D34] hover:text-[#3D3830] font-bold cursor-pointer"
                    >
                      Open Wealth Tearsheet →
                    </button>
                  </div>
                  <p className="text-[#8B8275]">
                    Natal: {humanize(secondaryPropertyWealthDomain.natalDeliverabilityStatus)} ·{' '}
                    {String(secondaryPropertyWealthDomain.structuralResilienceNote || '')}
                  </p>
                </div>
              )}
            </div>
          ) : undefined
        }
        matrix={
          <div className="space-y-5">
            {planetHeatMatrix.cells.length > 0 && domainPlanetMatrix.length > 0 && (
              <DiscreteHeatMatrix
                appearance="tactical"
                title="9-Planet × 9 Life Domains Responsibility Matrix"
                subtitle="S = Supportive carrier · M = Mixed dual-role · C = Constraining pressure — Click any cell to inspect planetary lineage."
                cornerLabel="Graha"
                rowHeaders={planetHeatMatrix.rows}
                colHeaders={planetHeatMatrix.cols}
                cells={planetHeatMatrix.cells}
                maxValue={1}
                onCellClick={(cell) => cell.entityRef && onInspectEntity(cell.entityRef)}
              />
            )}

            {orderedDomains.length > 0 && (
              <DiscreteHeatMatrix
                appearance="tactical"
                title={
                  isLabMode
                    ? '9 Life Domains × Dual Channel Signal Density (+D_S vs −D_C)'
                    : '9 Life Domains × Supporting vs. Constraining Signal Counts'
                }
                subtitle="Support and constraint counts are never collapsed across channels."
                cornerLabel="Domain"
                rowHeaders={domainChannelMatrix.rows}
                colHeaders={domainChannelMatrix.cols}
                cells={domainChannelMatrix.cells}
                maxValue={4}
                onCellClick={(cell) => cell.entityRef && onInspectEntity(cell.entityRef)}
              />
            )}
          </div>
        }
      >
        {/* Top Comparative Overview: All 9 K08 Domains */}
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#DED6C8] pb-2">
            <div className="flex items-center gap-2 min-w-0 flex-1">
              <Layers className="h-4 w-4 text-[#B8965A] shrink-0" />
              <h3 className="ci-display text-[18px] font-semibold text-[#3D3830]">
                {isLabMode
                  ? 'All Nine K08 Life Domains — Comparative Overview'
                  : 'All Nine Life Domains — Comparative Overview'}
              </h3>
            </div>
            <span className="inline-flex items-center gap-1 text-xs text-[#2D6A4F] whitespace-nowrap shrink-0">
              <ShieldCheck className="h-3.5 w-3.5" />
              <span>Zero Net Collapse</span>
            </span>
          </div>

          <div className="ci-cq-grid-3 gap-4">
            {orderedDomains.map((dom) => {
              const id = String(dom.domainId);
              const sup = asArr<string>(dom.supportingArchitectureRefs);
              const con = asArr<string>(dom.constrainingArchitectureRefs);
              const temp = asRec(dom.temporalOverlay);
              const primaryHouses = DOMAIN_PRIMARY_HOUSES[id] || [];
              const subCount = asArr(dom.subfunctions).length;
              const isFocused = selectedDomainId === id;

              return (
                <div
                  key={id}
                  className={`min-w-0 rounded-2xl border ci-cq-card-pad transition-colors flex flex-col justify-between gap-3 ${
                    isFocused
                      ? 'border-[#25221E] bg-[#EBE5DA]/55'
                      : 'border-[#DED6C8] bg-[#FDFBF7] hover:border-[#B8965A]/70'
                  }`}
                >
                  <div className="space-y-2.5">
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0 flex-1">
                        <p className="ci-num tabular-nums text-[10px] font-semibold uppercase tracking-wider text-[#8B6D34]">
                          {humanize(id)} · {subCount} {subCount === 1 ? 'Subfn' : 'Subfns'}
                        </p>
                        <h4 className="ci-display text-lg font-semibold tracking-tight text-[#3D3830] leading-snug">
                          {String(dom.title)}
                        </h4>
                        <p className="text-[11px] text-[#8B8275] mt-0.5">
                          {DOMAIN_LENS_SUBTITLES[id] || humanizeCopyText(String(dom.subtitle || ''), isLabMode)}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => onInspectEntity(String(dom.entityRef))}
                        className="min-h-[34px] min-w-[34px] inline-flex items-center justify-center rounded-lg border border-[#DED6C8] bg-[#FAF7F2] font-semibold text-[#B8965A] hover:border-[#B8965A] cursor-pointer shrink-0"
                        aria-label={`Inspect ${String(dom.title)} lineage`}
                      >
                        <ArrowUpRight className="h-3.5 w-3.5" />
                      </button>
                    </div>

                    {/* Primary Houses + Natal/Snapshot Status */}
                    <div className="flex flex-wrap items-center justify-between gap-1.5 border-y border-[#DED6C8]/75 py-2 text-[11px]">
                      <div className="flex flex-wrap items-center gap-1">
                        {primaryHouses.map((h) => (
                          <button
                            key={h}
                            type="button"
                            onClick={() => onInspectEntity(`house:${h}`)}
                            className="min-h-[26px] rounded-md border border-[#DED6C8] bg-[#FAF7F2] px-1.5 py-0.5 ci-num tabular-nums text-[10px] font-bold text-[#3D3830] hover:border-[#B8965A] cursor-pointer"
                          >
                            H{h}
                          </button>
                        ))}
                      </div>
                      <span
                        className={`rounded-md px-2 py-0.5 text-[10px] font-medium capitalize ${domainStatusPillTone(
                          String(dom.natalDeliverabilityStatus || '')
                        )}`}
                      >
                        {humanize(dom.natalDeliverabilityStatus)}
                      </span>
                    </div>

                    {(() => {
                      const supItems = asArr<{ ref?: string; label?: string }>(dom.supportingArchitectureItems)
                        .map((item) => String(item.label || '').trim())
                        .filter(Boolean);
                      const conItems = asArr<{ ref?: string; label?: string }>(dom.constrainingArchitectureItems)
                        .map((item) => String(item.label || '').trim())
                        .filter(Boolean);
                      const supText =
                        supItems.length > 0
                          ? supItems.slice(0, 2).join(' · ')
                          : sup.some((r) => /^(fep|cdr)_/i.test(r))
                          ? `${sup.length} supporting pathway${sup.length === 1 ? '' : 's'}`
                          : sup.slice(0, 2).join(' · ') || 'Baseline structural neutral';
                      const conText =
                        conItems.length > 0
                          ? conItems.slice(0, 2).join(' · ')
                          : con.some((r) => /^(fep|cdr)_/i.test(r))
                          ? `${con.length} constraining pathway${con.length === 1 ? '' : 's'}`
                          : con.slice(0, 2).join(' · ') || 'No primary blockers flagged';
                      return (
                        <DualChannelComparator
                          mode="support_constraint"
                          isLabMode={isLabMode}
                          supportValue={sup.length}
                          supportSummary={humanizeCopyText(supText, isLabMode)}
                          constraintValue={con.length}
                          constraintSummary={humanizeCopyText(conText, isLabMode)}
                          maxValue={Math.max(3, sup.length, con.length)}
                        />
                      );
                    })()}
                  </div>

                  <div className="flex items-center justify-between gap-2 pt-1 border-t border-[#DED6C8]/60 text-[11px]">
                    <span className="text-[#8B8275] capitalize truncate">
                      Timing: {humanize(temp.dynamicTemporalQualification)}
                    </span>
                    <button
                      type="button"
                      onClick={() => handleSelectDomain(isFocused ? null : id)}
                      className={`min-h-[34px] rounded-lg px-2.5 py-1 text-[11px] transition-colors cursor-pointer shrink-0 ${
                        isFocused
                          ? `${CI_OBSIDIAN.pillButtonCls} font-extrabold`
                          : 'border border-[#DED6C8] bg-[#FAF7F2] font-bold text-[#3D3830] hover:border-[#B8965A]'
                      }`}
                    >
                      {isFocused ? 'Tearsheet Open' : 'Open Tearsheet'}
                    </button>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Dedicated Cross-Domain Sub-Lens Cards: Travel & Relocation + Constitutional Health & Vitality */}
          <div className="ci-cq-chart-pair gap-4 pt-1">
            <div className="min-w-0 rounded-2xl border border-[#DED6C8] bg-[#FAF7F2] ci-cq-card-pad flex flex-col justify-between gap-3 text-xs">
              <div className="space-y-1.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1.5 font-semibold text-[#3D3830] text-sm">
                    <Plane className="h-4 w-4 text-[#B8965A] shrink-0" />
                    <span>Travel, Foreign Links &amp; Relocation (H4 · H12 · H9)</span>
                  </span>
                  <span className="ci-num tabular-nums text-[10.5px] font-medium text-[#8B6D34]">
                    residence subfunction
                  </span>
                </div>
                <p className="text-[#5C5449] leading-relaxed">
                  {residenceDomain
                    ? `${String(residenceDomain.structuralResilienceNote || 'Home stability vs. relocation shifts tracked under Residence.')} Click below to inspect H4, H9, and H12 relocation subfunctions.`
                    : 'Tracks domestic base vs. international mobility and relocation shifts across H4, H9, and H12.'}
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => handleSelectDomain('residence')}
                  className={`min-h-[36px] rounded-lg px-3 py-1.5 text-[11px] font-extrabold cursor-pointer ${CI_OBSIDIAN.pillButtonCls}`}
                >
                  Open Residence &amp; Travel Tearsheet
                </button>
                <button
                  type="button"
                  onClick={() => onInspectEntity('house:12')}
                  className="min-h-[36px] rounded-lg border border-[#DED6C8] bg-[#FDFBF7] px-2.5 py-1.5 text-[11px] font-bold text-[#3D3830] hover:border-[#B8965A] cursor-pointer"
                >
                  Inspect H12 →
                </button>
              </div>
            </div>

            <div className="min-w-0 rounded-2xl border border-[#DED6C8] bg-[#FAF7F2] ci-cq-card-pad flex flex-col justify-between gap-3 text-xs">
              <div className="space-y-1.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1.5 font-semibold text-[#3D3830] text-sm">
                    <HeartPulse className="h-4 w-4 text-[#2D6A4F] shrink-0" />
                    <span>Constitutional Vitality Cross-Link (Non-Diagnostic)</span>
                  </span>
                  <span className="ci-num tabular-nums text-[10.5px] font-medium text-[#2D6A4F]">
                    H1 · H6 · H8 · Sun
                  </span>
                </div>
                <p className="text-[#5C5449] leading-relaxed">
                  Vitality and recovery pacing are examined through Lagna (H1), daily routines (H6), resilience (H8), and Surya without medical claims or longevity guarantees.
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => onNavigateView('foundations', 'ascendant-health')}
                  className={`min-h-[36px] rounded-lg px-3 py-1.5 text-[11px] font-extrabold cursor-pointer ${CI_OBSIDIAN.pillButtonCls}`}
                >
                  Open Ascendant Health Lens
                </button>
                <button
                  type="button"
                  onClick={() => onNavigateView('domains', 'health-vitality')}
                  className="min-h-[36px] rounded-lg border border-[#DED6C8] bg-[#FDFBF7] px-2.5 py-1.5 text-[11px] font-bold text-[#3D3830] hover:border-[#B8965A] cursor-pointer"
                >
                  Open Vitality Sub-View →
                </button>
              </div>
            </div>
          </div>
        </div>
      </LifeDomainMatrixArchetype>
    </div>
  );
};

export default LifeDomainsWorkspace;
