import React from 'react';
import { FlaskConical, Menu, RefreshCw } from 'lucide-react';
import CustomDatePicker from '../CustomDatePicker';
import CustomSelect, { type CustomSelectOption } from '../CustomSelect';
import Tooltip from '../Tooltip';
import { useIntelligence } from './IntelligenceContext';
import type { ChartIntelligenceHouseFrame } from './intelligenceTypes';

const HOUSE_FRAME_OPTIONS: CustomSelectOption[] = [
  { value: 'whole_sign', label: 'Whole-Sign (Rashi)', hint: 'Classical BPHS 12-sign frame' },
  { value: 'sripati', label: 'Sripati Bhava', hint: 'Porphyry mid-cusp unequal frame' },
  { value: 'placidus', label: 'KP Placidus', hint: 'Krishnamurti cuspal Sub-Lord frame' },
];

export interface IntelligenceHeaderBarProps {
  onOpenMobileDrawer?: () => void;
}

const IntelligenceHeaderBar: React.FC<IntelligenceHeaderBarProps> = ({
  onOpenMobileDrawer,
}) => {
  const {
    profiles,
    activeProfileId,
    setActiveProfileId,
    targetDate,
    setTargetDate,
    houseFrame,
    setHouseFrame,
    isLabMode,
    setIsLabMode,
    canUseLabMode,
    isPreviewMode,
    loadingProfiles,
    refreshing,
    summary,
    refreshSnapshot,
  } = useIntelligence();

  const profileOptions: CustomSelectOption[] = profiles.map((p) => {
    const shortLabel = p.short_name?.trim() || p.name;
    const display = p.is_default ? `${shortLabel} (You)` : shortLabel;
    const statusText = p.is_activated ? '✓ Chart Ready' : '∅ Needs Activation';
    return {
      value: p.id,
      label: display,
      hint: `${p.birth_city || 'Birthplace'} · ${statusText}`,
    };
  });

  const bridgeStatus = summary?.bridge?.bridgeStatus;
  const bridgeGlyph =
    bridgeStatus === 'full_canonical'
      ? { glyph: '✓', text: 'Verified', cls: 'text-[#477D64]' }
      : bridgeStatus === 'partial_bridged'
      ? { glyph: '◐', text: 'Bridged', cls: 'text-[#B99A53]' }
      : bridgeStatus === 'insufficient_inputs'
      ? { glyph: '∅', text: 'Missing', cls: 'text-[#A65349]' }
      : { glyph: '◆', text: 'Ready', cls: 'text-[#716B60]' };

  return (
    <header
      aria-label="Chart Intelligence Controls"
      className="sticky top-0 z-20 shrink-0 border-b border-[#DED6C8] bg-[#EBE5DA]/90 backdrop-blur-md px-3 py-2 sm:px-5 sm:py-2.5 text-[#302E29]"
    >
      <div className="mx-auto flex max-w-[1480px] flex-wrap items-center justify-between gap-2">
        {/* Left group: Mobile Drawer Trigger + Profile Switcher + Refresh */}
        <div className="flex min-w-0 flex-1 items-center gap-1.5 sm:max-w-[340px]">
          {onOpenMobileDrawer && (
            <button
              type="button"
              onClick={onOpenMobileDrawer}
              aria-label="Open analytical navigation drawer"
              className="md:hidden inline-flex h-[44px] w-[44px] shrink-0 items-center justify-center rounded-xl border border-[#DED6C8] bg-[#FDFBF7] text-[#302E29] hover:border-[#A68B5E] transition-colors cursor-pointer"
            >
              <Menu className="h-4 w-4" />
            </button>
          )}

          <div className="min-w-0 flex-1">
            <CustomSelect
              value={activeProfileId}
              onChange={setActiveProfileId}
              options={
                profileOptions.length > 0
                  ? profileOptions
                  : [{ value: '', label: loadingProfiles ? 'Loading charts...' : 'No profiles' }]
              }
              disabled={loadingProfiles || profileOptions.length === 0}
              ariaLabel="Select chart profile"
              surface="elevated"
              size="sm"
              triggerClassName="min-h-[44px] sm:min-h-[38px] border-[#DED6C8] bg-[#FDFBF7] text-[#302E29]"
            />
          </div>

          <Tooltip
            content={
              isPreviewMode
                ? 'Recompute unavailable in Design Preview'
                : 'Recompute Chart Intelligence snapshot'
            }
            placement="bottom"
          >
            <button
              type="button"
              onClick={() => void refreshSnapshot()}
              disabled={refreshing || isPreviewMode || !activeProfileId}
              aria-label="Refresh chart intelligence snapshot"
              className="inline-flex h-[44px] w-[44px] sm:h-[38px] sm:w-[38px] shrink-0 items-center justify-center rounded-xl border border-[#DED6C8] bg-[#FDFBF7] text-[#716B60] hover:border-[#A68B5E] hover:text-[#302E29] disabled:opacity-45 disabled:cursor-not-allowed transition-colors cursor-pointer"
            >
              <RefreshCw className={`h-3.5 w-3.5 ${refreshing ? 'animate-spin' : ''}`} />
            </button>
          </Tooltip>
        </div>

        {/* Right group: Target Date, House Frame & Optional Admin Lab Switch */}
        <div className="flex flex-wrap items-center gap-1.5 sm:gap-2 w-full sm:w-auto">
          <div className="min-w-[144px] flex-1 sm:flex-none sm:w-[162px] [&_div[role='button']]:min-h-[44px] sm:[&_div[role='button']]:min-h-[38px] [&_div[role='button']]:py-1.5 [&_div[role='button']]:bg-[#FDFBF7] [&_div[role='button']]:border-[#DED6C8] [&_div[role='button']]:text-[#302E29] [&_div[role='button']]:text-xs">
            <CustomDatePicker
              value={targetDate}
              onChange={(next) => {
                if (next) setTargetDate(next);
              }}
              ariaLabel="Target analysis date"
              placeholder="Target date"
              minYear={1920}
              maxYear={new Date().getFullYear() + 30}
            />
          </div>

          <div className="min-w-[144px] flex-1 sm:flex-none sm:w-[178px]">
            <CustomSelect
              value={houseFrame}
              onChange={(val) => setHouseFrame(val as ChartIntelligenceHouseFrame)}
              options={HOUSE_FRAME_OPTIONS}
              ariaLabel="House frame system"
              surface="elevated"
              size="sm"
              align="right"
              triggerClassName="min-h-[44px] sm:min-h-[38px] border-[#DED6C8] bg-[#FDFBF7] text-[#302E29]"
            />
          </div>

          {/* Quiet bridge readiness indicator (desktop) */}
          <Tooltip
            content={summary?.bridge?.provenanceSource || 'Chart data status'}
            placement="bottom"
            className="hidden xl:inline-flex"
          >
            <span className={`inline-flex items-center gap-1.5 text-[11px] font-medium px-2 ${bridgeGlyph.cls}`}>
              <span aria-hidden="true" className="font-['DM_Sans','Plus_Jakarta_Sans',sans-serif]">
                {bridgeGlyph.glyph}
              </span>
              <span>{bridgeGlyph.text}</span>
            </span>
          </Tooltip>

          {/* Admin-Only Laboratory Mode Switch */}
          {canUseLabMode && (
            <Tooltip
              content="Toggle Admin-Only Laboratory specs & diagnostic probes"
              placement="bottom"
            >
              <button
                type="button"
                role="switch"
                aria-checked={isLabMode}
                onClick={() => setIsLabMode(!isLabMode)}
                className={`inline-flex min-h-[44px] sm:min-h-[38px] items-center gap-1.5 rounded-xl border px-3 text-xs font-medium transition-colors cursor-pointer whitespace-nowrap ${
                  isLabMode
                    ? 'border-[#5D3A58] bg-[#5D3A58] text-[#FAF7F2]'
                    : 'border-[#5D3A58]/35 bg-[#FDFBF7] text-[#5D3A58] hover:bg-[#F6EEF4]'
                }`}
              >
                <FlaskConical className="h-3.5 w-3.5 shrink-0" />
                <span>Lab Mode</span>
                <span className="font-['DM_Sans','Plus_Jakarta_Sans',sans-serif] tabular-nums text-[10px] opacity-85">
                  {isLabMode ? 'ON' : 'OFF'}
                </span>
              </button>
            </Tooltip>
          )}
        </div>
      </div>
    </header>
  );
};

export default IntelligenceHeaderBar;
