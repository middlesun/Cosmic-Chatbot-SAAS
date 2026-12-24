# CosmicCouncil — Security, Commercial & Operational Issue Registry

> **Purpose:** Single authoritative tracking register for database security hardening, commercial integrity fixes, operational configuration failures, UX defects, and pre-launch verification blockers.
> **Rule:** Distinguish **structural verification** (DB privileges/policies/defaults) from **functional verification** (live negative/positive runtime flows). Never mark an issue fully `RESOLVED` solely from SQL execution or code edits.

**Last Updated:** `2026-12-24`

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
| **`COM-004`** | 5-profile cap check-then-insert concurrency race | **Low–Medium** | `OPEN_DEFERRED` | **No** | `server/routes/profiles.ts:775–791` + future DB trigger |
| **`COM-005`** | Approved Chat pricing revision (`0.0015` in / `0.025` out) | **High (Commercial)** | `VERIFIED_LIVE` *(code + live `pricing_config` verified per founder)* | Resolved | `lib/chatBilling.ts`, `platformSettings.ts`, `AdminPricingPlans.tsx` + live `pricing_config` |
| **`COM-006`** | Instant Clarity atomic checkout/refunds, ledger links & `recovery_hold` | **Critical (Financial)** | `IMPLEMENTED_VERIFIED_OFFLINE` *(Migration 053 + isolated PG TX tests `UNVERIFIED_EXTERNAL`)* | **Yes (before live IC orders)** | `053_instant_clarity_durable_execution_and_atomic_finance.sql`, `instantClarityCheckout.ts`, `reportWorker.ts`, `adminInstantClarity.ts`, `reports.ts` |
| **`OPS-001`** | Birth chart API provider & secret mismatch | **Critical (Operational)** | `LIVE_KEY_VERIFIED_CODE_SYNC_GAPS_OPEN` *(`FREE_ASTRO_API_KEY` verified live on both Workers; 3 sync checks remain)* | **Recommended pre-launch** | `profiles.ts:515, 714`, `instantClarityCheckout.ts:1080` |
| **`OPS-002`** | Missing landing-page showcase PNGs & `/favicon.png` | **Low–Medium (Asset)** | `OPEN_DEFERRED` | **Recommended pre-launch** | `components/landing/EditorialShowcaseSections.tsx` (7 `/assets/aistudio/*.png`), `index.html` (`/favicon.png`) |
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
- **Evidence:** `supabase/migrations/052_signup_welcome_and_referral_config.sql:98` (carried from `001:250` and `003:39`) executes `COALESCE((new.raw_user_meta_data ->> 'must_change_password')::boolean, false)`. `server/middleware/auth.ts:315` *(re-verified in Phase 00; previously `:279`)* also reads `user_metadata?.must_change_password` in the rare bootstrap fallback.
- **Legitimate Workflows:**
  - `server/routes/admin.ts:2745, 2757` *(previously `:2742, 2754`)* (Bulk Old-Client CSV Onboarding) sets `must_change_password: true` via `supabaseAdmin.auth.admin.createUser({ user_metadata: ... })` (and updates `public.users` directly for existing users).
  - `server/app.ts:625, 634` *(previously `:587, 596`)* (`POST /api/app/me/password-completed`) clears both `public.users.must_change_password = false` and `user_metadata.must_change_password = false`.
- **Trust Boundary Assessment:**
  - **Privilege escalation:** None — `must_change_password = true` only forces the user themselves to see `SetPasswordModal` (`AppLayout.tsx:670`). `is_admin`, `tier`, and `credits_balance` are never read from `raw_user_meta_data`.
  - **Malformed-input signup DoS (Real Defect):** Any non-boolean string in `raw_user_meta_data.must_change_password` (e.g., `"yes?"`, `"abc"`, `"123"`) triggers Postgres `22P02: invalid input syntax for type boolean` and aborts the entire `auth.users` signup transaction.
- **Recommended Hardening (Future migration outside Phase 01, not executed live):**
  - Immediate minimal SQL fix: `CASE WHEN lower(btrim(COALESCE(new.raw_user_meta_data ->> 'must_change_password', ''))) = 'true' THEN true ELSE false END`.
  - Full trust-boundary hardening: store admin-imposed `must_change_password` in `raw_app_meta_data` (`app_metadata`) instead of user-editable `raw_user_meta_data`, updating `admin.ts`, `app.ts`, `auth.ts`, and `handle_new_user()`.

### `COM-001` — Signup Welcome Balance Hardcoded to `5000`
- **Structural Verification:** `VERIFIED_LIVE` (`V5`, `V6`).
- **Functional Verification:** `VERIFIED_LIVE` — fresh signup produced `500` credits (`$0.500`), exactly `1` `welcome_bonus` row totalling `500`, and `is_admin = false`.

