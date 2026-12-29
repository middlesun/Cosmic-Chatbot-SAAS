import React, { useState } from 'react';
import {
  ArrowRight,
  Bookmark,
  Calendar,
  Check,
  Clock,
  Heart,
  Hourglass,
  MessageSquare,
  Orbit,
  Play,
  Send,
  Sparkles,
  Star,
  X,
} from 'lucide-react';
import { HOME_BUTTON_STYLES, HomeOverlayTile, HomeSectionHeading } from '../../app/home/HomeVisualPrimitives';
import { ObsidianBrassTextPlate } from '../../app/lifePortrait/ExplorationPainterlyCard';
import { HOME_BIRTH_CHART_FLAGSHIPS } from '../../app/home/homeConfig';
import { AppButton, FilterChip, InputSurface, SegmentedControl } from '../../app/ui/primitives';
import { SlidingSegmentedControl } from '../../app/intelligence/ui/SlidingSegmentedControl';
import { TactileSwitch } from '../../app/intelligence/ui/TactileSwitch';

const SWATCHES = [
  { name: 'Obsidian', hex: '#101518', role: 'Chambers & dark nav', text: 'text-[#ECE7DE]' },
  { name: 'Elevated Obsidian', hex: '#1B2027', role: 'Dark elevated controls', text: 'text-[#ECE7DE]' },
  { name: 'Satin Gold', hex: '#CCBB98', role: 'Primary / selected', text: 'text-[#111418]' },
  { name: 'Warm Ivory', hex: '#FAF7F2', role: 'Application canvas', text: 'text-[#2D2923]', border: true },
  { name: 'Recessed Ivory', hex: '#EFEAE0', role: 'Tracks & light wells', text: 'text-[#2D2923]', border: true },
  { name: 'Soft Ink', hex: '#2D2923', role: 'Primary light text', text: 'text-[#FAF7F2]' },
];

const ORB_ITEMS = [
  { label: 'Your Time', icon: Clock, tintBg: 'rgba(137,164,216,0.16)', tintColor: '#5B76A8', tintBorder: 'rgba(91,118,168,0.28)' },
  { label: 'Time Tracker', icon: Calendar, tintBg: 'rgba(91,163,131,0.16)', tintColor: '#3A7B5F', tintBorder: 'rgba(58,123,95,0.28)' },
  { label: 'Dasha Tracker', icon: Hourglass, tintBg: 'rgba(184,150,90,0.18)', tintColor: '#8B6D39', tintBorder: 'rgba(139,109,57,0.32)' },
  { label: 'Love Forecast', icon: Heart, tintBg: 'rgba(196,107,107,0.14)', tintColor: '#9E4C4C', tintBorder: 'rgba(158,76,76,0.26)' },
];

