# CosmicCouncil — Security, Commercial & Operational Issue Registry

> **Purpose:** Single authoritative tracking register for database security hardening, commercial integrity fixes, operational configuration failures, UX defects, and pre-launch verification blockers.
> **Rule:** Distinguish **structural verification** (DB privileges/policies/defaults) from **functional verification** (live negative/positive runtime flows). Never mark an issue fully `RESOLVED` solely from SQL execution or code edits.

**Last Updated:** `2026-12-23`

---

## Live Verification Snapshot (Migrations `051` & `052` Applied)

| Check | Type | Status | Evidence |
| :--- | :--- | :--- | :--- |
| **`V1`** — RPC `EXECUTE` privileges (6 inspected RPCs) | Structural | **`VERIFIED_LIVE`** | All 6 restricted from `anon`/`authenticated`; `service_role` retained |
| **`V2`** — Table write privileges (5 protected tables) | Structural | **`VERIFIED_LIVE`** | Client `INSERT`, `UPDATE`, `DELETE`, `TRUNCATE` revoked; RLS, authenticated `SELECT`, and `service_role` writes retained |
| **`V3`** — Column-level `INSERT`/`UPDATE` grants | Structural | **`PROVISIONAL`** | Executed by operator; exact row output not supplied |
| **`V4`** — `pg_policies` check | Structural | **`VERIFIED_LIVE`** | Exactly 5 owner/participant-scoped `SELECT` policies remain |
| **`V5`** — Column defaults & `handle_new_user()` body | Structural | **`VERIFIED_LIVE`** | `users.credits_balance = 500`, `referrals.reward_credits = 0`, live trigger definition verified |
| **`V6`** — Historical baseline metrics | Structural | **`VERIFIED_LIVE`** | All 7 metrics matched identically pre- and post-migration |
| **Fresh signup flow** | Functional | **`VERIFIED_LIVE`** | `500` credits (`$0.500`), exactly `1` `welcome_bonus` tx totalling `500`, `is_admin = false` |
| **Language preference persistence** | Functional | **`VERIFIED_LIVE`** | Saved language preference updates work |
| **Vedic Adaptive CI Chat + billing deduction** | Functional | **`VERIFIED_LIVE`** | Canonical CI/TI retrieval and wallet deduction work |
| **Negative REST/RPC client tests** (`anon`/`authenticated`) | Functional | **`PENDING_LIVE`** | Direct `PATCH /rest/v1/users`, wallet/snapshot RPC calls, financial table & translation writes not yet reported |
| **Referral-code signup flow** | Functional | **`PENDING_LIVE`** | Verify `referred_by` stored & `referrals.reward_credits = 0` on fresh referral signup |
| **Report translation server flow** | Functional | **`PENDING_LIVE`** | Verify create + cached read via `/api/reports/orders/:id/translations` |

---

## Issue Summary Matrix

