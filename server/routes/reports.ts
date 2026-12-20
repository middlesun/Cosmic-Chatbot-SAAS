import { Router } from 'express';
import { getSupabaseAdmin } from '../lib/supabaseAdmin';
import { requireAuth, type AuthenticatedRequest } from '../middleware/auth';
import { isOpenRouterConfiguredAsync } from '../services/openrouter';
import { isAstrologyApiConfigured } from '../services/astrologyApi';
import { ensureReportCatalogSeeded } from '../services/reportDefaults';
import { enqueueReportOrder } from '../workers/reportWorker';
import { resolveLanguageMeta } from '../../lib/languageCatalog';
import { translateReportMarkdown } from '../services/reportTranslation';

const router = Router();

// 1. Report Store Catalog + User's Profiles + User's Orders + Starred Reports
router.get('/catalog', requireAuth, async (req: AuthenticatedRequest, res) => {
  const supabaseAdmin = getSupabaseAdmin();
  if (!supabaseAdmin || !req.appUser) {
    res.status(503).json({ error: 'Backend unavailable' });
    return;
  }

  let [catRes, profResV5, ordersResV8, favRes] = await Promise.all([
    supabaseAdmin
      .from('report_catalog')
      .select('id, slug, name, category, short_description, long_description, price_credits, prompt_chain_json, sort_order')
      .eq('is_active', true)
      .order('sort_order', { ascending: true }),
    supabaseAdmin
      .from('profiles')
      .select('id, name, short_name, is_default, birth_date, birth_city, birth_country, is_activated')
      .eq('user_id', req.appUser.id)
      .order('created_at', { ascending: false }),
    supabaseAdmin
      .from('report_orders')
      .select(
        'id, profile_id, report_catalog_id, astrology_mode, user_questions, credits_charged, status, progress_step, pdf_url, audio_url, linked_conversation_id, error_message, created_at, completed_at'
      )
      .eq('user_id', req.appUser.id)
      .order('created_at', { ascending: false })
      .limit(50),
    supabaseAdmin
      .from('user_favorite_reports')
      .select('report_catalog_id')
      .eq('user_id', req.appUser.id),
  ]);

  if (catRes.error) {
    res.status(500).json({ error: 'Failed to load Research Reports catalog' });
    return;
  }

  if (!catRes.data || catRes.data.length === 0) {
    await ensureReportCatalogSeeded();
    catRes = await supabaseAdmin
      .from('report_catalog')
      .select('id, slug, name, category, short_description, long_description, price_credits, prompt_chain_json, sort_order')
      .eq('is_active', true)
      .order('sort_order', { ascending: true });
    if (catRes.error) {
      res.status(500).json({ error: 'Failed to load Research Reports catalog' });
      return;
    }
  }

  let profiles = profResV5.data;
  if (profResV5.error) {
    const profFallback = await supabaseAdmin
      .from('profiles')
      .select('id, name, birth_date, birth_city, birth_country, is_activated')
      .eq('user_id', req.appUser.id)
      .order('created_at', { ascending: false });
    profiles = (profFallback.data || []).map((p) => ({
      ...p,
      short_name: null,
      is_default: false,
    }));
  }

  let orders = ordersResV8.data;
  if (ordersResV8.error) {
    const ordersFallback = await supabaseAdmin
      .from('report_orders')
      .select(
        'id, profile_id, report_catalog_id, user_questions, credits_charged, status, progress_step, pdf_url, audio_url, linked_conversation_id, error_message, created_at, completed_at'
      )
      .eq('user_id', req.appUser.id)
      .order('created_at', { ascending: false })
      .limit(50);
    orders = (ordersFallback.data || []).map((o) => ({
      ...o,
      astrology_mode: 'vedic',
    }));
  }

  const favoriteReportIds =
    !favRes.error && favRes.data
      ? favRes.data.map((r) => String(r.report_catalog_id))
      : [];

  const catalogRows = catRes.data || [];

  // Strip internal prompt instructions; expose only safe step titles/count to client
  const safeCatalog = catalogRows.map((row) => ({
    id: row.id,
    slug: row.slug,
    name: row.name,
    category: row.category,
    short_description: row.short_description,
    long_description: row.long_description,
    price_credits: row.price_credits,
    pass_count: Array.isArray(row.prompt_chain_json) ? row.prompt_chain_json.length : 4,
    pass_titles: Array.isArray(row.prompt_chain_json)
      ? row.prompt_chain_json.map((s: { title?: string }) => s.title || '').filter(Boolean)
      : [],
  }));

  res.json({
    catalog: safeCatalog,
    profiles: profiles || [],
    orders: orders || [],
    favoriteReportIds,
    openrouterConfigured: await isOpenRouterConfiguredAsync(),
  });
});

