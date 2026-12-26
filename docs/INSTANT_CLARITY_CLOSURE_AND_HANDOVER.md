# Instant Clarity — Final Development Closure & Continuity Handover

> **Status:** `READY_FOR_CONTROLLED_DEPLOYMENT_PREPARATION` *(NOT deployed; awaiting operator execution of §6)*  
> **Closed At:** `2026-12-25`  
> **Repository / Baseline:** `middlesun/Cosmic-Chatbot-SAAS` — **Primary integration baseline** for independently developed **Landing**, **Companions**, **ChatBot**, and **Chart Intelligence** workstreams *(do NOT merge/import those workstreams during this closure)*.  
> **Strict Evidentiary Rule:** Offline verification NEVER establishes production resolution. Every item below is explicitly classified.  
> **Zero Unauthorized Actions:** No new features, no refactoring, no new migrations, no edits to Migration `057`, no production SQL, no paid API calls, no GitHub pushes, and no Worker deployments were performed during closure.

---

## 01 — Consolidated Development Status Matrix

| Category | Items | Status |
| :--- | :--- | :--- |
| **Verified in Production (`VERIFIED_PRODUCTION`)** | Migrations **`053`–`056`** applied live (per founder); Migration **`057`** applied live (all 7 post-migration DB checks passed per founder); `FREE_ASTRO_API_KEY` live on both Workers (`OPS-001`); `COM-001` signup balance (`500` credits); `COM-005` Chat pricing (`0.0015` in / `0.025` out); `CC-0E751145BFC5` (`$5.00`) & `CC-18FE5FFD0900` (`$15.00`) full linked debit reversals with matching ownership and zero net wallet deduction *(per founder production reconciliation)*. | **Confirmed live** *(see duplicate-refund & Package telemetry caveats below)* |
| **Implemented & Verified Offline (`IMPLEMENTED_VERIFIED_OFFLINE`)** | Queue dispatch fix (`IC-DISP-001`); lifecycle & `/verif/` regex fix (`IC-LIFE-001`); canonical Custom template config (`IC-CAT-001`); immutable collision-safe `consultation_ref` (`IC-REF-001`); verified-debit cancel & 9-arg fenced/auditable refund RPCs (`COM-007`); direct Admin Inspector button & honest unstarted telemetry (`IC-INSP-001`); concise verifier JSON contract, truncation detection & bounded escalation (`IC-VERIF-001`); stage-specific token budgets (`16,384`/`24,576`/`16,384`/`8,192`/`8,192`/`16,384`), adaptive scaling, model-cap clamping, synthesis truncation protection (`SYNTHESIS_OUTPUT_TRUNCATED`), `platformSettings.ts` `report_pass: 16384` fallback, Admin UI clamp updates (`64,000`/`32,768`) & new budget controls; compact PII-free Diagnostic Summary, `Published (Immutable)` vs terminal badges & trailing-period coordinate redaction (`IC-DIAG-001`). | **Offline verified** *(`0` live deploy of updated Workers yet)* |
| **Awaiting Controlled Production Verification (`AWAITING_CONTROLLED_PRODUCTION_VERIFICATION`)** | Both Workers (`worker.ts` + `worker.prep.ts`) deployed with latest Instant Clarity fixes; Admin Global Settings saved with approved budgets; live `REPORT_QUEUE` ingestion/Cron smoke test; controlled Custom consultation end-to-end delivery; controlled Package consultation end-to-end delivery; Diagnostic Summary live inspection; PDF & linked follow-up conversation; dual-chart separation; cancellation & refund live flow; live `128 MB` `workerd` memory check (`OPS-003`); `deepseek/deepseek-v4.1-flash-1017` active OpenRouter provider max completion limit; `UX-001` chat font-size persistence; `SEC-001`–`SEC-004` negative client REST/RPC tests; `COM-002` fresh referral signup test; `MOD-P05-P12` live smoke checks. | **Pending operator rollout (§6)** |
| **Deferred Improvements (`DEFERRED_IMPROVEMENTS`)** | Instant Clarity UI/UX tactical software redesign backlog (§05 — **NOT implemented**); mid-call lease heartbeat timer + `REPORT_LEASE_SECONDS` env override (`IC-OPS-HEARTBEAT`); dynamic OpenRouter `/api/v1/models` cap hydration with TTL caching; optional `clampedByModel` boolean & dynamic ceiling display inside `Diagnostic Summary` `effectiveTokenLimits`; `COM-004` 5-profile cap DB trigger; `SEC-007` `must_change_password` `app_metadata` move; `OPS-001` 3 remaining sync `isAstrologyApiConfigured()` checks; `QA-001` analytical quality tuning; Chart Intelligence operationalisation (`C3`–`C9`, paused strategically). | **Deferred — approved backlog / review required** |
| **Outstanding Defects & External Verification (`OUTSTANDING_DEFECTS_AND_UNVERIFIED_EXTERNAL`)** | Duplicate-refund reconciliation across wallet ledger & `report_orders`; independent telemetry confirmation for Package order `CC-18FE5FFD0900` (`verify_initial_chunk_2`); exact classification of the 11 remaining defects on failed Package order `CC-63A555C1BF46` (no live trace JSON on disk — do not assume all false positives); original 2 historical stuck orders (`9b7c4cbf-01ba-484a-908c-be9ef4db3934` & `14ce9d8f-3d71-4dc9-905d-b72d83c2c04b`) unresolved & untouched; full `tsc --noEmit` in adequately resourced CI/local (`4 GB`/0 swap container previously hung/timed out); genuine isolated PostgreSQL transaction/concurrency testing (`COM-006`/`COM-007`); `COM-003` non-atomic payment settlement (mandatory launch blocker before real payments); `OPS-002` missing 7 `/assets/aistudio/*.png` + `/favicon.png`; `OPS-004-IMG` Supabase Storage image migration check; `CI-MUT-001` paused CI `dedupBuilder` mutation & `tatkalika`/`panchadha` parity gap; remaining stale test assertions (`verifyInstantClarityPhase3.ts:110`, `verifyOperationalFixes.ts:1717`; note `verifyInstantClarityVerificationAndTrace.ts` updated & passing `10/10`). | **Open / unverified external** |

---

## 02 — Authoritative Production Baseline (`2026-12-25`)

- **Database Migrations:**
  - `053`–`056`: **Applied live in production** (per founder).
  - **`057` (`057_instant_clarity_operational_stabilisation.sql`):** **Applied live in production**; all 7 post-migration DB checks passed (per founder).
  - **`058`:** **Reserved exclusively for the separate ChatBot workstream** — do NOT allocate `058` for Instant Clarity.
  - **Current Instant Clarity fixes require ZERO new migrations** and zero edits to Migration `057`.
- **Recent Failed Consultations (Reconciled Live):**
  - **Custom — `CC-0E751145BFC5` (`$5.00`):** Verified full linked debit reversal, matching ownership, zero net wallet deduction. **Root cause established:** repeated verifier truncation at `2,400` tokens (`verify_initial`, `finish_reason = length`, `31,184 in / 2,400 out`).
  - **Package — `CC-18FE5FFD0900` (`$15.00`, *Understanding Your Child & Parenting Journey*):** Verified full linked debit reversal, matching ownership, zero net wallet deduction. **Failure stage confirmed:** `verify_initial_chunk_2`. **Precise truncation telemetry remains to be independently confirmed** from trace/logs.
  - **Duplicate-refund reconciliation:** **Still outstanding** (verify zero duplicate credit reversals across `credit_transactions` and `report_orders` before declaring financial integrity closed).
- **Original Historical Stuck Consultations (UNRESOLVED — Do NOT Auto-Recover or Modify):**
  - `9b7c4cbf-01ba-484a-908c-be9ef4db3934`: `queued`, `$12` (`12,000` units), verified `charge_tx_id: fd35fa1c-71d4-4c4b-aa65-9fce7c10f91f`, `dispatched_at: null`, `recovery_hold: false`.
  - `14ce9d8f-3d71-4dc9-905d-b72d83c2c04b`: `processing`, `$15` (`15,000` units), legacy `charge_tx_id: null`, `recovery_hold: true`, expired lease Dec 24, 2026.
- **Preserved Safety Posture:**
  - Keep `REPORT_RECOVERY_MODE=dry_run` (default) and `REPORT_CRON_RECOVERY_ENABLED=false` (unset/false — note: codebase consumes `REPORT_CRON_RECOVERY_ENABLED`, **not** `REPORT_RECOVERY_ENABLED`).
  - Keep `REPORT_RECOVERY_EXCLUDED_ORDER_IDS` protecting `14ce9d8f-3d71-4dc9-905d-b72d83c2c04b` and existing `recovery_hold` flags intact.

---

## 03 — Final Analytical Execution Architecture

### 3.1 Stage-Specific Output Budgets, Ceilings & Exact Retry Bounds
*(Output token allowances = available analytical capacity, NOT prescribed response length. `targetReportLengthWords` remains strictly separate.)*

| Stage / Scope | Default Start | Adaptive Ceiling | Max Total Calls on Truncation | Exact Default Progression |
| :--- | ---: | ---: | :---: | :--- |
| **Standard Primary Synthesis** (`unified`, single-chart Vedic or Western) | **`16,384`** | **`32,768`** | **2** *(1 initial + 1 retry)* | `16,384 → 24,576` *(fails `SYNTHESIS_OUTPUT_TRUNCATED` if still truncated; never accepts truncated output)* |
| **Comprehensive / `multi_pass` / Dual-Chart Synastry Synthesis** | **`24,576`** | **`32,768`** | **2** *(1 initial + 1 retry)* | `24,576 → 32,768` *(fails `SYNTHESIS_OUTPUT_TRUNCATED`)* |
| **Editorial Final Synthesis** (`steps.length > 1`) | **`16,384`** | **`32,768`** | **2** *(1 initial + 1 retry)* | `16,384 → 24,576` *(fails `SYNTHESIS_OUTPUT_TRUNCATED`)* |
| **Independent Verification** (`verify_initial` / `verify_initial_chunk_*`) | **`8,192`** | **`16,384`** | **2 on truncation** *(up to 3 for transient/malformed)* | `8,192 → 16,384` (or `≥10,240 → 16,384` if chunked/long; **1 call** on `8,192`-capped models; zero identical truncation retries) |
| **AutoCorrect** (`autocorrect_pass_*`) | **`16,384`** | **`32,768`** | **2** *(1 initial + 1 retry)* | `16,384 → 24,576` (or `24,576+ → 32,768` when scaled for long reports; rejects double truncation before re-verification) |
| **Post-Correction Verification** (`verify_post_correction*`) | **`8,192`** | **`16,384`** | **2 on truncation** *(up to 3 for transient/malformed)* | `8,192 → 16,384` (zero identical truncation retries) |

- **Adaptive Scaling:**
  - `computeAdaptiveVerificationMaxTokens()`: uplifts starting verifier allowance (never lowers explicit Admin config) for draft size (`≥8k`/`≥14k` est. tokens), deliverable count (`≥6`/`≥10`), chunking (`chunkCount > 1` → `≥10,240`), large evidence (`≥80k` chars), and defects (`≥3`/`≥6`).
  - `computeAdaptiveAutoCorrectMaxTokens()`: scales from `max(actualDraftCompletionTokens, ceil(draftChars/3.8))` with `max(ceil(src*1.35)+2048, src+4096)` reconstruction headroom (+`1,024` if `defectCount ≥ 4`).
- **Configuration Precedence:** Product override (`generationOverrides.*` / `verificationOverrides.*`) > Global Admin setting (`platform_settings.instant_clarity_global_settings`) > Schema defaults. Explicit Admin values above default adaptive ceilings are honored via `Math.max(STAGE_ADAPTIVE_CEILING, base)`. `postCorrectionMaxOutputTokens` falls back through `verOv.postCorrectionMaxOutputTokens ?? verOv.maxOutputTokens ?? g.post_correction_verification_max_output_tokens ?? g.verification_max_output_tokens`.
- **Model-Cap Enforcement (`clampTokenBudgetToModel`):** Applied last to both start and escalation ceiling. Request uses OpenRouter `max_tokens` **only** (never `max_completion_tokens`).
  - **Catalogue source & limitations:** `KNOWN_MODEL_MAX_OUTPUT_LIMITS` (`lib/instantClaritySchema.ts:291–307`) is a **static, conservative in-repo regex catalogue** (`source: 'known_model_cap'`), **not** dynamically fetched from OpenRouter. Active provider caps (especially `deepseek/deepseek-v4.1-flash-1017` at `32,768`) are **not** verified live. Unknown models return `source: 'unknown_model_unclamped'` and rely on adaptive ceilings + truncation detection.
  - **Diagnostic Summary distinction:** `effectiveTokenLimits` reports **configured (pre-model-clamp)** Admin values alongside `modelOutputCaps`, while each stage's `requestParams.maxTokens` records the **exact clamped value actually sent**. (`clampedByModel` boolean & dynamic ceiling display above `32,768`/`16,384` are not yet surfaced in `effectiveTokenLimits`.)