### `COM-002` — Referral Trigger Hardcoded to `5000`
- **Structural Verification:** `VERIFIED_LIVE` (`V5`: `referrals.reward_credits` default `0`, live trigger reads `pricing_config.referral_reward_credits`). Historical `5000` rows preserved untouched (`V6`).
- **Functional Verification:** Server guard `VERIFIED_OFFLINE`. Fresh signup using a referral code remains `PENDING_LIVE`.

### `COM-003` — Non-Atomic Payment Settlement vs. Wallet Grant
- **Status:** `OPEN_DEFERRED_FOR_PAYMENT_ENABLE` (**Blocker before real payments**)
- **Location:** `server/routes/payments.ts:665–703`. `payment_orders.status = 'succeeded'` and `grant_user_credits` execute in separate calls. Outside Phase 01 scope.

### `COM-004` — 5-Profile Cap Check-Then-Insert Concurrency Race
- **Status:** `OPEN_DEFERRED`
- **Location:** `server/routes/profiles.ts:775–791` *(re-verified in Phase 00; previously `:764–780`)*. Sequential check + admin exemption work; concurrent requests need a future `BEFORE INSERT` trigger.

### `COM-005` — Approved Chat Pricing Revision (`0.0015` Input / `0.025` Output)
- **Status:** `VERIFIED_LIVE` *(code + live `pricing_config` updated and functionally verified per founder, 2026-12-23)*
- **Verified Code Updates (`VERIFIED_OFFLINE`):**
  - `lib/chatBilling.ts:140–141` fallback weights updated `0.25 -> 0.025` (output) and `0.015 -> 0.0015` (input).
  - `server/services/platformSettings.ts:1323–1324` `DEFAULT_PRICING_CONFIG.chat_billing` updated to `0.025` / `0.0015`.
  - `components/admin/AdminPricingPlans.tsx:542, 567` numeric input `step` fixed (`0.01 -> 0.001`, `0.005 -> 0.0001`).
- **Live Turn Verification Math:** `ceil(51,002 × 0.0015 + 1,178 × 0.025) = ceil(76.503 + 29.45) = ceil(105.953) = 106 credits ($0.106)` (previously `1,060 credits / $1.060`).
- **Analytical Integrity:** Zero reductions to CI/TI evidence, prompts, Master Modifiers, or model quality.

### `COM-006` — Instant Clarity Non-Atomic Checkout/Refunds, Ledger Links & Recovery Hold (Phase 01)
- **Status:** `IMPLEMENTED_VERIFIED_OFFLINE` *(live SQL apply + genuine isolated PostgreSQL transaction tests `UNVERIFIED_EXTERNAL`)*
- **Deliverables Implemented (`IMPLEMENTED` / `VERIFIED_OFFLINE`):**
  - Added forward-only additive `supabase/migrations/053_instant_clarity_durable_execution_and_atomic_finance.sql` with explicit wallet-ledger links (`charge_tx_id`, `charge_reference_id`, `refund_tx_id`), operator `recovery_hold` columns, durable execution/checkpoint/notification/ETA columns, guarded `report_order_traces` immutability trigger, targeted partial indexes, and `service_role`-only `SECURITY DEFINER` RPCs `public.create_report_orders_atomic` and `public.refund_report_order_atomic`.
  - Wired `server/services/instantClarityCheckout.ts` (and `server/routes/reports.ts`) strictly to `create_report_orders_atomic` with no silent non-atomic fallback; single orders record `credit_transactions.reference_id = report_orders.id`, batches record `batch_id`.
  - Wired `server/workers/reportWorker.ts` and `server/routes/adminInstantClarity.ts` to `refund_report_order_atomic` (blocking `is_test_order` refunds and zero-charge ledger noise) and enforced fail-closed `recovery_hold` checks across `listExpiredLeaseOrders`, `claimOrderLease`, `requeueOrder`, `recoverStaleReportOrdersWithDeps`, `processReportOrderWithDeps`, and `POST /orders/:id/retry`.
- **Mandatory Pre-Production Gates:**
  1. Genuine isolated PostgreSQL transaction testing (atomicity, rollback, concurrency, idempotency, deadlock lock order, `anon`/`authenticated` RPC rejection) — **`UNVERIFIED_EXTERNAL`** (no PostgreSQL/Docker binaries in sandbox).
  2. Read-only preflight check + Migration 053 apply + immediate `recovery_hold = true` on stalled live order `14ce9d8f-3d71-4dc9-905d-b72d83c2c04b` **before** deploying updated Worker/App code.

