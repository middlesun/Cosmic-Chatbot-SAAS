# Analytical Digest Coverage, K10 Domain Matching & Overhead Report (Checkpoint 1 Refined)

**Verification Scope:** Offline verification executed strictly within Checkpoint 1 (`0` paid API calls, `0` LLM calls, `0` database mutations, `0` `node:*` imports in `server/services/chartIntelligence/`).  
**Tagging:** `VERIFIED_OFFLINE` across AstroWay Chris 4, FreeAstroAPI Chris 4 (`productionLean: true` and `false` + Mode B slices), FreeAstroAPI Chris 3, FreeAstroAPI Chris New, and `uncondensed_cl.json`.

---

## 1. Summary of Refinement Outcomes

This Checkpoint 1 refinement transformed the earlier deduplicated computational dossiers (`4.91 MB` pretty AstroWay Natal / `1.04 MB` Timing) into **genuinely distilled, AI-consumable Natal and Timing Analytical Digests**:

1. **Corrected Natal K10 Domain Evidence Matching (`natalDigestExtractor.ts`):**
   - `buildComprehensiveNatalK10Propositions` now genuinely populates each domain's `targetHouses`, `targetSubjects` (from `significatorEntities`, `responsibilityIds -> planet`, and lead-house `bhaveshaSubject`), `targetFunctionRefs`, and subject-intersecting `targetConfigurationIds` — without forcing artificial non-zero counts.
   - All 9 domains (`wealth`, `career`, `relationships`, `education`, `family`, `creativity`, `residence`, `social_influence`, `spirituality`) now adjudicate genuine chart evidence (`7–11S / 4–6C` independent units in AstroWay Chris 4; `7–11S / 1–3C` in FreeAstroAPI Chris 4) instead of defaulting to `0S/0C unevaluated`.

2. **Eliminated Machine-Only Bookkeeping While Preserving Compact Traceability Refs:**
   - Removed opaque `sourceEvidenceIds`, `evidenceIds`, `evidenceRefs`, `supportingEvidenceIds`, `derivedEvidenceIds`, `.envelope` wrappers, rule-registry metadata boilerplate, recursive AST `qualificationExpression` (`{ op, operands }`) trees in `T04`, repeated static PML/I01 disclaimers, and 30+ unmodified `baseline_observed` non-planet state-transition stubs.
   - Collapsed repeated `"Evidence ev_<hex> tainted by provisional policy or Issue Register gate."` strings into single summary notes (`collapseTaintedEvidenceLimitations`).
   - Added explicit **dispositor structural deductions** (`architectureType: "centralized_cyclic_dispositor_network"`, explicit closed cyclic basin deductions, resolved chains/depth/quality per planet) and resolved internal IDs (`resp_*`, `fep_*`, `cdr_*`, `interval_*`) into readable astrological descriptions while retaining compact scalar `ref` IDs (`recordId`, `conflictId`, `modificationId`) for downstream `AT01–AT08` tracing.

3. **Distilled `classicalDossier` Multi-Frame Datapoints:**
   - Preserved all 9 grahas, 12 houses (Whole Sign, Bhava Chalit, KP Placidus), Shadbala + 6-fold families + subcomponents (when present), SAV + 7×12 BAV + Pinda reductions, all 16 Vargas (`D1..D60`), Jaimini, KP cusps/significators, 5-level Vimshottari timeline, and Western tropical positions/aspects cleanly without raw engine wrappers.
   - Strictly preserved all epistemic invariants (`compositeAuthorized: false`, `canonicalEventProbability: null`, `empiricalStatus: "not_validated"`, Rahu/Ketu Shadbala & BAV `null`, `I01` / `T_S` vs `T_C` non-subtraction).

---

## 2. Size & Composition Comparison (Pre-Refinement vs. Refined)

### 2.1 AstroWay Chris 4 (`natal_digest_astroway_chris4.json`)

| Section / Digest Metric | Pre-Refinement (v1) | Refined (Checkpoint 1 Final) | Reduction |
| :--- | ---: | ---: | ---: |
| **Complete Pretty JSON** | **4.91 MB** (~180,000 lines) | **1.85 MB** (1,935,965 B; 46,886 lines) | **-62.3%** |
| **Complete Compact JSON** | — | **1.24 MB** (1,299,801 B) | — |
| `epistemicFoundation` | 741 KB | 38.2 KB (39,068 B) | **-94.8%** |
| `classicalDossier` | 172 KB | 85.4 KB (87,487 B) | **-50.3%** |
| `planetaryIntelligence` | 753 KB | 255.7 KB (261,863 B) | **-66.0%** |
| `structuralAndRelational` | 990 KB | 154.2 KB (157,863 B) | **-84.4%** |
| `modificationIntelligence` | 1,186 KB | 220.2 KB (225,486 B) | **-81.4%** |
| `conflictAndReconciliation` | 471 KB | 99.0 KB (101,352 B) | **-79.0%** |
| `houseAndLifeDomainIntelligence` | 412 KB | 248.1 KB (254,056 B) | **-39.8%** |
| `natalK10Adjudication` | 180 KB | 167.8 KB (171,825 B) *(now populated with real evidence)* | — |

### 2.2 Multi-Dataset Benchmarks & Computational Overhead

