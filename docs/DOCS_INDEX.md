# CosmicCouncil — Documentation Index (`DOCS_INDEX.md`)

> **Scope:** Authoritative navigation hub for CosmicCouncil's consolidated `docs/` directory (`64` original files → **`38`** files; `−26` net).  
> **Preservation Guarantee:** All `33` consolidated Markdown files are stored **verbatim, byte-for-byte** across `docs/volumes/VOL_01..06_*.md` with full SHA-256 framing. Zero summarisation, zero silent edits, zero runtime or verification script changes.  
> **Prepared:** `2026-12-26T13:34:51Z` | **Do not rename or edit historical citations** in source code or changelogs — use the redirect table below.

---

## 1. Task-Based Lookup Guide

| If you need to... | Go directly to |
| :--- | :--- |
| Check current live vs offline status & next action | `docs/PROJECT_STATUS.md` |
| Plan product / engineering roadmap (`03C–05`) | `docs/DEVELOPMENT_PLAN.md` |
| Check Chart Intelligence operationalisation mandate & gates | `docs/CHART_INTELLIGENCE_OPERATIONALISATION_MASTER_PLAN.md` |
| Audit chronological Chart Intelligence checkpoints | `docs/CHART_INTELLIGENCE_OPERATIONALISATION_CHANGELOG.md` |
| Check infra limits, budgets, `OPS-001`–`016`, `ADR`s, runbooks | `docs/OPERATIONS_AND_SCALABILITY_MASTER_REFERENCE.md` |
| Check security, commercial & ChatBot D issues | `docs/SECURITY_AND_COMMERCIAL_ISSUE_REGISTRY.md` |
| Check shared Vedic Intelligence backbone, `AC01–AC12`, 76-error register | `docs/VEDIC_INTELLIGENCE_RELIABILITY_REGISTER.md` |
| Check Shadbala / Bhavabala discrepancies (`Issues #1–#8`, `OAR-01–10`) | `docs/SHADBALA_BHAVABALA_ISSUE_REGISTER.md` |
| Review frozen `P0–P8` analytical/toolkit ledger | `docs/FOUNDATIONAL_DEVELOPMENT_CHECKPOINT.md` |
| Deploy or recover Cloudflare Workers | `docs/CLOUDFLARE_DEPLOYMENT_AND_RECOVERY.md` |
| Operate autonomous preparation queue/worker | `docs/AUTONOMOUS_PREPARATION_SERVICE.md` |
| Look up `Instant Clarity` closure & handover | `docs/INSTANT_CLARITY_CLOSURE_AND_HANDOVER.md` |
| Read oversized Master Foundational Plan (`531 KB`) | `docs/specs/CosmicCouncil_Final_Foundational_Development_Master_v1.0_7643de8c.md` |
| Inspect Layer C kernel specs `K01–K06` | `docs/volumes/VOL_01_ANALYTICAL_KERNELS_K01_K06.md` (`VOL01-K01`..`K06`) |
| Inspect formal kernel specs `K05–K09` & `2026-12-05` Approval Directive | `docs/volumes/VOL_02_KERNEL_SPECS_K05_K09_AND_DIRECTIVE.md` (`VOL02-*`) |
| Check `DEV09` Warm Obsidian / typography or `DEV10` responsive design | `docs/volumes/VOL_03_QUANTITATIVE_AND_DEV_CHECKPOINTS.md` (`VOL03-DEV09`, `VOL03-DEV10`) |
| Inspect `Q03–Q04`, `DEV08`, or `V2_LAYER_C_INTERFACE` | `docs/volumes/VOL_03_QUANTITATIVE_AND_DEV_CHECKPOINTS.md` |
| Review historical `P0–P8`, `DEV06`, `DEV07`, `Package 05`, `Q02` plans | `docs/volumes/VOL_04_PHASED_IMPLEMENTATION_PLANS_ARCHIVE.md` |
| Look up `DKP`/`JEV` schema, extraction specs, or legacy formula/SUTRA docs | `docs/volumes/VOL_05_ASTROLOGY_ENGINE_LIBRARIES_AND_SCHEMAS.md` |
| Review historical knowledge transfer, Phase 2 guide, or ideas backlog | `docs/volumes/VOL_06_PROJECT_HISTORY_CONFIG_AND_IDEAS.md` |
| Inspect script-read specs (`Q01`, `Q02`, `Q05–Q06`, `Q07–Q08`, `K07`, `DEV07`, `UPCOMING`) | Retained standalone at original `docs/*.md` paths (Section 3) |
| Inspect JSON catalogues, exports, or templates | Retained standalone under `docs/catalogue/`, `docs/phase2-exports/`, `docs/v2-templates/` |