// 1b. Toggle Starred / Favorite Report in Catalog
router.post('/favorites/toggle', requireAuth, async (req: AuthenticatedRequest, res) => {
  const supabaseAdmin = getSupabaseAdmin();
  if (!supabaseAdmin || !req.appUser) {
    res.status(503).json({ error: 'Backend unavailable' });
    return;
  }

  const reportCatalogId =
    typeof req.body?.reportCatalogId === 'string' ? req.body.reportCatalogId.trim() : '';
  if (!reportCatalogId) {
    res.status(400).json({ error: 'reportCatalogId is required' });
    return;
  }

  try {
    const { data: existing, error: selErr } = await supabaseAdmin
      .from('user_favorite_reports')
      .select('report_catalog_id')
      .eq('user_id', req.appUser.id)
      .eq('report_catalog_id', reportCatalogId)
      .maybeSingle();

    if (selErr) {
      res.json({ reportCatalogId, isFavorite: Boolean(req.body?.desired), persisted: false });
      return;
    }

    if (existing) {
      await supabaseAdmin
        .from('user_favorite_reports')
        .delete()
        .eq('user_id', req.appUser.id)
        .eq('report_catalog_id', reportCatalogId);
      res.json({ reportCatalogId, isFavorite: false, persisted: true });
      return;
    }

    await supabaseAdmin.from('user_favorite_reports').insert({
      user_id: req.appUser.id,
      report_catalog_id: reportCatalogId,
    });
    res.json({ reportCatalogId, isFavorite: true, persisted: true });
  } catch {
    res.json({ reportCatalogId, isFavorite: Boolean(req.body?.desired), persisted: false });
  }
});

