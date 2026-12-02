import React, { useState } from 'react';
import { ArrowUpRight } from 'lucide-react';
import AnalyticalDataGrid, { BlockedCellValue, type AnalyticalGridColumn } from './AnalyticalDataGrid';
import { AvailabilityStateBanner } from './AvailabilityStateBadge';
import DependencyFlowView from './DependencyFlowView';
import DiscreteHeatMatrix, { type HeatMatrixCell } from './DiscreteHeatMatrix';
import DualChannelComparator from './DualChannelComparator';
import EpistemicBadgeInline from './EpistemicBadgeInline';
import PlanetaryIntelligenceWorkspace from './PlanetaryIntelligenceWorkspace';
import StructuralRelationalWorkspace from './StructuralRelationalWorkspace';
import ExperimentalModelSandboxView from './lab/ExperimentalModelSandboxView';
import RefinementWorkbenchView from './lab/RefinementWorkbenchView';
import MultiClockSwimlane, { type ClockLaneTrack, type TemporalWindowMarker } from './MultiClockSwimlane';
import AscendantIntelligenceWorkspace from './views/AscendantIntelligenceWorkspace';
import DivisionalIntelligenceWorkspace from './views/DivisionalIntelligenceWorkspace';
import HouseIntelligenceWorkspace from './views/HouseIntelligenceWorkspace';
import OverviewWorkspace from './views/OverviewWorkspace';
import SignsNakshatrasWorkspace from './views/SignsNakshatrasWorkspace';
import YogaDoshaWorkspace from './views/YogaDoshaWorkspace';
import {
  formatShortSign,
  sliceKeyToRoute,
  type BridgeProvenanceClient,
  type ChartIntelligenceHouseFrame,
  type ChartIntelligencePillarId,
  type ChartIntelligenceSliceKey,
  type ChartIntelligenceViewId,
  type EpistemicEnvelopeClient,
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

// Legacy inline views (Synthesis, Ascendant, Houses, Vargas, Configurations, Dependability)
// have been modularized into ./views/* workspaces in Phase 4.

// ─── 8. Deliverability & 9 Life Domains ──────────────────────────────────────
const DeliverabilityView: React.FC<{
  mode: 'pathways' | 'domains';
  data: AnyRec;
  presetLens?: string;
  onInspectEntity: (ref: string) => void;
}> = ({ mode, data, presetLens, onInspectEntity }) => {
  if (mode === 'pathways') {
    const fps = asArr(data.fingerprints);
    const bottlenecks = asArr(data.bottlenecks);
    const flowNodes = fps.map((f, i) => ({
      id: `fp-${i}`,
      label: String(f.fingerprintId || `NDS-${i + 1}`),
      tier: 0,
      entityRef: String(f.entityRef || 'ascendant:Ascendant'),
      hasDisjointBackup: true,
      note: String(f.summary || ''),
    }));
    const bnNodes = bottlenecks.map((b, i) => ({
      id: `bn-${i}`,
      label: String(b.bottleneckId || `Bottleneck ${i + 1}`),
      tier: 1,
      entityRef: String(b.entityRef || 'house:1'),
      isBottleneck: true,
      note: String(b.summary || ''),
    }));

    return (
      <div className="space-y-5">
        <DependencyFlowView
          title="Natal Expression & Deliverability Pathways (Independent of Dasha)"
          nodes={[...flowNodes, ...bnNodes]}
          onSelectEntity={onInspectEntity}
        />
      </div>
    );
  }

  // 9 Life Domains
  const rawDomains = asArr(data.domains);
  const lensKey = String(presetLens || '').toLowerCase();
  const isDomainFocused = (dom: AnyRec) => {
    if (!lensKey || lensKey === 'potential_delivery') return false;
    const id = String(dom.domainId || '').toLowerCase();
    const title = String(dom.title || '').toLowerCase();
    return id.includes(lensKey) || title.includes(lensKey);
  };
  const domains = [...rawDomains].sort((a, b) => {
    const aFocus = isDomainFocused(a) ? 0 : 1;
    const bFocus = isDomainFocused(b) ? 0 : 1;
    return aFocus - bFocus;
  });

  const heatCols = [
    { key: 'sup', label: '+D_S' },
    { key: 'con', label: '−D_C' },
  ];
  const heatRows = domains.map((d) => ({
    key: String(d.domainId),
    label: String(d.title),
  }));
  const heatCells: HeatMatrixCell[] = domains.flatMap((d) => {
    const sup = asArr<string>(d.supportingArchitectureRefs);
    const con = asArr<string>(d.constrainingArchitectureRefs);
    const ref = String(d.entityRef);
    return [
      {
        rowKey: String(d.domainId),
        colKey: 'sup',
        value: sup.length,
        polarity: 'support' as const,
        entityRef: ref,
      },
      {
        rowKey: String(d.domainId),
        colKey: 'con',
        value: con.length,
        polarity: 'constraint' as const,
        entityRef: ref,
      },
    ];
  });

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {domains.map((dom) => {
          const sup = asArr<string>(dom.supportingArchitectureRefs);
          const con = asArr<string>(dom.constrainingArchitectureRefs);
          const temp = asRec(dom.temporalOverlay);
          const focused = isDomainFocused(dom);
          return (
            <div
              key={String(dom.domainId)}
              onClick={() => onInspectEntity(String(dom.entityRef))}
              className={`rounded-3xl border p-5 transition-colors cursor-pointer space-y-3 ${
                focused
                  ? 'border-[#A68B5E] bg-[#E9DDC7]/35 lg:col-span-2'
                  : 'border-[#DED6C8] bg-[#FDFBF7] hover:border-[#A68B5E]/70'
              }`}
            >
              <div className="flex items-start justify-between gap-2">
                <div>
                  <h3 className="font-['Manrope',sans-serif] text-xl font-semibold tracking-tight text-[#302E29]">
                    {String(dom.title)}
                  </h3>
                  <p className="text-xs text-[#716B60] capitalize">
                    Natal: {humanize(dom.natalDeliverabilityStatus)} · Timing:{' '}
                    {humanize(temp.dynamicTemporalQualification)}
                  </p>
                </div>
                <ArrowUpRight className="h-3.5 w-3.5 text-[#A68B5E] shrink-0" />
              </div>

              <DualChannelComparator
                mode="support_constraint"
                supportValue={sup.length}
                supportSummary={sup.slice(0, 3).join(' · ') || 'Baseline structural neutral'}
                constraintValue={con.length}
                constraintSummary={con.slice(0, 3).join(' · ') || 'No primary blockers flagged'}
                maxValue={Math.max(3, sup.length, con.length)}
              />
            </div>
          );
        })}
      </div>

      {domains.length > 0 && (
        <DiscreteHeatMatrix
          title="9 Life Domains × Dual Channel Density"
          subtitle="Click any cell to inspect domain deliverability lineage"
          rowHeaders={heatRows}
          colHeaders={heatCols}
          cells={heatCells}
          maxValue={4}
          onCellClick={(cell) => cell.entityRef && onInspectEntity(cell.entityRef)}
        />
      )}
    </div>
  );
};

