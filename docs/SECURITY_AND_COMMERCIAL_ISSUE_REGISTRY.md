# CosmicCouncil — Security, Commercial & Operational Issue Registry

> **Purpose:** Single authoritative tracking register for database security hardening, commercial integrity fixes, operational configuration failures, UX defects, and pre-launch verification blockers.
> **Rule:** Distinguish **structural verification** (DB privileges/policies/defaults) from **functional verification** (live negative/positive runtime flows). Never mark an issue fully `RESOLVED` solely from SQL execution or code edits.

**Last Updated:** `2026-12-25` *(Instant Clarity Compact Verification Correction `IC-COMPACT-001` — see [`/docs/INSTANT_CLARITY_CLOSURE_AND_HANDOVER.md`](/docs/INSTANT_CLARITY_CLOSURE_AND_HANDOVER.md) §09; Migrations `053`–`057` applied live, `058` reserved for ChatBot; `0` new migrations; Workers pending controlled deploy)*

> **Evidentiary Tags:** `IMPLEMENTED` · `VERIFIED_OFFLINE` · `VERIFIED_PRODUCTION` · `UNVERIFIED_EXTERNAL`
>
> **Vedic Intelligence Reliability Cross-Reference (`2026-12-25`):** Analytical reliability, the verbatim 21 Dec 2026 recurring-error register (**`76/76`** entries preserved), `AC01–AC12` (verification/AutoCorrect/readiness/temporal/registry issues, `12/12`), the temporary Instant Clarity `deterministic_only` policy (`IMPLEMENTED_VERIFIED_OFFLINE` / `UNVERIFIED_LIVE`, `full_llm_verify_autocorrect` preserved inactive), and Phase 2 pre-purchase readiness gate (`400 REQUIRED_PROMPT_MISSING`) are tracked in [`/docs/VEDIC_INTELLIGENCE_RELIABILITY_REGISTER.md`](/docs/VEDIC_INTELLIGENCE_RELIABILITY_REGISTER.md). All existing security/commercial gates (`COM-003`, `OPS-002`, `OPS-003`, `UX-001`), held orders (`9b7c4cbf-01ba-484a-908c-be9ef4db3934`, `14ce9d8f-3d71-4dc9-905d-b72d83c2c04b`), and pending CI `tsc --noEmit` remain intact and open below.

---

## Instant Clarity Operational Stabilisation (`2026-12-25`, `IMPLEMENTED` / `VERIFIED_OFFLINE` — Not Deployed)

- **Root Causes Remediated (`VERIFIED_OFFLINE`):**
  1. **Fire-and-forget queue dispatch & Cron reconciliation wiring (`IC-DISP-001`):** Single checkout, batch checkout, and admin retry now `await enqueueReportOrderAsync(...)` with monotonic `initialDispatchAttempts` (never resets to `1` across Cron sweeps), bounded send retries, `sent_ack_uncertain` (zero duplicate resend / zero auto-refund on uncertain DB acknowledgement), partial-batch sibling isolation, and durable `dispatch_state`/`dispatch_attempts`/`dispatch_last_error`. `reconcileUndispatchedReportOrders()` is wired into **both** `worker.prep.ts` `scheduled()` (active mode guarded on `Boolean(env.REPORT_QUEUE)`) and Node `startReportRecoveryInterval()`, paired with `skipUndispatchedQueued: true` on `recoverStaleReportOrders()` so stale-lease recovery and undispatched reconciliation never double-send.
  2. **Misleading customer lifecycle & stage-mapping regex defect (`IC-LIFE-001`):** Shared `lib/instantClarityLifecycle.ts` (14 authoritative phases) never shows active spinners or Stage 1 active without a live execution lease; fixed `/verify/` → `/verif/` regex bug at `lib/instantClarityLifecycle.ts:93` so `independent_verification` and `autocorrect_call_*` map accurately to Stage 3 (index `2`). Internal `lease_owner`, `lease_token`, and `dispatch_last_error` are explicitly stripped from customer `GET /api/reports/orders/:id` responses.
  3. **Canonical Custom Consultation template (`IC-CAT-001`):** Migration `057` provisions one guarded row (`slug = 'custom-consultation-template'`, `is_custom_order_template = true`, `is_active = true`, pricing governed by `platform_settings` `$5` single / `$10` dual) with non-restrictive adaptive `ci_config_json` (no hardcoded `domain`, `sheetMode`, `includeTemporal`, `traditionMode`, `pinnedModifiers`, `requiredVargas`, `requiredHouses`, `requiredKpCusps`, `requiredKarakas`, or `requiresTimingStack`); `UniversalConsultationForm.tsx` gates unavailable state calmly.
  4. **Collision-safe immutable `consultation_ref` (`IC-REF-001`):** Deterministic `CC-<12 uppercase hex>` via `derive_consultation_ref(uuid)` with deterministic `12 -> 16 -> 20 -> 24 -> 28 -> 32` hex expansion + random 6-hex fallback in `enforce_report_order_consultation_ref()` (strict `55000` immutability once assigned), unique partial index, and copyable `ConsultationRefBadge` across confirmation, progress, completed, Your Analyses, batch siblings, receipts, Account Centre, and Inspector.
  5. **Atomic cancellation & fenced/auditable verified refund (`COM-007`):** Shared `service_role`-only `public.verify_report_order_debit(...)` validates owner, `tx_type = 'report_order'`, negative debit amount, authoritative order/batch association, and cumulative sibling + standalone ledger + batch refund caps across **both** `cancel_report_order_atomic(...)` and `refund_report_order_atomic(...)`. Migration `057` drops the exact 5-arg `refund_report_order_atomic` overload (preventing PostgREST `PGRST203`) and upgrades to a 9-arg `SECURITY DEFINER` RPC independently enforcing `recovery_hold`, active-execution lease guard, `p_expected_lease_token`/`p_expected_attempt_count` stale-worker fencing (wired in `reportWorker.ts`), immutable `completed`/`cancelled` states, and auditable admin overrides (`p_is_admin_override` + `p_actor_id`, enforced in `adminInstantClarity.ts`). Static SQL assertions verified offline (`17/17`); isolated PostgreSQL transaction/concurrency execution remains `UNVERIFIED_EXTERNAL`.
  6. **Direct admin Inspector & honest telemetry (`IC-INSP-001`):** `ReportOrderDetail.tsx` exposes `appUser?.is_admin`-gated **Open Inspector** button; unstarted orders report `telemetryRecorded: false` (`"Not yet recorded"` vs `0`).
