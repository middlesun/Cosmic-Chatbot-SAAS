/**
 * Isomorphic curated media asset library for CosmicCouncil cards, banners, heroes, and backdrops.
 *
 * - Stores verified Pexels photo IDs + semantic metadata (themes, mood, orientation, usages).
 * - Automatically strips tracking params and serves fast, dimension-matched CDN URLs.
 * - Supports future per-asset Supabase Storage overrides (`storageUrl`) with zero caller changes.
 * - Zero external dependencies (safe in browser, Node, and Cloudflare Workers).
 *
 * Batches recorded:
 *   Set 1 (76 unique assets): Sun / Sunrise / Golden Hour, Solar Eclipses, Sunbeams & Forests, Full & Crescent Moons, Twilight Skies.
 *   Set 2 (49 unique assets): Mars / Desert / Red Rock / Canyons, Space / Cosmos / Planets, Fire / Embers / Lava, Silhouettes / Dusk, Water / Ripples, Compass / Time / Stars / Manuscripts.
 *   Set 3 (46 unique assets): Vintage Compasses, Planets, Twilight & Crescent Moons, Golden Temple & Sacred Architecture, Starlit Snowy Mountains, Abstract Textures.
 *   Set 5 (85 unique assets): Roses, Twilight & Aurora Borealis, Silk/Velvet Fabrics, Misty Lakes & Valleys, Stone Archways & Cloisters, Hourglasses, Misty/Winter Evergreen Forests.
 *   Set 6 (15 unique assets): Roses, Pastel & Dramatic Skies, Calm Waters, Pearls/Jewelry/Candlelight, Dried Flowers & Books.
 *   Set 7 (28 unique assets): Solar & Lunar Eclipses, Blood Moons, Dark Hallways & Ruins, Swirl Smoke, Misty Towers & Fog Roads.
 *   Set 8 (23 unique assets): Vintage Globes, Ancient Manuscripts & Books, Diya Lamps & Candles, Incense Smoke, Calligraphy & Journals.
 *   Set 9 (22 unique assets): Couple Coffee Moments, Wedding & Engagement Rings, Couples on Sunset Shores.
 */

export type MediaAssetOrientation = 'landscape' | 'portrait' | 'square';

export type MediaAssetMood =
  | 'warm-amber'
  | 'dramatic-gold'
  | 'obsidian-night'
  | 'cool-twilight'
  | 'dusk-plum'
  | 'misty-sage';

export type MediaAssetUsage = 'thumbnail' | 'card' | 'banner' | 'hero' | 'backdrop';

export type MediaAssetTheme =
  | 'sun'
  | 'sunbeams'
  | 'moon'
  | 'full-moon'
  | 'crescent-moon'
  | 'eclipse'
  | 'celestial'
  | 'dawn'
  | 'dusk'
  | 'warmth'
  | 'sky'
  | 'clouds'
  | 'twilight'
  | 'mist'
  | 'calm'
  | 'dramatic'
  | 'forest'
  | 'ocean'
  | 'mountain'
  | 'reflection'
  | 'silhouette'
  | 'travel'
  | 'transition'
  | 'career'
  | 'wealth'
  | 'love'
  | 'marriage'
  | 'wellbeing'
  | 'evolution'
  | 'wisdom'
  | 'mars'
  | 'desert'
  | 'canyon'
  | 'red-rock'
  | 'fire'
  | 'water'
  | 'mercury'
  | 'compass'
  | 'manuscript'
  | 'stars'
  | 'cosmos'
  | 'planet'
  | 'time'
  | 'temple'
  | 'city'
  | 'snow'
  | 'abstract'
  | 'rose'
  | 'aurora'
  | 'fabric'
  | 'archway'
  | 'hourglass'
  | 'jewelry'
  | 'candle'
  | 'smoke';

export interface MediaAssetRecord {
  id: string;
  slug: string;
  title: string;
  ext: 'jpeg' | 'png';
  orientation: MediaAssetOrientation;
  width?: number;
  height?: number;
  mood: MediaAssetMood;
  themes: MediaAssetTheme[];
  usages: MediaAssetUsage[];
  /** Batch number (e.g. 1 = Set 1, 2 = Set 2) */
  set: number;
  /** Optional mirrored Supabase Storage URL; when set, takes precedence over Pexels CDN */
  storageUrl?: string;
}

export type MediaSizePreset = 'thumbnail' | 'card' | 'banner' | 'hero' | 'backdrop' | 'square';

const PEXELS_PRESET_QUERY: Record<MediaSizePreset, string> = {
  thumbnail: 'auto=compress&cs=tinysrgb&w=480&h=320&fit=crop',
  card: 'auto=compress&cs=tinysrgb&w=800&h=520&fit=crop',
  banner: 'auto=compress&cs=tinysrgb&w=1280&h=480&fit=crop',
  hero: 'auto=compress&cs=tinysrgb&w=1600&h=900&fit=crop',
  backdrop: 'auto=compress&cs=tinysrgb&w=1600',
  square: 'auto=compress&cs=tinysrgb&w=640&h=640&fit=crop',
};