---

## 2. Original-Path Redirect Table (33 Consolidated Markdown Documents)

Every source filename referenced in older code comments, changelogs, or plans resolves deterministically here:

| Original Path | Volume | Anchor | Lines | Status | Bytes | SHA-256 (10) | Notes / Code Comment Citations |
| :--- | :--- | :--- | :--- | :--- | ---: | :--- | :--- |
| `docs/ANALYTICAL_KERNEL_K01.md` | `VOL_01_ANALYTICAL_KERNELS_K01_K06.md` | `VOL01-K01` | `36–183` | `REFERENCE_SPEC` | 16,843 | `ec06ea9a68` | Kernel K01 specification |
| `docs/ANALYTICAL_KERNEL_K02.md` | `VOL_01_ANALYTICAL_KERNELS_K01_K06.md` | `VOL01-K02` | `185–311` | `REFERENCE_SPEC` | 16,140 | `f577627c47` | Kernel K02 specification |
| `docs/ANALYTICAL_KERNEL_K03.md` | `VOL_01_ANALYTICAL_KERNELS_K01_K06.md` | `VOL01-K03` | `313–458` | `REFERENCE_SPEC` | 14,595 | `f2b6d77390` | Kernel K03 specification |
| `docs/ANALYTICAL_KERNEL_K04.md` | `VOL_01_ANALYTICAL_KERNELS_K01_K06.md` | `VOL01-K04` | `460–573` | `REFERENCE_SPEC` | 11,774 | `ada2104ff3` | Kernel K04 specification |
| `docs/ANALYTICAL_KERNEL_K05.md` | `VOL_01_ANALYTICAL_KERNELS_K01_K06.md` | `VOL01-K05` | `575–663` | `REFERENCE_SPEC` | 8,231 | `de1edb3f5e` | Kernel K05 specification |
| `docs/ANALYTICAL_KERNEL_K06.md` | `VOL_01_ANALYTICAL_KERNELS_K01_K06.md` | `VOL01-K06` | `665–738` | `REFERENCE_SPEC` | 7,332 | `c3c3f96bf6` | Kernel K06 specification |
| `docs/specs/CosmicCouncil_Implementation_Approval_Directive_2026-12-05.md` | `VOL_02_KERNEL_SPECS_K05_K09_AND_DIRECTIVE.md` | `VOL02-DIR` | `36–831` | `AUTHORITATIVE_DIRECTIVE` | 29,665 | `cbcbfc1c27` | Code comment refs: server/services/analyticalToolkit/types.ts, server/services/analyticalKernel/k10Types.ts |
| `docs/specs/CosmicCouncil_K05_Interaction_Intelligence_v1.0_a2e3163d.md` | `VOL_02_KERNEL_SPECS_K05_K09_AND_DIRECTIVE.md` | `VOL02-K05-SPEC` | `833–1250` | `AUTHORITATIVE_DESIGN_SPEC` | 35,363 | `a2e3163de7` | Code comment refs: server/services/analyticalKernel/k05Engine.ts, k05Types.ts |
| `docs/specs/CosmicCouncil_K06_Structural_Intelligence_v1.0_a790887e.md` | `VOL_02_KERNEL_SPECS_K05_K09_AND_DIRECTIVE.md` | `VOL02-K06-SPEC` | `1252–1679` | `AUTHORITATIVE_DESIGN_SPEC` | 33,487 | `a790887e8b` | Formal K06 Structural Intelligence specification |
| `docs/specs/CosmicCouncil_K07_Conflict_Intelligence_v1.0_8e4a84a1.md` | `VOL_02_KERNEL_SPECS_K05_K09_AND_DIRECTIVE.md` | `VOL02-K07-SPEC` | `1681–2367` | `AUTHORITATIVE_DESIGN_SPEC` | 42,313 | `8e4a84a150` | Code comment refs: server/services/analyticalKernel/k07Types.ts, k07ClassificationAndMath.ts |
| `docs/specs/CosmicCouncil_K08_Deliverability_Intelligence_v1.0.md` | `VOL_02_KERNEL_SPECS_K05_K09_AND_DIRECTIVE.md` | `VOL02-K08-SPEC` | `2369–3306` | `AUTHORITATIVE_DESIGN_SPEC` | 54,592 | `5ae8df50a9` | Formal K08 Deliverability Intelligence specification |
| `docs/specs/CosmicCouncil_K09_Temporal_Intelligence_v1.0.md` | `VOL_02_KERNEL_SPECS_K05_K09_AND_DIRECTIVE.md` | `VOL02-K09-SPEC` | `3308–4171` | `AUTHORITATIVE_DESIGN_SPEC` | 55,706 | `e74d5cb689` | Formal K09 Temporal Intelligence specification |
| `docs/QUANTITATIVE_KERNEL_Q03_Q04.md` | `VOL_03_QUANTITATIVE_AND_DEV_CHECKPOINTS.md` | `VOL03-Q03Q04` | `35–207` | `REFERENCE_SPEC` | 30,072 | `f304fc82ca` | Q03 (AHI) & Q04 (PAI) quantitative kernel spec |
| `docs/DEV08_CHART_INTELLIGENCE_CHECKPOINT.md` | `VOL_03_QUANTITATIVE_AND_DEV_CHECKPOINTS.md` | `VOL03-DEV08` | `209–299` | `FROZEN_CHECKPOINT` | 10,104 | `99104bc86b` | DEV08 Chart Intelligence checkpoint |
| `docs/DEV09_CI_DESIGN_UPGRADE_CHECKPOINT.md` | `VOL_03_QUANTITATIVE_AND_DEV_CHECKPOINTS.md` | `VOL03-DEV09` | `301–883` | `FROZEN_CHECKPOINT` | 101,004 | `77852248f5` | DEV09 Warm Obsidian & typography upgrade checkpoint |
| `docs/DEV10_CI_RESPONSIVE_UPGRADE_CHECKPOINT.md` | `VOL_03_QUANTITATIVE_AND_DEV_CHECKPOINTS.md` | `VOL03-DEV10` | `885–1261` | `FROZEN_CHECKPOINT` | 61,574 | `028253c8c2` | DEV10 Chart Intelligence responsive upgrade checkpoint |
| `docs/V2_LAYER_C_INTERFACE.md` | `VOL_03_QUANTITATIVE_AND_DEV_CHECKPOINTS.md` | `VOL03-LAYERC` | `1263–1331` | `REFERENCE_SPEC` | 7,177 | `a3d0b0d758` | V2 Layer C analytical interface specification |
| `docs/specs/CosmicCouncil_Phased_Implementation_Plan_P0_P8.md` | `VOL_04_PHASED_IMPLEMENTATION_PLANS_ARCHIVE.md` | `VOL04-P0P8` | `35–234` | `HISTORICAL_ARCHIVE` | 90,669 | `d5d80915c0` | P0–P8 phased implementation plan (CRLF preserved) |
| `docs/specs/DEV06_Q03_Q04_Implementation_Plan.md` | `VOL_04_PHASED_IMPLEMENTATION_PLANS_ARCHIVE.md` | `VOL04-DEV06` | `236–694` | `HISTORICAL_ARCHIVE` | 90,706 | `f5a1fa763e` | DEV06 Q03/Q04 implementation plan (CRLF preserved) |
| `docs/specs/DEV07_Master_Implementation_Directive.md` | `VOL_04_PHASED_IMPLEMENTATION_PLANS_ARCHIVE.md` | `VOL04-DEV07` | `696–1829` | `HISTORICAL_ARCHIVE` | 34,293 | `938efb8cbb` | DEV07 master implementation directive (no trailing newline preserved) |
| `docs/specs/Package_05_Master_Plan_Reference.md` | `VOL_04_PHASED_IMPLEMENTATION_PLANS_ARCHIVE.md` | `VOL04-PKG05` | `1831–2299` | `HISTORICAL_ARCHIVE` | 79,328 | `a332539e37` | Package 05 master plan reference (CRLF preserved) |
| `docs/specs/Q02_Phase_Prompts_And_Gap_Inventory_Reference.md` | `VOL_04_PHASED_IMPLEMENTATION_PLANS_ARCHIVE.md` | `VOL04-Q02PLAN` | `2301–2508` | `HISTORICAL_ARCHIVE` | 87,662 | `4270e58821` | Q02 phase prompts & gap inventory (CRLF preserved) |
| `docs/VEDIC_FORMULA_AND_PRIORITY_LIBRARY.md` | `VOL_05_ASTROLOGY_ENGINE_LIBRARIES_AND_SCHEMAS.md` | `VOL05-VEDIC-LIB` | `38–262` | `LEGACY_REFERENCE` | 31,073 | `5606be4932` | Code comment ref: server/services/vedicAstrologerEngine.ts; NOT competing authority over K/Q/T |
| `docs/WESTERN_FORMULA_AND_PRIORITY_LIBRARY.md` | `VOL_05_ASTROLOGY_ENGINE_LIBRARIES_AND_SCHEMAS.md` | `VOL05-WEST-LIB` | `264–336` | `REFERENCE_LIBRARY` | 8,127 | `cf20280b2b` | Western Tropical formula & priority library (isolated from Vedic) |
| `docs/CANONICAL_QUESTION_LIBRARY.md` | `VOL_05_ASTROLOGY_ENGINE_LIBRARIES_AND_SCHEMAS.md` | `VOL05-QUESTIONS` | `338–486` | `REFERENCE_LIBRARY` | 21,352 | `9858a1b3f4` | Canonical Question Library & Playbook Map (v1) |
| `docs/BIRTH_CHART_EXTRACTION_ARCHITECTURE.md` | `VOL_05_ASTROLOGY_ENGINE_LIBRARIES_AND_SCHEMAS.md` | `VOL05-EXTRACT` | `488–792` | `REFERENCE_SPEC` | 33,440 | `1b5233a7ba` | Birth chart data extraction architecture |
| `docs/BIRTH_CHART_JSON_BREAKDOWN_PROMPT.md` | `VOL_05_ASTROLOGY_ENGINE_LIBRARIES_AND_SCHEMAS.md` | `VOL05-JSON-PROMPT` | `794–978` | `LEGACY_REFERENCE` | 11,482 | `ff6baac716` | Initial Birth Chart Breakdown JSON prompt & schema (NatalTruthDossierV1) |
| `docs/DESH_KAAL_PATRA_AND_JEV_SCHEMA.md` | `VOL_05_ASTROLOGY_ENGINE_LIBRARIES_AND_SCHEMAS.md` | `VOL05-DKP-JEV` | `980–1105` | `ACTIVE_SCHEMA` | 9,474 | `42593646e1` | Desh-Kaal-Patra life context form & Stage 1 Jev decision schema |
| `docs/SUTRADHARA_ENGINE_DEVELOPMENT_PLAN.md` | `VOL_05_ASTROLOGY_ENGINE_LIBRARIES_AND_SCHEMAS.md` | `VOL05-SUTRA-PLAN` | `1107–1625` | `HISTORICAL_LEGACY` | 55,942 | `50bf98f754` | Sutradhara (SUTRA) clinical implementation plan (historical; AGENTS.md §2.2) |
| `docs/SUTRADHARA_ENGINE_CHANGELOG.md` | `VOL_05_ASTROLOGY_ENGINE_LIBRARIES_AND_SCHEMAS.md` | `VOL05-SUTRA-LOG` | `1627–1754` | `HISTORICAL_LEGACY` | 31,005 | `7d997dc070` | Sutradhara (SUTRA) changelog & pinpoint registry (historical; AGENTS.md §2.2) |
| `docs/COSMICCOUNCIL_PROJECT_KNOWLEDGE_TRANSFER.md` | `VOL_06_PROJECT_HISTORY_CONFIG_AND_IDEAS.md` | `VOL06-KT` | `33–953` | `HISTORICAL_BRIEFING` | 111,829 | `6cb5a806cb` | Comprehensive historical knowledge transfer briefing |
| `docs/PHASE2_COLLABORATIVE_CONFIG_GUIDE.md` | `VOL_06_PROJECT_HISTORY_CONFIG_AND_IDEAS.md` | `VOL06-PHASE2` | `955–1037` | `REFERENCE_GUIDE` | 8,658 | `1f16b7eaa3` | Phase 2 collaborative configuration & testing guide |
| `docs/IDEAS_UNDER_CONSIDERATION.md` | `VOL_06_PROJECT_HISTORY_CONFIG_AND_IDEAS.md` | `VOL06-IDEAS` | `1039–1191` | `EXPLORATORY_BACKLOG` | 19,214 | `1def1a0cf8` | Staged council-first launch ideas & product exploration |

