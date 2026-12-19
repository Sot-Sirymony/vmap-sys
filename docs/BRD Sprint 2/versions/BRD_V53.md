# BRD detail – V53: Build my plan: from dream to a plan you trust, without the wall of forms (user experience)

> Part of the consolidated BRD, [BRD_VisionMappingManagementSystem_v70.0.0.md](../BRD_VisionMappingManagementSystem_v70.0.0.md). This file holds the V53 register rows and source text that match the current system, grouped by the BRD section they belong to. The main BRD describes the system as a whole; all versions are listed in the [version index](README.md).

## 1. Executive Summary

### Source text: executive summaries and terms of each BRD version

| Source section | Text (as written in the source) |
|---|---|
| 2. Executive summary | Build my plan is the heart of the method: dream → goals → steps → tasks, with helpers, dates and a review rhythm. The engine is strong: a draft saved on the server and picked up on any device, AI suggestions that the user approves, date and load checks, eight plan rules before saving, and one Add plan with undo. Using it is harder than it needs to be:<br>- **Eight stages, unclear names.** Clarify, Inner blockers, Goals, "Steps, gaps and helpers", Tasks, Dates, "Schedule and review", "Check and add". "Schedule and review" and "Check and add" sound alike; the stepper needs 640 px, so on a phone it scrolls sideways; a stage is marked done when it has **new items**, not when it is complete.<br>- **No sense of how far there is to go.** "{n} new item(s) · {n} need attention" counts problems but does not say where they are or let the user jump to them.<br>- **Steps is a wall of forms.** Every goal's steps on one page, each step with up to nine fields (title, owner, date, priority, hours, starts after, complex, resources and people, kind of gap), then helpers and risks below them all.<br>- **Problems appear before their stage.** A step needs a date on the Steps stage, so the problem count grows before the user reaches Dates. AI-suggested steps and tasks arrive **without an owner**, so each one adds a red error.<br>- **The finish is heavy.** Check and add lists R-01 to R-08 with "Must fix" and "Can accept", AI fixes, and "I understand" ticks; the fix links send the user to a stage, not to the item.<br>- **Small rough edges**: a failed draft save says "try again" without a button; leaving the page gives no warning while a save is pending; "Discard draft" sits in the page header at the same weight as nothing else; the AI session limit (15 requests) shows as a count with no meaning; after Add plan, the next steps (vision map, checklist, outreach) are links inside a green notice.<br>V53 fixes these in three phases: **a clear path** (stages, progress, problems list), **lighter building** (one goal at a time, short step forms, sensible defaults), then **a confident finish** (check and add, after adding, phone, accessibility, close-out). |

## 2. Project Background

### Register of problem statements from the source BRDs

18 items; version state: Built.


| ID | Problem (as written in the source) | Source section | Current status |
|---|---|---|---|
| `P-01` | **Where:** Stepper · **What happens today:** Eight stages; "Schedule and review" and "Check and add" are easily confused; "Steps, gaps and helpers" is long · **Quality hurt:** E | 3.1 Problems (heuristic review, 13 Dec 2026) | Addressed by V53 |
| `P-02` | **Where:** Stepper · **What happens today:** Marked done when a stage has new items, not when it is complete; an untouched stage looks unfinished even when nothing is needed · **Quality hurt:** E | 3.1 Problems (heuristic review, 13 Dec 2026) | Addressed by V53 |
| `P-03` | **Where:** Stepper · **What happens today:** `minWidth: 640`, so on a phone it scrolls sideways and the current stage can be off screen · **Quality hurt:** E | 3.1 Problems (heuristic review, 13 Dec 2026) | Addressed by V53 |
| `P-04` | **Where:** Status line · **What happens today:** "{n} need attention" with no list and no link to the problem · **Quality hurt:** E, F | 3.1 Problems (heuristic review, 13 Dec 2026) | Addressed by V53 |
| `P-05` | **Where:** Steps · **What happens today:** All goals' steps on one page, then helpers and risks for all steps below · **Quality hurt:** F | 3.1 Problems (heuristic review, 13 Dec 2026) | Addressed by V53 |
| `P-06` | **Where:** Steps · **What happens today:** Up to nine fields per step, all open; "Kind of gap" and "Starts after" shown even for simple steps · **Quality hurt:** F, P | 3.1 Problems (heuristic review, 13 Dec 2026) | Addressed by V53 |
| `P-07` | **Where:** Steps · **What happens today:** A step needs a date here, before the Dates stage, so errors pile up early · **Quality hurt:** P | 3.1 Problems (heuristic review, 13 Dec 2026) | Addressed by V53 |
| `P-08` | **Where:** Suggestions · **What happens today:** AI-suggested steps and tasks have an empty owner (`suggestion.owner ?? ''`); each is a red "needs an owner" until filled by hand. Hand-made items default to "Me" · **Quality hurt:** F, P | 3.1 Problems (heuristic review, 13 Dec 2026) | Addressed by V53 |
| `P-09` | **Where:** Goals · **What happens today:** Each suggested goal needs "I have read this goal and it is right for me" ticked (R-07); for five goals that is five ticks with long labels, and no "Approve all" · **Quality hurt:** F | 3.1 Problems (heuristic review, 13 Dec 2026) | Addressed by V53 |
| `P-10` | **Where:** Existing plan · **What happens today:** Goals and steps already in the plan sit among new ones in grey; with a large plan the draft is hard to scan · **Quality hurt:** E | 3.1 Problems (heuristic review, 13 Dec 2026) | Addressed by V53 |
| `P-11` | **Where:** Check and add · **What happens today:** R-01 to R-08 as rows with Must fix / Can accept chips, AI fixes and "I understand" ticks; "Go to {stage}" opens the stage, not the item · **Quality hurt:** E, F | 3.1 Problems (heuristic review, 13 Dec 2026) | Addressed by V53 |
| `P-12` | **Where:** Save · **What happens today:** "Could not save the draft. Your changes are still here; try again." with no Try again button; no warning on leaving while a save is pending · **Quality hurt:** P | 3.1 Problems (heuristic review, 13 Dec 2026) | Addressed by V53 |
| `P-13` | **Where:** Header · **What happens today:** "Discard draft" is the only header action, next to the title; one click away from losing a long draft (it does confirm) · **Quality hurt:** P | 3.1 Problems (heuristic review, 13 Dec 2026) | Addressed by V53 |
| `P-14` | **Where:** AI · **What happens today:** "{used} of {limit} AI requests used in this session" gives no sense of what one request is or what happens at the limit until it is reached · **Quality hurt:** E | 3.1 Problems (heuristic review, 13 Dec 2026) | Addressed by V53 |
| `P-15` | **Where:** AI · **What happens today:** Two ways to get AI help on each stage: the stage's own Suggest buttons and **Help with this section**; the difference is not said · **Quality hurt:** E | 3.1 Problems (heuristic review, 13 Dec 2026) | Addressed by V53 |
| `P-16` | **Where:** After adding · **What happens today:** Success notice with Undo and two inline links; the outreach card for new contacts appears above the empty draft; the stage stays where it was · **Quality hurt:** U | 3.1 Problems (heuristic review, 13 Dec 2026) | Addressed by V53 |
| `P-17` | **Where:** Inner blockers · **What happens today:** A whole stage between Clarify and Goals, even for a user who took the check last week; Skip is easy to miss · **Quality hurt:** F | 3.1 Problems (heuristic review, 13 Dec 2026) | Addressed by V53 |
| `P-18` | **Where:** Phone · **What happens today:** Two-column field grids, long step cards, the stepper scroll, Back / Next at the bottom of very long stages · **Quality hurt:** E, F | 3.1 Problems (heuristic review, 13 Dec 2026) | Addressed by V53 |