| ID | Category | Severity | Status | Launch Blocker? | Target Fix / File |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **`SEC-001`** | Wallet RPC execution privileges | **Critical** | `STRUCTURALLY_VERIFIED_LIVE` *(negative REST test pending)* | **Yes** | `051_lock_wallet_rpcs_and_privileges.sql` |
| **`SEC-002`** | `public.users` privilege escalation | **Critical** | `STRUCTURALLY_VERIFIED_LIVE` *(V3 provisional; negative PATCH pending)* | **Yes** | `051_lock_wallet_rpcs_and_privileges.sql` |
| **`SEC-003`** | Financial tables underlying write privileges | **High** | `STRUCTURALLY_VERIFIED_LIVE` *(V3 provisional; negative write test pending)* | **Yes** | `051_lock_wallet_rpcs_and_privileges.sql` |
| **`SEC-004`** | `report_order_translations` insert ownership | **High** | `STRUCTURALLY_VERIFIED_LIVE` *(functional translation test pending)* | **Yes** | `051_lock_wallet_rpcs_and_privileges.sql` |
| **`SEC-005`** | Natal snapshot RPCs exposed to client roles | **Medium** | `STRUCTURALLY_VERIFIED_LIVE` | **Recommended pre-launch** | `051_lock_wallet_rpcs_and_privileges.sql` |
| **`SEC-006`** | `handle_new_user()` direct client execution | **Medium** | `STRUCTURALLY_VERIFIED_LIVE` *(signup trigger verified functionally)* | **Recommended pre-launch** | `051` & `052` |
| **`SEC-007`** | `handle_new_user()` casts user-controlled `must_change_password` to `boolean` | **Low–Medium** | `OPEN_ASSESSED` | **Recommended hardening** | Future `053` + optional `app_metadata` move |
| **`COM-001`** | Signup welcome balance hardcoded to `5000` | **High** | `VERIFIED_LIVE` *(structural + fresh signup functional)* | Resolved after live check | `052_signup_welcome_and_referral_config.sql` |
| **`COM-002`** | Referral trigger hardcoded to `5000` | **High** | `STRUCTURALLY_VERIFIED_LIVE` *(referral signup test pending)* | **Yes** | `052` + `server/services/referralReward.ts` |
| **`COM-003`** | Non-atomic payment settlement vs wallet grant | **High** | `OPEN_DEFERRED_FOR_PAYMENT_ENABLE` | **Yes (before real payments)** | `server/routes/payments.ts` + future atomic RPC |
| **`COM-004`** | 5-profile cap check-then-insert concurrency race | **Low–Medium** | `OPEN_DEFERRED` | **No** | `server/routes/profiles.ts` + future DB trigger |
| **`COM-005`** | Approved Chat pricing revision (`0.0015` in / `0.025` out) | **High (Commercial)** | `CODE_ALIGNED_DB_UPDATE_REQUIRED` | **Yes (before commercial launch)** | `lib/chatBilling.ts`, `platformSettings.ts`, `AdminPricingPlans.tsx` + live `pricing_config` update |
| **`OPS-001`** | Birth chart API provider & secret mismatch | **Critical (Operational)** | `CODE_HARDENED_SECRET_ACTION_REQUIRED` | **Yes (new charts blocked)** | `profiles.ts`, `adminInstantClarity.ts`, `app.ts`, `worker.ts`, `admin.ts` + Cloudflare secret / provider setting |
| **`UX-001`** | Chat font-size preference ineffective / reverts | **Medium** | `CODE_FIXED_UNVERIFIED_LIVE` | **Recommended pre-launch** | `auth.ts`, `app.ts`, `MessageThread.tsx`, `ChatWorkspace.tsx` |
| **`QA-001`** | Analytical quality: temporal dates, terminology, categorical claims | **Medium–High (Quality)** | `OPEN_TRACKED_SEPARATELY` | **Tracked outside this turn** | Separate analytical QA phase (Master Modifiers untouched) |

---

## Detailed Records

### `SEC-001` — Wallet RPCs Executable by `PUBLIC`, `anon`, and `authenticated`
- **Structural Verification:** `VERIFIED_LIVE` (`V1`). `deduct_user_credits` and `grant_user_credits` restricted from `anon`/`authenticated`; `service_role` retained.
- **Functional Verification:** Wallet deduction confirmed working inside live Vedic Adaptive CI Chat. Negative client-role REST/RPC rejection tests (`401`/`403`/`42501`) remain `PENDING_LIVE`.
- **Target:** `supabase/migrations/051_lock_wallet_rpcs_and_privileges.sql`.

### `SEC-002` — `public.users` Self-Escalation via Unrestricted Column Update
- **Structural Verification:** `VERIFIED_LIVE` (`V2`, `V4`); `V3` column-level privilege query remains `PROVISIONAL` (exact output not supplied).
- **Functional Verification:** Language preference updates via server API confirmed working. Direct client `PATCH /rest/v1/users` negative test remains `PENDING_LIVE`.

### `SEC-003` — Financial Tables Underlying Write Privileges
- **Structural Verification:** `VERIFIED_LIVE` (`V2`, `V4`) on `credit_transactions`, `payment_orders`, `referrals`; `V3` `PROVISIONAL`.
- **Functional Verification:** Direct client `INSERT`/`UPDATE`/`DELETE` rejection tests remain `PENDING_LIVE`.

