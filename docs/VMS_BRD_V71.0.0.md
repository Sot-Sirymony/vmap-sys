# BRD – Today: one next step (user experience)

Dec 18, 2026

## 1. Document control

| Item | Value |
| --- | --- |
| Document | Business Requirements Document (BRD) – Today page, "One thing" layout |
| Version | 71.0.0 – Draft for PO review (18 Dec 2026); not built |
| Date | 18 Dec 2026 |
| Author | BA (drafted with Claude Code) |
| Requested by | Product owner ("current system to better the best UX/UI"; chose version V1 "One thing" on 18 Dec 2026) |
| Parent documents | [DESIGN.md](../DESIGN.md) (approved 18 Dec 2026), BRD 52 and 55 (Today), BRD 37 and 66 (sidebar groups) |
| Approvers | Sponsor, Product owner, Design reviewer, Khmer reviewer |

| Version | Change | Author |
| --- | --- | --- |
| 71.0.0 | First draft. Puts one next step at the top of Today, gathers everything that needs the user into one notice, and lists the rest of the day below. Every Today feature stays. No business rule or stored data changes | BA |

### 1.1 Evidence

- Design canvas "Vision Mapping UX redesign" (Today, My plan, Get unstuck, phone Today), made on 18 Dec 2026.
- Three working versions of Today, compared side by side: V1 "One thing", V2 "Day rail", V3 "Why this matters". The PO chose V1. Screenshots: `~/.gstack/projects/Sot-Sirymony-vmap-sys/designs/today-ilck/V1.png`, `V2.png`, `V3.png`.
- The current Today page was read in code (`pages/TodayPage.tsx`, `App.tsx`, `components/layout/nav-items.ts`). It was not walked through signed in, so the problems below come from the code, not from screenshots.

## 2. Executive summary

DESIGN.md's promise is "I always know my next step". Today does not keep it yet:
- Today is the first link in "More tools", eighth from the top of the sidebar. The home page is the Dashboard, unless the user turned on "Start on Today".
- The page is one "Your day" card. Inside it are up to eight task groups (Focus, Stuck, Waiting on others, Late, Due today, In progress, Coming up, Done today), each the same size. Nothing says which task comes first.
- Above the card sit a summary line, a notices block and a daily log card. Around it sit "Add to today", "Help me choose", "Plan my day", "Tomorrow", "Close the day" and "Customise Today".

V71 gives Today the V1 layout:
1. One large **next step** panel, holding the page's only primary button.
2. One **Needs you** notice line for blocked work, follow-ups, coach comments and reviews.
3. A short **Then** list for the rest of the day.
4. A single line of dream progress.

Every current Today feature stays, one level quieter.

## 3. Problems found (code reading, 18 Dec 2026)

| ID | Where | Problem | Evidence |
| --- | --- | --- | --- |
| P-71-01 | Sidebar | Today sits in "More tools". Home is the Dashboard. | `nav-items.ts` (group `more`); `App.tsx:116` index route is `DashboardPage` inside `StartOnToday` |
| P-71-02 | Today | No single next step. Up to eight groups of the same weight, all inside one card. | `TodayPage.tsx:301-337` |
| P-71-03 | Today | Two notice areas: `NoticesBlock` and the Stuck / Waiting / Late groups both report problems. DESIGN.md asks for one notice area per page. | `TodayPage.tsx:247`, `315-321` |
| P-71-04 | Today | Many actions of similar weight: Add to today, Help me choose, Plan my day, Not today, Tomorrow, Close the day, Customise. | `TodayPage.tsx:228-265` |
| P-71-05 | Today | DESIGN.md's "next step block" (primary tint panel at the top of Today) is not built. | DESIGN.md, Components |

## 4. Scope

### 4.1 In scope

- The Today page layout and the order of its parts.
- The order that picks the next step.
- Moving the Today link into the sidebar's Home group.
- Phone layout at 390 px.

### 4.2 Out of scope

