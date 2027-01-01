# Integration Instructions — CosmicCouncil One-Click Product Duplication

**Package:** `cosmiccouncil-feature-integration-v1.0.0.zip`  
**Generated:** `2027-01-01` (UTC)  
**Target Repo:** `middlesun/Cosmic-Chatbot-SAAS` (`cosmiccouncil.pro`)  
**Scope:** One-Click Product Duplication across **Apps** and **Companions / Guides** in Admin (**Instant Clarity** duplication already existed and was verified intact without changes).

> **Excluded by explicit founder request:** The earlier Universal AI Product Authoring Kit (`docs/authoring-kit/` and `docs/cosmiccouncil-authoring-kit-v1.0.0.zip`) is **NOT** included in this archive. Only edited feature source files and this integration guide are packaged.

---

## 1. Archive Contents & Complete File Inventory

| Folder in ZIP | Repository-Relative Path | Change Type | Bytes | Lines | SHA-256 | Merge Strategy |
| :--- | :--- | :--- | ---: | ---: | :--- | :--- |
| `New Files/` | *(none — intentionally empty)* | N/A | 0 | 0 | — | 0 new files created for this feature |
| `Edited Files/` | `server/routes/admin.ts` | Modified | 519,488 | 14,282 | `dcf5862a604444883a83efc233f3a016f6303dd4934dbb0cedf9b3e585906db4` | **Surgical merge** (large shared file) |
| `Edited Files/` | `components/admin/AdminAppsAnalytics.tsx` | Modified | 235,785 | 4,746 | `c8b4f8afc31e77371525c1c6fc4ad914c534d086d555dfcb6537f48d9145f53d` | **Surgical merge** (large shared file) |
| `Edited Files/` | `components/admin/AdminCompanionsManager.tsx` | Modified | 91,886 | 2,146 | `8c5c1f709c7721d46d63c4bb22011cbb39a0da371705e783d99160e4cd43b439` | **Surgical merge** (large shared file) |
| *(root)* | `Integration_Instructions.md` | Package doc | — | — | — | Read only (do not overwrite repo docs) |

- **New repository files:** `0`
- **Edited repository files:** `3`
- **Renamed files:** `0`
- **Deleted files:** `0`
- **Protected Cloudflare infra files touched:** `0` (`wrangler.jsonc`, `wrangler.prep.jsonc`, `worker.ts`, `worker.prep.ts` untouched)
- **New npm dependencies:** `0` (reuses `lucide-react` `^1.74.0` `Copy` icon and existing server helpers)
- **Database migrations:** `0` (reuses existing tables and persistence helpers)
- **Unchanged files, `node_modules`, `dist/`, temp files, and secrets:** Excluded (`0` secret pattern hits across all 3 files)

---

## 2. Verified Pre-Existing Files (Unchanged — NOT Included in ZIP)

Instant Clarity / Consultation Packages already had complete one-click duplication on disk, so no changes were made to these files:

- `server/routes/adminInstantClarity.ts` — `POST /products/:id/duplicate` (route at line `1200`) already clones all editable `ADMIN_PRODUCT_COLUMNS` (including `ci_config_json`, Vedic/Western `traditionMode`, `generationOverrides`, `verificationOverrides`, `specialistModifiers`, `investigativeInstructions`, `verification_config_json`, `deliverables_json`, `intake_schema_json`, `artwork_url`, `model_id`, `prompt_chain_json`, `long_description`, `price_credits`), generates a unique `-copy` slug + `(Copy)` name + new UUID row, and sets `is_active: false`, `is_featured: false`.
- `components/admin/AdminReportsManager.tsx` — sidebar row Duplicate button (around lines `636–645`).
- `components/admin/instantClarity/ProductEditorialEditor.tsx` — editor header Duplicate button (around lines `1637–1648`).

---

## 3. Purpose & Exact Behavior of Changes

### A. Apps Duplication (`server/routes/admin.ts` + `components/admin/AdminAppsAnalytics.tsx`)

