import React from 'react';
import { ArrowRight, Heart, Info } from 'lucide-react';
import CompanionAvatar from './CompanionAvatar';
import { renderMiniAppIcon } from './miniAppsClientData';
import type { ExperienceMonogramPalette } from '../../lib/experienceDirectory';

export interface ExperienceCardProps {
  variant: 'chat' | 'app';
  title: string;
  subtitle: string;
  /** Optional secondary line (e.g. concise "how conversations feel" cue) */
  feelCue?: string | null;
  /** Eyebrow label (e.g. category, tradition, or role) */
  eyebrow?: string | null;
  /** Optional tradition badge ("Vedic", "Western", "Universal") — strictly isolated */
  traditionLabel?: string | null;
  /** Optional compact metadata chip (e.g. credit cost or "Dossier") */
  metaLabel?: string | null;
  /** Admin-only preview badge */
  isDraftPreview?: boolean;
  /** Visuals for chat circles */
  avatarUrl?: string | null;
  monogramPalette?: ExperienceMonogramPalette | null;
  /** Visuals for app rounded squares */
  iconKey?: string;
  iconUrl?: string | null;
  /** Primary action label */
  actionLabel: string;
  isFavorite: boolean;
  onToggleFavorite: (e: React.MouseEvent) => void;
  onOpen: () => void;
  /** Optional preview button (e.g. CompanionProfileSheet) */
  onPreview?: () => void;
  previewLabel?: string;
  /** Optional subtle dark obsidian card tone */
  tone?: 'light' | 'dark';
  /** Compact density for tight shelves */
  compact?: boolean;
}

