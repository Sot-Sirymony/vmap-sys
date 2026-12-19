# BRD detail – V49: Vision Map Timeline: see when, spot what's late, fix dates easily (user experience)

> Part of the consolidated BRD, [BRD_VisionMappingManagementSystem_v70.0.0.md](../BRD_VisionMappingManagementSystem_v70.0.0.md). This file holds the V49 register rows and source text that match the current system, grouped by the BRD section they belong to. The main BRD describes the system as a whole; all versions are listed in the [version index](README.md).

## 1. Executive Summary

### Source text: executive summaries and terms of each BRD version

| Source section | Text (as written in the source) |
|---|---|
| 2. Executive summary | The Timeline is capable: four zoom levels, a today line, worked-out dates for records without their own, markers (commitment, milestones, reviews, follow-ups), a busy band, a table view, a phone agenda, printing, and drag to reschedule with Undo. But using it is harder than it should be:<br>- **Three ways in, two different timelines.** The Timeline tab shows every dream; the Map tab's dream list has its own Timeline view; a dream has a Tree / Timeline toggle and a **View full timeline** button.<br>- **A crowded toolbar.** About 12 controls (New dream, four zoom levels, previous / Today / next, Expand all, Collapse all, Show completed, Edit dates, Legend, Show as table, Print) plus a row of marker chips.<br>- **The meaning lives in the legend.** Dashed ends (date worked out), hatched bars (runs past what it belongs to), red ends (overdue), the busy band: the user has to open the legend to read the chart. Red means both "today" and "overdue".<br>- **Undated work is at the very bottom**, below the chart, and fixing it means leaving for another page.<br>- **Changing a date is a hidden mode.** **Edit dates** is an off-by-default switch; the instructions are a caption. After a move, the message shows a raw date ("Moved Book the venue to 2026-12-20.").<br>- **Nothing answers "what do I fix?"** There is no list of late items or of steps that end after their goal.<br>V49 fixes these in three phases: **one place and a calm toolbar**, **read and fix dates**, then **phone, accessibility and close-out**. All date rules stay: worked-out dates (TL-FR rules in BRD 16), the task due-date fallback, every drag checked like a form save, and Undo. |

## 2. Project Background

### Register of problem statements from the source BRDs

14 items; version state: Built.


| ID | Problem (as written in the source) | Source section | Current status |
|---|---|---|---|
| `P-01` | **Where:** Getting there · **What happens today:** Timeline tab (all dreams, `/vision-map/timeline`); Map tab dream list with a Cards / Table / **Timeline** toggle; a dream's **Tree / Timeline** toggle plus **View full timeline**. Three entry points, two timelines · **Quality hurt:** E | 3.1 Problems (heuristic review, 12 Dec 2026) | Addressed by V49 |
| `P-02` | **Where:** Toolbar · **What happens today:** About 12 controls in one wrapping row, plus "Show on the calendar:" marker chips on a second row · **Quality hurt:** P, F | 3.1 Problems (heuristic review, 12 Dec 2026) | Addressed by V49 |
| `P-03` | **Where:** Reading bars · **What happens today:** Dashed end, hatched bar, red end, check mark, busy band: explained only in the legend, which is closed by default. The hint "Open the legend to see what the colours and marks mean" sits **under** the chart · **Quality hurt:** E | 3.1 Problems (heuristic review, 12 Dec 2026) | Addressed by V49 |
| `P-04` | **Where:** Colour · **What happens today:** The today line is red and an overdue end is red ("Red line: today", "Red end: overdue") · **Quality hurt:** E | 3.1 Problems (heuristic review, 12 Dec 2026) | Addressed by V49 |
| `P-05` | **Where:** Undated · **What happens today:** "These have no date yet, so they are not on the timeline" is listed below the chart; the fix link goes to `/steps/undated`, away from the Timeline · **Quality hurt:** U, F | 3.1 Problems (heuristic review, 12 Dec 2026) | Addressed by V49 |
| `P-06` | **Where:** Changing dates · **What happens today:** **Edit dates** is a switch, off by default, laptop only. Only tasks move, and only the ends of tasks and steps stretch; goals and dreams cannot be moved here · **Quality hurt:** E, F | 3.1 Problems (heuristic review, 12 Dec 2026) | Addressed by V49 |
| `P-07` | **Where:** After a move · **What happens today:** The message shows the ISO date ("Moved {title} to 2026-12-20."), not the user's date format or language · **Quality hurt:** P | 3.1 Problems (heuristic review, 12 Dec 2026) | Addressed by V49 |
| `P-08` | **Where:** Opening a bar · **What happens today:** Opens the Tree's long edit modal (TL-FR-27); V47 moves the Tree to the record drawer · **Quality hurt:** E | 3.1 Problems (heuristic review, 12 Dec 2026) | Addressed by V49 |
| `P-09` | **Where:** What to fix · **What happens today:** Overdue shows as a red end; a child ending after its parent shows as hatching. No list of these, no one-click fix · **Quality hurt:** U | 3.1 Problems (heuristic review, 12 Dec 2026) | Addressed by V49 |
| `P-10` | **Where:** Zoom · **What happens today:** Week, Month, Quarter, Year at fixed scales; no "fit the whole plan" or "this month" · **Quality hurt:** F | 3.1 Problems (heuristic review, 12 Dec 2026) | Addressed by V49 |
| `P-11` | **Where:** Memory · **What happens today:** The all-dreams page keeps zoom, filters and position in the address; a dream's Timeline does not keep its zoom or open rows between visits · **Quality hurt:** F | 3.1 Problems (heuristic review, 12 Dec 2026) | Addressed by V49 |
| `P-12` | **Where:** Focus · **What happens today:** Only the page's priority and status filters; no "Needs attention", "Due this week" or "Hide completed" like the Tree will have (V47) · **Quality hurt:** F, U | 3.1 Problems (heuristic review, 12 Dec 2026) | Addressed by V49 |
| `P-13` | **Where:** Phone · **What happens today:** The agenda list works, but has no way to change a date and no grouping by week · **Quality hurt:** F | 3.1 Problems (heuristic review, 12 Dec 2026) | Addressed by V49 |
| `P-14` | **Where:** Size · **What happens today:** One component of about 1,370 lines · **Quality hurt:** – (maintainability) | 3.1 Problems (heuristic review, 12 Dec 2026) | Addressed by V49 |

