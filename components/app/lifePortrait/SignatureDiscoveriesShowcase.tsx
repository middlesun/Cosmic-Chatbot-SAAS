import React from 'react';
import { ArrowRight, BookOpen } from 'lucide-react';
import type {
  LifePortraitDomainKey,
  LifePortraitSignatureDiscovery,
} from '../../../lib/lifePortraitTypes';
import LifePortraitIllustration from './LifePortraitIllustration';
import {
  formatHouseOrdinals,
  getDiscoveryDualTitle,
} from './lifePortraitFormatters';

interface SignatureDiscoveriesShowcaseProps {
  discoveries: LifePortraitSignatureDiscovery[];
  onSelectDiscovery: (discovery: LifePortraitSignatureDiscovery) => void;
  onJumpToDomain: (domainKey: LifePortraitDomainKey) => void;
}

export const SignatureDiscoveriesShowcase: React.FC<SignatureDiscoveriesShowcaseProps> = ({
  discoveries,
  onSelectDiscovery,
  onJumpToDomain,
}) => {
  if (discoveries.length === 0) return null;

  const [leadDiscovery, ...secondaryDiscoveries] = discoveries;
  const visibleSecondary = secondaryDiscoveries;
  const leadDual = getDiscoveryDualTitle(leadDiscovery);

  return (
    <section
      aria-labelledby="lp-signature-heading"
      className="space-y-6"
    >
      {/* Editorial Section Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 border-b border-[#3D3830]/12 pb-4">
        <div className="space-y-1">
          <p className="text-[11px] font-medium uppercase tracking-[0.14em] text-[#8B8275]">
            Signature Discoveries
          </p>
          <h2
            id="lp-signature-heading"
            className="font-cc-display text-2xl sm:text-[28px] font-semibold text-[#3D3830] tracking-[-0.015em] leading-tight"
          >
            What stands out unmistakably in this birth chart
          </h2>
        </div>
        <p className="text-xs sm:text-[13px] text-[#5C5449] max-w-md leading-relaxed">
          Identified deterministically from planetary placements, Navamsa dignities, and classical yogas before any interpretation begins.
        </p>
      </div>

      {/* Lead Story Card — Dominant Architectural Anchor */}
      <article className="group relative overflow-hidden rounded-2xl border border-[#3D3830]/15 bg-[#25221E] text-[#F4EFE6]">
        <LifePortraitIllustration
          planetAnchor={leadDiscovery.planetAnchor}
          domainKey={leadDiscovery.domainKey}
          discoveryCategory={leadDiscovery.category}
          illustrationKey={leadDiscovery.illustrationKey}
          variant="hero"
          className="absolute inset-0 h-full w-full"
        />

        <div className="relative z-10 grid grid-cols-1 lg:grid-cols-12 gap-6 p-6 sm:p-8 lg:p-10 items-end">
          <div className="lg:col-span-8 space-y-4">
            <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs text-[#D5C9B6]">
              <span>01 · Lead Discovery</span>
              <span aria-hidden="true">·</span>
              <span>{leadDiscovery.categoryLabel}</span>
              <span aria-hidden="true">·</span>
              <span>{leadDiscovery.domainTitle}</span>
            </div>

            <h3 className="font-cc-editorial text-2xl sm:text-3xl lg:text-[34px] font-semibold text-[#FAF7F2] leading-[1.16] tracking-[-0.015em] max-w-2xl">
              {leadDual.editorialTitle}
            </h3>

            <p className="text-xs sm:text-[13px] text-[#D8BE90] font-medium tracking-[0.01em]">
              {leadDual.astrologicalSubtitle}
            </p>

            <p className="text-sm sm:text-[15px] text-[#E8E1D5] leading-[1.68] max-w-2xl">
              {formatHouseOrdinals(leadDiscovery.hook, { expandShortH: true })}
            </p>

            {/* Support vs. Constraint quiet two-column note */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2 border-t border-white/12 max-w-2xl">
              <div className="space-y-1">
                <p className="text-[11px] font-semibold uppercase tracking-[0.1em] text-[#9ED3B6]">
                  Primary Support
                </p>
                <p className="text-xs text-[#E4DDD0] leading-relaxed">
                  {leadDiscovery.supportHint}
                </p>
              </div>
              <div className="space-y-1">
                <p className="text-[11px] font-semibold uppercase tracking-[0.1em] text-[#E6AE9F]">
                  Where Discipline Counts
                </p>
                <p className="text-xs text-[#E4DDD0] leading-relaxed">
                  {leadDiscovery.constraintHint}
                </p>
              </div>
            </div>
          </div>

          <div className="lg:col-span-4 flex flex-col sm:flex-row lg:flex-col items-start lg:items-end justify-end gap-3">
            <button
              type="button"
              onClick={() => onSelectDiscovery(leadDiscovery)}
              className="inline-flex items-center gap-2.5 min-h-[44px] px-5 py-2.5 rounded-xl bg-[#FAF7F2] text-[#3D3830] hover:bg-[#EFE8DB] text-sm font-semibold transition-colors whitespace-nowrap cursor-pointer"
            >
              <BookOpen className="h-4 w-4 text-[#8B6A37]" />
              <span>{leadDiscovery.isUnlocked ? 'Read Full Essay' : 'Explore Discovery'}</span>
              <ArrowRight className="h-4 w-4" />
            </button>

            <button
              type="button"
              onClick={() => onJumpToDomain(leadDiscovery.domainKey)}
              className="text-xs font-medium text-[#D5C9B6] hover:text-[#FAF7F2] underline underline-offset-4 decoration-[#B8965A]/60 py-1.5 cursor-pointer transition-colors"
            >
              Open {leadDiscovery.domainTitle}
            </button>
          </div>
        </div>
      </article>

      {/* Secondary Discoveries Curated Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4 sm:gap-5">
        {visibleSecondary.map((item) => {
          const indexLabel = String(item.prominenceRank).padStart(2, '0');
          return (
            <article
              key={item.id}
              className="flex flex-col justify-between rounded-2xl border border-[#3D3830]/12 bg-[#FDFBF7] overflow-hidden transition-colors hover:border-[#B8965A]/55"
            >
              <div>
                {/* Compact Atmospheric Plate Strip */}
                <div className="relative h-24 w-full overflow-hidden border-b border-[#3D3830]/10">
                  <LifePortraitIllustration
                    planetAnchor={item.planetAnchor}
                    domainKey={item.domainKey}
                    discoveryCategory={item.category}
                    illustrationKey={item.illustrationKey}
                    variant="plate"
                    className="h-full w-full"
                  />
                  <div className="relative z-10 flex h-full flex-col justify-between p-4">
                    <div className="flex items-center justify-between gap-2 text-[11px] text-[#D8CEBE]">
                      <span className="truncate">
                        {indexLabel} · {item.categoryLabel}
                      </span>
                      <span className="shrink-0 text-[#E3C893]">
                        {item.isUnlocked ? 'In Library' : 'Mapped'}
                      </span>
                    </div>
                    <p className="text-xs font-medium text-[#F4EFE6] truncate">
                      {formatHouseOrdinals(item.astrologicalSignature, { expandShortH: true })}
                    </p>
                  </div>
                </div>

                {/* Essay Lead Copy */}
                <div className="p-5 space-y-2.5">
                  <p className="text-[11px] font-medium uppercase tracking-[0.11em] text-[#8B8275]">
                    {item.domainTitle}
                  </p>
                  <h3 className="font-cc-editorial text-xl font-semibold text-[#3D3830] leading-snug">
                    {getDiscoveryDualTitle(item).editorialTitle}
                  </h3>
                  <p className="text-[13.5px] text-[#5C5449] leading-[1.6]">
                    {formatHouseOrdinals(item.hook, { expandShortH: true })}
                  </p>
                </div>
              </div>

              {/* Action Footer */}
              <div className="px-5 py-3.5 border-t border-[#3D3830]/8 bg-[#FAF7F2]/60 flex items-center justify-between gap-3">
                <button
                  type="button"
                  onClick={() => onSelectDiscovery(item)}
                  className="inline-flex items-center gap-1.5 min-h-[38px] text-[13px] font-semibold text-[#3D3830] hover:text-[#8B6A37] transition-colors cursor-pointer"
                >
                  <span>{item.isUnlocked ? 'Read Essay' : 'Preview Discovery'}</span>
                  <ArrowRight className="h-3.5 w-3.5" />
                </button>

                <button
                  type="button"
                  onClick={() => onJumpToDomain(item.domainKey)}
                  className="text-xs text-[#8B8275] hover:text-[#3D3830] transition-colors cursor-pointer truncate max-w-[140px]"
                >
                  View Chapter
                </button>
              </div>
            </article>
          );
        })}
      </div>
    </section>
  );
};

export default SignatureDiscoveriesShowcase;