- **Checkpoint Reuse, Verification, AutoCorrect & Immutability:**
  - Truncated `primary_pass_*` outputs are **never** pushed into `step_outputs_json` (cannot corrupt checkpoints or leak into verification).
  - Valid completed Pass 1 checkpoints still resume straight at verification.
  - Every paid consultation runs deterministic checks + independent LLM verifier; AutoCorrect runs conditionally and **always** triggers renewed independent LLM post-correction verification.
  - `report_order_traces` refuses overwrites once `is_final = true`. `completed`/`cancelled` order guards remain enforced in DB RPCs.
- **Isolation of `report_pass`:** `DEFAULT_AI_SETTINGS.token_limits.report_pass = 16384` is read **only** by `reportWorker.ts:2391` as a bypassed legacy fallback; zero Chat, Companions, Life Portrait, or Utility code paths consume it.

### 3.2 Required Post-Deployment Admin Global Settings
Immediately after deploying both Workers, open **Admin → Instant Clarity → Global Settings** and verify/save (replacing any persisted `2,400` / `4,800` / `8,192` values):
- **Primary Synthesis Max Output Tokens:** `16384`
- **Comprehensive Synthesis Max Tokens:** `24576`
- **Editorial Synthesis Max Tokens:** `16384`
- **Verifier Max Output Tokens:** `8192`
- **Post-Correction Verifier Max Tokens:** `8192`
- **AutoCorrect Max Output Tokens:** `16384`

Also inspect **every active product in Product Editorial Editor** for persisted product-level overrides (`generationOverrides.maxOutputTokens`, `comprehensiveMaxOutputTokens`, `editorialMaxOutputTokens`, `verificationOverrides.maxOutputTokens`, `postCorrectionMaxOutputTokens`, `autoCorrectMaxOutputTokens`) that would supersede these global settings.

---

## 04 — Deferred Operational Improvements & Open Blockers

1. **Mid-call lease heartbeat renewal & safe configurable execution deadlines (`IC-OPS-HEARTBEAT` — NOT implemented):** `DEFAULT_REPORT_LEASE_SECONDS = 180` has no env override and `renewLease()` only fires *between* LLM calls. Keep stage timeouts at defaults (`120s` synthesis, `90s` verify, `120s` AutoCorrect); do **not** raise any timeout above `150,000 ms` until a `REPORT_LEASE_SECONDS` env override or mid-call heartbeat interval is implemented.
2. **Full TypeScript validation (`npm run lint` / `tsc --noEmit`):** Run in CI/local with `NODE_OPTIONS="--max-old-space-size=4096"` (sandbox 4 GB RAM / 0 swap OOMs `tsc`).
3. **Genuine isolated PostgreSQL transaction/concurrency testing:** Verify `create_report_orders_atomic`, `cancel_report_order_atomic`, `refund_report_order_atomic`, `verify_report_order_debit`, lock ordering, `recovery_hold`, stale-worker fencing, and `anon`/`authenticated` RPC rejection (`COM-006` / `COM-007`).
4. **Live Worker resource & model capacity verification:** Confirm `cosmiccouncil-prep` (`5.41 MiB` raw / `1.47 MiB` gz, `2` `node:*` imports via `nodejs_compat`) runs cleanly inside `128 MB` `workerd` (`OPS-003`) and verify real OpenRouter provider completion limit on `deepseek/deepseek-v4.1-flash-1017` (or chosen model).
5. **Duplicate-refund reconciliation:** Audit `credit_transactions` and `report_orders` for any duplicate reversal rows before declaring commercial reconciliation closed.
6. **Independent Package failure telemetry confirmation:** Inspect exact trace/logs for `CC-18FE5FFD0900` (`verify_initial_chunk_2`) to confirm exact `finish_reason`, `maxTokens`, and token usage.
7. **Safe resolution of the 2 historical stuck consultations:** Operator-approved decision required for `9b7c4cbf-01ba-484a-908c-be9ef4db3934` and `14ce9d8f-3d71-4dc9-905d-b72d83c2c04b` (no automatic recovery or mutation).
8. **Pre-existing launch blockers in `SECURITY_AND_COMMERCIAL_ISSUE_REGISTRY.md`:** `COM-003` (mandatory before real payments), `SEC-001`–`SEC-004` negative client tests, `SEC-007`, `COM-002` referral test, `OPS-001` (3 sync checks), `OPS-002` (7 PNGs + `/favicon.png`), `OPS-004-IMG`, `UX-001`, `QA-001`, `CI-MUT-001`.

---

## 05 — Preserved Instant Clarity Design Backlog *(NOT Implemented)*

> Distinguish **approved direction** from **proposals awaiting founder review**. Do NOT start visual redesign until live functional verification (§6) passes and founder authorizes Phase 04/UI work.

- **Approved Product / Experience Requirements:**
  1. **Package & Custom consultation architecture:** Clear dual-entry architecture separating curated Package consultations from open-ended Custom consultations (`custom-consultation-template`).
  2. **Premium order confirmation experience:** Calm, transparent confirmation showing **actual amount charged**, **updated wallet balance**, immutable copyable **`consultation_ref`**, and clear expectations without technical clutter.
  3. **Active consultation tracking & meaningful execution stages:** Truthful 14-phase lifecycle (`lib/instantClarityLifecycle.ts`), clear stage progression with zero fake spinners on undispatched/held orders, and support for **multiple simultaneous consultations**.
  4. **Cancellation, refund & terminal-state experiences:** Clear, reassuring customer-facing states for cancelled, refunded, and failed orders showing refund reference, ledger reassurance, calm recovery/retry guidance, and consistent `consultation_ref` placement.
  5. **Completed consultation reading, PDF access & linked follow-up conversations:** Clean dossier reader, reliable PDF access, and seamless continuation into the linked Chat conversation preserving `chartVersion` and citations.
- **Proposals Awaiting Founder Visual Review:**
  6. **Premium tactical software interface design direction:** Tightened editorial precision aligned with Phase 04 Contemporary Dimensional Minimalism (`#FAF7F2` / `#EFEAE0` / `#FFFFFF` / `#25221E`, warm umber borders, tabular numerals — zero pure `#000000`).
  7. **Compact, searchable package catalogue & contextual inspection:** High-density scannable grid/list with search/category filtering and contextual slide-over/inline detail inspection before checkout.
  8. **Mobile package exploration & bottom-sheet interactions:** Thumb-friendly bottom-sheet package details & configuration designed for >95% mobile usage with zero horizontal overflow at `375px`.
  9. **Refined consultation configuration & checkout:** Streamlined profile/partner selection, clear pricing summary, explicit Custom/Package scope disclosure, and calm CTA hierarchy.
  10. **`Your Analyses` navigation & organisation:** Clear separation of Active, Completed, and Refunded/Cancelled consultations with fast filtering, search by `consultation_ref`, and status badges.
  11. **Responsive desktop & mobile refinement:** Cohesive layout polish across `375px`, tablet, and desktop viewports.

---

## 06 — Controlled Deployment & Live Verification Runbook

> **Operator-only checklist. Do NOT execute automatically.** Keep `REPORT_RECOVERY_MODE=dry_run` and `REPORT_CRON_RECOVERY_ENABLED=false` throughout initial rollout.

1. **Pre-Deployment Validation:** Run `NODE_OPTIONS="--max-old-space-size=4096" npm run lint` (`tsc --noEmit`), `npm run build`, `node scripts/validateCloudflareInfra.mjs`, and `npx tsx scripts/verifyInstantClarityVerifierFixes.ts` in CI/local.  
   *Stop condition:* Any TypeScript error, build failure, infra validation failure, or test failure → **do not push or deploy**.
2. **GitHub Integration:** Reconcile & commit the exact 12 modified files (§7) + this doc on the approved branch/main with zero unrelated workstream merges (Landing, Companions, ChatBot, Chart Intelligence stay separate). Verify `wrangler.jsonc`, `wrangler.prep.jsonc`, `worker.ts`, and `worker.prep.ts` are intact.
3. **Deploy Both Workers:** Deploy **`cosmiccouncil-prep`** (`npx wrangler deploy --config wrangler.prep.jsonc`) **first**, then **`cosmic-chatbot-saas`** (`npm run build && npx wrangler deploy --config wrangler.jsonc`). Confirm `REPORT_QUEUE` and `PREP_QUEUE` bindings, `keep_vars: true`, `REPORT_RECOVERY_MODE=dry_run`, `REPORT_CRON_RECOVERY_ENABLED=false`, and `REPORT_RECOVERY_EXCLUDED_ORDER_IDS` containing `14ce9d8f-3d71-4dc9-905d-b72d83c2c04b`.
   *Stop condition:* Missing binding, cleared runtime variables, or deploy error → **stop and restore vars / roll back version**.
4. **Health & Deployment Verification:** Run `node scripts/verifyDeploymentHealth.mjs https://<site-url>` (all 7 flags `true`) and verify `cosmiccouncil-prep` `/health`. Note: `/api/health` checks env presence only, not upstream API acceptance.
5. **Admin Global Settings & Product Overrides:** Open **Admin → Instant Clarity → Global Settings** and save the 6 values from §3.2 (`16384`, `24576`, `16384`, `8192`, `8192`, `16384`). Open every active product in **Product Editorial Editor** and confirm no unintended legacy override (`2400`/`4800`/`8192`) overrides the new defaults.
6. **Read-Only Financial & Failure-Trace Reconciliation:** Run read-only SQL to: (a) check for **duplicate refunds** across `credit_transactions` and `report_orders`; (b) confirm zero unintended changes to `9b7c4cbf-...` and `14ce9d8f-...`; (c) capture/archive `verify_initial_chunk_2` telemetry for `CC-18FE5FFD0900` if still retained.  
   *Stop condition:* Any duplicate refund detected → **halt live consultation testing and reconcile ledger first**.
7. **Controlled Custom Consultation Test:** Purchase one low-cost Custom consultation (`$5.00`) on a ready prepared profile. Confirm immediate `consultation_ref`, `dispatch_state = 'sent'`, truthful active stage updates, and completion.
   *Stop condition:* Stuck `queued`, `SYNTHESIS_OUTPUT_TRUNCATED`, `VERIFIER_EXECUTION_FAILED`, or `1102` memory crash → **stop, download Diagnostic Summary, verify auto-refund, roll back if severe**.
8. **Controlled Package Consultation Test:** Purchase one curated Package consultation (prefer a chunking-eligible comprehensive package) and confirm completion through `verify_initial*` without truncation failure.
9. **Diagnostic Summary Inspection:** For both test orders, download **Diagnostic Summary** in Admin Inspector and verify: (a) `effectiveTokenLimits` matches §3.2; (b) `modelOutputCaps` matches active model; (c) actual `requestParams.maxTokens` sent per stage; (d) `Published (Immutable)` badge; (e) zero PII/prompt/coordinate leaks; (f) `worker.prep.ts` CPU/memory telemetry clean in Cloudflare dashboard.
10. **Publication, Wallet, PDF & Linked Chat Verification:** Verify single exact debit matching charged amount, accurate updated wallet balance, complete Markdown rendering, valid PDF download, and linked follow-up conversation preserving `chartVersion` & citations.
11. **Dual-Chart, Cancellation & Refund Verification:** On staging/test orders: verify one dual-chart synastry consultation maintains strict Chart A / Chart B separation; verify one undispatched/eligible cancellation performs exact single atomic refund; confirm repeated cancel/refund calls are idempotent (zero duplicate credits).
12. **Safe Resolution of Historical Stuck Orders:** Separately (only after steps 1–11 succeed and with explicit founder sign-off), inspect `9b7c4cbf-01ba-484a-908c-be9ef4db3934` and `14ce9d8f-3d71-4dc9-905d-b72d83c2c04b` and apply the founder-approved individual resolution (manual refund or explicit audited admin action) without enabling blind Cron recovery over legacy rows.