### Source text: background, current state, origin and analysis notes of each BRD version

| Source section | Text (as written in the source) |
|---|---|
| 6. Current-state vs future-state journey | **Moment:** Open · **Current state:** Stepper of eight; status line · **Future state (V53):** Header: dream title, a **progress line** ("Stage 3 of 6 · Steps · 4 things to fix") and the save state. Stepper of **six** stages that fits 360 px (numbers with the current name on a phone)<br>**Moment:** Stages · **Current state:** Clarify · Inner blockers · Goals · Steps, gaps and helpers · Tasks · Dates · Schedule and review · Check and add · **Future state (V53):** **1 Your dream** (Clarify, with inner blockers as a short panel) · **2 Goals** · **3 Steps** (with helpers and risks per step) · **4 Tasks** · **5 When** (dates, load, review rhythm) · **6 Check and add**<br>**Moment:** Stage marks · **Current state:** Done = has new items · **Future state (V53):** Each stage shows **Done**, **To do** or **{n} to fix**, from the same rules the check uses; "Nothing needed" counts as done<br>**Moment:** Problems · **Current state:** "{n} need attention" · **Future state (V53):** **{n} to fix** opens a **Things to fix** panel: each problem in words, grouped by stage, with **Show me**, which opens the stage and scrolls to and focuses the field<br>**Moment:** Inner blockers · **Current state:** A full stage · **Future state (V53):** A panel at the end of Your dream: last check date and blockers, **Take the 2-minute check** or **Not now**; a fresh check (under three months) shows as one line<br>**Moment:** Goals · **Current state:** Long tick label per goal · **Future state (V53):** Each suggested goal shows **Approve** / **Edit** / **Remove**; **Approve all ({n})** after the user has scrolled through them; approved goals fold to one line<br>**Moment:** Steps · **Current state:** Every goal's steps on one page, nine fields each · **Future state (V53):** **One goal at a time** with a goal switcher ("Goal 2 of 4 · 3 steps"); each step shows **title, owner, date** and **Needs several tasks**; **More details** opens priority, hours, starts after, resources and kind of gap. Helpers and risks show under the step they belong to<br>**Moment:** Dates in Steps · **Current state:** Required at once · **Future state (V53):** Optional in Steps; a missing date becomes a problem only from the When stage on, and Suggest dates fills them there<br>**Moment:** Suggested items · **Current state:** Owner empty, red error each · **Future state (V53):** Owner **Me** (as for hand-made items) unless the suggestion names someone; nothing is red until the user has passed the stage<br>**Moment:** Existing plan · **Current state:** Grey items mixed in · **Future state (V53):** **Already in your plan ({n})** folded at the top of each goal; open to see them<br>**Moment:** AI help · **Current state:** Suggest buttons and Help with this section · **Future state (V53):** Suggest buttons do one job (fill this stage); **Ask the assistant** is a side panel for questions. The AI line reads "AI suggestions left in this draft: 9 of 15" with a tooltip on what counts<br>**Moment:** Check and add · **Current state:** R-01 to R-08 list · **Future state (V53):** A summary first ("Ready to add: 3 goals, 14 steps, 6 tasks, 2 helpers"), then **Must fix** (with Show me), **Worth a look** (Should, with Accept), then **Add plan**. The rule numbers are kept in a details line<br>**Moment:** Save · **Current state:** Error text only · **Future state (V53):** "Not saved. **Try again**"; leaving with a pending or failed save asks first<br>**Moment:** Discard · **Current state:** Header button · **Future state (V53):** In a **⋯** menu; the confirm names what is lost ("3 goals and 14 steps you have not added")<br>**Moment:** After adding · **Current state:** Notice with links · **Future state (V53):** A **Plan added** screen: what was added, **Undo** (for this visit), and three next steps: **See it on the vision map**, **Open the plan checklist**, **Write to new contacts ({n})** (when helpers were added as new contacts). **Build more** returns to an empty draft at Goals |
| 7. Business requirements › 7.6 The method applied to this BRD | Candidates questioned and **deleted** before drafting:<br>**Candidate:** Plan templates ("Run a marathon") · **Why it was deleted:** Content to write and keep; the dream coach and suggestions cover the need · **Can come back if:** Many users start from the same dreams<br>**Candidate:** A mind-map canvas · **Why it was deleted:** A second way to edit the same plan; the vision map tree shows structure · **Can come back if:** Users ask to see the draft as a tree (see Q-53-4)<br>**Candidate:** Several dreams in one draft · **Why it was deleted:** Drafts, rules and undo are per dream · **Can come back if:** Users plan linked dreams together<br>**Candidate:** Change R-01 to R-08 · **Why it was deleted:** Rules are right; how they are shown is the problem · **Can come back if:** A rule is found to block good plans<br>**Candidate:** A "quick mode" skipping stages · **Why it was deleted:** Stages can already be skipped; one path is easier to learn · **Can come back if:** First-time users still take too long after V53<br>**Candidate:** Keep Undo for days · **Why it was deleted:** Undo archives what was added; later changes belong to the vision map · **Can come back if:** –<br>Kept, but **simplified**: inner blockers stay (BRD 34) as a panel; review rhythm stays as part of **When**. |