---

## 3. Individually Retained Files (31 Unchanged Files)

### Living Governance, Operations & Active Registers (12 `.md`)
| Path | Role | Bytes |
| :--- | :--- | ---: |
| `docs/PROJECT_STATUS.md` | `LIVING_STATUS` — Concise living state, Operational Acceptance Gate, next action (AGENTS.md §5.1) | 64,399 |
| `docs/DEVELOPMENT_PLAN.md` | `LIVING_ROADMAP` — Canonical product & engineering roadmap 03C–05 (AGENTS.md §5.1) | 33,132 |
| `docs/CHART_INTELLIGENCE_OPERATIONALISATION_MASTER_PLAN.md` | `LIVING_MASTER_PLAN` — Controlling Chart Intelligence execution plan & binding mandate (AGENTS.md §5.1) | 46,852 |
| `docs/CHART_INTELLIGENCE_OPERATIONALISATION_CHANGELOG.md` | `LIVING_CHANGELOG` — Append-only Chart Intelligence chronological ledger (AGENTS.md §5.1) | 204,371 |
| `docs/OPERATIONS_AND_SCALABILITY_MASTER_REFERENCE.md` | `LIVING_OPS` — Infra limits, budgets, OPS-001–016, ADR register, runbooks (AGENTS.md §5.1) | 171,554 |
| `docs/SECURITY_AND_COMMERCIAL_ISSUE_REGISTRY.md` | `LIVING_REGISTER` — Security, commercial, operational & ChatBot D issue registry | 61,784 |
| `docs/VEDIC_INTELLIGENCE_RELIABILITY_REGISTER.md` | `LIVING_REGISTER` — Shared Vedic Intelligence backbone, verbatim 76/76 error register, AC01–AC12 (AGENTS.md §9) | 61,540 |
| `docs/SHADBALA_BHAVABALA_ISSUE_REGISTER.md` | `LIVING_REGISTER` — Shadbala & Bhavabala technical issue register; 7 code comment/metadata citations (AGENTS.md §5.1) | 24,689 |
| `docs/FOUNDATIONAL_DEVELOPMENT_CHECKPOINT.md` | `FROZEN_CHECKPOINT` — Frozen P0–P8 analytical & toolkit ledger; capabilityRegistry.ts comment ref (AGENTS.md §5.1) | 139,663 |
| `docs/INSTANT_CLARITY_CLOSURE_AND_HANDOVER.md` | `HANDOVER_RECORD` — Instant Clarity closure & continuity handover | 86,084 |
| `docs/AUTONOMOUS_PREPARATION_SERVICE.md` | `ACTIVE_OPS_GUIDE` — Autonomous preparation queue/worker architecture & guide (AGENTS.md §5.1) | 9,383 |
| `docs/CLOUDFLARE_DEPLOYMENT_AND_RECOVERY.md` | `ACTIVE_OPS_GUIDE` — Cloudflare Worker deployment & recovery runbook (AGENTS.md §7) | 8,098 |

