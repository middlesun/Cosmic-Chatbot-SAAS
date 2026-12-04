import React, { useEffect, useMemo, useState } from 'react';
import { ArrowUpRight, Compass, HeartPulse, Home, Layers, ShieldCheck } from 'lucide-react';
import AvailabilityStateBadge, { AvailabilityStateBanner } from '../AvailabilityStateBadge';
import DiscreteHeatMatrix, { type HeatMatrixCell } from '../DiscreteHeatMatrix';
import DualChannelComparator from '../DualChannelComparator';
import { useIntelligence } from '../IntelligenceContext';
import { LifeDomainMatrixArchetype } from '../PageArchetypeShells';
import { humanizeCopyText } from '../humanizeIntelligence';
import type {
  ChartIntelligencePillarId,
  ChartIntelligenceViewId,
  IntelligenceViewDef,
} from '../intelligenceTypes';
import {
  asArr,
  asNum,
  asRec,
  CategoryQuickTabs,
  cleanRef,
  humanize,
  normalizeEntityRef,
  type AnyRec,
} from './sharedHelpers';

export interface LifeDomainsWorkspaceProps {
  destination?: IntelligenceViewDef;
  viewId?: string;
  data: AnyRec;
  onInspectEntity: (entityRef: string) => void;
  onNavigateView: (pillar: ChartIntelligencePillarId, view: ChartIntelligenceViewId) => void;
}