| Dataset / Mode | Natal Compact | Natal Pretty | Timing Compact | Timing Pretty | Natal Time (K10) | Timing Time (T06–T08 all 9) |
| :--- | ---: | ---: | ---: | ---: | ---: | ---: |
| **AstroWay Chris 4** (`productionLean: false`) | 1,299,801 B | 1,935,965 B | 589,069 B | 835,009 B | 57.16 ms (37.19 ms) | 32.97 ms (29.20 ms) |
| **FreeAstroAPI Chris 4** (`productionLean: true`) | 872,062 B | 1,316,062 B | 501,300 B | 713,986 B | 19.71 ms (15.83 ms) | 15.86 ms (15.11 ms) |
| **FreeAstroAPI Chris 4** (`productionLean: false`) | 872,062 B | — | 501,302 B | — | 24.78 ms (20.53 ms) | 26.57 ms (24.78 ms) |
| **`uncondensed_cl.json`** (Mode B Slices) | 613,887 B | — | 357,236 B | — | — (`unavailable`) | — (`career` only) |

- **ProductionLean Parity:** `freeAstroChris4ProductionLean` (`872,062 B`) retains **100% parity** with `freeAstroChris4Unpruned` (`872,062 B`): `k08Pathways = 12/12`, `k10Propositions = 12/12`, `nigEdgeCount = 1,823/1,823`.
- **Bookkeeping & AST Hygiene:** `0` `"qualificationExpression"`, `0` `"operands"`, `0` `"supportingEvidenceIds"`, `0` `"sourceEvidenceIds"`, `0` `"evidenceIds"`, `0` `"evidenceRefs"`, and `0` `"envelope"` keys across all digests (`0` `ev_*` occurrences in Timing Digests).

---

## 3. Natal K10 Domain Adjudication Verification (Chris 4)

Every domain proposition now grounds genuine domain houses, significators, lords, and configurations:

| Domain | Target Houses | AstroWay Units (`S / C / Dedup`) | AstroWay Highest Auth | FreeAstroAPI Units (`S / C / Dedup`) | Challenges (AW) |
| :--- | :--- | :---: | :---: | :---: | :---: |
| `wealth` | `2, 3, 4, 5, 7, 8, 9, 10, 11, 12` | `11S / 4C (14 dedup)` | `AC1` | `11S / 2C (13 dedup)` | 12 |
| `career` | `1, 2, 3, 5, 6, 7, 9, 10, 11` | `11S / 4C (14 dedup)` | `AC1` | `11S / 2C (13 dedup)` | 12 |
| `relationships` | `1, 2, 3, 4, 5, 7, 8, 11, 12` | `9S / 4C (12 dedup)` | `AC1` | `9S / 1C (12 dedup)` | 11 |
| `education` | `2, 3, 4, 5, 8, 9, 10, 12` | `11S / 6C (14 dedup)` | `AC1` | `11S / 3C (13 dedup)` | 12 |
| `family` | `2, 4, 5, 6, 9` | `7S / 4C (10 dedup)` | `AC1` | `7S / 1C (10 dedup)` | 9 |
| `creativity` | `1, 2, 3, 5, 8, 9, 11` | `9S / 6C (12 dedup)` | `AC1` | `9S / 2C (12 dedup)` | 11 |
| `residence` | `2, 3, 4, 7, 9, 11, 12` | `9S / 6C (12 dedup)` | `AC1` | `9S / 2C (12 dedup)` | 11 |
| `social_influence` | `1, 3, 7, 9, 10, 11` | `11S / 6C (14 dedup)` | `AC1` | `11S / 3C (13 dedup)` | 12 |
| `spirituality` | `4, 5, 8, 9, 12` | `8S / 4C (10 dedup)` | `AC1` | `8S / 2C (9 dedup)` | 9 |

*Note:* Due to the natal chart's closed 4-planet cyclic dispositor network (`Jupiter, Mars, Saturn, Venus` with `Jupiter` debilitated/provisional and birth-time boundary challenges), K10 counter-analysis honestly flags `dependabilityCeiling: "indeterminate"` and `adjudicatedVerdict: "unsupported"` rather than forcing optimistic claims.

---

## 4. Verification Commands & Results

- `npx tsc --noEmit` — **PASSED** (`exit 0`, zero errors)
- `WRITE_DIGEST_ARTIFACTS=1 npx tsx scripts/verifyAnalyticalDigests.ts` — **PASSED** in `20,186 ms` (web-purity `0 node:*`, determinism, upstream immutability, Rahu/Ketu `null`, non-subtraction, all 9 K10 & T06–T08 domains, AstroWay Chris 4 + FreeAstroAPI Chris 4/3/New + `uncondensed_cl.json` Mode B)
- Downloadable artifacts stored strictly outside `public/` in `.aistudio/artifacts/brain/d679d9b1-8c2e-4570-b7b6-8a3429cc8df6/`:
  - `checkpoint1_natal_digest_astroway_chris4.json`
  - `checkpoint1_timing_digest_astroway_chris4.json`
  - `checkpoint1_natal_digest_freeastroapi_chris4.json`
  - `checkpoint1_timing_digest_freeastroapi_chris4.json`
  - `analytical_digest_coverage_and_overhead_report.md`
