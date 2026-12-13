# BRD – Build my plan: from dream to a plan you trust, without the wall of forms (user experience)

Dec 13, 2026

## 1. Document control

| Item | Value |
| --- | --- |
| Document | Business Requirements Document (BRD) – **Build my plan** user experience |
| Version | 53.0.0 – Draft |
| Date | 13 Dec 2026 |
| Author | BA (drafted with Claude Code) |
| Requested by | Product owner – **name to be filled in** (Q-53-1) |
| Parent documents | BRD 11 (Build my plan, PB-FR-01 to PB-FR-32, PB-NFR-03 AI session limit), BRD 31 (ten-stage guide, rules R-01 to R-08, DC-FR-26 approve suggestions, DC-FR-35 helpers with steps, DC-FR-42 dream date), BRD 34 (inner blockers), BRD 35 (Plan checklist, D-35-2, D-35-5), BRD 36 (no gap suggestions on the six chains), BRD 38 (helpers), BRD 9 (AI consent and allowance), BRD 23 (D-23-3) |
| Approvers | Sponsor, Product owner, Design reviewer, Khmer reviewer |

| Version | Change | Author |
| --- | --- | --- |
| 53.0.0 | First draft. Build my plan has grown to eight stages with AI suggestions, a draft saved on the server, a rule check (R-01 to R-08) and add-all-at-once with undo. V53 improves the whole experience of building a plan: knowing where you are and what is left, working through one goal at a time, short step forms, fixing problems where they are, and a clear finish. It changes no plan rule, no save-gate rule, no AI rule and no privacy rule | BA |

### 1.1 What "user experience" means here

User experience (UX) is the whole experience a person has when they turn a dream into a plan in Build my plan: how
easy it is, how efficient and pleasant it feels, and whether the plan they leave with is one they will actually follow.
Each requirement names the quality it serves:

| Quality | Question it answers | Code |
| --- | --- | --- |
| **Easy** | Does the user know where they are, what is left, and why something is asked? | E |
| **Efficient** | How many fields, scrolls and stage switches to get from dream to an added plan? | F |
| **Pleasant** | Does it feel guided and safe (nothing lost, nothing scary), not like a tax form? | P |
| **Useful** | Is the added plan complete, realistic and the user's own? | U |

### 1.2 Evidence and assumptions

No usage data exists. This BRD rests on:

- **A heuristic review as built** (13 Dec 2026): `PlanBuilderPage.tsx`, the stage components in
  `components/plan-builder/` (Clarify, Inner, Goals, Steps, Helpers, Tasks, Dates, Schedule, Review),
  `draftModel.ts` (`STAGES`, `readiness`, suggestion defaults), `parts.tsx` (`ItemCard`) and the plan assistant.
  Each problem in §3.1 points at what the screens do today.
- **No invented numbers.** Targets in §11 are proposals to confirm after a baseline test (Q-53-7).

Assumption A-01: the main user builds a plan for one dream at a time, with 2 to 5 goals, 3 to 8 steps a goal and a few
complex steps; about half use AI suggestions; many finish over two or more sittings.

---

## 2. Executive summary

Build my plan is the heart of the method: dream → goals → steps → tasks, with helpers, dates and a review rhythm. The
engine is strong: a draft saved on the server and picked up on any device, AI suggestions that the user approves,
date and load checks, eight plan rules before saving, and one Add plan with undo. Using it is harder than it needs to be:

- **Eight stages, unclear names.** Clarify, Inner blockers, Goals, "Steps, gaps and helpers", Tasks, Dates, "Schedule
  and review", "Check and add". "Schedule and review" and "Check and add" sound alike; the stepper needs 640 px, so on a
  phone it scrolls sideways; a stage is marked done when it has **new items**, not when it is complete.
- **No sense of how far there is to go.** "{n} new item(s) · {n} need attention" counts problems but does not say
  where they are or let the user jump to them.
