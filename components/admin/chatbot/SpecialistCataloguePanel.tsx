import React, { useMemo, useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  BookOpen,
  Download,
  Lock,
  Plus,
  Search,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import CustomSelect from '../../app/CustomSelect';
import {
  type AdaptiveCiCartridgeState,
  type AdaptiveCiConfigState,
  type AdaptiveCiPromptOption,
  normalizeAdaptiveConfig,
} from '../AdaptiveCiControlsSection';
import {
  SharedScopeWarning,
  StudioSectionCard,
} from './ChatbotUiPrimitives';

export interface SpecialistCataloguePanelProps {
  adaptiveCiConfig?: Record<string, unknown>;
  masterPrompts: AdaptiveCiPromptOption[];
  onChangeAdaptiveCi: (next: AdaptiveCiConfigState) => void;
  onOpenPromptLibrary: (slug: string) => void;
  onOpenIoModal: (focus: 'export' | 'import') => void;
}

type CartridgeStatus = 'mandatory' | 'ready' | 'draft' | 'disabled' | 'missing';
type StatusFilter = 'all' | 'ready' | 'draft' | 'disabled' | 'missing';
type QuickToggleFilter = 'all' | 'enabled' | 'published';

function getCartridgeStatus(
  entry: AdaptiveCiCartridgeState,
  prompt?: AdaptiveCiPromptOption
): CartridgeStatus {
  if (entry.mandatory) return 'mandatory';
  if (!entry.enabled) return 'disabled';
  if (!prompt) return 'missing';
  if (!entry.published || !prompt.is_active || prompt.char_count <= 0) return 'draft';
  return 'ready';
}

const STATUS_BADGES: Record<CartridgeStatus, { label: string; className: string }> = {
  mandatory: {
    label: 'Mandatory',
    className: 'border-[#B8965A]/45 bg-[#B8965A]/15 text-[#3D3830]',
  },
  ready: {
    label: 'Ready for Jev',
    className: 'border-[#2D6A4F]/35 bg-[#2D6A4F]/12 text-[#2D6A4F]',
  },
  draft: {
    label: 'Draft / Empty',
    className: 'border-[#B8965A]/40 bg-[#B8965A]/10 text-[#8B6A2F]',
  },
  disabled: {
    label: 'Disabled',
    className: 'border-[#3D3830]/15 bg-[#EAE3D7] text-[#5C5449]',
  },
  missing: {
    label: 'Missing DB Prompt',
    className: 'border-[#7A3E36]/35 bg-[#7A3E36]/10 text-[#7A3E36]',
  },
};

export const SpecialistCataloguePanel: React.FC<SpecialistCataloguePanelProps> = ({
  adaptiveCiConfig,
  masterPrompts,
  onChangeAdaptiveCi,
  onOpenPromptLibrary,
  onOpenIoModal,
}) => {
  const cfg = useMemo(() => normalizeAdaptiveConfig(adaptiveCiConfig), [adaptiveCiConfig]);
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('all');
  const [quickFilter, setQuickToggleFilter] = useState<QuickToggleFilter>('all');
  const [addOpen, setAddOpen] = useState(false);
  const [newSlug, setNewSlug] = useState('aci_');
  const [newLabel, setNewLabel] = useState('');
  const [newDescription, setNewDescription] = useState('');
  const [addError, setAddError] = useState<string | null>(null);

  const promptBySlug = useMemo(() => {
    const map = new Map<string, AdaptiveCiPromptOption>();
    for (const p of masterPrompts) map.set(p.slug, p);
    return map;
  }, [masterPrompts]);

  const counts = useMemo(() => {
    const res = { total: 0, ready: 0, draft: 0, disabled: 0, missing: 0 };
    for (const c of cfg.cartridges) {
      if (c.mandatory) continue;
      res.total += 1;
      const status = getCartridgeStatus(c, promptBySlug.get(c.slug));
      if (status === 'ready') res.ready += 1;
      else if (status === 'draft') res.draft += 1;
      else if (status === 'disabled') res.disabled += 1;
      else if (status === 'missing') res.missing += 1;
    }
    return res;
  }, [cfg.cartridges, promptBySlug]);

  const availableCartridgeSlugs = useMemo(() => {
    const existing = new Set(cfg.cartridges.map((c) => c.slug));
    return masterPrompts
      .filter((p) => p.slug.startsWith('aci_') && p.slug !== 'aci_master' && !existing.has(p.slug))
      .map((p) => ({
        value: p.slug,
        label: `${p.display_name} (${p.slug} · ${p.char_count} chars)`,
      }));
  }, [masterPrompts, cfg.cartridges]);

  const isFiltered = Boolean(
    searchQuery.trim() || statusFilter !== 'all' || quickFilter !== 'all'
  );

  const visibleEntries = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return cfg.cartridges
      .map((entry, originalIdx) => ({
        entry,
        originalIdx,
        prompt: promptBySlug.get(entry.slug),
        status: getCartridgeStatus(entry, promptBySlug.get(entry.slug)),
      }))
      .filter(({ entry, status }) => {
        if (statusFilter !== 'all' && status !== statusFilter) return false;
        if (quickFilter === 'enabled' && !entry.enabled) return false;
        if (quickFilter === 'published' && !entry.published) return false;
        if (q) {
          const hay = `${entry.label} ${entry.slug} ${entry.routingDescription}`.toLowerCase();
          if (!hay.includes(q)) return false;
        }
        return true;
      });
  }, [cfg.cartridges, promptBySlug, searchQuery, statusFilter, quickFilter]);

  const updateCartridge = (originalIdx: number, patch: Partial<AdaptiveCiCartridgeState>) => {
    const next = cfg.cartridges.map((c, i) => (i === originalIdx ? { ...c, ...patch } : c));
    onChangeAdaptiveCi({ ...cfg, cartridges: next });
  };

  const moveCartridge = (originalIdx: number, dir: -1 | 1) => {
    const targetIdx = originalIdx + dir;
    if (targetIdx < 0 || targetIdx >= cfg.cartridges.length) return;
    const copy = [...cfg.cartridges];
    const [item] = copy.splice(originalIdx, 1);
    copy.splice(targetIdx, 0, item);
    onChangeAdaptiveCi({
      ...cfg,
      cartridges: copy.map((c, i) => ({ ...c, order: i + 1 })),
    });
  };

  const removeCartridge = (originalIdx: number) => {
    const next = cfg.cartridges
      .filter((_, i) => i !== originalIdx)
      .map((c, i) => ({ ...c, order: i + 1 }));
    onChangeAdaptiveCi({ ...cfg, cartridges: next });
  };

  const handleAddSpecialist = () => {
    setAddError(null);
    const slug = newSlug.trim().toLowerCase().replace(/[^a-z0-9_]/g, '');
    if (!slug || !slug.startsWith('aci_') || slug === 'aci_') {
      setAddError('Slug must start with "aci_" (e.g. aci_career_timing).');
      return;
    }
    if (cfg.cartridges.some((c) => c.slug === slug)) {
      setAddError(`"${slug}" is already in the routing catalogue.`);
      return;
    }
    const label = newLabel.trim() || slug.replace(/^aci_/, '').replace(/_/g, ' ');
    const nextEntry: AdaptiveCiCartridgeState = {
      slug,
      label,
      routingDescription: newDescription.trim(),
      mandatory: false,
      enabled: false,
      published: false,
      order: cfg.cartridges.length + 1,
    };
    onChangeAdaptiveCi({ ...cfg, cartridges: [...cfg.cartridges, nextEntry] });
    setNewSlug('aci_');
    setNewLabel('');
    setNewDescription('');
    setAddOpen(false);
  };

  return (
    <div className="space-y-5">
      <SharedScopeWarning
        title="Shared specialist catalogue"
        message={
          <>
            These specialist cartridges and Jev routing descriptions are shared across <strong>all Vedic Council guides</strong> (Vedic Astrologer, Parashari, KP, Jaimini). Save changes after editing to update live Jev routing.
          </>
        }
      />

      <StudioSectionCard
        title="Specialist Modifiers Studio"
        description="Full-width management workspace for Jev-routed specialist Master Cartridges."
        actions={
          <>
            <button
              type="button"
              onClick={() => onOpenIoModal('export')}
              className="inline-flex items-center gap-1.5 rounded-lg border border-[#3D3830]/20 bg-[#FDFBF7] px-3 py-1.5 text-xs font-semibold text-[#3D3830] hover:bg-[#FAF7F2] cursor-pointer"
            >
              <Download className="h-3.5 w-3.5" />
              <span>Export</span>
            </button>
            <button
              type="button"
              onClick={() => onOpenIoModal('import')}
              className="inline-flex items-center gap-1.5 rounded-lg border border-[#3D3830]/20 bg-[#FDFBF7] px-3 py-1.5 text-xs font-semibold text-[#3D3830] hover:bg-[#FAF7F2] cursor-pointer"
            >
              <Upload className="h-3.5 w-3.5" />
              <span>Import</span>
            </button>
            <button
              type="button"
              onClick={() => {
                setAddError(null);
                setAddOpen((v) => !v);
              }}
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#4A453D] px-3.5 py-1.5 text-xs font-semibold text-[#FAF7F2] hover:bg-[#38342E] cursor-pointer"
            >
              <Plus className="h-3.5 w-3.5" />
              <span>Add Specialist</span>
            </button>
          </>
        }
      >
        {/* Live Status Counters */}
        <div className="grid grid-cols-2 sm:grid-cols-5 gap-2.5">
          {[
            { label: 'Total', value: counts.total, tone: 'text-[#3D3830] bg-[#FAF7F2] border-[#3D3830]/12' },
            { label: 'Ready for Jev', value: counts.ready, tone: 'text-[#2D6A4F] bg-[#2D6A4F]/8 border-[#2D6A4F]/25' },
            { label: 'Draft / Empty', value: counts.draft, tone: 'text-[#8B6A2F] bg-[#B8965A]/10 border-[#B8965A]/30' },
            { label: 'Disabled', value: counts.disabled, tone: 'text-[#5C5449] bg-[#EAE3D7]/60 border-[#3D3830]/15' },
            { label: 'Missing DB', value: counts.missing, tone: 'text-[#7A3E36] bg-[#7A3E36]/8 border-[#7A3E36]/25' },
          ].map((stat) => (
            <div
              key={stat.label}
              className={`rounded-xl border px-3.5 py-2.5 flex items-baseline justify-between gap-2 ${stat.tone}`}
            >
              <span className="text-[11px] font-semibold">{stat.label}</span>
              <span className="font-mono text-base font-bold tabular-nums">{stat.value}</span>
            </div>
          ))}
        </div>

        {/* Inline Add Specialist Drawer */}
        {addOpen && (
          <div className="rounded-2xl border border-[#B8965A]/50 bg-[#B8965A]/10 p-4 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <p className="text-xs font-bold text-[#3D3830]">Add Specialist to Routing Catalogue</p>
              <button
                type="button"
                onClick={() => setAddOpen(false)}
                className="rounded-lg p-1 text-[#5C5449] hover:bg-[#FDFBF7] cursor-pointer"
                aria-label="Close add specialist panel"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
              <div className="space-y-1">
                <span className="text-[11px] font-bold text-[#3D3830]">Pick Existing Prompt</span>
                <CustomSelect
                  size="sm"
                  value={newSlug}
                  onChange={(val) => {
                    setNewSlug(val);
                    const match = promptBySlug.get(val);
                    if (match && !newLabel.trim()) setNewLabel(match.display_name);
                  }}
                  ariaLabel="Pick existing aci_ cartridge slug"
                  surface="elevated"
                  className="w-full"
                  options={[
                    { value: 'aci_', label: '— Custom aci_ slug —' },
                    ...availableCartridgeSlugs,
                  ]}
                />
              </div>

              <label className="block space-y-1">
                <span className="text-[11px] font-bold text-[#3D3830]">Slug (starts with aci_)</span>
                <input
                  type="text"
                  value={newSlug}
                  onChange={(e) => setNewSlug(e.target.value)}
                  placeholder="aci_domain_slug"
                  className="w-full rounded-xl border border-[#3D3830]/18 bg-[#FDFBF7] px-3 py-1.5 font-mono text-xs text-[#3D3830] focus:outline-none"
                />
              </label>

              <label className="block space-y-1">
                <span className="text-[11px] font-bold text-[#3D3830]">Display Label</span>
                <input
                  type="text"
                  value={newLabel}
                  onChange={(e) => setNewLabel(e.target.value)}
                  placeholder="e.g. Career & Timing"
                  className="w-full rounded-xl border border-[#3D3830]/18 bg-[#FDFBF7] px-3 py-1.5 text-xs text-[#3D3830] focus:outline-none"
                />
              </label>
            </div>

            <label className="block space-y-1">
              <span className="text-[11px] font-bold text-[#3D3830]">
                Routing Description <span className="font-normal text-[#5C5449]">(Sent to Jev only — keep concise)</span>
              </span>
              <input
                type="text"
                value={newDescription}
                onChange={(e) => setNewDescription(e.target.value)}
                placeholder="Short domain cues for Jev routing..."
                className="w-full rounded-xl border border-[#3D3830]/18 bg-[#FDFBF7] px-3 py-2 text-xs text-[#3D3830] focus:outline-none"
              />
            </label>

            {addError && <p className="text-xs font-medium text-[#7A3E36]">{addError}</p>}

            <div className="flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => setAddOpen(false)}
                className="rounded-lg border border-[#3D3830]/18 bg-[#FDFBF7] px-3 py-1.5 text-xs font-semibold text-[#5C5449] cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleAddSpecialist}
                className="inline-flex items-center gap-1.5 rounded-lg bg-[#4A453D] px-3.5 py-1.5 text-xs font-semibold text-[#FAF7F2] hover:bg-[#38342E] cursor-pointer"
              >
                <Plus className="h-3.5 w-3.5" />
                <span>Add to Catalogue</span>
              </button>
            </div>
          </div>
        )}

        {/* Toolbar: Search + Status Chips + Quick Filter */}
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 rounded-2xl border border-[#3D3830]/10 bg-[#FAF7F2] p-3">
          <div className="relative flex-1 min-w-[200px]">
            <Search className="h-3.5 w-3.5 text-[#8B8275] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search by label, slug, or routing description..."
              className="w-full rounded-xl border border-[#3D3830]/15 bg-[#FDFBF7] pl-9 pr-3 py-2 text-xs text-[#3D3830] placeholder:text-[#8B8275] focus:border-[#3D3830]/35 focus:outline-none"
            />
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            {(
              [
                { id: 'all', label: 'All' },
                { id: 'ready', label: 'Ready' },
                { id: 'draft', label: 'Draft' },
                { id: 'disabled', label: 'Disabled' },
                { id: 'missing', label: 'Missing DB' },
              ] as const
            ).map((chip) => {
              const active = statusFilter === chip.id;
              return (
                <button
                  key={chip.id}
                  type="button"
                  onClick={() => setStatusFilter(chip.id)}
                  className={`rounded-lg border px-2.5 py-1.5 text-[11px] font-semibold transition-colors cursor-pointer ${
                    active
                      ? 'border-[#4A453D] bg-[#4A453D] text-[#FAF7F2]'
                      : 'border-[#3D3830]/14 bg-[#FDFBF7] text-[#5C5449] hover:bg-[#EAE3D7]'
                  }`}
                >
                  {chip.label}
                </button>
              );
            })}

            <div className="w-32">
              <CustomSelect
                size="sm"
                value={quickFilter}
                onChange={(val) =>
                  setQuickToggleFilter(
                    val === 'enabled' || val === 'published' ? val : 'all'
                  )
                }
                ariaLabel="Filter by enabled or published state"
                surface="elevated"
                options={[
                  { value: 'all', label: 'Any State' },
                  { value: 'enabled', label: 'Enabled Only' },
                  { value: 'published', label: 'Published Only' },
                ]}
              />
            </div>
          </div>
        </div>

        {isFiltered && (
          <p className="text-[11px] text-[#5C5449] flex flex-wrap items-center justify-between gap-2">
            <span>
              Showing <strong className="font-mono">{visibleEntries.length}</strong> of{' '}
              <strong className="font-mono">{cfg.cartridges.length}</strong> entries. Reorder arrows are paused while filtered to preserve deterministic order.
            </span>
            <button
              type="button"
              onClick={() => {
                setSearchQuery('');
                setStatusFilter('all');
                setQuickToggleFilter('all');
              }}
              className="font-semibold text-[#3D3830] underline underline-offset-2 cursor-pointer"
            >
              Clear filters
            </button>
          </p>
        )}

        {/* Full-width Rows/Cards */}
        <div className="space-y-2.5">
          {visibleEntries.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-[#3D3830]/20 bg-[#FAF7F2] p-8 text-center text-xs text-[#5C5449]">
              No specialist cartridges match your current search or filters.
            </div>
          ) : (
            visibleEntries.map(({ entry, originalIdx, prompt, status }) => {
              const badge = STATUS_BADGES[status];
              return (
                <div
                  key={`${entry.slug}-${originalIdx}`}
                  className="rounded-2xl border border-[#3D3830]/14 bg-[#FAF7F2] p-4 space-y-3 hover:border-[#3D3830]/25 transition-colors"
                >
                  <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-3">
                    {/* Left: Order + Label + Slug + Meta */}
                    <div className="flex items-start sm:items-center gap-3 flex-1 min-w-0">
                      <div className="flex items-center gap-1.5 shrink-0">
                        <span className="w-7 text-center font-mono text-xs font-bold tabular-nums text-[#5C5449]">
                          #{originalIdx + 1}
                        </span>
                        <div className="flex flex-col gap-0.5">
                          <button
                            type="button"
                            disabled={isFiltered || originalIdx === 0}
                            onClick={() => moveCartridge(originalIdx, -1)}
                            aria-label={`Move ${entry.label} up`}
                            className="rounded border border-[#3D3830]/15 bg-[#FDFBF7] p-0.5 text-[#5C5449] hover:bg-[#EAE3D7] disabled:opacity-30 cursor-pointer"
                          >
                            <ArrowUp className="h-3 w-3" />
                          </button>
                          <button
                            type="button"
                            disabled={isFiltered || originalIdx === cfg.cartridges.length - 1}
                            onClick={() => moveCartridge(originalIdx, 1)}
                            aria-label={`Move ${entry.label} down`}
                            className="rounded border border-[#3D3830]/15 bg-[#FDFBF7] p-0.5 text-[#5C5449] hover:bg-[#EAE3D7] disabled:opacity-30 cursor-pointer"
                          >
                            <ArrowDown className="h-3 w-3" />
                          </button>
                        </div>
                      </div>

                      <div className="flex-1 min-w-0 grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                        <input
                          type="text"
                          value={entry.label}
                          onChange={(e) =>
                            updateCartridge(originalIdx, { label: e.target.value })
                          }
                          aria-label={`Display label for ${entry.slug}`}
                          className="w-full rounded-xl border border-[#3D3830]/15 bg-[#FDFBF7] px-3 py-1.5 text-xs font-bold text-[#3D3830] focus:border-[#3D3830]/40 focus:outline-none"
                        />

                        <div className="flex items-center gap-2 min-w-0">
                          {entry.mandatory ? (
                            <span className="inline-flex items-center gap-1 rounded-lg border border-[#3D3830]/18 bg-[#EAE3D7]/80 px-2.5 py-1.5 font-mono text-[11px] font-semibold text-[#3D3830] truncate">
                              <Lock className="h-3 w-3 text-[#8B8275] shrink-0" />
                              <span className="truncate">{entry.slug}</span>
                            </span>
                          ) : (
                            <input
                              type="text"
                              value={entry.slug}
                              onChange={(e) =>
                                updateCartridge(originalIdx, {
                                  slug: e.target.value.trim().toLowerCase(),
                                })
                              }
                              aria-label={`Prompt slug for ${entry.label}`}
                              className="w-full rounded-xl border border-[#3D3830]/15 bg-[#FDFBF7] px-2.5 py-1.5 font-mono text-[11px] text-[#3D3830] focus:border-[#3D3830]/40 focus:outline-none"
                            />
                          )}
                        </div>
                      </div>
                    </div>

                    {/* Right: Status + Prompt Link + Switches + Remove */}
                    <div className="flex flex-wrap items-center gap-2 shrink-0">
                      <span
                        className={`inline-flex items-center rounded-md border px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide whitespace-nowrap ${badge.className}`}
                      >
                        {badge.label}
                      </span>

                      <span className="font-mono text-[10px] text-[#5C5449] tabular-nums whitespace-nowrap">
                        {prompt
                          ? `v${prompt.version} · ${prompt.char_count.toLocaleString()} chars`
                          : 'No DB row'}
                      </span>

                      {entry.slug && (
                        <button
                          type="button"
                          onClick={() => onOpenPromptLibrary(entry.slug)}
                          className="inline-flex items-center gap-1 rounded-lg border border-[#3D3830]/18 bg-[#FDFBF7] px-2.5 py-1 text-[10px] font-semibold text-[#3D3830] hover:bg-[#EAE3D7] cursor-pointer"
                        >
                          <BookOpen className="h-3 w-3 text-[#5C5449]" />
                          <span>Edit Prompt</span>
                        </button>
                      )}

                      {!entry.mandatory && (
                        <>
                          <button
                            type="button"
                            role="switch"
                            aria-checked={entry.enabled}
                            onClick={() =>
                              updateCartridge(originalIdx, { enabled: !entry.enabled })
                            }
                            className={`inline-flex items-center gap-1.5 rounded-lg border px-2 py-1 text-[10px] font-bold cursor-pointer transition-colors ${
                              entry.enabled
                                ? 'border-[#4A453D]/35 bg-[#4A453D] text-[#FAF7F2]'
                                : 'border-[#3D3830]/18 bg-[#FDFBF7] text-[#5C5449]'
                            }`}
                          >
                            <span>Enabled</span>
                          </button>
                          <button
                            type="button"
                            role="switch"
                            aria-checked={entry.published}
                            onClick={() =>
                              updateCartridge(originalIdx, { published: !entry.published })
                            }
                            className={`inline-flex items-center gap-1.5 rounded-lg border px-2 py-1 text-[10px] font-bold cursor-pointer transition-colors ${
                              entry.published
                                ? 'border-[#2D6A4F]/35 bg-[#2D6A4F] text-[#FAF7F2]'
                                : 'border-[#3D3830]/18 bg-[#FDFBF7] text-[#5C5449]'
                            }`}
                          >
                            <span>Published</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => removeCartridge(originalIdx)}
                            title="Removes from Jev routing only — never deletes the system_prompts DB row."
                            aria-label={`Remove ${entry.label} from routing catalogue`}
                            className="rounded-lg border border-[#7A3E36]/25 bg-[#FDFBF7] p-1.5 text-[#7A3E36] hover:bg-[#7A3E36]/10 cursor-pointer"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </>
                      )}
                    </div>
                  </div>

                  {/* Full-width Routing Description */}
                  <div className="space-y-1 pl-0 xl:pl-[62px]">
                    <div className="flex flex-wrap items-center justify-between gap-2 text-[10px]">
                      <span className="font-bold text-[#5C5449]">Routing Description</span>
                      <span className="italic text-[#8B8275]">Sent to Jev only — keep concise</span>
                    </div>
                    <input
                      type="text"
                      value={entry.routingDescription}
                      onChange={(e) =>
                        updateCartridge(originalIdx, { routingDescription: e.target.value })
                      }
                      placeholder="Short domain cues for Jev routing..."
                      className="w-full rounded-xl border border-[#3D3830]/14 bg-[#FDFBF7] px-3 py-1.5 text-xs text-[#3D3830] focus:border-[#3D3830]/35 focus:outline-none"
                    />
                  </div>
                </div>
              );
            })
          )}
        </div>
      </StudioSectionCard>
    </div>
  );
};

export default SpecialistCataloguePanel;
