import React from 'react';
import { AlertTriangle, Check } from 'lucide-react';
import type { ScopeBadgeKind } from './chatbotStudioTypes';

const SCOPE_BADGE_STYLES: Record<ScopeBadgeKind, { label: string; className: string }> = {
  global: {
    label: 'Global Default',
    className: 'border-[#3D3830]/18 bg-[#F1ECE3] text-[#3D3830]',
  },
  vedic_mode: {
    label: 'Vedic Execution Mode',
    className: 'border-[#B8965A]/45 bg-[#B8965A]/15 text-[#3D3830]',
  },
  guide_override: {
    label: 'Guide Override',
    className: 'border-[#2D6A4F]/35 bg-[#2D6A4F]/12 text-[#2D6A4F]',
  },
  inherited: {
    label: 'Inherited',
    className: 'border-[#3D3830]/12 bg-[#FAF7F2] text-[#8B8275]',
  },
  fixed_runtime: {
    label: 'Fixed Runtime',
    className: 'border-[#3D3830]/18 bg-[#EAE3D7] text-[#5C5449]',
  },
  legacy: {
    label: 'Legacy',
    className: 'border-[#7A3E36]/30 bg-[#7A3E36]/10 text-[#7A3E36]',
  },
};

export interface ScopeBadgeProps {
  kind: ScopeBadgeKind;
  label?: string;
  className?: string;
}

export const ScopeBadge: React.FC<ScopeBadgeProps> = ({ kind, label, className = '' }) => {
  const style = SCOPE_BADGE_STYLES[kind];
  return (
    <span
      className={`inline-flex items-center rounded-md border px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide whitespace-nowrap shrink-0 ${style.className} ${className}`}
    >
      {label || style.label}
    </span>
  );
};

export interface StudioSectionCardProps {
  title: React.ReactNode;
  description?: React.ReactNode;
  badge?: React.ReactNode;
  actions?: React.ReactNode;
  children: React.ReactNode;
  className?: string;
  bodyClassName?: string;
  icon?: React.ComponentType<{ className?: string }>;
}

/**
 * Tactile section card with a darker warm header band (#E8E0D2)
 * for clear visual hierarchy across dense Chatbot Studio forms.
 */
export const StudioSectionCard: React.FC<StudioSectionCardProps> = ({
  title,
  description,
  badge,
  actions,
  children,
  className = '',
  bodyClassName = 'p-5 space-y-4',
  icon: Icon,
}) => (
  <section
    className={`rounded-2xl border border-[#3D3830]/15 bg-[#FDFBF7] overflow-hidden ${className}`}
  >
    <div className="flex flex-wrap items-center justify-between gap-3 bg-[#E8E0D2] border-b border-[#3D3830]/12 px-5 py-3.5">
      <div className="min-w-0 flex-1 space-y-0.5">
        <div className="flex flex-wrap items-center gap-2">
          {Icon && <Icon className="h-4 w-4 text-[#5C5449] shrink-0" />}
          <h3 className="text-sm font-bold text-[#3D3830] tracking-tight">{title}</h3>
          {badge}
        </div>
        {description && (
          <p className="text-xs text-[#5C5449] leading-snug truncate sm:whitespace-normal">
            {description}
          </p>
        )}
      </div>
      {actions && <div className="flex flex-wrap items-center gap-2 shrink-0">{actions}</div>}
    </div>
    <div className={bodyClassName}>{children}</div>
  </section>
);

export interface SharedScopeWarningProps {
  title?: string;
  message: React.ReactNode;
  className?: string;
}

export const SharedScopeWarning: React.FC<SharedScopeWarningProps> = ({
  title = 'Shared setting',
  message,
  className = '',
}) => (
  <div
    className={`flex items-start gap-2.5 rounded-2xl border border-[#B8965A]/45 bg-[#B8965A]/12 px-4 py-3 text-xs text-[#3D3830] ${className}`}
  >
    <AlertTriangle className="h-4 w-4 text-[#8B6A2F] shrink-0 mt-0.5" />
    <div className="min-w-0 leading-relaxed">
      <span className="font-bold">{title}: </span>
      <span className="text-[#5C5449]">{message}</span>
    </div>
  </div>
);

export interface TactileSwitchCardProps {
  checked: boolean;
  onChange: (next: boolean) => void;
  label: string;
  description?: string;
  badge?: React.ReactNode;
  disabled?: boolean;
  className?: string;
}

