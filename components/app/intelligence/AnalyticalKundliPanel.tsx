import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Compass,
  ExternalLink,
  Loader2,
  RotateCcw,
} from 'lucide-react';
import KundliChartCanvas, {
  KUNDLI_PLANET_CODE,
  type KundliOverlayTone,
} from '../KundliChartCanvas';
import AvailabilityStateBadge from './AvailabilityStateBadge';
import { useIntelligence } from './IntelligenceContext';
import {
  buildKundliOverlayForLens,
  KUNDLI_LENS_CATALOG,
  type KundliAnalyticalLensId,
} from './kundliOverlayAdapter';
import { SlidingSegmentedControl } from './ui/SlidingSegmentedControl';
import { TactileSwitch } from './ui/TactileSwitch';
import { useContainerBreakpoint } from './ui/useContainerBreakpoint';
import { CI_SELECTION } from './intelligenceDesignTokens';
import type { ChartIntelligenceHouseFrame } from './intelligenceTypes';

export interface AnalyticalKundliPanelProps {
  initialLens?: KundliAnalyticalLensId;
  houseFrame?: ChartIntelligenceHouseFrame;
  targetDate?: string;
  defaultSelectedPlanet?: string | null;
  hoveredPlanetExternal?: string | null;
  defaultSelectedHouse?: number | null;
  defaultSelectedYogaDoshaId?: string | null;
  hoveredYogaDoshaId?: string | null;
  hideInternalYogaDoshaPicker?: boolean;
  allowedLenses?: KundliAnalyticalLensId[];
  compact?: boolean;
  title?: string;
  onSelectPlanet?: (planetName: string) => void;
  onSelectHouse?: (houseNumber: number) => void;
  onSelectYogaDosha?: (id: string) => void;
  onInspectEntity?: (entityRef: string) => void;
  className?: string;
}

const SWATCH_COLOR: Record<KundliOverlayTone, string> = {
  support: '#2D6A4F',
  brass: '#B8965A',
  friction: '#9E4438',
  neutral: '#5C5449',
  muted: '#8B8275',
};

const FACT_TONE_CLASS: Record<KundliOverlayTone, string> = {
  support: 'text-[#23533D] font-bold',
  brass: 'text-[#8B6D34] font-bold',
  friction: 'text-[#9E4438] font-bold',
  neutral: 'text-[#3D3830] font-bold',
  muted: 'text-[#6E665B] font-semibold',
};