### `OPS-001` — Birth Chart API Configuration Failure & Remaining Sync Checks
- **Status:** `LIVE_KEY_VERIFIED_CODE_SYNC_GAPS_OPEN`
- **Live Status (per founder):** `FREE_ASTRO_API_KEY` has already been configured on both Cloudflare Workers (`cosmic-chatbot-saas` and `cosmiccouncil-prep`), and chart creation plus canonical Chart Intelligence population are verified live.
- **Newly Discovered Code-Level Weaknesses (`OPEN_DEFERRED`, outside Phase 01):**
  - 3 remaining synchronous `isAstrologyApiConfigured()` calls (without first awaiting `getBirthChartConversionConfig()`):
    - `server/routes/profiles.ts:515`
    - `server/routes/profiles.ts:714`
    - `server/services/instantClarityCheckout.ts:1080` *(now shifted slightly after Phase 01 edits)*
  - On cold Worker isolates before `platform_settings` warms, these sync checks default to `'freeastrologyapi'` rather than the active configured provider. Schedule remediation in a subsequent turn.

### `OPS-002` — Missing Landing-Page Assets & `/favicon.png` (Phase 00 Finding)
- **Status:** `OPEN_DEFERRED` (outside Phase 01 scope)
- **Evidence:**
  - `components/landing/EditorialShowcaseSections.tsx` (lines `47, 63, 69, 75, 91, 97, 103`, imported by `SegmentedPlatformShowcase.tsx`) references 7 `/assets/aistudio/*.png` files absent from `public/` and `lib/supabaseAssets.ts`.
  - `index.html` references `/favicon.png`, which is absent from `public/` (only `public/favicon.svg` exists).
  - Informational note: `tarot cards.json` is absent from disk, with `0` active code imports (`lib/tarotDeck.ts` is self-contained).

### `UX-001` — Chat Font-Size Preference Not Working / Reverting
- **Status:** `CODE_FIXED_UNVERIFIED_LIVE`
- **Root Causes Identified (line refs re-verified in Phase 00):**
  1. `server/middleware/auth.ts:82–83, 265/332` *(previously `:80, 236`)* fell back directly from `AUTH_USER_SESSION_COLUMNS` to `AUTH_USER_BASE_COLUMNS` on any `42703` missing-column error, silently dropping `chat_font_size`.
  2. `server/app.ts:406–536` (`PATCH /api/app/me/preferences`) cascaded through rigid fallbacks that could drop `chat_font_size`.
  3. `components/app/ChatWorkspace.tsx:763–767` *(previously `:762`)* executed `setChatFontSize(appUser.chat_font_size || 'base')`, reverting the UI if omitted.
  4. `components/app/MessageThread.tsx:974–988, 2381` hardcoded `text-xs` on Markdown tables and `text-[13px]` on the technical breakdown wrapper.
- **Code Fixes Applied (`VERIFIED_OFFLINE`):** Bounded `42703` single-column pruning in `auth.ts` and `app.ts`, guarded state sync in `ChatWorkspace.tsx`, and added `table`/`th` + breakdown scaling in `MessageThread.tsx`.
- **Live Verification Pending:** Change font size (`Compact` / `Balanced` / `Large`) in Chat settings & Account settings, reload page, and confirm both DB persistence and table/prose/breakdown scaling.

### `QA-001` — Analytical Quality Improvements (Tracked Separately)
- **Status:** `OPEN_TRACKED_SEPARATELY`
- **Scope:** Temporal date consistency, terminology calibration, and unsupported categorical predictive conclusions. Master Modifiers intentionally **not** modified in this turn.

---

## Retained Pre-Launch Deployment & Regression Gates

1. **Operator live pricing update (`COM-005`):** Resolved live per founder (2026-12-23).
2. **Operator astrology provider / secret alignment (`OPS-001`):** `FREE_ASTRO_API_KEY` verified live on both Workers per founder; 3 remaining synchronous `isAstrologyApiConfigured()` checks queued for follow-up remediation.
3. **Complete live functional negative tests:** Direct `PATCH /rest/v1/users`, wallet/snapshot RPC client rejection, financial table & translation direct write blocks, `V3` column-privilege output archival, fresh referral signup (`reward_credits = 0`), report translation create/read, and `UX-001` font-size persistence test.
4. **Resolve `COM-003` before enabling real payments** (atomic settlement RPC + Dodo live config/6 USD products).
5. **Phase 01 isolated PostgreSQL transaction tests (`COM-006`):** `UNVERIFIED_EXTERNAL` — run atomicity, rollback, concurrency, idempotency, deadlock-safety, and `anon`/`authenticated` RPC permission tests against an isolated PostgreSQL instance before production deploy of Migration 053.
6. **Local full TypeScript check (`npx tsc --noEmit`):** Must pass locally before deploy (OOMs at 2 GB heap limit in this 4 GB container).
7. **Historical migration inventory (updated Phase 00):** Migrations `001–047` and `049–052` are now present on disk in `supabase/migrations/`; `draft_048_instant_clarity_modernization.sql` is in `supabase/migrations/drafts/`; `053_instant_clarity_durable_execution_and_atomic_finance.sql` added in Phase 01 (not yet applied live).