- **Steps is a wall of forms.** Every goal's steps on one page, each step with up to nine fields (title, owner, date,
  priority, hours, starts after, complex, resources and people, kind of gap), then helpers and risks below them all.
- **Problems appear before their stage.** A step needs a date on the Steps stage, so the problem count grows before
  the user reaches Dates. AI-suggested steps and tasks arrive **without an owner**, so each one adds a red error.
- **The finish is heavy.** Check and add lists R-01 to R-08 with "Must fix" and "Can accept", AI fixes, and
  "I understand" ticks; the fix links send the user to a stage, not to the item.
- **Small rough edges**: a failed draft save says "try again" without a button; leaving the page gives no warning while
  a save is pending; "Discard draft" sits in the page header at the same weight as nothing else; the AI session limit
  (15 requests) shows as a count with no meaning; after Add plan, the next steps (vision map, checklist, outreach) are
  links inside a green notice.

V53 fixes these in three phases: **a clear path** (stages, progress, problems list), **lighter building** (one goal
at a time, short step forms, sensible defaults), then **a confident finish** (check and add, after adding, phone,
accessibility, close-out).

---

## 3. Problem statement and business objectives

### 3.1 Problems (heuristic review, 13 Dec 2026)

| ID | Where | What happens today | Quality hurt |
| --- | --- | --- | --- |
| P-01 | Stepper | Eight stages; "Schedule and review" and "Check and add" are easily confused; "Steps, gaps and helpers" is long | E |
| P-02 | Stepper | Marked done when a stage has new items, not when it is complete; an untouched stage looks unfinished even when nothing is needed | E |
| P-03 | Stepper | `minWidth: 640`, so on a phone it scrolls sideways and the current stage can be off screen | E |
| P-04 | Status line | "{n} need attention" with no list and no link to the problem | E, F |
| P-05 | Steps | All goals' steps on one page, then helpers and risks for all steps below | F |
| P-06 | Steps | Up to nine fields per step, all open; "Kind of gap" and "Starts after" shown even for simple steps | F, P |
| P-07 | Steps | A step needs a date here, before the Dates stage, so errors pile up early | P |
| P-08 | Suggestions | AI-suggested steps and tasks have an empty owner (`suggestion.owner ?? ''`); each is a red "needs an owner" until filled by hand. Hand-made items default to "Me" | F, P |
| P-09 | Goals | Each suggested goal needs "I have read this goal and it is right for me" ticked (R-07); for five goals that is five ticks with long labels, and no "Approve all" | F |
| P-10 | Existing plan | Goals and steps already in the plan sit among new ones in grey; with a large plan the draft is hard to scan | E |
| P-11 | Check and add | R-01 to R-08 as rows with Must fix / Can accept chips, AI fixes and "I understand" ticks; "Go to {stage}" opens the stage, not the item | E, F |
| P-12 | Save | "Could not save the draft. Your changes are still here; try again." with no Try again button; no warning on leaving while a save is pending | P |
| P-13 | Header | "Discard draft" is the only header action, next to the title; one click away from losing a long draft (it does confirm) | P |
| P-14 | AI | "{used} of {limit} AI requests used in this session" gives no sense of what one request is or what happens at the limit until it is reached | E |
| P-15 | AI | Two ways to get AI help on each stage: the stage's own Suggest buttons and **Help with this section**; the difference is not said | E |
| P-16 | After adding | Success notice with Undo and two inline links; the outreach card for new contacts appears above the empty draft; the stage stays where it was | U |
| P-17 | Inner blockers | A whole stage between Clarify and Goals, even for a user who took the check last week; Skip is easy to miss | F |
| P-18 | Phone | Two-column field grids, long step cards, the stepper scroll, Back / Next at the bottom of very long stages | E, F |

### 3.2 Business objectives