**Rollback / Recovery Guidance:** If any live deployment defect occurs, roll back `cosmic-chatbot-saas` and/or `cosmiccouncil-prep` via **Cloudflare Dashboard → Deployments → Version History → Rollback**. Keep `REPORT_CRON_RECOVERY_ENABLED=false` and `REPORT_RECOVERY_MODE=dry_run`. Note `keep_vars: true` inherits from the *latest uploaded version*, so re-verify variables before pushing any fix.

---

## 07 — Agent Continuity & Integration Manifest

### Authoritative Pre-Read Order for Incoming Agent
1. `/AGENTS.md`
2. `/docs/INSTANT_CLARITY_CLOSURE_AND_HANDOVER.md` *(this file)*
3. `/docs/PROJECT_STATUS.md`
4. `/docs/SECURITY_AND_COMMERCIAL_ISSUE_REGISTRY.md`
5. `/docs/CLOUDFLARE_DEPLOYMENT_AND_RECOVERY.md`
6. `/docs/OPERATIONS_AND_SCALABILITY_MASTER_REFERENCE.md` *(and `/Chart Intelligence Plan/README.md` if touching CI)*

### Exact Cumulative File Manifest *(Production Failure Correction + Analytical Token Capacity Refinement + Closure)*

- **Created (1 doc):**
  - `docs/INSTANT_CLARITY_CLOSURE_AND_HANDOVER.md`
- **Modified (13 files):**
  - `lib/instantClaritySchema.ts`
  - `server/services/instantClarityVerification.ts`
  - `server/workers/reportWorker.ts`
  - `server/services/platformSettings.ts`
  - `server/routes/adminInstantClarity.ts`
  - `components/admin/instantClarity/GlobalSettingsTab.tsx`
  - `components/admin/instantClarity/ProductEditorialEditor.tsx`
  - `components/admin/instantClarity/ReportOrderInspectorView.tsx`
  - `scripts/verifyInstantClarityVerifierFixes.ts`
  - `scripts/verifyInstantClarityPhase1Modernization.ts`
  - `docs/PROJECT_STATUS.md`
  - `docs/SECURITY_AND_COMMERCIAL_ISSUE_REGISTRY.md`
  - `docs/OPERATIONS_AND_SCALABILITY_MASTER_REFERENCE.md` *(cross-reference pointer only)*
- **Deleted:** **None (`0` files).**

*(Earlier Instant Clarity Operational Stabilisation files including `supabase/migrations/057_instant_clarity_operational_stabilisation.sql`, `lib/instantClarityLifecycle.ts`, `server/routes/reports.ts`, `server/services/instantClarityCheckout.ts`, `worker.prep.ts`, and `scripts/verifyInstantClarityStabilisation.ts` remain intact from the prior verified turn.)*

### Shared-File Dependencies & Parallel-Workstream Conflict Risks
- **ChatBot workstream (Migration `058` reserved):** May touch `server/services/platformSettings.ts` (coordinate around `DEFAULT_AI_SETTINGS.token_limits.report_pass: 16384`), `server/routes/admin.ts`, `server/workers/reportWorker.ts`, and `server/routes/chat.ts`.
- **Companions / Landing workstreams:** Low overlap with `components/admin/instantClarity/*`; keep `lib/instantClaritySchema.ts` & `server/routes/adminInstantClarity.ts` untouched during UI merges.
- **Chart Intelligence workstream (PAUSED):** Shares `server/workers/reportWorker.ts` (via `loadConsultationMarkdownBundle` / `AnalyticalToolkitGateway`) and `worker.prep.ts` (hosts both `PREP_QUEUE` and `REPORT_QUEUE` consumers).
- **Protected Infrastructure Files (NEVER delete/truncate/break `keep_vars: true`):** `wrangler.jsonc`, `wrangler.prep.jsonc`, `worker.ts`, `worker.prep.ts`.
- **Migration Numbering:** `001–047`, `049–057` present (`draft_048` in `drafts/`); **`053–057` applied live**; **`058` reserved for ChatBot**. Next Instant Clarity migration (if ever needed) would be **`059+`**.

### Latest Verified Offline Test & Build Results (`2026-12-25`)
- `verifyInstantClarityVerifierFixes.ts`: **12/12 PASS**
- `verifyInstantClarityPhase1Modernization.ts`: **6/6 PASS**
- `verifyInstantClarityPhase2Modernization.ts`: **5/5 PASS**
- `verifyInstantClarityStabilisation.ts`: **17/17 PASS**
- `verifyInstantClarityEndToEnd.ts`: **10/10 PASS**
- `verifyPhase01AtomicFinance.ts`: **10/10 PASS**
- `verifyPhase02DurableExecution.ts`: **10/10 PASS**
- `verifyPhase03Inspector.ts`: **7/7 PASS**
- `verifyPhase07AccountCentre.ts`: **10/10 PASS**
- `node scripts/validateCloudflareInfra.mjs`: **OK**
- `compile_applet` (`vite build`): **Build succeeded**
- Minified `esbuild` (`--platform=node --external:node:* --external:cloudflare:*`):
  - `worker.ts`: **10.01 MiB raw / 2.71 MiB gz**
  - `worker.prep.ts`: **5.41 MiB raw / 1.47 MiB gz**

### Environmental Limitations
- AI Studio container has **`4 GB` RAM / `0` swap** (full `tsc --noEmit` OOMs with `EXIT 134` — must run `NODE_OPTIONS="--max-old-space-size=4096" npm run lint` in CI/local).
- **No `.git` metadata** inside imported workspace (reconcile against canonical GitHub `middlesun/Cosmic-Chatbot-SAAS` tracked file list before committing).
- **No PostgreSQL/Docker binaries** in container (isolated PG TX/concurrency tests remain `UNVERIFIED_EXTERNAL`).
- **`bun.lock`** present on disk (`package-lock.json` absent); `wrangler` CLI not pinned in `package.json`.

### Exact Next Action for Incoming Agent / Operator
Wait for founder authorization, then execute **§06 Controlled Deployment & Live Verification Runbook** (supplemented by §08 controlled production checks) starting at **Step 1 (CI/local full `NODE_OPTIONS="--max-old-space-size=4096" npm run lint` + GitHub reconciliation)** — do **not** start the Instant Clarity visual redesign (§05), modify historical stuck orders, or allocate Migration `058`.

---

## 08 — Final Corrective Closure Addendum (`2026-12-25`)

> **Scope:** Closes the corrective implementation prompted by Package consultation `CC-63A555C1BF46`, Temporal Intelligence restoration, Account Centre Worker routing/resilience, and legacy regression test alignment. Zero architectural expansion, zero DB migrations, zero production SQL, zero paid API calls, zero deployments, and zero GitHub pushes. Protected infra (`wrangler.jsonc`, `wrangler.prep.jsonc`, `worker.ts`, `worker.prep.ts`), `IC-VERIF-001` token budgets, and the §05 visual backlog remain untouched.

### 8.1 Completed Corrections (`IMPLEMENTED_VERIFIED_OFFLINE`)
1. **Multi-Chunk Verification & Global Adjudication (`IC-MULTI-001`):**
   - Partition-scoped verifier instructions, evidence manifest, context/table-header-preserving section splits, claim attribution (`confirmed | contradicted | unresolved | cross_partition_dependent`), cross-partition reconciliation (contradictions never erased by confirmations elsewhere), semantic Jaccard deduplication (`>= 0.62`, preserving max severity), and bounded fail-closed `adjudicate_global` / `adjudicate_post_correction` pass while retaining the single-partition fast path.
   - Added `chunkIndex?: number | null`, customer context delivery to AutoCorrect, contextual guards covering all 27 classical Nakshatras (skipping explicit sign-lord mentions), compound Dasha chronology (`currently in Jupiter MD / Ketu AD`), `<Planet> PD` temporal depth recognition, and internal identifier leak detection.
   - Paid policy `autoCorrectEnabled: true` preserved.
2. **Temporal Intelligence Restoration (`IC-TEMP-001`):**
   - Separated pure natal vs standalone temporal markdown in `domain` mode without duplication or dropping (`chartIntelligenceSnapshotStore.ts`); validates `schemaVersion === 'full_temporal_intelligence.v1'`, `targetDateIso`, and `natalCacheIdentityHash`; live regeneration via `regenerateAndPersistTemporalMarkdown`; explicit `temporalSource`, `temporalRegenerated`, and `temporalUnavailableReason`.
   - Added optional `includeTemporalRequested` in `adaptiveCiConsultation.ts` (Chat/Companions compatible) to distinguish intentionally disabled vs genuinely unavailable temporal snapshots; wired `temporalRequired` (mapping `deliverables` to strings in `reportWorker.ts`), dual-chart independent temporal contexts, and predictive consultation blocking when required Temporal Intelligence is unavailable.
3. **Diagnostic Telemetry & AutoCorrect / Personalisation Continuity (`IC-DIAG-001` update):**
   - Added `'adjudicate'` stage purpose, `adjudicationUsd`, separated `verifierCalls` / `adjudicationCalls` / `autoCorrectCalls`, temporal requested/delivered/regenerated/source telemetry, sanitized `customerContext` in follow-up conversation `orchestration_meta`, and `consultationRef` backfill on `enrichedTrace` and Diagnostic Summary exports.
4. **Account Centre Routing, Table Alignment & Resilient Loading (`ACC-001`):**
   - Registered `'/api/notifications'` and `'/api/account'` in `server/lib/apiRoutesManifest.ts` (fixes Cloudflare Worker `404`s; local `/api/account/summary` now returns `503` without preview Supabase env rather than `404`).
   - Fixed `profile_preparation_jobs` → `profile_preparation_queue` in `server/routes/account.ts:515` (verified against Migrations `030`, `031`, `037`, `038`, `039`).
   - Added explicit `loading | ready | stale | unavailable` states, account-scoped state preservation during transient errors, immediate clearing on sign-out/account switch, bounded retries (max 2 at `800ms`/`1800ms` on transient 5xx/network errors; never on `401`/`403`/`404`), `summaryRef` loop guard in `AccountCentrePage.tsx`, and `'—'` placeholders instead of fabricated `$0.00`/`0` values.

### 8.2 Legacy Regression Alignment & Latest Verified Results (`2026-12-25`)
- **Updated Regression Suite (`scripts/verifyInstantClarityVerificationAndTrace.ts` — `10/10 PASS`):**
  - **Test `4b`:** Renamed to cover Chart A/B header preservation and non-discard adjudication guarantees; Parts 2 & 3 explicitly prove **neither** `adjudicate_global` **nor** `adjudicate_post_correction` can silently discard a genuine `contradicted` claim or a missing required deliverable (`VERIFICATION_DEFECTS_UNRESOLVED`) while keeping paid `autoCorrectEnabled: true` intact.
  - **Tests `5a` & `5b`:** Aligned with incremental live trace persistence (`savedTraces.length >= 1`, exactly one final `isFinal === true` trace at the end, all intermediate traces `isFinal === false`, `consultationRef` starting with `'CC-'`), retaining full secret-redaction (`OPENROUTER_API_KEY` + `Bearer`), untruncated verbatim capture, retention, and failure-refund (`[5000]`) assertions.
- **Additional Verified Offline Suites:**
  - `npx tsx scripts/verifyInstantClarityCorrective.ts`: **`17/17 PASS`**
  - `npx tsx scripts/verifyInstantClarityVerifierFixes.ts`: **`12/12 PASS`**
  - `npx tsx scripts/verifyPhase07AccountCentre.ts`: **`10/10 PASS`**
  - `npx tsx scripts/verifyAdaptiveCi.ts`: **`18/18 PASS`**
  - `node scripts/validateCloudflareInfra.mjs`: **`OK (target=all)`**
  - `esbuild` syntax check (all 11 modified `.ts`/`.tsx` files): **`11/11 SYNTAX_OK`**