### Executable Script Dependencies (7 `.md` — Do Not Move Without Updating Scripts)
| Path | Script / Code Dependency | Bytes |
| :--- | :--- | ---: |
| `docs/QUANTITATIVE_KERNEL_Q07_Q08.md` | Direct fs read: scripts/verifyQ07Q08Acceptance.ts | 13,235 |
| `docs/QUANTITATIVE_KERNEL_Q05_Q06.md` | Direct fs read: scripts/verifyQ05Q06Acceptance.ts, scripts/auditVerificationReport.ts; code ref q05q06Registry.ts | 11,275 |
| `docs/QUANTITATIVE_KERNEL_Q01.md` | Direct fs read: scripts/auditVerificationReport.ts | 21,176 |
| `docs/QUANTITATIVE_KERNEL_Q02.md` | Direct fs read: scripts/auditVerificationReport.ts | 17,746 |
| `docs/ANALYTICAL_KERNEL_K07.md` | Direct fs read: scripts/auditVerificationReport.ts | 7,967 |
| `docs/UPCOMING_ENGINE_ARCHITECTURE.md` | Direct fs read: scripts/auditVerificationReport.ts | 19,915 |
| `docs/DEV07_K08_K09_CHECKPOINT.md` | Direct fs read: scripts/auditVerificationReport.ts | 12,659 |