export const MEDIA_ASSETS: ReadonlyArray<MediaAssetRecord> = [
  { id: '41060058', slug: 'serene-sunrise-over-cove-island-park-waters', title: "Serene Sunrise Over Cove Island Park Waters", ext: 'jpeg', orientation: 'landscape', mood: 'warm-amber', themes: ["sun","dawn","career","transition","ocean","calm"], usages: ["card","backdrop","banner","hero","thumbnail"], set: 1 },
  { id: '9465358', slug: 'ocean-waves-during-golden-hour', title: "Ocean Waves During Golden Hour", ext: 'jpeg', orientation: 'landscape', mood: 'warm-amber', themes: ["sun","dusk","warmth","ocean","calm","wealth"], usages: ["card","backdrop","banner","hero"], set: 1 },
  { id: '35589514', slug: 'dramatic-sunrise-with-vibrant-orange-clouds', title: "Dramatic Sunrise with Vibrant Orange Clouds", ext: 'jpeg', orientation: 'landscape', width: 5184, height: 3456, mood: 'dramatic-gold', themes: ["sun","dawn","career","transition","dusk","warmth","sky","clouds","wealth","dramatic"], usages: ["card","backdrop","banner","hero","thumbnail"], set: 1 },
  { id: '11896981', slug: 'silhouette-of-trees-during-sunset', title: "Silhouette of Trees During Sunset", ext: 'jpeg', orientation: 'landscape', mood: 'warm-amber', themes: ["sun","dusk","warmth","forest","wellbeing","silhouette"], usages: ["card","backdrop","banner","hero"], set: 1 },
  { id: '40057945', slug: 'golden-sunrise-over-kellogg-landscape', title: "Golden Sunrise Over Kellogg Landscape", ext: 'jpeg', orientation: 'landscape', width: 8640, height: 5760, mood: 'warm-amber', themes: ["sun","dawn","career","transition","wealth"], usages: ["card","backdrop","banner","hero"], set: 1 },
  { id: '13289658', slug: 'sea-of-clouds', title: "Sea of Clouds", ext: 'jpeg', orientation: 'landscape', mood: 'warm-amber', themes: ["sky","clouds"], usages: ["card","backdrop","banner","hero","thumbnail"], set: 1 },
  { id: '9706882', slug: 'silhouette-of-trees-during-sunset', title: "Silhouette of Trees during Sunset", ext: 'jpeg', orientation: 'landscape', mood: 'warm-amber', themes: ["sun","dusk","warmth","forest","wellbeing","silhouette"], usages: ["card","backdrop","banner","hero"], set: 1 },
  { id: '41757068', slug: 'stunning-sunrise-over-cove-island-park-stamford', title: "Stunning Sunrise over Cove Island Park, Stamford", ext: 'jpeg', orientation: 'landscape', width: 8481, height: 5654, mood: 'warm-amber', themes: ["sun","dawn","career","transition","ocean","calm","dramatic"], usages: ["card","backdrop","banner","hero"], set: 1 },
  { id: '31961888', slug: 'serene-sunrise-over-misty-lake-in-weaver-mn', title: "Serene Sunrise Over Misty Lake in Weaver, MN", ext: 'jpeg', orientation: 'landscape', mood: 'misty-sage', themes: ["sun","dawn","career","transition","ocean","calm","mist"], usages: ["card","backdrop","banner","hero","thumbnail"], set: 1 },
  { id: '40576160', slug: 'majestic-mountain-sunset-over-silhouetted-peaks', title: "Majestic Mountain Sunset over Silhouetted Peaks", ext: 'jpeg', orientation: 'landscape', mood: 'dramatic-gold', themes: ["sun","dusk","warmth","mountain","career","silhouette","dramatic"], usages: ["card","backdrop","banner","hero"], set: 1 },
  { id: '38310865', slug: 'golden-sunrise-over-ocean-horizon', title: "Golden Sunrise Over Ocean Horizon", ext: 'jpeg', orientation: 'landscape', mood: 'warm-amber', themes: ["sun","dawn","career","transition","ocean","calm","wealth"], usages: ["card","backdrop","banner","hero"], set: 1 },
  { id: '41205574', slug: 'dramatic-ocean-sunset-with-vibrant-clouds', title: "Dramatic Ocean Sunset with Vibrant Clouds", ext: 'jpeg', orientation: 'landscape', width: 5183, height: 3455, mood: 'dramatic-gold', themes: ["sun","dusk","warmth","ocean","calm","sky","clouds","dramatic"], usages: ["card","backdrop","banner","hero","thumbnail"], set: 1 },
  { id: '35684382', slug: 'stunning-orange-sunset-over-calm-ocean-waters', title: "Stunning Orange Sunset Over Calm Ocean Waters", ext: 'jpeg', orientation: 'landscape', mood: 'warm-amber', themes: ["sun","dusk","warmth","ocean","calm","wealth","dramatic"], usages: ["card","backdrop","banner","hero","thumbnail"], set: 1 },
  { id: '34423116', slug: 'dramatic-cape-town-sunset-over-ocean-horizon', title: "Dramatic Cape Town Sunset over Ocean Horizon", ext: 'jpeg', orientation: 'landscape', mood: 'dramatic-gold', themes: ["sun","dusk","warmth","ocean","calm","dramatic"], usages: ["card","backdrop","banner","hero"], set: 1 },
  { id: '28640143', slug: 'breathtaking-sunrise-over-calm-reflective-lake', title: "Breathtaking Sunrise Over Calm Reflective Lake", ext: 'jpeg', orientation: 'landscape', width: 5166, height: 3874, mood: 'warm-amber', themes: ["sun","dawn","career","transition","ocean","calm","reflection","dramatic"], usages: ["card","backdrop","banner","hero","thumbnail"], set: 1 },
  { id: '537013', slug: 'golden-hour', title: "Golden Hour", ext: 'jpeg', orientation: 'landscape', mood: 'warm-amber', themes: ["sun","dusk","warmth","wealth"], usages: ["card","backdrop","banner","hero"], set: 1 },
  { id: '15644349', slug: 'sun-rising-above-the-thick-cloud-cover', title: "Sun Rising Above the Thick Cloud Cover", ext: 'jpeg', orientation: 'landscape', mood: 'warm-amber', themes: ["sun","sky","clouds"], usages: ["card","backdrop","banner","hero"], set: 1 },
  { id: '40278717', slug: 'serene-sunset-over-the-horizon-in-vietnam', title: "Serene Sunset Over the Horizon in Vietnam", ext: 'jpeg', orientation: 'landscape', mood: 'warm-amber', themes: ["sun","dusk","warmth","calm"], usages: ["card","backdrop","banner","hero","thumbnail"], set: 1 },
  { id: '38996351', slug: 'stunning-solar-eclipse-with-baily-s-beads-effect', title: "Stunning Solar Eclipse with Baily's Beads Effect", ext: 'jpeg', orientation: 'landscape', width: 2304, height: 1842, mood: 'obsidian-night', themes: ["eclipse","evolution","celestial","dramatic"], usages: ["card","backdrop","banner","hero","thumbnail"], set: 1 },
  { id: '39021945', slug: 'spectacular-solar-eclipse-with-corona-and-sunlight', title: "Spectacular Solar Eclipse with Corona and Sunlight", ext: 'jpeg', orientation: 'landscape', width: 2915, height: 1943, mood: 'obsidian-night', themes: ["eclipse","evolution","celestial","sun","dramatic"], usages: ["card","backdrop","banner","hero","thumbnail"], set: 1 },
  { id: '38996349', slug: 'dramatic-solar-eclipse-with-corona', title: "Dramatic Solar Eclipse with Corona", ext: 'jpeg', orientation: 'landscape', width: 2304, height: 1842, mood: 'obsidian-night', themes: ["eclipse","evolution","celestial","dramatic"], usages: ["card","backdrop","banner","hero","thumbnail"], set: 1 },
  { id: '38994488', slug: 'partial-solar-eclipse-at-sunset-behind-trees', title: "Partial Solar Eclipse at Sunset Behind Trees", ext: 'jpeg', orientation: 'landscape', mood: 'obsidian-night', themes: ["eclipse","evolution","celestial","sun","dusk","warmth","forest","wellbeing"], usages: ["card","backdrop","banner","hero","thumbnail"], set: 1 },
  { id: '39007228', slug: 'solar-eclipse-totality-captured-in-valencia', title: "Solar Eclipse Totality Captured in Valencia", ext: 'jpeg', orientation: 'landscape', width: 6682, height: 4455, mood: 'obsidian-night', themes: ["eclipse","evolution","celestial"], usages: ["card","backdrop","banner","hero","thumbnail"], set: 1 },
  { id: '14688083', slug: 'sunbeams-around-thick-clouds', title: "Sunbeams Around Thick Clouds", ext: 'jpeg', orientation: 'landscape', width: 5568, height: 3712, mood: 'dramatic-gold', themes: ["sun","sky","clouds","sunbeams","wisdom"], usages: ["card","backdrop","banner","hero","thumbnail"], set: 1 },
  { id: '38368141', slug: 'dramatic-sunbeams-through-fluffy-clouds', title: "Dramatic Sunbeams Through Fluffy Clouds", ext: 'jpeg', orientation: 'landscape', width: 4288, height: 2848, mood: 'dramatic-gold', themes: ["sun","sky","clouds","sunbeams","wisdom","dramatic"], usages: ["card","backdrop","banner","hero","thumbnail"], set: 1 },
  { id: '41749298', slug: 'dramatic-clouds-with-sunbeams-in-blue-sky', title: "Dramatic Clouds with Sunbeams in Blue Sky", ext: 'jpeg', orientation: 'landscape', mood: 'cool-twilight', themes: ["sun","sky","clouds","sunbeams","wisdom","dramatic"], usages: ["card","backdrop","banner","hero","thumbnail"], set: 1 },
  { id: '25652963', slug: 'sunbeams-behind-cloud-at-sunset', title: "Sunbeams behind Cloud at Sunset", ext: 'jpeg', orientation: 'landscape', width: 5536, height: 3691, mood: 'dramatic-gold', themes: ["sun","dusk","warmth","sky","clouds","sunbeams","wisdom"], usages: ["card","backdrop","banner","hero","thumbnail"], set: 1 },
  { id: '14027695', slug: 'scenic-view-of-the-dramatic-sun-in-the-sky', title: "Scenic View of the Dramatic Sun in the Sky", ext: 'jpeg', orientation: 'landscape', mood: 'dramatic-gold', themes: ["sun","sky","dramatic"], usages: ["card","backdrop","banner","hero"], set: 1 },
  { id: '5653302', slug: 'scenic-sky-with-sunbeams-at-sunset', title: "Scenic Sky with Sunbeams at Sunset", ext: 'jpeg', orientation: 'landscape', mood: 'dramatic-gold', themes: ["sun","dusk","warmth","sky","sunbeams","wisdom"], usages: ["card","backdrop","banner","hero","thumbnail"], set: 1 },
  { id: '209788', slug: 'silhouette-photography-of-tree-during-sunset', title: "Silhouette Photography of Tree during Sunset", ext: 'jpeg', orientation: 'landscape', mood: 'warm-amber', themes: ["sun","dusk","warmth","forest","wellbeing","silhouette"], usages: ["card","backdrop","banner","hero"], set: 1 },
  { id: '17579375', slug: 'orange-world', title: "Orange World", ext: 'jpeg', orientation: 'landscape', mood: 'dramatic-gold', themes: ["sun","dusk","warmth","wealth"], usages: ["card","backdrop","banner","hero"], set: 1 },
  { id: '57543', slug: 'trees-under-blue-sky-and-white-clouds', title: "Trees Under Blue Sky and White Clouds", ext: 'jpeg', orientation: 'landscape', mood: 'cool-twilight', themes: ["forest","wellbeing","sky","clouds"], usages: ["card","backdrop","banner","hero","thumbnail"], set: 1 },
  { id: '14332271', slug: 'sunbeams-over-marsh', title: "Sunbeams over Marsh", ext: 'jpeg', orientation: 'landscape', width: 3200, height: 1948, mood: 'misty-sage', themes: ["sun","forest","wellbeing","ocean","calm","sunbeams","wisdom"], usages: ["card","backdrop","banner","hero","thumbnail"], set: 1 },
  { id: '32622179', slug: 'sunlit-forest-scene-with-morning-mist', title: "Sunlit Forest Scene with Morning Mist", ext: 'jpeg', orientation: 'landscape', width: 5639, height: 3759, mood: 'misty-sage', themes: ["dawn","career","transition","forest","wellbeing","mist","calm"], usages: ["card","backdrop","banner","hero","thumbnail"], set: 1 },
  { id: '15927251', slug: 'sunbeams-over-forest-at-sunset', title: "Sunbeams over Forest at Sunset", ext: 'jpeg', orientation: 'landscape', mood: 'dramatic-gold', themes: ["sun","dusk","warmth","forest","wellbeing","sunbeams","wisdom"], usages: ["card","backdrop","banner","hero","thumbnail"], set: 1 },
  { id: '16216499', slug: 'sunlight-on-yellow-sky-over-forest', title: "Sunlight on Yellow Sky over Forest", ext: 'jpeg', orientation: 'landscape', width: 6240, height: 4160, mood: 'warm-amber', themes: ["sun","forest","wellbeing","sky","wealth"], usages: ["card","backdrop","banner","hero"], set: 1 },
  { id: '6227185', slug: 'sunlight-over-forest-on-swamp', title: "Sunlight over Forest on Swamp", ext: 'jpeg', orientation: 'landscape', mood: 'misty-sage', themes: ["sun","forest","wellbeing"], usages: ["card","backdrop","banner","hero"], set: 1 },
  { id: '28714652', slug: 'golden-sunrise-over-misty-forest-bog', title: "Golden Sunrise Over Misty Forest Bog", ext: 'jpeg', orientation: 'landscape', mood: 'misty-sage', themes: ["sun","dawn","career","transition","forest","wellbeing","mist","calm","wealth"], usages: ["card","backdrop","banner","hero","thumbnail"], set: 1 },
  { id: '4226566', slug: 'silhouette-of-trees-on-the-hill-during-sunset', title: "Silhouette of Trees on the Hill During Sunset", ext: 'jpeg', orientation: 'landscape', width: 4365, height: 2797, mood: 'warm-amber', themes: ["sun","dusk","warmth","forest","wellbeing","silhouette"], usages: ["card","backdrop","banner","hero"], set: 1 },
  { id: '5488409', slug: 'silhouette-of-trees-during-sunrise', title: "Silhouette of Trees During Sunrise", ext: 'jpeg', orientation: 'landscape', mood: 'warm-amber', themes: ["sun","dawn","career","transition","forest","wellbeing","silhouette"], usages: ["card","backdrop","banner","hero"], set: 1 },
  { id: '3473659', slug: 'green-and-brown-trees-near-road', title: "Green and Brown Trees Near Road", ext: 'jpeg', orientation: 'landscape', mood: 'misty-sage', themes: ["forest","wellbeing","transition","career"], usages: ["card","backdrop","banner","hero"], set: 1 },
  { id: '8616008', slug: 'branches-of-trees-in-the-pathway-in-the-forest', title: "Branches of Trees in the Pathway in the Forest", ext: 'jpeg', orientation: 'landscape', mood: 'misty-sage', themes: ["forest","wellbeing","transition","career"], usages: ["card","backdrop","banner","hero"], set: 1 },
  { id: '41740783', slug: 'enchanted-autumn-forest-with-sunlight-filtering-through-trees', title: "Enchanted Autumn Forest with Sunlight Filtering Through Trees", ext: 'jpeg', orientation: 'landscape', mood: 'misty-sage', themes: ["sun","forest","wellbeing","dramatic"], usages: ["card","backdrop","banner","hero"], set: 1 },
  { id: '30372935', slug: 'golden-sunrise-over-mugla-s-misty-mountains', title: "Golden Sunrise Over Mugla's Misty Mountains", ext: 'jpeg', orientation: 'landscape', mood: 'misty-sage', themes: ["sun","dawn","career","transition","mountain","mist","calm","wealth"], usages: ["card","backdrop","banner","hero","thumbnail"], set: 1 },
  { id: '41409796', slug: 'sunrise-over-misty-forest-in-birresborn', title: "Sunrise Over Misty Forest in Birresborn", ext: 'jpeg', orientation: 'landscape', mood: 'misty-sage', themes: ["sun","dawn","career","transition","forest","wellbeing","mist","calm"], usages: ["card","backdrop","banner","hero","thumbnail"], set: 1 },
  { id: '29607492', slug: 'golden-sunlight-through-misty-trees-at-dawn', title: "Golden Sunlight Through Misty Trees at Dawn", ext: 'jpeg', orientation: 'landscape', mood: 'misty-sage', themes: ["sun","dawn","career","transition","forest","wellbeing","mist","calm","wealth"], usages: ["card","backdrop","banner","hero","thumbnail"], set: 1 },
  { id: '23990746', slug: 'beautiful-sunset-hidden-by-trees', title: "Beautiful Sunset Hidden by Trees", ext: 'jpeg', orientation: 'landscape', mood: 'warm-amber', themes: ["sun","dusk","warmth","forest","wellbeing"], usages: ["card","backdrop","banner","hero"], set: 1 },
  { id: '6195826', slug: 'a-silhouette-of-trees-during-the-golden-hour', title: "A Silhouette of Trees during the Golden Hour", ext: 'jpeg', orientation: 'landscape', mood: 'warm-amber', themes: ["sun","dusk","warmth","forest","wellbeing","silhouette","wealth"], usages: ["card","backdrop","banner","hero"], set: 1 },
  { id: '28587412', slug: 'golden-sun-rays-illuminate-misty-morning-field', title: "Golden Sun Rays Illuminate Misty Morning Field", ext: 'jpeg', orientation: 'landscape', mood: 'misty-sage', themes: ["sun","dawn","career","transition","forest","wellbeing","mist","calm","sunbeams","wisdom","wealth"], usages: ["card","backdrop","banner","hero","thumbnail"], set: 1 },
  { id: '39335277', slug: 'full-moon-in-clear-night-sky', title: "Full Moon in Clear Night Sky", ext: 'jpeg', orientation: 'landscape', width: 7008, height: 4672, mood: 'obsidian-night', themes: ["moon","celestial","wellbeing","full-moon","sky"], usages: ["card","backdrop","banner","hero","thumbnail"], set: 1 },
  { id: '30264827', slug: 'full-moon-in-night-sky-over-israel', title: "Full Moon in Night Sky Over Israel", ext: 'png', orientation: 'landscape', mood: 'warm-amber', themes: ["moon","celestial","wellbeing","full-moon","sky"], usages: ["card","backdrop","banner","hero","thumbnail"], set: 1 },
  { id: '40605236', slug: 'full-moon-in-a-dark-night-sky', title: "Full Moon in a Dark Night Sky", ext: 'jpeg', orientation: 'landscape', mood: 'obsidian-night', themes: ["moon","celestial","wellbeing","full-moon","sky"], usages: ["card","backdrop","banner","hero","thumbnail"], set: 1 },
  { id: '12639122', slug: 'yellow-full-moon-behind-the-clouds', title: "Yellow Full Moon Behind the Clouds", ext: 'jpeg', orientation: 'landscape', mood: 'warm-amber', themes: ["moon","celestial","wellbeing","full-moon","sky","clouds","wealth"], usages: ["card","backdrop","banner","hero","thumbnail"], set: 1 },
  { id: '26637618', slug: 'silhouetted-airplane-flying-on-the-background-of-a-full-moon', title: "Silhouetted Airplane Flying on the Background of a Full Moon", ext: 'jpeg', orientation: 'landscape', mood: 'warm-amber', themes: ["moon","celestial","wellbeing","full-moon","travel","transition","silhouette"], usages: ["card","backdrop","thumbnail"], set: 1 },
  { id: '9890304', slug: 'full-moon-in-dark-night-sky', title: "Full Moon in Dark Night Sky", ext: 'jpeg', orientation: 'landscape', mood: 'obsidian-night', themes: ["moon","celestial","wellbeing","full-moon","sky"], usages: ["card","backdrop","banner","hero","thumbnail"], set: 1 },
  { id: '10877209', slug: 'full-moon-in-dark-night-sky', title: "Full Moon in Dark Night Sky", ext: 'jpeg', orientation: 'landscape', mood: 'obsidian-night', themes: ["moon","celestial","wellbeing","full-moon","sky"], usages: ["card","backdrop","banner","hero","thumbnail"], set: 1 },
  { id: '15018956', slug: 'photo-of-full-moon-on-the-sky', title: "Photo of Full Moon on the Sky", ext: 'jpeg', orientation: 'landscape', mood: 'warm-amber', themes: ["moon","celestial","wellbeing","full-moon","sky"], usages: ["card","backdrop","banner","hero","thumbnail"], set: 1 },
  { id: '11709620', slug: 'full-moon-in-dark-night-sky', title: "Full Moon in Dark Night Sky", ext: 'jpeg', orientation: 'landscape', width: 3825, height: 2551, mood: 'obsidian-night', themes: ["moon","celestial","wellbeing","full-moon","sky"], usages: ["card","backdrop","banner","hero","thumbnail"], set: 1 },
  { id: '11093130', slug: 'a-full-moon-in-a-dark-sky', title: "A Full Moon in a Dark Sky", ext: 'jpeg', orientation: 'landscape', mood: 'obsidian-night', themes: ["moon","celestial","wellbeing","full-moon","sky"], usages: ["card","backdrop","banner","hero","thumbnail"], set: 1 },
  { id: '8887975', slug: 'close-up-of-the-full-moon', title: "Close up of the Full Moon", ext: 'jpeg', orientation: 'landscape', mood: 'warm-amber', themes: ["moon","celestial","wellbeing","full-moon"], usages: ["card","backdrop","thumbnail"], set: 1 },
  { id: '34196319', slug: 'full-moon-in-dramatic-night-sky', title: "Full Moon in Dramatic Night Sky", ext: 'jpeg', orientation: 'landscape', mood: 'dramatic-gold', themes: ["moon","celestial","wellbeing","full-moon","sky","dramatic"], usages: ["card","backdrop","banner","hero","thumbnail"], set: 1 },
  { id: '10531646', slug: 'yellow-full-moon-in-dark-sky', title: "Yellow Full Moon in Dark Sky", ext: 'jpeg', orientation: 'landscape', mood: 'obsidian-night', themes: ["moon","celestial","wellbeing","full-moon","sky","wealth"], usages: ["card","backdrop","banner","hero","thumbnail"], set: 1 },
  { id: '324627', slug: 'scenic-view-of-purple-sky', title: "Scenic View of Purple Sky", ext: 'jpeg', orientation: 'landscape', mood: 'dusk-plum', themes: ["sky","twilight","love"], usages: ["card","backdrop","banner","hero"], set: 1 },
  { id: '5707618', slug: 'crescent-moon-in-orange-clouds-in-the-blue-sky', title: "Crescent Moon in Orange Clouds in the Blue Sky", ext: 'jpeg', orientation: 'landscape', width: 5184, height: 3456, mood: 'cool-twilight', themes: ["moon","celestial","wellbeing","crescent-moon","dusk","warmth","sky","clouds","wealth"], usages: ["card","backdrop","banner","hero","thumbnail"], set: 1 },
  { id: '17355217', slug: 'crescent-moon-on-the-sky', title: "Crescent Moon on the Sky", ext: 'jpeg', orientation: 'landscape', mood: 'warm-amber', themes: ["moon","celestial","wellbeing","crescent-moon","sky"], usages: ["card","backdrop","banner","hero","thumbnail"], set: 1 },
  { id: '18929901', slug: 'moon-crescent-in-twilight-sky-over-mountains', title: "Moon Crescent in Twilight Sky over Mountains", ext: 'jpeg', orientation: 'landscape', mood: 'cool-twilight', themes: ["moon","celestial","wellbeing","crescent-moon","mountain","career","sky","twilight","love"], usages: ["card","backdrop","banner","hero","thumbnail"], set: 1 },
  { id: '40310277', slug: 'crescent-moon-with-colorful-sunset-clouds', title: "Crescent Moon with Colorful Sunset Clouds", ext: 'jpeg', orientation: 'landscape', mood: 'warm-amber', themes: ["moon","celestial","wellbeing","crescent-moon","sun","dusk","warmth","sky","clouds"], usages: ["card","backdrop","banner","hero","thumbnail"], set: 1 },
  { id: '16964727', slug: 'crescent-moon-at-dawn', title: "Crescent Moon at Dawn", ext: 'jpeg', orientation: 'landscape', mood: 'warm-amber', themes: ["moon","celestial","wellbeing","crescent-moon","dawn","career","transition"], usages: ["card","backdrop","banner","hero","thumbnail"], set: 1 },
  { id: '9951174', slug: 'thin-crescent-moon-in-the-pink-evening-sky', title: "Thin Crescent Moon in the Pink Evening Sky", ext: 'jpeg', orientation: 'landscape', mood: 'dusk-plum', themes: ["moon","celestial","wellbeing","crescent-moon","sky","twilight","love"], usages: ["card","backdrop","banner","hero","thumbnail"], set: 1 },
  { id: '7239279', slug: 'half-moon-in-purple-sky-at-sunset', title: "Half moon in purple sky at sunset", ext: 'jpeg', orientation: 'landscape', width: 6000, height: 4000, mood: 'dusk-plum', themes: ["moon","celestial","wellbeing","sun","dusk","warmth","sky","twilight","love"], usages: ["card","backdrop","banner","hero"], set: 1 },
  { id: '5753883', slug: 'crescent-moon-in-the-blue-and-orange-sky', title: "Crescent Moon in the Blue and Orange Sky", ext: 'jpeg', orientation: 'landscape', width: 3881, height: 2582, mood: 'warm-amber', themes: ["moon","celestial","wellbeing","crescent-moon","dusk","warmth","sky","wealth"], usages: ["card","backdrop","banner","hero","thumbnail"], set: 1 },
  { id: '35642533', slug: 'crescent-moon-in-dramatic-twilight-sky', title: "Crescent Moon in Dramatic Twilight Sky", ext: 'jpeg', orientation: 'landscape', mood: 'cool-twilight', themes: ["moon","celestial","wellbeing","crescent-moon","sky","twilight","love","dramatic"], usages: ["card","backdrop","banner","hero","thumbnail"], set: 1 },
  { id: '6891566', slug: 'silhouette-of-mountain-under-the-blue-sky', title: "Silhouette of Mountain Under the Blue Sky", ext: 'jpeg', orientation: 'landscape', mood: 'cool-twilight', themes: ["mountain","career","sky","silhouette"], usages: ["card","backdrop","banner","hero"], set: 1 },
  { id: '39420179', slug: 'crescent-moon-in-a-vibrant-twilight-sky', title: "Crescent Moon in a Vibrant Twilight Sky", ext: 'jpeg', orientation: 'landscape', mood: 'dusk-plum', themes: ["moon","celestial","wellbeing","crescent-moon","sky","twilight","love","dramatic"], usages: ["card","backdrop","banner","hero","thumbnail"], set: 1 },
  { id: '39328074', slug: 'moon-against-twilight-sky-over-villardeciervos', title: "Moon Against Twilight Sky Over Villardeciervos", ext: 'jpeg', orientation: 'landscape', mood: 'cool-twilight', themes: ["moon","celestial","wellbeing","sky","twilight","love"], usages: ["card","backdrop","banner","hero"], set: 1 },
  { id: '37082064', slug: 'serene-sunrise-over-cove-island-park-waterscape', title: "Serene Sunrise Over Cove Island Park Waterscape", ext: 'jpeg', orientation: 'landscape', mood: 'warm-amber', themes: ["sun","dawn","career","transition","ocean","calm"], usages: ["card","backdrop","banner","hero","thumbnail"], set: 1 },
  // Set 2 — Mars / Desert / Red Rock / Canyons (14)
  { id: '8092908', slug: 'brown-rock-formations-under-white-sky', title: "Brown Rock Formations Under White Sky", ext: 'jpeg', orientation: 'landscape', width: 3872, height: 2592, mood: 'warm-amber', themes: ["mars","desert","canyon","red-rock","mountain","sky","career"], usages: ["card","backdrop","banner","hero","thumbnail"], set: 2 },
  { id: '6221496', slug: 'scenic-view-of-a-monument-valley', title: "Scenic View of a Monument Valley", ext: 'jpeg', orientation: 'landscape', mood: 'warm-amber', themes: ["mars","desert","canyon","red-rock","mountain","career","travel"], usages: ["card","backdrop","banner","hero","thumbnail"], set: 2 },
  { id: '27733103', slug: 'the-desert-landscape-with-red-rocks-and-a-storm', title: "The desert landscape with red rocks and a storm", ext: 'jpeg', orientation: 'landscape', mood: 'dramatic-gold', themes: ["mars","desert","red-rock","canyon","dramatic","transition","sky"], usages: ["card","backdrop","banner","hero","thumbnail"], set: 2 },
  { id: '12035670', slug: 'bushes-on-desert-near-mountains', title: "Bushes on Desert Near Mountains", ext: 'jpeg', orientation: 'landscape', mood: 'warm-amber', themes: ["mars","desert","mountain","calm","wellbeing","travel"], usages: ["card","backdrop","banner","hero","thumbnail"], set: 2 },
  { id: '17227562', slug: 'barren-rugged-mountains', title: "Barren Rugged Mountains", ext: 'jpeg', orientation: 'landscape', mood: 'cool-twilight', themes: ["mars","desert","mountain","career","dramatic","transition"], usages: ["card","backdrop","banner","hero","thumbnail"], set: 2 },
  { id: '13572580', slug: 'aerial-view-of-grand-canyons-edge', title: "Aerial View of Grand Canyons Edge", ext: 'jpeg', orientation: 'landscape', width: 5154, height: 3436, mood: 'dramatic-gold', themes: ["mars","desert","canyon","red-rock","mountain","career","wealth","dramatic"], usages: ["card","backdrop","banner","hero","thumbnail"], set: 2 },
  { id: '37897041', slug: 'stunning-red-rock-landscape-at-sunset', title: "Stunning Red Rock Landscape at Sunset", ext: 'jpeg', orientation: 'landscape', mood: 'dramatic-gold', themes: ["mars","desert","red-rock","canyon","sun","dusk","warmth","dramatic"], usages: ["card","backdrop","banner","hero","thumbnail"], set: 2 },
  { id: '27508760', slug: 'a-rainbow-in-the-sky', title: "A rainbow in the sky", ext: 'jpeg', orientation: 'landscape', width: 4243, height: 2522, mood: 'warm-amber', themes: ["sky","clouds","calm","transition","wellbeing","warmth"], usages: ["card","backdrop","banner","hero","thumbnail"], set: 2 },
  { id: '8677496', slug: 'photo-of-cliff-during-dusk', title: "Photo of Cliff During Dusk", ext: 'jpeg', orientation: 'landscape', mood: 'dusk-plum', themes: ["canyon","mountain","dusk","twilight","transition","career","silhouette"], usages: ["card","backdrop","banner","hero","thumbnail"], set: 2 },
  { id: '34749448', slug: 'majestic-red-rock-formations-in-moab-utah', title: "Majestic Red Rock Formations in Moab, Utah", ext: 'jpeg', orientation: 'landscape', mood: 'warm-amber', themes: ["mars","desert","red-rock","canyon","mountain","career","travel"], usages: ["card","backdrop","banner","hero","thumbnail"], set: 2 },
  { id: '6047135', slug: 'arches-national-park-in-moab-utah', title: "Arches National Park in Moab, Utah", ext: 'jpeg', orientation: 'landscape', mood: 'warm-amber', themes: ["mars","desert","red-rock","canyon","travel","transition","career"], usages: ["card","backdrop","banner","hero","thumbnail"], set: 2 },
  { id: '32289522', slug: 'stunning-view-of-monument-valley-at-sunset', title: "Stunning View of Monument Valley at Sunset", ext: 'jpeg', orientation: 'landscape', mood: 'dramatic-gold', themes: ["mars","desert","red-rock","canyon","sun","dusk","warmth","career"], usages: ["card","backdrop","banner","hero","thumbnail"], set: 2 },
  { id: '9532526', slug: 'brown-rocky-mountain-cliffs-under-the-sky', title: "Brown Rocky Mountain Cliffs Under the Sky", ext: 'jpeg', orientation: 'landscape', width: 7847, height: 4414, mood: 'warm-amber', themes: ["mars","desert","mountain","canyon","sky","career"], usages: ["card","backdrop","banner","hero","thumbnail"], set: 2 },
  { id: '6130723', slug: 'brown-rocky-mountain-under-blue-sky', title: "Brown Rocky Mountain Under Blue Sky", ext: 'jpeg', orientation: 'landscape', mood: 'cool-twilight', themes: ["mars","mountain","canyon","sky","calm","career"], usages: ["card","backdrop","banner","hero","thumbnail"], set: 2 },
  // Set 2 — Space / Cosmos / Planets / Lunar Eclipse (6)
  { id: '12498801', slug: 'moon-in-space', title: "Moon in Space", ext: 'jpeg', orientation: 'landscape', width: 3840, height: 2160, mood: 'obsidian-night', themes: ["moon","full-moon","cosmos","planet","celestial","stars","evolution"], usages: ["card","backdrop","banner","hero","thumbnail"], set: 2 },
  { id: '20337601', slug: 'planet-in-cosmos', title: "Planet in Cosmos", ext: 'jpeg', orientation: 'landscape', width: 7680, height: 4320, mood: 'obsidian-night', themes: ["planet","cosmos","celestial","stars","evolution","dramatic","transition"], usages: ["card","backdrop","banner","hero","thumbnail"], set: 2 },
  { id: '12491595', slug: 'moon-in-the-night-sky', title: "Moon in the Night Sky", ext: 'jpeg', orientation: 'landscape', mood: 'obsidian-night', themes: ["moon","cosmos","celestial","sky","stars","calm"], usages: ["card","backdrop","banner","hero","thumbnail"], set: 2 },
  { id: '20337611', slug: 'moon-in-galaxy', title: "Moon in Galaxy", ext: 'jpeg', orientation: 'landscape', width: 7680, height: 4320, mood: 'obsidian-night', themes: ["moon","cosmos","planet","stars","celestial","evolution","dramatic"], usages: ["card","backdrop","banner","hero","thumbnail"], set: 2 },
  { id: '20337596', slug: 'half-of-planet-in-space', title: "Half of Planet in Space", ext: 'jpeg', orientation: 'landscape', mood: 'obsidian-night', themes: ["planet","cosmos","celestial","stars","transition","evolution"], usages: ["card","backdrop","banner","hero","thumbnail"], set: 2 },
  { id: '20337600', slug: 'moon-in-eclipse', title: "Moon in Eclipse", ext: 'jpeg', orientation: 'landscape', mood: 'obsidian-night', themes: ["moon","eclipse","cosmos","celestial","transition","evolution","dramatic"], usages: ["card","backdrop","banner","hero","thumbnail"], set: 2 },
  // Set 2 — Fire / Embers / Lava (7; 18299586 BBQ food excluded)
  { id: '38575200', slug: 'glowing-embers-creating-a-fiery-mosaic', title: "Glowing Embers Creating a Fiery Mosaic", ext: 'jpeg', orientation: 'landscape', mood: 'dramatic-gold', themes: ["fire","mars","warmth","dramatic","wealth","evolution"], usages: ["card","backdrop","banner","hero","thumbnail"], set: 2 },
  { id: '33011264', slug: 'glowing-red-hot-coals-in-a-fire-pit', title: "Glowing Red-Hot Coals in a Fire Pit", ext: 'jpeg', orientation: 'landscape', width: 8640, height: 5750, mood: 'dramatic-gold', themes: ["fire","mars","warmth","dramatic","wealth"], usages: ["card","backdrop","banner","hero","thumbnail"], set: 2 },
  { id: '9175257', slug: 'close-up-shot-of-burning-charcoals', title: "Close-Up Shot of Burning Charcoals", ext: 'jpeg', orientation: 'landscape', mood: 'dramatic-gold', themes: ["fire","mars","warmth","dramatic","transition"], usages: ["card","backdrop","banner","hero","thumbnail"], set: 2 },
  { id: '6303015', slug: 'a-close-up-shot-of-a-glowing-hot-charcoal', title: "A Close-up Shot of a Glowing Hot Charcoal", ext: 'jpeg', orientation: 'landscape', mood: 'dramatic-gold', themes: ["fire","mars","warmth","wealth","dramatic"], usages: ["card","backdrop","banner","hero","thumbnail"], set: 2 },
  { id: '15936612', slug: 'fire-at-night', title: "Fire at Night", ext: 'jpeg', orientation: 'landscape', mood: 'obsidian-night', themes: ["fire","mars","warmth","dramatic","evolution","transition"], usages: ["card","backdrop","banner","hero","thumbnail"], set: 2 },
  { id: '4581194', slug: 'lava-in-crack-in-rocks', title: "Lava in Crack in Rocks", ext: 'jpeg', orientation: 'landscape', mood: 'dramatic-gold', themes: ["fire","mars","red-rock","dramatic","transition","evolution"], usages: ["card","backdrop","banner","hero","thumbnail"], set: 2 },
  // Set 2 — Silhouettes / Dusk / Sunset (10; 693004 uses ext: 'png')
  { id: '41561427', slug: 'serene-sunset-over-long-island-sound', title: "Serene Sunset Over Long Island Sound", ext: 'jpeg', orientation: 'landscape', width: 4239, height: 2825, mood: 'warm-amber', themes: ["sun","dusk","ocean","water","calm","warmth","love"], usages: ["card","backdrop","banner","hero","thumbnail"], set: 2 },
  { id: '18215755', slug: 'leafless-tree-branches-against-a-red-sky-at-sunset', title: "Leafless Tree Branches Against a Red Sky at Sunset", ext: 'jpeg', orientation: 'landscape', mood: 'dramatic-gold', themes: ["silhouette","dusk","sky","forest","transition","dramatic"], usages: ["card","backdrop","banner","hero","thumbnail"], set: 2 },
  { id: '14317121', slug: 'silhouette-of-trees-during-sunset', title: "Silhouette of Trees during Sunset", ext: 'jpeg', orientation: 'landscape', mood: 'warm-amber', themes: ["silhouette","forest","dusk","sun","warmth","wellbeing"], usages: ["card","backdrop","banner","hero","thumbnail"], set: 2 },
  { id: '693004', slug: 'silhouette-photo-of-building', title: "Silhouette Photo of Building", ext: 'png', orientation: 'landscape', width: 6000, height: 4000, mood: 'cool-twilight', themes: ["silhouette","dusk","career","sky","twilight"], usages: ["card","backdrop","banner","hero","thumbnail"], set: 2 },
  { id: '41861099', slug: 'silhouette-at-sunrise-in-stamford-connecticut', title: "Silhouette at Sunrise in Stamford, Connecticut", ext: 'jpeg', orientation: 'landscape', width: 5616, height: 3744, mood: 'warm-amber', themes: ["silhouette","dawn","sun","career","transition","calm"], usages: ["card","backdrop","banner","hero","thumbnail"], set: 2 },
  { id: '35315854', slug: 'stunning-ocean-sunset-with-silhouette-coastline', title: "Stunning Ocean Sunset with Silhouette Coastline", ext: 'jpeg', orientation: 'landscape', mood: 'warm-amber', themes: ["silhouette","ocean","water","dusk","sun","warmth","love","marriage"], usages: ["card","backdrop","banner","hero","thumbnail"], set: 2 },
  { id: '11636090', slug: 'silhouette-of-cranes-under-cloudy-sky', title: "Silhouette of Cranes under Cloudy Sky", ext: 'jpeg', orientation: 'landscape', mood: 'cool-twilight', themes: ["silhouette","clouds","sky","career","transition"], usages: ["card","backdrop","banner","hero","thumbnail"], set: 2 },
  { id: '29208659', slug: 'vibrant-tree-silhouette-against-sunset-sky', title: "Vibrant Tree Silhouette Against Sunset Sky", ext: 'jpeg', orientation: 'landscape', mood: 'dramatic-gold', themes: ["silhouette","forest","dusk","sun","sky","warmth","dramatic"], usages: ["card","backdrop","banner","hero","thumbnail"], set: 2 },
  { id: '8626454', slug: 'a-silhouette-of-a-tree-during-a-twilight', title: "A Silhouette of a Tree during a Twilight", ext: 'jpeg', orientation: 'landscape', mood: 'dusk-plum', themes: ["silhouette","forest","twilight","dusk","calm","wisdom"], usages: ["card","backdrop","banner","hero","thumbnail"], set: 2 },
  { id: '2387456', slug: 'silhouette-photo-of-mountains-during-golden-hour', title: "Silhouette Photo of Mountains During Golden Hour", ext: 'jpeg', orientation: 'landscape', mood: 'warm-amber', themes: ["silhouette","mountain","dusk","sun","warmth","career","wealth"], usages: ["card","backdrop","banner","hero","thumbnail"], set: 2 },
  // Set 2 — Water / Ripples / Waves (6)
  { id: '36208537', slug: 'close-up-of-rippling-water-surface-in-sunlight', title: "Close-up of Rippling Water Surface in Sunlight", ext: 'jpeg', orientation: 'landscape', width: 4288, height: 2848, mood: 'warm-amber', themes: ["water","ocean","mercury","sun","reflection","calm","love"], usages: ["card","backdrop","banner","hero","thumbnail"], set: 2 },
  { id: '11673926', slug: 'photo-of-water-surface', title: "Photo of Water Surface", ext: 'jpeg', orientation: 'landscape', width: 6240, height: 4160, mood: 'cool-twilight', themes: ["water","ocean","mercury","reflection","calm","wellbeing","marriage"], usages: ["card","backdrop","banner","hero","thumbnail"], set: 2 },
  { id: '9398213', slug: 'close-up-photo-of-a-wavy-water', title: "Close-Up Photo of a Wavy Water", ext: 'jpeg', orientation: 'landscape', width: 12492, height: 8328, mood: 'cool-twilight', themes: ["water","ocean","mercury","reflection","calm","love","twilight"], usages: ["card","backdrop","banner","hero","thumbnail"], set: 2 },
  { id: '36712324', slug: 'dark-rippling-water-surface-with-bubbles', title: "Dark Rippling Water Surface with Bubbles", ext: 'jpeg', orientation: 'landscape', width: 4927, height: 3284, mood: 'obsidian-night', themes: ["water","mercury","reflection","calm","transition","wellbeing"], usages: ["card","backdrop","banner","hero","thumbnail"], set: 2 },
  { id: '1439227', slug: 'close-up-photography-of-body-of-water', title: "Close-Up Photography of Body of Water", ext: 'jpeg', orientation: 'landscape', mood: 'cool-twilight', themes: ["water","ocean","mercury","reflection","calm","love"], usages: ["card","backdrop","banner","hero","thumbnail"], set: 2 },
  { id: '34155538', slug: 'serene-dark-blue-ocean-waves-captured-close-up', title: "Serene Dark Blue Ocean Waves Captured Close-Up", ext: 'jpeg', orientation: 'landscape', mood: 'obsidian-night', themes: ["water","ocean","mercury","calm","twilight","marriage","love"], usages: ["card","backdrop","banner","hero","thumbnail"], set: 2 },
  // Set 2 — Mercury / Compass / Maps / Time / Stars / Manuscripts / Wisdom (8)
  { id: '14436275', slug: 'gold-compass-and-a-rope-on-a-map', title: "Gold Compass and a Rope on a Map", ext: 'jpeg', orientation: 'landscape', mood: 'warm-amber', themes: ["compass","mercury","career","travel","wealth","wisdom","time"], usages: ["card","backdrop","banner","hero","thumbnail"], set: 2 },
  { id: '14436278', slug: 'compass-and-map-on-a-desk', title: "Compass and Map on a Desk", ext: 'jpeg', orientation: 'landscape', width: 6000, height: 4000, mood: 'warm-amber', themes: ["compass","mercury","career","travel","wisdom","wealth"], usages: ["card","backdrop","banner","hero","thumbnail"], set: 2 },
  { id: '35442480', slug: 'vintage-pocket-watch-on-an-antique-world-map', title: "Vintage Pocket Watch on an Antique World Map", ext: 'jpeg', orientation: 'landscape', mood: 'warm-amber', themes: ["time","compass","mercury","transition","career","wisdom","travel"], usages: ["card","backdrop","banner","hero","thumbnail"], set: 2 },
  { id: '18309523', slug: 'stars-in-the-night-sky', title: "Stars in the Night Sky", ext: 'jpeg', orientation: 'landscape', width: 8256, height: 5504, mood: 'obsidian-night', themes: ["stars","cosmos","celestial","sky","twilight","wisdom","evolution"], usages: ["card","backdrop","banner","hero","thumbnail"], set: 2 },
  { id: '30432708', slug: 'vibrant-twilight-sky-with-crescent-moon', title: "Vibrant Twilight Sky with Crescent Moon", ext: 'jpeg', orientation: 'landscape', width: 6016, height: 4000, mood: 'dusk-plum', themes: ["twilight","crescent-moon","moon","sky","stars","love","marriage","celestial"], usages: ["card","backdrop","banner","hero","thumbnail"], set: 2 },
  { id: '36697375', slug: 'vintage-calligraphy-with-classic-ink-pen', title: "Vintage Calligraphy with Classic Ink Pen", ext: 'jpeg', orientation: 'landscape', mood: 'warm-amber', themes: ["manuscript","wisdom","mercury","career","time"], usages: ["card","backdrop","banner","hero","thumbnail"], set: 2 },
  { id: '38156129', slug: 'antique-manuscript-with-quill-pen-on-wooden-table', title: "Antique Manuscript with Quill Pen on Wooden Table", ext: 'jpeg', orientation: 'landscape', mood: 'warm-amber', themes: ["manuscript","wisdom","mercury","time","career"], usages: ["card","backdrop","banner","hero","thumbnail"], set: 2 },
  // Set 3 — Vintage Compasses / Navigation (2)
  { id: '697662', slug: 'beige-analog-compass', title: "Beige Analog Compass", ext: 'jpeg', orientation: 'landscape', mood: 'warm-amber', themes: ["compass","mercury","career","travel","wisdom","time"], usages: ["card","backdrop","banner","hero","thumbnail"], set: 3 },
  { id: '6593988', slug: 'vintage-compass', title: "Vintage Compass", ext: 'jpeg', orientation: 'landscape', mood: 'warm-amber', themes: ["compass","mercury","career","travel","wealth","wisdom","time"], usages: ["card","backdrop","banner","hero","thumbnail"], set: 3 },
  // Set 3 — Sun / Planets / Cosmos (1)
  { id: '12491775', slug: 'sun-and-planets', title: "Sun and Planets", ext: 'jpeg', orientation: 'landscape', mood: 'obsidian-night', themes: ["sun","planet","cosmos","celestial","stars","evolution","dramatic"], usages: ["card","backdrop","banner","hero","thumbnail"], set: 3 },
  // Set 3 — Twilight / Crescent Moons / Dusk / Skylines (17)
  { id: '12638563', slug: 'silhouette-of-mountain-during-sunset', title: "Silhouette of Mountain during Sunset", ext: 'jpeg', orientation: 'landscape', mood: 'warm-amber', themes: ["silhouette","mountain","dusk","sun","warmth","career"], usages: ["card","backdrop","banner","hero","thumbnail"], set: 3 },
  { id: '15204389', slug: 'crescent-moon-in-the-blue-night-sky', title: "Crescent Moon in the Blue Night Sky", ext: 'jpeg', orientation: 'landscape', mood: 'cool-twilight', themes: ["crescent-moon","moon","sky","celestial","calm","love","twilight"], usages: ["card","backdrop","banner","hero","thumbnail"], set: 3 },
  { id: '31777009', slug: 'serene-twilight-sky-with-crescent-moon', title: "Serene Twilight Sky with Crescent Moon", ext: 'jpeg', orientation: 'landscape', mood: 'dusk-plum', themes: ["twilight","crescent-moon","moon","sky","calm","love","marriage","celestial"], usages: ["card","backdrop","banner","hero","thumbnail"], set: 3 },
  { id: '6999131', slug: 'moon-above-mountains-during-late-sunset', title: "Moon Above Mountains During Late Sunset", ext: 'jpeg', orientation: 'landscape', mood: 'dusk-plum', themes: ["moon","mountain","dusk","twilight","celestial","career","transition"], usages: ["card","backdrop","banner","hero","thumbnail"], set: 3 },
  { id: '10189434', slug: 'silhouette-of-mountain-during-night-time', title: "Silhouette of Mountain during Night Time", ext: 'jpeg', orientation: 'landscape', mood: 'obsidian-night', themes: ["silhouette","mountain","sky","twilight","calm","career"], usages: ["card","backdrop","banner","hero","thumbnail"], set: 3 },
  { id: '17767162', slug: 'sunset-on-clear-sky-over-plains', title: "Sunset on Clear Sky over Plains", ext: 'jpeg', orientation: 'landscape', mood: 'warm-amber', themes: ["sun","dusk","sky","warmth","calm","transition"], usages: ["card","backdrop","banner","hero","thumbnail"], set: 3 },
  { id: '8533828', slug: 'picturesque-scenery-of-skyline-and-sunset', title: "Picturesque scenery of skyline and sunset", ext: 'jpeg', orientation: 'landscape', mood: 'dramatic-gold', themes: ["city","dusk","sun","sky","warmth","career","wealth"], usages: ["card","backdrop","banner","hero","thumbnail"], set: 3 },
  { id: '31222062', slug: 'vivid-sunset-over-silhouetted-trees-and-rooftops', title: "Vivid Sunset Over Silhouetted Trees and Rooftops", ext: 'jpeg', orientation: 'landscape', mood: 'dramatic-gold', themes: ["silhouette","city","forest","dusk","sun","warmth","dramatic"], usages: ["card","backdrop","banner","hero","thumbnail"], set: 3 },
  { id: '5912911', slug: 'clouds-in-the-sky-during-sunset', title: "Clouds in the Sky during Sunset", ext: 'jpeg', orientation: 'landscape', mood: 'warm-amber', themes: ["clouds","sky","dusk","sun","warmth","calm"], usages: ["card","backdrop","banner","hero","thumbnail"], set: 3 },
  { id: '28837211', slug: 'moonlit-night-sky-over-calm-sea-in-valencia', title: "Moonlit Night Sky Over Calm Sea in Valencia", ext: 'jpeg', orientation: 'landscape', mood: 'obsidian-night', themes: ["moon","ocean","water","calm","sky","reflection","love","marriage"], usages: ["card","backdrop","banner","hero","thumbnail"], set: 3 },
  { id: '9465805', slug: 'crescent-moon-on-blue-sky', title: "Crescent Moon on Blue Sky", ext: 'jpeg', orientation: 'landscape', mood: 'cool-twilight', themes: ["crescent-moon","moon","sky","celestial","calm","wellbeing"], usages: ["card","backdrop","banner","hero","thumbnail"], set: 3 },
  { id: '5229195', slug: 'aerial-photography-of-colorful-city-lights-under-night-sky', title: "Aerial Photography of Colorful City Lights Under Night Sky", ext: 'jpeg', orientation: 'landscape', mood: 'obsidian-night', themes: ["city","sky","wealth","career","dramatic","stars"], usages: ["card","backdrop","banner","hero","thumbnail"], set: 3 },
  { id: '34992237', slug: 'stunning-twilight-cityscape-with-crescent-moon', title: "Stunning Twilight Cityscape with Crescent Moon", ext: 'jpeg', orientation: 'landscape', mood: 'dusk-plum', themes: ["twilight","city","crescent-moon","moon","career","love"], usages: ["card","backdrop","banner","hero","thumbnail"], set: 3 },
  { id: '16265015', slug: 'clouds-on-sky-at-sunset', title: "Clouds on Sky at Sunset", ext: 'jpeg', orientation: 'landscape', mood: 'warm-amber', themes: ["clouds","sky","dusk","sun","warmth","calm"], usages: ["card","backdrop","banner","hero","thumbnail"], set: 3 },
  { id: '11782839', slug: 'silhouette-of-trees-during-sunset', title: "Silhouette of Trees during Sunset", ext: 'jpeg', orientation: 'landscape', mood: 'warm-amber', themes: ["silhouette","forest","dusk","sun","warmth","wellbeing"], usages: ["card","backdrop","banner","hero","thumbnail"], set: 3 },
  { id: '3967143', slug: 'purple-twilight-sky', title: "Purple Twilight Sky", ext: 'jpeg', orientation: 'landscape', mood: 'dusk-plum', themes: ["twilight","sky","calm","love","marriage"], usages: ["card","backdrop","banner","hero","thumbnail"], set: 3 },
  { id: '12530787', slug: 'silhouette-of-tree-under-purple-sky', title: "Silhouette of Tree Under Purple Sky", ext: 'jpeg', orientation: 'landscape', mood: 'dusk-plum', themes: ["silhouette","forest","twilight","sky","calm","love"], usages: ["card","backdrop","banner","hero","thumbnail"], set: 3 },
  // Set 3 — Sacred Architecture / Golden Temple (4)
  { id: '29819366', slug: 'golden-temple-illuminated-at-night-in-india', title: "Golden Temple Illuminated at Night in India", ext: 'jpeg', orientation: 'landscape', mood: 'dramatic-gold', themes: ["temple","wisdom","wealth","reflection","water","calm"], usages: ["card","backdrop","banner","hero","thumbnail"], set: 3 },
  { id: '10456959', slug: 'the-golden-temple-in-amritsar-punjab-india-with-a-view-from-across-the-man-made-pool', title: "The Golden Temple in Amritsar Punjab, India with a View from Across the Man Made Pool", ext: 'jpeg', orientation: 'landscape', mood: 'dramatic-gold', themes: ["temple","wisdom","water","reflection","calm","marriage","wellbeing"], usages: ["card","backdrop","banner","hero","thumbnail"], set: 3 },
  { id: '16952562', slug: 'ornamented-illuminated-building-at-night', title: "Ornamented, Illuminated Building at Night", ext: 'jpeg', orientation: 'landscape', mood: 'dramatic-gold', themes: ["temple","wisdom","wealth","warmth","dramatic"], usages: ["card","backdrop","banner","hero","thumbnail"], set: 3 },
  { id: '12193697', slug: 'the-golden-temple-in-punjab-india', title: "The Golden Temple in Punjab, India", ext: 'jpeg', orientation: 'landscape', mood: 'warm-amber', themes: ["temple","wisdom","wealth","water","reflection","calm"], usages: ["card","backdrop","banner","hero","thumbnail"], set: 3 },
  // Set 3 — Starlit & Snowy Mountains / Star Trails / Night Peaks (19; dup 27162898 removed)
  { id: '27162898', slug: 'stars-on-clear-sky-over-barren-mountain', title: "Stars on Clear Sky over Barren Mountain", ext: 'jpeg', orientation: 'landscape', mood: 'obsidian-night', themes: ["stars","mountain","sky","cosmos","celestial","career","evolution"], usages: ["card","backdrop","banner","hero","thumbnail"], set: 3 },
  { id: '2085998', slug: 'scenic-view-of-mountain-during-evening', title: "Scenic View Of Mountain During Evening", ext: 'jpeg', orientation: 'landscape', mood: 'cool-twilight', themes: ["mountain","dusk","twilight","calm","career","travel"], usages: ["card","backdrop","banner","hero","thumbnail"], set: 3 },
  { id: '31050106', slug: 'starlit-night-over-snowy-mountain-range', title: "Starlit Night Over Snowy Mountain Range", ext: 'jpeg', orientation: 'landscape', mood: 'obsidian-night', themes: ["stars","snow","mountain","cosmos","celestial","wisdom","calm"], usages: ["card","backdrop","banner","hero","thumbnail"], set: 3 },
  { id: '376368', slug: 'person-showing-mountains-during-dawn', title: "Person Showing Mountains during Dawn", ext: 'jpeg', orientation: 'landscape', mood: 'warm-amber', themes: ["mountain","dawn","career","travel","transition","compass"], usages: ["card","backdrop","banner","hero","thumbnail"], set: 3 },
  { id: '9202337', slug: 'snow-covered-mountains-under-starry-sky', title: "Snow Covered Mountains Under Starry Sky", ext: 'jpeg', orientation: 'landscape', mood: 'obsidian-night', themes: ["snow","mountain","stars","cosmos","celestial","wisdom"], usages: ["card","backdrop","banner","hero","thumbnail"], set: 3 },
  { id: '36575404', slug: 'stunning-night-sky-over-snowy-mountain-range', title: "Stunning Night Sky Over Snowy Mountain Range", ext: 'jpeg', orientation: 'landscape', mood: 'obsidian-night', themes: ["snow","mountain","stars","sky","cosmos","celestial","dramatic"], usages: ["card","backdrop","banner","hero","thumbnail"], set: 3 },
  { id: '8991558', slug: 'snow-covered-mountain', title: "Snow Covered Mountain", ext: 'jpeg', orientation: 'landscape', mood: 'cool-twilight', themes: ["snow","mountain","calm","career","wellbeing"], usages: ["card","backdrop","banner","hero","thumbnail"], set: 3 },
  { id: '11983992', slug: 'starry-sky-over-the-mountains-and-trees', title: "Starry Sky over the Mountains and Trees", ext: 'jpeg', orientation: 'landscape', mood: 'obsidian-night', themes: ["stars","mountain","forest","sky","cosmos","celestial","wisdom"], usages: ["card","backdrop","banner","hero","thumbnail"], set: 3 },
  { id: '6439051', slug: 'snow-covered-rocky-mountains', title: "Snow Covered Rocky Mountains", ext: 'jpeg', orientation: 'landscape', mood: 'cool-twilight', themes: ["snow","mountain","career","calm","travel"], usages: ["card","backdrop","banner","hero","thumbnail"], set: 3 },
  { id: '18311187', slug: 'night-shot', title: "Night Shot", ext: 'jpeg', orientation: 'landscape', mood: 'obsidian-night', themes: ["stars","sky","twilight","calm","cosmos"], usages: ["card","backdrop","banner","hero","thumbnail"], set: 3 },
  { id: '27255225', slug: 'a-mountain-range-with-a-moon-in-the-sky', title: "Scenic View of Snowcapped Mountains at Sunset", ext: 'jpeg', orientation: 'landscape', mood: 'dusk-plum', themes: ["snow","mountain","moon","dusk","twilight","celestial","career"], usages: ["card","backdrop","banner","hero","thumbnail"], set: 3 },
  { id: '34280561', slug: 'star-trails-over-anniviers-mountains-switzerland', title: "Star Trails Over Anniviers Mountains, Switzerland", ext: 'jpeg', orientation: 'landscape', mood: 'obsidian-night', themes: ["stars","time","mountain","cosmos","celestial","evolution","dramatic"], usages: ["card","backdrop","banner","hero","thumbnail"], set: 3 },
  { id: '18337760', slug: 'night-cloud', title: "Night Cloud", ext: 'jpeg', orientation: 'landscape', mood: 'obsidian-night', themes: ["clouds","sky","twilight","calm","transition"], usages: ["card","backdrop","banner","hero","thumbnail"], set: 3 },
  { id: '35086266', slug: 'stunning-nighttime-snowy-mountains-in-the-dolomites', title: "Stunning Nighttime Snowy Mountains in the Dolomites", ext: 'jpeg', orientation: 'landscape', mood: 'obsidian-night', themes: ["snow","mountain","stars","cosmos","dramatic","career"], usages: ["card","backdrop","banner","hero","thumbnail"], set: 3 },
  { id: '29495797', slug: 'starry-night-over-snow-capped-mountains', title: "Starry Night Over Snow-Capped Mountains", ext: 'jpeg', orientation: 'landscape', mood: 'obsidian-night', themes: ["snow","mountain","stars","cosmos","celestial","wisdom"], usages: ["card","backdrop","banner","hero","thumbnail"], set: 3 },
  { id: '29495811', slug: 'stunning-nighttime-panorama-of-snowy-mountain-range', title: "Stunning Nighttime Panorama of Snowy Mountain Range", ext: 'jpeg', orientation: 'landscape', mood: 'obsidian-night', themes: ["snow","mountain","stars","cosmos","dramatic","travel"], usages: ["card","backdrop","banner","hero","thumbnail"], set: 3 },
  { id: '29495793', slug: 'stunning-night-sky-over-snow-capped-mountain-range', title: "Stunning Night Sky Over Snow-Capped Mountain Range", ext: 'jpeg', orientation: 'landscape', mood: 'obsidian-night', themes: ["snow","mountain","stars","sky","cosmos","celestial"], usages: ["card","backdrop","banner","hero","thumbnail"], set: 3 },
  { id: '29495798', slug: 'majestic-mountain-range-under-starlit-sky-at-twilight', title: "Majestic Mountain Range under Starlit Sky at Twilight", ext: 'jpeg', orientation: 'landscape', mood: 'dusk-plum', themes: ["mountain","stars","twilight","celestial","cosmos","career","wisdom"], usages: ["card","backdrop","banner","hero","thumbnail"], set: 3 },
  { id: '5621046', slug: 'snowcapped-mountains-under-starry-sky', title: "Snowcapped Mountains under Starry Sky", ext: 'jpeg', orientation: 'landscape', mood: 'obsidian-night', themes: ["snow","mountain","stars","cosmos","celestial","calm"], usages: ["card","backdrop","banner","hero","thumbnail"], set: 3 },
  // Set 3 — Abstract / Textures / Atmospheric (3; 87610 & 73873 excluded — 404 on Pexels CDN)
  { id: '7232655', slug: 'cluster-of-bubbles-on-surface', title: "Cluster of Bubbles on Surface", ext: 'jpeg', orientation: 'landscape', mood: 'cool-twilight', themes: ["abstract","water","mercury","calm","wellbeing"], usages: ["card","backdrop","banner","hero","thumbnail"], set: 3 },
  { id: '4049658', slug: 'yellow-blurred-smoke', title: "Yellow Blurred Smoke", ext: 'jpeg', orientation: 'landscape', mood: 'dramatic-gold', themes: ["abstract","warmth","mist","wealth","dramatic"], usages: ["card","backdrop","banner","hero","thumbnail"], set: 3 },
  { id: '29708310', slug: 'abstract-fluid-brown-digital-art-design', title: "Abstract Fluid Brown Digital Art Design", ext: 'jpeg', orientation: 'landscape', mood: 'warm-amber', themes: ["abstract","warmth","calm","wisdom","wealth"], usages: ["card","backdrop","banner","hero","thumbnail"], set: 3 },
  // Set 5 — Roses / Love & Romance (23; 22602320 uses ext: 'png')
  { id: '32914209', slug: 'elegant-pink-rose-bloom-in-soft-light', title: "Elegant Pink Rose Bloom in Soft Light", ext: 'jpeg', orientation: 'landscape', mood: 'dusk-plum', themes: ["rose","love","marriage","warmth","calm"], usages: ["card","backdrop","banner","hero","thumbnail"], set: 5 },
  { id: '35627452', slug: 'dramatic-close-up-of-vibrant-pink-rose-in-bloom', title: "Dramatic Close-Up of Vibrant Pink Rose in Bloom", ext: 'jpeg', orientation: 'landscape', mood: 'dusk-plum', themes: ["rose","love","marriage","dramatic","warmth"], usages: ["card","backdrop","banner","hero","thumbnail"], set: 5 },
  { id: '9951169', slug: 'photograph-of-a-red-rose-with-a-black-background', title: "Photograph of a Red Rose with a Black Background", ext: 'jpeg', orientation: 'landscape', mood: 'obsidian-night', themes: ["rose","love","marriage","dramatic","warmth"], usages: ["card","backdrop","banner","hero","thumbnail"], set: 5 },
  { id: '30710115', slug: 'close-up-of-a-pink-rose-bloom-with-buds', title: "Close-up of a Pink Rose Bloom with Buds", ext: 'jpeg', orientation: 'landscape', mood: 'dusk-plum', themes: ["rose","love","marriage","wellbeing","calm"], usages: ["card","backdrop","banner","hero","thumbnail"], set: 5 },
  { id: '29141009', slug: 'close-up-of-a-dew-covered-pink-rose-in-bloom', title: "Close-Up of a Dew-Covered Pink Rose in Bloom", ext: 'jpeg', orientation: 'landscape', mood: 'dusk-plum', themes: ["rose","love","marriage","water","calm"], usages: ["card","backdrop","banner","hero","thumbnail"], set: 5 },
  { id: '14232595', slug: 'close-up-shot-of-a-red-rose-in-bloom', title: "Close-up Shot of a Red Rose in Bloom", ext: 'jpeg', orientation: 'landscape', mood: 'dramatic-gold', themes: ["rose","love","marriage","warmth","dramatic"], usages: ["card","backdrop","banner","hero","thumbnail"], set: 5 },
  { id: '22602320', slug: 'rosa-roja', title: "Rosa roja", ext: 'png', orientation: 'landscape', mood: 'obsidian-night', themes: ["rose","love","marriage","dramatic","warmth"], usages: ["card","backdrop","banner","hero","thumbnail"], set: 5 },
  { id: '5565438', slug: 'pink-rose-in-bloom', title: "Pink Rose in Bloom", ext: 'jpeg', orientation: 'landscape', mood: 'dusk-plum', themes: ["rose","love","marriage","calm","warmth"], usages: ["card","backdrop","banner","hero","thumbnail"], set: 5 },
  { id: '5856228', slug: 'close-up-of-a-pink-rose', title: "Close-Up of a Pink Rose", ext: 'jpeg', orientation: 'landscape', mood: 'dusk-plum', themes: ["rose","love","marriage","calm"], usages: ["card","backdrop","banner","hero","thumbnail"], set: 5 },
  { id: '33211903', slug: 'vibrant-twin-pink-roses-in-dark-surroundings', title: "Vibrant Twin Pink Roses in Dark Surroundings", ext: 'jpeg', orientation: 'landscape', mood: 'obsidian-night', themes: ["rose","love","marriage","dramatic"], usages: ["card","backdrop","banner","hero","thumbnail"], set: 5 },
  { id: '19380780', slug: 'a-close-up-of-a-colorful-pink-red-rose', title: "A close up of a colorful pink red rose", ext: 'jpeg', orientation: 'landscape', mood: 'dusk-plum', themes: ["rose","love","marriage","warmth"], usages: ["card","backdrop","banner","hero","thumbnail"], set: 5 },
  { id: '22820965', slug: 'a-close-up-of-a-single-red-rose-flower-in-bloom-with-green-leaves', title: "A close up of a single red rose flower in bloom with green leaves", ext: 'jpeg', orientation: 'landscape', mood: 'warm-amber', themes: ["rose","love","marriage","wellbeing","warmth"], usages: ["card","backdrop","banner","hero","thumbnail"], set: 5 },
  { id: '20764863', slug: 'a-close-up-of-pink-rose-flowers-in-the-garden', title: "A close up of pink rose flowers in the garden", ext: 'jpeg', orientation: 'landscape', mood: 'dusk-plum', themes: ["rose","love","marriage","wellbeing","calm"], usages: ["card","backdrop","banner","hero","thumbnail"], set: 5 },
  { id: '11164337', slug: 'red-flower-in-close-up-photography', title: "Red Flower in Close Up Photography", ext: 'jpeg', orientation: 'landscape', mood: 'dramatic-gold', themes: ["rose","love","marriage","warmth","dramatic"], usages: ["card","backdrop","banner","hero","thumbnail"], set: 5 },
  { id: '9122420', slug: 'pink-rose-in-bloom', title: "Pink Rose in Bloom", ext: 'jpeg', orientation: 'landscape', mood: 'dusk-plum', themes: ["rose","love","marriage","calm"], usages: ["card","backdrop","banner","hero","thumbnail"], set: 5 },
  { id: '34245714', slug: 'close-up-of-a-pink-rose-on-dark-background', title: "Close-Up of a Pink Rose on Dark Background", ext: 'jpeg', orientation: 'landscape', mood: 'obsidian-night', themes: ["rose","love","marriage","dramatic"], usages: ["card","backdrop","banner","hero","thumbnail"], set: 5 },
  { id: '33847669', slug: 'close-up-of-dewy-pink-rose-in-natural-light', title: "Close-Up of Dewy Pink Rose in Natural Light", ext: 'jpeg', orientation: 'landscape', mood: 'dusk-plum', themes: ["rose","love","marriage","water","calm"], usages: ["card","backdrop","banner","hero","thumbnail"], set: 5 },
  { id: '33746039', slug: 'close-up-of-a-pink-rose-in-bloom-on-dark-background', title: "Close-up of a Pink Rose in Bloom on Dark Background", ext: 'jpeg', orientation: 'landscape', mood: 'obsidian-night', themes: ["rose","love","marriage","dramatic"], usages: ["card","backdrop","banner","hero","thumbnail"], set: 5 },
  { id: '27726308', slug: 'a-close-up-of-a-red-garden-rose-with-rain-drops', title: "A close up of a red garden rose with rain drops", ext: 'jpeg', orientation: 'landscape', mood: 'dusk-plum', themes: ["rose","love","marriage","water","warmth"], usages: ["card","backdrop","banner","hero","thumbnail"], set: 5 },
  { id: '39311536', slug: 'close-up-of-red-rose-with-dew-drops', title: "Close-Up of Red Rose with Dew Drops", ext: 'jpeg', orientation: 'landscape', mood: 'dusk-plum', themes: ["rose","love","marriage","water","warmth"], usages: ["card","backdrop","banner","hero","thumbnail"], set: 5 },
  { id: '32902489', slug: 'close-up-of-a-pink-rose-on-dark-background', title: "Close-up of a Pink Rose on Dark Background", ext: 'jpeg', orientation: 'landscape', mood: 'obsidian-night', themes: ["rose","love","marriage","dramatic"], usages: ["card","backdrop","banner","hero","thumbnail"], set: 5 },
  { id: '36102565', slug: 'close-up-of-vibrant-red-roses-in-bloom', title: "Close-Up of Vibrant Red Roses in Bloom", ext: 'jpeg', orientation: 'landscape', mood: 'dramatic-gold', themes: ["rose","love","marriage","warmth","dramatic"], usages: ["card","backdrop","banner","hero","thumbnail"], set: 5 },
  { id: '32745724', slug: 'close-up-of-vibrant-pink-roses-in-bloom', title: "Close-up of Vibrant Pink Roses in Bloom", ext: 'jpeg', orientation: 'landscape', mood: 'dusk-plum', themes: ["rose","love","marriage","warmth","calm"], usages: ["card","backdrop","banner","hero","thumbnail"], set: 5 },
  // Set 5 — Twilight / Aurora Borealis / Pastel & Night Skies (27; skipped dups 8991558 & 10189434, 404s 66387/41193/7450)
  { id: '10897068', slug: 'cloudy-sky-during-twilight', title: "Cloudy Sky During Twilight", ext: 'jpeg', orientation: 'landscape', mood: 'cool-twilight', themes: ["clouds","sky","twilight","calm"], usages: ["card","backdrop","banner","hero","thumbnail"], set: 5 },
  { id: '16268672', slug: 'pink-sunset-sky-over-the-silhouetted-mountains', title: "Pink Sunset Sky over the Silhouetted Mountains", ext: 'jpeg', orientation: 'landscape', mood: 'dusk-plum', themes: ["twilight","dusk","mountain","silhouette","love","sky"], usages: ["card","backdrop","banner","hero","thumbnail"], set: 5 },
  { id: '11961892', slug: 'moon-on-starry-sky', title: "Moon on Starry Sky", ext: 'jpeg', orientation: 'landscape', mood: 'obsidian-night', themes: ["moon","stars","cosmos","celestial","sky"], usages: ["card","backdrop","banner","hero","thumbnail"], set: 5 },
  { id: '6632303', slug: 'a-gradient-sky-during-the-golden-hour', title: "A Gradient Sky during the Golden Hour", ext: 'jpeg', orientation: 'landscape', mood: 'warm-amber', themes: ["sky","dusk","warmth","calm","sun"], usages: ["card","backdrop","banner","hero","thumbnail"], set: 5 },
  { id: '36679497', slug: 'silhouette-of-branches-against-a-pastel-sunset', title: "Silhouette of Branches Against a Pastel Sunset", ext: 'jpeg', orientation: 'landscape', mood: 'dusk-plum', themes: ["silhouette","forest","dusk","twilight","love","calm"], usages: ["card","backdrop","banner","hero","thumbnail"], set: 5 },
  { id: '24380354', slug: 'silhouetted-trees-under-a-pink-sunset-sky', title: "Silhouetted Trees under a Pink Sunset Sky", ext: 'jpeg', orientation: 'landscape', mood: 'dusk-plum', themes: ["silhouette","forest","dusk","twilight","love"], usages: ["card","backdrop","banner","hero","thumbnail"], set: 5 },
  { id: '7508279', slug: 'a-brown-wooden-dock-on-the-lake', title: "A Brown Wooden Dock on the Lake", ext: 'jpeg', orientation: 'landscape', mood: 'misty-sage', themes: ["water","reflection","calm","wellbeing","travel"], usages: ["card","backdrop","banner","hero","thumbnail"], set: 5 },
  { id: '1133496', slug: 'photography-of-trees-covered-with-fog', title: "Photography of Trees Covered with Fog", ext: 'jpeg', orientation: 'landscape', mood: 'misty-sage', themes: ["forest","mist","calm","wellbeing"], usages: ["card","backdrop","banner","hero","thumbnail"], set: 5 },
  { id: '1470589', slug: 'silhouette-photo-of-trees-during-golden-hour', title: "Silhouette Photo of Trees during Golden Hour", ext: 'jpeg', orientation: 'landscape', mood: 'warm-amber', themes: ["silhouette","forest","dusk","sun","warmth"], usages: ["card","backdrop","banner","hero","thumbnail"], set: 5 },
  { id: '33084529', slug: 'scenic-twilight-over-mountainous-horizon', title: "Scenic Twilight Over Mountainous Horizon", ext: 'jpeg', orientation: 'landscape', mood: 'dusk-plum', themes: ["twilight","mountain","sky","calm","career"], usages: ["card","backdrop","banner","hero","thumbnail"], set: 5 },
  { id: '27200282', slug: 'a-purple-sky-with-a-moon-and-clouds', title: "A purple sky with a moon and clouds", ext: 'jpeg', orientation: 'landscape', mood: 'dusk-plum', themes: ["moon","clouds","sky","twilight","love","marriage"], usages: ["card","backdrop","banner","hero","thumbnail"], set: 5 },
  { id: '30899836', slug: 'dramatic-ocean-sunset-with-twilight-sky', title: "Dramatic Ocean Sunset with Twilight Sky", ext: 'jpeg', orientation: 'landscape', mood: 'dusk-plum', themes: ["ocean","water","dusk","twilight","dramatic","love"], usages: ["card","backdrop","banner","hero","thumbnail"], set: 5 },
  { id: '6750418', slug: 'photo-of-the-sky-at-dawn', title: "Photo of the Sky at Dawn", ext: 'jpeg', orientation: 'landscape', mood: 'warm-amber', themes: ["dawn","sky","calm","transition"], usages: ["card","backdrop","banner","hero","thumbnail"], set: 5 },
  { id: '19896205', slug: 'aurora-borealis-and-stars-in-the-sky', title: "Aurora Borealis and Stars in the Sky", ext: 'jpeg', orientation: 'landscape', mood: 'obsidian-night', themes: ["aurora","stars","cosmos","celestial","evolution","dramatic"], usages: ["card","backdrop","banner","hero","thumbnail"], set: 5 },
  { id: '2719301', slug: 'pink-clouds-during-nighttime', title: "Pink Clouds during Nighttime", ext: 'jpeg', orientation: 'landscape', mood: 'dusk-plum', themes: ["clouds","sky","twilight","love","calm"], usages: ["card","backdrop","banner","hero","thumbnail"], set: 5 },
  { id: '9949087', slug: 'silhouette-of-trees-during-sunset', title: "Silhouette of Trees during Sunset", ext: 'jpeg', orientation: 'landscape', mood: 'warm-amber', themes: ["silhouette","forest","dusk","sun","warmth"], usages: ["card","backdrop","banner","hero","thumbnail"], set: 5 },
  { id: '10592786', slug: 'silhouette-of-palm-trees-under-starry-sky', title: "Silhouette of Palm Trees Under Starry Sky", ext: 'jpeg', orientation: 'landscape', mood: 'obsidian-night', themes: ["silhouette","stars","sky","cosmos","travel"], usages: ["card","backdrop","banner","hero","thumbnail"], set: 5 },
  { id: '24863003', slug: 'camping-under-a-night-sky', title: "Camping under a Night Sky", ext: 'jpeg', orientation: 'landscape', mood: 'obsidian-night', themes: ["stars","sky","cosmos","travel","calm"], usages: ["card","backdrop","banner","hero","thumbnail"], set: 5 },
  { id: '24038943', slug: 'purple-sky-at-dusk', title: "Purple Sky at Dusk", ext: 'jpeg', orientation: 'landscape', mood: 'dusk-plum', themes: ["twilight","dusk","sky","love","calm"], usages: ["card","backdrop","banner","hero","thumbnail"], set: 5 },
  { id: '23961829', slug: 'people-on-observation-tower-admire-aurora-borealis', title: "People on Observation Tower Admire Aurora Borealis", ext: 'jpeg', orientation: 'landscape', mood: 'obsidian-night', themes: ["aurora","stars","celestial","wisdom","evolution","travel"], usages: ["card","backdrop","banner","hero","thumbnail"], set: 5 },
  { id: '10462521', slug: 'clouds-and-aurora-borealis-over-horizon', title: "Clouds and Aurora Borealis over Horizon", ext: 'jpeg', orientation: 'landscape', mood: 'obsidian-night', themes: ["aurora","clouds","sky","celestial","evolution"], usages: ["card","backdrop","banner","hero","thumbnail"], set: 5 },
  { id: '23897318', slug: 'aurora-borealis-over-the-uk', title: "Aurora borealis over the uk", ext: 'jpeg', orientation: 'landscape', mood: 'obsidian-night', themes: ["aurora","stars","sky","celestial","evolution","dramatic"], usages: ["card","backdrop","banner","hero","thumbnail"], set: 5 },
  { id: '845254', slug: 'calm-ocean-panoramic-photography', title: "Calm Ocean Panoramic Photography", ext: 'jpeg', orientation: 'landscape', mood: 'cool-twilight', themes: ["ocean","water","calm","reflection","wellbeing"], usages: ["card","backdrop","banner","hero","thumbnail"], set: 5 },
  { id: '19896227', slug: 'scenic-aurora-borealis-in-the-sky', title: "Scenic Aurora Borealis in the Sky", ext: 'jpeg', orientation: 'landscape', mood: 'obsidian-night', themes: ["aurora","stars","cosmos","celestial","evolution","dramatic"], usages: ["card","backdrop","banner","hero","thumbnail"], set: 5 },
  { id: '23940809', slug: 'stars-in-purple-sky', title: "Stars in Purple Sky", ext: 'jpeg', orientation: 'landscape', mood: 'dusk-plum', themes: ["stars","sky","twilight","cosmos","love","celestial"], usages: ["card","backdrop","banner","hero","thumbnail"], set: 5 },
  { id: '24346004', slug: 'pink-aurora-borealis-at-night', title: "Pink Aurora Borealis at Night", ext: 'jpeg', orientation: 'landscape', mood: 'dusk-plum', themes: ["aurora","stars","twilight","love","celestial","evolution"], usages: ["card","backdrop","banner","hero","thumbnail"], set: 5 },
  { id: '18955956', slug: 'silhouettes-of-branches-at-dusk', title: "Silhouettes of Branches at Dusk", ext: 'jpeg', orientation: 'landscape', mood: 'dusk-plum', themes: ["silhouette","forest","dusk","twilight","calm"], usages: ["card","backdrop","banner","hero","thumbnail"], set: 5 },
  // Set 5 — Silk / Satin / Velvet Fabrics (4)
  { id: '8007352', slug: 'a-black-satin-fabric', title: "A Black Satin Fabric", ext: 'jpeg', orientation: 'landscape', mood: 'obsidian-night', themes: ["fabric","abstract","wealth","calm"], usages: ["card","backdrop","banner","hero","thumbnail"], set: 5 },
  { id: '7956629', slug: 'a-close-up-shot-of-a-pink-satin-fabric', title: "A Close-Up Shot of a Pink Satin Fabric", ext: 'jpeg', orientation: 'landscape', mood: 'dusk-plum', themes: ["fabric","abstract","love","marriage","warmth"], usages: ["card","backdrop","banner","hero","thumbnail"], set: 5 },
  { id: '8793880', slug: 'a-red-silk-fabric', title: "A Red Silk Fabric", ext: 'jpeg', orientation: 'landscape', mood: 'dramatic-gold', themes: ["fabric","abstract","love","marriage","warmth","dramatic"], usages: ["card","backdrop","banner","hero","thumbnail"], set: 5 },
  { id: '23338914', slug: 'black-soft-velvet', title: "Black, Soft Velvet", ext: 'jpeg', orientation: 'landscape', mood: 'obsidian-night', themes: ["fabric","abstract","calm","wealth"], usages: ["card","backdrop","banner","hero","thumbnail"], set: 5 },
  // Set 5 — Misty Lakes & Valleys (4)
  { id: '20019740', slug: 'silhouette-of-a-mountain-slope-disappearing-in-the-clouds-covering-the-valley', title: "Silhouette of a Mountain Slope Disappearing in the Clouds Covering the Valley", ext: 'jpeg', orientation: 'landscape', mood: 'misty-sage', themes: ["mountain","clouds","mist","silhouette","calm","transition"], usages: ["card","backdrop","banner","hero","thumbnail"], set: 5 },
  { id: '11735178', slug: 'scenic-view-of-a-lake-between-the-mountains', title: "Scenic View of a Lake between the Mountains", ext: 'jpeg', orientation: 'landscape', mood: 'misty-sage', themes: ["water","mountain","reflection","calm","wellbeing","travel"], usages: ["card","backdrop","banner","hero","thumbnail"], set: 5 },
  { id: '14875931', slug: 'mountain-forest-in-fog', title: "Mountain Forest in Fog", ext: 'jpeg', orientation: 'landscape', mood: 'misty-sage', themes: ["forest","mountain","mist","calm","wellbeing"], usages: ["card","backdrop","banner","hero","thumbnail"], set: 5 },
  { id: '4476811', slug: 'a-cloudy-sky-above-the-mountain', title: "A Cloudy Sky above the Mountain", ext: 'jpeg', orientation: 'landscape', mood: 'cool-twilight', themes: ["clouds","sky","mountain","calm","transition"], usages: ["card","backdrop","banner","hero","thumbnail"], set: 5 },
  // Set 5 — Stone Archways & Cloisters (6; 60611 excluded — 404)
  { id: '10462002', slug: 'arch-walkway-in-a-brick-wall', title: "Arch Walkway in a Brick Wall", ext: 'jpeg', orientation: 'landscape', mood: 'warm-amber', themes: ["archway","transition","wisdom","travel","career"], usages: ["card","backdrop","banner","hero","thumbnail"], set: 5 },
  { id: '17242953', slug: 'brick-building-in-garden', title: "Brick Building in Garden", ext: 'jpeg', orientation: 'landscape', mood: 'misty-sage', themes: ["archway","temple","forest","calm","wellbeing"], usages: ["card","backdrop","banner","hero","thumbnail"], set: 5 },
  { id: '41669975', slug: 'architectural-elegance-of-ancient-cloister', title: "Architectural Elegance of Ancient Cloister", ext: 'jpeg', orientation: 'landscape', mood: 'warm-amber', themes: ["archway","temple","wisdom","time","calm"], usages: ["card","backdrop","banner","hero","thumbnail"], set: 5 },
  { id: '41219529', slug: 'historic-stone-archway-illuminated-at-night', title: "Historic Stone Archway Illuminated at Night", ext: 'jpeg', orientation: 'landscape', mood: 'obsidian-night', themes: ["archway","temple","wisdom","transition","dramatic"], usages: ["card","backdrop","banner","hero","thumbnail"], set: 5 },
  { id: '38002537', slug: 'scenic-view-through-roman-archway-at-dawn', title: "Scenic View Through Roman Archway at Dawn", ext: 'jpeg', orientation: 'landscape', mood: 'warm-amber', themes: ["archway","dawn","transition","wisdom","career","travel"], usages: ["card","backdrop","banner","hero","thumbnail"], set: 5 },
  { id: '6447207', slug: 'the-sunlight-shining-through-a-medieval-archway', title: "The Sunlight Shining through a Medieval Archway", ext: 'jpeg', orientation: 'landscape', mood: 'dramatic-gold', themes: ["archway","sunbeams","sun","wisdom","transition","temple"], usages: ["card","backdrop","banner","hero","thumbnail"], set: 5 },
  // Set 5 — Hourglasses / Time & Timing (5; 39396 excluded — 404)
  { id: '5357088', slug: 'clear-hour-glass-on-golden-frame', title: "Clear Hour Glass on Golden Frame", ext: 'jpeg', orientation: 'landscape', mood: 'dramatic-gold', themes: ["hourglass","time","transition","wealth","wisdom"], usages: ["card","backdrop","banner","hero","thumbnail"], set: 5 },
  { id: '8573370', slug: 'hourglass', title: "Hourglass", ext: 'jpeg', orientation: 'landscape', mood: 'warm-amber', themes: ["hourglass","time","transition","wisdom"], usages: ["card","backdrop","banner","hero","thumbnail"], set: 5 },
  { id: '11873897', slug: 'close-up-shot-of-an-hourglass', title: "Close Up Shot of an Hourglass", ext: 'jpeg', orientation: 'landscape', mood: 'warm-amber', themes: ["hourglass","time","transition","wisdom"], usages: ["card","backdrop","banner","hero","thumbnail"], set: 5 },
  { id: '11069123', slug: 'macro-shot-of-an-hourglass', title: "Macro Shot of an Hourglass", ext: 'jpeg', orientation: 'landscape', mood: 'obsidian-night', themes: ["hourglass","time","transition","dramatic","wisdom"], usages: ["card","backdrop","banner","hero","thumbnail"], set: 5 },
  { id: '4061722', slug: 'hourglass-on-brown-wooden-frame', title: "Hourglass on Brown Wooden Frame", ext: 'jpeg', orientation: 'landscape', mood: 'warm-amber', themes: ["hourglass","time","transition","wisdom","calm"], usages: ["card","backdrop","banner","hero","thumbnail"], set: 5 },
  // Set 5 — Misty & Winter Evergreen Forests (16)
  { id: '15250206', slug: 'although-yoho-is-huge-in-winter-i-feel-like-it-s-a-hidden-gem', title: "Although Yoho is huge, in winter I feel like it's a hidden gem", ext: 'jpeg', orientation: 'landscape', mood: 'cool-twilight', themes: ["snow","forest","mountain","mist","calm","travel"], usages: ["card","backdrop","banner","hero","thumbnail"], set: 5 },
  { id: '28367831', slug: 'life-in-the-rockies', title: "Life in the Rockies", ext: 'jpeg', orientation: 'landscape', mood: 'misty-sage', themes: ["snow","mountain","forest","calm","travel"], usages: ["card","backdrop","banner","hero","thumbnail"], set: 5 },
  { id: '10759834', slug: 'conifeorus-trees-covered-in-fog', title: "Conifeorus Trees covered in Fog", ext: 'jpeg', orientation: 'landscape', mood: 'misty-sage', themes: ["forest","mist","calm","wellbeing"], usages: ["card","backdrop","banner","hero","thumbnail"], set: 5 },
  { id: '13367163', slug: 'mountain-covered-with-conifer-trees-in-dense-fog', title: "Mountain Covered with Conifer Trees in Dense Fog", ext: 'jpeg', orientation: 'landscape', mood: 'misty-sage', themes: ["forest","mountain","mist","calm"], usages: ["card","backdrop","banner","hero","thumbnail"], set: 5 },
  { id: '38472251', slug: 'misty-evergreen-forest-in-a-mountainous-landscape', title: "Misty Evergreen Forest in a Mountainous Landscape", ext: 'jpeg', orientation: 'landscape', mood: 'misty-sage', themes: ["forest","mountain","mist","calm","wellbeing"], usages: ["card","backdrop","banner","hero","thumbnail"], set: 5 },
  { id: '35472435', slug: 'misty-mountain-landscape-with-dense-fog', title: "Misty Mountain Landscape with Dense Fog", ext: 'jpeg', orientation: 'landscape', mood: 'misty-sage', themes: ["forest","mountain","mist","calm","transition"], usages: ["card","backdrop","banner","hero","thumbnail"], set: 5 },
  { id: '1423600', slug: 'forest-covered-in-white-fog', title: "Forest Covered in White Fog", ext: 'jpeg', orientation: 'landscape', mood: 'misty-sage', themes: ["forest","mist","calm","wellbeing"], usages: ["card","backdrop","banner","hero","thumbnail"], set: 5 },
  { id: '6105531', slug: 'green-pine-trees-covered-with-snow', title: "Green Pine Trees Covered With Snow", ext: 'jpeg', orientation: 'landscape', mood: 'misty-sage', themes: ["snow","forest","calm","wellbeing"], usages: ["card","backdrop","banner","hero","thumbnail"], set: 5 },
  { id: '15138958', slug: 'snow-covered-ground-and-trees', title: "Snow Covered Ground and Trees", ext: 'jpeg', orientation: 'landscape', mood: 'cool-twilight', themes: ["snow","forest","calm"], usages: ["card","backdrop","banner","hero","thumbnail"], set: 5 },
  { id: '879493', slug: 'green-leaf-trees', title: "Green-leaf Trees", ext: 'jpeg', orientation: 'landscape', mood: 'misty-sage', themes: ["forest","wellbeing","calm"], usages: ["card","backdrop","banner","hero","thumbnail"], set: 5 },
  { id: '6469942', slug: 'snow-covered-trees', title: "Snow Covered Trees", ext: 'jpeg', orientation: 'landscape', mood: 'cool-twilight', themes: ["snow","forest","calm"], usages: ["card","backdrop","banner","hero","thumbnail"], set: 5 },
  { id: '28199281', slug: 'a-snowy-mountain-with-trees-and-snow', title: "Fog over Evergreen Forest", ext: 'jpeg', orientation: 'landscape', mood: 'misty-sage', themes: ["snow","forest","mist","mountain","calm"], usages: ["card","backdrop","banner","hero","thumbnail"], set: 5 },
  { id: '10893861', slug: 'pine-trees-under-a-gloomy-sky', title: "Pine Trees Under a Gloomy Sky", ext: 'jpeg', orientation: 'landscape', mood: 'cool-twilight', themes: ["forest","clouds","sky","mist","calm"], usages: ["card","backdrop","banner","hero","thumbnail"], set: 5 },
  { id: '29546727', slug: 'misty-evergreen-forest-in-black-forest-germany', title: "Misty Evergreen Forest in Black Forest Germany", ext: 'jpeg', orientation: 'landscape', mood: 'misty-sage', themes: ["forest","mist","calm","wellbeing"], usages: ["card","backdrop","banner","hero","thumbnail"], set: 5 },
  { id: '1110504', slug: 'icy-pine-trees', title: "Icy Pine Trees", ext: 'jpeg', orientation: 'landscape', mood: 'cool-twilight', themes: ["snow","forest","calm"], usages: ["card","backdrop","banner","hero","thumbnail"], set: 5 },
  { id: '7541126', slug: 'snow-covered-trees-during-fog', title: "Snow-Covered Trees During Fog", ext: 'jpeg', orientation: 'landscape', mood: 'misty-sage', themes: ["snow","forest","mist","calm"], usages: ["card","backdrop","banner","hero","thumbnail"], set: 5 },
  // Set 6 — Roses, Pastel/Twilight Skies, Calm Waters, Pearls/Jewelry/Candlelight & Books (15; 16 dups already in Sets 3 & 5)
  { id: '9965641', slug: 'red-rose-in-close-up-photography', title: "Red Rose in Close Up Photography", ext: 'jpeg', orientation: 'landscape', mood: 'dramatic-gold', themes: ["rose","love","marriage","warmth","dramatic"], usages: ["card","backdrop","banner","hero","thumbnail"], set: 6 },
  { id: '33966609', slug: 'close-up-of-vibrant-pink-rose-bloom', title: "Close-up of Vibrant Pink Rose Bloom", ext: 'jpeg', orientation: 'landscape', mood: 'dusk-plum', themes: ["rose","love","marriage","warmth","calm"], usages: ["card","backdrop","banner","hero","thumbnail"], set: 6 },
  { id: '6760343', slug: 'trees-under-colorful-sky', title: "Trees Under Colorful Sky", ext: 'jpeg', orientation: 'landscape', mood: 'dusk-plum', themes: ["forest","sky","twilight","dusk","calm","love"], usages: ["card","backdrop","banner","hero","thumbnail"], set: 6 },
  { id: '11501702', slug: 'dramatic-orange-sky', title: "Dramatic Orange Sky", ext: 'jpeg', orientation: 'landscape', mood: 'dramatic-gold', themes: ["sky","clouds","dusk","warmth","dramatic","sun"], usages: ["card","backdrop","banner","hero","thumbnail"], set: 6 },
  { id: '5713957', slug: 'photo-of-clouds-during-dawn', title: "Photo of Clouds During Dawn", ext: 'jpeg', orientation: 'landscape', mood: 'warm-amber', themes: ["clouds","dawn","sky","calm","transition"], usages: ["card","backdrop","banner","hero","thumbnail"], set: 6 },
  { id: '15579348', slug: 'red-sky-over-sea-shore-at-dusk', title: "Red Sky over Sea Shore at Dusk", ext: 'jpeg', orientation: 'landscape', mood: 'dramatic-gold', themes: ["sky","ocean","water","dusk","warmth","dramatic","love"], usages: ["card","backdrop","banner","hero","thumbnail"], set: 6 },
  { id: '7508276', slug: 'drone-shot-of-a-pink-sky-in-the-wilderness', title: "Drone Shot of a Pink Sky in the WIlderness", ext: 'jpeg', orientation: 'landscape', mood: 'dusk-plum', themes: ["sky","twilight","calm","love","wellbeing","travel"], usages: ["card","backdrop","banner","hero","thumbnail"], set: 6 },
  { id: '1363876', slug: 'calm-body-of-water', title: "Calm Body Of Water", ext: 'jpeg', orientation: 'landscape', mood: 'misty-sage', themes: ["water","ocean","calm","reflection","wellbeing"], usages: ["card","backdrop","banner","hero","thumbnail"], set: 6 },
  { id: '34935264', slug: 'pastel-sunset-over-tranquil-field-landscape', title: "Pastel Sunset Over Tranquil Field Landscape", ext: 'jpeg', orientation: 'landscape', mood: 'dusk-plum', themes: ["dusk","twilight","sky","calm","wellbeing","love"], usages: ["card","backdrop","banner","hero","thumbnail"], set: 6 },
  { id: '12139052', slug: 'fedora-and-jewelry', title: "Fedora and Jewelry", ext: 'jpeg', orientation: 'landscape', mood: 'warm-amber', themes: ["jewelry","wealth","warmth","abstract"], usages: ["card","backdrop","banner","hero","thumbnail"], set: 6 },
  { id: '36755057', slug: 'elegant-display-of-jewelry-and-perfume-on-black-background', title: "Elegant Display of Jewelry and Perfume on Black Background", ext: 'jpeg', orientation: 'landscape', mood: 'obsidian-night', themes: ["jewelry","wealth","love","dramatic"], usages: ["card","backdrop","banner","hero","thumbnail"], set: 6 },
  { id: '36519554', slug: 'elegant-dark-aesthetic-with-dried-flowers', title: "Elegant Dark Aesthetic with Dried Flowers", ext: 'jpeg', orientation: 'landscape', mood: 'obsidian-night', themes: ["rose","calm","wisdom","abstract","time"], usages: ["card","backdrop","banner","hero","thumbnail"], set: 6 },
  { id: '9429435', slug: 'black-pearls-jewelries-on-white-textile', title: "Black Pearls Jewelries on White Textile", ext: 'jpeg', orientation: 'landscape', mood: 'misty-sage', themes: ["jewelry","wealth","fabric","calm","moon"], usages: ["card","backdrop","banner","hero","thumbnail"], set: 6 },
  { id: '9260833', slug: 'perfume-bottle-with-pearl-necklace-by-candle', title: "Perfume Bottle with Pearl Necklace by Candle", ext: 'jpeg', orientation: 'landscape', mood: 'warm-amber', themes: ["jewelry","candle","wealth","love","warmth","marriage"], usages: ["card","backdrop","banner","hero","thumbnail"], set: 6 },
  { id: '6873903', slug: 'photograph-of-a-book-with-dry-flowers', title: "Photograph of a Book with Dry Flowers", ext: 'jpeg', orientation: 'landscape', mood: 'warm-amber', themes: ["manuscript","wisdom","calm","warmth","time"], usages: ["card","backdrop","banner","hero","thumbnail"], set: 6 },
  // Set 7 — Dark Hallways, Ruins, Eclipses, Blood Moons, Smoke & Misty Thresholds (28; skipped dup 21298469 & existing 15138958)
  { id: '8071757', slug: 'a-dark-hallway', title: "A Dark Hallway", ext: 'jpeg', orientation: 'landscape', mood: 'obsidian-night', themes: ["archway","transition","time","dramatic"], usages: ["card","backdrop","banner","hero","thumbnail"], set: 7 },
  { id: '25588035', slug: 'old-archway-leading-to-outdoor-steps', title: "Old Archway Leading to Outdoor Steps", ext: 'jpeg', orientation: 'landscape', mood: 'warm-amber', themes: ["archway","temple","transition","wisdom","travel"], usages: ["card","backdrop","banner","hero","thumbnail"], set: 7 },
  { id: '12901368', slug: 'ruins-of-castle', title: "Ruins of Castle", ext: 'jpeg', orientation: 'landscape', mood: 'cool-twilight', themes: ["archway","temple","time","wisdom","transition"], usages: ["card","backdrop","banner","hero","thumbnail"], set: 7 },
  { id: '4072639', slug: 'snow-covered-trees', title: "Snow Covered Trees", ext: 'jpeg', orientation: 'landscape', mood: 'cool-twilight', themes: ["snow","forest","calm","wellbeing"], usages: ["card","backdrop","banner","hero","thumbnail"], set: 7 },
  { id: '28946775', slug: 'captivating-solar-eclipse-in-space', title: "Captivating Solar Eclipse in Space", ext: 'jpeg', orientation: 'landscape', mood: 'obsidian-night', themes: ["eclipse","sun","cosmos","celestial","evolution","dramatic"], usages: ["card","backdrop","banner","hero","thumbnail"], set: 7 },
  { id: '21298469', slug: 'total-lunar-eclipse', title: "Total Lunar Eclipse", ext: 'jpeg', orientation: 'landscape', mood: 'obsidian-night', themes: ["eclipse","moon","celestial","evolution","transition","dramatic"], usages: ["card","backdrop","banner","hero","thumbnail"], set: 7 },
  { id: '39266812', slug: 'captivating-lunar-eclipse-with-starry-night-sky', title: "Captivating Lunar Eclipse with Starry Night Sky", ext: 'jpeg', orientation: 'landscape', mood: 'obsidian-night', themes: ["eclipse","moon","stars","cosmos","celestial","evolution"], usages: ["card","backdrop","banner","hero","thumbnail"], set: 7 },
  { id: '4099837', slug: 'orange-moon-in-black-background', title: "Orange Moon in Black Background", ext: 'jpeg', orientation: 'landscape', mood: 'obsidian-night', themes: ["moon","full-moon","celestial","dramatic","warmth"], usages: ["card","backdrop","banner","hero","thumbnail"], set: 7 },
  { id: '35311103', slug: 'stunning-blood-moon-eclipse-in-night-sky', title: "Stunning Blood Moon Eclipse in Night Sky", ext: 'jpeg', orientation: 'landscape', mood: 'obsidian-night', themes: ["eclipse","moon","celestial","evolution","dramatic"], usages: ["card","backdrop","banner","hero","thumbnail"], set: 7 },
  { id: '31162120', slug: 'stunning-lunar-eclipse-in-dark-sky', title: "Stunning Lunar Eclipse in Dark Sky", ext: 'jpeg', orientation: 'landscape', mood: 'obsidian-night', themes: ["eclipse","moon","celestial","evolution","transition"], usages: ["card","backdrop","banner","hero","thumbnail"], set: 7 },
  { id: '14171332', slug: 'white-smoke-in-close-up-photography', title: "White Smoke in Close-up Photography", ext: 'jpeg', orientation: 'landscape', mood: 'misty-sage', themes: ["smoke","abstract","mist","calm","transition"], usages: ["card","backdrop","banner","hero","thumbnail"], set: 7 },
  { id: '11230057', slug: 'blue-playful-smoke', title: "Blue Playful Smoke", ext: 'jpeg', orientation: 'landscape', mood: 'cool-twilight', themes: ["smoke","abstract","mist","mercury","evolution"], usages: ["card","backdrop","banner","hero","thumbnail"], set: 7 },
  { id: '7920317', slug: 'swirl-smoke-on-black-background', title: "Swirl Smoke on Black Background", ext: 'jpeg', orientation: 'landscape', mood: 'obsidian-night', themes: ["smoke","abstract","mist","dramatic","transition"], usages: ["card","backdrop","banner","hero","thumbnail"], set: 7 },
  { id: '38808411', slug: 'vibrant-red-smoke-on-dark-background', title: "Vibrant Red Smoke on Dark Background", ext: 'jpeg', orientation: 'landscape', mood: 'obsidian-night', themes: ["smoke","abstract","fire","mars","dramatic","evolution"], usages: ["card","backdrop","banner","hero","thumbnail"], set: 7 },
  { id: '41560392', slug: 'colored-smoke-on-dark-background', title: "Colored Smoke on Dark Background", ext: 'jpeg', orientation: 'landscape', mood: 'obsidian-night', themes: ["smoke","abstract","mist","dramatic","evolution"], usages: ["card","backdrop","banner","hero","thumbnail"], set: 7 },
  { id: '8193814', slug: 'shape-in-darkness', title: "Shape in Darkness", ext: 'jpeg', orientation: 'landscape', mood: 'obsidian-night', themes: ["abstract","transition","evolution","dramatic","smoke"], usages: ["card","backdrop","banner","hero","thumbnail"], set: 7 },
  { id: '39022926', slug: 'dramatic-solar-eclipse-at-sunset-in-croatia', title: "Dramatic Solar Eclipse at Sunset in Croatia", ext: 'jpeg', orientation: 'landscape', mood: 'dramatic-gold', themes: ["eclipse","sun","dusk","celestial","evolution","dramatic"], usages: ["card","backdrop","banner","hero","thumbnail"], set: 7 },
  { id: '39198000', slug: 'eclipse-over-lake-constance-with-paddleboarding', title: "Eclipse Over Lake Constance with Paddleboarding", ext: 'jpeg', orientation: 'landscape', mood: 'dramatic-gold', themes: ["eclipse","sun","water","reflection","celestial","transition"], usages: ["card","backdrop","banner","hero","thumbnail"], set: 7 },
  { id: '38952640', slug: 'stunning-lunar-eclipse-with-blood-moon', title: "Stunning Lunar Eclipse with Blood Moon", ext: 'jpeg', orientation: 'landscape', mood: 'obsidian-night', themes: ["eclipse","moon","celestial","evolution","dramatic"], usages: ["card","backdrop","banner","hero","thumbnail"], set: 7 },
  { id: '18776742', slug: 'moon-eclipse-in-black-background', title: "Moon Eclipse in Black Background", ext: 'jpeg', orientation: 'landscape', mood: 'obsidian-night', themes: ["eclipse","moon","celestial","evolution","transition"], usages: ["card","backdrop","banner","hero","thumbnail"], set: 7 },
  { id: '28491144', slug: 'spectacular-lunar-eclipse-captured-in-detail', title: "Spectacular Lunar Eclipse Captured in Detail", ext: 'jpeg', orientation: 'landscape', mood: 'obsidian-night', themes: ["eclipse","moon","celestial","evolution","dramatic"], usages: ["card","backdrop","banner","hero","thumbnail"], set: 7 },
  { id: '39022920', slug: 'solar-eclipse-at-sunset-over-garesnica', title: "Solar Eclipse at Sunset over Garešnica", ext: 'jpeg', orientation: 'landscape', mood: 'dramatic-gold', themes: ["eclipse","sun","dusk","celestial","evolution","warmth"], usages: ["card","backdrop","banner","hero","thumbnail"], set: 7 },
  { id: '12211252', slug: 'photo-of-partial-lunar-eclipse', title: "Photo of Partial Lunar Eclipse", ext: 'jpeg', orientation: 'landscape', mood: 'obsidian-night', themes: ["eclipse","moon","celestial","evolution","transition"], usages: ["card","backdrop","banner","hero","thumbnail"], set: 7 },
  { id: '39128305', slug: 'stunning-solar-eclipse-in-dark-sky', title: "Stunning Solar Eclipse in Dark Sky", ext: 'jpeg', orientation: 'landscape', mood: 'obsidian-night', themes: ["eclipse","sun","celestial","cosmos","evolution","dramatic"], usages: ["card","backdrop","banner","hero","thumbnail"], set: 7 },
  { id: '40681275', slug: 'sunset-with-dark-sky-and-red-sun', title: "Sunset with Dark Sky and Red Sun", ext: 'jpeg', orientation: 'landscape', mood: 'dramatic-gold', themes: ["sun","dusk","mars","dramatic","transition"], usages: ["card","backdrop","banner","hero","thumbnail"], set: 7 },
  { id: '28244872', slug: 'a-partial-eclipse-of-the-sun-seen-from-the-north', title: "Eclipse of Sun", ext: 'jpeg', orientation: 'landscape', mood: 'obsidian-night', themes: ["eclipse","sun","celestial","evolution","dramatic"], usages: ["card","backdrop","banner","hero","thumbnail"], set: 7 },
  { id: '1591940', slug: 'tower-surrounded-with-clouds', title: "Tower Surrounded With Clouds", ext: 'jpeg', orientation: 'landscape', mood: 'cool-twilight', themes: ["clouds","mist","archway","career","wisdom"], usages: ["card","backdrop","banner","hero","thumbnail"], set: 7 },
  { id: '10563590', slug: 'sunset-over-fog-over-road', title: "Sunset over Fog over Road", ext: 'jpeg', orientation: 'landscape', mood: 'warm-amber', themes: ["dusk","mist","travel","transition","career"], usages: ["card","backdrop","banner","hero","thumbnail"], set: 7 },
  // Set 8 — Vintage Globes, Manuscripts, Books, Diya Lamps, Candles, Incense Smoke & Calligraphy (23; skipped 404 legacy ID 52732)
  { id: '15126145', slug: 'close-up-of-globe', title: "Close-Up of Globe", ext: 'jpeg', orientation: 'landscape', mood: 'warm-amber', themes: ["compass","travel","wisdom","career","mercury"], usages: ["card","backdrop","banner","hero","thumbnail"], set: 8 },
  { id: '30792658', slug: 'vintage-globe-with-map-of-americas-in-warm-lighting', title: "Vintage Globe with Map of Americas in Warm Lighting", ext: 'jpeg', orientation: 'landscape', mood: 'warm-amber', themes: ["compass","travel","wisdom","time","warmth","career"], usages: ["card","backdrop","banner","hero","thumbnail"], set: 8 },
  { id: '36306963', slug: 'ancient-manuscript-with-arabic-script-displayed-open', title: "Ancient Manuscript with Arabic Script Displayed Open", ext: 'jpeg', orientation: 'landscape', mood: 'warm-amber', themes: ["manuscript","wisdom","time","mercury","temple"], usages: ["card","backdrop","banner","hero","thumbnail"], set: 8 },
  { id: '35219236', slug: 'ancient-manuscript-under-warm-light-in-darkness', title: "Ancient Manuscript Under Warm Light in Darkness", ext: 'jpeg', orientation: 'landscape', mood: 'obsidian-night', themes: ["manuscript","wisdom","candle","time","warmth","dramatic"], usages: ["card","backdrop","banner","hero","thumbnail"], set: 8 },
  { id: '11013091', slug: 'a-compass-near-lighted-candles', title: "A Compass Near Lighted Candles", ext: 'jpeg', orientation: 'landscape', mood: 'warm-amber', themes: ["compass","candle","wisdom","travel","warmth","time"], usages: ["card","backdrop","banner","hero","thumbnail"], set: 8 },
  { id: '15126846', slug: 'book-vase-and-wax-candle-in-corner', title: "Book Vase and Wax Candle in Corner", ext: 'jpeg', orientation: 'landscape', mood: 'warm-amber', themes: ["manuscript","candle","wisdom","calm","warmth"], usages: ["card","backdrop","banner","hero","thumbnail"], set: 8 },
  { id: '38019365', slug: 'vintage-collection-of-leather-bound-french-books', title: "Vintage Collection of Leather-Bound French Books", ext: 'jpeg', orientation: 'landscape', mood: 'warm-amber', themes: ["manuscript","wisdom","time","mercury","career"], usages: ["card","backdrop","banner","hero","thumbnail"], set: 8 },
  { id: '28238206', slug: 'old-books-on-a-shelf', title: "Old Books on a Shelf", ext: 'jpeg', orientation: 'landscape', mood: 'warm-amber', themes: ["manuscript","wisdom","time","career","calm"], usages: ["card","backdrop","banner","hero","thumbnail"], set: 8 },
  { id: '39785080', slug: 'collection-of-vintage-leather-bound-books', title: "Collection of Vintage Leather-Bound Books", ext: 'jpeg', orientation: 'landscape', mood: 'warm-amber', themes: ["manuscript","wisdom","time","mercury","warmth"], usages: ["card","backdrop","banner","hero","thumbnail"], set: 8 },
  { id: '8391472', slug: 'close-up-photo-of-books', title: "Close-Up Photo of Books", ext: 'jpeg', orientation: 'landscape', mood: 'warm-amber', themes: ["manuscript","wisdom","calm","career"], usages: ["card","backdrop","banner","hero","thumbnail"], set: 8 },
  { id: '15877826', slug: 'snake-figurine-with-incense', title: "Snake Figurine with Incense", ext: 'jpeg', orientation: 'landscape', mood: 'obsidian-night', themes: ["smoke","temple","wisdom","evolution","dramatic"], usages: ["card","backdrop","banner","hero","thumbnail"], set: 8 },
  { id: '9694698', slug: 'close-up-photo-of-white-smoke', title: "Close-Up Photo of White Smoke", ext: 'jpeg', orientation: 'landscape', mood: 'misty-sage', themes: ["smoke","abstract","mist","calm","transition"], usages: ["card","backdrop","banner","hero","thumbnail"], set: 8 },
  { id: '33360798', slug: 'traditional-oil-diya-lamp-with-flame-in-dark-setting', title: "Traditional Oil Diya Lamp with Flame in Dark Setting", ext: 'jpeg', orientation: 'landscape', mood: 'obsidian-night', themes: ["candle","temple","fire","warmth","wisdom","dramatic"], usages: ["card","backdrop","banner","hero","thumbnail"], set: 8 },
  { id: '37091537', slug: 'traditional-oil-lamp-lighting-ceremony', title: "Traditional Oil Lamp Lighting Ceremony", ext: 'jpeg', orientation: 'landscape', mood: 'dramatic-gold', themes: ["candle","temple","fire","warmth","wisdom","marriage"], usages: ["card","backdrop","banner","hero","thumbnail"], set: 8 },
  { id: '5897979', slug: 'close-up-shot-of-a-lighted-candle', title: "Close-Up Shot of a Lighted Candle", ext: 'jpeg', orientation: 'landscape', mood: 'obsidian-night', themes: ["candle","fire","warmth","calm","wisdom"], usages: ["card","backdrop","banner","hero","thumbnail"], set: 8 },
  { id: '40953010', slug: 'traditional-diya-lamp-illuminating-rangoli-design', title: "Traditional Diya Lamp Illuminating Rangoli Design", ext: 'jpeg', orientation: 'landscape', mood: 'dramatic-gold', themes: ["candle","temple","fire","warmth","wisdom","wealth"], usages: ["card","backdrop","banner","hero","thumbnail"], set: 8 },
  { id: '38337412', slug: 'traditional-diwali-diya-candle-on-display', title: "Traditional Diwali Diya Candle on Display", ext: 'jpeg', orientation: 'landscape', mood: 'warm-amber', themes: ["candle","temple","fire","warmth","wealth"], usages: ["card","backdrop","banner","hero","thumbnail"], set: 8 },
  { id: '34412232', slug: 'elegant-vintage-calligraphy-on-beige-paper', title: "Elegant Vintage Calligraphy on Beige Paper", ext: 'jpeg', orientation: 'landscape', mood: 'warm-amber', themes: ["manuscript","wisdom","mercury","time","love"], usages: ["card","backdrop","banner","hero","thumbnail"], set: 8 },
  { id: '34423686', slug: 'elegant-handwritten-journal-entry-on-lace-tablecloth', title: "Elegant Handwritten Journal Entry on Lace Tablecloth", ext: 'jpeg', orientation: 'landscape', mood: 'warm-amber', themes: ["manuscript","wisdom","calm","love","warmth"], usages: ["card","backdrop","banner","hero","thumbnail"], set: 8 },
  { id: '34423698', slug: 'elegant-vintage-calligraphy-on-notebook-page', title: "Elegant Vintage Calligraphy on Notebook Page", ext: 'jpeg', orientation: 'landscape', mood: 'warm-amber', themes: ["manuscript","wisdom","mercury","time","calm"], usages: ["card","backdrop","banner","hero","thumbnail"], set: 8 },
  { id: '10288914', slug: 'brown-papers-on-the-wooden-table', title: "Brown Papers on the Wooden Table", ext: 'jpeg', orientation: 'landscape', mood: 'warm-amber', themes: ["manuscript","wisdom","career","time"], usages: ["card","backdrop","banner","hero","thumbnail"], set: 8 },
  { id: '16471970', slug: 'handwritten-book-and-eyeglasses-on-the-table', title: "Handwritten Book and Eyeglasses on the Table", ext: 'jpeg', orientation: 'landscape', mood: 'warm-amber', themes: ["manuscript","wisdom","mercury","career","calm"], usages: ["card","backdrop","banner","hero","thumbnail"], set: 8 },
  { id: '34640245', slug: 'cozy-writing-scene-with-candle-and-notebook', title: "Cozy Writing Scene with Candle and Notebook", ext: 'jpeg', orientation: 'landscape', mood: 'warm-amber', themes: ["manuscript","candle","wisdom","warmth","calm"], usages: ["card","backdrop","banner","hero","thumbnail"], set: 8 },
  // Set 9 — Couple Coffee, Wedding/Engagement Rings & Couples on Sunset Shores (22; skipped 23 Set 8 dups, 404 ID 52732 & search URL)
  { id: '7592289', slug: 'close-up-photo-of-a-person-s-hands-holding-two-mugs-of-black-coffee', title: "Close-Up Photo of a Person's Hands Holding Two Mugs of Black Coffee", ext: 'jpeg', orientation: 'landscape', mood: 'warm-amber', themes: ["love","warmth","calm","wellbeing"], usages: ["card","backdrop","banner","hero","thumbnail"], set: 9 },
  { id: '6312233', slug: 'mugs-on-coasters', title: "Mugs on Coasters", ext: 'jpeg', orientation: 'landscape', mood: 'warm-amber', themes: ["warmth","calm","wellbeing"], usages: ["card","backdrop","banner","hero","thumbnail"], set: 9 },
  { id: '12608388', slug: 'a-cups-of-coffee-for-couple', title: "A Cups of Coffee for Couple", ext: 'jpeg', orientation: 'landscape', mood: 'warm-amber', themes: ["love","marriage","warmth","calm"], usages: ["card","backdrop","banner","hero","thumbnail"], set: 9 },
  { id: '13456843', slug: 'a-person-with-pink-nails-wearing-diamond-wedding-ring', title: "A Person with Pink Nails Wearing Diamond Wedding Ring", ext: 'jpeg', orientation: 'landscape', mood: 'dusk-plum', themes: ["marriage","love","jewelry","wealth"], usages: ["card","backdrop","banner","hero","thumbnail"], set: 9 },
  { id: '18706408', slug: 'groom-putting-a-wedding-ring-on-bride-finger', title: "Groom Putting a Wedding Ring on Bride Finger", ext: 'jpeg', orientation: 'landscape', mood: 'warm-amber', themes: ["marriage","love","jewelry","warmth"], usages: ["card","backdrop","banner","hero","thumbnail"], set: 9 },
  { id: '28588976', slug: 'elegant-close-up-of-wedding-rings-on-hands', title: "Elegant Close-Up of Wedding Rings on Hands", ext: 'jpeg', orientation: 'landscape', mood: 'warm-amber', themes: ["marriage","love","jewelry","warmth","calm"], usages: ["card","backdrop","banner","hero","thumbnail"], set: 9 },
  { id: '6449923', slug: 'close-up-shot-of-a-newlywed-couple-holding-hands', title: "Close-Up Shot of a Newlywed Couple Holding Hands", ext: 'jpeg', orientation: 'landscape', mood: 'warm-amber', themes: ["marriage","love","warmth","calm"], usages: ["card","backdrop","banner","hero","thumbnail"], set: 9 },
  { id: '15231247', slug: 'hands-of-a-couple-wearing-their-wedding-ring', title: "Hands of a Couple Wearing their Wedding Ring", ext: 'jpeg', orientation: 'landscape', mood: 'warm-amber', themes: ["marriage","love","jewelry","warmth"], usages: ["card","backdrop","banner","hero","thumbnail"], set: 9 },
  { id: '3091637', slug: 'people-wearing-wedding-rings', title: "People Wearing Wedding Rings", ext: 'jpeg', orientation: 'landscape', mood: 'warm-amber', themes: ["marriage","love","jewelry","warmth"], usages: ["card","backdrop","banner","hero","thumbnail"], set: 9 },
  { id: '10944923', slug: 'close-up-shot-of-a-woman-in-gold-jewelries', title: "Close-Up Shot of a Woman in Gold Jewelries", ext: 'jpeg', orientation: 'landscape', mood: 'dramatic-gold', themes: ["jewelry","wealth","marriage","warmth"], usages: ["card","backdrop","banner","hero","thumbnail"], set: 9 },
  { id: '5157260', slug: 'close-up-of-engagement-rings', title: "Close up of Engagement Rings", ext: 'jpeg', orientation: 'landscape', mood: 'warm-amber', themes: ["marriage","love","jewelry","wealth","warmth"], usages: ["card","backdrop","banner","hero","thumbnail"], set: 9 },
  { id: '9080072', slug: 'close-up-shot-of-wedding-rings', title: "Close-Up Shot of Wedding Rings", ext: 'jpeg', orientation: 'landscape', mood: 'warm-amber', themes: ["marriage","love","jewelry","wealth"], usages: ["card","backdrop","banner","hero","thumbnail"], set: 9 },
  { id: '30929256', slug: 'elegant-silver-rings-on-soft-lavender-fabric', title: "Elegant Silver Rings on Soft Lavender Fabric", ext: 'jpeg', orientation: 'landscape', mood: 'dusk-plum', themes: ["marriage","love","jewelry","fabric","calm"], usages: ["card","backdrop","banner","hero","thumbnail"], set: 9 },
  { id: '33039738', slug: 'elegant-close-up-of-wedding-rings-in-box', title: "Elegant Close-up of Wedding Rings in Box", ext: 'jpeg', orientation: 'landscape', mood: 'warm-amber', themes: ["marriage","love","jewelry","wealth","warmth"], usages: ["card","backdrop","banner","hero","thumbnail"], set: 9 },
  { id: '6075229', slug: 'a-couple-running-on-a-beach', title: "A Couple Running on a Beach", ext: 'jpeg', orientation: 'landscape', mood: 'warm-amber', themes: ["love","marriage","ocean","water","travel","warmth"], usages: ["card","backdrop","banner","hero","thumbnail"], set: 9 },
  { id: '9241455', slug: 'couple-walking-on-beach-shore', title: "Couple Walking on Beach Shore", ext: 'jpeg', orientation: 'landscape', mood: 'warm-amber', themes: ["love","marriage","ocean","water","calm","travel"], usages: ["card","backdrop","banner","hero","thumbnail"], set: 9 },
  { id: '13427505', slug: 'a-close-up-shot-of-a-couple-walking-on-a-shore', title: "A Close-Up Shot of a Couple Walking on a Shore", ext: 'jpeg', orientation: 'landscape', mood: 'warm-amber', themes: ["love","marriage","ocean","water","calm"], usages: ["card","backdrop","banner","hero","thumbnail"], set: 9 },
  { id: '5185288', slug: 'footsteps-of-couple-walking-on-beach-together', title: "Footsteps of Couple Walking on Beach Together", ext: 'jpeg', orientation: 'landscape', mood: 'warm-amber', themes: ["love","marriage","ocean","water","travel","calm"], usages: ["card","backdrop","banner","hero","thumbnail"], set: 9 },
  { id: '24866723', slug: 'silhouettes-of-tourists-on-the-beach-at-dusk', title: "Silhouettes of Tourists on the Beach at Dusk", ext: 'jpeg', orientation: 'landscape', mood: 'dusk-plum', themes: ["silhouette","ocean","dusk","twilight","travel","love"], usages: ["card","backdrop","banner","hero","thumbnail"], set: 9 },
  { id: '18045242', slug: 'back-view-of-legs-of-couple-walking-on-beach', title: "Back View of Legs of Couple Walking on Beach", ext: 'jpeg', orientation: 'landscape', mood: 'warm-amber', themes: ["love","marriage","ocean","water","travel"], usages: ["card","backdrop","banner","hero","thumbnail"], set: 9 },
  { id: '18200541', slug: 'couple-walking-on-beach-at-sunset', title: "Couple Walking on Beach at Sunset", ext: 'jpeg', orientation: 'landscape', mood: 'warm-amber', themes: ["love","marriage","ocean","dusk","sun","warmth"], usages: ["card","backdrop","banner","hero","thumbnail"], set: 9 },
  { id: '1024989', slug: 'couple-walking-on-seashore-wearing-white-tops-during-sunset', title: "Couple Walking on Seashore Wearing White Tops during Sunset", ext: 'jpeg', orientation: 'landscape', mood: 'warm-amber', themes: ["love","marriage","ocean","dusk","sun","warmth","calm"], usages: ["card","backdrop","banner","hero","thumbnail"], set: 9 },
];