- **Build & TypeScript Status:**
  - `NODE_OPTIONS="--max-old-space-size=2560" timeout 120 npm run build` (`validateCloudflareInfra.mjs && vite build`): **`PASS`** (`3,086` modules, `32.87s`, `dist/assets/index-Del25hwm.js` `12,375.94 kB` raw / `2,361.44 kB` gz).
  - Full `npx tsc --noEmit`: **`OUTSTANDING_FOR_CI`** (not re-run inside this `4 GB` / `0` swap container to avoid repeating the prior 15-minute deadline / filesystem hang; run `NODE_OPTIONS="--max-old-space-size=4096" npm run lint` in CI/local before deploy).
- **Local Dev Server Check:** Port `3000` healthy (`/` → `200`, `/api/health` → `200`, `/api/account/summary` → `503` expected without preview Supabase env).

### 8.3 Remaining Limitations & Explicit Caveats
- **Package order `CC-63A555C1BF46` (`63a555c1-bf46-4f71-bd5d-8e1800557e50`, *Understanding Your Child & Parenting Journey*, 29 initial / 11 remaining defects, `$15` refund reconciled):** exact 11 remaining defects remain **individually unclassified** (no retained live trace JSON on disk) — do **not** assume all 11 were partition-induced false positives.
- **Package regression history (`NO_GIT_HISTORY`):** Sandbox lacks `.git` history; exact commit dates for Package regressions cannot be reconstructed beyond repo docs (`CC-18FE5FFD0900`, `CC-0E751145BFC5`, `IC-VERIF-001`).
- **Environment:** `4,096 MB` RAM / `0` swap (no `tsc --noEmit` re-run), no PostgreSQL/Docker binaries (isolated PG TX/concurrency tests remain `UNVERIFIED_EXTERNAL`).
- **Pre-existing items untouched:** `CC-18FE5FFD0900` `verify_initial_chunk_2` telemetry confirmation, duplicate-refund audit, held orders `9b7c4cbf-...` and `14ce9d8f-...`, `COM-003` payment settlement atomicity, `OPS-002`/`OPS-004-IMG`, `IC-OPS-HEARTBEAT`, and §05 visual backlog.

### 8.4 Controlled Production Verification Additions (Supplement to §06)
1. Deploy **both** Workers (`cosmiccouncil-prep` and `cosmic-chatbot-saas`) with zero unrelated workstream merges after CI `tsc --noEmit` passes.
2. Run **1 Custom**, **1 chunking-eligible Package**, and **1 dual-chart synastry** consultation smoke test; inspect Diagnostic Summaries for `adjudicate_global` / `adjudicate_post_correction` telemetry, `verifierCalls`/`adjudicationCalls`/`autoCorrectCalls`/`adjudicationUsd`, `consultationRef`, and temporal requested/delivered/regenerated/source fields.
3. Verify **Account Centre** & **Notifications** live (HTTP `200`, no `404` on `/api/account` or `/api/notifications`, `profile_preparation_queue` query healthy, `'—'` fallback only on real upstream failure).
4. Complete read-only **duplicate-refund audit** and record/archive any accessible traces for `CC-63A555C1BF46` and `CC-18FE5FFD0900` before resolving historical held orders (`9b7c4cbf-...`, `14ce9d8f-...`).

### 8.5 Corrective Closure Cumulative File Manifest
- **Modified code files (11):**
  - `server/services/instantClarityVerification.ts`
  - `server/services/chartIntelligenceSnapshotStore.ts`
  - `server/services/adaptiveCiConsultation.ts`
  - `server/workers/reportWorker.ts`
  - `lib/instantClaritySchema.ts`
  - `server/routes/adminInstantClarity.ts`
  - `server/lib/apiRoutesManifest.ts`
  - `server/routes/account.ts`
  - `components/app/AuthContext.tsx`
  - `components/app/AppLayout.tsx`
  - `components/app/AccountCentrePage.tsx`
- **Created / Updated verification suites (2):**
  - `scripts/verifyInstantClarityCorrective.ts` *(created — `17/17 PASS`)*
  - `scripts/verifyInstantClarityVerificationAndTrace.ts` *(updated Tests `4b`, `5a`, `5b` — `10/10 PASS`)*
- **Updated documentation (3):**
  - `docs/SECURITY_AND_COMMERCIAL_ISSUE_REGISTRY.md`
  - `docs/INSTANT_CLARITY_CLOSURE_AND_HANDOVER.md`
  - `docs/PROJECT_STATUS.md`
- **Deleted:** **None (`0` files).**

---

## 09 — Compact Exception-Based Verification Correction Addendum (`2026-12-25`)

> **Scope:** Minimal compact verification & telemetry fix prompted by Package order `CC-9AA6FB5F6EC3` (`9aa6fb5f-6ec3-446b-8a0b-78e087d50c72`, *Parenthood & Family Expansion*). Zero token-budget increases, zero analytical calculation changes, zero DB migrations, zero production SQL, zero paid API calls, zero deployments, and zero GitHub pushes. Protected infra (`wrangler.jsonc`, `wrangler.prep.jsonc`, `worker.ts`, `worker.prep.ts`) and §05 visual backlog untouched.

### 9.1 Incident Evidence & Limitation (`CC-9AA6FB5F6EC3`)
- Diagnostic Summary confirmed: `reasoningEffort: none`, `disableReasoning: true`, `reasoningTokens: 0`, `completionTokens: 10,240` (attempt 1) and `16,384` (attempt 2), `finishReason: length`, `VERIFIER_EXECUTION_FAILED` / `output_truncated`, full automatic `$15` refund reconciled.
- **Limitation:** Retained raw truncated verifier responses are **absent**, so exhaustive claim enumeration vs provider repetition loop remains unconfirmed from raw output alone.

### 9.2 Implemented Fixes (`IC-COMPACT-001`, `IMPLEMENTED_VERIFIED_OFFLINE`)
1. **Exception-based partition verifier prompt** (`server/services/instantClarityVerification.ts`): Forbids routine `confirmed` enumeration and `rationale`, ALWAYS forces `reportSummaryCapsule: ""` on multi-chunk partition calls, clarifies partition vs global responsibility, preserves Chart A/B + temporal precision, keeps single-partition fast path intact, and states omitted claims are **NOT** confirmed.
2. **Fail-closed overflow bounds without analytical loss:** Added `PARTITION_DEFECT_TARGET = 15`, `PARTITION_CROSS_DEP_TARGET = 20`, `PARTITION_CONFIRM_ANCHOR_TARGET = 10`, `ADJUDICATION_RESOLVED_PREVIEW_CAP = 20`, plus `coverageIncomplete` / `overflowCount` handling that synthesizes a `coverage_gap` **`major`** publication blocker across initial chunks, post-correction chunks, and global adjudication (cannot be overridden by `passed: true`).
3. **Partition-aware truncation retries & compact adjudication serialization:** Added `PARTITION TRUNCATION RECOVERY` / `PARTITION INCOMPLETE JSON RECOVERY` (drops routine `confirmed`, omits `rationale`, forces `reportSummaryCapsule: ""`, removes conflicting `"120-200 words"`), `ADJUDICATION TRUNCATION RECOVERY` / `ADJUDICATION INCOMPLETE JSON RECOVERY`, compact `serializeCompactFindings()` (no `null, 2` pretty-printing bloat), `resolvedCrossPartitionClaims` preview cap of `20` with `(+N additional confirmed anchor(s))` count while preserving 100% of `contradictedClaims`, `unresolvedClaims`, and `defects`, and compact adjudication `OUTPUT DISCIPLINE`.
4. **Verification telemetry accuracy** (`lib/instantClaritySchema.ts`, `server/workers/reportWorker.ts`, `server/routes/adminInstantClarity.ts`): Added `verifierAttempted?: boolean` and `verifierParsed?: boolean`; two truncated verifier calls now report `verificationState: 'failed'`, `verifierRan: true`, `verifierAttempted: true`, `verifierParsed: false` (never `'skipped'`).

### 9.3 Read-Only Prompt Assembly Audit Findings (NOT Modified)
- **Specialist Modifier (`aci_children`):** *Parenthood & Family Expansion* (`049_curated_catalogue_20_replacement.sql:552`) statically configures `"specialistModifiers":["aci_children"]` (no Jev routing runs in `reportWorker.ts`). Missing Specialist provenance in Diagnostic Summary is a **telemetry-only omission** in `EffectiveInstantClarityConfigSources` (`lib/instantClaritySchema.ts:1089–1115`), **not** a prompt-assembly omission. Live `system_prompts` DB row presence for `aci_children` cannot be verified from sandbox (check `report_order_traces.promptComponents` key `'aci_specialist_aci_children'`).
- **AutoCorrect methodology prompts:** AutoCorrect receives editorial rules, mandate, deliverables, customer questions, intake, defects, corrective instructions, full evidence, and draft — it does **not** receive original synthesis methodology prompts (`masterPrompt`, `aci_general`, `aci_children`, `aci_temporal`, `comprehensiveConsultationModifier`, `outputFormatPrompt`). Unchanged pending separate founder decision.

### 9.4 Verification & Build Results (`2026-12-25`)
- `npx tsx scripts/verifyInstantClarityCompactVerification.ts`: **`6/6 PASS`**
- `npx tsx scripts/verifyInstantClarityCorrective.ts`: **`17/17 PASS`**
- `npx tsx scripts/verifyInstantClarityVerificationAndTrace.ts`: **`10/10 PASS`**
- `npx tsx scripts/verifyInstantClarityVerifierFixes.ts`: **`12/12 PASS`**
- `NODE_OPTIONS="--max-old-space-size=2560" timeout 120 npm run build`: **`PASS`** (`validateCloudflareInfra.mjs OK (target=all)`, `vite build` `3,086` modules, `40.60s`, `dist/assets/index-BKBPo0lf.js` `12,376.12 kB` raw / `2,361.49 kB` gz)
- Full `npx tsc --noEmit`: **`OUTSTANDING_FOR_CI`** (`4 GB` / `0` swap container — run `NODE_OPTIONS="--max-old-space-size=4096" npm run lint` in CI/local before deploy).

### 9.5 Compact Verification File Manifest
- **Modified code files (4):**
  - `server/services/instantClarityVerification.ts`
  - `lib/instantClaritySchema.ts`
  - `server/workers/reportWorker.ts`
  - `server/routes/adminInstantClarity.ts`
- **Created regression suite (1):**
  - `scripts/verifyInstantClarityCompactVerification.ts` *(`6/6 PASS`)*
- **Updated documentation (3):**
  - `docs/SECURITY_AND_COMMERCIAL_ISSUE_REGISTRY.md`
  - `docs/INSTANT_CLARITY_CLOSURE_AND_HANDOVER.md`
  - `docs/PROJECT_STATUS.md`
- **Deleted:** **None (`0` files).**

### 9.6 Controlled Deployment Prerequisites
1. Run `NODE_OPTIONS="--max-old-space-size=4096" npm run lint` (`tsc --noEmit`) in CI/local and confirm zero errors.
2. Reconcile exact manifest against canonical GitHub tracked files and deploy **both** Workers (`cosmiccouncil-prep` first, then `cosmic-chatbot-saas`) keeping `REPORT_RECOVERY_MODE=dry_run` and `REPORT_CRON_RECOVERY_ENABLED=false`.
3. Execute controlled **Package** (*Parenthood & Family Expansion*) and **Custom** smoke tests; verify Diagnostic Summaries show clean completion (no `output_truncated`), accurate `verificationState`/`verifierAttempted`/`verifierParsed` telemetry, and `aci_specialist_aci_children` inside `report_order_traces.promptComponents`.

---

## 10 — Final Stabilisation & Completion Addendum (`2026-12-25`)

> **Status:** **`READY_FOR_CONTROLLED_DEPLOYMENT_PREPARATION`** *(offline verified only — NOT live/production confirmed).*  
> **Boundaries Preserved:** Zero DB migrations (`057` applied live; `058` reserved for ChatBot), zero prod SQL, zero prod order mutations (held orders `9b7c4cbf-01ba-484a-908c-be9ef4db3934` and `14ce9d8f-3d71-4dc9-905d-b72d83c2c04b` untouched), zero paid API calls, zero GitHub pushes, zero deployments, zero new npm dependencies. Protected infra files (`wrangler.jsonc`, `wrangler.prep.jsonc`, `worker.ts`, `worker.prep.ts`) untouched. Recovery flags remain `REPORT_RECOVERY_MODE=dry_run` and `REPORT_CRON_RECOVERY_ENABLED=false`. Approved token budgets (`16,384`/`24,576`/`16,384`/`32,768` synthesis; `8,192`/`8,192`/`16,384` verify; `16,384`/`32,768` AutoCorrect; `maxPasses: 1`; `120,000` char budget; `2,200` words target) preserved.

