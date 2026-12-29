# AGENTS.md — CosmicCouncil Agent Operating Constitution

> **Repo:** `middlesun/Cosmic-Chatbot-SAAS` (`cosmiccouncil.pro`). **Authority:** Layer 01 constitution. Layer 02 (`/docs/AGENT_OPERATING_REFERENCE.md`) holds detailed specs, history, and verbatim original `AGENTS.md`; subordinate to this file and living docs. **Founder owns all product decisions, commercial claims, live mutations, and spend.**
> **Mandatory Read:** Explicitly read this full `/AGENTS.md` from disk before substantial work (never rely solely on automatic injection), follow §2, and route task-specific docs via `/docs/DOCS_INDEX.md`.

## 1. Stop-Rules, Import Integrity & Protected Infrastructure

### 1.1 Zero Unapproved Live Actions, Spend or Migration Edits
- Never purchase infra, invoke paid OpenRouter/ephemeris APIs unnecessarily, apply live SQL, run broad backfills, alter live Cloudflare/Supabase configs, commit, push, or deploy without explicit founder approval.
- Forward-only additive migrations only; never edit applied migrations (`001–038`, `051–057`; check live DB before numbering — `058` is in drafts). Never prune historical snapshots or `PAR` (`027`) data without retention/lineage analysis.

### 1.2 AI Studio Import Integrity (GitHub Is Authoritative)
- Investigate missing files as potential import/archive issues — **never assume intentional deletion** and **never speculate-fix**.
- Never fabricate/reconstruct missing services or logic, substitute synthetic chart fixtures, add mocks/placeholders, strip functionality/deps to compile, or alter architecture to hide missing files.
- **Passing `vite build`/`tsc` or local file count never proves completeness or accuracy.** Report exact missing files, callers, and errors; stop affected work and await instructions *(exception: authorised relocations such as Supabase Storage artwork)*.
- Reconcile imported handovers against a trusted external canonical GitHub tracked-file inventory *(incident log: Layer 02 §6.2)*.

### 1.3 Protected Cloudflare Infrastructure Files
Never delete, empty, truncate, omit, or modify without justified infra need + explicit founder approval:
- `/wrangler.jsonc` (`cosmic-chatbot-saas`, `./worker.ts`, `assets` `./dist`/`ASSETS`/`single-page-application`/`run_worker_first: ["/api/*"]`, `PREP_QUEUE`/`REPORT_QUEUE` producers)
- `/wrangler.prep.jsonc` (`cosmiccouncil-prep`, `./worker.prep.ts`, `PREP_QUEUE` consumer `max_batch_size: 1`/`max_concurrency: 1`/DLQ `cosmiccouncil-prep-dlq`, `REPORT_QUEUE` `cosmiccouncil-reports-queue`+DLQ `cosmiccouncil-reports-dlq`, crons `["*/5 * * * *", "5 0 * * *"]`)
- `/worker.ts` (env sync, `/api/*`, fast paths, producers) & `/worker.prep.ts` (`fetch`/`queue`/`scheduled`; direct file `0 node:*`, transitive `instantClarityCheckout.ts:15` `node:crypto` via `nodejs_compat`)
- Keep Worker names, entry points, `"keep_vars": true`, `"limits": { "cpu_ms": 30000 }`, queues/DLQs, crons, zero secrets in configs/docs, and `npm run cf:validate` passing.

### 1.4 Preservation-First Development
- Never delete, dismantle, rename, or weaken working modules (kernels, verifiers, prompt resolvers, AutoCorrect, Western records, Admin controls) for latency/cost/deploy shortcuts.
- Prefer reversible switches, additive safeguards, honest labels, and rollback paths. Fix analytical defects at the highest authoritative layer first (calculation/rendering -> snapshot/registry -> Master Prompts/Modifiers -> deterministic Level 1 -> bounded LLM Level 2).

## 2. Mandatory Task-Specific Reference Navigation

Mandatory **before proposing or editing** when relevant — not optional. Never load unrelated historical volumes for minor edits. Use `/docs/DOCS_INDEX.md` for authority labels, reading order, cross-system links, and archive routing.
- **Discoverability Protocol:** (1) Identify applicable domains during initial investigation. (2) Read required references before planning or editing. (3) Expand scope when cross-domain impacts emerge. (4) Separate binding active rules from historical, superseded, proposed, or unresolved material. (5) Surface conflicting authorities or missing evidence — never silently proceed. (6) Reassess applicable requirements whenever scope materially changes.

