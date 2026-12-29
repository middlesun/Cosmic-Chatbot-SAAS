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
  Send,
  Sparkles,
  Star,
} from 'lucide-react';
import { HOME_BUTTON_STYLES, HomeOverlayTile, HomeSectionHeading } from '../app/home/HomeVisualPrimitives';
import { ObsidianBrassTextPlate } from '../app/lifePortrait/ExplorationPainterlyCard';
import { HOME_BIRTH_CHART_FLAGSHIPS } from '../app/home/homeConfig';
import { InputSurface, SegmentedControl } from '../app/ui/primitives';

const SWATCHES = [
  { name: 'Obsidian', hex: '#101518', role: 'Chambers & dark nav', text: 'text-[#ECE7DE]' },
  { name: 'Elevated Obsidian', hex: '#1B2027', role: 'Dark elevated controls', text: 'text-[#ECE7DE]' },
  { name: 'Satin Gold', hex: '#CCBB98', role: 'Primary / selected state', text: 'text-[#111418]' },
  { name: 'Warm Ivory', hex: '#FAF7F2', role: 'Application canvas', text: 'text-[#2D2923]', border: true },
  { name: 'Recessed Ivory', hex: '#EFEAE0', role: 'Tracks & light wells', text: 'text-[#2D2923]', border: true },
  { name: 'Soft Ink', hex: '#2D2923', role: 'Primary light text', text: 'text-[#FAF7F2]' },
];

const ORB_ITEMS = [
  { label: 'Your Time', icon: Clock },
  { label: 'Time Tracker', icon: Calendar },
  { label: 'Dasha Tracker', icon: Hourglass },
  { label: 'Transit Tracker', icon: Orbit },
];

/**
 * Compact Living Visual Reference for CosmicCouncil's Unified Visual Language.
 * Lives inside Admin (/app/admin/design-system) so tokens, Soft Glass orbs,
 * buttons, cards, and form states can be evaluated centrally.
 */
