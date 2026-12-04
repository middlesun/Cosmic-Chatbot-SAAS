import React, { useEffect, useState } from 'react';
import { ArrowUpRight, Compass, Layers, ShieldAlert, ShieldCheck } from 'lucide-react';
import AvailabilityStateBadge from '../AvailabilityStateBadge';
import DualChannelComparator from '../DualChannelComparator';
import { useIntelligence } from '../IntelligenceContext';
import { LabAscendantOverlayStrip } from '../lab/LabComparisonColumn';
import { EntityExplorerArchetype } from '../PageArchetypeShells';
import VectorAxisStrip, { type VectorAxisItem } from '../VectorAxisStrip';
import {
  formatFingerprintBadge,
  formatTrustCeiling,
  humanizeCopyText,
} from '../humanizeIntelligence';
import {
  formatShortSign,
  type ChartIntelligenceHouseFrame,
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
  type AnyRec,
} from './sharedHelpers';

export interface AscendantIntelligenceWorkspaceProps {
  destination?: IntelligenceViewDef;
  data: AnyRec;
  houseFrame: ChartIntelligenceHouseFrame;
  isLabMode?: boolean;
  onInspectEntity: (ref: string) => void;
  onNavigateView: (pillar: ChartIntelligencePillarId, view: ChartIntelligenceViewId) => void;
}

const ASCENDANT_TABS: Array<{
  pillar: ChartIntelligencePillarId;
  view: ChartIntelligenceViewId;
  label: string;
}> = [
  { pillar: 'ascendant', view: 'ascendant-profile', label: 'Ascendant & Lagnesh' },
  { pillar: 'ascendant', view: 'ascendant-health', label: 'Ascendant Health' },
  { pillar: 'ascendant', view: 'kendra-trikona-architecture', label: 'Kendra & Trikona' },
];

