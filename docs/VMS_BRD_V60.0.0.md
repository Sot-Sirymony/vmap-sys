# BRD – Build my plan, step 5: tasks small enough to start today (user experience)

Dec 13, 2026

## 1. Document control

| Item | Value |
| --- | --- |
| Document | Business Requirements Document (BRD) – **Build my plan, step 5 (Tasks)** user experience |
| Version | 60.0.0 – Draft |
| Date | 13 Dec 2026 |
| Author | BA (drafted with Claude Code) |
| Requested by | Product owner – **name to be filled in** (Q-60-1) |
| Parent documents | BRD 11 (PB-FR-14 2 to 8 suggested tasks per complex step; PB-FR-19 to PB-FR-22 refine, lock, another option, arrange incl. split), BRD 31 (R-03 task title, owner, priority, date Must; R-04 PAST_DATE and TASK_AFTER_STEP Must; R-05 BLOCKED_NO_REASON Must; R-07), CLAUDE.md rules 5 to 7 (a task has title, owner, due date, priority, status; Blocked needs a reason; a complex step has at least one task), [BRD 53](VMS_BRD_V53.0.0.md) (one goal at a time, defaults, no early errors), [BRD 55](VMS_BRD_V55.0.0.md) (Today day load from estimated hours), [BRD 58](VMS_BRD_V58.0.0.md) (why line, Keep, Change suggestions, remove with undo), [BRD 59](VMS_BRD_V59.0.0.md) (gap flow, D-59-1 gap → obstacle), BRD 23 (D-23-3) |
| Approvers | Sponsor, Product owner, Design reviewer, Khmer reviewer |

| Version | Change | Author |
| --- | --- | --- |
| 60.0.0 | First draft. Looks closely at **step 5 of Build my plan**, where complex steps are broken into small tasks with an owner, a due date, a priority and hours. Covers which steps appear, writing tasks quickly, making tasks truly small, dates and hours that fit the step, owners, what replaces "Blocked" while planning, AI suggestions, order, and the check that the tasks finish the step. Builds on BRD 53, 58 and 59 and does not repeat them. It changes no rule level; it aligns one check the page shows as a warning with the server's Must (TASK_AFTER_STEP) | BA |

### 1.1 What "user experience" means here

User experience (UX) is the whole experience a person has in step 5 of Build my plan: how easy it is to turn a big
step into small actions, how quick and satisfying that feels, and whether the tasks are ones they will really start
and finish on time. Each requirement names the quality it serves:

| Quality | Question it answers | Code |
| --- | --- | --- |
| **Easy** | Does the user know which steps need tasks, and what makes a good task? | E |
| **Efficient** | How fast can they list tasks, fill owner, date and hours, without one form per task? | F |
| **Pleasant** | Does it feel like clearing the path, not filling in a timesheet? | P |
| **Useful** | Are the tasks small, dated inside their step, and together enough to finish it, so Today can use them? | U |

### 1.2 Evidence and assumptions

No usage data exists. This BRD rests on:

- **A heuristic review as built** (13 Dec 2026): `TasksStage.tsx` (rows only for steps marked complex, new or
  existing; six fields per task plus a blocker reason; per-row Suggest, refine, lock, another option, arrange),
  `draftModel.ts` (`taskFromSuggestion` keeps owner, date, priority, hours and drops the AI's `reason`; `readiness`
  shows a task after its step as a **warning**), `PlanRuleService.java` (R-03 title, owner, priority, date **Must**;
  R-04 PAST_DATE and TASK_AFTER_STEP **Must**; R-05 BLOCKED_NO_REASON **Must**), `DatesStage.tsx` (dates are
  checked bottom-up, tasks included), and the `TaskItem` entity (no order field).
- **BRD 53, 58 and 59 are assumed built first.**
- **No invented numbers.** Targets in §11 are proposals to confirm after a baseline test (Q-60-7).