| ID | Objective | Measured by |
| --- | --- | --- |
| OBJ-01 | A first plan (2 goals, 6 steps) can be built and added in one sitting | Test time (KPI-01) |
| OBJ-02 | The user always knows where they are and what is left | Test question (KPI-02) |
| OBJ-03 | Fewer drafts are abandoned | Database counts (KPI-05) |
| OBJ-04 | Added plans are complete enough to follow | Plan checklist items open a week after adding (KPI-06) |
| OBJ-05 | Building a plan feels guided and safe | SUS (KPI-04); lost work in tests (KPI-03) |

---

## 4. Scope

### 4.1 In scope

- The Build my plan page (`/dreams/:dreamId/build`): stages and their names, progress, problems list, every stage's
  layout, defaults for suggested items, approve suggestions, the AI session notice, saving and leaving, Check and add,
  what happens after Add plan, Discard and Undo, phone and accessibility, English and Khmer wording.
- Small API changes the above need (§8, FR-53-20).

### 4.2 Out of scope

Removed under step 2 (see §7.6):

- New plan rules, or changing R-01 to R-08 and their Must / Should levels.
- Building plans for several dreams at once.
- Templates of ready-made plans.
- Editing the saved plan inside Build my plan (the vision map and record drawer do this).
- A drag-and-drop canvas or mind-map view.

Unchanged: the draft lives on the server and nothing becomes plan data until Add plan (PB-FR-31); add all or nothing
with undo (PB-FR-32); AI never saves on its own (AI-FR-04); approve suggestions (R-07); the AI session limit
(PB-NFR-03); inner blockers are about the person, gaps go on steps (BRD 34, 36); D-23-3.

---

## 5. Stakeholders and user personas

### 5.1 Stakeholders

| Role | Interest | Named person |
| --- | --- | --- |
| Sponsor | Value of the product | To be named |
| Product owner | Decides scope | To be named (Q-53-1) |
| Design reviewer | Screens, accessibility, usability test | To be named |
| Khmer reviewer | Khmer wording, stage names | To be named |
| Developer | Builds and tests | Dev |

### 5.2 Personas

| Persona | Goal | What V53 gives them |
| --- | --- | --- |
| **First-time planner** | Turn one dream into a first plan without getting lost | Six clearly named stages, a progress line, one goal at a time, short forms |
| **AI-assisted planner** | Use suggestions, keep control | Suggestions arrive complete (owner "Me"), Approve all with a review, one place for AI help |
| **Returning planner** | Add a new goal to an existing plan | Existing plan folded away; start at the stage they need |
| **Phone planner** | Build in small sittings | No sideways scroll, sticky Next, safe saving |
| **Coach** | Unchanged | Still sees only what participants share (D-6) |

---

## 6. Current-state vs future-state journey

