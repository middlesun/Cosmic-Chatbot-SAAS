-- ============================================================================
-- CosmicCouncil — Curated Starter Catalogue Replacement (20 Products)
-- File: supabase/migrations/049_curated_catalogue_20_replacement.sql
--
-- SAFETY GUARANTEES:
--   1. Wrapped in BEGIN / COMMIT (atomic transaction).
--   2. NEVER hard-deletes any product, order, report, credit record, or trace.
--   3. Deactivates ONLY the 18 explicitly named retired legacy slugs —
--      NEVER runs an unrestricted catalogue-wide UPDATE.
--   4. Preserves existing topic IDs, slugs, artwork, color tokens, and empty
--      topics in DB/Admin (hidden from customer discovery automatically).
--   5. Uses INSERT ... ON CONFLICT (slug) DO NOTHING for the 20 new products,
--      so re-running this migration NEVER overwrites subsequent Admin edits.
--   6. Supports progressive expansion to ~60+ products via Admin or JSON import.
--
-- NOTE: Do NOT also run the Admin JSON import after running this SQL unless
--       you intentionally want to overwrite products with upsert_by_slug.
-- ============================================================================

BEGIN;

-- 1. Explicitly retire the 18 legacy products (12 IC pilots + 6 classic reports).
--    Preserves all historical report_orders, reports, credits, and traces.
UPDATE public.report_catalog
SET is_active = false, updated_at = now()
WHERE slug IN (
  'current-dasha-analysis',
  'upcoming-mahadasha-sandhi',
  'd9-navamsa-shifts',
  'marriage-timing',
  'marriage-delays',
  'relationship-potential-love',
  'relationship-compatibility-synastry',
  'career-stagnation',
  'best-career-path',
  'financial-growth-cashflow',
  'marital-intimacy-connection',
  'marriage-crisis-stability',
  'life-blueprint-dossier',
  'career-vocation-masterplan',
  'marriage-navamsa-dossier',
  'wealth-prosperity-audit',
  'love-timeline-report',
  'health-vitality-constitution'
);

-- 2. Ensure the 8 canonical topics exist (preserves existing artwork & colors).
INSERT INTO public.instant_clarity_topics (slug, name, short_description, color_token, sort_order, is_active, is_default, default_product_slug, max_visible_questions) VALUES ('birth-chart', 'Birth Chart', 'Explore your core wiring, active planetary chapter, and structural chart shifts.', 'celestial_violet', 1, true, false, NULL, 8) ON CONFLICT (slug) DO NOTHING;
INSERT INTO public.instant_clarity_topics (slug, name, short_description, color_token, sort_order, is_active, is_default, default_product_slug, max_visible_questions) VALUES ('marriage', 'Marriage', 'Marriage prospects, timing windows, future spouse insights, and dual-chart compatibility.', 'dusty_rose', 2, true, true, 'marriage-prospects-timing', 8) ON CONFLICT (slug) DO NOTHING;
INSERT INTO public.instant_clarity_topics (slug, name, short_description, color_token, sort_order, is_active, is_default, default_product_slug, max_visible_questions) VALUES ('love', 'Love & Relationships', 'Romantic timing, recurring relationship patterns, and reconciliation clarity.', 'dusk_plum', 3, true, false, 'love-romantic-opportunities', 8) ON CONFLICT (slug) DO NOTHING;
INSERT INTO public.instant_clarity_topics (slug, name, short_description, color_token, sort_order, is_active, is_default, default_product_slug, max_visible_questions) VALUES ('career', 'Career, Profession & Business', 'Calling, growth windows, transitions, entrepreneurship, leadership, and long-term career arc.', 'slate_blue', 4, true, false, 'ideal-career-professional-calling', 8) ON CONFLICT (slug) DO NOTHING;
INSERT INTO public.instant_clarity_topics (slug, name, short_description, color_token, sort_order, is_active, is_default, default_product_slug, max_visible_questions) VALUES ('wealth', 'Wealth', 'Cashflow patterns, wealth-building cycles, and financial bottlenecks.', 'muted_emerald', 5, true, false, NULL, 8) ON CONFLICT (slug) DO NOTHING;
INSERT INTO public.instant_clarity_topics (slug, name, short_description, color_token, sort_order, is_active, is_default, default_product_slug, max_visible_questions) VALUES ('married-life', 'Married Life', 'Marital quality, harmony, navigating challenges, second chapters, and life after marriage.', 'warm_terracotta', 6, true, false, 'your-married-life', 8) ON CONFLICT (slug) DO NOTHING;
INSERT INTO public.instant_clarity_topics (slug, name, short_description, color_token, sort_order, is_active, is_default, default_product_slug, max_visible_questions) VALUES ('children', 'Children & Parenthood', 'Parenthood potential, family expansion windows, and parent-child dynamics.', 'soft_sage', 7, true, false, 'parenthood-family-expansion', 8) ON CONFLICT (slug) DO NOTHING;
INSERT INTO public.instant_clarity_topics (slug, name, short_description, color_token, sort_order, is_active, is_default, default_product_slug, max_visible_questions) VALUES ('life-phases', 'Life Phases', 'Major transitions, Sade Sati, and turning points across seasons of life.', 'aged_brass', 8, true, false, NULL, 8) ON CONFLICT (slug) DO NOTHING;

-- 3. Update ONLY the approved display names and default_product_slug pointers.
--    Leaves artwork, color tokens, accent/tint hexes, and topic IDs untouched.
UPDATE public.instant_clarity_topics
SET name = 'Love & Relationships', default_product_slug = 'love-romantic-opportunities', updated_at = now()
WHERE slug = 'love' AND (default_product_slug IS NULL OR default_product_slug IN ('current-dasha-analysis', 'upcoming-mahadasha-sandhi', 'd9-navamsa-shifts', 'marriage-timing', 'marriage-delays', 'relationship-potential-love', 'relationship-compatibility-synastry', 'career-stagnation', 'best-career-path', 'financial-growth-cashflow', 'marital-intimacy-connection', 'marriage-crisis-stability', 'life-blueprint-dossier', 'career-vocation-masterplan', 'marriage-navamsa-dossier', 'wealth-prosperity-audit', 'love-timeline-report', 'health-vitality-constitution') OR name = 'Love');

UPDATE public.instant_clarity_topics
SET name = 'Children & Parenthood', default_product_slug = 'parenthood-family-expansion', updated_at = now()
WHERE slug = 'children' AND (default_product_slug IS NULL OR default_product_slug IN ('current-dasha-analysis', 'upcoming-mahadasha-sandhi', 'd9-navamsa-shifts', 'marriage-timing', 'marriage-delays', 'relationship-potential-love', 'relationship-compatibility-synastry', 'career-stagnation', 'best-career-path', 'financial-growth-cashflow', 'marital-intimacy-connection', 'marriage-crisis-stability', 'life-blueprint-dossier', 'career-vocation-masterplan', 'marriage-navamsa-dossier', 'wealth-prosperity-audit', 'love-timeline-report', 'health-vitality-constitution') OR name = 'Children');

UPDATE public.instant_clarity_topics
SET name = 'Career, Profession & Business', default_product_slug = 'ideal-career-professional-calling', updated_at = now()
WHERE slug = 'career' AND (default_product_slug IS NULL OR default_product_slug IN ('current-dasha-analysis', 'upcoming-mahadasha-sandhi', 'd9-navamsa-shifts', 'marriage-timing', 'marriage-delays', 'relationship-potential-love', 'relationship-compatibility-synastry', 'career-stagnation', 'best-career-path', 'financial-growth-cashflow', 'marital-intimacy-connection', 'marriage-crisis-stability', 'life-blueprint-dossier', 'career-vocation-masterplan', 'marriage-navamsa-dossier', 'wealth-prosperity-audit', 'love-timeline-report', 'health-vitality-constitution') OR name = 'Career');

UPDATE public.instant_clarity_topics
SET default_product_slug = 'marriage-prospects-timing', updated_at = now()
WHERE slug = 'marriage' AND (default_product_slug IS NULL OR default_product_slug IN ('current-dasha-analysis', 'upcoming-mahadasha-sandhi', 'd9-navamsa-shifts', 'marriage-timing', 'marriage-delays', 'relationship-potential-love', 'relationship-compatibility-synastry', 'career-stagnation', 'best-career-path', 'financial-growth-cashflow', 'marital-intimacy-connection', 'marriage-crisis-stability', 'life-blueprint-dossier', 'career-vocation-masterplan', 'marriage-navamsa-dossier', 'wealth-prosperity-audit', 'love-timeline-report', 'health-vitality-constitution'));

UPDATE public.instant_clarity_topics
SET default_product_slug = 'your-married-life', updated_at = now()
WHERE slug = 'married-life' AND (default_product_slug IS NULL OR default_product_slug IN ('current-dasha-analysis', 'upcoming-mahadasha-sandhi', 'd9-navamsa-shifts', 'marriage-timing', 'marriage-delays', 'relationship-potential-love', 'relationship-compatibility-synastry', 'career-stagnation', 'best-career-path', 'financial-growth-cashflow', 'marital-intimacy-connection', 'marriage-crisis-stability', 'life-blueprint-dossier', 'career-vocation-masterplan', 'marriage-navamsa-dossier', 'wealth-prosperity-audit', 'love-timeline-report', 'health-vitality-constitution'));

UPDATE public.instant_clarity_topics
SET default_product_slug = NULL, updated_at = now()
WHERE slug IN ('birth-chart', 'wealth', 'life-phases') AND default_product_slug IN ('current-dasha-analysis', 'upcoming-mahadasha-sandhi', 'd9-navamsa-shifts', 'marriage-timing', 'marriage-delays', 'relationship-potential-love', 'relationship-compatibility-synastry', 'career-stagnation', 'best-career-path', 'financial-growth-cashflow', 'marital-intimacy-connection', 'marriage-crisis-stability', 'life-blueprint-dossier', 'career-vocation-masterplan', 'marriage-navamsa-dossier', 'wealth-prosperity-audit', 'love-timeline-report', 'health-vitality-constitution');

-- 4. Insert the 20 curated starter products (ON CONFLICT (slug) DO NOTHING
--    guarantees re-running never overwrites subsequent Admin customizations).

-- Marriage Prospects & Timing (marriage · 15000 credits · single chart)
INSERT INTO public.report_catalog (
  slug, name, category, short_description, long_description, price_credits, sort_order, is_active,
  prompt_chain_json, topic_id, customer_question, alt_questions_json, is_featured,
  is_custom_order_template, requires_synastry, about_markdown, deliverables_json,
  methodology_markdown, artwork_url, intake_schema_json, important_note_markdown,
  complementary_slugs_json, internal_profile_tier, ci_config_json, verification_config_json,
  source_playbook_ids_json, delivery_copy, estimated_duration_label
) SELECT
  'marriage-prospects-timing',
  'Marriage Prospects & Timing',
  'Marriage',
  'Discover your marriage potential, your strongest windows for commitment and the forces shaping your path towards marriage.',
  'Marriage is not simply a question of when. Your birth chart holds a distinctive relationship blueprint that reveals the potential for marriage, the conditions under which it may materialise, and why certain opportunities may have been delayed or remained unfulfilled.

Through an integrated investigation of your birth chart, divisional charts and planetary timelines, this personalised consultation goes beyond generic marriage predictions to uncover the possibilities specific to your life.',
  15000,
  1,
  true,
  '[]'::jsonb,
  (SELECT id FROM public.instant_clarity_topics WHERE slug = 'marriage' LIMIT 1),
  'Discover your marriage potential, your strongest windows for commitment and the forces shaping your path towards marriage.',
  '["When am I likely to get married?","Will I have a love or arranged marriage?","Why has my marriage been delayed?","What are my strongest upcoming marriage windows?"]'::jsonb,
  true,
  false,
  false,
  'Marriage is not simply a question of when. Your birth chart holds a distinctive relationship blueprint that reveals the potential for marriage, the conditions under which it may materialise, and why certain opportunities may have been delayed or remained unfulfilled.

Through an integrated investigation of your birth chart, divisional charts and planetary timelines, this personalised consultation goes beyond generic marriage predictions to uncover the possibilities specific to your life.',
  '[{"id":"marriage_potential","title":"Your Marriage Potential","description":"The strength and nature of marriage indications in your chart, distinguishing supportive configurations from genuine structural challenges.","required_for_verifier":true},{"id":"strongest_marriage_windows","title":"Your Strongest Marriage Windows","description":"The most promising upcoming periods for meeting a potential spouse, commitment and marriage, ranked by astrological significance.","required_for_verifier":true},{"id":"reasons_behind_delays","title":"The Reasons Behind Delays","description":"Uncover the planetary restrictions, conflicting influences and recurring circumstances that may have postponed marriage, and when these conditions could change.","required_for_verifier":true},{"id":"love_or_arranged_marriage","title":"Love or Arranged Marriage","description":"Discover whether your chart leans towards a self-initiated relationship, family-facilitated marriage or an unconventional path to partnership.","required_for_verifier":true},{"id":"evolving_marriage_prospects","title":"Your Evolving Marriage Prospects","description":"Understand how changing planetary periods may unlock previously unrealised relationship potential and reshape your prospects for marriage.","required_for_verifier":true}]'::jsonb,
  'We evaluate natal partnership promise across the 7th house, 7th lord, Venus, Jupiter, Upapada Lagna, and supporting Artha/Kama links (2nd, 5th, 11th), then test whether that promise holds up in the D9 Navamsa and KP cuspal sub-lords (2, 5, 7, 11). Delay factors are weighed alongside their cancellations and dispositor strength rather than dismissed with blanket Dosha labels. Finally, Vimshottari Mahadasha–Antardasha transitions and slow Jupiter/Saturn transits are layered together to distinguish genuinely converging commitment windows from background noise.',
  NULL,
  '[{"id":"relationship_status","label":"Current relationship status","type":"select","required":false,"placeholder":"Select current status…","options":["Single & open to marriage","In a relationship","Considering arranged introductions","Engaged","Previously married / divorced"],"help_text":"Anchors timing windows and pathway analysis to your real-life starting point."}]'::jsonb,
  'Practical readiness, family circumstances, and birth-time accuracy (especially for Navamsa and KP cusps) meaningfully shape how marriage windows play out.',
  '["meet-your-future-spouse","marriage-compatibility","your-married-life"]'::jsonb,
  'deep',
  '{"sheetMode":"domain","domain":"relationships","includeTemporal":true,"pinnedModifiers":["aci_general","aci_temporal","aci_marriage"],"reportPromptSlugs":[],"requiredVargas":["D1","D9"],"requiredHouses":[1,2,4,5,7,8,9,11,12],"requiredKpCusps":[2,5,7,11],"requiredKarakas":["DK","AK"],"requiresTimingStack":true,"traditionMode":"vedic","executionStrategy":"unified","specialistModifiers":["aci_marriage"],"investigativeInstructions":"Conduct one unified, decisive investigation covering marriage promise, ranked upcoming windows, specific delay causes vs cancellations, love/arranged/unconventional orientation, and how upcoming Mahadasha/Antardasha shifts alter prospects. Cross-check D1, D9 Navamsa, KP 2-5-7-11 sub-lords, Upapada Lagna, Darakaraka, and Venus/Jupiter strength without collapsing Support and Constraint into a single score. Do not invent probability percentages or guarantees. Rank upcoming timing windows qualitatively by convergence of Dasha activation and slow-moving Gochar. Treat birth-time sensitivity honestly wherever D9 or KP cusps sit near boundaries. Use the full bedrock tables (D1-D60, Shadbala, SAV, dispositors) wherever relevant."}'::jsonb,
  '{"enabled":true,"requireDeliverableCoverage":true,"autoCorrectEnabled":true,"maxAutoCorrectPasses":1,"blockFabricatedProbabilities":true,"blockCompositeScores":true,"blockFatalismAndDiagnoses":true}'::jsonb,
  '["MAR_01","MAR_02","MAR_04","MAR_09","TIM_03"]'::jsonb,
  'Prepared individually from your chart using authoritative Vedic intelligence, independently verified for factual accuracy and deliverable completeness, and saved to your account.',
  'Typically a few minutes'