export const AdminDesignSystemReference: React.FC = () => {
  const [segmentValue, setSegmentValue] = useState<'all' | 'light' | 'dark'>('all');
  const [sampleWatchLater, setSampleWatchLater] = useState(false);
  const [sampleFav, setSampleFav] = useState(true);
  const [accentDemo, setAccentDemo] = useState<'gold' | 'emerald' | 'indigo'>('gold');

  const accentStyles: Record<typeof accentDemo, React.CSSProperties> = {
    gold: {
      ['--cc-exp-accent' as string]: '#CCBB98',
      ['--cc-exp-accent-soft' as string]: 'rgba(204,187,152,0.18)',
      ['--cc-exp-border' as string]: 'rgba(204,187,152,0.34)',
    },
    emerald: {
      ['--cc-exp-accent' as string]: '#5BA383',
      ['--cc-exp-accent-soft' as string]: 'rgba(91,163,131,0.22)',
      ['--cc-exp-border' as string]: 'rgba(91,163,131,0.38)',
    },
    indigo: {
      ['--cc-exp-accent' as string]: '#89A4D8',
      ['--cc-exp-accent-soft' as string]: 'rgba(137,164,216,0.22)',
      ['--cc-exp-border' as string]: 'rgba(137,164,216,0.38)',
    },
  };

  const sampleArtwork = HOME_BIRTH_CHART_FLAGSHIPS[1]?.imageUrl || '';

  return (
    <div className="space-y-6 pb-10 font-sans">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 border-b border-[#3D3830]/12 pb-4">
        <div className="space-y-1">
          <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[#8B7355]">
            Design Governance · Contemporary Royal
          </p>
          <h2 className="text-[22px] sm:text-[26px] font-bold tracking-[-0.025em] text-[#2D2923]">
            Unified Visual Language Reference
          </h2>
          <p className="text-[13px] text-[#5C5449] max-w-2xl">
            Canonical reference extracted verbatim from the sidebar (<code className="text-[11.5px] bg-[#EFEAE0] px-1.5 py-0.5 rounded">cc-brass-pill</code>, <code className="text-[11.5px] bg-[#EFEAE0] px-1.5 py-0.5 rounded">cc-glass-orb</code>) and Dasha Explorer (<code className="text-[11.5px] bg-[#EFEAE0] px-1.5 py-0.5 rounded">cc-smoked-glass-btn</code>).
          </p>
        </div>
        <SegmentedControl
          ariaLabel="Filter surface showcase"
          size="sm"
          value={segmentValue}
          onChange={setSegmentValue}
          options={[
            { value: 'all', label: 'All' },
            { value: 'light', label: 'Ivory' },
            { value: 'dark', label: 'Obsidian' },
          ]}
        />
      </div>

      {/* 1. Foundational Palette */}
      <section className="space-y-2.5">
        <HomeSectionHeading title="Colour & surface tokens" />
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2.5">
          {SWATCHES.map((s) => (
            <div
              key={s.name}
              className={`rounded-2xl p-3.5 flex flex-col justify-between min-h-[94px] ${s.text} ${
                s.border ? 'border border-[#3D3830]/14' : ''
              }`}
              style={{ backgroundColor: s.hex }}
            >
              <p className="text-[12.5px] font-bold leading-tight">{s.name}</p>
              <div className="space-y-0.5">
                <p className="font-mono text-[10.5px] opacity-80">{s.hex}</p>
                <p className="text-[10px] opacity-70 leading-tight">{s.role}</p>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* 2. Button Hierarchy */}
      <section className="space-y-2.5">
        <HomeSectionHeading title="Definitive button hierarchy" />
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-3.5">
          {segmentValue !== 'dark' && (
            <div className="rounded-2xl border border-[#3D3830]/12 bg-[#FAF7F2] p-4 space-y-3.5">
              <p className="text-[10.5px] font-semibold uppercase tracking-[0.14em] text-[#8B7355]">
                Light Surfaces (Ivory)
              </p>
              <div className="space-y-3 divide-y divide-[#3D3830]/10">
                <div className="flex items-center justify-between gap-3 pt-1">
                  <div>
                    <p className="text-[13px] font-bold text-[#2D2923]">Primary action</p>
                    <p className="text-[11px] text-[#6E665B]">Signature Satin Gold (.cc-brass-pill)</p>
                  </div>
                  <button type="button" className={`${HOME_BUTTON_STYLES.brass} h-8 px-3.5 text-[12px]`}>
                    <span>Ask</span>
                    <Send className="h-3 w-3" />
                  </button>
                </div>
                <div className="flex items-center justify-between gap-3 pt-3">
                  <div>
                    <p className="text-[13px] font-bold text-[#2D2923]">Secondary action</p>
                    <p className="text-[11px] text-[#6E665B]">Quiet Obsidian (.cc-obsidian-btn)</p>
                  </div>
                  <button type="button" className={`${HOME_BUTTON_STYLES.obsidian} h-8 px-3 text-[12px]`}>
                    <span>Open Chat</span>
                    <ArrowRight className="h-3 w-3 text-[#CCBB98]" />
                  </button>
                </div>
                <div className="flex items-center justify-between gap-3 pt-3">
                  <div>
                    <p className="text-[13px] font-bold text-[#2D2923]">Utility control</p>
                    <p className="text-[11px] text-[#6E665B]">Soft Ivory (.cc-utility-pill)</p>
                  </div>
                  <button type="button" className={`${HOME_BUTTON_STYLES.ivory} h-8 px-3 text-[12px]`}>
                    <Hourglass className="h-3.5 w-3.5 text-[#8B7355]" />
                    <span>Dasha Tracker</span>
                  </button>
                </div>
                <div className="flex items-center justify-between gap-3 pt-3">
                  <div>
                    <p className="text-[13px] font-bold text-[#2D2923]">Section navigation</p>
                    <p className="text-[11px] text-[#6E665B]">Quiet text + arrow (no button shell)</p>
                  </div>
                  <span className="inline-flex items-center gap-1 text-[12.5px] font-semibold text-[#6A5736]">
                    Explore all <ArrowRight className="h-3.5 w-3.5" />
                  </span>
                </div>
                <div className="flex items-center justify-between gap-3 pt-3">
                  <div>
                    <p className="text-[13px] font-bold text-[#2D2923]">Disabled state</p>
                    <p className="text-[11px] text-[#6E665B]">Reduced opacity, no hover shift</p>
                  </div>
                  <button type="button" disabled className={`${HOME_BUTTON_STYLES.brass} h-8 px-3.5 text-[12px] opacity-50 cursor-not-allowed`}>
                    Unavailable
                  </button>
                </div>
              </div>
            </div>
          )}

          {segmentValue !== 'light' && (
            <div className="cc-obsidian-chamber rounded-2xl p-4 space-y-3.5">
              <p className="text-[10.5px] font-semibold uppercase tracking-[0.14em] text-[#CBB894]">
                Dark Surfaces (Obsidian &amp; Artwork)
              </p>
              <div className="space-y-3 divide-y divide-white/10">
                <div className="flex items-center justify-between gap-3 pt-1">
                  <div>
                    <p className="text-[13px] font-bold text-[#FAF7F2]">Primary action</p>
                    <p className="text-[11px] text-[#9AA2AC]">Same Satin Gold (.cc-brass-pill)</p>
                  </div>
                  <button type="button" className={`${HOME_BUTTON_STYLES.brass} h-9 px-4 text-[12px]`}>
                    <span>Explore Life Chapters</span>
                  </button>
                </div>
                <div className="flex items-center justify-between gap-3 pt-3">
                  <div>
                    <p className="text-[13px] font-bold text-[#FAF7F2]">Secondary action</p>
                    <p className="text-[11px] text-[#9AA2AC]">Smoked Glass (.cc-smoked-glass-btn)</p>
                  </div>
                  <button type="button" className={`${HOME_BUTTON_STYLES.obsidianGlass} h-9 px-4 text-[12px]`}>
                    <MessageSquare className="h-3.5 w-3.5 text-[#CCBB98]" />
                    <span>Ask Council</span>
                  </button>
                </div>
                <div className="flex items-center justify-between gap-3 pt-3">
                  <div>
                    <p className="text-[13px] font-bold text-[#FAF7F2]">Video overlay chips</p>
                    <p className="text-[11px] text-[#9AA2AC]">DiscoverVideosPage Bookmark / Heart</p>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => setSampleWatchLater((v) => !v)}
                      aria-label="Toggle Watch Later demo"
                      className={`h-7 w-7 inline-flex items-center justify-center rounded-lg backdrop-blur-xs transition-colors cursor-pointer ${
                        sampleWatchLater ? 'bg-[#2D6A4F]/90 text-white' : 'bg-[#1F2229]/70 text-[#FAF7F2] hover:bg-[#1F2229]/90'
                      }`}
                    >
                      {sampleWatchLater ? <Check className="h-3.5 w-3.5" /> : <Bookmark className="h-3.5 w-3.5" />}
                    </button>
                    <button
                      type="button"
                      onClick={() => setSampleFav((v) => !v)}
                      aria-label="Toggle Favourite demo"
                      className={`h-7 w-7 inline-flex items-center justify-center rounded-lg backdrop-blur-xs transition-colors cursor-pointer ${
                        sampleFav ? 'bg-[#7A3E36]/92 text-white' : 'bg-[#1F2229]/70 text-[#FAF7F2] hover:bg-[#1F2229]/90'
                      }`}
                    >
                      <Heart className={`h-3.5 w-3.5 ${sampleFav ? 'fill-current' : ''}`} />
                    </button>
                  </div>
                </div>
                <div className="flex items-center justify-between gap-3 pt-3">
                  <div>
                    <p className="text-[13px] font-bold text-[#FAF7F2]">Dark text navigation</p>
                    <p className="text-[11px] text-[#9AA2AC]">Muted champagne ink + arrow</p>
                  </div>
                  <span className="inline-flex items-center gap-1 text-[12.5px] font-semibold text-[#CCBB98]">
                    Manage charts <ArrowRight className="h-3.5 w-3.5" />
                  </span>
                </div>
              </div>
            </div>
          )}
        </div>
      </section>

      {/* 3. Signature Soft Glass Icon Material */}
      <section className="space-y-2.5">
        <HomeSectionHeading
          title="Soft Glass iconography"
          rightSlot={
            <div className="flex items-center gap-1">
              {(['gold', 'emerald', 'indigo'] as const).map((theme) => (
                <button
                  key={theme}
                  type="button"
                  onClick={() => setAccentDemo(theme)}
                  className={`h-6 px-2 rounded-full text-[10.5px] font-semibold capitalize cursor-pointer transition-colors ${
                    accentDemo === theme
                      ? 'bg-[#1B2027] text-[#FAF7F2]'
                      : 'bg-[#EFEAE0] text-[#5C5449] hover:text-[#2D2923]'
                  }`}
                >
                  {theme}
                </button>
              ))}
            </div>
          }
        />
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-3.5">
          {segmentValue !== 'light' && (
            <div className="cc-obsidian-chamber rounded-2xl p-4 space-y-3" style={accentStyles[accentDemo]}>
              <p className="text-[10.5px] font-semibold uppercase tracking-[0.14em] text-[#CBB894]">
                Obsidian · .cc-glass-orb &amp; theme-adaptive .cc-glass-orb-accent
              </p>
              <div className="grid grid-cols-4 gap-2">
                {ORB_ITEMS.map((item) => {
                  const Icon = item.icon;
                  return (
                    <div key={item.label} className="flex flex-col items-center gap-2 py-2">
                      <span
                        className={`${accentDemo === 'gold' ? 'cc-glass-orb' : 'cc-glass-orb-accent'} flex h-10 w-10 items-center justify-center rounded-[11px]`}
                        style={{ color: accentDemo === 'gold' ? '#CBB894' : 'var(--cc-exp-accent)' }}
                      >
                        <Icon className="h-4 w-4" />
                      </span>
                      <span className="text-[11px] font-medium text-[#ECE7DE] text-center">{item.label}</span>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {segmentValue !== 'dark' && (
            <div className="rounded-2xl border border-[#3D3830]/12 bg-[#FAF7F2] p-4 space-y-3">
              <p className="text-[10.5px] font-semibold uppercase tracking-[0.14em] text-[#8B7355]">
                Light Surface Equivalent · .cc-glass-orb-light
              </p>
              <div className="grid grid-cols-4 gap-2">
                {ORB_ITEMS.map((item) => {
                  const Icon = item.icon;
                  return (
                    <div key={item.label} className="flex flex-col items-center gap-2 py-2">
                      <span className="cc-glass-orb-light flex h-10 w-10 items-center justify-center rounded-[11px]">
                        <Icon className="h-4 w-4" />
                      </span>
                      <span className="text-[11px] font-medium text-[#3D3830] text-center">{item.label}</span>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      </section>

      {/* 4. Three Fundamental Card Families */}
      <section className="space-y-2.5">
        <HomeSectionHeading title="Three card families" />
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3.5">
          {/* Family 1: Functional Card */}
          <div className={`${HOME_BUTTON_STYLES.functionalCard} p-4 flex flex-col justify-between gap-4`}>
            <div className="flex items-start justify-between">
              <span className={HOME_BUTTON_STYLES.appGlyphBadge}>
                <Sparkles className="h-4 w-4" />
              </span>
              <span className="text-[#B8A680]">
                <Star className="h-3.5 w-3.5 fill-current" />
              </span>
            </div>
            <div className="space-y-0.5">
              <p className="text-[14px] font-bold text-[#2D2923]">Functional Card</p>
              <p className="text-[12px] text-[#6E665B]">
                Warm ivory, quiet hairline border, Soft Glass icon top-left. Used for Apps, Guides &amp; threads.
              </p>
            </div>
          </div>

          {/* Family 2: Immersive Artwork Card */}
          <HomeOverlayTile
            imageUrl={sampleArtwork}
            title="Immersive Card"
            subtitle="Full-bleed artwork + restrained radial scrim"
            aspectClassName="aspect-[4/3]"
          />

          {/* Family 3: Signature Obsidian & Gold Knowledge Plate */}
          <div className="group relative aspect-[4/3] overflow-hidden rounded-2xl border border-[#3D3830]/14 bg-[#0E1114]">
            <ObsidianBrassTextPlate label="Moon in Hasta" fontClassName="font-sans" allowWrap showPlayHint />
          </div>
        </div>
      </section>

      {/* 5. Typography & Form Input Discipline */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-3.5">
        <div className="lg:col-span-7 rounded-2xl border border-[#3D3830]/12 bg-[#FFFFFF] p-4 space-y-2.5 divide-y divide-[#3D3830]/8">
          <p className="text-[10.5px] font-semibold uppercase tracking-[0.14em] text-[#8B7355]">
            Plus Jakarta Sans Typographic Scale
          </p>
          <div className="pt-2">
            <p className="text-[10.5px] text-[#6E665B]">Page heading · 28–32px · 700</p>
            <p className="text-[28px] font-bold tracking-[-0.025em] text-[#2D2923] leading-tight">Understand your time</p>
          </div>
          <div className="pt-2">
            <p className="text-[10.5px] text-[#6E665B]">Section heading · 16px mobile / 20px desktop · 700</p>
            <p className="text-[20px] font-bold tracking-[-0.022em] text-[#2D2923]">Learn more about yourself</p>
          </div>
          <div className="pt-2">
            <p className="text-[10.5px] text-[#6E665B]">Card title · 13–14px · 650–700</p>
            <p className="text-[14px] font-bold text-[#2D2923]">Moon in Taurus</p>
          </div>
          <div className="pt-2">
            <p className="text-[10.5px] text-[#6E665B]">Supporting / metadata · 11–13px · 400–500</p>
            <p className="text-[12.5px] text-[#5C5449]">Explore the Moon&apos;s placement · <span className="text-[#6E665B]">Rohini Pada 2 · 7th House</span></p>
          </div>
        </div>

        <div className="lg:col-span-5 rounded-2xl border border-[#3D3830]/12 bg-[#FFFFFF] p-4 space-y-3">
          <p className="text-[10.5px] font-semibold uppercase tracking-[0.14em] text-[#8B7355]">
            Inputs &amp; Focus Discipline
          </p>
          <InputSurface>
            <input
              type="text"
              placeholder="Ask about your chart or timing..."
              className="w-full bg-transparent text-[13.5px] text-[#2D2923] placeholder:text-[#6E665B]/80 focus:outline-none"
            />
          </InputSurface>
          <div className="space-y-1 text-[11.5px] text-[#5C5449]">
            <p><strong className="text-[#2D2923]">Radius ladder:</strong> 24px chambers · 16px cards · 11px icon orbs · 12px inputs · full pills for actions.</p>
            <p><strong className="text-[#2D2923]">Shape grammar:</strong> Circles = Chat Guides. Rounded squares = Apps &amp; Soft Glass orbs.</p>
            <p><strong className="text-[#2D2923]">Mobile cadence:</strong> 16px section headings · 10px below headings · 20px section gaps · full-width tracker controls.</p>
          </div>
        </div>
      </section>
    </div>
  );
};

export default AdminDesignSystemReference;
