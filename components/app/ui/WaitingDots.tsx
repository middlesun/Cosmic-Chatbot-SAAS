import React from 'react';

interface WaitingDotsProps {
  /** Accessible status text announced to screen readers */
  label?: string;
  /** Visual size variant */
  size?: 'sm' | 'md';
  /** Optional extra classes on the container */
  className?: string;
}

/**
 * Refined, calm three-dot waiting indicator shared across Council, Consultants, and Clarity.
 * Honours `prefers-reduced-motion` and preserves accessible live-region status semantics.
 */
export const WaitingDots: React.FC<WaitingDotsProps> = ({
  label = 'Preparing response',
  size = 'md',
  className = '',
}) => {
  const dotSizeClass = size === 'sm' ? 'h-1.5 w-1.5' : 'h-[7px] w-[7px]';
  const gapClass = size === 'sm' ? 'gap-1' : 'gap-1.5';

  return (
    <span
      role="status"
      aria-live="polite"
      aria-label={label}
      className={`inline-flex items-center ${gapClass} py-1 select-none ${className}`}
    >
      {[0, 1, 2].map((index) => (
        <span
          key={index}
          aria-hidden="true"
          className={`${dotSizeClass} rounded-full bg-[#8B7355] cc-waiting-dot motion-reduce:animate-none motion-reduce:opacity-70`}
          style={{
            animationDelay: `${index * 160}ms`,
          }}
        />
      ))}
      <span className="sr-only">{label}</span>
    </span>
  );
};
