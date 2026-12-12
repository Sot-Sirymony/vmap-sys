# BRD – Vision Map Timeline: see when, spot what's late, fix dates easily (user experience)

Dec 12, 2026

## 1. Document control

| Item | Value |
| --- | --- |
| Document | Business Requirements Document (BRD) – Vision Map **Timeline** user experience |
| Version | 49.0.0 – Draft |
| Date | 12 Dec 2026 |
| Author | BA (drafted with Claude Code) |
| Requested by | Product owner – **name to be filled in** (Q-49-1) |
| Parent documents | BRD 16 (the timeline, TL-FR-01 to TL-FR-43 and TL-NFR), BRD 37 (Vision Map tabs), BRD 41 (record detail drawer), [BRD 47](VMS_BRD_V47.0.0.md) (Tree UX: toolbar, quick filters, drawer editing), [BRD 46](VMS_BRD_V46.0.0.md) (UX method) |
| Approvers | Sponsor, Product owner, Design reviewer, Khmer reviewer |

| Version | Change | Author |
| --- | --- | --- |
| 49.0.0 | First draft. V47 improved the Tree. V49 does the same for the **Timeline**, the calendar view of dreams, goals, steps and tasks: getting to it, reading it, finding what is late or undated, and changing dates. It changes no business rule and no date rule | BA |

### 1.1 What "user experience" means here

User experience (UX) is the whole experience a person has with the Timeline. Each requirement names the quality it
serves:

| Quality | Question it answers | Code |
| --- | --- | --- |
| **Easy** | Can a user read the Timeline without opening the legend? | E |
| **Efficient** | How many actions to see this month, find what is late, or move a date? | F |
| **Pleasant** | Does it feel clear and safe to change dates, never cluttered or surprising? | P |
| **Useful** | Does it answer "Will I make it on time, and what do I fix?" | U |

### 1.2 Evidence and assumptions

No usage data about the Timeline exists. This BRD rests on:

- **A heuristic review as built** (12 Dec 2026): `VisionMapTimeline.tsx` (about 1,370 lines), `TimelineAlternateViews.tsx`
  (table and phone agenda), `VisionTimelinePage.tsx` (the all-dreams Timeline tab), the Timeline toggle in
  `DreamDetailPage.tsx`, `useTimelineReschedule.ts` (drag to move, with Undo) and `utils/timeline.ts` (worked-out dates).
  Each problem in §3.1 points at what the screen does today.
- **No invented numbers.** Targets in §11 are proposals to confirm after a baseline usability test (Q-49-5).
- **Share with the Tree.** V47's toolbar, quick filters and drawer editing are reused here, not rebuilt.

Assumption A-01: the main user is the **Planner** (BRD 47): 2 to 6 dreams, each with 100 to 300 goals, steps and tasks,
looking at the coming weeks and months more than at years.

---

## 2. Executive summary

The Timeline is capable: four zoom levels, a today line, worked-out dates for records without their own, markers
(commitment, milestones, reviews, follow-ups), a busy band, a table view, a phone agenda, printing, and drag to
reschedule with Undo. But using it is harder than it should be:

- **Three ways in, two different timelines.** The Timeline tab shows every dream; the Map tab's dream list has its own
  Timeline view; a dream has a Tree / Timeline toggle and a **View full timeline** button.
- **A crowded toolbar.** About 12 controls (New dream, four zoom levels, previous / Today / next, Expand all, Collapse
  all, Show completed, Edit dates, Legend, Show as table, Print) plus a row of marker chips.
- **The meaning lives in the legend.** Dashed ends (date worked out), hatched bars (runs past what it belongs to), red
  ends (overdue), the busy band: the user has to open the legend to read the chart. Red means both "today" and
  "overdue".
- **Undated work is at the very bottom**, below the chart, and fixing it means leaving for another page.
- **Changing a date is a hidden mode.** **Edit dates** is an off-by-default switch; the instructions are a caption.
  After a move, the message shows a raw date ("Moved Book the venue to 2026-12-20.").