### 10.1 Four Completed Authorisation Areas (§07, §09, §10, §11)
1. **§07 — Verification Completion & Bounded Overflow Recovery (`server/services/instantClarityVerification.ts`):**
   - Added bounded continuation constants (`MAX_OVERFLOW_CONTINUATIONS_PER_CHUNK = 1`, `MAX_OVERFLOW_CONTINUATIONS_PER_ADJ = 1`, `MAX_PARTITION_SUBSPLIT_DEPTH = 1`, `MAX_TOTAL_SUBCHUNKS_PER_PASS = 8`) and `deadlineAtMs` guard (`isPastExecutionDeadline`).
   - Added narrower section-preserving sub-partition repartitioning (`workQueue`) when a multi-section chunk (`>= 2` analytical sections excluding `CHART A/B` banners) suffers unrecovered `output_truncated`.
   - Added one bounded continuation (`${stageName}_cont_1` / `${adjudicateStageName}_cont_1`) when `coverageIncomplete || overflowCount > 0`, preserving all previously reported findings and contradictions; clears overflow **fail-closed ONLY** when the continuation explicitly returns `coverageIncomplete === false && overflowCount === 0`. Parity enforced across `verify_initial`, `verify_post_correction`, and adjudication.
2. **§09 — Intelligent Specialist Master Modifier Selection for Custom Vedic Consultations (`server/workers/reportWorker.ts`):**
   - Reuses `classifyAdaptiveCiRouting` (`server/services/intentRouter.ts`) strictly when `mode === 'vedic' && (catalogItem.is_custom_order_template === true || catalogItem.slug === 'custom-consultation-template') && effectiveConfig.specialistModifiers.length === 0`. Package modifiers are untouched.
   - Added optional `getAdaptiveCiConfig?()` and `routeCustomSpecialists?()` persistence adapter hooks (wired in default Supabase adapter) plus `life_context_json` projection fallback (`REPORT_PROFILE_COLUMNS_NO_LIFE_CONTEXT`) and `is_custom_order_template` on `REPORT_CATALOG_COLUMNS_P2`.
   - Persists/reuses `order.checkpoint_json.customSpecialistRouting` across retries/AutoCorrect and passes `specialistSelectionSource` + `selectedSpecialistSlugs` into follow-up `orchestration_meta`. Tracked internally (`cost.byPurpose.routingUsd`) at **`$0` extra customer debit**.
   - Sets `legacyIntent` using `customRoutingSummary?.legacyIntent === 'TIMING' || effectiveConfig.includeTemporal`.
3. **§10 — Specialist Prompt Resolution Integrity & Diagnostic Summary Provenance (`lib/instantClaritySchema.ts`, `server/workers/reportWorker.ts`):**
   - Added `specialistModifiers?: 'override' | 'custom_routing' | 'none'` to `EffectiveInstantClarityConfigSources`, plus exported `PromptComponentResolutionStatus`, `SpecialistSelectionSource`, `PromptComponentResolutionEntry`, `CustomSpecialistRoutingSummary`, and `ReportOrderPromptResolution`.
   - Recorded compact prompt-body-free `promptResolution` and `cost.byPurpose.routingUsd` on `ReportOrderTrace` and `ReportOrderDiagnosticSummary` (`exclusions` retains `'full_prompts_and_prompt_components'`).
   - Added `inspectPromptRecord` + `shortPromptFingerprint` (preserving legacy `{ found: true, body }` mock compatibility). Fails closed with `REQUIRED_PROMPT_MISSING` (atomic refund + persisted trace, zero generic substitution) whenever a required Specialist or core Vedic prompt is missing, empty, or unavailable. Hoisted `stepOutputs` above `checkpointState` for TDZ-safe failure trace persistence.
4. **§11 — AutoCorrect Analytical Methodology Preservation (`server/services/instantClarityVerification.ts`, `server/workers/reportWorker.ts`):**
   - Passes originally resolved synthesis methodology (`masterPrompt`, `generalModifier`, `specialistModifiers`, `temporalModifier`, `comprehensiveModifier`, `outputFormat`) into `verifyAndAutoCorrectConsultation()` framed explicitly as a **SUBORDINATE PRESERVATION FRAMEWORK** under the independent AutoCorrect mandate.
   - Capped at `MAX_AUTOCORRECT_METHODOLOGY_CHARS = 32_000` (`buildAutoCorrectMethodologyPreservationBlock`). Records `autoCorrectMethodologyDelivered` and `autoCorrectMethodologyKeys` on trace and Diagnostic Summary (zero prompt bodies leaked).

### 10.2 Verification, Build & Bundle Results (`2026-12-25`)
- **Passed Instant Clarity & Platform Suites:**
  - `npx tsx scripts/verifyInstantClarityCompletion.ts`: **`10/10 PASS`** *(§15 scenarios: Package untouched, Custom single/multi-domain + checkpoint reuse, missing/empty specialist fail-closed + refund, AutoCorrect methodology preservation + zero prompt leaks, overflow continuation recovery, fail-closed omitted `coverageIncomplete`, bounded sub-partitioning, adjudication continuation + contradiction preservation, methodology capping)*
  - `npx tsx scripts/verifyInstantClarityCompactVerification.ts`: **`6/6 PASS`** *(Test 6 updated `verifierCalls` `2`→`4` + asserts `verify_initial_chunk_1_sub_1` ran, reflecting legitimate §07 sub-split of multi-section `chunk_1` containing `D1 + D7` before failing closed & refunding `$15`)*
  - `npx tsx scripts/verifyInstantClarityCorrective.ts`: **`17/17 PASS`**
  - `npx tsx scripts/verifyInstantClarityVerificationAndTrace.ts`: **`10/10 PASS`**
  - `npx tsx scripts/verifyInstantClarityVerifierFixes.ts`: **`12/12 PASS`**
  - `npx tsx scripts/verifyInstantClarityStabilisation.ts`: **`17/17 PASS`**
  - `npx tsx scripts/verifyPhase01AtomicFinance.ts`: **`10/10 PASS`**
  - `npx tsx scripts/verifyPhase03Inspector.ts`: **`7/7 PASS`**
  - `npx tsx scripts/verifyPhase07AccountCentre.ts`: **`10/10 PASS`**
  - `npx tsx scripts/verifyAdaptiveCi.ts`: **`18/18 PASS`**
- **Pre-Existing Unrelated Test Failures Observed (NOT caused by §07–§11 changes; NOT masked):**
  - `scripts/verifyInstantClarityEndToEnd.ts` Scenario 4 (Western isolation): failed with `temporal_depth_gap` major defect on Western fixture (`with044Sheet: true` with `timing_windows` deliverable lacking temporal evidence). Scenarios 1–3 passed.
  - `scripts/verifyPhase02DurableExecution.ts` Test 3: `deepStrictEqual` mismatch on `generation_tokens_json` expecting legacy shape without `adjudicationCalls`/`autoCorrectCalls`/`verifierCalls` alongside `verificationCalls`. Tests 1–2 passed.
- **Static Checks, Build & Read-Only Worker Bundles:**
  - Web-purity grep (`lib/instantClaritySchema.ts`, `server/services/instantClarityVerification.ts`, `server/workers/reportWorker.ts`): **`0 node:*` imports OK**
  - `node scripts/validateCloudflareInfra.mjs`: **`[cf:validate] OK (target=all)`**
  - `NODE_OPTIONS="--max-old-space-size=2560" timeout 120 npm run build`: **`PASS`** (`3,086` modules, `38.83s`, `dist/assets/index-DAZYFQNk.js` `12,378.01 kB` raw / `2,362.15 kB` gz)
  - Read-only `esbuild` (`--platform=node --target=es2022 --format=esm --conditions=workerd --external:cloudflare:* --external:node:* --minify`, outputs deleted from `/tmp`): `worker.ts` **`10.07 MiB` raw / `2.73 MiB` gz**; `worker.prep.ts` **`5.48 MiB` raw / `1.49 MiB` gz**.
  - Full `NODE_OPTIONS="--max-old-space-size=4096" npm run lint` (`tsc --noEmit`): **`OUTSTANDING_FOR_CI`** (container has `4.0Gi` RAM / `0B` swap).

### 10.3 Cumulative File Manifest (This Assignment)
- **Modified code/test files (4):**
  - `lib/instantClaritySchema.ts`
  - `server/services/instantClarityVerification.ts`
  - `server/workers/reportWorker.ts`
  - `scripts/verifyInstantClarityCompactVerification.ts`
- **Created test file (1):**
  - `scripts/verifyInstantClarityCompletion.ts` *(`10/10 PASS`)*
- **Updated documentation (3):**
  - `docs/INSTANT_CLARITY_CLOSURE_AND_HANDOVER.md`
  - `docs/PROJECT_STATUS.md`
  - `docs/SECURITY_AND_COMMERCIAL_ISSUE_REGISTRY.md`
- **Deleted:** **None (`0` files).**
- **Protected files untouched:** `wrangler.jsonc`, `wrangler.prep.jsonc`, `worker.ts`, `worker.prep.ts`.

### 10.4 Known Incident Limitations & Controlled Deployment Prerequisites
- `CC-9AA6FB5F6EC3`: raw truncated verifier responses absent; `CC-63A555C1BF46`: 11 remaining defects unclassified (no live trace JSON on disk).
- Run `NODE_OPTIONS="--max-old-space-size=4096" npm run lint` (`tsc --noEmit`) in CI/local prior to deploy (`0` errors required).
- Reconcile manifest against canonical GitHub tracked files; execute isolated PG transaction tests, deploy **both** Workers (`cosmiccouncil-prep` then `cosmic-chatbot-saas`) with `REPORT_RECOVERY_MODE=dry_run` and `REPORT_CRON_RECOVERY_ENABLED=false`, keep held orders (`9b7c4cbf-...`, `14ce9d8f-...`) untouched, and run Package + Custom smoke tests confirming `promptResolution`, `customSpecialistRouting`, `autoCorrectMethodologyDelivered`, clean verifier completion, and zero prompt leakage in Diagnostic Summary.

---

## 11 — Vedic-Exclusive Product Scope & Final Release Closure Addendum (`2026-12-25`)

> **Status:** **`READY_FOR_CONTROLLED_DEPLOYMENT_PREPARATION`** *(offline verified only — NOT live/production confirmed).*  
> **Permanent Product Decision:** **Instant Clarity is exclusively a Vedic / Jyotisha (Sidereal / Lahiri) analytical consultation and report service.** Western astrology remains fully supported in unrelated CosmicCouncil modules (Chat, AI Companions, Dashboard, ChartViewer, BirthChartPage, Apps).  
> **Boundaries Preserved:** Zero DB migrations (`057` applied live; `058` reserved for ChatBot; `0` new migrations), zero prod SQL, zero prod order mutations (held orders `9b7c4cbf-01ba-484a-908c-be9ef4db3934` and `14ce9d8f-3d71-4dc9-905d-b72d83c2c04b` untouched), zero paid API calls, zero GitHub pushes, zero deployments, zero new npm dependencies. Protected infra (`wrangler.jsonc`, `wrangler.prep.jsonc`, `worker.ts`, `worker.prep.ts`) untouched. Recovery flags remain `REPORT_RECOVERY_MODE=dry_run` and `REPORT_CRON_RECOVERY_ENABLED=false`. Approved token budgets (`16,384`/`24,576`/`16,384`/`32,768` synthesis; `8,192`/`8,192`/`16,384` verify; `16,384`/`32,768` AutoCorrect; `maxPasses: 1`; `120,000` char budget; `2,200` words target) preserved.

