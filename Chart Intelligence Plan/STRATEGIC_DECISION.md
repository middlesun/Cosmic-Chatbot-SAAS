# Strategic Decision — Consumer Launch Priority & Chart Intelligence Preservation

**Effective Date:** `2026-12-12` (Baseline Handover `v1.0` dated `2026-12-13`)  
**Decision Authority:** Founder (`middlesun/Cosmic-Chatbot-SAAS`)

---

## 1. Core Strategic Decision

CosmicCouncil is prioritizing its **immediate consumer product launch** across accessible everyday guidance surfaces:

- Self-discovery **Videos** & curated Cosmic Library (`DiscoverVideosPage.tsx`)
- Independent deterministic + dual-stage AI **Chart Insights** (`ChartInsightsPage.tsx` + `VimshottariDashaExplorer`)
- Accessible multi-tradition **Consultations** & AI **Consultants** (`ChatWorkspace.tsx`, `CompanionsPage.tsx`)
- **Birth Charts** & **Timing Radar** (`BirthChartPage.tsx`, `ChartViewer.tsx`, `TimingRadarDashboard.tsx`)
- **Mini-Apps** (`21` apps), **Notes**, **Favourites**, and **Deep Research Reports** (`6` dossiers)

Completing Chart Intelligence operationalisation (`C3`–`C9`, `I3`–`I4`) is **no longer a prerequisite for launching CosmicCouncil**.

---

## 2. Preservation, Current Retention & Deferred Separation

1. **Controlled Strategic Pause — Not Abandonment:** Chart Intelligence remains a core proprietary asset whose `C3` checkpoint, outstanding `C3` verification requirements, and `C4–C9` / `I3–I4` development plan are preserved intact for future resumption.
2. **Everything Retained Intact & Unchanged:** Retain the Chart Intelligence sidebar menu, dashboard, routes, APIs, existing access policies, database migrations (`001–039`), stored snapshots, queue records, fixtures, and Cloudflare Workers infrastructure (`cosmic-chatbot-saas` and `cosmiccouncil-prep`) **exactly as they are**. Nothing is removed, hidden, disabled, redesigned, or refactored at this stage.
3. **Admin-Only Restrictions & Consumer Availability Decisions Deferred (Not Approved):** Any proposal to restrict Chart Intelligence to Admins (`is_admin = true`) or modify consumer-facing availability is **deferred and not approved for implementation**.
4. **Module-by-Module Dependency Handling:** Any Chart Intelligence dependencies affecting Chat, Reports, Timing, or other consumer modules will be addressed individually at the time development work focuses on those respective consumer modules.
5. **Commercial Positioning Kept Open:** Completing Chart Intelligence is no longer a consumer launch requirement, and no professional tier or commercial change is bundled into this pause. Future commercialization remains deferred to separate founder decision.

---

## 3. Architectural Non-Replacement Mandate

- **Deterministic Vedic Engine Preserved:** Retain all V2 (`Layer A/B/C`, `canonicalStrength`), `K01–K10`, `Q01–Q08`, `T01–T08`, `R01–R09`, `AT01–AT08`, and `O01–O12` formulas, weights, thresholds, eligibility rules, dependency logic, and evidence lineage intact.
- **No AI Prompt Replacement:** Do **not** replace deterministic calculations with LLM prompts or prompt-driven approximations.
- **Deferred AI Investigation Layer:** Future AI-assisted analytical consumption (such as configurable analytical context recipes reading *verified deterministic facts* while preserving numeric outputs and `EntityRef` lineage) may be explored only **after** the deterministic engine passes its completion and verification milestones (`C3–C8`). Editable formula-cartridge conversion is **not** approved implementation work.
- **No Unfounded Claims:** Retain `empiricalStatus: 'not_validated'` (`DEV22`), `canonicalComposite*: null`, and `canonicalEventProbability: null` across all surfaces.