- **Nothing answers "what do I fix?"** There is no list of late items or of steps that end after their goal.

V49 fixes these in three phases: **one place and a calm toolbar**, **read and fix dates**, then **phone, accessibility
and close-out**. All date rules stay: worked-out dates (TL-FR rules in BRD 16), the task due-date fallback, every drag
checked like a form save, and Undo.

---

## 3. Problem statement and business objectives

### 3.1 Problems (heuristic review, 12 Dec 2026)

| ID | Where | What happens today | Quality hurt |
| --- | --- | --- | --- |
| P-01 | Getting there | Timeline tab (all dreams, `/vision-map/timeline`); Map tab dream list with a Cards / Table / **Timeline** toggle; a dream's **Tree / Timeline** toggle plus **View full timeline**. Three entry points, two timelines | E |
| P-02 | Toolbar | About 12 controls in one wrapping row, plus "Show on the calendar:" marker chips on a second row | P, F |
| P-03 | Reading bars | Dashed end, hatched bar, red end, check mark, busy band: explained only in the legend, which is closed by default. The hint "Open the legend to see what the colours and marks mean" sits **under** the chart | E |
| P-04 | Colour | The today line is red and an overdue end is red ("Red line: today", "Red end: overdue") | E |
| P-05 | Undated | "These have no date yet, so they are not on the timeline" is listed below the chart; the fix link goes to `/steps/undated`, away from the Timeline | U, F |
| P-06 | Changing dates | **Edit dates** is a switch, off by default, laptop only. Only tasks move, and only the ends of tasks and steps stretch; goals and dreams cannot be moved here | E, F |
| P-07 | After a move | The message shows the ISO date ("Moved {title} to 2026-12-20."), not the user's date format or language | P |
| P-08 | Opening a bar | Opens the Tree's long edit modal (TL-FR-27); V47 moves the Tree to the record drawer | E |
| P-09 | What to fix | Overdue shows as a red end; a child ending after its parent shows as hatching. No list of these, no one-click fix | U |
| P-10 | Zoom | Week, Month, Quarter, Year at fixed scales; no "fit the whole plan" or "this month" | F |
| P-11 | Memory | The all-dreams page keeps zoom, filters and position in the address; a dream's Timeline does not keep its zoom or open rows between visits | F |
| P-12 | Focus | Only the page's priority and status filters; no "Needs attention", "Due this week" or "Hide completed" like the Tree will have (V47) | F, U |
| P-13 | Phone | The agenda list works, but has no way to change a date and no grouping by week | F |
| P-14 | Size | One component of about 1,370 lines | – (maintainability) |

### 3.2 Business objectives

| ID | Objective | Measured by |
| --- | --- | --- |
| OBJ-01 | Users read the Timeline without the legend | Test: explains a dashed and a hatched bar (KPI-01) |
| OBJ-02 | Users find and fix late or impossible dates quickly | Test time; database counts of overdue items and children ending after parents (KPI-02, KPI-05) |
| OBJ-03 | Fewer records without dates | Database count of undated steps and tasks (KPI-04) |
| OBJ-04 | The Timeline feels clear and safe | SUS (KPI-03) |

---

## 4. Scope

### 4.1 In scope

- The Timeline tab, a dream's Timeline view, the Map tab's Timeline view, the table view and the phone agenda.
- Toolbar, bar labels and tooltips, the legend, the undated list, date changes, the date problems list, memory of the
  view, wording.

### 4.2 Out of scope (removed under step 2, see §7.6)

- Dependencies between items (arrows, critical path) and automatic scheduling.
- Workload per owner or capacity planning.
- Calendar sync (ICS) or export to project tools.
- Changing how worked-out dates are calculated.

---

## 5. Stakeholders and user personas

### 5.1 Stakeholders

| Role | Interest | Named person |
| --- | --- | --- |
| Sponsor | Value of the product | To be named |
| Product owner | Decides scope | To be named (Q-49-1) |
| Design reviewer | Screens, accessibility, usability test | To be named |
| Khmer reviewer | Khmer wording and dates | To be named |
| Developer | Builds and tests | Dev |

