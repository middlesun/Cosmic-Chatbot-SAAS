import React from 'react';
import CompanionAvatar from './CompanionAvatar';
import { normalizeCouncilSlug } from '../../lib/vedicTypes';
import type { ChatCatalog, CompanionMonogramPalette } from './chatTypes';

const COUNCIL_TRADITION_LABELS: Record<string, string> = {
  vedic_astrologer: 'Vedic',
  parashari: 'Parashari',
  kp_precision: 'KP',
  jaimini: 'Jaimini',
  western_astrologer: 'Western',
  modern_astrologer: 'Western',
  hellenistic_astrologer: 'Hellenistic',
  tarot_reader: 'Tarot',
  numerologist: 'Numerology',
  learn_astrology: 'Learn',
};

const COUNCIL_MONOLITH_PALETTES: Record<string, CompanionMonogramPalette> = {
  vedic_astrologer: { bg: '#EAE3D7', ring: 'rgba(184,150,90,0.45)', ink: '#3D3830' },
  parashari: { bg: '#EFE6D2', ring: 'rgba(184,150,90,0.50)', ink: '#5C4620' },
  kp_precision: { bg: '#E5E8EC', ring: 'rgba(92,102,115,0.40)', ink: '#323A45' },
  jaimini: { bg: '#F0E2DC', ring: 'rgba(122,62,54,0.38)', ink: '#6B342D' },
  western_astrologer: { bg: '#E4E5EE', ring: 'rgba(84,90,130,0.38)', ink: '#323654' },
  modern_astrologer: { bg: '#E3EBE5', ring: 'rgba(45,106,79,0.38)', ink: '#254F3B' },
  hellenistic_astrologer: { bg: '#E8E1D6', ring: 'rgba(107,89,67,0.42)', ink: '#3D3428' },
  tarot_reader: { bg: '#EFE2E4', ring: 'rgba(138,76,88,0.38)', ink: '#5D2E38' },
  numerologist: { bg: '#E9EAE0', ring: 'rgba(108,112,72,0.40)', ink: '#42452B' },
  learn_astrology: { bg: '#EAE3D7', ring: 'rgba(184,150,90,0.45)', ink: '#3D3830' },
};

const DEFAULT_COUNCIL_PALETTE: CompanionMonogramPalette = {
  bg: '#EAE3D7',
  ring: 'rgba(184,150,90,0.45)',
  ink: '#3D3830',
};

export function getCouncilTraditionBadge(slug?: string | null): string {
  const norm = normalizeCouncilSlug(slug);
  return COUNCIL_TRADITION_LABELS[norm] || 'Vedic';
}

export function getCouncilAvatarPalette(slug?: string | null): CompanionMonogramPalette {
  const norm = normalizeCouncilSlug(slug);
  return COUNCIL_MONOLITH_PALETTES[norm] || DEFAULT_COUNCIL_PALETTE;
}

export function resolveCouncilExpertAvatarUrl(
  slug?: string | null,
  catalog?: ChatCatalog | null
): string | null {
  if (!slug || !catalog?.experts) return null;
  const norm = normalizeCouncilSlug(slug);
  const entry = catalog.experts.find((e) => normalizeCouncilSlug(e.slug) === norm);
  const url = entry?.avatar_url;
  return typeof url === 'string' && url.trim().length > 0 ? url.trim() : null;
}

export interface AstrologerAvatarProps {
  name: string;
  slug?: string | null;
  avatarUrl?: string | null;
  palette?: CompanionMonogramPalette | null;
  size?: '2xs' | 'xs' | 'sm' | 'md' | 'lg' | 'xl';
  className?: string;
}

export const AstrologerAvatar: React.FC<AstrologerAvatarProps> = ({
  name,
  slug,
  avatarUrl,
  palette,
  size = 'xs',
  className = '',
}) => {
  return (
    <CompanionAvatar
      name={name || 'Astrologer'}
      avatarUrl={avatarUrl || null}
      palette={palette || getCouncilAvatarPalette(slug)}
      size={size}
      shape="circle"
      className={className}
    />
  );
};

export default AstrologerAvatar;
