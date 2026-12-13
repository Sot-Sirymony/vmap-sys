# BRD – Build my plan, step 6: dates you can see, set and trust (user experience)

Dec 13, 2026

## 1. Document control

| Item | Value |
| --- | --- |
| Document | Business Requirements Document (BRD) – **Build my plan, step 6 (Dates)** user experience |
| Version | 61.0.0 – Draft |
| Date | 13 Dec 2026 |
| Author | BA (drafted with Claude Code) |
| Requested by | Product owner – **name to be filled in** (Q-61-1) |
| Parent documents | BRD 31 (stage 7 Dates, DC-FR-41 to DC-FR-45: conflicts from the server rules, bring forward, move the parent, DC-FR-42 only new parents or the dream move), BRD 31 rules R-02 (goal date), R-03 (task date), R-04 (step date, past dates, after parent, before the step it waits for), BRD 11 (PB-FR-16 Spread the dates in Schedule), [BRD 53](VMS_BRD_V53.0.0.md) (FR-53-14 **When** = dates, load and review rhythm on one stage; FR-53-06 no early errors), [BRD 57](VMS_BRD_V57.0.0.md) (D-57-1), [BRD 58](VMS_BRD_V58.0.0.md) (goal date fit), [BRD 60](VMS_BRD_V60.0.0.md) (task dates optional until Dates; Spread dates per step), BRD 49 (Timeline, Move dates), BRD 23 (D-23-3) |
| Approvers | Sponsor, Product owner, Design reviewer, Khmer reviewer |

| Version | Change | Author |
| --- | --- | --- |
| 61.0.0 | First draft. Looks closely at **step 6 of Build my plan, Dates**, where every new goal, step and task gets a date that fits inside its parent. Today the step only lists date conflicts with fix buttons; it has no date fields, cannot fix every problem it shows, does not show some missing dates at all, and has no picture of when things happen. V61 turns it into one place to **see, fill and fix** every date in the draft. **Amends BRD 53 (D-61-1):** Dates stays a step of its own, before Schedule and review, as today and as users number it; BRD 53's merged **When** step is withdrawn. It changes no rule level and no rule (R-02, R-03, R-04 stay Must) | BA |

### 1.1 What "user experience" means here

User experience (UX) is the whole experience a person has in step 6 of Build my plan: how easy it is to give every
part of the plan a date, how quick and calm it feels to fix dates that do not fit, and whether the dates they leave
with are realistic enough to follow. Each requirement names the quality it serves:

| Quality | Question it answers | Code |
| --- | --- | --- |
| **Easy** | Can the user see every date in the plan, which are missing or wrong, and why? | E |
| **Efficient** | Can they fill and fix many dates at once, here, without going back to other steps? | F |
| **Pleasant** | Do fixes feel safe (preview, undo) and the words plain, not like error messages? | P |
| **Useful** | Are the dates in order, inside their parents, spread sensibly, and not all on one day? | U |

### 1.2 Evidence and assumptions

No usage data exists. This BRD rests on:

- **A heuristic review as built** (13 Dec 2026): `DatesStage.tsx` (shows only R-04 Must issues from the server, each
  with **Bring it forward to {date}** when the rule gives a SET_DATE value and **Move the parent / dream to {date}**
  when it gives an alternative), `useRuleCheck.ts` (saves the draft and re-runs the server check one second after each
  change; skips the check when the draft has no new items), and the rules in `PlanRuleService.java`:
  - step without a date: **R-04** Must, fix "use the goal's date" (only when the goal has a date);
  - task without a date: **R-03** Must (so it is **not** shown on the Dates step);
  - goal without a date: **R-02** Must (also not shown on the Dates step);
  - past date (goal, step, task): R-04 Must, **no fix value**;
  - after parent, before the step it waits for: R-04 Must with a SET_DATE fix; MOVE_PARENT only for new parents.
- **BRD 53, 57, 58 and 60 are assumed built first**, except where D-61-1 amends BRD 53.
- **No invented numbers.** Targets in §11 are proposals to confirm after a baseline test (Q-61-7).

Assumption A-01: users arrive at Dates with some dates set on goals, few on steps and almost none on tasks (BRD 53 and
60 make step and task dates optional until here); a plan has 10 to 60 new items.

---

## 2. Executive summary