const DOMAIN_TABS: Array<{
  pillar: ChartIntelligencePillarId;
  view: ChartIntelligenceViewId;
  label: string;
}> = [
  { pillar: 'domains', view: 'life-domain-overview', label: 'All 9 Domains' },
  { pillar: 'domains', view: 'wealth-matrix', label: 'Wealth' },
  { pillar: 'domains', view: 'career-matrix', label: 'Career' },
  { pillar: 'domains', view: 'relationship-matrix', label: 'Relationships' },
  { pillar: 'domains', view: 'family-children', label: 'Family' },
  { pillar: 'domains', view: 'education-knowledge', label: 'Education' },
  { pillar: 'domains', view: 'creativity-expression', label: 'Creativity' },
  { pillar: 'domains', view: 'property-assets', label: 'Property & Assets' },
  { pillar: 'domains', view: 'social-influence', label: 'Social & Networks' },
  { pillar: 'domains', view: 'spirituality-transformation', label: 'Spirituality' },
  { pillar: 'domains', view: 'health-vitality', label: 'Health & Vitality' },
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

export const LifeDomainsWorkspace: React.FC<LifeDomainsWorkspaceProps> = ({
  destination,
  data,
  onInspectEntity,
  onNavigateView,
}) => {
  const {
    activeProfileId,
    getCachedSlice,
    loadSlice,
    isLabMode,
    focusedDomain: ctxFocusedDomain,
    setFocusedDomain,
  } = useIntelligence();
  const activeViewId = destination?.id || 'life-domain-overview';
  const presetLens = String(destination?.presetLens || '').toLowerCase();

  const rawDomains = useMemo(() => asArr(data.domains), [data.domains]);
  const domainPlanetMatrix = useMemo(
    () => asArr(data.domainPlanetMatrix),
    [data.domainPlanetMatrix]
  );

  // Sync selectedDomainId with explicit presetLens or shared IntelligenceContext focusedDomain
  const [selectedDomainId, setSelectedDomainId] = useState<string | null>(() => {
    if (presetLens && presetLens !== 'health') {
      return LENS_TO_DOMAIN_ID[presetLens] || null;
    }
    return ctxFocusedDomain || null;
  });

  useEffect(() => {
    if (presetLens === 'health') {
      setSelectedDomainId(null);
      setFocusedDomain(null);
    } else if (presetLens && LENS_TO_DOMAIN_ID[presetLens]) {
      const mapped = LENS_TO_DOMAIN_ID[presetLens];
      setSelectedDomainId(mapped);
      setFocusedDomain(mapped);
    } else if (!presetLens) {
      setSelectedDomainId(ctxFocusedDomain);
    }
  }, [presetLens, activeViewId, ctxFocusedDomain, setFocusedDomain]);

  const handleSelectDomain = (nextId: string | null) => {
    setSelectedDomainId(nextId);
    setFocusedDomain(nextId);
  };

  // For composite/sub-domain lenses (health-vitality -> H1/H6/H8 + Sun; property-assets -> H4/D4), load houses/planets/vargas silently
  const housesSlice = getCachedSlice('houses');
  const planetsSlice = getCachedSlice('planets');
  useEffect(() => {
    if (!activeProfileId) return;
    if ((presetLens === 'health' || presetLens === 'property') && !housesSlice) {
      void loadSlice('houses');
    }
    if (presetLens === 'health' && !planetsSlice) {
      void loadSlice('planets');
    }
  }, [activeProfileId, housesSlice, loadSlice, planetsSlice, presetLens]);

  const focusedDomain = useMemo(() => {
    if (!selectedDomainId) return null;
    return rawDomains.find((d) => String(d.domainId) === selectedDomainId) || null;
  }, [rawDomains, selectedDomainId]);

  const secondaryPropertyWealthDomain = useMemo(() => {
    if (presetLens !== 'property') return null;
    return rawDomains.find((d) => String(d.domainId) === 'wealth') || null;
  }, [presetLens, rawDomains]);

  // Extract House 1, 4, 6, 8 + Sun for sub-domain contextual cards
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
    const domainsOrder = rawDomains.map((d) => ({
      key: String(d.domainId),
      label: String(d.title || humanize(d.domainId)).split('&')[0].trim(),
    }));
    const planetsOrder = ['Sun', 'Moon', 'Mars', 'Mercury', 'Jupiter', 'Venus', 'Saturn', 'Rahu', 'Ketu'];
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
          tag === 'S' ? 'support' : tag === 'C' ? 'constraint' : tag === 'M' ? 'neutral' : 'structural';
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
  }, [domainPlanetMatrix, rawDomains]);

  // Simple D_S vs D_C summary heatmap across all 9 domains
  const domainChannelMatrix = useMemo(() => {
    const rows = rawDomains.map((d) => ({ key: String(d.domainId), label: String(d.title) }));
    const cols = [
      { key: 'sup', label: isLabMode ? '+D_S Support' : '+ Supporting' },
      { key: 'con', label: isLabMode ? '−D_C Constraint' : '− Constraining' },
    ];
    const cells: HeatMatrixCell[] = rawDomains.flatMap((d) => {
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
  }, [isLabMode, rawDomains]);

  const renderFocusedDomainPanel = (dom: AnyRec) => {
    const sup = asArr<string>(dom.supportingArchitectureRefs);
    const con = asArr<string>(dom.constrainingArchitectureRefs);
    const crit = asArr<string>(dom.criticalDependencyRefs);
    const subfns = asArr(dom.subfunctions);
    const temp = asRec(dom.temporalOverlay);
    const activeSup = asArr<string>(temp.activeSupportSignals);
    const activeCon = asArr<string>(temp.activeConstraintSignals);
    const activeTransits = asArr<string>(temp.activeTransitInteractions);

    return (
      <section className="rounded-3xl border border-[#A68B5E]/45 bg-[#FDFBF7] p-5 sm:p-6 space-y-5">
        <div className="flex flex-wrap items-start justify-between gap-3 border-b border-[#DED6C8] pb-4">
          <div className="space-y-1 min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1">
              <span className="font-['DM_Sans','Plus_Jakarta_Sans',sans-serif] text-[11px] font-semibold uppercase tracking-wider text-[#A68B5E]">
                {isLabMode ? 'Parametric Domain Workspace' : 'Life Domain Workspace'} · {humanize(dom.domainId)}
              </span>
              <span className="font-['DM_Sans','Plus_Jakarta_Sans',sans-serif] text-[11px] font-medium text-[#477D64]">
                ✓ {isLabMode ? 'Natal Non-Creation Enforced' : 'Independent of Current Timing'}
              </span>
            </div>
            <h2 className="ci-display text-2xl font-semibold tracking-tight text-[#302E29]">
              {String(dom.title)}
            </h2>
            <p className="text-xs text-[#716B60] leading-relaxed">
              {humanizeCopyText(dom.subtitle || '', isLabMode)}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <span className="rounded-xl border border-[#DED6C8] bg-[#F7F4EE] px-3 py-1.5 text-xs text-[#302E29] capitalize whitespace-nowrap">
              Natal: <strong>{humanize(dom.natalDeliverabilityStatus)}</strong>
            </span>
            <button
              type="button"
              onClick={() => onInspectEntity(String(dom.entityRef))}
              className="inline-flex items-center gap-1 rounded-xl bg-[#37342E] px-3 py-1.5 text-xs font-medium text-[#F7F4EE] hover:bg-[#302E29] cursor-pointer whitespace-nowrap"
            >
              <span>Inspect Domain Lineage</span>
              <ArrowUpRight className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>

        {/* Uncollapsed D_S vs D_C Comparator */}
        <DualChannelComparator
          mode="support_constraint"
          isLabMode={isLabMode}
          title={
            isLabMode
              ? 'Natal Supporting (D_S) vs. Constraining (D_C) Architecture'
              : 'Supporting Pathways vs. Constraining Pressures'
          }
          supportLabel={isLabMode ? 'Supporting Pathways (D_S)' : 'Supporting Pathways'}
          supportValue={sup.length}
          supportSummary={humanizeCopyText(sup.join(' · ') || 'Baseline neutral', isLabMode)}
          constraintLabel={isLabMode ? 'Constraining Pressures (D_C)' : 'Constraining Pressures'}
          constraintValue={con.length}
          constraintSummary={humanizeCopyText(
            con.join(' · ') || 'No primary structural blockers',
            isLabMode
          )}
          maxValue={Math.max(3, sup.length, con.length)}
          prerequisites={crit.map(cleanRef)}
        />

        {/* Subfunctions Breakdown */}
        <div className="space-y-2.5">
          <h3 className="ci-display text-[16px] font-semibold text-[#302E29]">
            Domain Subfunction Breakdown
          </h3>
          {subfns.length === 0 ? (
            <p className="text-xs text-[#716B60]">
              Subfunction granularity summarized under primary domain pathways above.
            </p>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
              {subfns.map((sf, idx) => {
                const houses = asArr<number>(sf.primaryHouses);
                return (
                  <div
                    key={String(sf.subfunctionId || idx)}
                    className="rounded-2xl border border-[#DED6C8] bg-[#F7F4EE] p-4 space-y-2"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0 flex-1">
                        <p className="font-semibold text-[#302E29] text-sm leading-snug">
                          {String(sf.label)}
                        </p>
                        <p className="text-[11px] text-[#716B60] capitalize">
                          Possibility: {humanize(sf.possibilitySupport)} · Delivery:{' '}
                          {humanize(sf.deliverabilityStatus)}
                        </p>
                      </div>
                      <div className="flex flex-wrap gap-1 shrink-0">
                        {houses.map((h) => (
                          <button
                            key={h}
                            type="button"
                            onClick={() => onInspectEntity(`house:${h}`)}
                            className="rounded-md border border-[#DED6C8] bg-[#FDFBF7] px-1.5 py-0.5 font-['DM_Sans','Plus_Jakarta_Sans',sans-serif] tabular-nums text-[10px] font-medium text-[#302E29] hover:border-[#A68B5E] cursor-pointer"
                          >
                            H{h}
                          </button>
                        ))}
                      </div>
                    </div>
                    <div className="space-y-1 text-[11.5px]">
                      <p className="text-[#477D64]">
                        + {humanizeCopyText(sf.supportChannelSummary || 'Structural support baseline', isLabMode)}
                      </p>
                      <p className="text-[#A65349]">
                        − {humanizeCopyText(sf.constraintChannelSummary || 'No acute friction noted', isLabMode)}
                      </p>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Temporal Activation Pulse & Analytical Trace */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 text-xs">
          <div className="rounded-2xl bg-gradient-to-br from-[#1F2229] to-[#292D36] p-4 text-[#F4EFE6] space-y-2.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="font-['DM_Sans','Plus_Jakarta_Sans',sans-serif] tabular-nums text-[10.5px] font-semibold uppercase tracking-wider text-[#B8965A] min-w-0 flex-1">
                Temporal Activation Pulse · {String(data.referenceDateIso || '')}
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
                <p className="text-[#F4EFE6]/75">
                  Transits: {activeTransits.join(' · ')}
                </p>
              )}
            </div>
          </div>

          <div className="rounded-2xl border border-[#DED6C8] bg-[#F7F4EE] p-4 space-y-2">
            <p className="font-semibold text-[#302E29]">Step-by-Step Analytical Trace</p>
            <ol className="space-y-1.5 text-[11.5px] text-[#5C5449]">
              <li>
                <strong className="text-[#302E29]">1. Natal Resilience:</strong>{' '}
                {humanizeCopyText(
                  dom.structuralResilienceNote || 'Evaluated independently of active timing.',
                  isLabMode
                )}
              </li>
              <li>
                <strong className="text-[#302E29]">2. Critical Carriers:</strong>{' '}
                {crit.length > 0 ? (
                  <span className="inline-flex flex-wrap gap-1.5">
                    {crit.map((c) => (
                      <button
                        key={c}
                        type="button"
                        onClick={() => onInspectEntity(normalizeEntityRef(c))}
                        className="underline decoration-[#A68B5E]/60 hover:text-[#302E29] cursor-pointer"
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
                <strong className="text-[#302E29]">
                  {isLabMode ? '3. Non-Creation Guard:' : '3. Timing Separation:'}
                </strong>{' '}
                Timing signals modulate expression pace only; absent natal pathways are never fabricated by Dasha/Gochar.
              </li>
            </ol>
          </div>
        </div>
      </section>
    );
  };

  return (
    <div className="space-y-5">
      <CategoryQuickTabs
        items={DOMAIN_TABS}
        activeViewId={activeViewId}
        onNavigateView={onNavigateView}
      />

      {/* All 9 K08 Backend Domains Switcher Ribbon (includes Creativity & Social Influence) */}
      <div className="rounded-2xl border border-[#DED6C8] bg-[#FDFBF7] p-3.5 space-y-2">
        <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-[#716B60]">
          <span className="font-medium text-[#302E29]">
            {isLabMode
              ? `Focus Specific K08 Life Domain (${rawDomains.length} Canonical Axes):`
              : `Focus Specific Life Domain (${rawDomains.length} Core Areas):`}
          </span>
          {selectedDomainId && (
            <button
              type="button"
              onClick={() => handleSelectDomain(null)}
              className="text-[#A68B5E] hover:text-[#302E29] font-medium cursor-pointer"
            >
              Show All 9 Domains Overview
            </button>
          )}
        </div>
        <div className="flex flex-wrap gap-1.5">
          {rawDomains.map((d) => {
            const dId = String(d.domainId);
            const isSelected = selectedDomainId === dId;
            return (
              <button
                key={dId}
                type="button"
                onClick={() => handleSelectDomain(isSelected ? null : dId)}
                className={`rounded-xl px-3 py-1.5 text-xs font-medium transition-colors cursor-pointer ${
                  isSelected
                    ? 'bg-[#37342E] text-[#F7F4EE]'
                    : 'border border-[#DED6C8] bg-[#F7F4EE] text-[#5C5449] hover:border-[#A68B5E] hover:text-[#302E29]'
                }`}
              >
                {String(d.title)}
              </button>
            );
          })}
        </div>
      </div>

      {/* Special Sub-Lens Disclosure: Health & Vitality */}
      {presetLens === 'health' && (
        <div className="space-y-4">
          <AvailabilityStateBanner
            state="provisional"
            title="Constitutional Vitality Overview (Non-Diagnostic)"
            message="Nine structural life areas are evaluated without collapsing into a single medical or longevity score. Below are the chart's constitutional vitality indicators (House 1 Lagna, House 6 recovery routines, House 8 resilience, and Surya) alongside baseline residence and family support. Zero medical diagnoses or guarantees are implied."
          />

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-3.5 text-xs">
            {[1, 6, 8].map((hNum) => {
              const hRec = housesByNum.get(hNum);
              return (
                <button
                  key={hNum}
                  type="button"
                  onClick={() => onInspectEntity(`house:${hNum}`)}
                  className="rounded-2xl border border-[#DED6C8] bg-[#FDFBF7] p-4 text-left hover:border-[#A68B5E] transition-colors cursor-pointer flex flex-col justify-between gap-2"
                >
                  <div className="space-y-1.5">
                    <div className="flex items-start justify-between gap-2">
                      <span className="inline-flex items-start gap-1.5 font-semibold text-[#302E29] min-w-0 flex-1 leading-snug">
                        <HeartPulse className="h-3.5 w-3.5 text-[#A68B5E] shrink-0 mt-0.5" />
                        <span>
                          House {hNum} ({hNum === 1 ? 'Tanu / Lagna' : hNum === 6 ? 'Routines & Recovery' : 'Randhra / Resilience'})
                        </span>
                      </span>
                      <ArrowUpRight className="h-3.5 w-3.5 text-[#716B60] shrink-0 mt-0.5" />
                    </div>
                    <p className="font-['DM_Sans','Plus_Jakarta_Sans',sans-serif] text-[11px] text-[#716B60]">
                      Sign: {String(hRec?.wholeSignName || '—')} · Lord: {String(hRec?.bhaveshaSubject || '—')}
                    </p>
                  </div>
                  <div className="space-y-0.5">
                    <p className="text-[#302E29] capitalize font-medium">
                      {hRec ? humanize(hRec.deliverabilityStatus) : 'Loading house indicator…'}
                    </p>
                    {hRec?.savBindus != null && (
                      <p className="font-['DM_Sans','Plus_Jakarta_Sans',sans-serif] tabular-nums text-[11px] text-[#477D64]">
                        SAV: {String(hRec.savBindus)} pt · Bhavabala: {String(hRec.bhavabalaVirupas ?? '—')}v
                      </p>
                    )}
                  </div>
                </button>
              );
            })}

            <button
              type="button"
              onClick={() => onInspectEntity('planet:Sun')}
              className="rounded-2xl border border-[#DED6C8] bg-[#FDFBF7] p-4 text-left hover:border-[#A68B5E] transition-colors cursor-pointer flex flex-col justify-between gap-2"
            >
              <div className="space-y-1.5">
                <div className="flex items-start justify-between gap-2">
                  <span className="inline-flex items-start gap-1.5 font-semibold text-[#302E29] min-w-0 flex-1 leading-snug">
                    <Compass className="h-3.5 w-3.5 text-[#B99A53] shrink-0 mt-0.5" />
                    <span>Surya (Vitality Karaka)</span>
                  </span>
                  <ArrowUpRight className="h-3.5 w-3.5 text-[#716B60] shrink-0 mt-0.5" />
                </div>
                <p className="font-['DM_Sans','Plus_Jakarta_Sans',sans-serif] text-[11px] text-[#716B60]">
                  {String(asRec(sunRecord?.positional).sign || '—')} · House{' '}
                  {String(asRec(sunRecord?.positional).house || '—')}
                </p>
              </div>
              <div className="space-y-0.5">
                <p className="text-[#302E29] capitalize font-medium">
                  {String(asRec(sunRecord?.positional).dignity || 'Loading solar baseline…')}
                </p>
                <p className="font-['DM_Sans','Plus_Jakarta_Sans',sans-serif] tabular-nums text-[11px] text-[#716B60]">
                  BPHS Ratio:{' '}
                  {asNum(asRec(sunRecord?.strength).shadbalaBphsRatio)?.toFixed(2) ?? '—'}×
                </p>
              </div>
            </button>
          </div>
        </div>
      )}

      {/* Special Sub-Lens Disclosure: Property & Assets */}
      {presetLens === 'property' && (
        <div className="rounded-2xl border border-[#DED6C8] bg-[#F7F4EE] p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
          <div className="flex items-start gap-2.5 min-w-0 flex-1">
            <Home className="h-4 w-4 text-[#A68B5E] shrink-0 mt-0.5" />
            <div className="space-y-0.5 min-w-0">
              <p className="font-semibold text-[#302E29]">
                Property & Fixed Assets Sub-Domain Mapping (H4 + D4 Chaturthamsa)
              </p>
              <p className="text-[#716B60]">
                Combines <strong className="text-[#302E29]">Home & Relocation (residence)</strong> for real estate stability and{' '}
                <strong className="text-[#302E29]">Wealth & Resources (wealth)</strong> for capital accumulation.
                {housesByNum.get(4) ? (
                  <>
                    {' '}
                    H4 ({String(housesByNum.get(4)?.wholeSignName)}): {String(housesByNum.get(4)?.bhavabalaVirupas ?? '—')}v Bhavabala ·{' '}
                    {String(housesByNum.get(4)?.savBindus ?? '—')} SAV.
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
              className="rounded-lg border border-[#DED6C8] bg-[#FDFBF7] px-2.5 py-1 font-medium text-[#302E29] hover:border-[#A68B5E] cursor-pointer"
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
            value: String(rawDomains.length),
            mono: true,
          },
          {
            label: 'Evaluation Mode',
            value: isLabMode ? 'D_S vs D_C Uncollapsed' : 'Support vs. Constraint',
            tone: 'support',
          },
          {
            label: 'Temporal Guard',
            value: isLabMode ? 'Natal Non-Creation Active' : 'Timing Evaluated Separately',
            tone: 'info',
          },
        ]}
        focusedDomain={
          focusedDomain ? (
            <div className="space-y-4">
              {renderFocusedDomainPanel(focusedDomain)}
              {secondaryPropertyWealthDomain && presetLens === 'property' && (
                <div className="rounded-2xl border border-[#DED6C8] bg-[#FDFBF7] p-4 space-y-2 text-xs">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-semibold text-[#302E29]">
                      Complementary Capital Channel: {String(secondaryPropertyWealthDomain.title)}
                    </span>
                    <button
                      type="button"
                      onClick={() => handleSelectDomain('wealth')}
                      className="text-[#A68B5E] hover:text-[#302E29] font-medium cursor-pointer"
                    >
                      Focus Wealth Workspace →
                    </button>
                  </div>
                  <p className="text-[#716B60]">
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
                title="Planetary Responsibility × 9 Life Domains Matrix"
                subtitle="S = Supportive carrier · M = Mixed dual-role · C = Constraining pressure — Click any cell to inspect planetary lineage."
                cornerLabel="Planet"
                rowHeaders={planetHeatMatrix.rows}
                colHeaders={planetHeatMatrix.cols}
                cells={planetHeatMatrix.cells}
                maxValue={1}
                onCellClick={(cell) => cell.entityRef && onInspectEntity(cell.entityRef)}
              />
            )}

            {rawDomains.length > 0 && (
              <DiscreteHeatMatrix
                title={
                  isLabMode
                    ? '9 Life Domains × Dual Channel Signal Density (+D_S vs −D_C)'
                    : '9 Life Domains × Supporting vs. Constraining Signals'
                }
                subtitle="Support and constraint counts never cancel across channels."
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
        {/* All 9 Domain Summary Cards */}
        <div className="space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2 min-w-0 flex-1">
              <Layers className="h-4 w-4 text-[#A68B5E] shrink-0" />
              <h3 className="ci-display text-[18px] font-semibold text-[#302E29]">
                {isLabMode
                  ? 'All Nine K08 Life Domains — Uncollapsed Dual Channels'
                  : 'All Nine Life Domains — Supporting vs. Constraining'}
              </h3>
            </div>
            <span className="inline-flex items-center gap-1 text-xs text-[#477D64] whitespace-nowrap shrink-0">
              <ShieldCheck className="h-3.5 w-3.5" />
              <span>Zero Net Collapse</span>
            </span>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            {rawDomains.map((dom) => {
              const id = String(dom.domainId);
              const sup = asArr<string>(dom.supportingArchitectureRefs);
              const con = asArr<string>(dom.constrainingArchitectureRefs);
              const temp = asRec(dom.temporalOverlay);
              const isFocused = selectedDomainId === id;

              return (
                <div
                  key={id}
                  className={`rounded-3xl border p-5 transition-colors space-y-3 ${
                    isFocused
                      ? 'border-[#A68B5E] bg-[#E9DDC7]/30'
                      : 'border-[#DED6C8] bg-[#FDFBF7] hover:border-[#A68B5E]/70'
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0 flex-1">
                      <h4 className="ci-display text-xl font-semibold tracking-tight text-[#302E29] leading-snug">
                        {String(dom.title)}
                      </h4>
                      <p className="text-xs text-[#716B60] capitalize mt-0.5">
                        Natal: {humanize(dom.natalDeliverabilityStatus)} · Timing:{' '}
                        {humanize(temp.dynamicTemporalQualification)}
                      </p>
                    </div>
                    <div className="flex items-center gap-1.5 shrink-0">
                      <button
                        type="button"
                        onClick={() => handleSelectDomain(id)}
                        className="rounded-lg border border-[#DED6C8] bg-[#F7F4EE] px-2.5 py-1 text-[11px] font-medium text-[#302E29] hover:border-[#A68B5E] cursor-pointer"
                      >
                        {isFocused ? 'Focused' : 'Focus'}
                      </button>
                      <button
                        type="button"
                        onClick={() => onInspectEntity(String(dom.entityRef))}
                        className="rounded-lg border border-[#DED6C8] bg-[#F7F4EE] p-1.5 text-[#A68B5E] hover:border-[#A68B5E] cursor-pointer"
                        aria-label={`Inspect ${String(dom.title)} lineage`}
                      >
                        <ArrowUpRight className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>

                  <DualChannelComparator
                    mode="support_constraint"
                    isLabMode={isLabMode}
                    supportValue={sup.length}
                    supportSummary={humanizeCopyText(
                      sup.slice(0, 3).join(' · ') || 'Baseline structural neutral',
                      isLabMode
                    )}
                    constraintValue={con.length}
                    constraintSummary={humanizeCopyText(
                      con.slice(0, 3).join(' · ') || 'No primary blockers flagged',
                      isLabMode
                    )}
                    maxValue={Math.max(3, sup.length, con.length)}
                  />
                </div>
              );
            })}
          </div>
        </div>
      </LifeDomainMatrixArchetype>
    </div>
  );
};

export default LifeDomainsWorkspace;