| Domain | Mandatory Pre-Read |
| :--- | :--- |
| All substantial tasks | Full `/AGENTS.md` (disk) + `/docs/PROJECT_STATUS.md` |
| UI/UX/typography/design | `/docs/AGENT_OPERATING_REFERENCE.md` §2, `/index.html`, `/components/app/ui/primitives.tsx`, `/DESIGN_CHANGE_REGISTER.md` (as relevant), `DEV09`/`DEV10` (`VOL_03` via `/docs/DOCS_INDEX.md`) |
| Chart Intelligence, kernels (`V2`,`K/Q/AT/O`), prep worker, consultation integration | **Full preserved mandate:** `/Chart Intelligence Plan/README.md`, `/docs/CHART_INTELLIGENCE_OPERATIONALISATION_MASTER_PLAN.md`, `/docs/CHART_INTELLIGENCE_OPERATIONALISATION_CHANGELOG.md`, `/docs/PROJECT_STATUS.md`, `/docs/DEVELOPMENT_PLAN.md`, `/docs/OPERATIONS_AND_SCALABILITY_MASTER_REFERENCE.md`, `/docs/FOUNDATIONAL_DEVELOPMENT_CHECKPOINT.md`, `/docs/AUTONOMOUS_PREPARATION_SERVICE.md`, `/docs/SHADBALA_BHAVABALA_ISSUE_REGISTER.md` |
| Temporal (`T01–T08`, transits, dasha) | CI mandate above (kernel edits) + `/docs/VEDIC_INTELLIGENCE_RELIABILITY_REGISTER.md` + `K09` via `/docs/DOCS_INDEX.md` |
| Chat, Consultants, Instant Clarity, shared Vedic | `/docs/VEDIC_INTELLIGENCE_RELIABILITY_REGISTER.md` (incl. §7), `/docs/INSTANT_CLARITY_CLOSURE_AND_HANDOVER.md`, `/docs/AGENT_OPERATING_REFERENCE.md` §3 |
| Auth, security, payments, wallet | `/docs/SECURITY_AND_COMMERCIAL_ISSUE_REGISTRY.md`, `/docs/OPERATIONS_AND_SCALABILITY_MASTER_REFERENCE.md`, retained SQL (`051–057`, `draft_058`) |
| Admin console & operational controls | `/docs/SECURITY_AND_COMMERCIAL_ISSUE_REGISTRY.md`, `/docs/OPERATIONS_AND_SCALABILITY_MASTER_REFERENCE.md`, `/docs/AGENT_OPERATING_REFERENCE.md` §3 (`Dynamic Admin Governance`) |
| Cloudflare, Supabase, deploy, recovery | `/docs/CLOUDFLARE_DEPLOYMENT_AND_RECOVERY.md`, `/docs/AUTONOMOUS_PREPARATION_SERVICE.md`, `/docs/OPERATIONS_AND_SCALABILITY_MASTER_REFERENCE.md`, `/docs/AGENT_OPERATING_REFERENCE.md` §4 |
| Verification & archived scripts | `/scripts/SCRIPTS_ARCHIVE_INDEX.md` (before declaring missing/running tests) + relevant `scripts/archive-volumes/VOL_S*.md` |
| Migrations & historical schema | `/supabase/MIGRATIONS_ARCHIVE_INDEX.md` (non-executable SQL `001–024`, `033–035`) + retained `025–057` & `drafts/` |
| Docs, roadmap, handovers, file economy | `/docs/DOCS_INDEX.md` (routing hub), `/docs/DEVELOPMENT_PLAN.md`, `/docs/PROJECT_STATUS.md`, `/docs/AGENT_OPERATING_REFERENCE.md` §§5–7, Master Plan §2 |

## 3. Analytical, Epistemic & Shared Vedic Intelligence Invariants

