# Chart Intelligence Plan — Permanent Entry Point

> **Status (`2026-12-12`):** **Strategically Paused at Checkpoint `C3` (Partial `IMPLEMENTED` / `UNVERIFIED_OFFLINE`) — Retained Unchanged In-Repo.**  
> **Consumer Launch Priority:** CosmicCouncil is prioritizing its immediate consumer launch (Videos, independent Chart Insights, multi-tradition Consultation, Consultants, Mini-Apps, and Deep Research Reports). Completing Chart Intelligence (`C3–C9`, `I3–I4`) is **no longer a prerequisite for consumer launch**. Existing UI menus, routes, APIs, access policies, and infrastructure remain intact as-is; Admin-only restrictions and consumer availability changes are deferred, not approved.

---

## 1. What Chart Intelligence Is

Chart Intelligence is CosmicCouncil's deterministic 6-layer Vedic Sidereal analytical engine, workstation, and evidence-grounded investigation pipeline residing in this repository (`middlesun/Cosmic-Chatbot-SAAS`):

- **Foundational V2 Engine (`server/services/v2Engine/`):** Raw provider acquisition (`Layer A`), normalized master chart (`Layer B`), frozen canonical input (`Layer C`), and classical Shadbala / Bhavabala / Associated strength computation (`canonicalStrength/`).
- **Natal & Structural Kernel (`server/services/analyticalKernel/`):** `K01–K10` evidence provenance, atomic states, non-circular authority, typed relational/dispositor graph, interaction & yoga/dosha qualification, structural dominance/bottlenecks, conflict reconciliation, 9-domain deliverability (`38` subfunctions), chronology baseline, and `K10` deterministic adjudication & `REFINE`.
- **Quantitative (`Q01–Q08`) & Temporal (`T01–T08`) Kernels:** Normalization & eligibility (`Q01`), Planetary Health (`Q02`), Ascendant Health (`Q03`), Planetary Authority (`Q04`), Yoga/Dosha Strength (`Q05–Q06`), Comparative Profiles (`Q07`), Birth-Time Sensitivity (`Q08`), and exact half-open interval chronology, period authority, transit contacts, Strong Kleene activation, life phases, convergence, candidate windows, and historical/prospective `PAR` evaluation (`T01–T08`).
- **Reliability Governance (`R01–R09`):** Qualification, interaction, authority, deliverability, temporal, graph/math (`R07` in `ruleRegistry.ts`), verification, and adjudication registries (`R02` planetary-state semantics live under `K02` / `ruleRegistry.ts` and rule-level IDs).
- **Projection, Toolkit & Orchestration:** `server/services/chartIntelligence/` (bridge, compression, selective slices, frames, lazy lineage), `server/services/analyticalToolkit/` (`AT01–AT08`, `82` registered interfaces, `R0–R3` progressive retrieval), and `server/services/orchestration/` (`O01–O12` framing, blind lenses, counter-analysis, `K10` adjudication, `C5` memory, expression).
- **Workstation UI (`components/app/intelligence/`):** 14 pillars (including D1–D60 Birth Chart, Kundli overlays, Chart Structure, Life Domains, Timing Intelligence, Analytical Reliability, Workstation Canvas, and admin-only Model Lab `OAR-01`–`OAR-10`).

---

## 2. Why Development Is Strategically Paused

1. **Consumer Product Launch Focus:** Shipping the core consumer experience cleanly does not require finishing canonical 4-endpoint `C3–C9` recovery or commercializing a professional research workstation on day one.
2. **Preservation Over Replacement:** This pause is a **scheduling and launch-requirement pause**, **not** an abandonment, decommissioning, UI removal, or prompt-based replacement of deterministic Vedic intelligence.
3. **Retained Unchanged In-Repo:** Chart Intelligence (sidebar menu, dashboard, routes, APIs, access policies, database, and Cloudflare infrastructure) remains **unchanged as-is**. Admin-only restrictions and consumer-facing availability decisions are **deferred, not approved for implementation**; any CI dependencies affecting Chat, Reports, Timing, or other consumer modules will be addressed individually when working on those modules.

---

## 3. Current Implementation & Verification Snapshot

| Track / Checkpoint | Current Status on Disk | Critical Summary |
|---|---|---|
| **`C0` – `C1`** | `VERIFIED_OFFLINE` | Baseline `12a95f8e378a4ec646021c88d3c92` audited (`877/877`); `worker.prep.ts` cold-isolate env sync fixed & verified (`11/11`). |
| **`C2-A` – `C2-D`** | `VERIFIED_OFFLINE` *(latest verified offline checkpoint)* | Canonical 4-endpoint acquisition/checkpointing built (`039` authored, **not applied live**); `1` bounded `4/4` capture (`3× 200`, `vedic_kp 429`) yielded sanitized partial fixture (`freeastroapi-v2-synthetic-layer-a-sanitized.json`). |
| **`C3`** | `IMPLEMENTED` *(Partial / **`UNVERIFIED_OFFLINE`**)* | `C3.1`, `C3.3–C3.6` exist on disk; **`C3.2` (`vedic_kp` capture) incomplete**; `testC3CanonicalBridgeRateLimitAndFreshness` in `scripts/verifyOperationalFixes.ts` is broken and excluded in `tsconfig.json`. Runtime `tsc --noEmit` + `vite build` pass. |
| **`C4` – `C9`, `I3` – `I4`** | `NOT_STARTED` / **Paused** | `Q03` `N06`/`structural_density` fix (`C4`), downstream parity (`C5`), UI audit (`C6`), release (`C7`), canonical canary (`C8`), all-profile rollout (`C9`) paused pending founder authorization. |
| **Live Cloud Infrastructure** | Pre-canary provisioned; Workers not running `C2/C3` | Supabase `036–038` live (`039` unapplied); Cloudflare `cosmiccouncil-prep` holds `Hello World` template with `PREP_CRON_CATCHUP_ENABLED=false` & `PREP_CANARY_PROFILE_ID` (`Chris 6`). |

