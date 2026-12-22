# Business Requirements Document

> **Document note:** BRD **V76.0.0** for the Vision Mapping Management System (VMS). It adds to the consolidated
> baseline, [BRD_VisionMappingManagementSystem_v70.0.0.md](BRD_VisionMappingManagementSystem_v70.0.0.md), and to
> V71.0.0 to V75.0.0. Everything in those documents stays in force unless a requirement below changes it.
>
> **Source:** the five unbuilt step drafts BRD 59 to BRD 63 (13 Dec 2026, in git history at commit `7176da6`,
> files `docs/VMS_BRD_V59.0.0.md` to `docs/VMS_BRD_V63.0.0.md`), checked again against the code on `main` (commit
> `7aeedb2`, 20 Dec 2026). Parts of those drafts are already built by BRD 53 (seven-step builder, Add plan name,
> per-item Accept in the page, Suggest dates); Section 2 lists what the code does now, so this document asks only for
> what is still missing. The IDs of BRD 59 to 63 (FR-59-xx to FR-63-xx, D-59-x to D-63-x) are retired; where an idea
> carries over, its old ID is named in brackets. Statements not found in the code are marked **Assumption**; missing
> facts are marked `[TBC]`.
>
> **Document ID:** BRD_VisionMappingManagementSystem_v76.0.0 · **Status:** Decisions accepted
> (22 Dec 2026), all five phases built (22 Dec 2026); UAT, usability round and Khmer review not run yet · **Date:** 20 Dec 2026

---

## 1. Executive Summary

Build my plan turns a dream into a plan in seven steps: Your dream, Inner blockers, Goals, Steps, Tasks, When, and
Check and add. Steps 1 to 3 were reworked in V56 to V58. Steps 4 to 7 still work as they did in V31 and V53, and they
let plans through that are hard to carry out:

- **A gap on a step leads nowhere.** "Kind of gap" is saved on the step only. It never becomes an obstacle, gets no
  helper, and never shows on Today's Stuck group or in Get help.
- **Help can only be a person.** Builder helpers become partners. The Helper library from V38 (books, courses, tools,
  funds) is not offered, and AI resource ideas are lost when the user leaves the step.
- **Tasks are slow to enter and can be planned as Blocked** with no obstacle, and nothing
  compares task hours with the step.
- **Dates and load are guesses.** Suggest dates spreads evenly with no preview or Undo and ignores hours and the new
  start dates (V72.1). The weekly load counts all of an item's hours in the week it is due.
- **The review rhythm and Today disagree.** The user picks Wednesday; Today's notice says a weekly review is due
  7 days after the last one, on any day.
- **Undo is lost when the page closes**, and the server still takes consent by rule, not by item.

V76.0.0 finishes Build my plan in four phases, one per step: **Steps, gaps and helpers**, **Tasks**, **When**, and
**Check and add**. It adds no new AI feature and no AI cost. It changes no plan rule level (R-01 to R-08) and keeps
obstacles on a step or task (D-17-1).

**The product owner accepted the answers in Section 5.3 on 22 Dec 2026.** Seven are as first proposed. D-76-4, D-76-8 and
D-76-10 were changed after a second check against the code, and the shared review rhythm (FR-76-42) moved to a later BRD.

---

## 2. Project Background

### Current state (checked in the code, 20 Dec 2026)