- **Exact Env Vars Consumed by Implementation:** `REPORT_RECOVERY_MODE` (`'off' | 'dry_run' | 'active'`, default `'dry_run'`), `REPORT_CRON_RECOVERY_ENABLED` (`'true'` enables Cron sweep; unset/`'false'` skips — note: `REPORT_RECOVERY_ENABLED` does **not** exist in repo), `REPORT_RECOVERY_EXCLUDED_ORDER_IDS`, `REPORT_RECOVERY_MIN_CREATED_AT`, `REPORT_QUEUE` binding.
- **Both Workers Require Deployment:** `worker.ts` (`wrangler.jsonc` — `10.01 MiB` raw / `2.71 MiB` gz) **and** `worker.prep.ts` (`wrangler.prep.jsonc` — `5.41 MiB` raw / `1.47 MiB` gz, `2` `node:*` imports: `node:async_hooks`, `node:crypto`; directly imports updated `server/workers/reportWorker.ts`).
- **Live Test Findings Remediated (`2026-12-25`, `IMPLEMENTED` / `VERIFIED_OFFLINE` — Pending Controlled Deploy):**
  7. **Verifier, AutoCorrect & Synthesis output capacity refinement (`IC-VERIF-001`):** Production reconciliation confirmed both refunded orders (`CC-0E751145BFC5` `$5.00` at `verify_initial` — truncation root cause established; `CC-18FE5FFD0900` `$15.00` at `verify_initial_chunk_2` — **precise truncation telemetry pending independent confirmation**) have correctly linked full debit reversals, matching ownership, and zero net wallet deduction (**duplicate-refund reconciliation still outstanding**). Refined starting budgets & adaptive ceilings (`max_tokens` only; capacity != target prose length): Primary synthesis `16,384`/`32,768`, Comprehensive/multi-pass/synastry `24,576`/`32,768`, Editorial synthesis `16,384`/`32,768`, Verification `8,192`/`16,384`, AutoCorrect `16,384`/`32,768`, Post-correction verification `8,192`/`16,384`; added adaptive sizing helpers (`computeAdaptiveVerificationMaxTokens`, `computeAdaptiveAutoCorrectMaxTokens`), static model-cap clamping (`resolveModelOutputTokenLimit` / `clampTokenBudgetToModel` — `deepseek/deepseek-v4.1-flash-1017` cap unverified live), bounded truncation retries (`2` total calls on synthesis/AutoCorrect/truncation-stopped verifier), synthesis truncation protection (`SYNTHESIS_OUTPUT_TRUNCATED` — never accepts truncated output), raised `platformSettings.ts` `report_pass` fallback (`16,384`, isolated from Chat/Companions/Life Portrait), raised Admin clamps (`64,000`/`32,768`) and exposed all new settings in `GlobalSettingsTab.tsx` / `ProductEditorialEditor.tsx`, and extended PII-free Diagnostic Summary with `modelOutputCaps` & effective ceilings. **Operator action:** save updated values in Admin Global Settings and inspect product overrides after deploying both Workers.
  8. **Compact Diagnostic Summary export, inspector badge & trailing-period coord redaction (`IC-DIAG-001`):** Added `mode=diagnostic-summary` (`buildReportOrderDiagnosticSummary()`, ~2–6 KB, zero prompts/reports/CI payloads/birth details/coords/emails/IDs/secrets), updated `ReportOrderInspectorView.tsx` to distinguish **`Published (Immutable)`** from **`Terminal · Refunded` / `Terminal · Failed` / `Terminal · Cancelled` / `Fallback Snapshot`**, and fixed `PRIVACY_COORD_PAIR_RE` so coordinate pairs ending a sentence before `.` are redacted.
- **Deferred Operational Items (`DEFERRED_IMPROVEMENTS` — NOT Implemented During Closure):**
  - **`IC-OPS-HEARTBEAT`:** Mid-call lease heartbeat timer & `REPORT_LEASE_SECONDS` env override (keep `120s`/`90s`/`120s` default timeouts within `DEFAULT_REPORT_LEASE_SECONDS = 180`).
  - **Duplicate-refund reconciliation** across `credit_transactions` & `report_orders`, **Package `verify_initial_chunk_2` telemetry confirmation**, full `tsc --noEmit` in CI/local (`4 GB`/0 swap container), genuine isolated PostgreSQL concurrency tests, live `128 MB` `workerd` check, and active OpenRouter model cap verification.
- **Held / Stranded Production Orders (Unresolved & Untouched Pending Founder Approval):**
  - `9b7c4cbf-01ba-484a-908c-be9ef4db3934` (`queued`, `$12` / `12000` units, verified `charge_tx_id: fd35fa1c-71d4-4c4b-aa65-9fce7c10f91f`, `dispatched_at: null`, `recovery_hold: false`).
  - `14ce9d8f-3d71-4dc9-905d-b72d83c2c04b` (`processing`, `$15` / `15000` units, legacy `charge_tx_id: null`, `recovery_hold: true`, expired lease Dec 24, 2026).

### Final Corrective Closure Addendum (`2026-12-25`, `IMPLEMENTED` / `VERIFIED_OFFLINE` — Pending Controlled Deploy)

