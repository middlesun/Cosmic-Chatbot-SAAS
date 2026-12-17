import cosmicBackdropArt from '../../../src/assets/images/dasha_cosmic_backdrop_1797510354830.jpg';
import sunArt from '../../../src/assets/images/graha_sun_1797510354747.jpg';
import moonArt from '../../../src/assets/images/graha_moon_1797510357583.jpg';
import marsArt from '../../../src/assets/images/graha_mars_1797510357182.jpg';
import mercuryArt from '../../../src/assets/images/graha_mercury_1797509542773.jpg';
import jupiterArt from '../../../src/assets/images/graha_jupiter_1797509542892.jpg';
import saturnArt from '../../../src/assets/images/graha_saturn_1797510359212.jpg';
import rahuArt from '../../../src/assets/images/graha_rahu_1797510355894.jpg';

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
  Saturn: saturnArt,
  Rahu: rahuArt,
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