### `SEC-004` — `report_order_translations` Insert Ownership Policy Gap
- **Structural Verification:** `VERIFIED_LIVE` (`V2`, `V4`); client write policies removed and writes restricted to `service_role`.
- **Functional Verification:** End-to-end translated edition creation & cached read via `/api/reports/orders/:id/translations` remains `PENDING_LIVE`.

### `SEC-005` — Natal Snapshot RPCs Exposed to Client Roles
- **Structural Verification:** `VERIFIED_LIVE` (`V1`). `get_natal_snapshot_slice` and `get_natal_snapshot_lineage_entry` restricted to `service_role`.
- **Functional Verification:** Vedic Adaptive CI Chat canonical CI/TI retrieval confirmed working live.

### `SEC-006` — `handle_new_user()` Direct Client Execute Privilege
- **Structural Verification:** `VERIFIED_LIVE` (`V1`).
- **Functional Verification:** Fresh signup trigger fired normally (`500` credits, `1` ledger row, `is_admin = false`).

### `SEC-007` — `handle_new_user()` Reads User-Controlled `must_change_password` with Direct `::boolean` Cast
- **Severity:** Low–Medium (`OPEN_ASSESSED`)
- **Evidence:** `supabase/migrations/052_signup_welcome_and_referral_config.sql:98` (carried from `001:250` and `003:39`) executes `COALESCE((new.raw_user_meta_data ->> 'must_change_password')::boolean, false)`. `server/middleware/auth.ts:279` also reads `user_metadata?.must_change_password` in the rare bootstrap fallback.
- **Legitimate Workflows:**
  - `server/routes/admin.ts:2742, 2754` (Bulk Old-Client CSV Onboarding) sets `must_change_password: true` via `supabaseAdmin.auth.admin.createUser({ user_metadata: ... })` (and updates `public.users` directly for existing users).
  - `server/app.ts:587, 596` (`POST /api/app/me/password-completed`) clears both `public.users.must_change_password = false` and `user_metadata.must_change_password = false`.
- **Trust Boundary Assessment:**
  - **Privilege escalation:** None — `must_change_password = true` only forces the user themselves to see `SetPasswordModal` (`AppLayout.tsx:670`). `is_admin`, `tier`, and `credits_balance` are never read from `raw_user_meta_data`.
  - **Malformed-input signup DoS (Real Defect):** Any non-boolean string in `raw_user_meta_data.must_change_password` (e.g., `"yes?"`, `"abc"`, `"123"`) triggers Postgres `22P02: invalid input syntax for type boolean` and aborts the entire `auth.users` signup transaction.
- **Recommended Hardening (Future Migration `053`, not executed live):**
  - Immediate minimal SQL fix: `CASE WHEN lower(btrim(COALESCE(new.raw_user_meta_data ->> 'must_change_password', ''))) = 'true' THEN true ELSE false END`.
  - Full trust-boundary hardening: store admin-imposed `must_change_password` in `raw_app_meta_data` (`app_metadata`) instead of user-editable `raw_user_meta_data`, updating `admin.ts:2752`, `app.ts:596`, `auth.ts:279`, and `handle_new_user()`.

### `COM-001` — Signup Welcome Balance Hardcoded to `5000`
- **Structural Verification:** `VERIFIED_LIVE` (`V5`, `V6`).
- **Functional Verification:** `VERIFIED_LIVE` — fresh signup produced `500` credits (`$0.500`), exactly `1` `welcome_bonus` row totalling `500`, and `is_admin = false`.

### `COM-002` — Referral Trigger Hardcoded to `5000`
- **Structural Verification:** `VERIFIED_LIVE` (`V5`: `referrals.reward_credits` default `0`, live trigger reads `pricing_config.referral_reward_credits`). Historical `5000` rows preserved untouched (`V6`).
- **Functional Verification:** Server guard `VERIFIED_OFFLINE`. Fresh signup using a referral code remains `PENDING_LIVE`.

### `COM-003` — Non-Atomic Payment Settlement vs. Wallet Grant
- **Status:** `OPEN_DEFERRED_FOR_PAYMENT_ENABLE` (**Blocker before real payments**)
- **Location:** `server/routes/payments.ts:665–703`. `payment_orders.status = 'succeeded'` and `grant_user_credits` execute in separate calls.

