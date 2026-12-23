import React from 'react';
import {
  Baby,
  Briefcase,
  Coins,
  Compass,
  Gem,
  Heart,
  HeartHandshake,
  Hourglass,
  Layers,
  Orbit,
  Sparkles,
  Users,
} from 'lucide-react';
import type { InstantClarityTopicDTO } from './types';

export interface DimensionalIconTheme {
  surfaceGradient: string;
  cardGradient: string;
  borderHex: string;
  shadowRgba: string;
  iconColor: string;
  textHex: string;
  accentHex: string;
  activePillBg: string;
}

const DEFAULT_THEME: DimensionalIconTheme = {
  surfaceGradient: 'linear-gradient(155deg, #6A6156 0%, #4A453D 58%, #38342E 100%)',
  cardGradient: 'linear-gradient(180deg, #FDFBF7 0%, #F4EFE6 100%)',
  borderHex: 'rgba(61, 56, 48, 0.16)',
  shadowRgba: 'rgba(56, 52, 46, 0.24)',
  iconColor: '#FAF7F2',
  textHex: '#3D3830',
  accentHex: '#4A453D',
  activePillBg: 'linear-gradient(180deg, #564F46 0%, #3E3932 100%)',
};

const COLOR_TOKEN_THEMES: Record<string, DimensionalIconTheme> = {
  celestial_violet: {
    surfaceGradient: 'linear-gradient(155deg, #8677A6 0%, #6A5D85 55%, #514569 100%)',
    cardGradient: 'linear-gradient(180deg, #F8F5FC 0%, #EDE8F5 100%)',
    borderHex: 'rgba(106, 93, 133, 0.28)',
    shadowRgba: 'rgba(81, 69, 105, 0.26)',
    iconColor: '#FAF7F2',
    textHex: '#3F3454',
    accentHex: '#6A5D85',
    activePillBg: 'linear-gradient(180deg, #564F46 0%, #3E3932 100%)',
  },
  dusty_rose: {
    surfaceGradient: 'linear-gradient(155deg, #BA7A86 0%, #9C5C68 55%, #7D444F 100%)',
    cardGradient: 'linear-gradient(180deg, #FCF6F7 0%, #F4E7EA 100%)',
    borderHex: 'rgba(156, 92, 104, 0.26)',
    shadowRgba: 'rgba(125, 68, 79, 0.24)',
    iconColor: '#FAF7F2',
    textHex: '#593038',
    accentHex: '#9C5C68',
    activePillBg: 'linear-gradient(180deg, #564F46 0%, #3E3932 100%)',
  },
  dusk_plum: {
    surfaceGradient: 'linear-gradient(155deg, #987089 0%, #7A546C 55%, #5F3F54 100%)',
    cardGradient: 'linear-gradient(180deg, #FAF5F8 0%, #F1E8EE 100%)',
    borderHex: 'rgba(122, 84, 108, 0.26)',
    shadowRgba: 'rgba(95, 63, 84, 0.25)',
    iconColor: '#FAF7F2',
    textHex: '#4C3042',
    accentHex: '#7A546C',
    activePillBg: 'linear-gradient(180deg, #564F46 0%, #3E3932 100%)',
  },
  slate_blue: {
    surfaceGradient: 'linear-gradient(155deg, #6B8BA8 0%, #4E6B85 55%, #3B546B 100%)',
    cardGradient: 'linear-gradient(180deg, #F4F8FB 0%, #E7EEF4 100%)',
    borderHex: 'rgba(78, 107, 133, 0.26)',
    shadowRgba: 'rgba(59, 84, 107, 0.25)',
    iconColor: '#FAF7F2',
    textHex: '#2C4256',
    accentHex: '#4E6B85',
    activePillBg: 'linear-gradient(180deg, #564F46 0%, #3E3932 100%)',
  },
  muted_emerald: {
    surfaceGradient: 'linear-gradient(155deg, #438A6A 0%, #2D6A4F 55%, #204F3A 100%)',
    cardGradient: 'linear-gradient(180deg, #F3F8F5 0%, #E5EFE9 100%)',
    borderHex: 'rgba(45, 106, 79, 0.26)',
    shadowRgba: 'rgba(32, 79, 58, 0.24)',
    iconColor: '#FAF7F2',
    textHex: '#1F4735',
    accentHex: '#2D6A4F',
    activePillBg: 'linear-gradient(180deg, #564F46 0%, #3E3932 100%)',
  },
  warm_terracotta: {
    surfaceGradient: 'linear-gradient(155deg, #BA7E64 0%, #9E6249 55%, #7D4B36 100%)',
    cardGradient: 'linear-gradient(180deg, #FBF6F3 0%, #F2E9E3 100%)',
    borderHex: 'rgba(158, 98, 73, 0.26)',
    shadowRgba: 'rgba(125, 75, 54, 0.24)',
    iconColor: '#FAF7F2',
    textHex: '#5E3626',
    accentHex: '#9E6249',
    activePillBg: 'linear-gradient(180deg, #564F46 0%, #3E3932 100%)',
  },
  soft_sage: {
    surfaceGradient: 'linear-gradient(155deg, #7C9282 0%, #5F7464 55%, #485A4D 100%)',
    cardGradient: 'linear-gradient(180deg, #F5F8F5 0%, #E8EEE9 100%)',
    borderHex: 'rgba(95, 116, 100, 0.26)',
    shadowRgba: 'rgba(72, 90, 77, 0.24)',
    iconColor: '#FAF7F2',
    textHex: '#354439',
    accentHex: '#5F7464',
    activePillBg: 'linear-gradient(180deg, #564F46 0%, #3E3932 100%)',
  },
  aged_brass: {
    surfaceGradient: 'linear-gradient(155deg, #BE9F63 0%, #9A7C44 55%, #7A6030 100%)',
    cardGradient: 'linear-gradient(180deg, #FBF8F1 0%, #F2EBDC 100%)',
    borderHex: 'rgba(154, 124, 68, 0.30)',
    shadowRgba: 'rgba(122, 96, 48, 0.26)',
    iconColor: '#FAF7F2',
    textHex: '#544220',
    accentHex: '#9A7C44',
    activePillBg: 'linear-gradient(180deg, #564F46 0%, #3E3932 100%)',
  },
};

