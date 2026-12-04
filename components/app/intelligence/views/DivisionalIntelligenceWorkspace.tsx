import React, { useEffect, useMemo, useState } from 'react';
import { ArrowUpRight, Layers, ShieldAlert } from 'lucide-react';
import AnalyticalDataGrid, { BlockedCellValue, type AnalyticalGridColumn } from '../AnalyticalDataGrid';
import AvailabilityStateBadge from '../AvailabilityStateBadge';
import DualChannelComparator from '../DualChannelComparator';
import { useIntelligence } from '../IntelligenceContext';
import { ComparativeMatrixArchetype } from '../PageArchetypeShells';
import { humanizeCopyText } from '../humanizeIntelligence';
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
  GRAHA_SYMBOLS,
  humanize,
  JyotishTerm,
  SHODASHVARGA_CATALOG,
  type AnyRec,
} from './sharedHelpers';

export interface DivisionalIntelligenceWorkspaceProps {
  destination?: IntelligenceViewDef;
  data: AnyRec;
  onInspectEntity: (ref: string) => void;
  onNavigateView: (pillar: ChartIntelligencePillarId, view: ChartIntelligenceViewId) => void;
}

const DIVISIONAL_TABS: Array<{
  pillar: ChartIntelligencePillarId;
  view: ChartIntelligenceViewId;
  label: string;
}> = [
  { pillar: 'divisional', view: 'cross-divisional-comparison', label: 'Divisional Charts & Vimshopaka' },
  { pillar: 'divisional', view: 'reinforcement-contradictions', label: 'Vargottama & Contrasts' },
];

type VimSchemeKey = 'shadvarga' | 'saptavargiya' | 'dashavargiya' | 'shodashavarga';

