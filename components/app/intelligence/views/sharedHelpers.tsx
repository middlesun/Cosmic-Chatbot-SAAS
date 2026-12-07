import React from 'react';
import { Calendar, Lock, RotateCcw, SlidersHorizontal, Unlock, X } from 'lucide-react';
import CustomDatePicker from '../../CustomDatePicker';
import Tooltip from '../../Tooltip';
import { useIntelligence } from '../IntelligenceContext';
import { ModuleTabBar } from '../ui/ModuleTabBar';
import {
  JYOTISH_TERM_GLOSSARY,
  type ChartIntelligenceHouseFrame,
  type ChartIntelligencePillarId,
  type ChartIntelligenceViewId,
  type PanelRenderContext,
} from '../intelligenceTypes';

export type AnyRec = Record<string, unknown>;

export function asRec(val: unknown): AnyRec {
  return val && typeof val === 'object' && !Array.isArray(val) ? (val as AnyRec) : {};
}

export function asArr<T = AnyRec>(val: unknown): T[] {
  return Array.isArray(val) ? (val as T[]) : [];
}

export function asNum(val: unknown): number | null {
  if (typeof val === 'number' && Number.isFinite(val)) return val;
  if (typeof val === 'string' && val.trim() !== '') {
    const n = Number(val);
    return Number.isFinite(n) ? n : null;
  }
  return null;
}

export function humanize(raw: unknown): string {
  return String(raw || 'indeterminate').replace(/_/g, ' ');
}

export function cleanRef(raw: unknown): string {
  return String(raw || '').replace(
    /^(planet|house|domain|config|ascendant|period|transit|phase|window|yoga|dosha|pathway|conflict|integrity):/i,
    ''
  );
}

export function normalizeEntityRef(raw: unknown): string {
  const s = String(raw || '').trim();
  if (!s) return 'ascendant:Ascendant';
  if (
    /^(planet|house|domain|config|ascendant|period|transit|phase|window|yoga|dosha|pathway|conflict|integrity):/i.test(
      s
    )
  ) {
    return s;
  }
  if (/^H?\d{1,2}$/i.test(s)) return `house:${s.replace(/^H/i, '')}`;
  if (s.toLowerCase().includes('ascendant') || s.toLowerCase() === 'lagna') {
    return 'ascendant:Ascendant';
  }
  return `planet:${s}`;
}

export const JyotishTerm: React.FC<{ term: string; children?: React.ReactNode }> = ({
  term,
  children,
}) => {
  const def = JYOTISH_TERM_GLOSSARY[term];
  if (!def) return <>{children || term}</>;
  return (
    <Tooltip content={`${term}: ${def}`} placement="top">
      <span className="border-b border-dotted border-[#A68B5E]/60 cursor-help">
        {children || term}
      </span>
    </Tooltip>
  );
};

export interface SignMetaInfo {
  index: number;
  name: string;
  short: string;
  lord: string;
  element: 'Fire' | 'Earth' | 'Air' | 'Water';
  modality: 'Movable' | 'Fixed' | 'Dual';
}

export const ZODIAC_SIGNS: readonly SignMetaInfo[] = [
  { index: 0, name: 'Aries', short: 'Ari', lord: 'Mars', element: 'Fire', modality: 'Movable' },
  { index: 1, name: 'Taurus', short: 'Tau', lord: 'Venus', element: 'Earth', modality: 'Fixed' },
  { index: 2, name: 'Gemini', short: 'Gem', lord: 'Mercury', element: 'Air', modality: 'Dual' },
  { index: 3, name: 'Cancer', short: 'Can', lord: 'Moon', element: 'Water', modality: 'Movable' },
  { index: 4, name: 'Leo', short: 'Leo', lord: 'Sun', element: 'Fire', modality: 'Fixed' },
  { index: 5, name: 'Virgo', short: 'Vir', lord: 'Mercury', element: 'Earth', modality: 'Dual' },
  { index: 6, name: 'Libra', short: 'Lib', lord: 'Venus', element: 'Air', modality: 'Movable' },
  { index: 7, name: 'Scorpio', short: 'Sco', lord: 'Mars', element: 'Water', modality: 'Fixed' },
  { index: 8, name: 'Sagittarius', short: 'Sag', lord: 'Jupiter', element: 'Fire', modality: 'Dual' },
  { index: 9, name: 'Capricorn', short: 'Cap', lord: 'Saturn', element: 'Earth', modality: 'Movable' },
  { index: 10, name: 'Aquarius', short: 'Aqu', lord: 'Saturn', element: 'Air', modality: 'Fixed' },
  { index: 11, name: 'Pisces', short: 'Pis', lord: 'Jupiter', element: 'Water', modality: 'Dual' },
];