ON CONFLICT (slug) DO NOTHING;

-- Meet Your Future Spouse (marriage · 15000 credits · single chart)
INSERT INTO public.report_catalog (
  slug, name, category, short_description, long_description, price_credits, sort_order, is_active,
  prompt_chain_json, topic_id, customer_question, alt_questions_json, is_featured,
  is_custom_order_template, requires_synastry, about_markdown, deliverables_json,
  methodology_markdown, artwork_url, intake_schema_json, important_note_markdown,
  complementary_slugs_json, internal_profile_tier, ci_config_json, verification_config_json,
  source_playbook_ids_json, delivery_copy, estimated_duration_label
) SELECT
  'meet-your-future-spouse',
  'Meet Your Future Spouse',
  'Marriage',
  'Discover who you may marry, what they could bring into your life and the circumstances that may bring you together.',
  'Your birth chart contains a remarkably individual astrological blueprint of partnership — extending beyond romantic compatibility to the personality, background, ambitions and circumstances of a potential life partner.

By investigating the convergence of spouse-related planetary signatures, divisional charts and predictive timelines, this consultation builds a multidimensional portrait of your prospective spouse, distinguishing dominant characteristics from secondary possibilities.',
  15000,
  2,
  true,
  '[]'::jsonb,
  (SELECT id FROM public.instant_clarity_topics WHERE slug = 'marriage' LIMIT 1),
  'Discover who you may marry, what they could bring into your life and the circumstances that may bring you together.',
  '["What will my future spouse be like?","What career or background might my spouse have?","When and how might I meet my future partner?","Will my spouse be from a different culture or country?"]'::jsonb,
  true,
  false,
  false,
  'Your birth chart contains a remarkably individual astrological blueprint of partnership — extending beyond romantic compatibility to the personality, background, ambitions and circumstances of a potential life partner.

By investigating the convergence of spouse-related planetary signatures, divisional charts and predictive timelines, this consultation builds a multidimensional portrait of your prospective spouse, distinguishing dominant characteristics from secondary possibilities.',
  '[{"id":"personality_physical_characteristics","title":"Personality & Physical Characteristics","description":"Uncover the dominant indications of your prospective spouse''s temperament, appearance, emotional nature, intellectual qualities and social presence.","required_for_verifier":true},{"id":"career_wealth_social_standing","title":"Career, Wealth & Social Standing","description":"Explore their likely professional inclinations, financial potential, ambitions, educational background and position in society.","required_for_verifier":true},{"id":"background_origins","title":"Background & Origins","description":"Discover whether your chart points towards a partner from a familiar environment, a different cultural background, a distant location or another country.","required_for_verifier":true},{"id":"when_where_how_meet","title":"When, Where & How You May Meet","description":"Identify the strongest periods and circumstances associated with encountering a potential life partner, whether through work, travel, social connections, family or unexpected developments.","required_for_verifier":true},{"id":"influence_of_future_spouse","title":"The Influence of Your Future Spouse","description":"Investigate how your prospective partner may shape your personal growth, professional ambitions, financial circumstances and overall direction in life.","required_for_verifier":true}]'::jsonb,
  'Instead of reading one planet as a cartoon portrait, we triangulate spouse signatures across the 7th house and lord, Navamsa (D9) 7th house and Lagna links, Jaimini Darakaraka (DK), Upapada Lagna, and Venus/Jupiter significations — weighted by dignity, dispositors, and conjunctions. Cross-domain intelligence from D10, wealth (2nd/11th), and foreign/relocation indicators (9th/12th/Rahu) informs their likely career, standing, and origins, separating dominant converging traits from softer secondary possibilities. Timing of first meeting pairs Dasha activation with house-context cues.',
  NULL,
  '[{"id":"relationship_status","label":"Current relationship status","type":"select","required":false,"placeholder":"Select current status…","options":["Single","Dating / seeing someone","Considering arranged matches","Previously married"]}]'::jsonb,
  'Astrological partner profiles highlight dominant archetypes and tendencies rather than exact physical likenesses, names, or guaranteed biographies.',
  '["marriage-prospects-timing","your-married-life","life-after-marriage"]'::jsonb,
  'deep',
  '{"sheetMode":"full","domain":"relationships","includeTemporal":true,"pinnedModifiers":["aci_general","aci_temporal","aci_marriage"],"reportPromptSlugs":[],"requiredVargas":["D1","D9","D10"],"requiredHouses":[1,2,4,5,7,9,10,11,12],"requiredKpCusps":[2,5,7,9,11,12],"requiredKarakas":["DK"],"requiresTimingStack":true,"traditionMode":"vedic","executionStrategy":"unified","specialistModifiers":["aci_marriage"],"investigativeInstructions":"Build a cohesive, weighted portrait of the prospective spouse by triangulating 7th house/lord, D9 Navamsa 7th axis, Darakaraka, Upapada Lagna, Venus/Jupiter, and compound dignity/aspects from the full chart sheet. Explicitly distinguish dominant converging traits from secondary modifiers. Because no standalone playbook isolates physical-expression archetypes or the spouse’s holistic influence on personal growth, address those directly from authoritative planetary/house placements, cross-domain K08 links (career, wealth, residence, spirituality), and the 7th-from-Lagna/Moon axis. Do not claim exact physical measurements, names, or certainty; remain vivid, grounded, and decisive where converging evidence is strong."}'::jsonb,
  '{"enabled":true,"requireDeliverableCoverage":true,"autoCorrectEnabled":true,"maxAutoCorrectPasses":1,"blockFabricatedProbabilities":true,"blockCompositeScores":true,"blockFatalismAndDiagnoses":true}'::jsonb,
  '["MAR_05","MAR_06","MAR_07","MAR_15","MAR_31","MAR_14"]'::jsonb,
  'Prepared individually from your chart using authoritative Vedic intelligence, independently verified for factual accuracy and deliverable completeness, and saved to your account.',
  'Typically a few minutes'
ON CONFLICT (slug) DO NOTHING;

-- Your Married Life (married-life · 20000 credits · single chart)
INSERT INTO public.report_catalog (
  slug, name, category, short_description, long_description, price_credits, sort_order, is_active,
  prompt_chain_json, topic_id, customer_question, alt_questions_json, is_featured,
  is_custom_order_template, requires_synastry, about_markdown, deliverables_json,
  methodology_markdown, artwork_url, intake_schema_json, important_note_markdown,
  complementary_slugs_json, internal_profile_tier, ci_config_json, verification_config_json,
  source_playbook_ids_json, delivery_copy, estimated_duration_label
) SELECT
  'your-married-life',
  'Your Married Life',
  'Married Life',
  'Discover the marriage you are likely to experience — its emotional depth, enduring strengths, defining challenges and potential for lasting fulfilment.',
  'Beyond the promise of marriage lies a far more consequential question: what will life within that marriage actually be like? Your birth chart reveals the underlying astrological dynamics of companionship, emotional fulfilment, intimacy, domestic harmony and the evolution of your marital relationship.

This consultation investigates the deeper architecture of your married life, uncovering both its strongest foundations and the influences that may test them over time.',
  20000,
  1,
  true,
  '[]'::jsonb,
  (SELECT id FROM public.instant_clarity_topics WHERE slug = 'married-life' LIMIT 1),
  'Discover the marriage you are likely to experience — its emotional depth, enduring strengths, defining challenges and potential for lasting fulfilment.',
  '["How will my married life be overall?","Will my marriage be emotionally fulfilling and stable?","What will my home life and relationship with in-laws be like?","How does my marriage evolve over time?"]'::jsonb,
  true,
  false,
  false,
  'Beyond the promise of marriage lies a far more consequential question: what will life within that marriage actually be like? Your birth chart reveals the underlying astrological dynamics of companionship, emotional fulfilment, intimacy, domestic harmony and the evolution of your marital relationship.

This consultation investigates the deeper architecture of your married life, uncovering both its strongest foundations and the influences that may test them over time.',
  '[{"id":"overall_quality_married_life","title":"The Overall Quality of Your Married Life","description":"Uncover the dominant themes of your marriage, including its potential for happiness, stability, companionship and mutual fulfilment.","required_for_verifier":true},{"id":"emotional_romantic_intimate_compatibility","title":"Emotional, Romantic & Intimate Compatibility","description":"Discover the nature of emotional connection, romantic expression, physical intimacy and mutual understanding indicated in your chart.","required_for_verifier":true},{"id":"strength_resilience_marriage","title":"The Strength & Resilience of Your Marriage","description":"Identify the most powerful supportive configurations alongside the underlying tensions that could challenge marital harmony.","required_for_verifier":true},{"id":"domestic_life_extended_family","title":"Domestic Life & Extended Family Dynamics","description":"Explore your prospective home environment, relationship with in-laws and the influence of family responsibilities on your marriage.","required_for_verifier":true},{"id":"evolution_of_marriage","title":"The Evolution of Your Marriage","description":"Identify significant planetary periods associated with deepening commitment, changing relationship dynamics, challenges and renewed harmony.","required_for_verifier":true}]'::jsonb,
  'This investigation moves past whether marriage happens into how lived companionship behaves over decades. We assess D1 and D9 durability together — contrasting Venus/Moon emotional needs (4th/7th/8th/12th axis) with 2nd-house family integration and 8th-house in-law/shared-responsibility dynamics. Protective benefic aspects, Neecha Bhanga, and dispositor backing are weighed separately from recurring stress triggers (never netted into a fake rating), and long-horizon Dasha chapters map how intimacy, domestic duties, and resilience evolve across stages of married life.',
  NULL,
  '[{"id":"marital_status","label":"Current marital status","type":"select","required":false,"placeholder":"Select status…","options":["Not yet married","Engaged","Newly married (under 2 years)","Married (2–10 years)","Married (10+ years)"]}]'::jsonb,
  'If you also have your spouse’s accurate birth details and want a side-by-side chart comparison, pair this consultation with Marriage Compatibility.',
  '["marriage-compatibility","life-after-marriage","marriage-challenges-second-chances"]'::jsonb,
  'comprehensive',
  '{"sheetMode":"domain","domain":"relationships","includeTemporal":true,"pinnedModifiers":["aci_general","aci_temporal","aci_marriage","aci_emotional"],"reportPromptSlugs":[],"requiredVargas":["D1","D9"],"requiredHouses":[1,2,4,5,7,8,11,12],"requiredKpCusps":[2,4,7,8,11,12],"requiredKarakas":["DK","AK"],"requiresTimingStack":true,"traditionMode":"vedic","executionStrategy":"unified","specialistModifiers":["aci_marriage","aci_emotional"],"investigativeInstructions":"Deliver a deeply nuanced, unified portrait of lived married life across all five deliverables. Address overall quality, emotional/romantic/physical intimacy (drawing on Moon, Venus, Mars, 4th/5th/7th/8th/12th axis and Navamsa strength — bridged clearly with aci_emotional since no standalone intimacy playbook exists), protective foundations vs structural tensions (keeping Support and Constraint strictly separate), home life and in-law dynamics (2nd/4th/8th/Upapada and derived houses from 7th), and major Dasha evolution chapters. Avoid fatalism and avoid composite marital happiness scores."}'::jsonb,
  '{"enabled":true,"requireDeliverableCoverage":true,"autoCorrectEnabled":true,"maxAutoCorrectPasses":1,"blockFabricatedProbabilities":true,"blockCompositeScores":true,"blockFatalismAndDiagnoses":true}'::jsonb,
  '["MAR_03","MAR_13","MAR_17","MAR_25"]'::jsonb,
  'Prepared individually from your chart using authoritative Vedic intelligence, independently verified for factual accuracy and deliverable completeness, and saved to your account.',
  'Typically a few minutes'
ON CONFLICT (slug) DO NOTHING;

-- Love & Romantic Opportunities (love · 12000 credits · single chart)
INSERT INTO public.report_catalog (
  slug, name, category, short_description, long_description, price_credits, sort_order, is_active,
  prompt_chain_json, topic_id, customer_question, alt_questions_json, is_featured,
  is_custom_order_template, requires_synastry, about_markdown, deliverables_json,
  methodology_markdown, artwork_url, intake_schema_json, important_note_markdown,
  complementary_slugs_json, internal_profile_tier, ci_config_json, verification_config_json,
  source_playbook_ids_json, delivery_copy, estimated_duration_label
) SELECT
  'love-romantic-opportunities',
  'Love & Romantic Opportunities',
  'Love & Relationships',
  'Discover when love may enter your life, the romantic possibilities ahead and the relationship potential waiting to be realised.',
  'Romantic opportunities do not always arrive with equal significance. Certain planetary periods may favour attraction and new encounters, while others support emotional intimacy, meaningful companionship or enduring commitment.

This consultation investigates your unique romantic blueprint alongside your evolving planetary timelines, distinguishing fleeting possibilities from periods with stronger potential for meaningful relationships.',
  12000,
  1,
  true,
  '[]'::jsonb,
  (SELECT id FROM public.instant_clarity_topics WHERE slug = 'love' LIMIT 1),
  'Discover when love may enter your life, the romantic possibilities ahead and the relationship potential waiting to be realised.',
  '["When will I meet someone special?","What kind of romantic experiences does my chart support?","Will dating turn into a committed relationship?","What is holding love back right now?"]'::jsonb,
  true,
  false,
  false,
  'Romantic opportunities do not always arrive with equal significance. Certain planetary periods may favour attraction and new encounters, while others support emotional intimacy, meaningful companionship or enduring commitment.

