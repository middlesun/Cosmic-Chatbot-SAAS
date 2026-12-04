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
  const { getCachedSlice, loadSlice, houseFrame } = useIntelligence();

  const isBoundaryView = activeDestId === 'degree-boundary-analysis';

  useEffect(() => {
    if (!getCachedSlice('planets')) {
      void loadSlice('planets');
    }
    if (!isBoundaryView && !getCachedSlice('ascendant')) {
      void loadSlice('ascendant');
    }
    if (!getCachedSlice('structural')) {
      void loadSlice('structural');
    }
    if (!getCachedSlice('dependability')) {
      void loadSlice('dependability');
    }
  }, [getCachedSlice, isBoundaryView, loadSlice]);

  const planetsData = asRec(getCachedSlice('planets')?.data);
  const structuralData = asRec(getCachedSlice('structural')?.data);
  const depData = asRec(getCachedSlice('dependability')?.data);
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

  interface BoundaryAuditRow extends AnyRec {
    entityRef: string;
    name: string;
    shortName: string;
    sign: string;
    degreeInSign: number | null;
    dms: string;
    nakshatra: string;
    pada: string | number;
    nearestEdge: number | null;
    nearestSide: string | null;
    sandhiFlag: boolean;
    gandantaZone: boolean;
    depMargin: number | null;
    depBound: number | null;
    depBoundaryLabel: string | null;
    status: string;
  }

  // Compute unified boundary rows across all views (for Sandhi / Gandanta Boundary Strip)
  const boundaryAuditRows = useMemo<BoundaryAuditRow[]>(() => {
    const rawMap = asRec(depData.boundarySensitivityMap);
    const mapPayload = asRec(rawMap.boundarySensitivityMap);
    const depEntries = asArr(mapPayload.entries ?? rawMap.entries ?? rawMap.scenarios);
    const depByEntity = new Map<string, AnyRec>();
    for (const entry of depEntries) {
      const key = String(entry.entityId || entry.subject || '').toLowerCase();
      if (key) depByEntity.set(key, entry);
    }

    return placementRows.map((row) => {
      const deg = asNum(row.degreeInSign);
      const sign = String(row.sign || '—');
      const distLow = deg !== null ? deg : null;
      const distHigh = deg !== null ? 30 - deg : null;
      const nearestEdge =
        distLow !== null && distHigh !== null ? Math.min(distLow, distHigh) : null;
      const nearestSide =
        distLow !== null && distHigh !== null ? (distLow <= distHigh ? 'start' : 'end') : null;
      const sandhiFlag = nearestEdge !== null && nearestEdge < 1.5;
      const gandantaZone =
        Boolean(row.isGandanta) ||
        (deg !== null &&
          ((isWaterSign(sign) && deg >= 26.67) || (isFireSign(sign) && deg <= 3.33)));

      const depMatch =
        depByEntity.get(String(row.entityRef).toLowerCase()) ||
        depByEntity.get(String(row.shortName).toLowerCase());
      const depMargin = asNum(depMatch?.boundaryMarginDeg);
      const depBound = asNum(depMatch?.uncertaintyBoundDeg);

      return {
        ...row,
        entityRef: String(row.entityRef || `planet:${String(row.shortName || row.name || '')}`),
        name: String(row.name || row.shortName || 'Body'),
        shortName: String(row.shortName || row.name || 'Body'),
        sign,
        degreeInSign: deg,
        dms: String(row.dms || '—'),
        nakshatra: String(row.nakshatra || '—'),
        pada: (row.pada as string | number) ?? '—',
        nearestEdge,
        nearestSide,
        sandhiFlag,
        gandantaZone,
        depMargin,
        depBound,
        depBoundaryLabel: depMatch?.boundaryLabel ? String(depMatch.boundaryLabel) : null,
        status: gandantaZone
          ? 'gandanta_junction'
          : sandhiFlag
          ? 'rashi_sandhi'
          : nearestEdge !== null && nearestEdge < 3.5
          ? 'caution_zone'
          : 'clear_interior',
      };
    });
  }, [depData.boundarySensitivityMap, placementRows]);

  const sortedByTightestBoundary = useMemo(() => {
    return [...boundaryAuditRows].sort((a, b) => {
      const da = asNum(a.nearestEdge) ?? 99;
      const db = asNum(b.nearestEdge) ?? 99;
      return da - db;
    });
  }, [boundaryAuditRows]);

  const sensitiveBoundaryCount = useMemo(
    () => boundaryAuditRows.filter((r) => r.sandhiFlag || r.gandantaZone).length,
    [boundaryAuditRows]
  );

  const quickNav = (
    <CategoryQuickTabs
      items={SIGNS_TABS}
      activeViewId={activeDestId}
      onNavigateView={onNavigateView}
    />
  );

  // Visual 0°–30° Sandhi / Gandanta Boundary Sensitivity Strip
  const renderBoundarySensitivityStrip = (maxItems?: number) => {
    const items = maxItems ? sortedByTightestBoundary.slice(0, maxItems) : sortedByTightestBoundary;
    return (
      <div className="rounded-3xl border border-[#DED6C8] bg-[#FDFBF7] p-5 space-y-4 text-xs">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="min-w-0 flex-1 space-y-1">
            <div className="flex items-center gap-2">
              <Compass className="h-4 w-4 text-[#A68B5E] shrink-0" />
              <h3 className="ci-display text-[17px] font-semibold text-[#302E29]">
                <JyotishTerm term="Sandhi">Sandhi</JyotishTerm> &amp;{' '}
                <JyotishTerm term="Gandanta">Gandanta</JyotishTerm> Boundary Sensitivity Strip
              </h3>
            </div>
            <p className="text-[#716B60] leading-relaxed">
              Sign-edge margins across the <span className="font-['Plus_Jakarta_Sans',sans-serif] tabular-nums tabular-nums text-[#302E29]">00°00′–30°00′</span>{' '}
              Rashi arc. Shaded edge zones mark Rashi Sandhi (<span className="font-['Plus_Jakarta_Sans',sans-serif] tabular-nums tabular-nums">&lt;1.50°</span>) and Water–Fire Gandanta junctions (<span className="font-['Plus_Jakarta_Sans',sans-serif] tabular-nums tabular-nums">3.33°</span>).
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-3 shrink-0">
            <span className="font-['Plus_Jakarta_Sans',sans-serif] tabular-nums tabular-nums text-[11px] font-semibold text-[#302E29]">
              {sensitiveBoundaryCount} edge {sensitiveBoundaryCount === 1 ? 'flag' : 'flags'}
            </span>
            {maxItems && (
              <button
                type="button"
                onClick={() => onNavigateView('signs-nakshatras', 'degree-boundary-analysis')}
                className="inline-flex items-center gap-1 rounded-xl border border-[#DED6C8] bg-[#F7F4EE] px-3 py-1.5 text-[11px] font-medium text-[#302E29] hover:border-[#A68B5E] cursor-pointer whitespace-nowrap shrink-0"
              >
                <span>Full Degree Audit</span>
                <ArrowUpRight className="h-3 w-3 text-[#A68B5E]" />
              </button>
            )}
          </div>
        </div>

        <div className="space-y-2">
          {items.map((row) => {
            const deg = asNum(row.degreeInSign);
            const pct = deg !== null ? Math.max(1.5, Math.min(98.5, (deg / 30) * 100)) : 50;
            const edge = asNum(row.nearestEdge);
            const isAlert = row.gandantaZone || row.sandhiFlag;
            const isCaution = !isAlert && edge !== null && edge < 3.5;
            const markerColor = isAlert
              ? 'bg-[#7A3E36]'
              : isCaution
              ? 'bg-[#A68B5E]'
              : 'bg-[#2D6A4F]';
            const statusText = row.gandantaZone
              ? 'Gandanta Zone'
              : row.sandhiFlag
              ? 'Rashi Sandhi'
              : isCaution
              ? 'Near Edge'
              : 'Clear Interior';
            const statusColor = isAlert
              ? 'text-[#7A3E36]'
              : isCaution
              ? 'text-[#8B6B2E]'
              : 'text-[#2D6A4F]';

            return (
              <button
                key={String(row.entityRef)}
                type="button"
                onClick={() => onInspectEntity(String(row.entityRef))}
                className="w-full rounded-2xl border border-[#DED6C8]/80 bg-[#F7F4EE]/75 px-3.5 py-2.5 text-left hover:border-[#A68B5E] transition-colors cursor-pointer"
              >
                <div className="grid grid-cols-1 md:grid-cols-[185px_1fr_170px] items-center gap-2.5">
                  <div className="flex items-center justify-between md:justify-start gap-2 min-w-0">
                    <span className="font-semibold text-[#302E29] truncate">
                      {GRAHA_SYMBOLS[String(row.shortName)] || ''} {String(row.shortName)}
                    </span>
                    <span className="font-['Plus_Jakarta_Sans',sans-serif] tabular-nums tabular-nums text-[11px] text-[#5C5449] shrink-0">
                      {formatShortSign(row.sign)} {String(row.dms)}
                    </span>
                  </div>

                  {/* 0°–30° Visual Arc Strip */}
                  <div className="relative h-4 flex items-center">
                    <div className="relative h-2 w-full rounded-full bg-[#EAE3D7] overflow-hidden">
                      {/* Left Sandhi / Gandanta Zone */}
                      <div
                        className={`absolute inset-y-0 left-0 ${
                          isFireSign(String(row.sign)) ? 'bg-[#7A3E36]/20 w-[11.1%]' : 'bg-[#A68B5E]/25 w-[5%]'
                        }`}
                      />
                      {/* Right Sandhi / Gandanta Zone */}
                      <div
                        className={`absolute inset-y-0 right-0 ${
                          isWaterSign(String(row.sign)) ? 'bg-[#7A3E36]/20 w-[11.1%]' : 'bg-[#A68B5E]/25 w-[5%]'
                        }`}
                      />
                    </div>
                    {deg !== null && (
                      <span
                        className={`absolute top-1/2 -translate-y-1/2 -translate-x-1/2 h-3 w-3 rounded-full border-2 border-[#FDFBF7] shadow-xs ${markerColor}`}
                        style={{ left: `${pct}%` }}
                      />
                    )}
                  </div>

                  <div className="flex items-center justify-between md:justify-end gap-2.5 shrink-0">
                    <span className={`text-[11px] font-medium ${statusColor}`}>{statusText}</span>
                    <span className="font-['Plus_Jakarta_Sans',sans-serif] tabular-nums tabular-nums text-[11px] font-semibold text-[#302E29]">
                      {edge !== null ? `${edge.toFixed(2)}°` : '—'}
                    </span>
                    <ArrowUpRight className="h-3 w-3 text-[#A68B5E]" />
                  </div>
                </div>
                {row.depBoundaryLabel && row.depMargin !== null && (
                  <p className="mt-1 text-[10.5px] text-[#716B60] font-['Plus_Jakarta_Sans',sans-serif] tabular-nums tabular-nums">
                    {row.depBoundaryLabel} · effective margin {row.depMargin.toFixed(2)}°
                    {row.depBound !== null ? ` (±${row.depBound.toFixed(2)}° uncertainty)` : ''}
                  </p>
                )}
              </button>
            );
          })}
        </div>
      </div>
    );
  };

  // ── 3. DEGREE & BOUNDARY ANALYSIS ────────────────────────────────────────────
  if (isBoundaryView) {
    const boundaryDistances = asArr(asRec(ascData.positionalCondition).boundaryDistances);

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
          <span className="font-['Plus_Jakarta_Sans',sans-serif] tabular-nums tabular-nums">
            {formatShortSign(r.sign)} {String(r.dms)}
          </span>
        ),
      },
      {
        key: 'nakshatra',
        label: 'Nakshatra · Pada',
        render: (r) => (
          <span>
            {String(r.nakshatra)} ·{' '}
            <span className="font-['Plus_Jakarta_Sans',sans-serif] tabular-nums tabular-nums">P{String(r.pada)}</span>
          </span>
        ),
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
              className={`font-['Plus_Jakarta_Sans',sans-serif] tabular-nums tabular-nums font-semibold ${
                e < 1.5 ? 'text-[#7A3E36]' : e < 3.5 ? 'text-[#8B6B2E]' : 'text-[#2D6A4F]'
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
          if (r.status === 'caution_zone') {
            return <span className="text-[#8B6B2E] font-medium">Near Sign Edge</span>;
          }
          return <span className="text-[#2D6A4F] font-medium">✓ Clear Interior</span>;
        },
      },
    ];

    return (
      <div className="space-y-5">
        {quickNav}
        <ComparativeMatrixArchetype
          metadata={[
            { label: 'Bodies Audited', value: String(boundaryAuditRows.length), mono: true },
            {
              label: 'Sandhi / Gandanta Flags',
              value: String(sensitiveBoundaryCount),
              mono: true,
              tone: sensitiveBoundaryCount > 0 ? 'mixed' : 'support',
            },
            {
              label: 'Tightest Edge Margin',
              value:
                sortedByTightestBoundary[0]?.nearestEdge !== null &&
                sortedByTightestBoundary[0]?.nearestEdge !== undefined
                  ? `${Number(sortedByTightestBoundary[0].nearestEdge).toFixed(2)}° (${String(
                      sortedByTightestBoundary[0].shortName
                    )})`
                  : '—',
              mono: true,
            },
          ]}
        >
          {renderBoundarySensitivityStrip()}

          <div className="rounded-3xl border border-[#DED6C8] bg-[#FDFBF7] p-5 space-y-3 text-xs">
            <div className="flex items-center gap-2">
              <Compass className="h-4 w-4 text-[#A68B5E]" />
              <h3 className="ci-display text-[17px] font-semibold text-[#302E29]">
                Ascendant Cusp &amp; Junction Margins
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
                        className={`font-['Plus_Jakarta_Sans',sans-serif] tabular-nums tabular-nums text-sm font-semibold ${
                          isWatch ? 'text-[#7A3E36]' : 'text-[#2D6A4F]'
                        }`}
                      >
                        {dist !== null ? `${dist.toFixed(2)}°` : '—'}
                      </p>
                      <p className="font-['Plus_Jakarta_Sans',sans-serif] tabular-nums tabular-nums text-[11px] text-[#716B60]">
                        {margin !== null ? `Margin: ${margin.toFixed(2)}°` : humanize(bd.stabilityAssessment)}
                      </p>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          <AnalyticalDataGrid
            rows={sortedByTightestBoundary}
            columns={cols}
            getRowKey={(r) => String(r.entityRef)}
            onRowClick={(r) => onInspectEntity(String(r.entityRef))}
            caption="Sorted by tightest sign-edge margin. Click any row to inspect full boundary sensitivity and positional lineage."
          />
        </ComparativeMatrixArchetype>
      </div>
    );
  }

  // ── 2. NAKSHATRA DISTRIBUTION ────────────────────────────────────────────────
  if (activeDestId === 'nakshatra-distribution') {
    const moonRow = placementRows.find((r) => r.name === 'Moon');
    const byLord = new Map<string, AnyRec[]>();
    const byPada = new Map<number, AnyRec[]>([
      [1, []],
      [2, []],
      [3, []],
      [4, []],
    ]);
    for (const r of placementRows) {
      const lord = String(r.nakshatraLord || 'Unknown');
      const list = byLord.get(lord) || [];
      list.push(r);
      byLord.set(lord, list);
      const padaNum = asNum(r.pada);
      if (padaNum && byPada.has(padaNum)) {
        byPada.get(padaNum)!.push(r);
      }
    }

    const padaDescriptions: Record<number, string> = {
      1: 'Dharma · Initiative & Identity',
      2: 'Artha · Material Anchoring',
      3: 'Kama · Curiosity & Exchange',
      4: 'Moksha · Depth & Synthesis',
    };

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
          <span className="font-['Plus_Jakarta_Sans',sans-serif] tabular-nums tabular-nums">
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
          <span className="font-['Plus_Jakarta_Sans',sans-serif] tabular-nums tabular-nums text-[#716B60]">
            {formatShortSign(r.sign)} · H{String(r.house ?? '—')} ({String(r.dms)})
          </span>
        ),
      },
    ];

    return (
      <div className="space-y-5">
        {quickNav}

        {moonRow && (
          <section className="rounded-3xl bg-gradient-to-br from-[#41372E] to-[#4E4237] p-5 sm:p-6 text-[#F4EFE6] flex flex-wrap items-center justify-between gap-4">
            <div className="space-y-1 min-w-0 flex-1">
              <p className="text-[11px] uppercase tracking-wider text-[#B8965A]">
                <JyotishTerm term="Nakshatra">Janma Nakshatra</JyotishTerm> · Lunar Mansion &amp; Vimshottari Starting Clock
              </p>
              <h2 className="ci-display text-2xl sm:text-3xl font-semibold leading-tight">
                {String(moonRow.nakshatra)} · Pada {String(moonRow.pada)}
              </h2>
              <p className="font-['Plus_Jakarta_Sans',sans-serif] tabular-nums tabular-nums text-xs text-[#F4EFE6]/75">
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

        {/* Pada Quarter Distribution */}
        <div className="rounded-3xl border border-[#DED6C8] bg-[#FDFBF7] p-5 space-y-3 text-xs">
          <h3 className="ci-display text-[17px] font-semibold text-[#302E29]">
            Navamsa Pada Quarter Distribution (P1–P4)
          </h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            {([1, 2, 3, 4] as const).map((pNum) => {
              const members = byPada.get(pNum) || [];
              return (
                <div key={pNum} className="rounded-2xl bg-[#F7F4EE] p-3.5 space-y-1.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-semibold text-[#302E29]">Pada {pNum}</span>
                    <span className="font-['Plus_Jakarta_Sans',sans-serif] tabular-nums tabular-nums text-[11px] font-semibold text-[#A68B5E]">
                      {members.length}
                    </span>
                  </div>
                  <p className="text-[11px] text-[#716B60]">{padaDescriptions[pNum]}</p>
                  <div className="flex flex-wrap gap-x-2.5 gap-y-1 pt-0.5">
                    {members.length === 0 ? (
                      <span className="text-[11px] text-[#8B8275]">None</span>
                    ) : (
                      members.map((m) => (
                        <button
                          key={String(m.entityRef)}
                          type="button"
                          onClick={() => onInspectEntity(String(m.entityRef))}
                          className="text-[11px] font-medium text-[#302E29] underline decoration-[#DED6C8] underline-offset-2 hover:text-[#A68B5E] cursor-pointer"
                        >
                          {String(m.shortName)}
                        </button>
                      ))
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>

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
                    <span className="font-['Plus_Jakarta_Sans',sans-serif] tabular-nums tabular-nums text-[11px] text-[#A68B5E] whitespace-nowrap shrink-0">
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

  // Merge structural.chartStructureProfile with deterministic placement fallback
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

  const classicalRows = placementRows.filter((r) => r.kind !== 'anchor');
  const fallbackKendra = classicalRows
    .filter((r) => [1, 4, 7, 10].includes(Number(r.house)))
    .map((r) => String(r.shortName));
  const fallbackPanapara = classicalRows
    .filter((r) => [2, 5, 8, 11].includes(Number(r.house)))
    .map((r) => String(r.shortName));
  const fallbackApoklima = classicalRows
    .filter((r) => [3, 6, 9, 12].includes(Number(r.house)))
    .map((r) => String(r.shortName));

  const kendraPlanets =
    asArr<string>(kendraRec.planets).length > 0 ? asArr<string>(kendraRec.planets) : fallbackKendra;
  const panaparaPlanets =
    asArr<string>(panaparaRec.planets).length > 0 ? asArr<string>(panaparaRec.planets) : fallbackPanapara;
  const apoklimaPlanets =
    asArr<string>(apoklimaRec.planets).length > 0 ? asArr<string>(apoklimaRec.planets) : fallbackApoklima;

  const kendraCount = Number(kendraRec.count ?? ang.kendraCount ?? kendraPlanets.length);
  const panaparaCount = Number(panaparaRec.count ?? ang.panapharaCount ?? panaparaPlanets.length);
  const apoklimaCount = Number(apoklimaRec.count ?? ang.apoklimaCount ?? apoklimaPlanets.length);

  const eastCount = Number(
    eastRec.count ??
      hemi.easternCount ??
      classicalRows.filter((r) => [10, 11, 12, 1, 2, 3].includes(Number(r.house))).length
  );
  const westCount = Number(
    westRec.count ??
      hemi.westernCount ??
      classicalRows.filter((r) => [4, 5, 6, 7, 8, 9].includes(Number(r.house))).length
  );
  const lowerCount = Number(
    lowerRec.count ??
      hemi.northernCount ??
      classicalRows.filter((r) => Number(r.house) >= 1 && Number(r.house) <= 6).length
  );
  const upperCount = Number(
    upperRec.count ??
      hemi.southernCount ??
      classicalRows.filter((r) => Number(r.house) >= 7 && Number(r.house) <= 12).length
  );

  const sunRow = placementRows.find((r) => r.shortName === 'Sun');
  const sunHouseNum = asNum(sect.sunHouse ?? sunRow?.house);
  const computedSect =
    sect.chartSect ||
    (sunHouseNum !== null ? (sunHouseNum >= 7 ? 'diurnal_day_chart' : 'nocturnal_night_chart') : 'evaluated');
  const diurnalPlanets =
    asArr<string>(sect.diurnalPlanets).length > 0
      ? asArr<string>(sect.diurnalPlanets)
      : ['Sun', 'Jupiter', 'Saturn'];
  const nocturnalPlanets =
    asArr<string>(sect.nocturnalPlanets).length > 0
      ? asArr<string>(sect.nocturnalPlanets)
      : ['Moon', 'Venus', 'Mars'];

  return (
    <div className="space-y-5">
      {quickNav}

      {houseFrame !== 'whole_sign' && (
        <div className="rounded-2xl border border-[#DED6C8] bg-[#F1ECE3]/70 px-4 py-2.5 text-xs text-[#5C5449]">
          <strong className="text-[#3D3830]">Sign-Frame Canonical:</strong> Sidereal Rashis, planetary degrees, Nakshatra padas, and 12-sign lords remain Rashi-canonical, while house placements (H1–H12) and hemisphere counts reflect the active {humanize(houseFrame)} frame.
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 text-xs">
        <div className="rounded-3xl border border-[#DED6C8] bg-[#FDFBF7] p-5 space-y-3">
          <h3 className="ci-display text-[17px] font-semibold text-[#302E29]">
            Elemental Balance (Tattva Distribution)
          </h3>
          <div className="space-y-2.5">
            {elementCounts.map((ec) => {
              const pct =
                placementRows.length > 0 ? Math.round((ec.members.length / placementRows.length) * 100) : 0;
              return (
                <div key={ec.label} className="space-y-1">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-medium text-[#302E29]">{ec.label}</span>
                    <span className="font-['Plus_Jakarta_Sans',sans-serif] tabular-nums tabular-nums text-[#716B60] whitespace-nowrap shrink-0">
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
                    <div className="flex flex-wrap gap-x-2.5 gap-y-1 pt-0.5">
                      {ec.members.map((m) => (
                        <button
                          key={String(m.entityRef)}
                          type="button"
                          onClick={() => onInspectEntity(String(m.entityRef))}
                          className="text-[11px] text-[#302E29] underline decoration-[#DED6C8] underline-offset-2 hover:text-[#A68B5E] cursor-pointer"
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
              const pct =
                placementRows.length > 0 ? Math.round((mc.members.length / placementRows.length) * 100) : 0;
              return (
                <div key={mc.label} className="space-y-1">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-medium text-[#302E29]">{mc.label}</span>
                    <span className="font-['Plus_Jakarta_Sans',sans-serif] tabular-nums tabular-nums text-[#716B60] whitespace-nowrap shrink-0">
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
                    <div className="flex flex-wrap gap-x-2.5 gap-y-1 pt-0.5">
                      {mc.members.map((m) => (
                        <button
                          key={String(m.entityRef)}
                          type="button"
                          onClick={() => onInspectEntity(String(m.entityRef))}
                          className="text-[11px] text-[#302E29] underline decoration-[#DED6C8] underline-offset-2 hover:text-[#A68B5E] cursor-pointer"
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

      {/* Hemisphere, Angularity & Planetary Sect Balance */}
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
          <div className="space-y-1.5 font-['Plus_Jakarta_Sans',sans-serif] tabular-nums tabular-nums">
            <p className="flex justify-between gap-2">
              <span className="font-sans text-[#716B60]">Kendra (1,4,7,10):</span>
              <strong className="text-[#302E29] text-right">
                {kendraCount} {kendraPlanets.length > 0 ? `(${kendraPlanets.join(', ')})` : ''}
              </strong>
            </p>
            <p className="flex justify-between gap-2">
              <span className="font-sans text-[#716B60]">Panapara (2,5,8,11):</span>
              <strong className="text-[#302E29] text-right">
                {panaparaCount} {panaparaPlanets.length > 0 ? `(${panaparaPlanets.join(', ')})` : ''}
              </strong>
            </p>
            <p className="flex justify-between gap-2">
              <span className="font-sans text-[#716B60]">Apoklima (3,6,9,12):</span>
              <strong className="text-[#302E29] text-right">
                {apoklimaCount} {apoklimaPlanets.length > 0 ? `(${apoklimaPlanets.join(', ')})` : ''}
              </strong>
            </p>
          </div>
        </div>

        <div className="rounded-3xl border border-[#DED6C8] bg-[#FDFBF7] p-5 space-y-2.5">
          <p className="text-[11px] uppercase tracking-wider text-[#A68B5E] font-semibold">
            Hemisphere Distribution
          </p>
          <div className="space-y-2.5 font-['Plus_Jakarta_Sans',sans-serif] tabular-nums tabular-nums">
            <div>
              <div className="flex justify-between gap-2 mb-1">
                <span className="font-sans text-[#716B60]">Eastern (H10–H3) / Western (H4–H9):</span>
                <strong className="text-[#302E29]">
                  {eastCount} / {westCount}
                </strong>
              </div>
              <div className="h-1.5 w-full rounded-full bg-[#EBE5DA] overflow-hidden flex">
                <div
                  className="h-full bg-[#2D6A4F]"
                  style={{
                    width: `${eastCount + westCount > 0 ? Math.round((eastCount / (eastCount + westCount)) * 100) : 50}%`,
                  }}
                />
              </div>
            </div>
            <div>
              <div className="flex justify-between gap-2 mb-1">
                <span className="font-sans text-[#716B60]">Lower (H1–H6) / Upper (H7–H12):</span>
                <strong className="text-[#302E29]">
                  {lowerCount} / {upperCount}
                </strong>
              </div>
              <div className="h-1.5 w-full rounded-full bg-[#EBE5DA] overflow-hidden flex">
                <div
                  className="h-full bg-[#A68B5E]"
                  style={{
                    width: `${lowerCount + upperCount > 0 ? Math.round((lowerCount / (lowerCount + upperCount)) * 100) : 50}%`,
                  }}
                />
              </div>
            </div>
          </div>
        </div>

        <div className="rounded-3xl border border-[#DED6C8] bg-[#FDFBF7] p-5 space-y-2">
          <p className="text-[11px] uppercase tracking-wider text-[#A68B5E] font-semibold">
            Planetary Sect Balance
          </p>
          <p className="ci-display text-[17px] font-semibold text-[#302E29] capitalize">
            {humanize(computedSect)}
          </p>
          <p className="text-[#716B60] leading-relaxed">
            Sun in House{' '}
            <span className="font-['Plus_Jakarta_Sans',sans-serif] tabular-nums tabular-nums text-[#302E29] font-medium">
              {sunHouseNum !== null ? sunHouseNum : '—'}
            </span>{' '}
            · Diurnal: {diurnalPlanets.join(', ')} · Nocturnal: {nocturnalPlanets.join(', ')}
          </p>
        </div>
      </div>

      {/* Sandhi / Gandanta Boundary Sensitivity Strip Summary */}
      {renderBoundarySensitivityStrip(4)}

      {/* 12-Rashi Governance Grid */}
      <div className="rounded-3xl border border-[#DED6C8] bg-[#FDFBF7] p-5 space-y-3 text-xs">
        <h3 className="ci-display text-[17px] font-semibold text-[#302E29]">
          Twelve Rashis — Sign Lords &amp; Natal Occupancy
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
                <div className="flex flex-wrap gap-1.5 pt-0.5">
                  {occupants.length === 0 ? (
                    <span className="text-[11px] text-[#716B60]/75">Unoccupied</span>
                  ) : (
                    occupants.map((occ) => (
                      <button
                        key={String(occ.entityRef)}
                        type="button"
                        onClick={() => onInspectEntity(String(occ.entityRef))}
                        className="inline-flex items-center gap-1 rounded-lg border border-[#DED6C8] bg-[#FDFBF7] px-2 py-0.5 text-[11px] font-medium text-[#302E29] hover:border-[#A68B5E] cursor-pointer"
                      >
                        <span>{String(occ.shortName)}</span>
                        <span className="font-['Plus_Jakarta_Sans',sans-serif] tabular-nums tabular-nums text-[10px] text-[#716B60]">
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
