import React, { useMemo } from 'react';
import { Eye, Clock3, Radio, Compass, Sparkles, Lock } from 'lucide-react';
import CustomSelect, { type CustomSelectOption } from '../CustomSelect';
import type { TransitPlanetName, TransitTrackerMode } from '../../../lib/transitTrackerTypes';
import { PLANET_ORDER, PLANET_VISUALS, ZODIAC_SIGNS, ZODIAC_SYMBOLS } from './transitHelpers';
import type { ActiveDashaHighlights } from './TransitKundliChart';

interface TransitControlsPanelProps {
  mode: TransitTrackerMode;
  onModeChange: (nextMode: TransitTrackerMode) => void;
  effectiveLagnaIndex: number;
  natalLagnaIndex: number | null;
  profileLabel: string | null;
  onUniversalLagnaChange: (nextSignIndex: number) => void;
  showAspects: boolean;
  onToggleAspects: () => void;
  showDegrees: boolean;
  onToggleDegrees: () => void;
  showDaysLeft: boolean;
  onToggleDaysLeft: () => void;
  isRealTime: boolean;
  onToggleRealTime: () => void;
  selectedAspectPlanets: TransitPlanetName[];
  onToggleAspectPlanet: (planet: TransitPlanetName) => void;
  onSelectAllAspects: () => void;
  onClearAllAspects: () => void;
  showDashaHighlights: boolean;
  onToggleDashaHighlights: () => void;
  dashaHighlights: ActiveDashaHighlights;
  manualMahadasha: TransitPlanetName | null;
  manualAntardasha: TransitPlanetName | null;
  manualPratyantardasha: TransitPlanetName | null;
  onManualDashaChange: (
    level: 'md' | 'ad' | 'pd',
    planet: TransitPlanetName | null
  ) => void;
  theme?: 'default' | 'violet';
}

const FEATURE_ACTIVE_CLS =
  'bg-gradient-to-b from-[#D2BD96] to-[#BFA67A] text-[#171512] border-[#E6D6B8]/60 shadow-[inset_0_1px_0_rgba(255,250,235,0.65),0_6px_14px_-4px_rgba(12,9,5,0.5)]';
const FEATURE_IDLE_CLS =
  'bg-white/[0.06] text-[#FAF7F2]/88 border-white/[0.12] hover:bg-white/[0.11] hover:border-white/[0.2]';

