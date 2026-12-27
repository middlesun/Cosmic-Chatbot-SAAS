import React, { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  AlertCircle,
  BookmarkCheck,
  Check,
  Compass,
  Copy,
  FolderOpen,
  Layers,
  Lock,
  Pencil,
  Plus,
  RefreshCw,
  Save,
  Sparkles,
  Trash2,
  X,
} from 'lucide-react';
import CustomSelect, { type CustomSelectOption } from '../CustomSelect';
import Tooltip from '../Tooltip';
import { formatDynamicRoleShort } from './dynamicEntityResolver';
import { useIntelligence } from './IntelligenceContext';
import { SlidingSegmentedControl } from './ui/SlidingSegmentedControl';
import {
  describeWorkspaceLayout,
  extractDynamicRolesFromConfig,
  INVESTIGATIVE_PRESETS,
  toSavedWorkspaceConfig,
  type InvestigativePresetDef,
  type SavedWorkspaceRecord,
} from './workstationPresets';

type SortOption = 'updated_desc' | 'name_asc' | 'panels_desc';

const SORT_OPTIONS: CustomSelectOption[] = [
  { value: 'updated_desc', label: 'Recently Updated' },
  { value: 'name_asc', label: 'Name (A–Z)' },
  { value: 'panels_desc', label: 'Most Panels' },
];

const PRESET_CATEGORY_OPTIONS: CustomSelectOption[] = [
  { value: 'all', label: 'All Lenses (6)' },
  { value: 'Core', label: 'Core Assessment' },
  { value: 'Artha', label: 'Career & Wealth' },
  { value: 'Kama', label: 'Marriage & Partnership' },
  { value: 'Deep Analysis', label: 'Planets & Yogas' },
  { value: 'Timing', label: 'Dasha Timing' },
];