export const DivisionalIntelligenceWorkspace: React.FC<DivisionalIntelligenceWorkspaceProps> = ({
  destination,
  data,
  onInspectEntity,
  onNavigateView,
}) => {
  const activeDestId = destination?.id || 'divisional-overview';
  const { getCachedSlice, loadSlice, isLabMode } = useIntelligence();
  const [selectedScheme, setSelectedScheme] = useState<VimSchemeKey>('shodashavarga');

  const isConflictSlice = activeDestId === 'reinforcement-contradictions';

  useEffect(() => {
    if (isConflictSlice && !getCachedSlice('vargas')) {
      void loadSlice('vargas');
    }
  }, [getCachedSlice, isConflictSlice, loadSlice]);

  const vargasData = isConflictSlice ? asRec(getCachedSlice('vargas')?.data) : data;
  const comparisons = useMemo(() => asArr(vargasData.d1VsD9Comparisons), [vargasData.d1VsD9Comparisons]);
  const divisions = useMemo(() => asArr(vargasData.divisions), [vargasData.divisions]);
  const vimSummary = asRec(vargasData.vimshopakaSummary);
  const vimSchemes = asRec(vimSummary.schemes);

  const divisionsByCode = useMemo(() => {
    const map = new Map<string, AnyRec>();
    for (const d of divisions) {
      if (d.division) map.set(String(d.division).toUpperCase(), d);
    }
    return map;
  }, [divisions]);

  const returnedCount = asNum(vargasData.supportedCount) ?? divisions.length;

  const quickNav = (
    <CategoryQuickTabs
      items={DIVISIONAL_TABS}
      activeViewId={activeDestId}
      onNavigateView={onNavigateView}
    />
  );

  const vargaNotice = (
    <div className="rounded-2xl border border-[#DED6C8] bg-[#EBE5DA]/65 px-4 py-3 text-xs text-[#716B60] flex flex-wrap items-center justify-between gap-2.5">
      <div className="min-w-0 flex-1 leading-relaxed">
        <strong className="font-semibold text-[#302E29]">Varga Isolation & Honest Missingness:</strong>{' '}
        Divisional charts refine specific life pillars without erasing D1 constraints. Missing Shodashvarga charts remain explicitly uncomputed rather than coerced to zero.
      </div>
      <span className="font-['DM_Sans','Plus_Jakarta_Sans',sans-serif] tabular-nums text-[11px] font-medium text-[#302E29] whitespace-nowrap shrink-0">
        {returnedCount} / {SHODASHVARGA_CATALOG.length} charts available
      </span>
    </div>
  );

  const d1D9Columns: AnalyticalGridColumn<AnyRec>[] = [
    {
      key: 'planet',
      label: 'Planet',
      sticky: true,
      sortValue: (r) => String(r.planet),
      render: (r) => (
        <span className="font-medium text-[#302E29]">
          {GRAHA_SYMBOLS[String(r.planet)] || ''} {String(r.planet)}
          {Boolean(r.isVargottama) && (
            <span className="ml-1.5 text-[11px] font-semibold text-[#477D64]">
              ✓ Vargottama
            </span>
          )}
        </span>
      ),
    },
    {
      key: 'd1',
      label: 'D1 Rashi (Natal)',
      render: (r) => `${formatShortSign(r.d1Sign)} · ${String(r.d1Dignity || 'Neutral')}`,
    },
    {
      key: 'd9',
      label: 'D9 Navamsa (Inner)',
      render: (r) => `${formatShortSign(r.d9Sign)} · ${String(r.d9Dignity || 'Neutral')}`,
    },
    {
      key: 'd10',
      label: 'D10 Dashamsa',
      render: (r) => {
        const d10 = divisionsByCode.get('D10');
        if (!d10) return <BlockedCellValue label="Missing D10" />;
        const pl = asArr(d10.placements).find(
          (p) => String(p.name || p.planet) === String(r.planet)
        );
        return pl ? formatShortSign(pl.sign) : '—';
      },
    },
    {
      key: 'class',
      label: 'Congruence',
      sortValue: (r) => String(r.divisionalClassification || ''),
      render: (r) => {
        const cls = String(r.divisionalClassification || 'unavailable');
        const isSup = cls.includes('reinforc') || cls.includes('elevat') || cls.includes('support');
        const isCon = cls.includes('constraint') || cls.includes('contradict');
        return (
          <span
            className={`capitalize font-medium ${
              isSup ? 'text-[#477D64]' : isCon ? 'text-[#A65349]' : 'text-[#716B60]'
            }`}
          >
            {humanize(cls)}
          </span>
        );
      },
    },
    {
      key: 'vimshopaka',
      label: 'Vimshopaka',
      align: 'right',
      numeric: true,
      sortValue: (r) => asNum(r.vimshopakaRatio),
      render: (r) => {
        const ratio = asNum(r.vimshopakaRatio);
        if (ratio === null) return <BlockedCellValue />;
        return (
          <span className="font-['DM_Sans','Plus_Jakarta_Sans',sans-serif] tabular-nums font-semibold text-[#302E29]">
            {Math.round(ratio * 100)}%
          </span>
        );
      },
    },
  ];

  // ── 4. REINFORCEMENT & CONTRADICTIONS ────────────────────────────────────────
  if (isConflictSlice) {
    const cirs = asArr(data.cirRecords);
    const divisionalCirs = cirs.filter((c) => {
      const fam = String(c.familyId || '').toLowerCase();
      const prop = String(c.proposition || '').toLowerCase();
      return fam.includes('cf08') || fam.includes('divis') || prop.includes('d9') || prop.includes('divisional');
    });

    const elevations = comparisons.filter((c) => {
      const cls = String(c.divisionalClassification || '').toLowerCase();
      return cls.includes('elevat') || cls.includes('reinforc') || cls.includes('support') || Boolean(c.isVargottama);
    });
    const contrasts = comparisons.filter((c) => {
      const cls = String(c.divisionalClassification || '').toLowerCase();
      return cls.includes('constraint') || cls.includes('diverg') || cls.includes('contradict');
    });

    const vargottamaList = comparisons.filter((c) => Boolean(c.isVargottama));

    return (
      <div className="space-y-5">
        {quickNav}
        {vargaNotice}

        <div className="rounded-3xl border border-[#DED6C8] bg-[#FDFBF7] p-5 space-y-3 text-xs">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="ci-display text-[17px] font-semibold text-[#302E29] min-w-0 flex-1">
              <JyotishTerm term="Vargottama">Vargottama</JyotishTerm> Planets ({vargottamaList.length})
            </h3>
            <span className="text-[11px] text-[#716B60] shrink-0">
              Identical sign in D1 Rashi &amp; D9 Navamsa
            </span>
          </div>
          {vargottamaList.length === 0 ? (
            <p className="text-[#716B60]">
              No Vargottama planets present in this chart (planets occupy distinct signs between D1 and D9).
            </p>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
              {vargottamaList.map((v) => (
                <button
                  key={String(v.planet)}
                  type="button"
                  onClick={() => onInspectEntity(String(v.entityRef))}
                  className="rounded-2xl border border-[#477D64]/35 bg-[#477D64]/[0.05] p-4 text-left hover:border-[#477D64] cursor-pointer space-y-1"
                >
                  <p className="ci-display text-[16px] font-semibold text-[#302E29]">
                    ✓ {GRAHA_SYMBOLS[String(v.planet)] || ''} {String(v.planet)}
                  </p>
                  <p className="text-[#477D64] font-medium">
                    Vargottama in {String(v.d1Sign)} ({String(v.d1Dignity || 'Neutral')})
                  </p>
                </button>
              ))}
            </div>
          )}
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
          <div className="rounded-3xl border border-[#DED6C8] bg-[#FDFBF7] p-5 space-y-3">
            <h3 className="ci-display text-[17px] font-semibold text-[#477D64]">
              ✓ D9 Navamsa Reinforcement &amp; Elevation ({elevations.length})
            </h3>
            {elevations.length === 0 ? (
              <p className="text-[#716B60]">No major D1 → D9 elevation shifts highlighted.</p>
            ) : (
              <div className="space-y-2">
                {elevations.map((e) => (
                  <button
                    key={String(e.planet)}
                    type="button"
                    onClick={() => onInspectEntity(String(e.entityRef))}
                    className="w-full rounded-2xl bg-[#F7F4EE] px-3.5 py-2.5 text-left hover:bg-[#E9DDC7]/50 cursor-pointer flex items-center justify-between gap-2"
                  >
                    <div className="min-w-0 flex-1">
                      <p className="font-medium text-[#302E29]">
                        {String(e.planet)}: D1 {formatShortSign(e.d1Sign)} ({String(e.d1Dignity || 'Neutral')}) → D9{' '}
                        {formatShortSign(e.d9Sign)} ({String(e.d9Dignity || 'Neutral')})
                      </p>
                      <p className="text-[11px] text-[#716B60] capitalize">
                        {humanize(e.divisionalClassification)}
                      </p>
                    </div>
                    <ArrowUpRight className="h-3.5 w-3.5 text-[#A68B5E] shrink-0" />
                  </button>
                ))}
              </div>
            )}
          </div>

          <div className="rounded-3xl border border-[#DED6C8] bg-[#FDFBF7] p-5 space-y-3">
            <h3 className="ci-display text-[17px] font-semibold text-[#A65349]">
              ◐ Cross-Divisional Divergences & Contrasts ({contrasts.length + divisionalCirs.length})
            </h3>
            {contrasts.length === 0 && divisionalCirs.length === 0 ? (
              <p className="text-[#716B60]">
                No direct D1 vs D9 dignity contradictions flagged on this chart.
              </p>
            ) : (
              <div className="space-y-2">
                {contrasts.map((c) => (
                  <button
                    key={String(c.planet)}
                    type="button"
                    onClick={() => onInspectEntity(String(c.entityRef))}
                    className="w-full rounded-2xl bg-[#F7F4EE] px-3.5 py-2.5 text-left hover:bg-[#E9DDC7]/50 cursor-pointer"
                  >
                    <p className="font-medium text-[#302E29]">
                      {String(c.planet)}: D1 {formatShortSign(c.d1Sign)} vs D9 {formatShortSign(c.d9Sign)}
                    </p>
                    <p className="text-[11px] text-[#A65349] capitalize">
                      {humanize(c.divisionalClassification)}
                    </p>
                  </button>
                ))}
                {divisionalCirs.map((cir) => (
                  <div
                    key={String(cir.cirId)}
                    className="rounded-2xl bg-[#F7F4EE] p-3.5 space-y-2"
                  >
                    <p className="font-medium text-[#302E29]">
                      {humanizeCopyText(cir.proposition, isLabMode)}
                    </p>
                    <DualChannelComparator
                      mode="support_constraint"
                      isLabMode={isLabMode}
                      supportLabel="D1 Natal Pole"
                      supportValue={1}
                      supportSummary={humanizeCopyText(cir.poleA || '—', isLabMode)}
                      constraintLabel="Divisional Pole"
                      constraintValue={1}
                      constraintSummary={humanizeCopyText(cir.poleB || '—', isLabMode)}
                    />
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    );
  }

  // ── 5. VARGOTTAMA & DIGNITY ──────────────────────────────────────────────────
  if (activeDestId === 'vargottama-dignity') {
    const vargottamaList = comparisons.filter((c) => Boolean(c.isVargottama));
    return (
      <div className="space-y-5">
        {quickNav}
        {vargaNotice}

        <div className="rounded-3xl border border-[#DED6C8] bg-[#FDFBF7] p-5 space-y-3 text-xs">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="ci-display text-[17px] font-semibold text-[#302E29] min-w-0 flex-1">
              <JyotishTerm term="Vargottama">Vargottama</JyotishTerm> Planets ({vargottamaList.length})
            </h3>
            <span className="text-[11px] text-[#716B60] shrink-0">
              Identical sign in D1 Rashi & D9 Navamsa
            </span>
          </div>

          {vargottamaList.length === 0 ? (
            <p className="text-[#716B60]">
              No Vargottama planets present in this chart (planets occupy distinct signs between D1 and D9).
            </p>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
              {vargottamaList.map((v) => (
                <button
                  key={String(v.planet)}
                  type="button"
                  onClick={() => onInspectEntity(String(v.entityRef))}
                  className="rounded-2xl border border-[#477D64]/35 bg-[#477D64]/[0.05] p-4 text-left hover:border-[#477D64] cursor-pointer space-y-1"
                >
                  <p className="ci-display text-[16px] font-semibold text-[#302E29]">
                    ✓ {GRAHA_SYMBOLS[String(v.planet)] || ''} {String(v.planet)}
                  </p>
                  <p className="text-[#477D64] font-medium">
                    Vargottama in {String(v.d1Sign)} ({String(v.d1Dignity || 'Neutral')})
                  </p>
                </button>
              ))}
            </div>
          )}
        </div>

        <AnalyticalDataGrid
          rows={comparisons}
          columns={d1D9Columns}
          getRowKey={(r) => String(r.planet)}
          onRowClick={(r) => onInspectEntity(String(r.entityRef))}
          caption="Full D1, D9, and D10 harmonic dignity trajectory across classical Grahas."
        />
      </div>
    );
  }

  // ── 2. PLANETARY DIVISIONAL PROFILES (Vimshopaka Schemes + D1/D9/D10) ───────
  if (activeDestId === 'planetary-divisional-profiles') {
    const activeSchemeRec = asRec(vimSchemes[selectedScheme]);
    const scoresByPlanet = asRec(activeSchemeRec.scoresByPlanet);
    const missingDivs = asArr<string>(activeSchemeRec.missingDivisions);
    const hasSchemeData = Object.keys(scoresByPlanet).length > 0;

    return (
      <div className="space-y-5">
        {quickNav}
        {vargaNotice}

        <div className="rounded-3xl border border-[#DED6C8] bg-[#FDFBF7] p-5 space-y-4 text-xs">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="min-w-0 flex-1">
              <h3 className="ci-display text-[17px] font-semibold text-[#302E29]">
                <JyotishTerm term="Vimshopaka">Vimshopaka Bala</JyotishTerm> Multi-Scheme Breakdown
              </h3>
              <p className="text-[#716B60]">
                Weighted harmonic dignity across classical Parashari division groupings (scale / 20.0)
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-1 bg-[#EBE5DA] p-1 rounded-xl">
              {(['shadvarga', 'saptavargiya', 'dashavargiya', 'shodashavarga'] as const).map((sc) => (
                <button
                  key={sc}
                  type="button"
                  onClick={() => setSelectedScheme(sc)}
                  className={`rounded-lg px-2.5 py-1 text-[11px] font-medium capitalize cursor-pointer ${
                    selectedScheme === sc
                      ? 'bg-[#FDFBF7] text-[#302E29] shadow-xs'
                      : 'text-[#716B60]'
                  }`}
                >
                  {sc}
                </button>
              ))}
            </div>
          </div>

          {!hasSchemeData ? (
            <div className="rounded-2xl bg-[#F7F4EE] p-4 flex flex-wrap items-center justify-between gap-2">
              <AvailabilityStateBadge
                state="missing_input"
                label={`${humanize(selectedScheme)} Divisions Missing`}
                compact
              />
              <span className="text-[#716B60]">
                {missingDivs.length > 0
                  ? `Requires missing charts: ${missingDivs.join(', ')}`
                  : 'Summary ratios shown in the matrix below.'}
              </span>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
              {Object.entries(scoresByPlanet).map(([planet, rawScore]) => {
                const sc = asRec(rawScore);
                const total = asNum(sc.totalPoints ?? sc.score ?? rawScore);
                const ratio = asNum(sc.ratio) ?? (total !== null ? total / 20 : null);
                const pct = ratio !== null ? Math.round(ratio * 100) : null;
                return (
                  <button
                    key={planet}
                    type="button"
                    onClick={() => onInspectEntity(`planet:${planet}`)}
                    className="rounded-2xl bg-[#F7F4EE] p-3.5 text-left hover:bg-[#E9DDC7]/50 cursor-pointer space-y-1.5"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-semibold text-[#302E29] min-w-0 flex-1 truncate">
                        {GRAHA_SYMBOLS[planet] || ''} {planet}
                      </span>
                      <span className="font-['DM_Sans','Plus_Jakarta_Sans',sans-serif] tabular-nums font-semibold text-[#A68B5E] whitespace-nowrap shrink-0">
                        {total !== null ? `${total.toFixed(2)} / 20` : pct !== null ? `${pct}%` : '—'}
                      </span>
                    </div>
                    <div className="h-1.5 w-full rounded-full bg-[#DED6C8] overflow-hidden">
                      {pct !== null && (
                        <div
                          className={`h-full rounded-full ${
                            pct >= 70 ? 'bg-[#477D64]' : pct >= 50 ? 'bg-[#B99A53]' : 'bg-[#C47C6E]'
                          }`}
                          style={{ width: `${Math.max(5, pct)}%` }}
                        />
                      )}
                    </div>
                  </button>
                );
              })}
            </div>
          )}
        </div>

        <AnalyticalDataGrid
          rows={comparisons}
          columns={d1D9Columns}
          getRowKey={(r) => String(r.planet)}
          onRowClick={(r) => onInspectEntity(String(r.entityRef))}
        />
      </div>
    );
  }

  // ── 1. CROSS-DIVISIONAL COMPARISON & VIMSHOPAKA BALA ─────────────────────────
  const activeSchemeRec = asRec(vimSchemes[selectedScheme]);
  const scoresByPlanet = asRec(activeSchemeRec.scoresByPlanet);
  const missingDivs = asArr<string>(activeSchemeRec.missingDivisions);
  const hasSchemeData = Object.keys(scoresByPlanet).length > 0;

  return (
    <div className="space-y-5">
      {quickNav}
      <ComparativeMatrixArchetype
        metadata={[
          { label: 'Divisions Loaded', value: `${returnedCount} / 16`, mono: true },
          {
            label: 'D9 Navamsa',
            value: divisionsByCode.has('D9') ? 'Active' : 'Missing',
            tone: divisionsByCode.has('D9') ? 'support' : 'constraint',
          },
          {
            label: 'Vargottama',
            value: String(comparisons.filter((c) => Boolean(c.isVargottama)).length),
            mono: true,
          },
        ]}
      >
        {vargaNotice}

        <AnalyticalDataGrid
          rows={comparisons}
          columns={d1D9Columns}
          getRowKey={(r) => String(r.planet)}
          onRowClick={(r) => onInspectEntity(String(r.entityRef))}
          caption="Rashi (D1), Navamsa (D9) & Dashamsa (D10) Congruence — Click any planet to inspect its full harmonic dignity."
        />

        {/* Vimshopaka Bala Multi-Scheme Breakdown */}
        <div className="rounded-3xl border border-[#DED6C8] bg-[#FDFBF7] p-5 space-y-4 text-xs">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="min-w-0 flex-1">
              <h3 className="ci-display text-[17px] font-semibold text-[#302E29]">
                <JyotishTerm term="Vimshopaka">Vimshopaka Bala</JyotishTerm> Multi-Scheme Breakdown
              </h3>
              <p className="text-[#716B60]">
                Weighted harmonic dignity across classical Parashari division groupings (scale / 20.0)
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-1 bg-[#EBE5DA] p-1 rounded-xl">
              {(['shadvarga', 'saptavargiya', 'dashavargiya', 'shodashavarga'] as const).map((sc) => (
                <button
                  key={sc}
                  type="button"
                  onClick={() => setSelectedScheme(sc)}
                  className={`rounded-lg px-2.5 py-1 text-[11px] font-medium capitalize cursor-pointer ${
                    selectedScheme === sc
                      ? 'bg-[#FDFBF7] text-[#302E29] shadow-xs'
                      : 'text-[#716B60]'
                  }`}
                >
                  {sc}
                </button>
              ))}
            </div>
          </div>

          {!hasSchemeData ? (
            <div className="rounded-2xl bg-[#F7F4EE] p-4 flex flex-wrap items-center justify-between gap-2">
              <AvailabilityStateBadge
                state="missing_input"
                label={`${humanize(selectedScheme)} Divisions Missing`}
                compact
              />
              <span className="text-[#716B60]">
                {missingDivs.length > 0
                  ? `Requires missing charts: ${missingDivs.join(', ')}`
                  : 'Summary ratios shown in the matrix above.'}
              </span>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
              {Object.entries(scoresByPlanet).map(([planet, rawScore]) => {
                const sc = asRec(rawScore);
                const total = asNum(sc.totalPoints ?? sc.score ?? rawScore);
                const ratio = asNum(sc.ratio) ?? (total !== null ? total / 20 : null);
                const pct = ratio !== null ? Math.round(ratio * 100) : null;
                return (
                  <button
                    key={planet}
                    type="button"
                    onClick={() => onInspectEntity(`planet:${planet}`)}
                    className="rounded-2xl bg-[#F7F4EE] p-3.5 text-left hover:bg-[#E9DDC7]/50 cursor-pointer space-y-1.5"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-semibold text-[#302E29] min-w-0 flex-1 truncate">
                        {GRAHA_SYMBOLS[planet] || ''} {planet}
                      </span>
                      <span className="font-['DM_Sans','Plus_Jakarta_Sans',sans-serif] tabular-nums font-semibold text-[#A68B5E] whitespace-nowrap shrink-0">
                        {total !== null ? `${total.toFixed(2)} / 20` : pct !== null ? `${pct}%` : '—'}
                      </span>
                    </div>
                    <div className="h-1.5 w-full rounded-full bg-[#DED6C8] overflow-hidden">
                      {pct !== null && (
                        <div
                          className={`h-full rounded-full ${
                            pct >= 70 ? 'bg-[#477D64]' : pct >= 50 ? 'bg-[#B99A53]' : 'bg-[#C47C6E]'
                          }`}
                          style={{ width: `${Math.max(5, pct)}%` }}
                        />
                      )}
                    </div>
                  </button>
                );
              })}
            </div>
          )}
        </div>

        {/* Complete 16-Shodashvarga Catalog with Honest Missingness */}
        <div className="rounded-3xl border border-[#DED6C8] bg-[#FDFBF7] p-5 space-y-3 text-xs">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Layers className="h-4 w-4 text-[#A68B5E]" />
              <h3 className="ci-display text-[17px] font-semibold text-[#302E29]">
                Shodashvarga (D1–D60) Availability & Chart Snapshots
              </h3>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            {SHODASHVARGA_CATALOG.map((cat) => {
              const liveDiv = divisionsByCode.get(cat.code);
              const placements = asArr(liveDiv?.placements);
              if (!liveDiv) {
                return (
                  <div
                    key={cat.code}
                    className="rounded-2xl border border-[#DED6C8] bg-[#EBE5DA]/45 p-3.5 space-y-2"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <span className="font-['DM_Sans','Plus_Jakarta_Sans',sans-serif] tabular-nums font-semibold text-[#716B60] min-w-0 flex-1 leading-snug">
                        {cat.code} · {cat.name}
                      </span>
                      <AvailabilityStateBadge state="missing_input" label="Not Returned" compact />
                    </div>
                    <p className="text-[11px] text-[#716B60]">{cat.domain}</p>
                  </div>
                );
              }

              return (
                <div
                  key={cat.code}
                  className="rounded-2xl border border-[#DED6C8] bg-[#F7F4EE] p-3.5 space-y-2"
                >
                  <div className="flex items-start justify-between gap-2">
                    <span className="font-['DM_Sans','Plus_Jakarta_Sans',sans-serif] tabular-nums font-semibold text-[#A68B5E] min-w-0 flex-1 leading-snug">
                      {cat.code} · {cat.name}
                    </span>
                    <span className="font-medium text-[#302E29] whitespace-nowrap shrink-0">
                      Asc: {formatShortSign(liveDiv.ascendantSign)}
                    </span>
                  </div>
                  <p className="text-[11px] text-[#716B60]">{cat.domain}</p>
                  <p className="text-[11px] text-[#5C5449]">
                    {placements
                      .slice(0, 5)
                      .map((pl) => `${String(pl.name || pl.planet)}: ${formatShortSign(pl.sign)}`)
                      .join(' · ') || 'Positions loaded'}
                  </p>
                </div>
              );
            })}
          </div>

          {returnedCount < 16 && (
            <p className="flex items-start gap-1.5 border-t border-[#DED6C8] pt-2.5 text-[11px] text-[#716B60]">
              <ShieldAlert className="h-3.5 w-3.5 text-[#A68B5E] shrink-0 mt-0.5" />
              <span>
                Higher harmonic divisions not supplied by the ephemeris provider remain flagged as uncomputed rather than synthesized or approximated.
              </span>
            </p>
          )}
        </div>
      </ComparativeMatrixArchetype>
    </div>
  );
};

export default DivisionalIntelligenceWorkspace;