### `COM-004` — 5-Profile Cap Check-Then-Insert Concurrency Race
- **Status:** `OPEN_DEFERRED`
- **Location:** `server/routes/profiles.ts:764–780`. Sequential check + admin exemption work; concurrent requests need a future `BEFORE INSERT` trigger.

### `COM-005` — Approved Chat Pricing Revision (`0.0015` Input / `0.025` Output)
- **Status:** `CODE_ALIGNED_DB_UPDATE_REQUIRED`
- **Verified Code Updates (`VERIFIED_OFFLINE`):**
  - `lib/chatBilling.ts:140–141` fallback weights updated `0.25 -> 0.025` (output) and `0.015 -> 0.0015` (input).
  - `server/services/platformSettings.ts:1323–1324` `DEFAULT_PRICING_CONFIG.chat_billing` updated to `0.025` / `0.0015`.
  - `components/admin/AdminPricingPlans.tsx:542, 567` numeric input `step` fixed (`0.01 -> 0.001`, `0.005 -> 0.0001`) so Admin UI accepts `0.025` and `0.0015` without HTML5 validation snapping.
- **Runtime Precedence Warning:** `getPricingConfig()` calls `normalizeChatBillingWeights(stored?.chat_billing, DEFAULT_PRICING_CONFIG.chat_billing)`. If live `public.platform_settings` (`key = 'pricing_config'`) still contains explicit `0.015` / `0.25`, **DB values override code defaults**. Operator must update live `pricing_config.chat_billing` (via minimal `jsonb_set` SQL or Admin Dashboard) — unrelated pricing fields, caps (`25`/`1500`), multipliers (`1.0`/`2.0`), Instant Clarity prices, wallet packs, welcome balance, referral settings, and profile limits are untouched.
- **Live Turn Verification Math:** `ceil(51,002 × 0.0015 + 1,178 × 0.025) = ceil(76.503 + 29.45) = ceil(105.953) = 106 credits ($0.106)` (previously `1,060 credits / $1.060`).
- **Analytical Integrity:** Zero reductions to CI/TI evidence, prompts, Master Modifiers, or model quality.

### `OPS-001` — Birth Chart API Configuration Failure & Misleading Error Reporting
- **Status:** `CODE_HARDENED_SECRET_ACTION_REQUIRED`
- **Root Cause Confirmed:**
  1. `server/services/dailyTransitsService.ts:330` checks `getActiveAstrologyProviderSync()`, which defaults to `'freeastrologyapi'` on cold Worker isolates and flips to `'freeastroapi'` once `birth_chart_conversion_config` loads from `platform_settings`.
  2. `server/routes/profiles.ts:822, 1403` called `isAstrologyApiConfigured()` **without** awaiting `getBirthChartConversionConfig()`, and **hardcoded** `FREE_ASTROLOGY_API_KEY` in the error text even when `astrology_provider` was set to `'freeastroapi'`!
  3. On warm isolates (where `activeAstrologyProviderSync === 'freeastroapi'`), `isAstrologyApiConfigured()` checked `FREE_ASTRO_API_KEY` (absent on Cloudflare!), returned `false`, and surfaced the misleading error `"FREE_ASTROLOGY_API_KEY not configured yet"`. On cold isolates or compilation, `fetchChartFromApi()` read `astrology_provider === 'freeastroapi'` and threw `"FREE_ASTRO_API_KEY is not configured on the server."`
  4. `worker.ts:110`, `server/app.ts:207`, and `server/routes/admin.ts:584, 11770` only reported a single `freeAstrologyApi` boolean (and `admin.ts` conflated it with `isAstrologyApiConfigured()`).
  5. **Provider Reality:** `Prokerala` is **not** integrated anywhere in the repo (`0` references). `FreeAstrologyAPI` (`FREE_ASTROLOGY_API_KEY`, `json.freeastrologyapi.com`) and `FreeAstroAPI V2` (`FREE_ASTRO_API_KEY`, `api.freeastroapi.com`) are distinct, non-interchangeable providers. Do **not** copy one key into the other's secret.