### Source text: background, current state, origin and analysis notes of each BRD version

| Source section | Text (as written in the source) |
|---|---|
| 6. Current-state vs future-state journey | **Moment:** Get there · **Current state (V48):** Three entry points · **Future state (V49):** **Timeline tab** = every dream; in a dream, **Tree / Timeline** shows that dream, with **See with other dreams** opening the tab focused on it. The Map tab's dream list loses its own Timeline view (Q-49-2)<br>**Moment:** Toolbar · **Current state (V48):** ~12 controls · **Future state (V49):** **‹ Today ›**, **Zoom** (This month, Week, Month, Quarter, Year, Fit plan), **Calendar / Table**, quick filters (shared with V47), **Move dates**, and **⋯ View options** (Show completed, marks, busy band, legend, print)<br>**Moment:** Read a bar · **Current state (V48):** Open the legend · **Future state (V49):** Hover or focus shows a label: "Step S-004 · 3–20 Dec · end date worked out from its goal · 2 days late"; the legend stays one click away<br>**Moment:** Colours · **Current state (V48):** Red today, red overdue · **Future state (V49):** Today line in the accent colour with a "Today" label; red kept for overdue only, always with a "Late" text mark<br>**Moment:** Undated · **Current state (V48):** List below the chart · **Future state (V49):** **"{n} items have no date"** banner above the chart; expanding it lists them with a date field each, saved in place<br>**Moment:** What to fix · **Current state (V48):** Spot it yourself · **Future state (V49):** **Date problems ({n})**: late items, items ending after their parent, steps out of order; each with fixes (Move to {date}, Extend {parent} to {date}, Open)<br>**Moment:** Change a date · **Current state (V48):** Hidden switch; drag · **Future state (V49):** **Move dates** button with a clear on-state bar ("Moving dates · drag a bar or its end · Done"); dates also editable in the drawer; goals and steps can be moved whole, children moving with them after a confirm (Q-49-3)<br>**Moment:** After a move · **Current state (V48):** ISO date · **Future state (V49):** "Moved {title} to Fri 20 Dec." in the user's language, with Undo (unchanged)<br>**Moment:** Open a bar · **Current state (V48):** Long modal · **Future state (V49):** The record drawer (BRD 41), shared with the Tree (V47)<br>**Moment:** Come back · **Current state (V48):** Dream timeline forgets · **Future state (V49):** Zoom, filters, open rows and Calendar / Table remembered per dream in this browser<br>**Moment:** Phone · **Current state (V48):** Agenda, read-only dates · **Future state (V49):** Agenda grouped by week with Late first; tap opens the drawer to change dates |
| 7. Business requirements › 7.6 The method applied to this BRD | Candidates questioned and **deleted** before drafting:<br>**Candidate:** Dependency arrows and critical path · **Why it was deleted:** Steps already have an order (sequence number) and worked-out dates follow it; arrows add a model VMS does not have · **Can come back if:** Users plan work with real dependencies across goals<br>**Candidate:** Auto-scheduling ("make it fit") · **Why it was deleted:** Moves many dates the user did not choose; hard to trust · **Can come back if:** The Date problems fixes prove too slow for large plans<br>**Candidate:** Workload per owner · **Why it was deleted:** VMS is personal; most owners are the user · **Can come back if:** Team plans exist<br>**Candidate:** Calendar sync (ICS) · **Why it was deleted:** A separate integration and privacy review · **Can come back if:** Users ask to see tasks in their calendar app<br>**Candidate:** Dragging on phones · **Why it was deleted:** Small targets, easy mistakes; the drawer covers it · **Can come back if:** –<br>**Candidate:** A second, simplified timeline · **Why it was deleted:** Two to learn and maintain; the calm toolbar gives the simplicity · **Can come back if:** –<br>Kept, but **simplified**: Date problems checks three rules only (late, ends after parent, step out of order). |