### Oversized Standalone Specification (1 `.md`)
| Path | Reason | Bytes |
| :--- | :--- | ---: |
| `docs/specs/CosmicCouncil_Final_Foundational_Development_Master_v1.0_7643de8c.md` | Oversized standalone spec (531 KB, 9,855 lines); code comment refs in analyticalToolkit/types.ts, capabilityRegistry.ts, k10Types.ts | 531,006 |

### Structured JSON Resources (11 `.json` — Unchanged Valid JSON)
| Path | Role | Bytes |
| :--- | :--- | ---: |
| `docs/catalogue/instant_clarity_curated_20_import.json` | `SCRIPT_READ_JSON` — Direct fs read: scripts/verifyCuratedCatalogue20.ts | 149,936 |
| `docs/phase2-exports/A-flagship-vedic-council-config.json` | `SCRIPT_READ_JSON` — Direct fs read: scripts/verifyPhase2CouncilAndStudio.ts | 47,730 |
| `docs/phase2-exports/B-representative-vedic-astrologer-dev.v2.json` | `SCRIPT_READ_JSON` — Direct fs read: scripts/verifyPhase2CouncilAndStudio.ts | 13,772 |
| `docs/phase2-exports/C-shared-global-companion-config.v2.json` | `SCRIPT_READ_JSON` — Direct fs read: scripts/verifyPhase2CouncilAndStudio.ts | 28,347 |
| `docs/phase2-exports/D-template-blank-companion.v2.json` | `EXPORT_TEMPLATE_JSON` — Comment-referenced by scripts/exportPhase2ConfigBundles.ts (same content as v2-templates/companion-v2-blank-template.json except exported_at) | 3,471 |
| `docs/phase2-exports/D-template-blank-global-companion.v2.json` | `EXPORT_TEMPLATE_JSON` — Comment-referenced by scripts/exportPhase2ConfigBundles.ts (same content as v2-templates/global-companion-config-v2-template.json except exported_at) | 11,683 |
| `docs/phase2-exports/D-template-council-engine-import.v1.json` | `EXPORT_TEMPLATE_JSON` — Comment-referenced by scripts/exportPhase2ConfigBundles.ts | 11,546 |
| `docs/v2-templates/companion-v2-blank-template.json` | `TEMPLATE_JSON` — Retained untouched in Conservative plan (differs from D-template-blank-companion.v2.json only in exported_at) | 3,471 |
| `docs/v2-templates/companions-v2-migrated-export.json` | `EXPORT_JSON` — Retained untouched in Conservative plan (migrated export, 855 KB) | 854,829 |
| `docs/v2-templates/global-companion-config-v2-export.json` | `EXPORT_JSON` — Retained untouched in Conservative plan | 24,519 |
| `docs/v2-templates/global-companion-config-v2-template.json` | `TEMPLATE_JSON` — Retained untouched in Conservative plan (differs from D-template-blank-global-companion.v2.json only in exported_at) | 11,683 |