const MEDIA_ASSET_BY_ID: ReadonlyMap<string, MediaAssetRecord> = new Map(
  MEDIA_ASSETS.map((asset) => [asset.id, asset])
);

export function getMediaAssetById(id: string): MediaAssetRecord | undefined {
  return MEDIA_ASSET_BY_ID.get(id);
}

/** Build a fast, clean, dimension-matched URL (or mirrored Supabase URL when available). */
export function getMediaAssetUrl(
  asset: MediaAssetRecord,
  preset: MediaSizePreset = 'card'
): string {
  if (asset.storageUrl) return asset.storageUrl;
  const query = PEXELS_PRESET_QUERY[preset] || PEXELS_PRESET_QUERY.card;
  return `https://images.pexels.com/photos/${asset.id}/pexels-photo-${asset.id}.${asset.ext}?${query}`;
}

export interface MediaAssetFilter {
  themes?: MediaAssetTheme[];
  matchAllThemes?: boolean;
  mood?: MediaAssetMood;
  usage?: MediaAssetUsage;
  orientation?: MediaAssetOrientation;
  excludeIds?: ReadonlySet<string> | ReadonlyArray<string>;
}

export function filterMediaAssets(filter: MediaAssetFilter = {}): MediaAssetRecord[] {
  const excluded =
    filter.excludeIds instanceof Set
      ? filter.excludeIds
      : new Set(filter.excludeIds || []);
  const wantThemes = filter.themes && filter.themes.length > 0 ? filter.themes : null;

  return MEDIA_ASSETS.filter((asset) => {
    if (excluded.has(asset.id)) return false;
    if (filter.orientation && asset.orientation !== filter.orientation) return false;
    if (filter.mood && asset.mood !== filter.mood) return false;
    if (filter.usage && !asset.usages.includes(filter.usage)) return false;
    if (wantThemes) {
      if (filter.matchAllThemes) {
        return wantThemes.every((t) => asset.themes.includes(t));
      }
      return wantThemes.some((t) => asset.themes.includes(t));
    }
    return true;
  });
}