- **Multi-Chunk Verification & Global Adjudication (`IC-MULTI-001`):**
  - Updated `server/services/instantClarityVerification.ts` with partition-scoped verifier instructions, evidence manifest, context/table-header-preserving section splits, claim attribution (`confirmed | contradicted | unresolved | cross_partition_dependent`), cross-partition reconciliation (contradictions are **never** erased by confirmations elsewhere), semantic Jaccard deduplication (`>= 0.62`, preserving max severity), and bounded fail-closed `adjudicate_global` / `adjudicate_post_correction` adjudication while preserving the efficient single-partition fast path.
  - Added `chunkIndex?: number | null`, customer context delivery to AutoCorrect, contextual guards covering all 27 classical Nakshatras (skipping explicit sign-lord mentions), compound Dasha chronology (`currently in Jupiter MD / Ketu AD`), `<Planet> PD` temporal depth recognition, and internal identifier leak detection.
  - Paid policy `autoCorrectEnabled: true` preserved intact. `scripts/verifyInstantClarityVerificationAndTrace.ts` updated on Tests `4b`, `5a`, and `5b` without weakening assertions and passes **`10/10`** (explicitly proving neither `adjudicate_global` nor `adjudicate_post_correction` can silently discard genuine contradictions or missing deliverables, and validating incremental trace finality, secret redaction, `consultationRef`, and failure refunds).
- **Temporal Intelligence Restoration (`IC-TEMP-001`):**
  - Updated `server/services/chartIntelligenceSnapshotStore.ts` to keep pure natal vs standalone temporal markdown separated in `domain` mode without duplication or dropping, validating `schemaVersion === 'full_temporal_intelligence.v1'`, `targetDateIso`, and `natalCacheIdentityHash`, with live regeneration via `regenerateAndPersistTemporalMarkdown` and explicit `temporalSource` / `temporalRegenerated` / `temporalUnavailableReason` fields.
  - Added optional `includeTemporalRequested` in `server/services/adaptiveCiConsultation.ts` (Chat/Companions compatible) to distinguish intentionally disabled temporal evidence from genuinely unavailable snapshots; wired `temporalRequired` (mapping `deliverables` to strings in `server/workers/reportWorker.ts`), dual-chart independent temporal contexts, and predictive consultation blocking when required Temporal Intelligence is unavailable.
- **Account Centre Routing, Table Alignment & Resilient Loading (`ACC-001`):**
  - Registered `'/api/notifications'` and `'/api/account'` in `server/lib/apiRoutesManifest.ts` (fixes Cloudflare Worker `404`s; verified locally returning `503` instead of `404` without preview Supabase env).
  - Corrected `profile_preparation_jobs` → `profile_preparation_queue` in `server/routes/account.ts` (aligned with Migrations `030`, `031`, `037`, `038`, `039`).
  - Added explicit `loading | ready | stale | unavailable` states, account-scoped preservation during transient errors, immediate clearing on sign-out/account switch, bounded retries (max 2 retries at `800ms`/`1800ms` on transient 5xx/network errors; never on `401`/`403`/`404`), `summaryRef` loop guard in `AccountCentrePage.tsx`, and `'—'` placeholders instead of fabricated `$0.00`/`0` values when unavailable.
- **Diagnostic Telemetry & Trace Updates (`IC-DIAG-001` update):**
  - Extended `lib/instantClaritySchema.ts`, `server/workers/reportWorker.ts`, and `server/routes/adminInstantClarity.ts` with `'adjudicate'` stage purpose, `adjudicationUsd`, separated `verifierCalls` / `adjudicationCalls` / `autoCorrectCalls`, temporal requested/delivered/regenerated/source telemetry, sanitized `customerContext` in follow-up conversation `orchestration_meta`, and `consultationRef` backfill on `enrichedTrace` and Diagnostic Summary exports.
- **Explicit Analytical & Environmental Caveats:**
  - **Failed Package order `CC-63A555C1BF46`** (`63a555c1-bf46-4f71-bd5d-8e1800557e50`, *Understanding Your Child & Parenting Journey*, 29 initial / 11 remaining defects, `$15` refund reconciled): **all 11 remaining defects remain individually unclassified** (no retained live trace JSON on disk) and must **not** all be assumed partition-induced false positives.
  - **`NO_GIT_HISTORY`:** Sandbox lacks `.git` history, so exact Package regression commit dates cannot be reconstructed beyond repository docs (`CC-18FE5FFD0900`, `CC-0E751145BFC5`, `IC-VERIF-001`).
  - **TypeScript validation:** Full `npx tsc --noEmit` previously timed out / hung filesystem I/O inside this `4 GB` / `0` swap container and was **not** re-run; remains **outstanding for CI/local (`NODE_OPTIONS="--max-old-space-size=4096" npm run lint`)**.
  - **Production build:** `NODE_OPTIONS="--max-old-space-size=2560" timeout 120 npm run build` (`validateCloudflareInfra.mjs && vite build`) **PASS** (`3,086` modules, `32.87s`, `dist/assets/index-Del25hwm.js` `12,375.94 kB` raw / `2,361.44 kB` gz).
  - **Offline Suites:** `verifyInstantClarityCorrective.ts` (`17/17`), `verifyInstantClarityVerificationAndTrace.ts` (`10/10`), `verifyInstantClarityVerifierFixes.ts` (`12/12`), `verifyPhase07AccountCentre.ts` (`10/10`), `verifyAdaptiveCi.ts` (`18/18`), `validateCloudflareInfra.mjs` (`OK`).

### Compact Exception-Based Verification Addendum (`2026-12-25`, `IMPLEMENTED` / `VERIFIED_OFFLINE` — Pending Controlled Deploy)