- The wider sidebar regroup shown on the canvas (5 links plus "Grow"). It changes the groups decided in BRD 37 and BRD 66, so it needs its own BRD (see Q-71-1).
- Changing which page is home. "Start on Today" keeps working as it does now (see Q-71-3).
- Any change to task statuses, Plan my day, Close the day, the daily log, Tomorrow, Help me choose or Customise Today, apart from where they sit.
- The V2 "Day rail" idea. It would need a time-of-day field on tasks.

## 5. Decisions

| ID | Decision | Answer |
| --- | --- | --- |
| D-71-1 | Which layout? | **V1 "One thing".** A next step panel at the top, one Needs you line, a Then list and a dream progress line. (PO, 18 Dec 2026) |
| D-71-2 | Which task is the next step? | The first item of the first non-empty list in this order: Focus, Late, Due today, In progress. Stuck and Waiting tasks are never the next step; they go to Needs you. (BA, proposed) |
| D-71-3 | What goes in Needs you? | Everything that asks the user to act on something other than the next step: stuck tasks, waiting tasks, follow-ups due, coach comments, slipping steps, a review that is due and dates to set. These are today's `NoticesBlock` items plus the Stuck and Waiting groups. One line counts them. "Review them" opens the full list, which uses the existing groups and panels. (BA, proposed) |
| D-71-4 | Where does the Today link go? | First link of the Home group, above Dashboard. The other groups do not change. (BA, proposed) |
| D-71-5 | What happens on Mark done? | DESIGN.md's "one authored moment": the done panel fades and lifts away in 200 ms, and the next task moves in. With reduced motion, it swaps without movement. Undo stays as today. (DESIGN.md) |

## 6. Functional requirements

| ID | Requirement | Fixes |
| --- | --- | --- |
| FR-71-01 | Today opens with a **next step panel**: primary tint, 12 px radius, the label "Your next step", the task title at heading size, its path (Area › Dream › Goal › Step, on one line, truncated, full path in a tooltip), a due chip and the time estimate when one exists. | P-71-02, P-71-05 |
| FR-71-02 | The panel holds the page's only primary button, "Start this task". It sets the task to In progress and opens its record drawer. For a task already in progress, the label is "Continue" and it only opens the drawer. | P-71-04 |
| FR-71-03 | The panel also shows "Mark done" (outline button) and "I'm stuck on this" (text button). "I'm stuck on this" opens Get help for that task. | P-71-02 |
| FR-71-04 | The next step is picked by D-71-2. With no candidate, the panel shows the current empty state ("Nothing is due today.", the next due task with "Start it early", or "Create your first dream"). | D-71-2 |
| FR-71-05 | **Needs you** is one notice line below the panel: a bold "Needs you:" and one sentence of counts (for example "1 task blocked for 4 days, and 1 follow-up is due today."), with "Review them". It is hidden when the count is zero. It replaces the separate `NoticesBlock` and the Stuck and Waiting groups on the page. | P-71-03, D-71-3 |
| FR-71-06 | **Then** lists the day's other tasks (rest of Focus, Late, Due today, In progress), one row each: tick box, title and due chip. "Coming up" and "Done today" stay as folded groups under it. | P-71-02 |
| FR-71-07 | Secondary actions move into one quiet row under the page title: "Add to today", "Plan my day" (while the day is not planned), "Help me choose" (when AI is on), "Tomorrow", "Close the day" (evening), and the Customise menu. All are outline or text buttons. | P-71-04 |
| FR-71-08 | The daily log card and the day-load line move below Then. They keep their behaviour. | P-71-02 |
| FR-71-09 | One line at the bottom shows each active dream's progress and links to "Open my plan". | D-71-1 |
| FR-71-10 | Sidebar: Today becomes the first link of the Home group and leaves "More tools". | P-71-01, D-71-4 |
| FR-71-11 | Mark done follows D-71-5. | D-71-5 |
| FR-71-12 | At 390 px the panel's buttons stack. "Start this task" fills the width, Mark done becomes a 48 px tick button with an aria-label, and Then rows put the chip under the title. | Phone use |

## 7. Non-functional requirements

