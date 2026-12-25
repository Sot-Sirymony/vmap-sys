# TODOS

## Growth (BRD 69, Dream conversion)

### Guided prompts and examples on Chain Plans (DC-FR-03)

**What:** Show a prompt as the hint of each Chain Plans field and a **Show an example** link, for all six chains.

**Why:** Chain Plans are empty boxes today (Dream conversion FR-05); prompts help users write a belief, a counter-statement and a weekly action.

**Context:** Deferred from V69 by the CEO review on 2026-12-18 (decision D2, row R2). Needs 36 texts (6 chains × 3 fields × prompt and example) in original wording from the content advisor (Q-66-1, R-69-4), stored as reference content with the chain statements (D-69-3), plus Khmer drafts and rows in `docs/km-review-v69.csv` (DC-NFR-04). Covered by AC-69-08 in `docs/VMS_BRD_V69.0.0.md` (in git history at commit `7176da6`; V69 is not in the consolidated BRD).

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

## Move the app onto DESIGN.md (design review run 2, 2026-12-18)

### Dashboard as sections, not 12 stacked cards (R2-006)

**What:** Replace card-per-panel with sections divided by space and lines; remove the nested card. Overlaps FINDING-002 above.

**Effort:** M
**Priority:** P2
**Depends on:** Product owner decision on dashboard order

## Completed

- Reviews table shows raw timestamps (FINDING-001). Fixed by /design-review on main, 2026-12-18.
- Classic body size and status colours against DESIGN.md (R2-002, R2-005). Settled by V77.1 and V78; V105 records the colours that are not states.
- Status chips and lists in sentence case (rest of R2-004). Fixed in V105.
- Steps table: target date in words instead of the overdue wash (R2-003). Fixed in V78.
- One primary button on every page (rest of R2-001). Fixed in V78 and V105.