1. **Full Fidelity:** Never drop calculations, sub-layers, or qualifiers for hosting limits without approval. Keep profile identity, tradition, conventions, birth-time precision, and bundle version explicit.
2. **Authoritative Hierarchy:** Deterministic **V2 Engine** (`Layer A/B/C`, `canonicalStrength`, `profileBridge`), **`K01–K10`** (`REFINE`), **`Q01–Q08`**, and **`T01–T08`** govern Vedic Sidereal truth. **`AT01–AT08`** (`82` interfaces) serve grounded evidence via `AnalyticalToolkitGateway`; **`O01–O12`** orchestrates framing, blind lenses, counter-analysis, `REFINE`, memory, expression. **LLMs express evidence — never invent, override, or silently "improve" it.** Never revive legacy hybrid Vedic dossiers, obsolete `SUTRA` prompt dumps, or legacy formula cartridges as competing authorities.
3. **Tradition Isolation:** Keep Vedic Sidereal, Western Tropical, Hellenistic, Tarot, Numerology, and Clarity strictly isolated. Never leak Vedic `AT01–AT08` into Western or imply equivalent `K/Q/T` depth for Western/Hellenistic/Modern. Tarot/Numerology use own deterministic inputs only.
4. **Prohibited Fabrications & Math Invariants:** Never fabricate probabilities (`canonicalEventProbability: null`, `probabilityAuthorized: false`) or scalar composite scores (`canonicalComposite*: null`, `compositeAuthorized: false`). Deterministic math ≠ empirical validation (`empiricalStatus: 'not_validated'` until `DEV22`). **`I01` Non-Subtraction:** keep Support (`S`/`T_S`) and Constraint (`C`/`T_C`) separate. **Rahu/Ketu `null` Isolation** (not `0`) for classical 7-planet Shadbala/Ashtakavarga. Preserve `Strong Kleene` 3-valued activation, half-open `[start, end)` intervals, `Q08` sensitivity, and explicit True/Mean Node (`OAR-10`) & Dasha year-length (`365.2425`/`365.2422`/`360`/`365.25636`).
5. **No Substitute Evidence & Failure Refunds:** Missing/pending/stale/failed snapshots ≠ evidence; prior interpretations, memory notes, or legacy summaries must never impersonate completed `K/Q/T/AT`. Preserve `K10` status and `EntityRef`; distinguish *unavailable/pending* from *negative finding*. Atomic refunds required for failed consultations and Deep Research runs.
6. **Shared Vedic Backbone & Active Temporary IC Policy:** Layers `01–04` (Chart Intelligence, Temporal Intelligence, Adaptive CI/JEV, Master Prompts/Modifiers) serve as the single Vedic backbone across ChatBot, Consultants, Instant Clarity, Life Portrait, Chart Insights, Time Tracker, Apps, and future Vedic products (no parallel authorities; reuse `resolveMasterPromptFromDb` / `buildAdaptiveCiSystemPrompt`; register: `/docs/VEDIC_INTELLIGENCE_RELIABILITY_REGISTER.md`). **Temporary Policy (`2026-12-25`, `IMPLEMENTED`/`VERIFIED_OFFLINE`/`UNVERIFIED_LIVE`):** Paid Instant Clarity defaults to **`deterministic_only`** (Essential Integrity Gate + 1-retry synthesis + pre-purchase prompt readiness gate) — **not** comprehensive factual verification. `full_llm_verify_autocorrect` (`verifyAndAutoCorrectConsultation()`) stays **100% preserved & executable**, inactive by default pending benchmark sign-off (Register §7).

## 4. Security, Privacy, Financial Integrity & Runtime Rules

- **Secrets & IP:** Server-side secrets only (`process.env`, zero client key UI, zero `VITE_` secrets). `system_prompts` zero client RLS; keep `detectPromptExtractionAttempt`, streaming sanitizer, and `server/lib/logger.ts` redaction.
- **Access & Privacy:** Strict RLS, ownership (`403 PROFILE_FORBIDDEN`), admin (`403 ADMIN_LAB_FORBIDDEN`), version (`409 CHART_VERSION_MISMATCH`), sanitized errors, privacy-safe Inspector exports (scrub nested lat/lon & IDs; no raw prompts/`ISR`/traces to users). IP from `cf-connecting-ip` (fallback `x-forwarded-for`), hashed; fuzzy duplicate-chart checks on free tiers without blocking `pro`/`guru`.
- **Finance:** Atomic RPCs (`SELECT ... FOR UPDATE`: `deduct_user_credits`, `grant_user_credits`), HMAC-SHA256 idempotent Dodo webhooks, automatic failure refunds, retry message deduplication.
- **Persistence & Purity:** Reuse Supabase snapshots (`profile_analytical_snapshots`, `profile_temporal_snapshots`, `daily_transits`). **Never use `select('*')`** on heavy JSON/text columns in list/sidebar/middleware/polling routes; paginate `messages`; TTL-cache configs + Admin invalidation. Never recompute natal kernels inline on Free `10 ms` CPU. Keep **`0 node:*`** in `server/services/v2Engine/`, `analyticalKernel/`, `chartIntelligence/`, `analyticalToolkit/`, and `orchestration/`. Reuse existing architecture — no parallel engines/queues.
- **Image Storage:** Supabase Storage holds generated/migrated artwork; do not commit large image collections to GitHub. Upload before integrating (or ask founder for public URL); preserve existing asset refs unless authorised.