- **Production Incident (`CC-9AA6FB5F6EC3` / `9aa6fb5f-6ec3-446b-8a0b-78e087d50c72`, *Parenthood & Family Expansion*):**
  - Diagnostic Summary confirmed `reasoningEffort: none`, `disableReasoning: true`, `reasoningTokens: 0`, `completionTokens: 10,240` (attempt 1) and `16,384` (attempt 2), `finishReason: length`, `VERIFIER_EXECUTION_FAILED` / `output_truncated`, and automatic `$15` refund reconciled.
  - **Evidence Limitation:** Retained raw truncated verifier responses are **absent** from Diagnostic Summary / disk, so exhaustive claim enumeration vs provider repetition loop cannot be definitively distinguished from raw output alone.
- **Implemented Remediation (`IC-COMPACT-001`, zero token-budget increases, single-partition fast path preserved):**
  1. **Exception-based partition contract** (`server/services/instantClarityVerification.ts`): forbids routine `confirmed` enumeration and `rationale`, forces `reportSummaryCapsule: ""` on all multi-chunk partition calls, clarifies partition vs global responsibility, keeps crisp char targets, and explicitly states omitted claims are **NOT** confirmed.
  2. **Fail-closed overflow bounds:** Added `PARTITION_DEFECT_TARGET = 15`, `PARTITION_CROSS_DEP_TARGET = 20`, `PARTITION_CONFIRM_ANCHOR_TARGET = 10`, `ADJUDICATION_RESOLVED_PREVIEW_CAP = 20`, and `coverageIncomplete` / `overflowCount` handling. Incomplete verification coverage synthesizes a `coverage_gap` **`major`** publication blocker across both initial and post-correction chunks and adjudication even if an adjudicator returns `passed: true`.
  3. **Partition-aware truncation retries & compact adjudication serialization:** Replaced partition truncation/incomplete-JSON reminders with `PARTITION TRUNCATION RECOVERY` / `PARTITION INCOMPLETE JSON RECOVERY` (no `"120-200 words"` conflict), added `serializeCompactFindings()` (no `null, 2` pretty-printing bloat), capped `resolvedCrossPartitionClaims` preview to `20` with `(+N additional confirmed anchor(s))` while retaining 100% of `contradictedClaims`, `unresolvedClaims`, and `defects`, and added compact `OUTPUT DISCIPLINE` on global adjudication.
  4. **Verification telemetry fix** (`lib/instantClaritySchema.ts`, `server/workers/reportWorker.ts`, `server/routes/adminInstantClarity.ts`): Added `verifierAttempted?: boolean` and `verifierParsed?: boolean` alongside `verifierRan`; two truncated verifier calls now report `verificationState: 'failed'`, `verifierRan: true`, `verifierAttempted: true`, `verifierParsed: false` (never `'skipped'`).
- **Read-Only Audit Notes (NOT Modified — Flagged for Separate Decision):**
  - **Specialist Modifier provenance (`aci_children`):** *Parenthood & Family Expansion* (`049_curated_catalogue_20_replacement.sql:552`) statically configures `"specialistModifiers":["aci_children"]` (no Jev routing in `reportWorker.ts`). Missing Specialist provenance in Diagnostic Summary is a **telemetry-only omission** in `EffectiveInstantClarityConfigSources` (`lib/instantClaritySchema.ts:1089–1115`), **not** a prompt-assembly omission. Live `system_prompts` DB row presence for `aci_children` remains unverified from sandbox.
  - **AutoCorrect methodology prompts:** AutoCorrect receives mandate, deliverables, customer questions, intake, defects, corrective instructions, full evidence, and draft — it does **not** receive original synthesis methodology prompts (`masterPrompt`, `aci_general`, `aci_children`, `aci_temporal`, `comprehensiveConsultationModifier`, `outputFormatPrompt`). Left untouched pending explicit founder decision.
- **Verification Results:** `verifyInstantClarityCompactVerification.ts` (**`6/6 PASS`**), `verifyInstantClarityCorrective.ts` (**`17/17 PASS`**), `verifyInstantClarityVerificationAndTrace.ts` (**`10/10 PASS`**), `verifyInstantClarityVerifierFixes.ts` (**`12/12 PASS`**), `NODE_OPTIONS="--max-old-space-size=2560" timeout 120 npm run build` (**`PASS`**, `validateCloudflareInfra.mjs OK`, `3,086` modules, `40.60s`). Full `npx tsc --noEmit` remains **`OUTSTANDING_FOR_CI`** (`4 GB` / `0` swap container).

---

## Phase 13 Offline Regression & Pre-Launch Gate Summary (`2026-12-24`)

- **Surgical Defect Fixed (`VERIFIED_OFFLINE`):** Guarded nullable `errorTrace` dereference in `server/routes/chat.ts:5918–5938` (`verifyPhase03ACorrections.ts` flipped from crash → `PASS`, `RC=0`).
- **Build, Lint & Infra (`VERIFIED_OFFLINE`):** `npm run lint` (`tsc --noEmit`, `0` errors), `npm run build` (`vite build`, `3,084` modules, `dist/assets/index-*.js` `12.31 MB` raw / `2.35 MB` gz), and `node scripts/validateCloudflareInfra.mjs` (`all`, `main`, `prep` `RC=0`).
- **Offline Regression Suites (`VERIFIED_OFFLINE` — `$0` spend, `0` live DB/Cloudflare mutations):**
  - `verifyPhase01AtomicFinance.ts` (`10/10`), `verifyPhase02DurableExecution.ts` (`10/10`), `verifyPhase03ACorrections.ts` (`PASS`), `verifyPhase03B.ts` (`10/10`), `verifyPhase03Inspector.ts` (`7/7`), `verifyPhase05ChartActivation.ts` (`11/11`), `verifyPhase06Notifications.ts` (`10/10`), `verifyPhase07AccountCentre.ts` (`10/10`), `verifyPhase09DualReading.ts` (`9/9`), `verifyPhase11Moments.ts` (`9/9`), `verifyPhase12Performance.ts` (`11/11`), `verifyPhase13Regression.ts` (`8/8`), `verifyInstantClarityEndToEnd.ts` (`10/10`), `verifyInstantClarityRefinement.ts` (`PASS`), `verifyInstantClarityPhase1Modernization.ts` (`6/6`), `verifyInstantClarityPhase2Modernization.ts` (`5/5`), `verifyCloudflareOptimizations.ts` (`PASS`), `verifyProductionBudgets.ts` (`PASS`).