### 5.2 Personas

| Persona | Goal | What V49 gives them |
| --- | --- | --- |
| **Planner, looking ahead** | See what is coming this month and quarter | One clear home, "This month" and "Fit plan" zoom, a calm toolbar |
| **Planner, behind schedule** | Find what is late or impossible, and fix it | A **Date problems** panel with one-click fixes; Needs attention filter |
| **Planner, tidying** | Give dates to undated work | An undated banner at the top with date fields in place |
| **Planner on a phone** | Check this week and push a task | Agenda grouped by week; open in the drawer to change a date |
| **Coach** | Read a participant's timeline (where shared, read-only) | The same clearer chart, with no date editing |

---

## 6. Current-state vs future-state journey

| Moment | Current state (V48) | Future state (V49) |
| --- | --- | --- |
| Get there | Three entry points | **Timeline tab** = every dream; in a dream, **Tree / Timeline** shows that dream, with **See with other dreams** opening the tab focused on it. The Map tab's dream list loses its own Timeline view (Q-49-2) |
| Toolbar | ~12 controls | **‹ Today ›**, **Zoom** (This month, Week, Month, Quarter, Year, Fit plan), **Calendar / Table**, quick filters (shared with V47), **Move dates**, and **⋯ View options** (Show completed, marks, busy band, legend, print) |
| Read a bar | Open the legend | Hover or focus shows a label: "Step S-004 · 3–20 Dec · end date worked out from its goal · 2 days late"; the legend stays one click away |
| Colours | Red today, red overdue | Today line in the accent colour with a "Today" label; red kept for overdue only, always with a "Late" text mark |
| Undated | List below the chart | **"{n} items have no date"** banner above the chart; expanding it lists them with a date field each, saved in place |
| What to fix | Spot it yourself | **Date problems ({n})**: late items, items ending after their parent, steps out of order; each with fixes (Move to {date}, Extend {parent} to {date}, Open) |
| Change a date | Hidden switch; drag | **Move dates** button with a clear on-state bar ("Moving dates · drag a bar or its end · Done"); dates also editable in the drawer; goals and steps can be moved whole, children moving with them after a confirm (Q-49-3) |
| After a move | ISO date | "Moved {title} to Fri 20 Dec." in the user's language, with Undo (unchanged) |
| Open a bar | Long modal | The record drawer (BRD 41), shared with the Tree (V47) |
| Come back | Dream timeline forgets | Zoom, filters, open rows and Calendar / Table remembered per dream in this browser |
| Phone | Agenda, read-only dates | Agenda grouped by week with Late first; tap opens the drawer to change dates |

---

## 7. Business requirements

The five-step method is applied to the Timeline's UX: question, delete, simplify, accelerate, then automate.

### 7.1 Step 1 – Question every requirement

| ID | Requirement | Requested by | Why |
| --- | --- | --- | --- |
| BR-49-01 | Every change names the UX quality it serves (§1.1) | Product owner | Keeps the work about use |
| BR-49-02 | No change alters a date rule: worked-out dates, the due-date fallback, form validation on every date change, Undo | Product owner (BRD 16, BR-5) | UX must not change meaning |
| BR-49-03 | Today's Timeline is tested with five users before changes ship, and again after | Design reviewer | Measure first |

### 7.2 Step 2 – Delete

| ID | Requirement | Requested by | Why |
| --- | --- | --- | --- |
| BR-49-04 | Remove the duplicate Timeline view on the Map tab's dream list | Design reviewer | P-01: two timelines of all dreams |
| BR-49-05 | Remove the second meaning of red | Design reviewer | P-04 |
| BR-49-06 | Remove rarely used controls from the main toolbar row (into ⋯ View options) | Planner | P-02 |

### 7.3 Step 3 – Simplify