The Dates step explains that dates build up from the bottom (no task after its step, no step after its goal, no goal
after its dream) and lists every date conflict the server finds, each with one or two fix buttons. The rules are
sound. The step around them is hard to use:

- **There are no date fields.** The user cannot type a date on the Dates step. Anything the fix buttons cannot solve
  sends them back to Goals, Steps or Tasks.
- **Some problems cannot be fixed here.** A past date has no fix button. A step without a date whose goal has no date
  has no fix button. These show as red rows with nothing to press.
- **Some missing dates are not shown.** A task or goal without a date is checked by other rules (R-03, R-02), so it
  never appears on the Dates step, though it blocks Check and add.
- **The button words are wrong for some problems.** For a step with no date, the button says "Bring it forward to
  {goal date}", though nothing is being brought forward.
- **The quick fix bunches work.** "Use the goal's date" puts every undated step on the goal's last day; a plan can end
  with ten steps due the same Friday.
- **No picture of when.** Conflicts are a list. The user never sees the plan's dates in order, or how steps and tasks
  sit inside their goal.
- **Small rough edges**: one fix at a time, no "fix all"; no undo, including when moving the dream's own date; a
  "Checking…" spinner after every change, and forever on a draft with no new items; saved items' dates cannot move and
  the line saying so is easy to miss.

V61 fixes these in three phases: **see every date** (a dated outline with all date problems in one place), **fill and
fix here** (inline dates, Fill missing dates with preview, fix all, right words, undo), then **dates that make sense**
(sensible spreading, waits-for order, a small timeline, phone, close-out).

---

## 3. Problem statement and business objectives

### 3.1 Problems (heuristic review, 13 Dec 2026)

| ID | Where | What happens today | Quality hurt |
| --- | --- | --- | --- |
| P-01 | Step | No date inputs; dates are set on Goals, Steps and Tasks only | F |
| P-02 | Fixes | PAST_DATE has no fix value; MISSING_DATE (step) has none when the goal has no date; such rows have no button | F, P |
| P-03 | Coverage | Task MISSING_DATE (R-03) and goal GOAL_NO_DATE (R-02) are not shown on the Dates step | E |
| P-04 | Words | MISSING_DATE's fix button reads "Bring it forward to {date}" | E |
| P-05 | Bunching | The only fill for a missing date is the parent's date, putting many items on one day | U |
| P-06 | Picture | A list of conflicts; no ordered view of goals, steps and tasks with their dates | E |
| P-07 | Batch | One fix per click; a moved parent creates new conflicts one level up, fixed one by one (DC-FR-43) | F |
| P-08 | Safety | No undo for a fix or for moving the dream's date (a saved field on the dream) | P |
| P-09 | Waiting | Each change saves and re-checks after one second; "Checking…" shows each time | P |
| P-10 | Empty | With no new items, the check is skipped and "Checking…" never ends | P |
| P-11 | Saved items | Saved goals and steps cannot move here; the explanation is a grey caption under one row | E |
| P-12 | Order | "Starts after" order is checked (BEFORE_WAITED_STEP) but not visible | E |
| P-13 | Words | "This step is dated in the past." with no suggestion; dates shown with year only for some items | P |
| P-14 | Stage | BRD 53 merged Dates into **When** with load and review rhythm; users number Dates as step 6 of its own | E |
| P-15 | Phone | Long list; two buttons per row wrap | E |

### 3.2 Business objectives

| ID | Objective | Measured by |
| --- | --- | --- |
| OBJ-01 | Every new item leaves Dates with a valid date | Must date items at Check and add (KPI-05) |
| OBJ-02 | Dates can be filled and fixed without leaving the step | Test task (KPI-01) |
| OBJ-03 | Filled dates are spread, not bunched on parent deadlines | Database check (KPI-06) |
| OBJ-04 | Users see and understand when things happen | Test question (KPI-02) |
| OBJ-05 | Fixing dates feels safe | SUS (KPI-04); undo used in tests |

---

## 4. Scope

### 4.1 In scope

- Step 6 of Build my plan (**Dates**): the dated outline of the draft (dream, goals, steps, tasks), inline date
  editing, all date problems (R-02 goal date, R-03 task date, R-04) in one place, plain problem words and fixes,
  Fill missing dates with preview, Fix all, undo, waits-for order, the dream's date, saved items as anchors, a small
  timeline, the checking state, phone and accessibility, English and Khmer.
