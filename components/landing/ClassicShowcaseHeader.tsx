import React from 'react';

const VEDIC_RING_GLYPHS = [
  '\u2648\uFE0E',
  '\u2649\uFE0E',
  '\u264A\uFE0E',
  '\u264B\uFE0E',
  '\u264C\uFE0E',
  '\u264D\uFE0E',
  '\u264E\uFE0E',
  '\u264F\uFE0E',
  '\u2650\uFE0E',
  '\u2651\uFE0E',
  '\u2652\uFE0E',
  '\u2653\uFE0E',
] as const;

export interface ClassicShowcaseHeaderProps {
  eyebrow: string;
  headline: string;
  subtitle: string;
  plainEnglishBridge?: string;
}

/**
 * Shared observatory hairline header strip matching PlatformShowcaseSection's
 * standard section header styling (warm parchment gradient, gold top rule,
 * subtle zodiac dial watermark, eyebrow, Recoleta heading, and subtitle).
 */
export const ClassicShowcaseHeader: React.FC<ClassicShowcaseHeaderProps> = ({
  eyebrow,
  headline,
  subtitle,
  plainEnglishBridge,
}) => {
  return (
    <div className="relative overflow-hidden border-b border-[#3D3830]/10 bg-gradient-to-br from-[#FDFBF7] via-[#F7F2E8] to-[#EFE8DA]/80">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 h-[2px] bg-gradient-to-r from-[#B8965A]/75 via-[#B8965A]/25 to-transparent"
      />
      <svg
        aria-hidden="true"
        viewBox="0 0 360 220"
        fill="none"
        className="pointer-events-none absolute -right-10 sm:right-2 top-1/2 -translate-y-1/2 h-[190px] sm:h-[225px] w-auto opacity-35"
      >
        <circle
          cx="195"
          cy="110"
          r="98"
          stroke="#B8965A"
          strokeOpacity="0.5"
          strokeWidth="0.9"
        />
        <circle
          cx="195"
          cy="110"
          r="74"
          stroke="#8B7355"
          strokeOpacity="0.35"
          strokeWidth="0.8"
          strokeDasharray="3 5"
        />
        <line
          x1="78"
          y1="110"
          x2="312"
          y2="110"
          stroke="#B8965A"
          strokeOpacity="0.22"
          strokeWidth="0.75"
        />
        <line
          x1="195"
          y1="4"
          x2="195"
          y2="216"
          stroke="#B8965A"
          strokeOpacity="0.22"
          strokeWidth="0.75"
        />
        {VEDIC_RING_GLYPHS.map((glyph, idx) => {
          const rad = ((idx * 30 - 90) * Math.PI) / 180;
          const gx = 195 + Math.cos(rad) * 86;
          const gy = 110 + Math.sin(rad) * 86;
          return (
            <text
              key={`classic-dial-${idx}`}
              x={gx}
              y={gy}
              textAnchor="middle"
              dominantBaseline="central"
              fill="#7A6245"
              fillOpacity="0.55"
              fontSize="9"
              className="font-mono"
            >
              {glyph}
            </text>
          );
        })}
      </svg>

      <div className="relative z-10 px-5 py-6 sm:px-8 sm:py-8 lg:px-10 lg:py-9">
        <div className="max-w-2xl space-y-2">
          <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[#8B7355]">
            {eyebrow}
          </p>

          <h2 className="font-cc-recoleta text-2xl sm:text-3xl lg:text-[32px] font-semibold tracking-[-0.016em] leading-[1.14] text-[#3D3830] text-balance">
            {headline}
          </h2>

          {plainEnglishBridge && (
            <p className="font-cc-display italic text-[17px] sm:text-[18.5px] leading-[1.35] text-[#6E6254]">
              {plainEnglishBridge}
            </p>
          )}

          <p className="text-sm sm:text-[15px] leading-[1.62] text-[#5C5449]">
            {subtitle}
          </p>
        </div>
      </div>
    </div>
  );
};

export default ClassicShowcaseHeader;
