import React, { useEffect, useMemo } from 'react';
import { ArrowUpRight, Compass, Star } from 'lucide-react';
import AnalyticalDataGrid, { type AnalyticalGridColumn } from '../AnalyticalDataGrid';
import AvailabilityStateBadge from '../AvailabilityStateBadge';
import { useIntelligence } from '../IntelligenceContext';
import { ComparativeMatrixArchetype } from '../PageArchetypeShells';
import {
  formatShortSign,
  type ChartIntelligencePillarId,
  type ChartIntelligenceViewId,
  type IntelligenceViewDef,
} from '../intelligenceTypes';
import {
  asArr,
  asNum,
  asRec,
  CategoryQuickTabs,
  getSignMeta,
  GRAHA_SYMBOLS,
  humanize,
  JyotishTerm,
  ZODIAC_SIGNS,
  type AnyRec,
} from './sharedHelpers';

export interface SignsNakshatrasWorkspaceProps {
  destination?: IntelligenceViewDef;
  data: AnyRec;
  onInspectEntity: (ref: string) => void;
  onNavigateView: (pillar: ChartIntelligencePillarId, view: ChartIntelligenceViewId) => void;
}

const SIGNS_TABS: Array<{
  pillar: ChartIntelligencePillarId;
  view: ChartIntelligenceViewId;
  label: string;
}> = [
  { pillar: 'signs-nakshatras', view: 'sign-occupancy-governance', label: 'Signs & Governance' },
  { pillar: 'signs-nakshatras', view: 'nakshatra-distribution', label: 'Nakshatras' },
  { pillar: 'signs-nakshatras', view: 'degree-boundary-analysis', label: 'Degree & Boundaries' },
];

function isWaterSign(sign: string): boolean {
  return ['Cancer', 'Scorpio', 'Pisces'].includes(sign);
}
function isFireSign(sign: string): boolean {
  return ['Aries', 'Leo', 'Sagittarius'].includes(sign);
}

