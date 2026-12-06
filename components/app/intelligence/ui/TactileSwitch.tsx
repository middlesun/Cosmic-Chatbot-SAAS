import React from 'react';

export interface TactileSwitchProps {
  checked: boolean;
  onChange: (checked: boolean) => void;
  disabled?: boolean;
  label?: string;
  size?: 'sm' | 'md';
  variant?: 'amber' | 'brass' | 'lab-plum' | 'emerald';
  className?: string;
}

export const TactileSwitch: React.FC<TactileSwitchProps> = ({
  checked,
  onChange,
  disabled = false,
  label,
  size = 'md',
  variant = 'amber',
  className = '',
}) => {
  const sizeStyles = {
    sm: { track: 'w-8 h-[18px]', thumb: 'w-3.5 h-3.5', translate: 'translate-x-3.5' },
    md: { track: 'w-11 h-6', thumb: 'w-5 h-5', translate: 'translate-x-5' },
  }[size];

  const variantStyles = {
    amber: checked ? 'bg-[#3D3830]' : 'bg-[#DED6C8]',
    brass: checked ? 'bg-[#B8965A]' : 'bg-[#DED6C8]',
    'lab-plum': checked ? 'bg-[#5D3A58]' : 'bg-[#DED6C8]',
    emerald: checked ? 'bg-[#2D6A4F]' : 'bg-[#DED6C8]',
  }[variant];

  return (
    <label
      className={`inline-flex items-center gap-2 cursor-pointer select-none ${
        disabled ? 'opacity-50 cursor-not-allowed' : ''
      } ${className}`}
    >
      <button
        type="button"
        role="switch"
        aria-checked={checked}
        aria-label={label || 'Toggle switch'}
        disabled={disabled}
        onClick={() => !disabled && onChange(!checked)}
        className={`relative inline-flex shrink-0 items-center rounded-full p-0.5 transition-[background-color,box-shadow] duration-200 motion-reduce:transition-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#B8965A] focus-visible:ring-offset-2 ${sizeStyles.track} ${variantStyles}`}
      >
        <span
          aria-hidden="true"
          className={`pointer-events-none inline-block rounded-full bg-[#FAF7F2] shadow-sm ring-0 transition-transform duration-200 ease-[cubic-bezier(0.16,1,0.3,1)] motion-reduce:transition-none ${sizeStyles.thumb} ${
            checked ? sizeStyles.translate : 'translate-x-0'
          }`}
        />
      </button>
      {label && <span className="text-xs font-semibold text-[#302E29]">{label}</span>}
    </label>
  );
};