- D-61-1 (Dates is its own step).

### 4.2 Out of scope

Removed under step 2 of the method (see §7.6):

- Weekly load and Spread the dates by hours (Schedule, step 7; its own BRD).
- Review rhythm (Schedule, step 7).
- Moving dates of items already in the plan (Timeline Move dates, BRD 49, does this after adding).
- Calendars, public holidays, working hours.
- Changing rule levels or adding date rules.

Unchanged: the server rule check is the gate (R-02, R-03, R-04 Must); only new parents and the dream's date can move
(DC-FR-42); add all or nothing with undo; D-23-3.

---

## 5. Stakeholders and user personas

### 5.1 Stakeholders

| Role | Interest | Named person |
| --- | --- | --- |
| Sponsor | Value of the product | To be named |
| Product owner | Decides D-61-1 and Fill rules | To be named (Q-61-1) |
| Design reviewer | Screens, accessibility, usability test | To be named |
| Khmer reviewer | Khmer dates and wording | To be named |
| Developer | Builds and tests | Dev |

### 5.2 Personas

| Persona | Goal | What V61 gives them |
| --- | --- | --- |
| **Left dates for later** | Date 30 items in a few minutes | Fill missing dates with a preview, then adjust a few |
| **Deadline-driven** | Fit everything before a fixed dream date | Dream date as the frame; conflicts fixed in one go |
| **Visual planner** | See the plan's shape in time | Dated outline and a small timeline per goal |
| **Careful** | Change dates without breaking anything | Preview, Fix all with a list of changes, Undo |
| **Returning planner** | Add to a plan with saved items | Saved items shown as fixed anchors, with why |

---

## 6. Current-state vs future-state journey

| Moment | Current state | Future state (V61) |
| --- | --- | --- |
| Arrive | One sentence, then conflicts | A summary line "{n} of {m} new items dated · {k} problems" and the **dated outline**: the dream (with its date), each goal, its steps in order, each step's tasks; one row each with title, date and state |
| Set a date | Not possible here | Each new item's date is editable in its row (date picker with quick picks: Same as parent, 1 week before parent, Today + 1 week, End of this month) |
| Problems | Conflict list (R-04 only) | Problems shown **on their rows** and counted in the summary: no date (goal, step, task), past date, after its parent, before the step it waits for. **Problems only** filter shows just those rows |
| Words | "Bring it forward to …" for everything | Words per problem: "No date yet" → **Use {date}** (a spread date, FR-61-07); "After its goal ({date})" → **Move to {date}** / **Move the goal to {date}**; "Date has passed" → **Move to today** / **Pick a date**; "Before '{step}' it waits for" → **Move to {date}** |
| Many problems | One click each | **Fix all ({k})**: a preview list "These {n} dates will change" (old → new), **Apply** and **Cancel**; Undo for 10 seconds after |
| Missing dates | Parent's date only | **Fill missing dates**: spreads undated items between their start (today, or the step they wait for) and their parent's date, in order, weighted by estimated hours where set; preview first |
| Dream date | Move the dream (no undo) | The dream's row shows its date with **Change**; moving it asks "Move your dream's date to {date}? This changes the dream itself." with Undo |
| Saved items | Grey caption | Saved goals and steps show a lock and "Already in your plan: this date stays" (tooltip); their children fit inside them |
| Order | Hidden | Steps show "after {step}" when they wait for one; the outline lists them in that order |
| Timeline | None | **Show as timeline** toggles a small bar view per goal: steps as bars ending on their date, tasks as dots, the dream's date as a line |
| Checking | "Checking…" after each change, forever when empty | Local checks update at once; the server check runs quietly ("Checked just now"); an empty draft shows "Nothing new to date. Next: schedule." |

---

## 7. Business requirements

The five-step method is applied to the step 6 UX: question, delete, simplify, accelerate, then automate.

### 7.1 Step 1 – Question every requirement