export const AscendantIntelligenceWorkspace: React.FC<AscendantIntelligenceWorkspaceProps> = ({
  destination,
  data,
  houseFrame,
  isLabMode,
  onInspectEntity,
  onNavigateView,
}) => {
  const activeDestId = destination?.id || 'ascendant-profile';
  const { getCachedSlice, loadSlice } = useIntelligence();
  const [selectedPillarHouse, setSelectedPillarHouse] = useState<number>(1);

  const needsAscSlice = activeDestId === 'sun-moon-ascendant-comparison';
  const needsPlanetsSlice =
    activeDestId === 'ascendant-profile' ||
    activeDestId === 'lagnesh-analysis' ||
    activeDestId === 'sun-moon-ascendant-comparison';
  const needsOverviewSlice =
    activeDestId === 'ascendant-profile' || activeDestId === 'sun-moon-ascendant-comparison';

  useEffect(() => {
    if (needsAscSlice && !getCachedSlice('ascendant')) {
      void loadSlice('ascendant');
    }
    if (needsPlanetsSlice && !getCachedSlice('planets')) {
      void loadSlice('planets');
    }
    if (needsOverviewSlice && !getCachedSlice('overview')) {
      void loadSlice('overview');
    }
  }, [getCachedSlice, loadSlice, needsAscSlice, needsOverviewSlice, needsPlanetsSlice]);

  const cachedAsc = needsAscSlice ? getCachedSlice('ascendant') : null;
  const ascData = needsAscSlice ? asRec(cachedAsc?.data) : data;
  const planetsData = asRec(getCachedSlice('planets')?.data);
  const classicalPlanets = asArr(planetsData.classicalPlanets);
  const overviewData = asRec(getCachedSlice('overview')?.data);

  // Extract Ascendant slice fields cleanly
  const ascRec = asRec(ascData.ascendant);
  const overviewAnchors = asRec(
    Object.keys(asRec(data.anchors)).length > 0 ? data.anchors : overviewData.anchors
  );
  const ascSign = String(
    ascRec.sign || asRec(overviewAnchors.ascendant).sign || '—'
  );
  const ascDms = String(
    ascRec.dms || asRec(overviewAnchors.ascendant).dms || '—'
  );
  const ascNakshatra = String(
    ascRec.nakshatra || asRec(overviewAnchors.ascendant).nakshatra || '—'
  );
  const ascPada = ascRec.pada ?? asRec(overviewAnchors.ascendant).pada ?? '—';
  const ascSubLord = String(ascRec.subLord || '—');
  const ascNakshatraLord = String(ascRec.nakshatraLord || '—');
  const lagneshName = String(
    ascData.lagneshPlanet || asRec(overviewAnchors.ascendant).lagnesh || '—'
  );

  const ahiVectorRaw = asArr(ascData.ahiVector);
  const ahiAxes: VectorAxisItem[] = ahiVectorRaw.map((slot) => ({
    id: String(slot.dimensionId || slot.symbol),
    label: String(slot.symbol || slot.dimensionKey || slot.dimensionId),
    value: typeof slot.scalarValue === 'number' ? slot.scalarValue : null,
    displayValue: typeof slot.displayValue === 'string' ? slot.displayValue : null,
    state: (slot.measurementState as VectorAxisItem['state']) || 'measured',
    trustCeiling: String(slot.trustCeiling || 'usable'),
    entityRef: 'ascendant:Ascendant',
  }));

  const posCondition = asRec(ascData.positionalCondition);
  const boundaryDistances = asArr(posCondition.boundaryDistances);
  const lagneshCond = asRec(ascData.lagneshCondition);
  const q02LagneshRef = asRec(lagneshCond.q02LagneshProfileRef);
  const lagneshCtx = asRec(lagneshCond.structuralContext);
  const lagneshClasses = asArr<string>(lagneshCond.lagneshConditionClassifications);

  const h1Cond = asRec(ascData.firstHouseStructuralCondition);
  const h1Bhavabala = asRec(h1Cond.bhavabala);
  const h1Ashtakavarga = asRec(h1Cond.ashtakavarga);
  const h1FrameSep = asRec(h1Cond.frameSeparation);
  const h1Occupants = asArr(h1Cond.occupants);
  const h1Aspects = asArr(h1Cond.aspects);

  const alignment = asRec(ascData.ascendantLagneshAlignment);
  const alignmentPathways = asArr(alignment.alignmentPathways);
  const directSupports = asArr<string>(alignment.directSupportMechanisms);
  const indirectSupports = asArr<string>(alignment.indirectSupportMechanisms);
  const qualifiedConstraints = asArr<string>(alignment.qualifiedConstraints);

  const kendraNet = asRec(ascData.kendraNetwork);
  const trikonaNet = asRec(ascData.trikonaNetwork);
  const kendraHouses = asArr(
    Array.isArray(ascData.kendraNetwork) ? ascData.kendraNetwork : kendraNet.kendraHouses
  );
  const trikonaHouses = asArr(
    Array.isArray(ascData.trikonaNetwork) ? ascData.trikonaNetwork : trikonaNet.trikonaHouses
  );
  const ktInterconnections = asRec(kendraNet.kendraTrikonaInterconnections);
  const netSummary = asRec(kendraNet.networkProfileSummary);

  const foundationalFps = asRec(ascData.foundationalFingerprints);
  const fpEntries = asArr(foundationalFps.entries);
  const activeFpIds = asArr<string>(
    foundationalFps.activePropositionIds ?? ascData.activeFingerprintIds
  );

  const labAsc = isLabMode ? asRec(ascData.labOverlay) : null;
  const signMeta = getSignMeta(ascSign);

  const quickNav = (
    <CategoryQuickTabs
      items={ASCENDANT_TABS}
      activeViewId={activeDestId}
      onNavigateView={onNavigateView}
    />
  );

  const heroBanner = (
    <section className="rounded-3xl bg-gradient-to-br from-[#1F2229] to-[#292D36] p-5 sm:p-6 text-[#F4EFE6] space-y-4">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="space-y-1">
          <p className="text-[11px] uppercase tracking-wider text-[#B8965A] font-medium">
            <JyotishTerm term="Lagna">Lagna</JyotishTerm> Foundation · Structural Anchor (Not a Classical Planet)
          </p>
          <h2 className="ci-display tracking-tight text-2xl sm:text-3xl font-semibold">
            {ascSign} Ascendant
          </h2>
          <p className="font-['DM_Sans','Plus_Jakarta_Sans',sans-serif] tabular-nums text-xs text-[#F4EFE6]/75">
            {ascDms} · {ascNakshatra} Pada {String(ascPada)} ·{' '}
            <JyotishTerm term="Lagnesh">Lagnesh</JyotishTerm>: {lagneshName}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {lagneshName !== '—' && (
            <button
              type="button"
              onClick={() => onInspectEntity(`planet:${lagneshName}`)}
              className="whitespace-nowrap shrink-0 inline-flex items-center gap-1.5 rounded-xl border border-white/15 bg-white/5 px-3.5 py-2 text-xs font-medium text-[#F4EFE6] hover:border-[#B8965A]/55 cursor-pointer"
            >
              <span>Inspect {lagneshName}</span>
              <ArrowUpRight className="h-3.5 w-3.5 text-[#B8965A]" />
            </button>
          )}
          <button
            type="button"
            onClick={() => onInspectEntity('ascendant:Ascendant')}
            className="whitespace-nowrap shrink-0 inline-flex items-center gap-1.5 rounded-xl border border-[#B8965A]/50 bg-[#B8965A]/15 px-3.5 py-2 text-xs font-medium text-[#F4EFE6] hover:bg-[#B8965A]/25 cursor-pointer"
          >
            <span>Inspect Lagna Lineage</span>
            <ArrowUpRight className="h-3.5 w-3.5 text-[#B8965A]" />
          </button>
        </div>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs border-t border-white/10 pt-4">
        <div>
          <p className="text-[#F4EFE6]/60">Element & Modality</p>
          <p className="font-medium text-[#F4EFE6] mt-0.5">
            {signMeta ? `${signMeta.element} · ${signMeta.modality}` : '—'}
          </p>
        </div>
        <div>
          <p className="text-[#F4EFE6]/60">Nakshatra Lord</p>
          <p className="font-medium text-[#F4EFE6] mt-0.5">{ascNakshatraLord}</p>
        </div>
        <div>
          <p className="text-[#F4EFE6]/60">KP Sub-Lord</p>
          <p className="font-medium text-[#B8965A] mt-0.5">{ascSubLord}</p>
        </div>
        <div>
          <p className="text-[#F4EFE6]/60">Active Frame</p>
          <p className="font-medium text-[#F4EFE6] mt-0.5 capitalize">{humanize(houseFrame)}</p>
        </div>
      </div>
    </section>
  );

  // ── 5. SUN–MOON–ASCENDANT COMPARISON (Threefold Reference Triad) ─────────────
  if (activeDestId === 'sun-moon-ascendant-comparison') {
    const sunAnchor = asRec(overviewAnchors.sun);
    const moonAnchor = asRec(overviewAnchors.moon);
    const ascAnchor = asRec(overviewAnchors.ascendant);
    const sunProfile = classicalPlanets.find((p) => String(p.planet) === 'Sun');
    const moonProfile = classicalPlanets.find((p) => String(p.planet) === 'Moon');

    const refFrameworkComp = asRec(ascData.referenceFrameworks);
    const moonRef = asRec(ascData.moonReferenceFoundation);
    const sunRef = asRec(ascData.sunReferenceFoundation);

    const triad = [
      {
        title: 'Udaya Lagna (Ascendant)',
        subtitle: 'Life Vessel, Physical Path & Horizon Anchor',
        sign: String(ascAnchor.sign || ascSign),
        dms: String(ascAnchor.dms || ascDms),
        nakshatra: String(ascAnchor.nakshatra || ascNakshatra),
        lord: lagneshName,
        houseLabel: 'House 1 Reference',
        entityRef: 'ascendant:Ascendant',
        notes: [
          `KP Sub-Lord: ${ascSubLord}`,
          `1H SAV Bindus: ${h1Ashtakavarga.savBindus != null ? String(h1Ashtakavarga.savBindus) : '—'}`,
          `${isLabMode ? 'Active FPs' : 'Active Patterns'}: ${
            activeFpIds.length > 0
              ? activeFpIds
                  .slice(0, 2)
                  .map((id, idx) => formatFingerprintBadge(id, idx, Boolean(isLabMode)))
                  .join(', ')
              : 'Balanced'
          }`,
        ],
      },
      {
        title: 'Chandra Lagna (Moon)',
        subtitle: 'Mental Processing, Emotions & Dasha Starting Point',
        sign: String(moonAnchor.sign || moonRef.moonSign || asRec(moonProfile?.positions).sign || '—'),
        dms: String(moonAnchor.dms || asRec(moonProfile?.positions).dms || '—'),
        nakshatra: String(moonAnchor.nakshatra || asRec(moonProfile?.positions).nakshatra || '—'),
        lord: String(moonRef.moonSignLord || getSignMeta(moonAnchor.sign)?.lord || '—'),
        houseLabel: `D1 House ${String(moonAnchor.house ?? asRec(moonProfile?.positions).d1House ?? '—')}`,
        entityRef: 'planet:Moon',
        notes: [
          `Dignity: ${String(moonAnchor.dignity || asRec(moonProfile?.positions).d1Dignity || 'Baseline')}`,
          `Shadbala: ${asRec(moonProfile?.shadbala).bphsUncappedRatio != null ? `${Number(asRec(moonProfile?.shadbala).bphsUncappedRatio).toFixed(2)}× BPHS` : '—'}`,
          `Supporting signals: ${asArr(moonRef.supportingInfluences).length} · Constraints: ${asArr(moonRef.constrainingInfluences).length}`,
        ],
      },
      {
        title: 'Surya Lagna (Sun)',
        subtitle: 'Core Vitality, Dharma Purpose & Authority Frame',
        sign: String(sunAnchor.sign || sunRef.sunSign || asRec(sunProfile?.positions).sign || '—'),
        dms: String(sunAnchor.dms || asRec(sunProfile?.positions).dms || '—'),
        nakshatra: String(sunAnchor.nakshatra || asRec(sunProfile?.positions).nakshatra || '—'),
        lord: String(sunRef.sunSignLord || getSignMeta(sunAnchor.sign)?.lord || '—'),
        houseLabel: `D1 House ${String(sunAnchor.house ?? asRec(sunProfile?.positions).d1House ?? '—')}`,
        entityRef: 'planet:Sun',
        notes: [
          `Dignity: ${String(sunAnchor.dignity || asRec(sunProfile?.positions).d1Dignity || 'Baseline')}`,
          `Shadbala: ${asRec(sunProfile?.shadbala).bphsUncappedRatio != null ? `${Number(asRec(sunProfile?.shadbala).bphsUncappedRatio).toFixed(2)}× BPHS` : '—'}`,
          `Supporting signals: ${asArr(sunRef.supportingInfluences).length} · Constraints: ${asArr(sunRef.constrainingInfluences).length}`,
        ],
      },
    ];

    const reinforcements = asArr<string>(refFrameworkComp.crossReferenceReinforcements);
    const contrasts = asArr<string>(refFrameworkComp.crossReferenceContrasts);
    const sharedMechs = asArr<string>(refFrameworkComp.sharedMechanisms);

    return (
      <div className="space-y-5">
        {quickNav}
        <div className="rounded-2xl border border-[#DED6C8] bg-[#EBE5DA]/60 px-4 py-3 text-xs text-[#716B60]">
          <strong className="font-semibold text-[#302E29]">
            {isLabMode ? 'Threefold Reference Isolation (AHL10):' : 'Threefold Reference Isolation:'}
          </strong>{' '}
          Sudarshan / Chandra Lagna and Surya Lagna provide distinct interpretive lenses alongside Udaya Lagna and are never counted as three independent votes or merged into a single score.
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
          {triad.map((item) => (
            <button
              key={item.entityRef}
              type="button"
              onClick={() => onInspectEntity(item.entityRef)}
              className="rounded-3xl border border-[#DED6C8] bg-[#FDFBF7] p-5 text-left hover:border-[#A68B5E] transition-colors cursor-pointer flex flex-col justify-between gap-3"
            >
              <div className="space-y-3 w-full">
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0 flex-1">
                    <p className="text-[11px] uppercase tracking-wider text-[#A68B5E] font-medium">
                      {item.title}
                    </p>
                    <p className="text-[11px] text-[#716B60] mt-0.5">{item.subtitle}</p>
                  </div>
                  <ArrowUpRight className="h-3.5 w-3.5 text-[#A68B5E] shrink-0" />
                </div>

              <div className="border-y border-[#DED6C8]/70 py-3">
                <p className="ci-display text-[24px] font-semibold text-[#302E29]">
                  {formatShortSign(item.sign)} · {item.sign}
                </p>
                <p className="font-['DM_Sans','Plus_Jakarta_Sans',sans-serif] tabular-nums text-xs text-[#716B60] mt-0.5">
                  {item.dms} · {item.nakshatra} · {item.houseLabel}
                </p>
              </div>

              <div className="space-y-1 text-xs text-[#5C5449] w-full">
                <p>
                  <span className="text-[#716B60]">Sign Ruler:</span>{' '}
                  <strong className="text-[#302E29]">{item.lord}</strong>
                </p>
                {item.notes.map((n, i) => (
                  <p key={i} className="text-[11.5px] text-[#716B60]">
                    • {n}
                  </p>
                ))}
              </div>
              </div>
            </button>
          ))}
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="rounded-3xl border border-[#DED6C8] bg-[#FDFBF7] p-5 space-y-2.5 text-xs">
            <h3 className="ci-display text-[16px] font-semibold text-[#477D64]">
              ✓ Cross-Reference Reinforcements
            </h3>
            {reinforcements.length === 0 && sharedMechs.length === 0 ? (
              <p className="text-[#716B60]">
                Each reference anchor operates through distinct sign lords without duplicated overlap inflation.
              </p>
            ) : (
              <ul className="space-y-1.5 text-[#302E29]">
                {[...reinforcements, ...sharedMechs].slice(0, 6).map((r, i) => (
                  <li key={i} className="rounded-xl bg-[#F7F4EE] px-3 py-2">
                    {r}
                  </li>
                ))}
              </ul>
            )}
          </div>

          <div className="rounded-3xl border border-[#DED6C8] bg-[#FDFBF7] p-5 space-y-2.5 text-xs">
            <h3 className="ci-display text-[16px] font-semibold text-[#7A5E21]">
              ◐ Cross-Reference Contrasts
            </h3>
            {contrasts.length === 0 ? (
              <p className="text-[#716B60]">
                No major structural divergence flagged between Udaya, Chandra, and Surya frames.
              </p>
            ) : (
              <ul className="space-y-1.5 text-[#302E29]">
                {contrasts.slice(0, 6).map((c, i) => (
                  <li key={i} className="rounded-xl bg-[#F7F4EE] px-3 py-2">
                    {c}
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>
      </div>
    );
  }

  // ── 2. LAGNESH ANALYSIS ───────────────────────────────────────────────────────
  if (activeDestId === 'lagnesh-analysis') {
    const lagneshFull = classicalPlanets.find((p) => String(p.planet) === lagneshName);
    const lagneshSb = asRec(lagneshFull?.shadbala);
    const ratio = asNum(q02LagneshRef.capacityUncappedRatio ?? lagneshSb.bphsUncappedRatio);
    const totalRupas = asNum(lagneshSb.totalRupas);
    const surplus = asNum(q02LagneshRef.surplusOrDeficitRupas);
    const otherHouses = asArr<number>(lagneshCtx.otherGovernedHouses);

    return (
      <div className="space-y-5">
        {quickNav}
        <EntityExplorerArchetype
          hero={heroBanner}
          metadata={[
            { label: 'Lagnesh', value: lagneshName },
            { label: 'Placed Sign', value: String(lagneshCtx.sign || asRec(lagneshFull?.positions).sign || '—') },
            {
              label: 'Whole-Sign House',
              value: lagneshCtx.wholeSignHouse != null ? `H${String(lagneshCtx.wholeSignHouse)}` : '—',
              mono: true,
            },
            {
              label: 'BPHS Ratio',
              value: ratio != null ? `${ratio.toFixed(2)}×` : '—',
              mono: true,
              tone: ratio != null && ratio >= 1 ? 'support' : 'mixed',
            },
          ]}
        >
          <div className="space-y-5">
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
              <div className="rounded-3xl border border-[#DED6C8] bg-[#FDFBF7] p-5 space-y-3 text-xs">
                <div className="flex items-center justify-between gap-2">
                  <h3 className="ci-display text-[17px] font-semibold text-[#302E29]">
                    Lagnesh Structural Placement & Capacity
                  </h3>
                  {lagneshName !== '—' && (
                    <button
                      type="button"
                      onClick={() => onInspectEntity(`planet:${lagneshName}`)}
                      className="text-xs font-medium text-[#A68B5E] hover:text-[#302E29] cursor-pointer"
                    >
                      Inspect {lagneshName} →
                    </button>
                  )}
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div className="rounded-2xl bg-[#F7F4EE] p-3">
                    <p className="text-[11px] text-[#716B60]">Sign & Dignity</p>
                    <p className="font-medium text-[#302E29] mt-0.5">
                      {String(lagneshCtx.sign || asRec(lagneshFull?.positions).sign || '—')} ·{' '}
                      {String(lagneshCtx.dignityLabel || asRec(lagneshFull?.positions).d1Dignity || 'Baseline')}
                    </p>
                  </div>
                  <div className="rounded-2xl bg-[#F7F4EE] p-3">
                    <p className="text-[11px] text-[#716B60]">Whole-Sign / Bhava Chalit</p>
                    <p className="font-['DM_Sans','Plus_Jakarta_Sans',sans-serif] tabular-nums font-medium text-[#302E29] mt-0.5">
                      H{String(lagneshCtx.wholeSignHouse ?? '—')} / H{String(lagneshCtx.bhavaChalitHouse ?? '—')}
                    </p>
                  </div>
                  <div className="rounded-2xl bg-[#F7F4EE] p-3">
                    <p className="text-[11px] text-[#716B60]">Shadbala vs BPHS Min</p>
                    <p className="font-['DM_Sans','Plus_Jakarta_Sans',sans-serif] tabular-nums font-medium text-[#302E29] mt-0.5">
                      {totalRupas != null ? `${totalRupas.toFixed(2)}R` : ratio != null ? `${ratio.toFixed(2)}× BPHS` : '—'}
                      {surplus != null ? ` (${surplus >= 0 ? '+' : ''}${surplus.toFixed(2)}R)` : ''}
                    </p>
                  </div>
                  <div className="rounded-2xl bg-[#F7F4EE] p-3">
                    <p className="text-[11px] text-[#716B60]">Dispositor & Dual Lordship</p>
                    <p className="font-medium text-[#302E29] mt-0.5">
                      {String(lagneshCtx.dispositor || '—')}
                      {otherHouses.length > 0 ? ` · Also rules H${otherHouses.join(', H')}` : ''}
                    </p>
                  </div>
                </div>

                {lagneshClasses.length > 0 && (
                  <div className="border-t border-[#DED6C8] pt-3 space-y-1">
                    <p className="text-[11px] font-medium text-[#716B60]">Condition Classification:</p>
                    {lagneshClasses.map((cl, idx) => (
                      <p key={idx} className="text-[#302E29] capitalize">
                        ◆ {humanize(cl)}
                      </p>
                    ))}
                  </div>
                )}
              </div>

              <div className="rounded-3xl border border-[#DED6C8] bg-[#FDFBF7] p-5 space-y-3 text-xs">
                <h3 className="ci-display text-[17px] font-semibold text-[#302E29]">
                  Ascendant ↔ Lagnesh Alignment Pathways
                </h3>
                <DualChannelComparator
                  mode="support_constraint"
                  isLabMode={Boolean(isLabMode)}
                  supportLabel="Direct & Indirect Alignment"
                  supportValue={directSupports.length + indirectSupports.length}
                  supportSummary={humanizeCopyText(
                    [...directSupports, ...indirectSupports].slice(0, 2).join(' · ') ||
                      'Baseline ruler link preserved',
                    Boolean(isLabMode)
                  )}
                  constraintLabel="Qualified Constraints"
                  constraintValue={qualifiedConstraints.length}
                  constraintSummary={humanizeCopyText(
                    qualifiedConstraints.slice(0, 2).join(' · ') ||
                      'No structural alignment friction flagged',
                    Boolean(isLabMode)
                  )}
                  maxValue={Math.max(2, directSupports.length + indirectSupports.length, qualifiedConstraints.length)}
                />

                <div className="grid grid-cols-2 gap-2 text-[11px] text-[#716B60]">
                  <div className="rounded-xl bg-[#F7F4EE] px-3 py-2">
                    In H1 (Whole Sign):{' '}
                    <strong className="text-[#302E29]">
                      {alignment.lagneshOccupiesFirstHouseWholeSign ? 'Yes' : 'No'}
                    </strong>
                  </div>
                  <div className="rounded-xl bg-[#F7F4EE] px-3 py-2">
                    Aspects H1 / Lagna:{' '}
                    <strong className="text-[#302E29] capitalize">
                      {humanize(alignment.lagneshAspectsFirstHouseOrAscendant || 'evaluated')}
                    </strong>
                  </div>
                </div>

                {alignmentPathways.length > 0 && (
                  <div className="space-y-1.5 pt-1">
                    {alignmentPathways.slice(0, 4).map((pw, idx) => (
                      <div key={idx} className="rounded-xl bg-[#F7F4EE] px-3 py-2">
                        <span className="font-medium text-[#302E29]">
                          {String(pw.targetFoundationalProperty || pw.pathwayId)}
                        </span>
                        <span className="text-[#716B60]">
                          {' '}
                          · {asArr<string>(pw.relationshipTypes).map(humanize).join(', ')}
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>

            {lagneshFull && asArr(lagneshFull.phiDimensions).length > 0 && (
              <div className="rounded-3xl border border-[#DED6C8] bg-[#FDFBF7] p-5">
                <VectorAxisStrip
                  title={`${lagneshName} (Lagnesh) 5D Planetary Health Profile`}
                  isLabMode={Boolean(isLabMode)}
                  axes={asArr(lagneshFull.phiDimensions).map((d) => ({
                    id: String(d.dimensionId),
                    label: String(d.dimensionKey || d.dimensionId),
                    value: asNum(d.scalarValue),
                    displayValue: typeof d.displayValue === 'string' ? d.displayValue : null,
                    state: (d.measurementState as VectorAxisItem['state']) || 'measured',
                    trustCeiling: String(d.trustCeiling || 'usable'),
                    detail: humanizeCopyText(d.detailSummary || '', Boolean(isLabMode)),
                  }))}
                  onSelectAxis={() => onInspectEntity(`planet:${lagneshName}`)}
                />
              </div>
            )}
          </div>
        </EntityExplorerArchetype>
      </div>
    );
  }

  // ── 4. KENDRA & TRIKONA ARCHITECTURE ──────────────────────────────────────────
  if (activeDestId === 'kendra-trikona-architecture') {
    const allPillars = [
      ...kendraHouses,
      ...trikonaHouses.filter((t) => Number(t.houseNumber) !== 1),
    ].sort((a, b) => Number(a.houseNumber) - Number(b.houseNumber));
    const activePillar =
      allPillars.find((p) => Number(p.houseNumber) === selectedPillarHouse) || allPillars[0] || null;
    const sharedGov = asArr(ktInterconnections.sharedHouseGovernance);
    const exchanges = asArr<string>(ktInterconnections.exchanges);
    const aspectRels = asArr<string>(ktInterconnections.aspectRelationships);

    return (
      <div className="space-y-5">
        {quickNav}

        <div className="rounded-2xl border border-[#DED6C8] bg-[#EBE5DA]/60 px-4 py-3 text-xs text-[#716B60]">
          <strong className="font-semibold text-[#302E29]">
            {isLabMode ? 'House 1 Deduplication Enforced (AHL08):' : 'House 1 Single-Count Principle:'}
          </strong>{' '}
          House 1 acts simultaneously as a Kendra (Angle) and a Trikona (Trine) and is counted exactly once without double-crediting.
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
          {allPillars.map((p) => {
            const hNum = Number(p.houseNumber);
            const selected = activePillar && Number(activePillar.houseNumber) === hNum;
            const supCount = asArr(p.supportingMechanisms).length;
            const conCount = asArr(p.constrainingMechanisms).length;
            return (
              <button
                key={hNum}
                type="button"
                onClick={() => setSelectedPillarHouse(hNum)}
                className={`rounded-2xl border p-3.5 text-left transition-colors cursor-pointer space-y-1.5 ${
                  selected
                    ? 'border-[#A68B5E] bg-[#E9DDC7]/45'
                    : 'border-[#DED6C8] bg-[#FDFBF7] hover:border-[#A68B5E]'
                }`}
              >
                <div className="flex items-center justify-between">
                  <span className="font-['DM_Sans','Plus_Jakarta_Sans',sans-serif] text-xs font-semibold text-[#A68B5E]">
                    H{hNum}
                  </span>
                  <span className="text-[10px] text-[#716B60] capitalize">
                    {hNum === 1 ? 'Kendra+Trikona' : [4, 7, 10].includes(hNum) ? 'Kendra' : 'Trikona'}
                  </span>
                </div>
                <p className="ci-display text-[15px] font-semibold text-[#302E29]">
                  Lord: {String(p.lord || '—')}
                </p>
                <p className="font-['DM_Sans','Plus_Jakarta_Sans',sans-serif] tabular-nums text-[11px] text-[#716B60]">
                  {p.bhavabalaTotalVirupas != null ? `${Math.round(Number(p.bhavabalaTotalVirupas))}v` : '—'} ·{' '}
                  <span className="text-[#477D64]">+{supCount}</span> /{' '}
                  <span className="text-[#A65349]">−{conCount}</span>
                </p>
              </button>
            );
          })}
        </div>

        {activePillar && (
          <div className="rounded-3xl border border-[#DED6C8] bg-[#FDFBF7] p-5 space-y-4 text-xs">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#DED6C8] pb-3">
              <div>
                <h3 className="ci-display text-[18px] font-semibold text-[#302E29]">
                  House {String(activePillar.houseNumber)} Architectural Pillar · Lord {String(activePillar.lord || '—')}
                </h3>
                <p className="text-[#716B60] capitalize">
                  {humanize(activePillar.classification)} · Trust Ceiling:{' '}
                  {formatTrustCeiling(activePillar.dependabilityCeiling || 'usable', Boolean(isLabMode))}
                </p>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => onInspectEntity(`house:${String(activePillar.houseNumber)}`)}
                  className="rounded-xl border border-[#DED6C8] bg-[#F7F4EE] px-3 py-1.5 font-medium text-[#302E29] hover:border-[#A68B5E] cursor-pointer"
                >
                  Inspect H{String(activePillar.houseNumber)} ↗
                </button>
                {activePillar.lord && (
                  <button
                    type="button"
                    onClick={() => onInspectEntity(`planet:${String(activePillar.lord)}`)}
                    className="rounded-xl border border-[#DED6C8] bg-[#F7F4EE] px-3 py-1.5 font-medium text-[#302E29] hover:border-[#A68B5E] cursor-pointer"
                  >
                    Inspect {String(activePillar.lord)} ↗
                  </button>
                )}
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              <div className="rounded-2xl bg-[#F7F4EE] p-3.5 space-y-1.5">
                <p className="font-semibold text-[#477D64]">✓ Supporting Mechanisms</p>
                {asArr<string>(activePillar.supportingMechanisms).length === 0 ? (
                  <p className="text-[#716B60]">Baseline structural neutrality</p>
                ) : (
                  asArr<string>(activePillar.supportingMechanisms).map((s, i) => (
                    <p key={i} className="text-[#302E29]">• {s}</p>
                  ))
                )}
              </div>
              <div className="rounded-2xl bg-[#F7F4EE] p-3.5 space-y-1.5">
                <p className="font-semibold text-[#A65349]">− Constraining Mechanisms</p>
                {asArr<string>(activePillar.constrainingMechanisms).length === 0 ? (
                  <p className="text-[#716B60]">No major constraint flagged</p>
                ) : (
                  asArr<string>(activePillar.constrainingMechanisms).map((c, i) => (
                    <p key={i} className="text-[#302E29]">• {c}</p>
                  ))
                )}
              </div>
            </div>
          </div>
        )}

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
          <div className="rounded-3xl border border-[#DED6C8] bg-[#FDFBF7] p-5 space-y-2.5">
            <h3 className="ci-display text-[16px] font-semibold text-[#302E29]">
              Shared Kendra–Trikona Governance & Exchanges
            </h3>
            {sharedGov.length === 0 && exchanges.length === 0 ? (
              <p className="text-[#716B60]">Angles and trines are governed across separate planets.</p>
            ) : (
              <div className="space-y-1.5">
                {sharedGov.map((sg, idx) => (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => sg.planet && onInspectEntity(`planet:${String(sg.planet)}`)}
                    className="w-full rounded-xl bg-[#F7F4EE] px-3 py-2 text-left hover:bg-[#E9DDC7]/50 cursor-pointer flex items-center justify-between"
                  >
                    <span className="font-medium text-[#302E29]">
                      {GRAHA_SYMBOLS[String(sg.planet)] || ''} {String(sg.planet)}
                    </span>
                    <span className="font-['DM_Sans','Plus_Jakarta_Sans',sans-serif] text-[#A68B5E]">
                      Houses {asArr<number>(sg.houses).map((n) => `H${n}`).join(' & ')}
                    </span>
                  </button>
                ))}
                {exchanges.map((ex, i) => (
                  <p key={i} className="rounded-xl bg-[#477D64]/10 px-3 py-2 text-[#477D64]">
                    ✓ {ex}
                  </p>
                ))}
              </div>
            )}
          </div>

          <div className="rounded-3xl border border-[#DED6C8] bg-[#FDFBF7] p-5 space-y-2.5">
            <h3 className="ci-display text-[16px] font-semibold text-[#302E29]">
              Inter-Pillar Aspects & Network Summary
            </h3>
            {aspectRels.length > 0 ? (
              <ul className="space-y-1.5 text-[#5C5449]">
                {aspectRels.slice(0, 5).map((rel, i) => (
                  <li key={i} className="rounded-xl bg-[#F7F4EE] px-3 py-2">
                    ◆ {rel}
                  </li>
                ))}
              </ul>
            ) : (
              <p className="text-[#716B60]">
                Independently supported structures: {asArr(netSummary.independentlySupportedStructures).length} · Constrained pathways: {asArr(netSummary.constrainedPathways).length}
              </p>
            )}
          </div>
        </div>
      </div>
    );
  }

  // ── 1 & 3. ASCENDANT PROFILE & ASCENDANT HEALTH (8D AHI Vector + Lagnesh + Triad) ──
  const isHealthView = activeDestId === 'ascendant-health';
  const lagneshFull = classicalPlanets.find((p) => String(p.planet) === lagneshName);
  const lagneshSb = asRec(lagneshFull?.shadbala);
  const lagneshRatio = asNum(q02LagneshRef.capacityUncappedRatio ?? lagneshSb.bphsUncappedRatio);
  const lagneshTotalRupas = asNum(lagneshSb.totalRupas);
  const lagneshSurplus = asNum(q02LagneshRef.surplusOrDeficitRupas);
  const lagneshOtherHouses = asArr<number>(lagneshCtx.otherGovernedHouses);

  const sunAnchor = asRec(overviewAnchors.sun);
  const moonAnchor = asRec(overviewAnchors.moon);
  const ascAnchor = asRec(overviewAnchors.ascendant);
  const sunProfile = classicalPlanets.find((p) => String(p.planet) === 'Sun');
  const moonProfile = classicalPlanets.find((p) => String(p.planet) === 'Moon');
  const refFrameworkComp = asRec(ascData.referenceFrameworks);
  const moonRef = asRec(ascData.moonReferenceFoundation);
  const sunRef = asRec(ascData.sunReferenceFoundation);
  const triadItems = [
    {
      title: 'Udaya Lagna (Ascendant)',
      subtitle: 'Life Vessel & Horizon Anchor',
      sign: String(ascAnchor.sign || ascSign),
      dms: String(ascAnchor.dms || ascDms),
      nakshatra: String(ascAnchor.nakshatra || ascNakshatra),
      lord: lagneshName,
      houseLabel: 'House 1 Reference',
      entityRef: 'ascendant:Ascendant',
    },
    {
      title: 'Chandra Lagna (Moon)',
      subtitle: 'Mind & Dasha Anchor',
      sign: String(moonAnchor.sign || moonRef.moonSign || asRec(moonProfile?.positions).sign || '—'),
      dms: String(moonAnchor.dms || asRec(moonProfile?.positions).dms || '—'),
      nakshatra: String(moonAnchor.nakshatra || asRec(moonProfile?.positions).nakshatra || '—'),
      lord: String(moonRef.moonSignLord || getSignMeta(moonAnchor.sign)?.lord || '—'),
      houseLabel: `D1 H${String(moonAnchor.house ?? asRec(moonProfile?.positions).d1House ?? '—')}`,
      entityRef: 'planet:Moon',
    },
    {
      title: 'Surya Lagna (Sun)',
      subtitle: 'Vitality & Dharma Frame',
      sign: String(sunAnchor.sign || sunRef.sunSign || asRec(sunProfile?.positions).sign || '—'),
      dms: String(sunAnchor.dms || asRec(sunProfile?.positions).dms || '—'),
      nakshatra: String(sunAnchor.nakshatra || asRec(sunProfile?.positions).nakshatra || '—'),
      lord: String(sunRef.sunSignLord || getSignMeta(sunAnchor.sign)?.lord || '—'),
      houseLabel: `D1 H${String(sunAnchor.house ?? asRec(sunProfile?.positions).d1House ?? '—')}`,
      entityRef: 'planet:Sun',
    },
  ];
  const triadReinforcements = asArr<string>(refFrameworkComp.crossReferenceReinforcements);
  const triadContrasts = asArr<string>(refFrameworkComp.crossReferenceContrasts);

  return (
    <div className="space-y-5">
      {quickNav}
      <EntityExplorerArchetype
        hero={heroBanner}
        metadata={[
          { label: 'Lagna Sign', value: ascSign },
          { label: 'Degree', value: ascDms, mono: true },
          { label: 'Lagnesh', value: lagneshName },
          {
            label: '1H Bhavabala',
            value: h1Bhavabala.totalVirupas != null ? `${Math.round(Number(h1Bhavabala.totalVirupas))} v` : '—',
            mono: true,
          },
          {
            label: '1H SAV',
            value: h1Ashtakavarga.savBindus != null ? `${String(h1Ashtakavarga.savBindus)} pt` : '—',
            mono: true,
          },
        ]}
      >
        <div className="space-y-5">
          {labAsc && labAsc.laboratoryActive === true && (
            <LabAscendantOverlayStrip
              ahiPresetA={typeof labAsc.ahiPresetA === 'number' ? labAsc.ahiPresetA : null}
              ahiPresetB={typeof labAsc.ahiPresetB === 'number' ? labAsc.ahiPresetB : null}
              oar09Delta={typeof labAsc.oar09Delta === 'number' ? labAsc.oar09Delta : null}
              oarPins={asArr<string>(labAsc.oarPins)}
              blockedReason={typeof labAsc.blockedReason === 'string' ? labAsc.blockedReason : null}
              onInspectOar={onInspectEntity}
            />
          )}

          {/* Lagnesh Placement, Alignment & 5D PHI (prominent on Ascendant & Lagnesh Profile) */}
          {!isHealthView && (
            <div className="space-y-4">
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                <div className="rounded-3xl border border-[#DED6C8] bg-[#FDFBF7] p-5 space-y-3 text-xs">
                  <div className="flex items-center justify-between gap-2">
                    <h3 className="ci-display text-[17px] font-semibold text-[#302E29]">
                      Lagnesh Placement &amp; Capacity ({lagneshName})
                    </h3>
                    {lagneshName !== '—' && (
                      <button
                        type="button"
                        onClick={() => onInspectEntity(`planet:${lagneshName}`)}
                        className="text-xs font-medium text-[#A68B5E] hover:text-[#302E29] cursor-pointer"
                      >
                        Inspect {lagneshName} →
                      </button>
                    )}
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    <div className="rounded-2xl bg-[#F7F4EE] p-3">
                      <p className="text-[11px] text-[#716B60]">Sign &amp; Dignity</p>
                      <p className="font-medium text-[#302E29] mt-0.5">
                        {String(lagneshCtx.sign || asRec(lagneshFull?.positions).sign || '—')} ·{' '}
                        {String(lagneshCtx.dignityLabel || asRec(lagneshFull?.positions).d1Dignity || 'Baseline')}
                      </p>
                    </div>
                    <div className="rounded-2xl bg-[#F7F4EE] p-3">
                      <p className="text-[11px] text-[#716B60]">Whole-Sign / Bhava Chalit</p>
                      <p className="font-['DM_Sans','Plus_Jakarta_Sans',sans-serif] tabular-nums font-medium text-[#302E29] mt-0.5">
                        H{String(lagneshCtx.wholeSignHouse ?? '—')} / H{String(lagneshCtx.bhavaChalitHouse ?? '—')}
                      </p>
                    </div>
                    <div className="rounded-2xl bg-[#F7F4EE] p-3">
                      <p className="text-[11px] text-[#716B60]">Shadbala vs BPHS Min</p>
                      <p className="font-['DM_Sans','Plus_Jakarta_Sans',sans-serif] tabular-nums font-medium text-[#302E29] mt-0.5">
                        {lagneshTotalRupas != null
                          ? `${lagneshTotalRupas.toFixed(2)}R`
                          : lagneshRatio != null
                          ? `${lagneshRatio.toFixed(2)}× BPHS`
                          : '—'}
                        {lagneshSurplus != null ? ` (${lagneshSurplus >= 0 ? '+' : ''}${lagneshSurplus.toFixed(2)}R)` : ''}
                      </p>
                    </div>
                    <div className="rounded-2xl bg-[#F7F4EE] p-3">
                      <p className="text-[11px] text-[#716B60]">Dispositor &amp; Lordship</p>
                      <p className="font-medium text-[#302E29] mt-0.5">
                        {String(lagneshCtx.dispositor || '—')}
                        {lagneshOtherHouses.length > 0 ? ` · H${lagneshOtherHouses.join(', H')}` : ''}
                      </p>
                    </div>
                  </div>
                  {lagneshClasses.length > 0 && (
                    <div className="flex flex-wrap gap-2 pt-1 text-[11px] text-[#302E29]">
                      {lagneshClasses.slice(0, 3).map((cl, idx) => (
                        <span key={idx} className="rounded-lg bg-[#F7F4EE] px-2.5 py-1 capitalize">
                          ◆ {humanize(cl)}
                        </span>
                      ))}
                    </div>
                  )}
                </div>

                <div className="rounded-3xl border border-[#DED6C8] bg-[#FDFBF7] p-5 space-y-3 text-xs">
                  <h3 className="ci-display text-[17px] font-semibold text-[#302E29]">
                    Ascendant ↔ Lagnesh Alignment Pathways
                  </h3>
                  <DualChannelComparator
                    mode="support_constraint"
                    isLabMode={Boolean(isLabMode)}
                    supportLabel="Direct & Indirect Alignment"
                    supportValue={directSupports.length + indirectSupports.length}
                    supportSummary={humanizeCopyText(
                      [...directSupports, ...indirectSupports].slice(0, 2).join(' · ') ||
                        'Baseline ruler link preserved',
                      Boolean(isLabMode)
                    )}
                    constraintLabel="Qualified Constraints"
                    constraintValue={qualifiedConstraints.length}
                    constraintSummary={humanizeCopyText(
                      qualifiedConstraints.slice(0, 2).join(' · ') ||
                        'No structural alignment friction flagged',
                      Boolean(isLabMode)
                    )}
                    maxValue={Math.max(2, directSupports.length + indirectSupports.length, qualifiedConstraints.length)}
                  />
                  {alignmentPathways.length > 0 && (
                    <div className="space-y-1.5 pt-1">
                      {alignmentPathways.slice(0, 3).map((pw, idx) => (
                        <div key={idx} className="rounded-xl bg-[#F7F4EE] px-3 py-2">
                          <span className="font-medium text-[#302E29]">
                            {String(pw.targetFoundationalProperty || pw.pathwayId)}
                          </span>
                          <span className="text-[#716B60]">
                            {' '}
                            · {asArr<string>(pw.relationshipTypes).map(humanize).join(', ')}
                          </span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>

              {lagneshFull && asArr(lagneshFull.phiDimensions).length > 0 && (
                <div className="rounded-3xl border border-[#DED6C8] bg-[#FDFBF7] p-5">
                  <VectorAxisStrip
                    title={`${lagneshName} (Lagnesh) 5D Planetary Health Profile`}
                    isLabMode={Boolean(isLabMode)}
                    axes={asArr(lagneshFull.phiDimensions).map((d) => ({
                      id: String(d.dimensionId),
                      label: String(d.dimensionKey || d.dimensionId),
                      value: asNum(d.scalarValue),
                      displayValue: typeof d.displayValue === 'string' ? d.displayValue : null,
                      state: (d.measurementState as VectorAxisItem['state']) || 'measured',
                      trustCeiling: String(d.trustCeiling || 'usable'),
                      detail: humanizeCopyText(d.detailSummary || '', Boolean(isLabMode)),
                    }))}
                    onSelectAxis={() => onInspectEntity(`planet:${lagneshName}`)}
                  />
                </div>
              )}

              {/* Sun-Moon-Ascendant Threefold Reference Triad */}
              <div className="rounded-3xl border border-[#DED6C8] bg-[#FDFBF7] p-5 space-y-3 text-xs">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h3 className="ci-display text-[17px] font-semibold text-[#302E29]">
                    Udaya · Chandra · Surya Reference Triad
                  </h3>
                  <span className="text-[11px] text-[#716B60]">
                    Distinct reference frames preserved without vote averaging
                  </span>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                  {triadItems.map((item) => (
                    <button
                      key={item.entityRef}
                      type="button"
                      onClick={() => onInspectEntity(item.entityRef)}
                      className="rounded-2xl border border-[#DED6C8] bg-[#F7F4EE] p-4 text-left hover:border-[#A68B5E] transition-colors cursor-pointer space-y-1"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-[10.5px] uppercase tracking-wider text-[#A68B5E] font-semibold">
                          {item.title}
                        </span>
                        <ArrowUpRight className="h-3.5 w-3.5 text-[#A68B5E] shrink-0" />
                      </div>
                      <p className="ci-display text-[20px] font-semibold text-[#302E29]">
                        {formatShortSign(item.sign)} · {item.sign}
                      </p>
                      <p className="font-['DM_Sans','Plus_Jakarta_Sans',sans-serif] tabular-nums text-[11px] text-[#716B60]">
                        {item.dms} · {item.nakshatra} · {item.houseLabel}
                      </p>
                      <p className="text-[11px] text-[#5C5449]">Ruler: {item.lord}</p>
                    </button>
                  ))}
                </div>
                {(triadReinforcements.length > 0 || triadContrasts.length > 0) && (
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3 pt-1">
                    {triadReinforcements.length > 0 && (
                      <div className="rounded-2xl bg-[#477D64]/[0.06] p-3 text-[11.5px] text-[#2D6A4F]">
                        ✓ {triadReinforcements[0]}
                      </div>
                    )}
                    {triadContrasts.length > 0 && (
                      <div className="rounded-2xl bg-[#EBE5DA]/70 p-3 text-[11.5px] text-[#5C5449]">
                        ◐ {triadContrasts[0]}
                      </div>
                    )}
                  </div>
                )}
              </div>
            </div>
          )}

          {/* 8-Dimensional AHI Vector */}
          <div className="rounded-3xl border border-[#DED6C8] bg-[#FDFBF7] p-5 space-y-3">
            <VectorAxisStrip
              title="Ascendant Health Index (AHI 8-Dimension Structural Vector)"
              subtitle="Chart-structural coherence only — independent axes preserved, zero medical or longevity claims"
              isLabMode={Boolean(isLabMode)}
              axes={ahiAxes}
              onSelectAxis={() => onInspectEntity('ascendant:Ascendant')}
            />
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            {/* Boundary Distances & Sensitivity */}
            <div className="rounded-3xl border border-[#DED6C8] bg-[#FDFBF7] p-5 space-y-3 text-xs">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <Compass className="h-4 w-4 text-[#A68B5E]" />
                  <h3 className="ci-display text-[16px] font-semibold text-[#302E29]">
                    Sign, Nakshatra & Pada Boundary Margins
                  </h3>
                </div>
                <button
                  type="button"
                  onClick={() => onNavigateView('signs-nakshatras', 'degree-boundary-analysis')}
                  className="text-xs font-medium text-[#A68B5E] hover:text-[#302E29] cursor-pointer"
                >
                  Full Boundary Audit →
                </button>
              </div>

              {boundaryDistances.length === 0 ? (
                <p className="text-[#716B60]">Ascendant degree sits comfortably clear of junction boundaries.</p>
              ) : (
                <div className="space-y-2">
                  {boundaryDistances.map((bd, idx) => {
                    const margin = asNum(bd.boundaryMarginDeg);
                    const dist = asNum(bd.nearestBoundaryDistanceDeg);
                    const sensitive =
                      String(bd.stabilityAssessment || '').includes('exposure') ||
                      (dist !== null && dist < 1.5);
                    return (
                      <div
                        key={idx}
                        className="rounded-2xl bg-[#F7F4EE] px-3.5 py-2.5 flex flex-wrap items-center justify-between gap-2"
                      >
                        <div>
                          <p className="font-medium text-[#302E29] capitalize">
                            {humanize(bd.boundaryKind)}
                          </p>
                          <p className="text-[11px] text-[#716B60]">
                            {String(bd.ruleConvention || 'Sidereal division')}
                          </p>
                        </div>
                        <div className="text-right font-['DM_Sans','Plus_Jakarta_Sans',sans-serif] tabular-nums">
                          <p className={sensitive ? 'text-[#A65349] font-semibold' : 'text-[#477D64] font-semibold'}>
                            {dist != null ? `${dist.toFixed(2)}° to cusp` : '—'}
                          </p>
                          <p className="text-[10.5px] text-[#716B60]">
                            {margin != null ? `Margin: ${margin.toFixed(2)}°` : humanize(bd.stabilityAssessment)}
                          </p>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            {/* First House (Tanu Bhava) Frame Isolation & Occupants */}
            <div className="rounded-3xl border border-[#DED6C8] bg-[#FDFBF7] p-5 space-y-3 text-xs">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <Layers className="h-4 w-4 text-[#A68B5E]" />
                  <h3 className="ci-display text-[16px] font-semibold text-[#302E29]">
                    House 1 (Tanu Bhava) Structural Condition
                  </h3>
                </div>
                <button
                  type="button"
                  onClick={() => onInspectEntity('house:1')}
                  className="text-xs font-medium text-[#A68B5E] hover:text-[#302E29] cursor-pointer"
                >
                  Inspect H1 →
                </button>
              </div>

              <div className="grid grid-cols-3 gap-2">
                <div className="rounded-xl bg-[#F7F4EE] p-2.5">
                  <p className="text-[10.5px] text-[#716B60]">Whole-Sign H1</p>
                  <p className="font-medium text-[#302E29] mt-0.5">
                    {asArr<string>(h1FrameSep.wholeSignOccupants).join(', ') || 'Empty'}
                  </p>
                </div>
                <div className="rounded-xl bg-[#F7F4EE] p-2.5">
                  <p className="text-[10.5px] text-[#716B60]">Sripati H1</p>
                  <p className="font-medium text-[#302E29] mt-0.5">
                    {asArr<string>(h1FrameSep.bhavaChalitOccupants).join(', ') || 'Empty'}
                  </p>
                </div>
                <div className="rounded-xl bg-[#F7F4EE] p-2.5">
                  <p className="text-[10.5px] text-[#716B60]">KP Placidus H1</p>
                  <p className="font-medium text-[#302E29] mt-0.5">
                    {asArr<string>(h1FrameSep.kpPlacidusOccupants).join(', ') || 'Empty'}
                  </p>
                </div>
              </div>

              <div className="space-y-1.5 pt-1">
                <p className="text-[11px] font-medium text-[#716B60]">
                  1H Occupants ({h1Occupants.length}) & Aspects ({h1Aspects.length})
                </p>
                {h1Occupants.length === 0 && h1Aspects.length === 0 ? (
                  <p className="text-[#716B60]">No planets occupying or directly aspecting House 1.</p>
                ) : (
                  <div className="flex flex-wrap gap-1.5">
                    {h1Occupants.map((occ, idx) => (
                      <button
                        key={`occ-${idx}`}
                        type="button"
                        onClick={() => onInspectEntity(`planet:${String(occ.planet)}`)}
                        className="inline-flex items-center gap-1 rounded-lg border border-[#DED6C8] bg-[#F7F4EE] px-2.5 py-1 font-medium text-[#302E29] hover:border-[#A68B5E] cursor-pointer"
                      >
                        <span>Occupant: {String(occ.planet)}</span>
                        <ArrowUpRight className="h-3 w-3 text-[#A68B5E]" />
                      </button>
                    ))}
                    {h1Aspects.map((asp, idx) => (
                      <button
                        key={`asp-${idx}`}
                        type="button"
                        onClick={() => onInspectEntity(`planet:${String(asp.sourcePlanet)}`)}
                        className="inline-flex items-center gap-1 rounded-lg border border-[#DED6C8] bg-[#FDFBF7] px-2.5 py-1 text-[#716B60] hover:border-[#A68B5E] hover:text-[#302E29] cursor-pointer"
                      >
                        <span>Drishti: {String(asp.sourcePlanet)} ({humanize(asp.aspectType)})</span>
                      </button>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Foundational Fingerprints (especially prominent on Ascendant Health) */}
          {(isHealthView || fpEntries.length > 0 || activeFpIds.length > 0) && (
            <div className="rounded-3xl border border-[#DED6C8] bg-[#FDFBF7] p-5 space-y-3 text-xs">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <ShieldCheck className="h-4 w-4 text-[#477D64]" />
                  <h3 className="ci-display text-[16px] font-semibold text-[#302E29]">
                    Foundational Coherence Fingerprints ({activeFpIds.length} active)
                  </h3>
                </div>
                <AvailabilityStateBadge
                  state="provisional"
                  label="Non-Medical Structural Assessment"
                  compact
                />
              </div>

              {fpEntries.length === 0 ? (
                <p className="text-[#716B60]">
                  {activeFpIds.length > 0
                    ? activeFpIds.map(humanize).join(' · ')
                    : 'No adverse foundational fragility fingerprints triggered.'}
                </p>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
                  {fpEntries
                    .filter((fp) => fp.qualificationState === 'true' || fp.qualificationState === 'indeterminate')
                    .slice(0, 6)
                    .map((fp, idx) => {
                      const isTrue = fp.qualificationState === 'true';
                      const isConstrained = String(fp.propositionId || '').includes('constrain') || String(fp.propositionId || '').includes('vulnerab');
                      return (
                        <div
                          key={String(fp.classificationId || idx)}
                          className="rounded-2xl bg-[#F7F4EE] p-3.5 space-y-1"
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span
                              className={`font-semibold ${
                                !isTrue
                                  ? 'text-[#7A5E21]'
                                  : isConstrained
                                  ? 'text-[#A65349]'
                                  : 'text-[#477D64]'
                              }`}
                            >
                              {!isTrue ? '◐' : isConstrained ? '−' : '✓'} {String(fp.title || humanize(fp.propositionId))}
                            </span>
                            <span className="font-['DM_Sans','Plus_Jakarta_Sans',sans-serif] text-[10px] text-[#716B60]">
                              {formatTrustCeiling(fp.dependabilityCeiling || 'usable', Boolean(isLabMode))}
                            </span>
                          </div>
                          <p className="text-[#716B60] leading-snug">
                            {humanizeCopyText(fp.propositionStatement || '', Boolean(isLabMode))}
                          </p>
                        </div>
                      );
                    })}
                </div>
              )}

              <p className="flex items-start gap-1.5 border-t border-[#DED6C8] pt-2.5 text-[11px] text-[#716B60]">
                <ShieldAlert className="h-3.5 w-3.5 text-[#A68B5E] shrink-0 mt-0.5" />
                <span>
                  Ascendant Health (AHI) evaluates astrological foundational resilience and makes zero medical, psychological, or longevity predictions.
                </span>
              </p>
            </div>
          )}
        </div>
      </EntityExplorerArchetype>
    </div>
  );
};

export default AscendantIntelligenceWorkspace;
