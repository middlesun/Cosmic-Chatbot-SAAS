import React from 'react';
import CompanionAvatar from '../app/CompanionAvatar';
import type { PublicCompanionCard } from '../app/chatTypes';
import type { ConsultationAuthorSummary } from '../../lib/instantClaritySchema';

export type AuthorAttributionVariant = 'card' | 'inline' | 'header';

interface AuthorAttributionChipProps {
  author: ConsultationAuthorSummary;
  onSelect: (author: ConsultationAuthorSummary) => void;
  variant?: AuthorAttributionVariant;
  tone?: 'light' | 'dark';
  className?: string;
}

const DEFAULT_MONOGRAM_PALETTE = {
  bg: '#EAE3D7',
  ring: '#B8965A',
  ink: '#3D3830',
};

let companionsCache: { items: PublicCompanionCard[]; fetchedAt: number; tokenKey: string } | null =
  null;
const COMPANIONS_CACHE_TTL_MS = 60_000;

export function buildFallbackCompanionCard(
  author: ConsultationAuthorSummary
): PublicCompanionCard {
  return {
    id: author.id,
    slug: author.slug,
    name: author.name,
    age: 35,
    display_age_publicly: false,
    sex: 'neutral',
    card_subtitle: author.card_subtitle || author.primary_expertise || 'Consultant',
    tagline: author.primary_expertise || 'AI Astrological Practitioner',
    short_bio: `${author.name} is an AI practitioner focused on ${author.primary_expertise || 'astrological consultation'}.`,
    full_bio: `${author.name} is an AI practitioner focused on ${author.primary_expertise || 'astrological consultation'}. Sign in to read ${author.name}'s full profile and start a conversation.`,
    primary_expertise: author.primary_expertise || 'Astrology',
    secondary_expertise: [],
    category_tag: 'spiritual_guides',
    cultural_fluency: '',
    avatar_url: author.avatar_url || null,
    monogram_palette: {
      bg: author.monogram_palette?.bg || DEFAULT_MONOGRAM_PALETTE.bg,
      ring: author.monogram_palette?.ring || DEFAULT_MONOGRAM_PALETTE.ring,
      ink: author.monogram_palette?.ink || DEFAULT_MONOGRAM_PALETTE.ink,
    },
    skill_level: 'master',
    chat_style: 'reflective',
    tts_voice_profile: { rate: 1, pitch: 1 },
    supports_listening_cue: false,
    suggestions_enabled: true,
    sort_order: 99,
    is_active: author.is_active !== false,
  };
}