// 2. Place a Deep Research Report Order
router.post('/orders', requireAuth, async (req: AuthenticatedRequest, res) => {
  const supabaseAdmin = getSupabaseAdmin();
  if (!supabaseAdmin || !req.appUser) {
    res.status(503).json({ error: 'Backend unavailable' });
    return;
  }

  if (!(await isOpenRouterConfiguredAsync())) {
    res.status(503).json({ error: 'OPENROUTER_API_KEY is not configured on the server.' });
    return;
  }

  const { reportCatalogId, profileId, userQuestions, astrologyMode: rawMode } = req.body || {};
  if (!reportCatalogId || !profileId) {
    res.status(400).json({ error: 'Please select both a report and a birth profile.' });
    return;
  }

  const astrologyMode: 'vedic' | 'western' =
    rawMode === 'western'
      ? 'western'
      : rawMode === 'vedic'
      ? 'vedic'
      : req.appUser.default_astrology_mode === 'western'
      ? 'western'
      : 'vedic';

  const [{ data: catalogItem }, { data: profile }] = await Promise.all([
    supabaseAdmin
      .from('report_catalog')
      .select('id, name, price_credits, is_active')
      .eq('id', reportCatalogId)
      .eq('is_active', true)
      .maybeSingle(),
    supabaseAdmin
      .from('profiles')
      .select('id, name, is_activated, birth_date, birth_time, birth_city, birth_state, birth_country, latitude, longitude, timezone_offset')
      .eq('id', profileId)
      .eq('user_id', req.appUser.id)
      .maybeSingle(),
  ]);

  if (!catalogItem) {
    res.status(404).json({ error: 'Selected report was not found.' });
    return;
  }

  if (!profile) {
    res.status(404).json({ error: 'Selected profile was not found.' });
    return;
  }

  if (!profile.is_activated) {
    if (!isAstrologyApiConfigured()) {
      res.status(503).json({
        error: 'Birth chart engine is not configured yet to build this profile chart.',
      });
      return;
    }
    try {
      const { compileBirthChart } = await import('../services/chartCompiler');
      const compiled = await compileBirthChart({
        name: profile.name,
        birthDate: profile.birth_date,
        birthTime: profile.birth_time,
        birthCity: profile.birth_city,
        birthState: profile.birth_state,
        birthCountry: profile.birth_country,
        latitude: profile.latitude,
        longitude: profile.longitude,
        timezoneOffset: profile.timezone_offset,
      });
      await supabaseAdmin
        .from('profiles')
        .update({
          latitude: compiled.location.latitude,
          longitude: compiled.location.longitude,
          timezone_offset: compiled.location.timezoneOffset,
          chart_json: compiled.chartJson,
          chart_text_context: compiled.chartTextContext,
          is_activated: true,
          activated_at: new Date().toISOString(),
          updated_at: new Date().toISOString(),
        })
        .eq('id', profile.id);
    } catch (err) {
      res.status(400).json({
        error: err instanceof Error ? err.message : `Could not prepare ${profile.name}'s birth chart.`,
      });
      return;
    }
  }

  // Atomically deduct credits first
  const priceCredits = Number(catalogItem.price_credits) || 0;
  if (priceCredits > 0) {
    const { error: deductErr } = await supabaseAdmin.rpc('deduct_user_credits', {
      p_user_id: req.appUser.id,
      p_amount: priceCredits,
      p_tx_type: 'report_order',
      p_reference_id: catalogItem.id,
      p_description: `${catalogItem.name} (${astrologyMode === 'western' ? 'Western' : 'Vedic'}) for ${profile.name}`,
    });

    if (deductErr) {
      res.status(402).json({
        error: deductErr.message || 'Insufficient credits to order this report.',
        requiredCredits: priceCredits,
        availableCredits: req.appUser.credits_balance,
      });
      return;
    }
  }

  const basePayload = {
    user_id: req.appUser.id,
    profile_id: profile.id,
    report_catalog_id: catalogItem.id,
    user_questions:
      typeof userQuestions === 'string' && userQuestions.trim()
        ? userQuestions.trim().slice(0, 3000)
        : null,
    credits_charged: priceCredits,
    status: 'queued',
    progress_step: `Queued for ${astrologyMode === 'western' ? 'Western' : 'Vedic'} sequential synthesis`,
  };

  const ORDER_INSERT_COLUMNS =
    'id, user_id, profile_id, report_catalog_id, astrology_mode, user_questions, credits_charged, status, progress_step, created_at';
  const ORDER_INSERT_COLUMNS_LEGACY =
    'id, user_id, profile_id, report_catalog_id, user_questions, credits_charged, status, progress_step, created_at';

  let { data: order, error: insertErr } = await supabaseAdmin
    .from('report_orders')
    .insert({ ...basePayload, astrology_mode: astrologyMode })
    .select(ORDER_INSERT_COLUMNS)
    .single();

  if (insertErr) {
    const fallbackInsert = await supabaseAdmin
      .from('report_orders')
      .insert(basePayload)
      .select(ORDER_INSERT_COLUMNS_LEGACY)
      .single();
    order = fallbackInsert.data as typeof order;
    insertErr = fallbackInsert.error;
  }

  if (insertErr || !order) {
    if (priceCredits > 0) {
      await supabaseAdmin.rpc('grant_user_credits', {
        p_user_id: req.appUser.id,
        p_amount: priceCredits,
        p_tx_type: 'refund',
        p_reference_id: catalogItem.id,
        p_description: `Refund: failed to create report order for ${profile.name}`,
      });
    }
    res.status(500).json({ error: 'Failed to create report order' });
    return;
  }

  const origin = `${req.protocol}://${req.get('host')}`;
  enqueueReportOrder(order.id, origin, astrologyMode);

  res.status(201).json({ order: { ...order, astrology_mode: (order as { astrology_mode?: string }).astrology_mode || astrologyMode } });
});