| ID | Requirement | Requested by | Why |
| --- | --- | --- | --- |
| BR-49-07 | A bar explains itself on hover and focus | Planner | P-03 |
| BR-49-08 | Editing from the Timeline uses the same drawer as the Tree | Design reviewer | P-08 |
| BR-49-09 | Dates in messages use the user's date format and language | Khmer reviewer | P-07 |

### 7.4 Step 4 – Accelerate

| ID | Requirement | Requested by | Why |
| --- | --- | --- | --- |
| BR-49-10 | Late and impossible dates are listed with one-click fixes | Planner | P-09 |
| BR-49-11 | Undated items get dates without leaving the Timeline | Planner | P-05 |
| BR-49-12 | Moving dates is visible and reachable in one click | Planner | P-06 |

### 7.5 Step 5 – Automate

| ID | Requirement | Requested by | Why |
| --- | --- | --- | --- |
| BR-49-13 | The Timeline remembers each dream's view in this browser | Planner | P-11 |

### 7.6 The method applied to this BRD

Candidates questioned and **deleted** before drafting:

| Candidate | Why it was deleted | Can come back if |
| --- | --- | --- |
| Dependency arrows and critical path | Steps already have an order (sequence number) and worked-out dates follow it; arrows add a model VMS does not have | Users plan work with real dependencies across goals |
| Auto-scheduling ("make it fit") | Moves many dates the user did not choose; hard to trust | The Date problems fixes prove too slow for large plans |
| Workload per owner | VMS is personal; most owners are the user | Team plans exist |
| Calendar sync (ICS) | A separate integration and privacy review | Users ask to see tasks in their calendar app |
| Dragging on phones | Small targets, easy mistakes; the drawer covers it | – |
| A second, simplified timeline | Two to learn and maintain; the calm toolbar gives the simplicity | – |

Kept, but **simplified**: Date problems checks three rules only (late, ends after parent, step out of order).

---

## 8. Functional requirements