This consultation investigates your unique romantic blueprint alongside your evolving planetary timelines, distinguishing fleeting possibilities from periods with stronger potential for meaningful relationships.',
  '[{"id":"romantic_potential","title":"Your Romantic Potential","description":"Discover the strength, nature and expression of love and romance within your birth chart.","required_for_verifier":true},{"id":"upcoming_romantic_windows","title":"Your Strongest Upcoming Romantic Windows","description":"Identify the most promising periods for new encounters, mutual attraction and the development of meaningful relationships.","required_for_verifier":true},{"id":"nature_of_romantic_experiences","title":"The Nature of Your Romantic Experiences","description":"Uncover whether your chart leans towards passionate encounters, gradual emotional connections, unconventional relationships or enduring companionship.","required_for_verifier":true},{"id":"attraction_to_commitment","title":"From Attraction to Commitment","description":"Investigate the conditions under which romantic connections may deepen into stable, committed relationships.","required_for_verifier":true},{"id":"what_holds_love_back","title":"What May Be Holding Love Back","description":"Identify restrictive planetary influences and recurring patterns that may limit romantic fulfilment, alongside periods when these conditions could change.","required_for_verifier":true}]'::jsonb,
  'We separate 5th-house romance and spark from 7th/D9 commitment durability so fleeting attraction phases are never confused with long-term partnership windows. Venus, Moon, Mars, and Rahu/Ketu configurations clarify your natural romantic expression, while KP 5-7-11 significators, Vimshottari sub-periods, and Venus/Jupiter transits highlight upcoming encounter windows and the specific shifts that soften restrictive patterns.',
  NULL,
  '[{"id":"dating_status","label":"Current dating situation","type":"select","required":false,"placeholder":"Select current situation…","options":["Single & actively looking","Single & taking a break","Casually seeing someone","In a new relationship","Recovering from a breakup"]}]'::jsonb,
  'Real-world availability, emotional readiness, and social environment work alongside timing cycles to turn romantic openings into lasting connections.',
  '["understanding-relationship-patterns","marriage-prospects-timing","reconciliation-unfinished-love"]'::jsonb,
  'standard',
  '{"sheetMode":"domain","domain":"relationships","includeTemporal":true,"pinnedModifiers":["aci_general","aci_temporal","aci_marriage"],"reportPromptSlugs":[],"requiredVargas":["D1","D9"],"requiredHouses":[1,5,7,8,11,12],"requiredKpCusps":[5,7,11],"requiredKarakas":["DK"],"requiresTimingStack":true,"traditionMode":"vedic","executionStrategy":"unified","specialistModifiers":["aci_marriage"],"investigativeInstructions":"Provide a crisp, engaging yet rigorous investigation distinguishing romantic attraction (5th/Venus/Mars/Rahu) from sustained commitment readiness (7th/2nd/D9/Jupiter/Saturn). Explicitly cover the bridge from initial spark to commitment (since no standalone playbook isolates that transition) and rank upcoming romantic windows qualitatively using Dasha + Gochar convergence without inventing percentages."}'::jsonb,
  '{"enabled":true,"requireDeliverableCoverage":true,"autoCorrectEnabled":true,"maxAutoCorrectPasses":1,"blockFabricatedProbabilities":true,"blockCompositeScores":true,"blockFatalismAndDiagnoses":true}'::jsonb,
  '["MAR_12","MAR_10","MAR_01"]'::jsonb,
  'Prepared individually from your chart using authoritative Vedic intelligence, independently verified for factual accuracy and deliverable completeness, and saved to your account.',
  'Typically a few minutes'
ON CONFLICT (slug) DO NOTHING;

-- Understanding Your Relationship Patterns (love · 15000 credits · single chart)
INSERT INTO public.report_catalog (
  slug, name, category, short_description, long_description, price_credits, sort_order, is_active,
  prompt_chain_json, topic_id, customer_question, alt_questions_json, is_featured,
  is_custom_order_template, requires_synastry, about_markdown, deliverables_json,
  methodology_markdown, artwork_url, intake_schema_json, important_note_markdown,
  complementary_slugs_json, internal_profile_tier, ci_config_json, verification_config_json,
  source_playbook_ids_json, delivery_copy, estimated_duration_label
) SELECT
  'understanding-relationship-patterns',
  'Understanding Your Relationship Patterns',
  'Love & Relationships',
  'Uncover why the same relationship experiences keep repeating — and discover the deeper forces shaping whom you attract, how you love and what you need from a partner.',
  'The people you are drawn towards, the emotional dynamics you experience and the challenges that repeatedly surface in your relationships may reflect interconnected patterns within your birth chart.

This consultation moves beyond superficial compatibility and personality descriptions to investigate the astrological roots of your relationship experiences, revealing the interplay between attraction, emotional needs, vulnerability and long-term fulfilment.',
  15000,
  2,
  true,
  '[]'::jsonb,
  (SELECT id FROM public.instant_clarity_topics WHERE slug = 'love' LIMIT 1),
  'Uncover why the same relationship experiences keep repeating — and discover the deeper forces shaping whom you attract, how you love and what you need from a partner.',
  '["Why do I keep repeating the same relationship mistakes?","Why am I attracted to emotionally unavailable partners?","What are my core emotional needs and attachment patterns?","How can I build healthier relationships going forward?"]'::jsonb,
  false,
  false,
  false,
  'The people you are drawn towards, the emotional dynamics you experience and the challenges that repeatedly surface in your relationships may reflect interconnected patterns within your birth chart.

This consultation moves beyond superficial compatibility and personality descriptions to investigate the astrological roots of your relationship experiences, revealing the interplay between attraction, emotional needs, vulnerability and long-term fulfilment.',
  '[{"id":"recurring_relationship_patterns","title":"Your Recurring Relationship Patterns","description":"Uncover the dominant astrological themes that may explain why similar relationship dynamics repeatedly emerge in your life.","required_for_verifier":true},{"id":"attraction_blueprint","title":"Your Attraction Blueprint","description":"Discover the qualities you instinctively gravitate towards and whether these align with your deeper emotional and relationship needs.","required_for_verifier":true},{"id":"emotional_needs_vulnerabilities","title":"Your Emotional Needs & Vulnerabilities","description":"Investigate the underlying influences shaping attachment, trust, intimacy, emotional security and your response to rejection.","required_for_verifier":true},{"id":"roots_of_relationship_difficulties","title":"The Roots of Relationship Difficulties","description":"Identify the planetary conflicts, restrictive configurations and behavioural tendencies that may contribute to disappointment or emotional imbalance.","required_for_verifier":true},{"id":"path_more_fulfilling_relationships","title":"Your Path Towards More Fulfilling Relationships","description":"Discover your strongest relationship-supporting qualities and how changing planetary periods may encourage healthier, more rewarding connections.","required_for_verifier":true}]'::jsonb,
  'Rather than offering generic love-language summaries, we trace repeating relational loops across your Moon (emotional security), Venus (desire and bonding style), 5th/7th/8th/12th dispositor chains, Rahu/Ketu axis, and Atmakaraka/Darakaraka tension in both D1 and D9. This reveals where instinctive attraction diverges from what actually sustains trust and safety, alongside upcoming planetary periods that invite healthier relational choices.',
  NULL,
  '[{"id":"recurring_pattern_note","label":"A repeating pattern you notice (optional)","type":"textarea","required":false,"placeholder":"e.g. Strong early intensity that fades, choosing unavailable partners, fear of losing independence…"}]'::jsonb,
  'Astrology highlights emotional and relational tendencies; personal insight, healthy boundaries, and qualified therapeutic support remain powerful tools for real change.',
  '["love-romantic-opportunities","reconciliation-unfinished-love","marriage-compatibility"]'::jsonb,
  'deep',
  '{"sheetMode":"domain","domain":"relationships","includeTemporal":true,"pinnedModifiers":["aci_general","aci_temporal","aci_marriage","aci_emotional"],"reportPromptSlugs":[],"requiredVargas":["D1","D9"],"requiredHouses":[1,4,5,7,8,12],"requiredKpCusps":[5,7,8,12],"requiredKarakas":["DK","AK"],"requiresTimingStack":true,"traditionMode":"vedic","executionStrategy":"unified","specialistModifiers":["aci_marriage","aci_emotional"],"investigativeInstructions":"Bridge classical Jyotish indicators with psychologically grounded attachment, trust, intimacy, and rejection-response analysis using aci_emotional alongside aci_marriage (no standalone psychological-attachment playbook exists). Contrast instinctive attraction cues (5th, Venus, Rahu/Mars) against actual emotional safety needs (Moon, 4th, Jupiter, Saturn, D9). Name repeating patterns decisively without shaming, diagnosing, or fatalism, and tie growth opportunities to real upcoming planetary shifts."}'::jsonb,
  '{"enabled":true,"requireDeliverableCoverage":true,"autoCorrectEnabled":true,"maxAutoCorrectPasses":1,"blockFabricatedProbabilities":true,"blockCompositeScores":true,"blockFatalismAndDiagnoses":true}'::jsonb,
  '["MAR_10","MAR_34"]'::jsonb,
  'Prepared individually from your chart using authoritative Vedic intelligence, independently verified for factual accuracy and deliverable completeness, and saved to your account.',
  'Typically a few minutes'
ON CONFLICT (slug) DO NOTHING;

-- Reconciliation & Unfinished Love (love · 12000 credits · single chart)
INSERT INTO public.report_catalog (
  slug, name, category, short_description, long_description, price_credits, sort_order, is_active,
  prompt_chain_json, topic_id, customer_question, alt_questions_json, is_featured,
  is_custom_order_template, requires_synastry, about_markdown, deliverables_json,
  methodology_markdown, artwork_url, intake_schema_json, important_note_markdown,
  complementary_slugs_json, internal_profile_tier, ci_config_json, verification_config_json,
  source_playbook_ids_json, delivery_copy, estimated_duration_label
) SELECT
  'reconciliation-unfinished-love',
  'Reconciliation & Unfinished Love',
  'Love & Relationships',
  'Discover whether your current relationship chapter points towards renewed connection, meaningful reconciliation or the beginning of an entirely new romantic journey.',
  'Some relationships leave a lasting emotional imprint, even after separation. Understanding whether these experiences represent a temporary interruption, an enduring relationship pattern or a significant turning point requires more than examining a single planetary transit.

This consultation investigates the astrological influences surrounding separation, unresolved attachments and changing romantic circumstances, helping you understand the possibilities ahead without reducing your future to a single relationship outcome.',
  12000,
  3,
  true,
  '[]'::jsonb,
  (SELECT id FROM public.instant_clarity_topics WHERE slug = 'love' LIMIT 1),
  'Discover whether your current relationship chapter points towards renewed connection, meaningful reconciliation or the beginning of an entirely new romantic journey.',
  '["Is there potential for reconciliation after our breakup?","Why does this past relationship still feel unresolved?","Should I hope for reconnection or move forward?","When do my upcoming romantic periods open again?"]'::jsonb,
  false,
  false,
  false,
  'Some relationships leave a lasting emotional imprint, even after separation. Understanding whether these experiences represent a temporary interruption, an enduring relationship pattern or a significant turning point requires more than examining a single planetary transit.

This consultation investigates the astrological influences surrounding separation, unresolved attachments and changing romantic circumstances, helping you understand the possibilities ahead without reducing your future to a single relationship outcome.',
  '[{"id":"deeper_significance_separation","title":"The Deeper Significance of Your Separation","description":"Investigate the planetary conditions and relationship themes surrounding the breakdown or interruption of your romantic connection.","required_for_verifier":true},{"id":"potential_for_reconciliation","title":"Your Potential for Reconciliation","description":"Identify whether upcoming planetary periods support renewed communication, reconnection and the restoration of emotional bonds.","required_for_verifier":true},{"id":"strength_recurring_attachments","title":"The Strength of Recurring Attachments","description":"Uncover the astrological patterns associated with unresolved feelings, recurring relationships and difficulty moving forward.","required_for_verifier":true},{"id":"reconnection_or_repetition","title":"Reconnection or Repetition","description":"Examine whether the conditions that contributed to previous relationship difficulties are changing or remain active.","required_for_verifier":true},{"id":"romantic_future_beyond_past","title":"Your Romantic Future Beyond the Past","description":"Discover whether your upcoming planetary periods offer stronger potential for renewed companionship or an entirely new relationship chapter.","required_for_verifier":true}]'::jsonb,
  'We inspect the exact planetary chapters active around the separation alongside your natal 5th/7th/8th/12th attachment dynamics, retrograde or nodal return signatures, and upcoming communication/bonding windows. Crucially, this is a single-chart investigation of YOUR trajectory: any former-partner details you share serve strictly as lived context, and we never fabricate chart claims about someone whose chart has not been calculated.',
  NULL,
  '[{"id":"separation_timeframe","label":"Roughly when did the separation occur?","type":"text","required":false,"placeholder":"e.g. 3 months ago, late 2025…"},{"id":"former_partner_context","label":"Optional context about your former partner & separation","type":"textarea","required":false,"placeholder":"Briefly note why things paused, whether there is contact, or anything you want factored in…","help_text":"Contextual background only — this consultation analyzes your birth chart alone (no partner chart calculation)."}]'::jsonb,
  'This is a single-chart reading focused on your own relationship trajectory. We never make astrological claims about a former partner’s uncalculated birth chart, and reconciliation always depends on both people’s real-world choices and wellbeing.',
  '["understanding-relationship-patterns","love-romantic-opportunities","marriage-compatibility"]'::jsonb,
  'standard',
  '{"sheetMode":"domain","domain":"relationships","includeTemporal":true,"pinnedModifiers":["aci_general","aci_temporal","aci_marriage","aci_emotional"],"reportPromptSlugs":[],"requiredVargas":["D1","D9"],"requiredHouses":[5,7,8,11,12],"requiredKpCusps":[5,7,11,12],"requiredKarakas":["DK"],"requiresTimingStack":true,"traditionMode":"vedic","executionStrategy":"unified","specialistModifiers":["aci_marriage","aci_emotional"],"investigativeInstructions":"Single-chart investigation ONLY. Never invent, infer, or imply planetary placements, transits, dashas, or feelings inside a former partner’s chart — treat any former_partner_context strictly as real-world background. Assess separation timing vs upcoming reactivation/reconnection windows honestly, distinguish unresolved attachment/nodal loops from genuine structural change (reconnection vs repetition), and compare renewed-bond windows against new-chapter romantic timing without reducing the future to one guaranteed outcome or probability percentage."}'::jsonb,
  '{"enabled":true,"requireDeliverableCoverage":true,"autoCorrectEnabled":true,"maxAutoCorrectPasses":1,"blockFabricatedProbabilities":true,"blockCompositeScores":true,"blockFatalismAndDiagnoses":true}'::jsonb,
  '["MAR_11","MAR_10","MAR_12"]'::jsonb,
  'Prepared individually from your chart using authoritative Vedic intelligence, independently verified for factual accuracy and deliverable completeness, and saved to your account.',
  'Typically a few minutes'
ON CONFLICT (slug) DO NOTHING;

-- Marriage Challenges & Second Chances (married-life · 15000 credits · single chart)
INSERT INTO public.report_catalog (
  slug, name, category, short_description, long_description, price_credits, sort_order, is_active,
  prompt_chain_json, topic_id, customer_question, alt_questions_json, is_featured,
  is_custom_order_template, requires_synastry, about_markdown, deliverables_json,
  methodology_markdown, artwork_url, intake_schema_json, important_note_markdown,
  complementary_slugs_json, internal_profile_tier, ci_config_json, verification_config_json,
  source_playbook_ids_json, delivery_copy, estimated_duration_label
) SELECT
  'marriage-challenges-second-chances',
  'Marriage Challenges & Second Chances',
  'Married Life',
  'Understand what is testing your marriage, whether the underlying pressures may ease and what possibilities exist for rebuilding your relationship or beginning again.',
  'Periods of marital difficulty can arise from temporary planetary pressures, deeper structural tensions or the convergence of multiple challenging influences. Distinguishing between these possibilities is essential to understanding the broader trajectory of your married life.

This consultation investigates the strength, persistence and timing of marital challenges alongside the protective influences that may support recovery, renewed companionship and future relationship fulfilment.',
  15000,
  2,
  true,
  '[]'::jsonb,
  (SELECT id FROM public.instant_clarity_topics WHERE slug = 'married-life' LIMIT 1),
  'Understand what is testing your marriage, whether the underlying pressures may ease and what possibilities exist for rebuilding your relationship or beginning again.',
  '["Why is my marriage going through so much strain right now?","Is this a temporary rough patch or a deeper structural issue?","When will relationship pressures ease or reach a turning point?","What does my chart indicate for rebuilding or a second marriage?"]'::jsonb,
  false,
  false,
  false,
  'Periods of marital difficulty can arise from temporary planetary pressures, deeper structural tensions or the convergence of multiple challenging influences. Distinguishing between these possibilities is essential to understanding the broader trajectory of your married life.