### 11.1 §01 — Vedic-Exclusive Enforcement Across UI, Catalogue & Server
- **Shared helper (`lib/instantClaritySchema.ts`):** Exported `isWesternReportCatalogConfig(ciConfigRaw)` to identify Western-only catalogue templates (`ci_config_json.traditionMode === 'western'`).
- **Catalogue filtering (`server/routes/instantClarity.ts`, `server/routes/reports.ts`):** Filters Western-only templates out of `GET /api/instant-clarity/catalog`, preview samples, and `GET /api/reports/catalog` (primary & post-seed) **before** DTO serialization (`ci_config_json` remains stripped). Database rows are preserved intact.
- **Checkout & Batch rejection before debit (`server/services/instantClarityCheckout.ts`):** `resolveAstrologyMode` always defaults omitted mode to `'vedic'` (never inherits `actor.defaultAstrologyMode === 'western'`). Both explicit `'western'` requests and Western `ci_config_json` templates fail closed in `prepareOrderItems` with `400 VEDIC_ONLY_REPORT` **before** profile activation, credit debit, or DB insert (applies to single and batch orders).
- **Admin test-order & retry enforcement (`server/routes/adminInstantClarity.ts`):** Rejects `'western'` requests and Western templates on `POST /test-orders` (before activation/insert) and rejects retrying historical `'western'` orders on `POST /orders/:id/retry` (`400 VEDIC_ONLY_REPORT`). Historical inspection/list/trace routes remain intact.
- **Queue & Worker rejection (`server/workers/reportWorker.ts`):** Unfinalized `'western'` orders invoke `processReportOrderWithDeps(..., 'western')`, reject **before** evidence loading or any LLM call (`errorCode: 'VEDIC_ONLY_REPORT'`, atomic refund via `refundOrderOnFailure`), and `ack` with `reason: 'vedic_only_rejected'` (never retry).
- **Customer & Admin UI updates:** Removed Vedic/Western tradition selectors from `UniversalConsultationForm.tsx` (Custom & Package flows), `PackageDetailSheet.tsx`, `ReportsStore.tsx` (header + modal), and forced `astrologyMode: 'vedic'` in `consultationDraftStorage.ts` and submit payloads; restricted new Admin test-order Tradition dropdown in `OrdersDiagnosticsTab.tsx` to `Vedic · Lahiri`. **Preserved** historical `modeTag` on `My Reports` order cards, follow-up chats, PDFs, and financial records.
- **Shared Western capabilities preserved outside Instant Clarity:** Verified intact across `ChatWorkspace.tsx`, `AppDashboardHome.tsx`, `ChartViewer.tsx`, `BirthChartPage.tsx`, `CompanionSetupView.tsx`, `ChatSettingsModal.tsx`, `AppsHub.tsx`, `AccountSettingsModal.tsx`, and `MiniAppRunner.tsx`.

### 11.2 §02 — Advanced Analytical Configurability Preserved
- `ProductEditorialEditor.tsx` kept untouched (retains legacy tradition display for historical DB rows).
- Verified via `verifyInstantClarityCompletion.ts` Test 16 that `resolveEffectiveInstantClarityConfig` preserves `sheetMode` (`micro` / `domain` / `full`), `includeTemporal` (conditional/mandatory), single & dual-chart intelligence, locked inherited `masterPromptSlug` / `generalModifierSlug` / `comprehensiveModifierSlug` / `temporalModifierSlug`, single/multi `specialistModifiers`, `outputFormatSlug`, `executionStrategy` (`unified`, `investigation_and_synthesis`, `multi_pass`), `investigativeInstructions`, deliverables, model/temperature/reasoning/token overrides, and independent verification + AutoCorrect (`autoCorrect.maxOutputTokens`).

### 11.3 §03 — Final Release Check Resolutions
1. **`verifyPhase02DurableExecution.ts` Test 3 (Resolved):** Conclusive root cause was solely an outdated 5-key `deepEqual` assertion on `generation_tokens_json`. Updated expected object to include `verifierCalls: 0, adjudicationCalls: 0, autoCorrectCalls: 0` → **`10/10 PASS`**.
2. **AutoCorrect `32,000`-char methodology cap (Defect Fixed):** Uniform division truncated realistic ~40k–65k stacks silently while reporting `autoCorrectMethodologyDelivered: true`. Raised `MAX_AUTOCORRECT_METHODOLOGY_CHARS` from `32_000` to **`96_000`** with **priority-aware water-filling** (`master_prompt`, `general_modifier`, `specialist:*` tier 1; `temporal_modifier` tier 2; `comprehensive_modifier` tier 3; `output_format` tier 4) and explicit non-silent truncation telemetry (`autoCorrectMethodologyTruncated`, `autoCorrectMethodologyTruncatedKeys`, `autoCorrectMethodologyRawChars`, `autoCorrectMethodologyRenderedChars`) propagated through block header, trace, and Diagnostic Summary (`lib/instantClaritySchema.ts`, `server/services/instantClarityVerification.ts`, `server/workers/reportWorker.ts`).
3. **`verifyInstantClarityEndToEnd.ts` Scenario 4 (Replaced):** Replaced obsolete Western report execution scenario with Vedic-exclusive rejection (`VEDIC_ONLY_REPORT`, `0` sheet loads, `0` prompts, `0` LLM calls) plus preservation check for `western_astrologer` / `AstrologyModeToggle` outside Instant Clarity → **`10/10 PASS`**.
4. **Bounded overflow continuation parity:** Confirmed across `verifyInstantClarityCompletion.ts` (Tests 9–12), `CompactVerification` (`6/6`), and `Corrective` (`17/17`).

### 11.4 Verification, Build & Bundle Results (`2026-12-25`)
- **Offline Regression Suites:**
  - `npx tsx scripts/verifyInstantClarityCompletion.ts`: **`13/13 PASS`** *(includes Test 13 non-silent `96_000` budget + ~55k no-truncation, Test 14 checkout rejection/default, Test 15 queue/worker rejection+refund, Test 16 Admin configurability matrix)*
  - `npx tsx scripts/verifyInstantClarityEndToEnd.ts`: **`10/10 PASS`**
  - `npx tsx scripts/verifyPhase02DurableExecution.ts`: **`10/10 PASS`**
  - `npx tsx scripts/verifyInstantClarityCompactVerification.ts`: **`6/6 PASS`**
  - `npx tsx scripts/verifyInstantClarityCorrective.ts`: **`17/17 PASS`**
  - `npx tsx scripts/verifyInstantClarityVerificationAndTrace.ts`: **`10/10 PASS`**
  - `npx tsx scripts/verifyInstantClarityVerifierFixes.ts`: **`12/12 PASS`**
  - `npx tsx scripts/verifyInstantClarityStabilisation.ts`: **`17/17 PASS`**
  - `npx tsx scripts/verifyPhase01AtomicFinance.ts`: **`10/10 PASS`**
  - `npx tsx scripts/verifyPhase03Inspector.ts`: **`7/7 PASS`**
  - `npx tsx scripts/verifyPhase07AccountCentre.ts`: **`10/10 PASS`**
  - `npx tsx scripts/verifyAdaptiveCi.ts`: **`18/18 PASS`**
- **Static Checks, Build & Read-Only Worker Bundles:**
  - Web-purity grep (`lib/instantClaritySchema.ts`, `server/services/instantClarityVerification.ts`, `server/workers/reportWorker.ts`): **`0 node:*` imports OK**
  - `node scripts/validateCloudflareInfra.mjs`: **`[cf:validate] OK (target=all)`**
  - `NODE_OPTIONS="--max-old-space-size=2560" timeout 120 npm run build`: **`PASS`** (`3,086` modules, `40.31s`, `dist/assets/index-DADnuPLU.js` `12,376.77 kB` raw / `2,361.99 kB` gz)
  - Read-only `esbuild` (`--platform=node --target=es2022 --format=esm --conditions=workerd --external:cloudflare:* --external:node:* --minify`, outputs deleted): `worker.ts` **`10.08 MiB` raw / `2.73 MiB` gz**; `worker.prep.ts` **`5.48 MiB` raw / `1.49 MiB` gz**
  - Full `NODE_OPTIONS="--max-old-space-size=4096" npm run lint` (`tsc --noEmit`): **`OUTSTANDING_FOR_CI`** (container `4.0Gi` RAM / `0B` swap).

### 11.5 Cumulative File Manifest (§11 Assignment)
- **Modified code files (12):**
  - `lib/instantClaritySchema.ts`
  - `server/services/instantClarityCheckout.ts`
  - `server/routes/instantClarity.ts`
  - `server/routes/reports.ts`
  - `server/routes/adminInstantClarity.ts`
  - `server/services/instantClarityVerification.ts`
  - `server/workers/reportWorker.ts`
  - `components/instantClarity/consultationDraftStorage.ts`
  - `components/instantClarity/UniversalConsultationForm.tsx`
  - `components/instantClarity/PackageDetailSheet.tsx`
  - `components/app/ReportsStore.tsx`
  - `components/admin/instantClarity/OrdersDiagnosticsTab.tsx`
- **Modified test files (3):**
  - `scripts/verifyPhase02DurableExecution.ts`
  - `scripts/verifyInstantClarityEndToEnd.ts`
  - `scripts/verifyInstantClarityCompletion.ts`
- **Updated documentation (3):**
  - `docs/INSTANT_CLARITY_CLOSURE_AND_HANDOVER.md`
  - `docs/PROJECT_STATUS.md`
  - `docs/SECURITY_AND_COMMERCIAL_ISSUE_REGISTRY.md`
- **Created / Deleted:** **`0` created, `0` deleted.**
- **Protected files untouched:** `wrangler.jsonc`, `wrangler.prep.jsonc`, `worker.ts`, `worker.prep.ts`.

### 11.6 Known Limitations & Controlled Deployment Prerequisites
- `CC-9AA6FB5F6EC3` raw truncated verifier responses absent; `CC-63A555C1BF46` 11 remaining defects unclassified; live `system_prompts` rows and model caps unverified offline.
- Historical migration `053` SQL retains legacy `western` branch (not modified — applied historical migration); app-layer enforcement blocks any `'western'` payload from reaching the RPC.
- `ProductEditorialEditor.tsx` retains legacy tradition display so historical Western DB rows remain readable/editable; `PackageDetailSheet.tsx` keeps existing optional props to avoid caller churn.
- External launch gates remain open: CI `tsc --noEmit`, `COM-003`, `OPS-002`, `OPS-003`, `UX-001`, isolated PG concurrency tests, duplicate-refund reconciliation, and held orders (`9b7c4cbf-...`, `14ce9d8f-...`) with `REPORT_RECOVERY_MODE=dry_run` and `REPORT_CRON_RECOVERY_ENABLED=false`.

---

## 12 — Central Vedic Intelligence Reliability Register & Current Policy (`2026-12-25`)

> **Pointer Only — Historical Sections 1–11 Preserved Intact.**

- **Authoritative Register:** All analytical reliability tracking, `AC01–AC12` (verification, AutoCorrect, prompt-readiness, Vimshottari `AC09`, and modifier-registry `AC12` issues), the AutoCorrect research trail, remediation hierarchy, and post-launch optimisation roadmap are consolidated in **[`/docs/VEDIC_INTELLIGENCE_RELIABILITY_REGISTER.md`](/docs/VEDIC_INTELLIGENCE_RELIABILITY_REGISTER.md)**.
- **Current Instant Clarity Posture (`IMPLEMENTED_VERIFIED_OFFLINE` / `UNVERIFIED_LIVE`):**
  - Default verification mode is temporarily **`deterministic_only`** (Essential Integrity Gate + bounded 1-retry synthesis) — **not** comprehensive factual verification.
  - **`full_llm_verify_autocorrect`** (`server/services/instantClarityVerification.ts`) remains **100% preserved and executable** (inactive by default pending saved-draft benchmark sign-off).
  - Phase 2 **pre-purchase prompt readiness gate** (`400 REQUIRED_PROMPT_MISSING` before activation/debit/insert) and concise Admin readiness badges are implemented offline (`UNVERIFIED_LIVE` until deployed and live `public.system_prompts` rows are audited).
