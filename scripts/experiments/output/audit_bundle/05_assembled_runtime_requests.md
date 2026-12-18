# 05 — Representative Assembled Runtime Requests (Overview)

> All **13 complete, verbatim, source-annotated request snapshots** are saved under [`chatbot_runtime_assemblies/`](./chatbot_runtime_assemblies/) with machine-readable metrics in [`chatbot_runtime_assemblies/manifest.json`](./chatbot_runtime_assemblies/manifest.json).
> **Tokenizer note:** No local BPE tokenizer package is installed in `package.json`; token counts below are **transparent ratio estimates** (`chars/4`, `bytes/3.5`, `words×1.35`), never fake BPE precision.

| File | Blocks | Dup | Conflict | Bytes | Words | `chars/4` | `bytes/3.5` | `words×1.35` |
| :--- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| [`01_standard_vedic_consultation.md`](./chatbot_runtime_assemblies/01_standard_vedic_consultation.md) | 17 | 5 | 0 | 91,928 | 12,065 | ~22,858 | ~26,265 | ~16,288 |
| [`02_detailed_technical_consultation.md`](./chatbot_runtime_assemblies/02_detailed_technical_consultation.md) | 9 | 0 | 0 | 88,803 | 11,631 | ~22,082 | ~25,372 | ~15,702 |
| [`03_short_dual_view_consultation.md`](./chatbot_runtime_assemblies/03_short_dual_view_consultation.md) | 8 | 0 | 0 | 86,126 | 11,254 | ~21,414 | ~24,607 | ~15,193 |
| [`04_timing_specific_consultation.md`](./chatbot_runtime_assemblies/04_timing_specific_consultation.md) | 8 | 2 | 1 | 88,451 | 11,629 | ~21,994 | ~25,272 | ~15,699 |
| [`05_conversational_followup.md`](./chatbot_runtime_assemblies/05_conversational_followup.md) | 5 | 0 | 0 | 64,653 | 8,649 | ~16,062 | ~18,472 | ~11,676 |
| [`06_deeper_analysis_submission.md`](./chatbot_runtime_assemblies/06_deeper_analysis_submission.md) | 5 | 0 | 0 | 83,665 | 10,902 | ~20,803 | ~23,904 | ~14,718 |
| [`07_multi_select_suggestions.md`](./chatbot_runtime_assemblies/07_multi_select_suggestions.md) | 4 | 0 | 0 | 67,333 | 9,002 | ~16,731 | ~19,238 | ~12,153 |
| [`08_ask_council_cross_module.md`](./chatbot_runtime_assemblies/08_ask_council_cross_module.md) | 4 | 0 | 0 | 63,712 | 8,493 | ~15,829 | ~18,203 | ~11,466 |
| [`09_deep_audit.md`](./chatbot_runtime_assemblies/09_deep_audit.md) | 5 | 0 | 0 | 2,189 | 290 | ~546 | ~625 | ~392 |
| [`10_clarity_helper.md`](./chatbot_runtime_assemblies/10_clarity_helper.md) | 1 | 0 | 0 | 1,112 | 167 | ~277 | ~318 | ~225 |
| [`11_chart_skilled_companion.md`](./chatbot_runtime_assemblies/11_chart_skilled_companion.md) | 7 | 0 | 0 | 85,185 | 11,148 | ~21,181 | ~24,339 | ~15,050 |
| [`12_suggestions_stage4_and_loadmore.md`](./chatbot_runtime_assemblies/12_suggestions_stage4_and_loadmore.md) | 5 | 0 | 0 | 4,616 | 640 | ~1,149 | ~1,319 | ~864 |
| [`13_proposed_master_prompt_single_pass.md`](./chatbot_runtime_assemblies/13_proposed_master_prompt_single_pass.md) | 8 | 0 | 0 | 257,873 | 30,240 | ~64,084 | ~73,678 | ~40,824 |
