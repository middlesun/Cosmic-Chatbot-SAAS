import React, { useState } from 'react';
import {
  Check,
  ChevronDown,
  FlaskConical,
  FolderOpen,
  LayoutGrid,
  RefreshCw,
  Save,
  SlidersHorizontal,
} from 'lucide-react';
import CustomDatePicker from '../CustomDatePicker';
import CustomSelect, { type CustomSelectOption } from '../CustomSelect';
import Tooltip from '../Tooltip';
import { useIntelligence } from './IntelligenceContext';
import TopAnalyticalNavMenu from './TopAnalyticalNavMenu';
import { FloatingPopover } from './ui/FloatingPopover';
import { TactileSwitch } from './ui/TactileSwitch';
import type {
  ChartIntelligenceCategoryId,
  ChartIntelligenceHouseFrame,
  ChartIntelligenceViewId,
} from './intelligenceTypes';

const HOUSE_FRAME_OPTIONS: CustomSelectOption[] = [
  { value: 'whole_sign', label: 'Whole-Sign (Rashi)', hint: 'Classical BPHS 12-sign frame' },
  { value: 'sripati', label: 'Sripati Bhava', hint: 'Porphyry mid-cusp unequal frame' },
  { value: 'placidus', label: 'KP Placidus', hint: 'Krishnamurti cuspal Sub-Lord frame' },
];

export interface IntelligenceHeaderBarProps {
  activePillarId: ChartIntelligenceCategoryId;
  activeViewId: ChartIntelligenceViewId;
  onNavigate: (pillarId: ChartIntelligenceCategoryId, viewId: ChartIntelligenceViewId) => void;
  onOpenBirthChart?: () => void;
}

