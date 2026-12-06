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
  const popoverRef = useRef<HTMLDivElement>(null);
  const [positionClass, setPositionClass] = useState('mt-1.5');
  const [nudgeX, setNudgeX] = useState(0);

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

  // Viewport collision adjustment on open using actual panel bounding box
  useEffect(() => {
    if (!isOpen) {
      setNudgeX(0);
      setPositionClass('mt-1.5');
      return;
    }
    const raf = window.requestAnimationFrame(() => {
      const panel = popoverRef.current;
      if (!panel) return;
      const rect = panel.getBoundingClientRect();
      const vw = window.innerWidth;
      if (rect.right > vw - 12) {
        setPositionClass('mt-1.5 right-0 left-auto');
        setNudgeX(Math.min(0, vw - 12 - rect.right));
      } else if (rect.left < 12) {
        setNudgeX(12 - rect.left);
      } else {
        setNudgeX(0);
      }
    });
    return () => window.cancelAnimationFrame(raf);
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
            ref={popoverRef}
            role="dialog"
            aria-modal="true"
            style={nudgeX !== 0 ? { transform: `translateX(${nudgeX}px)` } : undefined}
            className={`absolute z-40 ${width} max-w-[calc(100vw-24px)] ${alignmentClasses} ${positionClass} rounded-2xl border border-[#DED6C8] bg-[#FDFBF7] shadow-2xl overflow-hidden transition-[opacity,transform] duration-160 ease-[cubic-bezier(0.16,1,0.3,1)] animate-in fade-in-50 zoom-in-95 ${className}`}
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