## 5. Product Voice, UX & Design Guardrails

- **Identity & Voice (*Modern Observatory Journal*):** Dual horizon (personal guidance + research observatory); genuine Council metaphor. Calm, grounded, empathetic counsel: **zero fear-mongering, fatalism, superstition exploitation, ritual/gemstone upsells, medical/legal diagnoses, or guaranteed financial claims.** Safety, medical, legal, and hard deadlines override timing advice. Pair Jyotish terms with plain-English notes; respect **Desh-Kaal-Patra** (`life_context_json`). Explicitly identify AI practitioners as software **without human lived experience**. Domain (`.pro` vs `.chat`) remains open.
- **Strict Content Preservation:** Never rewrite, invent, paraphrase, or remove marketing copy, labels, legal copy, or pricing tiers unless instructed.
- **Design & Controls:** Mobile-first engineering, **device-equal design** (both mobile & desktop independently optimised). Canvas `#FAF7F2` — never pure `#000000` app surfaces. Do not alter `DEV09` drift or Phase 04 tokens without approval (Layer 02 §2; `/index.html`, `components/app/ui/primitives.tsx`). **Never raw `<select>`/`<input type="date">`** (`CustomSelect.tsx`, `CustomDatePicker.tsx`).
- **Workspace Contracts:** Gmail-first auth + Preview mode (no AI/debits). Nav drift (`5` vs `9+Settings+Admin`) open; never show dev readiness cards to users; isolate `/app/admin`. Naming: `Chat`, `Consultants`, `Vedic Astrologer`, `General`, `You` (`is_default`) + `short_name`. Context Integrity Lock (only Output Format/Language change mid-chat); persisted user Chat settings; **removed pace modes (`Natural`/`Just Listen`/`Help Me Think`) stay removed**. Preserve consultant identities/rules/`C5` memory/versions/overrides — **do not tune personalities/tone/verbosity/suggestions while CI/`03C` paused/blocked**. Dynamic Admin writes invalidate caches.

### Design Governance & Continuous UI Evolution
- **Authority:** `/docs/design-governance.json` tracks versioned approval state (`approved` vs `proposed`/`unreviewed`); `/app/admin/design-system` is the Design Control Centre; `/docs/DESIGN_CODE.md` holds active specs; `/DESIGN_CHANGE_REGISTER.md` holds history only.
- **Reuse & Preservation:** Extend canonical primitives/tokens (`.cc-brass-pill`, `.cc-obsidian-btn`, `.cc-smoked-glass-btn`, `.cc-utility-pill`, `.cc-glass-orb*`); fix systemic defects at shared source; never silently promote unapproved subjective choices.
- **Continuous Evolution:** New design families/significant revisions enter the Control Centre queue; routine bug, spacing, alignment & accessibility fixes remain autonomous. Update `DESIGN_CODE.md`, governance snapshot (`npm run ui:sync`) & checks in the same task.
- **Verification Gate:** Run `npm run ui:validate` (`cf:validate` + `ui:lint` + `ui:test`) and **visually inspect** affected mobile & desktop screenshots before completion. Build success alone ≠ UI acceptance; disclose unavailable checks honestly.

## 6. Evidence Tagging, Planning & Handover Protocol