export const TactileSwitchCard: React.FC<TactileSwitchCardProps> = ({
  checked,
  onChange,
  label,
  description,
  badge,
  disabled = false,
  className = '',
}) => (
  <button
    type="button"
    role="switch"
    aria-checked={checked}
    disabled={disabled}
    onClick={() => onChange(!checked)}
    className={`w-full flex items-center justify-between gap-3 rounded-2xl border px-4 py-3 text-left transition-colors cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed ${
      checked
        ? 'border-[#2D6A4F]/35 bg-[#2D6A4F]/8 hover:bg-[#2D6A4F]/12'
        : 'border-[#3D3830]/14 bg-[#FAF7F2] hover:border-[#3D3830]/25 hover:bg-[#F1ECE3]/65'
    } ${className}`}
  >
    <div className="min-w-0 flex-1 space-y-0.5">
      <div className="flex flex-wrap items-center gap-2">
        <span className="text-xs font-bold text-[#3D3830]">{label}</span>
        {badge}
      </div>
      {description && (
        <p className="text-[11px] text-[#5C5449] leading-snug">{description}</p>
      )}
    </div>

    <div className="flex items-center gap-2 shrink-0">
      <span
        className={`text-[10px] font-bold uppercase tracking-wider ${
          checked ? 'text-[#2D6A4F]' : 'text-[#8B8275]'
        }`}
      >
        {checked ? 'ON' : 'OFF'}
      </span>
      <span
        aria-hidden="true"
        className={`relative inline-flex h-[22px] w-[40px] shrink-0 items-center rounded-full transition-colors ${
          checked ? 'bg-[#2D6A4F]' : 'bg-[#3D3830]/25'
        }`}
      >
        <span
          className={`inline-block h-[16px] w-[16px] rounded-full bg-[#FDFBF7] shadow-xs transition-transform ${
            checked ? 'translate-x-[21px]' : 'translate-x-[3px]'
          }`}
        />
      </span>
    </div>
  </button>
);

export interface TactileCheckboxCardProps {
  checked: boolean;
  onChange: (next: boolean) => void;
  label: string;
  description?: string;
  disabled?: boolean;
  className?: string;
}

export const TactileCheckboxCard: React.FC<TactileCheckboxCardProps> = ({
  checked,
  onChange,
  label,
  description,
  disabled = false,
  className = '',
}) => (
  <label
    className={`flex items-start gap-3 rounded-2xl border px-3.5 py-3 transition-colors cursor-pointer ${
      checked
        ? 'border-[#4A453D]/35 bg-[#EAE3D7]/60'
        : 'border-[#3D3830]/12 bg-[#FAF7F2] hover:border-[#3D3830]/24'
    } ${disabled ? 'opacity-50 cursor-not-allowed' : ''} ${className}`}
  >
    <input
      type="checkbox"
      checked={checked}
      disabled={disabled}
      onChange={(e) => onChange(e.target.checked)}
      className="sr-only"
    />
    <span
      aria-hidden="true"
      className={`mt-0.5 inline-flex h-[18px] w-[18px] shrink-0 items-center justify-center rounded-[5px] border transition-colors ${
        checked
          ? 'border-[#4A453D] bg-[#4A453D] text-[#FAF7F2]'
          : 'border-[#3D3830]/35 bg-[#FDFBF7] text-transparent'
      }`}
    >
      <Check className="h-3 w-3 stroke-[3]" />
    </span>
    <span className="min-w-0 flex-1">
      <span className="block text-xs font-bold text-[#3D3830]">{label}</span>
      {description && (
        <span className="block text-[11px] text-[#5C5449] mt-0.5 leading-snug">
          {description}
        </span>
      )}
    </span>
  </label>
);

export interface StudioSubTabItem<T extends string = string> {
  key: T;
  label: string;
  icon?: React.ComponentType<{ className?: string }>;
  badge?: string | number;
}

export interface StudioSubTabStripProps<T extends string = string> {
  items: Array<StudioSubTabItem<T>>;
  activeKey: T;
  onSelect: (key: T) => void;
  className?: string;
}

/**
 * Quiet, compact, non-scrolling second-row button strip matching
 * Companions Authoring Studio tab hierarchy.
 */
export function StudioSubTabStrip<T extends string = string>({
  items,
  activeKey,
  onSelect,
  className = '',
}: StudioSubTabStripProps<T>) {
  return (
    <div
      className={`flex flex-wrap items-center gap-1 rounded-2xl border border-[#3D3830]/10 bg-[#EAE3D7]/75 p-1.5 ${className}`}
    >
      {items.map((item) => {
        const Icon = item.icon;
        const active = item.key === activeKey;
        return (
          <button
            key={item.key}
            type="button"
            onClick={() => onSelect(item.key)}
            className={`inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              active
                ? 'bg-[#FDFBF7] text-[#3D3830] font-bold shadow-xs border border-[#3D3830]/12'
                : 'text-[#5C5449] font-semibold hover:text-[#3D3830] hover:bg-[#FDFBF7]/50 border border-transparent'
            }`}
          >
            {Icon && <Icon className="h-3.5 w-3.5 shrink-0" />}
            <span>{item.label}</span>
            {item.badge !== undefined && item.badge !== '' && (
              <span
                className={`font-mono text-[10px] tabular-nums rounded px-1.5 py-0.5 ${
                  active ? 'bg-[#EAE3D7] text-[#3D3830]' : 'bg-[#3D3830]/8 text-[#5C5449]'
                }`}
              >
                {item.badge}
              </span>
            )}
          </button>
        );
      })}
    </div>
  );
}