function formatRelativeDate(iso: string): string {
  const ms = Date.parse(iso);
  if (!Number.isFinite(ms)) return '—';
  const diffSec = Math.max(0, Math.round((Date.now() - ms) / 1000));
  if (diffSec < 60) return 'just now';
  const diffMin = Math.floor(diffSec / 60);
  if (diffMin < 60) return `${diffMin}m ago`;
  const diffHr = Math.floor(diffMin / 60);
  if (diffHr < 24) return `${diffHr}h ago`;
  const diffDay = Math.floor(diffHr / 24);
  if (diffDay < 14) return `${diffDay}d ago`;
  return new Date(ms).toLocaleDateString(undefined, {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
}

const MyWorkspacesModal: React.FC = () => {
  const navigate = useNavigate();
  const {
    isPreviewMode,
    workstationState,
    houseFrame,
    timeHorizonPreset,
    comparedEntities,
    savedWorkspaces,
    savedWorkspacesLimit,
    loadingSavedWorkspaces,
    savingWorkspace,
    savedWorkspacesError,
    activeWorkspaceId,
    activePresetId,
    activeWorkspaceName,
    isWorkspaceDirty,
    workspacesModalOpen,
    workspacesModalTab,
    closeWorkspacesModal,
    loadSavedWorkspaces,
    applyWorkspacePreset,
    loadSavedWorkspace,
    saveCurrentWorkspaceAsNew,
    overwriteSavedWorkspace,
    renameSavedWorkspace,
    duplicateSavedWorkspace,
    deleteSavedWorkspace,
  } = useIntelligence();

  const [activeTab, setActiveTab] = useState<'saved' | 'presets'>('saved');
  const [showCreateForm, setShowCreateForm] = useState(false);
  const [newName, setNewName] = useState('');
  const [newDesc, setNewDesc] = useState('');
  const [sortBy, setSortBy] = useState<SortOption>('updated_desc');
  const [presetCategory, setPresetCategory] = useState<string>('all');

  const [renamingId, setRenamingId] = useState<string | null>(null);
  const [renameName, setRenameName] = useState('');
  const [renameDesc, setRenameDesc] = useState('');

  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [confirmOverwriteId, setConfirmOverwriteId] = useState<string | null>(null);

  const [feedback, setFeedback] = useState<{
    tone: 'success' | 'error' | 'auth';
    text: string;
  } | null>(null);

  const isAtLimit = savedWorkspaces.length >= savedWorkspacesLimit;

  useEffect(() => {
    if (!workspacesModalOpen) return;
    setFeedback(null);
    setConfirmDeleteId(null);
    setConfirmOverwriteId(null);
    setRenamingId(null);

    if (workspacesModalTab === 'save-as') {
      setActiveTab('saved');
      if (isPreviewMode) {
        setShowCreateForm(false);
        setFeedback({
          tone: 'auth',
          text: 'This is a preview. Sign in to name and save custom workspaces across sessions and devices.',
        });
      } else {
        setShowCreateForm(true);
        const suggested = activePresetId
          ? `${activeWorkspaceName} (Custom)`
          : activeWorkspaceId
          ? `${activeWorkspaceName} (Copy)`
          : '';
        setNewName(suggested.slice(0, 80));
        setNewDesc('');
      }
    } else if (workspacesModalTab === 'presets') {
      setActiveTab('presets');
      setShowCreateForm(false);
    } else {
      setActiveTab('saved');
      setShowCreateForm(false);
    }
  }, [workspacesModalOpen, workspacesModalTab, activePresetId, activeWorkspaceId, activeWorkspaceName, isPreviewMode]);

  useEffect(() => {
    if (!workspacesModalOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        closeWorkspacesModal();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [closeWorkspacesModal, workspacesModalOpen]);

  const currentConfigSummary = useMemo(() => {
    const clean = toSavedWorkspaceConfig({
      ...workstationState,
      syncDefaults: { houseFrame, timeHorizonPreset },
      compareConfig: { entities: comparedEntities.slice(0, 3) },
    });
    return {
      config: clean,
      label: describeWorkspaceLayout(clean),
      dynamicRoles: extractDynamicRolesFromConfig(clean),
    };
  }, [comparedEntities, houseFrame, timeHorizonPreset, workstationState]);

  const sortedWorkspaces = useMemo(() => {
    const copy = [...savedWorkspaces];
    if (sortBy === 'name_asc') {
      copy.sort((a, b) => a.name.localeCompare(b.name));
    } else if (sortBy === 'panels_desc') {
      copy.sort(
        (a, b) =>
          (b.config_json?.panelCount || Object.keys(b.config_json?.panelsById || {}).length) -
          (a.config_json?.panelCount || Object.keys(a.config_json?.panelsById || {}).length)
      );
    } else {
      copy.sort((a, b) => Date.parse(b.updated_at || '') - Date.parse(a.updated_at || ''));
    }
    return copy;
  }, [savedWorkspaces, sortBy]);

  const filteredPresets = useMemo(() => {
    if (presetCategory === 'all') return INVESTIGATIVE_PRESETS;
    return INVESTIGATIVE_PRESETS.filter((p) => p.category === presetCategory);
  }, [presetCategory]);

  const activeSavedRecord = useMemo(
    () => (activeWorkspaceId ? savedWorkspaces.find((w) => w.id === activeWorkspaceId) || null : null),
    [activeWorkspaceId, savedWorkspaces]
  );

  if (!workspacesModalOpen) return null;

  const handleCreateSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFeedback(null);
    if (isPreviewMode) {
      setFeedback({
        tone: 'auth',
        text: 'This is a preview. Sign in to save custom workspaces to your account.',
      });
      return;
    }
    const result = await saveCurrentWorkspaceAsNew(newName, newDesc);
    if (result.ok && result.workspace) {
      setNewName('');
      setNewDesc('');
      setShowCreateForm(false);
      setFeedback({
        tone: 'success',
        text: `Saved "${result.workspace.name}" (${savedWorkspaces.length + 1} / ${savedWorkspacesLimit}).`,
      });
    } else if (result.requiresAuth) {
      setFeedback({ tone: 'auth', text: result.error || 'Sign in to save workspaces.' });
    } else {
      setFeedback({ tone: 'error', text: result.error || 'Unable to save workspace.' });
    }
  };

  const handleSavePresetCopy = async (preset: InvestigativePresetDef) => {
    setFeedback(null);
    if (isPreviewMode) {
      setFeedback({
        tone: 'auth',
        text: 'This is a preview. Sign in to save a customizable copy of this preset to your account.',
      });
      return;
    }
    const result = await saveCurrentWorkspaceAsNew(preset.name, preset.tagline, preset.config);
    if (result.ok && result.workspace) {
      setFeedback({
        tone: 'success',
        text: `Saved copy of "${preset.name}" to My Workspaces.`,
      });
    } else if (result.requiresAuth) {
      setFeedback({ tone: 'auth', text: result.error || 'Sign in to save workspaces.' });
    } else {
      setFeedback({ tone: 'error', text: result.error || 'Unable to save preset copy.' });
    }
  };

  const handleConfirmOverwrite = async (ws: SavedWorkspaceRecord) => {
    setFeedback(null);
    const result = await overwriteSavedWorkspace(ws.id);
    setConfirmOverwriteId(null);
    if (result.ok) {
      setFeedback({
        tone: 'success',
        text: `Updated "${ws.name}" with the current canvas layout.`,
      });
    } else if (result.requiresAuth) {
      setFeedback({ tone: 'auth', text: result.error || 'Sign in to update workspaces.' });
    } else {
      setFeedback({ tone: 'error', text: result.error || 'Unable to update workspace.' });
    }
  };

  const handleStartRename = (ws: SavedWorkspaceRecord) => {
    setRenamingId(ws.id);
    setRenameName(ws.name);
    setRenameDesc(ws.description || '');
    setConfirmDeleteId(null);
    setConfirmOverwriteId(null);
  };

  const handleSaveRename = async (workspaceId: string) => {
    setFeedback(null);
    const result = await renameSavedWorkspace(workspaceId, renameName, renameDesc);
    if (result.ok && result.workspace) {
      setRenamingId(null);
      setFeedback({ tone: 'success', text: `Renamed to "${result.workspace.name}".` });
    } else {
      setFeedback({ tone: 'error', text: result.error || 'Unable to rename workspace.' });
    }
  };

  const handleDuplicate = async (ws: SavedWorkspaceRecord) => {
    setFeedback(null);
    if (isPreviewMode) {
      setFeedback({
        tone: 'auth',
        text: 'Sign in to duplicate saved workspaces.',
      });
      return;
    }
    const result = await duplicateSavedWorkspace(ws.id);
    if (result.ok && result.workspace) {
      setFeedback({
        tone: 'success',
        text: `Duplicated as "${result.workspace.name}".`,
      });
    } else {
      setFeedback({ tone: 'error', text: result.error || 'Unable to duplicate workspace.' });
    }
  };

  const handleConfirmDelete = async (ws: SavedWorkspaceRecord) => {
    setFeedback(null);
    const result = await deleteSavedWorkspace(ws.id);
    setConfirmDeleteId(null);
    if (result.ok) {
      setFeedback({ tone: 'success', text: `Deleted "${ws.name}".` });
    } else {
      setFeedback({ tone: 'error', text: result.error || 'Unable to delete workspace.' });
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-[#302E29]/45 backdrop-blur-[2px] p-0 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="cc-workspaces-modal-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) closeWorkspacesModal();
      }}
    >
      <div className="ci-cq min-w-0 w-full sm:max-w-3xl max-h-[92dvh] sm:max-h-[86dvh] flex flex-col rounded-t-3xl sm:rounded-3xl border border-[#DED6C8] bg-[#FAF7F2] text-[#3D3830] shadow-2xl overflow-hidden">
        {/* Modal Header */}
        <div className="shrink-0 flex items-start justify-between gap-3 border-b border-[#DED6C8] bg-[#F1ECE3]/90 ci-cq-card-header-pad">
          <div className="min-w-0 space-y-0.5">
            <div className="flex flex-wrap items-center gap-2">
              <Layers className="h-4 w-4 text-[#B8965A] shrink-0" />
              <h2
                id="cc-workspaces-modal-title"
                className="text-lg font-semibold tracking-tight text-[#3D3830]"
              >
                My Workspaces &amp; Investigative Presets
              </h2>
              <span className="tabular-nums text-[11px] font-semibold px-2 py-0.5 rounded-lg border border-[#DED6C8] bg-[#FDFBF7] text-[#5C5449]">
                {savedWorkspaces.length} / {savedWorkspacesLimit} saved
              </span>
            </div>
            <p className="text-xs text-[#5C5449]">
              Profile-independent layouts — switching birth charts automatically re-resolves every dynamic house &amp; Dasha lord.
            </p>
          </div>
          <button
            type="button"
            onClick={closeWorkspacesModal}
            aria-label="Close workspaces modal"
            className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-[#DED6C8] bg-[#FDFBF7] text-[#5C5449] hover:text-[#3D3830] hover:border-[#B8965A] cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Active Canvas Snapshot Bar */}
        <div className="shrink-0 border-b border-[#DED6C8] bg-[#FDFBF7] ci-cq-inspector-pad space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2.5">
            <div className="min-w-0 flex-1 space-y-0.5">
              <div className="flex flex-wrap items-center gap-2 min-w-0">
                <span className="text-[11px] font-semibold uppercase tracking-wider text-[#8B8275]">
                  Current Canvas
                </span>
                <span className="text-xs font-semibold text-[#3D3830] truncate max-w-full">
                  {activeWorkspaceName}
                </span>
                {isWorkspaceDirty && (
                  <span className="inline-flex items-center gap-1 rounded-md bg-[#B8965A]/15 px-1.5 py-0.5 text-[10px] font-semibold text-[#7A5E21]">
                    Modified
                  </span>
                )}
              </div>
              <p className="text-[11.5px] text-[#5C5449] tabular-nums">
                {currentConfigSummary.label}
                {currentConfigSummary.dynamicRoles.length > 0 && (
                  <span className="text-[#8B8275]">
                    {' '}
                    · Dynamic:{' '}
                    {currentConfigSummary.dynamicRoles
                      .map((r) => formatDynamicRoleShort(r))
                      .join(', ')}
                  </span>
                )}
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-1.5">
              {activeSavedRecord && isWorkspaceDirty && !isPreviewMode && (
                <button
                  type="button"
                  disabled={savingWorkspace}
                  onClick={() => void handleConfirmOverwrite(activeSavedRecord)}
                  className="inline-flex min-h-[36px] items-center gap-1.5 rounded-xl border border-[#2D6A4F]/35 bg-[#2D6A4F]/10 px-3 py-1.5 text-xs font-extrabold text-[#2D6A4F] hover:bg-[#2D6A4F]/15 disabled:opacity-50 cursor-pointer"
                >
                  <Save className="h-3.5 w-3.5" />
                  <span>Save Changes</span>
                </button>
              )}

              <Tooltip
                content={
                  isPreviewMode
                    ? 'Sign in to save custom workspaces to your account'
                    : isAtLimit
                    ? `Limit of ${savedWorkspacesLimit} reached — update or delete a saved workspace first`
                    : 'Save the current multi-panel canvas as a new reusable workspace'
                }
                placement="bottom"
              >
                <button
                  type="button"
                  disabled={!isPreviewMode && (isAtLimit || savingWorkspace)}
                  onClick={() => {
                    if (isPreviewMode) {
                      setFeedback({
                        tone: 'auth',
                        text: 'This is a preview. Sign in to save custom workspaces across sessions and devices.',
                      });
                      return;
                    }
                    setActiveTab('saved');
                    setShowCreateForm((prev) => !prev);
                  }}
                  className="inline-flex min-h-[36px] items-center gap-1.5 rounded-xl bg-[#4A453D] px-3.5 py-1.5 text-xs font-extrabold text-[#FAF7F2] hover:bg-[#38342E] disabled:opacity-45 disabled:cursor-not-allowed cursor-pointer"
                >
                  {isPreviewMode ? (
                    <Lock className="h-3.5 w-3.5" />
                  ) : (
                    <Plus className="h-3.5 w-3.5" />
                  )}
                  <span>
                    Save as New ({savedWorkspaces.length}/{savedWorkspacesLimit})
                  </span>
                </button>
              </Tooltip>
            </div>
          </div>

          {/* Inline Save-As Form */}
          {showCreateForm && !isPreviewMode && (
            <form
              onSubmit={(e) => void handleCreateSubmit(e)}
              className="rounded-2xl border border-[#DED6C8] bg-[#F1ECE3]/55 p-3.5 space-y-2.5"
            >
              <div className="ci-cq-grid-2-list gap-2.5">
                <div className="space-y-1">
                  <label
                    htmlFor="cc-ws-new-name"
                    className="block text-[11px] font-medium text-[#5C5449]"
                  >
                    Workspace Name (max 80 chars)
                  </label>
                  <input
                    id="cc-ws-new-name"
                    type="text"
                    maxLength={80}
                    required
                    value={newName}
                    onChange={(e) => setNewName(e.target.value)}
                    placeholder="e.g. Executive Career Review"
                    autoFocus
                    className="w-full min-h-[38px] rounded-xl border border-[#3D3830]/15 bg-[#FDFBF7] px-3 text-xs text-[#3D3830] placeholder:text-[#8B8275] focus:outline-none focus:border-[#B8965A]"
                  />
                </div>
                <div className="space-y-1">
                  <label
                    htmlFor="cc-ws-new-desc"
                    className="block text-[11px] font-medium text-[#5C5449]"
                  >
                    Notes / Purpose (optional)
                  </label>
                  <input
                    id="cc-ws-new-desc"
                    type="text"
                    maxLength={300}
                    value={newDesc}
                    onChange={(e) => setNewDesc(e.target.value)}
                    placeholder="e.g. 10th lord + D10 + active Dasha windows"
                    className="w-full min-h-[38px] rounded-xl border border-[#3D3830]/15 bg-[#FDFBF7] px-3 text-xs text-[#3D3830] placeholder:text-[#8B8275] focus:outline-none focus:border-[#B8965A]"
                  />
                </div>
              </div>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-[11px] text-[#8B8275]">
                  Saves layout, column widths, filters &amp; bindings only — zero chart telemetry stored.
                </span>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setShowCreateForm(false)}
                    className="min-h-[34px] rounded-xl border border-[#DED6C8] bg-[#FDFBF7] px-3 text-xs font-semibold text-[#5C5449] hover:text-[#3D3830] cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={savingWorkspace || isAtLimit || !newName.trim()}
                    className="inline-flex min-h-[34px] items-center gap-1.5 rounded-xl bg-[#4A453D] px-3.5 text-xs font-extrabold text-[#FAF7F2] hover:bg-[#38342E] disabled:opacity-45 cursor-pointer"
                  >
                    <Check className="h-3.5 w-3.5" />
                    <span>{savingWorkspace ? 'Saving…' : 'Save Workspace'}</span>
                  </button>
                </div>
              </div>
            </form>
          )}

          {/* Feedback / Auth Prompt / Limit Banner */}
          {feedback && (
            <div
              role="status"
              className={`flex flex-wrap items-center justify-between gap-2 rounded-2xl border px-3.5 py-2.5 text-xs ${
                feedback.tone === 'success'
                  ? 'border-[#2D6A4F]/30 bg-[#2D6A4F]/[0.08] text-[#2D6A4F]'
                  : feedback.tone === 'auth'
                  ? 'border-[#B8965A]/40 bg-[#E9DDC7]/55 text-[#3D3830]'
                  : 'border-[#7A3E36]/30 bg-[#7A3E36]/[0.08] text-[#7A3E36]'
              }`}
            >
              <div className="flex items-center gap-2 min-w-0">
                {feedback.tone === 'success' ? (
                  <BookmarkCheck className="h-4 w-4 shrink-0" />
                ) : feedback.tone === 'auth' ? (
                  <Lock className="h-4 w-4 shrink-0 text-[#8B6B35]" />
                ) : (
                  <AlertCircle className="h-4 w-4 shrink-0" />
                )}
                <span>{feedback.text}</span>
              </div>
              {feedback.tone === 'auth' && (
                <button
                  type="button"
                  onClick={() => {
                    closeWorkspacesModal();
                    navigate('/app/login');
                  }}
                  className="rounded-xl bg-[#4A453D] px-3 py-1.5 text-[11px] font-extrabold text-[#FAF7F2] hover:bg-[#38342E] cursor-pointer whitespace-nowrap"
                >
                  Sign In
                </button>
              )}
            </div>
          )}

          {!isPreviewMode && isAtLimit && (
            <div className="flex items-center gap-2 rounded-2xl border border-[#B8965A]/40 bg-[#E9DDC7]/45 px-3.5 py-2 text-xs text-[#5C5449]">
              <AlertCircle className="h-4 w-4 shrink-0 text-[#8B6B35]" />
              <span>
                <strong>{savedWorkspacesLimit} / {savedWorkspacesLimit}</strong> custom workspaces saved. Overwrite (Update) or delete an existing workspace to create or duplicate a new one.
              </span>
            </div>
          )}
        </div>

        {/* Section Tabs + Sort/Filter */}
        <div className="shrink-0 ci-cq-split-header border-b border-[#DED6C8] bg-[#F1ECE3]/55 ci-cq-inspector-pad">
          <div className="ci-cq-split-header-main min-w-0">
            <SlidingSegmentedControl
              items={[
                {
                  id: 'saved',
                  label: `My Workspaces (${savedWorkspaces.length}/${savedWorkspacesLimit})`,
                  icon: FolderOpen,
                },
                {
                  id: 'presets',
                  label: `Investigative Presets (${INVESTIGATIVE_PRESETS.length})`,
                  icon: Compass,
                },
              ]}
              activeId={activeTab}
              onChange={(id) => setActiveTab(id as 'saved' | 'presets')}
              size="sm"
              variant="oat-bar"
              layout="scroll"
              shape="pill"
              ariaLabel="Workspaces modal view"
              className="max-w-full"
            />
          </div>

          <div className="ci-cq-split-header-actions flex items-center gap-2 min-w-0">
            {activeTab === 'saved' && !isPreviewMode && (
              <>
                <div className="ci-cq-select-sort">
                  <CustomSelect
                    value={sortBy}
                    onChange={(val) => setSortBy(val as SortOption)}
                    options={SORT_OPTIONS}
                    ariaLabel="Sort saved workspaces"
                    surface="elevated"
                    size="sm"
                    align="right"
                    boldTrigger
                  />
                </div>
                <Tooltip content="Reload saved workspaces" placement="bottom">
                  <button
                    type="button"
                    onClick={() => void loadSavedWorkspaces()}
                    disabled={loadingSavedWorkspaces}
                    aria-label="Reload saved workspaces"
                    className="inline-flex h-[34px] w-[34px] shrink-0 items-center justify-center rounded-xl border border-[#DED6C8] bg-[#FDFBF7] text-[#5C5449] hover:border-[#B8965A] cursor-pointer disabled:opacity-45"
                  >
                    <RefreshCw
                      className={`h-3.5 w-3.5 ${loadingSavedWorkspaces ? 'animate-spin' : ''}`}
                    />
                  </button>
                </Tooltip>
              </>
            )}

            {activeTab === 'presets' && (
              <div className="ci-cq-select-sort">
                <CustomSelect
                  value={presetCategory}
                  onChange={setPresetCategory}
                  options={PRESET_CATEGORY_OPTIONS}
                  ariaLabel="Filter preset category"
                  surface="elevated"
                  size="sm"
                  align="right"
                  boldTrigger
                />
              </div>
            )}
          </div>
        </div>

        {/* Scrollable Content */}
        <div className="flex-1 min-h-0 overflow-y-auto ci-cq-card-header-pad space-y-3">
          {activeTab === 'saved' ? (
            isPreviewMode ? (
              <div className="rounded-3xl border border-[#DED6C8] bg-[#FDFBF7] p-6 text-center space-y-3">
                <div className="mx-auto inline-flex h-11 w-11 items-center justify-center rounded-2xl bg-[#F1ECE3] text-[#8B6B35]">
                  <Lock className="h-5 w-5" />
                </div>
                <div className="space-y-1 max-w-md mx-auto">
                  <h3 className="text-base font-semibold text-[#3D3830]">
                    Sign in to save custom workspaces
                  </h3>
                  <p className="text-xs text-[#5C5449] leading-relaxed">
                    Account holders can persist up to {savedWorkspacesLimit} profile-independent multi-panel workspaces across devices. In preview mode, explore any of our {INVESTIGATIVE_PRESETS.length} curated Investigative Presets.
                  </p>
                </div>
                <div className="flex flex-wrap items-center justify-center gap-2 pt-1">
                  <button
                    type="button"
                    onClick={() => setActiveTab('presets')}
                    className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl border border-[#DED6C8] bg-[#FAF7F2] px-4 text-xs font-bold text-[#3D3830] hover:border-[#B8965A] cursor-pointer"
                  >
                    <Compass className="h-3.5 w-3.5 text-[#B8965A]" />
                    <span>Browse Presets</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      closeWorkspacesModal();
                      navigate('/app/login');
                    }}
                    className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl bg-[#4A453D] px-4 text-xs font-extrabold text-[#FAF7F2] hover:bg-[#38342E] cursor-pointer"
                  >
                    <span>Login to Save</span>
                  </button>
                </div>
              </div>
            ) : loadingSavedWorkspaces && savedWorkspaces.length === 0 ? (
              <div className="space-y-2.5">
                <div className="h-24 animate-pulse rounded-2xl bg-[#F1ECE3]" />
                <div className="h-24 animate-pulse rounded-2xl bg-[#F1ECE3]/75" />
              </div>
            ) : savedWorkspacesError && savedWorkspaces.length === 0 ? (
              <div className="rounded-2xl border border-[#7A3E36]/30 bg-[#FDFBF7] p-5 space-y-2.5">
                <p className="text-xs font-semibold text-[#7A3E36]">{savedWorkspacesError}</p>
                <button
                  type="button"
                  onClick={() => void loadSavedWorkspaces()}
                  className="rounded-xl border border-[#DED6C8] bg-[#FAF7F2] px-3 py-1.5 text-xs font-bold text-[#3D3830] hover:border-[#B8965A] cursor-pointer"
                >
                  Retry
                </button>
              </div>
            ) : sortedWorkspaces.length === 0 ? (
              <div className="rounded-3xl border border-dashed border-[#DED6C8] bg-[#FDFBF7] p-7 text-center space-y-3">
                <div className="mx-auto inline-flex h-11 w-11 items-center justify-center rounded-2xl bg-[#F1ECE3] text-[#8B6B35]">
                  <Sparkles className="h-5 w-5" />
                </div>
                <div className="space-y-1 max-w-md mx-auto">
                  <h3 className="text-sm font-semibold text-[#3D3830]">
                    No saved workspaces yet (0 / {savedWorkspacesLimit})
                  </h3>
                  <p className="text-xs text-[#5C5449] leading-relaxed">
                    Arrange your panels and dynamic entity roles (like 10th House Lord or Active MD Lord), then save the configuration once to reuse across every birth chart in your account.
                  </p>
                </div>
                <div className="flex flex-wrap items-center justify-center gap-2 pt-1">
                  <button
                    type="button"
                    onClick={() => setShowCreateForm(true)}
                    className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl bg-[#4A453D] px-4 text-xs font-extrabold text-[#FAF7F2] hover:bg-[#38342E] cursor-pointer"
                  >
                    <Plus className="h-3.5 w-3.5" />
                    <span>Save Current Layout</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setActiveTab('presets')}
                    className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl border border-[#DED6C8] bg-[#FAF7F2] px-4 text-xs font-bold text-[#3D3830] hover:border-[#B8965A] cursor-pointer"
                  >
                    <span>Start from a Preset</span>
                  </button>
                </div>
              </div>
            ) : (
              sortedWorkspaces.map((ws) => {
                const isActive = ws.id === activeWorkspaceId;
                const roles = extractDynamicRolesFromConfig(ws.config_json);
                const isRenaming = renamingId === ws.id;
                const isConfirmingDelete = confirmDeleteId === ws.id;
                const isConfirmingOverwrite = confirmOverwriteId === ws.id;

                return (
                  <article
                    key={ws.id}
                    className={`rounded-2xl border p-4 transition-colors space-y-3 ${
                      isActive
                        ? 'border-[#B8965A] bg-[#FDFBF7] shadow-[0_1px_2px_rgba(61,56,48,0.06)]'
                        : 'border-[#DED6C8] bg-[#FDFBF7] hover:border-[#B8965A]/60'
                    }`}
                  >
                    {isRenaming ? (
                      <div className="space-y-2.5">
                        <div className="ci-cq-grid-2-list gap-2">
                          <input
                            type="text"
                            maxLength={80}
                            value={renameName}
                            onChange={(e) => setRenameName(e.target.value)}
                            aria-label="Rename workspace"
                            className="w-full min-h-[36px] rounded-xl border border-[#3D3830]/20 bg-[#FAF7F2] px-3 text-xs font-medium text-[#3D3830] focus:outline-none focus:border-[#B8965A]"
                            autoFocus
                          />
                          <input
                            type="text"
                            maxLength={300}
                            value={renameDesc}
                            onChange={(e) => setRenameDesc(e.target.value)}
                            placeholder="Description (optional)"
                            aria-label="Workspace description"
                            className="w-full min-h-[36px] rounded-xl border border-[#3D3830]/20 bg-[#FAF7F2] px-3 text-xs text-[#3D3830] placeholder:text-[#8B8275] focus:outline-none focus:border-[#B8965A]"
                          />
                        </div>
                        <div className="flex items-center justify-end gap-2">
                          <button
                            type="button"
                            onClick={() => setRenamingId(null)}
                            className="rounded-lg border border-[#DED6C8] px-2.5 py-1 text-xs font-semibold text-[#5C5449] hover:text-[#3D3830] cursor-pointer"
                          >
                            Cancel
                          </button>
                          <button
                            type="button"
                            disabled={savingWorkspace || !renameName.trim()}
                            onClick={() => void handleSaveRename(ws.id)}
                            className="rounded-lg bg-[#4A453D] px-3 py-1 text-xs font-bold text-[#FAF7F2] hover:bg-[#38342E] disabled:opacity-45 cursor-pointer"
                          >
                            Save Name
                          </button>
                        </div>
                      </div>
                    ) : (
                      <div className="ci-cq-split-header">
                        <div className="ci-cq-split-header-main min-w-0 space-y-1">
                          <div className="flex flex-wrap items-center gap-2">
                            <h3 className="text-sm font-semibold text-[#3D3830] truncate">
                              {ws.name}
                            </h3>
                            {isActive && (
                              <span className="rounded-md bg-[#2D6A4F]/[0.12] px-1.5 py-0.5 text-[10px] font-semibold text-[#2D6A4F]">
                                Active
                              </span>
                            )}
                            {isActive && isWorkspaceDirty && (
                              <span className="rounded-md bg-[#B8965A]/15 px-1.5 py-0.5 text-[10px] font-semibold text-[#7A5E21]">
                                Modified
                              </span>
                            )}
                          </div>
                          {ws.description && (
                            <p className="text-xs text-[#5C5449] leading-snug">{ws.description}</p>
                          )}
                          <p className="text-[11px] text-[#8B8275] tabular-nums">
                            {describeWorkspaceLayout(ws.config_json)} · Updated{' '}
                            {formatRelativeDate(ws.updated_at)}
                          </p>
                          {roles.length > 0 && (
                            <p className="text-[11px] text-[#7A5E21]">
                              Dynamic: {roles.map((r) => formatDynamicRoleShort(r)).join(' · ')}
                            </p>
                          )}
                        </div>

                        {/* Actions / Inline Confirmations */}
                        <div className="ci-cq-split-header-actions flex flex-wrap items-center gap-1.5 shrink-0">
                          {isConfirmingDelete ? (
                            <div className="inline-flex items-center gap-1.5 rounded-xl border border-[#7A3E36]/30 bg-[#7A3E36]/[0.08] px-2.5 py-1">
                              <span className="text-[11px] font-medium text-[#7A3E36]">
                                Delete?
                              </span>
                              <button
                                type="button"
                                disabled={savingWorkspace}
                                onClick={() => void handleConfirmDelete(ws)}
                                className="rounded-lg bg-[#7A3E36] px-2.5 py-1 text-[11px] font-bold text-[#FAF7F2] hover:bg-[#612F29] cursor-pointer"
                              >
                                Confirm
                              </button>
                              <button
                                type="button"
                                onClick={() => setConfirmDeleteId(null)}
                                className="rounded-lg border border-[#DED6C8] bg-[#FDFBF7] px-2 py-1 text-[11px] font-semibold text-[#5C5449] cursor-pointer"
                              >
                                Cancel
                              </button>
                            </div>
                          ) : isConfirmingOverwrite ? (
                            <div className="inline-flex items-center gap-1.5 rounded-xl border border-[#B8965A]/45 bg-[#E9DDC7]/50 px-2.5 py-1">
                              <span className="text-[11px] font-medium text-[#3D3830]">
                                Overwrite layout?
                              </span>
                              <button
                                type="button"
                                disabled={savingWorkspace}
                                onClick={() => void handleConfirmOverwrite(ws)}
                                className="rounded-lg bg-[#4A453D] px-2.5 py-1 text-[11px] font-bold text-[#FAF7F2] hover:bg-[#38342E] cursor-pointer"
                              >
                                Update
                              </button>
                              <button
                                type="button"
                                onClick={() => setConfirmOverwriteId(null)}
                                className="rounded-lg border border-[#DED6C8] bg-[#FDFBF7] px-2 py-1 text-[11px] font-semibold text-[#5C5449] cursor-pointer"
                              >
                                Cancel
                              </button>
                            </div>
                          ) : (
                            <>
                              <button
                                type="button"
                                onClick={() => {
                                  loadSavedWorkspace(ws.id);
                                  closeWorkspacesModal();
                                }}
                                className="inline-flex min-h-[34px] items-center gap-1 rounded-xl bg-[#4A453D] px-3 text-xs font-extrabold text-[#FAF7F2] hover:bg-[#38342E] cursor-pointer"
                              >
                                <span>Load</span>
                              </button>

                              <Tooltip content="Overwrite with current canvas layout" placement="bottom">
                                <button
                                  type="button"
                                  disabled={savingWorkspace}
                                  onClick={() => {
                                    setConfirmOverwriteId(ws.id);
                                    setConfirmDeleteId(null);
                                  }}
                                  aria-label={`Update ${ws.name} with current layout`}
                                  className="inline-flex h-[34px] items-center gap-1 rounded-xl border border-[#DED6C8] bg-[#FAF7F2] px-2.5 text-[11px] font-bold text-[#5C5449] hover:border-[#B8965A] hover:text-[#3D3830] cursor-pointer"
                                >
                                  <Save className="h-3.5 w-3.5" />
                                  <span className="ci-cq-show-360">Update</span>
                                </button>
                              </Tooltip>

                              <Tooltip content="Rename workspace" placement="bottom">
                                <button
                                  type="button"
                                  disabled={savingWorkspace}
                                  onClick={() => handleStartRename(ws)}
                                  aria-label={`Rename ${ws.name}`}
                                  className="inline-flex h-[34px] w-[34px] items-center justify-center rounded-xl border border-[#DED6C8] bg-[#FAF7F2] text-[#5C5449] hover:border-[#B8965A] hover:text-[#3D3830] cursor-pointer"
                                >
                                  <Pencil className="h-3.5 w-3.5" />
                                </button>
                              </Tooltip>

                              <Tooltip
                                content={
                                  isAtLimit
                                    ? `Limit of ${savedWorkspacesLimit} workspaces reached`
                                    : 'Duplicate workspace'
                                }
                                placement="bottom"
                              >
                                <button
                                  type="button"
                                  disabled={savingWorkspace || isAtLimit}
                                  onClick={() => void handleDuplicate(ws)}
                                  aria-label={`Duplicate ${ws.name}`}
                                  className="inline-flex h-[34px] w-[34px] items-center justify-center rounded-xl border border-[#DED6C8] bg-[#FAF7F2] text-[#5C5449] hover:border-[#B8965A] hover:text-[#3D3830] disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
                                >
                                  <Copy className="h-3.5 w-3.5" />
                                </button>
                              </Tooltip>

                              <Tooltip content="Delete workspace" placement="bottom">
                                <button
                                  type="button"
                                  disabled={savingWorkspace}
                                  onClick={() => {
                                    setConfirmDeleteId(ws.id);
                                    setConfirmOverwriteId(null);
                                  }}
                                  aria-label={`Delete ${ws.name}`}
                                  className="inline-flex h-[34px] w-[34px] items-center justify-center rounded-xl border border-[#DED6C8] bg-[#FAF7F2] text-[#5C5449] hover:border-[#7A3E36]/40 hover:text-[#7A3E36] cursor-pointer"
                                >
                                  <Trash2 className="h-3.5 w-3.5" />
                                </button>
                              </Tooltip>
                            </>
                          )}
                        </div>
                      </div>
                    )}
                  </article>
                );
              })
            )
          ) : (
            <div className="ci-cq-grid-2 gap-3">
              {filteredPresets.map((preset) => {
                const isActive = !activeWorkspaceId && activePresetId === preset.id;
                return (
                  <article
                    key={preset.id}
                    className={`rounded-2xl border p-4 flex flex-col justify-between gap-3 transition-colors ${
                      isActive
                        ? 'border-[#B8965A] bg-[#FDFBF7] shadow-[0_1px_2px_rgba(61,56,48,0.06)]'
                        : 'border-[#DED6C8] bg-[#FDFBF7] hover:border-[#B8965A]/65'
                    }`}
                  >
                    <div className="space-y-1.5">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-[10.5px] font-semibold uppercase tracking-wider text-[#8B6B35]">
                          {preset.category}
                        </span>
                        {isActive && (
                          <span className="rounded-md bg-[#2D6A4F]/[0.12] px-1.5 py-0.5 text-[10px] font-semibold text-[#2D6A4F]">
                            Active Preset
                          </span>
                        )}
                      </div>
                      <h3 className="text-sm font-semibold text-[#3D3830] leading-snug">
                        {preset.name}
                      </h3>
                      <p className="text-xs text-[#5C5449] leading-relaxed">
                        {preset.description}
                      </p>
                      <p className="text-[11px] text-[#8B8275] tabular-nums pt-0.5">
                        {describeWorkspaceLayout(preset.config)}
                      </p>
                      <p className="text-[11px] text-[#7A5E21]">
                        Dynamic slots: {preset.dynamicRolesSummary.join(' · ')}
                      </p>
                    </div>

                    <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-[#DED6C8]/70">
                      <button
                        type="button"
                        onClick={() => {
                          applyWorkspacePreset(preset.id);
                          closeWorkspacesModal();
                        }}
                        className="flex-1 min-h-[36px] inline-flex items-center justify-center gap-1.5 rounded-xl bg-[#4A453D] px-3 text-xs font-extrabold text-[#FAF7F2] hover:bg-[#38342E] cursor-pointer"
                      >
                        <span>Load Preset</span>
                      </button>

                      <Tooltip
                        content={
                          isPreviewMode
                            ? 'Sign in to save a copy to My Workspaces'
                            : isAtLimit
                            ? `Limit of ${savedWorkspacesLimit} workspaces reached`
                            : 'Save a customizable copy to My Workspaces'
                        }
                        placement="bottom"
                      >
                        <button
                          type="button"
                          disabled={!isPreviewMode && (savingWorkspace || isAtLimit)}
                          onClick={() => void handleSavePresetCopy(preset)}
                          className="min-h-[36px] inline-flex items-center gap-1 rounded-xl border border-[#DED6C8] bg-[#FAF7F2] px-3 text-xs font-bold text-[#5C5449] hover:border-[#B8965A] hover:text-[#3D3830] disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
                        >
                          <Copy className="h-3.5 w-3.5" />
                          <span>Save Copy</span>
                        </button>
                      </Tooltip>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default MyWorkspacesModal;