- **Tags:** `IMPLEMENTED`, `VERIFIED_OFFLINE`, `VERIFIED_PRODUCTION`, `HISTORICAL_REPORT`, `ESTIMATE`, `PROPOSED`, `UNRESOLVED`/`UNVERIFIED_EXTERNAL`, `UNVERIFIED_LIVE`. Cite exact commands, outcomes, environment, and caveats. **Offline ≠ production proof.**
- **Analyse First & Verify:** Report paths, root causes, options, deps, risks, scope, tests, and decisions before non-trivial edits; await founder approval. Run targeted offline suites + `npm run build` + `cf:validate` + `npm run lint` (report `OUTSTANDING_FOR_CI` honestly if sandbox OOMs `tsc`; never weaken config). Never fabricate tests.
- **7-Step Handover (Master Plan §2 / Layer 02 §6):** (1) Verify repo/baseline/imports; (2) Read required docs; (3) Confirm checkpoint/caveats/next task; (4) Verify migrations/configs/deps on disk; (5) Propose small subphases (`C2-A`, etc.) without renumbering `C0–C9`, get approval; (6) Execute in scope + offline verify; (7) Append 14-field changelog entry, update Master Plan, `PROJECT_STATUS.md`, `OPS-*`/`ADR-*`, recoverable manifest, **STOP**.
- **Doc Hygiene & Impact Check:** Single owner (`AGENT_OPERATING_REFERENCE.md` §5); keep `UX-01`/`DESIGN_CHANGE_REGISTER.md` separate; preserve `OPS-001`–`016`/`ADR` IDs. After substantive changes, check impact on architecture/deps, governing rules, live/offline status, issue/reliability registers, verification obligations, and `DOCS_INDEX.md` — update existing authoritative docs instead of creating redundant records, preserving founder authority over unresolved decisions. **Never commit secrets, tokens, passwords, UUIDs, emails, birth data/coords, or private traces to Markdown.**

## 7. Archive Navigation & On-Demand Script Lifecycle

- **Indexes:** `/docs/DOCS_INDEX.md` (`VOL_01..06`), `/scripts/SCRIPTS_ARCHIVE_INDEX.md` (`33` files: `25` executables + `7` `VOL_S*.md` covering `107` archived scripts + index), `/supabase/MIGRATIONS_ARCHIVE_INDEX.md` (non-executable SQL `001–024`, `033–035`; `025–032`, `036–057` + 4 drafts retained). Distinguish **intentionally archived** from **unexpectedly missing**. Historical SQL stays **non-executable** unless deliberately restored via authorised recovery.
- **On-Demand Script Lifecycle (Mandatory):** Consult index before declaring missing → read original logic (`grep -n` + windowed `view_file`) before editing covered code → restore complete dependency groups (`q02_audit`, `knowledge_dryrun`) → **never fabricate tests or silently skip verification** → protect modified local files on reconstruction (no overwrite without review/`--force`) → sync legitimate updates into `VOL_S*.md` + SHA-256/bytes/lines/index → verify byte-exact round-trip → hand updated originals to founder for external sync → **never discard unsynchronised edits during cleanup**.

## 8. Workspace File Economy & Resource Stewardship

File economy is an **important engineering decision factor — not an architectural restriction**:
- **Reuse & compare:** Check existing code/utilities/docs before creating files; among equivalent approaches, prefer fewer permanent files.
- **Deliberate, justified creation:** Fit existing modules where cohesive, and **freely create new files** whenever separation improves architecture, modularity, maintainability, security, performance, testing, or clarity. No arbitrary quotas or per-file approvals.
- **Balanced modules:** Avoid both unnecessary fragmentation and bloated monoliths.
- **Doc, test & temp stewardship:** Update existing authoritative docs over proliferating redundant reports; extend coherent suites while keeping independent tests when justified; use the on-demand script archive appropriately; keep temp diagnostics/backups/artefacts outside the permanent workspace.
- **Migration & archive integrity:** Preserve individual migration identity, execution order, full SQL, status, and recoverability. Recommend archival only after full dependency verification and founder approval. Never silently discard resources or bypass verification.
- **Planning accountability:** Note anticipated permanent files in substantive plans; **report actual net permanent file-count change** at completion (permanent vs. temporary); explain justified growth; **never refactor/consolidate unrelated code just to offset new files**.
- **Non-Negotiable Safeguard:** Functional integrity, UX, analytical accuracy, security, architecture, maintainability, verification capability, and recoverability **always take precedence over file-count optimisation**.
