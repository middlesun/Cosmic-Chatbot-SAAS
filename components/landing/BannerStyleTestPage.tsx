import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';
import { getSupabaseImageUrl } from '../../lib/supabaseAssets';

const testGlyphImg = getSupabaseImageUrl('test_banner_glyph_style_1796451241489.jpg');
const testBrassGlassImg = getSupabaseImageUrl('test_banner_brass_glass_1796451243878.jpg');

const keeperOverviewImg = getSupabaseImageUrl('banner_concept_overview_v2_1796355933980.jpg');
const keeperInteractionsImg = getSupabaseImageUrl('banner_concept_interactions_1796355319421.jpg');
const keeperTimingImg = getSupabaseImageUrl('banner_concept_timing_v2_1796356674691.jpg');
const keeperExplorationImg = getSupabaseImageUrl('banner_concept_exploration_1796356674698.jpg');

const SAMPLE_COPY = {
  eyebrow: 'CHART INTELLIGENCE',
  headline: 'Trace Dispositor Chains, Cycles & Topological Bridges',
  bridge:
    'Discover which planets quietly lean on others—and which single hinge planets hold multiple life themes together.',
  subtitle:
    'Model the horoscope as a directed dependency network to reveal final dispositors, closed planetary loops, redundant backup paths and true structural bottlenecks.',
};