export async function resolveCompanionCardForProfile(
  author: ConsultationAuthorSummary,
  getAccessToken?: () => Promise<string | null>
): Promise<PublicCompanionCard> {
  const fallback = buildFallbackCompanionCard(author);
  if (!getAccessToken) return fallback;

  try {
    const token = await getAccessToken();
    if (!token) return fallback;

    const tokenKey = token.slice(-16);
    const now = Date.now();
    let list: PublicCompanionCard[] | null = null;
    if (
      companionsCache &&
      companionsCache.tokenKey === tokenKey &&
      now - companionsCache.fetchedAt < COMPANIONS_CACHE_TTL_MS
    ) {
      list = companionsCache.items;
    } else {
      const res = await fetch('/api/chat/companions', {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (res.ok) {
        const data = (await res.json()) as { companions?: PublicCompanionCard[] };
        if (Array.isArray(data.companions)) {
          list = data.companions;
          companionsCache = { items: list, fetchedAt: now, tokenKey };
        }
      }
    }

    if (list) {
      const match =
        list.find((c) => author.id && c.id === author.id) ||
        list.find((c) => author.slug && c.slug === author.slug);
      if (match) return match;
    }
  } catch {
    // Gracefully fall back to minimal card for preview/offline states
  }

  return fallback;
}

const AuthorAttributionChip: React.FC<AuthorAttributionChipProps> = ({
  author,
  onSelect,
  variant = 'card',
  tone = 'light',
  className = '',
}) => {
  const palette = {
    bg: author.monogram_palette?.bg || DEFAULT_MONOGRAM_PALETTE.bg,
    ring: author.monogram_palette?.ring || DEFAULT_MONOGRAM_PALETTE.ring,
    ink: author.monogram_palette?.ink || DEFAULT_MONOGRAM_PALETTE.ink,
  };
  const isDark = tone === 'dark';

  const handleClick = (e: React.MouseEvent<HTMLButtonElement>) => {
    e.preventDefault();
    e.stopPropagation();
    onSelect(author);
  };

  if (variant === 'card') {
    return (
      <button
        type="button"
        onClick={handleClick}
        aria-label={`Consultant: ${author.name}. View profile and consultations.`}
        className={`flex w-full min-w-0 items-center gap-1.5 min-h-[30px] text-left rounded-md px-0.5 py-0.5 transition-colors hover:text-[#2D2923] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#B8965A]/60 cursor-pointer ${className}`}
      >
        <CompanionAvatar
          name={author.name}
          avatarUrl={author.avatar_url}
          palette={palette}
          size="2xs"
          shape="circle"
          className="h-[18px] w-[18px] shrink-0"
        />
        <span className="truncate text-[11px] font-medium text-[#5C5449] leading-none">
          <span className="hidden sm:inline text-[#8B7355] font-normal">Consultant · </span>
          {author.name}
        </span>
      </button>
    );
  }

  if (variant === 'inline') {
    return (
      <button
        type="button"
        onClick={handleClick}
        aria-label={`Consultant: ${author.name}. View profile and consultations.`}
        className={`inline-flex max-w-full min-w-0 items-center gap-2 rounded-full border px-2.5 py-1 min-h-[32px] text-left transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#B8965A]/60 cursor-pointer ${
          isDark
            ? 'border-[#B8965A]/30 bg-[#F4EFE6]/[0.08] hover:border-[#B8965A]/55 hover:bg-[#F4EFE6]/[0.14]'
            : 'border-[#3D3830]/12 bg-[#FAF7F2] hover:border-[#B8965A]/55 hover:bg-[#F3EDE3]'
        } ${className}`}
      >
        <CompanionAvatar
          name={author.name}
          avatarUrl={author.avatar_url}
          palette={palette}
          size="2xs"
          shape="circle"
          className="h-[20px] w-[20px] shrink-0"
        />
        <span
          className={`truncate text-[11.5px] leading-none ${
            isDark ? 'text-[#F4EFE6]' : 'text-[#3D3830]'
          }`}
        >
          <span
            className={`text-[10px] font-semibold uppercase tracking-[0.08em] mr-1.5 ${
              isDark ? 'text-[#D2B47C]' : 'text-[#8B7355]'
            }`}
          >
            Consultant
          </span>
          <span className="font-semibold">{author.name}</span>
        </span>
      </button>
    );
  }

  return (
    <button
      type="button"
      onClick={handleClick}
      aria-label={`Consultant: ${author.name}. View profile and consultations.`}
      className={`inline-flex max-w-full min-w-0 items-center gap-2.5 rounded-xl border px-3 py-2 min-h-[42px] text-left transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#B8965A]/60 cursor-pointer ${
        isDark
          ? 'border-[#B8965A]/30 bg-[#F4EFE6]/[0.08] hover:border-[#B8965A]/55 hover:bg-[#F4EFE6]/[0.14]'
          : 'border-[#3D3830]/12 bg-[#FAF7F2] hover:border-[#B8965A]/55 hover:bg-[#F3EDE3]'
      } ${className}`}
    >
      <CompanionAvatar
        name={author.name}
        avatarUrl={author.avatar_url}
        palette={palette}
        size="xs"
        shape="circle"
        className="h-6 w-6 shrink-0"
      />
      <div className="min-w-0 flex-1">
        <p
          className={`text-[9.5px] font-semibold uppercase tracking-[0.1em] leading-none ${
            isDark ? 'text-[#D2B47C]' : 'text-[#8B7355]'
          }`}
        >
          Consultant
        </p>
        <p
          className={`mt-0.5 truncate text-[12.5px] font-semibold leading-tight ${
            isDark ? 'text-[#F4EFE6]' : 'text-[#2D2923]'
          }`}
        >
          {author.name}
          {author.primary_expertise ? (
            <span className={`font-normal ${isDark ? 'text-[#C8C0B4]' : 'text-[#8B8275]'}`}>
              {' '}
              · {author.primary_expertise}
            </span>
          ) : null}
        </p>
      </div>
    </button>
  );
};

export default AuthorAttributionChip;