const AnalyticalKundliPanel: React.FC<AnalyticalKundliPanelProps> = ({
  initialLens = 'standard',
  houseFrame: houseFrameOverride,
  targetDate: targetDateOverride,
  defaultSelectedPlanet = null,
  hoveredPlanetExternal = null,
  defaultSelectedHouse = null,
  defaultSelectedYogaDoshaId = null,
  hoveredYogaDoshaId = null,
  hideInternalYogaDoshaPicker = false,
  allowedLenses,
  compact = false,
  title = 'Analytical Kundli Surface',
  onSelectPlanet,
  onSelectHouse,
  onSelectYogaDosha,
  onInspectEntity,
  className = '',
}) => {
  const {
    activeProfileId,
    chartStyle,
    setChartStyle,
    houseFrame: globalHouseFrame,
    targetDate: globalTargetDate,
    chartJson,
    loadingChartJson,
    chartJsonError,
    loadChartJson,
    retryChartJson,
    chartDailyTransits,
    getCachedSlice,
    loadSlice,
    getSliceError,
    retrySlice,
    openInspector,
  } = useIntelligence();

  const houseFrame = houseFrameOverride ?? globalHouseFrame;
  const effectiveTargetDate = targetDateOverride ?? globalTargetDate;
  const sliceOpts = useMemo(
    () => ({ houseFrame, targetDate: effectiveTargetDate }),
    [effectiveTargetDate, houseFrame]
  );

  const [activeLens, setActiveLens] = useState<KundliAnalyticalLensId>(initialLens);
  const [selectedPlanet, setSelectedPlanet] = useState<string | null>(defaultSelectedPlanet);
  const [hoveredPlanet, setHoveredPlanet] = useState<string | null>(null);
  const [selectedHouse, setSelectedHouse] = useState<number | null>(defaultSelectedHouse);
  const [hoveredHouse, setHoveredHouse] = useState<number | null>(null);
  const [selectedYogaDoshaId, setSelectedYogaDoshaId] = useState<string | null>(
    defaultSelectedYogaDoshaId
  );
  const { ref: containerRef, tier, isCompact } = useContainerBreakpoint<HTMLElement>();
  const [pairedDivision, setPairedDivision] = useState<'D9' | 'D10'>('D9');
  const [showD9InYogaDosha, setShowD9InYogaDosha] = useState<boolean>(false);
  const [showTransits, setShowTransits] = useState<boolean>(true);

  useEffect(() => {
    setActiveLens(initialLens);
  }, [initialLens]);

  useEffect(() => {
    if (defaultSelectedPlanet !== undefined) {
      setSelectedPlanet(defaultSelectedPlanet);
    }
  }, [defaultSelectedPlanet]);

  useEffect(() => {
    if (defaultSelectedHouse !== undefined) {
      setSelectedHouse(defaultSelectedHouse);
    }
  }, [defaultSelectedHouse]);

  useEffect(() => {
    if (defaultSelectedYogaDoshaId !== undefined) {
      setSelectedYogaDoshaId(defaultSelectedYogaDoshaId);
    }
  }, [defaultSelectedYogaDoshaId]);

  // Reset yoga/dosha selection cleanly when switching profiles
  useEffect(() => {
    setSelectedYogaDoshaId(defaultSelectedYogaDoshaId ?? null);
  }, [activeProfileId, defaultSelectedYogaDoshaId]);

  // Ensure chartJson is fetched lazily when mounted
  useEffect(() => {
    if (activeProfileId && !chartJson && !loadingChartJson && !chartJsonError) {
      void loadChartJson();
    }
  }, [activeProfileId, chartJson, chartJsonError, loadChartJson, loadingChartJson]);

  const activeLensDef = useMemo(
    () => KUNDLI_LENS_CATALOG.find((l) => l.id === activeLens) || KUNDLI_LENS_CATALOG[0],
    [activeLens]
  );

  // Lazy-fetch only the authorized slices required by the active lens (+ vargas when D9 yoga/dosha is toggled)
  useEffect(() => {
    if (!activeProfileId) return;
    for (const sliceKey of activeLensDef.requiredSlices) {
      if (!getCachedSlice(sliceKey, sliceOpts) && !getSliceError(sliceKey, sliceOpts)) {
        void loadSlice(sliceKey, false, sliceOpts);
      }
    }
    if (
      activeLens === 'yogas-doshas' &&
      showD9InYogaDosha &&
      !getCachedSlice('vargas', sliceOpts) &&
      !getSliceError('vargas', sliceOpts)
    ) {
      void loadSlice('vargas', false, sliceOpts);
    }
  }, [
    activeLens,
    activeLensDef.requiredSlices,
    activeProfileId,
    getCachedSlice,
    getSliceError,
    loadSlice,
    showD9InYogaDosha,
    sliceOpts,
  ]);

  const slicesBundle = useMemo(
    () => ({
      planets: getCachedSlice('planets', sliceOpts),
      houses: getCachedSlice('houses', sliceOpts),
      dispositors: getCachedSlice('dispositors', sliceOpts),
      yogas_doshas: getCachedSlice('yogas_doshas', sliceOpts),
      vargas: getCachedSlice('vargas', sliceOpts),
      temporal: getCachedSlice('temporal', sliceOpts),
    }),
    // Re-evaluated cleanly whenever cache updates or lens/frame/date changes
    [
      getCachedSlice,
      activeLens,
      houseFrame,
      effectiveTargetDate,
      activeProfileId,
      sliceOpts,
    ]
  );

  const missingOrFailedSlice = useMemo(() => {
    for (const sk of activeLensDef.requiredSlices) {
      const err = getSliceError(sk, sliceOpts);
      if (err) return { sliceKey: sk, error: err };
    }
    return null;
  }, [activeLensDef.requiredSlices, getSliceError, sliceOpts]);

  const isLoadingRequiredSlices = useMemo(() => {
    return activeLensDef.requiredSlices.some(
      (sk) => !getCachedSlice(sk, sliceOpts) && !getSliceError(sk, sliceOpts)
    );
  }, [activeLensDef.requiredSlices, getCachedSlice, getSliceError, sliceOpts]);

  const effectiveHoveredPlanet = hoveredPlanet ?? hoveredPlanetExternal;
  const effectiveYogaDoshaId = hoveredYogaDoshaId ?? selectedYogaDoshaId;

  const adapter = useMemo(
    () =>
      buildKundliOverlayForLens({
        lensId: activeLens,
        chartJson,
        houseFrame,
        slices: slicesBundle,
        dailyTransits: chartDailyTransits,
        selectedPlanet,
        hoveredPlanet: effectiveHoveredPlanet,
        selectedHouse,
        hoveredHouse,
        selectedYogaDoshaId: effectiveYogaDoshaId,
        pairedDivision,
        showTransits,
        showD9InYogaDosha,
      }),
    [
      activeLens,
      chartDailyTransits,
      chartJson,
      effectiveHoveredPlanet,
      effectiveYogaDoshaId,
      houseFrame,
      hoveredHouse,
      pairedDivision,
      selectedHouse,
      selectedPlanet,
      showD9InYogaDosha,
      showTransits,
      slicesBundle,
    ]
  );

  const handleInspect = useCallback(
    (entityRef: string) => {
      if (onInspectEntity) {
        onInspectEntity(entityRef);
      } else {
        openInspector(entityRef);
      }
    },
    [onInspectEntity, openInspector]
  );

  const handlePlanetClick = useCallback(
    (planetName: string) => {
      setSelectedHouse(null);
      if (onSelectPlanet) {
        setSelectedPlanet(planetName);
        onSelectPlanet(planetName);
        return;
      }
      setSelectedPlanet((prev) => (prev === planetName ? null : planetName));
    },
    [onSelectPlanet]
  );

  const handleHouseClick = useCallback(
    (houseNumber: number) => {
      setSelectedPlanet(null);
      if (onSelectHouse) {
        setSelectedHouse(houseNumber);
        onSelectHouse(houseNumber);
        return;
      }
      setSelectedHouse((prev) => (prev === houseNumber ? null : houseNumber));
    },
    [onSelectHouse]
  );

  const activeInspectedPlanetName = effectiveHoveredPlanet || selectedPlanet || adapter.resolvedFocusedPlanet;
  const activeInspectedHouseNum = !activeInspectedPlanetName ? hoveredHouse || selectedHouse : null;

  const activePlanetDetail = activeInspectedPlanetName
    ? adapter.planetDetails[activeInspectedPlanetName] || null
    : null;
  const activeHouseDetail =
    activeInspectedHouseNum !== null
      ? adapter.houseDetails[activeInspectedHouseNum] || null
      : null;

  const frameDisplayLabel = !activeLensDef.supportsFrameSwitch
    ? 'Whole-Sign Rashi (Harmonic Basis)'
    : houseFrame === 'sripati'
    ? 'Sripati Bhava'
    : houseFrame === 'placidus'
    ? 'KP Placidus'
    : 'Whole-Sign Rashi';

  const needsQuickPlanetSelector =
    activeLens === 'aspects' ||
    activeLens === 'lordship-kendra' ||
    activeLens === 'dispositors';

  const chartOverlayProps = useMemo(
    () => ({
      ...adapter.overlay,
      onHouseHover: setHoveredHouse,
      onPlanetHover: setHoveredPlanet,
    }),
    [adapter.overlay]
  );

  const pairedOverlayProps = useMemo(() => {
    if (!adapter.pairedDivisional) return undefined;
    return {
      ...adapter.pairedDivisional.overlay,
      onPlanetHover: setHoveredPlanet,
    };
  }, [adapter.pairedDivisional]);

  const activeYogaDosha = useMemo(() => {
    if (!adapter.resolvedYogaDoshaId) return null;
    return (
      adapter.yogaDoshaOptions.find((o) => o.id === adapter.resolvedYogaDoshaId) || null
    );
  }, [adapter.resolvedYogaDoshaId, adapter.yogaDoshaOptions]);

  return (
    <section
      ref={containerRef}
      aria-label={title}
      className={`ci-cq min-w-0 rounded-2xl bg-[#FFFFFF] border border-[#3D3830]/[0.14] shadow-[inset_0_1px_0_rgba(255,255,255,0.9),0_2px_8px_rgba(61,56,48,0.04)] p-4 sm:p-5 space-y-3 ${className}`.trim()}
    >
      {/* Top Header Row: Title + Frame Provenance + Synchronized North/South Switcher */}
      <div className="ci-cq-split-header" data-align="start">
        <div className="ci-cq-split-header-main min-w-0 space-y-1">
          <div className="flex flex-wrap items-center gap-2">
            <Compass className="h-4 w-4 text-[#C5A357] shrink-0" />
            <h2
              className={`font-cc-display font-bold text-[#3D3830] tracking-[-0.015em] ${
                isCompact ? 'text-[16.5px]' : 'text-[19px]'
              }`}
            >
              {title}
            </h2>
            {isLoadingRequiredSlices && (
              <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#6E665B]">
                <Loader2 className="h-3 w-3 animate-spin" />
                <span>Syncing lens…</span>
              </span>
            )}
          </div>
          <p className="text-[12px] text-[#5C5449] flex flex-wrap items-center gap-x-1.5 gap-y-0.5">
            <span className="font-bold text-[#3D3830]">{activeLensDef.label}</span>
            <span aria-hidden="true" className="text-[#8B8275]">·</span>
            <span className="font-semibold text-[#5C5449]">{frameDisplayLabel}</span>
            {adapter.frameShifts.length > 0 && activeLensDef.supportsFrameSwitch && (
              <>
                <span aria-hidden="true" className="text-[#8B8275]">·</span>
                <span className="text-[#8B6D34] font-medium ci-num">
                  {adapter.frameShifts.length} frame shift{adapter.frameShifts.length === 1 ? '' : 's'}
                </span>
              </>
            )}
          </p>
        </div>

        <div className="ci-cq-split-header-actions flex flex-wrap items-center gap-2 shrink-0">
          {(selectedPlanet || selectedHouse) && (
            <button
              type="button"
              onClick={() => {
                setSelectedPlanet(null);
                setSelectedHouse(null);
              }}
              className="inline-flex min-h-[34px] items-center gap-1 rounded-full border border-[#DED6C8] bg-[#FDFBF7] px-3 py-1 text-[11px] font-semibold text-[#5C5449] hover:text-[#3D3830] hover:border-[#B8965A] transition-[color,border-color] duration-150 cursor-pointer"
              title="Reset focused planet or house"
            >
              <RotateCcw className="h-3 w-3" />
              <span>Clear focus</span>
            </button>
          )}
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
        </div>
      </div>

      {/* Container-Responsive Lens Switcher (2-col <360px, 3-col 360-519px, clean pill wrap >=520px) */}
      {(() => {
        const visibleLenses =
          allowedLenses && allowedLenses.length > 0
            ? KUNDLI_LENS_CATALOG.filter((l) => allowedLenses.includes(l.id))
            : KUNDLI_LENS_CATALOG;
        if (visibleLenses.length <= 1) return null;
        const lensContainerCls = isCompact
          ? 'grid grid-cols-2 gap-1.5'
          : tier === 'narrow'
          ? 'grid grid-cols-3 gap-1.5'
          : 'flex flex-wrap items-center gap-1.5';
        return (
          <div
            role="tablist"
            aria-label="Analytical Kundli Lenses"
            className={lensContainerCls}
          >
            {visibleLenses.map((lensItem) => {
              const isCurrent = lensItem.id === activeLens;
              return (
                <button
                  key={lensItem.id}
                  type="button"
                  role="tab"
                  aria-selected={isCurrent}
                  title={`${lensItem.label} — ${lensItem.jyotishTerms}`}
                  onClick={() => setActiveLens(lensItem.id)}
                  className={`min-h-[32px] min-w-0 rounded-full px-3 py-1 text-[11.5px] transition-[background-color,color,border-color,box-shadow] duration-150 cursor-pointer truncate text-center ${
                    isCurrent
                      ? CI_SELECTION.activeTabCls
                      : CI_SELECTION.inactiveTabCls
                  }`}
                >
                  {lensItem.shortLabel}
                </button>
              );
            })}
          </div>
        );
      })()}

      {/* 1-Line Dynamic Analytical Question + Any Slice/Chart Status Notice */}
      <div className="ci-cq-split-header pt-0.5">
        <p className="ci-cq-split-header-main text-xs text-[#5C5449] leading-relaxed min-w-0">
          {activeLensDef.questionCaption}
        </p>
        <div className="ci-cq-split-header-actions flex items-center gap-2 shrink-0">
          {chartJsonError && (
            <AvailabilityStateBadge
              state="failed_retry"
              compact
              label="Chart Error"
              detail={chartJsonError}
              onRetry={() => void retryChartJson()}
            />
          )}
          {missingOrFailedSlice && (
            <AvailabilityStateBadge
              state="failed_retry"
              compact
              label={`${missingOrFailedSlice.sliceKey} error`}
              detail={missingOrFailedSlice.error}
              onRetry={() => void retrySlice(missingOrFailedSlice.sliceKey, sliceOpts)}
            />
          )}
          {!missingOrFailedSlice && adapter.partialDataWarning && !isLoadingRequiredSlices && (
            <AvailabilityStateBadge
              state="provisional"
              compact
              label="Partial Layer"
              detail={adapter.partialDataWarning}
            />
          )}
        </div>
      </div>

      {/* Yoga/Dosha D1 vs D1+D9 Pairing Sub-Control */}
      {activeLens === 'yogas-doshas' && (
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-[#DED6C8] bg-[#F1ECE3]/65 px-3.5 py-2">
          <span className="text-[11.5px] text-[#5C5449]">
            {activeYogaDosha
              ? `Spotlighting ${activeYogaDosha.name}`
              : 'Hover or click a Yoga/Dosha row to spotlight participants'}
          </span>
          <SlidingSegmentedControl
            size="sm"
            variant="card-pill"
            shape="pill"
            ariaLabel="Yoga and Dosha chart pairing"
            activeId={showD9InYogaDosha ? 'd1-d9' : 'd1'}
            onChange={(id) => setShowD9InYogaDosha(id === 'd1-d9')}
            items={[
              { id: 'd1', label: 'D1 Chart' },
              { id: 'd1-d9', label: 'D1 + D9 Navamsha' },
            ]}
          />
        </div>
      )}

      {/* Divisional Pairing Sub-Control (D9 vs D10) */}
      {adapter.pairedDivisional && activeLens === 'divisional-reinforcement' && (
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-[#DED6C8] bg-[#F1ECE3]/65 px-3.5 py-2">
          <span className="text-[11.5px] text-[#5C5449]">
            Synchronized harmonic pairing — hover any planet to cross-check placement across both charts.
          </span>
          <SlidingSegmentedControl
            size="sm"
            variant="card-pill"
            shape="pill"
            ariaLabel="Paired divisional chart"
            activeId={pairedDivision}
            onChange={(id) => {
              if (id === 'D9' || id === 'D10') setPairedDivision(id);
            }}
            items={[
              { id: 'D9', label: 'D9 Navamsha' },
              { id: 'D10', label: 'D10 Dashamsa' },
            ]}
          />
        </div>
      )}

      {/* Main Analytical Surface: Dual Paired Charts OR Single Chart + Contextual Inspector */}
      {adapter.pairedDivisional ? (
        <div className="space-y-4 min-w-0">
          <div className="ci-cq-chart-pair gap-4 items-start">
            <KundliChartCanvas
              chartStyle={chartStyle}
              title="Rashi (D1)"
              subtitle="Whole-Sign Natal"
              centerTitle="D1"
              centerSub="Natal"
              ascendantSignIndex={adapter.ascendantSignIndex}
              placements={adapter.d1Placements}
              natalPlanets={adapter.natalPlanets}
              selectedHouse={selectedHouse}
              selectedPlanet={selectedPlanet}
              onHouseClick={(h) => handleHouseClick(h)}
              onPlanetClick={(p) => handlePlanetClick(p)}
              overlay={chartOverlayProps}
              enableZoom
              maxWidthClass="max-w-[380px]"
              className="bg-[#FDFBF7] border-[#DED6C8]"
            />
            <KundliChartCanvas
              chartStyle={chartStyle}
              title={adapter.pairedDivisional.title}
              subtitle={adapter.pairedDivisional.subtitle}
              centerTitle={adapter.pairedDivisional.centerTitle}
              centerSub={adapter.pairedDivisional.centerSub}
              ascendantSignIndex={adapter.pairedDivisional.ascendantSignIndex}
              placements={adapter.pairedDivisional.placements}
              natalPlanets={adapter.natalPlanets}
              selectedPlanet={selectedPlanet}
              onPlanetClick={(p) => handlePlanetClick(p)}
              overlay={pairedOverlayProps}
              enableZoom
              maxWidthClass="max-w-[380px]"
              className="bg-[#FDFBF7] border-[#DED6C8]"
            />
          </div>

          {/* Legend Strip */}
          {adapter.legend.length > 0 && (
            <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 text-[11px] text-[#5C5449] px-1">
              {adapter.legend.map((entry) => (
                <span key={entry.label} className="inline-flex items-center gap-1.5">
                  <span
                    aria-hidden="true"
                    className={`inline-block shrink-0 ${
                      entry.swatchKind === 'dot'
                        ? 'h-2 w-2 rounded-full'
                        : entry.swatchKind === 'arc'
                        ? 'h-0.5 w-3.5 rounded-full'
                        : 'h-2.5 w-2.5 rounded-sm'
                    }`}
                    style={{
                      backgroundColor: SWATCH_COLOR[entry.tone],
                      opacity: entry.swatchKind === 'fill' ? 0.35 : 1,
                    }}
                  />
                  <span>{entry.label}</span>
                </span>
              ))}
            </div>
          )}

          {/* Bottom Inspector Readout in Paired Mode */}
          <div className="rounded-2xl border border-[#DED6C8] bg-[#FDFBF7] p-4 ci-cq-split-header">
            {activePlanetDetail ? (
              <div className="ci-cq-split-header-main space-y-1.5 min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <h3 className="font-cc-display text-base font-semibold text-[#3D3830]">
                    {activePlanetDetail.planet}
                  </h3>
                  <span className="text-[11px] text-[#8B8275] ci-num">
                    {activePlanetDetail.dms} · {activePlanetDetail.nakshatra}
                  </span>
                </div>
                <div className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-[#5C5449]">
                  {activePlanetDetail.facts.map((f) => (
                    <span key={`${f.label}-${f.value}`}>
                      <span className="text-[#8B8275]">{f.label}: </span>
                      <span className={f.tone ? FACT_TONE_CLASS[f.tone] : 'text-[#3D3830] font-medium'}>
                        {f.value}
                      </span>
                    </span>
                  ))}
                </div>
              </div>
            ) : (
              <p className="ci-cq-split-header-main text-xs text-[#5C5449] leading-relaxed min-w-0">
                {adapter.summaryNote} Hover or tap any Graha in either chart to compare D1 and {pairedDivision} standing side by side.
              </p>
            )}
            {activePlanetDetail && (
              <button
                type="button"
                onClick={() => handleInspect(activePlanetDetail.entityRef)}
                className="ci-cq-split-header-actions inline-flex shrink-0 items-center gap-1.5 rounded-xl border border-[#DED6C8] bg-[#FAF7F2] px-3 py-1.5 text-[11.5px] font-bold text-[#3D3830] hover:border-[#B8965A] transition-[border-color] duration-150 cursor-pointer"
              >
                <span>Open Full Lineage</span>
                <ExternalLink className="h-3 w-3 text-[#8B8275]" />
              </button>
            )}
          </div>
        </div>
      ) : (
        <div className="ci-cq-grid-2-asym gap-3.5 items-start min-w-0">
          {/* Left: Interactive Kundli SVG + Compact Legend */}
          <div className="space-y-2 min-w-0">
            <KundliChartCanvas
              chartStyle={chartStyle}
              title={`D1 · ${frameDisplayLabel}`}
              subtitle={activeLensDef.jyotishTerms.split('·')[0]?.trim()}
              centerTitle="D1"
              centerSub={frameDisplayLabel.split(' ')[0]}
              ascendantSignIndex={adapter.ascendantSignIndex}
              placements={adapter.d1Placements}
              natalPlanets={adapter.natalPlanets}
              selectedHouse={selectedHouse}
              selectedPlanet={selectedPlanet ?? adapter.resolvedFocusedPlanet}
              onHouseClick={(h) => handleHouseClick(h)}
              onPlanetClick={(p) => handlePlanetClick(p)}
              overlay={chartOverlayProps}
              enableZoom
              maxWidthClass={compact ? 'max-w-[480px] w-full' : 'max-w-[520px] w-full'}
              className="bg-[#FAF7F2]/65 border-[#DED6C8]"
            />

            {adapter.legend.length > 0 && (
              <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 text-[11px] text-[#5C5449] px-1">
                {adapter.legend.map((entry) => (
                  <span key={entry.label} className="inline-flex items-center gap-1.5">
                    <span
                      aria-hidden="true"
                      className={`inline-block shrink-0 ${
                        entry.swatchKind === 'dot'
                          ? 'h-2 w-2 rounded-full'
                          : entry.swatchKind === 'arc'
                          ? 'h-0.5 w-3.5 rounded-full'
                          : 'h-2.5 w-2.5 rounded-sm'
                      }`}
                      style={{
                        backgroundColor: SWATCH_COLOR[entry.tone],
                        opacity: entry.swatchKind === 'fill' ? 0.35 : 1,
                      }}
                    />
                    <span>{entry.label}</span>
                  </span>
                ))}
              </div>
            )}
          </div>

          {/* Right: Lens Sub-Controls & Contextual Evidence Inspector */}
          <div className="space-y-3 min-w-0">
            {/* Touch-friendly quick Graha focus bar for arc/link lenses */}
            {needsQuickPlanetSelector && (
              <div className="rounded-2xl border border-[#DED6C8] bg-[#FDFBF7] p-3 space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[11px] font-semibold uppercase tracking-[0.06em] text-[#8B8275]">
                    Focus Graha
                  </span>
                  {selectedPlanet && (
                    <button
                      type="button"
                      onClick={() => setSelectedPlanet(null)}
                      className="text-[11px] font-semibold text-[#8B6D34] hover:underline cursor-pointer"
                    >
                      Auto / All
                    </button>
                  )}
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {adapter.focusCandidates.map((pName) => {
                    const isFocused = activeInspectedPlanetName === pName;
                    return (
                      <button
                        key={pName}
                        type="button"
                        onClick={() => handlePlanetClick(pName)}
                        onMouseEnter={() => setHoveredPlanet(pName)}
                        onMouseLeave={() => setHoveredPlanet(null)}
                        className={`min-h-[30px] rounded-xl px-2.5 py-1 text-[11.5px] transition-[background-color,color,border-color,box-shadow] duration-150 cursor-pointer ${
                          isFocused
                            ? CI_SELECTION.contextualActiveCls
                            : 'bg-[#FFFFFF] text-[#3D3830] border border-[#3D3830]/[0.14] font-bold hover:border-[#C5A357]'
                        }`}
                      >
                        {KUNDLI_PLANET_CODE[pName] || pName.slice(0, 2)} · {pName}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Yoga / Dosha Picker (shown unless parent master-detail handles selection) */}
            {activeLens === 'yogas-doshas' &&
              !hideInternalYogaDoshaPicker &&
              adapter.yogaDoshaOptions.length > 0 && (
              <div className="rounded-2xl border border-[#DED6C8] bg-[#FDFBF7] p-3 space-y-2">
                <span className="text-[11px] font-semibold uppercase tracking-[0.06em] text-[#8B8275]">
                  Select Configuration to Spotlight
                </span>
                <div className="max-h-[190px] overflow-y-auto space-y-1.5 pr-0.5">
                  {adapter.yogaDoshaOptions.map((opt) => {
                    const isPicked = opt.id === adapter.resolvedYogaDoshaId;
                    const qualText = opt.qualificationState.replace(/_/g, ' ');
                    return (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => {
                          setSelectedYogaDoshaId(opt.id);
                          onSelectYogaDosha?.(opt.id);
                        }}
                        className={`w-full text-left rounded-xl px-2.5 py-2 border transition-[background-color,border-color] duration-150 cursor-pointer ${
                          isPicked
                            ? 'bg-[#F1ECE3] border-[#B8965A]'
                            : 'bg-[#FAF7F2]/60 border-[#DED6C8]/80 hover:border-[#B8965A]/60'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-xs font-bold text-[#3D3830] truncate">
                            {opt.name}
                          </span>
                          <span
                            className={`text-[10.5px] font-semibold shrink-0 ${
                              opt.kind === 'yoga' ? 'text-[#2D6A4F]' : 'text-[#9E4438]'
                            }`}
                          >
                            {opt.kind === 'yoga' ? 'Yoga' : 'Dosha'} · {qualText}
                          </span>
                        </div>
                        <p className="text-[11px] text-[#5C5449] mt-0.5 truncate">
                          {opt.participants.map((p) => p.subject).join(', ') || 'Chart configuration'}
                        </p>
                      </button>
                    );
                  })}
                </div>
                {activeYogaDosha && (
                  <div className="pt-1 border-t border-[#DED6C8]/70 flex items-center justify-between gap-2">
                    <span className="text-[11px] text-[#5C5449] line-clamp-2">
                      {activeYogaDosha.summary}
                    </span>
                    <button
                      type="button"
                      onClick={() => handleInspect(activeYogaDosha.entityRef)}
                      className="inline-flex shrink-0 items-center gap-1 text-[11px] font-bold text-[#8B6D34] hover:underline cursor-pointer"
                    >
                      <span>Lineage</span>
                      <ExternalLink className="h-3 w-3" />
                    </button>
                  </div>
                )}
              </div>
            )}

            {/* Timing & Gochar Transit Toggle */}
            {activeLens === 'timing-transit' && (
              <div className="rounded-2xl border border-[#DED6C8] bg-[#FDFBF7] px-3.5 py-2.5 flex items-center justify-between gap-3">
                <span className="text-xs text-[#5C5449]">Plot sky Gochar planets over natal signs</span>
                <TactileSwitch
                  size="sm"
                  variant="brass"
                  checked={showTransits}
                  onChange={setShowTransits}
                  label="Transits"
                />
              </div>
            )}

            {/* Contextual Entity Inspector Card */}
            <div className="rounded-2xl border border-[#3D3830]/[0.12] bg-[#FAF7F2]/70 p-3.5 space-y-2.5">
              {activePlanetDetail ? (
                <>
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <p className="text-[11px] font-bold uppercase tracking-[0.07em] text-[#5C5449]">
                        {hoveredPlanet ? 'Hover Preview' : 'Selected Graha'}
                      </p>
                      <h3 className="font-cc-display text-[17px] font-bold text-[#3D3830]">
                        {activePlanetDetail.planet}
                      </h3>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleInspect(activePlanetDetail.entityRef)}
                      className="inline-flex items-center gap-1 rounded-xl border border-[#3D3830]/[0.16] bg-[#FFFFFF] px-2.5 py-1 text-[11px] font-bold text-[#3D3830] hover:border-[#C5A357] transition-[border-color] duration-150 cursor-pointer shrink-0"
                    >
                      <span>Lineage</span>
                      <ExternalLink className="h-3 w-3 text-[#8B6D34]" />
                    </button>
                  </div>

                  <dl className="grid grid-cols-1 sm:grid-cols-2 gap-x-4 gap-y-1.5 text-[12px] border-t border-[#3D3830]/10 pt-2">
                    {activePlanetDetail.facts.map((fact) => (
                      <div
                        key={`${fact.label}-${fact.value}`}
                        className="py-1 flex items-baseline justify-between gap-2 border-b border-[#3D3830]/[0.08]"
                      >
                        <dt className="text-[11.5px] font-semibold text-[#5C5449] shrink-0">
                          {fact.label}
                        </dt>
                        <dd
                          className={`text-right ci-num tabular-nums ${
                            fact.tone ? FACT_TONE_CLASS[fact.tone] : 'text-[#3D3830] font-bold'
                          }`}
                        >
                          {fact.value}
                        </dd>
                      </div>
                    ))}
                  </dl>

                  {activePlanetDetail.note && (
                    <p className="text-[12px] text-[#5C5449] leading-relaxed pt-1 border-t border-[#3D3830]/10">
                      {activePlanetDetail.note}
                    </p>
                  )}
                </>
              ) : activeHouseDetail ? (
                <>
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <p className="text-[11px] font-bold uppercase tracking-[0.07em] text-[#5C5449]">
                        {hoveredHouse ? 'House Hover' : 'Selected Bhava'}
                      </p>
                      <h3 className="font-cc-display text-[17px] font-bold text-[#3D3830]">
                        House {activeHouseDetail.houseNumber} · {activeHouseDetail.signName}
                      </h3>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleInspect(activeHouseDetail.entityRef)}
                      className="inline-flex items-center gap-1 rounded-xl border border-[#3D3830]/[0.16] bg-[#FFFFFF] px-2.5 py-1 text-[11px] font-bold text-[#3D3830] hover:border-[#C5A357] transition-[border-color] duration-150 cursor-pointer shrink-0"
                    >
                      <span>Lineage</span>
                      <ExternalLink className="h-3 w-3 text-[#8B6D34]" />
                    </button>
                  </div>

                  <dl className="grid grid-cols-1 sm:grid-cols-2 gap-x-4 gap-y-1.5 text-[12px] border-t border-[#3D3830]/10 pt-2">
                    {activeHouseDetail.facts.map((fact) => (
                      <div
                        key={`${fact.label}-${fact.value}`}
                        className="py-1 flex items-baseline justify-between gap-2 border-b border-[#3D3830]/[0.08]"
                      >
                        <dt className="text-[11.5px] font-semibold text-[#5C5449] shrink-0">
                          {fact.label}
                        </dt>
                        <dd
                          className={`text-right ci-num tabular-nums ${
                            fact.tone ? FACT_TONE_CLASS[fact.tone] : 'text-[#3D3830] font-bold'
                          }`}
                        >
                          {fact.value}
                        </dd>
                      </div>
                    ))}
                    <div className="py-1 flex items-baseline justify-between gap-2 border-b border-[#3D3830]/[0.08]">
                      <dt className="text-[11.5px] font-semibold text-[#5C5449] shrink-0">
                        Occupants
                      </dt>
                      <dd className="text-right text-[#3D3830] font-bold">
                        {activeHouseDetail.occupants.length > 0
                          ? activeHouseDetail.occupants.join(', ')
                          : 'Empty'}
                      </dd>
                    </div>
                  </dl>
                </>
              ) : (
                <div className="space-y-2">
                  <p className="text-[10.5px] font-semibold uppercase tracking-[0.08em] text-[#8B8275]">
                    Lens Readout
                  </p>
                  <p className="text-xs text-[#3D3830] leading-relaxed">
                    {adapter.summaryNote}
                  </p>
                  <p className="text-[11px] text-[#8B8275]">
                    Hover or click any Graha or house diamond/cell on the chart to inspect authorized values and evidence lineage.
                  </p>
                </div>
              )}

              {/* Active Frame Shifts Disclosure */}
              {adapter.frameShifts.length > 0 && activeLensDef.supportsFrameSwitch && (
                <div className="pt-2 border-t border-[#DED6C8]/70 space-y-1">
                  <p className="text-[10.5px] font-semibold uppercase tracking-[0.06em] text-[#8B6D34]">
                    {frameDisplayLabel} vs Whole-Sign Shifts
                  </p>
                  <p className="text-[11px] text-[#5C5449] ci-num">
                    {adapter.frameShifts
                      .map((s) => `${s.planet}: H${s.d1House} → H${s.activeHouse}`)
                      .join(' · ')}
                  </p>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </section>
  );
};

export default AnalyticalKundliPanel;