## 3. Business Objectives

### Register of objectives, measures and KPIs from the source BRDs

11 items; version state: Built.


| ID | Objective or measure (as written in the source) | Source section | Current status |
|---|---|---|---|
| `OBJ-01` | Users read the Timeline without the legend · **Measured by:** Test: explains a dashed and a hatched bar (KPI-01) | 3.2 Business objectives | Target defined; result not recorded |
| `OBJ-02` | Users find and fix late or impossible dates quickly · **Measured by:** Test time; database counts of overdue items and children ending after parents (KPI-02, KPI-05) | 3.2 Business objectives | Target defined; result not recorded |
| `OBJ-03` | Fewer records without dates · **Measured by:** Database count of undated steps and tasks (KPI-04) | 3.2 Business objectives | Target defined; result not recorded |
| `OBJ-04` | The Timeline feels clear and safe · **Measured by:** SUS (KPI-03) | 3.2 Business objectives | Target defined; result not recorded |
| `KPI-01` | Test users who explain a dashed and a hatched bar correctly without opening the legend · **Source:** Usability test · **Proposed target:** 5 of 5 | 11. Success metrics / KPIs | Target defined; result not recorded |
| `KPI-02` | Time to list everything late in a dream · **Source:** Usability test · **Proposed target:** Under 20 s for 4 of 5 users | 11. Success metrics / KPIs | Target defined; result not recorded |
| `KPI-03` | System Usability Scale (SUS) for the Timeline · **Source:** Usability test · **Proposed target:** 75 or more | 11. Success metrics / KPIs | Target defined; result not recorded |
| `KPI-04` | Share of open steps and tasks with no date · **Source:** Database counts · **Proposed target:** 50% lower than the baseline after 60 days | 11. Success metrics / KPIs | Target defined; result not recorded |
| `KPI-05` | Open items ending after their parent · **Source:** Database counts · **Proposed target:** 50% lower after 60 days | 11. Success metrics / KPIs | Target defined; result not recorded |
| `KPI-06` | Raw (unformatted) dates or untranslated words in Timeline messages · **Source:** Automated test · **Proposed target:** 0 | 11. Success metrics / KPIs | Target defined; result not recorded |
| `KPI-07` | V49 UAT cases with a recorded result; Khmer strings reviewed · **Source:** UAT, km-review file · **Proposed target:** 100% | 11. Success metrics / KPIs | Target defined; result not recorded |

### Source text: objectives, benefits and success measures written without IDs

| Source section | Text (as written in the source) |
|---|---|
| 11. Success metrics / KPIs | Baselines come from the phase 1 test and from totals a developer counts on the database (no plan text, D-23-3). Targets are proposals (Q-49-5). |

## 4. Project Scope & Deliverables

### Source text: scope statements of each BRD version

| Source section | Text (as written in the source) |
|---|---|
| 4. Scope › 4.1 In scope | - The Timeline tab, a dream's Timeline view, the Map tab's Timeline view, the table view and the phone agenda.<br>- Toolbar, bar labels and tooltips, the legend, the undated list, date changes, the date problems list, memory of the view, wording. |
| 4. Scope › 4.2 Out of scope (removed under step 2, see §7.6) | - Dependencies between items (arrows, critical path) and automatic scheduling.<br>- Workload per owner or capacity planning.<br>- Calendar sync (ICS) or export to project tools.<br>- Changing how worked-out dates are calculated. |

## 5. Assumptions & Constraints

### Register of assumptions and dependencies from the source BRDs

7 items; version state: Built.


| ID | Assumption or dependency (as written in the source) | Source section | Current status |
|---|---|---|---|
| `A-01` | The Planner persona and plan size in §1.2 | 12.1 Assumptions | Assumption recorded |
| `A-02` | The Map tab's dream-list Timeline is rarely used once the Timeline tab exists (Q-49-2) | 12.1 Assumptions | Assumption recorded |
| `A-03` | Moving a step whole with its tasks is wanted more often than moving only the step (Q-49-3) | 12.1 Assumptions | Assumption recorded |
| `A-04` | The record drawer gains goal, step and task support through V47 before V49 phase 2 | 12.1 Assumptions | Assumption recorded |
| `DEP-01` | V47 (shared toolbar parts, quick filters, drawer editing) | 12.3 Dependencies | Dependency recorded |
| `DEP-02` | Five test participants and a design reviewer, phases 1 and 3 | 12.3 Dependencies | Dependency recorded |
| `DEP-03` | Khmer reviewer for new strings and date formats | 12.3 Dependencies | Dependency recorded |

## 6. Functional Requirements

### 6.37 Full functional requirement register, V1 to V70 (current system only)

25 items; version state: Built.