## 3. Business Objectives

### Register of objectives, measures and KPIs from the source BRDs

12 items; version state: Built.


| ID | Objective or measure (as written in the source) | Source section | Current status |
|---|---|---|---|
| `OBJ-01` | A first plan (2 goals, 6 steps) can be built and added in one sitting · **Measured by:** Test time (KPI-01) | 3.2 Business objectives | Target defined; result not recorded |
| `OBJ-02` | The user always knows where they are and what is left · **Measured by:** Test question (KPI-02) | 3.2 Business objectives | Target defined; result not recorded |
| `OBJ-03` | Fewer drafts are abandoned · **Measured by:** Database counts (KPI-05) | 3.2 Business objectives | Target defined; result not recorded |
| `OBJ-04` | Added plans are complete enough to follow · **Measured by:** Plan checklist items open a week after adding (KPI-06) | 3.2 Business objectives | Target defined; result not recorded |
| `OBJ-05` | Building a plan feels guided and safe · **Measured by:** SUS (KPI-04); lost work in tests (KPI-03) | 3.2 Business objectives | Target defined; result not recorded |
| `KPI-01` | Time to build and add a plan with 2 goals and 6 steps · **Source:** Usability test · **Proposed target:** Under 15 minutes for 4 of 5 users (with AI), under 25 (without) | 11. Success metrics / KPIs | Target defined; result not recorded |
| `KPI-02` | Test users who say correctly which stage they are in and what is left · **Source:** Usability test · **Proposed target:** 5 of 5 | 11. Success metrics / KPIs | Target defined; result not recorded |
| `KPI-03` | Test users who lose typed work · **Source:** Usability test · **Proposed target:** 0 | 11. Success metrics / KPIs | Target defined; result not recorded |
| `KPI-04` | System Usability Scale (SUS) for Build my plan · **Source:** Usability test · **Proposed target:** 75 or more | 11. Success metrics / KPIs | Target defined; result not recorded |
| `KPI-05` | Drafts with new items not added and untouched for 14 days · **Source:** Database counts · **Proposed target:** 30% fewer than the baseline after 8 weeks | 11. Success metrics / KPIs | Target defined; result not recorded |
| `KPI-06` | Plan checklist items open one week after Add plan · **Source:** Database counts · **Proposed target:** 25% fewer than the baseline | 11. Success metrics / KPIs | Target defined; result not recorded |
| `KPI-07` | V53 UAT cases with a recorded result; Khmer strings reviewed · **Source:** UAT, km-review file · **Proposed target:** 100% | 11. Success metrics / KPIs | Target defined; result not recorded |

### Source text: objectives, benefits and success measures written without IDs

| Source section | Text (as written in the source) |
|---|---|
| 11. Success metrics / KPIs | Baselines from the phase 1 test and from totals a developer counts on the database (no plan text, D-23-3). Targets are proposals (Q-53-7). |

## 4. Project Scope & Deliverables

### Source text: scope statements of each BRD version