export function getSignMeta(signRaw: unknown): SignMetaInfo | null {
  const s = String(signRaw || '').trim().toLowerCase();
  if (!s) return null;
  return (
    ZODIAC_SIGNS.find(
      (z) => z.name.toLowerCase() === s || z.short.toLowerCase() === s
    ) || null
  );
}

export const GRAHA_SYMBOLS: Readonly<Record<string, string>> = {
  Sun: '☉',
  Moon: '☽',
  Mars: '♂',
  Mercury: '☿',
  Jupiter: '♃',
  Venus: '♀',
  Saturn: '♄',
  Rahu: '☊',
  Ketu: '☋',
  Ascendant: 'Asc',
};

export interface VargaCatalogEntry {
  code: string;
  name: string;
  domain: string;
  coreTier: boolean;
}

export const SHODASHVARGA_CATALOG: readonly VargaCatalogEntry[] = [
  { code: 'D1', name: 'Rashi', domain: 'Natal Foundation & Physical Expression', coreTier: true },
  { code: 'D2', name: 'Hora', domain: 'Wealth & Resource Channels', coreTier: true },
  { code: 'D3', name: 'Drekkana', domain: 'Courage, Siblings & Initiative', coreTier: true },
  { code: 'D4', name: 'Chaturthamsa', domain: 'Home, Fixed Assets & Property', coreTier: true },
  { code: 'D7', name: 'Saptamsa', domain: 'Creative Lineage & Children', coreTier: true },
  { code: 'D9', name: 'Navamsa', domain: 'Inner Resilience, Dharma & Partnership', coreTier: true },
  { code: 'D10', name: 'Dasamsa', domain: 'Vocation, Authority & Public Action', coreTier: true },
  { code: 'D12', name: 'Dwadasamsa', domain: 'Ancestral Lineage & Parents', coreTier: false },
  { code: 'D16', name: 'Shodasamsa', domain: 'Vehicles, Comforts & Happiness', coreTier: false },
  { code: 'D20', name: 'Vimsamsa', domain: 'Contemplative & Spiritual Practice', coreTier: false },
  { code: 'D24', name: 'Chaturvimsamsa', domain: 'Higher Learning & Scholarship', coreTier: false },
  { code: 'D27', name: 'Nakshatramsa', domain: 'Constitutional Vitality & Stamina', coreTier: false },
  { code: 'D30', name: 'Trimsamsa', domain: 'Friction, Vulnerability & Watchpoints', coreTier: false },
  { code: 'D40', name: 'Khavedamsa', domain: 'Maternal / Subtle Auspiciousness', coreTier: false },
  { code: 'D45', name: 'Akshavedamsa', domain: 'Paternal / Character Integrity', coreTier: false },
  { code: 'D60', name: 'Shashtiamsa', domain: 'Micro-Harmonic Karmic Granularity', coreTier: false },
];

export interface ModuleQuickTabItem {
  pillar: ChartIntelligencePillarId;
  view: ChartIntelligenceViewId;
  label: string;
}