| ID | Requirement (as written in the source) | Source section | Current status |
|---|---|---|---|
| `FR-49-01` | **One home**: the Timeline tab is the all-dreams Timeline; a dream's Tree / Timeline toggle stays; **View full timeline** is renamed **See with other dreams** and opens the tab focused on this dream (TL-FR-34). The Map tab's Cards / Table / Timeline toggle becomes Cards / Table, and a stored "timeline" choice falls back to Cards · **Serves:** E · **BR:** 4 · **Priority:** Must | 8. Functional requirements | Built |
| `FR-49-02` | **Calm toolbar**: first row: ‹ Today ›, Zoom, Calendar / Table, quick filters, **Move dates**, Expand / Collapse (one menu), ⋯ **View options**. View options holds Show completed, the marker toggles, the busy band, the legend and Print. **New dream** stays only on the Timeline tab, as the page's own action · **Serves:** P, F · **BR:** 6 · **Priority:** Must | 8. Functional requirements | Built |
| `FR-49-03` | **Zoom presets**: adds **This month** (today's month fills the width) and **Fit plan** (the dream, or all dreams shown, fits the width) to Week, Month, Quarter, Year · **Serves:** F · **BR:** 6 · **Priority:** Must | 8. Functional requirements | Built |
| `FR-49-04` | **Quick filters** shared with V47 (FR-47-04): Needs attention (overdue or blocked), Due this week, Hide completed. Parents of a match stay. "Nothing matches" with Clear filters · **Serves:** F, U · **BR:** 10 · **Priority:** Must | 8. Functional requirements | Built |
| `FR-49-05` | **Bar explanation**: on hover and keyboard focus, a tooltip shows kind, code, title, start – end in the user's format, status, progress, and plain sentences for each mark: "End date worked out from its goal", "Runs 4 days past its goal", "2 days late", "Completed on 9 Dec". The same text is the bar's accessible description · **Serves:** E · **BR:** 7 · **Priority:** Must | 8. Functional requirements | Built |
| `FR-49-06` | **Colours**: the today line uses the accent colour with a "Today" label at the top; red is used only for late, always with a "Late" text mark on the bar's label; hatching keeps its meaning and gains the tooltip sentence. Contrast meets WCAG 1.4.11 in every interface style · **Serves:** E · **BR:** 5 · **Priority:** Must | 8. Functional requirements | Built |
| `FR-49-07` | **Undated banner**: when any shown record has no date, a banner above the chart says "{n} items have no date, so they are not on the timeline" with **Show**. Expanded, each item has a date field (target date for goals and steps, due date for tasks) saved in place, with the same validation as the form; saved items join the chart at once · **Serves:** U, F · **BR:** 11 · **Priority:** Must | 8. Functional requirements | Built |
| `FR-49-08` | **Date problems ({n})**: a panel listing (a) late items (end before today, not completed), (b) items ending after their parent ends, (c) steps whose dates are out of sequence-number order. Each row: what, by how much, and fixes: **Move to {date}** (for b: the parent's end; for a: a date the user picks), **Extend {parent} to {date}**, **Open**. A fix is a normal date change, checked and undoable · **Serves:** U · **BR:** 10 · **Priority:** Must | 8. Functional requirements | Built |
| `FR-49-09` | **Move dates mode**: a toolbar button; when on, a bar under the toolbar says "Moving dates: drag a bar to move it, or its end to change the date. Shift + ← → moves a focused bar a day; Enter saves; Esc cancels." with **Done**. Off by default; remembered for the session · **Serves:** E, P · **BR:** 12 · **Priority:** Must | 8. Functional requirements | Built |
| `FR-49-10` | **Move a step or goal whole**: in Move dates mode, dragging a step or goal bar moves its dates; a confirm says "Move {title} and its {n} tasks by {days} days?" with **Move all**, **Move only {title}** and **Cancel**. One Undo reverts all of it (Q-49-3) · **Serves:** F · **BR:** 12 · **Priority:** Should | 8. Functional requirements | Built |
| `FR-49-11` | **Readable messages**: every date in Timeline messages ("Moved {title} to {date}.") uses `formatDate` in the user's language · **Serves:** P · **BR:** 9 · **Priority:** Must | 8. Functional requirements | Built |
| `FR-49-12` | **Drawer**: selecting a bar, an agenda row, an undated item or a Date problems row opens the record drawer (BRD 41, shared with V47 FR-47-12) · **Serves:** E · **BR:** 8 · **Priority:** Must | 8. Functional requirements | Built |
| `FR-49-13` | **Remember the view**: per dream in this browser: zoom, quick filters, Calendar / Table, open rows, marker choices. The Timeline tab keeps using the address (TL-FR-36) · **Serves:** F · **BR:** 13 · **Priority:** Must | 8. Functional requirements | Built |
| `FR-49-14` | **Phone agenda**: grouped into Late, This week, Next week, Later, Undated; each row shows dates in words ("Due Fri 20 Dec · 2 days late"); tapping opens the drawer, where dates can be changed · **Serves:** F, U · **BR:** 12 · **Priority:** Must | 8. Functional requirements | Built |
| `FR-49-15` | **Hint placement**: the one-line hint ("Select a bar to open it.") moves above the chart; the "open the legend" hint is removed now that bars explain themselves · **Serves:** E · **BR:** 7 · **Priority:** Should | 8. Functional requirements | Built |
| `FR-49-16` | **Keys**: `T` today, `+` / `-` zoom, `M` Move dates on/off, `F` focus quick filters; listed in View options → Keys. Existing bar keys unchanged · **Serves:** F · **BR:** 12 · **Priority:** Should | 8. Functional requirements | Built |
| `FR-49-17` | **Split**: `VisionMapTimeline.tsx` is split so no file is over 800 lines (toolbar, grid, bar, panels) before behaviour changes · **Priority:** Must | 8. Functional requirements | Built |
| `FR-49-18` | **Usability test**: `docs/UX_TEST_TIMELINE.md`, five tasks (what is due this month; find everything late; explain a dashed and a hatched bar; give dates to three undated steps; move a task a week later and undo it), five users on today's Timeline (phase 1) and on V49 (phase 3) · **Serves:** U · **BR:** 3 · **Priority:** Must | 8. Functional requirements | Built |
| `FR-49-19` | Docs: `UAT_V49.md`, user guide (Timeline), CHANGELOG, `km-review-v49.csv` · **Priority:** Must | 8. Functional requirements | Built |
| `US-49-01` | One clear place (Planner, looking ahead) | 10. User stories and acceptance criteria | Built |
| `US-49-02` | Read it without the legend (Planner) | US-49-01 – One clear place | Built |
| `US-49-03` | Fix what's wrong (Planner, behind schedule) | US-49-02 – Read it without the legend | Built |
| `US-49-04` | Move dates safely (Planner) | US-49-03 – Fix what's wrong | Built |
| `US-49-05` | Pick up where I was (Planner) | US-49-04 – Move dates safely | Built |
| `US-49-06` | Phone (Planner on a phone) | US-49-05 – Pick up where I was | Built |

### 6.38 Full business rule register, V1 to V70 (current system only)

13 items; version state: Built.


| ID | Business rule (as written in the source) | Source section | Current status |
|---|---|---|---|
| `BR-49-01` | Every change names the UX quality it serves (§1.1) · **Requested by:** Product owner · **Why:** Keeps the work about use | 7.1 Step 1 – Question every requirement | Built |
| `BR-49-02` | No change alters a date rule: worked-out dates, the due-date fallback, form validation on every date change, Undo · **Requested by:** Product owner (BRD 16, BR-5) · **Why:** UX must not change meaning | 7.1 Step 1 – Question every requirement | Built |
| `BR-49-03` | Today's Timeline is tested with five users before changes ship, and again after · **Requested by:** Design reviewer · **Why:** Measure first | 7.1 Step 1 – Question every requirement | Built |
| `BR-49-04` | Remove the duplicate Timeline view on the Map tab's dream list · **Requested by:** Design reviewer · **Why:** P-01: two timelines of all dreams | 7.2 Step 2 – Delete | Built |
| `BR-49-05` | Remove the second meaning of red · **Requested by:** Design reviewer · **Why:** P-04 | 7.2 Step 2 – Delete | Built |
| `BR-49-06` | Remove rarely used controls from the main toolbar row (into ⋯ View options) · **Requested by:** Planner · **Why:** P-02 | 7.2 Step 2 – Delete | Built |
| `BR-49-07` | A bar explains itself on hover and focus · **Requested by:** Planner · **Why:** P-03 | 7.3 Step 3 – Simplify | Built |
| `BR-49-08` | Editing from the Timeline uses the same drawer as the Tree · **Requested by:** Design reviewer · **Why:** P-08 | 7.3 Step 3 – Simplify | Built |
| `BR-49-09` | Dates in messages use the user's date format and language · **Requested by:** Khmer reviewer · **Why:** P-07 | 7.3 Step 3 – Simplify | Built |
| `BR-49-10` | Late and impossible dates are listed with one-click fixes · **Requested by:** Planner · **Why:** P-09 | 7.4 Step 4 – Accelerate | Built |
| `BR-49-11` | Undated items get dates without leaving the Timeline · **Requested by:** Planner · **Why:** P-05 | 7.4 Step 4 – Accelerate | Built |
| `BR-49-12` | Moving dates is visible and reachable in one click · **Requested by:** Planner · **Why:** P-06 | 7.4 Step 4 – Accelerate | Built |
| `BR-49-13` | The Timeline remembers each dream's view in this browser · **Requested by:** Planner · **Why:** P-11 | 7.5 Step 5 – Automate | Built |

### Source text: functional detail written without IDs (design, data, API, screens, rules and notes)

| Source section | Text (as written in the source) |
|---|---|
| 7. Business requirements | The five-step method is applied to the Timeline's UX: question, delete, simplify, accelerate, then automate. |

## 7. Non-Functional Requirements

### 7.10 Full non-functional requirement register, V1 to V70 (current system only)

6 items; version state: Built.


| ID | Non-functional requirement (as written in the source) | Source section | Current status |
|---|---|---|---|
| `NFR-49-01` | **Area:** Performance · **Requirement:** With 1,000 rows (TL-NFR-01 windowing above 300 kept), zoom changes, a quick filter and opening Date problems take under 300 ms; the tooltip appears within 100 ms | 9. Non-functional requirements | Built |
| `NFR-49-02` | **Area:** Accessibility · **Requirement:** WCAG 2.2 AA in every interface style, light and dark, English and Khmer, at 360 px. Tooltips also on keyboard focus (WCAG 1.4.13: dismissible, hoverable, persistent); Move dates state announced; every fix and Undo announced; no meaning by colour alone | 9. Non-functional requirements | Built |
| `NFR-49-03` | **Area:** Correctness · **Requirement:** Date problems, the undated banner and the tooltip use the same date and worked-out rules as `utils/timeline.ts`; no second copy | 9. Non-functional requirements | Built |
| `NFR-49-04` | **Area:** Safety · **Requirement:** Every date change (drag, banner, fix, drawer) goes through the existing validation and offers Undo for 10 seconds (TL-FR-41) | 9. Non-functional requirements | Built |
| `NFR-49-05` | **Area:** Print · **Requirement:** Printing keeps working (TL-FR-38) and prints the legend, as today | 9. Non-functional requirements | Built |
| `NFR-49-06` | **Area:** Quality · **Requirement:** `mvn verify` (line ≥ 94%, branch ≥ 75%), frontend tests with `--testTimeout=20000`, the SonarQube gate, and the e2e suite (axe, phone) pass | 9. Non-functional requirements | Built |

## 8. User Acceptance Criteria

### 8.3 Full acceptance criteria register, V1 to V70 (current system only)

14 items; version state: Built.


| ID | Acceptance criterion (as written in the source) | Source section | Current status |
|---|---|---|---|
| `AC-49-01` | **Given:** I am on the Map tab · **When:** I look at the dream list's view choices · **Then:** Only Cards and Table; the Timeline tab is how I see all dreams on a calendar | US-49-01 – One clear place | Built; UAT result not recorded |
| `AC-49-02` | **Given:** I am in a dream's Timeline · **When:** I choose See with other dreams · **Then:** The Timeline tab opens, scrolled to this dream | US-49-01 – One clear place | Built; UAT result not recorded |
| `AC-49-03` | **Given:** A step whose end is worked out from its goal and runs 4 days past it · **When:** I hover or focus its bar · **Then:** The tooltip says "End date worked out from its goal" and "Runs 4 days past its goal" | US-49-02 – Read it without the legend | Built; UAT result not recorded |
| `AC-49-04` | **Given:** A late task · **When:** I look at the chart · **Then:** Its bar has a red end and a "Late" mark; the today line is not red and is labelled Today | US-49-02 – Read it without the legend | Built; UAT result not recorded |
| `AC-49-05` | **Given:** 3 late tasks and 1 step ending after its goal · **When:** I open Date problems · **Then:** 4 rows, each with what and by how much | US-49-03 – Fix what's wrong | Built; UAT result not recorded |
| `AC-49-06` | **Given:** The step row · **When:** I choose Move to {goal end} · **Then:** The step's date changes, is checked like a form save, and Undo is offered | US-49-03 – Fix what's wrong | Built; UAT result not recorded |
| `AC-49-07` | **Given:** 5 undated steps · **When:** I open the Timeline · **Then:** A banner says 5 items have no date; I set a date on two in place and they appear on the chart | US-49-03 – Fix what's wrong | Built; UAT result not recorded |
| `AC-49-08` | **Given:** The Timeline · **When:** I press Move dates · **Then:** A bar explains how to move dates, with Done; bars become draggable | US-49-04 – Move dates safely | Built; UAT result not recorded |
| `AC-49-09` | **Given:** I drag a task one week later · **Then:** "Moved {title} to Fri 20 Dec." in my language, with Undo | US-49-04 – Move dates safely | Built; UAT result not recorded |
| `AC-49-10` | **Given:** I drag a step with 4 tasks 5 days later · **Then:** I am asked "Move {title} and its 4 tasks by 5 days?"; Move all moves all five; one Undo restores them | US-49-04 – Move dates safely | Built; UAT result not recorded |
| `AC-49-11` | **Given:** In a dream I set Quarter zoom, Needs attention and Table · **When:** I leave and come back · **Then:** The same zoom, filter and view are shown | US-49-05 – Pick up where I was | Built; UAT result not recorded |
| `AC-49-12` | **Given:** Fit plan · **When:** I choose it · **Then:** The whole dream's span fits the width | US-49-05 – Pick up where I was | Built; UAT result not recorded |
| `AC-49-13` | **Given:** A 360 px screen · **When:** I open a dream's Timeline · **Then:** The agenda shows Late, This week, Next week, Later and Undated; tapping a task opens the drawer where I can change its due date | US-49-06 – Phone | Built; UAT result not recorded |
| `AC-49-14` | **Given:** A coach views a participant's timeline where shared · **Then:** Tooltips, filters and Date problems (without fix buttons) show; no Move dates, no date fields | US-49-06 – Phone | Built; UAT result not recorded |

### Source text: acceptance and test notes written without IDs

| Source section | Text (as written in the source) |
|---|---|
| 10. User stories and acceptance criteria | **Coach** (read-only) |

## 9. Project Timeline and Deliverables

### Source text: document control, implementation phases and build records of each BRD version

| Source section | Text (as written in the source) |
|---|---|
| Document header | Dec 12, 2026 |
| 1. Document control | **Item:** Document · **Value:** Business Requirements Document (BRD) – Vision Map **Timeline** user experience<br>**Item:** Version · **Value:** 49.0.0 – Draft<br>**Item:** Date · **Value:** 12 Dec 2026<br>**Item:** Author · **Value:** BA (drafted with Claude Code)<br>**Item:** Requested by · **Value:** Product owner – **name to be filled in** (Q-49-1)<br>**Item:** Parent documents · **Value:** BRD 16 (the timeline, TL-FR-01 to TL-FR-43 and TL-NFR), BRD 37 (Vision Map tabs), BRD 41 (record detail drawer), [BRD 47](VMS_BRD_V47.0.0.md) (Tree UX: toolbar, quick filters, drawer editing), [BRD 46](VMS_BRD_V46.0.0.md) (UX method)<br>**Item:** Approvers · **Value:** Sponsor, Product owner, Design reviewer, Khmer reviewer<br>**Version:** 49.0.0 · **Change:** First draft. V47 improved the Tree. V49 does the same for the **Timeline**, the calendar view of dreams, goals, steps and tasks: getting to it, reading it, finding what is late or undated, and changing dates. It changes no business rule and no date rule · **Author:** BA |
| 1. Document control › 1.1 What "user experience" means here | User experience (UX) is the whole experience a person has with the Timeline. Each requirement names the quality it serves:<br>**Quality:** **Easy** · **Question it answers:** Can a user read the Timeline without opening the legend? · **Code:** E<br>**Quality:** **Efficient** · **Question it answers:** How many actions to see this month, find what is late, or move a date? · **Code:** F<br>**Quality:** **Pleasant** · **Question it answers:** Does it feel clear and safe to change dates, never cluttered or surprising? · **Code:** P<br>**Quality:** **Useful** · **Question it answers:** Does it answer "Will I make it on time, and what do I fix?" · **Code:** U |
| 1. Document control › 1.2 Evidence and assumptions | No usage data about the Timeline exists. This BRD rests on:<br>- **A heuristic review as built** (12 Dec 2026): `VisionMapTimeline.tsx` (about 1,370 lines), `TimelineAlternateViews.tsx` (table and phone agenda), `VisionTimelinePage.tsx` (the all-dreams Timeline tab), the Timeline toggle in `DreamDetailPage.tsx`, `useTimelineReschedule.ts` (drag to move, with Undo) and `utils/timeline.ts` (worked-out dates). Each problem in §3.1 points at what the screen does today.<br>- **No invented numbers.** Targets in §11 are proposals to confirm after a baseline usability test (Q-49-5).<br>- **Share with the Tree.** V47's toolbar, quick filters and drawer editing are reused here, not rebuilt.<br>Assumption A-01: the main user is the **Planner** (BRD 47): 2 to 6 dreams, each with 100 to 300 goals, steps and tasks, looking at the coming weeks and months more than at years. |
| Implementation phases | Frontend only; no backend change is expected.<br>**Phase:** 1 · **Content:** Usability test on today's Timeline (FR-49-18); split the component (FR-49-17); one home (FR-49-01); calm toolbar, zoom presets, quick filters (FR-49-02 to 04); readable messages (FR-49-11); remember the view (FR-49-13) · **Why this order:** Baseline, safe split, then the quickest clarity and speed wins<br>**Phase:** 2 · **Content:** Bar explanation and colours (FR-49-05, 06); undated banner (FR-49-07); Date problems (FR-49-08); Move dates mode and moving a step whole (FR-49-09, 10); drawer (FR-49-12); hint and keys (FR-49-15, 16) · **Why this order:** Reading and fixing dates, after V47's drawer is in place<br>**Phase:** 3 · **Content:** Phone agenda (FR-49-14); second test; UAT, Khmer, user guide, CHANGELOG (FR-49-18, 19) · **Why this order:** Measure the change and close the release |

## 10. Risks and Mitigation Strategies

### Risk register carried over from the source BRDs

5 items; version state: Built.


| ID | Risk (as written in the source) | Source section | Current status |
|---|---|---|---|
| `R-01` | Moving a step whole partly fails (one task invalid) · **Likelihood:** Medium · **Impact:** Medium · **Mitigation:** Validate all changes first; apply none if any fails; say which and why | 12.4 Risks | Risk recorded in V49 |
| `R-02` | Users miss the Timeline view they used on the Map tab · **Likelihood:** Low · **Impact:** Low · **Mitigation:** The stored choice falls back to Cards with a one-time note pointing to the Timeline tab | 12.4 Risks | Risk recorded in V49 |
| `R-03` | Tooltips cover nearby bars · **Likelihood:** Medium · **Impact:** Low · **Mitigation:** Tooltips follow WCAG 1.4.13 and place themselves away from the pointer | 12.4 Risks | Risk recorded in V49 |
| `R-04` | Date problems lists many rows on large, late plans · **Likelihood:** Medium · **Impact:** Low · **Mitigation:** Grouped by kind with counts; the first 20 per group, then Show more | 12.4 Risks | Risk recorded in V49 |
| `R-05` | Splitting the component breaks behaviour · **Likelihood:** Medium · **Impact:** High · **Mitigation:** Split first with no behaviour change; current tests stay green | 12.4 Risks | Risk recorded in V49 |

### Source text: risk notes written without IDs

| Source section | Text (as written in the source) |
|---|---|
| 12. Assumptions, constraints, dependencies and risks › 12.2 Constraints | - Date rules unchanged (BR-49-02); worked-out dates are shown, never saved as if entered.<br>- Archive before permanent delete (BR-12) for any row menu action.<br>- No backend change is expected: moving a step whole uses the existing update endpoints, in order, with one Undo. |

## 11. Project Team

### Source text: stakeholders and personas of each BRD version

| Source section | Text (as written in the source) |
|---|---|
| 5. Stakeholders and user personas › 5.1 Stakeholders | **Role:** Sponsor · **Interest:** Value of the product · **Named person:** To be named<br>**Role:** Product owner · **Interest:** Decides scope · **Named person:** To be named (Q-49-1)<br>**Role:** Design reviewer · **Interest:** Screens, accessibility, usability test · **Named person:** To be named<br>**Role:** Khmer reviewer · **Interest:** Khmer wording and dates · **Named person:** To be named<br>**Role:** Developer · **Interest:** Builds and tests · **Named person:** Dev |
| 5. Stakeholders and user personas › 5.2 Personas | **Persona:** **Planner, looking ahead** · **Goal:** See what is coming this month and quarter · **What V49 gives them:** One clear home, "This month" and "Fit plan" zoom, a calm toolbar<br>**Persona:** **Planner, behind schedule** · **Goal:** Find what is late or impossible, and fix it · **What V49 gives them:** A **Date problems** panel with one-click fixes; Needs attention filter<br>**Persona:** **Planner, tidying** · **Goal:** Give dates to undated work · **What V49 gives them:** An undated banner at the top with date fields in place<br>**Persona:** **Planner on a phone** · **Goal:** Check this week and push a task · **What V49 gives them:** Agenda grouped by week; open in the drawer to change a date<br>**Persona:** **Coach** · **Goal:** Read a participant's timeline (where shared, read-only) · **What V49 gives them:** The same clearer chart, with no date editing |

## 12. Project Sign Off Sheet

### Register of open questions and open items from the source BRDs

6 items; version state: Built.


| ID | Question and answer (as written in the source) | Source section | Current status |
|---|---|---|---|
| `Q-49-1` | Who is the named product owner? · **Proposed answer:** Needed before sign-off | 13. Open questions | Proposed answer; product owner to confirm |
| `Q-49-2` | BRD 16 added the Cards / Timeline switch on the Map tab's dream list; BRD 37 later added the Timeline tab. May V49 remove the switch's Timeline view, leaving the Timeline tab as the one all-dreams timeline? · **Proposed answer:** Yes | 13. Open questions | Proposed answer; product owner to confirm |
| `Q-49-3` | When a step or goal is moved whole, should its tasks move by default? · **Proposed answer:** Yes, after the confirm; "Move only {title}" remains | 13. Open questions | Proposed answer; product owner to confirm |
| `Q-49-4` | Should Date problems also flag a goal whose target date is after its dream's? · **Proposed answer:** Yes, as rule (b) already covers any parent | 13. Open questions | Proposed answer; product owner to confirm |
| `Q-49-5` | Are the KPI targets in §11 acceptable? · **Proposed answer:** Confirm after the phase 1 baseline | 13. Open questions | Proposed answer; product owner to confirm |
| `Q-49-6` | Should the default zoom be This month instead of Month? · **Proposed answer:** Yes for a dream's Timeline; Month stays for the all-dreams tab | 13. Open questions | Proposed answer; product owner to confirm |

### Source text: sign-off sections and open-question notes of each BRD version

| Source section | Text (as written in the source) |
|---|---|
| Sign-off | **Role:** Sponsor<br>**Role:** Product owner<br>**Role:** Design reviewer<br>**Role:** Khmer reviewer |
