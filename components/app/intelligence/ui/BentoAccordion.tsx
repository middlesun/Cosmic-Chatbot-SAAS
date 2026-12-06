import React, { useState } from 'react';
import { ChevronDown } from 'lucide-react';

export interface BentoAccordionProps {
  title: React.ReactNode;
  subtitle?: React.ReactNode;
  icon?: React.ComponentType<{ className?: string }>;
  defaultOpen?: boolean;
  isOpen?: boolean;
  onToggle?: (open: boolean) => void;
  badge?: React.ReactNode;
  children: React.ReactNode;
  className?: string;
  headerClassName?: string;
}

export const BentoAccordion: React.FC<BentoAccordionProps> = ({
  title,
  subtitle,
  icon: Icon,
  defaultOpen = false,
  isOpen: controlledIsOpen,
  onToggle,
  badge,
  children,
  className = '',
  headerClassName = '',
}) => {
  const [internalOpen, setInternalOpen] = useState(defaultOpen);
  const isControlled = controlledIsOpen !== undefined;
  const isOpen = isControlled ? controlledIsOpen : internalOpen;

  const handleToggle = () => {
    const nextState = !isOpen;
    if (!isControlled) {
      setInternalOpen(nextState);
    }
    onToggle?.(nextState);
  };

  return (
    <div className={`rounded-2xl border border-[#DED6C8] bg-[#FDFBF7] shadow-[0_1px_2px_rgba(61,56,48,0.06)] overflow-hidden ${className}`}>
      <button
        type="button"
        onClick={handleToggle}
        aria-expanded={isOpen}
        className={`w-full flex items-center justify-between gap-3 px-4 py-3 text-left cursor-pointer transition-colors hover:bg-[#EBE5DA]/40 ${headerClassName}`}
      >
        <div className="flex items-center gap-2.5 min-w-0">
          {Icon && <Icon className="h-4 w-4 text-[#B8965A] shrink-0" />}
          <div className="min-w-0">
            <div className="text-xs font-bold text-[#302E29] truncate">{title}</div>
            {subtitle && <div className="text-[10.5px] text-[#716B60] truncate">{subtitle}</div>}
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          {badge}
          <ChevronDown
            className={`h-4 w-4 text-[#716B60] transition-transform duration-200 ${
              isOpen ? 'rotate-180' : ''
            }`}
          />
        </div>
      </button>

      <div
        className={`grid transition-[grid-template-rows,opacity] duration-[220ms] ease-[cubic-bezier(0.16,1,0.3,1)] ${
          isOpen ? 'grid-rows-[1fr] opacity-100' : 'grid-rows-[0fr] opacity-0'
        }`}
      >
        <div className="overflow-hidden">
          <div className="border-t border-[#DED6C8]/70 px-4 py-3.5 bg-[#FAF7F2]/50 text-xs text-[#5C5449] space-y-3">
            {children}
          </div>
        </div>
      </div>
    </div>
  );
};