// 3. Poll Detailed Order Status + Live Step Outputs + Final Markdown (supports lightweight ?mode=poll)
router.get('/orders/:id', requireAuth, async (req: AuthenticatedRequest, res) => {
  const supabaseAdmin = getSupabaseAdmin();
  if (!supabaseAdmin || !req.appUser) {
    res.status(503).json({ error: 'Backend unavailable' });
    return;
  }

  const isPollMode = req.query.mode === 'poll';
  const POLL_COLUMNS =
    'id, profile_id, report_catalog_id, astrology_mode, user_questions, credits_charged, status, progress_step, pdf_url, audio_url, linked_conversation_id, error_message, created_at, completed_at';
  const DETAIL_COLUMNS =
    'id, user_id, profile_id, report_catalog_id, astrology_mode, user_questions, credits_charged, status, progress_step, step_outputs_json, final_markdown, pdf_url, audio_url, linked_conversation_id, error_message, created_at, completed_at';
  const orderRes = isPollMode
    ? await supabaseAdmin
        .from('report_orders')
        .select(POLL_COLUMNS)
        .eq('id', req.params.id)
        .eq('user_id', req.appUser.id)
        .maybeSingle()
    : await supabaseAdmin
        .from('report_orders')
        .select(DETAIL_COLUMNS)
        .eq('id', req.params.id)
        .eq('user_id', req.appUser.id)
        .maybeSingle();

  let order: Record<string, unknown> | null =
    (orderRes.data as unknown as Record<string, unknown> | null) || null;

  if (orderRes.error) {
    const FALLBACK_POLL =
      'id, profile_id, report_catalog_id, user_questions, credits_charged, status, progress_step, pdf_url, audio_url, linked_conversation_id, error_message, created_at, completed_at';
    const FALLBACK_DETAIL =
      'id, user_id, profile_id, report_catalog_id, user_questions, credits_charged, status, progress_step, step_outputs_json, final_markdown, pdf_url, audio_url, linked_conversation_id, error_message, created_at, completed_at';
    const fallbackRes = isPollMode
      ? await supabaseAdmin
          .from('report_orders')
          .select(FALLBACK_POLL)
          .eq('id', req.params.id)
          .eq('user_id', req.appUser.id)
          .maybeSingle()
      : await supabaseAdmin
          .from('report_orders')
          .select(FALLBACK_DETAIL)
          .eq('id', req.params.id)
          .eq('user_id', req.appUser.id)
          .maybeSingle();
    order = (fallbackRes.data as unknown as Record<string, unknown> | null) || null;
  }

  if (!order) {
    res.status(404).json({ error: 'Report order not found' });
    return;
  }

  const orderRecord = order as unknown as {
    report_catalog_id: string;
    profile_id: string;
    status: string;
    progress_step: string | null;
    astrology_mode?: string | null;
    step_outputs_json?: unknown[];
  };

  const [{ data: catalogItem }, { data: profile }] = await Promise.all([
    supabaseAdmin
      .from('report_catalog')
      .select('id, name, category, short_description, prompt_chain_json')
      .eq('id', orderRecord.report_catalog_id)
      .maybeSingle(),
    supabaseAdmin
      .from('profiles')
      .select('id, name, birth_date, birth_time, birth_city, birth_country')
      .eq('id', orderRecord.profile_id)
      .maybeSingle(),
  ]);

  const passTitles =
    catalogItem && Array.isArray(catalogItem.prompt_chain_json)
      ? catalogItem.prompt_chain_json.map((s: { title?: string }) => s.title || '')
      : [];

  let completedPasses = 0;
  if (isPollMode) {
    if (orderRecord.status === 'completed' || orderRecord.status === 'generating_pdf') {
      completedPasses = passTitles.length;
    } else if (orderRecord.progress_step && passTitles.length > 0) {
      const idx = passTitles.findIndex((t) => t === orderRecord.progress_step);
      if (idx >= 0) {
        completedPasses = idx;
      } else {
        const match = orderRecord.progress_step.match(/Pass\s+(\d+)/i);
        if (match) {
          completedPasses = Math.max(0, Number(match[1]) - 1);
        }
      }
    }
  } else if (Array.isArray(orderRecord.step_outputs_json)) {
    completedPasses = orderRecord.step_outputs_json.length;
  }

  res.json({
    order: {
      ...(order as unknown as Record<string, unknown>),
      astrology_mode: orderRecord.astrology_mode === 'western' ? 'western' : 'vedic',
      completed_passes: completedPasses,
    },
    reportMeta: catalogItem
      ? {
          id: catalogItem.id,
          name: catalogItem.name,
          category: catalogItem.category,
          short_description: catalogItem.short_description,
          pass_titles: passTitles,
        }
      : null,
    profile: profile || null,
  });
});