- **Stale Assertions Status:**
  - `verifyInstantClarityVerificationAndTrace.ts`: **Updated `2026-12-25` → `10/10 PASS`** (Tests `4b`, `5a`, and `5b` now cover partition-scoped adjudication non-discard guarantees and incremental trace persistence with finality/redaction/refund checks intact).
  - `verifyInstantClarityPhase3.ts:110`: expects legacy slug `marriage-delays` vs active `marriage-prospects-timing` *(unchanged — outside corrective scope)*.
  - `verifyOperationalFixes.ts:1717` (`npm run verify:i2`): expects only `PREP_QUEUE` in `wrangler.jsonc`; Phase 02 intentionally added `REPORT_QUEUE` (`cosmiccouncil-reports-queue`) *(unchanged — outside corrective scope)*.
- **New Open Technical Findings (`VERIFIED_OFFLINE` discovery; fixes deferred outside Phase 13):**
  - **`OPS-003` (`worker.prep.ts` Pure-Browser Drift & Bundle Weight):** Adding the Report Queue consumer to `worker.prep.ts` grew the dry-run `esbuild` bundle from `3.52 MiB` raw / `939.81 KiB` gz (`213` modules, `0 node:*`) to **`5.26 MiB` raw / `1,473.94 KiB` gz (`472` modules)** and pulls `node:crypto` (`platformSettings.ts`, `abuseGuard.ts`) and `node:async_hooks` (`backgroundTask.ts`). Supported by `nodejs_compat`, **but** must be verified for `128 MB` live isolate memory during `dry_run` deploy before activating `active` mode.
  - **`CI-MUT-001` (Pre-Existing Chart Intelligence Findings — Paused / Non-Consumer-Launch):** `buildNatalDedupDocument()` in `server/services/chartIntelligence/dedupBuilder.ts` mutates shared `residualConstraints` arrays inside `natalBundle.k08.planetaryResponsibilityProfiles` in place via `internRepeatedProse` (causing `verifyAnalyticalEquivalence.ts:273` mismatch), and `extractNatalTemporalCore` drops `tatkalika`/`panchadha` relationship parity (`verifyPhase2SnapshotIsolation.ts:359`). Logged honestly; Chart Intelligence remains paused pending founder authorization.
