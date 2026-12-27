import React from 'react';
import { ArrowUpRight, Sparkles, ShieldAlert, ShieldCheck, Clock, Compass } from 'lucide-react';
import Tooltip from '../Tooltip';
import { type AnalyticalDiscoveryCard } from './discoveryEngine';

export interface DiscoveryHighlightsStripProps {
  discoveries: AnalyticalDiscoveryCard[];
  layout?: 'row' | 'grid-2';
  compact?: boolean;
  onNavigateView?: (viewId: string) => void;
  onInspectEntity?: (entityRef: string) => void;
}

const CATEGORY_ICONS = {
  capacity: Compass,
  governance: Sparkles,
  constraint: ShieldAlert,
  timing: Clock,
  divisional: ShieldCheck,
};

const POLARITY_STYLES = {
  support: 'border-[#2D6A4F]/25 bg-[rgba(45,106,79,0.08)] text-[#2D6A4F]',
  constraint: 'border-[#9E4438]/25 bg-[rgba(158,68,56,0.08)] text-[#9E4438]',
  mixed: 'border-[#B8965A]/30 bg-[rgba(184,150,90,0.12)] text-[#8B6D34]',
};

const DiscoveryHighlightsStrip: React.FC<DiscoveryHighlightsStripProps> = ({
  discoveries,
  layout = 'row',
  compact = false,
  onNavigateView,
  onInspectEntity,
}) => {
  if (!discoveries || discoveries.length === 0) return null;

  const gridClass =
    layout === 'grid-2'
      ? 'grid grid-cols-1 sm:grid-cols-2'
      : discoveries.length === 3
      ? 'ci-cq-grid-3'
      : 'ci-cq-grid-4';

  return (
    <div className="space-y-2.5 min-w-0">
      <div className="ci-cq-split-header">
        <div className="ci-cq-split-header-main flex items-center gap-1.5 min-w-0">
          <Sparkles className="h-4 w-4 text-[#B8965A] shrink-0" />
          <h2 className="text-xs font-bold uppercase tracking-wider text-[#3D3830]">
            Deterministic Analytical Discoveries
          </h2>
        </div>
        <span className="ci-cq-split-header-actions ci-num tabular-nums text-[10.5px] text-[#8B8275]">
          Derived strictly from verified engine outputs
        </span>
      </div>

      <div className={`${gridClass} ${compact ? 'gap-2.5' : 'gap-3.5'}`}>
        {discoveries.map((card) => {
          const Icon = CATEGORY_ICONS[card.category] || Compass;
          const styleCls = POLARITY_STYLES[card.polarity] || POLARITY_STYLES.mixed;

          return (
            <div
              key={card.id}
              className={`min-w-0 rounded-2xl border ${compact ? 'p-3' : 'p-4'} flex flex-col gap-2.5 transition-[border-color,box-shadow] duration-200 hover:shadow-sm ${styleCls}`}
            >
              <div className="space-y-1.5 min-w-0">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider min-w-0">
                    <Icon className="h-3.5 w-3.5 shrink-0" />
                    <span className="truncate">{card.category}</span>
                  </span>
                  {card.metric && (
                    <span className="ci-num tabular-nums rounded-full bg-[#FDFBF7]/90 px-2.5 py-0.5 text-[11px] font-bold text-[#3D3830] border border-[#3D3830]/[0.12] shrink-0">
                      {card.metric}
                    </span>
                  )}
                </div>

                <h3 className="text-[13px] font-bold text-[#3D3830] leading-snug">
                  {card.title}
                </h3>
                <p className="text-[11.5px] text-[#5C5449] leading-relaxed line-clamp-2">
                  {card.summary}
                </p>
              </div>

              <div className="mt-auto flex items-center justify-between pt-1.5 border-t border-[#3D3830]/10 text-xs">
                {card.entityRef && onInspectEntity ? (
                  <button
                    type="button"
                    onClick={() => onInspectEntity(card.entityRef!)}
                    className="font-bold text-[#3D3830] hover:text-[#B8965A] inline-flex items-center gap-1 cursor-pointer"
                  >
                    <span>Inspect Entity</span>
                    <ArrowUpRight className="h-3 w-3" />
                  </button>
                ) : (
                  <span className="text-[10.5px] text-[#8B8275]">Verified Output</span>
                )}

                {card.targetViewId && onNavigateView && (
                  <button
                    type="button"
                    onClick={() => onNavigateView(card.targetViewId!)}
                    className="font-bold text-[#8B6D34] hover:text-[#3D3830] inline-flex items-center gap-1 cursor-pointer"
                  >
                    <span>View Tool</span>
                    <ArrowUpRight className="h-3 w-3" />
                  </button>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};

export default DiscoveryHighlightsStrip;