| ID | Requirement | Serves | BR | Priority |
| --- | --- | --- | --- | --- |
| FR-49-01 | **One home**: the Timeline tab is the all-dreams Timeline; a dream's Tree / Timeline toggle stays; **View full timeline** is renamed **See with other dreams** and opens the tab focused on this dream (TL-FR-34). The Map tab's Cards / Table / Timeline toggle becomes Cards / Table, and a stored "timeline" choice falls back to Cards | E | 4 | Must |
| FR-49-02 | **Calm toolbar**: first row: ‹ Today ›, Zoom, Calendar / Table, quick filters, **Move dates**, Expand / Collapse (one menu), ⋯ **View options**. View options holds Show completed, the marker toggles, the busy band, the legend and Print. **New dream** stays only on the Timeline tab, as the page's own action | P, F | 6 | Must |
| FR-49-03 | **Zoom presets**: adds **This month** (today's month fills the width) and **Fit plan** (the dream, or all dreams shown, fits the width) to Week, Month, Quarter, Year | F | 6 | Must |
| FR-49-04 | **Quick filters** shared with V47 (FR-47-04): Needs attention (overdue or blocked), Due this week, Hide completed. Parents of a match stay. "Nothing matches" with Clear filters | F, U | 10 | Must |
| FR-49-05 | **Bar explanation**: on hover and keyboard focus, a tooltip shows kind, code, title, start – end in the user's format, status, progress, and plain sentences for each mark: "End date worked out from its goal", "Runs 4 days past its goal", "2 days late", "Completed on 9 Dec". The same text is the bar's accessible description | E | 7 | Must |
| FR-49-06 | **Colours**: the today line uses the accent colour with a "Today" label at the top; red is used only for late, always with a "Late" text mark on the bar's label; hatching keeps its meaning and gains the tooltip sentence. Contrast meets WCAG 1.4.11 in every interface style | E | 5 | Must |
| FR-49-07 | **Undated banner**: when any shown record has no date, a banner above the chart says "{n} items have no date, so they are not on the timeline" with **Show**. Expanded, each item has a date field (target date for goals and steps, due date for tasks) saved in place, with the same validation as the form; saved items join the chart at once | U, F | 11 | Must |
| FR-49-08 | **Date problems ({n})**: a panel listing (a) late items (end before today, not completed), (b) items ending after their parent ends, (c) steps whose dates are out of sequence-number order. Each row: what, by how much, and fixes: **Move to {date}** (for b: the parent's end; for a: a date the user picks), **Extend {parent} to {date}**, **Open**. A fix is a normal date change, checked and undoable | U | 10 | Must |
| FR-49-09 | **Move dates mode**: a toolbar button; when on, a bar under the toolbar says "Moving dates: drag a bar to move it, or its end to change the date. Shift + ← → moves a focused bar a day; Enter saves; Esc cancels." with **Done**. Off by default; remembered for the session | E, P | 12 | Must |
| FR-49-10 | **Move a step or goal whole**: in Move dates mode, dragging a step or goal bar moves its dates; a confirm says "Move {title} and its {n} tasks by {days} days?" with **Move all**, **Move only {title}** and **Cancel**. One Undo reverts all of it (Q-49-3) | F | 12 | Should |
| FR-49-11 | **Readable messages**: every date in Timeline messages ("Moved {title} to {date}.") uses `formatDate` in the user's language | P | 9 | Must |
| FR-49-12 | **Drawer**: selecting a bar, an agenda row, an undated item or a Date problems row opens the record drawer (BRD 41, shared with V47 FR-47-12) | E | 8 | Must |
| FR-49-13 | **Remember the view**: per dream in this browser: zoom, quick filters, Calendar / Table, open rows, marker choices. The Timeline tab keeps using the address (TL-FR-36) | F | 13 | Must |
| FR-49-14 | **Phone agenda**: grouped into Late, This week, Next week, Later, Undated; each row shows dates in words ("Due Fri 20 Dec · 2 days late"); tapping opens the drawer, where dates can be changed | F, U | 12 | Must |
| FR-49-15 | **Hint placement**: the one-line hint ("Select a bar to open it.") moves above the chart; the "open the legend" hint is removed now that bars explain themselves | E | 7 | Should |
| FR-49-16 | **Keys**: `T` today, `+` / `-` zoom, `M` Move dates on/off, `F` focus quick filters; listed in View options → Keys. Existing bar keys unchanged | F | 12 | Should |
| FR-49-17 | **Split**: `VisionMapTimeline.tsx` is split so no file is over 800 lines (toolbar, grid, bar, panels) before behaviour changes | – | – | Must |
| FR-49-18 | **Usability test**: `docs/UX_TEST_TIMELINE.md`, five tasks (what is due this month; find everything late; explain a dashed and a hatched bar; give dates to three undated steps; move a task a week later and undo it), five users on today's Timeline (phase 1) and on V49 (phase 3) | U | 3 | Must |
| FR-49-19 | Docs: `UAT_V49.md`, user guide (Timeline), CHANGELOG, `km-review-v49.csv` | – | – | Must |

---

## 9. Non-functional requirements

| ID | Area | Requirement |
| --- | --- | --- |
| NFR-49-01 | Performance | With 1,000 rows (TL-NFR-01 windowing above 300 kept), zoom changes, a quick filter and opening Date problems take under 300 ms; the tooltip appears within 100 ms |
| NFR-49-02 | Accessibility | WCAG 2.2 AA in every interface style, light and dark, English and Khmer, at 360 px. Tooltips also on keyboard focus (WCAG 1.4.13: dismissible, hoverable, persistent); Move dates state announced; every fix and Undo announced; no meaning by colour alone |
| NFR-49-03 | Correctness | Date problems, the undated banner and the tooltip use the same date and worked-out rules as `utils/timeline.ts`; no second copy |
| NFR-49-04 | Safety | Every date change (drag, banner, fix, drawer) goes through the existing validation and offers Undo for 10 seconds (TL-FR-41) |
| NFR-49-05 | Print | Printing keeps working (TL-FR-38) and prints the legend, as today |
| NFR-49-06 | Quality | `mvn verify` (line ≥ 94%, branch ≥ 75%), frontend tests with `--testTimeout=20000`, the SonarQube gate, and the e2e suite (axe, phone) pass |

---

## 10. User stories and acceptance criteria

**US-49-01 – One clear place** (Planner, looking ahead)

| ID | Given | When | Then |
| --- | --- | --- | --- |
| AC-49-01 | I am on the Map tab | I look at the dream list's view choices | Only Cards and Table; the Timeline tab is how I see all dreams on a calendar |
| AC-49-02 | I am in a dream's Timeline | I choose See with other dreams | The Timeline tab opens, scrolled to this dream |

**US-49-02 – Read it without the legend** (Planner)

| ID | Given | When | Then |
| --- | --- | --- | --- |
| AC-49-03 | A step whose end is worked out from its goal and runs 4 days past it | I hover or focus its bar | The tooltip says "End date worked out from its goal" and "Runs 4 days past its goal" |
| AC-49-04 | A late task | I look at the chart | Its bar has a red end and a "Late" mark; the today line is not red and is labelled Today |

**US-49-03 – Fix what's wrong** (Planner, behind schedule)

| ID | Given | When | Then |
| --- | --- | --- | --- |
| AC-49-05 | 3 late tasks and 1 step ending after its goal | I open Date problems | 4 rows, each with what and by how much |
| AC-49-06 | The step row | I choose Move to {goal end} | The step's date changes, is checked like a form save, and Undo is offered |
| AC-49-07 | 5 undated steps | I open the Timeline | A banner says 5 items have no date; I set a date on two in place and they appear on the chart |

**US-49-04 – Move dates safely** (Planner)

| ID | Given | When | Then |
| --- | --- | --- | --- |
| AC-49-08 | The Timeline | I press Move dates | A bar explains how to move dates, with Done; bars become draggable |
| AC-49-09 | I drag a task one week later | – | "Moved {title} to Fri 20 Dec." in my language, with Undo |
| AC-49-10 | I drag a step with 4 tasks 5 days later | – | I am asked "Move {title} and its 4 tasks by 5 days?"; Move all moves all five; one Undo restores them |

**US-49-05 – Pick up where I was** (Planner)

| ID | Given | When | Then |
| --- | --- | --- | --- |
| AC-49-11 | In a dream I set Quarter zoom, Needs attention and Table | I leave and come back | The same zoom, filter and view are shown |
| AC-49-12 | Fit plan | I choose it | The whole dream's span fits the width |

**US-49-06 – Phone** (Planner on a phone)

| ID | Given | When | Then |
| --- | --- | --- | --- |
| AC-49-13 | A 360 px screen | I open a dream's Timeline | The agenda shows Late, This week, Next week, Later and Undated; tapping a task opens the drawer where I can change its due date |

**Coach** (read-only)

| ID | Given | When | Then |
| --- | --- | --- | --- |
| AC-49-14 | A coach views a participant's timeline where shared | – | Tooltips, filters and Date problems (without fix buttons) show; no Move dates, no date fields |

---

## 11. Success metrics / KPIs

Baselines come from the phase 1 test and from totals a developer counts on the database (no plan text, D-23-3).
Targets are proposals (Q-49-5).

| ID | KPI | Source | Proposed target |
| --- | --- | --- | --- |
| KPI-01 | Test users who explain a dashed and a hatched bar correctly without opening the legend | Usability test | 5 of 5 |
| KPI-02 | Time to list everything late in a dream | Usability test | Under 20 s for 4 of 5 users |
| KPI-03 | System Usability Scale (SUS) for the Timeline | Usability test | 75 or more |
| KPI-04 | Share of open steps and tasks with no date | Database counts | 50% lower than the baseline after 60 days |
| KPI-05 | Open items ending after their parent | Database counts | 50% lower after 60 days |
| KPI-06 | Raw (unformatted) dates or untranslated words in Timeline messages | Automated test | 0 |
| KPI-07 | V49 UAT cases with a recorded result; Khmer strings reviewed | UAT, km-review file | 100% |

---

## 12. Assumptions, constraints, dependencies and risks

### 12.1 Assumptions

| ID | Assumption |
| --- | --- |
| A-01 | The Planner persona and plan size in §1.2 |
| A-02 | The Map tab's dream-list Timeline is rarely used once the Timeline tab exists (Q-49-2) |
| A-03 | Moving a step whole with its tasks is wanted more often than moving only the step (Q-49-3) |
| A-04 | The record drawer gains goal, step and task support through V47 before V49 phase 2 |

### 12.2 Constraints

- Date rules unchanged (BR-49-02); worked-out dates are shown, never saved as if entered.
- Archive before permanent delete (BR-12) for any row menu action.
- No backend change is expected: moving a step whole uses the existing update endpoints, in order, with one Undo.

### 12.3 Dependencies

| ID | Dependency |
| --- | --- |
| DEP-01 | V47 (shared toolbar parts, quick filters, drawer editing) |
| DEP-02 | Five test participants and a design reviewer, phases 1 and 3 |
| DEP-03 | Khmer reviewer for new strings and date formats |

### 12.4 Risks

| ID | Risk | Likelihood | Impact | Mitigation |
| --- | --- | --- | --- | --- |
| R-01 | Moving a step whole partly fails (one task invalid) | Medium | Medium | Validate all changes first; apply none if any fails; say which and why |
| R-02 | Users miss the Timeline view they used on the Map tab | Low | Low | The stored choice falls back to Cards with a one-time note pointing to the Timeline tab |
| R-03 | Tooltips cover nearby bars | Medium | Low | Tooltips follow WCAG 1.4.13 and place themselves away from the pointer |
| R-04 | Date problems lists many rows on large, late plans | Medium | Low | Grouped by kind with counts; the first 20 per group, then Show more |
| R-05 | Splitting the component breaks behaviour | Medium | High | Split first with no behaviour change; current tests stay green |

---

## 13. Open questions

| ID | Question | Proposed answer |
| --- | --- | --- |
| Q-49-1 | Who is the named product owner? | Needed before sign-off |
| Q-49-2 | BRD 16 added the Cards / Timeline switch on the Map tab's dream list; BRD 37 later added the Timeline tab. May V49 remove the switch's Timeline view, leaving the Timeline tab as the one all-dreams timeline? | Yes |
| Q-49-3 | When a step or goal is moved whole, should its tasks move by default? | Yes, after the confirm; "Move only {title}" remains |
| Q-49-4 | Should Date problems also flag a goal whose target date is after its dream's? | Yes, as rule (b) already covers any parent |
| Q-49-5 | Are the KPI targets in §11 acceptable? | Confirm after the phase 1 baseline |
| Q-49-6 | Should the default zoom be This month instead of Month? | Yes for a dream's Timeline; Month stays for the all-dreams tab |

---

## Implementation phases

Frontend only; no backend change is expected.

| Phase | Content | Why this order |
| --- | --- | --- |
| 1 | Usability test on today's Timeline (FR-49-18); split the component (FR-49-17); one home (FR-49-01); calm toolbar, zoom presets, quick filters (FR-49-02 to 04); readable messages (FR-49-11); remember the view (FR-49-13) | Baseline, safe split, then the quickest clarity and speed wins |
| 2 | Bar explanation and colours (FR-49-05, 06); undated banner (FR-49-07); Date problems (FR-49-08); Move dates mode and moving a step whole (FR-49-09, 10); drawer (FR-49-12); hint and keys (FR-49-15, 16) | Reading and fixing dates, after V47's drawer is in place |
| 3 | Phone agenda (FR-49-14); second test; UAT, Khmer, user guide, CHANGELOG (FR-49-18, 19) | Measure the change and close the release |

## Sign-off

| Role | Name | Date | Signature |
| --- | --- | --- | --- |
| Sponsor | | | |
| Product owner | | | |
| Design reviewer | | | |
| Khmer reviewer | | | |
