import React from 'react';
import type { VedicTabId } from '../ChartViewer';
import { AvailabilityStateBanner } from './AvailabilityStateBadge';
import BirthChartFullView from './BirthChartFullView';
import EpistemicBadgeInline from './EpistemicBadgeInline';
import PlanetaryIntelligenceWorkspace from './PlanetaryIntelligenceWorkspace';
import StructuralRelationalWorkspace from './StructuralRelationalWorkspace';
import ExperimentalModelSandboxView from './lab/ExperimentalModelSandboxView';
import RefinementWorkbenchView from './lab/RefinementWorkbenchView';
import AnalyticalWorkbenchWorkspace from './views/AnalyticalWorkbenchWorkspace';
import AscendantIntelligenceWorkspace from './views/AscendantIntelligenceWorkspace';
import DivisionalIntelligenceWorkspace from './views/DivisionalIntelligenceWorkspace';
import EvidenceReliabilityWorkspace from './views/EvidenceReliabilityWorkspace';
import FunctionalIntelligenceWorkspace from './views/FunctionalIntelligenceWorkspace';
import HouseIntelligenceWorkspace from './views/HouseIntelligenceWorkspace';
import LifeDomainsWorkspace from './views/LifeDomainsWorkspace';
import OverviewWorkspace from './views/OverviewWorkspace';
import SignsNakshatrasWorkspace from './views/SignsNakshatrasWorkspace';
import TimingIntelligenceWorkspace from './views/TimingIntelligenceWorkspace';
import YogaDoshaWorkspace from './views/YogaDoshaWorkspace';
import { formatMeasurementState, formatTrustCeiling } from './humanizeIntelligence';
import {
  sliceKeyToRoute,
  type BridgeProvenanceClient,
  type ChartIntelligenceHouseFrame,
  type ChartIntelligencePillarId,
  type ChartIntelligenceSliceKey,
  type ChartIntelligenceViewId,
  type EpistemicEnvelopeClient,
  type IntelligenceViewDef,
  type LegacyIntelligenceRendererViewId,
  type PanelRenderContext,
} from './intelligenceTypes';

type AnyRec = Record<string, unknown>;