This consultation investigates the strength, persistence and timing of marital challenges alongside the protective influences that may support recovery, renewed companionship and future relationship fulfilment.',
  '[{"id":"underlying_sources_marital_strain","title":"The Underlying Sources of Marital Strain","description":"Uncover the most consequential astrological influences associated with conflict, emotional distance, instability or recurring disagreements.","required_for_verifier":true},{"id":"temporary_pressure_vs_structural","title":"Temporary Pressure or Structural Challenge","description":"Distinguish between difficulties associated with passing planetary periods and more deeply embedded relationship configurations.","required_for_verifier":true},{"id":"protective_foundations","title":"Your Marriage''s Protective Foundations","description":"Identify the supportive planetary influences and mitigating configurations that may encourage resilience, reconciliation and continuity.","required_for_verifier":true},{"id":"critical_turning_points_recovery","title":"Critical Turning Points & Recovery Windows","description":"Discover when prevailing relationship pressures may intensify, diminish or give way to more supportive conditions.","required_for_verifier":true},{"id":"prospects_second_chapter","title":"Your Prospects for a Second Chapter","description":"Investigate the traditional indications of renewed commitment, remarriage or meaningful companionship beyond your current circumstances.","required_for_verifier":true}]'::jsonb,
  'We separate temporary transit and Dasha pressure (Saturn, Mars, Rahu/Ketu activations, difficult sub-period handovers) from persistent D1/D9 structural vulnerabilities (6th/8th/12th friction, 7th-lord stress, weak dispositor support). Protective cancellations, benefic aspects, and resilience anchors are kept strictly visible alongside stressors — never collapsed into alarmist verdicts — while derived 9th/11th/2nd indicators frame prospects for rebuilding or a meaningful second chapter.',
  NULL,
  '[{"id":"current_marital_circumstance","label":"Current marital situation","type":"select","required":false,"placeholder":"Select current situation…","options":["Married — living together","Married — temporarily apart","Separated","Divorced / widowed","Prefer not to say"]}]'::jsonb,
  'Real-world safety, emotional wellbeing, and qualified legal or counselling advice always take priority over astrological timing during marital conflict or separation.',
  '["your-married-life","marriage-compatibility","life-after-marriage"]'::jsonb,
  'deep',
  '{"sheetMode":"domain","domain":"relationships","includeTemporal":true,"pinnedModifiers":["aci_general","aci_temporal","aci_marriage"],"reportPromptSlugs":[],"requiredVargas":["D1","D9"],"requiredHouses":[1,2,4,6,7,8,9,11,12],"requiredKpCusps":[2,6,7,8,11,12],"requiredKarakas":["DK"],"requiresTimingStack":true,"traditionMode":"vedic","executionStrategy":"unified","specialistModifiers":["aci_marriage"],"investigativeInstructions":"Deliver calm, candid, non-fatalistic clarity distinguishing passing high-pressure Dasha/transit cycles from enduring D1/D9 structural vulnerabilities. Present protective/mitigating foundations separately from strain indicators (strict non-subtraction). Never predict guaranteed divorce or offer legal/safety advice. Examine recovery/easing windows and second-chapter/remarriage indicators (2nd/9th/11th, D9, benefic support) with balanced objectivity and respect for human agency."}'::jsonb,
  '{"enabled":true,"requireDeliverableCoverage":true,"autoCorrectEnabled":true,"maxAutoCorrectPasses":1,"blockFabricatedProbabilities":true,"blockCompositeScores":true,"blockFatalismAndDiagnoses":true}'::jsonb,
  '["MAR_08","MAR_19","MAR_25","MAR_29"]'::jsonb,
  'Prepared individually from your chart using authoritative Vedic intelligence, independently verified for factual accuracy and deliverable completeness, and saved to your account.',
  'Typically a few minutes'
ON CONFLICT (slug) DO NOTHING;

-- Life After Marriage (married-life · 15000 credits · single chart)
INSERT INTO public.report_catalog (
  slug, name, category, short_description, long_description, price_credits, sort_order, is_active,
  prompt_chain_json, topic_id, customer_question, alt_questions_json, is_featured,
  is_custom_order_template, requires_synastry, about_markdown, deliverables_json,
  methodology_markdown, artwork_url, intake_schema_json, important_note_markdown,
  complementary_slugs_json, internal_profile_tier, ci_config_json, verification_config_json,
  source_playbook_ids_json, delivery_copy, estimated_duration_label
) SELECT
  'life-after-marriage',
  'Life After Marriage',
  'Married Life',
  'Discover how marriage may transform your life — from your career and financial circumstances to your lifestyle, ambitions and personal evolution.',
  'Marriage can represent one of the most consequential transitions in a person''s life, activating possibilities that extend far beyond companionship. It may coincide with professional advancement, financial growth, relocation, changing responsibilities or a fundamental shift in personal priorities.

This consultation investigates marriage as a catalyst for wider life developments, uncovering the interconnected potential of partnership, prosperity and personal transformation within your birth chart.',
  15000,
  3,
  true,
  '[]'::jsonb,
  (SELECT id FROM public.instant_clarity_topics WHERE slug = 'married-life' LIMIT 1),
  'Discover how marriage may transform your life — from your career and financial circumstances to your lifestyle, ambitions and personal evolution.',
  '["How will my career and finances change after marriage?","Does marriage bring fortune, assets, or relocation in my chart?","How might marriage reshape my ambitions and lifestyle?"]'::jsonb,
  false,
  false,
  false,
  'Marriage can represent one of the most consequential transitions in a person''s life, activating possibilities that extend far beyond companionship. It may coincide with professional advancement, financial growth, relocation, changing responsibilities or a fundamental shift in personal priorities.

This consultation investigates marriage as a catalyst for wider life developments, uncovering the interconnected potential of partnership, prosperity and personal transformation within your birth chart.',
  '[{"id":"marriage_as_turning_point","title":"Marriage as a Turning Point","description":"Discover the most significant areas of your life that may undergo change following marriage.","required_for_verifier":true},{"id":"career_ambition_professional_growth","title":"Career, Ambition & Professional Growth","description":"Investigate whether partnership may support professional advancement, greater independence, new opportunities or a change in career direction.","required_for_verifier":true},{"id":"financial_prosperity_shared_resources","title":"Financial Prosperity & Shared Resources","description":"Uncover the astrological potential for improved financial circumstances, asset accumulation and wealth creation associated with married life.","required_for_verifier":true},{"id":"lifestyle_home_relocation","title":"Lifestyle, Home & Relocation","description":"Explore the possibilities of changing residence, overseas settlement, improved material comforts and evolving domestic responsibilities.","required_for_verifier":true},{"id":"personal_evolution_through_marriage","title":"Your Personal Evolution Through Marriage","description":"Discover how partnership may influence your identity, confidence, priorities, independence and long-term aspirations.","required_for_verifier":true}]'::jsonb,
  'Because this question explicitly bridges marriage, career, wealth, property, and relocation, we load the full multi-domain Chart Intelligence architecture rather than a narrow relationship slice. We analyze how the 7th house and Navamsa (D9) interact with your 10th house and D10 (career), 2nd/8th/11th and D2/D4 (shared resources and fixed assets), 4th/9th/12th (residence and overseas shifts), and Lagna/Atmakaraka (personal identity evolution) — pairing structural links with Dasha timing.',
  NULL,
  '[{"id":"marital_status","label":"Current marital stage","type":"select","required":false,"placeholder":"Select stage…","options":["Not yet married","Engaged","Recently married (0–2 years)","Married (2+ years)"]}]'::jsonb,
  'Marriage often coincides with broader life transitions; astrological wealth and career indicators describe supportive tendencies rather than guaranteed financial outcomes.',
  '["your-married-life","meet-your-future-spouse","career-growth-next-breakthrough"]'::jsonb,
  'deep',
  '{"sheetMode":"full","domain":"relationships","includeTemporal":true,"pinnedModifiers":["aci_general","aci_temporal","aci_marriage","aci_career","aci_wealth"],"reportPromptSlugs":[],"requiredVargas":["D1","D9","D10","D2","D4"],"requiredHouses":[1,2,4,7,8,9,10,11,12],"requiredKpCusps":[2,4,7,9,10,11,12],"requiredKarakas":["DK","AmK","AK"],"requiresTimingStack":true,"traditionMode":"vedic","executionStrategy":"unified","specialistModifiers":["aci_marriage","aci_career","aci_wealth"],"investigativeInstructions":"Use the FULL multi-domain Chart Intelligence sheet so marriage-to-career, marriage-to-wealth/assets, marriage-to-residence/relocation, and personal identity shifts are grounded in authoritative cross-domain evidence (not guessed from relationships alone). Bridge missing standalone playbooks for post-marriage career acceleration and personal evolution directly through the 7th-lord/Navamsa cross-links to 10th/D10, 2nd/8th/11th/D2/D4, 4th/9th/12th, and 1st/AK/Moon. Never guarantee financial windfalls or automatic post-marriage luck."}'::jsonb,
  '{"enabled":true,"requireDeliverableCoverage":true,"autoCorrectEnabled":true,"maxAutoCorrectPasses":1,"blockFabricatedProbabilities":true,"blockCompositeScores":true,"blockFatalismAndDiagnoses":true}'::jsonb,
  '["MAR_14","MAR_32"]'::jsonb,
  'Prepared individually from your chart using authoritative Vedic intelligence, independently verified for factual accuracy and deliverable completeness, and saved to your account.',
  'Typically a few minutes'
ON CONFLICT (slug) DO NOTHING;

-- Marriage Compatibility (marriage · 20000 credits · dual chart)
INSERT INTO public.report_catalog (
  slug, name, category, short_description, long_description, price_credits, sort_order, is_active,
  prompt_chain_json, topic_id, customer_question, alt_questions_json, is_featured,
  is_custom_order_template, requires_synastry, about_markdown, deliverables_json,
  methodology_markdown, artwork_url, intake_schema_json, important_note_markdown,
  complementary_slugs_json, internal_profile_tier, ci_config_json, verification_config_json,
  source_playbook_ids_json, delivery_copy, estimated_duration_label
) SELECT
  'marriage-compatibility',
  'Marriage Compatibility',
  'Marriage',
  'Discover what truly connects you, what could divide you and the potential of your relationship to evolve into a lasting, fulfilling marriage.',
  'Meaningful compatibility cannot be reduced to a numerical score. Two individuals may share extraordinary attraction yet encounter significant emotional differences, while seemingly challenging combinations may possess powerful foundations for enduring companionship.

Through an integrated investigation of both birth charts, this consultation goes beyond conventional horoscope matching to uncover the deeper architecture of your relationship — its chemistry, emotional resonance, structural strengths and long-term potential.',
  20000,
  3,
  true,
  '[]'::jsonb,
  (SELECT id FROM public.instant_clarity_topics WHERE slug = 'marriage' LIMIT 1),
  'Discover what truly connects you, what could divide you and the potential of your relationship to evolve into a lasting, fulfilling marriage.',
  '["Are our two birth charts compatible for marriage?","What creates our attraction versus our recurring conflicts?","How do our planetary timelines align over the next few years?","Do we have strong long-term relationship potential?"]'::jsonb,
  true,
  false,
  true,
  'Meaningful compatibility cannot be reduced to a numerical score. Two individuals may share extraordinary attraction yet encounter significant emotional differences, while seemingly challenging combinations may possess powerful foundations for enduring companionship.

Through an integrated investigation of both birth charts, this consultation goes beyond conventional horoscope matching to uncover the deeper architecture of your relationship — its chemistry, emotional resonance, structural strengths and long-term potential.',
  '[{"id":"fundamental_compatibility","title":"Your Fundamental Compatibility","description":"Uncover the depth of emotional, intellectual, romantic and physical compatibility between your individual relationship blueprints.","required_for_verifier":true},{"id":"forces_behind_attraction","title":"The Forces Behind Your Attraction","description":"Identify the most significant inter-chart connections that may create chemistry, fascination, familiarity and emotional attachment.","required_for_verifier":true},{"id":"principal_areas_of_friction","title":"Your Principal Areas of Friction","description":"Discover where differences in temperament, emotional needs, communication, ambitions or expectations could create recurring challenges.","required_for_verifier":true},{"id":"long_term_relationship_potential","title":"Your Long-Term Relationship Potential","description":"Investigate the strongest foundations for commitment, mutual growth, domestic harmony and enduring companionship, including mitigating influences that conventional matching may overlook.","required_for_verifier":true},{"id":"shared_relationship_timeline","title":"Your Shared Relationship Timeline","description":"Examine how your respective planetary periods interact, identifying phases that may favour deeper commitment, relationship growth or increased pressure.","required_for_verifier":true}]'::jsonb,
  'Both birth charts are analyzed independently FIRST — never blended into a muddled average — before evaluating inter-chart planetary overlays, Moon/Venus/Mercury/Mars resonance, Lagna and Navamsa (D9) alignment, and cross-aspect friction. Traditional Guna-style considerations are never collapsed into a misleading pass/fail number; instead we keep real attraction, genuine friction, and mitigating resilience factors visible side by side, then compare both partners’ Vimshottari timelines simultaneously.',
  NULL,
  '[{"id":"relationship_stage","label":"Current relationship stage","type":"select","required":false,"placeholder":"Select stage…","options":["Early dating / getting to know each other","Serious relationship","Considering arranged match","Engaged","Already married"]}]'::jsonb,
  'Select both birth profiles before ordering. Accurate birth times meaningfully improve Navamsa (D9) and shared-timeline comparisons.',
  '["commitment-wedding-timing","your-married-life","marriage-challenges-second-chances"]'::jsonb,
  'comprehensive',
  '{"sheetMode":"domain","domain":"relationships","includeTemporal":true,"pinnedModifiers":["aci_general","aci_temporal","aci_marriage"],"reportPromptSlugs":[],"requiredVargas":["D1","D9"],"requiredHouses":[1,2,4,5,7,8,11,12],"requiredKpCusps":[2,5,7,11],"requiredKarakas":["DK"],"requiresTimingStack":true,"traditionMode":"vedic","executionStrategy":"unified","specialistModifiers":["aci_marriage"],"investigativeInstructions":"Strict dual-chart synastry protocol: NEVER mix placements, houses, dignities, or dashas between Chart A and Chart B. NEVER output a numerical compatibility score, percentage, Ashtakoota pass/fail total, or composite rating (strictly prohibited by epistemic rules). Evaluate each person’s relational blueprint first, then cross-chart overlays for emotional/intellectual/romantic/physical resonance, inter-chart chemistry vs karmic intensity, recurring friction points, structural durability + mitigations, and synchronized Dasha/Gochar timing chapters."}'::jsonb,
  '{"enabled":true,"requireDeliverableCoverage":true,"autoCorrectEnabled":true,"maxAutoCorrectPasses":1,"blockFabricatedProbabilities":true,"blockCompositeScores":true,"blockFatalismAndDiagnoses":true}'::jsonb,
  '["MAR_22","MAR_23"]'::jsonb,
  'Prepared individually from your chart using authoritative Vedic intelligence, independently verified for factual accuracy and deliverable completeness, and saved to your account.',
  'Typically a few minutes'
ON CONFLICT (slug) DO NOTHING;

-- Commitment & Wedding Timing (marriage · 15000 credits · dual chart)
INSERT INTO public.report_catalog (
  slug, name, category, short_description, long_description, price_credits, sort_order, is_active,
  prompt_chain_json, topic_id, customer_question, alt_questions_json, is_featured,
  is_custom_order_template, requires_synastry, about_markdown, deliverables_json,
  methodology_markdown, artwork_url, intake_schema_json, important_note_markdown,
  complementary_slugs_json, internal_profile_tier, ci_config_json, verification_config_json,
  source_playbook_ids_json, delivery_copy, estimated_duration_label
) SELECT
  'commitment-wedding-timing',
  'Commitment & Wedding Timing',
  'Marriage',
  'Discover whether your relationship is approaching a meaningful window for marriage — and when both your charts offer the strongest support for taking the next step together.',
  'Marriage timing becomes a considerably richer investigation when both partners'' birth charts are examined together. A favourable marriage period in one chart may not necessarily coincide with readiness, supportive circumstances or equivalent planetary activation in the other.