- **Held Live Order (Untouched):** `14ce9d8f-3d71-4dc9-905d-b72d83c2c04b` (*Marriage Prospects & Timing*, `$15.00`, `15,000` credits, `step_outputs_json` array `9,944` bytes) — **held pending operator decision**. Confirmed zero hardcoded references in `server/`.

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
| **`COM-006`** | Instant Clarity atomic checkout/refunds, ledger links & `recovery_hold` | **Critical (Financial)** | `IMPLEMENTED_VERIFIED_OFFLINE` *(Migration 053 applied live; isolated PG TX tests & dup-refund audit `UNVERIFIED_EXTERNAL`)* | **Yes (audit + PG TX)** | `053_instant_clarity_durable_execution_and_atomic_finance.sql`, `instantClarityCheckout.ts`, `reportWorker.ts`, `adminInstantClarity.ts`, `reports.ts` |
| **`OPS-001`** | Birth chart API provider & secret mismatch | **Critical (Operational)** | `LIVE_KEY_VERIFIED_CODE_SYNC_GAPS_OPEN` *(`FREE_ASTRO_API_KEY` verified live on both Workers; 3 sync checks remain)* | **Recommended pre-launch** | `profiles.ts:515, 714`, `instantClarityCheckout.ts:1080` |
| **`OPS-002`** | Missing landing-page showcase PNGs & `/favicon.png` | **Low–Medium (Asset)** | `OPEN_DEFERRED` | **Recommended pre-launch** | `components/landing/EditorialShowcaseSections.tsx` (7 `/assets/aistudio/*.png`), `index.html` (`/favicon.png`) |
| **`UX-001`** | Chat font-size preference ineffective / reverts | **Medium** | `CODE_FIXED_UNVERIFIED_LIVE` | **Recommended pre-launch** | `auth.ts`, `app.ts`, `MessageThread.tsx`, `ChatWorkspace.tsx` |
| **`QA-001`** | Analytical quality: temporal dates, terminology, categorical claims | **Medium–High (Quality)** | `OPEN_TRACKED_SEPARATELY` | **Tracked outside this turn** | Separate analytical QA phase (Master Modifiers untouched) |
| **`OPS-003`** | `worker.prep.ts` bundle grew to `5.41 MiB` raw / `1.47 MiB` gz & pulls 2 `node:*` modules (`nodejs_compat` required) | **Medium (Runtime)** | `IMPLEMENTED_VERIFIED_OFFLINE` *(live `128 MB` `workerd` check `UNVERIFIED_EXTERNAL`)* | **Verify in live deploy** | `worker.prep.ts`, `reportWorker.ts`, `platformSettings.ts`, `abuseGuard.ts`, `backgroundTask.ts` |
| **`CI-MUT-001`** | Pre-existing CI `dedupBuilder` in-place mutation of `residualConstraints` & `NatalTemporalCore` `tatkalika`/`panchadha` parity gap | **Medium (CI Paused)** | `OPEN_DEFERRED` *(found offline in Phase 13; CI remains paused)* | **No (CI paused)** | `dedupBuilder.ts:2191,2365`, `verifyAnalyticalEquivalence.ts:273`, `verifyPhase2SnapshotIsolation.ts:359` |
| **`MOD-054`** | Phase 06 Lifecycle Event Bus & Notifications (`054_lifecycle_events_and_notifications.sql`) | **High (Launch)** | `VERIFIED_PRODUCTION` *(migration applied live; full runtime smoke pending)* | **Smoke-verify live** | `054_lifecycle_events_and_notifications.sql`, `notifications.ts`, `NotificationBell.tsx` |
| **`MOD-055`** | Phase 07 Fund Classification `tx_type` Constraint & Account Centre/Deletion (`055_fund_classification_tx_types.sql`) | **High (Launch)** | `VERIFIED_PRODUCTION` *(migration applied live; full runtime smoke pending)* | **Smoke-verify live** | `055_fund_classification_tx_types.sql`, `server/routes/account.ts`, `AccountCentrePage.tsx` |
| **`MOD-056`** | Phase 09 Chat `Simple | Detailed` Dual Reading Modes (`056_chat_dual_reading_modes.sql`) | **Medium (Launch)** | `VERIFIED_PRODUCTION` *(migration applied live)* | **Applied** | `056_chat_dual_reading_modes.sql`, `server/routes/chat.ts` |
| **`MOD-P05-P12`** | Phases 05 (Chart Activation), 11 (Moments/Bell), 12 (Performance Zero Quality Loss) | **Medium (Launch)** | `IMPLEMENTED_VERIFIED_OFFLINE` *(live smoke check `UNVERIFIED_EXTERNAL`)* | **Smoke-verify live** | `verifyPhase05ChartActivation.ts` (`11/11`), `verifyPhase11Moments.ts` (`9/9`), `verifyPhase12Performance.ts` (`11/11`) |
| **`COM-007`** | Safe Instant Clarity cancellation, verified-debit refund RPC & batch sibling cap | **Critical (Financial)** | `IMPLEMENTED_VERIFIED_OFFLINE` *(Migration 057 applied live; dup-refund audit & isolated PG concurrency `UNVERIFIED_EXTERNAL`)* | **Yes (dup-refund + PG test)** | `057_instant_clarity_operational_stabilisation.sql`, `reports.ts`, `reportWorker.ts` |
| **`IC-DISP-001`** | Fire-and-forget `REPORT_QUEUE` dispatch stranding charged orders (`9b7c4cbf-...`) | **Critical (Operational)** | `IMPLEMENTED_VERIFIED_OFFLINE` *(live queue ingestion smoke test `UNVERIFIED_EXTERNAL`)* | **Yes (deploy both Workers)** | `reportWorker.ts`, `instantClarityCheckout.ts`, `reports.ts`, `adminInstantClarity.ts` |
| **`IC-LIFE-001`** | Misleading active spinner / Stage 1 display on held or undispatched orders + `/verify/` regex bug | **High (UX/Trust)** | `IMPLEMENTED_VERIFIED_OFFLINE` | **Yes (deploy main Worker)** | `lib/instantClarityLifecycle.ts`, `ReportOrderDetail.tsx`, `InstantClarityPage.tsx` |
| **`IC-CAT-001`** | Missing canonical Custom Consultation template (`0/0` active in prod) | **High (Commercial)** | `VERIFIED_PRODUCTION` *(provisioned via Migration 057; live E2E test pending)* | **Smoke-verify live** | `057_instant_clarity_operational_stabilisation.sql`, `instantClarity.ts`, `UniversalConsultationForm.tsx` |
| **`IC-REF-001`** | Permanent immutable copyable `consultation_ref` (`CC-<12 hex>`) | **Medium (Support/Audit)** | `VERIFIED_PRODUCTION` *(schema/backfill live via Migration 057; UI copy test pending)* | **Smoke-verify live** | `057_instant_clarity_operational_stabilisation.sql`, `ConsultationRefBadge.tsx`, `account.ts` |
| **`MOD-057`** | Migration 057 additive schema, immutable ref trigger, custom template & `cancel_report_order_atomic` | **Critical (Launch)** | `VERIFIED_PRODUCTION` *(all 7 post-migration DB checks passed per founder; PG concurrency `UNVERIFIED_EXTERNAL`; `058` reserved for ChatBot)* | **Applied** | `supabase/migrations/057_instant_clarity_operational_stabilisation.sql` |
| **`IC-VERIF-001`** | Verifier/AutoCorrect/Synthesis truncation & under-sized token ceilings (`CC-0E751145BFC5` `verify_initial`, `CC-18FE5FFD0900` `verify_initial_chunk_2`) | **Critical (Operational)** | `AWAITING_CONTROLLED_PRODUCTION_VERIFICATION` *(offline verified; live Admin settings + Worker deploy + Package telemetry pending)* | **Yes (deploy both Workers)** | `lib/instantClaritySchema.ts`, `server/services/instantClarityVerification.ts`, `server/workers/reportWorker.ts`, `server/services/platformSettings.ts`, `GlobalSettingsTab.tsx`, `ProductEditorialEditor.tsx` |
| **`IC-DIAG-001`** | Compact Diagnostic Summary export, Inspector `Published (Immutable)` vs terminal badge, coord-pair period regex, `consultationRef` backfill, adjudication & temporal telemetry | **Medium (Ops/Privacy)** | `IMPLEMENTED_VERIFIED_OFFLINE` *(live inspection pending)* | **Deploy both Workers** | `lib/instantClaritySchema.ts`, `server/workers/reportWorker.ts`, `server/routes/adminInstantClarity.ts`, `ReportOrderInspectorView.tsx` |
| **`IC-MULTI-001`** | Multi-chunk partition-scoped verification, claim attribution, cross-partition reconciliation, fail-closed global adjudication & deterministic guards (`CC-63A555C1BF46`) | **Critical (Analytical/Verification)** | `IMPLEMENTED_VERIFIED_OFFLINE` *(11 historical defects remain unclassified; controlled prod test pending)* | **Yes (deploy both Workers)** | `server/services/instantClarityVerification.ts`, `server/workers/reportWorker.ts`, `scripts/verifyInstantClarityCorrective.ts`, `scripts/verifyInstantClarityVerificationAndTrace.ts` |
| **`IC-COMPACT-001`** | Exception-based compact partition verification, `coverageIncomplete`/`overflowCount` fail-closed blocker, partition-aware truncation retries, compact adjudication JSON & `verifierAttempted`/`verifierParsed` telemetry (`CC-9AA6FB5F6EC3`) | **Critical (Verification/Telemetry)** | `IMPLEMENTED_VERIFIED_OFFLINE` *(raw truncated responses absent; controlled prod test pending)* | **Yes (deploy both Workers)** | `server/services/instantClarityVerification.ts`, `lib/instantClaritySchema.ts`, `server/workers/reportWorker.ts`, `server/routes/adminInstantClarity.ts`, `scripts/verifyInstantClarityCompactVerification.ts` |
| **`IC-TEMP-001`** | Temporal Intelligence restoration in `domain` mode, live regeneration, `includeTemporalRequested` flag & predictive consultation availability gating | **High (Analytical/Temporal)** | `IMPLEMENTED_VERIFIED_OFFLINE` *(live temporal regen & dual-chart smoke pending)* | **Yes (deploy both Workers)** | `server/services/chartIntelligenceSnapshotStore.ts`, `server/services/adaptiveCiConsultation.ts`, `server/workers/reportWorker.ts` |
| **`ACC-001`** | Worker route manifest missing `/api/account` & `/api/notifications`, wrong `profile_preparation_jobs` table ref, and silent `$0.00`/`0` fallback states | **High (Account/Routing)** | `IMPLEMENTED_VERIFIED_OFFLINE` *(local `/api/account/summary` returns `503` vs `404`; live smoke pending)* | **Yes (deploy main Worker)** | `server/lib/apiRoutesManifest.ts`, `server/routes/account.ts`, `components/app/AuthContext.tsx`, `components/app/AppLayout.tsx`, `components/app/AccountCentrePage.tsx` |
| **`IC-OPS-HEARTBEAT`** | Mid-call lease heartbeat timer & `REPORT_LEASE_SECONDS` env override for timeouts `>150s` | **Medium (Operational)** | `OPEN_DEFERRED` *(keep defaults `120s`/`90s`/`120s` within `180s` lease)* | **No (with default timeouts)** | `server/workers/reportWorker.ts` |
| **`OPS-004-IMG`** | Supabase Storage image migration status (`lib/supabaseAssets.ts` public bucket URLs) | **Low–Medium (Asset)** | `UNVERIFIED_EXTERNAL` | **Confirm before launch** | `lib/supabaseAssets.ts`, `public/` (paired with `OPS-002`) |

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