| Source section | Text (as written in the source) |
|---|---|
| 4. Scope › 4.1 In scope | - The Build my plan page (`/dreams/:dreamId/build`): stages and their names, progress, problems list, every stage's layout, defaults for suggested items, approve suggestions, the AI session notice, saving and leaving, Check and add, what happens after Add plan, Discard and Undo, phone and accessibility, English and Khmer wording.<br>- Small API changes the above need (§8, FR-53-20). |
| 4. Scope › 4.2 Out of scope | Removed under step 2 (see §7.6):<br>- New plan rules, or changing R-01 to R-08 and their Must / Should levels.<br>- Building plans for several dreams at once.<br>- Templates of ready-made plans.<br>- Editing the saved plan inside Build my plan (the vision map and record drawer do this).<br>- A drag-and-drop canvas or mind-map view.<br>Unchanged: the draft lives on the server and nothing becomes plan data until Add plan (PB-FR-31); add all or nothing with undo (PB-FR-32); AI never saves on its own (AI-FR-04); approve suggestions (R-07); the AI session limit (PB-NFR-03); inner blockers are about the person, gaps go on steps (BRD 34, 36); D-23-3. |

## 5. Assumptions & Constraints

### Register of assumptions and dependencies from the source BRDs

6 items; version state: Built.


| ID | Assumption or dependency (as written in the source) | Source section | Current status |
|---|---|---|---|
| `A-01` | Users build plans as described in §1.2 | 12.1 Assumptions | Assumption recorded |
| `A-02` | The stage enum can take new values with a mapping for old drafts, with no data migration of draft content | 12.1 Assumptions | Assumption recorded |
| `A-03` | `readiness` and the rule check already hold everything the marks and fix list need | 12.1 Assumptions | Assumption recorded |
| `DEP-01` | BRD 31 rules and BRD 35 Plan checklist links (built) | 12.3 Dependencies | Dependency recorded |
| `DEP-02` | Five test participants and a design reviewer, phases 1 and 3 | 12.3 Dependencies | Dependency recorded |
| `DEP-03` | Khmer reviewer, including the six stage names | 12.3 Dependencies | Dependency recorded |

## 6. Functional Requirements

### 6.37 Full functional requirement register, V1 to V70 (current system only)

25 items; version state: Built.


