# TODOS

## Growth (BRD 69, Dream conversion)

### Guided prompts and examples on Chain Plans (DC-FR-03)

**What:** Show a prompt as the hint of each Chain Plans field and a **Show an example** link, for all six chains.

**Why:** Chain Plans are empty boxes today (Dream conversion FR-05); prompts help users write a belief, a counter-statement and a weekly action.

**Context:** Deferred from V69 by the CEO review on 2026-12-18 (decision D2, row R2). Needs 36 texts (6 chains × 3 fields × prompt and example) in original wording from the content advisor (Q-66-1, R-69-4), stored as reference content with the chain statements (D-69-3), plus Khmer drafts and rows in `docs/km-review-v69.csv` (DC-NFR-04). Covered by AC-69-08 in `docs/VMS_BRD_V69.0.0.md`.

**Effort:** M (human) / S (CC + gstack)
**Priority:** P2
**Depends on:** The content advisor's texts

### Dream conversion figures on Growth metrics (DC-FR-10)

**What:** Wire `GrowthDreamConversionMetrics` into `GrowthMetricsService` as a "Dream conversion" section and show it on the Growth metrics page.

**Why:** Without it, objectives BO-1 to BO-5 and the secondary figures of the Dream conversion BRD cannot be measured (BO-69-1).

**Context:** Deferred from V69 by the CEO review on 2026-12-18 (decision D1, row R1). The class is written and tested directly (`backend/src/test/java/com/visionmapping/service/GrowthDreamConversionMetricsTests.java`) but nothing calls it. `vision_steps.path_switched_at` (V153) is filled already and is read only by this section. Every figure reads "Too few users" below 10 users. Covered by AC-69-28 and AC-69-29.

**Effort:** M (human) / S (CC + gstack)
**Priority:** P3
**Depends on:** None

## Completed