Assumption A-01: a plan has 2 to 6 complex steps, each needing 3 to 6 tasks; users know most tasks in their head and
want to list them fast, then add dates and hours.

---

## 2. Executive summary

Step 5 lists each complex step (new or already in the plan) with its tasks. A task has a title, owner, due date,
priority, estimated hours and status; a Blocked status asks for a reason. With AI, **Suggest tasks** adds 2 to 8
suggestions per step, which can be refined, kept, swapped, arranged and split. It works, but it is slower and less
helpful than it should be:

- **Only steps ticked "complex" appear.** A simple step that turns out to need two actions must be found again in
  Steps and ticked. With no complex step, the page says so and offers no button.
- **One full form per task.** Six fields, all open, for every task; listing six tasks for a step means six forms.
- **Status while planning is a trap.** Status offers all six values (Not started to Paused) for tasks that do not exist
  yet; choosing Blocked asks for a reason and saves a blocked task with no obstacle and no helper, outside the gap flow
  of BRD 59.
- **"Small" is never checked.** The prompt asks "Can this be done in one action?", yet a 20-hour task passes. Split
  exists, hidden in a menu.
- **Dates and hours do not fit together on screen.** The step's date is not shown; a task after its step is a warning
  on the page but a **Must** on the server (TASK_AFTER_STEP), so it surprises at Check and add; the tasks' hours are
  never compared with the step's estimate.
- **Small rough edges**: the AI's reason for each task is dropped; tasks already in the plan show only as a count;
  there is no "suggest tasks for all steps"; owners are typed each time; task order is not saved (no order field); no
  check that the tasks, done, finish the step.

V60 fixes these in three phases: **the right steps, quickly** (any step can get tasks, fast list entry, one-goal view
with a step switcher), **small, dated, owned tasks** (short task row, smallness hint, dates and hours that fit, owners,
"can't start yet" through the gap flow), then **tasks that finish the step** (why line, coverage check, order, AI for
all steps, phone, close-out).

---

## 3. Problem statement and business objectives

### 3.1 Problems (heuristic review, 13 Dec 2026)

| ID | Where | What happens today | Quality hurt |
| --- | --- | --- | --- |
| P-01 | Which steps | Only steps with `complex` ticked appear; a simple step needs a trip back to Steps | F, E |
| P-02 | Empty | "No complex steps…" with no action | E |
| P-03 | Existing | Tasks already in the plan show as "{n} task(s) already", not by name | E |
| P-04 | Entry | Six open fields per task; no way to type several tasks at once | F |
| P-05 | Status | All six statuses offered while planning; Completed or Paused tasks can be planned | E |
| P-06 | Blocked | Blocked + reason saves a blocked task with no obstacle and no helper, unlike gaps (BRD 59) | U |
| P-07 | Small | No hint for large tasks (hours or wording); Split hidden in the arrange menu | U |
| P-08 | Dates | The step's date is not shown; a task after its step is a warning here, a Must on the server | E, P |
| P-09 | Dates | Every task needs a date now (R-03 Must), though dates are set more easily at When | F |
| P-10 | Hours | Task hours are not compared with the step's estimated hours | U |
| P-11 | Owners | Typed each time; AI tasks naming a person arrive with no owner | F |
| P-12 | Reason | `reason` from the AI is not kept | E |
| P-13 | Order | Tasks can be arranged in the draft, but `TaskItem` has no order field, so order is lost | U |
| P-14 | Coverage | Nothing asks whether the tasks, done, finish the step | U |
| P-15 | AI | Suggest tasks one step at a time; no "all steps without tasks" | F |
| P-16 | Phone | Two-column field grids per task; long page across all goals | E |

### 3.2 Business objectives