| ID | Requirement (as written in the source) | Source section | Current status |
|---|---|---|---|
| `FR-53-02` | **Stage marks**: each stage shows Done, To do or "{n} to fix", from `readiness` and the last rule check; a stage with nothing needed (e.g. Tasks with no complex step) shows Done with "Nothing needed" · **Serves:** E · **BR:** 8, 15 · **Priority:** Must | 8. Functional requirements | Built |
| `FR-53-03` | **Stepper on a phone**: below 600 px the stepper shows numbered dots and the current stage's name, no sideways scroll; tapping a dot opens that stage · **Serves:** E · **BR:** 8 · **Priority:** Must | 8. Functional requirements | Built |
| `FR-53-04` | **Progress line**: "Stage {n} of 6 · {name} · {n} to fix" (or "Nothing to fix"), the save state and, when AI is on, "AI suggestions left in this draft: {left} of {limit}" with a tooltip ("Each Suggest, Another option or Fix with AI uses one. When none are left, keep building with the questions; adding the plan starts a new draft.") · **Serves:** E · **BR:** 10, 11 · **Priority:** Must | 8. Functional requirements | Built |
| `FR-53-05` | **Things to fix**: "{n} to fix" opens a panel listing each problem in words, grouped by stage, errors before warnings. **Show me** opens the stage (and goal), scrolls to the item and focuses the field. The panel updates as problems are fixed · **Serves:** E, F · **BR:** 10 · **Priority:** Must | 8. Functional requirements | Built |
| `FR-53-06` | **No early errors**: a problem shows (in marks, the line and the panel) only for stages the user has opened or passed; Check and add shows all · **Serves:** P · **BR:** 6 · **Priority:** Must | 8. Functional requirements | Built |
| `FR-53-08` | **Approve suggestions**: each suggested goal, step and task shows **Approve**, **Edit** and **Remove**; Edit counts as approval once saved (R-07 unchanged). **Approve all ({n})** appears when the user has scrolled past the last suggestion in the list, and asks "Approve {n} suggestions as they are?" Approved items fold to one line with Edit · **Serves:** F · **BR:** 7, 13 · **Priority:** Must | 8. Functional requirements | Built |
| `FR-53-09` | **Defaults for suggestions**: AI-suggested steps and tasks take owner **Me** and priority Medium unless the suggestion names an owner or priority · **Serves:** F · **BR:** 12 · **Priority:** Must | 8. Functional requirements | Built |
| `FR-53-10` | **One goal at a time**: Steps and Tasks show one goal, with a goal switcher ("Goal 2 of 4 · {n} steps", each goal with its own mark) and **Next goal**; "Suggest steps for all {n} goals without steps" stays, on the switcher · **Serves:** F · **BR:** 9 · **Priority:** Must | 8. Functional requirements | Built |
| `FR-53-11` | **Short step form**: title, owner, date (optional here) and **Needs several tasks**; **More details** opens priority, estimated hours, starts after, resources and people, and kind of gap. A step with any of these filled shows a summary line ("High · 4 h · after Search literature") · **Serves:** F, P · **BR:** 4, 9 · **Priority:** Must | 8. Functional requirements | Built |
| `FR-53-12` | **Helpers and risks per step**: each step lists its helpers and risks under **More details → Who or what helps**, with **Add a helper** and **Add a risk**; a risk can still create a new step. A list of all helpers and risks for the dream stays as a collapsed summary at the end of Steps · **Serves:** F, E · **BR:** 9 · **Priority:** Must | 8. Functional requirements | Built |
| `FR-53-13` | **Existing plan folded**: goals, steps and tasks already in the plan show as "Already in your plan ({n})", folded, at the top of each goal · **Serves:** E · **BR:** 9 · **Priority:** Must | 8. Functional requirements | Built |
| `FR-53-14` | **When**: dates (with Suggest dates and the date conflict fixes as today), then the week load and Spread the dates, then the review rhythm, as three sections on one stage · **Serves:** F · **BR:** 5 · **Priority:** Must | 8. Functional requirements | Built |
| `FR-53-15` | **AI controls**: Suggest buttons fill this stage; **Ask the assistant** (renamed from Help with this section) opens the plan assistant as a side panel (full screen on a phone). Each says what it does in one line under it · **Serves:** E · **BR:** 11 · **Priority:** Must | 8. Functional requirements | Built |
| `FR-53-16` | **Check and add**: (a) summary of what will be added; (b) **Must fix** with Show me; (c) **Worth a look** (Should) with Accept per item or Accept all; (d) advice (Info) folded; (e) **Add plan** with "Everything is added together, or nothing is. You can undo right after." The rule names and numbers stay in each item's details · **Serves:** E, F · **BR:** 10 · **Priority:** Must | 8. Functional requirements | Built |
| `FR-53-17` | **Safe saving**: "Saving…", "Saved {time}", or "Not saved. **Try again**" (a button). Leaving the page or closing the tab with a pending or failed save asks first · **Serves:** P · **BR:** 10 · **Priority:** Must | 8. Functional requirements | Built |
| `FR-53-18` | **Discard**: moves to a **⋯** menu; the confirm says what is lost in numbers ("{g} goals, {s} steps and {t} tasks you have not added. Your saved plan is not changed.") · **Serves:** P · **BR:** 10 · **Priority:** Must | 8. Functional requirements | Built |
| `FR-53-19` | **Plan added**: after Add plan, the stage area shows what was added (counts and names of goals), **Undo** (available until the user leaves the page, as today), and next steps: See it on the vision map, Open the plan checklist, Write to new contacts ({n}) (opens the existing outreach drafts), **Build more** (empty draft at Goals) · **Serves:** U · **BR:** 14 · **Priority:** Must | 8. Functional requirements | Built |
| `FR-53-20` | **API**: draft stage values accept the six new names and still read the old eight (mapped by FR-53-01); suggestion endpoints return owner and priority filled per FR-53-09; no change to the add, undo or rule-check contracts · **BR:** 12 · **Priority:** Must | 8. Functional requirements | Built |
| `FR-53-21` | **Phone (below 600 px)**: one column; Back / Next stay visible at the bottom of the screen; step cards show the short form; panels (Things to fix, assistant) open full screen · **Serves:** E, F · **BR:** 9 · **Priority:** Must | 8. Functional requirements | Built |
| `FR-53-22` | **Usability test**: `docs/UX_TEST_PLAN_BUILDER.md`, five tasks (build a plan for a given dream with 2 goals and 6 steps, with or without AI; find and fix a problem; approve suggested steps; add the plan and open the checklist; come back on a phone and finish), five users before (phase 1) and after (phase 3) · **Serves:** U · **BR:** 3 · **Priority:** Must | 8. Functional requirements | Built |
| `FR-53-23` | Docs: `UAT_V53.md`, user guide (Build my plan), API (stage names), CHANGELOG, `km-review-v53.csv` · **Priority:** Must | 8. Functional requirements | Built |
| `US-53-01` | Know where I am (First-time planner) | 10. User stories and acceptance criteria | Built |
| `US-53-02` | Build with less effort (AI-assisted planner) | US-53-01 – Know where I am | Built |
| `US-53-03` | Add with confidence (All) | US-53-02 – Build with less effort | Built |
| `US-53-04` | Never lose work (Phone planner) | US-53-03 – Add with confidence | Built |

### 6.38 Full business rule register, V1 to V70 (current system only)

14 items; version state: Built.


