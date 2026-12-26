/**
 * Deterministic cover artwork selector for Instant Clarity Signature Dossiers.
 *
 * Strictly reuses existing Life Portrait assets already migrated in `lib/supabaseAssets.ts`.
 * Zero new artwork generation, zero DB schema changes, zero picker UI.
 * The same report category + name + orderId always maps to the same subtle background image.
 */

import { getSupabaseImageUrl, type MigratedSrcImageFilename } from '../../../lib/supabaseAssets';

const RELATIONSHIP_ARTWORK: readonly MigratedSrcImageFilename[] = [
  'lp_wash_dusk_romantic_1797859230252.jpg',
  'lp_wash_plum_romantic_1797859228906.jpg',
  'lp_venus_v3_1797538049360.jpg',
  'lp_moon_v3_1797537805119.jpg',
];

const CAREER_ARTWORK: readonly MigratedSrcImageFilename[] = [
  'lp_sun_v3_1797537802444.jpg',
  'lp_saturn_v3_1797538473063.jpg',
  'lp_mars_v3_1797537804885.jpg',
];

const WEALTH_ARTWORK: readonly MigratedSrcImageFilename[] = [
  'lp_jupiter_v3_1797538050258.jpg',
  'lp_mercury_v3_1797538048082.jpg',
];

const FAMILY_ARTWORK: readonly MigratedSrcImageFilename[] = [
  'lp_moon_v3_1797537805119.jpg',
  'lp_jupiter_v3_1797538050258.jpg',
  'lp_wash_teal_romantic_1797859227770.jpg',
];

const GENERAL_ARTWORK: readonly MigratedSrcImageFilename[] = [
  'lp_sun_v4_1797538472054.jpg',
  'lp_saturn_v3_1797538473063.jpg',
  'lp_rahu_v3_1797538474240.jpg',
  'lp_ketu_v3_1797538473423.jpg',
  'lp_wash_indigo_romantic_1797859227267.jpg',
];

function stableStringHash(input: string): number {
  let hash = 2166136261;
  for (let i = 0; i < input.length; i++) {
    hash ^= input.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  return Math.abs(hash >>> 0);
}

export function getDossierCoverArtwork(params: {
  category?: string | null;
  reportName?: string | null;
  seed?: string | null;
}): { filename: MigratedSrcImageFilename; url: string } {
  const combined = `${params.category || ''} ${params.reportName || ''}`.toLowerCase();

  let pool: readonly MigratedSrcImageFilename[] = GENERAL_ARTWORK;
  if (/marriage|married|love|relationship|partner|spouse|compatib|synastry/.test(combined)) {
    pool = RELATIONSHIP_ARTWORK;
  } else if (/career|business|profession|calling|work|leadership|authority|vocation/.test(combined)) {
    pool = CAREER_ARTWORK;
  } else if (/wealth|finance|financial|money|prosperity|cashflow/.test(combined)) {
    pool = WEALTH_ARTWORK;
  } else if (/child|parent|family|wellbeing|health/.test(combined)) {
    pool = FAMILY_ARTWORK;
  }

  const key = `${params.category || ''}|${params.reportName || ''}|${params.seed || ''}`;
  const filename = pool[stableStringHash(key) % pool.length];
  return {
    filename,
    url: getSupabaseImageUrl(filename),
  };
}