export const SignsNakshatrasWorkspace: React.FC<SignsNakshatrasWorkspaceProps> = ({
  destination,
  data,
  onInspectEntity,
  onNavigateView,
}) => {
  const activeDestId = destination?.id || 'sign-occupancy-governance';
  const { getCachedSlice, loadSlice } = useIntelligence();

  const isBoundaryView = activeDestId === 'degree-boundary-analysis';

  useEffect(() => {
    if (!getCachedSlice('planets')) {
      void loadSlice('planets');
    }
    if (!isBoundaryView && !getCachedSlice('ascendant')) {
      void loadSlice('ascendant');
    }
    if (activeDestId === 'sign-occupancy-governance' && !getCachedSlice('structural')) {
      void loadSlice('structural');
    }
  }, [activeDestId, getCachedSlice, isBoundaryView, loadSlice]);

  const planetsData = asRec(getCachedSlice('planets')?.data);
  const structuralData = asRec(getCachedSlice('structural')?.data);
  const ascData = isBoundaryView ? data : asRec(getCachedSlice('ascendant')?.data);

  const placementRows = useMemo(() => {
    const classical = asArr(planetsData.classicalPlanets);
    const nodes = asArr(planetsData.lunarNodes);
    const stellarDeps = asArr(asRec(planetsData.relationalSummary).stellarDependencies);
    const ascRec = asRec(ascData.ascendant);

    const stellarByPlanet = new Map<string, AnyRec>();
    for (const s of stellarDeps) {
      if (s.planet) stellarByPlanet.set(String(s.planet), s);
    }

    const rows: AnyRec[] = [];

    if (ascRec.sign) {
      const deg = asNum(ascRec.degreeInSign);
      rows.push({
        entityRef: 'ascendant:Ascendant',
        name: 'Ascendant (Lagna)',
        shortName: 'Lagna',
        kind: 'anchor',
        sign: String(ascRec.sign),
        degreeInSign: deg,
        dms: String(ascRec.dms || '—'),
        nakshatra: String(ascRec.nakshatra || '—'),
        pada: ascRec.pada ?? '—',
        nakshatraLord: String(ascRec.nakshatraLord || '—'),
        kpSubLord: String(ascRec.subLord || '—'),
        house: 1,
        dignity: 'Structural Anchor',
        isGandanta: false,
        avastha: '—',
      });
    }

    for (const p of [...classical, ...nodes]) {
      const name = String(p.planet || '');
      if (!name) continue;
      const pos = asRec(p.positions);
      const op = asRec(p.operating);
      const st = stellarByPlanet.get(name);
      rows.push({
        entityRef: String(p.entityRef || `planet:${name}`),
        name,
        shortName: name,
        kind: String(p.kind || 'classical_planet'),
        sign: String(pos.sign || st?.sign || '—'),
        degreeInSign: asNum(pos.degreeInSign),
        dms: String(pos.dms || '—'),
        nakshatra: String(pos.nakshatra || st?.nakshatra || '—'),
        pada: pos.pada ?? st?.pada ?? '—',
        nakshatraLord: String(pos.nakshatraLord || st?.nakshatraLord || '—'),
        kpSubLord: String(pos.kpSubLord || st?.kpSubLord || '—'),
        house: pos.activeFrameHouse ?? pos.d1House ?? st?.house ?? null,
        dignity: String(pos.d1Dignity || (p.kind === 'lunar_node' ? 'Lunar Node' : 'Neutral')),
        isGandanta: Boolean(pos.isGandanta),
        avastha: String(op.baladiAvastha || '—'),
      });
    }

    // Fallback to D1 division inside vargas slice while planets slice hydrates
    if (rows.length <= 1 && !isBoundaryView) {
      const divisions = asArr(data.divisions);
      const d1 = divisions.find((d) => String(d.division).toUpperCase() === 'D1');
      for (const pl of asArr(d1?.placements)) {
        const name = String(pl.name || pl.planet || '');
        if (!name || rows.some((r) => r.name === name)) continue;
        rows.push({
          entityRef: `planet:${name}`,
          name,
          shortName: name,
          kind: name === 'Rahu' || name === 'Ketu' ? 'lunar_node' : 'classical_planet',
          sign: String(pl.sign || '—'),
          degreeInSign: asNum(pl.degree ?? pl.degreeInSign),
          dms: String(pl.dms || '—'),
          nakshatra: String(pl.nakshatra || '—'),
          pada: pl.pada ?? '—',
          nakshatraLord: String(pl.nakshatraLord || '—'),
          kpSubLord: String(pl.subLord || '—'),
          house: pl.house ?? null,
          dignity: String(pl.dignity || '—'),
          isGandanta: false,
          avastha: '—',
        });
      }
    }

    return rows;
  }, [ascData.ascendant, data.divisions, isBoundaryView, planetsData.classicalPlanets, planetsData.lunarNodes, planetsData.relationalSummary]);

  const quickNav = (
    <CategoryQuickTabs
      items={SIGNS_TABS}
      activeViewId={activeDestId}
      onNavigateView={onNavigateView}
    />
  );

  // ── 3. DEGREE & BOUNDARY ANALYSIS ────────────────────────────────────────────
  if (isBoundaryView) {
    const boundaryDistances = asArr(asRec(ascData.positionalCondition).boundaryDistances);

    const boundaryRows = placementRows.map((row) => {
      const deg = asNum(row.degreeInSign);
      const sign = String(row.sign || '—');
      const distLow = deg !== null ? deg : null;
      const distHigh = deg !== null ? 30 - deg : null;
      const nearestEdge =
        distLow !== null && distHigh !== null ? Math.min(distLow, distHigh) : null;
      const sandhiFlag = nearestEdge !== null && nearestEdge < 1.5;
      const gandantaZone =
        Boolean(row.isGandanta) ||
        (deg !== null &&
          ((isWaterSign(sign) && deg >= 26.67) || (isFireSign(sign) && deg <= 3.33)));

      return {
        ...row,
        nearestEdge,
        sandhiFlag,
        gandantaZone,
        status: gandantaZone
          ? 'gandanta_junction'
          : sandhiFlag
          ? 'rashi_sandhi'
          : 'clear_interior',
      };
    });

    const cols: AnalyticalGridColumn<AnyRec>[] = [
      {
        key: 'name',
        label: 'Body / Point',
        sticky: true,
        sortValue: (r) => String(r.name),
        render: (r) => (
          <span className="font-medium text-[#302E29]">
            {GRAHA_SYMBOLS[String(r.shortName)] || ''} {String(r.name)}
          </span>
        ),
      },
      {
        key: 'sign',
        label: 'Rashi & Degree',
        sortValue: (r) => asNum(r.degreeInSign),
        render: (r) => (
          <span className="font-['DM_Sans','Plus_Jakarta_Sans',sans-serif] tabular-nums">
            {formatShortSign(r.sign)} {String(r.dms)}
          </span>
        ),
      },
      {
        key: 'nakshatra',
        label: 'Nakshatra · Pada',
        render: (r) => `${String(r.nakshatra)} · P${String(r.pada)}`,
      },
      {
        key: 'edge',
        label: 'Nearest Sign Edge',
        align: 'right',
        numeric: true,
        sortValue: (r) => asNum(r.nearestEdge),
        render: (r) => {
          const e = asNum(r.nearestEdge);
          if (e === null) return '—';
          return (
            <span
              className={`font-['DM_Sans','Plus_Jakarta_Sans',sans-serif] tabular-nums font-semibold ${
                e < 1.5 ? 'text-[#A65349]' : e < 3.5 ? 'text-[#7A5E21]' : 'text-[#477D64]'
              }`}
            >
              {e.toFixed(2)}°
            </span>
          );
        },
      },
      {
        key: 'zone',
        label: 'Boundary Status',
        sortValue: (r) => String(r.status),
        render: (r) => {
          if (r.gandantaZone) {
            return (
              <AvailabilityStateBadge
                state="provisional"
                label="Gandanta Watch"
                compact
              />
            );
          }
          if (r.sandhiFlag) {
            return (
              <AvailabilityStateBadge
                state="provisional"
                label="Rashi Sandhi (<1.5°)"
                compact
              />
            );
          }
          return <span className="text-[#477D64] font-medium">✓ Clear Interior</span>;
        },
      },
    ];

    const sensitiveCount = boundaryRows.filter((r) => r.sandhiFlag || r.gandantaZone).length;

    return (
      <div className="space-y-5">
        {quickNav}
        <ComparativeMatrixArchetype
          metadata={[
            { label: 'Bodies Audited', value: String(boundaryRows.length), mono: true },
            {
              label: 'Sandhi / Gandanta Flags',
              value: String(sensitiveCount),
              mono: true,
              tone: sensitiveCount > 0 ? 'mixed' : 'support',
            },
          ]}
        >
          <div className="rounded-3xl border border-[#DED6C8] bg-[#FDFBF7] p-5 space-y-3 text-xs">
            <div className="flex items-center gap-2">
              <Compass className="h-4 w-4 text-[#A68B5E]" />
              <h3 className="ci-display text-[17px] font-semibold text-[#302E29]">
                Ascendant Cusp & Junction Margins
              </h3>
            </div>
            {boundaryDistances.length === 0 ? (
              <p className="text-[#716B60]">
                Ascendant boundary distance profile verified clear of immediate cusp transitions.
              </p>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                {boundaryDistances.map((bd, idx) => {
                  const dist = asNum(bd.nearestBoundaryDistanceDeg);
                  const margin = asNum(bd.boundaryMarginDeg);
                  const isWatch = dist !== null && dist < 1.5;
                  return (
                    <div
                      key={idx}
                      onClick={() => onInspectEntity('ascendant:Ascendant')}
                      className="rounded-2xl bg-[#F7F4EE] p-3.5 hover:bg-[#E9DDC7]/50 cursor-pointer space-y-1 flex flex-col justify-between"
                    >
                      <p className="font-semibold text-[#302E29] capitalize leading-snug">
                        {humanize(bd.boundaryKind)}
                      </p>
                      <p
                        className={`font-['DM_Sans','Plus_Jakarta_Sans',sans-serif] tabular-nums text-sm font-semibold ${
                          isWatch ? 'text-[#A65349]' : 'text-[#477D64]'
                        }`}
                      >
                        {dist !== null ? `${dist.toFixed(2)}°` : '—'}
                      </p>
                      <p className="text-[11px] text-[#716B60]">
                        {margin !== null ? `Margin: ${margin.toFixed(2)}°` : humanize(bd.stabilityAssessment)}
                      </p>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          <AnalyticalDataGrid
            rows={boundaryRows}
            columns={cols}
            getRowKey={(r) => String(r.entityRef)}
            onRowClick={(r) => onInspectEntity(String(r.entityRef))}
            caption="Rashi Sandhi (<1.5° from sign edge) and Gandanta (Water/Fire sign junctions) require birth-time sensitivity awareness."
          />
        </ComparativeMatrixArchetype>
      </div>
    );
  }

  // ── 2. NAKSHATRA DISTRIBUTION ────────────────────────────────────────────────
  if (activeDestId === 'nakshatra-distribution') {
    const moonRow = placementRows.find((r) => r.name === 'Moon');
    const byLord = new Map<string, AnyRec[]>();
    for (const r of placementRows) {
      const lord = String(r.nakshatraLord || 'Unknown');
      const list = byLord.get(lord) || [];
      list.push(r);
      byLord.set(lord, list);
    }

    const nakCols: AnalyticalGridColumn<AnyRec>[] = [
      {
        key: 'name',
        label: 'Body / Point',
        sticky: true,
        sortValue: (r) => String(r.name),
        render: (r) => (
          <span className="font-medium text-[#302E29]">
            {GRAHA_SYMBOLS[String(r.shortName)] || ''} {String(r.name)}
          </span>
        ),
      },
      {
        key: 'nakshatra',
        label: 'Nakshatra',
        sortValue: (r) => String(r.nakshatra),
        render: (r) => (
          <span className="font-medium text-[#302E29]">{String(r.nakshatra || '—')}</span>
        ),
      },
      {
        key: 'pada',
        label: 'Pada',
        align: 'right',
        numeric: true,
        sortValue: (r) => Number(r.pada ?? 0),
        render: (r) => (
          <span className="font-['DM_Sans','Plus_Jakarta_Sans',sans-serif] tabular-nums">
            P{String(r.pada ?? '—')}
          </span>
        ),
      },
      {
        key: 'nakLord',
        label: 'Nakshatra Lord',
        sortValue: (r) => String(r.nakshatraLord),
        render: (r) => String(r.nakshatraLord || '—'),
      },
      {
        key: 'kpSub',
        label: 'KP Sub-Lord',
        sortValue: (r) => String(r.kpSubLord),
        render: (r) => String(r.kpSubLord || '—'),
      },
      {
        key: 'signHouse',
        label: 'Rashi & House',
        render: (r) => (
          <span className="font-['DM_Sans','Plus_Jakarta_Sans',sans-serif] tabular-nums text-[#716B60]">
            {formatShortSign(r.sign)} · H{String(r.house ?? '—')} ({String(r.dms)})
          </span>
        ),
      },
    ];

    return (
      <div className="space-y-5">
        {quickNav}

        {moonRow && (
          <section className="rounded-3xl bg-gradient-to-br from-[#1F2229] to-[#292D36] p-5 sm:p-6 text-[#F4EFE6] flex flex-wrap items-center justify-between gap-4">
            <div className="space-y-1 min-w-0 flex-1">
              <p className="text-[11px] uppercase tracking-wider text-[#B8965A]">
                <JyotishTerm term="Nakshatra">Janma Nakshatra</JyotishTerm> · Lunar Mansion & Vimshottari Starting Clock
              </p>
              <h2 className="ci-display text-2xl sm:text-3xl font-semibold leading-tight">
                {String(moonRow.nakshatra)} · Pada {String(moonRow.pada)}
              </h2>
              <p className="font-['DM_Sans','Plus_Jakarta_Sans',sans-serif] tabular-nums text-xs text-[#F4EFE6]/75">
                Moon in {String(moonRow.sign)} ({String(moonRow.dms)}) · Star Lord:{' '}
                {String(moonRow.nakshatraLord)} · KP Sub-Lord: {String(moonRow.kpSubLord)}
              </p>
            </div>
            <button
              type="button"
              onClick={() => onInspectEntity('planet:Moon')}
              className="whitespace-nowrap shrink-0 inline-flex items-center gap-1.5 rounded-xl border border-[#B8965A]/50 bg-[#B8965A]/15 px-3.5 py-2 text-xs font-medium text-[#F4EFE6] hover:bg-[#B8965A]/25 cursor-pointer"
            >
              <span>Inspect Moon Lineage</span>
              <ArrowUpRight className="h-3.5 w-3.5 text-[#B8965A]" />
            </button>
          </section>
        )}

        <AnalyticalDataGrid
          rows={placementRows}
          columns={nakCols}
          getRowKey={(r) => String(r.entityRef)}
          onRowClick={(r) => onInspectEntity(String(r.entityRef))}
          caption="Click any row to inspect planetary Nakshatra lordship and KP Sub-Lord transmission."
        />

        <div className="rounded-3xl border border-[#DED6C8] bg-[#FDFBF7] p-5 space-y-3 text-xs">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Star className="h-4 w-4 text-[#A68B5E]" />
              <h3 className="ci-display text-[17px] font-semibold text-[#302E29]">
                Stellar Lord Clusterings
              </h3>
            </div>
            <button
              type="button"
              onClick={() => onNavigateView('relational', 'dispositor-networks')}
              className="text-xs font-medium text-[#A68B5E] hover:text-[#302E29] cursor-pointer"
            >
              Inspect Dispositor &amp; KP Sub-Lord Chains →
            </button>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {Array.from(byLord.entries())
              .filter(([lord]) => lord && lord !== 'Unknown' && lord !== '—')
              .map(([lord, members]) => (
                <div
                  key={lord}
                  onClick={() => onInspectEntity(`planet:${lord}`)}
                  className="rounded-2xl bg-[#F7F4EE] p-3.5 hover:bg-[#E9DDC7]/50 cursor-pointer space-y-1.5"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-semibold text-[#302E29] min-w-0 flex-1 truncate">
                      {GRAHA_SYMBOLS[lord] || ''} {lord} Star Rule
                    </span>
                    <span className="font-['DM_Sans','Plus_Jakarta_Sans',sans-serif] tabular-nums text-[11px] text-[#A68B5E] whitespace-nowrap shrink-0">
                      {members.length} {members.length === 1 ? 'body' : 'bodies'}
                    </span>
                  </div>
                  <p className="text-[11.5px] text-[#716B60]">
                    {members.map((m) => `${String(m.shortName)} (${String(m.nakshatra)})`).join(' · ')}
                  </p>
                </div>
              ))}
          </div>
        </div>
      </div>
    );
  }

  // ── 1. SIGN OCCUPANCY & GOVERNANCE ───────────────────────────────────────────
  const elements = ['Fire', 'Earth', 'Air', 'Water'] as const;
  const modalities = ['Movable', 'Fixed', 'Dual'] as const;

  const elementCounts = elements.map((el) => {
    const members = placementRows.filter((r) => getSignMeta(r.sign)?.element === el);
    return { label: el, members };
  });
  const modalityCounts = modalities.map((mod) => {
    const members = placementRows.filter((r) => getSignMeta(r.sign)?.modality === mod);
    return { label: mod, members };
  });

  return (
    <div className="space-y-5">
      {quickNav}

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 text-xs">
        <div className="rounded-3xl border border-[#DED6C8] bg-[#FDFBF7] p-5 space-y-3">
          <h3 className="ci-display text-[17px] font-semibold text-[#302E29]">
            Elemental Balance (Tattva Distribution)
          </h3>
          <div className="space-y-2.5">
            {elementCounts.map((ec) => {
              const pct = placementRows.length > 0 ? Math.round((ec.members.length / placementRows.length) * 100) : 0;
              return (
                <div key={ec.label} className="space-y-1">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-medium text-[#302E29]">{ec.label}</span>
                    <span className="font-['DM_Sans','Plus_Jakarta_Sans',sans-serif] tabular-nums text-[#716B60] whitespace-nowrap shrink-0">
                      {ec.members.length} / {placementRows.length} ({pct}%)
                    </span>
                  </div>
                  <div className="h-2 w-full rounded-full bg-[#EBE5DA] overflow-hidden">
                    <div
                      className="h-full rounded-full bg-[#A68B5E]"
                      style={{ width: `${Math.max(ec.members.length > 0 ? 6 : 0, pct)}%` }}
                    />
                  </div>
                  {ec.members.length > 0 && (
                    <div className="flex flex-wrap gap-1 pt-0.5">
                      {ec.members.map((m) => (
                        <button
                          key={String(m.entityRef)}
                          type="button"
                          onClick={() => onInspectEntity(String(m.entityRef))}
                          className="rounded-md border border-[#DED6C8] bg-[#F7F4EE] px-2 py-0.5 text-[10.5px] text-[#302E29] hover:border-[#A68B5E] cursor-pointer"
                        >
                          {String(m.shortName)} ({formatShortSign(m.sign)})
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>

        <div className="rounded-3xl border border-[#DED6C8] bg-[#FDFBF7] p-5 space-y-3">
          <h3 className="ci-display text-[17px] font-semibold text-[#302E29]">
            Modality Distribution (Chara · Sthira · Dwiswabhava)
          </h3>
          <div className="space-y-2.5">
            {modalityCounts.map((mc) => {
              const pct = placementRows.length > 0 ? Math.round((mc.members.length / placementRows.length) * 100) : 0;
              return (
                <div key={mc.label} className="space-y-1">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-medium text-[#302E29]">{mc.label}</span>
                    <span className="font-['DM_Sans','Plus_Jakarta_Sans',sans-serif] tabular-nums text-[#716B60] whitespace-nowrap shrink-0">
                      {mc.members.length} / {placementRows.length} ({pct}%)
                    </span>
                  </div>
                  <div className="h-2 w-full rounded-full bg-[#EBE5DA] overflow-hidden">
                    <div
                      className="h-full rounded-full bg-[#718B9B]"
                      style={{ width: `${Math.max(mc.members.length > 0 ? 6 : 0, pct)}%` }}
                    />
                  </div>
                  {mc.members.length > 0 && (
                    <div className="flex flex-wrap gap-1 pt-0.5">
                      {mc.members.map((m) => (
                        <button
                          key={String(m.entityRef)}
                          type="button"
                          onClick={() => onInspectEntity(String(m.entityRef))}
                          className="rounded-md border border-[#DED6C8] bg-[#F7F4EE] px-2 py-0.5 text-[10.5px] text-[#302E29] hover:border-[#A68B5E] cursor-pointer"
                        >
                          {String(m.shortName)} ({formatShortSign(m.sign)})
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* Hemisphere, Angularity & Chart Sect Summary */}
      {Object.keys(asRec(structuralData.chartStructureProfile)).length > 0 && (() => {
        const sp = asRec(structuralData.chartStructureProfile);
        const ang = asRec(sp.angularity);
        const hemi = asRec(sp.hemispheres);
        const sect = asRec(sp.sect);
        const kendraRec = asRec(ang.kendra);
        const panaparaRec = asRec(ang.panapara);
        const apoklimaRec = asRec(ang.apoklima);
        const eastRec = asRec(hemi.easternH10ToH3);
        const westRec = asRec(hemi.westernH4ToH9);
        const lowerRec = asRec(hemi.lowerHorizonH1ToH6);
        const upperRec = asRec(hemi.upperHorizonH7ToH12);
        const kendraCount = Number(kendraRec.count ?? ang.kendraCount ?? 0);
        const panaparaCount = Number(panaparaRec.count ?? ang.panapharaCount ?? 0);
        const apoklimaCount = Number(apoklimaRec.count ?? ang.apoklimaCount ?? 0);
        const eastCount = Number(eastRec.count ?? hemi.easternCount ?? 0);
        const westCount = Number(westRec.count ?? hemi.westernCount ?? 0);
        const lowerCount = Number(lowerRec.count ?? hemi.northernCount ?? 0);
        const upperCount = Number(upperRec.count ?? hemi.southernCount ?? 0);
        const diurnalPlanets = asArr<string>(sect.diurnalPlanets);
        const nocturnalPlanets = asArr<string>(sect.nocturnalPlanets);
        return (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs">
            <div className="rounded-3xl border border-[#DED6C8] bg-[#FDFBF7] p-5 space-y-2.5">
              <div className="flex items-center justify-between gap-2">
                <p className="text-[11px] uppercase tracking-wider text-[#A68B5E] font-semibold">
                  Angular Emphasis
                </p>
                <button
                  type="button"
                  onClick={() => onNavigateView('ascendant', 'ascendant-profile')}
                  className="text-[11px] font-medium text-[#A68B5E] hover:text-[#302E29] cursor-pointer"
                >
                  Ascendant Profile →
                </button>
              </div>
              <div className="space-y-1.5 font-['JetBrains_Mono',monospace] tabular-nums">
                <p className="flex justify-between">
                  <span className="font-sans text-[#716B60]">Kendra (1,4,7,10):</span>
                  <strong className="text-[#302E29]">
                    {kendraCount} {asArr<string>(kendraRec.planets).length > 0 ? `(${asArr<string>(kendraRec.planets).join(', ')})` : ''}
                  </strong>
                </p>
                <p className="flex justify-between">
                  <span className="font-sans text-[#716B60]">Panapara (2,5,8,11):</span>
                  <strong className="text-[#302E29]">
                    {panaparaCount} {asArr<string>(panaparaRec.planets).length > 0 ? `(${asArr<string>(panaparaRec.planets).join(', ')})` : ''}
                  </strong>
                </p>
                <p className="flex justify-between">
                  <span className="font-sans text-[#716B60]">Apoklima (3,6,9,12):</span>
                  <strong className="text-[#302E29]">
                    {apoklimaCount} {asArr<string>(apoklimaRec.planets).length > 0 ? `(${asArr<string>(apoklimaRec.planets).join(', ')})` : ''}
                  </strong>
                </p>
              </div>
            </div>

            <div className="rounded-3xl border border-[#DED6C8] bg-[#FDFBF7] p-5 space-y-2.5">
              <p className="text-[11px] uppercase tracking-wider text-[#A68B5E] font-semibold">
                Hemisphere Distribution
              </p>
              <div className="space-y-1.5 font-['JetBrains_Mono',monospace] tabular-nums">
                <p className="flex justify-between">
                  <span className="font-sans text-[#716B60]">Eastern (H10–H3) / Western (H4–H9):</span>
                  <strong className="text-[#302E29]">
                    {eastCount} / {westCount}
                  </strong>
                </p>
                <p className="flex justify-between">
                  <span className="font-sans text-[#716B60]">Lower (H1–H6) / Upper (H7–H12):</span>
                  <strong className="text-[#302E29]">
                    {lowerCount} / {upperCount}
                  </strong>
                </p>
              </div>
            </div>

            <div className="rounded-3xl border border-[#DED6C8] bg-[#FDFBF7] p-5 space-y-2">
              <p className="text-[11px] uppercase tracking-wider text-[#A68B5E] font-semibold">
                Diurnal / Nocturnal Sect
              </p>
              <p className="ci-display text-[17px] font-semibold text-[#302E29] capitalize">
                {humanize(sect.chartSect || 'evaluated')}
              </p>
              <p className="text-[#716B60]">
                Sun in House {String(sect.sunHouse ?? '—')} · Diurnal:{' '}
                {diurnalPlanets.length > 0 ? diurnalPlanets.join(', ') : 'Sun, Jupiter, Saturn'} · Nocturnal:{' '}
                {nocturnalPlanets.length > 0 ? nocturnalPlanets.join(', ') : 'Moon, Venus, Mars'}
              </p>
            </div>
          </div>
        );
      })()}

      {/* 12-Rashi Governance Grid */}
      <div className="rounded-3xl border border-[#DED6C8] bg-[#FDFBF7] p-5 space-y-3 text-xs">
        <h3 className="ci-display text-[17px] font-semibold text-[#302E29]">
          Twelve Rashis — Sign Lords & Natal Occupancy
        </h3>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          {ZODIAC_SIGNS.map((sign) => {
            const occupants = placementRows.filter(
              (r) => String(r.sign).toLowerCase() === sign.name.toLowerCase()
            );
            return (
              <div
                key={sign.name}
                className={`rounded-2xl border p-3.5 space-y-2 ${
                  occupants.length > 0
                    ? 'border-[#A68B5E]/45 bg-[#F7F4EE]'
                    : 'border-[#DED6C8] bg-[#FDFBF7]'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="ci-display text-[14px] font-semibold text-[#302E29] min-w-0 flex-1 truncate">
                    {sign.name}
                  </span>
                  <span className="text-[10.5px] text-[#716B60] whitespace-nowrap shrink-0">
                    {sign.element} · {sign.modality}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => onInspectEntity(`planet:${sign.lord}`)}
                  className="text-[11px] text-[#A68B5E] hover:text-[#302E29] cursor-pointer"
                >
                  Lord: {GRAHA_SYMBOLS[sign.lord] || ''} {sign.lord} ↗
                </button>
                <div className="flex flex-wrap gap-1 pt-0.5">
                  {occupants.length === 0 ? (
                    <span className="text-[11px] text-[#716B60]/75">Unoccupied</span>
                  ) : (
                    occupants.map((occ) => (
                      <button
                        key={String(occ.entityRef)}
                        type="button"
                        onClick={() => onInspectEntity(String(occ.entityRef))}
                        className="inline-flex items-center gap-1 rounded-md border border-[#DED6C8] bg-[#FDFBF7] px-2 py-0.5 text-[11px] font-medium text-[#302E29] hover:border-[#A68B5E] cursor-pointer"
                      >
                        <span>{String(occ.shortName)}</span>
                        <span className="font-['DM_Sans','Plus_Jakarta_Sans',sans-serif] tabular-nums text-[10px] text-[#716B60]">
                          {String(occ.dms)}
                        </span>
                      </button>
                    ))
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};

export default SignsNakshatrasWorkspace;
