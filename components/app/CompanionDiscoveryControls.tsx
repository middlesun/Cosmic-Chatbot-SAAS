import React, { useMemo } from 'react';
import { Search, X } from 'lucide-react';
import { FilterChip } from './ui/primitives';
import {
  DEFAULT_COMPANION_SPECIALIZATIONS,
  type CompanionSpecializationTag,
} from '../../lib/companionV2Schema';
import {
  COMPANION_CATEGORY_TABS,
  COMPANION_LABEL_PLURAL,
  COMPANION_LABEL_SINGULAR,
  COMPANION_SUBFILTER_HEADING_BY_GROUP,
  CONSULTANTS_ONLY_MODE,
  matchesCompanionDiscoveryFilter,
  resolveCompanionGroup,
  type CompanionDiscoveryFilterableCard,
  type CompanionDiscoveryTabId,
  type CompanionGroup,
} from './chatTypes';

interface CompanionDiscoveryControlsProps {
  cards: CompanionDiscoveryFilterableCard[];
  activeGroup: CompanionDiscoveryTabId;
  onChangeGroup: (group: CompanionDiscoveryTabId) => void;
  activeSituationChip?: string | null;
  onChangeSituationChip?: (chipId: string | null) => void;
  specializations?: CompanionSpecializationTag[];
  activeSpecialization?: string | null;
  onChangeSpecialization?: (slug: string | null) => void;
  searchQuery: string;
  onChangeSearchQuery: (query: string) => void;
  tabSurface?: 'cream' | 'white';
  showCounts?: boolean;
  singleRowFiltersOnMobile?: boolean;
  moodChips?: Array<{ id: string; label: string }>;
  activeMood?: string;
  onChangeMood?: (moodId: string) => void;
  /** Optional single unified, deduplicated tag bar integrated with search */
  unifiedTags?: Array<{ id: string; label: string; title?: string }>;
  activeUnifiedTag?: string;
  onChangeUnifiedTag?: (tagId: string) => void;
}