- **Original 76-Entry Register Preserved (`76/76` Verbatim):** `/public/assets/aistudio/CosmicCouncil_Recurring_Error_Register_d4d905fd_d4d905fd.md` is inserted verbatim into Section 3 of `/docs/VEDIC_INTELLIGENCE_RELIABILITY_REGISTER.md` (`T01–T23` [23], `P01–P11` [11], `I01–I15` [15], `D01–D11` [11], `C01–C09` [9], `E01–E07` [7], Shadbala reconciliation table, and Sections 7–9), alongside `AC01–AC12` (`12/12`).
- **Phase 4 Offline Verification Summary (`2026-12-25`):**
  - **12/12 regression suites PASS:** `verifyInstantClarityCompletion` (`19/19`, incl. Scenarios `17–22`), `EndToEnd` (`10/10`), `CompactVerification` (`6/6`), `Corrective` (`17/17`), `VerificationAndTrace` (`10/10`, fixture opt-in to `full_llm_verify_autocorrect`), `VerifierFixes` (`12/12`), `Stabilisation` (`17/17`), `Phase01` (`10/10`), `Phase02` (`10/10`, fixture opt-in to `full_llm_verify_autocorrect`), `Phase03` (`7/7`), `Phase07` (`10/10`), `AdaptiveCi` (`18/18`).
  - **Infra, build, web-purity & bundle checks:** `cf:validate` `OK (target=all)`; `npm run build` **`PASS` (`3,086` modules, `36.64s`)**; `esbuild` `worker.ts` `10.09 MiB` raw / `2.74 MiB` gz, `worker.prep.ts` `5.49 MiB` raw / `1.50 MiB` gz; web-purity `0` matches in `instantClaritySchema.ts`, `instantClarityVerification.ts`, `reportWorker.ts` (`1` pre-existing `import crypto from 'node:crypto'` in `instantClarityCheckout.ts:15`).
  - **CI gate:** `NODE_OPTIONS="--max-old-space-size=4096" npm run lint` (`tsc --noEmit`) remains `OUTSTANDING_FOR_CI` (4 GB container).

---

## 13 — Final Audit Corrections & Closure (`2026-12-25`)

> **Status:** **`READY_FOR_CONTROLLED_DEPLOYMENT_PREPARATION`** *(offline verified only — `UNVERIFIED_LIVE`).*  
> **Scope:** Narrow corrective pass closing all accepted audit items without reopening architecture, introducing new subsystems, or modifying protected files/prompts/DB.

### 13.1 Corrections Implemented
1. **Comprehensive Consultation Modifier Requiredness Parity (`server/workers/reportWorker.ts`):** `comprehensive_modifier` is now `required: Boolean(effectiveConfig.comprehensiveModifierSlug?.trim())` and included in `hasFailedRequiredCore`, matching `instantClarityCheckout.ts`. Default remains `aci_comprehensive_consultation`. Not extended to ChatBot, Companions, or other products.
2. **Bounded Synthesis Recovery (`server/workers/reportWorker.ts`):** Added `recoveryAttemptsUsed?: number` to `ReportCheckpointState` (initialized & persisted in `checkpoint_json`). Planned synthesis passes are distinct from recovery attempts: permits **at most `1` additional recovery attempt beyond the planned execution strategy**, shared between truncation recovery and blocking deterministic integrity correction. Unified retains max `2` synthesis calls total; `investigation_and_synthesis` / `multi_pass` regenerate **only** the final affected synthesis pass (`lastPrimaryStepContext`). Persistent blocking defects fail cleanly with atomic refund; non-blocking warnings never retry or refund.
3. **Prompt Readiness Cache Invalidation (`server/routes/admin.ts`, `server/routes/adminInstantClarity.ts`):** Wired `invalidateInstantClarityCatalogCache()` (which calls `invalidatePromptReadinessCache()`) into all 5 successful Prompt Library mutations (`POST /prompts`, `PATCH /prompts/:id`, `DELETE /prompts/:id`, `POST /prompts/:id/rollback`, `POST /prompts/import`) and `PUT /api/admin/instant-clarity/settings`. Short 30s TTL fallback retained; no distributed cache added.
4. **Reliability Register Fidelity (`docs/VEDIC_INTELLIGENCE_RELIABILITY_REGISTER.md`):** Restored exact Section 1 Layer `01–04` terminology and exact `AC01–AC12` numbering/descriptions. Kept **Section 3 (`76/76` original entries) byte-for-byte verbatim** (`VERBATIM_EXACT_MATCH: true`). Placed additional audit findings separately as `AU01–AU04`.
5. **Admin Verification Mode Truthfulness (`components/admin/instantClarity/ProductEditorialEditor.tsx`):** `renderVerificationLockCard` now reflects effective `globalSettings.verification_mode`: under `deterministic_only`, clearly states Essential Integrity is active and independent LLM verification & AutoCorrect are inactive while preserving stored settings/controls.
6. **Read-Only Legacy Override Inspection (`AU04` — Zero Edits):**
   - `ciConfig.domain`: **ACTIVE** in Vedic execution (`reportWorker.ts:1380–1390`, `1468–1472`).
   - `ciConfig.pinnedModifiers`: **FALLBACK ONLY** (skipped when `vedicAdaptiveCiPrompt` is present at `reportWorker.ts:5667–5684`; schema fallback only when `specialistModifiers` absent).
   - `requiredVargas`, `requiredHouses`, `requiredKpCusps`, `requiredKarakas`, `source_playbook_ids_json`: **SCHEMA / ADMIN METADATA ONLY** (not read during standard Unified Vedic worker execution).
7. **Live Configuration Clarification Recorded (Zero Mutations):** Live Admin Specialist Catalogue has **`34` entries**, **`27` Ready for JEV**, **`7` disabled**, **`0` draft/empty**, **`0` missing DB**. Emotional & Psychological Wellbeing Master Modifier uses **`aci_psychology`**, **not** `aci_emotional`. Comprehensive Consultation Modifier exists in live Prompt Library and inherited Vedic config. Historical 8 migration `049` package slugs are catalogue assignments, not the complete library. No aliases, replacement modifiers, or package reassignments were created.

### 13.2 Final Verification Results (`2026-12-25`)
- **Offline Regression Suites (`12/12` PASS, `151/151` checks):**
  - `verifyInstantClarityCompletion.ts`: **`24/24 PASS`** *(added Scenarios `23–27`: comprehensive parity, multi-pass final-pass-only recovery, shared truncation+integrity recovery cap, cache invalidation + route wiring, `ProductEditorialEditor` truthfulness)*
  - `verifyInstantClarityEndToEnd.ts`: **`10/10 PASS`**
  - `verifyInstantClarityCompactVerification.ts`: **`6/6 PASS`**
  - `verifyInstantClarityCorrective.ts`: **`17/17 PASS`**
  - `verifyInstantClarityVerificationAndTrace.ts`: **`10/10 PASS`**
  - `verifyInstantClarityVerifierFixes.ts`: **`12/12 PASS`**
  - `verifyInstantClarityStabilisation.ts`: **`17/17 PASS`**
  - `verifyPhase01AtomicFinance.ts`: **`10/10 PASS`**
  - `verifyPhase02DurableExecution.ts`: **`10/10 PASS`**
  - `verifyPhase03Inspector.ts`: **`7/7 PASS`**
  - `verifyPhase07AccountCentre.ts`: **`10/10 PASS`**
  - `verifyAdaptiveCi.ts`: **`18/18 PASS`**
- **Infra, Build & Register Verification:**
  - `node scripts/validateCloudflareInfra.mjs`: **`[cf:validate] OK (target=all)`**
  - `NODE_OPTIONS="--max-old-space-size=2560" timeout 120 npm run build`: **`PASS`** (`3,086` modules, `37.07s`)
  - Register check: `VERBATIM_EXACT_MATCH: true`, `NO_PLACEHOLDER: true`, `AC_IDS: true` (`12/12`), `AU_IDS: true` (`4/4`)
  - Full `NODE_OPTIONS="--max-old-space-size=4096" npm run lint` (`tsc --noEmit`): **`OUTSTANDING_FOR_CI`** (4 GB container).

### 13.3 Changed-File Manifest (Final Audit Corrections Pass)
- **Modified code files (4):**
  - `server/workers/reportWorker.ts`
  - `server/routes/admin.ts`
  - `server/routes/adminInstantClarity.ts`
  - `components/admin/instantClarity/ProductEditorialEditor.tsx`
- **Modified test file (1):**
  - `scripts/verifyInstantClarityCompletion.ts`
- **Updated documentation (4):**
  - `docs/VEDIC_INTELLIGENCE_RELIABILITY_REGISTER.md`
  - `docs/PROJECT_STATUS.md`
  - `docs/INSTANT_CLARITY_CLOSURE_AND_HANDOVER.md`
  - `docs/SECURITY_AND_COMMERCIAL_ISSUE_REGISTRY.md`
- **Protected / untouched:** `wrangler.jsonc`, `wrangler.prep.jsonc`, `worker.ts`, `worker.prep.ts`, `adaptiveCiConsultation.ts`, `companionDirectCi.ts`, `supabase/migrations/`, Master Prompts/Modifiers, `server/services/instantClarityCheckout.ts:15` (`node:crypto`), secondary `enforceMandatoryVerification` callers, held orders (`9b7c4cbf-...`, `14ce9d8f-...`), `REPORT_RECOVERY_MODE=dry_run`, `REPORT_CRON_RECOVERY_ENABLED=false`.

---

## 14 — Signature Dossier Acceptance, Final Form UX Corrections & Closure (`2026-12-25`)

> **Status:** **`FEATURE_COMPLETE`** *(accepted at the implementation level by founder; subject to GitHub integration, CI `tsc --noEmit`, deployment, and final live product acceptance testing).*  
> **Scope:** Closure only — **no** reopening of the accepted Signature Dossier architecture, **no** DB migrations, **no** catalogue/pricing changes, **no** prompt/intelligence edits, **no** AutoCorrect changes, **no** financial/execution pipeline edits, **no** new npm dependencies, **no** paid API calls, **no** GitHub pushes, and **no** deployments.

### 14.1 Accepted Signature Dossier Upgrade (Phases 1–5 — Implementation Complete)
- **Phase 1:** Semantic dossier contract (`lib/signatureDossier.ts`, `0 node:*`), Instant Clarity `disableDualReading: true` (`server/services/adaptiveCiConsultation.ts`, `server/workers/reportWorker.ts`), fence-aware translation preserving structure and ISO dates (`server/services/reportTranslation.ts`), and `MR01–MR09` appended to `docs/VEDIC_INTELLIGENCE_RELIABILITY_REGISTER.md` §8 (`verifySignatureDossier.ts`: `9/9 PASS`).
- **Phase 2:** Signature Dossier Web Reader (`components/app/ReportOrderDetail.tsx`, `components/app/reports/SignatureDossierReader.tsx`, `components/app/reports/dossierArtwork.ts`, restrained history thumbnails in `components/app/ReportsStore.tsx`), including Warm Obsidian cover header with desaturated Life Portrait fade, clickable Index, graphical timing bars (`dir="ltr"` track), hairline reading progress indicator, adjustable reading typography, `?lang=` translated PDF download handling, single streamlined `Continue conversation` follow-up card, and duplicate leading `# Report Title` stripping (`stripDuplicateLeadingTitle`).
- **Phase 3:** Signature Dossier PDF upgrade (`server/services/pdfGenerator.ts`, `0 node:*`) and `?lang=` translated PDF route with `422 PDF_SCRIPT_UNSUPPORTED` script safety (`server/routes/reports.ts`; `verifySignatureDossierPdf.ts`: `10/10 PASS`).
- **Phase 4 (Read-Only):** Jaimini foundational intelligence availability & convention audit completed with zero code edits (deferred item D below).
- **Phase 5 & Pre-Push Audit:** Offline QA suites, `validateCloudflareInfra.mjs`, `npm run build`, and `esbuild` worker bundle checks verified; duplicate leading H1 title bug caught and fixed prior to closure.

### 14.2 Final Shared Form UX Corrections Implemented (`IMPLEMENTED_VERIFIED_OFFLINE`)
> **Single Mounted Instance Note:** `components/instantClarity/UniversalConsultationForm.tsx` is the sole shared consultation form mounted in the repository (`/app/reports` via `components/instantClarity/InstantClarityPage.tsx`). It retains `previewMode` / `embedded` props for future landing embedding; no separate landing-page consultation form exists in the current app routes.