export const TransitControlsPanel: React.FC<TransitControlsPanelProps> = ({
  mode,
  onModeChange,
  effectiveLagnaIndex,
  natalLagnaIndex,
  profileLabel,
  onUniversalLagnaChange,
  showAspects,
  onToggleAspects,
  showDegrees,
  onToggleDegrees,
  showDaysLeft,
  onToggleDaysLeft,
  isRealTime,
  onToggleRealTime,
  selectedAspectPlanets,
  onToggleAspectPlanet,
  onSelectAllAspects,
  onClearAllAspects,
  showDashaHighlights,
  onToggleDashaHighlights,
  dashaHighlights,
  manualMahadasha,
  manualAntardasha,
  manualPratyantardasha,
  onManualDashaChange,
  theme = 'default',
}) => {
  const isViolet = theme === 'violet';
  const signOptions = useMemo<CustomSelectOption[]>(
    () =>
      ZODIAC_SIGNS.map((sign, idx) => ({
        value: String(idx),
        label: `${ZODIAC_SYMBOLS[idx]}  ${sign}`,
        hint: `House 1 · ${idx + 1}`,
      })),
    []
  );

  const planetOptions = useMemo<CustomSelectOption[]>(
    () => [
      { value: '', label: 'None' },
      ...PLANET_ORDER.map((name) => ({
        value: name,
        label: `${PLANET_VISUALS[name].glyph}  ${name}`,
      })),
    ],
    []
  );

  const isPersonalLocked = mode === 'personal' && natalLagnaIndex !== null;

  return (
    <div className="space-y-2.5 min-w-0">
      {/* Mode Switcher: Personal vs Universal */}
      <div
        className={`rounded-2xl p-3 backdrop-blur-md space-y-2 ${
          isViolet
            ? 'border border-white/[0.08] bg-[#14181E]'
            : 'border border-white/[0.13] bg-[#14181E]/68'
        }`}
      >
        <div className="flex items-center justify-between gap-2">
          <span className="text-[10.5px] font-bold uppercase tracking-[0.14em] text-[#D2BD96]">
            Reference Frame
          </span>
          <span className="text-[11px] text-[#C8C0B4]">
            {mode === 'personal' ? 'Natal Lagna' : 'Manual Sign'}
          </span>
        </div>

        <div
          className={`grid grid-cols-2 gap-1 rounded-xl p-1 border ${
            isViolet
              ? 'bg-[#101318] border-white/[0.06]'
              : 'bg-black/25 border-white/[0.08]'
          }`}
        >
          {(['personal', 'universal'] as const).map((item) => {
            const active = mode === item;
            return (
              <button
                key={item}
                type="button"
                onClick={() => onModeChange(item)}
                className={`min-h-[36px] rounded-lg px-2.5 text-xs font-bold capitalize transition-all duration-150 ${
                  active
                    ? 'bg-gradient-to-b from-[#D2BD96] to-[#BFA67A] text-[#171512] shadow-[inset_0_1px_0_rgba(255,250,235,0.65)]'
                    : 'text-[#FAF7F2]/78 hover:text-[#FAF7F2] hover:bg-white/[0.06]'
                }`}
              >
                {item}
              </button>
            );
          })}
        </div>

        {/* Ascendant Selector */}
        <div className="pt-1 space-y-1.5">
          <div className="flex items-center justify-between gap-2">
            <label className="text-[10.5px] font-semibold uppercase tracking-[0.12em] text-[#C8C0B4]">
              Ascendant Sign
            </label>
            {isPersonalLocked && (
              <span className="inline-flex items-center gap-1 text-[10.5px] font-medium text-[#E6D6B8]/85">
                <Lock className="h-3 w-3" aria-hidden="true" />
                <span>{profileLabel || 'Profile'}</span>
              </span>
            )}
          </div>

          <CustomSelect
            value={String(effectiveLagnaIndex)}
            onChange={(val) => onUniversalLagnaChange(Number(val))}
            options={signOptions}
            variant={isViolet ? 'violet' : 'dark'}
            size="sm"
            disabled={isPersonalLocked}
            ariaLabel="Select Ascendant sign"
            icon={<Compass className="h-3.5 w-3.5 text-[#D2BD96]" />}
            boldTrigger
          />
          {mode === 'personal' && natalLagnaIndex === null && (
            <p className="text-[11px] leading-snug text-[#E6D6B8]/80">
              No saved natal Lagna on this profile — using selectable sign temporarily without modifying profile data.
            </p>
          )}
        </div>
      </div>

      {/* Display Features 2×2 Grid */}
      <div
        className={`rounded-2xl p-3 backdrop-blur-md space-y-2 ${
          isViolet
            ? 'border border-white/[0.08] bg-[#14181E]'
            : 'border border-white/[0.13] bg-[#14181E]/68'
        }`}
      >
        <div className="flex items-center justify-between">
          <span className="text-[10.5px] font-bold uppercase tracking-[0.14em] text-[#C8C0B4]">
            Display Features
          </span>
          <Eye className="h-3.5 w-3.5 text-[#C8C0B4]/70" aria-hidden="true" />
        </div>

        <div className="grid grid-cols-2 gap-1.5">
          <button
            type="button"
            onClick={onToggleAspects}
            aria-pressed={showAspects}
            className={`min-h-[36px] rounded-xl border px-2 text-[11px] font-bold uppercase tracking-[0.06em] transition-all duration-150 ${
              showAspects ? FEATURE_ACTIVE_CLS : FEATURE_IDLE_CLS
            }`}
          >
            Aspects
          </button>
          <button
            type="button"
            onClick={onToggleDegrees}
            aria-pressed={showDegrees}
            className={`min-h-[36px] rounded-xl border px-2 text-[11px] font-bold uppercase tracking-[0.06em] transition-all duration-150 ${
              showDegrees ? FEATURE_ACTIVE_CLS : FEATURE_IDLE_CLS
            }`}
          >
            Degrees
          </button>
          <button
            type="button"
            onClick={onToggleDaysLeft}
            aria-pressed={showDaysLeft}
            className={`min-h-[36px] rounded-xl border px-2 text-[11px] font-bold uppercase tracking-[0.06em] transition-all duration-150 ${
              showDaysLeft ? FEATURE_ACTIVE_CLS : FEATURE_IDLE_CLS
            }`}
          >
            Days Left
          </button>
          <button
            type="button"
            onClick={onToggleRealTime}
            aria-pressed={isRealTime}
            className={`min-h-[36px] rounded-xl border px-2 text-[11px] font-bold uppercase tracking-[0.06em] inline-flex items-center justify-center gap-1.5 transition-all duration-150 ${
              isRealTime ? FEATURE_ACTIVE_CLS : FEATURE_IDLE_CLS
            }`}
          >
            <Radio
              className={`h-3 w-3 ${isRealTime ? 'animate-pulse text-[#171512]' : 'text-[#C8C0B4]'}`}
              aria-hidden="true"
            />
            <span>Real Time</span>
          </button>
        </div>

        {/* Aspect Planet Filter */}
        {showAspects && (
          <div className="pt-2.5 border-t border-white/[0.1] space-y-2">
            <div className="flex items-center justify-between gap-2">
              <span className="text-[10px] font-bold uppercase tracking-[0.12em] text-[#C8C0B4]">
                Filter Aspects
              </span>
              <div className="flex items-center gap-2 text-[10.5px] font-bold">
                <button
                  type="button"
                  onClick={onSelectAllAspects}
                  className="text-[#E6D6B8] hover:underline"
                >
                  All
                </button>
                <span className="text-white/25" aria-hidden="true">·</span>
                <button
                  type="button"
                  onClick={onClearAllAspects}
                  className="text-[#C8C0B4] hover:text-[#FAF7F2] hover:underline"
                >
                  None
                </button>
              </div>
            </div>

            <div className="flex flex-wrap gap-1.5">
              {PLANET_ORDER.map((planet) => {
                const active = selectedAspectPlanets.includes(planet);
                return (
                  <button
                    key={planet}
                    type="button"
                    onClick={() => onToggleAspectPlanet(planet)}
                    aria-pressed={active}
                    className={`rounded-lg border px-2 py-1 text-[11px] font-semibold transition-all duration-150 ${
                      active
                        ? 'text-[#181226] border-transparent font-bold'
                        : 'bg-white/[0.05] text-[#FAF7F2]/75 border-white/[0.12] hover:bg-white/[0.1]'
                    }`}
                    style={
                      active
                        ? { backgroundColor: PLANET_VISUALS[planet].accent }
                        : undefined
                    }
                  >
                    {planet}
                  </button>
                );
              })}
            </div>

            <p className="text-[10.5px] leading-snug text-[#C8C0B4]/85">
              Parashari whole-sign (K04/K09): all grahas cast 7th; Mars 4/8, Jupiter 5/9, Saturn 3/10. Nodes (Rahu/Ketu) cast 7th only.
            </p>
          </div>
        )}
      </div>

      {/* Dasha Planets / Manual Highlight Panel */}
      <div
        className={`rounded-2xl p-3 backdrop-blur-md space-y-2 ${
          isViolet
            ? 'border border-white/[0.08] bg-[#14181E]'
            : 'border border-white/[0.13] bg-[#14181E]/68'
        }`}
      >
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            {mode === 'personal' ? (
              <Sparkles className="h-3.5 w-3.5 text-[#D2BD96] shrink-0" aria-hidden="true" />
            ) : (
              <Clock3 className="h-3.5 w-3.5 text-[#C8C0B4] shrink-0" aria-hidden="true" />
            )}
            <span className="text-[10.5px] font-bold uppercase tracking-[0.13em] text-[#FAF7F2] truncate">
              {mode === 'personal' ? 'Active Dasha Rings' : 'Manual Highlight'}
            </span>
          </div>

          <button
            type="button"
            role="switch"
            aria-checked={showDashaHighlights}
            aria-label="Toggle Dasha planet highlight rings"
            onClick={onToggleDashaHighlights}
            className={`relative h-6 w-11 shrink-0 rounded-full border transition-colors duration-200 ${
              showDashaHighlights
                ? 'bg-[#BFA67A] border-[#E6D6B8]/70'
                : 'bg-white/[0.1] border-white/[0.18]'
            }`}
          >
            <span
              className={`block h-4.5 w-4.5 rounded-full bg-[#FAF7F2] shadow transition-transform duration-200 ${
                showDashaHighlights ? 'translate-x-[21px]' : 'translate-x-[2px]'
              }`}
            />
          </button>
        </div>

        {showDashaHighlights && (
          <div className="space-y-2.5">
            {mode === 'personal' ? (
              <>
                <p className="text-[11px] leading-snug text-[#C8C0B4]">
                  Calculated Vimshottari stack for the selected reference moment (solid rings).
                </p>
                <div className="flex flex-col gap-1.5 text-[11px]">
                  {[
                    { code: 'MD', label: 'Maha', color: '#6EE7B7', planet: dashaHighlights.mahadasha },
                    { code: 'AD', label: 'Antar', color: '#A78BFA', planet: dashaHighlights.antardasha },
                    { code: 'PD', label: 'Pratya', color: '#F472B6', planet: dashaHighlights.pratyantardasha },
                  ].map((item) => (
                    <div
                      key={item.code}
                      className={`flex items-center justify-between gap-2 rounded-xl px-3 py-2 ${
                        isViolet
                          ? 'border border-white/[0.06] bg-[#12151B]'
                          : 'border border-white/[0.1] bg-black/25'
                      }`}
                    >
                      <div className="flex items-center gap-2 min-w-0">
                        <span
                          className="h-2.5 w-2.5 rounded-full shrink-0"
                          style={{ backgroundColor: item.color }}
                        />
                        <span className="text-[10px] font-bold uppercase tracking-wider text-[#FAF7F2]/85">
                          {item.code}
                        </span>
                        <span className="text-[10px] font-medium text-[#C8C0B4]/75">
                          {item.label}
                        </span>
                      </div>
                      <span className="text-[12px] font-bold text-[#FAF7F2] truncate">
                        {item.planet || '—'}
                      </span>
                    </div>
                  ))}
                </div>
              </>
            ) : (
              <>
                <p className="text-[11px] leading-snug text-[#E6D6B8]/85">
                  Manual Universal highlight (dashed rings) — not calculated from a personal birth chart.
                </p>
                <div className="space-y-2">
                  {[
                    { level: 'md' as const, label: 'MD Ring (Emerald)', value: manualMahadasha },
                    { level: 'ad' as const, label: 'AD Ring (Violet)', value: manualAntardasha },
                    { level: 'pd' as const, label: 'PD Ring (Rose)', value: manualPratyantardasha },
                  ].map((row) => (
                    <div key={row.level} className="space-y-1">
                      <span className="text-[10px] font-semibold uppercase tracking-wider text-[#C8C0B4]">
                        {row.label}
                      </span>
                      <CustomSelect
                        value={row.value || ''}
                        onChange={(val) =>
                          onManualDashaChange(row.level, (val || null) as TransitPlanetName | null)
                        }
                        options={planetOptions}
                        variant={isViolet ? 'violet' : 'dark'}
                        size="xs"
                        ariaLabel={row.label}
                        noMenuBorder
                      />
                    </div>
                  ))}
                </div>
              </>
            )}

            <div className="flex items-center gap-2 pt-1.5 border-t border-white/[0.08] text-[10.5px] text-[#C8C0B4]">
              <span className="h-2.5 w-2.5 rounded-full border-2 border-[#D2BD96]" />
              <span>Gold outer ring marks Ascendant Lord</span>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
