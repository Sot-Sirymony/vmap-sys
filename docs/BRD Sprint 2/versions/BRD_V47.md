# BRD detail – V47: Vision Map Tree: an easier, faster, clearer plan view (user experience)

> Part of the consolidated BRD, [BRD_VisionMappingManagementSystem_v70.0.0.md](../BRD_VisionMappingManagementSystem_v70.0.0.md). This file holds the V47 register rows and source text that match the current system, grouped by the BRD section they belong to. The main BRD describes the system as a whole; all versions are listed in the [version index](README.md).

## 1. Executive Summary

### Source text: executive summaries and terms of each BRD version

| Source section | Text (as written in the source) |
|---|---|
| 2. Executive summary | The Tree is the heart of Vision Mapping: Dream → Goals → Steps → Tasks on one screen. It is powerful: inline rename, quick status, typed progress, drag to reorder, keyboard navigation, tick boxes for bulk archive. But with a real plan it becomes **long, crowded and hard to steer**:<br>- **An add row sits under every goal and every step, always open.** A step add row has three fields (title, owner, date). A dream with 5 goals and 25 steps shows **30 add rows and about 80 empty fields** among the real rows.<br>- **No way to fold or find.** There is no Expand all / Collapse all, no search, and no "show only what needs me".<br>- **The tree starts far down.** On a laptop the commitment card, the share card and the Build my plan banner sit above it, then a key hint and a colour legend.<br>- **Every row carries everything**: arrow, tick box, code, title, badges, priority, status, progress box with %, actions menu. What is late or blocked does not stand out from what is fine.<br>- **Editing is a long modal**, different from the record detail drawer that Goals, Steps and Tasks pages use (BRD 41).<br>- **Some words are not translated** ("Due", "Description", "Edit Goal", the Energy field's name), so Khmer users see English.<br>V47 fixes these in three phases: **calm and find**, **read and act**, then **phone, accessibility and close-out**. All business rules stay as they are: parent–child rules, task requirements, progress roll-up and custom progress, archive before delete, and user scoping. |

## 2. Project Background

### Register of problem statements from the source BRDs

15 items; version state: Built.


| ID | Problem (as written in the source) | Source section | Current status |
|---|---|---|---|
| `P-01` | **Where:** Under each goal and step · **What happens today:** An add row is always shown: "New step title" + Owner + date + Add under every goal; "New task title" + Owner + due date + Add under every step. They are tree items too, so keyboard and screen-reader users pass through them · **Quality hurt:** F, P, E | 3.1 Problems (heuristic review, 12 Dec 2026) | Addressed by V47 |
| `P-02` | **Where:** Whole tree · **What happens today:** No Expand all / Collapse all. Branches fold one at a time (remembered per dream) · **Quality hurt:** F | 3.1 Problems (heuristic review, 12 Dec 2026) | Addressed by V47 |
| `P-03` | **Where:** Whole tree · **What happens today:** No search or "jump to" a row by title or code · **Quality hurt:** F | 3.1 Problems (heuristic review, 12 Dec 2026) | Addressed by V47 |
| `P-04` | **Where:** Whole tree · **What happens today:** Filters are priority and status only, hidden behind **Filters** at the page top; no "Overdue", "Blocked", "Due this week" or "Hide completed" · **Quality hurt:** U, F | 3.1 Problems (heuristic review, 12 Dec 2026) | Addressed by V47 |
| `P-05` | **Where:** Above the tree (laptop) · **What happens today:** Commitment card, share card, Build my plan banner, key hint and progress legend come first; the dream row can be a full screen down · **Quality hurt:** F | 3.1 Problems (heuristic review, 12 Dec 2026) | Addressed by V47 |
| `P-06` | **Where:** Each row · **What happens today:** Up to nine controls in one line; every row has a tick box (BRD 29) even when nothing is being selected · **Quality hurt:** P | 3.1 Problems (heuristic review, 12 Dec 2026) | Addressed by V47 |
| `P-07` | **Where:** Each row · **What happens today:** Overdue and blocked rows look like other rows apart from the due-date colour and a red reason line on tasks; goals and steps show nothing about late children · **Quality hurt:** U | 3.1 Problems (heuristic review, 12 Dec 2026) | Addressed by V47 |
| `P-08` | **Where:** Edit · **What happens today:** Goal, step and task edit open long modal forms (the task form has 15+ fields); Goals, Steps and Tasks pages use the record detail drawer (BRD 41) · **Quality hurt:** E, F | 3.1 Problems (heuristic review, 12 Dec 2026) | Addressed by V47 |
| `P-09` | **Where:** Add · **What happens today:** Adding several tasks to a step needs one full add (title, owner, date, Add) per task; no paste of a list · **Quality hurt:** F | 3.1 Problems (heuristic review, 12 Dec 2026) | Addressed by V47 |
| `P-10` | **Where:** Feedback · **What happens today:** Inline changes (status, rename, progress) save with little sign; a failure shows as one error line above the whole tree · **Quality hurt:** P | 3.1 Problems (heuristic review, 12 Dec 2026) | Addressed by V47 |
| `P-11` | **Where:** Wording · **What happens today:** Untranslated: "Due" on task rows, "Description" in the three edit forms, "Edit Goal / Step / Task" titles, the Energy field's screen-reader name · **Quality hurt:** E | 3.1 Problems (heuristic review, 12 Dec 2026) | Addressed by V47 |
| `P-12` | **Where:** Key hint · **What happens today:** One long line of keys, always shown, also for users who know them · **Quality hurt:** F | 3.1 Problems (heuristic review, 12 Dec 2026) | Addressed by V47 |
| `P-13` | **Where:** Phone · **What happens today:** Rows wrap to two or three lines; four nesting levels narrow the title; the add rows make the page very long · **Quality hurt:** E, F | 3.1 Problems (heuristic review, 12 Dec 2026) | Addressed by V47 |
| `P-14` | **Where:** Empty and filtered · **What happens today:** Nudges help an empty goal or step, but a filtered tree with no match only says "No goals match these filters" with no way to clear them · **Quality hurt:** E | 3.1 Problems (heuristic review, 12 Dec 2026) | Addressed by V47 |
| `P-15` | **Where:** Context · **What happens today:** Nothing on the dream row summarises the plan: how many tasks are late, blocked or due this week · **Quality hurt:** U | 3.1 Problems (heuristic review, 12 Dec 2026) | Addressed by V47 |

### Source text: background, current state, origin and analysis notes of each BRD version

| Source section | Text (as written in the source) |
|---|---|
| 6. Current-state vs future-state journey | **Moment:** Arrive · **Current state (V46):** Support cards, hint and legend before the dream row · **Future state (V47):** The Tree first; support cards in a **Dream panel** beside it (laptop) or under it (phone); hint and legend under **?**<br>**Moment:** Overview · **Current state (V46):** Each branch folded by hand · **Future state (V47):** **Expand all**, **Collapse all**, **Goals only**, **Down to steps**; the dream row shows "4 late · 2 blocked · 6 due this week"<br>**Moment:** Find · **Current state (V46):** Scroll · **Future state (V47):** **Find in plan** (title or code): matches stay visible with their parents, the rest fold away; Enter jumps to the next<br>**Moment:** Focus · **Current state (V46):** Priority and status filters behind Filters · **Future state (V47):** **Quick filters** in the toolbar: Needs attention (late or blocked), Due this week, Hide completed; with a **Clear** link when nothing matches<br>**Moment:** Read a row · **Current state (V46):** Nine controls on a line · **Future state (V47):** Title, status, progress always; code, priority and other badges stay; tick box shows on hover, focus or in **Select** mode; the menu holds the rest<br>**Moment:** Spot trouble · **Current state (V46):** Due colour on tasks only · **Future state (V47):** Late and blocked rows have a marker with text; a parent shows "2 late" when a child is late<br>**Moment:** Add · **Current state (V46):** Always-open add rows · **Future state (V47):** **+ Add step** / **+ Add task** link on the parent; the add row opens on click or **N**, keeps the last owner, and accepts a **pasted list** (one item per line)<br>**Moment:** Edit · **Current state (V46):** Long modal · **Future state (V47):** The **record detail drawer** (BRD 41) for goals, steps and tasks; the dream keeps its dialog<br>**Moment:** Save · **Current state (V46):** Little sign; one error line on top · **Future state (V47):** "Saved" beside the row for a moment; failures on the row, with the old value kept and **Try again**<br>**Moment:** Phone · **Current state (V46):** Rows wrap; long page · **Future state (V47):** One-line rows (title, status, progress), details on tap; toolbar sticks to the top |
| 7. Business requirements › 7.6 The method applied to this BRD | Candidates questioned and **deleted** before drafting:<br>**Candidate:** Mind-map or canvas view · **Why it was deleted:** A second way to see the same plan; the Timeline already exists · **Can come back if:** Users ask for a visual map in the test<br>**Candidate:** Drag a row to another parent · **Why it was deleted:** Moving a task to another step changes its parent and progress roll-up; risky by drag. Reorder among siblings stays · **Can come back if:** Users need it often; then as a menu action **Move to…** with a confirm<br>**Candidate:** AI inside the Tree · **Why it was deleted:** The plan builder and page assistant already exist (BRD 11, 15) · **Can come back if:** –<br>**Candidate:** Inline edit of every field in the row · **Why it was deleted:** Makes rows heavier (the opposite of BR-47-08); the drawer covers it · **Can come back if:** –<br>**Candidate:** Column chooser for the row · **Why it was deleted:** Settings to manage; the fixed secondary line is enough · **Can come back if:** Many users ask<br>**Candidate:** Virtualised rendering for huge plans · **Why it was deleted:** No evidence of slowness at 300 rows · **Can come back if:** NFR-47-01 fails<br>**Candidate:** Animations and celebrations · **Why it was deleted:** No user asked · **Can come back if:** –<br>Kept, but **simplified**: Find in plan searches titles and codes only, not descriptions. |

## 3. Business Objectives

### Register of objectives, measures and KPIs from the source BRDs

12 items; version state: Built.


| ID | Objective or measure (as written in the source) | Source section | Current status |
|---|---|---|---|
| `OBJ-01` | A user finds any row in a large plan quickly · **Measured by:** Time to find a named task in the test (KPI-01) | 3.2 Business objectives | Target defined; result not recorded |
| `OBJ-02` | Adding to the plan takes fewer actions · **Measured by:** Actions to add 5 tasks to a step (KPI-02) | 3.2 Business objectives | Target defined; result not recorded |
| `OBJ-03` | What needs attention stands out · **Measured by:** Test: finds all overdue and blocked items (KPI-03) | 3.2 Business objectives | Target defined; result not recorded |
| `OBJ-04` | The Tree feels calm and clear · **Measured by:** SUS and a "clutter" rating in the test (KPI-04, KPI-05) | 3.2 Business objectives | Target defined; result not recorded |
| `OBJ-05` | Khmer users never meet English in the Tree · **Measured by:** Untranslated strings (KPI-06) | 3.2 Business objectives | Target defined; result not recorded |
| `KPI-01` | Time to find a named task in a 200-row plan · **Source:** Usability test · **Proposed target:** Under 15 s for 4 of 5 users | 11. Success metrics / KPIs | Target defined; result not recorded |
| `KPI-02` | Actions to add 5 tasks to a step · **Source:** Usability test · **Proposed target:** 4 or fewer (today about 20) | 11. Success metrics / KPIs | Target defined; result not recorded |
| `KPI-03` | Users who find every late and blocked task · **Source:** Usability test · **Proposed target:** 5 of 5 | 11. Success metrics / KPIs | Target defined; result not recorded |
| `KPI-04` | System Usability Scale (SUS) for the Tree · **Source:** Usability test · **Proposed target:** 75 or more | 11. Success metrics / KPIs | Target defined; result not recorded |
| `KPI-05` | "The Tree feels cluttered" (1 = disagree, 5 = agree) · **Source:** Usability test · **Proposed target:** Average 2 or lower | 11. Success metrics / KPIs | Target defined; result not recorded |
| `KPI-06` | Untranslated strings in the Tree · **Source:** Automated test · **Proposed target:** 0 | 11. Success metrics / KPIs | Target defined; result not recorded |
| `KPI-07` | V47 UAT cases with a recorded result; Khmer strings reviewed · **Source:** UAT, km-review file · **Proposed target:** 100% | 11. Success metrics / KPIs | Target defined; result not recorded |

### Source text: objectives, benefits and success measures written without IDs

| Source section | Text (as written in the source) |
|---|---|
| 11. Success metrics / KPIs | Baselines come from the phase 1 usability test. Targets are proposals (Q-47-4). |

## 4. Project Scope & Deliverables

### Source text: scope statements of each BRD version

| Source section | Text (as written in the source) |
|---|---|
| 4. Scope › 4.1 In scope | - The Tree view of one dream on the Vision Map page, its toolbar, rows, add rows, edit entry points, selection, feedback, wording and phone layout.<br>- The placement of the dream's support cards around the Tree. |
| 4. Scope › 4.2 Out of scope (removed under step 2, see §7.6) | - The Timeline view, the dream cards and table, the Management report and saved reports.<br>- Any change to business rules, progress calculation or archive/delete rules.<br>- A new visual style (BRD 26, 41 styles apply).<br>- A mind-map or canvas view. |

## 5. Assumptions & Constraints

### Register of assumptions and dependencies from the source BRDs

7 items; version state: Built.


| ID | Assumption or dependency (as written in the source) | Source section | Current status |
|---|---|---|---|
| `A-01` | The Planner persona and plan size in §1.2 | 12.1 Assumptions | Assumption recorded |
| `A-02` | The record detail drawer (BRD 41) can show goals, steps and tasks with every field the Tree's modals edit today; anything missing is added to the drawer, not kept in a modal | 12.1 Assumptions | Assumption recorded |
| `A-03` | "Due this week" means due from today to the coming Sunday, in the user's time zone (as the Dashboard uses) | 12.1 Assumptions | Assumption recorded |
| `A-04` | Pasted lists are plain lines; bullets, numbers and blank lines are stripped | 12.1 Assumptions | Assumption recorded |
| `DEP-01` | Record detail drawer able to open goals, steps and tasks from the Vision Map route | 12.3 Dependencies | Dependency recorded |
| `DEP-02` | Five test participants and a design reviewer for phases 1 and 3 | 12.3 Dependencies | Dependency recorded |
| `DEP-03` | Khmer reviewer for the new and fixed strings | 12.3 Dependencies | Dependency recorded |

## 6. Functional Requirements

### 6.37 Full functional requirement register, V1 to V70 (current system only)

28 items; version state: Built.


| ID | Requirement (as written in the source) | Source section | Current status |
|---|---|---|---|
| `FR-47-01` | **Tree toolbar**, above the dream row and sticky while the Tree scrolls: Find in plan, quick filters, fold menu (Expand all, Collapse all, Goals only, Down to steps), **Select**, and **?** (keys and progress colours) · **Serves:** E, F · **BR:** 6, 11 · **Priority:** Must | 8. Functional requirements | Built |
| `FR-47-02` | **Expand / collapse**: the fold menu sets every branch at once; the per-dream memory (`vms-map-collapsed-{dreamId}`) keeps working · **Serves:** F · **BR:** 11, 14 · **Priority:** Must | 8. Functional requirements | Built |
| `FR-47-03` | **Find in plan**: typing filters to rows whose title or code matches, with their parents shown and the match highlighted; "3 of 12" with next and previous (Enter / Shift+Enter); Esc clears and restores the fold state · **Serves:** F · **BR:** 11 · **Priority:** Must | 8. Functional requirements | Built |
| `FR-47-04` | **Quick filters** (combinable with the page's priority and status filters): **Needs attention** (overdue or blocked), **Due this week**, **Hide completed**. Parents of a match stay visible. When nothing matches: "Nothing matches" and **Clear filters** · **Serves:** U, F · **BR:** 11 · **Priority:** Must | 8. Functional requirements | Built |
| `FR-47-05` | **Dream summary line** on the dream row: "{late} late · {blocked} blocked · {week} due this week", each a link that turns on the matching quick filter. Shows only the parts above zero; "All on track" when none · **Serves:** U · **BR:** 13 · **Priority:** Must | 8. Functional requirements | Built |
| `FR-47-06` | **Attention markers**: an overdue row shows "Late" and a blocked row "Blocked" as text chips (not colour only). A goal or step with late or blocked children shows "{n} late" / "{n} blocked" next to its progress · **Serves:** U · **BR:** 13 · **Priority:** Must | 8. Functional requirements | Built |
| `FR-47-07` | **Calm row**: line 1 shows arrow, title, status and progress; code, priority and moonshot/complex badges stay on the line in quieter style. Task owner and due date stay on line 2. Actions menu at the end · **Serves:** P, E · **BR:** 8 · **Priority:** Must | 8. Functional requirements | Built |
| `FR-47-08` | **Select mode**: tick boxes show only in Select mode, or on a row's hover or keyboard focus. Turning Select on shows the existing selection bar (archive, restore, delete permanently, BRD 29) · **Serves:** P · **BR:** 5 · **Priority:** Must | 8. Functional requirements | Built |
| `FR-47-09` | **Add on demand**: each goal shows **+ Add step**, each step **+ Add task**, the dream **+ Add goal**, as one quiet link at the end of its children. Clicking, or **N** on the row, opens the existing add row (title, owner, date) with focus in the title; Esc or leaving it empty closes it. A goal or step with no children keeps its nudge with the add link inside it · **Serves:** F, P · **BR:** 4 · **Priority:** Must | 8. Functional requirements | Built |
| `FR-47-10` | **Add several**: pasting text with several lines into an add row offers "Add {n} tasks?" (or steps); confirm creates them in order with the row's owner and date. Each still meets the task rules (title, owner, due date or fallback, priority, status) · **Serves:** F · **BR:** 12 · **Priority:** Must | 8. Functional requirements | Built |
| `FR-47-11` | **Sticky owner**: the add row's owner starts as the last owner used in this dream (in this browser), else the signed-in user · **Serves:** F · **BR:** 14 · **Priority:** Should | 8. Functional requirements | Built |
| `FR-47-12` | **Edit in the drawer**: Edit on a goal, step or task opens the record detail drawer (BRD 41) beside the Tree, with `?open=` in the URL; closing it returns focus to the row. The timeline's edit requests (TL-FR-27) open the same drawer. The dream keeps `DreamEditDialog` · **Serves:** E, F · **BR:** 7 · **Priority:** Must | 8. Functional requirements | Built |
| `FR-47-13` | **Save feedback**: an inline change (status, rename, progress, reorder) shows "Saved" beside the row for 2 seconds, announced politely. A failure shows on the row, puts the old value back and offers **Try again**; the error line above the Tree is used only for errors that belong to no row · **Serves:** P · **BR:** 9 · **Priority:** Must | 8. Functional requirements | Built |
| `FR-47-14` | **Support cards out of the way**: on screens 1200 px and wider, the commitment card, share card and Build my plan sit in a **Dream panel** to the right of the Tree; narrower, they follow the Tree (as phones do today) · **Serves:** F · **BR:** 9 · **Priority:** Must | 8. Functional requirements | Built |
| `FR-47-15` | **Help under ?**: the key list (including the new Find, fold and Select keys) and the progress colour legend open from the toolbar; shown open once on a user's first visit · **Serves:** F · **BR:** 6 · **Priority:** Should | 8. Functional requirements | Built |
| `FR-47-16` | **Keys**: `/` or Ctrl/Cmd+F inside the Tree focuses Find; `*` expands all under the focused row (ARIA tree pattern); `-` collapses all; `S` toggles Select. Existing keys unchanged · **Serves:** F · **BR:** 11 · **Priority:** Should | 8. Functional requirements | Built |
| `FR-47-17` | **Translations**: "Due", "Description", the edit titles and the Energy field name go through `tr()` with Khmer drafts; a test fails on any literal English label in the Tree · **Serves:** E · **BR:** 10 · **Priority:** Must | 8. Functional requirements | Built |
| `FR-47-18` | **Phone (below 600 px)**: one-line rows (arrow, title, status chip, progress number); owner, date, badges and markers on line 2 only when present; the toolbar collapses to Find, Filters and ⋯; indent per level at most 12 px with a level line · **Serves:** E, F · **BR:** 8 · **Priority:** Must | 8. Functional requirements | Built |
| `FR-47-19` | **Remember the view**: quick filters, Select mode and the Dream panel's open state are kept per dream in this browser · **Serves:** F · **BR:** 14 · **Priority:** Should | 8. Functional requirements | Built |
| `FR-47-20` | **Usability test**: a script (`docs/UX_TEST_TREE.md`) with six tasks (find a task, add five tasks, find everything late, change a status, archive two tasks, read a goal's progress), run with five users on today's Tree (phase 1) and on V47 (phase 3) · **Serves:** U · **BR:** 3 · **Priority:** Must | 8. Functional requirements | Built |
| `FR-47-21` | Docs: `UAT_V47.md`, user guide (Vision Map section), CHANGELOG, `km-review-v47.csv` · **Priority:** Must | 8. Functional requirements | Built |
| `US-47-01` | See the plan, not the clutter (Planner) | 10. User stories and acceptance criteria | Built |
| `US-47-02` | Fold and find (Planner, doing) | US-47-01 – See the plan, not the clutter | Built |
| `US-47-03` | See what needs me (Planner, doing) | US-47-02 – Fold and find | Built |
| `US-47-04` | Add faster (Planner, building) | US-47-03 – See what needs me | Built |
| `US-47-05` | Edit and trust the save (Planner) | US-47-04 – Add faster | Built |
| `US-47-06` | Khmer and phone (Planner) | US-47-05 – Edit and trust the save | Built |
| `US-47-07` | Select and archive (Planner) | US-47-06 – Khmer and phone | Built |

### 6.38 Full business rule register, V1 to V70 (current system only)

14 items; version state: Built.


| ID | Business rule (as written in the source) | Source section | Current status |
|---|---|---|---|
| `BR-47-01` | Every change names the UX quality it serves (§1.1) · **Requested by:** Product owner · **Why:** Keeps the work about use, not decoration | 7.1 Step 1 – Question every requirement | Built |
| `BR-47-02` | No change may alter a business rule, the progress roll-up, custom progress, archive-before-delete or user scoping · **Requested by:** Product owner (CLAUDE.md BR-1 to BR-14) · **Why:** UX must not change meaning | 7.1 Step 1 – Question every requirement | Built |
| `BR-47-03` | Today's Tree is tested with five users before changes ship, and again after · **Requested by:** Design reviewer · **Why:** Measure first (§1.2) | 7.1 Step 1 – Question every requirement | Built |
| `BR-47-04` | Remove always-open add rows; adding opens on demand · **Requested by:** Planner · **Why:** P-01: 30 add rows in a normal dream | 7.2 Step 2 – Delete | Built |
| `BR-47-05` | Remove the always-visible tick box; selection is a mode · **Requested by:** Planner · **Why:** P-06. BRD 29's tick-box selection stays, one click away | 7.2 Step 2 – Delete | Built |
| `BR-47-06` | Remove the always-shown key hint and legend from above the Tree · **Requested by:** Planner · **Why:** P-12, P-05 | 7.2 Step 2 – Delete | Built |
| `BR-47-07` | Remove the separate goal, step and task edit modals; use the record detail drawer · **Requested by:** Design reviewer · **Why:** P-08: one way to edit a record across the app | 7.2 Step 2 – Delete | Built |
| `BR-47-08` | A row shows title, status and progress first; everything else is secondary · **Requested by:** Planner · **Why:** P-06 | 7.3 Step 3 – Simplify | Built |
| `BR-47-09` | The dream's support cards move out of the Tree's way · **Requested by:** Planner · **Why:** P-05 | 7.3 Step 3 – Simplify | Built |
| `BR-47-10` | Every word in the Tree is translated · **Requested by:** Khmer reviewer · **Why:** P-11 | 7.3 Step 3 – Simplify | Built |
| `BR-47-11` | The user can fold, unfold, find and filter the whole Tree in one action each · **Requested by:** Planner · **Why:** P-02, P-03, P-04 | 7.4 Step 4 – Accelerate | Built |
| `BR-47-12` | Adding many tasks to a step is one paste · **Requested by:** Planner · **Why:** P-09 | 7.4 Step 4 – Accelerate | Built |
| `BR-47-13` | Late and blocked work is visible at every level without opening branches · **Requested by:** Planner · **Why:** P-07, P-15 | 7.4 Step 4 – Accelerate | Built |
| `BR-47-14` | The Tree remembers the user's fold state, quick filters and Select mode per dream, in this browser · **Requested by:** Planner · **Why:** Return to the same view without redoing it | 7.5 Step 5 – Automate | Built |

### Source text: functional detail written without IDs (design, data, API, screens, rules and notes)

| Source section | Text (as written in the source) |
|---|---|
| 7. Business requirements | The five-step method is applied to the Tree's UX: question, delete, simplify, accelerate, then automate. |

## 7. Non-Functional Requirements

### 7.10 Full non-functional requirement register, V1 to V70 (current system only)

7 items; version state: Built.


| ID | Non-functional requirement (as written in the source) | Source section | Current status |
|---|---|---|---|
| `NFR-47-01` | **Area:** Performance · **Requirement:** With 300 rows, Expand all, Collapse all, a quick filter or a Find keystroke updates the Tree in under 200 ms on a mid-range laptop; first render of the Tree is no slower than today | 9. Non-functional requirements | Built |
| `NFR-47-02` | **Area:** Responsiveness · **Requirement:** An inline change shows its new value at once; "Saved" or the row error follows the server answer | 9. Non-functional requirements | Built |
| `NFR-47-03` | **Area:** Accessibility · **Requirement:** WCAG 2.2 AA in every interface style, light and dark, English and Khmer, at 360 px. The ARIA tree pattern stays valid: add links and add rows are not tree items in the arrow-key order; Find results and saves are announced; markers are text, not colour only; the sticky toolbar never hides the focused row | 9. Non-functional requirements | Built |
| `NFR-47-04` | **Area:** Consistency · **Requirement:** Goal, step and task editing uses the same drawer as the list pages; no second edit form for these records remains | 9. Non-functional requirements | Built |
| `NFR-47-05` | **Area:** Security · **Requirement:** No new endpoints are needed beyond reading what the Tree already loads; the paste-to-add uses the existing create endpoints and their validation and scoping | 9. Non-functional requirements | Built |
| `NFR-47-06` | **Area:** Maintainability · **Requirement:** The Tree is split so no file is over 800 lines: toolbar, row, add row, selection and dialogs as separate components. Behaviour covered by the existing `VisionMapTree*.test.tsx` stays green | 9. Non-functional requirements | Built |
| `NFR-47-07` | **Area:** Quality · **Requirement:** `mvn verify` (line ≥ 94%, branch ≥ 75%), frontend tests with `--testTimeout=20000`, the SonarQube gate, and the Vision Map e2e (axe, phone) pass | 9. Non-functional requirements | Built |

## 8. User Acceptance Criteria

### 8.3 Full acceptance criteria register, V1 to V70 (current system only)

17 items; version state: Built.


| ID | Acceptance criterion (as written in the source) | Source section | Current status |
|---|---|---|---|
| `AC-47-01` | **Given:** A dream with 5 goals and 25 steps · **When:** I open its Tree · **Then:** No empty add fields show; each goal and step has one **+ Add** link; no tick boxes show until I choose Select or hover a row | US-47-01 – See the plan, not the clutter | Built; UAT result not recorded |
| `AC-47-02` | **Given:** A laptop 1280 px wide · **When:** I open the dream · **Then:** The dream row is in the first screen; the support cards are in the Dream panel on the right | US-47-01 – See the plan, not the clutter | Built; UAT result not recorded |
| `AC-47-03` | **Given:** A Tree with branches open and closed · **When:** I choose Collapse all, then Goals only · **Then:** Only the dream shows, then the dream and its goals; reopening the dream later keeps this | US-47-02 – Fold and find | Built; UAT result not recorded |
| `AC-47-04` | **Given:** A task "Book the venue" under goal 3, step 2 · **When:** I type "venue" in Find in plan · **Then:** That task shows with its step, goal and dream; "1 of 1"; Esc restores the Tree as it was | US-47-02 – Fold and find | Built; UAT result not recorded |
| `AC-47-05` | **Given:** I type a code "T-014" · **Then:** The task with that code is found the same way | US-47-02 – Fold and find | Built; UAT result not recorded |
| `AC-47-06` | **Given:** 4 overdue tasks and 2 blocked · **When:** I open the dream · **Then:** The dream row says "4 late · 2 blocked …"; each of those rows shows a Late or Blocked chip; their steps and goals show "n late" / "n blocked" | US-47-03 – See what needs me | Built; UAT result not recorded |
| `AC-47-07` | **Given:** The same plan · **When:** I choose Needs attention · **Then:** Only those 6 tasks and their parents show | US-47-03 – See what needs me | Built; UAT result not recorded |
| `AC-47-08` | **Given:** Needs attention on, nothing late or blocked · **Then:** "Nothing matches" with Clear filters | US-47-03 – See what needs me | Built; UAT result not recorded |
| `AC-47-09` | **Given:** A step · **When:** I press **+ Add task**, paste five lines and confirm "Add 5 tasks?" · **Then:** Five tasks are created in order with the row's owner and date; the add row stays open for more | US-47-04 – Add faster | Built; UAT result not recorded |
| `AC-47-10` | **Given:** A step with no date anywhere above it · **When:** I paste five lines with no due date · **Then:** I am asked for a due date first (BR-5 unchanged); nothing is created until I give one | US-47-04 – Add faster | Built; UAT result not recorded |
| `AC-47-11` | **Given:** The focused row is a step · **When:** I press N · **Then:** The add-task row opens with focus in the title | US-47-04 – Add faster | Built; UAT result not recorded |
| `AC-47-12` | **Given:** A task row · **When:** I choose Edit · **Then:** The record detail drawer opens with the task; the URL has `?open=`; closing returns focus to the row | US-47-05 – Edit and trust the save | Built; UAT result not recorded |
| `AC-47-13` | **Given:** I change a task's status inline and the save fails · **Then:** The row shows the old status, the reason and Try again; the top of the Tree shows nothing | US-47-05 – Edit and trust the save | Built; UAT result not recorded |
| `AC-47-14` | **Given:** I rename a step inline · **Then:** "Saved" appears beside it briefly and is announced | US-47-05 – Edit and trust the save | Built; UAT result not recorded |
| `AC-47-15` | **Given:** Khmer is the language · **When:** I open a Tree and each edit form · **Then:** No English words appear (codes and user text excepted) | US-47-06 – Khmer and phone | Built; UAT result not recorded |
| `AC-47-16` | **Given:** A 360 px screen · **When:** I open a dream with four levels open · **Then:** Each row is one line unless it has a date, owner or marker; no sideways scroll; the toolbar stays at the top | US-47-06 – Khmer and phone | Built; UAT result not recorded |
| `AC-47-17` | **Given:** Select mode off · **When:** I choose Select, tick two tasks and Archive selected · **Then:** The BRD 29 confirm and archive work as today; leaving Select clears the selection | US-47-07 – Select and archive | Built; UAT result not recorded |

## 9. Project Timeline and Deliverables

### Source text: document control, implementation phases and build records of each BRD version

| Source section | Text (as written in the source) |
|---|---|
| Document header | Dec 12, 2026 |
| 1. Document control | **Item:** Document · **Value:** Business Requirements Document (BRD) – Vision Map **Tree** user experience<br>**Item:** Version · **Value:** 47.0.0 – Draft<br>**Item:** Date · **Value:** 12 Dec 2026<br>**Item:** Author · **Value:** BA (drafted with Claude Code)<br>**Item:** Requested by · **Value:** Product owner – **name to be filled in** (Q-47-1)<br>**Item:** Parent documents · **Value:** FR-24 (the tree as a working surface), BRD 16 (timeline shares the tree's forms), BRD 29 (tree tick boxes and archive), BRD 37 (Vision Map tabs), BRD 38.6 / 38.13 (typed and custom progress), BRD 41 (record detail drawer), [BRD 46](VMS_BRD_V46.0.0.md) (UX method used here)<br>**Item:** Approvers · **Value:** Sponsor, Product owner, Design reviewer, Khmer reviewer<br>**Version:** 47.0.0 · **Change:** First draft. V46 improved the Streamline experience. V47 does the same for the **Tree** view of a dream on the Vision Map page (`/vision-map`, `/dreams/{id}`): finding your place, reading the plan, adding to it and changing it. It changes no business rule (BR-1 to BR-14) · **Author:** BA |
| 1. Document control › 1.1 What "user experience" means here | User experience (UX) is the whole experience a person has with the Tree. Each requirement names the quality it serves:<br>**Quality:** **Easy** · **Question it answers:** Can a new user understand the plan and add to it without help? · **Code:** E<br>**Quality:** **Efficient** · **Question it answers:** How much scrolling, clicking and typing does a common job take? · **Code:** F<br>**Quality:** **Pleasant** · **Question it answers:** Does it feel calm and under control, never cluttered or risky? · **Code:** P<br>**Quality:** **Useful** · **Question it answers:** Does it show what matters: what is next, late, blocked, and how far along? · **Code:** U |
| 1. Document control › 1.2 Evidence and assumptions | No usage data about the Tree exists. This BRD rests on:<br>- **A heuristic review of the Tree as built** (12 Dec 2026): `VisionMapTree.tsx` (one component of about 2,200 lines), the Dream view of `DreamDetailPage.tsx`, the add rows, the edit forms and the phone styles. Each problem in §3.1 points at what the screen does today.<br>- **No invented numbers.** Targets in §11 are proposals to confirm after a baseline usability test (Q-47-4).<br>- **Measure before changing:** phase 1 runs a five-person test on today's Tree before any change ships.<br>Assumption A-01: the main user is the **Planner**: one person with 2 to 6 dreams, a dream holding 3 to 8 goals, each goal 3 to 10 steps, each step 2 to 8 tasks. A full dream is often **100 to 300 rows**. |
| Implementation phases | Each phase builds and tests the frontend; no backend change is expected.<br>**Phase:** 1 · **Content:** Usability test on today's Tree (FR-47-20); split the component with no behaviour change (NFR-47-06); translations (FR-47-17); toolbar with fold menu, Find, quick filters, help under ? (FR-47-01 to 04, 15, 16) · **Why this order:** Baseline first; a safe split before change; then the biggest time savers<br>**Phase:** 2 · **Content:** Dream summary line and markers, calm row, Select mode, add on demand, paste to add, sticky owner, edit in the drawer, save feedback, Dream panel, remember the view (FR-47-05 to 14, 19) · **Why this order:** Changes to rows and editing, built on the split<br>**Phase:** 3 · **Content:** Phone layout (FR-47-18); second usability test; UAT, Khmer, user guide, CHANGELOG (FR-47-20, 21) · **Why this order:** Measure the change and close the release |

## 10. Risks and Mitigation Strategies

### Risk register carried over from the source BRDs

5 items; version state: Built.


| ID | Risk (as written in the source) | Source section | Current status |
|---|---|---|---|
| `R-01` | Users who relied on always-open add rows can't find where to add · **Likelihood:** Medium · **Impact:** Medium · **Mitigation:** The **+ Add** link sits where the row was; N still works; empty goals and steps keep their nudge with the link | 12.4 Risks | Risk recorded in V47 |
| `R-02` | Hiding tick boxes hides bulk archive (BRD 29 asked for always-visible boxes) · **Likelihood:** Medium · **Impact:** Low · **Mitigation:** Select is one click in the toolbar; boxes show on hover and focus; Q-47-2 asks the product owner | 12.4 Risks | Risk recorded in V47 |
| `R-03` | Paste-to-add creates many wrong tasks at once · **Likelihood:** Low · **Impact:** Medium · **Mitigation:** The "Add {n}?" confirm, and the existing archive and Undo | 12.4 Risks | Risk recorded in V47 |
| `R-04` | Splitting the 2,200-line component breaks behaviour · **Likelihood:** Medium · **Impact:** High · **Mitigation:** Keep the current tests green at every step; split before changing behaviour | 12.4 Risks | Risk recorded in V47 |
| `R-05` | The drawer covers part of the Tree on smaller laptops · **Likelihood:** Medium · **Impact:** Low · **Mitigation:** The drawer is narrower than the Tree; the edited row scrolls into view | 12.4 Risks | Risk recorded in V47 |

### Source text: risk notes written without IDs

| Source section | Text (as written in the source) |
|---|---|
| 12. Assumptions, constraints, dependencies and risks › 12.2 Constraints | - Business rules unchanged (BR-47-02). Progress roll-up and custom progress (V38.13) unchanged.<br>- Archive before permanent delete (BR-12); the selection bar keeps its confirms.<br>- The Timeline keeps using the Tree's edit path (TL-FR-27), now the drawer.<br>- No hard-coded backend URLs; existing endpoints only. |

## 11. Project Team

### Source text: stakeholders and personas of each BRD version

| Source section | Text (as written in the source) |
|---|---|
| 5. Stakeholders and user personas › 5.1 Stakeholders | **Role:** Sponsor · **Interest:** Value of the product · **Named person:** To be named<br>**Role:** Product owner · **Interest:** Decides scope · **Named person:** To be named (Q-47-1)<br>**Role:** Design reviewer · **Interest:** Screens, accessibility, usability test · **Named person:** To be named<br>**Role:** Khmer reviewer · **Interest:** Khmer wording · **Named person:** To be named<br>**Role:** Developer · **Interest:** Builds and tests · **Named person:** Dev |
| 5. Stakeholders and user personas › 5.2 Personas | **Persona:** **Planner, building** · **Goal:** Turn a dream into goals, steps and tasks quickly · **What V47 gives them:** Add rows on demand, paste a list of tasks, calm rows<br>**Persona:** **Planner, doing** · **Goal:** See what is late, blocked or next, and update it · **What V47 gives them:** Attention filters, summary line, flags on parents, Expand/Collapse all, search<br>**Persona:** **Planner on a phone** · **Goal:** Tick off and update a few tasks · **What V47 gives them:** A one-line row, add on demand, sticky toolbar<br>**Persona:** **Keyboard / screen-reader user** · **Goal:** Move through the plan without noise · **What V47 gives them:** No add rows in the tree order; announced saves; search by keyboard<br>**Persona:** **Coach** · **Goal:** Read a participant's plan (where the Tree is shared read-only) · **What V47 gives them:** The same clearer rows; no edit controls |

## 12. Project Sign Off Sheet

### Register of open questions and open items from the source BRDs

6 items; version state: Built.


| ID | Question and answer (as written in the source) | Source section | Current status |
|---|---|---|---|
| `Q-47-1` | Who is the named product owner? · **Proposed answer:** Needed before sign-off | 13. Open questions | Proposed answer; product owner to confirm |
| `Q-47-2` | BRD 29.0.1 made tick boxes always visible. May V47 show them only in Select mode, on hover and on focus? · **Proposed answer:** Yes; Select is one click and keyboard users get the box on focus | 13. Open questions | Proposed answer; product owner to confirm |
| `Q-47-3` | Should Find also search descriptions and next actions? · **Proposed answer:** Not in V47 (§7.6); reconsider after the test | 13. Open questions | Proposed answer; product owner to confirm |
| `Q-47-4` | Are the KPI targets in §11 acceptable? · **Proposed answer:** Confirm after the phase 1 baseline | 13. Open questions | Proposed answer; product owner to confirm |
| `Q-47-5` | Is 1200 px the right width for the Dream panel beside the Tree? · **Proposed answer:** Yes; below it the cards follow the Tree | 13. Open questions | Proposed answer; product owner to confirm |
| `Q-47-6` | Should "Needs attention" also include Waiting tasks older than 7 days? · **Proposed answer:** No in V47; keep it to overdue and blocked | 13. Open questions | Proposed answer; product owner to confirm |

### Source text: sign-off sections and open-question notes of each BRD version

| Source section | Text (as written in the source) |
|---|---|
| Sign-off | **Role:** Sponsor<br>**Role:** Product owner<br>**Role:** Design reviewer<br>**Role:** Khmer reviewer |