This consultation investigates the convergence of your individual marriage potential and predictive timelines to identify periods of mutual astrological support, alongside the influences that may complicate or delay commitment.',
  15000,
  4,
  true,
  '[]'::jsonb,
  (SELECT id FROM public.instant_clarity_topics WHERE slug = 'marriage' LIMIT 1),
  'Discover whether your relationship is approaching a meaningful window for marriage — and when both your charts offer the strongest support for taking the next step together.',
  '["When do both of our charts support getting married?","Are both of us in a marriage-ready planetary period right now?","What obstacles could delay us formalising our relationship?","What does the transition into early married life look like?"]'::jsonb,
  false,
  false,
  true,
  'Marriage timing becomes a considerably richer investigation when both partners'' birth charts are examined together. A favourable marriage period in one chart may not necessarily coincide with readiness, supportive circumstances or equivalent planetary activation in the other.

This consultation investigates the convergence of your individual marriage potential and predictive timelines to identify periods of mutual astrological support, alongside the influences that may complicate or delay commitment.',
  '[{"id":"individual_readiness_marriage","title":"Your Individual Readiness for Marriage","description":"Investigate the marriage-supporting configurations and prevailing planetary influences within both partners'' charts.","required_for_verifier":true},{"id":"strongest_shared_marriage_windows","title":"Your Strongest Shared Marriage Windows","description":"Identify upcoming periods in which both charts demonstrate meaningful convergence towards commitment and marriage.","required_for_verifier":true},{"id":"obstacles_formalising_relationship","title":"Potential Obstacles to Formalising Your Relationship","description":"Uncover influences associated with family opposition, professional obligations, distance, personal hesitation or other circumstances that may complicate commitment.","required_for_verifier":true},{"id":"changing_conditions_marriage","title":"The Changing Conditions Surrounding Marriage","description":"Discover when restrictive influences may weaken and more supportive conditions for formalising your relationship could emerge.","required_for_verifier":true},{"id":"outlook_next_chapter_together","title":"The Outlook for Your Next Chapter Together","description":"Explore the astrological character of your prospective transition into married life and the prevailing influences surrounding its early stages.","required_for_verifier":true}]'::jsonb,
  'We evaluate marriage readiness independently inside BOTH birth charts (7th/2nd/11th, D9 Navamsa, KP sub-lords, and current Dashas) before overlaying their timelines side by side to locate true dual-chart convergence windows — flagging mismatches where one partner’s chart is active while the other is consolidating. Obstacles across family pressure, career load, distance, or timing friction are mapped against when those restrictions ease, leading into the early-marriage transition atmosphere.',
  NULL,
  '[{"id":"relationship_stage","label":"Current commitment stage","type":"select","required":false,"placeholder":"Select stage…","options":["Dating & discussing future","Committed — planning next step","Engaged","Navigating family/timing delay"]},{"id":"target_timeframe","label":"Target decision or wedding horizon (optional)","type":"text","required":false,"placeholder":"e.g. Next 12 months, 2027…"}]'::jsonb,
  'Select both birth profiles before ordering. This consultation identifies supportive timing convergence — it does not choose an exact auspicious muhurta date.',
  '["marriage-compatibility","your-married-life","life-after-marriage"]'::jsonb,
  'deep',
  '{"sheetMode":"domain","domain":"relationships","includeTemporal":true,"pinnedModifiers":["aci_general","aci_temporal","aci_marriage"],"reportPromptSlugs":[],"requiredVargas":["D1","D9"],"requiredHouses":[1,2,4,7,9,11,12],"requiredKpCusps":[2,7,11],"requiredKarakas":["DK"],"requiresTimingStack":true,"traditionMode":"vedic","executionStrategy":"unified","specialistModifiers":["aci_marriage"],"investigativeInstructions":"Strict dual-chart separation between Chart A and Chart B. Compare each partner’s independent marriage activation and readiness first, then map genuine overlapping commitment windows where BOTH timelines converge (and call out asymmetries plainly). Because MAR_33 covers single-chart obstacles, evaluate family/career/distance/hesitation constraints across both charts and identify when pressures ease. Conclude with a grounded outlook of the early-stage transition into married life. Do not fabricate probability percentages or muhurta guarantees."}'::jsonb,
  '{"enabled":true,"requireDeliverableCoverage":true,"autoCorrectEnabled":true,"maxAutoCorrectPasses":1,"blockFabricatedProbabilities":true,"blockCompositeScores":true,"blockFatalismAndDiagnoses":true}'::jsonb,
  '["MAR_24","MAR_33","MAR_01"]'::jsonb,
  'Prepared individually from your chart using authoritative Vedic intelligence, independently verified for factual accuracy and deliverable completeness, and saved to your account.',
  'Typically a few minutes'
ON CONFLICT (slug) DO NOTHING;

-- Parenthood & Family Expansion (children · 15000 credits · single chart)
INSERT INTO public.report_catalog (
  slug, name, category, short_description, long_description, price_credits, sort_order, is_active,
  prompt_chain_json, topic_id, customer_question, alt_questions_json, is_featured,
  is_custom_order_template, requires_synastry, about_markdown, deliverables_json,
  methodology_markdown, artwork_url, intake_schema_json, important_note_markdown,
  complementary_slugs_json, internal_profile_tier, ci_config_json, verification_config_json,
  source_playbook_ids_json, delivery_copy, estimated_duration_label
) SELECT
  'parenthood-family-expansion',
  'Parenthood & Family Expansion',
  'Children & Parenthood',
  'Discover your potential for parenthood, the planetary influences shaping your journey towards having children and the periods most supportive of family expansion.',
  'The journey towards parenthood is deeply individual. Within Vedic astrology, the potential for children is investigated through a complex interplay of planetary strengths, progeny-related configurations, protective influences and predictive timelines.

This consultation examines these interconnected dimensions to distinguish supportive indications from restrictive influences and uncover the broader astrological narrative of parenthood in your life.',
  15000,
  1,
  true,
  '[]'::jsonb,
  (SELECT id FROM public.instant_clarity_topics WHERE slug = 'children' LIMIT 1),
  'Discover your potential for parenthood, the planetary influences shaping your journey towards having children and the periods most supportive of family expansion.',
  '["What are my strongest upcoming windows for having children?","What does my D7 Saptamsa show about parenthood?","Are there delay indicators or protective factors in my chart?","How might parenthood reshape my life and priorities?"]'::jsonb,
  true,
  false,
  false,
  'The journey towards parenthood is deeply individual. Within Vedic astrology, the potential for children is investigated through a complex interplay of planetary strengths, progeny-related configurations, protective influences and predictive timelines.

This consultation examines these interconnected dimensions to distinguish supportive indications from restrictive influences and uncover the broader astrological narrative of parenthood in your life.',
  '[{"id":"parenthood_potential","title":"Your Parenthood Potential","description":"A comprehensive assessment of the traditional progeny-related indications in your chart, their strength and supporting configurations.","required_for_verifier":true},{"id":"strongest_family_expansion_windows","title":"Your Strongest Family Expansion Windows","description":"Identify planetary periods traditionally associated with parenthood and significant developments in family life.","required_for_verifier":true},{"id":"delays_restrictions_protective","title":"Delays, Restrictions & Protective Influences","description":"Uncover challenging astrological configurations alongside mitigating factors that may modify their significance.","required_for_verifier":true},{"id":"character_parenthood_journey","title":"The Character of Your Parenthood Journey","description":"Discover the dominant themes, responsibilities and transformative experiences associated with becoming a parent.","required_for_verifier":true},{"id":"influence_children_on_life","title":"The Influence of Children on Your Life","description":"Explore how parenthood may reshape your priorities, relationships, ambitions, emotional fulfilment and personal evolution.","required_for_verifier":true}]'::jsonb,
  'We inspect the classical 5th house, 5th lord, Jupiter (Putrakaraka), D7 Saptamsa chart, and supporting 2nd/9th/11th family-expansion houses — separating supportive fertility/parenthood symbolism from restrictive influences and checking mitigating cancellations carefully. Multi-layer Vimshottari Dasha and Jupiter/Saturn Gochar windows map periods associated with family expansion, strictly within non-medical boundaries.',
  NULL,
  '[{"id":"family_stage","label":"Current family planning stage","type":"select","required":false,"placeholder":"Select stage…","options":["Planning first child","Already have child(ren) — considering expanding","Exploring timelines / uncertain","Prefer not to say"]}]'::jsonb,
  'Astrology cannot assess medical fertility, diagnose health conditions, or predict medical outcomes. Always rely on qualified healthcare professionals for medical guidance.',
  '["understanding-your-child-parenting-journey","your-married-life","life-after-marriage"]'::jsonb,
  'deep',
  '{"sheetMode":"domain","domain":"family","includeTemporal":true,"pinnedModifiers":["aci_general","aci_temporal","aci_children"],"reportPromptSlugs":[],"requiredVargas":["D1","D7","D9"],"requiredHouses":[1,2,5,7,9,11,12],"requiredKpCusps":[2,5,11],"requiredKarakas":["AK"],"requiresTimingStack":true,"traditionMode":"vedic","executionStrategy":"unified","specialistModifiers":["aci_children"],"investigativeInstructions":"Non-medical, compassionate, non-fatalistic Vedic investigation of progeny/parenthood across D1 5th/2nd/9th/11th, Jupiter, D7 Saptamsa, and KP 2-5-11. NEVER make medical fertility diagnoses, miscarriage predictions, gender predictions, or certainty claims; remind gently that medical care governs health outcomes. Keep supportive factors strictly separate from delay/restriction factors, highlight cancellations and protective influences, map qualitative family-expansion Dasha/Gochar windows, and explicitly bridge Deliverable 5 (how children reshape parent priorities/identity/ambitions) from 5th-to-1st/9th/10th/Moon interactions."}'::jsonb,
  '{"enabled":true,"requireDeliverableCoverage":true,"autoCorrectEnabled":true,"maxAutoCorrectPasses":1,"blockFabricatedProbabilities":true,"blockCompositeScores":true,"blockFatalismAndDiagnoses":true}'::jsonb,
  '["PRO_01","PRO_02","PRO_03","PRO_06","MAR_18"]'::jsonb,
  'Prepared individually from your chart using authoritative Vedic intelligence, independently verified for factual accuracy and deliverable completeness, and saved to your account.',
  'Typically a few minutes'
ON CONFLICT (slug) DO NOTHING;

-- Understanding Your Child & Parenting Journey (children · 15000 credits · single chart)
INSERT INTO public.report_catalog (
  slug, name, category, short_description, long_description, price_credits, sort_order, is_active,
  prompt_chain_json, topic_id, customer_question, alt_questions_json, is_featured,
  is_custom_order_template, requires_synastry, about_markdown, deliverables_json,
  methodology_markdown, artwork_url, intake_schema_json, important_note_markdown,
  complementary_slugs_json, internal_profile_tier, ci_config_json, verification_config_json,
  source_playbook_ids_json, delivery_copy, estimated_duration_label
) SELECT
  'understanding-your-child-parenting-journey',
  'Understanding Your Child & Parenting Journey',
  'Children & Parenthood',
  'Discover the deeper dynamics of your relationship with your children, your natural strengths as a parent and the challenges that may shape your parenting journey.',
  'Parenthood brings together affection, responsibility, expectations and the delicate balance between guidance and independence. Your birth chart offers a distinctive astrological perspective on how you experience these responsibilities, express parental love and navigate the evolving relationship with your children.

This consultation investigates the deeper emotional and developmental dimensions of parenthood, revealing patterns that may shape your family relationships across different stages of life.',
  15000,
  2,
  true,
  '[]'::jsonb,
  (SELECT id FROM public.instant_clarity_topics WHERE slug = 'children' LIMIT 1),
  'Discover the deeper dynamics of your relationship with your children, your natural strengths as a parent and the challenges that may shape your parenting journey.',
  '["What is my natural parenting style and emotional bond with my children?","What are my parenting strengths and potential blind spots?","How will my relationship with my children evolve over time?","How does raising children shape my own personal growth?"]'::jsonb,
  false,
  false,
  false,
  'Parenthood brings together affection, responsibility, expectations and the delicate balance between guidance and independence. Your birth chart offers a distinctive astrological perspective on how you experience these responsibilities, express parental love and navigate the evolving relationship with your children.

This consultation investigates the deeper emotional and developmental dimensions of parenthood, revealing patterns that may shape your family relationships across different stages of life.',
  '[{"id":"natural_parenting_blueprint","title":"Your Natural Parenting Blueprint","description":"Uncover your instinctive parenting style, emotional responses, protective tendencies and approach to discipline and guidance.","required_for_verifier":true},{"id":"bond_with_children","title":"Your Bond With Your Children","description":"Discover the dominant astrological themes associated with affection, emotional closeness, mutual understanding and expectations.","required_for_verifier":true},{"id":"parenting_strengths_blind_spots","title":"Your Parenting Strengths & Blind Spots","description":"Identify the qualities that may make you an exceptional parent, alongside tendencies that could create unintended friction.","required_for_verifier":true},{"id":"navigating_changing_family_dynamics","title":"Navigating Changing Family Dynamics","description":"Investigate planetary periods associated with evolving parental responsibilities, greater independence and significant changes in family relationships.","required_for_verifier":true},{"id":"parenthood_personal_evolution","title":"Parenthood & Your Personal Evolution","description":"Discover how raising children may challenge your established patterns, transform your priorities and contribute to your own emotional development.","required_for_verifier":true}]'::jsonb,
  'Analyzed solely from the parent’s birth chart, we examine Moon (emotional nurturing), Sun/Saturn (structure and discipline), Jupiter (guidance and wisdom), the 4th/5th/9th house axis, and D7 Saptamsa nuances to reveal how you instinctively protect, teach, hold boundaries, and respond to growing independence. Upcoming Dasha transitions highlight evolving family responsibilities across life stages.',
  NULL,
  '[{"id":"children_stage","label":"Your child(ren)''s current stage","type":"select","required":false,"placeholder":"Select stage…","options":["Expecting / planning","Infant or young child","Pre-teen or teenager","Adult child(ren)","Multiple age stages"]}]'::jsonb,
  'Select the parent’s birth profile. This reading interprets your own parenting blueprint and does not analyze a child’s uncalculated chart or offer medical/psychological diagnoses.',
  '["parenthood-family-expansion","your-married-life"]'::jsonb,
  'standard',
  '{"sheetMode":"domain","domain":"family","includeTemporal":true,"pinnedModifiers":["aci_general","aci_temporal","aci_children","aci_emotional"],"reportPromptSlugs":[],"requiredVargas":["D1","D7","D9"],"requiredHouses":[1,4,5,9,11],"requiredKpCusps":[4,5,11],"requiredKarakas":["AK"],"requiresTimingStack":true,"traditionMode":"vedic","executionStrategy":"unified","specialistModifiers":["aci_children","aci_emotional"],"investigativeInstructions":"Parent-chart-only investigation (never speculate about an uncalculated child’s specific fate or medical/academic outcomes). Bridge the lack of a standalone parenting-psychology playbook via aci_emotional alongside aci_children: unpack nurturing vs boundary/discipline instincts (Moon, Saturn, Sun, Mars, Jupiter), bond & expectation themes (5th/D7/4th/9th), real strengths alongside candid non-judgmental blind spots, temporal shifts in family dynamics, and how parenthood matures the parent’s own Atmakaraka/Moon patterns."}'::jsonb,
  '{"enabled":true,"requireDeliverableCoverage":true,"autoCorrectEnabled":true,"maxAutoCorrectPasses":1,"blockFabricatedProbabilities":true,"blockCompositeScores":true,"blockFatalismAndDiagnoses":true}'::jsonb,
  '["PRO_04","PRO_05"]'::jsonb,
  'Prepared individually from your chart using authoritative Vedic intelligence, independently verified for factual accuracy and deliverable completeness, and saved to your account.',
  'Typically a few minutes'