function asArr<T = AnyRec>(val: unknown): T[] {
  return Array.isArray(val) ? (val as T[]) : [];
}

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
  initialVedicTab?: VedicTabId;
  onVedicTabChange?: (tab: VedicTabId) => void;
  panelContext?: PanelRenderContext;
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
  initialVedicTab,
  onVedicTabChange,
  panelContext,
  onInspectEntity,
  onNavigateView,
}) => {
  if (destination?.categoryId === 'birth-chart' || viewId === 'birth-chart') {
    const panelVedicTab =
      typeof panelContext?.panelFilters?.vedicTab === 'string'
        ? (panelContext.panelFilters.vedicTab as VedicTabId)
        : undefined;
    return (
      <BirthChartFullView
        initialVedicTab={panelVedicTab || initialVedicTab || 'chart'}
        onVedicTabChange={onVedicTabChange}
        hostContext={panelContext ? 'panel' : 'view'}
        onNavigateIntelligence={(pillar, view, opts) => {
          onNavigateView(pillar, view);
          if (opts?.entityRef) onInspectEntity(opts.entityRef);
        }}
      />
    );
  }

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

  // Canonical 13+1 module precedence FIRST (plus backward-compatible legacy category aliases)
  const isLab = categoryId === 'laboratory' || viewId === 'sandbox' || viewId === 'refinements';
  const isWorkspace = !isLab && (categoryId === 'tools' || categoryId === 'workspace');
  const isFunctional =
    !isLab &&
    !isWorkspace &&
    (categoryId === 'potential' || categoryId === 'functional' || viewId === 'pathways');
  const isDomains =
    !isLab && !isWorkspace && !isFunctional && (categoryId === 'domains' || viewId === 'domains');
  const isTiming =
    !isLab &&
    !isWorkspace &&
    !isFunctional &&
    !isDomains &&
    (categoryId === 'timing' ||
      viewId === 'clocks' ||
      viewId === 'windows' ||
      viewId === 'verification');
  const isEvidence =
    !isLab &&
    !isWorkspace &&
    !isFunctional &&
    !isDomains &&
    !isTiming &&
    categoryId !== 'divisional' &&
    (categoryId === 'reliability' ||
      categoryId === 'evidence' ||
      viewId === 'conflicts' ||
      viewId === 'dependability');

  const isRelationalOrStructural =
    !isLab &&
    !isWorkspace &&
    !isFunctional &&
    !isDomains &&
    !isTiming &&
    !isEvidence &&
    (categoryId === 'structure' ||
      categoryId === 'relational' ||
      categoryId === 'structural' ||
      destId === 'house-interconnection-matrix' ||
      destId === 'stellar-lord-dependencies' ||
      viewId === 'dispositors' ||
      viewId === 'criticality');

  const isSignsNakshatras =
    !isLab &&
    !isWorkspace &&
    !isFunctional &&
    !isDomains &&
    !isTiming &&
    !isEvidence &&
    !isRelationalOrStructural &&
    (categoryId === 'signs-nakshatras' ||
      (categoryId === 'foundations' &&
        (destId === 'sign-occupancy-governance' ||
          destId === 'nakshatra-distribution' ||
          destId === 'degree-boundary-analysis')));
  const isAscendant =
    !isLab &&
    !isWorkspace &&
    !isFunctional &&
    !isDomains &&
    !isTiming &&
    !isEvidence &&
    !isRelationalOrStructural &&
    !isSignsNakshatras &&
    (categoryId === 'foundations' || categoryId === 'ascendant' || viewId === 'ascendant');
  const isDivisional =
    !isLab &&
    !isWorkspace &&
    !isFunctional &&
    !isDomains &&
    !isTiming &&
    !isEvidence &&
    !isRelationalOrStructural &&
    !isSignsNakshatras &&
    !isAscendant &&
    (categoryId === 'divisional' || viewId === 'vargas');
  const isYogaDosha =
    !isLab &&
    !isWorkspace &&
    !isFunctional &&
    !isDomains &&
    !isTiming &&
    !isEvidence &&
    !isRelationalOrStructural &&
    !isSignsNakshatras &&
    !isAscendant &&
    !isDivisional &&
    (categoryId === 'yogas-doshas' ||
      categoryId === 'yogas' ||
      categoryId === 'doshas' ||
      viewId === 'yogas-doshas' ||
      viewId === 'modifications');
  const isHouses =
    !isLab &&
    !isWorkspace &&
    !isFunctional &&
    !isDomains &&
    !isTiming &&
    !isEvidence &&
    !isRelationalOrStructural &&
    !isSignsNakshatras &&
    !isAscendant &&
    !isDivisional &&
    !isYogaDosha &&
    (categoryId === 'houses' || viewId === 'houses');
  const isPlanets =
    !isLab &&
    !isWorkspace &&
    !isFunctional &&
    !isDomains &&
    !isTiming &&
    !isEvidence &&
    !isRelationalOrStructural &&
    !isSignsNakshatras &&
    !isAscendant &&
    !isDivisional &&
    !isYogaDosha &&
    !isHouses &&
    (categoryId === 'planets' || viewId === 'planets');
  const isOverviewOrAudit =
    !isLab &&
    !isWorkspace &&
    !isFunctional &&
    !isDomains &&
    !isTiming &&
    !isEvidence &&
    !isRelationalOrStructural &&
    !isSignsNakshatras &&
    !isAscendant &&
    !isDivisional &&
    !isYogaDosha &&
    !isHouses &&
    !isPlanets &&
    (categoryId === 'overview' || viewId === 'synthesis');

  return (
    <div className="space-y-5">
      {epistemic && (
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#DED6C8] pb-3 text-[11px] text-[#716B60]">
          <EpistemicBadgeInline envelope={epistemic} isLabMode={Boolean(isLabMode)} />
          <div className="flex flex-wrap items-center gap-3">
            {destination && destination.availability !== 'active' && (
              <span className="text-[11px] text-[#716B60]">
                {destination.availability === 'partial'
                  ? 'Focused lens over live chart dataset'
                  : destination.availability === 'deferred'
                  ? 'Local analytical tools (saved multi-chart persistence coming soon)'
                  : 'Exploratory view over live chart data'}
              </span>
            )}
            <span className="font-mono tabular-nums font-medium">
              {isLabMode
                ? `${formatMeasurementState(epistemic.measurementState, true)} · ceiling: ${formatTrustCeiling(epistemic.trustCeiling, true)}`
                : `${formatMeasurementState(epistemic.measurementState, false)} · ${formatTrustCeiling(epistemic.trustCeiling, false)}`}
            </span>
          </div>
        </div>
      )}

      {isLab && !isLabMode && (
        <AvailabilityStateBanner
          state="blocked"
          title="Administrator Laboratory Mode Required"
          message="This experimental model sandbox and calibration workbench is quarantined for administrator inspection only. Activate Lab Mode in the workspace header with an admin account to view experimental scalars."
        />
      )}

      {isLab && isLabMode && (viewId === 'sandbox' || destId === 'experimental-model-comparison') && (
        <ExperimentalModelSandboxView data={data} onInspectEntity={onInspectEntity} />
      )}

      {isLab &&
        isLabMode &&
        viewId !== 'sandbox' &&
        destId !== 'experimental-model-comparison' && (
          <RefinementWorkbenchView
            destination={destination}
            data={data}
            onInspectEntity={onInspectEntity}
          />
        )}

      {isWorkspace && (
        <AnalyticalWorkbenchWorkspace
          destination={destination}
          viewId={viewId}
          data={data}
          houseFrame={houseFrame}
          panelContext={panelContext}
          onInspectEntity={onInspectEntity}
          onNavigateView={onNavigateView}
        />
      )}

      {isFunctional && (
        <FunctionalIntelligenceWorkspace
          destination={destination}
          viewId={viewId}
          data={data}
          panelContext={panelContext}
          onInspectEntity={onInspectEntity}
          onNavigateView={onNavigateView}
        />
      )}

      {isDomains && (
        <LifeDomainsWorkspace
          destination={destination}
          viewId={viewId}
          data={data}
          panelContext={panelContext}
          onInspectEntity={onInspectEntity}
          onNavigateView={onNavigateView}
        />
      )}

      {isTiming && (
        <TimingIntelligenceWorkspace
          destination={destination}
          viewId={viewId}
          data={data}
          panelContext={panelContext}
          onInspectEntity={onInspectEntity}
          onNavigateView={onNavigateView}
        />
      )}

      {isEvidence && (
        <EvidenceReliabilityWorkspace
          destination={destination}
          viewId={viewId}
          data={data}
          bridge={bridge}
          panelContext={panelContext}
          onInspectEntity={onInspectEntity}
          onNavigateView={onNavigateView}
        />
      )}

      {isRelationalOrStructural && (
        <StructuralRelationalWorkspace
          destination={destination}
          viewId={viewId}
          data={data}
          panelContext={panelContext}
          onInspectEntity={onInspectEntity}
          onNavigateView={onNavigateView}
        />
      )}

      {isSignsNakshatras && (
        <SignsNakshatrasWorkspace
          destination={destination}
          data={data}
          panelContext={panelContext}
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
          panelContext={panelContext}
          onInspectEntity={onInspectEntity}
          onNavigateView={onNavigateView}
        />
      )}

      {isDivisional && (
        <DivisionalIntelligenceWorkspace
          destination={destination}
          data={data}
          panelContext={panelContext}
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
          panelContext={panelContext}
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
          panelContext={panelContext}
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
          panelContext={panelContext}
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
          isLabMode={isLabMode}
          panelContext={panelContext}
          onInspectEntity={onInspectEntity}
          onNavigateView={onNavigateView}
        />
      )}

      {/* Fallback if sliceKey mapped unexpectedly */}
      {!sliceKey && (
        <button
          type="button"
          onClick={() => {
            const route = sliceKeyToRoute('overview');
            onNavigateView(route.pillar, route.view);
          }}
          className="inline-flex min-h-[38px] items-center rounded-xl border border-[#DED6C8] bg-[#FDFBF7] px-3.5 py-2 text-xs font-bold text-[#302E29] hover:border-[#B8965A] cursor-pointer"
        >
          Return to Overview
        </button>
      )}
    </div>
  );
};

export default IntelligenceViewRenderer;