// 4. Download Typeset PDF Dossier (from Supabase Storage or cleanly rendered on-demand)
router.get('/orders/:id/pdf', requireAuth, async (req: AuthenticatedRequest, res) => {
  const supabaseAdmin = getSupabaseAdmin();
  if (!supabaseAdmin || !req.appUser) {
    res.status(503).json({ error: 'Backend unavailable' });
    return;
  }

  const { data: order } = await supabaseAdmin
    .from('report_orders')
    .select('id, profile_id, report_catalog_id, astrology_mode, status, final_markdown, created_at, completed_at')
    .eq('id', req.params.id)
    .eq('user_id', req.appUser.id)
    .maybeSingle();

  if (!order) {
    res.status(404).json({ error: 'Report order not found' });
    return;
  }

  if (order.status !== 'completed' || !order.final_markdown) {
    res.status(409).json({ error: 'Report synthesis is not complete yet.' });
    return;
  }

  const [{ data: catalogItem }, { data: profile }] = await Promise.all([
    supabaseAdmin
      .from('report_catalog')
      .select('name, category')
      .eq('id', order.report_catalog_id)
      .maybeSingle(),
    supabaseAdmin
      .from('profiles')
      .select('name, birth_date, birth_time, birth_city, birth_country')
      .eq('id', order.profile_id)
      .maybeSingle(),
  ]);

  const safeFileSlug = (catalogItem?.name || 'cosmic-council-report')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');

  const modeLabel =
    (order as { astrology_mode?: string }).astrology_mode === 'western'
      ? 'Western Astrology (Tropical)'
      : 'Vedic Astrology (Sidereal)';

  // Try Supabase Storage cached binary first
  const storagePath = `${req.appUser.id}/${order.id}.pdf`;
  const { data: fileBlob } = await supabaseAdmin.storage
    .from('reports')
    .download(storagePath);

  let pdfBuffer: Buffer;
  if (fileBlob) {
    const arr = await fileBlob.arrayBuffer();
    pdfBuffer = Buffer.from(arr);
  } else {
    const { generateReportPdfBuffer } = await import('../services/pdfGenerator');
    pdfBuffer = await generateReportPdfBuffer({
      orderId: order.id,
      reportTitle: catalogItem?.name || 'Cosmic Council Deep Research Dossier',
      category: `${catalogItem?.category || 'Dossier'} · ${modeLabel}`,
      profileName: profile?.name || 'Seeker',
      birthSummary: profile
        ? `${profile.birth_date} ${profile.birth_time} · ${profile.birth_city}, ${profile.birth_country}`
        : '',
      generatedAt: order.completed_at || order.created_at,
      finalMarkdown: order.final_markdown,
    });
  }

  res.setHeader('Content-Type', 'application/pdf');
  res.setHeader(
    'Content-Disposition',
    `attachment; filename="${safeFileSlug}.pdf"`
  );
  res.send(pdfBuffer);
});

// 5. List cached web-reader translation editions for a completed report order (lightweight, NO markdown body)
router.get('/orders/:id/translations', requireAuth, async (req: AuthenticatedRequest, res) => {
  const supabaseAdmin = getSupabaseAdmin();
  if (!supabaseAdmin || !req.appUser) {
    res.status(503).json({ error: 'Backend unavailable' });
    return;
  }

  const orderId = String(req.params.id || '').trim();
  const { data: order } = await supabaseAdmin
    .from('report_orders')
    .select('id, user_id')
    .eq('id', orderId)
    .maybeSingle();

  if (!order) {
    res.status(404).json({ error: 'Report order not found' });
    return;
  }
  if (order.user_id !== req.appUser.id) {
    res.status(403).json({ error: 'Forbidden' });
    return;
  }

  const { data: rows, error } = await supabaseAdmin
    .from('report_order_translations')
    .select('language_code, language_name, dir, created_at')
    .eq('report_order_id', orderId)
    .eq('user_id', req.appUser.id)
    .order('created_at', { ascending: true });

  if (error) {
    // Gracefully return empty list if migration 045 has not yet been applied
    res.json({ translations: [], tableAvailable: false });
    return;
  }

  res.json({ translations: rows || [], tableAvailable: true });
});

// 6. Fetch a specific cached translated web-reader edition
router.get(
  '/orders/:id/translations/:languageCode',
  requireAuth,
  async (req: AuthenticatedRequest, res) => {
    const supabaseAdmin = getSupabaseAdmin();
    if (!supabaseAdmin || !req.appUser) {
      res.status(503).json({ error: 'Backend unavailable' });
      return;
    }

    const orderId = String(req.params.id || '').trim();
    const meta = resolveLanguageMeta(String(req.params.languageCode || '').trim());
    if (!meta || meta.code === 'en') {
      res.status(400).json({ error: 'Unsupported target language.' });
      return;
    }

    const { data: order } = await supabaseAdmin
      .from('report_orders')
      .select('id, user_id')
      .eq('id', orderId)
      .maybeSingle();

    if (!order) {
      res.status(404).json({ error: 'Report order not found' });
      return;
    }
    if (order.user_id !== req.appUser.id) {
      res.status(403).json({ error: 'Forbidden' });
      return;
    }

    const { data: cached, error } = await supabaseAdmin
      .from('report_order_translations')
      .select('language_code, language_name, dir, translated_markdown, created_at')
      .eq('report_order_id', orderId)
      .eq('user_id', req.appUser.id)
      .eq('language_code', meta.code)
      .maybeSingle();

    if (error || !cached) {
      res.status(404).json({ error: 'Translation not cached yet.' });
      return;
    }

    res.json({ translation: cached });
  }
);

