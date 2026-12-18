# Live Administration Configuration Export Guide (Zero Secrets / Zero Customer Data)

From this offline workspace, only **code defaults** are readable. To diff live production Supabase overrides against `chatbot_configuration_complete.json`, use the **existing read-only Admin endpoints** (authenticated as an `is_admin = true` user; never share keys or customer rows):

## 1. Existing Built-In Read-Only Admin Export Endpoints
1. **Full Chatbot Engine, Playbooks, Rules & Birth Chart Config:**
   `GET /api/admin/settings/chatbot/export?scope=all&includeDefaults=1` (`server/routes/admin.ts:7606`)
2. **Runtime Precedence Manifest:**
   `GET /api/admin/chatbot-settings/runtime-manifest` (`server/routes/admin.ts:8118`)
3. **Companions Bulk Export (All Live DB Companions & V2 Overlays):**
   `GET /api/admin/companions/export/bulk` (`server/routes/admin.ts:10261`)
4. **Companions Global Export:**
   `GET /api/admin/companions/export/global` (`server/routes/admin.ts:10295`)
5. **Individual Configs (no secrets):**
   - `GET /api/admin/prompts` (live `system_prompts` overrides)
   - `GET /api/admin/settings/suggestions` (live Follow-up / Deeper Analysis rules & caps)
   - `GET /api/admin/recipes` (live mode recipes)
   - `GET /api/admin/settings/ai` (**note:** strips/masks API key — still double-check before sharing)
   - `GET /api/admin/settings/ai/overrides`
   - `GET /api/admin/companions/specializations`

## 2. Safe Read-Only SQL Check (Supabase SQL Editor — Zero Secrets / Zero Customer Data)
```sql
-- Verify Migration 044 columns exist on profile_analytical_snapshots / profile_temporal_snapshots
SELECT table_name, column_name, data_type
FROM information_schema.columns
WHERE table_schema = 'public'
  AND table_name IN ('profile_analytical_snapshots', 'profile_temporal_snapshots')
ORDER BY table_name, ordinal_position;

-- List customized system_prompts (metadata + length only, or full content for non-secret prompts)
SELECT slug, category, name, is_active, updated_at, length(content) AS chars
FROM public.system_prompts
ORDER BY category, slug;

-- List platform_settings keys (EXCLUDING any secret/key fields)
SELECT key, updated_at FROM public.platform_settings WHERE key NOT ILIKE '%key%' AND key NOT ILIKE '%secret%' ORDER BY key;
```

## 3. What to Avoid Exporting
- Never export `openrouter_api_key_encrypted`, Supabase service keys, Dodo webhook secrets, `users`, `profiles` of real customers, `conversations`, `messages`, or `pipeline_logs` containing user PII.