---

## 4. Consolidated Volumes Summary

| Volume | Docs | Volume Bytes | Volume Lines | Source Bytes |
| :--- | ---: | ---: | ---: | ---: |
| `docs/volumes/VOL_01_ANALYTICAL_KERNELS_K01_K06.md` | 6 | 79,238 | 739 | 74,915 |
| `docs/volumes/VOL_02_KERNEL_SPECS_K05_K09_AND_DIRECTIVE.md` | 6 | 256,638 | 4,172 | 251,126 |
| `docs/volumes/VOL_03_QUANTITATIVE_AND_DEV_CHECKPOINTS.md` | 5 | 214,212 | 1,332 | 209,931 |
| `docs/volumes/VOL_04_PHASED_IMPLEMENTATION_PLANS_ARCHIVE.md` | 5 | 387,159 | 2,509 | 382,658 |
| `docs/volumes/VOL_05_ASTROLOGY_ENGINE_LIBRARIES_AND_SCHEMAS.md` | 8 | 208,170 | 1,755 | 201,895 |
| `docs/volumes/VOL_06_PROJECT_HISTORY_CONFIG_AND_IDEAS.md` | 3 | 142,828 | 1,192 | 139,701 |

---

## 5. Efficient Targeted Search & Windowed Reading

AI Studio `view_file` returns at most `46,080` bytes (~45 KB) or `1,600` lines per call. Never read a whole archive volume linearly when you need one document:

