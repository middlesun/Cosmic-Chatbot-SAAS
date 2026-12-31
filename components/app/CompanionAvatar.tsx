import React, { useEffect, useState } from 'react';
import type { CompanionMonogramPalette } from './chatTypes';
import { resolveMigratedAssetUrl } from '../../lib/supabaseAssets';

export type CompanionAvatarSize = '2xs' | 'xs' | 'sm' | 'md' | 'lg' | 'xl';

interface CompanionAvatarProps {
  name: string;
  avatarUrl?: string | null;
  palette?: CompanionMonogramPalette | null;
  size?: CompanionAvatarSize;
  shape?: 'circle' | 'rounded';
  ring?: boolean;
  className?: string;
}

const SIZE_CLASSES: Record<CompanionAvatarSize, string> = {
  '2xs': 'w-4 h-4 text-[9px]',
  xs: 'w-7 h-7 text-[11px]',
  sm: 'w-9 h-9 text-sm',
  md: 'w-12 h-12 text-base',
  lg: 'w-16 h-16 text-xl',
  xl: 'w-20 h-20 text-2xl',
};

const ROUNDED_RADIUS_BY_SIZE: Record<CompanionAvatarSize, string> = {
  '2xs': 'rounded-[5px]',
  xs: 'rounded-lg',
  sm: 'rounded-xl',
  md: 'rounded-2xl',
  lg: 'rounded-2xl',
  xl: 'rounded-2xl',
};

const DEFAULT_PALETTE: CompanionMonogramPalette = {
  bg: '#EAE3D7',
  ring: '#B8965A',
  ink: '#3D3830',
};

function getInitials(name: string): string {
  const parts = (name || 'C').trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'C';
  if (parts.length === 1) return parts[0].slice(0, 1).toUpperCase();
  return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
}

const CompanionAvatar: React.FC<CompanionAvatarProps> = ({
  name,
  avatarUrl,
  palette,
  size = 'md',
  shape = 'circle',
  ring = true,
  className = '',
}) => {
  const [imgFailed, setImgFailed] = useState(false);

  useEffect(() => {
    setImgFailed(false);
  }, [avatarUrl]);

  const resolvedAvatarUrl = resolveMigratedAssetUrl(avatarUrl);
  const activePalette = palette || DEFAULT_PALETTE;
  const radiusClass = shape === 'rounded' ? ROUNDED_RADIUS_BY_SIZE[size] : 'rounded-full';
  const showImage = Boolean(resolvedAvatarUrl && resolvedAvatarUrl.trim()) && !imgFailed;
  const initials = getInitials(name);
  const isTiny = size === '2xs';

  const shadowParts = [
    isTiny
      ? '0 1px 2px rgba(61, 56, 48, 0.16)'
      : '0 3px 8px rgba(61, 56, 48, 0.14), 0 1px 2px rgba(61, 56, 48, 0.10)',
    'inset 0 1px 0 rgba(255, 252, 245, 0.65)',
    isTiny ? 'inset 0 -1px 1px rgba(61, 56, 48, 0.12)' : 'inset 0 -2px 3px rgba(61, 56, 48, 0.12)',
  ];
  if (ring) {
    shadowParts.push(`inset 0 0 0 1px ${activePalette.ring}55`);
  }

  return (
    <div
      className={`relative shrink-0 overflow-hidden select-none flex items-center justify-center ${SIZE_CLASSES[size]} ${radiusClass} ${className}`}
      style={{
        backgroundColor: activePalette.bg,
        backgroundImage: showImage
          ? undefined
          : 'linear-gradient(145deg, rgba(255, 252, 245, 0.52) 0%, rgba(255, 252, 245, 0) 48%, rgba(61, 56, 48, 0.10) 100%)',
        color: activePalette.ink,
        boxShadow: shadowParts.join(', '),
      }}
      aria-label={name}
    >
      {showImage ? (
        <>
          <img
            src={resolvedAvatarUrl!.trim()}
            alt={`${name} portrait`}
            referrerPolicy="no-referrer"
            loading={size === '2xs' || size === 'xs' ? 'eager' : 'lazy'}
            decoding="async"
            onError={() => setImgFailed(true)}
            className="w-full h-full object-cover object-top"
          />
          <span
            aria-hidden="true"
            className="pointer-events-none absolute inset-0"
            style={{
              background:
                'linear-gradient(160deg, rgba(255, 252, 245, 0.22) 0%, rgba(255, 252, 245, 0) 45%, rgba(61, 56, 48, 0.10) 100%)',
              boxShadow: ring ? `inset 0 0 0 1px ${activePalette.ring}48` : undefined,
              borderRadius: 'inherit',
            }}
          />
        </>
      ) : (
        <span
          className="font-sans font-semibold tracking-wide leading-none"
          aria-hidden="true"
        >
          {initials}
        </span>
      )}
    </div>
  );
};

export default CompanionAvatar;
