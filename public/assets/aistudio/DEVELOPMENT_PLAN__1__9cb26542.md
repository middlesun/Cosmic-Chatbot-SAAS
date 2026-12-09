# CosmicCouncil --- development plan and product roadmap

**Handoff draft \| 9 December 2026 \| Founder approval and repository reconciliation required**

## 1. Purpose and status discipline

This is the product-level roadmap, not a replacement for technical specifications. Based on the December 8 project knowledge transfer, operational and consultation audits, subsequent conversation decisions and December 9 Cloudflare assessment. The drafting assistant has not inspected the live repository independently. All implementation/test claims below are agent-reported unless stated otherwise. Read AGENTS.md and PROJECT_STATUS.md before work. Preserve existing ROADMAP.md content not superseded by founder decisions; reconcile into one canonical roadmap.

## 2. Product vision

Two complementary horizons: accessible everyday guidance and a research-grade Chart Intelligence observatory. A council of distinct astrological traditions and AI practitioners with grounded, context-aware consultations. Ancient Wisdom. Modern Intelligence. Mobile-first, calm, transparent, ethical and evidence-conscious. No claims of empirically validated prediction. Founder controls commercial positioning, pricing, launch and investment.

## 3. Existing product inventory (implemented/reported; live completeness varies)

  ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------
  Area                    Existing scope                                                                                                                                        Remaining work
  ----------------------- ----------------------------------------------------------------------------------------------------------------------------------------------------- ---------------------------------------------------------------------------------------------------------
  Homepage/onboarding     Home22CopyLandingPage, preview gate, Gmail OAuth, birth profile intake, interactive chart demo, 34 showcases                                          Verify claims, mobile journey, launch gate, privacy copy and domain decision

  Workspace               Home, Chat, Consultants, Notes, Favourites, Profiles, Chart Intelligence, Apps, Reports, account/settings                                             End-to-end live validation and presentation hierarchy

  Council                 Flagship Vedic, focused Parashari, KP, Jaimini, Western, Hellenistic, Learn Astrology                                                                 Validate tradition routing, actual evidence coverage and practitioner quality

  Consultants             12 active of 65 presets; Dev, Nandini, Anya, Vikram; Marc, Luna, Sofia, Tara; Bella, Julian; Ines, Kai                                                Author and validate individual V2 identities and nuances after analytical gate; preserve live overrides

  Clarity                 Non-astrological direct consultation, opt-in memory                                                                                                   Verify isolation

  Admin                   Prompts/recipes, chatbot controls, consultant V2 editor, Studio, models, logs, Inspector, reports/apps, pricing, platform, users/support, Model Lab   Queue visibility, recovery, live overrides audit, security

  Commercial              Credits, billing, Dodo, referrals, exports/imports, support, Sanity blog                                                                              Verify live payments, refunds, pricing economics, privacy and launch
  ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------

### Chart Intelligence: 14 pillars

Full Birth Chart (D1--D60); Overview; Foundations; Planets; Houses; Yogas & Doshas; Structural Network; Divisional; Functional Potential; Life Domains (9 domains/38 subfunctions); Timing Intelligence; Analytical Reliability; Analytical Workbench & Workstation; admin-only Model Lab. Existing custom workstation layouts, responsive analytical panels, North/South Kundli and paired divisional views. Presentation is mature but convoluted; simplify navigation and progressive disclosure without reducing analytical capability.

### Mini-apps (21)

-   Daily/timing: daily, weekly, monthly horoscope; current transits; dasha analysis; Jupiter opportunities.
-   Self/chart: birth chart breakdown, cosmic archetype, planet strength tester, soul compass, numerology.
-   Career/money: career navigator, salary negotiator, wealth blueprint.
-   Relationships: birth chart matching, love compatibility, love forecast, relationship patterns, breakup clarity.
-   Wellness: affirmations generator, dream interpreter.

### Deep research reports (6)

Life blueprint dossier (4000 credits), marriage Navamsa dossier (3000), career vocation masterplan (2500), wealth prosperity audit (2500), love timeline (2200), health vitality constitution (2200). Admin-editable defaults; multipass generation, PDF/email and failure refund paths exist. Live execution strategy and economics remain open; health reports must maintain safety boundaries.