const CompanionDiscoveryControls: React.FC<CompanionDiscoveryControlsProps> = ({
  cards,
  activeGroup,
  onChangeGroup,
  onChangeSituationChip,
  specializations = DEFAULT_COMPANION_SPECIALIZATIONS,
  activeSpecialization = null,
  onChangeSpecialization,
  searchQuery,
  onChangeSearchQuery,
  tabSurface = 'cream',
  showCounts = false,
  singleRowFiltersOnMobile = false,
  moodChips,
  activeMood = 'all',
  onChangeMood,
  unifiedTags,
  activeUnifiedTag = 'all',
  onChangeUnifiedTag,
}) => {
  const resolvedGroup: CompanionGroup =
    activeGroup === 'all' ? 'spiritual_guides' : activeGroup;

  const groupCounts = useMemo(() => {
    const counts: Record<CompanionGroup, number> = {
      spiritual_guides: 0,
      everyday_companions: 0,
      life_companions: 0,
    };
    for (const c of cards) {
      counts[resolveCompanionGroup(c)] += 1;
    }
    return counts;
  }, [cards]);

  const activeCategorySubFilters = useMemo(() => {
    const source =
      Array.isArray(specializations) && specializations.length > 0
        ? specializations
        : DEFAULT_COMPANION_SPECIALIZATIONS;
    return source
      .filter((spec) => spec.is_active !== false && spec.group === resolvedGroup)
      .sort((a, b) => a.sort_order - b.sort_order || a.label.localeCompare(b.label));
  }, [specializations, resolvedGroup]);

  const subFilterHeading = COMPANION_SUBFILTER_HEADING_BY_GROUP[resolvedGroup];

  const activeCategoryMatchCount = useMemo(() => {
    if (!searchQuery.trim()) return cards.length;
    return cards.filter((card) =>
      matchesCompanionDiscoveryFilter(card, {
        groupTab: resolvedGroup,
        specializationSlug: activeSpecialization,
        searchQuery,
      })
    ).length;
  }, [cards, resolvedGroup, activeSpecialization, searchQuery]);

  const otherCategorySearchMatches = useMemo(() => {
    const q = searchQuery.trim();
    if (!q || activeCategoryMatchCount > 0) return [];
    return COMPANION_CATEGORY_TABS.filter((tab) => tab.id !== resolvedGroup)
      .map((tab) => ({
        ...tab,
        count: cards.filter((card) =>
          matchesCompanionDiscoveryFilter(card, {
            groupTab: tab.id,
            searchQuery: q,
          })
        ).length,
      }))
      .filter((tab) => tab.count > 0);
  }, [cards, resolvedGroup, searchQuery, activeCategoryMatchCount]);

  const hasSecondaryFilter = Boolean(activeSpecialization) || Boolean(searchQuery.trim());

  const handleSelectCategory = (group: CompanionGroup) => {
    onChangeGroup(group);
    onChangeSpecialization?.(null);
    onChangeSituationChip?.(null);
  };

  const resetSubFilters = () => {
    onChangeSpecialization?.(null);
    onChangeSituationChip?.(null);
    onChangeSearchQuery('');
  };

  if (unifiedTags && unifiedTags.length > 0 && onChangeUnifiedTag) {
    return (
      <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-2.5 lg:gap-3.5 min-w-0">
        {/* Search input sits cleanly on top on mobile, right-aligned on desktop */}
        <div className="relative w-full lg:w-64 xl:w-72 shrink-0 lg:order-2">
          <Search className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-[#8B8275]" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => onChangeSearchQuery(e.target.value)}
            placeholder="Search by name, topic, or style..."
            aria-label={`Search ${COMPANION_LABEL_PLURAL.toLowerCase()} by name, topic, or style`}
            className="w-full min-h-[38px] rounded-xl border border-[rgba(61,56,48,0.14)] bg-[#FFFFFF] shadow-[var(--cc-shadow-xs)] pl-9 pr-8 py-1.5 text-xs text-[#3D3830] placeholder:text-[#6E665B] focus:outline-none focus:border-[#8B7355] focus:shadow-[var(--cc-focus-ring)] transition-all"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => onChangeSearchQuery('')}
              aria-label={`Clear ${COMPANION_LABEL_SINGULAR.toLowerCase()} search`}
              className="absolute right-2 top-1/2 -translate-y-1/2 inline-flex h-6 w-6 items-center justify-center rounded-full text-[#8B8275] hover:text-[#3D3830] hover:bg-[#EAE3D7] cursor-pointer"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          )}
        </div>

        {/* Unified deduplicated tag group: single scrollable row on mobile, crisp wrap on desktop */}
        <div
          className="w-full min-w-0 flex flex-nowrap lg:flex-wrap items-center gap-1.5 sm:gap-2 overflow-x-auto lg:overflow-visible no-scrollbar touch-pan-x pb-0.5 lg:pb-0 lg:order-1"
          role="group"
          aria-label="Filter guides and astrologers"
        >
          {unifiedTags.map((tag) => {
            const selected = activeUnifiedTag === tag.id;
            return (
              <FilterChip
                key={tag.id}
                selected={selected}
                title={tag.title}
                onClick={() =>
                  onChangeUnifiedTag(selected && tag.id !== 'all' ? 'all' : tag.id)
                }
                className="min-h-[34px] shrink-0 whitespace-nowrap"
              >
                {tag.label}
              </FilterChip>
            );
          })}
          {(activeUnifiedTag !== 'all' || searchQuery.trim()) && (
            <button
              type="button"
              onClick={() => {
                onChangeUnifiedTag('all');
                onChangeSearchQuery('');
              }}
              className="min-h-[34px] shrink-0 inline-flex items-center px-2 text-[11px] font-medium text-[#7A3E36] hover:underline whitespace-nowrap cursor-pointer"
            >
              Reset
            </button>
          )}
        </div>
      </div>
    );
  }

  return (
    <div className={singleRowFiltersOnMobile ? 'space-y-2.5 sm:space-y-4 min-w-0' : 'space-y-4'}>
      {/* Row 1: Primary Category Tabs (hidden in Consultants-only mode) + Search */}
      <div
        className={`flex flex-col md:flex-row md:items-center ${
          singleRowFiltersOnMobile ? 'gap-2.5 sm:gap-3' : 'gap-3'
        } ${
          CONSULTANTS_ONLY_MODE ? 'justify-end' : 'justify-between'
        }`}
      >
        {!CONSULTANTS_ONLY_MODE && (
          <div
            className="flex items-center gap-2 overflow-x-auto pb-0.5 no-scrollbar sm:flex-wrap"
            role="tablist"
            aria-label={`Explore ${COMPANION_LABEL_PLURAL.toLowerCase()} by category`}
          >
            {COMPANION_CATEGORY_TABS.map((tab) => {
              const isActive = resolvedGroup === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  role="tab"
                  aria-selected={isActive}
                  onClick={() => handleSelectCategory(tab.id)}
                  className={`min-h-[40px] shrink-0 rounded-full px-4 py-2 text-xs sm:text-[13px] transition-all cursor-pointer whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#B8965A] ${
                    isActive
                      ? 'cc-obsidian-btn font-semibold'
                      : 'cc-utility-pill text-[#3D3830] font-semibold'
                  }`}
                >
                  <span>{tab.label}</span>
                  {showCounts && cards.length > 0 && (
                    <span
                      className={`ml-1.5 font-mono tabular-nums text-[10px] ${
                        isActive ? 'text-[#FAF7F2]/75' : 'text-[#8B8275]'
                      }`}
                    >
                      {groupCounts[tab.id]}
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        )}

        <div
          className={`relative w-full ${
            CONSULTANTS_ONLY_MODE ? 'md:w-80' : 'md:w-64 lg:w-72'
          } shrink-0`}
        >
          <Search className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-[#8B8275]" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => onChangeSearchQuery(e.target.value)}
            placeholder="Search by name, topic, or style..."
            aria-label={`Search ${COMPANION_LABEL_PLURAL.toLowerCase()} by name, topic, or style`}
            className="w-full min-h-[40px] rounded-xl border border-[rgba(61,56,48,0.14)] bg-[#FFFFFF] shadow-[var(--cc-shadow-xs)] pl-9 pr-8 py-2 text-xs text-[#3D3830] placeholder:text-[#6E665B] focus:outline-none focus:border-[#8B7355] focus:shadow-[var(--cc-focus-ring)] transition-all"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => onChangeSearchQuery('')}
              aria-label={`Clear ${COMPANION_LABEL_SINGULAR.toLowerCase()} search`}
              className="absolute right-2 top-1/2 -translate-y-1/2 inline-flex h-7 w-7 items-center justify-center rounded-full text-[#8B8275] hover:text-[#3D3830] hover:bg-[#EAE3D7] cursor-pointer"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          )}
        </div>
      </div>

      {/* Optional Mood / Situation Chips */}
      {moodChips && moodChips.length > 0 && onChangeMood && (
        <div
          className="flex items-center gap-2 overflow-x-auto no-scrollbar sm:flex-wrap pb-0.5"
          role="group"
          aria-label="Filter by topic or mood"
        >
          {moodChips.map((chip) => {
            const selected = activeMood === chip.id;
            return (
              <FilterChip
                key={chip.id}
                selected={selected}
                onClick={() => onChangeMood(chip.id)}
                className="min-h-[36px] shrink-0 whitespace-nowrap"
              >
                {chip.label}
              </FilterChip>
            );
          })}
        </div>
      )}

      {/* Hairline Divider + Row 2: Context-Specific Sub-Filter Taxonomy */}
      {activeCategorySubFilters.length > 0 && (
        <div
          className={
            singleRowFiltersOnMobile
              ? 'border-t border-[#3D3830]/10 pt-2.5 sm:pt-3.5 space-y-2 sm:space-y-2.5 min-w-0'
              : 'border-t border-[#3D3830]/10 pt-3.5 space-y-2.5'
          }
        >
          <div className="flex items-center justify-between gap-2 sm:gap-3">
            <p className="text-xs font-medium text-[#5C5449]">
              {subFilterHeading}
            </p>
            {hasSecondaryFilter && (
              <button
                type="button"
                onClick={resetSubFilters}
                className={
                  singleRowFiltersOnMobile
                    ? 'min-h-[32px] sm:min-h-0 inline-flex items-center text-[11px] font-medium text-[#7A3E36] hover:underline transition-colors cursor-pointer shrink-0'
                    : 'text-[11px] font-medium text-[#7A3E36] hover:underline transition-colors cursor-pointer shrink-0'
                }
              >
                Reset filters
              </button>
            )}
          </div>

          <div
            className={
              singleRowFiltersOnMobile
                ? 'w-full max-w-full min-w-0 flex flex-nowrap sm:flex-wrap items-center gap-1.5 sm:gap-2 overflow-x-auto sm:overflow-visible no-scrollbar touch-pan-x pb-0.5 sm:pb-0'
                : 'flex flex-wrap items-center gap-2'
            }
            role="group"
            aria-label={subFilterHeading}
          >
            <FilterChip
              selected={!activeSpecialization}
              onClick={() => onChangeSpecialization?.(null)}
              className={`min-h-[36px] whitespace-nowrap ${
                singleRowFiltersOnMobile ? 'shrink-0' : ''
              }`}
            >
              All
            </FilterChip>

            {activeCategorySubFilters.map((spec) => {
              const isSpecActive = activeSpecialization === spec.slug;
              return (
                <FilterChip
                  key={spec.slug}
                  selected={isSpecActive}
                  title={spec.description || undefined}
                  onClick={() =>
                    onChangeSpecialization?.(isSpecActive ? null : spec.slug)
                  }
                  className={`min-h-[36px] whitespace-nowrap ${
                    singleRowFiltersOnMobile ? 'shrink-0' : ''
                  }`}
                >
                  {spec.label}
                </FilterChip>
              );
            })}
          </div>
        </div>
      )}

      {/* Helpful Cross-Category Search Hint when Search matches another category */}
      {otherCategorySearchMatches.length > 0 && (
        <div className="flex flex-wrap items-center gap-2 rounded-2xl border border-[rgba(61,56,48,0.10)] bg-[rgba(241,236,227,0.65)] px-3.5 py-2.5 text-xs text-[#5C5449]">
          <span>Matches for &ldquo;{searchQuery.trim()}&rdquo; found in:</span>
          {otherCategorySearchMatches.map((other) => (
            <button
              key={other.id}
              type="button"
              onClick={() => {
                onChangeGroup(other.id);
                onChangeSpecialization?.(null);
                onChangeSituationChip?.(null);
              }}
              className="min-h-[32px] inline-flex items-center gap-1.5 rounded-full border border-[rgba(61,56,48,0.15)] bg-[#FDFBF7] px-3 py-1 text-[11px] font-medium text-[#3D3830] hover:bg-[#EAE3D7] transition-colors cursor-pointer"
            >
              <span>{other.label}</span>
              <span className="font-mono tabular-nums text-[10px] text-[#8B8275]">
                {other.count}
              </span>
            </button>
          ))}
        </div>
      )}
    </div>
  );
};

export default CompanionDiscoveryControls;