ON CONFLICT (slug) DO NOTHING;

-- Your Ideal Career & Professional Calling (career · 15000 credits · single chart)
INSERT INTO public.report_catalog (
  slug, name, category, short_description, long_description, price_credits, sort_order, is_active,
  prompt_chain_json, topic_id, customer_question, alt_questions_json, is_featured,
  is_custom_order_template, requires_synastry, about_markdown, deliverables_json,
  methodology_markdown, artwork_url, intake_schema_json, important_note_markdown,
  complementary_slugs_json, internal_profile_tier, ci_config_json, verification_config_json,
  source_playbook_ids_json, delivery_copy, estimated_duration_label
) SELECT
  'ideal-career-professional-calling',
  'Your Ideal Career & Professional Calling',
  'Career, Profession & Business',
  'Discover where your greatest professional potential lies, which careers align with your natural abilities and what kind of work could bring you exceptional success and fulfilment.',
  'Professional success is not determined by talent alone. The alignment between your abilities, ambitions, working environment and professional direction can profoundly influence how much of your potential is ultimately realised.

Through an integrated investigation of your natal and professional charts, this consultation uncovers your distinctive vocational blueprint, distinguishing ordinary capabilities from the exceptional strengths that could define your professional identity.',
  15000,
  1,
  true,
  '[]'::jsonb,
  (SELECT id FROM public.instant_clarity_topics WHERE slug = 'career' LIMIT 1),
  'Discover where your greatest professional potential lies, which careers align with your natural abilities and what kind of work could bring you exceptional success and fulfilment.',
  '["Which career paths fit my birth chart best?","What are my strongest professional talents?","Am I better suited to corporate, creative, or independent work?","How will my career calling evolve over time?"]'::jsonb,
  true,
  false,
  false,
  'Professional success is not determined by talent alone. The alignment between your abilities, ambitions, working environment and professional direction can profoundly influence how much of your potential is ultimately realised.

Through an integrated investigation of your natal and professional charts, this consultation uncovers your distinctive vocational blueprint, distinguishing ordinary capabilities from the exceptional strengths that could define your professional identity.',
  '[{"id":"most_promising_career_paths","title":"Your Most Promising Career Paths","description":"Identify and prioritise the professions, industries and occupational directions most strongly supported by your chart.","required_for_verifier":true},{"id":"exceptional_professional_strengths","title":"Your Exceptional Professional Strengths","description":"Uncover your dominant intellectual, creative, analytical, commercial and leadership capabilities, distinguishing genuine strengths from secondary aptitudes.","required_for_verifier":true},{"id":"ideal_professional_environment","title":"Your Ideal Professional Environment","description":"Discover whether you are better suited to corporate structures, independent practice, entrepreneurship, institutional authority or creative freedom.","required_for_verifier":true},{"id":"potential_professional_distinction","title":"Your Potential for Professional Distinction","description":"Investigate the configurations associated with expertise, recognition, influence and exceptional achievement within your chosen field.","required_for_verifier":true},{"id":"evolving_professional_calling","title":"Your Evolving Professional Calling","description":"Discover how your career inclinations and opportunities may change with maturity and the activation of different planetary periods.","required_for_verifier":true}]'::jsonb,
  'We combine natal D1 vocational indicators (10th house/lord, 6th service vs 7th enterprise axis, 2nd/11th resource links, Lagna/Moon/Sun/Mercury strength) with D10 Dasamsa confirmation, Jaimini Amatyakaraka (AmK) and Atmakaraka alignment, and KP 2-6-10-11 cusp sub-lords. Rather than handing back a flat laundry list of 30 jobs, we rank core occupational directions, ideal work environments, and how your calling matures across active and upcoming Dashas.',
  NULL,
  '[{"id":"career_stage","label":"Current career stage","type":"select","required":false,"placeholder":"Select career stage…","options":["Student / deciding direction","Early career (0–4 yrs)","Mid-career (5–12 yrs)","Senior / executive (12+ yrs)","Returning / pivoting"]}]'::jsonb,
  'Use optional personal context to share your education or 1–2 fields you are weighing so career directions are anchored to realistic options.',
  '["career-growth-next-breakthrough","job-vs-business-entrepreneurial-potential","career-life-arc"]'::jsonb,
  'deep',
  '{"sheetMode":"domain","domain":"career","includeTemporal":true,"pinnedModifiers":["aci_general","aci_temporal","aci_career"],"reportPromptSlugs":[],"requiredVargas":["D1","D9","D10"],"requiredHouses":[1,2,6,7,10,11],"requiredKpCusps":[2,6,10,11],"requiredKarakas":["AmK","AK"],"requiresTimingStack":true,"traditionMode":"vedic","executionStrategy":"unified","specialistModifiers":["aci_career"],"investigativeInstructions":"Synthesize a decisive, prioritized vocational blueprint grounded in D1, D9, D10 Dasamsa, Amatyakaraka, Atmakaraka, KP 2-6-10-11 cuspal sub-lords, and Shadbala/SAV Artha strength. Distinguish genuinely dominant abilities from secondary aptitudes; compare corporate/institutional, creative, advisory, and entrepreneurial environments clearly; assess distinction/mastery yogas honestly with cancellations; and map how the calling evolves across Dasha chapters. Avoid generic horoscope career lists."}'::jsonb,
  '{"enabled":true,"requireDeliverableCoverage":true,"autoCorrectEnabled":true,"maxAutoCorrectPasses":1,"blockFabricatedProbabilities":true,"blockCompositeScores":true,"blockFatalismAndDiagnoses":true}'::jsonb,
  '["CAR_01","CAR_02","CAR_16","CAR_17","CAR_18"]'::jsonb,
  'Prepared individually from your chart using authoritative Vedic intelligence, independently verified for factual accuracy and deliverable completeness, and saved to your account.',
  'Typically a few minutes'
ON CONFLICT (slug) DO NOTHING;

-- Career Growth & Your Next Breakthrough (career · 15000 credits · single chart)
INSERT INTO public.report_catalog (
  slug, name, category, short_description, long_description, price_credits, sort_order, is_active,
  prompt_chain_json, topic_id, customer_question, alt_questions_json, is_featured,
  is_custom_order_template, requires_synastry, about_markdown, deliverables_json,
  methodology_markdown, artwork_url, intake_schema_json, important_note_markdown,
  complementary_slugs_json, internal_profile_tier, ci_config_json, verification_config_json,
  source_playbook_ids_json, delivery_copy, estimated_duration_label
) SELECT
  'career-growth-next-breakthrough',
  'Career Growth & Your Next Breakthrough',
  'Career, Profession & Business',
  'Discover when your career may accelerate, how significant your next professional advancement could be and which opportunities hold the greatest potential to elevate your position.',
  'Not every favourable planetary period produces a meaningful career breakthrough. Some bring incremental progress, while others activate powerful professional configurations capable of substantially transforming income, authority, recognition and opportunity.

This consultation investigates the convergence of your inherent professional potential and upcoming planetary timelines to distinguish routine advancement from genuinely consequential career developments.',
  15000,
  2,
  true,
  '[]'::jsonb,
  (SELECT id FROM public.instant_clarity_topics WHERE slug = 'career' LIMIT 1),
  'Discover when your career may accelerate, how significant your next professional advancement could be and which opportunities hold the greatest potential to elevate your position.',
  '["When will my next major career breakthrough happen?","Am I approaching a promotion or raise window?","How big could my next professional step be?","Will upcoming career growth be sustainable?"]'::jsonb,
  true,
  false,
  false,
  'Not every favourable planetary period produces a meaningful career breakthrough. Some bring incremental progress, while others activate powerful professional configurations capable of substantially transforming income, authority, recognition and opportunity.

This consultation investigates the convergence of your inherent professional potential and upcoming planetary timelines to distinguish routine advancement from genuinely consequential career developments.',
  '[{"id":"strongest_career_growth_windows","title":"Your Strongest Career Growth Windows","description":"Identify and rank the upcoming planetary periods offering the greatest astrological support for professional advancement.","required_for_verifier":true},{"id":"nature_next_breakthrough","title":"The Nature of Your Next Breakthrough","description":"Discover whether emerging opportunities are more strongly associated with promotion, higher compensation, leadership, recognition, expansion or a new professional direction.","required_for_verifier":true},{"id":"magnitude_of_advancement","title":"The Magnitude of Your Advancement","description":"Distinguish incremental improvement from substantial breakthroughs and potentially transformative career developments.","required_for_verifier":true},{"id":"release_unrealised_potential","title":"The Release of Unrealised Professional Potential","description":"Uncover powerful career-supporting configurations that may have remained restricted and the changing conditions that could activate them.","required_for_verifier":true},{"id":"sustainability_of_success","title":"The Sustainability of Your Success","description":"Investigate whether upcoming advancements represent temporary opportunities or the foundations of a sustained period of professional growth.","required_for_verifier":true}]'::jsonb,
  'We evaluate whether your natal and D10 career yogas have the strength to back major leaps versus steady climbs, then layer Vimshottari Mahadasha/Antardasha switches with Jupiter and Saturn transits over your 10th house, Artha houses, and natal Moon. Each ranked window is evaluated for its character (income, role scope, visibility, or pivot), relative scale, whether latent yogas unlock, and whether the following sub-period sustains the gains.',
  NULL,
  '[{"id":"career_stage","label":"Current career stage / role focus","type":"select","required":false,"placeholder":"Select stage…","options":["Early career","Mid-level professional / manager","Senior leader / executive","Founder / independent","Between roles"]}]'::jsonb,
  'No astrological reading can guarantee specific promotions, hiring decisions, or compensation figures; real-world preparation and market conditions matter alongside timing.',
  '["should-i-change-my-job","leadership-recognition-professional-status","career-life-arc"]'::jsonb,
  'deep',
  '{"sheetMode":"domain","domain":"career","includeTemporal":true,"pinnedModifiers":["aci_general","aci_temporal","aci_career"],"reportPromptSlugs":[],"requiredVargas":["D1","D9","D10"],"requiredHouses":[1,2,6,10,11],"requiredKpCusps":[2,6,10,11],"requiredKarakas":["AmK"],"requiresTimingStack":true,"traditionMode":"vedic","executionStrategy":"unified","specialistModifiers":["aci_career"],"investigativeInstructions":"Rank upcoming career windows qualitatively by convergence of D1/D10 promise, Raja/Dhana yoga activation, Vimshottari sub-period lords, and slow Gochar. Explicitly differentiate incremental improvement vs substantial breakthrough vs transformative leap using concrete structural reasons (yoga strength, D10 confirmation, SAV bindus, follow-on Antardasha continuity) — zero fabricated probability percentages or salary guarantees. Address sustainability across subsequent Dasha phases explicitly."}'::jsonb,
  '{"enabled":true,"requireDeliverableCoverage":true,"autoCorrectEnabled":true,"maxAutoCorrectPasses":1,"blockFabricatedProbabilities":true,"blockCompositeScores":true,"blockFatalismAndDiagnoses":true}'::jsonb,
  '["CAR_03","CAR_06","CAR_20"]'::jsonb,
  'Prepared individually from your chart using authoritative Vedic intelligence, independently verified for factual accuracy and deliverable completeness, and saved to your account.',
  'Typically a few minutes'
ON CONFLICT (slug) DO NOTHING;

-- Should I Change My Job? (career · 12000 credits · single chart)
INSERT INTO public.report_catalog (
  slug, name, category, short_description, long_description, price_credits, sort_order, is_active,
  prompt_chain_json, topic_id, customer_question, alt_questions_json, is_featured,
  is_custom_order_template, requires_synastry, about_markdown, deliverables_json,
  methodology_markdown, artwork_url, intake_schema_json, important_note_markdown,
  complementary_slugs_json, internal_profile_tier, ci_config_json, verification_config_json,
  source_playbook_ids_json, delivery_copy, estimated_duration_label
) SELECT
  'should-i-change-my-job',
  'Should I Change My Job?',
  'Career, Profession & Business',
  'Discover whether your current career circumstances favour staying, moving forward or pursuing an entirely different opportunity — and identify the strongest astrological windows for making your next professional move.',
  'A career transition can unlock considerable professional and financial potential, but not every period of dissatisfaction signals the need for change. Equally, remaining in a familiar position may limit opportunities during a particularly supportive phase of professional expansion.

This consultation investigates the astrological conditions surrounding your current employment, distinguishing temporary frustration from deeper professional misalignment and emerging opportunities for meaningful advancement.',
  12000,
  3,
  true,
  '[]'::jsonb,
  (SELECT id FROM public.instant_clarity_topics WHERE slug = 'career' LIMIT 1),
  'Discover whether your current career circumstances favour staying, moving forward or pursuing an entirely different opportunity — and identify the strongest astrological windows for making your next professional move.',
  '["Should I stay in my current job or switch roles?","When are my strongest job-change windows?","Would changing jobs improve my income and growth?","What risks should I watch before resigning?"]'::jsonb,
  false,
  false,
  false,
  'A career transition can unlock considerable professional and financial potential, but not every period of dissatisfaction signals the need for change. Equally, remaining in a familiar position may limit opportunities during a particularly supportive phase of professional expansion.

