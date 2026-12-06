import React, { useEffect, useRef, useState } from 'react';

export interface FloatingPopoverProps {
  isOpen: boolean;
  onClose: () => void;
  trigger: React.ReactNode;
  children: React.ReactNode;
  align?: 'left' | 'right' | 'center';
  width?: string;
  className?: string;
  autoCloseOnSelect?: boolean;
}

export const FloatingPopover: React.FC<FloatingPopoverProps> = ({
  isOpen,
  onClose,
  trigger,
  children,
  align = 'left',
  width = 'w-80',
  className = '',
  autoCloseOnSelect = true,
}) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLDivElement>(null);
  const [positionClass, setPositionClass] = useState('mt-1.5');

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (isOpen && e.key === 'Escape') {
        onClose();
        triggerRef.current?.querySelector('button')?.focus();
      }
    };
    const handleClickOutside = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        onClose();
      }
    };

    if (isOpen) {
      window.addEventListener('keydown', handleKeyDown);
      document.addEventListener('mousedown', handleClickOutside);
    }
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, [isOpen, onClose]);

  // Viewport collision adjustment on open
  useEffect(() => {
    if (isOpen && containerRef.current) {
      const rect = containerRef.current.getBoundingClientRect();
      if (rect.right > window.innerWidth - 16) {
        setPositionClass('mt-1.5 right-0 left-auto');
      } else {
        setPositionClass('mt-1.5');
      }
    }
  }, [isOpen]);

  const alignmentClasses = {
    left: 'left-0 origin-top-left',
    right: 'right-0 origin-top-right',
    center: 'left-1/2 -translate-x-1/2 origin-top',
  }[align];

  return (
    <div ref={containerRef} className="relative inline-block text-left">
      <div ref={triggerRef}>{trigger}</div>

      {isOpen && (
        <>
          <div
            aria-hidden="true"
            className="fixed inset-0 z-30 bg-transparent"
            onClick={onClose}
          />
          <div
            role="dialog"
            aria-modal="true"
            className={`absolute z-40 ${width} ${alignmentClasses} ${positionClass} rounded-2xl border border-[#DED6C8] bg-[#FDFBF7] shadow-2xl overflow-hidden transition-[opacity,transform] duration-160 ease-[cubic-bezier(0.16,1,0.3,1)] animate-in fade-in-50 zoom-in-95 ${className}`}
            onClick={(e) => {
              if (autoCloseOnSelect && (e.target as HTMLElement).closest('button, [role="option"]')) {
                onClose();
              }
            }}
          >
            {children}
          </div>
        </>
      )}
    </div>
  );
};