function stableHash(input: string): number {
  let h = 2166136261;
  for (let i = 0; i < input.length; i++) {
    h ^= input.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

/**
 * Deterministically pick one matching asset for a card/package/section key (`seed`).
 * Always returns the same visual for the same key; falls back cleanly to broader matches
 * if strict filters yield zero results.
 */
export function pickMediaAsset(
  seed: string,
  filter: MediaAssetFilter = {}
): MediaAssetRecord | null {
  let candidates = filterMediaAssets(filter);
  if (candidates.length === 0 && filter.mood) {
    candidates = filterMediaAssets({ ...filter, mood: undefined });
  }
  if (candidates.length === 0 && filter.matchAllThemes) {
    candidates = filterMediaAssets({ ...filter, matchAllThemes: false, mood: undefined });
  }
  if (candidates.length === 0 && filter.usage) {
    candidates = filterMediaAssets({ ...filter, usage: undefined, mood: undefined, matchAllThemes: false });
  }
  if (candidates.length === 0) {
    candidates = filterMediaAssets({ orientation: filter.orientation, excludeIds: filter.excludeIds });
  }
  if (candidates.length === 0) return null;
  return candidates[stableHash(seed) % candidates.length] || null;
}

/**
 * Assign distinct, non-repeating assets across a shelf/grid of keys (e.g. packages or apps).
 */
export function assignUniqueMediaAssets(
  keys: ReadonlyArray<{ key: string; themes?: MediaAssetTheme[]; mood?: MediaAssetMood }>,
  sharedFilter: Omit<MediaAssetFilter, 'themes' | 'mood' | 'excludeIds'> = {}
): Record<string, MediaAssetRecord> {
  const used = new Set<string>();
  const result: Record<string, MediaAssetRecord> = {};
  for (const item of keys) {
    const picked = pickMediaAsset(item.key, {
      ...sharedFilter,
      themes: item.themes,
      mood: item.mood,
      excludeIds: used,
    });
    if (picked) {
      result[item.key] = picked;
      used.add(picked.id);
    }
  }
  return result;
}