This consultation investigates the astrological conditions surrounding your current employment, distinguishing temporary frustration from deeper professional misalignment and emerging opportunities for meaningful advancement.',
  '[{"id":"stay_or_move_outlook","title":"Stay or Move — Your Current Career Outlook","description":"Assess whether your prevailing planetary influences favour professional continuity, consolidation, transition or reinvention.","required_for_verifier":true},{"id":"strongest_job_change_windows","title":"Your Strongest Job Change Windows","description":"Identify upcoming periods associated with new employment opportunities, interviews, negotiations and professional transitions.","required_for_verifier":true},{"id":"potential_rewards_changing_jobs","title":"The Potential Rewards of Changing Jobs","description":"Investigate whether a transition may be associated with stronger financial prospects, greater authority, improved professional fulfilment or expanded opportunities.","required_for_verifier":true},{"id":"right_direction_next_move","title":"The Right Direction for Your Next Move","description":"Discover whether your chart favours advancement within your existing profession, a different industry, greater independence or a change of location.","required_for_verifier":true},{"id":"professional_risks_transition_challenges","title":"Professional Risks & Transition Challenges","description":"Uncover restrictive influences, periods of uncertainty and potential obstacles that warrant consideration before making a consequential career decision.","required_for_verifier":true}]'::jsonb,
  'We inspect the 6th/10th/11th employment axis alongside 8th/12th disruption and transfer houses in D1 and D10, plus KP sub-lords indicating service change, gain, or relocation. Active Dasha-Bhukti shifts and Saturn/Jupiter transits are weighed directly to test whether current dissatisfaction reflects a passing pressure phase or a genuine transition signal — keeping upside potential and transition risks strictly visible side by side.',
  NULL,
  '[{"id":"decision_horizon","label":"Your decision timeframe","type":"select","required":false,"placeholder":"Select timeframe…","options":["Immediate (0–3 months)","Near term (3–6 months)","Medium term (6–12 months)","Just exploring options"]}]'::jsonb,
  'Never resign from employment based solely on astrological timing without reviewing signed offers, financial runway, and legal notice obligations.',
  '["career-growth-next-breakthrough","why-is-my-career-stuck","job-vs-business-entrepreneurial-potential"]'::jsonb,
  'standard',
  '{"sheetMode":"domain","domain":"career","includeTemporal":true,"pinnedModifiers":["aci_general","aci_temporal","aci_career"],"reportPromptSlugs":[],"requiredVargas":["D1","D9","D10"],"requiredHouses":[2,6,8,10,11,12],"requiredKpCusps":[2,6,10,11,12],"requiredKarakas":["AmK"],"requiresTimingStack":true,"traditionMode":"vedic","executionStrategy":"unified","specialistModifiers":["aci_career"],"investigativeInstructions":"Give a crisp, balanced stay-vs-move verdict grounded in chart timing and role/axis strength — never hedging into generic platitudes, and never advising reckless resignation. Compare continuity/consolidation vs switching rewards across income, authority, fulfilment, and location/industry direction (drawing on 3rd/9th/12th cues if relocation signals appear). Keep transition risks (6th/8th/12th pressures, weak sub-period handovers) strictly separated from opportunity indicators."}'::jsonb,
  '{"enabled":true,"requireDeliverableCoverage":true,"autoCorrectEnabled":true,"maxAutoCorrectPasses":1,"blockFabricatedProbabilities":true,"blockCompositeScores":true,"blockFatalismAndDiagnoses":true}'::jsonb,
  '["CAR_04","CAR_03","CAR_09"]'::jsonb,
  'Prepared individually from your chart using authoritative Vedic intelligence, independently verified for factual accuracy and deliverable completeness, and saved to your account.',
  'Typically a few minutes'
ON CONFLICT (slug) DO NOTHING;

-- Why Is My Career Stuck? (career · 15000 credits · single chart)
INSERT INTO public.report_catalog (
  slug, name, category, short_description, long_description, price_credits, sort_order, is_active,
  prompt_chain_json, topic_id, customer_question, alt_questions_json, is_featured,
  is_custom_order_template, requires_synastry, about_markdown, deliverables_json,
  methodology_markdown, artwork_url, intake_schema_json, important_note_markdown,
  complementary_slugs_json, internal_profile_tier, ci_config_json, verification_config_json,
  source_playbook_ids_json, delivery_copy, estimated_duration_label
) SELECT
  'why-is-my-career-stuck',
  'Why Is My Career Stuck?',
  'Career, Profession & Business',
  'Uncover what is preventing your professional potential from translating into real-world success, why your efforts may not be producing the expected rewards and when your circumstances could fundamentally change.',
  'Possessing exceptional abilities or powerful career-supporting Yogas does not necessarily guarantee their realisation. Restrictive planetary configurations, conflicting influences and unfavourable activation sequences may prevent even considerable professional potential from manifesting.

This consultation investigates the underlying architecture of your professional stagnation, distinguishing temporary setbacks from deeper structural restrictions and uncovering alternative pathways towards meaningful progress.',
  15000,
  4,
  true,
  '[]'::jsonb,
  (SELECT id FROM public.instant_clarity_topics WHERE slug = 'career' LIMIT 1),
  'Uncover what is preventing your professional potential from translating into real-world success, why your efforts may not be producing the expected rewards and when your circumstances could fundamentally change.',
  '["Why does my career feel stalled despite working hard?","Are my career yogas blocked or just waiting for timing?","When will current career restrictions lift?","Should I explore an alternative career direction?"]'::jsonb,
  false,
  false,
  false,
  'Possessing exceptional abilities or powerful career-supporting Yogas does not necessarily guarantee their realisation. Restrictive planetary configurations, conflicting influences and unfavourable activation sequences may prevent even considerable professional potential from manifesting.

This consultation investigates the underlying architecture of your professional stagnation, distinguishing temporary setbacks from deeper structural restrictions and uncovering alternative pathways towards meaningful progress.',
  '[{"id":"real_bottlenecks_career","title":"The Real Bottlenecks in Your Career","description":"Identify the most consequential astrological restrictions associated with stagnation, limited recognition, repeated setbacks or disappointing professional outcomes.","required_for_verifier":true},{"id":"unrealised_professional_potential","title":"Your Unrealised Professional Potential","description":"Uncover significant strengths and career-supporting configurations that may not yet have translated into tangible achievements.","required_for_verifier":true},{"id":"temporary_stagnation_vs_misalignment","title":"Temporary Stagnation or Professional Misalignment","description":"Investigate whether your difficulties are predominantly associated with current planetary periods, deeper chart configurations or a mismatch between your abilities and professional direction.","required_for_verifier":true},{"id":"when_restrictions_may_lift","title":"When the Restrictions May Lift","description":"Identify upcoming planetary transitions that could weaken existing bottlenecks, restore momentum and activate previously restricted opportunities.","required_for_verifier":true},{"id":"alternative_pathways_success","title":"Alternative Pathways to Success","description":"Discover overlooked professional strengths, alternative career directions and emerging possibilities that could offer a more rewarding trajectory.","required_for_verifier":true}]'::jsonb,
  'We audit why real output is lagging raw capability: checking weak dispositor links, combustion/retrograde drag, 6th/8th/12th obstructions, D1-to-D10 inversions, and unactivated Raja/Dhana yogas. Comparing your natal aptitudes against your current track distinguishes temporary Dasha drag from structural role mismatch, then maps the exact planetary handovers where friction softens and overlooked career strengths gain leverage.',
  NULL,
  '[{"id":"career_stage","label":"Current work stage","type":"select","required":false,"placeholder":"Select stage…","options":["Employed — stalled growth","Between roles / job hunting","Self-employed / business plateau","Considering a career pivot"]}]'::jsonb,
  'In personal context, mention how long you have felt stuck and your current field so bottlenecks are checked against real circumstances.',
  '["ideal-career-professional-calling","should-i-change-my-job","career-growth-next-breakthrough"]'::jsonb,
  'deep',
  '{"sheetMode":"domain","domain":"career","includeTemporal":true,"pinnedModifiers":["aci_general","aci_temporal","aci_career"],"reportPromptSlugs":[],"requiredVargas":["D1","D9","D10"],"requiredHouses":[1,6,8,10,11,12],"requiredKpCusps":[5,6,8,10,11,12],"requiredKarakas":["AmK","AK"],"requiresTimingStack":true,"traditionMode":"vedic","executionStrategy":"unified","specialistModifiers":["aci_career"],"investigativeInstructions":"Diagnose the exact mechanisms blocking career momentum — never give vague \"Saturn is testing you\" answers. Distinguish dormant/unactivated Yogas and late-bloomer structure from active Dasha drag and vocational misalignment. Identify specific upcoming transitions where bottlenecks weaken and bridge Deliverable 5 (alternative overlooked pathways) using concrete D1/D10/AmK strengths rather than generic pep talk."}'::jsonb,
  '{"enabled":true,"requireDeliverableCoverage":true,"autoCorrectEnabled":true,"maxAutoCorrectPasses":1,"blockFabricatedProbabilities":true,"blockCompositeScores":true,"blockFatalismAndDiagnoses":true}'::jsonb,
  '["CAR_05","CAR_19","CAR_22"]'::jsonb,
  'Prepared individually from your chart using authoritative Vedic intelligence, independently verified for factual accuracy and deliverable completeness, and saved to your account.',
  'Typically a few minutes'
ON CONFLICT (slug) DO NOTHING;

-- Job vs Business — Your Entrepreneurial Potential (career · 15000 credits · single chart)
INSERT INTO public.report_catalog (
  slug, name, category, short_description, long_description, price_credits, sort_order, is_active,
  prompt_chain_json, topic_id, customer_question, alt_questions_json, is_featured,
  is_custom_order_template, requires_synastry, about_markdown, deliverables_json,
  methodology_markdown, artwork_url, intake_schema_json, important_note_markdown,
  complementary_slugs_json, internal_profile_tier, ci_config_json, verification_config_json,
  source_playbook_ids_json, delivery_copy, estimated_duration_label
) SELECT
  'job-vs-business-entrepreneurial-potential',
  'Job vs Business — Your Entrepreneurial Potential',
  'Career, Profession & Business',
  'Discover whether your greatest professional and financial potential lies in employment, entrepreneurship or building an independent venture alongside your existing career.',
  'The ability to excel within an established organisation is fundamentally different from the ability to build, manage and sustain an enterprise. Your chart may favour institutional advancement, independent authority, commercial innovation or a distinctive combination of these pathways.

This consultation investigates your entrepreneurial architecture, comparing the relative strengths of employment and business to uncover which professional model offers the strongest astrological alignment with your ambitions, capabilities and long-term prosperity.',
  15000,
  5,
  true,
  '[]'::jsonb,
  (SELECT id FROM public.instant_clarity_topics WHERE slug = 'career' LIMIT 1),
  'Discover whether your greatest professional and financial potential lies in employment, entrepreneurship or building an independent venture alongside your existing career.',
  '["Am I better suited for a job or starting my own business?","Should I build a side business while staying employed?","What kind of business model fits my birth chart?","When is a supportive window to transition into entrepreneurship?"]'::jsonb,
  false,
  false,
  false,
  'The ability to excel within an established organisation is fundamentally different from the ability to build, manage and sustain an enterprise. Your chart may favour institutional advancement, independent authority, commercial innovation or a distinctive combination of these pathways.

This consultation investigates your entrepreneurial architecture, comparing the relative strengths of employment and business to uncover which professional model offers the strongest astrological alignment with your ambitions, capabilities and long-term prosperity.',
  '[{"id":"employment_vs_entrepreneurship","title":"Employment vs Entrepreneurship","description":"A comparative assessment of your potential for success through salaried employment, independent enterprise and alternative professional arrangements.","required_for_verifier":true},{"id":"entrepreneurial_strengths_vulnerabilities","title":"Your Entrepreneurial Strengths & Vulnerabilities","description":"Uncover your natural capabilities in commercial judgement, leadership, innovation, negotiation, risk-taking and business management.","required_for_verifier":true},{"id":"most_suitable_business_model","title":"Your Most Suitable Business Model","description":"Discover whether your chart favours independent practice, partnerships, scalable enterprises, specialist services or ventures built alongside employment.","required_for_verifier":true},{"id":"capacity_entrepreneurial_growth","title":"Your Capacity for Entrepreneurial Growth","description":"Investigate the configurations associated with commercial expansion, financial resilience, independent authority and sustained enterprise development.","required_for_verifier":true},{"id":"strongest_entrepreneurial_transition_windows","title":"Your Strongest Entrepreneurial Transition Windows","description":"Identify planetary periods traditionally supportive of launching an independent venture, gradually transitioning from employment or expanding an existing business.","required_for_verifier":true}]'::jsonb,
  'We pit the 6th house of structured salaried service directly against the 7th/3rd/10th/11th architecture of independent enterprise, risk initiative, and client/market-facing commerce — verified inside D10 Dasamsa, KP 2-6-10-11 vs 7-10-11 cusps, and Ashtakavarga balance across income vs expenditure. Mercury (commerce), Sun (authority), Mars/Rahu (risk appetite), and Saturn (operational endurance) determine which enterprise model actually fits your wiring, paired with transition timing.',
  NULL,
  '[{"id":"career_mode","label":"Current work arrangement","type":"select","required":false,"placeholder":"Select current arrangement…","options":["Full-time employee","Freelancer / consultant","Running a side business","Business owner / founder","Between roles"]}]'::jsonb,
  'Entrepreneurial alignment highlights aptitude and timing — always pair chart insights with real capital planning, market validation, and legal/financial advice.',
  '["launching-growing-your-business","ideal-career-professional-calling","should-i-change-my-job"]'::jsonb,
  'deep',
  '{"sheetMode":"domain","domain":"career","includeTemporal":true,"pinnedModifiers":["aci_general","aci_temporal","aci_career","aci_business"],"reportPromptSlugs":[],"requiredVargas":["D1","D9","D10"],"requiredHouses":[2,3,6,7,10,11],"requiredKpCusps":[2,6,7,10,11],"requiredKarakas":["AmK"],"requiresTimingStack":true,"traditionMode":"vedic","executionStrategy":"unified","specialistModifiers":["aci_career","aci_business"],"investigativeInstructions":"Deliver a direct, head-to-head comparative verdict between salaried employment (6th-house axis), hybrid/side-venture, and full entrepreneurship (3rd/7th/10th/11th + Rahu/Mercury/Sun/Mars risk tolerance) — never a vague \"you can do both.\" Explicitly evaluate solo vs partnership dynamics, service/advisory vs scalable enterprise fit, commercial resilience, and realistic transition windows. Zero guaranteed profit or failure claims."}'::jsonb,
  '{"enabled":true,"requireDeliverableCoverage":true,"autoCorrectEnabled":true,"maxAutoCorrectPasses":1,"blockFabricatedProbabilities":true,"blockCompositeScores":true,"blockFatalismAndDiagnoses":true}'::jsonb,
  '["CAR_02","CAR_10","CAR_12","CAR_15"]'::jsonb,
  'Prepared individually from your chart using authoritative Vedic intelligence, independently verified for factual accuracy and deliverable completeness, and saved to your account.',
  'Typically a few minutes'
ON CONFLICT (slug) DO NOTHING;

-- Launching & Growing Your Business (career · 20000 credits · single chart)
INSERT INTO public.report_catalog (
  slug, name, category, short_description, long_description, price_credits, sort_order, is_active,
  prompt_chain_json, topic_id, customer_question, alt_questions_json, is_featured,
  is_custom_order_template, requires_synastry, about_markdown, deliverables_json,
  methodology_markdown, artwork_url, intake_schema_json, important_note_markdown,
  complementary_slugs_json, internal_profile_tier, ci_config_json, verification_config_json,
  source_playbook_ids_json, delivery_copy, estimated_duration_label
) SELECT
  'launching-growing-your-business',
  'Launching & Growing Your Business',
  'Career, Profession & Business',
  'Discover where your strongest commercial opportunities lie, when your enterprise may enter a significant growth phase and what could support or restrict your journey towards business success.',
  'Building a successful business requires more than entrepreneurial inclination. Commercial aptitude, financial judgement, leadership, market-facing capabilities and the timing of expansion must work together to convert potential into sustainable achievement.

This consultation investigates the interconnected architecture of enterprise and prosperity within your chart, uncovering the strongest foundations for business development, the principal vulnerabilities and the planetary periods associated with meaningful commercial advancement.',
  20000,
  6,
  true,
  '[]'::jsonb,
  (SELECT id FROM public.instant_clarity_topics WHERE slug = 'career' LIMIT 1),
  'Discover where your strongest commercial opportunities lie, when your enterprise may enter a significant growth phase and what could support or restrict your journey towards business success.',
  '["What business sectors and models suit my chart best?","When are my strongest windows to launch or scale a business?","What commercial risks or cashflow bottlenecks should I watch?","Does my chart favour one core venture or multiple businesses?"]'::jsonb,
  true,
  false,
  false,
  'Building a successful business requires more than entrepreneurial inclination. Commercial aptitude, financial judgement, leadership, market-facing capabilities and the timing of expansion must work together to convert potential into sustainable achievement.