// ─── 9. Temporal: Clocks, Windows, Verification ──────────────────────────────
const TemporalView: React.FC<{
  mode: 'clocks' | 'windows' | 'verification';
  data: AnyRec;
  onInspectEntity: (ref: string) => void;
}> = ({ mode, data, onInspectEntity }) => {
  const intervals = asArr(data.activeIntervals);
  const transitStates = asArr(data.transitStates);
  const windows = asArr(data.analyticalTemporalWindows);
  const transitions = asArr(data.upcomingTransitions);

  const tracks: ClockLaneTrack[] = intervals.map((iv, idx) => {
    const rawProgress = iv.progressFractionAtTarget ?? iv.progressFraction;
    return {
      clockId: `vim-${idx}`,
      clockName: `Vimshottari ${String(iv.hierarchyLevel || iv.level || '')}`,
      activeLabel: String(iv.lord || '—'),
      startIso: String(iv.startUtc || ''),
      endIso: String(iv.endUtcExclusive || ''),
      progressFraction:
        typeof rawProgress === 'number' && Number.isFinite(rawProgress) ? rawProgress : null,
      supportTone: idx === 0 ? 'neutral' : 'support',
      entityRef: iv.lord ? `planet:${String(iv.lord)}` : undefined,
    };
  });

  const windowMarkers: TemporalWindowMarker[] = windows.map((w, idx) => {
    const dualT = asRec(w.dualChannelsT);
    const vecF = asRec(w.componentVectorF);
    const supArr = asArr(dualT.supportingChannelTS);
    const conArr = asArr(dualT.constrainingChannelTC);
    const cat = String(w.category || '');
    const isCoreKind =
      w.kind === 'W_core' ||
      cat.includes('ATW01') ||
      cat.includes('ATW07') ||
      (!cat && idx % 2 === 0);

    return {
      id: String(w.windowId || `w-${idx}`),
      label: String(w.windowLabel || w.targetRef || w.domainOrScope || w.windowId || `Window ${idx + 1}`),
      kind: isCoreKind ? 'W_core' : 'W_envelope',
      supportScore: typeof w.supportStrength === 'number' ? w.supportStrength : null,
      constraintScore: typeof w.constraintStrength === 'number' ? w.constraintStrength : null,
      supportCount: supArr.length,
      constraintCount: conArr.length,
      rangeLabel: `${String(w.startUtc || '').slice(0, 10)} → ${String(
        w.endUtcExclusive || w.endUtc || ''
      ).slice(0, 10)}`,
      summary: String(
        w.qualificationSummary ||
          vecF.activationScopeSummary ||
          vecF.transitResonanceSummary ||
          w.summary ||
          ''
      ),
    };
  });

  const transitColumns: AnalyticalGridColumn<AnyRec>[] = [
    {
      key: 'planet',
      label: 'Transit Planet',
      sticky: true,
      sortValue: (t) => String(t.planet),
      render: (t) => String(t.planet),
    },
    {
      key: 'sign',
      label: 'Sign',
      render: (t) => formatShortSign(t.sign),
    },
    {
      key: 'house',
      label: 'House from Lagna',
      align: 'right',
      numeric: true,
      sortValue: (t) => Number(t.houseFromLagna ?? 0),
      render: (t) => `H${String(t.houseFromLagna ?? '—')}`,
    },
    {
      key: 'sav',
      label: 'SAV Bindus',
      align: 'right',
      numeric: true,
      sortValue: (t) => (t.savBindus != null ? Number(t.savBindus) : null),
      render: (t) => (t.savBindus != null ? `${String(t.savBindus)} pt` : <BlockedCellValue />),
    },
    {
      key: 'motion',
      label: 'Motion',
      render: (t) => (t.isRetrograde ? 'Retrograde' : 'Direct'),
    },
  ];

  return (
    <div className="space-y-6">
      {(mode === 'clocks' || mode === 'windows') && (
        <MultiClockSwimlane
          referenceDateIso={String(data.referenceDateIso || '')}
          tracks={tracks}
          windows={windowMarkers}
          onSelectTrack={(tr) => tr.entityRef && onInspectEntity(tr.entityRef)}
        />
      )}

      {transitStates.length > 0 && (
        <AnalyticalDataGrid
          rows={transitStates}
          columns={transitColumns}
          getRowKey={(t) => String(t.planet)}
          onRowClick={(t) => onInspectEntity(`planet:${String(t.planet)}`)}
          caption={`Gochar (Sky Transits) on ${String(data.referenceDateIso || '')} — Click any planet to inspect natal vs transit alignment.`}
        />
      )}

      {(mode === 'verification' || transitions.length > 0) && (
        <div className="rounded-3xl border border-[#3D3830]/12 bg-[#FDFBF7] p-5 space-y-3 text-xs">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="font-['Manrope',sans-serif] tracking-tight text-xl font-medium text-[#3D3830]">
              Upcoming Step Transitions & Natal Immutability Audit
            </h3>
            <span className="font-['JetBrains_Mono',monospace] text-[#2D6A4F]">
              ✓ Natal Immutability: {String(Boolean(data.natalImmutabilityVerified))}
            </span>
          </div>
          {transitions.length === 0 ? (
            <p className="text-[#8B8275]">No immediate Dasha transitions in the active horizon.</p>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
              {transitions.slice(0, 8).map((t, idx) => (
                <div
                  key={idx}
                  className="flex items-center justify-between gap-2 rounded-2xl bg-[#FAF7F2] border border-[#3D3830]/10 px-3.5 py-2.5"
                >
                  <span className="font-medium text-[#3D3830] capitalize">
                    {String(t.hierarchyLevel || 'Shift')}: {String(t.fromLord || '—')} →{' '}
                    {String(t.toLord || '—')}
                  </span>
                  <span className="font-['JetBrains_Mono',monospace] tabular-nums text-[#8B8275]">
                    {String(t.transitionUtc || '').slice(0, 10)}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
};

// ─── Master Workspace View Switcher ──────────────────────────────────────────
export interface IntelligenceViewRendererProps {
  viewId: LegacyIntelligenceRendererViewId;
  destination?: IntelligenceViewDef;
  sliceKey: ChartIntelligenceSliceKey;
  data: AnyRec;
  epistemic: EpistemicEnvelopeClient | null;
  bridge: BridgeProvenanceClient | null;
  houseFrame: ChartIntelligenceHouseFrame;
  isLabMode?: boolean;
  onInspectEntity: (entityRef: string) => void;
  onNavigateView: (pillar: ChartIntelligencePillarId, view: ChartIntelligenceViewId) => void;
}

const IntelligenceViewRenderer: React.FC<IntelligenceViewRendererProps> = ({
  viewId,
  destination,
  sliceKey,
  data,
  epistemic,
  bridge,
  houseFrame,
  isLabMode,
  onInspectEntity,
  onNavigateView,
}) => {
  if (data.insufficientInputs) {
    const missing = asArr<string>(data.missingInputs);
    return (
      <AvailabilityStateBanner
        state="blocked"
        title="Birth Chart Inputs Required"
        message="This saved profile is missing foundational coordinates needed to run the deterministic analytical engine. Open Profiles to calculate or refresh the birth chart first."
        items={missing.length > 0 ? missing : ['chart coordinates']}
      />
    );
  }

  const categoryId = destination?.categoryId;
  const destId = destination?.id;

  const isRelationalOrStructural =
    categoryId === 'relational' ||
    categoryId === 'structural' ||
    destId === 'house-interconnection-matrix' ||
    destId === 'stellar-lord-dependencies' ||
    viewId === 'dispositors' ||
    viewId === 'criticality';

  const isSignsNakshatras = !isRelationalOrStructural && categoryId === 'signs-nakshatras';
  const isAscendant = !isRelationalOrStructural && !isSignsNakshatras && (categoryId === 'ascendant' || viewId === 'ascendant');
  const isDivisional = !isRelationalOrStructural && !isSignsNakshatras && !isAscendant && (categoryId === 'divisional' || viewId === 'vargas');
  const isYogaDosha =
    !isRelationalOrStructural &&
    !isSignsNakshatras &&
    !isAscendant &&
    !isDivisional &&
    (categoryId === 'yogas' || categoryId === 'doshas' || viewId === 'yogas-doshas' || viewId === 'modifications');
  const isHouses =
    !isRelationalOrStructural &&
    !isSignsNakshatras &&
    !isAscendant &&
    !isDivisional &&
    !isYogaDosha &&
    (categoryId === 'houses' || viewId === 'houses');
  const isPlanets =
    !isRelationalOrStructural &&
    !isSignsNakshatras &&
    !isAscendant &&
    !isDivisional &&
    !isYogaDosha &&
    !isHouses &&
    viewId === 'planets';
  const isOverviewOrAudit =
    !isRelationalOrStructural &&
    !isSignsNakshatras &&
    !isAscendant &&
    !isDivisional &&
    !isYogaDosha &&
    !isHouses &&
    !isPlanets &&
    (categoryId === 'overview' || viewId === 'synthesis' || viewId === 'dependability' || viewId === 'conflicts');

  return (
    <div className="space-y-5">
      {epistemic && (
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#DED6C8] pb-3 text-[11px] text-[#716B60]">
          <EpistemicBadgeInline envelope={epistemic} />
          <div className="flex flex-wrap items-center gap-3">
            {destination && destination.availability !== 'active' && (
              <span className="font-['Inter',sans-serif] text-[11px] text-[#716B60]">
                {destination.availability === 'partial'
                  ? 'Focused lens over live chart dataset'
                  : 'Exploratory view over live structural data'}
              </span>
            )}
            <span className="font-['JetBrains_Mono',monospace] tabular-nums">
              {epistemic.measurementState} · ceiling: {epistemic.trustCeiling}
            </span>
          </div>
        </div>
      )}

      {isRelationalOrStructural && (
        <StructuralRelationalWorkspace
          destination={destination}
          viewId={viewId}
          data={data}
          onInspectEntity={onInspectEntity}
          onNavigateView={onNavigateView}
        />
      )}

      {isSignsNakshatras && (
        <SignsNakshatrasWorkspace
          destination={destination}
          data={data}
          onInspectEntity={onInspectEntity}
          onNavigateView={onNavigateView}
        />
      )}

      {isAscendant && (
        <AscendantIntelligenceWorkspace
          destination={destination}
          data={data}
          houseFrame={houseFrame}
          isLabMode={isLabMode}
          onInspectEntity={onInspectEntity}
          onNavigateView={onNavigateView}
        />
      )}

      {isDivisional && (
        <DivisionalIntelligenceWorkspace
          destination={destination}
          data={data}
          onInspectEntity={onInspectEntity}
          onNavigateView={onNavigateView}
        />
      )}

      {isYogaDosha && (
        <YogaDoshaWorkspace
          destination={destination}
          viewId={viewId}
          data={data}
          isLabMode={isLabMode}
          onInspectEntity={onInspectEntity}
          onNavigateView={onNavigateView}
        />
      )}

      {isHouses && (
        <HouseIntelligenceWorkspace
          destination={destination}
          data={data}
          houseFrame={houseFrame}
          isLabMode={isLabMode}
          onInspectEntity={onInspectEntity}
          onNavigateView={onNavigateView}
        />
      )}

      {isPlanets && (
        <PlanetaryIntelligenceWorkspace
          destination={destination}
          data={data}
          houseFrame={houseFrame}
          isLabMode={isLabMode}
          onInspectEntity={onInspectEntity}
          onNavigateView={onNavigateView}
        />
      )}

      {isOverviewOrAudit && (
        <OverviewWorkspace
          destination={destination}
          viewId={viewId}
          data={data}
          bridge={bridge}
          onInspectEntity={onInspectEntity}
          onNavigateView={onNavigateView}
        />
      )}

      {!isRelationalOrStructural &&
        !isSignsNakshatras &&
        !isAscendant &&
        !isDivisional &&
        !isYogaDosha &&
        !isHouses &&
        !isPlanets &&
        !isOverviewOrAudit &&
        (viewId === 'pathways' || viewId === 'domains') && (
          <DeliverabilityView
            mode={viewId}
            data={data}
            presetLens={destination?.presetLens}
            onInspectEntity={onInspectEntity}
          />
        )}

      {!isRelationalOrStructural &&
        !isSignsNakshatras &&
        !isAscendant &&
        !isDivisional &&
        !isYogaDosha &&
        !isHouses &&
        !isPlanets &&
        !isOverviewOrAudit &&
        (viewId === 'clocks' || viewId === 'windows' || viewId === 'verification') && (
          <TemporalView
            mode={viewId}
            data={data}
            onInspectEntity={onInspectEntity}
          />
        )}

      {viewId === 'sandbox' && isLabMode && (
        <ExperimentalModelSandboxView data={data} onInspectEntity={onInspectEntity} />
      )}
      {viewId === 'refinements' && isLabMode && (
        <RefinementWorkbenchView data={data} onInspectEntity={onInspectEntity} />
      )}
      {/* Fallback if sliceKey mapped unexpectedly */}
      {!sliceKey && (
        <button
          type="button"
          onClick={() => {
            const route = sliceKeyToRoute('overview');
            onNavigateView(route.pillar, route.view);
          }}
        >
          Return to Overview
        </button>
      )}
    </div>
  );
};

export default IntelligenceViewRenderer;