- No new API, migration or stored field. The next step is chosen on the client from the data Today already loads.
- Styles use DESIGN.md tokens: primary `#0F6CBD`, tint `#EBF3FC`, radii 8 and 12 px, Nunito Sans and Noto Sans Khmer. Interface styles (V26) and the Tracker style (V41) still apply.
- Every new string is in `km.ts`, and the Khmer reviewer checks them in `km-review-v71.csv`. Today is tested in Khmer at 390 px.
- Accessibility: the panel is a `section` with a heading, every button is at least 44 px with a visible focus ring, and the Needs you line is a `role="status"` region.
- Frontend tests are updated (`TodayPage.test.tsx`, `TodayPage.v55.test.tsx`). `npm run build` and the test suite pass, using `--testTimeout=20000` as in CI.

## 8. Acceptance criteria

- AC-71-01: With one Focus task and two Late tasks, the panel shows the Focus task, and Then lists the two Late tasks.
- AC-71-02: With no Focus task, the oldest Late task is the next step.
- AC-71-03: A Stuck task never appears in the panel. With one Stuck task and one follow-up due, Needs you reads "1 task blocked …, and 1 follow-up is due today."
- AC-71-04: The page has exactly one contained (primary) button.
- AC-71-05: Clicking Mark done moves the next task into the panel. With reduced motion there is no movement.
- AC-71-06: Today is the first link in the sidebar's Home group.
- AC-71-07: At 390 px in Khmer, nothing overflows sideways and no button is under 44 px.

## 9. Implementation phases

1. **Next step panel:** FR-71-01 to 04, 11, 12.
2. **Needs you and Then:** FR-71-05 to 09.
3. **Sidebar and checks:** FR-71-10, tests, Khmer strings, build.

## 10. Open questions

- Q-71-1: Should the canvas's wider sidebar regroup (Today, My plan, Tasks, Get unstuck, Reviews, then "Grow") become BRD 72? Proposed: yes, after V71 is in use.
- Q-71-2: Commit bf3ab26 (R2-001) made "Plan my day" Today's one primary button. Under V71, "Start this task" is primary and "Plan my day" becomes an outline button. Proposed: yes. Planning the day takes one minute; the next step is what the user came for.
- Q-71-3: Should Today become home for everyone (the index route), keeping "Start on Today" as a way to opt out? Proposed: decide after UAT of V71.
- Q-71-4: Should the next step show the V3 line "Finishing this moves the step to 60%"? The PO chose V1 without it. Proposed: no for now.

## 11. Build record (18 Dec 2026)

All three phases are built, frontend only. No API or database changes. Frontend tests: 2250 pass; `npm run build` passes.

Differences from the text above, decided while building:

- FR-71-01: the panel shows "Task T-007 · <dream link>", not the full Area › Dream › Goal › Step path. The daily plan item carries only the dream. The why line (FR-55-10) keeps the dream's reason in view.
- FR-71-03: the panel's title opens the record drawer, as a row's title does. A refused Mark done shows its reason and Try again inside the panel (FR-52-09).
- FR-71-06: "Then" is the existing groups (Focus, Late, Due today, In progress, Coming up), minus the next step. When the next step is a Focus item, the Focus group still shows "N of M done" and Change, even when no Focus row is left.
- FR-71-09: the progress line reads the dashboard's progress by vision area ("Progress by area: …"), not per dream. No new endpoint.
- FR-71-12: on a phone the buttons go full width. There is no separate 48 px tick button.
- D-71-3: follow-ups stay in "Also today". They are not counted in Needs you.
- Q-71-2 is built as proposed: "Start this task" is the one primary button; "Plan my day" is an outline button with "Plan your day · 1 minute" next to it.

Files: `components/today/NextStepPanel.tsx`, `NeedsYouLine.tsx`, `DreamProgressLine.tsx` (new); `todayModel.ts` (`pickNextStep`, `splitDay`); `pages/TodayPage.tsx`; `components/layout/nav-items.ts`; `i18n/km.ts` and `docs/km-review-v71.csv` (19 Khmer drafts).