const ExperienceCard: React.FC<ExperienceCardProps> = ({
  variant,
  title,
  subtitle,
  feelCue,
  eyebrow,
  traditionLabel,
  metaLabel,
  isDraftPreview = false,
  avatarUrl,
  monogramPalette,
  iconKey,
  iconUrl,
  actionLabel,
  isFavorite,
  onToggleFavorite,
  onOpen,
  onPreview,
  previewLabel = 'About',
  tone = 'light',
  compact = false,
}) => {
  const isDark = tone === 'dark';
  const isChat = variant === 'chat';

  const cardClasses = isDark
    ? 'bg-[#25221E] text-[#F4EFE6] border border-[rgba(244,239,230,0.12)] hover:border-[rgba(184,150,90,0.48)] shadow-[0_10px_28px_-14px_rgba(0,0,0,0.45)]'
    : 'bg-[#FFFFFF] text-[#3D3830] border border-[rgba(61,56,48,0.12)] hover:border-[rgba(139,115,85,0.42)] shadow-[0_1px_2px_rgba(61,56,48,0.05),0_6px_18px_-12px_rgba(61,56,48,0.12)] hover:shadow-[0_10px_26px_-14px_rgba(61,56,48,0.20)]';

  const mutedText = isDark ? 'text-[#C8C0B4]' : 'text-[#5C5449]';
  const subtleMeta = isDark ? 'text-[#A69E91]' : 'text-[#6E665B]';

  const haloBg =
    !isDark && isChat && monogramPalette?.bg ? monogramPalette.bg : undefined;
  const ringColor = monogramPalette?.ring || '#B8965A';

  return (
    <article
      className={`group relative flex flex-col justify-between overflow-hidden rounded-[22px] transition-all duration-200 min-w-0 ${
        compact ? 'p-4 gap-3.5' : 'p-5 sm:p-6 gap-4'
      } ${cardClasses}`}
    >
      {/* Subtle ambient monogram glow on Chat portrait cards */}
      {isChat && !isDark && haloBg && (
        <span
          aria-hidden="true"
          className="pointer-events-none absolute -top-12 -right-12 h-32 w-32 rounded-full opacity-[0.45] blur-2xl transition-opacity duration-300 group-hover:opacity-70"
          style={{ backgroundColor: haloBg }}
        />
      )}

      <div className="relative z-10 flex items-start justify-between gap-3">
        <div className="flex items-start gap-3.5 min-w-0">
          {/* Visual Grammar: Circles = Chat identities, Rounded Squares = Apps */}
          {isChat ? (
            <button
              type="button"
              onClick={onOpen}
              aria-label={`Open ${title}`}
              className="shrink-0 rounded-full focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#B8965A] cursor-pointer transition-transform duration-200 group-hover:scale-[1.03]"
              style={{
                boxShadow: `0 0 0 1px ${ringColor}40, 0 4px 12px -4px rgba(61,56,48,0.18)`,
              }}
            >
              <CompanionAvatar
                name={title}
                avatarUrl={avatarUrl || undefined}
                palette={monogramPalette || undefined}
                size={compact ? 'md' : 'lg'}
                shape="circle"
              />
            </button>
          ) : (
            <button
              type="button"
              onClick={onOpen}
              aria-label={`Open ${title}`}
              className={`relative shrink-0 overflow-hidden flex items-center justify-center border transition-transform duration-200 group-hover:scale-[1.03] cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#B8965A] ${
                compact ? 'h-11 w-11 rounded-[14px]' : 'h-12 w-12 rounded-[16px]'
              }`}
              style={{
                backgroundColor: isDark
                  ? '#312C25'
                  : monogramPalette?.bg || '#F3EDE2',
                borderColor: isDark
                  ? 'rgba(244,239,230,0.16)'
                  : `${ringColor}48`,
                color: isDark
                  ? '#DFC592'
                  : monogramPalette?.ink || '#6B5634',
                boxShadow: isDark
                  ? 'inset 0 1px 0 rgba(244,239,230,0.12)'
                  : 'inset 0 1px 0 rgba(255,255,255,0.75), 0 2px 6px rgba(61,56,48,0.08)',
              }}
            >
              {iconUrl ? (
                <img
                  src={iconUrl}
                  alt={`${title} icon`}
                  className="h-full w-full object-cover"
                  loading="lazy"
                  decoding="async"
                />
              ) : (
                renderMiniAppIcon(iconKey || 'sparkles', compact ? 'h-[18px] w-[18px]' : 'h-5 w-5')
              )}
            </button>
          )}

          <div className="min-w-0 space-y-1 pt-0.5">
            <div className="flex flex-wrap items-center gap-x-1.5 gap-y-0.5 text-[10.5px] font-semibold uppercase tracking-[0.09em]">
              {eyebrow && (
                <span className={subtleMeta}>{eyebrow}</span>
              )}
              {traditionLabel && (
                <>
                  {eyebrow && <span className={subtleMeta} aria-hidden="true">·</span>}
                  <span style={{ color: isDark ? '#DFC592' : '#8B7355' }}>
                    {traditionLabel}
                  </span>
                </>
              )}
              {metaLabel && (
                <>
                  {(eyebrow || traditionLabel) && (
                    <span className={subtleMeta} aria-hidden="true">·</span>
                  )}
                  <span className={`font-mono normal-case tracking-normal tabular-nums ${subtleMeta}`}>
                    {metaLabel}
                  </span>
                </>
              )}
              {isDraftPreview && (
                <span className="rounded px-1.5 py-0.5 text-[9px] font-bold uppercase tracking-wider bg-[#B8965A] text-[#1B1916]">
                  Draft
                </span>
              )}
            </div>

            <button
              type="button"
              onClick={onOpen}
              className="block text-left cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#B8965A] rounded"
            >
              <h3
                className={`font-cc-display font-semibold tracking-[-0.02em] leading-snug break-words ${
                  compact ? 'text-[17px]' : 'text-[19px] sm:text-[21px]'
                } ${isDark ? 'text-[#F4EFE6]' : 'text-[#3D3830]'}`}
              >
                {title}
              </h3>
            </button>
          </div>
        </div>

        <button
          type="button"
          onClick={onToggleFavorite}
          aria-pressed={isFavorite}
          aria-label={
            isFavorite
              ? `Remove ${title} from favourites`
              : `Pin ${title} to favourites`
          }
          className={`shrink-0 inline-flex h-9 w-9 items-center justify-center rounded-full border transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#B8965A] ${
            isFavorite
              ? isDark
                ? 'border-[rgba(194,109,92,0.55)] bg-[rgba(194,109,92,0.18)] text-[#E89B8C]'
                : 'border-[rgba(194,109,92,0.38)] bg-[rgba(194,109,92,0.10)] text-[#B85A47]'
              : isDark
              ? 'border-[rgba(244,239,230,0.12)] bg-transparent text-[#A69E91] hover:text-[#F4EFE6] hover:bg-[#332E27]'
              : 'border-[rgba(61,56,48,0.10)] bg-[#FAF7F2] text-[#8B8275] hover:text-[#B85A47] hover:bg-[#F3EDE2]'
          }`}
        >
          <Heart className={`h-4 w-4 ${isFavorite ? 'fill-current' : ''}`} />
        </button>
      </div>

      {/* Editorial 1-line subtitle + optional how-it-feels cue */}
      <div className="relative z-10 space-y-1.5 min-w-0">
        <p className={`text-[13px] leading-relaxed line-clamp-2 ${mutedText}`}>
          {subtitle}
        </p>
        {feelCue && (
          <p
            className={`text-[11.5px] leading-relaxed italic line-clamp-2 ${subtleMeta}`}
          >
            &ldquo;{feelCue}&rdquo;
          </p>
        )}
      </div>

      {/* Quiet Footer Action Row */}
      <div
        className={`relative z-10 flex items-center justify-between gap-2 pt-3 border-t ${
          isDark ? 'border-[rgba(244,239,230,0.10)]' : 'border-[rgba(61,56,48,0.08)]'
        }`}
      >
        <button
          type="button"
          onClick={onOpen}
          className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-2 text-xs font-bold transition-all cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#B8965A] ${
            isDark
              ? 'bg-[#F4EFE6] text-[#1B1916] hover:bg-[#FFFFFF]'
              : 'bg-[#4A453D] text-[#FAF7F2] hover:bg-[#38342E]'
          }`}
        >
          <span>{actionLabel}</span>
          <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5" />
        </button>

        {onPreview && (
          <button
            type="button"
            onClick={onPreview}
            className={`inline-flex items-center gap-1 rounded-full px-3 py-2 text-xs font-semibold transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#B8965A] ${
              isDark
                ? 'text-[#C8C0B4] hover:text-[#F4EFE6] hover:bg-[#332E27]'
                : 'text-[#5C5449] hover:text-[#3D3830] hover:bg-[#EFEAE0]'
            }`}
          >
            <Info className="h-3.5 w-3.5" />
            <span>{previewLabel}</span>
          </button>
        )}
      </div>
    </article>
  );
};

export default ExperienceCard;