| Moment | Current state | Future state (V53) |
| --- | --- | --- |
| Open | Stepper of eight; status line | Header: dream title, a **progress line** ("Stage 3 of 6 · Steps · 4 things to fix") and the save state. Stepper of **six** stages that fits 360 px (numbers with the current name on a phone) |
| Stages | Clarify · Inner blockers · Goals · Steps, gaps and helpers · Tasks · Dates · Schedule and review · Check and add | **1 Your dream** (Clarify, with inner blockers as a short panel) · **2 Goals** · **3 Steps** (with helpers and risks per step) · **4 Tasks** · **5 When** (dates, load, review rhythm) · **6 Check and add** |
| Stage marks | Done = has new items | Each stage shows **Done**, **To do** or **{n} to fix**, from the same rules the check uses; "Nothing needed" counts as done |
| Problems | "{n} need attention" | **{n} to fix** opens a **Things to fix** panel: each problem in words, grouped by stage, with **Show me**, which opens the stage and scrolls to and focuses the field |
| Inner blockers | A full stage | A panel at the end of Your dream: last check date and blockers, **Take the 2-minute check** or **Not now**; a fresh check (under three months) shows as one line |
| Goals | Long tick label per goal | Each suggested goal shows **Approve** / **Edit** / **Remove**; **Approve all ({n})** after the user has scrolled through them; approved goals fold to one line |
| Steps | Every goal's steps on one page, nine fields each | **One goal at a time** with a goal switcher ("Goal 2 of 4 · 3 steps"); each step shows **title, owner, date** and **Needs several tasks**; **More details** opens priority, hours, starts after, resources and kind of gap. Helpers and risks show under the step they belong to |
| Dates in Steps | Required at once | Optional in Steps; a missing date becomes a problem only from the When stage on, and Suggest dates fills them there |
| Suggested items | Owner empty, red error each | Owner **Me** (as for hand-made items) unless the suggestion names someone; nothing is red until the user has passed the stage |
| Existing plan | Grey items mixed in | **Already in your plan ({n})** folded at the top of each goal; open to see them |
| AI help | Suggest buttons and Help with this section | Suggest buttons do one job (fill this stage); **Ask the assistant** is a side panel for questions. The AI line reads "AI suggestions left in this draft: 9 of 15" with a tooltip on what counts |
| Check and add | R-01 to R-08 list | A summary first ("Ready to add: 3 goals, 14 steps, 6 tasks, 2 helpers"), then **Must fix** (with Show me), **Worth a look** (Should, with Accept), then **Add plan**. The rule numbers are kept in a details line |
| Save | Error text only | "Not saved. **Try again**"; leaving with a pending or failed save asks first |
| Discard | Header button | In a **⋯** menu; the confirm names what is lost ("3 goals and 14 steps you have not added") |
| After adding | Notice with links | A **Plan added** screen: what was added, **Undo** (for this visit), and three next steps: **See it on the vision map**, **Open the plan checklist**, **Write to new contacts ({n})** (when helpers were added as new contacts). **Build more** returns to an empty draft at Goals |

---

## 7. Business requirements

The five-step method is applied to the Build my plan UX: question, delete, simplify, accelerate, then automate.

### 7.1 Step 1 – Question every requirement

| ID | Requirement | Requested by | Why |
| --- | --- | --- | --- |
| BR-53-01 | Every change names the UX quality it serves (§1.1) | Product owner | Keeps the work about the user |
| BR-53-02 | No change alters the plan rules, the save gate (R-01 to R-08), add-all-or-nothing, undo, AI rules or D-23-3 | Product owner | Trust in the plan |
| BR-53-03 | Today's builder is tested with five users before changes ship, and again after | Design reviewer | Measure first |
| BR-53-04 | Each field asked of the user is needed by a rule, a later stage, or the user's own wish | Design reviewer | P-06 |

### 7.2 Step 2 – Delete

| ID | Requirement | Requested by | Why |
| --- | --- | --- | --- |
| BR-53-05 | Remove Inner blockers and Schedule and review as separate stages (their content moves, nothing is lost) | Design reviewer | P-01, P-17 |
| BR-53-06 | Remove early errors: no problem shows for a stage the user has not reached | Planner | P-07, P-08 |
| BR-53-07 | Remove the long approve label in favour of an Approve button | Planner | P-09 |

### 7.3 Step 3 – Simplify

| ID | Requirement | Requested by | Why |
| --- | --- | --- | --- |
| BR-53-08 | Six stages with plain names and true done marks | Planner | P-01, P-02 |
| BR-53-09 | One goal at a time in Steps and Tasks; short step forms | Planner | P-05, P-06 |
| BR-53-10 | One list of things to fix, each linked to its field | Planner | P-04, P-11 |
| BR-53-11 | One clear role for each AI control | Design reviewer | P-15 |

### 7.4 Step 4 – Accelerate

| ID | Requirement | Requested by | Why |
| --- | --- | --- | --- |
| BR-53-12 | Suggested items arrive complete enough to keep (owner, priority) | Planner | P-08 |
| BR-53-13 | Approve all, after review | Planner | P-09 |
| BR-53-14 | After Add plan, the next useful actions are one tap away | Planner | P-16 |

### 7.5 Step 5 – Automate

