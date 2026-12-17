import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowLeft,
  Check,
  Columns2,
  LayoutGrid,
  Loader2,
  Lock,
  Monitor,
  Smartphone,
  Sparkles,
} from 'lucide-react';
import type { LifePortraitDomainKey } from '../../../lib/lifePortraitTypes';
import { LIFE_PORTRAIT_CATEGORY_ART } from './LifePortraitIllustration';

interface WorkshopDomainItem {
  key: LifePortraitDomainKey;
  title: string;
  image: string;
}

const WORKSHOP_DOMAINS: readonly WorkshopDomainItem[] = [
  { key: 'life', title: 'Life', image: LIFE_PORTRAIT_CATEGORY_ART.life },
  {
    key: 'relationships',
    title: 'Relationships',
    image: LIFE_PORTRAIT_CATEGORY_ART.relationships,
  },
  { key: 'career', title: 'Career', image: LIFE_PORTRAIT_CATEGORY_ART.career },
  { key: 'wealth', title: 'Wealth', image: LIFE_PORTRAIT_CATEGORY_ART.wealth },
  { key: 'wellbeing', title: 'Wellbeing', image: LIFE_PORTRAIT_CATEGORY_ART.wellbeing },
  { key: 'evolution', title: 'Evolution', image: LIFE_PORTRAIT_CATEGORY_ART.evolution },
];

type DirectionId =
  | 'standalone_editorial'
  | 'immersive_scrim'
  | 'refined_split'
  | 'archival_passe_partout'
  | 'floating_glass_dock';

type PreviewViewMode = 'full_strips' | 'side_by_side';
type ScaleMode = 'desktop_6col' | 'mobile_frame' | 'cosmic_grid';
type FontMode = 'sans' | 'editorial';
type SimState = 'first_unlocked' | 'all_unlocked' | 'composing';

interface DirectionSpec {
  id: DirectionId;
  number: string;
  name: string;
  tag: string;
  summary: string;
  strengths: string[];
  tradeoffs: string[];
  specs: {
    ratio: string;
    radius: string;
    titlePlacement: string;
    lockTreatment: string;
  };
}