### `IC-COMPACT-001` (Extended — §07), `IC-CUSTOM-ROUTE-001` (§09), `IC-PROMPT-PROV-001` (§10), `IC-AC-METH-001` (§11)
- **Status:** `IMPLEMENTED_VERIFIED_OFFLINE` (`READY_FOR_CONTROLLED_DEPLOYMENT_PREPARATION`, `2026-12-25`; full details in `docs/INSTANT_CLARITY_CLOSURE_AND_HANDOVER.md` §10).
- **`IC-COMPACT-001` (§07 Verification Completion & Overflow Recovery):** Added bounded overflow continuations (`1`/`chunk`, `1`/`adj`), bounded section-preserving sub-partitioning (`depth 1`, `max 8`), `deadlineAtMs` guard, contradiction non-discard, and explicit fail-closed clearing (`coverageIncomplete === false && overflowCount === 0`) across `verify_initial`, `verify_post_correction`, and adjudication. Caveat: `CC-9AA6FB5F6EC3` raw truncated verifier responses remain absent; `CC-63A555C1BF46`'s 11 remaining defects remain unclassified (no live trace JSON on disk).
- **`IC-CUSTOM-ROUTE-001` (§09 Custom Vedic Specialist Routing):** Reuses `classifyAdaptiveCiRouting` strictly for Custom Vedic templates (`is_custom_order_template === true || slug === 'custom-consultation-template'`) with empty configured `specialistModifiers`. Package modifiers untouched. Persisted/reused in `checkpoint_json.customSpecialistRouting` and follow-up `orchestration_meta`; internal `routingUsd` tracked at `$0` extra customer debit.
- **`IC-PROMPT-PROV-001` (§10 Prompt Provenance & Fail-Closed Guard):** Added prompt-body-free `promptResolution` and `EffectiveInstantClarityConfigSources.specialistModifiers` (`'override' | 'custom_routing' | 'none'`) on `ReportOrderTrace` and compact `ReportOrderDiagnosticSummary`. Missing/empty/unavailable required Specialist or core Vedic prompt fails closed (`REQUIRED_PROMPT_MISSING`, atomic refund, persisted trace, zero generic substitution).
- **`IC-AC-METH-001` (§11 AutoCorrect Methodology Preservation — Updated `2026-12-25`):** Passes original resolved synthesis methodology into `verifyAndAutoCorrectConsultation()` framed as a subordinate preservation framework. Raised `MAX_AUTOCORRECT_METHODOLOGY_CHARS` from `32_000` to **`96_000`** with **priority-aware water-filling** (`master_prompt`/`general_modifier`/`specialist:*` tier 1, `temporal_modifier` tier 2, `comprehensive_modifier` tier 3, `output_format` tier 4) and explicit non-silent truncation telemetry (`autoCorrectMethodologyTruncated`, `autoCorrectMethodologyTruncatedKeys`, `autoCorrectMethodologyRawChars`, `autoCorrectMethodologyRenderedChars`) in header notice, trace, and Diagnostic Summary (zero prompt bodies leaked).
- **`IC-VEDIC-ONLY-001` (Permanent Vedic-Exclusive Product Scope, `IMPLEMENTED_VERIFIED_OFFLINE`, `2026-12-25`; full addendum in `docs/INSTANT_CLARITY_CLOSURE_AND_HANDOVER.md` §11):** Instant Clarity is permanently **Vedic-exclusive (Sidereal / Lahiri)**. Enforced across UI (`UniversalConsultationForm`, `PackageDetailSheet`, `ReportsStore`, `consultationDraftStorage`, `OrdersDiagnosticsTab`), public catalogues (`GET /api/instant-clarity/catalog`, preview, `GET /api/reports/catalog`), checkout/batch (`400 VEDIC_ONLY_REPORT` before debit/activation, default `'vedic'`), Admin test-order/retry, queue consumer (`vedic_only_rejected` ack), and worker (`VEDIC_ONLY_REPORT` atomic refund, `0` LLM calls). Historical Western orders/reports/financials/follow-ups, Admin inspection, `053` SQL migration (untouched), and shared Western modules outside Instant Clarity (Chat, Companions, Dashboard, ChartViewer, BirthChartPage, Apps) are preserved intact. `0` new DB migrations.
- **`IC-AUDIT-CLOSURE-001` (Final Audit Corrections & Closure, `IMPLEMENTED_VERIFIED_OFFLINE` / `UNVERIFIED_LIVE`, `2026-12-25`; full details in `docs/INSTANT_CLARITY_CLOSURE_AND_HANDOVER.md` §13):** Closed `comprehensive_modifier` requiredness parity in `reportWorker.ts`, shared bounded recovery allowance (`recoveryAttemptsUsed`, max `1` recovery beyond planned passes across truncation + deterministic integrity; final synthesis pass only on multi-pass), Prompt Library + IC settings readiness cache invalidation (`admin.ts`, `adminInstantClarity.ts`), `ProductEditorialEditor.tsx` truthfulness under `deterministic_only`, and Reliability Register fidelity (`Layer 01–04`, exact `AC01–AC12`, `76/76` verbatim Section 3 untouched, separate `AU01–AU04` incl. read-only legacy override check & live `34`/`27`/`aci_psychology` clarification). **Verified offline:** `12/12` suites PASS (`151/151`, `Completion 24/24`), `cf:validate OK`, `npm run build PASS (3,086 modules, 37.07s)`. `tsc --noEmit`: `OUTSTANDING_FOR_CI` (`4 GB` container).
- **Previously Noted Test Failures (Resolved `2026-12-25`):**
  - `scripts/verifyPhase02DurableExecution.ts` Test 3: outdated 5-key `generation_tokens_json` assertion updated to include `verifierCalls: 0, adjudicationCalls: 0, autoCorrectCalls: 0` → **`10/10 PASS`**.
  - `scripts/verifyInstantClarityEndToEnd.ts` Scenario 4: obsolete Western report execution scenario replaced with Vedic-exclusive rejection (`VEDIC_ONLY_REPORT`, `0` LLM calls) + Western Chat/Dashboard preservation check → **`10/10 PASS`**.