| ID | Business rule (as written in the source) | Source section | Current status |
|---|---|---|---|
| `BR-53-01` | Every change names the UX quality it serves (§1.1) · **Requested by:** Product owner · **Why:** Keeps the work about the user | 7.1 Step 1 – Question every requirement | Built |
| `BR-53-02` | No change alters the plan rules, the save gate (R-01 to R-08), add-all-or-nothing, undo, AI rules or D-23-3 · **Requested by:** Product owner · **Why:** Trust in the plan | 7.1 Step 1 – Question every requirement | Built |
| `BR-53-03` | Today's builder is tested with five users before changes ship, and again after · **Requested by:** Design reviewer · **Why:** Measure first | 7.1 Step 1 – Question every requirement | Built |
| `BR-53-04` | Each field asked of the user is needed by a rule, a later stage, or the user's own wish · **Requested by:** Design reviewer · **Why:** P-06 | 7.1 Step 1 – Question every requirement | Built |
| `BR-53-05` | Remove Inner blockers and Schedule and review as separate stages (their content moves, nothing is lost) · **Requested by:** Design reviewer · **Why:** P-01, P-17 | 7.2 Step 2 – Delete | Built |
| `BR-53-06` | Remove early errors: no problem shows for a stage the user has not reached · **Requested by:** Planner · **Why:** P-07, P-08 | 7.2 Step 2 – Delete | Built |
| `BR-53-07` | Remove the long approve label in favour of an Approve button · **Requested by:** Planner · **Why:** P-09 | 7.2 Step 2 – Delete | Built |
| `BR-53-09` | One goal at a time in Steps and Tasks; short step forms · **Requested by:** Planner · **Why:** P-05, P-06 | 7.3 Step 3 – Simplify | Built |
| `BR-53-10` | One list of things to fix, each linked to its field · **Requested by:** Planner · **Why:** P-04, P-11 | 7.3 Step 3 – Simplify | Built |
| `BR-53-11` | One clear role for each AI control · **Requested by:** Design reviewer · **Why:** P-15 | 7.3 Step 3 – Simplify | Built |
| `BR-53-12` | Suggested items arrive complete enough to keep (owner, priority) · **Requested by:** Planner · **Why:** P-08 | 7.4 Step 4 – Accelerate | Built |
| `BR-53-13` | Approve all, after review · **Requested by:** Planner · **Why:** P-09 | 7.4 Step 4 – Accelerate | Built |
| `BR-53-14` | After Add plan, the next useful actions are one tap away · **Requested by:** Planner · **Why:** P-16 | 7.4 Step 4 – Accelerate | Built |
| `BR-53-15` | Stage marks and the fix list are computed from the existing rules, not kept by hand · **Requested by:** Planner · **Why:** P-02, P-04 | 7.5 Step 5 – Automate | Built |

### Source text: functional detail written without IDs (design, data, API, screens, rules and notes)

| Source section | Text (as written in the source) |
|---|---|
| 7. Business requirements | The five-step method is applied to the Build my plan UX: question, delete, simplify, accelerate, then automate. |

## 7. Non-Functional Requirements

### 7.10 Full non-functional requirement register, V1 to V70 (current system only)

6 items; version state: Built.


| ID | Non-functional requirement (as written in the source) | Source section | Current status |
|---|---|---|---|
| `NFR-53-01` | **Area:** Performance · **Requirement:** A draft with 5 goals, 40 steps and 60 tasks opens in under 1.5 s; switching goal or stage in under 200 ms; the fix list updates in under 200 ms after an edit | 9. Non-functional requirements | Built |
| `NFR-53-02` | **Area:** Accessibility · **Requirement:** WCAG 2.2 AA in every interface style, light and dark, English and Khmer, at 360 px. The stepper is a list of links with the current one marked; Show me moves focus to the field; save state and "Approve all" results are announced; folded sections use disclosure buttons | 9. Non-functional requirements | Built |
| `NFR-53-03` | **Area:** Compatibility · **Requirement:** Drafts saved before V53 open with all their content; Plan checklist links keep working | 9. Non-functional requirements | Built |
| `NFR-53-04` | **Area:** Trust · **Requirement:** The rules and save gate run on the server as today; hiding early problems changes only what is shown, never what Add plan checks | 9. Non-functional requirements | Built |
| `NFR-53-05` | **Area:** Privacy · **Requirement:** No new data leaves the user's account; AI requests unchanged (consent, allowance, BRD 9); admins never see plan data (D-23-3) | 9. Non-functional requirements | Built |
| `NFR-53-06` | **Area:** Quality · **Requirement:** `mvn verify` (line ≥ 94%, branch ≥ 75%), frontend tests with `--testTimeout=20000`, the SonarQube gate and the e2e suite (axe, phone) pass | 9. Non-functional requirements | Built |

## 8. User Acceptance Criteria

### 8.3 Full acceptance criteria register, V1 to V70 (current system only)

16 items; version state: Built.