## 4. Analytical architecture already developed

  ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------
  Layer                               Scope
  ----------------------------------- ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------
  L0                                  Ephemeris provider, global rate limit, daily transits, conventions, local fallback

  L1                                  V2 raw/normalized/frozen input bridge; Lahiri, vargas, strengths, canonical vs partial inputs

  L2                                  K01--K10 lineage, signals, authority, relations, yoga/dosha, dependencies, reconciliation, functional domains, chronology and adjudication; Q01--Q08 quantitative models/sensitivity; R01--R09 rules

  L3                                  T01--T08 exact intervals, Vimshottari, transit episodes, three-valued activation, emergent phases, multi-clock convergence, candidate windows/Muhurta, bitemporal evaluation

  L4                                  AT01--AT08, 82 registered tools, authorized selective retrieval, evidence references

  L5                                  O01--O12 adaptive planning, independent depth/mode, bounded investigation, blind lenses, deterministic K10 REFINE, EXPRESS, memory and telemetry
  ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------

Western tropical dossier/radar includes Placidus/Whole Sign, dignity, sect, aspects, profections, progressions and solar returns; not a full equivalent K/Q/T kernel. Hellenistic and Modern depth is partly prompt-guided. KP and Jaimini have uneven temporal coverage. No claim of external numerical parity or empirical validation. Legacy SUTRA playbooks/formulas remain reference; preserve intake, partner gating and conversational safeguards, not legacy Vedic analytical authority.

## 5. Completed development checkpoints

  --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------
  Phase                             Reported implementation                                                                                                                        Evidence boundary
  --------------------------------- ---------------------------------------------------------------------------------------------------------------------------------------------- -----------------------------------------------------------------------------------------------------
  Foundational P0--P8 / DEV09--10   Six-layer engine, CI panels/workstation, responsive design                                                                                     Repository briefing; see foundational checkpoint

  Operational optimisation          Compressed snapshots, selective slices, natal/temporal separation, persistent queue, coalescing, lightweight reads; migrations 025--031        Offline regressions reported; live OPS open

  01 Consultation intelligence      25 archetypes, structured planning/fallback, progressive toolkit coverage, K10 authority, tradition purity, persisted slice fallback           14/14 offline checks reported; no live success established

  02 Council and Astrologers        Flagship and lenses, preserved consultant configuration, removed legacy conflicting truth gates, actual Studio orchestration, config exports   8/8 offline checks reported; live overrides unknown

  02B Inspector                     Admin-only actual execution traces, 7 tabs, privacy-safe exports, Studio and Chat                                                              Offline checks reported; later live trace gaps/coordinate leak prompted fixes

  03A Functionality                 DeepSeek default recovery, unnecessary clarification fixes, removed pace modes, sanitized provider errors                                      Agent-reported implementation; verify actual live settings

  03B Analytical integrity          Snapshot freshness, pending evidence boundary, Inspector reliability                                                                           Offline completion reported; live tests still showed pending snapshots and unsupported chart claims

  03C Live validation               Attempted Vedic and Dev consultations; new profile creation                                                                                    BLOCKED: no live preparation consumer; no successful toolkit retrieval established
  --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------

## 6. Immediate priority --- complete permanent infrastructure

Bring forward the necessary part of Phase 05. Do not resume style tuning or patchy manual profile testing. Founder prefers Cloudflare-native Paid feasibility over Render/OCI/Railway, accepts 1--2 minute initial preparation, but has not confirmed purchase/deployment. Latest proposal is accepted in principle only; reconcile actual approvals.

### I1 --- Design and storage evidence

Inspect existing queue, builder, snapshot store and live schema. Dedicated slim Worker, single-job execution, shared Supabase authoritative queue, Cloudflare Queue delivery and bounded scheduled recovery. Assess native runtime, actual memory (not just Node heap), concurrent cron/queue invocations, lease renewal, retry ownership, stale writes, partial failures, idempotency and daily transit cache misses. No parallel job lifecycle. Read-only physical storage audit in parallel: logical compressed/uncompressed bytes, TOAST/index/row sizes, profile JSON, lineage, temporal retention, duplication, global data, historical versions, conversation growth. Explain 323--623 KB gap between 477 KB identified snapshots and 800--1100 KB estimated total. Model 500/1000/5000/10000 profiles using measured marginal storage and reserve. No R2 migration or Supabase upgrade now.

### I2 --- Approved repository implementation