| Area | What the system does now | Where |
|---|---|---|
| Builder steps | Seven: Your dream, Inner blockers, Goals, Steps, Tasks, **When**, Check and add (BRD 53 joined Dates and Schedule into When; V57 brought Inner blockers back). Old stage names are still read. | `draftModel.ts` `STAGES` |
| Step form | Title, owner, date, priority, hours, starts after (earlier **new** steps of the goal only), complex, a free-text "Resources and people" field and a "Kind of gap" shown after typing. The AI's reason for a step is not kept. | `StepsStage.tsx`, `DraftStep` |
| Helpers and risks | One folded section, "Helpers and risks for this dream", **below all goals**. Each helper and risk picks its target from a "For" list. A fixed six-row "If you are missing / Look for" table with its own `HELPER_FOR_GAP` map, separate from `utils/partnerSuggestion.ts`. | `HelpersStage.tsx` |
| Add plan, gaps | A step's `gapKind` and `resources` are saved **on the step only**. No obstacle is made. | `PlanBuilderDraftService.java` |
| Add plan, helpers | A helper becomes a partner (To contact) or a link to an existing partner. Only people. | same |
| Add plan, risks | A risk becomes an **Open obstacle** on its step (or on a new step "Deal with: …"), with a V38 Helper for the chosen partner (`helperForPartner`). | same |
| Tasks | Only steps ticked complex appear. One full form per task with **Status** (all six values); Blocked asks for a reason and saves a blocked task with no obstacle. The AI's reason is dropped. `TaskItem` has no order field. | `TasksStage.tsx`, `TaskItem.java` |
| Task after step | A **warning** on the page; a **Must** on the server (R-04 `TASK_AFTER_STEP`). | `PlanRuleService.java:303` |
| When, dates | Lists new steps and tasks without a date with date fields and **Suggest dates**: an even spread from today to each goal's date, client-side, no preview, no Undo, no use of hours or start dates. Then the date-conflict list from the server check. | `WhenStage.tsx`, `suggestDates` |
| Start dates | Dreams, goals and steps have an optional `start_date` since V72.1 (V156). The builder does not use it. | V156 migration |
| When, schedule | Hours a week (saved to the account on blur, used by Today's day load). Over-full weeks counted by **due week**; undated or unestimated items are skipped without a count. **Spread the dates** moves items a week later, no preview, no Undo, reports "Moved {count} item(s)". The month preview counts items, not hours. Rhythm per dream: daily, weekly day, monthly day 1 to 28, quarterly. | `ScheduleStage.tsx` |
| Weekly notice | Today and the reminder email treat a weekly review as due **7 days after the last one**, whatever day the rhythm chose. The rhythm's own due list (`ReviewRhythmService.dueFor`) is used on Reviews only. | `DailyPlanService.weeklyReviewDueFor` |
| Check and add | Summary line, Must fix (with Show me), Worth a look with **Accept** per item and **Accept all**, advice folded, **Add plan**. The page sends the server the **rule codes** whose items were all accepted. A separate **Check my draft** panel runs the AI review only when asked. Helper and risk field checks run in the browser only. | `ReviewStage.tsx` |
| Plan added | Counts, next steps (V71: Put my first task on Today), **Undo**: "It is there until you leave this page." The ids are held in page memory and sent to `POST /api/v1/ai/plan/undo`. | `PlanAdded.tsx`, `AiPlanController` |
| Undo elsewhere | The Claude connector keeps a server-side change log with before and after values, a batch id and a 7-day undo (V72.1). | `connector_changes` |
| Words | Obstacle kinds use their own names on Obstacles, Helpers and Partners (D-70-3: Knowledge, Skill, Time, Money, Motivation, Partner, System, Decision, Other). | `enumLabels.ts` |

### Problems addressed

| ID | Area | Problem | Impact |
|---|---|---|---|
| P-76-01 | Gaps | A step's gap is a step field; it never becomes an obstacle (old P-59-02). | Gaps found while planning are forgotten when the work starts. |
| P-76-02 | Words | "Kind of gap" labels both a step field and a risk; "Helper" means a partner here and a V38 Helper elsewhere (P-59-01). | Users say the same thing twice, with two results. |
| P-76-03 | Help | Only people; no book, course, tool or fund; the Helper library is not offered; AI resource ideas vanish (P-59-05, P-59-06). | Help that is not a person is never recorded. |
| P-76-04 | Layout | Helpers and risks sit below all goals, each matched to a step through a long "For" list (P-59-03, P-59-04). | Slow; risks lose their step. |
| P-76-05 | Two maps | The gap-to-help map exists twice in the frontend (P-59-07). | The two can drift apart. |
| P-76-06 | Tasks | Only complex steps appear; one full form per task; status chosen while planning; Blocked makes no obstacle (P-60-01, 04, 05, 06). | Slow entry; blocked work with no way out. |
| P-76-07 | Task fit | Task date after step is a warning here but a Must on the server; task hours never compared with the step; no hint for big tasks (P-60-07, 08, 10). | Surprise failures at Check and add; tasks too big to start. |
| P-76-08 | Order | Corrected 22 Dec 2026: tasks have had an order (`sort_order`, V36) all along, and Add plan fills it in draft order; the vision map tree sorts by it. The record drawer and the Tasks board may not (P-60-13). | The same step can read in a different order in two places. |
| P-76-09 | Dates | Suggest dates is even, client-only, with no preview or Undo, ignoring hours and start dates (P-61-05, P-61-08). | Bunched or unrealistic dates the user did not see coming. |
| P-76-10 | Load | Hours count in the due week only; skipped items not counted; Spread is a black box (P-62-01, 02, 05). | A week looks fine only because nothing was estimated. |
| P-76-11 | Rhythm | Today's weekly notice ignores the chosen day; reminder state not shown (P-62-09, 10). | The user picks Wednesday and Today asks on Saturday. |
| P-76-12 | Check | AI review is a separate panel run by hand; helper checks only in the browser; server consent per rule (P-63-04, 06, 07). | Two checks with two looks; page and server can disagree. |
| P-76-13 | Add | No list of what the add will create (contacts, obstacles, links, rhythm) or change (saved items) (P-63-02, 03). | Users add things they did not know about. |
| P-76-14 | Undo | Undo is lost when the page closes; coach-made dream archived without warning (P-63-15, 16). | Fear of pressing Add plan. |

---

## 3. Business Objectives

**Business goal:** every plan added through Build my plan can be carried out: each gap has a way forward, each task
is small, dated and owned, each week fits, and the review rhythm is the one Today follows.

### Short-term Goals

| Goal No. | Goal Description | Target | KPI | Duration |
|---|---|---|---|---|
| BO-76-01 | Gaps become obstacles with help | ≥ 70% | Share of obstacles created by Add plan that have at least one helper (database count, no plan text, D-23-3) | 8 weeks after release |
| BO-76-02 | Tasks are small | ≤ 10% | Share of tasks created by Add plan with more than 4 estimated hours | 8 weeks after release |
| BO-76-03 | Weeks fit | ≤ 1 | Median number of over-full weeks per plan at the moment of Add plan (server load, D-76-6) | 8 weeks after release |
| BO-76-04 | Reviews happen on the chosen day | ≥ 50% | Share of weekly reviews written on, or one day after, the rhythm's chosen day, for users with a rhythm | 90 days after release |

**Assumption:** no in-app analytics exist; all KPIs come from server records counted by a developer. Usability test
rounds (Deliverable 6) give the before-and-after view the old drafts asked for.

### Long-term Goals

| Goal No. | Goal Description | Target | KPI | Duration |
|---|---|---|---|---|
| BO-76-05 | Plans that are still alive | Up 20% against the V75 baseline | Share of plans with a task completed in the 4 weeks after Add plan | 6 months after release |
| BO-76-06 | No regressions | 100% | All existing tests pass, including R-01 to R-08, the US$20 monthly AI cap (D-3) and the access sweep | Every release |

---

## 4. Project Scope & Deliverables

### Project Scope

| S. No. | Task Name | Task Description | In-Scope / Out-Scope |
|---|---|---|---|
| 1 | Steps, gaps and helpers | Per-step gap flow, help from partners and the Helper library, step reason, starts after any step, steps-cover-the-goal check | In-Scope |
| 2 | Tasks | Any step can get tasks, quick add, task rows without status, owner picker, dates and hours that fit, Can't start yet, task order | In-Scope |
| 3 | When | Dated outline, server Fill dates with preview and Undo, load over each item's window, weekly chart, Make it fit, rhythm Today follows | In-Scope |
| 4 | Check and add | One Before you add list (rule and AI items), consent per item on the server, What this will create / change, Undo for 7 days | In-Scope |
| 5 | Steps 1 to 3 | Your dream, Inner blockers, Goals (V56 to V58) | Out-Scope |
| 6 | Rule levels | Any change to R-01 to R-08 levels, BL-FR-37 or the fixed gap-to-help map (D-31-8) | Out-Scope |
| 7 | New AI | New AI features, AI that saves without the user, more AI budget (D-3) | Out-Scope |
| 8 | Contacting helpers | Sending messages from the builder (stays in Get help and outreach after adding) | Out-Scope |
| 9 | Timeline page | Changes to the Timeline page (V49); the When step only reuses its bar view read-only | Out-Scope |
| 10 | DESIGN.md migration | Restyling the app to DESIGN.md beyond the screens changed here | Out-Scope |

### Project Deliverables

| S. No. | Deliverable Name | Deliverable Description | Owner |
|---|---|---|---|
| 1 | Frontend changes | Steps, Tasks, When and Check and add stages; Plan added; dream page Undo line | Development (Claude Code) |
| 2 | Backend changes | Draft fields; add-plan gaps → obstacles and Helpers; task order from the existing `sort_order`; fill-dates and fit endpoints; server load; working days; rhythm `LAST`; Today notice from the rhythm; per-item consent; creates/changes; undo record | Development (Claude Code) |
| 3 | Migrations | Working days and monthly last day (phase 3); plan add records, only if the existing change log cannot hold them (phase 4). No migration for task order. Numbers are the next free ones on `main` at build time | Development (Claude Code) |
| 4 | Automated tests | Unit, component and flow tests for every FR; old-draft tests; access sweep entries | Development (Claude Code) |
| 5 | UAT script | `docs/UAT_V76.md` covering Section 8 | Development; run by Product Owner |
| 6 | Usability test plan | `docs/UX_TEST_PLAN_V76.md`: one task set per step, five users after release | Development; run by Product Owner |
| 7 | Khmer review file | `docs/km-review-v76.csv` with every new or changed string | Development; reviewed by Khmer reviewer |
| 8 | Documentation | `docs/USER_GUIDE.md` (Build my plan), `docs/API.md`, `docs/DATA_MODEL.md` (gaps → obstacles, task order), `docs/CHANGELOG.md` | Development (Claude Code) |

---

## 5. Assumptions & Constraints

### Assumptions

1. **Assumption:** a goal has 3 to 8 steps and about one step in three needs something the user does not have yet.
2. The nine gap kinds map one to one to the obstacle types (D-70-3 names).
3. `HelperService.helperForPartner` and the Helper service can run inside add-plan's transaction (they already do for
   risks).