export function getFoundationsTabs(isLabMode?: boolean): ModuleQuickTabItem[] {
  return [
    { pillar: 'foundations', view: 'ascendant-profile', label: 'Ascendant & Lagnesh' },
    {
      pillar: 'foundations',
      view: 'ascendant-health',
      label: isLabMode ? 'Ascendant Health (8D AHI)' : 'Ascendant Health',
    },
    { pillar: 'foundations', view: 'kendra-trikona-architecture', label: 'Kendra & Trikona' },
    { pillar: 'foundations', view: 'sign-occupancy-governance', label: 'Signs & Elements' },
    { pillar: 'foundations', view: 'nakshatra-distribution', label: 'Nakshatras & Degrees' },
  ];
}

export const CategoryQuickTabs: React.FC<{
  items: ModuleQuickTabItem[];
  activeViewId: string;
  onNavigateView: (pillar: ChartIntelligencePillarId, view: ChartIntelligenceViewId) => void;
  size?: 'sm' | 'md';
  variant?: 'oat-bar' | 'card-pill' | 'dark-obsidian';
  ariaLabel?: string;
}> = ({
  items,
  activeViewId,
  onNavigateView,
  size = 'md',
  variant = 'oat-bar',
  ariaLabel = 'Analytical section tabs',
}) => {
  const segmentItems = items.map((item) => ({
    id: item.view,
    label: item.label,
  }));

  return (
    <ModuleTabBar
      items={segmentItems}
      activeId={activeViewId}
      onChange={(id) => {
        const found = items.find((i) => i.view === id);
        if (found) {
          onNavigateView(found.pillar, found.view);
        }
      }}
      size={size}
      variant={variant}
      shape="pill"
      ariaLabel={ariaLabel}
      className="max-w-full"
    />
  );
};

export function boundPlanetFromRef(ref: string | null | undefined): string | null {
  if (!ref || !ref.toLowerCase().startsWith('planet:')) return null;
  const name = ref.slice(7).trim();
  return name || null;
}

export function boundHouseFromRef(ref: string | null | undefined): number | null {
  if (!ref || !ref.toLowerCase().startsWith('house:')) return null;
  const num = Number(ref.slice(6).trim());
  return Number.isInteger(num) && num >= 1 && num <= 12 ? num : null;
}

export interface PanelContextBarProps {
  panelContext?: PanelRenderContext;
  currentEntityRef?: string | null;
  currentEntityLabel?: string | null;
  isExploredAway?: boolean;
  onResetToBound?: () => void;
  filterDescription?: string | null;
  filterSummary?: string | null;
  filterCleared?: boolean;
  onToggleClearFilter?: () => void;
  onShowAll?: () => void;
  onReapplyFilter?: () => void;
}