| ID | Objective | Measured by |
| --- | --- | --- |
| OBJ-01 | Tasks are small enough to start in one sitting | Reviewer rating (KPI-01) |
| OBJ-02 | Listing tasks is fast | Test time (KPI-02) |
| OBJ-03 | Task dates and hours fit their step | Must fixes at Check and add (KPI-05) |
| OBJ-04 | Tasks together finish the step | Test question (KPI-03) |
| OBJ-05 | Problems while planning end up as obstacles with help, not as bare blocked tasks | Database counts (KPI-06) |

---

## 4. Scope

### 4.1 In scope

- Step 5 of Build my plan (**Tasks**): which steps appear, the step switcher (within BRD 53's one-goal view), quick
  list entry, the short task row, owners, dates and hours with step context, the smallness hint and split, "can't
  start yet" through the BRD 59 gap flow, AI suggestions (why line, per step and for all steps), existing tasks,
  order, the tasks-finish-the-step check, phone and accessibility, English and Khmer.
- A task order saved with the plan (FR-60-13).

### 4.2 Out of scope

Removed under step 2 of the method (see §7.6):

- Sub-tasks or checklists inside tasks (BRD 44 checklist stays on the task drawer after adding).
- Time tracking (actual hours) in the builder.
- Assigning tasks to other VMS users (owner stays a name, as today).
- Changing rule levels (R-03, R-04, R-05).
- Editing tasks already in the plan (shown, never changed, in the builder).

Unchanged: suggestions need approval (R-07; BRD 53 FR-53-08); add all or nothing with undo; AI rules; D-23-3.

---

## 5. Stakeholders and user personas

### 5.1 Stakeholders

| Role | Interest | Named person |
| --- | --- | --- |
| Sponsor | Value of the product | To be named |
| Product owner | Decides scope, task order, dates at When | To be named (Q-60-1) |
| Design reviewer | Screens, accessibility, usability test | To be named |
| Khmer reviewer | Khmer wording | To be named |
| Developer | Builds and tests | Dev |

### 5.2 Personas

| Persona | Goal | What V60 gives them |
| --- | --- | --- |
| **List maker** | Type the tasks in their head quickly | Type or paste several lines, one task each |
| **Delegator** | Give tasks to others | Owner picker with Me, recent owners and partners |
| **Realist** | Know the tasks fit the step's time and date | Step date and hours shown; totals compared; quick dates |
| **Stuck already** | Say a task can't start yet and why | "Can't start yet" opens the gap flow with help |
| **AI-assisted** | Get good tasks for every step at once | Suggest tasks for all steps; why line; approve |

---

## 6. Current-state vs future-state journey

| Moment | Current state | Future state (V60) |
| --- | --- | --- |
| Which steps | Complex steps only | The goal's steps (BRD 53 one goal at a time) in a **step switcher**: complex steps first, marked "Needs tasks", then other steps with **Break into tasks** (ticks complex). "Next step without tasks" moves on |
| Empty | Text only | "No step needs tasks yet. Any step can be broken into tasks." with the goal's steps listed, each with **Break into tasks** |
| Step context | Title and goal | A strip: step title, "Due {step date}", "Estimated {h} h", the step's gaps (BRD 59) |
| Existing tasks | "{n} task(s) already" | "Already in your plan ({n})" folded, listing each task with owner, date and status |
| Entry | One form per task | **Quick add**: a multi-line box "One task per line"; Enter adds the line as a task and keeps focus; pasting several lines adds several. **Add a task** stays for a single row |
| Task row | Six open fields | One row: title, owner (chip), date (chip), hours (chip), priority (chip, Medium); tap a chip to set it. Status is not shown while planning (always Not started) |
| Owner | Typed | Picker: **Me**, the owners used in this draft, the user's partners; type a new name; AI tasks naming a person arrive with that name to confirm |
| Dates | Each required now; no step date | Optional on this step; a date after the step's shows at once "After this step's date ({date})." with **Use {date}**; **Spread dates** sets the tasks' dates evenly from today (or the step's start) to the step's date; required from When on (BRD 53 FR-53-06) |
| Hours | No total | Hour chips (15 min, 30 min, 1 h, 2 h, half day, other); "Tasks add up to {t} h · step estimated {s} h" with **Use {t} h for the step** |
| Small | Never checked | A task over 4 h, or with "and" joining two actions, shows "This might be two tasks." with **Split** |
| Blocked | Status Blocked + reason | **Can't start yet** (row menu) opens the BRD 59 gap flow for the task (what's missing, could it stop it, who or what can help). On add, the task is saved Blocked with the gap note as its reason (rule 6) and the gap becomes an obstacle on the task (D-59-1, D-17-1) |
| Suggestions | Per step | Per step **Suggest tasks**, and **Suggest tasks for {n} steps without tasks** on the goal; each task shows "Why this task: {reason}"; approve, Keep, Change suggestions (BRD 53, 58) |
| Coverage | Nothing | "When these tasks are done, is '{step}' done?" **Yes** / **Not yet** with **Add a task** and, with AI, **Suggest a task for this** |
| Order | Not saved | Numbered tasks, Move up / down; order saved with the plan |