| ID | Requirement | Requested by | Why |
| --- | --- | --- | --- |
| BR-61-01 | Every change names the UX quality it serves (§1.1) | Product owner | Keeps the work about the user |
| BR-61-02 | No change alters R-02, R-03, R-04 levels, DC-FR-42 (only new parents and the dream move), AI rules or D-23-3 | Product owner | Trust |
| BR-61-03 | Step 6 is tested with five users before changes ship, and again after | Design reviewer | Measure first |
| BR-61-04 | Every date problem shown here can be fixed here | Planner | P-02 |
| BR-61-05 | Dates stays a step of its own (D-61-1) | Product owner (this request) | P-14 |

### 7.2 Step 2 – Delete

| ID | Requirement | Requested by | Why |
| --- | --- | --- | --- |
| BR-61-06 | Remove the need to leave the step to set or change a new item's date | Planner | P-01 |
| BR-61-07 | Remove the visible "Checking…" wait after each change | Design reviewer | P-09, P-10 |

### 7.3 Step 3 – Simplify

| ID | Requirement | Requested by | Why |
| --- | --- | --- | --- |
| BR-61-08 | All date problems (missing, past, after parent, before waited step) in one list with one set of words | Planner | P-03, P-04 |
| BR-61-09 | Problems sit on their rows in a dated outline | Planner | P-06 |

### 7.4 Step 4 – Accelerate

| ID | Requirement | Requested by | Why |
| --- | --- | --- | --- |
| BR-61-10 | Fill missing dates and Fix all, each with a preview | Planner | P-05, P-07 |
| BR-61-11 | Quick picks for common dates | Planner | P-01 |

### 7.5 Step 5 – Automate

| ID | Requirement | Requested by | Why |
| --- | --- | --- | --- |
| BR-61-12 | Filled dates are spread by order and hours, not set to the parent's date | Planner | P-05 |
| BR-61-13 | A fix that creates a new conflict one level up is solved in the same Fix all | Planner | P-07 |

### 7.6 The method applied to this BRD

Candidates questioned and **deleted** before drafting:

