# TODOS

## Growth (BRD 69, Dream conversion)

### Content review of the Chain Plans prompts (DC-FR-03, Q-66-1)

**What:** The content advisor checks the 36 English texts in `frontend/src/utils/chainPrompts.ts`, and the Khmer reviewer the drafts in `docs/km-review-v69.csv`.

**Why:** They were written as first drafts so the screens could be built; BRD 69 (R-69-4) asks for sign-off before public launch.

**Effort:** S
**Priority:** P2
**Depends on:** Content advisor, Khmer reviewer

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
