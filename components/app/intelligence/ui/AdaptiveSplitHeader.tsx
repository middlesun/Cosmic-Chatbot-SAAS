import React from 'react';

export interface AdaptiveSplitHeaderProps {
  eyebrow?: React.ReactNode;
  title?: React.ReactNode;
  subtitle?: React.ReactNode;
  /** Optional custom primary content alongside or instead of eyebrow/title/subtitle */
  children?: React.ReactNode;
  /** Action chips, segmented controls, or metadata pills that wrap without crushing the heading */
  actions?: React.ReactNode;
  align?: 'start' | 'center' | 'end';
  className?: string;
  mainClassName?: string;
  actionsClassName?: string;
}

/**
 * Container-responsive header layout powered by `.ci-cq-split-header`.
 * Stacks vertically below 480px container width and keeps `min-w-0 flex-1`
 * on the primary heading block above 480px so headings never collapse beside action chips.
 */
export const AdaptiveSplitHeader: React.FC<AdaptiveSplitHeaderProps> = ({
  eyebrow,
  title,
  subtitle,
  children,
  actions,
  align = 'center',
  className = '',
  mainClassName = '',
  actionsClassName = '',
}) => {
  return (
    <div
      data-align={align}
      className={`ci-cq-split-header ${className}`}
    >
      <div className={`ci-cq-split-header-main space-y-0.5 ${mainClassName}`}>
        {eyebrow && (
          <div className="text-[11px] font-semibold uppercase tracking-[0.08em] text-[#8B8275]">
            {eyebrow}
          </div>
        )}
        {title && (
          <div className="min-w-0">{title}</div>
        )}
        {subtitle && (
          <div className="text-[12.5px] text-[#5C5449] leading-snug">{subtitle}</div>
        )}
        {children}
      </div>

      {actions && (
        <div className={`ci-cq-split-header-actions shrink-0 ${actionsClassName}`}>
          {actions}
        </div>
      )}
    </div>
  );
};

export default AdaptiveSplitHeader;