| Candidate | Why it was deleted | Can come back if |
| --- | --- | --- |
| Drag bars on the timeline to change dates | Hard on phones and for keyboard users; inline dates and Fix all cover it | Users ask for it after V61 |
| Public holidays and working hours | Needs a calendar source per country; Schedule handles weekly hours | Users in tests plan around holidays |
| AI suggests dates | Rules spread dates explainably; AI dates are a Must-check risk (R-07: dates are the user's) | – |
| Move saved items here | DC-FR-42; the Timeline's Move dates does it after adding | – |
| Start dates on every item | The plan uses due dates; "starts after" covers order | Users need start dates for the Timeline |
| A separate "conflicts" view | The outline with a Problems only filter is enough | – |

Kept, but **simplified**: four quick picks only; Fill uses one spreading rule (FR-61-07).

---

## 8. Functional requirements

| ID | Requirement | Serves | BR | Priority |
| --- | --- | --- | --- | --- |
| FR-61-01 | **D-61-1, a step of its own**: Build my plan's steps are Your dream, Inner blockers, Goals, Steps, Tasks, **Dates**, **Schedule and review**, Check and add (eight, as today). This withdraws BRD 53's **When** (FR-53-01, FR-53-14); BRD 53's other improvements stay. Stage values DATES and SCHEDULE and `?stage=DATES` keep working | E | 5 | Must |
| FR-61-02 | **Summary line**: "{n} of {m} new items dated · {k} problems" with **Problems only** (filter) and **Fix all ({k})**; announced when it changes | E | 8 | Must |
| FR-61-03 | **Dated outline**: the dream row (title, date), then each goal in order (BRD 58), its steps in order (BRD 59, with "after {step}"), each step's tasks in order (BRD 60). Each row: title, date (or "No date yet"), state (OK, problem words, or "Already in your plan"). Goals fold; a goal with problems opens by default | E | 9 | Must |
| FR-61-04 | **Inline dates**: each new item's date is a date field in its row; quick picks: **Same as {parent}**, **1 week before {parent}**, **In 1 week**, **End of this month** (each shown only when valid). Changes save to the draft at once | F | 6, 11 | Must |
| FR-61-05 | **All date problems here**: the outline shows, on their rows, goal without date (R-02 GOAL_NO_DATE), step without date (R-04 MISSING_DATE), task without date (R-03 MISSING_DATE), past date (R-04 PAST_DATE), after its parent (GOAL_AFTER_DREAM, AFTER_GOAL_DATE, TASK_AFTER_STEP), before the step it waits for (BEFORE_WAITED_STEP). Levels and rules unchanged; the step reads them from the server check and from the same local checks the page already runs | E | 8 | Must |
| FR-61-06 | **Plain words and a fix for every problem**: No date yet → **Use {date}** (the Fill date for that item); After its {parent} ({date}) → **Move to {date}** and, for a new parent or the dream, **Move the {parent} to {date}**; Date has passed → **Move to today** and **Pick a date**; Before '{step}' it waits for → **Move to {date}**. The "Bring it forward" wording is retired | E, F | 4, 8 | Must |
| FR-61-07 | **Fill missing dates**: for undated new items, in outline order: a goal takes the dream's date if set, else stays undated with "Set a date for this goal or the dream first"; steps of a goal are spread from today (or the date of the step they wait for) to the goal's date, each step's share in proportion to its estimated hours (equal when none), in order; tasks of a step are spread the same way within the step's window; no date falls before today or after its parent; saved items are anchors. A preview lists every date to be set; **Apply** sets them; Undo for 10 seconds | U, F | 10, 12 | Must |
| FR-61-08 | **Fix all**: computes fixes for every problem (using FR-61-06's first fix, and Fill for missing dates), repeating until no new conflict appears or ten passes, including parents moved one level up (BR-61-13); shows a preview "These {n} dates will change" with old → new per row and a note for any problem it could not fix (e.g. a saved goal's date has passed); **Apply** / **Cancel**; Undo | F, P | 10, 13 | Must |
| FR-61-09 | **Dream date**: the dream row has **Change**; moving the dream's date (a saved field) asks "Move your dream's date to {date}? This changes the dream itself, not only this plan." and offers Undo (restores the earlier date through the same endpoint) | P | – | Must |
| FR-61-10 | **Saved items as anchors**: saved goals and steps show a lock and "Already in your plan: this date stays here. Change it on the Timeline after adding." Their new children fit inside them; a problem only a saved item could solve says so and links to the Timeline (opens in a new tab) | E | 4 | Must |
| FR-61-11 | **Waits-for order**: steps that start after another show "after {step}" and appear after it in the outline; a loop (BRD 59 FR-59-03) shows here too | E | – | Must |
| FR-61-12 | **Show as timeline**: a toggle shows, per goal, a simple horizontal view: steps as bars from today (or their waited step) to their date, tasks as dots, the goal's date and the dream's date as lines, problems marked with text. Read-only; a bar or dot focuses its row. A table view of the same data for screen readers | E | 9 | Should |
| FR-61-13 | **Quiet checking**: local checks update rows at once; the server check runs after changes stop for one second and shows only "Checked just now" (or "Not checked: {reason} · Try again"); no spinner over the list. With no new items: "Nothing new to date. Next: schedule." and no check | P | 7 | Must |
| FR-61-14 | **Dates in the user's language**: every date shown with `formatDate` (day, month, year) in the user's language; relative hints ("in 3 weeks") under a changed date | P | – | Must |
| FR-61-15 | **Next**: with problems left, Next is allowed (BRD 53 no gate before Check and add) and says "{k} date problems left; you can fix them later." | E | – | Must |
| FR-61-16 | **API**: the draft check already returns every date issue with its key; the client groups them by item. A new server helper `POST /api/v1/ai/plan/dreams/{dreamId}/fill-dates` (next to `draft-check`; rules only, never AI) returns proposed dates for Fill and Fix all from the draft, so the page and the rules use the same logic; nothing is saved until Apply (draft update as today) | – | 12 | Must |
| FR-61-17 | **Phone (below 600 px)**: the outline as stacked rows; date picker as a bottom sheet with quick picks on top; Fix all preview full screen; timeline scrolls horizontally inside its own box only | E | 9 | Must |
| FR-61-18 | **Usability test**: `docs/UX_TEST_PLAN_STEP6.md`, five tasks (date a plan of 20 undated items; fix a step after its goal; fix a past date; move the dream's date and undo; say from the outline or timeline which step ends last), five users before (phase 1) and after (phase 3) | U | 3 | Must |
| FR-61-19 | Docs: `UAT_V61.md`, user guide (Build my plan, Dates), API (fill-dates), CHANGELOG (including the BRD 53 amendment), `km-review-v61.csv` | – | – | Must |

---

## 9. Non-functional requirements

| ID | Area | Requirement |
| --- | --- | --- |
| NFR-61-01 | Performance | Outline with 60 new and 40 saved items renders in under 400 ms; local checks under 50 ms; fill-dates answers in under 500 ms |
| NFR-61-02 | Accessibility | WCAG 2.2 AA in every interface style, light and dark, English and Khmer, at 360 px. The outline is a tree (`role="tree"`) or nested lists with headings; problems are text; the timeline has a table alternative; previews are tables with old and new columns |
| NFR-61-03 | Correctness | Fill and Fix all never produce a date before today, after its parent, or before a waited step; tests cover every rule and anchor case; the server rule check after Apply finds no date problem the preview said was fixed |
| NFR-61-04 | Trust | Nothing changes without a preview and Apply (except a single inline date the user sets); every batch has Undo |
| NFR-61-05 | Privacy and security | fill-dates is user-scoped (404 otherwise) and in the access sweep; no AI; D-23-3 |
| NFR-61-06 | Quality | `mvn verify` (line ≥ 94%, branch ≥ 75%), frontend tests with `--testTimeout=20000`, the SonarQube gate and the e2e suite (axe, phone) pass |

---

## 10. User stories and acceptance criteria

**US-61-01 – See every date** (Visual planner)

| ID | Given | When | Then |
| --- | --- | --- | --- |
| AC-61-01 | 3 goals, 12 steps, 15 tasks; 8 dated | I open Dates | "8 of 30 new items dated · 22 problems"; the outline lists all, in order, with problems on their rows |
| AC-61-02 | A task without a date | I look at its step | The task row says "No date yet" (it was never shown on Dates before) |
| AC-61-03 | A step that waits for "Search literature" | I look at it | "after Search literature", listed after it |
| AC-61-04 | I choose Show as timeline | – | Bars per step, dots per task, lines for goal and dream dates; a table alternative exists |

**US-61-02 – Fill and fix here** (Left dates for later, Careful)

| ID | Given | When | Then |
| --- | --- | --- | --- |
| AC-61-05 | 22 undated items, goal dates set | I choose Fill missing dates | A preview of 22 dates, spread in order, none on the same day as its goal unless the window is one day; Apply sets them; Undo shows |
| AC-61-06 | A step dated after its new goal | I read its row | "After its goal (14 Mar)" with Move to 14 Mar and Move the goal to {date} |
| AC-61-07 | A task dated last week | I read its row | "Date has passed" with Move to today and Pick a date |
| AC-61-08 | Five problems including one that moving a goal creates one level up | I choose Fix all and Apply | All are fixed in one go; the preview listed every change; Undo restores all |
| AC-61-09 | A new step under a saved goal whose date has passed | I choose Fix all | The preview says it cannot fix the saved goal and links to the Timeline |

**US-61-03 – The dream's date** (Deadline-driven)

| ID | Given | When | Then |
| --- | --- | --- | --- |
| AC-61-10 | Goals after the dream's date | I choose Move the dream to {date} | A confirm says it changes the dream itself; after it, Undo restores the old date |

**US-61-04 – Calm and clear** (All)

| ID | Given | When | Then |
| --- | --- | --- | --- |
| AC-61-11 | I change a date | – | The row updates at once; "Checked just now" appears after a second; no spinner over the list |
| AC-61-12 | A draft with no new items | I open Dates | "Nothing new to date. Next: schedule."; no endless Checking |
| AC-61-13 | Two problems left | I choose Next | Schedule opens; a line says 2 date problems are left |
| AC-61-14 | Khmer | I read dates | Day, month and year in Khmer |
| AC-61-15 | A 360 px screen | I set a date | A bottom sheet with quick picks; no sideways scroll outside the timeline box |

---

## 11. Success metrics / KPIs

Baselines from the phase 1 test and from totals a developer counts on the database (no plan text, D-23-3). Targets are
proposals (Q-61-7).

| ID | KPI | Source | Proposed target |
| --- | --- | --- | --- |
| KPI-01 | Test users who date a 20-item plan without leaving the Dates step | Usability test | 5 of 5 |
| KPI-02 | Test users who correctly name the last step to finish from the outline or timeline | Usability test | 5 of 5 |
| KPI-03 | Time to date a 20-item plan with no problems left | Usability test | Under 3 minutes for 4 of 5 users |
| KPI-04 | System Usability Scale (SUS) for step 6 | Usability test | 80 or more |
| KPI-05 | Date items (R-02 goal date, R-03 task date, R-04) at Check and add per plan | Database counts (rule runs) | 70% fewer than the baseline |
| KPI-06 | Added plans where more than 3 steps of a goal share the goal's own date | Database counts | 50% fewer than the baseline |
| KPI-07 | V61 UAT cases with a recorded result; Khmer strings reviewed | UAT, km-review file | 100% |

---

## 12. Assumptions, constraints, dependencies and risks

### 12.1 Assumptions

| ID | Assumption |
| --- | --- |
| A-01 | Users reach Dates as described in §1.2 |
| A-02 | The server can compute Fill and Fix all from the draft with the same date logic as the rules |
| A-03 | Estimated hours, where set, are a fair weight for spreading |

### 12.2 Constraints

- Rules and levels unchanged (BR-61-02); the server check remains the gate at Check and add.
- Saved items' dates never move here (DC-FR-42); the dream's date moves only with a confirm.
- No AI; no book text in the interface.

### 12.3 Dependencies

| ID | Dependency |
| --- | --- |
| DEP-01 | BRD 53, 57, 58, 59, 60 built (orders, waits-for, optional dates until here) |
| DEP-02 | Product owner agreement to D-61-1 (Q-61-2) before phase 1 |
| DEP-03 | Five test participants and a design reviewer, phases 1 and 3; Khmer reviewer |

### 12.4 Risks

| ID | Risk | Likelihood | Impact | Mitigation |
| --- | --- | --- | --- | --- |
| R-01 | Eight steps again after BRD 53 aimed at six | Medium | Low | Fast paths (BRD 57), steps that are empty say so and move on; Q-61-2 |
| R-02 | Fill produces dates users find unrealistic | Medium | Medium | Preview before Apply; Undo; Schedule (step 7) shows weekly load next |
| R-03 | Fix all moves many dates the user did not expect | Medium | Medium | Preview lists each change; nothing applies without Apply; Undo |
| R-04 | Client and server logic for dates drift | Low | Medium | Fill and Fix all computed by the server endpoint (FR-61-16); shared tests |
| R-05 | The timeline view becomes a second Timeline page | Low | Low | Read-only, per goal, no drag (§7.6) |

---

## 13. Open questions

| ID | Question | Proposed answer |
| --- | --- | --- |
| Q-61-1 | Who is the named product owner? | Needed before sign-off |
| Q-61-2 | Agree D-61-1: Dates and Schedule stay separate steps (eight steps), withdrawing BRD 53's When? | Yes |
| Q-61-3 | Should Fill spread on working days only? | Yes when the user's week is Monday to Friday (Q-55-3, Q-60-4) |
| Q-61-4 | Should Fill weight by estimated hours or spread evenly? | By hours where set, evenly otherwise |
| Q-61-5 | Should a goal without a date take the dream's date automatically in Fill? | Yes, shown in the preview |
| Q-61-6 | Should the Dates timeline reuse the Timeline page's bar component (BRD 49)? | Yes, read-only |
| Q-61-7 | Are the KPI targets in §11 acceptable? | Confirm after the phase 1 baseline |

---

## Implementation phases

Each phase builds backend and frontend together.

| Phase | Content | Why this order |
| --- | --- | --- |
| 1 | Usability test on today's Dates (FR-61-18); D-61-1 (FR-61-01); summary, dated outline, inline dates, all date problems, plain words and fixes (FR-61-02 to 06); quiet checking, dates in the user's language, Next (FR-61-13 to 15) | Baseline, then see and fix every date here |
| 2 | Fill missing dates and Fix all with the fill-dates endpoint (FR-61-07, 08, 16); dream date with undo, saved anchors, waits-for order (FR-61-09 to 11) | Fill and fix many at once, safely |
| 3 | Show as timeline (FR-61-12); phone (FR-61-17); second test; UAT, Khmer, docs, CHANGELOG (FR-61-18, 19) | Dates that make sense, then measure and release |

## Sign-off

| Role | Name | Date | Signature |
| --- | --- | --- | --- |
| Sponsor | | | |
| Product owner | | | |
| Design reviewer | | | |
| Khmer reviewer | | | |
