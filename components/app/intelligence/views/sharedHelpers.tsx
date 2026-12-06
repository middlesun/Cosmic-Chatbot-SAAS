import React from 'react';
import Tooltip from '../../Tooltip';
import {
  JYOTISH_TERM_GLOSSARY,
  type ChartIntelligencePillarId,
  type ChartIntelligenceViewId,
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

export const CategoryQuickTabs: React.FC<{
  items: Array<{ pillar: ChartIntelligencePillarId; view: ChartIntelligenceViewId; label: string }>;
  activeViewId: string;
  onNavigateView: (pillar: ChartIntelligencePillarId, view: ChartIntelligenceViewId) => void;
}> = ({ items, activeViewId, onNavigateView }) => (
  <div className="flex items-center gap-1 overflow-x-auto pb-1">
    {items.map((item) => {
      const active = item.view === activeViewId;
      return (
        <button
          key={item.view}
          type="button"
          onClick={() => onNavigateView(item.pillar, item.view)}
          className={`whitespace-nowrap shrink-0 rounded-xl px-3 py-1.5 text-xs font-medium transition-colors cursor-pointer ${
            active
              ? 'bg-[#25221E] text-[#FAF7F2]'
              : 'border border-[#3D3830]/12 bg-[#FDFBF7] text-[#5C5449] hover:border-[#B8965A] hover:text-[#3D3830]'
          }`}
        >
          {item.label}
        </button>
      );
    })}
  </div>
);