| ID | Requirement | Requested by | Why |
| --- | --- | --- | --- |
| BR-53-15 | Stage marks and the fix list are computed from the existing rules, not kept by hand | Planner | P-02, P-04 |

### 7.6 The method applied to this BRD

Candidates questioned and **deleted** before drafting:

| Candidate | Why it was deleted | Can come back if |
| --- | --- | --- |
| Plan templates ("Run a marathon") | Content to write and keep; the dream coach and suggestions cover the need | Many users start from the same dreams |
| A mind-map canvas | A second way to edit the same plan; the vision map tree shows structure | Users ask to see the draft as a tree (see Q-53-4) |
| Several dreams in one draft | Drafts, rules and undo are per dream | Users plan linked dreams together |
| Change R-01 to R-08 | Rules are right; how they are shown is the problem | A rule is found to block good plans |
| A "quick mode" skipping stages | Stages can already be skipped; one path is easier to learn | First-time users still take too long after V53 |
| Keep Undo for days | Undo archives what was added; later changes belong to the vision map | – |

Kept, but **simplified**: inner blockers stay (BRD 34) as a panel; review rhythm stays as part of **When**.

---

## 8. Functional requirements

| ID | Requirement | Serves | BR | Priority |
| --- | --- | --- | --- | --- |
| FR-53-01 | **Six stages**: Your dream, Goals, Steps, Tasks, When, Check and add. Old draft stages map as: CLARIFY and INNER → Your dream; GOALS → Goals; STEPS → Steps; TASKS → Tasks; DATES and SCHEDULE → When; REVIEW → Check and add. Saved drafts and `?stage=` links from the Plan checklist (D-35-5) still open the right stage | E | 5, 8 | Must |
| FR-53-02 | **Stage marks**: each stage shows Done, To do or "{n} to fix", from `readiness` and the last rule check; a stage with nothing needed (e.g. Tasks with no complex step) shows Done with "Nothing needed" | E | 8, 15 | Must |
| FR-53-03 | **Stepper on a phone**: below 600 px the stepper shows numbered dots and the current stage's name, no sideways scroll; tapping a dot opens that stage | E | 8 | Must |
| FR-53-04 | **Progress line**: "Stage {n} of 6 · {name} · {n} to fix" (or "Nothing to fix"), the save state and, when AI is on, "AI suggestions left in this draft: {left} of {limit}" with a tooltip ("Each Suggest, Another option or Fix with AI uses one. When none are left, keep building with the questions; adding the plan starts a new draft.") | E | 10, 11 | Must |
| FR-53-05 | **Things to fix**: "{n} to fix" opens a panel listing each problem in words, grouped by stage, errors before warnings. **Show me** opens the stage (and goal), scrolls to the item and focuses the field. The panel updates as problems are fixed | E, F | 10 | Must |
| FR-53-06 | **No early errors**: a problem shows (in marks, the line and the panel) only for stages the user has opened or passed; Check and add shows all | P | 6 | Must |
| FR-53-07 | **Your dream**: clarify as today; inner blockers become a panel at the end: a recent check (under three months) shows as one line with its blockers and **Open**; otherwise **Take the 2-minute check** or **Not now** (Skip for now unchanged in meaning) | F | 5 | Must |
| FR-53-08 | **Approve suggestions**: each suggested goal, step and task shows **Approve**, **Edit** and **Remove**; Edit counts as approval once saved (R-07 unchanged). **Approve all ({n})** appears when the user has scrolled past the last suggestion in the list, and asks "Approve {n} suggestions as they are?" Approved items fold to one line with Edit | F | 7, 13 | Must |
| FR-53-09 | **Defaults for suggestions**: AI-suggested steps and tasks take owner **Me** and priority Medium unless the suggestion names an owner or priority | F | 12 | Must |
| FR-53-10 | **One goal at a time**: Steps and Tasks show one goal, with a goal switcher ("Goal 2 of 4 · {n} steps", each goal with its own mark) and **Next goal**; "Suggest steps for all {n} goals without steps" stays, on the switcher | F | 9 | Must |
| FR-53-11 | **Short step form**: title, owner, date (optional here) and **Needs several tasks**; **More details** opens priority, estimated hours, starts after, resources and people, and kind of gap. A step with any of these filled shows a summary line ("High · 4 h · after Search literature") | F, P | 4, 9 | Must |
| FR-53-12 | **Helpers and risks per step**: each step lists its helpers and risks under **More details → Who or what helps**, with **Add a helper** and **Add a risk**; a risk can still create a new step. A list of all helpers and risks for the dream stays as a collapsed summary at the end of Steps | F, E | 9 | Must |
| FR-53-13 | **Existing plan folded**: goals, steps and tasks already in the plan show as "Already in your plan ({n})", folded, at the top of each goal | E | 9 | Must |
| FR-53-14 | **When**: dates (with Suggest dates and the date conflict fixes as today), then the week load and Spread the dates, then the review rhythm, as three sections on one stage | F | 5 | Must |
| FR-53-15 | **AI controls**: Suggest buttons fill this stage; **Ask the assistant** (renamed from Help with this section) opens the plan assistant as a side panel (full screen on a phone). Each says what it does in one line under it | E | 11 | Must |
| FR-53-16 | **Check and add**: (a) summary of what will be added; (b) **Must fix** with Show me; (c) **Worth a look** (Should) with Accept per item or Accept all; (d) advice (Info) folded; (e) **Add plan** with "Everything is added together, or nothing is. You can undo right after." The rule names and numbers stay in each item's details | E, F | 10 | Must |
| FR-53-17 | **Safe saving**: "Saving…", "Saved {time}", or "Not saved. **Try again**" (a button). Leaving the page or closing the tab with a pending or failed save asks first | P | 10 | Must |
| FR-53-18 | **Discard**: moves to a **⋯** menu; the confirm says what is lost in numbers ("{g} goals, {s} steps and {t} tasks you have not added. Your saved plan is not changed.") | P | 10 | Must |
| FR-53-19 | **Plan added**: after Add plan, the stage area shows what was added (counts and names of goals), **Undo** (available until the user leaves the page, as today), and next steps: See it on the vision map, Open the plan checklist, Write to new contacts ({n}) (opens the existing outreach drafts), **Build more** (empty draft at Goals) | U | 14 | Must |
| FR-53-20 | **API**: draft stage values accept the six new names and still read the old eight (mapped by FR-53-01); suggestion endpoints return owner and priority filled per FR-53-09; no change to the add, undo or rule-check contracts | – | 12 | Must |
| FR-53-21 | **Phone (below 600 px)**: one column; Back / Next stay visible at the bottom of the screen; step cards show the short form; panels (Things to fix, assistant) open full screen | E, F | 9 | Must |
| FR-53-22 | **Usability test**: `docs/UX_TEST_PLAN_BUILDER.md`, five tasks (build a plan for a given dream with 2 goals and 6 steps, with or without AI; find and fix a problem; approve suggested steps; add the plan and open the checklist; come back on a phone and finish), five users before (phase 1) and after (phase 3) | U | 3 | Must |
| FR-53-23 | Docs: `UAT_V53.md`, user guide (Build my plan), API (stage names), CHANGELOG, `km-review-v53.csv` | – | – | Must |

