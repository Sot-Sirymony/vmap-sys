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

## Design review (2026-12-18, /design-review on localhost)

### Reviews table shows raw timestamps (FINDING-001)

**What:** Show the Date column on Reviews as "Aug 12, 2026" (via `formatDate`), not "2026-08-12T09:00:00".

**Why:** High impact, content. Every row reads like a database dump.

**Context:** One-line change in `frontend/src/pages/ReviewsPage.tsx` (the `reviewDate` column). Deferred because `ReviewsPage.test.tsx` lines 74, 257 and 258 assert the raw text, and /design-review does not edit existing tests.

**Effort:** S
**Priority:** P1
**Depends on:** Approval to update those test assertions

### Dashboard opens with two greetings and metric cards above the day's tasks (FINDING-002)

**What:** Keep one greeting (drop the header's "Welcome back, Demo 👋" on the dashboard or the page's "Good evening"), and move "Next up" above the three measure panels.

**Why:** High impact, hierarchy. The first screen is greetings and zero-valued counters; what to do today starts below the fold.

**Context:** Header greeting is FR-48.4 (`Header.tsx` ModernTitle) and asserted in `AppLayout.test.tsx:149`. Reordering the dashboard is a product decision.

**Effort:** S
**Priority:** P2
**Depends on:** Product owner decision

### Obstacles page stacks five notices before the list (FINDING-007)

**What:** Merge the intro strip, the counts chips, the "not on a step" banner and the "Blocked tasks without an obstacle" card into one notice area.

**Why:** Medium impact, hierarchy. The obstacle list starts about 800px down on a 900px screen.

**Effort:** M
**Priority:** P3
**Depends on:** None

### Polish (FINDING-009, FINDING-010)

**What:** Explain dashboard targets ("Partners agreed 2 / 1", "— / 80" read as fractions), and keep the floating coach button from covering the last table column and card corners.

**Effort:** S
**Priority:** P4
**Depends on:** None

## Completed