- **Code Hardening Applied (`VERIFIED_OFFLINE`):**
  - `server/routes/profiles.ts` (`GET /`, `POST /`, `POST /:id/activate`) and `server/routes/adminInstantClarity.ts` now await `getBirthChartConversionConfig()` and report the **exact** active provider and missing secret name.
  - `worker.ts`, `server/app.ts`, and `server/routes/admin.ts` now expose separate `freeAstrologyApi`, `freeAstroApi`, and `astrowayApi` booleans (plus `activeAstrologyProvider` in Admin).
- **Operator Action Required:** Decide whether production should use `freeastrologyapi` (already configured on main Worker; Free Astrology API shows `0/500` used) **or** `freeastroapi` (add `FREE_ASTRO_API_KEY` securely as an encrypted secret on **both** `cosmic-chatbot-saas` and `cosmiccouncil-prep`). Live connectivity tests could not run inside this container because zero astrology API keys are present in this sandbox environment.

### `UX-001` — Chat Font-Size Preference Not Working / Reverting
- **Status:** `CODE_FIXED_UNVERIFIED_LIVE`
- **Root Causes Identified:**
  1. `server/middleware/auth.ts:80, 236` fell back directly from `AUTH_USER_SESSION_COLUMNS` to `AUTH_USER_BASE_COLUMNS` on **any** `42703` missing-column error (note: `chat_numeric_font` is absent from migrations `001–022`). `AUTH_USER_BASE_COLUMNS` retained `default_language` (explaining why language worked!) but **silently dropped `chat_font_size`**!
  2. `server/app.ts:406–536` (`PATCH /api/app/me/preferences`) cascaded through rigid fallbacks that could drop `chat_font_size` on line 522 without targeted single-column pruning.
  3. `components/app/ChatWorkspace.tsx:762` executed `setChatFontSize(appUser.chat_font_size || 'base')`, immediately reverting the UI to `'base'` if `/api/app/me` omitted `chat_font_size`.
  4. `components/app/MessageThread.tsx:974–988, 2381` hardcoded `text-xs` on Markdown tables and `text-[13px]` on the technical breakdown wrapper, ignoring `fontSize`.
- **Code Fixes Applied (`VERIFIED_OFFLINE`):** Bounded `42703` single-column pruning in `auth.ts` and `app.ts` (plus `chat_font_size` kept in `AUTH_USER_BASE_COLUMNS`), guarded state sync in `ChatWorkspace.tsx`, and added `table`/`th` + breakdown scaling in `MessageThread.tsx`.
- **Live Verification Pending:** Change font size (`Compact` / `Balanced` / `Large`) in Chat settings & Account settings, reload page, and confirm both DB persistence and table/prose/breakdown scaling.

### `QA-001` — Analytical Quality Improvements (Tracked Separately)
- **Status:** `OPEN_TRACKED_SEPARATELY`
- **Scope:** Temporal date consistency, terminology calibration, and unsupported categorical predictive conclusions. Master Modifiers intentionally **not** modified in this turn.

---

## Retained Pre-Launch Deployment & Regression Gates

1. **Operator live pricing update (`COM-005`):** Update `platform_settings` (`key = 'pricing_config'`) `chat_billing.input_token_weight = 0.0015`, `output_token_weight = 0.025` (minimal `jsonb_set` preserving all other fields).
2. **Operator astrology provider / secret alignment (`OPS-001`):** Either switch active `birth_chart_conversion_config.astrology_provider` back to `'freeastrologyapi'` OR add real `FREE_ASTRO_API_KEY` secret to both Workers (plus `FREE_ASTROLOGY_API_KEY` on `cosmiccouncil-prep` if using FreeAstrologyAPI for transit prewarming).
3. **Complete live functional negative tests:** Direct `PATCH /rest/v1/users`, wallet/snapshot RPC client rejection, financial table & translation direct write blocks, `V3` column-privilege output archival, fresh referral signup (`reward_credits = 0`), report translation create/read, and `UX-001` font-size persistence test.
4. **Resolve `COM-003` before enabling real payments** (atomic settlement RPC + Dodo live config/6 USD products).
5. **Local TypeScript check (`npx tsc --noEmit`):** Must pass locally before deploy (timed out inside this container earlier).
6. **Recover missing historical migration files (`023–047`)** from canonical GitHub (`middlesun/Cosmic-Chatbot-SAAS`).