---

## 4. Authoritative Documentation Hierarchy & Reading Order

Follow this exact reading order before proposing or modifying any Chart Intelligence code, migration, or workflow:

1. [`Chart Intelligence Plan/README.md`](./README.md) *(this entry point)*
2. [`Chart Intelligence Plan/STRATEGIC_DECISION.md`](./STRATEGIC_DECISION.md) *(commercial separation & preservation boundaries)*
3. [`Chart Intelligence Plan/RESUMPTION_CHECKPOINT.md`](./RESUMPTION_CHECKPOINT.md) *(exact `C0–C3` state, blockers, DB/Worker lock status, and restart prerequisites)*
4. [`Chart Intelligence Plan/CHART_INTELLIGENCE_MASTER_HANDOVER.md`](./CHART_INTELLIGENCE_MASTER_HANDOVER.md) *(comprehensive strategic handover + Workspace Reconciliation & Factual Discrepancy Addendum)*
5. [`/AGENTS.md`](../AGENTS.md) *(operating constitution, mathematical invariants, UX/security rules, 7-step handover)*
6. [`/docs/CHART_INTELLIGENCE_OPERATIONALISATION_MASTER_PLAN.md`](../docs/CHART_INTELLIGENCE_OPERATIONALISATION_MASTER_PLAN.md) *(§0 Binding Architectural Preservation Mandate + `C0–C9` / `I3–I4` gates)*
7. [`/docs/CHART_INTELLIGENCE_OPERATIONALISATION_CHANGELOG.md`](../docs/CHART_INTELLIGENCE_OPERATIONALISATION_CHANGELOG.md) *(append-only chronological verification ledger)*
8. [`/docs/OPERATIONS_AND_SCALABILITY_MASTER_REFERENCE.md`](../docs/OPERATIONS_AND_SCALABILITY_MASTER_REFERENCE.md) & [`/docs/PROJECT_STATUS.md`](../docs/PROJECT_STATUS.md)

### Subfolder Indexes
- [`Development/`](./Development/README.md) — Index to operational plans, checkpoints (`DEV07–DEV10`, `P0–P8`), issue registers, specs, and roadmaps in `/docs/`
- [`Specifications/`](./Specifications/README.md) — Map from V2, `K01–K10`, `Q01–Q08`, `T01–T08`, `R01–R09`, `AT01–AT08`, and `O01–O12` concepts to exact source modules & UI surfaces
- [`Verification/`](./Verification/README.md) — Inventory of verification scripts, sanitized fixtures, recorded baselines, broken tests, and open parity checks
- [`Future Development/`](./Future%20Development/README.md) — Deferred, non-approved future research & commercial opportunities

---

## 5. Exact Instructions for Resuming Development

1. **Reconcile Repository Integrity First:** Remember AI Studio workspaces omit `.git`. Reconcile tracked files and local diffs against the canonical GitHub baseline (`middlesun/Cosmic-Chatbot-SAAS`) and `/exports/*.zip` hashes before assuming file completeness (`AGENTS.md` §5.1.4).
2. **Verify Live Environment State (Read-Only):** Confirm live Supabase migrations (`038` vs `039`), Cloudflare `cosmiccouncil-prep` deployment state, `PREP_CRON_CATCHUP_ENABLED=false`, and `PREP_CANARY_PROFILE_ID` lock before planning live actions.
3. **Close `C3` Before Touching `C4`:**
   - Reproduce the `C2-D` offline baseline (`14/14` in `scripts/verifyOperationalFixes.ts` once `C3` test harness conflicts are separated/repaired).
   - Obtain explicit founder approval to run a strictly bounded live FreeAstroAPI `vedic_kp` capture (`C3.2`) and update the sanitized fixture.
   - Repair `testC3CanonicalBridgeRateLimitAndFreshness` in `scripts/verifyOperationalFixes.ts` (and remove its temporary exclusion from `tsconfig.json`), then pass full offline `C3` acceptance (`C3.1–C3.6` + `verifyAnalyticalEquivalence.ts` + `tsc --noEmit` + `vite build`).
4. **Proceed Strictly in `C4–C9` Sequence:** Never skip `C4` (`Q03` `N06` math fix under `Q01`), `C5` (downstream offline full-canonical parity & `128 MB` resource audit), `C6` (14-pillar UI honesty), `C7` (release package), `C8` (authorized `Chris 6` canary), or `C9` (controlled activation).
5. **Respect Zero-Alteration & Zero-Spend Rules:** Never modify formulas, weights, thresholds, or evidence gates outside an approved checkpoint under `/docs/CHART_INTELLIGENCE_OPERATIONALISATION_MASTER_PLAN.md` §0, and never trigger live deployments, SQL migrations, or paid API calls without explicit founder signoff.