4. **Assumption:** users want gaps from the builder to appear on Obstacles and Today (D-76-1).
5. Drafts saved before V76 must still open; no draft is migrated in the database.

### Constraints

1. No new AI calls beyond those the builder already makes; every new flow works with AI off or over budget (D-3).
2. Add plan stays all or nothing, with Undo (PB-FR-31, PB-FR-32).
3. At most 10 helpers per obstacle (V38).
4. Obstacles stay on a step or task (D-17-1); dreams and goals hold outcomes only (D-17-2).
5. DESIGN.md: one primary button per screen; green, amber and red only on labels, dates and notices, never on row
   washes; no uppercase tracked labels.
6. All four interface styles (Modern, Classic, Liquid Glass, Tracker) and English and Khmer must work at 360 px.
7. CI gates: backend line coverage ≥ 94%, branch ≥ 75%; SonarQube new-code gate; frontend tests with
   `--testTimeout=20000`.
8. New endpoints follow the V33 controller standard (`/api/v1/...`, DTO records, `@Valid`, ProblemDetail).

### 5.3 Decisions for the product owner

**Accepted by the product owner on 22 Dec 2026.** The answers below are final; the three marked **Changed** differ from the
first proposal.

| ID | Question | Accepted answer | Needed for |
|---|---|---|---|
| D-76-1 | Does **every** gap on a step become an Open obstacle on that step when the plan is added, or only gaps that could stop it? (old D-59-1) | Every gap. "It slows it" → severity Medium; "It could stop it" → High. | Phase 1 |
| D-76-2 | Do builder helpers become V38 **Helpers**, with a partner made only for a person or organisation? (old D-59-2) | Yes. A chosen partner is linked through its Helper; a book, course, tool, process, rule, access or fund becomes a Helper. | Phase 1 |
| D-76-3 | Keep **When** as one step (seven steps), or split it back into Dates and Schedule (old D-61-1)? | **Keep When as one step**, in two parts: **Dates** and **Your weeks and reviews**. This replaces D-61-1. The seven-step builder is built and tested; splitting it would change every stage test and the stepper for little gain. | Phase 3 |
| D-76-4 | Add a task order (`sequence_number`, nullable) used by the vision map tree, the record drawer and the Tasks board's per-step view? (old Q-60-2) | **Changed.** No new column. All views use the order tasks already have, `sort_order` (V36). | Phase 2 |
| D-76-5 | May Build my plan mark an **existing** step complex (today the builder never changes saved items)? (old Q-60-3) | Yes, this one flag only, listed under What this changes. | Phase 2 |
| D-76-6 | Spread an item's hours over its working window (start date, or the later of today and its waited step, to its due date) for both saved and new work? (old D-62-1) | Yes. Use the V72.1 start date when set. | Phase 3 |
| D-76-7 | Does Today's weekly notice (and the reminder email) follow the rhythm's chosen day, with the 7-day rule only when the user has no rhythm? (old D-62-2) | Yes. | Phase 3 |
| D-76-8 | One **Before you add** list for rule items and AI review items, and consent sent to the server **per item**? (old D-63-1, D-63-2) | **Changed.** Yes to one list and to consent per item. The AI review runs **only when the user taps it**, never on arrival, so the page makes no new AI calls (constraint 1, D-3). Its items are never blocking. Rule codes are still accepted for one release. | Phase 4 |
| D-76-9 | Move the helper and risk field checks from the browser into `PlanRuleService` (under R-06 and R-03, same levels)? (old D-63-3) | Yes. | Phase 4 |
| D-76-10 | How long does Undo last after the user leaves the page? (old D-63-4) | **Changed.** 7 days, the same as the Claude connector's Undo, through a server record, while none of the added items has changed. Build on the existing change log where it fits. | Phase 4 |

---

## 6. Functional Requirements

### 6.1 Phase 1 – Steps, gaps and helpers (Steps step)

> **Build note (22 Dec 2026).** Built as written, with these choices: (1) FR-76-55: the answer about the goal
> (`coverAnswer`) sits on the draft **goal**, because it is asked once per goal; the answer about a step's needs is
> `needsAnswer` on the draft **step**. (2) A gap the AI suggested also needs Approve or Edit; one still waiting stays
> in the draft and is not added. (3) A loop in Starts after is a Must fix (`WAITS_IN_LOOP`, R-04), because the plan
> could never start. (4) Steps already in the plan can take gaps too, under "Already in your plan". (5) No new AI
> endpoint: both buttons use the existing helpers-and-risks request, so they count in the 15 requests of a session.
> (6) A gap that came from a risk shows its "First way to handle it" read-only and keeps it on the obstacle.