| ID | Acceptance criterion (as written in the source) | Source section | Current status |
|---|---|---|---|
| `AC-53-02` | **Given:** Goals done, one step without an owner · **When:** I look at the stepper · **Then:** Goals shows Done; Steps shows "1 to fix" | US-53-01 – Know where I am | Built; UAT result not recorded |
| `AC-53-03` | **Given:** That problem · **When:** I open Things to fix and choose Show me · **Then:** Steps opens on the right goal; the owner field of that step has focus | US-53-01 – Know where I am | Built; UAT result not recorded |
| `AC-53-04` | **Given:** A draft saved before V53 at stage SCHEDULE · **When:** I open it · **Then:** It opens at When with all content | US-53-01 – Know where I am | Built; UAT result not recorded |
| `AC-53-05` | **Given:** A Plan checklist link with `?stage=INNER` · **When:** I follow it · **Then:** Your dream opens at the inner blockers panel | US-53-01 – Know where I am | Built; UAT result not recorded |
| `AC-53-06` | **Given:** I ask for steps for a goal · **When:** They arrive · **Then:** Each has owner Me and priority Medium; no red errors | US-53-02 – Build with less effort | Built; UAT result not recorded |
| `AC-53-07` | **Given:** Five suggested goals · **When:** I scroll past the last and choose Approve all · **Then:** A confirm, then all five approved and folded | US-53-02 – Build with less effort | Built; UAT result not recorded |
| `AC-53-08` | **Given:** A step · **When:** I look at it · **Then:** Title, owner, date and Needs several tasks; More details holds the rest | US-53-02 – Build with less effort | Built; UAT result not recorded |
| `AC-53-09` | **Given:** Four goals · **When:** I open Steps · **Then:** Only goal 1's steps, with the switcher "Goal 1 of 4" | US-53-02 – Build with less effort | Built; UAT result not recorded |
| `AC-53-10` | **Given:** A step without a date · **When:** I am on Steps · **Then:** No problem shows for the date; on When it does, and Suggest dates can fill it | US-53-02 – Build with less effort | Built; UAT result not recorded |
| `AC-53-11` | **Given:** One Must fix and two Should items · **When:** I open Check and add · **Then:** The summary, Must fix with Show me, Worth a look with Accept; Add plan stays off until Must fix is clear | US-53-03 – Add with confidence | Built; UAT result not recorded |
| `AC-53-12` | **Given:** I add the plan · **Then:** Plan added shows counts, Undo and the next steps; Write to new contacts shows when new contacts were made | US-53-03 – Add with confidence | Built; UAT result not recorded |
| `AC-53-13` | **Given:** Plan added · **When:** I choose Build more · **Then:** An empty draft at Goals | US-53-03 – Add with confidence | Built; UAT result not recorded |
| `AC-53-14` | **Given:** The network fails · **When:** A save runs · **Then:** "Not saved. Try again"; pressing it saves | US-53-04 – Never lose work | Built; UAT result not recorded |
| `AC-53-15` | **Given:** A pending save · **When:** I go back in the browser · **Then:** I am asked first | US-53-04 – Never lose work | Built; UAT result not recorded |
| `AC-53-16` | **Given:** A draft with 3 goals and 14 steps · **When:** I choose ⋯ → Discard draft · **Then:** The confirm names 3 goals and 14 steps | US-53-04 – Never lose work | Built; UAT result not recorded |
| `AC-53-17` | **Given:** A 360 px screen · **When:** I build a plan · **Then:** No sideways scroll; Back / Next always visible; panels full screen | US-53-04 – Never lose work | Built; UAT result not recorded |

## 9. Project Timeline and Deliverables

### Source text: document control, implementation phases and build records of each BRD version

| Source section | Text (as written in the source) |
|---|---|
| Document header | Dec 13, 2026 |
| 1. Document control | **Item:** Document · **Value:** Business Requirements Document (BRD) – **Build my plan** user experience<br>**Item:** Version · **Value:** 53.0.0 – Draft<br>**Item:** Date · **Value:** 13 Dec 2026<br>**Item:** Author · **Value:** BA (drafted with Claude Code)<br>**Item:** Requested by · **Value:** Product owner – **name to be filled in** (Q-53-1)<br>**Item:** Approvers · **Value:** Sponsor, Product owner, Design reviewer, Khmer reviewer<br>**Version:** 53.0.0 · **Change:** First draft. Build my plan has grown to eight stages with AI suggestions, a draft saved on the server, a rule check (R-01 to R-08) and add-all-at-once with undo. V53 improves the whole experience of building a plan: knowing where you are and what is left, working through one goal at a time, short step forms, fixing problems where they are, and a clear finish. It changes no plan rule, no save-gate rule, no AI rule and no privacy rule · **Author:** BA |
| 1. Document control › 1.1 What "user experience" means here | User experience (UX) is the whole experience a person has when they turn a dream into a plan in Build my plan: how easy it is, how efficient and pleasant it feels, and whether the plan they leave with is one they will actually follow. Each requirement names the quality it serves:<br>**Quality:** **Easy** · **Question it answers:** Does the user know where they are, what is left, and why something is asked? · **Code:** E<br>**Quality:** **Efficient** · **Question it answers:** How many fields, scrolls and stage switches to get from dream to an added plan? · **Code:** F<br>**Quality:** **Pleasant** · **Question it answers:** Does it feel guided and safe (nothing lost, nothing scary), not like a tax form? · **Code:** P<br>**Quality:** **Useful** · **Question it answers:** Is the added plan complete, realistic and the user's own? · **Code:** U |
| 1. Document control › 1.2 Evidence and assumptions | No usage data exists. This BRD rests on:<br>- **A heuristic review as built** (13 Dec 2026): `PlanBuilderPage.tsx`, the stage components in `components/plan-builder/` (Clarify, Inner, Goals, Steps, Helpers, Tasks, Dates, Schedule, Review), `draftModel.ts` (`STAGES`, `readiness`, suggestion defaults), `parts.tsx` (`ItemCard`) and the plan assistant. Each problem in §3.1 points at what the screens do today.<br>- **No invented numbers.** Targets in §11 are proposals to confirm after a baseline test (Q-53-7).<br>Assumption A-01: the main user builds a plan for one dream at a time, with 2 to 5 goals, 3 to 8 steps a goal and a few complex steps; about half use AI suggestions; many finish over two or more sittings. |
| Implementation phases | Each phase builds backend and frontend together.<br>**Phase:** 2 · **Content:** Your dream panel (FR-53-07); approve suggestions, defaults (FR-53-08, 09); one goal at a time, short step form, helpers per step, existing plan folded (FR-53-10 to 13); When (FR-53-14); AI controls (FR-53-15) · **Why this order:** Lighter building<br>**Phase:** 3 · **Content:** Check and add, Plan added (FR-53-16, 19); phone (FR-53-21); second test; UAT, Khmer, user guide, API, CHANGELOG (FR-53-22, 23) · **Why this order:** A confident finish, then measure and release |