1. Look up the original filename in **Section 2** to get its volume file and `anchor` (e.g., `docs/ANALYTICAL_KERNEL_K05.md` → `VOL_01_ANALYTICAL_KERNELS_K01_K06.md`, `VOL01-K05`).
2. Find exact boundary line numbers with one command (in case a volume was updated later):
   ```bash
   grep -n 'DOC_SOURCE_.*ANALYTICAL_KERNEL_K05.md' docs/volumes/VOL_01_ANALYTICAL_KERNELS_K01_K06.md
   ```
3. Call `view_file` using only the returned `[StartLine, EndLine]` range (e.g., ~86 lines / 8.2 KB for K05).

---

## 6. Deterministic Reconstruction Contract

Each archived document inside `docs/volumes/VOL_01..06_*.md` is framed using binary-exact HTML comment sentinels:

```text
<!-- DOC_SOURCE_START path="<original_path>" anchor="<anchor>" sha256="<full_64_hex>" bytes="<exact_byte_length>" lines="<line_count>" line_endings="LF|CRLF|MIXED" trailing_newline="true|false" utf8_bom="true|false" status="<status>" -->
<EXACT UNMODIFIED ORIGINAL BYTES>
<!-- DOC_SOURCE_END path="<original_path>" bytes="<exact_byte_length>" -->
```

Because `bytes` is exact and the closing sentinel follows immediately after a single delimiter `\n`, every source file—including `CRLF` files in `VOL_04` and files without a trailing newline (`Implementation_Approval_Directive`, `DEV07_Master_Implementation_Directive`)—can be extracted **bit-for-bit** using the standalone `reconstruct_docs.py` utility shipped outside the project in the consolidation package (`verification/reconstruct_docs.py`).