---

## 7. Business requirements

The five-step method is applied to the step 5 UX: question, delete, simplify, accelerate, then automate.

### 7.1 Step 1 – Question every requirement

| ID | Requirement | Requested by | Why |
| --- | --- | --- | --- |
| BR-60-01 | Every change names the UX quality it serves (§1.1) | Product owner | Keeps the work about the user |
| BR-60-02 | No change alters R-03, R-04, R-05 levels, CLAUDE.md rules 5 to 7, AI rules or D-23-3 | Product owner | Trust |
| BR-60-03 | Step 5 is tested with five users before changes ship, and again after | Design reviewer | Measure first |
| BR-60-04 | Every check the page shows has the same level as the server's | Developer | P-08 |

### 7.2 Step 2 – Delete

| ID | Requirement | Requested by | Why |
| --- | --- | --- | --- |
| BR-60-05 | Remove the status field from planning; new tasks are Not started | Planner | P-05 |
| BR-60-06 | Remove Blocked + reason as the planning-time way to say a task can't start | Planner | P-06 |
| BR-60-07 | Remove the trip back to Steps to give a simple step tasks | Planner | P-01 |

### 7.3 Step 3 – Simplify

| ID | Requirement | Requested by | Why |
| --- | --- | --- | --- |
| BR-60-08 | A task is one row with chips, not a form | Planner | P-04 |
| BR-60-09 | The step's date, hours and gaps are in view while adding its tasks | Planner | P-08, P-10 |

### 7.4 Step 4 – Accelerate

| ID | Requirement | Requested by | Why |
| --- | --- | --- | --- |
| BR-60-10 | Several tasks can be added by typing or pasting lines | Planner | P-04 |
| BR-60-11 | Dates can be spread across the step in one tap | Planner | P-09 |
| BR-60-12 | Owners are picked, not retyped | Planner | P-11 |
| BR-60-13 | Tasks can be suggested for all steps without tasks at once | Planner | P-15 |

### 7.5 Step 5 – Automate

| ID | Requirement | Requested by | Why |
| --- | --- | --- | --- |
| BR-60-14 | Hours total and smallness hints are computed, with no extra input | Planner | P-07, P-10 |
| BR-60-15 | Task order and the AI's reason are kept with no extra request | Planner | P-12, P-13 |

### 7.6 The method applied to this BRD

Candidates questioned and **deleted** before drafting:

| Candidate | Why it was deleted | Can come back if |
| --- | --- | --- |
| Status choice while planning | A task in a plan not yet added has not started | – |
| Sub-tasks | A task is the smallest unit (CLAUDE.md); BRD 44 checklist covers the need after adding | – |
| Assign to other VMS users | Owner is a name today; assignment needs accounts, notifications and permissions | Teams use VMS together |
| AI estimates all hours | Estimates are personal; AI suggestions may include hours and the user confirms | Users leave most hours empty |
| Hard limit on task size | A hint is enough; some tasks are big | – |
| Calendar slots for tasks | Out of scope as in BRD 52 and 55 | – |

