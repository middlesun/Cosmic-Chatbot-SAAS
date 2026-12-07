import React, { useEffect } from 'react';
import { Link } from 'react-router-dom';
import { AlertTriangle, ArrowUpRight, Compass, RefreshCw } from 'lucide-react';
import ChartViewer, {
  type ChartIntelligenceCrossLinkOptions,
  type VedicTabId,
} from '../ChartViewer';
import { useIntelligence } from './IntelligenceContext';
import type {
  ChartIntelligencePillarId,
  ChartIntelligenceViewId,
} from './intelligenceTypes';
import { SlidingSegmentedControl } from './ui/SlidingSegmentedControl';

export interface BirthChartFullViewProps {
  initialVedicTab?: VedicTabId;
  initialVargaCode?: string;
  compactHeader?: boolean;
  hostContext?: 'view' | 'modal' | 'panel' | 'divisional';
  onVedicTabChange?: (tab: VedicTabId) => void;
  onNavigateIntelligence?: (
    pillar: ChartIntelligencePillarId,
    view: ChartIntelligenceViewId,
    options?: ChartIntelligenceCrossLinkOptions
  ) => void;
  className?: string;
}

export const BirthChartFullView: React.FC<BirthChartFullViewProps> = ({
  initialVedicTab = 'chart',
  initialVargaCode,
  compactHeader = false,
  hostContext = 'view',
  onVedicTabChange,
  onNavigateIntelligence,
  className = '',
}) => {
  const {
    profiles,
    activeProfileId,
    chartStyle,
    setChartStyle,
    chartJson,
    chartJsonProfileId,
    chartDailyTransits,
    chartProfileGender,
    chartDossier,
    chartLifeContextCompleteness,
    loadingChartJson,
    chartJsonError,
    loadChartJson,
    retryChartJson,
    updateCachedDossier,
    chartProvenance,
    isPreviewMode,
  } = useIntelligence();

  useEffect(() => {
    if (activeProfileId) {
      void loadChartJson();
    }
  }, [activeProfileId, loadChartJson]);

  const activeProfileMeta = profiles.find((p) => p.id === activeProfileId) || null;
  const hasEntryForActiveProfile = chartJsonProfileId === activeProfileId;
  const hasMatchingChart = Boolean(chartJson && hasEntryForActiveProfile);

  if (!activeProfileId) {
    return (
      <div className={`rounded-3xl border border-[#DED6C8] bg-[#FDFBF7] p-6 text-center space-y-2 ${className}`}>
        <Compass className="h-5 w-5 text-[#B8965A] mx-auto" />
        <p className="text-sm font-medium text-[#3D3830]">Select a birth profile to inspect its full chart.</p>
      </div>
    );
  }

  if (loadingChartJson || (!hasEntryForActiveProfile && !chartJsonError)) {
    return (
      <div className={`ci-cq space-y-4 min-w-0 ${className}`} aria-busy="true" aria-label="Loading Birth Chart">
        <div className="h-14 animate-pulse rounded-2xl bg-[#EBE5DA]/80" />
        <div className="ci-cq-chart-pair gap-4">
          <div className="h-[320px] animate-pulse rounded-3xl bg-[#EBE5DA]/75" />
          <div className="h-[320px] animate-pulse rounded-3xl bg-[#EBE5DA]/60" />
        </div>
        <div className="h-44 animate-pulse rounded-3xl bg-[#EBE5DA]/50" />
      </div>
    );
  }

  if (chartJsonError && !hasMatchingChart) {
    return (
      <div className={`rounded-3xl border border-[#9E4438]/30 bg-[#FDFBF7] p-6 space-y-3 ${className}`}>
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="space-y-1">
            <p className="text-[11px] font-semibold uppercase tracking-wider text-[#9E4438]">
              Birth Chart Unavailable
            </p>
            <h3 className="ci-serif-display text-xl font-semibold text-[#3D3830]">
              Unable to Load Full Kundli &amp; Divisional Data
            </h3>
            <p className="text-xs text-[#5C5449]">{chartJsonError}</p>
          </div>
          <button
            type="button"
            onClick={() => void retryChartJson()}
            className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl bg-[#25221E] px-4 py-2 text-xs font-extrabold text-[#FAF7F2] hover:bg-[#332E28] transition-[background-color] duration-150 cursor-pointer"
          >
            <RefreshCw className="h-3.5 w-3.5" />
            <span>Retry</span>
          </button>
        </div>
      </div>
    );
  }

  if (!hasMatchingChart || !chartJson) {
    return (
      <div className={`rounded-3xl border border-[#DED6C8] bg-[#FDFBF7] p-6 space-y-3 ${className}`}>
        <div className="space-y-1">
          <p className="text-[11px] font-semibold uppercase tracking-wider text-[#8B8275]">
            Chart Activation Needed
          </p>
          <h3 className="ci-serif-display text-xl font-semibold text-[#3D3830]">
            {activeProfileMeta?.name || 'This profile'} has no compiled Birth Chart yet
          </h3>
          <p className="text-xs text-[#5C5449] leading-relaxed max-w-2xl">
            Activate this birth profile in Profiles to compute D1–D60 divisional charts, KP cusps, Vimshottari Dashas, Ashtakavarga, Shadbala, and Jaimini signatures.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2.5">
          {!isPreviewMode && (
            <Link
              to="/app/profiles"
              className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl bg-[#25221E] px-4 py-2 text-xs font-extrabold text-[#FAF7F2] hover:bg-[#332E28] transition-[background-color] duration-150"
            >
              <span>Open Profiles</span>
              <ArrowUpRight className="h-3.5 w-3.5" />
            </Link>
          )}
          <button
            type="button"
            onClick={() => void retryChartJson()}
            className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl border border-[#DED6C8] bg-[#FAF7F2] px-3.5 py-2 text-xs font-bold text-[#3D3830] hover:border-[#B8965A] transition-[border-color] duration-150 cursor-pointer"
          >
            <RefreshCw className="h-3.5 w-3.5" />
            <span>Check Again</span>
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className={`ci-cq space-y-4 min-w-0 ${className}`}>
      {/* Compact Chart Style & Intelligence Cross-Links Bar */}
      <section
        aria-label="Chart layout style and intelligence shortcuts"
        className={`rounded-2xl border border-[#DED6C8] bg-[#FDFBF7] ${
          compactHeader ? 'px-3 py-2' : 'px-3.5 py-2.5 sm:px-4'
        } text-xs text-[#5C5449] space-y-2 min-w-0`}
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <SlidingSegmentedControl
            size="sm"
            variant="oat-bar"
            shape="pill"
            ariaLabel="Chart layout style"
            activeId={chartStyle}
            onChange={(id) => {
              if (id === 'north' || id === 'south') setChartStyle(id);
            }}
            items={[
              { id: 'north', label: 'North' },
              { id: 'south', label: 'South' },
            ]}
          />

          {onNavigateIntelligence && hostContext !== 'divisional' && (
            <div className="flex flex-wrap items-center gap-1.5 shrink-0">
              <button
                type="button"
                onClick={() => onNavigateIntelligence('divisional', 'cross-divisional-comparison')}
                className="inline-flex items-center gap-0.5 rounded-lg border border-[#DED6C8] bg-[#FAF7F2] px-2 py-1 text-[10.5px] font-bold text-[#3D3830] hover:border-[#B8965A] cursor-pointer whitespace-nowrap"
              >
                <span>Divisional Intelligence</span>
                <ArrowUpRight className="h-3 w-3 text-[#B8965A]" />
              </button>
              <button
                type="button"
                onClick={() => onNavigateIntelligence('planets', 'planetary-comparison-matrix')}
                className="inline-flex items-center gap-0.5 rounded-lg border border-[#DED6C8] bg-[#FAF7F2] px-2 py-1 text-[10.5px] font-bold text-[#3D3830] hover:border-[#B8965A] cursor-pointer whitespace-nowrap"
              >
                <span>Planets</span>
                <ArrowUpRight className="h-3 w-3 text-[#B8965A]" />
              </button>
              <button
                type="button"
                onClick={() => onNavigateIntelligence('timing', 'current-period-overview')}
                className="inline-flex items-center gap-0.5 rounded-lg border border-[#DED6C8] bg-[#FAF7F2] px-2 py-1 text-[10.5px] font-bold text-[#3D3830] hover:border-[#B8965A] cursor-pointer whitespace-nowrap"
              >
                <span>Timing</span>
                <ArrowUpRight className="h-3 w-3 text-[#B8965A]" />
              </button>
            </div>
          )}
        </div>

        {chartProvenance?.provenanceMismatchNote && (
          <p className="flex items-start gap-1.5 border-t border-[#DED6C8]/80 pt-2 text-[11.5px] text-[#9E4438]">
            <AlertTriangle className="h-3.5 w-3.5 shrink-0 mt-0.5 text-[#9E4438]" />
            <span>{chartProvenance.provenanceMismatchNote}</span>
          </p>
        )}
      </section>

      {/* Complete Original Birth Chart Engine */}
      <div className="min-w-0">
        <ChartViewer
          key={activeProfileId}
          chart={chartJson}
          dailyTransits={chartDailyTransits}
          initialVedicTab={initialVedicTab}
          initialVargaCode={initialVargaCode}
          controlledChartStyle={chartStyle}
          onChartStyleChange={setChartStyle}
          onVedicTabChange={onVedicTabChange}
          externalKey={activeProfileId}
          profileId={activeProfileId}
          gender={chartProfileGender}
          dossier={chartDossier}
          lifeContextCompleteness={chartLifeContextCompleteness}
          onDossierRefreshed={(nextDossier) => updateCachedDossier(activeProfileId, nextDossier)}
          onNavigateIntelligence={onNavigateIntelligence}
        />
      </div>
    </div>
  );
};

export default BirthChartFullView;