## 10. Risks and Mitigation Strategies

### Risk register carried over from the source BRDs

5 items; version state: Built.


| ID | Risk (as written in the source) | Source section | Current status |
|---|---|---|---|
| `R-01` | Approve all lets users accept suggestions without reading them (weakens R-07) · **Likelihood:** Medium · **Impact:** Medium · **Mitigation:** Shown only after scrolling past the last suggestion; a confirm names the count; Q-53-3 | 12.4 Risks | Risk recorded in V53 |
| `R-02` | Owner "Me" on suggestions hides that someone else should own a step · **Likelihood:** Low · **Impact:** Low · **Mitigation:** Owner stays visible on the short form | 12.4 Risks | Risk recorded in V53 |
| `R-03` | One goal at a time hides how steps across goals relate · **Likelihood:** Medium · **Impact:** Low · **Mitigation:** The switcher shows each goal's mark and count; the vision map shows the whole | 12.4 Risks | Risk recorded in V53 |
| `R-04` | Merging stages breaks old links or drafts · **Likelihood:** Low · **Impact:** Medium · **Mitigation:** Mapping in FR-53-01, tests for each old stage (AC-53-04, 05) | 12.4 Risks | Risk recorded in V53 |
| `R-05` | Hiding early problems surprises users at Check and add · **Likelihood:** Medium · **Impact:** Low · **Mitigation:** Stage marks show "{n} to fix" once a stage is opened | 12.4 Risks | Risk recorded in V53 |

### Source text: risk notes written without IDs

| Source section | Text (as written in the source) |
|---|---|
| 12. Assumptions, constraints, dependencies and risks › 12.2 Constraints | - Rules, save gate, add and undo, AI rules unchanged (BR-53-02).<br>- Inner blockers stay about the person; gaps stay on steps (BRD 34, 36).<br>- No book text in the interface. |

## 11. Project Team

### Source text: stakeholders and personas of each BRD version

| Source section | Text (as written in the source) |
|---|---|
| 5. Stakeholders and user personas › 5.1 Stakeholders | **Role:** Sponsor · **Interest:** Value of the product · **Named person:** To be named<br>**Role:** Product owner · **Interest:** Decides scope · **Named person:** To be named (Q-53-1)<br>**Role:** Design reviewer · **Interest:** Screens, accessibility, usability test · **Named person:** To be named<br>**Role:** Khmer reviewer · **Interest:** Khmer wording, stage names · **Named person:** To be named<br>**Role:** Developer · **Interest:** Builds and tests · **Named person:** Dev |
| 5. Stakeholders and user personas › 5.2 Personas | **Persona:** **First-time planner** · **Goal:** Turn one dream into a first plan without getting lost · **What V53 gives them:** Six clearly named stages, a progress line, one goal at a time, short forms<br>**Persona:** **AI-assisted planner** · **Goal:** Use suggestions, keep control · **What V53 gives them:** Suggestions arrive complete (owner "Me"), Approve all with a review, one place for AI help<br>**Persona:** **Returning planner** · **Goal:** Add a new goal to an existing plan · **What V53 gives them:** Existing plan folded away; start at the stage they need<br>**Persona:** **Phone planner** · **Goal:** Build in small sittings · **What V53 gives them:** No sideways scroll, sticky Next, safe saving<br>**Persona:** **Coach** · **Goal:** Unchanged · **What V53 gives them:** Still sees only what participants share (D-6) |

## 12. Project Sign Off Sheet

### Register of open questions and open items from the source BRDs

7 items; version state: Built.


| ID | Question and answer (as written in the source) | Source section | Current status |
|---|---|---|---|
| `Q-53-1` | Who is the named product owner? · **Proposed answer:** Needed before sign-off | 13. Open questions | Proposed answer; product owner to confirm |
| `Q-53-2` | Is merging Inner blockers into Your dream acceptable under BRD 34? · **Proposed answer:** Yes, as a panel with the same content | 13. Open questions | Proposed answer; product owner to confirm |
| `Q-53-3` | Does Approve all meet R-07 ("confirmed by you")? · **Proposed answer:** Yes, with the scroll and confirm rules in FR-53-08 | 13. Open questions | Proposed answer; product owner to confirm |
| `Q-53-4` | Should Check and add also show the draft as a tree? · **Proposed answer:** Not in V53 | 13. Open questions | Proposed answer; product owner to confirm |
| `Q-53-5` | Should the date on a step be optional until When? · **Proposed answer:** Yes | 13. Open questions | Proposed answer; product owner to confirm |
| `Q-53-6` | Should Undo stay available on a later visit? · **Proposed answer:** No, as today | 13. Open questions | Proposed answer; product owner to confirm |
| `Q-53-7` | Are the KPI targets in §11 acceptable? · **Proposed answer:** Confirm after the phase 1 baseline | 13. Open questions | Proposed answer; product owner to confirm |

### Source text: sign-off sections and open-question notes of each BRD version

| Source section | Text (as written in the source) |
|---|---|
| Sign-off | **Role:** Sponsor<br>**Role:** Product owner<br>**Role:** Design reviewer<br>**Role:** Khmer reviewer |
