import React, { useState } from 'react';
import {
  Check,
  FlaskConical,
  FolderOpen,
  LayoutGrid,
  RefreshCw,
  Save,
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

  const handleQuickSave = async () => {
    if (isPreviewMode || !activeWorkspaceId) {
      openWorkspacesModal('save-as');
      return;
    }
    const res = await overwriteSavedWorkspace(activeWorkspaceId);
    if (res.ok) {
      setQuickSavedPulse(true);
      window.setTimeout(() => setQuickSavedPulse(false), 1800);
    } else {
      openWorkspacesModal('saved');
    }
  };

  return (
    <header
      aria-label="Chart Intelligence Controls"
      className="sticky top-0 z-20 shrink-0 border-b border-[#DED6C8] bg-[#EBE5DA]/90 backdrop-blur-md px-3 py-2 sm:px-5 sm:py-2.5 text-[#302E29]"
    >
      <div className="mx-auto flex max-w-[1480px] flex-wrap items-center justify-between gap-2">
        {/* Left group: Top Nav Menu + Profile Switcher + Refresh */}
        <div className="flex min-w-0 flex-1 items-center gap-2">
          <TopAnalyticalNavMenu
            activePillarId={activePillarId}
            activeViewId={activeViewId}
            isLabMode={isLabMode}
            onNavigate={onNavigate}
          />

          <div className="min-w-0 max-w-[200px] sm:max-w-[240px] flex-1">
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

        {/* Right group: Target Date, House Frame, Workspaces, Workstation & Lab */}
        <div className="flex flex-wrap items-center gap-1.5 sm:gap-2 w-full sm:w-auto">
          <div className="min-w-[136px] flex-1 sm:flex-none sm:w-[154px] [&_div[role='button']]:min-h-[44px] sm:[&_div[role='button']]:min-h-[38px] [&_div[role='button']]:py-1.5 [&_div[role='button']]:bg-[#FDFBF7] [&_div[role='button']]:border-[#DED6C8] [&_div[role='button']]:text-[#302E29] [&_div[role='button']]:text-xs">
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

          <div className="min-w-[136px] flex-1 sm:flex-none sm:w-[168px]">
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
            className="hidden 2xl:inline-flex"
          >
            <span className={`inline-flex items-center gap-1.5 text-[11px] font-medium px-1.5 ${bridgeGlyph.cls}`}>
              <span aria-hidden="true" className="font-['DM_Sans','Plus_Jakarta_Sans',sans-serif]">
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
            trigger={
              <Tooltip content="Change workspace font size" placement="bottom">
                <button
                  type="button"
                  onClick={() => setFontDropdownOpen((prev) => !prev)}
                  aria-label="Change font size"
                  className="inline-flex h-[44px] sm:h-[38px] px-2.5 items-center gap-1 rounded-xl border border-[#DED6C8] bg-[#FDFBF7] text-[#302E29] text-xs font-bold hover:border-[#A68B5E] transition-[border-color,box-shadow] duration-150 cursor-pointer active:scale-[0.985]"
                >
                  <span className="font-['Plus_Jakarta_Sans',sans-serif] text-sm font-extrabold tracking-tight">TT</span>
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
                    fontSizeMode === mode ? 'font-bold text-[#302E29] bg-[#EBE5DA]/40' : 'text-[#5C5449]'
                  }`}
                >
                  <span className="capitalize">{mode}</span>
                  {fontSizeMode === mode && <span className="text-[#B8965A]">✓</span>}
                </button>
              ))}
            </div>
          </FloatingPopover>

          {onOpenBirthChart && (
            <Tooltip
              content="Open full original Birth Chart (D1–D60, KP, Dashas, Ashtakavarga, Shadbala, Jaimini)"
              placement="bottom"
            >
              <button
                type="button"
                onClick={onOpenBirthChart}
                disabled={!activeProfileId}
                className="inline-flex min-h-[44px] sm:min-h-[38px] items-center gap-1.5 rounded-xl border border-[#DED6C8] bg-[#FDFBF7] px-2.5 sm:px-3 text-xs font-medium text-[#302E29] hover:border-[#A68B5E] disabled:opacity-45 disabled:cursor-not-allowed transition-colors cursor-pointer whitespace-nowrap"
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
                <span>Birth Chart</span>
              </button>
            </Tooltip>
          )}

          {/* My Workspaces (X / 20) & Presets Trigger */}
          <Tooltip
            content={`Open My Workspaces (${savedWorkspaces.length} / ${savedWorkspacesLimit}) & curated Investigative Presets`}
            placement="bottom"
          >
            <button
              type="button"
              onClick={() => openWorkspacesModal(isPreviewMode ? 'presets' : 'saved')}
              className="inline-flex min-h-[44px] sm:min-h-[38px] items-center gap-1.5 rounded-xl border border-[#DED6C8] bg-[#FDFBF7] px-2.5 sm:px-3 text-xs font-medium text-[#302E29] hover:border-[#A68B5E] transition-colors cursor-pointer whitespace-nowrap"
            >
              <FolderOpen className="h-3.5 w-3.5 shrink-0 text-[#B8965A]" />
              <span className="hidden sm:inline">My Workspaces</span>
              <span className="sm:hidden">Workspaces</span>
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

          {/* Quick Save / Save As when Workstation mode is active */}
          {isWorkstationMode && (
            <div className="inline-flex items-center gap-1">
              {activeWorkspaceId && !isPreviewMode && (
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
                    className={`inline-flex min-h-[44px] sm:min-h-[38px] items-center gap-1 rounded-xl border px-2.5 text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap disabled:opacity-50 disabled:cursor-not-allowed ${
                      quickSavedPulse
                        ? 'border-[#2D6A4F]/40 bg-[#2D6A4F]/12 text-[#2D6A4F]'
                        : isWorkspaceDirty
                        ? 'border-[#B8965A]/60 bg-[#E9DDC7]/60 text-[#3D3830] hover:bg-[#E9DDC7]'
                        : 'border-[#DED6C8] bg-[#FDFBF7] text-[#716B60]'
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
              )}

              <Tooltip
                content={
                  isPreviewMode
                    ? 'Sign in to save custom layouts'
                    : `Save current canvas as a new workspace (${savedWorkspaces.length}/${savedWorkspacesLimit})`
                }
                placement="bottom"
              >
                <button
                  type="button"
                  onClick={() => openWorkspacesModal('save-as')}
                  className="inline-flex min-h-[44px] sm:min-h-[38px] items-center gap-1 rounded-xl border border-[#DED6C8] bg-[#FDFBF7] px-2.5 text-xs font-medium text-[#302E29] hover:border-[#A68B5E] transition-colors cursor-pointer whitespace-nowrap"
                >
                  <Save className="h-3.5 w-3.5 text-[#716B60]" />
                  <span>Save As</span>
                </button>
              </Tooltip>
            </div>
          )}

          {/* Workstation Canvas Mode Toggle */}
          <Tooltip content="Toggle Multi-Panel Workstation Canvas mode" placement="bottom">
            <button
              type="button"
              onClick={() => setIsWorkstationMode(!isWorkstationMode)}
              className={`inline-flex min-h-[44px] sm:min-h-[38px] items-center gap-1.5 rounded-xl border px-3 text-xs font-medium transition-colors cursor-pointer whitespace-nowrap ${
                isWorkstationMode
                  ? 'border-[#41372E] bg-[#41372E] text-[#F4EFE6]'
                  : 'border-[#DED6C8] bg-[#FDFBF7] text-[#302E29] hover:border-[#A68B5E]'
              }`}
            >
              <LayoutGrid className="h-3.5 w-3.5 shrink-0" />
              <span>Workstation</span>
              <span className="font-['Plus_Jakarta_Sans',sans-serif] tabular-nums text-[10px] opacity-85">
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
              <div className="inline-flex min-h-[44px] sm:min-h-[38px] items-center gap-2 rounded-xl border border-[#5D3A58]/35 bg-[#FDFBF7] px-3 py-1.5 text-xs text-[#5D3A58]">
                <FlaskConical className="h-3.5 w-3.5 shrink-0" />
                <span className="font-medium">Lab Mode</span>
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
    </header>
  );
};

export default IntelligenceHeaderBar;