---

## Retained Pre-Launch Deployment & Regression Gates

1. **Operator live pricing update (`COM-005`):** Resolved live per founder (2026-12-23).
2. **Operator astrology provider / secret alignment (`OPS-001`):** `FREE_ASTRO_API_KEY` verified live on both Workers per founder; 3 remaining synchronous `isAstrologyApiConfigured()` checks queued for follow-up remediation.
3. **Complete live functional negative tests:** Direct `PATCH /rest/v1/users`, wallet/snapshot RPC client rejection, financial table & translation direct write blocks, `V3` column-privilege output archival, fresh referral signup (`reward_credits = 0`), report translation create/read, and `UX-001` font-size persistence test.
4. **MANDATORY LAUNCH GATE — Resolve `COM-003` (External Payment Settlement):** `UNVERIFIED_EXTERNAL` / `OPEN_DEFERRED_FOR_PAYMENT_ENABLE`. Remains a **separate, unresolved launch blocker** until atomic settlement RPC + Dodo live config/6 USD products are independently verified live by the operator.
5. **Apply & Verify Pending Live SQL Migrations (`053`, `054`, `055`, `056`+):** `UNVERIFIED_EXTERNAL`. Run preflight, apply in order, mark `14ce9d8f-3d71-4dc9-905d-b72d83c2c04b` `recovery_hold = true`, run post-migration verification SQL, and run isolated PostgreSQL TX tests (`COM-006`).
6. **Cloudflare Queue / DLQ / Secrets / Worker Deploys:** `UNVERIFIED_EXTERNAL`. Provision `cosmiccouncil-reports-queue` (and DLQ if desired), set `REPORT_RECOVERY_EXCLUDED_ORDER_IDS=14ce9d8f-3d71-4dc9-905d-b72d83c2c04b`, deploy `cosmiccouncil-prep` in `dry_run` mode first (verifying `OPS-003` `128 MB` isolate memory), verify candidates, switch to `active`, then deploy `cosmic-chatbot-saas`.
7. **Supabase Storage Image Migration & `OPS-002` Assets:** `UNVERIFIED_EXTERNAL` — confirm Supabase Storage bucket migration status and missing 7 `/assets/aistudio/*.png` files + `/favicon.png`.
8. **Live Orders `14ce9d8f-3d71-4dc9-905d-b72d83c2c04b` & `9b7c4cbf-01ba-484a-908c-be9ef4db3934`:** **Held pending separate operator decision** (never auto-retried, never auto-refunded, never mutated).
9. **Local full TypeScript check (`npx tsc --noEmit`):** **`OUTSTANDING_FOR_CI`** (`2026-12-25` — sandbox `4.0Gi` RAM / `0B` swap OOMs `tsc`); run `NODE_OPTIONS="--max-old-space-size=4096" npm run lint` in CI/operator machine prior to production deploy.
10. **Historical migration inventory (updated `2026-12-25`):** Migrations `001–047` and `049–057` are present on disk in `supabase/migrations/`; `draft_048_instant_clarity_modernization.sql` is in `supabase/migrations/drafts/`; **`051`–`057` are applied live**; **`058` is reserved for the separate ChatBot workstream**; zero new migrations are required for current Instant Clarity corrections.