---

## 9. Non-functional requirements

| ID | Area | Requirement |
| --- | --- | --- |
| NFR-53-01 | Performance | A draft with 5 goals, 40 steps and 60 tasks opens in under 1.5 s; switching goal or stage in under 200 ms; the fix list updates in under 200 ms after an edit |
| NFR-53-02 | Accessibility | WCAG 2.2 AA in every interface style, light and dark, English and Khmer, at 360 px. The stepper is a list of links with the current one marked; Show me moves focus to the field; save state and "Approve all" results are announced; folded sections use disclosure buttons |
| NFR-53-03 | Compatibility | Drafts saved before V53 open with all their content; Plan checklist links keep working |
| NFR-53-04 | Trust | The rules and save gate run on the server as today; hiding early problems changes only what is shown, never what Add plan checks |
| NFR-53-05 | Privacy | No new data leaves the user's account; AI requests unchanged (consent, allowance, BRD 9); admins never see plan data (D-23-3) |
| NFR-53-06 | Quality | `mvn verify` (line ≥ 94%, branch ≥ 75%), frontend tests with `--testTimeout=20000`, the SonarQube gate and the e2e suite (axe, phone) pass |

---

## 10. User stories and acceptance criteria

**US-53-01 – Know where I am** (First-time planner)

| ID | Given | When | Then |
| --- | --- | --- | --- |
| AC-53-01 | A new draft | I open Build my plan | Six stages; the progress line "Stage 1 of 6 · Your dream · Nothing to fix" |
| AC-53-02 | Goals done, one step without an owner | I look at the stepper | Goals shows Done; Steps shows "1 to fix" |
| AC-53-03 | That problem | I open Things to fix and choose Show me | Steps opens on the right goal; the owner field of that step has focus |
| AC-53-04 | A draft saved before V53 at stage SCHEDULE | I open it | It opens at When with all content |
| AC-53-05 | A Plan checklist link with `?stage=INNER` | I follow it | Your dream opens at the inner blockers panel |