export const DesignPreviewSurface: React.FC<{
  previewKey: string;
  viewportMode?: 'desktop' | 'mobile';
}> = ({ previewKey, viewportMode = 'desktop' }) => {
  const [segA, setSegA] = useState<'chart' | 'life' | 'library'>('chart');
  const [segB, setSegB] = useState<'all' | 'active' | 'saved'>('all');
  const [orbMode, setOrbMode] = useState<'unified' | 'tinted'>('unified');
  const [switchOn, setSwitchOn] = useState(true);
  const [watchLater, setWatchLater] = useState(false);
  const [fav, setFav] = useState(true);
  const [activePlanet, setActivePlanet] = useState('Moon');
  const [modalDemoOpen, setModalDemoOpen] = useState(false);

  const sampleArtwork = HOME_BIRTH_CHART_FLAGSHIPS[1]?.imageUrl || '';
  const isMobile = viewportMode === 'mobile';

  switch (previewKey) {
    case 'palette':
      return (
        <div className="space-y-3">
          <div className={`grid gap-2 ${isMobile ? 'grid-cols-2' : 'grid-cols-3 sm:grid-cols-6'}`}>
            {SWATCHES.map((s) => (
              <div
                key={s.name}
                className={`rounded-2xl p-3 flex flex-col justify-between min-h-[88px] ${s.text} ${
                  s.border ? 'border border-[#3D3830]/14' : ''
                }`}
                style={{ backgroundColor: s.hex }}
              >
                <p className="text-[12px] font-bold leading-tight">{s.name}</p>
                <div>
                  <p className="font-mono text-[10px] opacity-80">{s.hex}</p>
                  <p className="text-[10px] opacity-70 leading-tight">{s.role}</p>
                </div>
              </div>
            ))}
          </div>
          <div className={`grid gap-2.5 ${isMobile ? 'grid-cols-1' : 'grid-cols-2'}`}>
            <div className="rounded-2xl border border-[#3D3830]/12 bg-[#FAF7F2] px-4 py-3 flex items-center justify-between">
              <span className="text-[12px] font-semibold text-[#2D2923]">Warm Ivory Canvas</span>
              <span className="text-[11px] text-[#6E665B]">Default reading ground</span>
            </div>
            <div className="cc-obsidian-chamber rounded-2xl px-4 py-3 flex items-center justify-between">
              <span className="text-[12px] font-semibold text-[#FAF7F2]">Quiet Obsidian Chamber</span>
              <span className="text-[11px] text-[#CBB894]">No solid pure black</span>
            </div>
          </div>
        </div>
      );

    case 'typography':
      return (
        <div className={`grid gap-3 ${isMobile ? 'grid-cols-1' : 'grid-cols-2'}`}>
          <div className="rounded-2xl border border-[#3D3830]/14 bg-white p-4 space-y-2">
            <p className="text-[10px] font-semibold uppercase tracking-[0.14em] text-[#8B7355]">
              Option A · Plus Jakarta Sans Everywhere
            </p>
            <p className="font-sans text-[24px] font-bold tracking-[-0.025em] text-[#2D2923] leading-tight">
              Understand your time
            </p>
            <p className="font-sans text-[15px] font-bold tracking-[-0.02em] text-[#2D2923]">
              Learn more about yourself
            </p>
            <p className="font-sans text-[12.5px] text-[#5C5449] leading-relaxed">
              Modern, crisp observatory tone across Home, Discover, Apps &amp; Charts. Recoleta reserved strictly for Life Portrait chapters.
            </p>
          </div>
          <div className="rounded-2xl border border-[#3D3830]/14 bg-white p-4 space-y-2">
            <p className="text-[10px] font-semibold uppercase tracking-[0.14em] text-[#8B7355]">
              Option B · Recoleta Serif Display (Current Code Default)
            </p>
            <p className="font-cc-display text-[24px] font-semibold tracking-[-0.02em] text-[#2D2923] leading-tight">
              Understand your time
            </p>
            <p className="font-cc-display text-[17px] font-semibold text-[#2D2923]">
              Learn more about yourself
            </p>
            <p className="font-sans text-[12.5px] text-[#5C5449] leading-relaxed">
              Warm editorial journal character using the current <code className="text-[11px] bg-[#EFEAE0] px-1 rounded">typographyPresets.ts</code> default paired with Plus Jakarta Sans body copy.
            </p>
          </div>
        </div>
      );

    case 'orbs':
      return (
        <div className="space-y-3">
          <div className="flex items-center gap-2">
            <SegmentedControl
              ariaLabel="Compare orb palette"
              size="sm"
              value={orbMode}
              onChange={setOrbMode}
              options={[
                { value: 'unified', label: 'Unified Champagne' },
                { value: 'tinted', label: 'Category Tinted' },
              ]}
            />
          </div>
          <div className={`grid gap-3 ${isMobile ? 'grid-cols-1' : 'grid-cols-2'}`}>
            <div className="rounded-2xl border border-[#3D3830]/12 bg-[#FAF7F2] p-4 space-y-2.5">
              <p className="text-[10px] font-semibold uppercase tracking-[0.14em] text-[#8B7355]">Light Surface · Ivory</p>
              <div className="grid grid-cols-4 gap-2">
                {ORB_ITEMS.map((item) => {
                  const Icon = item.icon;
                  return (
                    <div key={item.label} className="flex flex-col items-center gap-1.5 py-1">
                      <span
                        className={`${orbMode === 'unified' ? 'cc-glass-orb-light' : ''} flex h-10 w-10 items-center justify-center rounded-[11px] border`}
                        style={
                          orbMode === 'tinted'
                            ? { background: item.tintBg, color: item.tintColor, borderColor: item.tintBorder }
                            : undefined
                        }
                      >
                        <Icon className="h-4 w-4" />
                      </span>
                      <span className="text-[10.5px] font-medium text-[#3D3830] text-center leading-tight">{item.label}</span>
                    </div>
                  );
                })}
              </div>
            </div>
            <div className="cc-obsidian-chamber rounded-2xl p-4 space-y-2.5">
              <p className="text-[10px] font-semibold uppercase tracking-[0.14em] text-[#CBB894]">Dark Surface · Obsidian</p>
              <div className="grid grid-cols-4 gap-2">
                {ORB_ITEMS.map((item) => {
                  const Icon = item.icon;
                  return (
                    <div key={item.label} className="flex flex-col items-center gap-1.5 py-1">
                      <span
                        className="cc-glass-orb flex h-10 w-10 items-center justify-center rounded-[11px]"
                        style={{ color: orbMode === 'tinted' ? item.tintColor : '#CBB894' }}
                      >
                        <Icon className="h-4 w-4" />
                      </span>
                      <span className="text-[10.5px] font-medium text-[#ECE7DE] text-center leading-tight">{item.label}</span>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      );

    case 'rhythm':
      return (
        <div className={`grid gap-2.5 ${isMobile ? 'grid-cols-2' : 'grid-cols-5'}`}>
          {[
            { label: 'Chamber', px: '24px', radius: 'rounded-3xl', sample: 'h-12 bg-[#1B2027]' },
            { label: 'Card', px: '16px', radius: 'rounded-2xl', sample: 'h-12 bg-[#EFEAE0] border border-[#3D3830]/14' },
            { label: 'Input', px: '12px', radius: 'rounded-xl', sample: 'h-12 bg-white border border-[#3D3830]/14' },
            { label: 'Icon Orb', px: '11px', radius: 'rounded-[11px]', sample: 'h-12 w-12 mx-auto cc-glass-orb-light' },
            { label: 'Action Pill', px: '999px', radius: 'rounded-full', sample: 'h-9 mt-1.5 cc-brass-pill' },
          ].map((r) => (
            <div key={r.label} className="rounded-2xl border border-[#3D3830]/10 bg-white p-3 space-y-2 text-center">
              <div className={`${r.radius} ${r.sample}`} />
              <div>
                <p className="text-[11.5px] font-bold text-[#2D2923]">{r.label}</p>
                <p className="font-mono text-[10px] text-[#6E665B]">{r.px}</p>
              </div>
            </div>
          ))}
        </div>
      );

    case 'buttons':
      return (
        <div className={`grid gap-3 ${isMobile ? 'grid-cols-1' : 'grid-cols-2'}`}>
          <div className="rounded-2xl border border-[#3D3830]/12 bg-[#FAF7F2] p-4 space-y-3">
            <p className="text-[10px] font-semibold uppercase tracking-[0.14em] text-[#8B7355]">Light Surface Hierarchy</p>
            <div className="flex flex-wrap items-center gap-2">
              <button type="button" className={`${HOME_BUTTON_STYLES.brass} h-9 px-4 text-[12.5px]`}>
                <span>Ask Council</span>
                <Send className="h-3 w-3" />
              </button>
              <button type="button" className={`${HOME_BUTTON_STYLES.obsidian} h-9 px-3.5 text-[12.5px]`}>
                <span>Open Chat</span>
                <ArrowRight className="h-3 w-3 text-[#CCBB98]" />
              </button>
              <button type="button" className={`${HOME_BUTTON_STYLES.ivory} h-9 px-3.5 text-[12.5px]`}>
                <Hourglass className="h-3.5 w-3.5 text-[#8B7355]" />
                <span>Dasha Tracker</span>
              </button>
              <span className="inline-flex items-center gap-1 text-[12.5px] font-semibold text-[#6A5736] px-1">
                Explore all <ArrowRight className="h-3.5 w-3.5" />
              </span>
            </div>
            <div className="pt-2 border-t border-[#3D3830]/10 flex flex-wrap items-center gap-2">
              <span className="text-[10.5px] text-[#6E665B] mr-1">AppButton (current):</span>
              <AppButton variant="primary" size="sm">Primary</AppButton>
              <AppButton variant="secondary" size="sm">Secondary</AppButton>
              <AppButton variant="premium" size="sm">Premium</AppButton>
            </div>
          </div>
          <div className="cc-obsidian-chamber rounded-2xl p-4 space-y-3">
            <p className="text-[10px] font-semibold uppercase tracking-[0.14em] text-[#CBB894]">Dark Surface Hierarchy</p>
            <div className="flex flex-wrap items-center gap-2">
              <button type="button" className={`${HOME_BUTTON_STYLES.brass} h-9 px-4 text-[12.5px]`}>
                Explore Life Chapters
              </button>
              <button type="button" className={`${HOME_BUTTON_STYLES.obsidianGlass} h-9 px-3.5 text-[12.5px]`}>
                <MessageSquare className="h-3.5 w-3.5 text-[#CCBB98]" />
                <span>Ask Council</span>
              </button>
              <span className="inline-flex items-center gap-1 text-[12.5px] font-semibold text-[#CCBB98] px-1">
                Manage charts <ArrowRight className="h-3.5 w-3.5" />
              </span>
            </div>
            <div className="pt-2 border-t border-white/10 flex items-center gap-2">
              <span className="text-[10.5px] text-[#9AA2AC]">Media overlay chips:</span>
              <button
                type="button"
                onClick={() => setWatchLater((v) => !v)}
                aria-label="Demo watch later"
                className={`h-7 w-7 inline-flex items-center justify-center rounded-lg cursor-pointer transition-colors ${
                  watchLater ? 'bg-[#2D6A4F]/90 text-white' : 'bg-[#1F2229]/75 text-[#FAF7F2]'
                }`}
              >
                {watchLater ? <Check className="h-3.5 w-3.5" /> : <Bookmark className="h-3.5 w-3.5" />}
              </button>
              <button
                type="button"
                onClick={() => setFav((v) => !v)}
                aria-label="Demo favourite"
                className={`h-7 w-7 inline-flex items-center justify-center rounded-lg cursor-pointer transition-colors ${
                  fav ? 'bg-[#7A3E36]/92 text-white' : 'bg-[#1F2229]/75 text-[#FAF7F2]'
                }`}
              >
                <Heart className={`h-3.5 w-3.5 ${fav ? 'fill-current' : ''}`} />
              </button>
            </div>
          </div>
        </div>
      );

    case 'tabs':
      return (
        <div className="space-y-3">
          <div className={`grid gap-3 ${isMobile ? 'grid-cols-1' : 'grid-cols-2'}`}>
            <div className="rounded-2xl border border-[#3D3830]/12 bg-white p-3.5 space-y-2">
              <p className="text-[10px] font-semibold uppercase tracking-[0.14em] text-[#8B7355]">
                App Core · SegmentedControl (8 consumers)
              </p>
              <SegmentedControl
                ariaLabel="Preview SegmentedControl"
                size="sm"
                value={segA}
                onChange={setSegA}
                options={[
                  { value: 'chart', label: 'My Chart' },
                  { value: 'life', label: 'Life Areas' },
                  { value: 'library', label: 'Library' },
                ]}
              />
            </div>
            <div className="rounded-2xl border border-[#3D3830]/12 bg-white p-3.5 space-y-2">
              <p className="text-[10px] font-semibold uppercase tracking-[0.14em] text-[#8B7355]">
                Chart Intelligence · SlidingSegmentedControl (25 consumers)
              </p>
              <SlidingSegmentedControl
                value={segB}
                onChange={(v) => setSegB(v as typeof segB)}
                items={[
                  { id: 'all', label: 'All' },
                  { id: 'active', label: 'Active' },
                  { id: 'saved', label: 'Saved' },
                ]}
              />
            </div>
          </div>
          <div className="rounded-2xl border border-[#3D3830]/12 bg-[#FAF7F2] p-3.5 space-y-2">
            <p className="text-[10px] font-semibold uppercase tracking-[0.14em] text-[#8B7355]">
              FilterChip with leadingIcon (UI-001 Glyph Spacing Enforced)
            </p>
            <div className="flex flex-wrap gap-1.5">
              {[
                { label: 'Sun', glyph: '☉' },
                { label: 'Moon', glyph: '☽' },
                { label: 'Mars', glyph: '♂' },
                { label: 'Jupiter', glyph: '♃' },
                { label: 'Venus', glyph: '♀' },
              ].map((p) => (
                <FilterChip
                  key={p.label}
                  active={activePlanet === p.label}
                  leadingIcon={<span aria-hidden="true">{p.glyph}</span>}
                  onClick={() => setActivePlanet(p.label)}
                >
                  {p.label}
                </FilterChip>
              ))}
            </div>
          </div>
        </div>
      );

    case 'cards':
      return (
        <div className={`grid gap-3 ${isMobile ? 'grid-cols-1' : 'grid-cols-3'}`}>
          <div className={`${HOME_BUTTON_STYLES.functionalCard} p-4 flex flex-col justify-between gap-4`}>
            <div className="flex items-start justify-between">
              <span className={HOME_BUTTON_STYLES.appGlyphBadge}>
                <Sparkles className="h-4 w-4" />
              </span>
              <Star className="h-3.5 w-3.5 text-[#B8A680] fill-current" />
            </div>
            <div>
              <p className="text-[14px] font-bold text-[#2D2923]">Functional Card</p>
              <p className="text-[12px] text-[#6E665B]">Apps, guides &amp; threads on Warm Ivory.</p>
            </div>
          </div>
          <HomeOverlayTile
            imageUrl={sampleArtwork}
            title="Immersive Card"
            subtitle="Full-bleed artwork + quiet radial scrim"
            aspectClassName="aspect-[4/3]"
          />
          <div className="group relative aspect-[4/3] overflow-hidden rounded-2xl border border-[#3D3830]/14 bg-[#0E1114]">
            <ObsidianBrassTextPlate label="Moon in Hasta" fontClassName="font-sans" allowWrap showPlayHint />
          </div>
        </div>
      );

    case 'inputs':
      return (
        <div className={`grid gap-3 ${isMobile ? 'grid-cols-1' : 'grid-cols-2'}`}>
          <div className="rounded-2xl border border-[#3D3830]/12 bg-white p-4 space-y-3">
            <InputSurface>
              <input
                type="text"
                placeholder="Ask about your chart or timing..."
                className="w-full bg-transparent text-[13px] text-[#2D2923] placeholder:text-[#6E665B]/75 focus:outline-none"
              />
            </InputSurface>
            <div className="flex items-center justify-between gap-3 pt-1">
              <span className="text-[12px] font-medium text-[#3D3830]">TactileSwitch</span>
              <TactileSwitch checked={switchOn} onChange={setSwitchOn} label="Toggle demo" />
            </div>
          </div>
          <div className="rounded-2xl border border-[#3D3830]/12 bg-[#FAF7F2] p-4 flex flex-col justify-center gap-2 text-[12px] text-[#5C5449]">
            <p className="font-bold text-[#2D2923]">100% Native-Free Controls</p>
            <p>• <strong>CustomSelect:</strong> 89 consumer files, 0 raw &lt;select&gt;</p>
            <p>• <strong>CustomDatePicker:</strong> 15 consumer files, 0 raw date inputs</p>
          </div>
        </div>
      );

    case 'overlays':
      return (
        <div className="rounded-2xl border border-[#3D3830]/12 bg-[#FAF7F2] p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="space-y-0.5">
            <p className="text-[13px] font-bold text-[#2D2923]">Responsive Overlay Grammar</p>
            <p className="text-[12px] text-[#5C5449]">
              Bottom sheet on mobile (&lt;640px) · Centered modal or right drawer on desktop. 34 overlay files currently in codebase.
            </p>
          </div>
          <button
            type="button"
            onClick={() => setModalDemoOpen(true)}
            className={`${HOME_BUTTON_STYLES.obsidian} h-9 px-4 text-[12px] shrink-0`}
          >
            Preview Modal
          </button>
          {modalDemoOpen && (
            <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/45 backdrop-blur-xs p-0 sm:p-4">
              <div className="w-full sm:max-w-md rounded-t-3xl sm:rounded-3xl border border-[#3D3830]/14 bg-[#FAF7F2] p-5 shadow-2xl space-y-3">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <p className="text-[10.5px] font-semibold uppercase tracking-[0.14em] text-[#8B7355]">Sample Overlay Shell</p>
                    <h4 className="text-[17px] font-bold text-[#2D2923]">Bottom Sheet / Centered Modal</h4>
                  </div>
                  <button
                    type="button"
                    onClick={() => setModalDemoOpen(false)}
                    aria-label="Close preview modal"
                    className="h-9 w-9 rounded-full border border-[#3D3830]/12 bg-white inline-flex items-center justify-center text-[#3D3830] cursor-pointer"
                  >
                    <X className="h-4 w-4" />
                  </button>
                </div>
                <p className="text-[13px] text-[#5C5449] leading-relaxed">
                  Translucent scrim (<code className="text-[11px] bg-[#EFEAE0] px-1 rounded">bg-black/45</code>), shared warm ivory surface, Escape-safe close target.
                </p>
                <div className="flex justify-end gap-2 pt-2">
                  <button type="button" onClick={() => setModalDemoOpen(false)} className={`${HOME_BUTTON_STYLES.brass} h-9 px-4 text-[12px]`}>
                    Got it
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>
      );

    case 'header-slots':
      return (
        <div className="rounded-2xl border border-[#3D3830]/12 bg-white p-4">
          <div className={`flex gap-3 ${isMobile ? 'flex-col' : 'flex-row items-center justify-between'}`}>
            <div>
              <p className="font-cc-display text-[19px] font-semibold text-[#2D2923]">Moon in the First House</p>
              <p className="text-[12px] text-[#6E665B]">Moon occupies House 1 in Virgo</p>
            </div>
            <div className="flex flex-wrap items-center gap-2 shrink-0">
              <button type="button" className={`${HOME_BUTTON_STYLES.ivory} h-8 px-3 text-[12px]`}>What it means</button>
              <button type="button" className={`${HOME_BUTTON_STYLES.brass} h-8 px-3.5 text-[12px]`}>Ask</button>
              <button type="button" className={`${HOME_BUTTON_STYLES.ivory} h-8 px-3 text-[12px]`}>Search web</button>
            </div>
          </div>
        </div>
      );

    case 'fact-grids':
      return (
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
          {[
            { k: 'SIGN', v: 'Sun in Cancer' },
            { k: 'HOUSE', v: '11th House' },
            { k: 'NAKSHATRA', v: 'Ashlesha' },
            { k: 'DIGNITY', v: 'Friendly' },
            { k: 'CLASSICAL YOGAS', v: 'Budhaditya Yoga, Kahala Yoga (spans full width on mobile)', span: true },
          ].map((item) => (
            <div
              key={item.k}
              className={`rounded-xl border border-[#3D3830]/12 bg-[#FAF7F2] px-3 py-2 ${
                item.span ? 'col-span-2 sm:col-span-4' : ''
              }`}
            >
              <p className="text-[10px] font-semibold uppercase tracking-[0.1em] text-[#8B7355]">{item.k}</p>
              <p className="text-[12.5px] font-semibold text-[#2D2923] mt-0.5">{item.v}</p>
            </div>
          ))}
        </div>
      );

    case 'composer':
      return (
        <div className={`grid gap-3 ${isMobile ? 'grid-cols-1' : 'grid-cols-12'}`}>
          <div className={`${isMobile ? '' : 'col-span-7'} rounded-2xl border border-[#3D3830]/12 bg-[#FAF7F2] p-4 space-y-3`}>
            <div className="flex items-center justify-between gap-2">
              <p className="text-[15px] font-bold text-[#2D2923]">Ask a question</p>
              <div className="flex items-center gap-1.5">
                {['V', 'W', 'T', 'N'].map((ch) => (
                  <span key={ch} className="h-7 w-7 rounded-full cc-glass-orb-light inline-flex items-center justify-center text-[11px] font-bold">
                    {ch}
                  </span>
                ))}
              </div>
            </div>
            <div className="rounded-xl border border-[#3D3830]/12 bg-white p-3 min-h-[104px] flex flex-col justify-between">
              <p className="text-[12.5px] text-[#8B8275]">Ask our Vedic Astrologer about your chart or timing…</p>
              <div className="flex items-center justify-between pt-2">
                <span className="text-[11px] text-[#6E665B]">Active: Aditya</span>
                <button type="button" className={`${HOME_BUTTON_STYLES.brass} h-8 px-3.5 text-[12px]`}>
                  <span>Ask</span>
                  <Send className="h-3 w-3" />
                </button>
              </div>
            </div>
          </div>
          <div className={`${isMobile ? '' : 'col-span-5'} rounded-2xl border border-[#3D3830]/12 bg-white p-4 space-y-2.5`}>
            <HomeSectionHeading title="More guides" rightSlot={<span className="text-[11.5px] font-semibold text-[#6A5736]">Browse all →</span>} />
            <div className="grid grid-cols-2 gap-2">
              {['Career', 'Love', 'Timing', 'Grief'].map((g) => (
                <div key={g} className="rounded-xl border border-[#3D3830]/10 bg-[#FAF7F2] px-3 py-2.5 text-[12px] font-semibold text-[#2D2923]">
                  {g} Guide
                </div>
              ))}
            </div>
          </div>
        </div>
      );

    case 'app-tiles':
      return (
        <div className={`grid gap-2.5 ${isMobile ? 'grid-cols-2' : 'grid-cols-3'}`}>
          {[
            { name: 'Your Time', desc: 'Chapters & horizon', icon: Clock },
            { name: 'Dasha Tracker', desc: 'Vimshottari timelines', icon: Hourglass },
            { name: 'Transit Tracker', desc: 'Live planetary sky', icon: Orbit },
          ].map((a) => {
            const Icon = a.icon;
            return (
              <div key={a.name} className={`${HOME_BUTTON_STYLES.functionalCard} p-3.5 space-y-3`}>
                <div className="flex items-start justify-between">
                  <span className={HOME_BUTTON_STYLES.appGlyphBadge}>
                    <Icon className="h-4 w-4" />
                  </span>
                  <Heart className="h-3.5 w-3.5 text-[#8B8275]" />
                </div>
                <div>
                  <p className="text-[13px] font-bold text-[#2D2923] leading-snug">{a.name}</p>
                  <p className="text-[11.5px] text-[#6E665B] mt-0.5">{a.desc}</p>
                </div>
              </div>
            );
          })}
        </div>
      );

    case 'media-cards':
      return (
        <div className={`grid gap-3 ${isMobile ? 'grid-cols-1' : 'grid-cols-2'}`}>
          <div className="rounded-2xl border border-[#3D3830]/12 bg-white p-3 space-y-2">
            <div className="relative aspect-video rounded-xl overflow-hidden bg-gradient-to-br from-[#1B2027] to-[#2E261E] flex items-center justify-center">
              <Play className="h-8 w-8 text-[#CCBB98]" />
              <div className="absolute top-2 right-2 flex gap-1.5">
                <span className="h-7 w-7 rounded-lg bg-[#1F2229]/75 text-white inline-flex items-center justify-center">
                  <Bookmark className="h-3.5 w-3.5" />
                </span>
                <span className="h-7 w-7 rounded-lg bg-[#7A3E36]/92 text-white inline-flex items-center justify-center">
                  <Heart className="h-3.5 w-3.5 fill-current" />
                </span>
              </div>
              <span className="absolute bottom-2 right-2 rounded bg-black/75 px-1.5 py-0.5 text-[10px] font-mono text-white">8:50</span>
            </div>
            <p className="text-[12.5px] font-bold text-[#2D2923]">Proposed · Full 16:9 Media Card</p>
          </div>
          <div className="rounded-2xl border border-dashed border-[#C46B3B]/45 bg-[#FAF7F2] p-3 flex items-center gap-3">
            <div className="h-14 w-14 shrink-0 rounded-lg bg-[#1B2027] flex items-center justify-center">
              <Play className="h-4 w-4 text-[#CCBB98]" />
            </div>
            <div className="text-[12px] text-[#5C5449]">
              <p className="font-bold text-[#823E1B]">Current Topic Drawer Thumb (UI-005)</p>
              <p>Tiny thumbnail loses video legibility inside open topic preview drawers.</p>
            </div>
          </div>
        </div>
      );

    case 'touch-nav':
      return (
        <div className="rounded-2xl border border-[#3D3830]/12 bg-white p-4 space-y-2.5 text-[12.5px] text-[#5C5449]">
          <div className="flex flex-wrap items-center gap-3">
            <span className="inline-flex items-center justify-center h-6 px-2 rounded border border-[#C46B3B]/40 bg-[#C46B3B]/10 text-[#823E1B] text-[11px]">
              Current 24px target
            </span>
            <span className="text-[#8B8275]">→</span>
            <span className="inline-flex items-center justify-center min-h-[40px] px-3 rounded-lg border border-[#2D6A4F]/35 bg-[#2D6A4F]/10 text-[#1F4E3A] text-[12px] font-semibold">
              Proposed 40px padded hit-box
            </span>
          </div>
          <p>Preserves compact editorial look visually while eliminating accidental mobile mis-taps.</p>
        </div>
      );

    case 'specialised-astro':
      return (
        <div className="cc-obsidian-chamber rounded-2xl p-4 flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className="text-[10px] font-semibold uppercase tracking-[0.14em] text-[#CBB894]">Domain-Exempt Visuals</p>
            <p className="text-[13.5px] font-bold text-[#FAF7F2]">Kundli SVGs · Timing Pies · WarmObsidianTimeline · Tarot Flips</p>
            <p className="text-[12px] text-[#9AA2AC]">Preserved from generic card flattening — audited solely for legibility &amp; overflow.</p>
          </div>
          <span className="cc-glass-orb h-11 w-11 rounded-[12px] inline-flex items-center justify-center text-[#CCBB98]">
            <Orbit className="h-5 w-5" />
          </span>
        </div>
      );

    case 'labs':
      return (
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
          {[
            { href: '/font-lab', title: 'Typography Lab', desc: 'Compare Recoleta & 10 presets live' },
            { href: '/banner-test', title: 'Banner Style Test', desc: 'Inspect editorial hero concepts' },
            { href: '/card-workshop', title: 'Card Design Workshop', desc: 'Life Portrait painterly card tests' },
          ].map((lab) => (
            <a
              key={lab.href}
              href={lab.href}
              target="_blank"
              rel="noreferrer"
              className="rounded-2xl border border-[#3D3830]/12 bg-[#FAF7F2] p-3.5 hover:border-[#8B7355]/45 transition-colors flex flex-col justify-between gap-2"
            >
              <div>
                <p className="text-[13px] font-bold text-[#2D2923] flex items-center justify-between">
                  <span>{lab.title}</span>
                  <ArrowRight className="h-3.5 w-3.5 text-[#8B7355]" />
                </p>
                <p className="text-[11.5px] text-[#6E665B] mt-0.5">{lab.desc}</p>
              </div>
              <span className="font-mono text-[10px] text-[#8B7355]">{lab.href}</span>
            </a>
          ))}
        </div>
      );

    default:
      return null;
  }
};
