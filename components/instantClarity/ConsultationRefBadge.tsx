import React, { useState } from 'react';
import { Check, Copy } from 'lucide-react';

interface ConsultationRefBadgeProps {
  reference: string;
  label?: string;
  variant?: 'light' | 'dark' | 'subtle';
  compact?: boolean;
  className?: string;
}

/**
 * Quiet, copyable permanent consultation reference chip (`CC-XXXXXXXXXXXX`).
 * Stops event propagation so it works cleanly inside clickable cards/rows.
 */
export const ConsultationRefBadge: React.FC<ConsultationRefBadgeProps> = ({
  reference,
  label,
  variant = 'light',
  compact = false,
  className = '',
}) => {
  const [copied, setCopied] = useState(false);

  const handleCopy = (e: React.MouseEvent<HTMLButtonElement>) => {
    e.preventDefault();
    e.stopPropagation();
    if (!reference) return;
    const done = () => {
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    };
    if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
      navigator.clipboard.writeText(reference).then(done).catch(() => done());
    } else {
      try {
        const el = document.createElement('textarea');
        el.value = reference;
        el.setAttribute('readonly', 'true');
        el.style.position = 'fixed';
        el.style.left = '-9999px';
        document.body.appendChild(el);
        el.select();
        document.execCommand('copy');
        document.body.removeChild(el);
      } catch {
        // Ignore clipboard fallback failures
      }
      done();
    }
  };

  const styles =
    variant === 'dark'
      ? 'border-[#F4EFE6]/18 bg-[#F4EFE6]/8 text-[#EAE2D4] hover:border-[#B8965A]/55 hover:text-[#F4EFE6]'
      : variant === 'subtle'
        ? 'border-[#3D3830]/10 bg-transparent text-[#6E665B] hover:border-[#B8965A]/45 hover:text-[#3D3830]'
        : 'border-[#3D3830]/12 bg-[#FAF7F2] text-[#5C5449] hover:border-[#B8965A]/50 hover:text-[#3D3830]';

  return (
    <button
      type="button"
      onClick={handleCopy}
      title={copied ? 'Reference copied' : `Copy reference ${reference}`}
      aria-label={copied ? 'Reference copied' : `Copy consultation reference ${reference}`}
      className={`inline-flex items-center gap-1.5 rounded-lg border transition-colors cursor-pointer cc-focus-ring ${
        compact ? 'px-1.5 py-0.5 text-[11px]' : 'px-2.5 py-1 text-[11.5px]'
      } ${styles} ${className}`}
    >
      {label ? (
        <span className={variant === 'dark' ? 'text-[#C8C0B4]' : 'text-[#8B8275]'}>
          {label}
        </span>
      ) : null}
      <span className="font-mono font-semibold tracking-[0.02em] tabular-nums">
        {reference}
      </span>
      {copied ? (
        <Check className="h-3 w-3 text-[#2D6A4F] shrink-0" />
      ) : (
        <Copy className="h-3 w-3 opacity-65 shrink-0" />
      )}
    </button>
  );
};

export default ConsultationRefBadge;