**US-53-02 – Build with less effort** (AI-assisted planner)

| ID | Given | When | Then |
| --- | --- | --- | --- |
| AC-53-06 | I ask for steps for a goal | They arrive | Each has owner Me and priority Medium; no red errors |
| AC-53-07 | Five suggested goals | I scroll past the last and choose Approve all | A confirm, then all five approved and folded |
| AC-53-08 | A step | I look at it | Title, owner, date and Needs several tasks; More details holds the rest |
| AC-53-09 | Four goals | I open Steps | Only goal 1's steps, with the switcher "Goal 1 of 4" |
| AC-53-10 | A step without a date | I am on Steps | No problem shows for the date; on When it does, and Suggest dates can fill it |

**US-53-03 – Add with confidence** (All)

| ID | Given | When | Then |
| --- | --- | --- | --- |
| AC-53-11 | One Must fix and two Should items | I open Check and add | The summary, Must fix with Show me, Worth a look with Accept; Add plan stays off until Must fix is clear |
| AC-53-12 | I add the plan | – | Plan added shows counts, Undo and the next steps; Write to new contacts shows when new contacts were made |
| AC-53-13 | Plan added | I choose Build more | An empty draft at Goals |

**US-53-04 – Never lose work** (Phone planner)

| ID | Given | When | Then |
| --- | --- | --- | --- |
| AC-53-14 | The network fails | A save runs | "Not saved. Try again"; pressing it saves |
| AC-53-15 | A pending save | I go back in the browser | I am asked first |
| AC-53-16 | A draft with 3 goals and 14 steps | I choose ⋯ → Discard draft | The confirm names 3 goals and 14 steps |
| AC-53-17 | A 360 px screen | I build a plan | No sideways scroll; Back / Next always visible; panels full screen |

---

## 11. Success metrics / KPIs

Baselines from the phase 1 test and from totals a developer counts on the database (no plan text, D-23-3). Targets are
proposals (Q-53-7).

| ID | KPI | Source | Proposed target |
| --- | --- | --- | --- |
| KPI-01 | Time to build and add a plan with 2 goals and 6 steps | Usability test | Under 15 minutes for 4 of 5 users (with AI), under 25 (without) |
| KPI-02 | Test users who say correctly which stage they are in and what is left | Usability test | 5 of 5 |
| KPI-03 | Test users who lose typed work | Usability test | 0 |
| KPI-04 | System Usability Scale (SUS) for Build my plan | Usability test | 75 or more |
| KPI-05 | Drafts with new items not added and untouched for 14 days | Database counts | 30% fewer than the baseline after 8 weeks |
| KPI-06 | Plan checklist items open one week after Add plan | Database counts | 25% fewer than the baseline |
| KPI-07 | V53 UAT cases with a recorded result; Khmer strings reviewed | UAT, km-review file | 100% |