1. **A. Consultation Dropdown Clipping Fixed (Portal Pattern):**
   - Upgraded both **`components/instantClarity/PackageDropdown.tsx`** and **`components/instantClarity/TopicDropdown.tsx`** to render menus via `createPortal(..., document.body)` with `position: fixed`, `zIndex: 240`, dynamic viewport collision flipping (`up`/`down`), bounded internal scrolling (`overscroll-contain`), capture-phase scroll/resize repositioning, outside-click/`Escape`/`Tab` dismissal, and full keyboard navigation (`ArrowUp`/`ArrowDown`/`Home`/`End`/`Enter`), matching `components/app/CustomSelect.tsx`.
   - Removed `overflow-hidden` on `SurfaceCard` inside `UniversalConsultationForm.tsx` (retaining `rounded-t-[24px]` header and `rounded-b-[24px]` footer) so neither dropdowns nor sticky footers clip.
2. **B. Persistent Birth Chart Selector & Purchase Footer:**
   - Removed `{selectedSlots.length > 0 && (...)}` gating around both the **Select your birth chart** block and the **Consultation total** purchase footer in Packages mode. Both now remain persistently visible in the default unexpanded state before any package is selected (authenticated users see their selected/default profile with `Change`; guests see the existing `Sign in to select your birth profile` intake link).
   - Footer uses `sticky bottom-0 z-20` beneath natural scrollable content (avoiding nested mobile scroll traps at `375px`), displaying neutral placeholder **`—`** (never `$0.00`, never implies free), selected count (`0 selected consultations`), authenticated wallet balance where available, and a disabled **`Continue`** button until required selections are complete (`packagesContinueState` / `customContinueState`). Applied the same sticky footer and disabled readiness pattern to **Custom / Ask Question** mode with quiet helper text explaining what is missing. All pricing, currency, entitlement, validation, profile-selection, and checkout logic remain unchanged.
3. **C. Restored Coloured Consultation Package Icons:**
   - Passed `topics` from `components/instantClarity/InlinePackageCard.tsx` into `PackageDropdown.tsx`.
   - Each package row (and the selected package trigger) renders the compact, muted, brand-compatible `<DimensionalIconBadge size="sm" />` reusing `components/instantClarity/topicVisuals.tsx` (resolving via parent `topic.colorToken`, with slug fallback to category theme/icon — zero new DB fields, scannable rows, right-aligned monospace prices).

### 14.3 Outstanding Issues, Accepted Limitations & Deferred Enhancements (Items A–J)

| Ref | Item | Classification | Authoritative Record / Notes |
| :--- | :--- | :--- | :--- |
| **A** | **Previously cached English PDFs** (`${userId}/${orderId}.pdf` in Supabase Storage) continue to serve the older pre-Phase-3 cached layout if already persisted. No bulk deletion or regeneration executed. | **Accepted Limitation** *(Deferred: PDF versioning / on-demand regen)* | `server/routes/reports.ts` (`GET /orders/:id/pdf`). |
| **B** | **Full `tsc --noEmit` validation** (`NODE_OPTIONS="--max-old-space-size=4096" npm run lint`) not executed on this `4 GB` RAM / `0` swap container. Do **not** equate `vite build` or `validateCloudflareInfra.mjs` with `tsc`. | **`OUTSTANDING_FOR_CI`** | Run on CI/local machine before push & deploy. |
| **C** | **Four pre-existing test script discrepancies** (intentionally **not** modified to force passes): (1) `scripts/verifyInstantClarityPhase1.ts:183` expects legacy `'marriage-timing'` vs curated-20 `'marriage-prospects-timing'`; (2) `scripts/verifyInstantClarityPhase2.ts:629` expects `CUSTOM_SCOPE_NOT_ACCEPTED` while current `instantClarityCheckout.ts` permits template-less custom checkouts; (3) `scripts/verifyInstantClarityPhase3.ts:110` expects legacy `'marriage-delays'` vs `'marriage-prospects-timing'`; (4) `scripts/verifyInstantClarityPhase2Modernization.ts:380` expects `verifyCalls.length >= 1` (superseded by `deterministic_only` Essential Integrity default). | **Pre-Existing Test Discrepancy** | Left untouched for deliberate future test-suite maintenance. |
| **D** | **Jaimini foundational intelligence** (shared Vedic Intelligence backbone, **not** Instant Clarity-only): provider endpoints live in `TIER_3_PRIORITY_IDS` (`astrowayEval.ts:950–960`), `sliceProjector.ts` drops all Jaimini fields from the persisted 16-slice export, `natalDigestExtractor.ts:1875,1878` treats empty wrappers as `available: true` and ignores `charaKarakas`, `retrievalAdapters.ts:4629–4654` computes **7-karaka** locally while `markdownRenderer.ts:1792,1825,1829` hardcodes **8-karaka** Rahu-reversed canon text, and local Arudha exception (`1st/7th -> +10th`), Scorpio/Aquarius dual-lordship, tie-breaking, and UL/Karakamsha derivation are absent. | **Deferred — Shared Foundational Intelligence** | Awaiting founder convention decisions: 7 vs 8 karaka, tie-breaking rule, Arudha/Upapada exceptions, dual-lordship rule, True vs Mean Node caveat, and shared CI/slice parity (`localJaimini.ts` proposed, not implemented). |
| **E** | **Non-Latin PDF export support limitation:** non-Latin scripts return `422 PDF_SCRIPT_UNSUPPORTED` (web editions remain fully available with clear message). | **Accepted Limitation** *(Deferred: multilingual font embedding)* | `server/services/pdfGenerator.ts` (`detectUnsupportedPdfScript` / `PdfUnsupportedScriptError`), `server/routes/reports.ts`. |
| **F** | **PDF typography:** uses `StandardFonts` editorial pairing (`TimesRomanBold`/`TimesRomanItalic` + `Helvetica`, `10.5pt`/`15.5pt` leading). No local licensed subsetted Recoleta `.ttf`/`.otf` (`public/fonts/` absent) and no `@pdf-lib/fontkit` in repo. | **Accepted Limitation** *(Deferred: Recoleta embedding)* | `server/services/pdfGenerator.ts:7,30,737–741`. |
| **G** | **Domain consistency:** PDF footer hyperlink retains `https://cosmiccouncil.chat` (`PDF_FOOTER_LINK_URL`); canonical codebase config also references `cosmiccouncil.pro` (`package.json`, `wrangler.jsonc`, `AGENTS.md`, `support@cosmiccouncil.pro`, `server/workers/reportWorker.ts:4139,7117`). Zero config/migration edits performed. | **Accepted Pending Founder Consolidation** | `server/services/pdfGenerator.ts:42,2051`; `AGENTS.md:10`. |
| **H** | **Reliability register confirmation:** `MR01–MR09` appended as §8 of `docs/VEDIC_INTELLIGENCE_RELIABILITY_REGISTER.md` (lines `354–362`); original **`76/76` verbatim archive** in §3 (`VERBATIM_SOURCE_START` line `68` to `VERBATIM_SOURCE_END` line `224`) preserved intact. Unresolved analytical issues (`MR01–MR08`, `AC01–AC12`, `T/P/I/D/C/E`) are **NOT** marked resolved merely because internal engineering codes are hidden (`MR09`). | **Confirmed & Preserved** | `docs/VEDIC_INTELLIGENCE_RELIABILITY_REGISTER.md` §3, §4, §8. |
| **I** | **Final live product acceptance test** remains pending post-deployment (zero paid generations run during closure). Required live checks: (1) one fresh Package + one Custom Vedic Signature Dossier end-to-end (two-layer prose, zero duplicate H1, zero `<<<SIMPLE_READING>>>` or `K08`/`T01`/`LOCO`/`LOMO` leaks, Warm Obsidian cover + Index + timing bars + follow-up chat draft prefill); (2) translated web edition (`?lang=`) + translated Latin PDF + non-Latin `422` graceful web-only notice; (3) desktop & `375px` mobile form verification (unclipped portaled dropdowns, persistent chart selector + sticky footer with `—` neutral total, coloured package icons); (4) `cosmiccouncil-prep` & `cosmic-chatbot-saas` deployment health, single debit/refund reconciliation, and held orders untouched. | **Pending Live Acceptance** | Execute only after CI `tsc --noEmit`, GitHub reconciliation, and controlled Worker deploys (§06). |
| **J** | **Deferred product enhancements backlog:** (1) inline astrological glossary; (2) reading-position memory; (3) audio report editions; (4) dedicated commissioned report artwork; (5) further advanced Jaimini intelligence (linked to item D); (6) future independent AutoCorrect development and saved-draft benchmark validation (`docs/VEDIC_INTELLIGENCE_RELIABILITY_REGISTER.md` §7.4). | **Deferred Enhancement** | Not scheduled; zero implementation started. |

### 14.4 Offline Validation & Build Results (`2026-12-25`)
- **Regression & Verification Suites (run after final form edits):**
  - `npx tsx scripts/verifySignatureDossier.ts`: **`9 passed, 0 failed`** (`EXIT=0`)
  - `npx tsx scripts/verifySignatureDossierPdf.ts`: **`10 passed, 0 failed`** (`EXIT=0`)
  - `npx tsx scripts/verifyInstantClarityRefinement.ts`: **`PASS`** (`EXIT=0`)
  - `npx tsx scripts/verifyCuratedCatalogue20.ts`: **`PASS`** (`EXIT=0`)
  - `npx tsx scripts/verifyInstantClarityCompletion.ts`: **`24 passed, 0 failed`** (`EXIT=0`)
- **Static & SSR Render Checks:**
  - Zero raw `<select>` and zero `#000`/`#000000` across `PackageDropdown.tsx`, `TopicDropdown.tsx`, `InlinePackageCard.tsx`, `UniversalConsultationForm.tsx` (`CLEAN_SELECT_AND_BLACK_CHECK`).
  - `renderToStaticMarkup` checks: `SSR_PKG_CLOSED_OK: true`, `SSR_PKG_SELECTED_ICON_OK: true`, `SSR_TOPIC_OK: true`, `FALLBACK_CAREER_THEME_OK: true`.
  - Reliability register integrity confirmed: `VERBATIM_SOURCE_START` (`68`) to `VERBATIM_SOURCE_END` (`224`) untouched, `MR01–MR09` present (`354–362`).
- **Infrastructure & Production Build:**
  - `node scripts/validateCloudflareInfra.mjs`: **`[cf:validate] OK (target=all)`**
  - `NODE_OPTIONS="--max-old-space-size=2560" timeout 120 npm run build`: **`PASS`** (`3089 modules transformed`, `52.32s`, `dist/assets/index-BW3OF03b.js` `12,433.41 kB` raw / `2,375.24 kB` gz)
- **Browser Visual / Interactive Check:** **Unavailable** in this container (no Playwright/Chromium binary installed). Desktop and `375px` mobile interactive verification (portal positioning, sticky footer scrolling, coloured icon contrast) remains part of item **I** live acceptance testing.
- **Full `tsc --noEmit`:** **`OUTSTANDING_FOR_CI`** (item **B**).

### 14.5 Changed-File Manifest (Final Form UX Corrections & Closure)
- **Modified code files (4):**
  - `components/instantClarity/PackageDropdown.tsx`
  - `components/instantClarity/TopicDropdown.tsx`
  - `components/instantClarity/InlinePackageCard.tsx`
  - `components/instantClarity/UniversalConsultationForm.tsx`
- **Updated documentation (3):**
  - `docs/INSTANT_CLARITY_CLOSURE_AND_HANDOVER.md` *(this §14 addendum)*
  - `docs/PROJECT_STATUS.md` *(concise `FEATURE_COMPLETE` pointer)*
  - `docs/SECURITY_AND_COMMERCIAL_ISSUE_REGISTRY.md` *(concise `IC-SD-CLOSURE-001` pointer)*
- **Protected / untouched:** `wrangler.jsonc`, `wrangler.prep.jsonc`, `worker.ts`, `worker.prep.ts`, `supabase/migrations/`, `lib/dualReading.ts`, `server/services/instantClarityCheckout.ts`, `companionDirectCi.ts`, `lib/signatureDossier.ts`, `server/services/pdfGenerator.ts`, `server/workers/reportWorker.ts`, `server/services/reportTranslation.ts`, `docs/VEDIC_INTELLIGENCE_RELIABILITY_REGISTER.md` (verified untouched this pass), the 4 pre-existing failing scripts, held orders (`9b7c4cbf-...`, `14ce9d8f-...`), `REPORT_RECOVERY_MODE=dry_run`, and `REPORT_CRON_RECOVERY_ENABLED=false`.