// 7. Create or retrieve a FREE cached web-reader translation edition (0 credits charged)
router.post('/orders/:id/translations', requireAuth, async (req: AuthenticatedRequest, res) => {
  const supabaseAdmin = getSupabaseAdmin();
  if (!supabaseAdmin || !req.appUser) {
    res.status(503).json({ error: 'Backend unavailable' });
    return;
  }

  const orderId = String(req.params.id || '').trim();
  const body = (req.body || {}) as { languageCode?: string; languageSlug?: string };
  const requestedLang = String(body.languageCode || body.languageSlug || '').trim();
  const meta = resolveLanguageMeta(requestedLang);
  if (!meta || meta.code === 'en') {
    res.status(400).json({ error: 'Please select a supported non-English language.' });
    return;
  }

  // Strictly select explicit columns; verify ownership before loading markdown
  const { data: order } = await supabaseAdmin
    .from('report_orders')
    .select('id, user_id, report_catalog_id, status, final_markdown')
    .eq('id', orderId)
    .maybeSingle();

  if (!order) {
    res.status(404).json({ error: 'Report order not found' });
    return;
  }
  if (order.user_id !== req.appUser.id) {
    res.status(403).json({ error: 'Forbidden' });
    return;
  }
  if (order.status !== 'completed' || !order.final_markdown || !String(order.final_markdown).trim()) {
    res.status(409).json({ error: 'Report is not completed yet.' });
    return;
  }

  // Return permanently cached edition immediately (0 LLM calls, 0 credits)
  const existingRes = await supabaseAdmin
    .from('report_order_translations')
    .select('language_code, language_name, dir, translated_markdown, created_at')
    .eq('report_order_id', orderId)
    .eq('user_id', req.appUser.id)
    .eq('language_code', meta.code)
    .maybeSingle();

  if (!existingRes.error && existingRes.data?.translated_markdown) {
    res.json({ translation: existingRes.data, cached: true, creditsCharged: 0 });
    return;
  }

  if (!(await isOpenRouterConfiguredAsync())) {
    res.status(503).json({ error: 'Translation service is temporarily unavailable.' });
    return;
  }

  const { data: catalogItem } = await supabaseAdmin
    .from('report_catalog')
    .select('name')
    .eq('id', order.report_catalog_id)
    .maybeSingle();

  try {
    const result = await translateReportMarkdown({
      sourceMarkdown: String(order.final_markdown),
      languageSlugOrCode: meta.code,
      reportTitle: catalogItem?.name || null,
    });

    const rowPayload = {
      report_order_id: orderId,
      user_id: req.appUser.id,
      language_code: meta.code,
      language_name: meta.englishName,
      dir: meta.dir,
      translated_markdown: result.translatedMarkdown,
      model_used: result.modelUsed,
    };

    const savedRes = await supabaseAdmin
      .from('report_order_translations')
      .upsert(rowPayload, { onConflict: 'report_order_id,language_code' })
      .select('language_code, language_name, dir, translated_markdown, created_at')
      .single();

    if (savedRes.error || !savedRes.data) {
      // If migration 045 hasn't been applied yet, still return the translated edition without failing silently
      res.json({
        translation: {
          language_code: meta.code,
          language_name: meta.englishName,
          dir: meta.dir,
          translated_markdown: result.translatedMarkdown,
          created_at: new Date().toISOString(),
        },
        cached: false,
        persisted: false,
        creditsCharged: 0,
      });
      return;
    }

    res.status(201).json({
      translation: savedRes.data,
      cached: false,
      persisted: true,
      creditsCharged: 0,
    });
  } catch (err) {
    const msg = err instanceof Error ? err.message : 'Could not prepare this language edition.';
    res.status(502).json({ error: msg });
  }
});

export default router;