- **Endpoint:** `POST /api/admin/apps/items/:slug/duplicate` (mounted inside `router` behind `router.use(requireAuth, requireAdmin)` at line `338`, plus explicit `if (!req.appUser)` 401 guard).
- **Unique slug & naming:**
  - Slug: `${baseSlug.slice(0, 58)}-copy`, then `-copy-2`, `-copy-3`, ... (capped at 64 chars).
  - `title` and `shortTitle`: append ` (Copy)` or ` (Copy N)`.
- **Critical built-in intelligence cloning behavior:**
  - Calls `normalizeAppIntelligenceConfig(cfg.overrides[source.slug]?.intelligence, source.slug)` using **`source.slug`** (NOT `copySlug`).
  - This materializes built-in defaults (for example `wealth-blueprint`'s `direct_ci` + `domain` + `aci_wealth` configuration) and saves them independently under `cfg.overrides[copySlug].intelligence`.
- **Deep-cloned & preserved fields:** `tagline`, `description`, `category`, `template`, `iconKey`, `iconUrl`, `appearance` (normalized deep clone), `requiresProfile`, `cacheScope`, `chatSeedPrompt`, `estimatedRead`, `vedicPrompt`, `westernPrompt`, `systemOverride`, `rules` (deep clone), `inputLabel`, `inputPlaceholder`, `modelId`, and `intelligence` (deep clone).
- **Safe draft / unpublished defaults & excluded state:**
  - Sets `isActive: false`, `popular: false`, `featuredOnHome: false`, `sortOrder: source.sortOrder + 1`.
  - Saves `cfg.overrides[result.app.slug]` with `enabled: false`, `featured_on_home: false`, `model_id`, `icon_url`, `appearance`, `intelligence`.
  - Calls `invalidateMiniAppsRegistryCache()`.
  - Excludes historical usage, runs, analytics, cached responses, and orders (new independent slug).
- **Response:** `201 { saved: true, app: hydratedApp, intelligence: materializedIntel }` with `tradition`, `outputFormat`, `allowUserFormatToggle`, and `creditCost` hydrated onto `hydratedApp`.
- **Admin UI (`AdminAppsAnalytics.tsx`):**
  - Compact `<Copy />` icon button on every sidebar app row (`e.stopPropagation()`).
  - Compact `Duplicate` pill button in the editor header toolbar (alongside Flush Cache / Delete).
  - Opens the newly cloned disabled draft directly in the editor (`editorTab='general'`, `selectedSlug=cloned.slug`, `editorDraft=toEditorDraft(cloned)`) and refreshes list via `loadAllData(period)`.

### B. Companions / Guides Duplication (`server/routes/admin.ts` + `components/admin/AdminCompanionsManager.tsx`)

- **Endpoint:** `POST /api/admin/companions/:slug/duplicate` (mounted inside `router` behind `router.use(requireAuth, requireAdmin)` at line `338`, plus explicit `if (!req.appUser)` 401 guard). **Must be placed BEFORE `PUT /companions/:id` and `DELETE /companions/:id`.**
- **Snapshot source:** Calls `getCompanionV2EditorState(sourceSlug, { fresh: true })` and picks `v2_draft_json` when `has_unpublished_draft && v2_draft_json`, else `v2_published_json`.
- **Sanitization & cloning:** Deep-clones via JSON round-trip and strips unsafe keys with `stripUnsafeJsonKeys`.
- **Unique slug & naming:**
  - Slug: `${baseSlug.slice(0, 58)}_copy`, then `_copy_2`, ... (capped at 64 chars).
  - Name: capped to 80 chars with ` (Copy)` or ` (Copy N)`.
- **Safe hidden / editable defaults & excluded state:**
  - Sets `legacy_id: null`, `is_active: false`, `sort_order: source.sort_order + 1` (clamped `0..99999`), `published_version: 1`, `has_unpublished_draft: false`, `draft_payload_json: null`, `clear_draft: true`.
  - Sets `core_identity_locked: false` both at top level and inside `personality_v2_json` so the duplicate can be immediately renamed/edited and re-locked later.
  - Persists via `upsertAdminCompanion(clonePayload, { isNew: true, skipCoreIdentityCheck: true })`, which preserves `gender_variants`, `temperature`, `monogram_palette`, `tts_voice_profile`, `model_id`, `max_output_tokens`, `chart_access`, `specialization_slugs`, and `personality_v2_json`.
  - Excludes conversation history, user memories, analytics, and version history.
- **Response:** `201 { ok: true, companion: created.companion, ...(newStateRes.ok ? { state: newStateRes.state } : {}) }`.
- **Admin UI (`AdminCompanionsManager.tsx`):**
  - Compact `<Copy />` icon button on every sidebar companion row (`e.stopPropagation()`).
  - Compact `Duplicate` pill button in the editor header toolbar (alongside Reset Default / Delete).
  - Switches `statusFilter` from `'active'` to `'all'` so the hidden copy remains visible, opens the copy directly in the editor via `applyEditorState(data.state)`, and reloads via `loadCompanions(cloned.slug)`.

---

## 4. Merge Instructions (Surgical Merge Recommended)

If your main codebase has **not** changed these 3 files since the AI Studio import snapshot, you may replace them directly from `Edited Files/`. Otherwise, **surgically apply only the hunks below** so unrelated commits in main are preserved.

### 4.1 `server/routes/admin.ts`

Verify these existing imports remain present (no new imports needed):
- `requireAdmin` (line 24), `requireAuth` (line 25)
- `normalizeAppIntelligenceConfig` (line 32), `normalizeExperienceAppearance` (line 37)
- `getAdminCompanionsList` (line 180), `upsertAdminCompanion` (line 185), `getCompanionV2EditorState` (line 197), `stripUnsafeJsonKeys` (line 210)
- `getMiniAppsConfig` (line 234), `savePlatformSetting` (line 246)
- `createDynamicMiniApp` (line 298), `getDynamicMiniAppsAdminCatalog` (line 301), `invalidateMiniAppsRegistryCache` (line 302)

#### Hunk 1 — Insert immediately after `PUT /apps/items/:slug` (lines `12059–12178`, before `router.get('/apps/export', ...)`)

```ts
router.post('/apps/items/:slug/duplicate', async (req: AuthenticatedRequest, res) => {
  if (!req.appUser) {
    res.status(401).json({ error: 'Unauthorized' });
    return;
  }
  const sourceSlug = String(req.params.slug || '').trim();
  if (!sourceSlug) {
    res.status(400).json({ error: 'Source app slug is required.' });
    return;
  }

  const [catalog, cfg] = await Promise.all([
    getDynamicMiniAppsAdminCatalog(),
    getMiniAppsConfig(),
  ]);
  const source = catalog.apps.find((a) => a.slug === sourceSlug);
  if (!source) {
    res.status(404).json({ error: `App "${sourceSlug}" not found.` });
    return;
  }

  const existingSlugs = new Set(catalog.apps.map((a) => a.slug.toLowerCase()));
  const baseSlug =
    source.slug
      .toLowerCase()
      .replace(/[^a-z0-9-]+/g, '-')
      .replace(/^-+|-+$/g, '') || 'app';
  let copySlug = `${baseSlug.slice(0, 58)}-copy`;
  let copyNumber = 1;
  while (existingSlugs.has(copySlug.toLowerCase())) {
    copyNumber += 1;
    const suffix = `-copy-${copyNumber}`;
    copySlug = `${baseSlug.slice(0, Math.max(2, 64 - suffix.length))}${suffix}`;
  }

  const copyLabel = copyNumber > 1 ? ` (Copy ${copyNumber})` : ' (Copy)';
  const baseTitle = String(source.title || 'App').trim();
  const baseShortTitle = String(source.shortTitle || baseTitle).trim();
  const copyTitle = `${baseTitle}${copyLabel}`;
  const copyShortTitle = `${baseShortTitle}${copyLabel}`;

  // Materialize intelligence config against source.slug so built-in defaults
  // (e.g. wealth-blueprint's direct_ci + aci_wealth) are cloned independently.
  const materializedIntel = normalizeAppIntelligenceConfig(
    cfg.overrides[source.slug]?.intelligence,
    source.slug
  );
  const clonedRules = JSON.parse(JSON.stringify(Array.isArray(source.rules) ? source.rules : []));
  const clonedAppearance = source.appearance
    ? normalizeExperienceAppearance(JSON.parse(JSON.stringify(source.appearance)))
    : null;

  const result = await createDynamicMiniApp(
    {
      slug: copySlug,
      title: copyTitle,
      shortTitle: copyShortTitle,
      tagline: source.tagline || '',
      description: source.description || '',
      category: source.category,
      template: source.template,
      iconKey: source.iconKey || 'sparkles',
      iconUrl: source.iconUrl ?? null,
      appearance: clonedAppearance,
      popular: false,
      featuredOnHome: false,
      requiresProfile: source.requiresProfile !== false,
      cacheScope: source.cacheScope,
      chatSeedPrompt: source.chatSeedPrompt || '',
      estimatedRead: source.estimatedRead || '3 min read',
      vedicPrompt: source.vedicPrompt || '',
      westernPrompt: source.westernPrompt || '',
      systemOverride: source.systemOverride || '',
      rules: clonedRules,
      inputLabel: source.inputLabel || '',
      inputPlaceholder: source.inputPlaceholder || '',
      modelId: source.modelId ?? null,
      isActive: false,
      sortOrder: (Number.isFinite(source.sortOrder) ? source.sortOrder : 0) + 1,
    },
    req.appUser.id
  );
  if ('error' in result) {
    res.status(400).json({ error: result.error });
    return;
  }

  const latestCfg = await getMiniAppsConfig();
  const nextConfig = {
    ...latestCfg,
    overrides: {
      ...latestCfg.overrides,
      [result.app.slug]: {
        ...(latestCfg.overrides[result.app.slug] || {}),
        enabled: false,
        featured_on_home: false,
        model_id: result.app.modelId ?? null,
        icon_url: result.app.iconUrl ?? null,
        appearance: clonedAppearance,
        intelligence: JSON.parse(JSON.stringify(materializedIntel)),
      },
    },
  };
  await savePlatformSetting('mini_apps_config', nextConfig, req.appUser.id);
  invalidateMiniAppsRegistryCache();

  const hydratedApp = {
    ...result.app,
    tradition: materializedIntel.tradition,
    outputFormat: materializedIntel.output_format,
    allowUserFormatToggle: materializedIntel.allow_user_format_toggle,
    creditCost: materializedIntel.credit_cost,
  };

  res.status(201).json({
    saved: true,
    app: hydratedApp,
    intelligence: materializedIntel,
  });
});
```

#### Hunk 2 — Insert immediately after `POST /companions` (lines `13279–13370`, before `router.patch('/companions/reorder', ...)`)

```ts
router.post('/companions/:slug/duplicate', async (req: AuthenticatedRequest, res) => {
  if (!req.appUser) {
    res.status(401).json({ error: 'Unauthorized' });
    return;
  }
  const sourceSlug = String(req.params.slug || '').trim();
  if (!sourceSlug) {
    res.status(400).json({ error: 'Source companion slug is required.' });
    return;
  }

  const [sourceStateRes, allCompanions] = await Promise.all([
    getCompanionV2EditorState(sourceSlug, { fresh: true }),
    getAdminCompanionsList(),
  ]);
  if (!sourceStateRes.ok) {
    res.status('status' in sourceStateRes ? sourceStateRes.status : 404).json({
      error: 'error' in sourceStateRes ? sourceStateRes.error : 'Companion not found.',
    });
    return;
  }

  const sourceState = sourceStateRes.state;
  const sourceSnapshotRaw =
    sourceState.has_unpublished_draft && sourceState.v2_draft_json
      ? sourceState.v2_draft_json
      : sourceState.v2_published_json;
  const cloned = stripUnsafeJsonKeys(
    JSON.parse(JSON.stringify(sourceSnapshotRaw || {})) as Record<string, unknown>
  );

  const existingSlugs = new Set(allCompanions.map((c) => c.slug.toLowerCase()));
  const baseSlug =
    String(cloned.slug || sourceState.companion.slug || 'companion')
      .toLowerCase()
      .replace(/[^a-z0-9_-]+/g, '_')
      .replace(/^_+|_+$/g, '') || 'companion';

  let copySlug = `${baseSlug.slice(0, 58)}_copy`;
  let copyNumber = 1;
  while (existingSlugs.has(copySlug.toLowerCase())) {
    copyNumber += 1;
    const suffix = `_copy_${copyNumber}`;
    copySlug = `${baseSlug.slice(0, Math.max(2, 64 - suffix.length))}${suffix}`;
  }

  const suffixLabel = copyNumber > 1 ? ` (Copy ${copyNumber})` : ' (Copy)';
  const baseName = String(cloned.name || sourceState.companion.name || 'Companion').trim();
  const maxBaseLen = Math.max(1, 80 - suffixLabel.length);
  const copyName = `${baseName.slice(0, maxBaseLen).trim()}${suffixLabel}`;

  const rawV2 =
    cloned.personality_v2_json &&
    typeof cloned.personality_v2_json === 'object' &&
    !Array.isArray(cloned.personality_v2_json)
      ? (JSON.parse(JSON.stringify(cloned.personality_v2_json)) as Record<string, unknown>)
      : {};
  rawV2.core_identity_locked = false;

  const clonePayload: Record<string, unknown> = {
    ...cloned,
    slug: copySlug,
    legacy_id: null,
    name: copyName,
    is_active: false,
    sort_order: Math.min(99999, Math.max(0, Number(sourceState.companion.sort_order || 0) + 1)),
    published_version: 1,
    has_unpublished_draft: false,
    draft_payload_json: null,
    clear_draft: true,
    core_identity_locked: false,
    personality_v2_json: rawV2,
  };

  const created = await upsertAdminCompanion(clonePayload, {
    isNew: true,
    skipCoreIdentityCheck: true,
  });
  if (!created.ok || !created.companion) {
    res.status(created.status || 400).json({
      error: created.error || 'Failed to duplicate companion',
    });
    return;
  }

  const newStateRes = await getCompanionV2EditorState(created.companion.slug, { fresh: true });
  res.status(201).json({
    ok: true,
    companion: created.companion,
    ...(newStateRes.ok ? { state: newStateRes.state } : {}),
  });
});
```

---

### 4.2 `components/admin/AdminAppsAnalytics.tsx`

1. **Line 12** — Add `Copy,` to the `lucide-react` import list.
2. **Line 408** — Add state alongside `clearingSlug`:
   ```ts
   const [duplicatingAppSlug, setDuplicatingAppSlug] = useState<string | null>(null);
   ```
3. **Lines 827–859** — Add `handleDuplicateApp` immediately after `handleDeleteApp`:
   ```tsx
  const handleDuplicateApp = async (sourceSlug: string, sourceTitle?: string) => {
    if (!sourceSlug || duplicatingAppSlug) return;
    setDuplicatingAppSlug(sourceSlug);
    setError(null);
    setFeedback(null);
    try {
      const token = await getAccessToken();
      if (!token) throw new Error('Authentication required');
      const res = await fetch(
        `/api/admin/apps/items/${encodeURIComponent(sourceSlug)}/duplicate`,
        {
          method: 'POST',
          headers: { Authorization: `Bearer ${token}` },
        }
      );
      const json = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(json.error || 'Failed to duplicate app');
      const cloned = json.app as AdminMiniAppRecord;
      setIsCreatingNew(false);
      setConfirmDeleteApp(false);
      setEditorTab('general');
      setSelectedSlug(cloned.slug);
      setEditorDraft(toEditorDraft(cloned));
      setFeedback(
        `Duplicated "${sourceTitle || sourceSlug}" as disabled draft "${cloned.title}" (${cloned.slug}). Review and enable when ready.`
      );
      await loadAllData(period);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to duplicate app');
    } finally {
      setDuplicatingAppSlug(null);
    }
  };
   ```
4. **Lines 1769–1781** — Add compact copy button in each sidebar app row immediately before the enable/disable switch:
   ```tsx
                        <button
                          type="button"
                          disabled={duplicatingAppSlug === app.slug}
                          onClick={(e) => {
                            e.stopPropagation();
                            void handleDuplicateApp(app.slug, app.title);
                          }}
                          title="Duplicate as disabled copy"
                          aria-label={`Duplicate ${app.title}`}
                          className="h-7 w-7 rounded-lg border border-[#3D3830]/12 bg-[#FAF7F2] flex items-center justify-center text-[#5C5449] hover:text-[#3D3830] hover:bg-[#EAE3D7] disabled:opacity-45 cursor-pointer"
                        >
                          <Copy className="h-3.5 w-3.5" />
                        </button>
   ```
5. **Lines 1928–1941** — Add compact `Duplicate` pill button in the editor header toolbar immediately before the Delete button:
   ```tsx
                    {!isCreatingNew && selectedApp && (
                      <button
                        type="button"
                        disabled={duplicatingAppSlug === selectedApp.slug}
                        onClick={() => void handleDuplicateApp(selectedApp.slug, selectedApp.title)}
                        title="Clone all settings into a new disabled draft app"
                        className="inline-flex items-center gap-1.5 rounded-full border border-[#3D3830]/15 bg-[#FAF7F2] px-3.5 py-1.5 text-xs font-medium text-[#3D3830] hover:bg-[#EAE3D7] transition-colors cursor-pointer disabled:opacity-50"
                      >
                        <Copy className="h-3.5 w-3.5" />
                        <span>
                          {duplicatingAppSlug === selectedApp.slug ? 'Copying…' : 'Duplicate'}
                        </span>
                      </button>
                    )}
   ```

---

### 4.3 `components/admin/AdminCompanionsManager.tsx`

1. **Line 8** — Add `Copy,` to the `lucide-react` import list.
2. **Line 110** — Add state alongside `resetting`:
   ```ts
   const [duplicatingSlug, setDuplicatingSlug] = useState<string | null>(null);
   ```
3. **Lines 692–726** — Add `handleDuplicateCompanion` immediately after `handleResetToDefault`:
   ```tsx
  const handleDuplicateCompanion = async (sourceSlug: string, sourceName?: string) => {
    if (!sourceSlug || duplicatingSlug) return;
    setDuplicatingSlug(sourceSlug);
    setError(null);
    setFeedback(null);
    try {
      const token = await getAccessToken();
      const res = await fetch(
        `/api/admin/companions/${encodeURIComponent(sourceSlug)}/duplicate`,
        {
          method: 'POST',
          headers: { Authorization: `Bearer ${token}` },
        }
      );
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || 'Failed to duplicate companion');
      const cloned = data.companion as AdminCompanionRecord;
      setManagerView('roster');
      setIsCreating(false);
      setConfirmDelete(false);
      setEditorTab('profile');
      if (data.state) {
        applyEditorState(data.state as CompanionV2EditorState);
      }
      setStatusFilter((prev) => (prev === 'active' ? 'all' : prev));
      setFeedback(
        `Duplicated "${sourceName || sourceSlug}" as hidden copy "${cloned.name}" (${cloned.slug}). Review and enable when ready.`
      );
      await loadCompanions(cloned.slug);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to duplicate companion');
    } finally {
      setDuplicatingSlug(null);
    }
  };
   ```
4. **Lines 1559–1571** — Add compact copy button in each sidebar companion row immediately before the Hide/Activate eye button:
   ```tsx
                        <button
                          type="button"
                          disabled={duplicatingSlug === item.slug}
                          onClick={(e) => {
                            e.stopPropagation();
                            void handleDuplicateCompanion(item.slug, item.name);
                          }}
                          title="Duplicate as hidden copy"
                          aria-label={`Duplicate ${item.name}`}
                          className="p-1.5 rounded-lg border border-[#3D3830]/12 bg-[#FAF7F2] text-[#5C5449] hover:text-[#3D3830] hover:bg-[#EAE3D7] disabled:opacity-45 cursor-pointer"
                        >
                          <Copy className="h-3.5 w-3.5" />
                        </button>
   ```
5. **Lines 1707–1718** — Add compact `Duplicate` pill button in the editor header toolbar immediately before the Delete button:
   ```tsx
                    {!isCreating && draft.slug && (
                      <button
                        type="button"
                        disabled={duplicatingSlug === draft.slug || savingDraft || publishing}
                        onClick={() => void handleDuplicateCompanion(draft.slug, draft.name)}
                        title="Clone all settings into a new hidden companion"
                        className="inline-flex items-center gap-1.5 rounded-full border border-[#3D3830]/15 bg-[#FAF7F2] px-3 py-2 text-xs font-medium text-[#3D3830] hover:bg-[#EAE3D7] disabled:opacity-50 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                      >
                        <Copy className="h-3.5 w-3.5" />
                        <span>{duplicatingSlug === draft.slug ? 'Copying…' : 'Duplicate'}</span>
                      </button>
                    )}
   ```

---

## 5. Known Built-In App Slug-Coupled Limitations (Disclosed Honestly)

`wealth-blueprint` and general prompt/CI-driven Apps duplicate cleanly into 100% independent functional Apps because `intelligence` is materialized from `source.slug` and saved under `copySlug`. However, the following pre-existing runtime behaviors remain coupled to specific built-in slugs elsewhere in the repo (not modified by this package):

- **Custom form UIs / partner loading (`MiniAppRunner.tsx`, `server/routes/apps.ts`):** `love-compatibility`, `birth-chart-matching`, `dream-interpreter`, `affirmations-generator`, `salary-negotiator`, `breakup-clarity`, `relationship-patterns`, `pet-bond`.
- **Custom quiz / domain picker (`server/routes/apps.ts`, `MiniAppRunner.tsx`):** `planet-strength-tester` (`generate_quiz`), `birth-chart-breakdown` (`domainId`/`topicId`).
- **Hardcoded Gochar/data context injectors (`miniAppsCatalog.ts`, `server/routes/apps.ts`):** `current-transits`, `dasha-analysis`, `daily-horoscope`, `weekly-horoscope`, `monthly-horoscope`, `jupiter-opportunities`, `soul-compass`, `cosmic-archetype` (note: duplicated apps with `category: 'daily_timing'` or `cacheScope` ∈ `daily|weekly|monthly` still fetch live transits).
- **Universal bypass (`server/routes/apps.ts`):** `numerology` has a slug check, though `intelligence.tradition === 'universal'` covers duplicates.

Also note a pre-existing Companion caveat (not modified here): `CONSULTANTS_ONLY_MODE = true` hides non-`spiritual_guides` companions publicly; and `sanitizeDraftPayload` drops `gender_variants` on subsequent draft/publish updates even though `duplicate` (via `upsertAdminCompanion`) preserves it on clone creation.

---

## 6. Verification Status & Post-Merge Checklist

**Evidence Tag:** `IMPLEMENTED` / `UNVERIFIED_LIVE` (build & lint checks in the AI Studio sandbox triggered container resets that temporarily unmounted `/app/applet`, so automated `tsc`/`vite build` and live UI verification were **not** completed inside this sandbox).

After merging into the main codebase, the master agent MUST run:

1. `npm run cf:validate` — confirm protected Cloudflare infra files pass.
2. `npm run lint` (`tsc --noEmit`) — verify zero TypeScript errors (specifically check `createDynamicMiniApp` payload compatibility for `appearance`, `iconUrl`, and `rules`, and `hydratedApp` typing in `AdminAppsAnalytics.tsx`).
3. `npm run build` — verify clean production bundle.
4. `npm run ui:validate` (if editing shared UI or reviewing mobile/desktop layouts for the new Duplicate buttons).
5. **Manual Admin smoke test (staging/local):**
   - Duplicate `wealth-blueprint` in Apps → verify copy has `isActive: false`, `popular: false`, `featuredOnHome: false`, unique `-copy` slug, `(Copy)` title, preserved `direct_ci` + `domain` + `aci_wealth` intelligence under the new slug, and editing/deleting the copy leaves `wealth-blueprint` untouched.
   - Duplicate a built-in/custom Companion → verify copy is hidden (`is_active: false`), unlocked (`core_identity_locked: false`), visible in roster (`statusFilter` switched to `'all'`), opens directly in editor with all V2 fields preserved, and deleting the copy leaves the original untouched.
   - Confirm Instant Clarity duplicate button still works as before.