export const PanelContextBar: React.FC<PanelContextBarProps> = ({
  panelContext,
  currentEntityRef,
  currentEntityLabel,
  isExploredAway: isExploredAwayProp,
  onResetToBound,
  filterDescription,
  filterSummary,
  filterCleared = false,
  onToggleClearFilter,
  onShowAll,
  onReapplyFilter,
}) => {
  if (!panelContext) return null;

  const effectiveFilterText = filterDescription ?? filterSummary ?? null;
  const hasBoundEntity = Boolean(panelContext.boundEntityRef);
  const hasFilter = Boolean(effectiveFilterText);

  if (!hasBoundEntity && !hasFilter) return null;

  const boundRef = panelContext.boundEntityRef;
  const boundLabel =
    panelContext.boundEntityLabel || (boundRef ? cleanRef(boundRef) : '');
  const isExploredAway =
    typeof isExploredAwayProp === 'boolean'
      ? isExploredAwayProp
      : Boolean(
          boundRef &&
            currentEntityRef &&
            boundRef.toLowerCase() !== currentEntityRef.toLowerCase()
        );
  const handleToggleFilter =
    onToggleClearFilter ||
    (filterCleared ? onReapplyFilter : onShowAll);

  return (
    <div
      data-testid={`panel-context-bar-${panelContext.panelId}`}
      className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-[#DED6C8] bg-[#FAF7F2] px-3.5 py-2 text-[11.5px]"
    >
      <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5 min-w-0">
        {hasBoundEntity && (
          <div className="flex flex-wrap items-center gap-1.5 min-w-0">
            {panelContext.isEntityPinned ? (
              <span className="inline-flex items-center gap-1 font-bold text-[#3D3830]">
                <Lock className="h-3 w-3 text-[#B8965A] shrink-0" />
                <span>Locked to {boundLabel}</span>
              </span>
            ) : isExploredAway ? (
              <>
                <span className="text-[#5C5449]">
                  Bound:{' '}
                  <strong className="text-[#3D3830]">{boundLabel}</strong> ·
                  Exploring{' '}
                  <strong className="text-[#8B6D34]">
                    {currentEntityLabel || cleanRef(currentEntityRef)}
                  </strong>
                </span>
                {onResetToBound && (
                  <button
                    type="button"
                    onClick={onResetToBound}
                    className="inline-flex items-center gap-1 rounded-lg border border-[#B8965A]/50 bg-[#FDFBF7] px-2 py-0.5 text-[11px] font-bold text-[#3D3830] hover:border-[#B8965A] hover:bg-[#F1ECE3] transition-colors cursor-pointer"
                  >
                    <RotateCcw className="h-2.5 w-2.5 text-[#8B6D34]" />
                    <span>Reset to {boundLabel}</span>
                  </button>
                )}
              </>
            ) : (
              <span className="text-[#5C5449]">
                Panel Focus:{' '}
                <strong className="text-[#3D3830]">{boundLabel}</strong>
                {panelContext.boundEntityDetail && (
                  <span className="text-[#8B8275]">
                    {' '}
                    ({panelContext.boundEntityDetail})
                  </span>
                )}
              </span>
            )}
          </div>
        )}

        {hasFilter && (
          <div className="flex flex-wrap items-center gap-1.5">
            {hasBoundEntity && (
              <span className="text-[#DED6C8]" aria-hidden="true">
                |
              </span>
            )}
            <span className="inline-flex items-center gap-1 text-[#5C5449]">
              <SlidersHorizontal className="h-3 w-3 text-[#B8965A] shrink-0" />
              {filterCleared ? (
                <span className="text-[#8B8275]">
                  Filter paused ({effectiveFilterText})
                </span>
              ) : (
                <span>
                  Filtered:{' '}
                  <strong className="text-[#3D3830]">
                    {effectiveFilterText}
                  </strong>
                </span>
              )}
            </span>
            {handleToggleFilter && (
              <button
                type="button"
                onClick={handleToggleFilter}
                className="rounded-lg border border-[#DED6C8] bg-[#FDFBF7] px-2 py-0.5 text-[11px] font-bold text-[#3D3830] hover:border-[#B8965A] hover:bg-[#F1ECE3] transition-colors cursor-pointer"
              >
                {filterCleared ? 'Re-apply Filter' : 'Show All'}
              </button>
            )}
          </div>
        )}
      </div>

      {hasBoundEntity && panelContext.onTogglePinEntity && (
        <button
          type="button"
          onClick={panelContext.onTogglePinEntity}
          aria-pressed={panelContext.isEntityPinned}
          className={`inline-flex items-center gap-1 rounded-lg border px-2 py-0.5 text-[10.5px] font-bold transition-colors cursor-pointer shrink-0 ${
            panelContext.isEntityPinned
              ? 'border-[#25221E] bg-[#25221E] text-[#F4EFE6]'
              : 'border-[#DED6C8] bg-[#FDFBF7] text-[#5C5449] hover:border-[#B8965A] hover:text-[#3D3830]'
          }`}
        >
          {panelContext.isEntityPinned ? (
            <>
              <Unlock className="h-2.5 w-2.5 text-[#B8965A]" />
              <span>Pinned · Unlock</span>
            </>
          ) : (
            <>
              <Lock className="h-2.5 w-2.5" />
              <span>Lock Focus</span>
            </>
          )}
        </button>
      )}
    </div>
  );
};

export const INLINE_HOUSE_FRAME_OPTIONS: ReadonlyArray<{
  id: ChartIntelligenceHouseFrame;
  label: string;
  shortLabel: string;
}> = [
  { id: 'whole_sign', label: 'Whole-Sign (Rashi)', shortLabel: 'Whole-Sign' },
  { id: 'sripati', label: 'Sripati Bhava', shortLabel: 'Sripati' },
  { id: 'placidus', label: 'KP Placidus', shortLabel: 'KP Placidus' },
];

export interface InlineHouseFrameControlProps {
  panelContext?: PanelRenderContext;
  rightSlot?: React.ReactNode;
  compact?: boolean;
  className?: string;
}

export const InlineHouseFrameControl: React.FC<InlineHouseFrameControlProps> = ({
  panelContext,
  rightSlot,
  compact = false,
  className = '',
}) => {
  const { houseFrame: globalHouseFrame, setHouseFrame } = useIntelligence();
  const isPanel = Boolean(panelContext?.onUpdatePanelHouseFrame);
  const activeFrame = panelContext?.effectiveHouseFrame ?? globalHouseFrame;
  const hasPanelOverride = Boolean(isPanel && panelContext?.houseFrameOverride);

  const handleFrameChange = (nextId: string) => {
    const nextFrame = nextId as ChartIntelligenceHouseFrame;
    if (isPanel && panelContext?.onUpdatePanelHouseFrame) {
      panelContext.onUpdatePanelHouseFrame(
        nextFrame === globalHouseFrame ? undefined : nextFrame
      );
    } else {
      setHouseFrame(nextFrame);
    }
  };

  return (
    <div
      className={`rounded-2xl border border-[#DED6C8] bg-[#FDFBF7] px-3.5 py-2 flex flex-wrap items-center justify-between gap-2.5 text-xs ${className}`.trim()}
    >
      <div className="flex flex-wrap items-center gap-2 min-w-0 flex-1">
        <span className="ci-num text-[10.5px] uppercase tracking-wider text-[#716B60] font-semibold shrink-0">
          House Frame
        </span>
        <div className="min-w-0 max-w-full">
          <ModuleTabBar
            size="sm"
            variant="oat-bar"
            shape="pill"
            ariaLabel="House calculation frame"
            activeId={activeFrame}
            onChange={handleFrameChange}
            items={INLINE_HOUSE_FRAME_OPTIONS.map((opt) => ({
              id: opt.id,
              label: compact ? opt.shortLabel : opt.label,
            }))}
          />
        </div>
        {hasPanelOverride && panelContext?.onUpdatePanelHouseFrame && (
          <button
            type="button"
            onClick={() => panelContext.onUpdatePanelHouseFrame?.(undefined)}
            title="Reset panel house frame to workspace default"
            className="inline-flex min-h-[26px] items-center gap-1 rounded-full border border-[#B8965A]/45 bg-[#F1ECE3] px-2 py-0.5 text-[10.5px] font-bold text-[#6E5629] hover:border-[#B8965A] cursor-pointer shrink-0"
          >
            <span>Panel override</span>
            <X className="h-2.5 w-2.5" />
          </button>
        )}
      </div>

      {rightSlot && (
        <div className="flex flex-wrap items-center gap-2.5 text-[11px] text-[#716B60] shrink-0">
          {rightSlot}
        </div>
      )}
    </div>
  );
};

export interface InlineReferenceDateControlProps {
  panelContext?: PanelRenderContext;
  variant?: 'toolbar' | 'obsidian-compact';
  label?: string;
  rightSlot?: React.ReactNode;
  className?: string;
}

export const InlineReferenceDateControl: React.FC<InlineReferenceDateControlProps> = ({
  panelContext,
  variant = 'toolbar',
  label = 'Reference Date',
  rightSlot,
  className = '',
}) => {
  const { targetDate: globalTargetDate, setTargetDate } = useIntelligence();
  const isPanel = Boolean(panelContext?.onUpdatePanelTargetDate);
  const activeDate = panelContext?.effectiveTargetDate ?? globalTargetDate;
  const hasPanelOverride = Boolean(isPanel && panelContext?.targetDateOverride);
  const maxYear = new Date().getFullYear() + 30;

  const handleDateChange = (nextIso: string) => {
    if (!nextIso) return;
    if (isPanel && panelContext?.onUpdatePanelTargetDate) {
      panelContext.onUpdatePanelTargetDate(
        nextIso === globalTargetDate ? undefined : nextIso
      );
    } else {
      setTargetDate(nextIso);
    }
  };

  if (variant === 'obsidian-compact') {
    return (
      <div className={`inline-flex items-center gap-1 min-w-0 ${className}`.trim()}>
        <div className="w-[122px] max-w-full">
          <CustomDatePicker
            value={activeDate}
            onChange={handleDateChange}
            ariaLabel="Active Dasha reference date"
            placeholder="Target date"
            minYear={1920}
            maxYear={maxYear}
            tone="obsidian"
            size="xs"
            align="right"
            showClear={false}
            usePortal
            boldTrigger
          />
        </div>
        {hasPanelOverride && panelContext?.onUpdatePanelTargetDate && (
          <button
            type="button"
            onClick={() => panelContext.onUpdatePanelTargetDate?.(undefined)}
            title="Reset panel reference date to workspace default"
            aria-label="Reset panel reference date"
            className="inline-flex h-[26px] w-[26px] items-center justify-center rounded-lg border border-[#B8965A]/45 bg-[#B8965A]/15 text-[#E9DDC7] hover:bg-[#B8965A]/25 cursor-pointer shrink-0"
          >
            <X className="h-3 w-3" />
          </button>
        )}
      </div>
    );
  }

  return (
    <div
      className={`rounded-2xl border border-[#DED6C8] bg-[#FDFBF7] px-3.5 py-2 flex flex-wrap items-center justify-between gap-2.5 text-xs ${className}`.trim()}
    >
      <div className="flex flex-wrap items-center gap-2.5 min-w-0">
        <span className="inline-flex items-center gap-1.5 ci-num text-[10.5px] uppercase tracking-wider text-[#716B60] font-semibold shrink-0">
          <Calendar className="h-3.5 w-3.5 text-[#B8965A]" />
          <span>{label}</span>
        </span>
        <div className="w-[164px] max-w-full">
          <CustomDatePicker
            value={activeDate}
            onChange={handleDateChange}
            ariaLabel="Analysis reference date"
            placeholder="Select date"
            minYear={1920}
            maxYear={maxYear}
            surface="elevated"
            size="sm"
            align="left"
            showClear={false}
            usePortal
            boldTrigger
          />
        </div>
        {hasPanelOverride && panelContext?.onUpdatePanelTargetDate && (
          <button
            type="button"
            onClick={() => panelContext.onUpdatePanelTargetDate?.(undefined)}
            title="Reset panel reference date to workspace default"
            className="inline-flex min-h-[28px] items-center gap-1 rounded-full border border-[#B8965A]/45 bg-[#F1ECE3] px-2.5 py-0.5 text-[10.5px] font-bold text-[#6E5629] hover:border-[#B8965A] cursor-pointer shrink-0"
          >
            <span>Panel override</span>
            <X className="h-2.5 w-2.5" />
          </button>
        )}
      </div>

      {rightSlot && (
        <div className="flex flex-wrap items-center gap-2 text-[11px] text-[#716B60] shrink-0">
          {rightSlot}
        </div>
      )}
    </div>
  );
};