export function resolveTopicTheme(
  topic?: Pick<InstantClarityTopicDTO, 'colorToken' | 'slug'> | null
): DimensionalIconTheme {
  if (!topic) return DEFAULT_THEME;
  if (topic.colorToken && topic.colorToken in COLOR_TOKEN_THEMES) {
    return COLOR_TOKEN_THEMES[topic.colorToken];
  }
  const slug = (topic.slug || '').toLowerCase();
  if (slug.includes('birth') || slug.includes('chart')) return COLOR_TOKEN_THEMES.celestial_violet;
  if (slug.includes('married')) return COLOR_TOKEN_THEMES.dusk_plum;
  if (slug.includes('marriage')) return COLOR_TOKEN_THEMES.aged_brass;
  if (slug.includes('love') || slug.includes('relation')) return COLOR_TOKEN_THEMES.dusty_rose;
  if (slug.includes('career') || slug.includes('work')) return COLOR_TOKEN_THEMES.slate_blue;
  if (slug.includes('wealth') || slug.includes('finance') || slug.includes('money'))
    return COLOR_TOKEN_THEMES.muted_emerald;
  if (slug.includes('child') || slug.includes('family')) return COLOR_TOKEN_THEMES.warm_terracotta;
  if (slug.includes('phase') || slug.includes('timing') || slug.includes('dasha'))
    return COLOR_TOKEN_THEMES.soft_sage;
  return DEFAULT_THEME;
}

export function renderTopicIcon(
  topicSlug: string | null | undefined,
  className = 'h-4 w-4'
): React.ReactNode {
  const s = (topicSlug || '').toLowerCase();
  if (s.includes('birth') || s.includes('chart') || s.includes('core')) {
    return <Orbit className={className} />;
  }
  if (s.includes('married') || s.includes('spouse')) {
    return <HeartHandshake className={className} />;
  }
  if (s.includes('marriage') || s.includes('wedding')) {
    return <Gem className={className} />;
  }
  if (s.includes('love') || s.includes('dating') || s.includes('roman')) {
    return <Heart className={className} />;
  }
  if (s.includes('career') || s.includes('work') || s.includes('job')) {
    return <Briefcase className={className} />;
  }
  if (s.includes('wealth') || s.includes('money') || s.includes('finance')) {
    return <Coins className={className} />;
  }
  if (s.includes('child') || s.includes('family') || s.includes('progeny')) {
    return <Baby className={className} />;
  }
  if (s.includes('phase') || s.includes('timing') || s.includes('dasha') || s.includes('saturn')) {
    return <Hourglass className={className} />;
  }
  if (s.includes('synastry') || s.includes('compat')) {
    return <Users className={className} />;
  }
  if (s.includes('purpose') || s.includes('direction')) {
    return <Compass className={className} />;
  }
  if (s.includes('all')) {
    return <Layers className={className} />;
  }
  return <Sparkles className={className} />;
}

interface DimensionalIconBadgeProps {
  topic?: Pick<InstantClarityTopicDTO, 'colorToken' | 'slug'> | null;
  size?: 'sm' | 'md' | 'lg';
  className?: string;
}

/**
 * Tactile, Apple-inspired miniature mineral square with top rim highlight
 * and subtle colored drop shadow so catalogue rows carry real visual weight
 * without cluttering every row with card borders.
 */
export const DimensionalIconBadge: React.FC<DimensionalIconBadgeProps> = ({
  topic,
  size = 'sm',
  className = '',
}) => {
  const theme = resolveTopicTheme(topic);
  const boxClass =
    size === 'lg'
      ? 'h-10 w-10 rounded-[12px]'
      : size === 'md'
      ? 'h-8 w-8 rounded-[10px]'
      : 'h-7 w-7 rounded-[9px]';
  const iconClass =
    size === 'lg' ? 'h-5 w-5' : size === 'md' ? 'h-4 w-4' : 'h-3.5 w-3.5';

  return (
    <span
      aria-hidden="true"
      className={`inline-flex items-center justify-center shrink-0 relative overflow-hidden ${boxClass} ${className}`}
      style={{
        background: theme.surfaceGradient,
        color: theme.iconColor,
        boxShadow: `inset 0 1px 0 rgba(255,255,255,0.34), inset 0 -1.5px 0 rgba(30,26,22,0.18), 0 3px 6px -2px ${theme.shadowRgba}, 0 1px 2px rgba(45,40,34,0.16)`,
      }}
    >
      {renderTopicIcon(topic?.slug, iconClass)}
    </span>
  );
};