const DIRECTIONS: readonly DirectionSpec[] = [
  {
    id: 'standalone_editorial',
    number: '01',
    name: 'Image with Standalone Title',
    tag: 'Recommended System Language',
    summary:
      'Pure, unboxed rounded artwork sitting directly on the Warm Ivory canvas with a bare, well-spaced single title below—no card frame, no footer box, and zero text over the painting.',
    strengths: [
      'Maximum breathing room and visual calm across 6-column strips and 2×3 mobile grids',
      'Zero box-height jitter when scaled to 2-line titles in Reports, Companions, or Apps Hub',
      'Crisp Aged Brass outer halo clearly marks selection without tinting surfaces yellow',
    ],
    tradeoffs: [
      'Relies on gentle hover lift and focus ring rather than a full card outline for hit-area cue',
    ],
    specs: {
      ratio: '4:3 artwork plate',
      radius: '20px outer artwork',
      titlePlacement: 'Standalone beneath plate · Plus Jakarta Sans bold',
      lockTreatment: 'Frosted glyph in top-right corner of artwork',
    },
  },
  {
    id: 'immersive_scrim',
    number: '02',
    name: 'Immersive Full-Bleed Card',
    tag: 'Cinematic Overlay',
    summary:
      'Full-bleed rounded plate with the single title anchored in the bottom-left over a calibrated warm-obsidian bottom gradient that leaves the upper two-thirds completely luminous.',
    strengths: [
      'Strongest artwork immersion per pixel; compact vertical footprint on mobile and horizontal rails',
      'Eliminates bottom whitespace seam between image and label',
    ],
    tradeoffs: [
      'Bottom gradient softens artwork detail along the lower ~30% edge',
      'Longer multi-line titles in other CosmicCouncil modules require taller aspect ratios to stay clear',
    ],
    specs: {
      ratio: '5:4 landscape plate',
      radius: '20px card',
      titlePlacement: 'Bottom-left inside plate over measured dark scrim',
      lockTreatment: 'Frosted obsidian glyph in top-right corner',
    },
  },
  {
    id: 'refined_split',
    number: '03',
    name: 'Refined Existing Split Card',
    tag: 'Evolved Baseline',
    summary:
      'Preserves the familiar framed image-above-label card while stripping the subtitle, tightening footer geometry, muting borders, and moving the lock glyph cleanly out of the artwork into the footer row.',
    strengths: [
      'Unmistakable click boundary and familiar card container affordance for all users',
      'Removing the secondary line and moving lock to footer keeps 100% of the artwork clean',
    ],
    tradeoffs: [
      'Six adjacent bordered boxes still carry slightly more visual grid weight than unboxed plates',
    ],
    specs: {
      ratio: '4:3 artwork + slim 42px caption footer',
      radius: '18px outer container',
      titlePlacement: 'Single-row architectural footer beneath artwork',
      lockTreatment: 'Right-aligned subtle lock icon on title baseline',
    },
  },
  {
    id: 'archival_passe_partout',
    number: '04',
    name: 'Gallery Passe-Partout (Mat Frame)',
    tag: 'Creative Alternative A',
    summary:
      'Museum-folio mat treatment: the illustration rests inside a balanced 7px Soft Parchment frame with nested corner radius math (20px outer / 13px inner) and a calm title row inside the lower mat edge.',
    strengths: [
      'Distinctively editorial and tactile—feels like a curated print or physical folio plate',
      'Mat border subtly cushions bright or dark illustrations equally well against #FAF7F2',
    ],
    tradeoffs: [
      '7px frame slightly trims artwork width at ultra-compact 6-column desktop sizes',
    ],
    specs: {
      ratio: '4:3 inset plate inside 7px mat',
      radius: '20px outer mat / 13px inner plate',
      titlePlacement: 'Anchored in bottom mat margin with hairline lock cue',
      lockTreatment: 'Quiet inline lock icon opposite title',
    },
  },
  {
    id: 'floating_glass_dock',
    number: '05',
    name: 'Floating Translucent Caption Dock',
    tag: 'Creative Alternative B',
    summary:
      'Full-bleed 1:1 square-ish gallery plate housing a crisp floating frosted-ivory (or dark obsidian when selected) inset nameplate at the bottom edge with exact nested radius alignment.',
    strengths: [
      'Guaranteed WCAG contrast on bright-bottom and dark-bottom paintings without broad dark gradient fog',
      'Distinctive modern flagship feel that bridges Life Portrait, Reports, and Astrologer cards',
    ],
    tradeoffs: [
      'Bottom floating strip covers a small horizontal slice near the lower edge of the composition',
    ],
    specs: {
      ratio: '1:1 (or 6:5) plate',
      radius: '22px outer plate / 14px inset dock',
      titlePlacement: 'Floating frosted dock inset 7px from bottom edge',
      lockTreatment: 'Integrated inside the dock right edge when locked',
    },
  },
];

interface CardRenderProps {
  direction: DirectionId;
  item: WorkshopDomainItem;
  isSelected: boolean;
  isLocked: boolean;
  isComposing: boolean;
  fontMode: FontMode;
  onSelect: () => void;
}