const IntelligenceHeaderBar: React.FC<IntelligenceHeaderBarProps> = ({
  activePillarId,
  activeViewId,
  onNavigate,
  onOpenBirthChart,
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
    fontSizeMode,
    setFontSize,
    isWorkstationMode,
    setIsWorkstationMode,
    savedWorkspaces,
    savedWorkspacesLimit,
    savingWorkspace,
    activeWorkspaceId,
    activeWorkspaceName,
    isWorkspaceDirty,
    openWorkspacesModal,
    overwriteSavedWorkspace,
  } = useIntelligence();

  const [fontDropdownOpen, setFontDropdownOpen] = useState(false);
  const [mobileOptionsOpen, setMobileOptionsOpen] = useState(false);
  const [quickSavedPulse, setQuickSavedPulse] = useState(false);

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

  const activeMobileOptionsCount =
    (isWorkstationMode ? 1 : 0) +
    (isLabMode ? 1 : 0) +
    (isWorkstationMode && isWorkspaceDirty ? 1 : 0) +
    (fontSizeMode !== 'small' ? 1 : 0);

  const handleQuickSave = async () => {
    if (isPreviewMode || !activeWorkspaceId) {
      setMobileOptionsOpen(false);
      openWorkspacesModal('save-as');
      return;
    }
    const res = await overwriteSavedWorkspace(activeWorkspaceId);
    if (res.ok) {
      setQuickSavedPulse(true);
      window.setTimeout(() => setQuickSavedPulse(false), 1800);
    } else {
      setMobileOptionsOpen(false);
      openWorkspacesModal('saved');
    }
  };

  return (
    <header
      aria-label="Chart Intelligence Controls"
      className="sticky top-0 z-20 shrink-0 border-b border-[#DED6C8] bg-[#EBE5DA]/90 backdrop-blur-md px-2.5 py-1.5 sm:px-5 sm:py-2.5 text-[#302E29]"
    >
      <div className="mx-auto flex max-w-[1480px] flex-col sm:flex-row sm:flex-wrap sm:items-center sm:justify-between gap-1.5 sm:gap-2">
        {/* Row 1 (mobile) / Left group (desktop): Top Nav Menu + Profile Switcher + Refresh */}
        <div className="flex min-w-0 w-full sm:w-auto sm:flex-1 items-center gap-1.5 sm:gap-2">
          <TopAnalyticalNavMenu
            activePillarId={activePillarId}
            activeViewId={activeViewId}
            isLabMode={isLabMode}
            onNavigate={onNavigate}
            className="flex-[1.25_1_0%] sm:flex-initial sm:min-w-[11em]"
          />

          <div className="min-w-0 flex-1 sm:flex-initial sm:min-w-[10.5em] sm:max-w-[15em]">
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
              boldTrigger
              triggerClassName="min-h-[38px] px-2.5 sm:px-3 border-[#DED6C8] bg-[#FDFBF7] text-[#302E29]"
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
              className="inline-flex h-[38px] w-[38px] shrink-0 items-center justify-center rounded-xl border border-[#DED6C8] bg-[#FDFBF7] text-[#716B60] hover:border-[#A68B5E] hover:text-[#302E29] disabled:opacity-45 disabled:cursor-not-allowed transition-colors motion-reduce:transition-none cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#B8965A]"
            >
              <RefreshCw className={`h-3.5 w-3.5 ${refreshing ? 'animate-spin' : ''}`} />
            </button>
          </Tooltip>
        </div>

        {/* Row 2 (mobile) / Right group (desktop): Date, Frame, Birth Chart + Mobile Options / Desktop Full Controls */}
        <div className="flex flex-wrap items-center gap-1.5 sm:gap-2 w-full sm:w-auto min-w-0">
          <div className="min-w-0 flex-1 sm:flex-none sm:min-w-[9.5em] [&_div[role='button']]:min-h-[38px] [&_div[role='button']]:px-2 sm:[&_div[role='button']]:px-2.5 [&_div[role='button']]:py-1 [&_div[role='button']]:gap-1 [&_div[role='button']]:bg-[#FDFBF7] [&_div[role='button']]:border-[#DED6C8] [&_div[role='button']]:text-[#302E29] [&_div[role='button']]:text-xs [&_div[role='button']]:font-bold">
            <CustomDatePicker
              value={targetDate}
              onChange={(next) => {
                if (next) setTargetDate(next);
              }}
              ariaLabel="Target analysis date"
              placeholder="Target date"
              minYear={1920}
              maxYear={new Date().getFullYear() + 30}
              boldTrigger
            />
          </div>

          <div className="min-w-0 flex-1 sm:flex-none sm:min-w-[10.5em]">
            <CustomSelect
              value={houseFrame}
              onChange={(val) => setHouseFrame(val as ChartIntelligenceHouseFrame)}
              options={HOUSE_FRAME_OPTIONS}
              ariaLabel="House frame system"
              surface="elevated"
              size="sm"
              align="right"
              boldTrigger
              triggerClassName="min-h-[38px] px-2 sm:px-3 border-[#DED6C8] bg-[#FDFBF7] text-[#302E29]"
            />
          </div>

          {/* Birth Chart Shortcut (compact icon on <sm, labeled button on >=sm) */}
          {onOpenBirthChart && (
            <Tooltip
              content={
                activePillarId === 'birth-chart'
                  ? 'Open Birth Chart in a pop-out modal overlay'
                  : 'Quick-peek full Birth Chart (D1–D60, KP, Dashas, Ashtakavarga, Shadbala, Jaimini)'
              }
              placement="bottom"
            >
              <button
                type="button"
                onClick={onOpenBirthChart}
                disabled={!activeProfileId}
                aria-label="Open full Birth Chart"
                className={`inline-flex h-[38px] w-[38px] sm:w-auto shrink-0 items-center justify-center gap-1.5 rounded-xl border px-0 sm:px-3 text-xs disabled:opacity-45 disabled:cursor-not-allowed transition-colors motion-reduce:transition-none cursor-pointer whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#B8965A] ${
                  activePillarId === 'birth-chart' && !isWorkstationMode
                    ? 'border-[#B8965A]/75 bg-[#F1ECE3] font-extrabold text-[#302E29]'
                    : 'border-[#DED6C8] bg-[#FDFBF7] font-bold text-[#302E29] hover:border-[#A68B5E]'
                }`}
              >
                <svg
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.75"
                  className="h-3.5 w-3.5 shrink-0 text-[#B8965A]"
                  aria-hidden="true"
                >
                  <rect x="3" y="3" width="18" height="18" rx="1.5" />
                  <path d="M3 3L21 21M21 3L3 21M12 3L21 12L12 21L3 12Z" />
                </svg>
                <span className="hidden sm:inline">Birth Chart</span>
              </button>
            </Tooltip>
          )}

          {/* Mobile Consolidated Options Popover (<640px) */}
          <div className="sm:hidden shrink-0">
            <FloatingPopover
              isOpen={mobileOptionsOpen}
              onClose={() => setMobileOptionsOpen(false)}
              align="right"
              width="w-[min(calc(100vw-24px),300px)]"
              ariaLabel="Workspace display and layout options"
              autoCloseOnSelect={false}
              trigger={
                <button
                  type="button"
                  onClick={() => setMobileOptionsOpen((prev) => !prev)}
                  aria-expanded={mobileOptionsOpen}
                  aria-label="More workspace options"
                  className={`inline-flex h-[38px] shrink-0 items-center gap-1 rounded-xl border px-2 text-xs font-bold transition-colors motion-reduce:transition-none cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#B8965A] ${
                    isWorkstationMode || isLabMode
                      ? 'border-[#25221E] bg-[#25221E] text-[#F4EFE6]'
                      : 'border-[#DED6C8] bg-[#FDFBF7] text-[#302E29] hover:border-[#A68B5E]'
                  }`}
                >
                  <SlidersHorizontal className="h-3.5 w-3.5 shrink-0" />
                  <span className="hidden min-[360px]:inline">Options</span>
                  {activeMobileOptionsCount > 0 && (
                    <span
                      className={`inline-flex h-4 min-w-[16px] items-center justify-center rounded-full px-1 text-[10px] font-bold ci-num tabular-nums ${
                        isWorkstationMode || isLabMode
                          ? 'bg-[#B8965A] text-[#25221E]'
                          : 'bg-[#25221E] text-[#F4EFE6]'
                      }`}
                    >
                      {activeMobileOptionsCount}
                    </span>
                  )}
                  <ChevronDown
                    className={`h-3 w-3 shrink-0 transition-transform duration-150 motion-reduce:transition-none ${
                      mobileOptionsOpen ? 'rotate-180' : ''
                    }`}
                  />
                </button>
              }
            >
              <div className="p-3 space-y-3">
                {/* Text Scale (TT Small / Medium / Large) */}
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between text-[10.5px] font-semibold uppercase tracking-wider text-[#716B60]">
                    <span>Text Size</span>
                    <span className="ci-num text-[#302E29]">{fontSizeMode}</span>
                  </div>
                  <div className="grid grid-cols-3 gap-1 rounded-xl border border-[#DED6C8] bg-[#F1ECE3] p-1">
                    {(['small', 'medium', 'large'] as const).map((mode) => {
                      const active = fontSizeMode === mode;
                      return (
                        <button
                          key={mode}
                          type="button"
                          onClick={() => setFontSize(mode)}
                          aria-pressed={active}
                          className={`rounded-lg py-1.5 text-xs capitalize transition-colors motion-reduce:transition-none cursor-pointer ${
                            active
                              ? 'bg-[#FDFBF7] font-extrabold text-[#302E29] shadow-[0_1px_2px_rgba(61,56,48,0.08)]'
                              : 'font-bold text-[#5C5449] hover:text-[#302E29]'
                          }`}
                        >
                          {mode}
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Workstation Mode Toggle */}
                <button
                  type="button"
                  onClick={() => setIsWorkstationMode(!isWorkstationMode)}
                  className={`w-full flex items-center justify-between gap-2 rounded-xl border px-3 py-2 text-xs transition-colors motion-reduce:transition-none cursor-pointer ${
                    isWorkstationMode
                      ? 'border-[#25221E] bg-[#25221E] font-extrabold text-[#F4EFE6]'
                      : 'border-[#DED6C8] bg-[#FAF7F2] font-bold text-[#3D3830] hover:border-[#A68B5E]'
                  }`}
                >
                  <span className="flex items-center gap-2">
                    <LayoutGrid className="h-3.5 w-3.5 shrink-0" />
                    <span>Workstation Canvas</span>
                  </span>
                  <span
                    className={`rounded-full px-2 py-0.5 text-[10px] font-bold ci-num ${
                      isWorkstationMode
                        ? 'bg-[#B8965A] text-[#25221E]'
                        : 'bg-[#DED6C8]/70 text-[#5C5449]'
                    }`}
                  >
                    {isWorkstationMode ? 'ON' : 'OFF'}
                  </span>
                </button>

                {/* My Workspaces & Presets */}
                <button
                  type="button"
                  onClick={() => {
                    setMobileOptionsOpen(false);
                    openWorkspacesModal(isPreviewMode ? 'presets' : 'saved');
                  }}
                  className="w-full flex items-center justify-between gap-2 rounded-xl border border-[#DED6C8] bg-[#FAF7F2] px-3 py-2 text-xs font-bold text-[#302E29] hover:border-[#A68B5E] transition-colors motion-reduce:transition-none cursor-pointer"
                >
                  <span className="flex items-center gap-2 min-w-0">
                    <FolderOpen className="h-3.5 w-3.5 shrink-0 text-[#B8965A]" />
                    <span className="truncate">My Workspaces</span>
                    {isWorkstationMode && isWorkspaceDirty && (
                      <span
                        aria-label="Unsaved workspace changes"
                        className="h-1.5 w-1.5 rounded-full bg-[#B8965A] shrink-0"
                      />
                    )}
                  </span>
                  <span className="ci-num tabular-nums text-[11px] font-semibold text-[#716B60] shrink-0">
                    ({savedWorkspaces.length}/{savedWorkspacesLimit})
                  </span>
                </button>

                {/* Quick Save / Save As / Save Workspace when Workstation mode is active */}
                {isWorkstationMode && (
                  <div className="flex items-center gap-1.5">
                    {activeWorkspaceId && !isPreviewMode ? (
                      <>
                        <button
                          type="button"
                          disabled={savingWorkspace || (!isWorkspaceDirty && !quickSavedPulse)}
                          onClick={() => void handleQuickSave()}
                          className={`flex-1 inline-flex min-h-[36px] items-center justify-center gap-1.5 rounded-xl border px-2.5 text-xs transition-colors motion-reduce:transition-none cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed ${
                            quickSavedPulse
                              ? 'border-[#2D6A4F]/40 bg-[#2D6A4F]/12 font-extrabold text-[#2D6A4F]'
                              : isWorkspaceDirty
                              ? 'border-[#B8965A]/60 bg-[#E9DDC7]/60 font-extrabold text-[#3D3830]'
                              : 'border-[#DED6C8] bg-[#FAF7F2] font-bold text-[#716B60]'
                          }`}
                        >
                          {quickSavedPulse ? <Check className="h-3.5 w-3.5" /> : <Save className="h-3.5 w-3.5" />}
                          <span>{quickSavedPulse ? 'Saved' : 'Save'}</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setMobileOptionsOpen(false);
                            openWorkspacesModal('save-as');
                          }}
                          className="flex-1 inline-flex min-h-[36px] items-center justify-center gap-1.5 rounded-xl border border-[#DED6C8] bg-[#FAF7F2] px-2.5 text-xs font-bold text-[#302E29] hover:border-[#A68B5E] transition-colors motion-reduce:transition-none cursor-pointer"
                        >
                          <Save className="h-3.5 w-3.5 text-[#716B60]" />
                          <span>Save As</span>
                        </button>
                      </>
                    ) : (
                      <button
                        type="button"
                        onClick={() => {
                          setMobileOptionsOpen(false);
                          openWorkspacesModal('save-as');
                        }}
                        className={`flex-1 inline-flex min-h-[36px] items-center justify-center gap-1.5 rounded-xl border px-3 text-xs font-extrabold transition-colors motion-reduce:transition-none cursor-pointer ${
                          isWorkspaceDirty && !isPreviewMode
                            ? 'border-[#B8965A]/75 bg-[#E9DDC7]/65 text-[#3D3830]'
                            : 'border-[#DED6C8] bg-[#FAF7F2] text-[#302E29] hover:border-[#A68B5E]'
                        }`}
                      >
                        <Save className="h-3.5 w-3.5 text-[#B8965A]" />
                        <span>Save Workspace</span>
                      </button>
                    )}
                  </div>
                )}

                {/* Admin-Only Laboratory Mode Switch */}
                {canUseLabMode && (
                  <div className="flex items-center justify-between gap-2 rounded-xl border border-[#5D3A58]/35 bg-[#FAF7F2] px-3 py-2 text-xs text-[#5D3A58]">
                    <span className="flex items-center gap-2 font-bold">
                      <FlaskConical className="h-3.5 w-3.5 shrink-0" />
                      <span>Lab Mode</span>
                    </span>
                    <TactileSwitch
                      checked={isLabMode}
                      onChange={setIsLabMode}
                      variant="lab-plum"
                      size="sm"
                      label=""
                    />
                  </div>
                )}
              </div>
            </FloatingPopover>
          </div>

          {/* Desktop Secondary Controls (directly visible >= 640px) */}
          <div className="hidden sm:flex flex-wrap items-center gap-2">
            {/* Quiet bridge readiness indicator (desktop) */}
            <Tooltip
              content={summary?.bridge?.provenanceSource || 'Chart data status'}
              placement="bottom"
              className="hidden 2xl:inline-flex"
            >
              <span className={`inline-flex items-center gap-1.5 text-[11px] font-medium px-1.5 ${bridgeGlyph.cls}`}>
                <span aria-hidden="true" className="font-mono">
                  {bridgeGlyph.glyph}
                </span>
                <span>{bridgeGlyph.text}</span>
              </span>
            </Tooltip>

            {/* Font Size Dropdown ("TT") */}
            <FloatingPopover
              isOpen={fontDropdownOpen}
              onClose={() => setFontDropdownOpen(false)}
              align="right"
              width="w-40"
              ariaLabel="Change workspace font size"
              trigger={
                <Tooltip content="Change workspace font size" placement="bottom">
                  <button
                    type="button"
                    onClick={() => setFontDropdownOpen((prev) => !prev)}
                    aria-expanded={fontDropdownOpen}
                    aria-label="Change font size"
                    className="inline-flex h-[38px] px-2.5 items-center gap-1 rounded-xl border border-[#DED6C8] bg-[#FDFBF7] text-[#302E29] text-xs font-bold hover:border-[#A68B5E] transition-[border-color,box-shadow] duration-150 motion-reduce:transition-none cursor-pointer active:scale-[0.985] motion-reduce:active:scale-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#B8965A]"
                  >
                    <span className="font-sans text-sm font-extrabold tracking-tight">TT</span>
                    <span className="hidden md:inline text-[10px] text-[#716B60] uppercase">({fontSizeMode})</span>
                  </button>
                </Tooltip>
              }
            >
              <div className="py-1">
                {(['small', 'medium', 'large'] as const).map((mode) => (
                  <button
                    key={mode}
                    type="button"
                    onClick={() => setFontSize(mode)}
                    className={`w-full px-3 py-2 text-left text-xs flex items-center justify-between hover:bg-[#EBE5DA]/65 cursor-pointer ${
                      fontSizeMode === mode ? 'font-extrabold text-[#302E29] bg-[#EBE5DA]/40' : 'font-bold text-[#5C5449]'
                    }`}
                  >
                    <span className="capitalize">{mode}</span>
                    {fontSizeMode === mode && <span className="text-[#B8965A]">✓</span>}
                  </button>
                ))}
              </div>
            </FloatingPopover>

            {/* My Workspaces (X / 20) & Presets Trigger */}
            <Tooltip
              content={`Open My Workspaces (${savedWorkspaces.length} / ${savedWorkspacesLimit}) & curated Investigative Presets`}
              placement="bottom"
            >
              <button
                type="button"
                onClick={() => openWorkspacesModal(isPreviewMode ? 'presets' : 'saved')}
                className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl border border-[#DED6C8] bg-[#FDFBF7] px-3 text-xs font-bold text-[#302E29] hover:border-[#A68B5E] transition-colors motion-reduce:transition-none cursor-pointer whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#B8965A]"
              >
                <FolderOpen className="h-3.5 w-3.5 shrink-0 text-[#B8965A]" />
                <span>My Workspaces</span>
                <span className="tabular-nums text-[10.5px] font-semibold text-[#716B60]">
                  ({savedWorkspaces.length}/{savedWorkspacesLimit})
                </span>
                {isWorkstationMode && isWorkspaceDirty && (
                  <span
                    aria-label="Unsaved workspace changes"
                    className="h-1.5 w-1.5 rounded-full bg-[#B8965A]"
                  />
                )}
              </button>
            </Tooltip>

            {/* Quick Save / Save As / Save Workspace when Workstation mode is active */}
            {isWorkstationMode && (
              <div className="inline-flex items-center gap-1">
                {activeWorkspaceId && !isPreviewMode ? (
                  <>
                    <Tooltip
                      content={
                        isWorkspaceDirty
                          ? `Save changes to "${activeWorkspaceName}"`
                          : `"${activeWorkspaceName}" is saved`
                      }
                      placement="bottom"
                    >
                      <button
                        type="button"
                        disabled={savingWorkspace || (!isWorkspaceDirty && !quickSavedPulse)}
                        onClick={() => void handleQuickSave()}
                        className={`inline-flex min-h-[38px] items-center gap-1 rounded-xl border px-2.5 text-xs transition-colors motion-reduce:transition-none cursor-pointer whitespace-nowrap disabled:opacity-50 disabled:cursor-not-allowed focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#B8965A] ${
                          quickSavedPulse
                            ? 'border-[#2D6A4F]/40 bg-[#2D6A4F]/12 font-extrabold text-[#2D6A4F]'
                            : isWorkspaceDirty
                            ? 'border-[#B8965A]/60 bg-[#E9DDC7]/60 font-extrabold text-[#3D3830] hover:bg-[#E9DDC7]'
                            : 'border-[#DED6C8] bg-[#FDFBF7] font-bold text-[#716B60]'
                        }`}
                      >
                        {quickSavedPulse ? (
                          <Check className="h-3.5 w-3.5" />
                        ) : (
                          <Save className="h-3.5 w-3.5" />
                        )}
                        <span className="hidden md:inline">
                          {quickSavedPulse ? 'Saved' : 'Save'}
                        </span>
                      </button>
                    </Tooltip>

                    <Tooltip
                      content={`Save current canvas as a new workspace (${savedWorkspaces.length}/${savedWorkspacesLimit})`}
                      placement="bottom"
                    >
                      <button
                        type="button"
                        onClick={() => openWorkspacesModal('save-as')}
                        className="inline-flex min-h-[38px] items-center gap-1 rounded-xl border border-[#DED6C8] bg-[#FDFBF7] px-2.5 text-xs font-bold text-[#302E29] hover:border-[#A68B5E] transition-colors motion-reduce:transition-none cursor-pointer whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#B8965A]"
                      >
                        <Save className="h-3.5 w-3.5 text-[#716B60]" />
                        <span>Save As</span>
                      </button>
                    </Tooltip>
                  </>
                ) : (
                  <Tooltip
                    content={
                      isPreviewMode
                        ? 'Sign in to save custom layouts'
                        : `Name and save this workspace (${savedWorkspaces.length}/${savedWorkspacesLimit})`
                    }
                    placement="bottom"
                  >
                    <button
                      type="button"
                      onClick={() => openWorkspacesModal('save-as')}
                      className={`inline-flex min-h-[38px] items-center gap-1.5 rounded-xl border px-3 text-xs font-extrabold transition-colors motion-reduce:transition-none cursor-pointer whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#B8965A] ${
                        isWorkspaceDirty && !isPreviewMode
                          ? 'border-[#B8965A]/75 bg-[#E9DDC7]/65 text-[#3D3830] hover:bg-[#E9DDC7]'
                          : 'border-[#DED6C8] bg-[#FDFBF7] text-[#302E29] hover:border-[#A68B5E]'
                      }`}
                    >
                      <Save className="h-3.5 w-3.5 text-[#B8965A]" />
                      <span>Save Workspace</span>
                    </button>
                  </Tooltip>
                )}
              </div>
            )}

            {/* Workstation Canvas Mode Toggle */}
            <Tooltip content="Toggle Multi-Panel Workstation Canvas mode" placement="bottom">
              <button
                type="button"
                onClick={() => setIsWorkstationMode(!isWorkstationMode)}
                className={`inline-flex min-h-[38px] items-center gap-1.5 rounded-xl border px-3 text-xs transition-colors motion-reduce:transition-none cursor-pointer whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#B8965A] ${
                  isWorkstationMode
                    ? 'border-[#25221E] bg-[#25221E] font-extrabold text-[#F4EFE6]'
                    : 'border-[#DED6C8] bg-[#FDFBF7] font-bold text-[#3D3830] hover:border-[#A68B5E]'
                }`}
              >
                <LayoutGrid className="h-3.5 w-3.5 shrink-0" />
                <span>Workstation</span>
                <span className="ci-num tabular-nums text-[10px] opacity-85">
                  {isWorkstationMode ? 'ON' : 'OFF'}
                </span>
              </button>
            </Tooltip>

            {/* Admin-Only Laboratory Mode Switch */}
            {canUseLabMode && (
              <Tooltip
                content="Toggle Admin-Only Laboratory specs & diagnostic probes"
                placement="bottom"
              >
                <div className="inline-flex min-h-[38px] items-center gap-2 rounded-xl border border-[#5D3A58]/35 bg-[#FDFBF7] px-3 py-1.5 text-xs text-[#5D3A58]">
                  <FlaskConical className="h-3.5 w-3.5 shrink-0" />
                  <span className="font-bold">Lab Mode</span>
                  <TactileSwitch
                    checked={isLabMode}
                    onChange={setIsLabMode}
                    variant="lab-plum"
                    size="sm"
                    label=""
                  />
                </div>
              </Tooltip>
            )}
          </div>
        </div>
      </div>
    </header>
  );
};

export default IntelligenceHeaderBar;