| ID | Requirement | Priority |
|---|---|---|
| FR-76-01 | **Words line** under the Steps heading: "A step is an action. A gap is something a step needs that you don't have yet. A helper is a person or thing that can fill a gap." The labels "Kind of gap", "Risk" and "Resources and people" leave this step. | Must |
| FR-76-02 | **Why this step**: step suggestions keep the AI's `reason` (new optional draft field, never saved to the plan), shown read-only as "Why this step: {reason}" (the V58 pattern for goals). A suggestion's `people` becomes a suggested gap of kind Partner with the named role as a helper idea, not text in a field. | Must |
| FR-76-03 | **Starts after** lists every other step of the goal, saved or new. A loop shows "These steps wait for each other." on each step in it. | Must |
| FR-76-04 | **Steps cover the goal**: under a goal's steps, "When these steps are done, will '{goal measure}' be met?" **Yes** / **Not yet**, with **Add a step** and, when AI is on, **Suggest a step for this**. Never blocks. Stored in the draft like `goalsCover` (V58). | Must |
| FR-76-05 | **Does this step have everything it needs?** at the end of each step: **Yes** / **Something is missing** / unanswered. An answered step shows a one-line summary, e.g. "Missing: Money · could stop it · 2 helpers". | Must |
| FR-76-06 | **The gap**: kind (the nine D-70-3 kind names, each with its one-line hint from `obstacleTypeHints`), a note ("What exactly?", required, up to 200 characters), and **Could it stop this step?** "No, it slows it" / "Yes, it could stop it". Up to three gaps per step. | Must |
| FR-76-07 | **Who or what can help?** under each gap: one line from the single gap-to-help map, e.g. "Money: a financial partner, sponsor or fund usually helps"; then, in order, the user's partners whose support type fits, the user's Helper library entries in the gap's category, **New person or organisation**, **New book, course, tool or other**. Up to 10 helpers per gap. Each chosen helper shows its kind and **Remove**. | Must |
| FR-76-08 | **New helper**: a person or organisation needs a name (or "how you will find them") and an optional role; any other kind needs a name and kind and takes an optional http/https link. Nothing is created until Add plan. A name matching an existing helper or partner shows "You already have {name}" with **Use it**. | Must |
| FR-76-09 | **AI per gap and per goal**: **Suggest helpers** on a gap (server matches the user's partners, PB-FR-23) and **Find gaps in these steps** on a goal (each suggested gap needs approval). AI resources arrive as helper cards (kind, why, link, "Check before use") with **Use for this gap**, and are kept in the draft. The fear journal choice reads: "Also look at my fear journal (sends your recent fears to the AI for this request only)". | Must |
| FR-76-10 | **Gaps and help for this dream**: a folded summary at the end of the step listing every gap with its step, kind, could-stop and helpers, with a **No helper yet** filter; each row opens its step and gap. It replaces the "Helpers and risks for this dream" section. | Must |
| FR-76-11 | **One map**: the static "If you are missing / Look for" table and `HELPER_FOR_GAP` are removed; the builder uses `utils/partnerSuggestion.ts` and the server's map (D-31-8). | Must |
| FR-76-12 | **Add plan, gaps (D-76-1)**: each gap becomes an Open obstacle on its step: type = kind, title = note, severity Medium or High from could-stop, its helpers linked To ask (ObstacleHelper). The step's `gapKind` and `resources` are set from its first gap so R-06 and existing step views keep working. | Must |
| FR-76-13 | **Add plan, helpers (D-76-2)**: a chosen partner is linked through `helperForPartner`; a new person or organisation becomes a partner To contact and its Helper (D-38-2); any other new helper becomes a Helper in the gap's category; a library Helper is linked as is. A helper "for the whole dream" (a draft helper with no step) stays possible under **More** in the summary, saved as a partner linked to the dream, as today. | Must |
| FR-76-14 | **Old drafts**: `risks` open as gaps on their steps (a risk with no step shows "Choose its step", a Must as today); `helpers` show under the gaps they were picked for, or under "For the whole dream"; a step's `resources` + `gapKind` open as one gap. | Must |
| FR-76-15 | **Plan rules**: R-06 reads gaps; BL-FR-37 is met by design; "No helper yet" is an advice line at Check and add, never a fail. | Must |

### 6.2 Phase 2 – Tasks (Tasks step)

| ID | Requirement | Priority |
|---|---|---|
| FR-76-16 | **Step switcher** within the goal shown: complex steps without tasks first ("Needs tasks"), then complex steps with tasks ("{n} tasks"), then simple steps ("Simple · Break into tasks"). **Next step without tasks** moves on across goals. | Must |
| FR-76-17 | **Break into tasks** on a simple step ticks its complex flag in the draft and opens its tasks, with a 10-second Undo. For a saved step this records a change applied on add (D-76-5). With no complex step: "No step needs tasks yet. Any step can be broken into tasks." followed by the goal's steps. | Must |
| FR-76-18 | **Step strip** above the tasks: step title, "Due {date}" or "No date yet", "Estimated {h} h" or "No estimate", the step's gaps as chips, and "Already in your plan ({n})" folded, listing saved tasks with owner, date and status. | Must |
| FR-76-19 | **Quick add**: a box "One task per line". Enter adds the line as a task (owner Me, priority Medium, no date) and keeps focus; a paste with line breaks adds one task per non-empty line, up to 20, with a line saying so when there are more. | Must |
| FR-76-20 | **Task row**: editable title, then chips for owner, date, hours, priority, each opening a small picker; a menu with Move up, Move down, Split, Can't start yet, Remove (with Undo). **No status field**: new tasks are Not started. Old drafts with a status keep it until edited; Blocked ones open as Can't start yet. | Must |
| FR-76-21 | **Owner picker**: Me; owners already used in this draft; the user's partners (name and role); or a typed name. AI tasks naming a person arrive in a "Confirm owner" state (one tap), which meets R-07. | Must |
| FR-76-22 | **Dates fit the step**: the picker shows the step's date as the latest; a later date shows at once "After this step's date ({date})." with **Use {date}**. The page level for `TASK_AFTER_STEP` becomes Must, matching the server. A missing task date is not shown as a problem until When. | Must |
| FR-76-23 | **Hours**: hour chips 15 min, 30 min, 1 h, 2 h, half day (4 h), Other. The strip shows "Tasks add up to {t} h · step estimated {s} h"; when they differ by more than 25%, **Use {t} h for the step**. | Must |
| FR-76-24 | **This might be two tasks**: a task over 4 hours, or whose title joins two actions with "and" (word lists per language; Khmer list from the Khmer reviewer), shows the hint with **Split** and **It's one task**. | Should |
| FR-76-25 | **Can't start yet**: opens the phase 1 gap flow for the task. On add, the task is saved Blocked with `blockerReason` = the note (CLAUDE.md rule 6), and the gap becomes an Open obstacle on the task (D-76-1, D-17-1) with its helpers. | Must |
| FR-76-26 | **Why this task**: task suggestions keep the AI's `reason`, shown read-only. **Suggest tasks for {n} steps without tasks** on the goal runs one request per step in turn, shows "2 of 3 steps", can be cancelled, and stops with a message at the AI session limit. | Must |
| FR-76-27 | **Tasks finish the step**: "When these tasks are done, is '{step}' done?" **Yes** / **Not yet**, with **Add a task** and, when AI is on, **Suggest a task for this**. Never blocks. | Must |
| FR-76-28 | **Task order (D-76-4)**: tasks are numbered in the draft; add-plan writes the existing `sort_order` after the step's existing tasks, as today; the vision map tree, the record drawer and the Tasks board's per-step view sort by it, then by creation. Tasks created elsewhere get the next number in their step. | Should |

> **Build note, Phase 2 (22 Dec 2026).** Built as written, with these choices: (1) when the AI gives a task to another
> person, the owner stays empty and the chip says **Confirm owner**, so the AI never names people; (2) the rule for a
> task after its step (R-04) stays on **When**, and the task's row shows it at once with its fix; (3) Merge, Keep when
> refining and Another option stay, inside the task's menu; (4) a saved step's own estimate is not changed, only a new
> step's; (5) at most 40 new tasks in a step.

### 6.3 Phase 3 – When (Dates, then Your weeks and reviews)

| ID | Requirement | Priority |
|---|---|---|
| FR-76-29 | **Two parts (D-76-3)**: When keeps its place as step 6 with a heading line "Give every item a date, check the plan fits your weeks, then choose when you'll look back." and two parts, **Dates** and **Your weeks and reviews**. Stage values `WHEN`, `DATES` and `SCHEDULE` and `?stage=DATES` keep working. | Must |
| FR-76-30 | **Dated outline**: the dream row, then each goal in order, its steps in order (with "after {step}"), each step's tasks in order. Each row: title, date field (new items) or locked date ("Already in your plan: change it on the Timeline after adding"), and its date problem in plain words. A summary line: "{n} of {m} new items dated · {k} problems" with **Problems only**. | Must |
| FR-76-31 | **Every date problem on its row with a fix**: no date → **Use {date}**; after its parent → **Move to {date}** (and, for a new parent or the dream, **Move the {parent} to {date}**); date has passed → **Move to today** / **Pick a date**; before the step it waits for → **Move to {date}**. Goal (R-02) and task (R-03) missing dates show here too. "Bring it forward" is retired. Levels unchanged. | Must |
| FR-76-32 | **Fill dates on the server**: `POST /api/v1/ai/plan/dreams/{dreamId}/fill-dates` (rules only, never AI, no writes) returns proposed dates for the draft: steps spread from their start (start date, or today, or the waited step's date) to the goal's date in proportion to estimated hours (equal when none), tasks within their step the same way, working days only (FR-76-34), nothing before today or after its parent, saved items as anchors. The page shows a preview, old → new, then **Apply**, with a 10-second Undo. **Suggest dates** uses it; the client `suggestDates` is removed. | Must |
| FR-76-33 | **Fix all ({k})**: the same endpoint returns fixes for every problem, repeating until no new conflict or ten passes; a preview names what it could not fix and why; **Apply** / **Cancel**; Undo. Moving the dream's date (a saved field) asks "Move your dream's date to {date}? This changes the dream itself." and can be undone. | Must |
| FR-76-34 | **Hours and working days**: Hours a week (0.5 to 100, as today) and Days you work on your plans (Mon–Fri, Every day, or chosen days), one user preference shared with Settings. A line says "Used across VMS (Today, Build my plan). Saved to your account." A change shows "Saved" with Undo. | Must |
| FR-76-35 | **Load over the window (D-76-6)**: an item's hours spread evenly over the working days from its start to its due date, for saved and new work, on the server (`PlanCapacity`). | Must |
| FR-76-36 | **Weekly chart**: one bar per week from this week to the plan's last date (up to 26 weeks; later weeks summed in one line), saved and new hours stacked, a line at hours a week, over-full weeks labelled "Too full" in text. A table view of the same data for screen readers. It replaces the month count preview. | Must |
| FR-76-37 | **Not counted**: "{n} items have no hours and {m} have no date, so they are not in the chart." with **Add hours** (opens Tasks filtered to them) and **Add dates** (Problems only). | Must |
| FR-76-38 | **Make it fit** (shown when a week is too full): **Spread the work** (proposal from the server within parents' dates; preview; Apply; Undo), **Give me more time** (proposes a later dream date that removes the over-full weeks, with the dream-date confirm and Undo), **I have more hours** (focuses the field), **It's fine as it is** (one advice line at Check and add). | Must |
| FR-76-39 | **Rhythm rows**: Daily check-in ("Close the day on Today, about 2 minutes"), Weekly review (weekday), Monthly review (1 to 28 or **Last day**), Quarterly review. Each row says where it shows ("On Today and Reviews; in your reminder email if reminders are on"). The suggested rhythm says why ("Suggested for a {n}-month plan"). A line gives the next date of each chosen review. | Must |
| FR-76-40 | **Reminder state**: "Reminder emails: on" or "Reminder emails: off · Turn on in Settings" (opens Settings in a new tab). Nothing is turned on here (D-31-9). With every review off: "No reviews chosen. Looking back once a week helps most plans stay on track." with **Use the suggested rhythm**. Never blocks. | Must |
| FR-76-41 | **Today follows the rhythm (D-76-7)**: `DailyPlanService.weeklyReviewDueFor` (Today's notice, the reminder email and Streamline nudges) uses `ReviewRhythmService.dueFor` when the user has a weekly rhythm on any active dream; the 7-day rule stays only when there is none. | Must |
| FR-76-42 | **Moved to a later BRD (Q-76-4, 22 Dec 2026); not in V76.** **Review all my dreams together**: a folded line lists the user's other dreams' rhythms; **Use one rhythm for all my dreams** sets a shared, user-level rhythm (dreams using it show "Shared"); one Daily and one Weekly review then clear the due review of every dream on it. A dream can leave the shared rhythm. | Later |

> **Build note, Phase 3 (22 Dec 2026).** Built as written, with these choices: (1) an item with a start date spreads its
> hours from that date, so the part that falls in past weeks is not on the chart; (2) "Not counted" counts the new items
> only; (3) a week is "Too full" only when it holds new work; (4) the last day of the month is stored as 31, and 29 and
> 30 are refused; (5) monthly and quarterly reviews say "On Reviews", because Today shows only the weekly one; (6) a
> weekly review written without a dream also ends the weekly notice; (7) a saved step's tasks already in the plan show
> only when the step gets new ones; (8) migration V167 adds the working days to the user.

### 6.4 Phase 4 – Check and add

| ID | Requirement | Priority |
|---|---|---|
| FR-76-43 | **What this will create**, from the server: "{g} goals, {s} steps, {t} tasks; {o} obstacles with {h} helpers; {c} new contacts (To contact); {l} links to people already in Partners; reviews: {rhythm in words}". Each count opens the names. | Must |
| FR-76-44 | **What this changes** (only when something does): saved items the add will change, e.g. "Step 'Search literature' becomes complex", "Dream date moves to 30 Jun". Each line opens the item. | Must |
| FR-76-45 | **Before you add (D-76-8)**: one list of rule items and AI review items, grouped by place (Dream, then each goal, then each step), in three groups: **Needs fixing** (Must), **Your call** (Should), **Ideas** (advice, folded). AI items are marked **AI suggestion** and only ever in Your call or Ideas. Rule numbers move into each item's **Details**. With no Must or Should items, one line: "Everything checks out." with **See the checks** folded. The separate Check my draft panel is removed; **Ask AI to look** in the list runs the AI review on a tap, and becomes **Ask AI to look again** after the first run. It never runs by itself. With AI off: "AI review is off. The plan check still applies." | Must |
| FR-76-46 | **Ideas keep their actions**: "No helper yet" → **Add a helper**; "Fuller weeks" → **Make it fit**; "Date problems left" → **See them**. | Must |
| FR-76-47 | **Open the item**: a fix that cannot be applied in place opens the step holding the item, scrolled to it and highlighted, with a bar **Back to Check and add**. | Must |
| FR-76-48 | **Re-checking**: while the check reruns, the last result stays, greyed, with "Checking…" at the top and Add plan waiting; a failed check shows "Could not check your plan. **Try again**". | Must |
| FR-76-49 | **Add plan reason**: when Add plan cannot be pressed, the reason sits beside it as a link: "2 items need fixing", "3 items need your call", "Checking…" or "Nothing new to add". On a phone the button and reason stay fixed at the bottom. Add errors show beside the button; if the server's final check finds something new: "Something changed since your last check." with the item highlighted. | Must |
| FR-76-50 | **Server consent per item (D-76-8)**: add accepts a list of accepted item keys (rule, kind, item key); a Should item not in the list refuses the add, naming it. The old rule-code list is still read for one release and means all items of that rule. A kept item that changes later asks again. | Must |
| FR-76-51 | **Helper checks on the server (D-76-9)**: the browser's helper and risk field checks become `PlanRuleService` items (helpers under R-06, gaps under R-03, same levels); the browser copy is removed. | Must |
| FR-76-52 | **Undo for 7 days (D-76-10)**: the add stores the created and changed ids with a time. Plan added shows **Undo**; for 7 days the dream's page and Build my plan for that dream show "Plan added {time} · **Undo**". `POST /api/v1/ai/plan/dreams/{dreamId}/undo-last-add` archives the created items and restores changed fields if none has changed since; otherwise "Some of this plan has changed since. Archive items one by one on the vision map." The existing `/undo` stays. | Must |
| FR-76-53 | **Coach-made dream**: when the Dream Coach made the dream for this plan, Undo first says "This also archives the dream '{title}', made for this plan." with **Undo all** / **Undo plan only**. | Must |

> **Build note, Phase 4 (22 Dec 2026).** Built as written, with these choices: (1) AI review items sit under Ideas, which
> opens after the review, so they never look like something to settle first; (2) the undo record is kept with each
> finished plan (migration V168), not in the Claude connector's change log, which people read as "changed through
> Claude" and which needs an app and a tool for each row; (3) an item counts as changed when it, or something new
> under it, was saved after the add; a change to the dream itself does not stop Undo; (4) Undo also puts back the
> review rhythm and the partner links the add set; (5) a dream date moved on When is not listed under What this
> changes, because it was already saved there; (6) the server refuses an add with a Your call item that was not
> kept, also when no list is sent.

### 6.5 All phases

| ID | Requirement | Priority |
|---|---|---|
| FR-76-54 | **Phone (below 600 px)**: the gap flow and pickers open as bottom sheets; the step switcher is a dropdown; the quick add box stays above the keyboard; the weekly chart scrolls inside its own box with the table one tap away; no tables elsewhere and no sideways scroll. | Must |
| FR-76-55 | **Draft API**: draft step gains `reason`, `gaps[]` (kind, note, couldStop, helpers[]: partnerId, helperId, or new {kind, name, role, url}) and `coverAnswer`; draft task gains `reason`, `gap`, `confirmOwner`; draft content gains changes to saved steps (complex flag). All optional; old drafts still parse. | Must |

---

## 7. Non-Functional Requirements

| ID | Category | Requirement |
|---|---|---|
| NFR-76-01 | Performance | A goal with 10 steps and 6 gaps opens in under 500 ms; helper choices (up to 300 partners and helpers) filter in under 200 ms; fill-dates and the server load for a 100-item plan answer in under 1 s; Add plan with 30 gaps and 60 helpers in under 3 s. |
| NFR-76-02 | Accessibility | WCAG 2.2 AA in all four interface styles, light and dark, English and Khmer, at 360 px. Yes / Something is missing is a radio group; sheets keep focus inside, return it on close and close with Escape; chart has a table equivalent. |
| NFR-76-03 | Integrity | Add plan is all or nothing; Undo archives every obstacle, partner, helper and link it created and restores changed fields; no Helper is created twice for one partner (`helperForPartner`). |
| NFR-76-04 | Privacy | The fear journal is sent only when ticked for that request (PB-FR-26); admins never see plan data (D-23-3); KPI counts use no plan text. |
| NFR-76-05 | Security | New endpoints are user-scoped (404 for another user's dream) and listed in `AccessControlSweepTests`; a gap can link only the user's own partners and helpers; links accept http/https only (`safeHttpUrl`). |
| NFR-76-06 | Compatibility | Drafts saved before V76 open without loss (FR-76-14, FR-76-20); the rule-code consent list is read for one release. |
| NFR-76-07 | Testing | `mvn verify` (line ≥ 94%, branch ≥ 75%); component tests for each FR; one flow test per phase (gap → obstacle with helpers; Can't start yet → blocked task with obstacle; fill dates → preview → apply → undo; add → leave → undo next day). |
| NFR-76-08 | Language | Every new or changed string has a Khmer draft in `km.ts` and a row in `docs/km-review-v76.csv`; calm wording, no "Failed". |

### Business rules

| ID | Rule |
|---|---|
| BR-76-01 | Nothing in the draft becomes plan data until Add plan (PB-FR-31). |
| BR-76-02 | Every gap recorded in the builder becomes an obstacle on its step or task when added (D-76-1, D-17-1). |
| BR-76-03 | A task planned as Can't start yet is saved Blocked with a reason and an obstacle; no other way to plan a Blocked task exists. |
| BR-76-04 | Fill dates, Fix all, Spread the work and Give me more time change nothing until Apply, and each Apply can be undone. |
| BR-76-05 | The gap-to-help map has one source (D-31-8); AI never chooses it. |
| BR-76-06 | AI items at Check and add never block Add plan. |
| BR-76-07 | Rule levels R-01 to R-08 do not change; the page and the server show the same level for every item. |

> **Build note, Phase 5 (22 Dec 2026).** The four changed steps were checked in a real browser at 360 px in all four styles,
> light and dark, English and Khmer (`e2e/planBuilderV76CloseOut.e2e.ts`). This found and fixed: the bottom bar of Build
> my plan sat behind the phone's navigation bar, the goal switcher's words were too faint, and two Khmer button names
> did not match the words on them. A plan of 100 items with 30 gaps and 60 helpers, on a local test database: Add plan and Undo about
> 1.4 s each, fill dates and weekly load about 10 ms. The UAT, the usability round and the Khmer review are for people
> and are still open.

---

## 8. User Acceptance Criteria

| ID | Criterion |
|---|---|
| AC-76-01 | On a step I choose Something is missing → Money, "a laptop for editing", Yes it could stop it. The step shows "Missing: Money · could stop it · no helper yet" and the help line "Money: a financial partner, sponsor or fund usually helps". |
| AC-76-02 | With a partner "Aunt Mary" (Financial) and a Helper "Youth grant" (Funding), Who or what can help offers both first. |
| AC-76-03 | I use an AI-suggested course for a gap, leave the step and come back: the course is still on the gap. |
| AC-76-04 | I add the plan: an Open obstacle "a laptop for editing" (Money, High) sits on its step with Aunt Mary and the course linked To ask; the course is a new Helper; Aunt Mary is unchanged. A new person on a Skill gap becomes a partner To contact and its Helper. |
| AC-76-05 | An old draft with a risk on a step opens with that risk as a gap on the step. |
| AC-76-06 | On a simple step I choose Break into tasks, paste five lines, and get five Not started tasks owned by Me, with no status field. |
| AC-76-07 | A task dated after its step shows "After this step's date" at once, as a Must, and Use {date} fixes it. |
| AC-76-08 | A task marked Can't start yet with a Skill gap is added as Blocked with its reason, and an obstacle on that task appears on Today's Stuck group with Get help. |
| AC-76-09 | Tasks keep the order I gave them on the vision map tree and the record drawer after adding. |
| AC-76-10 | On When, Suggest dates on 20 undated items shows a preview; Apply sets them, none before today or after its parent, longer steps get longer windows; Undo restores them. |
| AC-76-11 | A 12-hour step due Friday with a start date three weeks earlier counts about 4 hours in each of those weeks, not 12 in one. Items with no hours are named in the Not counted line. |
| AC-76-12 | With a weekly rhythm on Wednesday, Today's weekly notice appears on Wednesday and not on the following Saturday. A user with no rhythm still gets the 7-day notice. |
| AC-76-13 | Check and add shows rule and AI items in one list grouped by place; Keep as is on one Should item lets Add plan through only when every Should item is kept or fixed; the server refuses an add missing one, naming it. |
| AC-76-14 | What this will create names the new obstacles, helpers and contacts; What this changes names a saved step marked complex. |
| AC-76-15 | I add a plan, close the browser, and the next morning press Undo on the dream's page: everything added is archived. If I had ticked one of its tasks first, Undo explains it cannot and points to the vision map. |
| AC-76-16 | At 360 px, every changed step has no sideways scroll and its main button stays on screen. |
| AC-76-17 | With AI off, every step works and Check and add says the AI review is off. |
| AC-76-18 | All existing automated tests and CI gates pass. |

---

## 9. Project Timeline and Deliverables

### Project Timeline

| S. No. | Phase | Task Name | Task Description | Start Date | End Date | Duration | Owner |
|---|---|---|---|---|---|---|---|
| 1 | 0 | Decisions | Product owner answers D-76-1 to D-76-10 and Q-76-1 to Q-76-5: **done**, except the name in Q-76-1 | 22 Dec 2026 | 22 Dec 2026 | 1 day | Product Owner |
| 2 | 1 | Steps, gaps and helpers | FR-76-01 to FR-76-15, FR-76-55 (step fields) | `[TBC]` | `[TBC]` | `[TBC]` | Development (Claude Code) |
| 3 | 2 | Tasks | FR-76-16 to FR-76-28, FR-76-55 (task fields); no migration | `[TBC]` | `[TBC]` | `[TBC]` | Development (Claude Code) |
| 4 | 3 | When | FR-76-29 to FR-76-41, migration for working days and rhythm | `[TBC]` | `[TBC]` | `[TBC]` | Development (Claude Code) |
| 5 | 4 | Check and add | FR-76-43 to FR-76-53, migration for the undo record only if the change log cannot hold it | `[TBC]` | `[TBC]` | `[TBC]` | Development (Claude Code) |
| 6 | 5 | Close-out | FR-76-54 checks across all steps; UAT, usability round, Khmer review, docs | `[TBC]` | `[TBC]` | `[TBC]` | Product Owner, Khmer reviewer |

Each phase is built in full, frontend and backend, and passes CI before the next starts. Phase 2 needs phase 1 (Can't
start yet reuses the gap flow); phase 4 needs phases 1 to 3 (What this will create counts their results).

---

## 10. Risks and Mitigation Strategies

### Risk Mitigation Plan

| S. No. | Key Risk | Risk Identified in Detail | Impact on Project | Mitigation Plan |
|---|---|---|---|---|
| 1 | Obstacle noise | D-76-1 can fill Obstacles with small gaps users see as notes. | Obstacles page feels cluttered. | "Slows it" gaps are Medium; they can be resolved or accepted; review after 8 weeks against BO-76-01. |
| 2 | Yes to everything | Users answer "has everything" on every step to move on. | Gaps stay hidden. | Unanswered is allowed; Find gaps gives an AI second look; Plan checklist Resources row. |
| 3 | Old drafts | Drafts with `risks`, `helpers` or task statuses lose information. | Lost planning work. | FR-76-14 and FR-76-20 mappings; one test per old draft shape. |
| 4 | Load change surprises | D-76-6 changes Today's day load for saved work too. | Today shows different hours overnight. | Note in CHANGELOG and the user guide; compare old and new load in tests on sample plans. |
| 5 | Notice change | D-76-7 moves the weekly notice to the chosen day. | Users used to the 7-day rule miss it. | Fallback kept for users with no rhythm; the rhythm row shows the next date. |
| 6 | Scope | Four steps in one BRD is large. | Long build; CI coverage pressure. | Four phases, each shippable on its own; the shared rhythm (FR-76-42) has moved to a later BRD. |
| 7 | Undo conflicts | An undo after up to 7 days of other changes could archive items the user now relies on. | Lost work. | Undo only while nothing added has changed (FR-76-52); otherwise point to the vision map. |

---

## 11. Project Team

### Project Team Structure

- **Product Owner** – answers Section 5.3 and Q-76-x; runs UAT
  - Development (Claude Code) – frontend, backend, tests, docs
  - Design reviewer – screens against DESIGN.md, usability round
  - Khmer reviewer – `km-review-v76.csv`, Khmer "and" word list (FR-76-24)

### Stakeholders

- Product Owner / Sponsor `[TBC]`
- Users who build plans (personal and cohort participants)
- Coaches (read-only view of participants' plans, V9; unchanged)

### Open questions

| ID | Question | Answer (accepted 22 Dec 2026) |
|---|---|---|
| Q-76-1 | Who is the named product owner for sign-off? | `[TBC]`; does not hold up the build |
| Q-76-2 | How many gaps per step? | Up to three |
| Q-76-3 | Should Fill dates and Spread skip non-working days? | Yes, using the working days preference (FR-76-34) |
| Q-76-4 | Is the shared rhythm (FR-76-42) in this release or a later one? | A later BRD, to keep V76 smaller |
| Q-76-5 | Are the KPI targets in Section 3 acceptable? | Confirm after the first 8 weeks of data |

---

## 12. Project Sign Off Sheet

**Project Name:** VMS V76.0.0 – Build my plan, steps 4 to 7

**Project Manager:** `[TBC]`

**Date:** `[TBC]`

### Signatories

1. **Product Owner:** `[TBC]` – Signature: ________ – Date: ________
2. **Design reviewer:** `[TBC]` – Signature: ________ – Date: ________
3. **Khmer reviewer:** `[TBC]` – Signature: ________ – Date: ________

### Deliverables Accepted

| S. No. | Deliverable Name | Deliverable Status | Comments |
|---|---|---|---|
| 1 | Frontend changes | `[TBC]` | |
| 2 | Backend changes and migrations | `[TBC]` | |
| 3 | Automated tests | `[TBC]` | |
| 4 | UAT script and result | `[TBC]` | |
| 5 | Usability round | `[TBC]` | |
| 6 | Khmer review | `[TBC]` | |
| 7 | Documentation | `[TBC]` | |

### Closure Activities

- Run `docs/UAT_V76.md` and record results.
- Run one usability round with `docs/UX_TEST_PLAN_V76.md`.
- Khmer reviewer signs off `docs/km-review-v76.csv`.
- Add V76 to the consolidated BRD's version list.

### Changes from the source drafts (BRD 59 to 63)

| Source | Change in V76 | Why |
|---|---|---|
| BRD 61 D-61-1 (split Dates and Schedule into two steps) | Withdrawn; When stays one step with two parts (D-76-3) | The seven-step builder is built and tested; same benefit with less change |
| BRD 61 P-01 (no date inputs) | Dropped | BRD 53's When already has date fields for undated items |
| BRD 63 FR-63-13 (rename Save my plan to Add plan), per-item Accept in the page | Dropped | Built by BRD 53 |
| BRD 59, 60, 61, 62, 63 usability test before phase 1 | Moved to close-out | Build in full, then measure (product owner preference) |
| BRD 62 FR-62-03 load window | Uses the V72.1 start date when set | Start dates did not exist when BRD 62 was drafted |
| BRD 59 kind labels (Know-how, A skill…) | Replaced by the D-70-3 kind names with hints | One set of words across VMS (D-70-3) |
| BRD 60 Q-60-2 (a new task order column) | Dropped; the existing `sort_order` is used (D-76-4) | Tasks already have an order (V36) |
| BRD 63 D-63-1 (AI review on arrival), D-63-4 (24-hour Undo) | AI review on a tap; Undo for 7 days (D-76-8, D-76-10) | No extra AI cost; one Undo rule across VMS |
| BRD 63 red/orange/grey groups | Colour on labels only | DESIGN.md |