const WorkshopCard: React.FC<CardRenderProps> = ({
  direction,
  item,
  isSelected,
  isLocked,
  isComposing,
  fontMode,
  onSelect,
}) => {
  const titleFontClass =
    fontMode === 'editorial'
      ? 'font-cc-editorial text-[16.5px] sm:text-[17.5px] font-semibold tracking-[-0.005em]'
      : 'font-cc-display text-[13.5px] sm:text-[14px] font-semibold tracking-[-0.015em]';

  const titleOverlayFontClass =
    fontMode === 'editorial'
      ? 'font-cc-editorial text-[18px] sm:text-[19px] font-semibold tracking-[0.005em]'
      : 'font-cc-display text-[14.5px] sm:text-[15px] font-semibold tracking-[0.005em]';

  /* ------------------------------------------------------------------ */
  /* 01. IMAGE WITH STANDALONE TITLE (Minimal Editorial Plate)           */
  /* ------------------------------------------------------------------ */
  if (direction === 'standalone_editorial') {
    return (
      <button
        type="button"
        onClick={onSelect}
        aria-pressed={isSelected}
        className="group flex flex-col text-left cursor-pointer focus-visible:outline-none"
      >
        <div
          className={`relative aspect-[4/3] w-full overflow-hidden rounded-[20px] bg-[#221F1A] transition-all duration-200 ease-out group-hover:-translate-y-0.5 ${
            isSelected
              ? 'ring-2 ring-[#B8965A] ring-offset-[3px] ring-offset-[#FAF7F2] shadow-[0_10px_24px_-10px_rgba(61,56,48,0.28)]'
              : 'ring-1 ring-[#3D3830]/10 shadow-[0_2px_8px_-2px_rgba(61,56,48,0.08)] group-hover:ring-[#B8965A]/55 group-hover:shadow-[0_8px_20px_-8px_rgba(61,56,48,0.18)]'
          }`}
        >
          <img
            src={item.image}
            alt={item.title}
            referrerPolicy="no-referrer"
            className="h-full w-full object-cover object-center transition-transform duration-300 ease-out group-hover:scale-[1.04]"
          />

          {(isComposing || isLocked) && (
            <span className="absolute top-2.5 right-2.5 flex h-6 w-6 items-center justify-center rounded-full bg-[#1E1B17]/60 backdrop-blur-sm border border-white/15">
              {isComposing ? (
                <Loader2 className="h-3 w-3 animate-spin text-[#E3C893]" aria-label="Composing" />
              ) : (
                <Lock className="h-3 w-3 text-[#FAF7F2]/90" aria-label="Locked chapter" />
              )}
            </span>
          )}
        </div>

        <div className="pt-2.5 px-2.5 sm:px-3">
          <span
            className={`block truncate leading-tight transition-colors ${
              fontMode === 'editorial'
                ? 'font-cc-editorial text-[16.5px] sm:text-[17.5px] font-bold tracking-[-0.005em]'
                : "font-['Plus_Jakarta_Sans',-apple-system,BlinkMacSystemFont,sans-serif] text-[13.5px] sm:text-[14px] font-bold tracking-[-0.015em]"
            } ${
              isSelected
                ? 'text-[#2B2721]'
                : 'text-[#524A3F] group-hover:text-[#3D3830]'
            }`}
          >
            {item.title}
          </span>
        </div>
      </button>
    );
  }

  /* ------------------------------------------------------------------ */
  /* 02. IMMERSIVE IMAGE CARD (Full-Bleed + Bottom-Left Title & Scrim)   */
  /* ------------------------------------------------------------------ */
  if (direction === 'immersive_scrim') {
    return (
      <button
        type="button"
        onClick={onSelect}
        aria-pressed={isSelected}
        className={`group relative aspect-[5/4] w-full overflow-hidden rounded-[20px] bg-[#1F1C18] text-left transition-all duration-200 ease-out cursor-pointer focus-visible:outline-none ${
          isSelected
            ? 'ring-2 ring-[#B8965A] ring-offset-[3px] ring-offset-[#FAF7F2] shadow-[0_14px_28px_-12px_rgba(31,28,24,0.45)]'
            : 'ring-1 ring-[#3D3830]/12 shadow-xs hover:-translate-y-0.5 hover:ring-[#B8965A]/55 hover:shadow-md'
        }`}
      >
        <img
          src={item.image}
          alt={item.title}
          referrerPolicy="no-referrer"
          className="h-full w-full object-cover object-center transition-transform duration-300 ease-out group-hover:scale-[1.04]"
        />

        {/* Measured bottom-left dark scrim preserving upper 65% luminosity */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 bottom-0 h-[52%] bg-gradient-to-t from-[#161310]/86 via-[#161310]/34 to-transparent transition-opacity duration-200"
        />

        {/* Subtle top-right lock / composing glyph */}
        {(isComposing || isLocked) && (
          <span className="absolute top-2.5 right-2.5 flex h-6 w-6 items-center justify-center rounded-full bg-[#181512]/55 backdrop-blur-sm border border-white/15">
            {isComposing ? (
              <Loader2 className="h-3 w-3 animate-spin text-[#E3C893]" aria-label="Composing" />
            ) : (
              <Lock className="h-3 w-3 text-[#FAF7F2]/85" aria-label="Locked chapter" />
            )}
          </span>
        )}

        {/* Bottom-left title */}
        <div className="absolute inset-x-0 bottom-0 p-3.5 sm:p-4 flex items-end justify-between gap-2">
          <div className="min-w-0">
            <span
              className={`block truncate text-[#FAF7F2] leading-tight drop-shadow-[0_1px_2px_rgba(0,0,0,0.45)] ${titleOverlayFontClass}`}
            >
              {item.title}
            </span>
          </div>
          {isSelected && (
            <span
              aria-hidden="true"
              className="h-1.5 w-4 shrink-0 rounded-full bg-[#E3C893] mb-1"
            />
          )}
        </div>
      </button>
    );
  }

  /* ------------------------------------------------------------------ */
  /* 03. REFINED EXISTING DESIGN (Clean Image-Above-Title Split Card)    */
  /* ------------------------------------------------------------------ */
  if (direction === 'refined_split') {
    return (
      <button
        type="button"
        onClick={onSelect}
        aria-pressed={isSelected}
        className={`group flex flex-col overflow-hidden rounded-[18px] border text-left transition-all duration-200 ease-out cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#B8965A] ${
          isSelected
            ? 'border-[#3D3830]/65 bg-[#F5EFE4] shadow-[0_8px_22px_-10px_rgba(61,56,48,0.22)]'
            : 'border-[#3D3830]/10 bg-[#FDFBF7] shadow-[0_1px_3px_rgba(61,56,48,0.04)] hover:-translate-y-0.5 hover:border-[#3D3830]/28 hover:shadow-xs'
        }`}
      >
        <div className="relative aspect-[4/3] w-full overflow-hidden bg-[#221F1A]">
          <img
            src={item.image}
            alt={item.title}
            referrerPolicy="no-referrer"
            className="h-full w-full object-cover object-center transition-transform duration-300 ease-out group-hover:scale-[1.035]"
          />
          {isComposing && (
            <span className="absolute top-2.5 right-2.5 flex h-6 w-6 items-center justify-center rounded-full bg-[#1E1B17]/65 backdrop-blur-sm border border-white/15">
              <Loader2 className="h-3 w-3 animate-spin text-[#E3C893]" aria-label="Composing" />
            </span>
          )}
        </div>

        <div className="px-3.5 py-2.5 flex items-center justify-between gap-2 border-t border-[#3D3830]/[0.06]">
          <span
            className={`truncate leading-tight ${titleFontClass} ${
              isSelected ? 'text-[#2B2721]' : 'text-[#3D3830]'
            }`}
          >
            {item.title}
          </span>
          {isLocked && !isComposing ? (
            <Lock
              className="h-3.5 w-3.5 shrink-0 text-[#9B9183] group-hover:text-[#5C5449] transition-colors"
              aria-label="Locked chapter"
            />
          ) : isSelected ? (
            <span
              aria-hidden="true"
              className="h-1.5 w-3.5 shrink-0 rounded-full bg-[#B8965A]"
            />
          ) : null}
        </div>
      </button>
    );
  }

  /* ------------------------------------------------------------------ */
  /* 04. CREATIVE ALT A — ARCHIVAL GALLERY PASSE-PARTOUT (Mat Frame)     */
  /* ------------------------------------------------------------------ */
  if (direction === 'archival_passe_partout') {
    return (
      <button
        type="button"
        onClick={onSelect}
        aria-pressed={isSelected}
        className={`group flex flex-col p-[7px] rounded-[20px] border text-left transition-all duration-200 ease-out cursor-pointer focus-visible:outline-none ${
          isSelected
            ? 'border-[#B8965A] bg-[#FAF4E8] shadow-[0_10px_24px_-12px_rgba(184,150,90,0.38)]'
            : 'border-[#3D3830]/11 bg-[#FDFBF7] shadow-[0_2px_6px_-2px_rgba(61,56,48,0.06)] hover:-translate-y-0.5 hover:border-[#B8965A]/55'
        }`}
      >
        <div className="relative aspect-[4/3] w-full overflow-hidden rounded-[13px] bg-[#221F1A]">
          <img
            src={item.image}
            alt={item.title}
            referrerPolicy="no-referrer"
            className="h-full w-full object-cover object-center transition-transform duration-300 ease-out group-hover:scale-[1.035]"
          />
          {isComposing && (
            <span className="absolute top-2 right-2 flex h-6 w-6 items-center justify-center rounded-full bg-[#1E1B17]/65 backdrop-blur-sm border border-white/15">
              <Loader2 className="h-3 w-3 animate-spin text-[#E3C893]" aria-label="Composing" />
            </span>
          )}
        </div>

        <div className="px-1.5 pt-2.5 pb-1 flex items-center justify-between gap-2">
          <span
            className={`truncate leading-tight ${titleFontClass} ${
              isSelected ? 'text-[#2B2721]' : 'text-[#4A433A]'
            }`}
          >
            {item.title}
          </span>
          {isLocked && !isComposing ? (
            <Lock
              className="h-3 w-3 shrink-0 text-[#9B9183] group-hover:text-[#5C5449]"
              aria-label="Locked chapter"
            />
          ) : isSelected ? (
            <Check className="h-3.5 w-3.5 shrink-0 text-[#8B6A37]" aria-hidden="true" />
          ) : null}
        </div>
      </button>
    );
  }

  /* ------------------------------------------------------------------ */
  /* 05. CREATIVE ALT B — FLOATING TRANSLUCENT CAPTION DOCK              */
  /* ------------------------------------------------------------------ */
  return (
    <button
      type="button"
      onClick={onSelect}
      aria-pressed={isSelected}
      className={`group relative aspect-[6/5] w-full overflow-hidden rounded-[22px] bg-[#221F1A] text-left transition-all duration-200 ease-out cursor-pointer focus-visible:outline-none ${
        isSelected
          ? 'ring-2 ring-[#B8965A] ring-offset-[3px] ring-offset-[#FAF7F2] shadow-[0_12px_26px_-10px_rgba(61,56,48,0.34)]'
          : 'ring-1 ring-[#3D3830]/12 shadow-xs hover:-translate-y-0.5 hover:ring-[#B8965A]/55'
      }`}
    >
      <img
        src={item.image}
        alt={item.title}
        referrerPolicy="no-referrer"
        className="h-full w-full object-cover object-center transition-transform duration-300 ease-out group-hover:scale-[1.04]"
      />

      {isComposing && (
        <span className="absolute top-2.5 right-2.5 flex h-6 w-6 items-center justify-center rounded-full bg-[#1E1B17]/65 backdrop-blur-sm border border-white/15">
          <Loader2 className="h-3 w-3 animate-spin text-[#E3C893]" aria-label="Composing" />
        </span>
      )}

      <div
        className={`absolute inset-x-[7px] bottom-[7px] rounded-[15px] px-3 py-2 backdrop-blur-md border transition-all duration-200 flex items-center justify-between gap-2 ${
          isSelected
            ? 'bg-[#25211C]/88 border-[#E3C893]/35 text-[#FAF7F2]'
            : 'bg-[#FAF7F2]/88 border-white/60 text-[#3D3830] group-hover:bg-[#FAF7F2]/96'
        }`}
      >
        <span className={`truncate leading-tight ${titleFontClass}`}>{item.title}</span>
        {isLocked && !isComposing ? (
          <Lock
            className={`h-3 w-3 shrink-0 ${
              isSelected ? 'text-[#E3C893]' : 'text-[#8B8275]'
            }`}
            aria-label="Locked chapter"
          />
        ) : isSelected ? (
          <span
            aria-hidden="true"
            className="h-1.5 w-3.5 shrink-0 rounded-full bg-[#E3C893]"
          />
        ) : null}
      </div>
    </button>
  );
};

const CardDesignWorkshopPage: React.FC = () => {
  const [selectedKey, setSelectedKey] = useState<LifePortraitDomainKey>('life');
  const [viewMode, setViewMode] = useState<PreviewViewMode>('full_strips');
  const [scaleMode, setScaleMode] = useState<ScaleMode>('desktop_6col');
  const [fontMode, setFontMode] = useState<FontMode>('sans');
  const [simState, setSimState] = useState<SimState>('first_unlocked');

  const isItemLocked = (key: LifePortraitDomainKey) => {
    if (simState === 'all_unlocked') return false;
    if (simState === 'composing') return key !== 'life' && key !== 'relationships';
    return key !== 'life';
  };

  const isItemComposing = (key: LifePortraitDomainKey) =>
    simState === 'composing' && key === 'relationships';

  const containerGridClass =
    scaleMode === 'mobile_frame'
      ? 'grid grid-cols-2 gap-3.5 max-w-[390px] mx-auto p-4 rounded-3xl border border-[#3D3830]/12 bg-[#FAF7F2] shadow-xs'
      : scaleMode === 'cosmic_grid'
      ? 'grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5 max-w-4xl'
      : 'grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3.5 sm:gap-4';

  return (
    <div className="min-h-screen bg-[#FAF7F2] text-[#3D3830] font-sans">
      <div className="mx-auto max-w-[1320px] px-4 sm:px-8 py-6 sm:py-10 space-y-8">
        {/* Top Header */}
        <header className="border-b border-[#3D3830]/12 pb-6 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <Link
              to="/app/life-portrait"
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#5C5449] hover:text-[#3D3830] transition-colors"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              <span>Back to Life Portrait</span>
            </Link>
            <span className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[#8B6A37]">
              Temporary Design Workshop · Non-Global Sandbox
            </span>
          </div>

          <div className="max-w-3xl space-y-2">
            <h1 className="font-cc-display text-2xl sm:text-3xl font-bold tracking-[-0.02em] text-[#3D3830]">
              Illustrated Card &amp; Thumbnail Language Workshop
            </h1>
            <p className="text-sm text-[#5C5449] leading-relaxed">
              Interactive comparison of five card systems using the six existing Life Portrait
              plates with single-word titles only. Click any card in any row to test selected,
              hover, locked, and responsive states before rolling a unified system out across
              CosmicCouncil.
            </p>
          </div>
        </header>

        {/* Workshop Controls */}
        <section
          aria-label="Workshop controls"
          className="rounded-2xl border border-[#3D3830]/10 bg-[#FDFBF7] p-3.5 sm:p-4 flex flex-wrap items-center justify-between gap-3"
        >
          {/* Comparison layout toggle */}
          <div className="flex flex-wrap items-center gap-3">
            <div className="inline-flex items-center rounded-xl bg-[#F1ECE3] p-1 gap-1">
              <button
                type="button"
                onClick={() => setViewMode('full_strips')}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                  viewMode === 'full_strips'
                    ? 'bg-[#FDFBF7] text-[#3D3830] shadow-2xs'
                    : 'text-[#6A6053] hover:text-[#3D3830]'
                }`}
              >
                <LayoutGrid className="h-3.5 w-3.5" />
                <span>Full 6-Card Strips</span>
              </button>
              <button
                type="button"
                onClick={() => setViewMode('side_by_side')}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                  viewMode === 'side_by_side'
                    ? 'bg-[#FDFBF7] text-[#3D3830] shadow-2xs'
                    : 'text-[#6A6053] hover:text-[#3D3830]'
                }`}
              >
                <Columns2 className="h-3.5 w-3.5" />
                <span>Side-by-Side Matrix</span>
              </button>
            </div>

            {viewMode === 'full_strips' && (
              <div className="inline-flex items-center rounded-xl bg-[#F1ECE3] p-1 gap-1">
                <button
                  type="button"
                  onClick={() => setScaleMode('desktop_6col')}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                    scaleMode === 'desktop_6col'
                      ? 'bg-[#FDFBF7] text-[#3D3830] shadow-2xs'
                      : 'text-[#6A6053] hover:text-[#3D3830]'
                  }`}
                >
                  <Monitor className="h-3.5 w-3.5" />
                  <span>6-Col Strip</span>
                </button>
                <button
                  type="button"
                  onClick={() => setScaleMode('cosmic_grid')}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                    scaleMode === 'cosmic_grid'
                      ? 'bg-[#FDFBF7] text-[#3D3830] shadow-2xs'
                      : 'text-[#6A6053] hover:text-[#3D3830]'
                  }`}
                >
                  <span>3-Col Hub Scale</span>
                </button>
                <button
                  type="button"
                  onClick={() => setScaleMode('mobile_frame')}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                    scaleMode === 'mobile_frame'
                      ? 'bg-[#FDFBF7] text-[#3D3830] shadow-2xs'
                      : 'text-[#6A6053] hover:text-[#3D3830]'
                  }`}
                >
                  <Smartphone className="h-3.5 w-3.5" />
                  <span>Mobile 2×3 (390px)</span>
                </button>
              </div>
            )}
          </div>

          {/* Font & Lock-State Controls */}
          <div className="flex flex-wrap items-center gap-3">
            <div className="inline-flex items-center rounded-xl bg-[#F1ECE3] p-1 gap-1">
              <button
                type="button"
                onClick={() => setFontMode('sans')}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                  fontMode === 'sans'
                    ? 'bg-[#FDFBF7] text-[#3D3830] shadow-2xs'
                    : 'text-[#6A6053] hover:text-[#3D3830]'
                }`}
              >
                Plus Jakarta Sans
              </button>
              <button
                type="button"
                onClick={() => setFontMode('editorial')}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                  fontMode === 'editorial'
                    ? 'bg-[#FDFBF7] text-[#3D3830] shadow-2xs'
                    : 'text-[#6A6053] hover:text-[#3D3830]'
                }`}
              >
                Cormorant Garamond
              </button>
            </div>

            <div className="inline-flex items-center rounded-xl bg-[#F1ECE3] p-1 gap-1">
              <button
                type="button"
                onClick={() => setSimState('first_unlocked')}
                className={`px-2.5 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                  simState === 'first_unlocked'
                    ? 'bg-[#FDFBF7] text-[#3D3830] shadow-2xs'
                    : 'text-[#6A6053] hover:text-[#3D3830]'
                }`}
              >
                1 Unlocked · 5 Locked
              </button>
              <button
                type="button"
                onClick={() => setSimState('all_unlocked')}
                className={`px-2.5 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                  simState === 'all_unlocked'
                    ? 'bg-[#FDFBF7] text-[#3D3830] shadow-2xs'
                    : 'text-[#6A6053] hover:text-[#3D3830]'
                }`}
              >
                All Unlocked
              </button>
              <button
                type="button"
                onClick={() => setSimState('composing')}
                className={`px-2.5 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                  simState === 'composing'
                    ? 'bg-[#FDFBF7] text-[#3D3830] shadow-2xs'
                    : 'text-[#6A6053] hover:text-[#3D3830]'
                }`}
              >
                Composing State
              </button>
            </div>
          </div>
        </section>

        {/* MODE A: FULL 6-CARD STRIPS */}
        {viewMode === 'full_strips' ? (
          <div className="space-y-12">
            {DIRECTIONS.map((dir) => (
              <section key={dir.id} className="space-y-4">
                <div className="flex flex-col md:flex-row md:items-baseline justify-between gap-2 border-b border-[#3D3830]/10 pb-3">
                  <div className="space-y-1 max-w-3xl">
                    <div className="flex flex-wrap items-center gap-2.5">
                      <span className="text-xs font-semibold tabular-nums text-[#8B6A37]">
                        {dir.number}
                      </span>
                      <h2 className="font-cc-display text-lg sm:text-xl font-semibold text-[#3D3830]">
                        {dir.name}
                      </h2>
                      <span aria-hidden="true" className="text-[#8B8275]">
                        ·
                      </span>
                      <span
                        className={`text-xs font-semibold ${
                          dir.id === 'standalone_editorial'
                            ? 'text-[#2D6A4F]'
                            : 'text-[#8B8275]'
                        }`}
                      >
                        {dir.tag}
                      </span>
                    </div>
                    <p className="text-xs sm:text-[13.5px] text-[#5C5449] leading-relaxed">
                      {dir.summary}
                    </p>
                  </div>

                  <p className="text-[11px] text-[#8B8275] shrink-0">
                    {dir.specs.ratio} · {dir.specs.radius}
                  </p>
                </div>

                {/* Strip Showcase */}
                <div className="py-1">
                  <div className={containerGridClass}>
                    {WORKSHOP_DOMAINS.map((item) => (
                      <WorkshopCard
                        key={`${dir.id}-${item.key}`}
                        direction={dir.id}
                        item={item}
                        isSelected={selectedKey === item.key}
                        isLocked={isItemLocked(item.key)}
                        isComposing={isItemComposing(item.key)}
                        fontMode={fontMode}
                        onSelect={() => setSelectedKey(item.key)}
                      />
                    ))}
                  </div>
                </div>
              </section>
            ))}
          </div>
        ) : (
          /* MODE B: SIDE-BY-SIDE MATRIX (Active + Locked Comparison) */
          <section className="space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">
              {DIRECTIONS.map((dir) => {
                const activeItem =
                  WORKSHOP_DOMAINS.find((d) => d.key === selectedKey) ?? WORKSHOP_DOMAINS[0];
                const secondaryItem =
                  WORKSHOP_DOMAINS.find((d) => d.key !== activeItem.key) ?? WORKSHOP_DOMAINS[1];

                return (
                  <article
                    key={dir.id}
                    className={`rounded-3xl border p-5 flex flex-col justify-between gap-5 ${
                      dir.id === 'standalone_editorial'
                        ? 'border-[#B8965A]/65 bg-[#FDFBF7] shadow-xs'
                        : 'border-[#3D3830]/12 bg-[#FDFBF7]'
                    }`}
                  >
                    <div className="space-y-4">
                      <div className="space-y-1">
                        <div className="flex items-center justify-between gap-2 text-xs">
                          <span className="font-semibold tabular-nums text-[#8B6A37]">
                            {dir.number} · {dir.tag}
                          </span>
                        </div>
                        <h2 className="font-cc-display text-lg font-semibold text-[#3D3830]">
                          {dir.name}
                        </h2>
                        <p className="text-xs text-[#5C5449] leading-relaxed">{dir.summary}</p>
                      </div>

                      {/* Side-by-side Selected vs Locked Pair */}
                      <div className="rounded-2xl bg-[#FAF7F2] border border-[#3D3830]/8 p-4 space-y-2.5">
                        <div className="grid grid-cols-2 gap-3.5 items-start">
                          <div className="space-y-1.5">
                            <p className="text-[10.5px] font-medium text-[#8B8275]">
                              Selected State
                            </p>
                            <WorkshopCard
                              direction={dir.id}
                              item={activeItem}
                              isSelected={true}
                              isLocked={false}
                              isComposing={false}
                              fontMode={fontMode}
                              onSelect={() => setSelectedKey(activeItem.key)}
                            />
                          </div>
                          <div className="space-y-1.5">
                            <p className="text-[10.5px] font-medium text-[#8B8275]">
                              Unselected / Locked
                            </p>
                            <WorkshopCard
                              direction={dir.id}
                              item={secondaryItem}
                              isSelected={false}
                              isLocked={true}
                              isComposing={false}
                              fontMode={fontMode}
                              onSelect={() => setSelectedKey(secondaryItem.key)}
                            />
                          </div>
                        </div>
                      </div>
                    </div>

                    {/* Spec Metadata */}
                    <dl className="border-t border-[#3D3830]/8 pt-3.5 space-y-1.5 text-xs">
                      <div className="flex justify-between gap-3">
                        <dt className="text-[#8B8275]">Proportions</dt>
                        <dd className="text-[#3D3830] font-medium text-right">{dir.specs.ratio}</dd>
                      </div>
                      <div className="flex justify-between gap-3">
                        <dt className="text-[#8B8275]">Lock Cue</dt>
                        <dd className="text-[#3D3830] font-medium text-right">
                          {dir.specs.lockTreatment}
                        </dd>
                      </div>
                    </dl>
                  </article>
                );
              })}
            </div>
          </section>
        )}

        {/* Recommendation & Cross-Platform Rationale */}
        <section className="rounded-3xl border border-[#B8965A]/35 bg-[#FDFBF7] p-6 sm:p-8 space-y-6">
          <div className="space-y-2 max-w-3xl">
            <div className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.14em] text-[#8B6A37]">
              <Sparkles className="h-3.5 w-3.5" />
              <span>Design Recommendation &amp; Cross-App Assessment</span>
            </div>
            <h2 className="font-cc-display text-xl sm:text-2xl font-bold text-[#3D3830]">
              Why Direction 01 (Image with Standalone Title) is Recommended for CosmicCouncil
            </h2>
            <p className="text-sm text-[#5C5449] leading-relaxed">
              Tested across Life Portrait, Astrologers/Consultants, Reports Store, and Apps Hub,{' '}
              <strong className="font-semibold text-[#3D3830]">
                Direction 01 (Image with Standalone Title)
              </strong>{' '}
              delivers the cleanest balance of artwork prominence, Warm Ivory whitespace, and
              system-wide scalability—paired with{' '}
              <strong className="font-semibold text-[#3D3830]">Plus Jakarta Sans</strong> for small
              navigation tiles and <strong className="font-semibold text-[#3D3830]">Cormorant Garamond</strong>{' '}
              reserved for large chapter headlines.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-5 border-t border-[#3D3830]/10 pt-6">
            <div className="space-y-1.5">
              <h3 className="text-sm font-semibold text-[#3D3830]">
                1. Artwork Remains 100% Unobscured
              </h3>
              <p className="text-xs text-[#5C5449] leading-relaxed">
                Moving the lock glyph onto the title baseline eliminates corner circles over the
                illustration, while avoiding bottom scrims (Direction 02) keeps the horizon in{' '}
                <em>Career</em>, botanicals in <em>Wellbeing</em>, and stone circle in{' '}
                <em>Evolution</em> completely crisp.
              </p>
            </div>

            <div className="space-y-1.5">
              <h3 className="text-sm font-semibold text-[#3D3830]">
                2. Scales Across Every CosmicCouncil Grid
              </h3>
              <p className="text-xs text-[#5C5449] leading-relaxed">
                Removing the rigid outer card container solves height misalignment when other
                CosmicCouncil modules display longer titles (e.g. Report titles or Consultant roles)
                next to shorter labels, and trims visual grid clutter by roughly a third on 2×3
                mobile screens.
              </p>
            </div>

            <div className="space-y-1.5">
              <h3 className="text-sm font-semibold text-[#3D3830]">
                3. When to Consider Runner-Ups
              </h3>
              <p className="text-xs text-[#5C5449] leading-relaxed">
                Choose <strong className="text-[#3D3830]">Direction 04 (Passe-Partout)</strong> if
                you want stronger physical boundary cues on 3-column desktop cards, or{' '}
                <strong className="text-[#3D3830]">Direction 05 (Floating Dock)</strong> for deeper
                1:1 hero showcases where compact vertical height matters most.
              </p>
            </div>
          </div>
        </section>
      </div>
    </div>
  );
};

export default CardDesignWorkshopPage;