Kept, but **simplified**: the smallness hint uses two rules only (over 4 hours; "and" joining two verbs).

---

## 8. Functional requirements

| ID | Requirement | Serves | BR | Priority |
| --- | --- | --- | --- | --- |
| FR-60-01 | **Step switcher**: within the goal shown (BRD 53 FR-53-10), a list of the goal's steps: complex steps without tasks first ("Needs tasks"), then complex steps with tasks ("{n} tasks"), then simple steps ("Simple · Break into tasks"). **Next step without tasks** moves to the next one across goals | E, F | 7 | Must |
| FR-60-02 | **Break into tasks**: on a simple step, ticks its complex flag in the draft and opens its tasks; Undo for 10 seconds. Works for existing steps too (the draft records the change; on add, the step is updated) (Q-60-3) | F | 7 | Must |
| FR-60-03 | **Empty**: with no complex step: "No step needs tasks yet. Any step can be broken into tasks." followed by the goal's steps with Break into tasks | E | 7 | Must |
| FR-60-04 | **Step strip**: above the tasks: step title, "Due {date}" (or "No date yet"), "Estimated {h} h" (or "No estimate"), and the step's gaps from BRD 59 as chips | E | 9 | Must |
| FR-60-05 | **Existing tasks**: "Already in your plan ({n})" folded, listing each with owner, due date and status | E | – | Must |
| FR-60-06 | **Quick add**: a multi-line box "One task per line". Enter adds the current line as a task (owner Me, priority Medium, no date) and clears the box with focus kept; pasting text with line breaks adds one task per non-empty line (up to 20, with a line saying so when more) | F | 10 | Must |
| FR-60-07 | **Task row**: title (editable), then chips for owner, date, hours, priority; tapping a chip opens a small picker; **⋯** holds Move up / down, Split, Can't start yet, Remove (with Undo, BRD 58 pattern). Status is not shown; new tasks are Not started | F, E | 5, 8 | Must |
| FR-60-08 | **Owner picker**: Me; owners already used in this draft; the user's partners (name and role); type a new name. AI tasks that name a person arrive with that name in a "Confirm owner" state (one tap to confirm), replacing today's empty owner (R-07 still met by the confirm) | F | 12 | Must |
| FR-60-09 | **Dates fit the step**: the date picker shows the step's date as the latest; a later date shows at once "After this step's date ({date})." with **Use {date}**; a past date shows "This date has passed." The page's level for TASK_AFTER_STEP becomes Must, matching R-04 (BR-60-04). A missing date is not shown as a problem until When (BRD 53 FR-53-06); R-03 still requires it at Check and add | E, P | 4, 9 | Must |
| FR-60-10 | **Spread dates**: on the step strip, fills empty task dates evenly from today (or the step's start, if set) to the step's date, in task order, skipping weekends when the user's week is Mon to Fri (Q-60-4); Undo for 10 seconds. Disabled with the reason when the step has no date | F | 11 | Must |
| FR-60-11 | **Hours**: hour chips 15 min, 30 min, 1 h, 2 h, half day (4 h), Other; the strip shows "Tasks add up to {t} h · step estimated {s} h" and, when they differ by more than 25%, **Use {t} h for the step** (updates the draft step's estimate). These hours feed Today's day load (BRD 55) after adding | U | 14 | Must |
| FR-60-12 | **This might be two tasks**: a task estimated over 4 h, or whose title joins two verbs with "and" (word lists per language, Q-60-5), shows the hint with **Split** (the existing split action) and **It's one task** (hides the hint for that task) | U | 14 | Should |
| FR-60-13 | **Task order**: tasks are numbered; Move up / down set the order; a new nullable `sequence_number` on tasks (migration) is written when the plan is added, after existing tasks of the step; the task list in the vision map tree, the record drawer and the Tasks board's per-step view use it, then creation | U | 15 | Should |
| FR-60-14 | **Can't start yet**: from the row menu, opens the BRD 59 gap flow for the task (what's missing, note, could it stop it, who or what can help). The row shows "Can't start yet: {note}". On add, the task is saved with status Blocked and `blockerReason` = the note (CLAUDE.md rule 6, R-05 met), and the gap becomes an Open obstacle anchored to the task (D-59-1, D-17-1) with its helpers. Old drafts with Blocked tasks open with their reason as a gap of kind Other | U | 6 | Must |
| FR-60-15 | **Why this task**: `taskFromSuggestion` keeps the AI's `reason` (new optional draft field), shown read-only as "Why this task: {reason}" | E | 15 | Must |
| FR-60-16 | **Suggest for all**: on the goal, **Suggest tasks for {n} steps without tasks** runs one request per step in sequence, shows progress ("2 of 3 steps"), can be cancelled, and respects the AI session limit (stops with a message when reached) | F | 13 | Must |
| FR-60-17 | **Tasks finish the step**: under a step's tasks, "When these tasks are done, is '{step}' done?" **Yes** / **Not yet** (note kept for suggestions) with **Add a task** and, with AI, **Suggest a task for this**. Never blocks | U | – | Must |
| FR-60-18 | **API**: draft task gains `reason`, `gap` (the BRD 59 gap shape) and `confirmOwner`; draft step complex change for existing steps; add-plan writes task `sequence_number`, Blocked + reason + obstacle for tasks with a gap (same transaction, undo archives the obstacle); readiness TASK_AFTER_STEP level aligned | – | 4, 15 | Must |
| FR-60-19 | **Phone (below 600 px)**: step switcher as a dropdown at the top; quick add box sticky above the keyboard; chips wrap under the title; pickers as bottom sheets | E | 8 | Must |
| FR-60-20 | **Usability test**: `docs/UX_TEST_PLAN_STEP5.md`, five tasks (add five tasks to a step by typing lines; give two to a partner and spread the dates; make the hours fit the step; mark one task as can't start yet with a helper; break a simple step into tasks), five users before (phase 1) and after (phase 3); a reviewer rates whether each task can be started in one sitting | U | 3 | Must |
| FR-60-21 | Docs: `UAT_V60.md`, user guide (Build my plan, Tasks), API (draft task fields, task sequence), CHANGELOG, `km-review-v60.csv` | – | – | Must |

---

## 9. Non-functional requirements

| ID | Area | Requirement |
| --- | --- | --- |
| NFR-60-01 | Performance | A step with 20 tasks renders in under 300 ms; quick add of 20 pasted lines in under 200 ms; hints and totals update in under 100 ms |
| NFR-60-02 | Accessibility | WCAG 2.2 AA in every interface style, light and dark, English and Khmer, at 360 px. Chips are buttons naming their value ("Owner: Me"); the quick add box announces "Task added"; pickers trap and return focus; numbered order is in the accessible name |
| NFR-60-03 | Integrity | Add plan stays all or nothing; a task with a gap is never saved Blocked without its reason (R-05); undo archives the task's obstacle and new helpers |
| NFR-60-04 | Consistency | Page check levels match the server rule service for every task rule (BR-60-04), tested by a shared fixture |
| NFR-60-05 | Privacy | Partner names in the owner picker are the user's own; nothing new sent to AI beyond today's requests; D-23-3 |
| NFR-60-06 | Quality | `mvn verify` (line ≥ 94%, branch ≥ 75%), frontend tests with `--testTimeout=20000`, the SonarQube gate and the e2e suite (axe, phone) pass |

---

## 10. User stories and acceptance criteria

**US-60-01 – The right steps, quickly** (List maker)

| ID | Given | When | Then |
| --- | --- | --- | --- |
| AC-60-01 | A goal with one complex step without tasks and two simple steps | I open step 5 | The complex step is first, "Needs tasks"; the simple steps show Break into tasks |
| AC-60-02 | A simple step | I choose Break into tasks | It becomes complex in the draft, its tasks open, Undo shows |
| AC-60-03 | I paste five lines into Quick add | – | Five tasks, owner Me, Medium, no date; focus stays in the box |
| AC-60-04 | An existing complex step with 3 tasks | I open it | "Already in your plan (3)" lists them with owner, date and status |

**US-60-02 – Small, dated, owned** (Delegator, Realist)

| ID | Given | When | Then |
| --- | --- | --- | --- |
| AC-60-05 | A partner "Dara (designer)" | I tap a task's owner chip | Me, draft owners and Dara are offered |
| AC-60-06 | Step due 30 Jan; four tasks without dates | I choose Spread dates | Dates fill evenly up to 30 Jan; Undo shows |
| AC-60-07 | A task dated 2 Feb | I set it | "After this step's date (30 Jan)." with Use 30 Jan; Things to fix counts it as Must |
| AC-60-08 | Tasks 1 h + 2 h + 4 h; step estimated 3 h | I look at the strip | "Tasks add up to 7 h · step estimated 3 h" and Use 7 h for the step |
| AC-60-09 | Task "Write and send the proposal", 6 h | – | "This might be two tasks." with Split and It's one task |
| AC-60-10 | A suggested task naming "your accountant" | It arrives | Owner "your accountant" in Confirm owner state |

**US-60-03 – Can't start yet** (Stuck already)

| ID | Given | When | Then |
| --- | --- | --- | --- |
| AC-60-11 | A task | I choose Can't start yet, Money, "no budget approved", add a helper | The row shows "Can't start yet: no budget approved" |
| AC-60-12 | I add the plan | – | The task is Blocked with reason "no budget approved"; an Open obstacle is on the task with the helper (To ask) |
| AC-60-13 | An old draft with a Blocked task and reason | I open step 5 | The reason shows as a gap of kind Other |

**US-60-04 – Tasks that finish the step** (AI-assisted)

| ID | Given | When | Then |
| --- | --- | --- | --- |
| AC-60-14 | Three complex steps without tasks | I choose Suggest tasks for 3 steps | Progress "1 of 3"…; suggestions with Why this task; Cancel stops after the current step |
| AC-60-15 | Tasks for a step | I answer Not yet to the finish question | Add a task and Suggest a task for this are offered |
| AC-60-16 | I reorder tasks and add the plan | I open the step's drawer | Tasks show in my order |
| AC-60-17 | A 360 px screen | I add tasks | Step switcher dropdown; quick add sticky; no sideways scroll |

---

## 11. Success metrics / KPIs

Baselines from the phase 1 test and from totals a developer counts on the database (no plan text, D-23-3). Targets are
proposals (Q-60-7).

| ID | KPI | Source | Proposed target |
| --- | --- | --- | --- |
| KPI-01 | Test tasks a reviewer rates "can start in one sitting" | Usability test | 85% |
| KPI-02 | Time to add five tasks with owners and dates to one step | Usability test | Under 2 minutes for 4 of 5 users |
| KPI-03 | Test users who check that tasks finish the step | Usability test | 4 of 5 |
| KPI-04 | System Usability Scale (SUS) for step 5 | Usability test | 80 or more |
| KPI-05 | TASK_AFTER_STEP and MISSING_DATE (task) items at Check and add per plan | Database counts (rule runs) | 50% fewer than the baseline |
| KPI-06 | Tasks added Blocked that have an obstacle with at least one helper | Database counts | 70% after 8 weeks |
| KPI-07 | V60 UAT cases with a recorded result; Khmer strings reviewed | UAT, km-review file | 100% |

---

## 12. Assumptions, constraints, dependencies and risks

### 12.1 Assumptions

| ID | Assumption |
| --- | --- |
| A-01 | Users list tasks as described in §1.2 |
| A-02 | The BRD 59 gap flow can be reused for a task with the task as anchor |
| A-03 | A nullable task `sequence_number` affects no rule or progress formula |

### 12.2 Constraints

- Rule levels and CLAUDE.md rules 5 to 7 unchanged (BR-60-02); a task with a gap is saved Blocked with a reason.
- Existing tasks are shown, never changed, in the builder.
- No book text in the interface.

### 12.3 Dependencies

| ID | Dependency |
| --- | --- |
| DEP-01 | BRD 53, 58, 59 built (one goal view, why line pattern, gap flow and D-59-1) |
| DEP-02 | Product owner decisions on Q-60-2 (task order) and Q-60-3 (complex flag on existing steps) |
| DEP-03 | Five test participants, a design reviewer and a task reviewer, phases 1 and 3; Khmer reviewer |

### 12.4 Risks

| ID | Risk | Likelihood | Impact | Mitigation |
| --- | --- | --- | --- | --- |
| R-01 | Quick add makes many tasks without dates, pushing work to When | Medium | Low | Spread dates on the strip; When's Suggest dates; Must at Check and add as today |
| R-02 | Spread dates puts tasks on unrealistic days | Medium | Low | Undo; dates editable; Today's day load (BRD 55) shows overload |
| R-03 | The "and" rule flags good tasks | Medium | Low | It's one task hides the hint; word lists reviewed after phase 1 |
| R-04 | Suggest for all uses many AI requests | Medium | Medium | One request per step, shown count, stops at the session limit, Cancel |
| R-05 | Changing an existing step to complex surprises later views | Low | Low | Undo; shown in Check and add's summary of changes |

---

## 13. Open questions

| ID | Question | Proposed answer |
| --- | --- | --- |
| Q-60-1 | Who is the named product owner? | Needed before sign-off |
| Q-60-2 | Add a task order (`sequence_number`) used by the tree, drawer and Tasks board? | Yes, nullable, Should |
| Q-60-3 | May Build my plan change an existing step to complex (today the builder never changes existing items)? | Yes, only this flag, shown in Check and add |
| Q-60-4 | Should Spread dates skip weekends? | Yes when the user's week is Monday to Friday (BRD 55 Q-55-3) |
| Q-60-5 | Which joining words trigger "This might be two tasks" in Khmer? | Khmer reviewer to propose |
| Q-60-6 | Should owners be limited to Me, partners and draft owners? | No, a new name can always be typed |
| Q-60-7 | Are the KPI targets in §11 acceptable? | Confirm after the phase 1 baseline |

---

## Implementation phases

Each phase builds backend and frontend together.

| Phase | Content | Why this order |
| --- | --- | --- |
| 1 | Usability test on today's step 5 (FR-60-20); step switcher, Break into tasks, empty, step strip, existing tasks (FR-60-01 to 05); quick add, task row without status (FR-60-06, 07) | Baseline, then the right steps, quickly |
| 2 | Owner picker (FR-60-08); dates fit the step and level alignment, Spread dates, hours (FR-60-09 to 11); smallness hint (FR-60-12); Can't start yet with the gap flow (FR-60-14); API fields (FR-60-18, part) | Small, dated, owned tasks |
| 3 | Why this task, Suggest for all, tasks finish the step (FR-60-15 to 17); task order with migration (FR-60-13, after Q-60-2); phone (FR-60-19); second test; UAT, Khmer, docs, CHANGELOG (FR-60-20, 21) | Tasks that finish the step, then measure and release |

## Sign-off

| Role | Name | Date | Signature |
| --- | --- | --- | --- |
| Sponsor | | | |
| Product owner | | | |
| Design reviewer | | | |
| Khmer reviewer | | | |