const BannerCopyBlock: React.FC = () => (
  <div className="relative z-10 px-5 py-6 sm:px-7 sm:py-7 lg:px-9 lg:py-8">
    <div className="space-y-2 max-w-xl md:max-w-[54%] lg:max-w-[50%]">
      <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[#8B7355]">
        {SAMPLE_COPY.eyebrow}
      </p>
      <h2 className="font-cc-display font-semibold tracking-[-0.022em] leading-[1.12] text-[#3D3830] text-xl sm:text-2xl lg:text-[27px] text-balance">
        {SAMPLE_COPY.headline}
      </h2>
      <p className="font-cc-display italic text-[17px] sm:text-[18.5px] leading-[1.35] text-[#6E6254]">
        {SAMPLE_COPY.bridge}
      </p>
      <p className="text-[#5C5449] text-[13px] sm:text-[13.5px] leading-[1.52]">
        {SAMPLE_COPY.subtitle}
      </p>
    </div>
  </div>
);

const CodedObservatorySvgArtwork: React.FC = () => {
  const ticks = Array.from({ length: 72 }, (_, i) => i);
  const radialSectors = Array.from({ length: 12 }, (_, i) => i);

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 overflow-hidden bg-gradient-to-r from-[#FDFBF7] from-[34%] via-[#3A3E45]/70 via-[56%] to-[#141B24] to-[74%]"
    >
      {/* Clean SVG positioned strictly inside the dark right half */}
      <svg
        viewBox="0 0 960 320"
        preserveAspectRatio="xMaxYMid slice"
        className="h-full w-full"
        fill="none"
      >
        <defs>
          <radialGradient id="obsDarkGlow" cx="76%" cy="50%" r="34%">
            <stop offset="0%" stopColor="#263140" stopOpacity="0.95" />
            <stop offset="65%" stopColor="#141B24" stopOpacity="0.98" />
            <stop offset="100%" stopColor="#141B24" stopOpacity="0" />
          </radialGradient>
          <linearGradient id="brassStroke" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#E6C98F" stopOpacity="0.85" />
            <stop offset="50%" stopColor="#B8965A" stopOpacity="0.5" />
            <stop offset="100%" stopColor="#8B7355" stopOpacity="0.28" />
          </linearGradient>
          <linearGradient id="goldNeon" x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" stopColor="#F5D89A" />
            <stop offset="100%" stopColor="#E8BE72" />
          </linearGradient>
          <linearGradient id="cyanNeon" x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" stopColor="#AEE8F5" />
            <stop offset="100%" stopColor="#7FD3E8" />
          </linearGradient>
          <radialGradient id="glassOrb" cx="35%" cy="30%" r="70%">
            <stop offset="0%" stopColor="#465264" stopOpacity="0.85" />
            <stop offset="55%" stopColor="#1E2530" stopOpacity="0.94" />
            <stop offset="100%" stopColor="#11161E" stopOpacity="0.98" />
          </radialGradient>
          <filter id="softGoldGlow" x="-40%" y="-40%" width="180%" height="180%">
            <feGaussianBlur stdDeviation="2.6" result="blur" />
            <feMerge>
              <feMergeNode in="blur" />
              <feMergeNode in="SourceGraphic" />
            </feMerge>
          </filter>
          <filter id="softCyanGlow" x="-40%" y="-40%" width="180%" height="180%">
            <feGaussianBlur stdDeviation="2.6" result="blur" />
            <feMerge>
              <feMergeNode in="blur" />
              <feMergeNode in="SourceGraphic" />
            </feMerge>
          </filter>
          <marker
            id="arrowGold"
            viewBox="0 0 10 10"
            refX="8"
            refY="5"
            markerWidth="5.5"
            markerHeight="5.5"
            orient="auto"
          >
            <path d="M 1 1.5 L 8.5 5 L 1 8.5 z" fill="#F5D89A" />
          </marker>
          <marker
            id="arrowCyan"
            viewBox="0 0 10 10"
            refX="8"
            refY="5"
            markerWidth="5.5"
            markerHeight="5.5"
            orient="auto"
          >
            <path d="M 1 1.5 L 8.5 5 L 1 8.5 z" fill="#AEE8F5" />
          </marker>
        </defs>

        {/* Subtle radial slate ambient backdrop */}
        <rect x="460" y="0" width="500" height="320" fill="url(#obsDarkGlow)" />

        {/* Concentric Rashi Calibration Dial centered at (735, 160) */}
        <g transform="translate(735, 160)">
          <circle r="134" stroke="url(#brassStroke)" strokeWidth="1" strokeOpacity="0.65" />
          <circle r="122" stroke="#B8965A" strokeWidth="0.6" strokeOpacity="0.32" />
          <circle
            r="96"
            stroke="#B8965A"
            strokeWidth="0.6"
            strokeOpacity="0.22"
            strokeDasharray="2 5"
          />
          <circle r="54" stroke="#AEE8F5" strokeWidth="0.5" strokeOpacity="0.16" />

          {/* 72 crisp degree tick marks */}
          {ticks.map((t) => {
            const angle = (t * 5 * Math.PI) / 180;
            const isMajor = t % 6 === 0;
            const r1 = isMajor ? 122 : 128;
            const r2 = 134;
            return (
              <line
                key={t}
                x1={Math.cos(angle) * r1}
                y1={Math.sin(angle) * r1}
                x2={Math.cos(angle) * r2}
                y2={Math.sin(angle) * r2}
                stroke="#D6B77D"
                strokeOpacity={isMajor ? 0.55 : 0.22}
                strokeWidth={isMajor ? 0.9 : 0.5}
              />
            );
          })}

          {/* 12 quiet Rashi sector lines */}
          {radialSectors.map((s) => {
            const angle = (s * 30 * Math.PI) / 180;
            return (
              <line
                key={s}
                x1={Math.cos(angle) * 96}
                y1={Math.sin(angle) * 96}
                x2={Math.cos(angle) * 122}
                y2={Math.sin(angle) * 122}
                stroke="#B8965A"
                strokeOpacity="0.2"
                strokeWidth="0.6"
              />
            );
          })}

          {/* Authentic North Indian Square Diamond Kundali (subtly engraved) */}
          <g stroke="#B8965A" strokeOpacity="0.24" strokeWidth="0.8">
            <rect x="-86" y="-86" width="172" height="172" />
            <line x1="-86" y1="-86" x2="86" y2="86" />
            <line x1="86" y1="-86" x2="-86" y2="86" />
            <polygon points="0,-86 86,0 0,86 -86,0" />
          </g>
        </g>

        {/* Directed Dispositor Dependency Edges */}
        {/* Closed warm-gold loop: Venus (612, 88) -> Mars (612, 232) -> Saturn (720, 160) -> Venus */}
        <g filter="url(#softGoldGlow)">
          <line
            x1="612"
            y1="115"
            x2="612"
            y2="203"
            stroke="url(#goldNeon)"
            strokeWidth="1.5"
            markerEnd="url(#arrowGold)"
          />
          <line
            x1="635"
            y1="217"
            x2="694"
            y2="177"
            stroke="url(#goldNeon)"
            strokeWidth="1.5"
            markerEnd="url(#arrowGold)"
          />
          <line
            x1="694"
            y1="143"
            x2="635"
            y2="103"
            stroke="url(#goldNeon)"
            strokeWidth="1.5"
            markerEnd="url(#arrowGold)"
          />
        </g>

        {/* Downstream cool-cyan chain: Saturn (720, 160) -> Jupiter (818, 122) -> Sun (894, 188) */}
        <g filter="url(#softCyanGlow)">
          <line
            x1="749"
            y1="149"
            x2="792"
            y2="132"
            stroke="url(#cyanNeon)"
            strokeWidth="1.5"
            markerEnd="url(#arrowCyan)"
          />
          <line
            x1="839"
            y1="140"
            x2="872"
            y2="169"
            stroke="url(#cyanNeon)"
            strokeWidth="1.5"
            markerEnd="url(#arrowCyan)"
          />
        </g>

        {/* Planetary Glass Nodes */}
        {/* Venus */}
        <g transform="translate(612, 88)">
          <circle r="24" fill="url(#glassOrb)" stroke="#E6C98F" strokeOpacity="0.65" strokeWidth="1" />
          <text
            textAnchor="middle"
            dominantBaseline="central"
            fill="#F5D89A"
            fontSize="20"
            className="font-cc-display"
          >
            {'\u2640\uFE0E'}
          </text>
        </g>

        {/* Mars */}
        <g transform="translate(612, 232)">
          <circle r="24" fill="url(#glassOrb)" stroke="#E6C98F" strokeOpacity="0.65" strokeWidth="1" />
          <text
            textAnchor="middle"
            dominantBaseline="central"
            fill="#F5D89A"
            fontSize="20"
            className="font-cc-display"
          >
            {'\u2642\uFE0E'}
          </text>
        </g>

        {/* Pivotal Bridge Hinge: Saturn (dual-lit halo) */}
        <g transform="translate(720, 160)">
          <circle
            r="35"
            stroke="#F5D89A"
            strokeOpacity="0.45"
            strokeWidth="0.9"
            strokeDasharray="110 110"
            strokeDashoffset="55"
          />
          <circle
            r="35"
            stroke="#AEE8F5"
            strokeOpacity="0.55"
            strokeWidth="0.9"
            strokeDasharray="110 110"
            strokeDashoffset="-55"
          />
          <circle r="28" fill="url(#glassOrb)" stroke="#F5D89A" strokeOpacity="0.85" strokeWidth="1.2" />
          <text
            textAnchor="middle"
            dominantBaseline="central"
            fill="#F4EFE6"
            fontSize="23"
            className="font-cc-display"
          >
            {'\u2644\uFE0E'}
          </text>
        </g>

        {/* Jupiter */}
        <g transform="translate(818, 122)">
          <circle r="23" fill="url(#glassOrb)" stroke="#AEE8F5" strokeOpacity="0.65" strokeWidth="1" />
          <text
            textAnchor="middle"
            dominantBaseline="central"
            fill="#E6C98F"
            fontSize="20"
            className="font-cc-display"
          >
            {'\u2643\uFE0E'}
          </text>
        </g>

        {/* Sun */}
        <g transform="translate(894, 188)">
          <circle r="22" fill="url(#glassOrb)" stroke="#AEE8F5" strokeOpacity="0.55" strokeWidth="1" />
          <text
            textAnchor="middle"
            dominantBaseline="central"
            fill="#E6C98F"
            fontSize="19"
            className="font-cc-display"
          >
            {'\u2609\uFE0E'}
          </text>
        </g>
      </svg>

      {/* Same horizontal scrim as real showcase banners */}
      <div className="absolute inset-0 bg-gradient-to-r from-[#FDFBF7] via-[#FDFBF7]/92 sm:via-[#FDFBF7]/75 md:via-[#FDFBF7]/38 to-transparent" />
    </div>
  );
};

const BannerStyleTestPage: React.FC = () => {
  return (
    <div className="min-h-screen bg-[#FAF7F2] text-[#3D3830] py-10 px-4 sm:px-6 lg:px-10">
      <div className="mx-auto max-w-5xl space-y-10">
        {/* Top bar */}
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#3D3830]/12 pb-5">
          <div className="space-y-1">
            <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[#8B7355]">
              VISUAL DIRECTION TEST · ONE TAB ONLY
            </p>
            <h1 className="font-cc-display text-3xl sm:text-4xl font-semibold tracking-[-0.02em] text-[#3D3830]">
              Structural Dependencies — 3 Styles Compared
            </h1>
            <p className="text-sm text-[#5C5449]">
              Your live landing page has not been changed. Compare all three at exact showcase banner scale and pick the direction that feels most true to CosmicCouncil.
            </p>
          </div>
          <Link
            to="/"
            className="inline-flex items-center gap-2 rounded-full border border-[#3D3830]/15 bg-[#FDFBF7] px-4 py-2 text-xs font-semibold text-[#3D3830] hover:bg-[#EAE3D7] transition-colors"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            <span>Back to Home</span>
          </Link>
        </div>

        {/* Option 1: Smoked-Glass Glyph Diagram */}
        <section className="space-y-3">
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <h2 className="text-sm font-bold text-[#3D3830]">
              Test 1 — Smoked-Glass Glyph Style (AI 3D)
            </h2>
            <p className="text-xs text-[#8B8275]">
              Matches your approved Planetary Interactions banner · crisp symbols, instant meaning
            </p>
          </div>
          <div className="relative overflow-hidden rounded-3xl border border-[#3D3830]/12 bg-[#FDFBF7] shadow-[0_18px_48px_-32px_rgba(61,56,48,0.22)]">
            <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden">
              <img
                src={testGlyphImg}
                alt="Smoked-glass planetary glyph dependency graph"
                referrerPolicy="no-referrer"
                className="h-full w-full object-cover object-right"
              />
              <div className="absolute inset-0 bg-gradient-to-r from-[#FDFBF7] via-[#FDFBF7]/92 sm:via-[#FDFBF7]/78 md:via-[#FDFBF7]/45 to-transparent" />
            </div>
            <BannerCopyBlock />
          </div>
        </section>

        {/* Option 2: Flat Brass Wheel + Glass Overlay */}
        <section className="space-y-3">
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <h2 className="text-sm font-bold text-[#3D3830]">
              Test 2 — Brass Wheel + Glass Overlay Style (AI 3D)
            </h2>
            <p className="text-xs text-[#8B8275]">
              Matches your approved Timing Intelligence &amp; Overview banners · tactile watchmaking calm
            </p>
          </div>
          <div className="relative overflow-hidden rounded-3xl border border-[#3D3830]/12 bg-[#FDFBF7] shadow-[0_18px_48px_-32px_rgba(61,56,48,0.22)]">
            <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden">
              <img
                src={testBrassGlassImg}
                alt="Engraved brass zodiac dial with clear optical glass dependency overlay"
                referrerPolicy="no-referrer"
                className="h-full w-full object-cover object-right"
              />
              <div className="absolute inset-0 bg-gradient-to-r from-[#FDFBF7] via-[#FDFBF7]/92 sm:via-[#FDFBF7]/78 md:via-[#FDFBF7]/45 to-transparent" />
            </div>
            <BannerCopyBlock />
          </div>
        </section>

        {/* Option 3: Coded Observatory SVG Diagram */}
        <section className="space-y-3">
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <h2 className="text-sm font-bold text-[#3D3830]">
              Test 3 — Coded Observatory Vector Diagram (SVG)
            </h2>
            <p className="text-xs text-[#8B8275]">
              Zero AI rendering · exact North Indian Kundali + true Graha glyphs · razor-sharp on any screen
            </p>
          </div>
          <div className="relative overflow-hidden rounded-3xl border border-[#3D3830]/12 bg-[#FDFBF7] shadow-[0_18px_48px_-32px_rgba(61,56,48,0.22)]">
            <CodedObservatorySvgArtwork />
            <BannerCopyBlock />
          </div>
        </section>

        {/* Quick Reference: Existing Keepers */}
        <section className="pt-6 border-t border-[#3D3830]/12 space-y-3">
          <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[#8B8275]">
            REFERENCE — YOUR APPROVED KEEPERS FOR SIDE-BY-SIDE HARMONY
          </p>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            {[
              { label: 'Overview', img: keeperOverviewImg },
              { label: 'Planetary Interactions', img: keeperInteractionsImg },
              { label: 'Timing Intelligence', img: keeperTimingImg },
              { label: 'Analytical Exploration', img: keeperExplorationImg },
            ].map((k) => (
              <div
                key={k.label}
                className="overflow-hidden rounded-2xl border border-[#3D3830]/12 bg-[#141B24]"
              >
                <img
                  src={k.img}
                  alt={k.label}
                  referrerPolicy="no-referrer"
                  className="h-24 w-full object-cover object-right"
                />
                <p className="bg-[#FDFBF7] px-3 py-1.5 text-[11px] font-semibold text-[#5C5449] truncate">
                  {k.label}
                </p>
              </div>
            ))}
          </div>
        </section>
      </div>
    </div>
  );
};

export default BannerStyleTestPage;