Reuse buildSnapshotArtifactsForProfile and existing queue RPCs. Slim preparation Worker, bounded compression, no Express/PDF/LLM imports; delivery and recovery; daily transit precomputation with version/date provenance; lightweight reads and status polling; admin queue recovery; pending consultation authority and Inspector privacy/reliability. Preserve corrected snapshot invalidation based on analytical inputs, not ordinary metadata/memory updates. Forward-only migrations if needed. Pruning only after safe retention design; preserve historical evidence. Offline tests, workerd-compatible tests where possible, lint/build, regression and cost estimate. Do not implement unapproved production changes.

### I3 --- Founder-controlled deployment and operational acceptance

Provide exact browser-based Cloudflare/Supabase steps, plan cost/limits and rollback. Founder approves spend, migration and deployment separately. Verify actual cloud memory/CPU, queue recovery, permissions, transit API, status polling and both consultation paths. Existing profiles recover through normal queue processing, not manual per-profile scripts. See PROJECT_STATUS.md for detailed acceptance gate. No full backfill until capacity and scope approved.

## 7. Remaining near-term roadmap (ordered)

  -----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------
  Phase                   Goal                                   Exit gate
  ----------------------- -------------------------------------- --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------
  03C                     Live analytical validation             Prepared profiles; successful tools, coverage and K10; exact evidence citations; Vedic and Dev Inspector; targeted lens/tradition tests; no unsupported claims

  03D                     Consultation experience finalisation   Founder-approved quality, natural dialogue, distinct practitioners, language/format, followups, memory and safety; no analytical regression

  04                      CI and application presentation        Clear hierarchy, progressive disclosure, responsive charts, mobile navigation, homepage alignment; preserve all intelligence

  05                      Remaining launch readiness             Auth/RLS, payments/credits/refunds, reports, email, provider quotas, observability, retention, production CSS/CSP, privacy/terms/support, cost/load tests and founder launch signoff
  -----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------

Phase 03C test progression: simple current dasha; comprehensive natal analysis; conflicting signals and deliverability; temporal activation; birth precision and missing inputs; focused KP/Jaimini/Parashari; Western/Hellenistic purity; Tarot/numerology/Clarity isolation. Use fresh conversations and privacy-safe actual Inspector exports. Validate deterministic evidence, not just persuasive prose. Avoid unnecessary paid calls; founder approves live test budget.

## 8. Future features and research backlog (not approved for immediate implementation)

-   Shared global ephemeris day-grid/series cache and batch provider evaluation; exact transit station roots and sub-daily Muhurta with proper provenance.
-   External numerical parity against JHora/PyJHora/Swiss Ephemeris; Shadbala/Bhavabala issues #1--8; full canonical fixture coverage; explicit convention decisions.
-   Deeper KP temporal and Jaimini Chara/Narayana/Arudha temporal capability; deeper deterministic Western/Hellenistic/Modern kernels where justified; no unsupported parity claims.
-   Multi-person comparative structural intelligence and synastry beyond existing partial capabilities.
-   Longitudinal prospective validation using T08 immutable PAR ledger; consent, blind predictive vs retrospective separation; OAR01--10 remain quarantined until validated.
-   Expand/refine practitioner roster and authored V2 configurations only after core quality; 53 hidden presets are not launch commitments.
-   Storage scaling: R2 selective compressed slices/pointers only if measured storage economics justify it; Supabase upgrade based on real usage. Report worker strategy and controlled concurrency. No automatic commitment to new infrastructure.
-   Product polish: optional additional CI imagery, canonical typography and design drift resolution, homepage claim precision, marketing/launch strategy and commercial economics.

## 9. Commercial baseline and open founder decisions

Reported defaults: Personal free (10 profiles, 5000 signup credits); Professional ₹1599/\$19 (100 profiles, 25000 credits); Guru ₹6999/\$79 (200 profiles, 80000 credits). Admin overrides and multi-currency pricing exist; top-ups and referral credits exist. These are historical defaults, not verified live offers. Profile allowances versus storage capacity, actual model margins, geography/tax/legal, launch timing, domain cosmiccouncil.pro vs cosmiccouncil.chat, report costs and paid infrastructure require founder review. No guaranteed launch date.

## 10. Maintenance

Update this roadmap after accepted scope changes, not every test. PROJECT_STATUS.md holds the latest execution checkpoint. Operations master owns detailed OPS/ADR and budgets; foundational checkpoint owns analytical specifications. Record superseded decisions rather than silently rewriting history. Do not duplicate existing masters. Source basis: Dec 8 comprehensive project knowledge transfer, operational optimisation and Council audits; Dec 9 lifecycle and Cloudflare-native assessment; founder decisions in conversation. Repository agent must reconcile against actual branch and live state before commit.
