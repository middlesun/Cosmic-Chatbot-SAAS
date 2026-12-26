import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { Compass } from 'lucide-react';

interface HeroGuidanceCardItem {
  id: string;
  title: string;
  imageSrc: string;
  imageAlt: string;
  to: string;
  fallbackGradient: string;
}

const HERO_GUIDANCE_CARDS: readonly HeroGuidanceCardItem[] = [
  {
    id: 'love-relationship-slate-gold',
    title: 'Love & Relationship',
    imageSrc: '/assets/aistudio/7a1efcf3-8491-42d0-b6bb-1e6b58cd4ce6_03fd1358.png',
    imageAlt: 'Painterly champagne-gold heart against brushed slate background',
    to: '/app/life-portrait?preview=1&domain=relationships',
    fallbackGradient: 'from-[#222831] via-[#2E3642] to-[#1B2028]',
  },
  {
    id: 'marriage-married-life-slate-gold',
    title: 'Marriage & Married Life',
    imageSrc: '/assets/aistudio/6d14cf61-e1dc-4295-b44f-f715d682d260_d8767002.png',
    imageAlt: 'Painterly champagne-gold solitaire ring against brushed slate background',
    to: '/app/chat?preview=1&new=1&topic=marriage',
    fallbackGradient: 'from-[#222831] via-[#2E3642] to-[#1B2028]',
  },
  {
    id: 'career-success-slate-gold',
    title: 'Career & Success',
    imageSrc: '/assets/aistudio/5e6d886e-b3c9-466d-bace-f8cf0dba9ab4_e85e5f9e.png',
    imageAlt: 'Painterly champagne-gold rising bar chart and arrow against brushed slate background',
    to: '/app/life-portrait?preview=1&domain=career',
    fallbackGradient: 'from-[#222831] via-[#2E3642] to-[#1B2028]',
  },
  {
    id: 'wealth-fortune-slate-gold',
    title: 'Wealth & Fortune',
    imageSrc: '/assets/aistudio/4447608d-4965-433e-a2d9-274538b1ad42_fb6794c3.png',
    imageAlt: 'Painterly champagne-gold faceted diamond against brushed slate background',
    to: '/app/life-portrait?preview=1&domain=wealth',
    fallbackGradient: 'from-[#222831] via-[#2E3642] to-[#1B2028]',
  },
];

const HeroGuidanceCard: React.FC<{ item: HeroGuidanceCardItem }> = ({ item }) => {
  const [imageFailed, setImageFailed] = useState(false);

  return (
    <Link
      to={item.to}
      aria-label={item.title}
      className="group flex w-full flex-col items-start text-left min-w-0 rounded-[16px] sm:rounded-[20px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#B8965A] focus-visible:ring-offset-4 focus-visible:ring-offset-[#FAF7F2]"
    >
      <div className="relative aspect-[4/3] w-full overflow-hidden rounded-[16px] sm:rounded-[20px] bg-[#25221E] ring-1 ring-[#3D3830]/10 shadow-[0_8px_24px_-12px_rgba(61,56,48,0.18)] transition-[transform,box-shadow] duration-300 ease-out motion-safe:group-hover:-translate-y-1 group-hover:ring-[#B8965A]/60 group-hover:shadow-[0_20px_38px_-14px_rgba(61,56,48,0.28)]">
        {!imageFailed ? (
          <img
            src={item.imageSrc}
            alt={item.imageAlt}
            loading="eager"
            referrerPolicy="no-referrer"
            onError={() => setImageFailed(true)}
            className="h-full w-full object-cover object-center transition-transform duration-500 ease-out motion-safe:group-hover:scale-[1.035]"
          />
        ) : (
          <div
            className={`flex h-full w-full flex-col items-center justify-center gap-2.5 bg-gradient-to-br ${item.fallbackGradient} px-4 sm:px-6 text-center`}
          >
            <Compass className="h-6 w-6 sm:h-7 sm:w-7 text-[#E5C98E]" aria-hidden="true" />
            <span className="font-cc-recoleta text-sm sm:text-base font-semibold text-[#F4EFE6]">
              {item.title}
            </span>
          </div>
        )}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 rounded-[16px] sm:rounded-[20px] ring-1 ring-inset ring-[#F4EFE6]/10 transition-opacity duration-300 group-hover:ring-[#E5C98E]/30"
        />
      </div>

      <span className="mt-2.5 sm:mt-3.5 w-full px-0.5 text-left font-['Plus_Jakarta_Sans',sans-serif] text-[15px] sm:text-[18px] lg:text-[20px] font-semibold tracking-[-0.016em] leading-snug text-[#3D3830] transition-colors duration-200 group-hover:text-[#1F1C18]">
        {item.title}
      </span>
    </Link>
  );
};

export const HeroGuidanceCardsSection: React.FC = () => {
  return (
    <section
      id="quick-guidance-cards"
      aria-label="Explore astrology guidance areas"
      className="bg-[#FAF7F2] px-5 sm:px-6 pt-6 pb-16 sm:pt-8 sm:pb-20 lg:pt-10 lg:pb-24"
    >
      <div className="mx-auto max-w-7xl">
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-x-3.5 gap-y-6 sm:gap-x-6 sm:gap-y-8 lg:gap-x-6">
          {HERO_GUIDANCE_CARDS.map((item) => (
            <HeroGuidanceCard key={item.id} item={item} />
          ))}
        </div>
      </div>
    </section>
  );
};

export default HeroGuidanceCardsSection;