---

## 12. Assumptions, constraints, dependencies and risks

### 12.1 Assumptions

| ID | Assumption |
| --- | --- |
| A-01 | Users build plans as described in §1.2 |
| A-02 | The stage enum can take new values with a mapping for old drafts, with no data migration of draft content |
| A-03 | `readiness` and the rule check already hold everything the marks and fix list need |

### 12.2 Constraints

- Rules, save gate, add and undo, AI rules unchanged (BR-53-02).
- Inner blockers stay about the person; gaps stay on steps (BRD 34, 36).
- No book text in the interface.

### 12.3 Dependencies

| ID | Dependency |
| --- | --- |
| DEP-01 | BRD 31 rules and BRD 35 Plan checklist links (built) |
| DEP-02 | Five test participants and a design reviewer, phases 1 and 3 |
| DEP-03 | Khmer reviewer, including the six stage names |

### 12.4 Risks

| ID | Risk | Likelihood | Impact | Mitigation |
| --- | --- | --- | --- | --- |
| R-01 | Approve all lets users accept suggestions without reading them (weakens R-07) | Medium | Medium | Shown only after scrolling past the last suggestion; a confirm names the count; Q-53-3 |
| R-02 | Owner "Me" on suggestions hides that someone else should own a step | Low | Low | Owner stays visible on the short form |
| R-03 | One goal at a time hides how steps across goals relate | Medium | Low | The switcher shows each goal's mark and count; the vision map shows the whole |
| R-04 | Merging stages breaks old links or drafts | Low | Medium | Mapping in FR-53-01, tests for each old stage (AC-53-04, 05) |
| R-05 | Hiding early problems surprises users at Check and add | Medium | Low | Stage marks show "{n} to fix" once a stage is opened |

---

## 13. Open questions

| ID | Question | Proposed answer |
| --- | --- | --- |
| Q-53-1 | Who is the named product owner? | Needed before sign-off |
| Q-53-2 | Is merging Inner blockers into Your dream acceptable under BRD 34? | Yes, as a panel with the same content |
| Q-53-3 | Does Approve all meet R-07 ("confirmed by you")? | Yes, with the scroll and confirm rules in FR-53-08 |
| Q-53-4 | Should Check and add also show the draft as a tree? | Not in V53 |
| Q-53-5 | Should the date on a step be optional until When? | Yes |
| Q-53-6 | Should Undo stay available on a later visit? | No, as today |
| Q-53-7 | Are the KPI targets in §11 acceptable? | Confirm after the phase 1 baseline |

---

## Implementation phases

Each phase builds backend and frontend together.

| Phase | Content | Why this order |
| --- | --- | --- |
| 1 | Usability test on today's builder (FR-53-22); six stages with mapping, marks, phone stepper, progress line, Things to fix, no early errors (FR-53-01 to 06); safe saving, discard (FR-53-17, 18); API stage names (FR-53-20) | Baseline, then a clear path |
| 2 | Your dream panel (FR-53-07); approve suggestions, defaults (FR-53-08, 09); one goal at a time, short step form, helpers per step, existing plan folded (FR-53-10 to 13); When (FR-53-14); AI controls (FR-53-15) | Lighter building |
| 3 | Check and add, Plan added (FR-53-16, 19); phone (FR-53-21); second test; UAT, Khmer, user guide, API, CHANGELOG (FR-53-22, 23) | A confident finish, then measure and release |

## Sign-off

| Role | Name | Date | Signature |
| --- | --- | --- | --- |
| Sponsor | | | |
| Product owner | | | |
| Design reviewer | | | |
| Khmer reviewer | | | |
