import React, { useMemo, useState } from 'react';
import {
  BookOpenCheck,
  ChevronDown,
  ChevronRight,
  Download,
  RotateCcw,
  Save,
  Search,
  Upload,
} from 'lucide-react';
import CustomSelect from '../../app/CustomSelect';
import type {
  PlaybookCatalogItem,
  PlaybookOverrideItem,
} from './chatbotControlTypes';
import {
  ScopeBadge,
  StudioSectionCard,
  TactileSwitchCard,
} from './ChatbotUiPrimitives';

export interface CanonicalPlaybooksPanelProps {
  canonicalPlaybooks: PlaybookCatalogItem[];
  playbookOverrides: Record<string, PlaybookOverrideItem>;
  savingPlaybookId: string | null;
  onChangePlaybookOverride: (
    pbId: string,
    updater: (prev: PlaybookOverrideItem | undefined) => PlaybookOverrideItem
  ) => void;
  onSavePlaybookOverride: (pbId: string) => void;
  onResetPlaybookOverride: (pbId: string) => void;
  onOpenIoModal: (focus: 'export' | 'import') => void;
}

const DEFAULT_PAGE_SIZE = 25;

export const CanonicalPlaybooksPanel: React.FC<CanonicalPlaybooksPanelProps> = ({
  canonicalPlaybooks,
  playbookOverrides,
  savingPlaybookId,
  onChangePlaybookOverride,
  onSavePlaybookOverride,
  onResetPlaybookOverride,
  onOpenIoModal,
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [domainFilter, setDomainFilter] = useState('all');
  const [customizedOnly, setCustomizedOnly] = useState(false);
  const [expandedPlaybookId, setExpandedPlaybookId] = useState<string | null>(null);
  const [visibleLimit, setVisibleLimit] = useState(DEFAULT_PAGE_SIZE);

  const customizedCount = useMemo(
    () => Object.keys(playbookOverrides).length,
    [playbookOverrides]
  );

  const domainOptions = useMemo(() => {
    const domains = new Set<string>(canonicalPlaybooks.map((p) => p.domain));
    return [
      { value: 'all', label: `All Domains (${canonicalPlaybooks.length})` },
      ...Array.from(domains)
        .sort()
        .map((d) => {
          const count = canonicalPlaybooks.filter((p) => p.domain === d).length;
          return {
            value: d,
            label: `${d.charAt(0).toUpperCase() + d.slice(1)} (${count})`,
          };
        }),
    ];
  }, [canonicalPlaybooks]);

  const filteredPlaybooks = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return canonicalPlaybooks.filter((pb) => {
      if (domainFilter !== 'all' && pb.domain !== domainFilter) return false;
      if (customizedOnly && !playbookOverrides[pb.id]) return false;
      if (!q) return true;
      return (
        pb.id.toLowerCase().includes(q) ||
        pb.title.toLowerCase().includes(q) ||
        pb.shortLabel.toLowerCase().includes(q) ||
        pb.formulaSlugs.some((f) => f.toLowerCase().includes(q))
      );
    });
  }, [canonicalPlaybooks, searchQuery, domainFilter, customizedOnly, playbookOverrides]);

  const visiblePlaybooks = filteredPlaybooks.slice(0, visibleLimit);
  const remainingCount = Math.max(0, filteredPlaybooks.length - visiblePlaybooks.length);

  return (
    <div className="space-y-4">
      <StudioSectionCard
        title={`Canonical Playbooks (${canonicalPlaybooks.length})`}
        description="Vedic O01–O12 routing playbooks with bound formula cartridges, required Vargas, and timing stack overrides. Adaptive CI bypasses canonical playbooks in favor of Jev specialist routing."
        icon={BookOpenCheck}
        badge={<ScopeBadge kind="legacy" label="Legacy / O01–O12" />}
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <span className="font-mono text-[11px] font-bold tabular-nums text-[#3D3830] rounded-lg border border-[#3D3830]/14 bg-[#FDFBF7] px-2.5 py-1">
              {customizedCount} customized
            </span>
            <button
              type="button"
              onClick={() => onOpenIoModal('export')}
              className="inline-flex items-center gap-1.5 rounded-full border border-[#3D3830]/18 bg-[#FDFBF7] px-3 py-1.5 text-xs font-semibold text-[#5C5449] hover:text-[#3D3830] hover:bg-[#F1ECE3] transition-colors cursor-pointer"
            >
              <Download className="h-3.5 w-3.5" />
              <span>Export Playbooks</span>
            </button>
            <button
              type="button"
              onClick={() => onOpenIoModal('import')}
              className="inline-flex items-center gap-1.5 rounded-full border border-[#3D3830]/18 bg-[#FDFBF7] px-3 py-1.5 text-xs font-semibold text-[#5C5449] hover:text-[#3D3830] hover:bg-[#F1ECE3] transition-colors cursor-pointer"
            >
              <Upload className="h-3.5 w-3.5" />
              <span>Import Playbooks</span>
            </button>
          </div>
        }
      >
        <div className="flex flex-col lg:flex-row gap-3 lg:items-center">
          <div className="relative flex-1 min-w-0">
            <Search className="h-3.5 w-3.5 text-[#8B8275] absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => {
                setSearchQuery(e.target.value);
                setVisibleLimit(DEFAULT_PAGE_SIZE);
              }}
              placeholder="Search by ID (MAR_01, CAR_02), title, or formula slug..."
              className="w-full rounded-xl border border-[#3D3830]/15 bg-[#FAF7F2] pl-9 pr-3.5 py-2 text-xs text-[#3D3830] focus:border-[#3D3830]/40 focus:outline-none"
            />
          </div>

          <div className="w-full sm:w-60 shrink-0">
            <CustomSelect
              value={domainFilter}
              onChange={(val) => {
                setDomainFilter(val);
                setVisibleLimit(DEFAULT_PAGE_SIZE);
              }}
              ariaLabel="Filter playbooks by domain"
              surface="canvas"
              size="sm"
              className="w-full"
              options={domainOptions}
            />
          </div>

          <button
            type="button"
            onClick={() => {
              setCustomizedOnly((prev) => !prev);
              setVisibleLimit(DEFAULT_PAGE_SIZE);
            }}
            className={`inline-flex items-center justify-center gap-1.5 rounded-xl border px-3.5 py-2 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              customizedOnly
                ? 'border-[#B8965A]/60 bg-[#B8965A]/20 text-[#3D3830]'
                : 'border-[#3D3830]/15 bg-[#FAF7F2] text-[#5C5449] hover:text-[#3D3830] hover:bg-[#F1ECE3]'
            }`}
          >
            <span>Customized Only ({customizedCount})</span>
          </button>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-[#8B8275] border-b border-[#3D3830]/10 pb-2">
          <span>
            Showing <strong className="font-mono text-[#3D3830]">{visiblePlaybooks.length}</strong>{' '}
            of <strong className="font-mono text-[#3D3830]">{filteredPlaybooks.length}</strong>{' '}
            matching playbooks
          </span>
          {(searchQuery || domainFilter !== 'all' || customizedOnly) && (
            <button
              type="button"
              onClick={() => {
                setSearchQuery('');
                setDomainFilter('all');
                setCustomizedOnly(false);
                setVisibleLimit(DEFAULT_PAGE_SIZE);
              }}
              className="text-[#3D3830] font-semibold hover:underline cursor-pointer"
            >
              Clear filters
            </button>
          )}
        </div>

        {visiblePlaybooks.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-[#3D3830]/18 bg-[#FAF7F2] p-8 text-center text-xs text-[#8B8275]">
            No playbooks match the current search or filter.
          </div>
        ) : (
          <div className="space-y-2">
            {visiblePlaybooks.map((pb) => {
              const ov = playbookOverrides[pb.id];
              const isExpanded = expandedPlaybookId === pb.id;
              const effectiveTiming =
                ov?.requiresTimingStack !== undefined
                  ? ov.requiresTimingStack
                  : pb.requiresTimingStack;
              const effectiveFormulas =
                ov?.formulaSlugs && ov.formulaSlugs.length > 0
                  ? ov.formulaSlugs
                  : pb.formulaSlugs;

              return (
                <div
                  key={pb.id}
                  className="rounded-2xl border border-[#3D3830]/12 bg-[#FAF7F2] overflow-hidden"
                >
                  <button
                    type="button"
                    onClick={() =>
                      setExpandedPlaybookId((prev) => (prev === pb.id ? null : pb.id))
                    }
                    className="w-full flex flex-wrap items-center justify-between gap-2 px-4 py-2.5 text-left hover:bg-[#F1ECE3]/60 transition-colors cursor-pointer"
                  >
                    <div className="flex items-center gap-2 min-w-0 flex-1">
                      {isExpanded ? (
                        <ChevronDown className="h-3.5 w-3.5 text-[#5C5449] shrink-0" />
                      ) : (
                        <ChevronRight className="h-3.5 w-3.5 text-[#5C5449] shrink-0" />
                      )}
                      <span className="font-mono text-xs font-bold text-[#3D3830] shrink-0">
                        {pb.id}
                      </span>
                      <span className="rounded bg-[#EAE3D7] px-1.5 py-0.5 text-[10px] font-bold text-[#5C5449] uppercase shrink-0">
                        {pb.domain}
                      </span>
                      {ov && (
                        <ScopeBadge kind="vedic_mode" label="Customized" />
                      )}
                      <span className="text-xs font-medium text-[#3D3830] truncate">
                        {pb.title}
                      </span>
                    </div>
                    <span className="font-mono text-[11px] text-[#8B8275] shrink-0">
                      {pb.defaultIntent} · {pb.requiredVargas.join('/')}
                    </span>
                  </button>

                  {isExpanded && (
                    <div className="px-4 pb-4 pt-3 border-t border-[#3D3830]/10 space-y-3.5 bg-[#FDFBF7]">
                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 text-[11px]">
                        <div className="rounded-xl border border-[#3D3830]/10 bg-[#FAF7F2] px-3 py-2">
                          <span className="text-[#8B8275] block">Required Houses</span>
                          <span className="font-mono font-bold text-[#3D3830]">
                            {pb.requiredHouses.join(', ') || '—'}
                          </span>
                        </div>
                        <div className="rounded-xl border border-[#3D3830]/10 bg-[#FAF7F2] px-3 py-2">
                          <span className="text-[#8B8275] block">Required Vargas</span>
                          <span className="font-mono font-bold text-[#3D3830]">
                            {pb.requiredVargas.join(', ') || '—'}
                          </span>
                        </div>
                        <div className="rounded-xl border border-[#3D3830]/10 bg-[#FAF7F2] px-3 py-2">
                          <span className="text-[#8B8275] block">Default Intent</span>
                          <span className="font-mono font-bold text-[#3D3830]">
                            {pb.defaultIntent}
                          </span>
                        </div>
                      </div>

                      <TactileSwitchCard
                        checked={effectiveTiming}
                        onChange={(next) =>
                          onChangePlaybookOverride(pb.id, (prev) => ({
                            ...(prev || {}),
                            requiresTimingStack: next,
                          }))
                        }
                        label="Requires Multi-Clock Timing Stack (Dasha + Gochar)"
                        description="Forces temporal stack loading when a Legacy O01–O12 consultation routes to this playbook."
                      />

                      <label className="block space-y-1">
                        <span className="text-xs font-bold text-[#3D3830]">
                          Formula Cartridge Slugs (comma-separated)
                        </span>
                        <input
                          type="text"
                          value={effectiveFormulas.join(', ')}
                          onChange={(e) =>
                            onChangePlaybookOverride(pb.id, (prev) => ({
                              ...(prev || {}),
                              formulaSlugs: e.target.value
                                .split(',')
                                .map((s) => s.trim())
                                .filter(Boolean),
                            }))
                          }
                          className="w-full rounded-xl border border-[#3D3830]/15 bg-[#FAF7F2] px-3 py-2 font-mono text-xs text-[#3D3830] focus:border-[#3D3830]/40 focus:outline-none"
                        />
                      </label>

                      <label className="block space-y-1">
                        <span className="text-xs font-bold text-[#3D3830]">
                          Playbook-Specific Override Guidance (injected when routed to {pb.id})
                        </span>
                        <textarea
                          rows={3}
                          value={ov?.customInstructions || ''}
                          onChange={(e) =>
                            onChangePlaybookOverride(pb.id, (prev) => ({
                              ...(prev || {}),
                              customInstructions: e.target.value,
                            }))
                          }
                          placeholder="Optional domain nuances or constraints specific to this question playbook..."
                          className="w-full rounded-xl border border-[#3D3830]/15 bg-[#FAF7F2] p-3 font-mono text-xs text-[#3D3830] focus:border-[#3D3830]/40 focus:outline-none resize-y"
                        />
                      </label>

                      <div className="flex flex-wrap items-center justify-end gap-2 pt-1">
                        {ov && (
                          <button
                            type="button"
                            disabled={savingPlaybookId === pb.id}
                            onClick={() => onResetPlaybookOverride(pb.id)}
                            className="inline-flex items-center gap-1.5 rounded-full border border-[#3D3830]/15 bg-[#FAF7F2] px-3.5 py-1.5 text-xs font-semibold text-[#7A3E36] hover:bg-[#7A3E36]/8 cursor-pointer disabled:opacity-40"
                          >
                            <RotateCcw className="h-3.5 w-3.5" />
                            <span>Reset to Default</span>
                          </button>
                        )}
                        <button
                          type="button"
                          disabled={savingPlaybookId === pb.id || !ov}
                          onClick={() => onSavePlaybookOverride(pb.id)}
                          className="inline-flex items-center gap-1.5 rounded-full bg-[#4A453D] px-4 py-1.5 text-xs font-semibold text-[#FAF7F2] hover:bg-[#38342E] disabled:opacity-40 cursor-pointer"
                        >
                          <Save className="h-3.5 w-3.5" />
                          <span>
                            {savingPlaybookId === pb.id ? 'Saving...' : 'Save Playbook Override'}
                          </span>
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}

        {remainingCount > 0 && (
          <div className="flex flex-wrap items-center justify-center gap-2 pt-2">
            <button
              type="button"
              onClick={() => setVisibleLimit((prev) => prev + DEFAULT_PAGE_SIZE)}
              className="rounded-full border border-[#3D3830]/18 bg-[#FDFBF7] px-4 py-1.5 text-xs font-semibold text-[#3D3830] hover:bg-[#F1ECE3] cursor-pointer"
            >
              Show next {Math.min(DEFAULT_PAGE_SIZE, remainingCount)}
            </button>
            <button
              type="button"
              onClick={() => setVisibleLimit(filteredPlaybooks.length)}
              className="rounded-full border border-[#3D3830]/12 bg-[#FAF7F2] px-4 py-1.5 text-xs font-semibold text-[#5C5449] hover:text-[#3D3830] cursor-pointer"
            >
              Show all {filteredPlaybooks.length}
            </button>
          </div>
        )}
      </StudioSectionCard>
    </div>
  );
};

export default CanonicalPlaybooksPanel;
