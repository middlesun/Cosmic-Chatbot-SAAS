import { getSupabaseImageUrl } from '../../../lib/supabaseAssets';
import cosmicBackdropArt from '../../../src/assets/images/dasha_obsidian_brass_plate.jpg';
import ketuArt from '../../../src/assets/images/graha_ketu_right_1798701066295.jpg';

const sunArt = getSupabaseImageUrl('graha_sun_1797510354747.jpg');
const moonArt = getSupabaseImageUrl('graha_moon_1797510357583.jpg');
const marsArt = getSupabaseImageUrl('graha_mars_1797510357182.jpg');
const mercuryArt = getSupabaseImageUrl('graha_mercury_1797509542773.jpg');
const jupiterArt = getSupabaseImageUrl('graha_jupiter_1797509542892.jpg');
const venusArt = getSupabaseImageUrl('graha_venus_right_1797537046271.jpg');
const saturnArt = getSupabaseImageUrl('graha_saturn_1797510359212.jpg');
const rahuArt = getSupabaseImageUrl('graha_rahu_1797510355894.jpg');

/**
 * Client-only registry of CosmicCouncil's canonical Graha & cosmic interface paintings.
 *
 * Strictly imported only by browser UI modules (never by Node/Worker server routes
 * or shared helpers imported by `server.ts`, because `tsx` cannot import `.jpg`).
 */
export const DASHA_COSMIC_BACKDROP_ART = cosmicBackdropArt;

export const GRAHA_ARTWORK_REGISTRY: Partial<Record<string, string>> = {
  Sun: sunArt,
  Moon: moonArt,
  Mars: marsArt,
  Mercury: mercuryArt,
  Jupiter: jupiterArt,
  Venus: venusArt,
  Saturn: saturnArt,
  Rahu: rahuArt,
  Ketu: ketuArt,
};

export function getGrahaArtwork(planet: string | null | undefined): string | undefined {
  if (!planet) return undefined;
  return GRAHA_ARTWORK_REGISTRY[planet];
}

export function getGrahaArtworkClassName(planet: string | null | undefined): string {
  // Crop outer linen border cleanly on Moon until regenerated edge-to-edge
  if (planet === 'Moon') {
    return 'pointer-events-none select-none absolute inset-0 h-full w-full object-cover object-right scale-[1.12]';
  }
  return 'pointer-events-none select-none absolute inset-0 h-full w-full object-cover object-right';
}