This consultation investigates the interconnected architecture of enterprise and prosperity within your chart, uncovering the strongest foundations for business development, the principal vulnerabilities and the planetary periods associated with meaningful commercial advancement.',
  '[{"id":"most_promising_business_opportunities","title":"Your Most Promising Business Opportunities","description":"Identify the industries, commercial activities and enterprise models most strongly aligned with your astrological strengths.","required_for_verifier":true},{"id":"business_growth_profitability_potential","title":"Your Business Growth & Profitability Potential","description":"Investigate the configurations associated with revenue generation, commercial expansion, wealth accumulation and sustainable enterprise development.","required_for_verifier":true},{"id":"strongest_launch_expansion_windows","title":"Your Strongest Launch & Expansion Windows","description":"Identify and prioritise planetary periods traditionally supportive of establishing, expanding, restructuring or diversifying a business.","required_for_verifier":true},{"id":"commercial_vulnerabilities_bottlenecks","title":"Commercial Vulnerabilities & Growth Bottlenecks","description":"Uncover astrological influences associated with financial pressure, operational instability, partnership friction or overextension.","required_for_verifier":true},{"id":"long_term_business_trajectory","title":"Your Long-Term Business Trajectory","description":"Discover whether your chart favours gradual consolidation, significant expansion, multiple ventures or fundamental transformations in your entrepreneurial journey.","required_for_verifier":true}]'::jsonb,
  'Because enterprise execution spans vocation, revenue retention, debt/loss exposure, and partnerships simultaneously, we load the full multi-domain Chart Intelligence architecture. We cross-check D10 Dasamsa (authority and enterprise), D2 Hora and SAV 11th-vs-12th balance (profitability vs burn), 7th/8th/12th pressure points (partnership friction and overextension), and Dasha/Gochar timelines to prioritise launch, scaling, and consolidation phases.',
  NULL,
  '[{"id":"venture_stage","label":"Current business stage","type":"select","required":false,"placeholder":"Select stage…","options":["Idea / exploring","Pre-launch","Early revenue","Established & scaling","Restructuring / diversifying"]}]'::jsonb,
  'Astrology provides strategic timing and behavioral insight — it does not constitute regulated financial, investment, tax, or legal business advice.',
  '["job-vs-business-entrepreneurial-potential","leadership-recognition-professional-status","career-life-arc"]'::jsonb,
  'comprehensive',
  '{"sheetMode":"full","domain":"career","includeTemporal":true,"pinnedModifiers":["aci_general","aci_temporal","aci_business","aci_wealth"],"reportPromptSlugs":[],"requiredVargas":["D1","D9","D10","D2"],"requiredHouses":[2,3,6,7,8,10,11,12],"requiredKpCusps":[2,6,7,8,10,11,12],"requiredKarakas":["AmK"],"requiresTimingStack":true,"traditionMode":"vedic","executionStrategy":"unified","specialistModifiers":["aci_business","aci_wealth"],"investigativeInstructions":"Use the FULL multi-domain Chart Intelligence sheet so enterprise/career, Dhana/SAV cashflow retention (11th vs 12th), partnership (7th), and downside risk/overextension (6th/8th/12th) are all backed by authoritative data. Bridge missing standalone playbooks on operational overextension and single-vs-multiple ventures directly from 3rd/7th/10th/11th/Rahu/Mercury/Saturn mechanics and multi-year Dasha sequencing. Keep upside growth factors strictly separated from commercial vulnerabilities. Never guarantee revenue, funding, or investment returns."}'::jsonb,
  '{"enabled":true,"requireDeliverableCoverage":true,"autoCorrectEnabled":true,"maxAutoCorrectPasses":1,"blockFabricatedProbabilities":true,"blockCompositeScores":true,"blockFatalismAndDiagnoses":true}'::jsonb,
  '["CAR_15","CAR_12","WLT_01","WLT_03"]'::jsonb,
  'Prepared individually from your chart using authoritative Vedic intelligence, independently verified for factual accuracy and deliverable completeness, and saved to your account.',
  'Typically a few minutes'
ON CONFLICT (slug) DO NOTHING;

-- Leadership, Recognition & Professional Status (career · 15000 credits · single chart)
INSERT INTO public.report_catalog (
  slug, name, category, short_description, long_description, price_credits, sort_order, is_active,
  prompt_chain_json, topic_id, customer_question, alt_questions_json, is_featured,
  is_custom_order_template, requires_synastry, about_markdown, deliverables_json,
  methodology_markdown, artwork_url, intake_schema_json, important_note_markdown,
  complementary_slugs_json, internal_profile_tier, ci_config_json, verification_config_json,
  source_playbook_ids_json, delivery_copy, estimated_duration_label
) SELECT
  'leadership-recognition-professional-status',
  'Leadership, Recognition & Professional Status',
  'Career, Profession & Business',
  'Discover how far your professional influence could extend, whether your chart supports positions of exceptional authority and when your achievements may receive the recognition they deserve.',
  'Professional competence and professional distinction are not the same. Certain astrological configurations may support exceptional expertise without public visibility, while others favour leadership, institutional authority, widespread recognition or the ability to influence people and organisations.

This consultation investigates the deeper architecture of achievement, reputation and authority within your chart, uncovering the nature, scale and potential realisation of your professional standing.',
  15000,
  7,
  true,
  '[]'::jsonb,
  (SELECT id FROM public.instant_clarity_topics WHERE slug = 'career' LIMIT 1),
  'Discover how far your professional influence could extend, whether your chart supports positions of exceptional authority and when your achievements may receive the recognition they deserve.',
  '["Do I have strong leadership and executive authority yogas?","Why does my work feel under-recognised right now?","What type of professional distinction suits my chart best?","When will my visibility and professional standing rise?"]'::jsonb,
  false,
  false,
  false,
  'Professional competence and professional distinction are not the same. Certain astrological configurations may support exceptional expertise without public visibility, while others favour leadership, institutional authority, widespread recognition or the ability to influence people and organisations.

This consultation investigates the deeper architecture of achievement, reputation and authority within your chart, uncovering the nature, scale and potential realisation of your professional standing.',
  '[{"id":"potential_authority_influence","title":"Your Potential for Authority & Influence","description":"Assess the strength of configurations associated with leadership, executive responsibility, institutional power and independent professional authority.","required_for_verifier":true},{"id":"path_professional_distinction","title":"Your Path to Professional Distinction","description":"Discover whether your strongest recognition potential lies in intellectual mastery, public visibility, commercial achievement, creative excellence or organisational leadership.","required_for_verifier":true},{"id":"most_powerful_achievement_yogas","title":"Your Most Powerful Achievement Yogas","description":"Identify and rank the most consequential configurations supporting status, recognition and advancement, examining their actual strength and conditions for manifestation.","required_for_verifier":true},{"id":"what_limits_recognition","title":"What May Be Limiting Your Recognition","description":"Uncover the planetary restrictions and conflicting influences that may create a gap between your capabilities and the professional standing you currently enjoy.","required_for_verifier":true},{"id":"rise_greater_prominence","title":"Your Rise to Greater Prominence","description":"Identify the upcoming planetary periods most strongly associated with increased responsibility, professional visibility, recognition and the expansion of your influence.","required_for_verifier":true}]'::jsonb,
  'We separate quiet mastery from outward status by auditing Sun, Moon, Lagna, 1st/5th/9th/10th/11th angles and trines, Arudha Lagna public image cues, D10 Dasamsa elevation, and Raja/Mahapurusha/Dhana yogas — checking every yoga against real Shadbala, combustion, dispositor backing, and cancellations rather than taking textbook yoga names at face value. Dasha and Gochar timelines pinpoint when influence and visibility genuinely activate.',
  NULL,
  '[{"id":"career_stage","label":"Current level of responsibility","type":"select","required":false,"placeholder":"Select current level…","options":["Individual contributor / specialist","Team lead / manager","Senior director / executive","Founder / independent expert","Public / creative figure"]}]'::jsonb,
  'Yoga names only indicate potential — real-world execution, reputation stewardship, and visibility choices govern how fully professional standing manifests.',
  '["career-growth-next-breakthrough","career-life-arc","launching-growing-your-business"]'::jsonb,
  'deep',
  '{"sheetMode":"domain","domain":"career","includeTemporal":true,"pinnedModifiers":["aci_general","aci_temporal","aci_career","aci_authority"],"reportPromptSlugs":[],"requiredVargas":["D1","D9","D10"],"requiredHouses":[1,5,9,10,11],"requiredKpCusps":[1,9,10,11],"requiredKarakas":["AmK","AK"],"requiresTimingStack":true,"traditionMode":"vedic","executionStrategy":"unified","specialistModifiers":["aci_career","aci_authority"],"investigativeInstructions":"Audit achievement and status Yogas rigorously using actual planetary strength, dispositor chains, D9/D10 confirmation, and K05 cancellations — never inflate weak yogas. Distinguish quiet mastery vs institutional power vs public brand/visibility vs commercial authority. Explain gaps between capability and current recognition honestly, and identify upcoming timing windows supporting increased authority, visibility, and standing."}'::jsonb,
  '{"enabled":true,"requireDeliverableCoverage":true,"autoCorrectEnabled":true,"maxAutoCorrectPasses":1,"blockFabricatedProbabilities":true,"blockCompositeScores":true,"blockFatalismAndDiagnoses":true}'::jsonb,
  '["CAR_08","CAR_13","CAR_21"]'::jsonb,
  'Prepared individually from your chart using authoritative Vedic intelligence, independently verified for factual accuracy and deliverable completeness, and saved to your account.',
  'Typically a few minutes'
ON CONFLICT (slug) DO NOTHING;

-- Your Career Life Arc (career · 20000 credits · single chart)
INSERT INTO public.report_catalog (
  slug, name, category, short_description, long_description, price_credits, sort_order, is_active,
  prompt_chain_json, topic_id, customer_question, alt_questions_json, is_featured,
  is_custom_order_template, requires_synastry, about_markdown, deliverables_json,
  methodology_markdown, artwork_url, intake_schema_json, important_note_markdown,
  complementary_slugs_json, internal_profile_tier, ci_config_json, verification_config_json,
  source_playbook_ids_json, delivery_copy, estimated_duration_label
) SELECT
  'career-life-arc',
  'Your Career Life Arc',
  'Career, Profession & Business',
  'Discover the complete trajectory of your professional life — your formative years, defining turning points, greatest achievement potential and the chapters in which your career may reach its fullest expression.',
  'A career is rarely a linear journey. Some individuals achieve prominence early, others build gradually towards exceptional success, while certain charts reveal multiple professional reinventions and entirely different expressions of achievement across a lifetime.

This comprehensive consultation investigates your professional destiny through the interconnected architecture of your birth chart, divisional charts and long-term planetary timelines, constructing a cohesive astrological narrative of your entire career journey.',
  20000,
  8,
  true,
  '[]'::jsonb,
  (SELECT id FROM public.instant_clarity_topics WHERE slug = 'career' LIMIT 1),
  'Discover the complete trajectory of your professional life — your formative years, defining turning points, greatest achievement potential and the chapters in which your career may reach its fullest expression.',
  '["What does the full arc of my career look like across my life?","Which decades represent my peak professional periods?","Am I an early achiever or a late bloomer in my career?","What major career reinventions and legacy themes stand out?"]'::jsonb,
  true,
  false,
  false,
  'A career is rarely a linear journey. Some individuals achieve prominence early, others build gradually towards exceptional success, while certain charts reveal multiple professional reinventions and entirely different expressions of achievement across a lifetime.

This comprehensive consultation investigates your professional destiny through the interconnected architecture of your birth chart, divisional charts and long-term planetary timelines, constructing a cohesive astrological narrative of your entire career journey.',
  '[{"id":"defining_architecture_career","title":"The Defining Architecture of Your Career","description":"Uncover the dominant professional themes, capabilities, ambitions and configurations shaping your long-term vocational journey.","required_for_verifier":true},{"id":"professional_evolution_life_stages","title":"Your Professional Evolution Across Life Stages","description":"Discover how your career may develop from its formative years through establishment, expansion, maturity and later-life professional fulfilment.","required_for_verifier":true},{"id":"greatest_career_achievement_periods","title":"Your Greatest Career Achievement Periods","description":"Identify and compare the most significant planetary phases associated with professional advancement, prosperity, recognition and authority.","required_for_verifier":true},{"id":"major_turning_points_transformations","title":"Major Turning Points & Career Transformations","description":"Investigate periods that may fundamentally reshape your professional direction, including setbacks, reinventions, breakthroughs and the emergence of previously unrealised potential.","required_for_verifier":true},{"id":"ultimate_professional_potential_legacy","title":"Your Ultimate Professional Potential & Legacy","description":"Explore the highest defensible expressions of your career-supporting configurations and the lasting contribution, expertise or influence you may develop over your lifetime.","required_for_verifier":true}]'::jsonb,
  'Because a lifetime career narrative spans formative skill-building, financial consolidation, status elevation, pivots, and second-act legacy, we load the full Chart Intelligence sheet — including Panchadha Maitri, Drishti, K06 structural architecture, and cross-domain wealth/social-influence links alongside D1/D9/D10/D2. Your complete Vimshottari Mahadasha sequence from birth onward maps distinct professional chapters, turning points, and peak periods honestly.',
  NULL,
  '[{"id":"career_stage","label":"Where are you in your career journey right now?","type":"select","required":false,"placeholder":"Select current chapter…","options":["Starting out / formative years","Building & establishing","Mid-career / pivot point","Peak / senior leadership","Thinking about second act / legacy"]},{"id":"birth_time_confidence","label":"How exact is your birth time?","type":"select","required":false,"placeholder":"Select accuracy…","options":["Exact hospital / official record","Approximate (within 5–10 min)","Approximate (15–30 min)","Uncertain"]}]'::jsonb,
  'This flagship long-horizon reading synthesizes decades of planetary chapters; small birth-time uncertainty is always flagged wherever D10 or Dasha boundaries shift.',
  '["ideal-career-professional-calling","career-growth-next-breakthrough","leadership-recognition-professional-status"]'::jsonb,
  'comprehensive',
  '{"sheetMode":"full","domain":"career","includeTemporal":true,"pinnedModifiers":["aci_general","aci_temporal","aci_career","aci_life_periods"],"reportPromptSlugs":[],"requiredVargas":["D1","D9","D10","D2"],"requiredHouses":[1,2,6,7,9,10,11,12],"requiredKpCusps":[2,6,10,11],"requiredKarakas":["AmK","AK"],"requiresTimingStack":true,"traditionMode":"vedic","executionStrategy":"unified","specialistModifiers":["aci_career","aci_life_periods"],"investigativeInstructions":"Use the FULL multi-domain Chart Intelligence sheet (so §2.3 Panchadha Maitri/Drishti, §2.5 K06 Structural Architecture, wealth, and social_influence K08 links are all available alongside career and full Vimshottari chronology). Deliver an integrated, authoritative multi-decade biography of professional evolution — formative years, establishment, breakthroughs, setbacks/reinventions, peak chapters compared side by side, and ultimate defensible legacy. Flag Q08 birth-time sensitivity on D10/Dasha boundaries honestly. Do not invent composite lifetime scores or probability percentages."}'::jsonb,
  '{"enabled":true,"requireDeliverableCoverage":true,"autoCorrectEnabled":true,"maxAutoCorrectPasses":1,"blockFabricatedProbabilities":true,"blockCompositeScores":true,"blockFatalismAndDiagnoses":true}'::jsonb,
  '["CAR_06","CAR_14","CAR_22","CAR_23","CAR_28"]'::jsonb,
  'Prepared individually from your chart using authoritative Vedic intelligence, independently verified for factual accuracy and deliverable completeness, and saved to your account.',
  'Typically a few minutes'
ON CONFLICT (slug) DO NOTHING;

COMMIT;
